/**
 * Control Center Kasir Solo — Kode Diskon Module (tab Katalog)
 * =============================================================================
 * Daftar baca-saja "satu sistem kode" (docs/ADR-VOUCHER-REFERRAL.md) dari tabel
 * license_codes:
 *   - kind 'voucher'  → kode buatan admin (DSK-…, dibuat di sini)
 *   - kind 'referral' → kode otomatis milik pelanggan (AJK-…) / mitra (MKS-…)
 *
 * Form kode lama di modul ini sudah dihapus (13 Des 2026): satu-satunya
 * form kode referral/promo/diskon adalah form universal frontend desain
 * (design-src/App.tsx universalCodeConfig); aturan referral diatur di
 * Pengaturan -> Referral & fee. Modul legacy ini hanya daftar + statistik.
 *
 * Semua akses via supabaseFetch → proxy service-role (api/rest.js). Tabel
 * wajib ada di ALLOWED_REST_TABLES: license_codes, code_redemptions,
 * referral_partners (hanya untuk nama pemilik kode).
 * =============================================================================
 */

import { STATE } from './app-state.js';
import { formatRupiah, formatDate, escapeHtml } from './utils.js';
import { showToast } from './toast.js';
import { confirmDialog } from './dialog.js';
import { supabaseFetch } from './api.js';

let codesLoaded = false;
let codes = [];        // baris license_codes (terbaru dulu)
let codeView = [];     // hasil filter aktif — idx dipakai onclick daftar
let ownerNames = {};   // uuid → label pemilik (client / partner)
let redemptions = [];  // pemakaian terbaru (code_redemptions)
let codeFilter = 'all';
let codeQuery = '';

/* =================== Muat data =================== */

async function fetchCodes() {
  const res = await supabaseFetch('/rest/v1/license_codes?select=id,code,kind,app_type,owner_client_id,owner_partner_id,created_by,discount_type,discount_value,max_discount,min_purchase,discount_max_uses,discount_used_count,discount_used_at,status,expires_at,notes,created_at&order=created_at.desc&limit=500');
  if (!res.ok) {
    console.error('license_codes fetch failed:', res.status, res.text);
    throw new Error('Gagal memuat kode diskon (HTTP ' + res.status + ')');
  }
  codes = res.data || [];
  await loadOwners();
}

/** Nama pemilik kode: clients (referral pelanggan) + referral_partners (mitra). */
async function loadOwners() {
  ownerNames = {};
  const clientIds = [...new Set(codes.map((c) => c.owner_client_id).filter(Boolean))];
  const partnerIds = [...new Set(codes.map((c) => c.owner_partner_id).filter(Boolean))];
  await Promise.all([
    loadOwnerBatch(clientIds, 'clients', 'id,nama_usaha', (r) => {
      ownerNames[r.id] = r.nama_usaha || 'Pelanggan';
    }),
    loadOwnerBatch(partnerIds, 'referral_partners', 'id,nama,kota', (r) => {
      const label = [r.nama, r.kota].filter(Boolean).join(' · ');
      ownerNames[r.id] = label || 'Mitra';
    })
  ]);
}

async function loadOwnerBatch(ids, table, cols, push) {
  for (let i = 0; i < ids.length; i += 60) {
    const chunk = ids.slice(i, i + 60);
    const res = await supabaseFetch('/rest/v1/' + table + '?select=' + cols + '&id=in.(' + chunk.join(',') + ')');
    if (res.ok) (res.data || []).forEach(push);
  }
}

async function fetchRedemptions() {
  const res = await supabaseFetch('/rest/v1/code_redemptions?select=code_id,code,channel,app_type,discount_value,referee_name,referee_city,status,created_at&order=created_at.desc&limit=10');
  if (!res.ok) {
    console.error('code_redemptions fetch failed:', res.status, res.text);
    redemptions = [];
    return;
  }
  redemptions = res.data || [];
}

/* =================== Helper label =================== */

/** Status efektif: status tersimpan + kadaluwarsa dari tanggal. */
function codeStatus(c) {
  const s = String(c.status || '').toLowerCase();
  if (s === 'dibatalkan') return 'dibatalkan';
  if (s === 'terpakai') return 'terpakai';
  if (c.expires_at && new Date(c.expires_at).getTime() <= Date.now()) return 'kadaluwarsa';
  if (s === 'kadaluwarsa') return 'kadaluwarsa';
  return 'aktif';
}

const CODE_STATUS_CHIP = {
  aktif:       { cls: 'domain-live',  label: 'Aktif' },
  terpakai:    { cls: 'domain-maint', label: 'Habis' },
  kadaluwarsa: { cls: 'domain-none',  label: 'Kadaluwarsa' },
  dibatalkan:  { cls: 'domain-none',  label: 'Dibatalkan' }
};

function statusChip(c) {
  const b = CODE_STATUS_CHIP[codeStatus(c)] || CODE_STATUS_CHIP.aktif;
  return '<span class="domain-chip ' + b.cls + '">' + b.label + '</span>';
}

function diskonLabel(c) {
  if (c.discount_type === 'percent') {
    const base = c.discount_value + '%';
    return c.max_discount ? base + ' · maks ' + formatRupiah(c.max_discount) : base;
  }
  return formatRupiah(c.discount_value);
}

function scopeLabel(appType) {
  if (!appType || appType === '*') return 'Semua produk';
  const p = (STATE.catalog || []).find((x) => x.appType === appType);
  return p ? p.name : appType;
}

function ownerLabel(c) {
  const id = c.owner_client_id || c.owner_partner_id;
  if (!id) return '—';
  return ownerNames[id] || '—';
}

function genVoucherCode() {
  const hex = '0123456789ABCDEF';
  let s = '';
  for (let i = 0; i < 6; i++) s += hex[Math.floor(Math.random() * 16)];
  return 'DSK-' + s;
}

/* =================== Render daftar kode =================== */

function renderCodes() {
  const tbody = document.getElementById('codeTableBody');
  const grid = document.getElementById('codeCardList');
  const empty = document.getElementById('codeEmpty');
  const count = document.getElementById('catN-kode');
  if (count) count.textContent = codes.length || '';

  codeView = codes.filter((c) => {
    if (codeFilter !== 'all' && c.kind !== codeFilter) return false;
    if (codeQuery && !String(c.code || '').includes(codeQuery)) return false;
    return true;
  });

  if (!tbody || !grid) return;

  if (!codeView.length) {
    tbody.innerHTML = '';
    grid.innerHTML = '';
    if (empty) {
      empty.hidden = false;
      const t = empty.querySelector('.empty-t');
      const d = empty.querySelector('.empty-d');
      if (codes.length) {
        if (t) t.textContent = 'Tidak ada kode yang cocok';
        if (d) d.textContent = 'Coba ubah filter atau kata kunci pencarian.';
      } else {
        if (t) t.textContent = 'Belum ada kode diskon';
        if (d) d.textContent = 'Buat voucher diskon, atau biarkan kode referral terbentuk otomatis dari pelanggan dan mitra.';
      }
    }
    return;
  }
  if (empty) empty.hidden = true;

  // ── Tabel (desktop) ──
  tbody.innerHTML = codeView.map((c, i) => `
    <tr data-idx="${i}" data-id="${escapeHtml(c.id)}" tabindex="0">
      <td><span class="mono" style="font-weight:700">${escapeHtml(c.code)}</span></td>
      <td><span class="tag-pill">${c.kind === 'voucher' ? 'Voucher' : 'Referral'}</span></td>
      <td>${escapeHtml(ownerLabel(c))}</td>
      <td class="ct-price">${escapeHtml(diskonLabel(c))}</td>
      <td>${c.min_purchase > 0 ? formatRupiah(c.min_purchase) : '—'}</td>
      <td class="ct-quota" title="${c.discount_used_at ? 'Terakhir ' + escapeHtml(formatDate(c.discount_used_at)) : ''}">${c.discount_used_count || 0}${c.discount_max_uses ? '/' + c.discount_max_uses : ''}</td>
      <td>${escapeHtml(scopeLabel(c.app_type))}</td>
      <td>${statusChip(c)}</td>
      <td>${escapeHtml(formatDate(c.expires_at))}</td>
      <td class="ct-actions">
        <button type="button" class="btn ${codeStatus(c) === 'aktif' ? 'btn-danger' : 'btn-outline'} btn-sm" onclick="event.stopPropagation(); toggleCodeStatus(${i})" aria-label="${codeStatus(c) === 'aktif' ? 'Batalkan kode' : 'Aktifkan kembali'} ${escapeHtml(c.code)}">${codeStatus(c) === 'aktif' ? 'Batalkan' : 'Aktifkan'}</button>
      </td>
    </tr>`).join('');
  // ── Kartu (mobile): aksi edit eksplisit, tanpa menjadikan seluruh baris tombol semu ──
  grid.innerHTML = codeView.map((c, i) => `
    <div class="oc-row" data-idx="${i}">
      <div class="oc-ava" aria-hidden="true">${c.kind === 'voucher' ? '🎟️' : '🤝'}</div>
      <div class="oc-main">
        <div class="oc-name mono">${escapeHtml(c.code)}</div>
        <div class="oc-sub">${escapeHtml(diskonLabel(c))} · pakai ${c.discount_used_count || 0}${c.discount_max_uses ? '/' + c.discount_max_uses : ''} · ${escapeHtml(scopeLabel(c.app_type))}</div>
      </div>
      <div class="oc-side">
        ${statusChip(c)}
      </div>
    </div>`).join('');
}

function renderRedemptions() {
  const box = document.getElementById('codeRedemptions');
  const emptyEl = document.getElementById('codeRedemptionsEmpty');
  if (!box) return;
  if (!redemptions.length) {
    box.innerHTML = '';
    if (emptyEl) emptyEl.hidden = false;
    return;
  }
  if (emptyEl) emptyEl.hidden = true;
  box.innerHTML = redemptions.map((r) => `
    <div class="oc-row">
      <div class="oc-ava">🧾</div>
      <div class="oc-main">
        <div class="oc-name">${escapeHtml(r.referee_name || 'Pelanggan')}${r.referee_city ? ' · ' + escapeHtml(r.referee_city) : ''}</div>
        <div class="oc-sub"><span class="mono">${escapeHtml(r.code || '')}</span> · ${escapeHtml(scopeLabel(r.app_type))} · ${escapeHtml(formatDate(r.created_at))}</div>
      </div>
      <div class="oc-side">
        <span class="tag-pill">-${formatRupiah(r.discount_value || 0)}</span>
      </div>
    </div>`).join('');
}

/* Form kode lama (flip page edit) dihapus: pakai form universal frontend desain. */

window.toggleCodeStatus = async function (viewIdx) {
  const c = codeView[viewIdx];
  if (!c) return;
  const next = codeStatus(c) === 'aktif' ? 'dibatalkan' : 'aktif';
  if (next === 'dibatalkan' && !(await confirmDialog('Batalkan kode ' + c.code + '? Pemegang tidak bisa memakainya lagi.'))) return;
  try {
    const res = await supabaseFetch('/rest/v1/license_codes?id=eq.' + c.id, {
      method: 'PATCH',
      data: { status: next, updated_at: new Date().toISOString() },
      headers: { Prefer: 'return=representation' }
    });
    if (res.ok) {
      showToast(next === 'aktif' ? 'Kode diaktifkan' : 'Kode dibatalkan', 2000, 'success');
      await reloadCodesAndRender();
    } else {
      console.error('toggle status failed:', res.status, res.text);
      showToast('Gagal mengubah status kode', 2500, 'error');
    }
  } catch (e) {
    console.error('Error toggling code status:', e);
    showToast('Error: ' + e.message, 2500, 'error');
  }
};

/* =================== Init & integrasi =================== */

function bindFilters() {
  document.querySelectorAll('#codeFilters .content-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      codeFilter = btn.dataset.cf || 'all';
      document.querySelectorAll('#codeFilters .content-tab').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      renderCodes();
    });
  });
  const search = document.getElementById('codeSearch');
  if (search) {
    search.addEventListener('input', () => {
      codeQuery = (search.value || '').trim().toUpperCase();
      renderCodes();
    });
  }
}

async function reloadCodesAndRender() {
  try {
    await Promise.all([fetchCodes(), fetchRedemptions()]);
  } catch (e) {
    console.error('reload codes:', e);
  }
  renderCodes();
  renderRedemptions();
}

export async function initCodesTab() {
  bindFilters();
  try {
    await Promise.all([fetchCodes(), fetchRedemptions()]);
  } catch (e) {
    console.error('initCodesTab:', e);
    showToast(e.message || 'Gagal memuat kode diskon', 3000, 'error');
  }
  codesLoaded = true;
  refreshProductCodeSummary();
  renderCodes();
  renderRedemptions();
}

/** Dipanggil catalog.js saat tab Kode Diskon dibuka (render ulang dari cache). */
export function refreshCodesUI() {
  renderCodes();
  renderRedemptions();
}

/** Statistik untuk garis ringkasan + hitung tab (renderTabCounts di catalog.js). */
export function getCodesCount() {
  return codes.length;
}

export function getCodesLine() {
  if (!codes.length) return '<span class="cat-st"><i></i>belum ada kode</span>';
  const aktif = codes.filter((c) => codeStatus(c) === 'aktif').length;
  const pakai = codes.reduce((s, c) => s + (c.discount_used_count || 0), 0);
  const voucher = codes.filter((c) => c.kind === 'voucher').length;
  return '<span class="cat-st"><i></i>' + codes.length + ' kode (' + voucher + ' voucher)</span>'
    + '<span class="cat-st"><i class="is-live"></i>' + aktif + ' aktif</span>'
    + '<span class="cat-st"><i class="is-ready"></i>' + pakai + ' pemakaian</span>';
}

/**
 * Sinkronkan ringkasan kode di editor produk kalau flip page sedang terbuka —
 * dipanggil initCodesTab setelah fetch pertama selesai (codesLoaded baru true).
 */
function refreshProductCodeSummary() {
  const wrap = document.getElementById('prodCodeSummaryWrap');
  if (!wrap) return;
  const idx = parseInt(wrap.dataset.idx, 10);
  const app = Number.isInteger(idx) ? (STATE.catalog || [])[idx] : null;
  if (!app) return;
  wrap.innerHTML = renderProductCodeSummary(app);
}

/**
 * Ringkasan kode yang berlaku untuk satu produk — dirender di dalam halaman
 * edit produk (openCatalogPage, catalog.js). Read-only + tautan kelola.
 */
export function renderProductCodeSummary(app) {
  const t = (app && app.appType) || '';
  if (!codesLoaded) {
    return '<div class="cd-sec"><div class="cd-sec-t">Kode Diskon</div><div class="field-hint">Memuat kode diskon…</div></div>';
  }
  const list = codes.filter((c) => c.app_type === '*' || (t && c.app_type === t));
  const rows = list.slice(0, 6).map((c) => `
    <div class="oc-row">
      <div class="oc-ava">${c.kind === 'voucher' ? '🎟️' : '🤝'}</div>
      <div class="oc-main">
        <div class="oc-name mono">${escapeHtml(c.code)} <span class="tag-pill">${c.kind === 'voucher' ? 'Voucher' : 'Referral'}</span></div>
        <div class="oc-sub">${escapeHtml(diskonLabel(c))} · pakai ${c.discount_used_count || 0}${c.discount_max_uses ? '/' + c.discount_max_uses : ''} · ${escapeHtml(scopeLabel(c.app_type))}</div>
      </div>
      <div class="oc-side">${statusChip(c)}</div>
    </div>`).join('');
  return `
    <div class="cd-sec">
      <div class="cd-sec-t">Kode Diskon untuk Produk Ini</div>
      ${list.length ? '<div class="oc-list">' + rows + '</div>' : '<div class="field-hint">Belum ada kode yang berlaku untuk produk ini' + (t ? ' (app_type ' + escapeHtml(t) + ')' : '') + '.</div>'}
      <div style="margin-top:8px"><button type="button" class="btn btn-outline btn-sm" onclick="closeCatalogPage(); switchCatalogTab('kode')">Kelola semua kode →</button></div>
    </div>`;
}
