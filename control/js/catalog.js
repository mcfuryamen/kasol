/**
 * Control Center Kasir Solo — Catalog Module
 * CRUD for application catalog via Supabase (syncs to landing page)
 * Rosok-style: grid cards + flip page editor (daftar diganti halaman edit)
 */

import { STATE, subscribe, setState } from './app-state.js';
import { formatRupiah, escapeHtml } from './utils.js';
import { showToast } from './toast.js';
import { confirmDialog } from './dialog.js';
import { supabaseFetch, supabaseStorageSign } from './api.js';
import { updateSidebarBadges } from './navigation.js';
import { icon, appIcon } from './icons.js';
import { initCodesTab, refreshCodesUI, getCodesCount, getCodesLine, renderProductCodeSummary } from './codes.js';
import { openKopiCms } from './kopi-cms.js';

let catalogGrid = null;
// Harga katalog kosong/0 = harga belum ditetapkan, bukan gratis/Rp0 dan
// bukan penentu status jual (koreksi pemilik 2026-12-14). Dijual/tayang
// hanya bila status Tayang + visible + active valid di Supabase.
const catalogPriceLabel = (price) => (Number(price) > 0 ? formatRupiah(Number(price)) : 'Harga belum ditetapkan');
const parseCatalogPrice = (raw) => {
  const n = parseInt(String(raw ?? '').trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};
function assertCatalogRow(res, pesan) {
  if (!res.ok || !Array.isArray(res.data) || !res.data.length) {
    throw new Error(pesan + ' (HTTP ' + res.status + ')');
  }
  return res.data[0];
}
async function refreshCatalogStateAfterWrite() {
  try {
    const products = await fetchProductsFromSupabase();
    STATE.catalogError = null;
    setState('catalog', products);
    updateSidebarBadges({ catalog: products.length });
    return true;
  } catch (e) {
    STATE.catalogError = e;
    console.error(e);
    showToast('Tersimpan di Supabase, tetapi katalog gagal dimuat ulang — tampilan bisa basi', 3600, 'warning');
    return false;
  }
}
let catalogEmpty = null;
let catalogTableBody = null;

/**
 * Fetch products from Supabase
 */
async function fetchProductsFromSupabase() {
  // THROW saat gagal: pemanggil mempertahankan katalog live lama dan
  // menandai error — mengembalikan [] pernah tampil seperti katalog kosong
  // dan KPI revenue Rp0.
  const res = await supabaseFetch('/rest/v1/products?select=id,kode_produk,app_type,icon,color,image_url,name,description,features,price_label,price_before_label,order_index,visible,active,status,store_url,vercel_url,tx_quota,max_users,tutorials,gate&order=order_index.asc&kode_produk=not.is.null');
  if (!res.ok || !Array.isArray(res.data)) {
    throw new Error('Gagal memuat katalog produk (HTTP ' + res.status + ')');
  }
  try {

    const products = res.data || [];

    // Transform Supabase products → admin catalog format
    return products.map(p => ({
      id: p.id,
      appType: p.app_type,
      kodeProduk: p.kode_produk || '',
      icon: p.icon || '📦',
      // Kontrak thumbnail satu sumber: image_url + icon + color.
      color: p.color || '',
      imageUrl: p.image_url || '',
      name: p.name,
      desc: p.description || '',
      // Fitur katalog (products.features) diedit di Control desain;
      // editor legacy hanya mempertahankannya saat Simpan.
      features: Array.isArray(p.features) ? p.features : [],
      // price_label kosong/0 = harga belum ditetapkan (null), bukan Rp0 gratis.
      price: parseCatalogPrice(String(p.price_label || '').replace(/\D/g, '')),
      priceBefore: parseCatalogPrice(String(p.price_before_label || '').replace(/\D/g, '')),
      category: getCategoryFromAppType(p.app_type),
      hot: p.order_index === 0,
      orderIndex: p.order_index,
          visible: p.visible,
          active: p.active,
          status: p.status || '',
          storeUrl: p.store_url || '',
          vercelUrl: p.vercel_url || '',
          txQuota: p.tx_quota || null,
          // Batas jumlah PENGGUNA per akun (products.max_users, 2026-12-05).
          // Menggantikan kuota perangkat: `max_devices` tidak lagi menahan
          // apa pun (satu akun boleh dipasang di perangkat mana saja).
          // null/kosong = tanpa batas. Akun yang lisensinya belum aktif tetap
          // otomatis 1 orang (pemilik) — ditegakkan fungsi `app_add_member` di DB.
          maxUsers: (p.max_users === null || p.max_users === undefined || p.max_users === '')
            ? null
            : Number(p.max_users),
          tutorials: Array.isArray(p.tutorials) ? p.tutorials : [],
          // Saklar pengunci fitur dari Control Center (kolom jsonb products.gate).
          // null = belum diatur → aplikasi pakai pengunci bawaan.
          gate: (p.gate && typeof p.gate === 'object' && !Array.isArray(p.gate)) ? p.gate : null
        }));
  } catch (error) {
    console.error('Error mapping products from Supabase:', error);
    throw error;
  }
}

/**
 * Video tutorial (products.tutorials jsonb) ↔ teks editor.
 * Format baris: Judul | URL (watch/shorts/youtu.be/embed atau kode <iframe>) | Durasi | Deskripsi
 * Baris tanpa "|" dianggap URL polos. Baris kosong diabaikan.
 * Validasi ketat ada di sisi aplikasi (parseYoutubeId) — editor menyimpan apa adanya.
 */
function tutorialsToLines(list) {
  return (list || []).map(t => {
    if (typeof t === 'string') return t;
    return [t.judul || '', t.url || '', t.durasi || '', t.deskripsi || ''].join(' | ').replace(/(\s\|\s)+$/, '');
  }).join('\n');
}
function linesToTutorials(text) {
  return (text || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    if (!l.includes('|')) return { judul: '', url: l, durasi: '', deskripsi: '' };
    const p = l.split('|').map(s => s.trim());
    return { judul: p[0] || '', url: p[1] || '', durasi: p[2] || '', deskripsi: p[3] || '' };
  }).filter(t => t.url);
}

/**
 * Map app_type to category (heuristic)
 */
function getCategoryFromAppType(appType) {
  const businessTypes = ['retail', 'rosok', 'kaki5', 'konveksi', 'bengkel', 'laundry', 'idebisnis'];
  const healthTypes = ['klinik', 'apotek'];
  if (businessTypes.includes(appType)) return 'bisnis';
  if (healthTypes.includes(appType)) return 'kesehatan';
  return 'institusi';
}

/**
 * Label batas pengguna untuk daftar & kartu katalog.
 * `null` (kolom `products.max_users` kosong) = tanpa batas — akun berlisensi
 * boleh menambah pegawai sebanyak apa pun.
 */
/* Penanda eksplisit model lisensi kaki5. Diturunkan di UI dari app_type agar
 * tidak perlu migrasi/field baru dan tidak mengubah baris products produksi.
 * Harga tetap dibaca dari katalog apa adanya. */
function oncePayLifetimeBadge(app) {
  return app && app.appType === 'kaki5'
    ? '<br><span class="badge gray" title="Lisensi berbayar kaki5 sekali bayar, berlaku seumur hidup, menempel ke Akun Kasol. Perangkat tidak dibatasi; jumlah pengguna mengikuti katalog.">Sekali bayar · seumur hidup</span>'
    : '';
}

function maxUsersLabel(n) {
  const v = (n === null || n === undefined || n === '') ? null : Number(n);
  if (v === null || !Number.isFinite(v)) return 'pengguna tanpa batas';
  return v === 1 ? '1 pengguna (pemilik)' : `maks ${v} pengguna`;
}


/* ==================== PRODUK IDE BISNIS (produk ekosistem) ====================
 * Web Ide Bisnis adalah SATU produk ekosistem Kasol di katalog Control,
 * sejajar produk software lain (tab Software). Daftar blueprint, editor
 * harga/status, pesanan masuk & verifikasi pembayaran berada DI DALAM
 * detail produk "Ide Bisnis" ini — bukan kartu/panel terpisah di luar
 * daftar produk. Produk ini hanya tampil dan terhitung bila barisnya
 * benar-benar ada di tabel products Supabase: tidak ada baris sintetis/
 * seed lokal yang ditampilkan atau dihitung sebagai data (badge katalog
 * pernah menunjukkan 1 padahal Supabase belum tersambung, 2026-12-11).
 * Definisi lokal di bawah hanya template form detail produk. */
const IDE_PRODUCT_APP_TYPE = 'idebisnis';
function isIdeProduct(app) {
  return !!app && (app.appType === IDE_PRODUCT_APP_TYPE || app.kodeProduk === 'IDB');
}
function ideProductApp() {
  const existing = (STATE.catalog || []).find(isIdeProduct);
  if (existing) return { ...existing, isIdeProduct: true, ideSynthetic: false };
  return {
    id: null, appType: IDE_PRODUCT_APP_TYPE, kodeProduk: 'IDB', icon: '💡',
    name: 'Ide Bisnis',
    desc: 'Web Ide Bisnis KasirSolo — katalog blueprint ide bisnis end-to-end, belajar di web, bundle aplikasi Kasol.',
    price: null, priceBefore: null, category: 'bisnis', hot: false,
    orderIndex: (STATE.catalog || []).length, visible: false,
    status: 'development', storeUrl: '', vercelUrl: '', txQuota: null, features: [],
    maxUsers: null, tutorials: [], gate: null,
    isIdeProduct: true, ideSynthetic: true
  };
}
/* Daftar produk tab Software = baris products dari Supabase apa adanya.
   Baris Ide Bisnis ditandai bila ada; bila belum ada/datanya belum masuk,
   tidak ada produk karangan yang ditambahkan — daftar dan badge jujur
   kosong sampai data Supabase masuk. */
function catalogAppsWithIde() {
  return (STATE.catalog || []).map((a) => (isIdeProduct(a) ? { ...a, isIdeProduct: true, ideSynthetic: false } : a));
}
function ideProductSummaryLabel() {
  const tampil = ideItems.filter((x) => x.status === 'tampil').length;
  return `${ideItems.length} blueprint · ${tampil} tampil`;
}

/**
 * Initialize catalog module
 */
export async function initCatalog() {
  catalogGrid = document.getElementById('catalogList');
  catalogEmpty = document.getElementById('catalogEmpty');
  catalogTableBody = document.getElementById('catalogTableBody');
  if (!catalogGrid) return false;

  let ok = true;
  try {
    const products = await fetchProductsFromSupabase();
    STATE.catalogError = null;
    setState('catalog', products);
    updateSidebarBadges({ catalog: products.length });
  } catch (e) {
    ok = false;
    STATE.catalogError = e;
    console.error(e);
    showToast('Katalog produk gagal dimuat — daftar kosong ini bukan data nyata', 3400, 'error');
  }
  subscribe('catalog', renderCatalog);
  renderCatalog();
  document.querySelectorAll('#catalogTabs .content-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchCatalogTab(btn.dataset.ctab));
  });
  const sub = await Promise.allSettled([loadHw(), loadSvc(), loadIde(), initCodesTab()]);
  if (sub.some((r) => r.status === 'rejected' || r.value === false)) ok = false;
  renderTabCounts();
  return ok;
}

window.refreshCatalog = async function () {
  // Refresh katalog = tarik ulang SEMUA data katalog dari Supabase.
  // Gagal sebagian: data lama dipertahankan + toast error, bukan sukses palsu.
  const jobs = await Promise.allSettled([
    fetchProductsFromSupabase(), loadHw(), loadSvc(), loadIde()
  ]);
  let ok = true;
  if (jobs[0].status === 'fulfilled') {
    STATE.catalogError = null;
    setState('catalog', jobs[0].value);
    updateSidebarBadges({ catalog: jobs[0].value.length });
  } else {
    ok = false;
    STATE.catalogError = jobs[0].reason;
    console.error(jobs[0].reason);
  }
  if (jobs.slice(1).some((r) => r.status === 'rejected' || r.value === false)) ok = false;
  renderCatalog();
  renderTabCounts();
  showToast(ok ? 'Katalog diperbarui' : 'Sebagian katalog gagal dimuat — data yang tampil bisa basi',
    ok ? 2000 : 3400, ok ? 'success' : 'error');
  return ok;
};

/**
 * Render katalog: TABEL padat di desktop, KARTU di mobile (dua DOM, CSS yang pilih).
 */
export function renderCatalog() {
  if (!catalogGrid || !catalogEmpty) return;
  renderTabCounts();

  const apps = catalogAppsWithIde();

  if (apps.length === 0) {
    catalogGrid.innerHTML = '';
    if (catalogTableBody) catalogTableBody.innerHTML = '';
    catalogEmpty.hidden = false;
    const t = catalogEmpty.querySelector('.empty-t');
    const d = catalogEmpty.querySelector('.empty-d');
    if (STATE.catalogError) {
      if (t) t.textContent = 'Katalog gagal dimuat';
      if (d) d.textContent = 'Produk belum terbaca dari Supabase — ini bukan berarti katalog kosong. Muat ulang.';
      if (!t && !d) catalogEmpty.textContent = 'Katalog gagal dimuat — muat ulang.';
    }
    return;
  }

  catalogEmpty.hidden = true;

  // ── Tabel (desktop) ──
  if (catalogTableBody) {
    catalogTableBody.innerHTML = apps.map((app, idx) => `
      <tr data-idx="${idx}" data-id="${escapeHtml(app.id)}">
        <td><div class="ct-icon">${appIcon(app.appType, 16)}</div></td>
        <td>
          <div class="ct-name">${escapeHtml(app.name || 'Aplikasi Baru')}${app.hot ? ' <span class="hot-badge hot-badge-sm">HOT</span>' : ''}</div>
          <div class="ct-kode">${escapeHtml(app.kodeProduk || app.appType || '—')}</div>
        </td>
        <td><span class="tag-pill">${app.isIdeProduct ? 'Produk ekosistem' : getCategoryLabel(app.category)}</span></td>
        <td class="ct-price">${app.isIdeProduct ? 'Harga per blueprint<br><span class="badge gray">di dalam produk ini</span>' : `${app.price && app.priceBefore > app.price ? `<s>${formatRupiah(app.priceBefore)}</s>` : ''}${catalogPriceLabel(app.price)}${app.price ? oncePayLifetimeBadge(app) : ''}`}</td>
        <td class="ct-quota">${app.isIdeProduct ? escapeHtml(ideProductSummaryLabel()) : `${app.txQuota ? `${icon('gift', 12)} ${escapeHtml(String(app.txQuota))}/bln` : '—'}<br><span class="badge gray" title="Batas jumlah pengguna per akun — berlaku untuk semua akun aplikasi ini">👥 ${escapeHtml(maxUsersLabel(app.maxUsers))}</span>`}</td>
        <td>${app.isIdeProduct && app.ideSynthetic ? '<span class="domain-chip domain-none">Belum tersimpan</span>' : statusChip(app)}</td>
        <td>${app.isIdeProduct ? (domainCell(app) === '<span class="cell-sub">—</span>' ? '<span class="cell-sub">idebisnis.kasirsolo.com</span>' : domainCell(app)) : domainCell(app)}</td>
        <td class="ct-actions">
          <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); ${app.isIdeProduct ? 'openIdeProductPage()' : `openCatalogPage(${idx})`}" aria-label="Edit ${escapeHtml(app.name || '')}" title="Edit">${icon('pencil', 14)}</button>
          ${app.isIdeProduct ? '' : `<button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); deleteCatalogApp(${idx})" aria-label="Hapus ${escapeHtml(app.name || '')}" title="Hapus">${icon('trash', 14)}</button>`}
        </td>
      </tr>`).join('');
    catalogTableBody.querySelectorAll('tr').forEach(tr => {
      tr.style.cursor = 'pointer';
      tr.addEventListener('click', () => {
        const app = apps[parseInt(tr.dataset.idx)];
        if (app && app.isIdeProduct) openIdeProductPage();
        else openCatalogPage(parseInt(tr.dataset.idx));
      });
    });
  }

  // ── Kartu (mobile) — dense rows ala native, reuse sistem .oc-* outreach ──
  catalogGrid.innerHTML = apps.map((app, idx) => `
    <div class="oc-row" data-idx="${idx}" data-id="${escapeHtml(app.id)}" role="button" tabindex="0" aria-label="Edit ${escapeHtml(app.name || '')}">
      <div class="oc-ava">${appIcon(app.appType, 18)}</div>
      <div class="oc-main">
        <div class="oc-name">${escapeHtml(app.name || 'Aplikasi Baru')}${app.hot ? ' <span class="hot-badge hot-badge-sm">HOT</span>' : ''}</div>
        <div class="oc-sub">${app.isIdeProduct
        ? `<span class="mono">IDB</span> · produk ekosistem · ${escapeHtml(ideProductSummaryLabel())} · harga per blueprint di dalam produk`
        : `<span class="mono">${escapeHtml(app.kodeProduk || app.appType || '—')}</span> · ${catalogPriceLabel(app.price)}${app.price && app.appType === 'kaki5' ? ' · sekali bayar · seumur hidup' : ''}${app.txQuota ? ` · ${escapeHtml(String(app.txQuota))}/bln` : ''} · 👥 ${escapeHtml(maxUsersLabel(app.maxUsers))}`}</div>
      </div>
      <div class="oc-side">
        ${app.isIdeProduct && app.ideSynthetic ? '<span class="domain-chip domain-none">Belum tersimpan</span>' : statusChip(app)}
        <button type="button" class="oc-more" aria-label="Edit ${escapeHtml(app.name || '')}" title="Edit" onclick="event.stopPropagation(); ${app.isIdeProduct ? 'openIdeProductPage()' : `openCatalogPage(${idx})`}">${icon('pencil', 14)}</button>
      </div>
    </div>
  `).join('');

  // Bind click events for editing
  catalogGrid.querySelectorAll('.oc-row').forEach(card => {
    card.addEventListener('click', () => {
      const idx = parseInt(card.dataset.idx);
      const app = apps[idx];
      if (app && app.isIdeProduct) openIdeProductPage();
      else openCatalogPage(idx);
    });
  });
}

/* =================== Saklar fitur (halaman detail katalog) ===================
   Disimpan di kolom jsonb `products.gate` sebagai MAP PER FITUR, dua saklar
   per fitur:
     null → belum diatur (aplikasi pakai default bawaan: semua lock ON, hide OFF)
     { "<fitur>": { "lock": true,  "hide": false } }
       lock=true → saklar KUNCI ON: fitur terkunci (butuh lisensi, muncul 🔒)
       hide=true → saklar SEMBUNYIKAN ON: menu fitur hilang sama sekali
   Format lama (nilai boolean) tetap terbaca: true = {lock:true, hide:false}.
   Saklar hanya ditampilkan untuk app_type tertentu (saat ini: masjid). */
const GATE_APP_TYPES = ['masjid'];
/* Daftar fitur yang bisa diatur (snapshot v1.5.6) + label ramah — sama dengan
   pengunci default bawaan di adm-masjid (CFG.proFeatures). */
const GATE_FEATURES = [
  { key: 'laporan.bulanan', label: 'Laporan Bulanan' },
  { key: 'laporan.custom', label: 'Laporan Custom (pilih tanggal)' },
  { key: 'laporan.mingguan.nav', label: 'Geser periode minggu (minggu lalu/berikutnya)' },
  { key: 'kas.pinjaman', label: 'Modul Pinjaman Kas' },
  { key: 'kas.zakat', label: 'Modul Zakat' }
];
/* Map default: semua fitur lock ON, hide OFF (status quo v1.5.6). */
function gateDefaultMap() {
  const m = {};
  GATE_FEATURES.forEach(f => { m[f.key] = { lock: true, hide: false }; });
  return m;
}
/* Baca satu field saklar (lock/hide) satu fitur. Default: lock=true, hide=false. */
function gateField(app, key, field) {
  const v = (app.gate && typeof app.gate === 'object' && !Array.isArray(app.gate)) ? app.gate[key] : undefined;
  if (v && typeof v === 'object' && !Array.isArray(v)) return v[field] === true;
  if (typeof v === 'boolean') return field === 'lock' ? v : false;
  return field === 'lock'; /* default bawaan: terkunci */
}
/* Normalisasi satu nilai gate ke object {lock,hide}. */
function gateNorm(v) {
  if (v && typeof v === 'object' && !Array.isArray(v)) return { lock: v.lock === true, hide: v.hide === true };
  return { lock: v === true, hide: false };
}

/* Item saklar per fitur (kunci + sembunyikan) — halaman detail katalog. */
function gateEditorItems(app, idx) {
  return GATE_FEATURES.map(f => {
    const lock = gateField(app, f.key, 'lock');
    const hide = gateField(app, f.key, 'hide');
    const name = app.name || 'aplikasi';
    const lockLabel = 'Kunci fitur "' + f.label + '" pada ' + name +
      (lock ? ' — ON: terkunci, butuh lisensi (muncul 🔒)' : ' — OFF: nyala terus tanpa gate');
    const hideLabel = 'Sembunyikan menu "' + f.label + '" pada ' + name +
      (hide ? ' — ON: menu tidak tampil sama sekali di aplikasi' : ' — OFF: menu tampil seperti biasa');
    return `<div class="gate-item">
      <span class="gate-label">${escapeHtml(f.label)}</span>
      <span class="gate-sws">
        <label class="gate-sw" title="${escapeHtml(lockLabel)}">
          <input type="checkbox" ${lock ? 'checked' : ''} onchange="toggleGateFeature(${idx}, '${f.key}', 'lock', this.checked)" aria-label="${escapeHtml(lockLabel)}">
          <i aria-hidden="true"></i>
        </label>
        <label class="gate-sw gate-sw-hide" title="${escapeHtml(hideLabel)}">
          <input type="checkbox" ${hide ? 'checked' : ''} onchange="toggleGateFeature(${idx}, '${f.key}', 'hide', this.checked)" aria-label="${escapeHtml(hideLabel)}">
          <i aria-hidden="true"></i>
        </label>
      </span>
    </div>`;
  }).join('');
}

/* Render ulang daftar saklar pada halaman detail tanpa render seluruh katalog. */
function renderGateList(idx) {
  const app = (STATE.catalog || [])[idx];
  const wrap = document.getElementById('catGateList');
  if (app && wrap) wrap.innerHTML = gateEditorItems(app, idx);
}

window.toggleGateFeature = async function (idx, key, field, on) {
  const app = (STATE.catalog || [])[idx];
  if (!app || !app.id) return;
  const lama = (app.gate && typeof app.gate === 'object' && !Array.isArray(app.gate)) ? { ...app.gate } : gateDefaultMap();
  lama[key] = gateNorm(lama[key]);
  lama[key][field] = !!on;
  try {
    const res = await supabaseFetch(`/rest/v1/products?id=eq.${app.id}`, {
      method: 'PATCH',
      data: { gate: lama, updated_at: new Date().toISOString() },
      headers: { 'Prefer': 'return=representation' }
    });
    if (res.ok) {
      app.gate = lama;
      const f = GATE_FEATURES.find(x => x.key === key);
      const nm = f ? f.label : key;
      showToast(field === 'lock'
        ? (on ? '🔒 "' + nm + '" dikunci — pengguna tanpa lisensi akan melihat gate 🔒'
              : '🔓 "' + nm + '" dibuka — fitur nyala terus tanpa gate')
        : (on ? '🙈 Menu "' + nm + '" disembunyikan — tidak tampil sama sekali di aplikasi'
              : '👁 Menu "' + nm + '" ditampilkan lagi'), 2600, 'success');
      renderGateList(idx);
    } else {
      console.error('toggle gate feature failed:', res.status, res.text);
      showToast('Gagal menyimpan saklar (HTTP ' + res.status + ')', 2500, 'error');
      renderGateList(idx); // kembalikan posisi saklar ke state lama
    }
  } catch (e) {
    console.error('Error toggling gate feature:', e);
    showToast('Error: ' + e.message, 2500, 'error');
    renderGateList(idx);
  }
};

/** Sel domain di tabel: chip status + link vercel (hemat ruang) */
function domainCell(app) {
  const bits = [];
  if (app.storeUrl) bits.push(`<a href="${escapeHtml(app.storeUrl)}" target="_blank" rel="noopener" class="domain-chip ${statusChipClass(app)}" title="${escapeHtml(app.storeUrl)}">store ↗</a>`);
  if (app.vercelUrl) bits.push(`<a href="${escapeHtml(app.vercelUrl)}" target="_blank" rel="noopener" class="domain-chip domain-vercel" title="${escapeHtml(app.vercelUrl)}">vercel ↗</a>`);
  return bits.join(' ') || '<span class="cell-sub">—</span>';
}

/**
 * Get category label (tanpa emoji — audit ui-ux)
 */
function getCategoryLabel(category) {
  const labels = {
    'bisnis': 'Bisnis',
    'institusi': 'Institusi',
    'kesehatan': 'Kesehatan'
  };
  return labels[category] || category;
}

/**
 * Status produk dibaca apa adanya dari Supabase (koreksi pemilik
 * 2026-12-14): tidak diturunkan dari harga atau URL live/beta.
 * Produk dijual/tayang hanya bila status Tayang (live) DAN
 * visible=true DAN active=true sekaligus.
 */
function resolveProductStatus(app) {
  return String(app?.status || '').trim().toLowerCase();
}
function productDijual(app) {
  return ['live', 'tayang', 'published'].includes(resolveProductStatus(app))
    && app?.visible === true && app?.active === true;
}
const PRODUCT_STATUS_LABELS = {
  live: 'Tayang', tayang: 'Tayang', published: 'Tayang',
  ready: 'Siap', siap: 'Siap',
  maintenance: 'Maintenance',
  development: 'Pengembangan', pengembangan: 'Pengembangan',
  draft: 'Draf', draf: 'Draf',
};

function statusChip(app) {
  const s = resolveProductStatus(app);
  const cls = productDijual(app) ? 'domain-live'
    : s === 'ready' || s === 'siap' ? 'domain-ready'
    : s === 'maintenance' ? 'domain-maint' : 'domain-none';
  const label = PRODUCT_STATUS_LABELS[s] || (s ? s : 'Tanpa status');
  return `<span class="domain-chip ${cls}">${escapeHtml(label)}</span>`;
}

/** Return CSS class untuk status chip (untuk dipakai di <a>) */
function statusChipClass(app) {
  const s = resolveProductStatus(app);
  if (productDijual(app)) return 'domain-live';
  const map = { ready: 'domain-ready', siap: 'domain-ready', maintenance: 'domain-maint' };
  return map[s] || 'domain-none';
}

/** Return label untuk status chip (untuk dipakai di <a>) */
function statusChipLabel(app) {
  const s = resolveProductStatus(app);
  return PRODUCT_STATUS_LABELS[s] || (s ? s.toUpperCase() : 'TANPA STATUS');
}

/* ---- Flip page edit katalog: daftar+tab diganti halaman form ---- */

function flipCatalogEdit(on) {
  const page = document.getElementById('catalogEditPage');
  const tabs = document.getElementById('catalogTabs');
  if (on) {
    ['catViewSoftware', 'catViewHardware', 'catViewLayanan', 'catViewKode'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    if (tabs) tabs.hidden = true;
    if (page) page.hidden = false;
  } else {
    if (page) page.hidden = true;
    if (tabs) tabs.hidden = false;
    // Restore HANYA view tab aktif — kalau ketiganya dibuka sekaligus,
    // FAB tiap tab (position:fixed) jadi bertumpuk di titik yang sama.
    switchCatalogTab(catTab);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Halaman edit/tambah aplikasi (flip page — menggantikan daftar)
 */
window.openCatalogPage = function(idx = null) {
  const picked = idx !== null ? (STATE.catalog || [])[idx] : null;
  if (picked && isIdeProduct(picked)) { openIdeProductPage(); return; }
  const isEdit = idx !== null;
  const app = isEdit ? (STATE.catalog || [])[idx] : {
    id: null,
    icon: '📦',
    name: '',
    desc: '',
    price: null,
    priceBefore: null,
    category: 'bisnis',
    hot: false,
    appType: '',
    kodeProduk: '',
    status: 'development',
    storeUrl: '',
    vercelUrl: '',
    txQuota: '',
    maxUsers: null,
    orderIndex: (STATE.catalog || []).length
  };

  const page = document.getElementById('catalogEditPage');
  if (!page) return;

  page.innerHTML = `
    <div class="cd-head cd-head-sticky">
      <div class="cd-title"><h3>${isEdit ? 'Edit Aplikasi' : 'Tambah Aplikasi'}</h3></div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Identitas</div>
      <div class="field-grid">
        <div class="field">
          <label class="field-label">Ikon Emoji</label>
          <div class="emoji-picker">
            <input type="text" id="catIcon" value="${escapeHtml(app.icon)}" maxlength="4" placeholder="📦" onfocus="showEmojiPicker(this)">
            <div class="emoji-picker-grid" id="emojiPickerGrid" role="listbox" aria-label="Pilih emoji"></div>
          </div>
        </div>
        <div class="field">
          <label class="field-label">Nama Aplikasi</label>
          <input type="text" id="catName" value="${escapeHtml(app.name)}" placeholder="Contoh: Kasir Solo">
        </div>
        <div class="field">
          <label class="field-label">App Type (ID)</label>
          <input type="text" id="catAppType" value="${escapeHtml(app.appType || '')}" placeholder="rosok" ${isEdit ? 'readonly' : ''}>
        </div>
        <div class="field">
          <label class="field-label">Kode Produk</label>
          <input type="text" id="catKodeProduk" value="${escapeHtml(app.kodeProduk || '')}" placeholder="KSR">
        </div>
        <div class="field field-span-2">
          <label class="field-label">Deskripsi</label>
          <textarea id="catDesc" rows="3" placeholder="Deskripsi singkat untuk landing page">${escapeHtml(app.desc)}</textarea>
        </div>
      </div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Harga &amp; Kuota</div>
      ${app.appType === 'kaki5' ? '<small class="field-hint"><b>Sekali bayar · seumur hidup.</b> Lisensi berbayar kaki5 menempel ke Akun Kasol, bukan per perangkat. Perangkat tidak dibatasi; jumlah pengguna mengikuti batas di bawah. Tier gratis adalah kuota transaksi per bulan kalender.</small>' : ''}
      <div class="field-grid">
        <div class="field">
          <label class="field-label">Harga</label>
          <input type="number" id="catPrice" value="${app.price ?? ''}" min="0" step="5000" placeholder="Kosong = harga belum ditetapkan">
        </div>
        <div class="field">
          <label class="field-label">Harga Coret (opsional)</label>
          <input type="number" id="catPriceBefore" value="${app.priceBefore ?? ''}" min="0" step="5000" placeholder="Harga sebelum diskon">
        </div>
        <div class="field field-span-2">
          <label class="field-label">🎁 Kuota Transaksi Gratis /bulan (tier gratis POS)</label>
          <input type="number" id="catTxQuota" value="${escapeHtml(app.txQuota ?? '')}" min="0" step="10" placeholder="mis. 100">
          <small class="field-hint">Tier gratis = N transaksi selesai per bulan kalender, tanpa batas waktu. Kosong → default app (100). Diadjust per pelanggan lewat kartu Klien.</small>
        </div>
        <div class="field field-span-2">
          <label class="field-label">👥 Maksimal Pengguna per Akun — <b>berlaku untuk SEMUA akun</b></label>
          <input type="number" id="catMaxUsers" value="${app.maxUsers === null || app.maxUsers === undefined ? '' : escapeHtml(String(app.maxUsers))}" min="1" max="999" step="1" placeholder="Kosong = tanpa batas">
          <small class="field-hint">Berapa orang yang boleh memakai SATU akun aplikasi ini (pemilik + pegawai). <b>Kosongkan = tanpa batas.</b> Akun yang lisensinya belum aktif otomatis hanya untuk pemilik saja, berapa pun angka di sini. Kuota perangkat sudah tidak dipakai (<code>max_devices</code> hanya kolom warisan/legacy dan diabaikan sebagai batas aktif) — satu akun boleh dipasang di perangkat mana saja. <b>Mengubah angka ini akan dimintai konfirmasi saat Simpan.</b></small>
        </div>
        <div class="field">
          <label class="field-label">
            <input type="checkbox" id="catHot" ${app.hot ? 'checked' : ''}> Hot (tampilkan badge di landing)
          </label>
        </div>
        <div class="field">
          <label class="field-label">Order Index</label>
          <input type="number" id="catOrderIndex" value="${app.orderIndex || 0}" min="0" step="1">
        </div>
      </div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Klasifikasi &amp; Distribusi</div>
      <div class="field-grid">
        <div class="field">
          <label class="field-label">Kategori</label>
          <select id="catCategory">
            <option value="bisnis" ${app.category === 'bisnis' ? 'selected' : ''}>💼 Bisnis</option>
            <option value="institusi" ${app.category === 'institusi' ? 'selected' : ''}>🏛️ Institusi</option>
            <option value="kesehatan" ${app.category === 'kesehatan' ? 'selected' : ''}>🏥 Kesehatan</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label">Status Aplikasi</label>
          <select id="catStatus">
            <option value="live" ${app.status === 'live' ? 'selected' : ''}>● Live — rilis resmi</option>
            <option value="ready" ${app.status === 'ready' ? 'selected' : ''}>● Ready — siap dibuka</option>
            <option value="maintenance" ${app.status === 'maintenance' ? 'selected' : ''}>🛠 Maintenance — sedang perbaikan</option>
            <option value="development" ${app.status === 'development' ? 'selected' : ''}>◆ Development — belum rilis</option>
          </select>
          <small class="field-hint">Otomatis jadi "Development" jika Live &amp; Vercel kosong.</small>
        </div>
        <div class="field field-span-2">
          <label class="field-label">Domain Live (store_url)</label>
          <input type="url" id="catStoreUrl" value="${escapeHtml(app.storeUrl || '')}" placeholder="https://retail.kasirsolo.com">
          <small class="field-hint">Domain resmi aplikasi. Jika kosong → landing menampilkan status "Development".</small>
        </div>
        <div class="field field-span-2">
          <label class="field-label">Domain Vercel (vercel_url)</label>
          <input type="url" id="catVercelUrl" value="${escapeHtml(app.vercelUrl || '')}" placeholder="https://kasirsolo-retail.vercel.app">
          <small class="field-hint">Domain alternatif (opsional).</small>
        </div>
        <div class="field field-span-2">
          <label class="field-label">
            <input type="checkbox" id="catVisible" ${app.visible === false ? '' : 'checked'}> Tampilkan di landing page
          </label>
          <small class="field-hint">Matikan untuk menyembunyikan produk dari landing tanpa menghapusnya.</small>
        </div>
      </div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">🎬 Video Tutorial</div>
      <div class="field-grid">
        <div class="field field-span-2">
          <textarea id="catTutorials" rows="4" placeholder="Cara Buka/Tutup Kas | https://youtube.com/watch?v=xxxxxxxxxxx | 3:12${'' /* opsi: | deskripsi */}">${escapeHtml(tutorialsToLines(app.tutorials))}</textarea>
          <small class="field-hint">Satu video per baris: <b>Judul | URL | Durasi | Deskripsi</b>. Hanya YouTube yang render di aplikasi; lainnya dilewati. Muncul di tab 🎬 Video halaman Bantuan aplikasi ini.</small>
        </div>
      </div>
    </div>

    ${isEdit && GATE_APP_TYPES.includes(app.appType) ? `
    <div class="cd-sec" id="catGateSec">
      <div class="cd-sec-t">🔒 Kunci Fitur Aplikasi Ini</div>
      <div class="gate-list" id="catGateList">${gateEditorItems(app, idx)}</div>
      <small class="field-hint">Tiap fitur punya <b>dua saklar</b>: saklar <b>🔒 pertama = Kunci</b> (ON: butuh lisensi, muncul gate 🔒; OFF: nyala terus tanpa gate) dan saklar <b>🙈 kedua = Sembunyikan</b> (ON: menu tidak tampil sama sekali di aplikasi). Tersimpan langsung begitu saklar diklik, tidak perlu menekan Simpan.</small>
    </div>` : ''}

    ${isEdit ? `<div id="prodCodeSummaryWrap" data-idx="${idx}">${renderProductCodeSummary(app)}</div>` : ''}

    <div class="cd-actionbar">
      <button type="button" class="cd-ab-close" onclick="closeCatalogPage()" aria-label="Kembali ke daftar">✕</button>
      ${isEdit ? `<button type="button" class="btn btn-danger cd-ab-btn" onclick="deleteCatalogApp(${idx})">Hapus</button>` : ''}
      <button type="button" class="btn btn-primary cd-ab-btn" onclick="saveCatalogApp(${idx})">${isEdit ? 'Simpan' : 'Tambah'}</button>
    </div>
  `;

  flipCatalogEdit(true);

  // Focus first input
  setTimeout(() => document.getElementById('catName')?.focus(), 100);
};

/**
 * Kembali ke daftar katalog
 */
window.closeCatalogPage = function() {
  flipCatalogEdit(false);
};

/**
 * Save catalog app (create or update) → Supabase
 */
window.saveCatalogApp = async function(idx = null) {
  const appType = document.getElementById('catAppType')?.value.trim() || '';
  const kodeProduk = (document.getElementById('catKodeProduk')?.value.trim() || appType).toUpperCase();
  const icon = document.getElementById('catIcon')?.value.trim().slice(0, 4) || '📦';
  const name = document.getElementById('catName')?.value.trim() || 'Aplikasi Baru';
  const desc = document.getElementById('catDesc')?.value.trim() || '';
  const category = document.getElementById('catCategory')?.value || 'bisnis';
  const price = parseCatalogPrice(document.getElementById('catPrice')?.value);
  const priceBefore = parseCatalogPrice(document.getElementById('catPriceBefore')?.value);
  const hot = document.getElementById('catHot')?.checked || false;
  const orderIndex = parseInt(document.getElementById('catOrderIndex')?.value) || 0;
  const status = document.getElementById('catStatus')?.value || 'development';
  const storeUrl = document.getElementById('catStoreUrl')?.value.trim() || '';
  const vercelUrl = document.getElementById('catVercelUrl')?.value.trim() || '';
  const txQuotaRaw = document.getElementById('catTxQuota')?.value.trim() || '';
  const txQuota = txQuotaRaw ? Math.max(0, parseInt(txQuotaRaw, 10) || 0) : null;
  // Batas pengguna: kosong = tanpa batas (null di `products.max_users`).
  const maxUsersRaw = document.getElementById('catMaxUsers')?.value.trim() || '';
  let maxUsers = null;
  if (maxUsersRaw !== '') {
    const n = parseInt(maxUsersRaw, 10);
    if (!Number.isFinite(n) || n < 1 || n > 999) {
      showToast('Maksimal pengguna harus 1–999, atau kosongkan untuk tanpa batas', 3000, 'error');
      return;
    }
    maxUsers = n;
  }
  const tutorials = linesToTutorials(document.getElementById('catTutorials')?.value || '');
  const visible = document.getElementById('catVisible')?.checked ?? true;

  const isEdit = idx !== null;

  if (!isEdit && !appType) {
    showToast('App Type wajib diisi untuk produk baru', 2000, 'error');
    return;
  }

  // ── Konfirmasi perubahan BATAS PENGGUNA ──────────────────────────────────
  // `products.max_users` berlaku untuk SEMUA akun aplikasi ini dan langsung
  // dibaca klien lewat `app_add_member` (tanpa diterapkan per akun). Admin yang
  // cuma mau mengedit harga/nama tidak boleh mengubahnya tanpa sadar.
  const existing = isEdit ? (STATE.catalog || [])[idx] : null;
  const lamaLabel = maxUsersLabel(existing?.maxUsers ?? null);
  const baruLabel = maxUsersLabel(maxUsers);
  const kuotaBerubah = isEdit && lamaLabel !== baruLabel;
  if (kuotaBerubah) {
    let jumlahLisensi = null;
    try {
      const r = await supabaseFetch(`/rest/v1/licenses?product_id=eq.${encodeURIComponent(existing.id)}&select=id`);
      if (r.ok && Array.isArray(r.data)) jumlahLisensi = r.data.length;
    } catch { /* angka informatif saja — jangan gagalkan konfirmasi */ }
    const pesan =
      `Ubah batas pengguna "${name}" dari ${lamaLabel} menjadi ${baruLabel}?\n\n` +
      '⚠️ Angka ini BERLAKU UNTUK SEMUA AKUN aplikasi ini' +
      (jumlahLisensi === null ? '' : ` (${jumlahLisensi} lisensi terdaftar)`) +
      ' dan langsung berlaku tanpa perlu diterapkan satu per satu.\n\n' +
      '• Mengisi / menaikkan → pegawai baru boleh ditambahkan.\n' +
      '• Menurunkan → pegawai yang SUDAH terdaftar tidak dikeluarkan, tetapi penambahan pegawai baru ditolak sampai batasnya dinaikkan.\n' +
      '• Mengosongkan → tanpa batas, berapa pun pegawai boleh ditambahkan.\n' +
      '• Akun yang lisensinya belum aktif tetap hanya 1 orang (pemilik), berapa pun angkanya.\n\n' +
      'Lanjutkan simpan?';
    if (!(await confirmDialog(pesan))) {
      // Pulihkan HANYA field batas supaya tidak tersimpan tanpa sengaja pada
      // percobaan simpan berikutnya; edit field lain tetap utuh di form.
      const inp = document.getElementById('catMaxUsers');
      if (inp) {
        inp.value = (existing?.maxUsers === null || existing?.maxUsers === undefined)
          ? ''
          : String(existing.maxUsers);
      }
      showToast('Perubahan batas pengguna dibatalkan — tidak ada yang disimpan', 3000, 'info');
      return;
    }
  }

  const payload = {
    app_type: appType,
    kode_produk: kodeProduk || null,
    name: name,
    tagline: `${name} - Sistem Terbaik`,
    description: desc,
    price_label: price ? `Rp ${price.toLocaleString('id-ID')}` : null,
    price_before_label: price && priceBefore > price ? `Rp ${priceBefore.toLocaleString('id-ID')}` : null,
    // Fitur katalog diedit di Control desain; editor legacy ini tidak
    // mengeditnya, jadi nilai tersimpan dipertahankan (produk baru = []).
    features: Array.isArray(existing?.features) ? existing.features : [],
    icon: icon,
    // Warna/gambar thumbnail dipertahankan dari data tersimpan;
    // editor legacy ini tidak mengeditnya (Control desain yang mengedit).
    color: (STATE.catalog || [])[idx]?.color || '#F5821F',
    image_url: (STATE.catalog || [])[idx]?.imageUrl || null,
    order_index: orderIndex,
    visible: visible,
    status: status,
    store_url: storeUrl || null,
    vercel_url: vercelUrl || null,
    tx_quota: txQuota,
    // Batas pengguna (null = tanpa batas). `max_devices` sengaja TIDAK dikirim
    // lagi: kolomnya NOT NULL default 2 dan sudah tidak menahan apa pun, jadi
    // nilainya dibiarkan apa adanya (tidak ikut berubah setiap Simpan).
    max_users: maxUsers,
    tutorials: tutorials
  };

  try {
      let res;
      if (isEdit) {
        // UPDATE
        const app = (STATE.catalog || [])[idx];
        if (!app || !app.id) {
          showToast('Produk tidak ditemukan', 2000, 'error');
          return;
        }

        res = await supabaseFetch(`/rest/v1/products?id=eq.${app.id}`, {
          method: 'PATCH',
          data: payload,
          headers: { 'Prefer': 'return=representation' }
        });
      } else {
        // CREATE
        res = await supabaseFetch('/rest/v1/products', {
          method: 'POST',
          data: payload,
          headers: { 'Prefer': 'return=representation' }
        });
      }

      if (res.ok && Array.isArray(res.data) && res.data.length) {
        await refreshCatalogStateAfterWrite();
        showToast(
          kuotaBerubah
            ? `👥 Batas pengguna diset: ${baruLabel} — berlaku untuk semua akun`
            : (isEdit ? 'Aplikasi diperbarui' : 'Aplikasi ditambahkan'),
          kuotaBerubah ? 3500 : 2000, 'success'
        );
        closeCatalogPage();
      } else {
        console.error('Supabase save failed:', res.status, res.text);
        showToast(res.status === 409
          ? 'Kode produk sudah dipakai — ganti Kode Produk'
          : 'Gagal menyimpan ke Supabase', 2500, 'error');
      }
  } catch (error) {
    console.error('Error saving to Supabase:', error);
    showToast('Error: ' + error.message, 2000, 'error');
  }
};

/**
 * Delete catalog app → Supabase
 */
window.deleteCatalogApp = async function(idx) {
  if (!(await confirmDialog('Hapus aplikasi ini dari katalog?'))) return;

  const apps = STATE.catalog || [];
  if (!apps[idx]) return;

  const app = apps[idx];
  const name = app.name;

  try {
      const res = await supabaseFetch(`/rest/v1/products?id=eq.${app.id}`, {
        method: 'DELETE', headers: { Prefer: 'return=representation' }
      });
      if (res.ok && Array.isArray(res.data) && res.data.length) {
        await refreshCatalogStateAfterWrite();
        showToast(`${name} dihapus`, 2000, 'success');
        closeCatalogPage();
      } else {
        console.error('Supabase delete failed:', res.status, res.text);
        showToast('Gagal menghapus dari Supabase', 2000, 'error');
    }
  } catch (error) {
    console.error('Error deleting from Supabase:', error);
    showToast('Error: ' + error.message, 2000, 'error');
  }
};

/* ==================== TAB: HARDWARE & LAYANAN (site_content) ====================
 * Katalog terpusat di Supabase:
 *  - Software → tabel `products` (CRUD di atas, sinkron landing/shop)
 *  - Hardware → site_content key `hardware` (array) — dikonsumsi halaman /hardware company
 *  - Layanan  → site_content key `services` (array) — dikonsumsi section Jasa Digital company
 * Edit = baca array → ubah → tulis balik satu baris (PATCH/POST key=eq.<key>).
 */

const HW_CATS = [
  { key: 'ANDROID', label: 'POS Android' },
  { key: 'PC', label: 'Desktop PC' },
  { key: 'PERIPHERALS', label: 'Aksesoris' },
];
const hwCatLabel = (k) => (HW_CATS.find((c) => c.key === k) || {}).label || k || '—';

let catTab = 'software';
let hwItems = [];
let svcItems = [];
let hwLoadFailed = false;
let svcLoadFailed = false;
let ideLoadFailed = false;

function switchCatalogTab(tab) {
  catTab = tab;
  document.querySelectorAll('#catalogTabs .content-tab').forEach((b) => {
    const on = b.dataset.ctab === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  const vSw = document.getElementById('catViewSoftware');
  const vHw = document.getElementById('catViewHardware');
  const vSvc = document.getElementById('catViewLayanan');
  const vKode = document.getElementById('catViewKode');
  if (vSw) vSw.hidden = tab !== 'software';
  if (vHw) vHw.hidden = tab !== 'hardware';
  if (vSvc) vSvc.hidden = tab !== 'layanan';
  if (vKode) vKode.hidden = tab !== 'kode';
  if (tab === 'hardware') renderHw();
  if (tab === 'layanan') renderSvc();
  if (tab === 'kode') refreshCodesUI();
  renderTabCounts();
}
window.switchCatalogTab = switchCatalogTab;

/** Hitungan tab + garis ringkasan status per tab aktif */
function renderTabCounts() {
  const set = (id, n) => { const el = document.getElementById(id); if (el) el.textContent = n; };
  const sw = catalogAppsWithIde();
  set('catN-sw', sw.length);
  set('catN-hw', hwItems.length);
  set('catN-svc', svcItems.length);
  set('catN-kode', getCodesCount());

  const line = document.getElementById('catStatusLine');
  if (!line) return;
  if (catTab === 'kode') { line.innerHTML = getCodesLine(); return; }
  const byStatus = (list) => ({
    live: list.filter((x) => resolveProductStatus(x) === 'live').length,
    ready: list.filter((x) => resolveProductStatus(x) === 'ready').length,
    maintenance: list.filter((x) => resolveProductStatus(x) === 'maintenance').length,
    development: list.filter((x) => resolveProductStatus(x) === 'development').length
  });
  const chip = (n, label, cls) => n > 0 ? `<span class="cat-st"><i class="${cls}"></i>${n} ${label}</span>` : '';
  let list, total;
  if (catTab === 'hardware') { list = hwItems; total = hwItems.length; }
  else if (catTab === 'layanan') { list = svcItems; total = svcItems.length; }
  else { list = sw; total = sw.length; }
  const st = byStatus(list);
  line.innerHTML = chip(total, catTab === 'software' ? 'aplikasi' : catTab, '')
    + chip(st.live, 'live', 'is-live')
    + chip(st.ready, 'ready', 'is-ready')
    + chip(st.maintenance, 'maintenance', 'is-maint')
    + chip(st.development, 'development', 'is-dev');
}

/* ---- Helper site_content: baca & tulis satu koleksi ---- */
async function fetchCollection(key) {
  const res = await supabaseFetch(`/rest/v1/site_content?select=key,value&key=eq.${key}`);
  if (!res.ok || !Array.isArray(res.data)) throw new Error(`Gagal memuat ${key} (HTTP ${res.status})`);
  return res.data[0]?.value ?? null;
}

async function writeCollection(key, value) {
  const check = await supabaseFetch(`/rest/v1/site_content?select=key&key=eq.${key}`);
  if (!check.ok) throw new Error(`Gagal cek baris ${key} (HTTP ${check.status})`);
  if ((check.data || []).length) {
    const up = await supabaseFetch(`/rest/v1/site_content?key=eq.${key}`, {
      method: 'PATCH',
      data: { value },
      headers: { Prefer: 'return=representation' }
    });
    assertCatalogRow(up, `Gagal menyimpan ${key}`);
  } else {
    const ins = await supabaseFetch('/rest/v1/site_content', {
      method: 'POST',
      data: { key, value },
      headers: { Prefer: 'return=representation' }
    });
    assertCatalogRow(ins, `Gagal membuat baris ${key}`);
  }
}

/* ==================== TAB HARDWARE ==================== */

async function loadHw() {
  try {
    const v = await fetchCollection('hardware');
    hwItems = Array.isArray(v) ? v : [];
    hwLoadFailed = false;
  } catch (e) {
    console.error(e);
    hwLoadFailed = true; // data lama dipertahankan
    showToast('Hardware gagal dimuat — daftar bisa basi/kosong bukan karena tidak ada data', 3400, 'error');
  }
  if (catTab === 'hardware') renderHw();
  renderTabCounts();
  return !hwLoadFailed;
}
window.refreshHw = loadHw;

function renderHw() {
  const tbody = document.getElementById('hwTableBody');
  const grid = document.getElementById('hwCardList');
  const empty = document.getElementById('hwEmpty');
  if (!tbody || !grid || !empty) return;

  if (!hwItems.length) {
    tbody.innerHTML = '';
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  // ── Tabel (desktop) ──
  tbody.innerHTML = hwItems.map((p, i) => `
    <tr data-idx="${i}" data-id="${escapeHtml(String(p.id))}">
      <td><img class="hw-admin-thumb" src="${escapeHtml(p.image || '')}" alt="" loading="lazy" onerror="this.style.opacity=.15"></td>
      <td>
        <div class="ct-name">${escapeHtml(p.name || '—')}</div>
        <div class="ct-kode">${escapeHtml(p.weight || '—')}${p.dimensions ? ' · ' + escapeHtml(p.dimensions) : ''}</div>
      </td>
      <td><span class="tag-pill">${escapeHtml(hwCatLabel(p.category))}</span></td>
      <td class="ct-price">${catalogPriceLabel(p.price)}</td>
      <td>${p.tag ? `<span class="hot-badge">${escapeHtml(p.tag)}</span>` : '<span class="cell-sub">—</span>'}</td>
      <td class="ct-actions">
        <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); openHwPage(${i})" aria-label="Edit ${escapeHtml(p.name || '')}" title="Edit">${icon('pencil', 14)}</button>
        <button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); deleteHw(${i})" aria-label="Hapus ${escapeHtml(p.name || '')}" title="Hapus">${icon('trash', 14)}</button>
      </td>
    </tr>`).join('');
  tbody.querySelectorAll('tr').forEach((tr) => {
    tr.style.cursor = 'pointer';
    tr.addEventListener('click', () => openHwPage(parseInt(tr.dataset.idx)));
  });

  // ── Kartu (mobile) ──
  grid.innerHTML = hwItems.map((p, i) => `
    <div class="oc-row" data-idx="${i}" role="button" tabindex="0" aria-label="Edit ${escapeHtml(p.name || '')}">
      <div class="oc-ava oc-ava--img">${p.image ? `<img src="${escapeHtml(p.image)}" alt="" loading="lazy">` : '📦'}</div>
      <div class="oc-main">
        <div class="oc-name">${escapeHtml(p.name || '—')}</div>
        <div class="oc-sub">${escapeHtml(hwCatLabel(p.category))} · <span class="mono">${catalogPriceLabel(p.price)}</span></div>
      </div>
      <div class="oc-side">
        ${p.tag ? `<span class="hot-badge">${escapeHtml(p.tag)}</span>` : ''}
        <button type="button" class="oc-more" aria-label="Edit ${escapeHtml(p.name || '')}" title="Edit" onclick="event.stopPropagation(); openHwPage(${i})">${icon('pencil', 14)}</button>
      </div>
    </div>`).join('');
  grid.querySelectorAll('.oc-row').forEach((card) => {
    card.addEventListener('click', () => openHwPage(parseInt(card.dataset.idx)));
  });
}

const linesToList = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);

window.openHwPage = function (idx = null) {
  const isEdit = idx !== null;
  const p = isEdit ? hwItems[idx] : null;
  const nextId = isEdit ? p.id : Math.max(0, ...hwItems.map((x) => Number(x.id) || 0)) + 1;
  const page = document.getElementById('catalogEditPage');
  if (!page) return;

  page.innerHTML = `
    <div class="cd-head cd-head-sticky">
      <div class="cd-title"><h3>${isEdit ? 'Edit Hardware' : 'Tambah Hardware'}</h3></div>
    </div>
    <div class="panel">
      <div class="panel-body">
    <div class="field-grid">
      <div class="field">
        <label class="field-label">ID</label>
        <input type="number" id="hwId" value="${Number(nextId)}" readonly>
      </div>
      <div class="field">
        <label class="field-label">Kategori</label>
        <select id="hwCat">
          ${HW_CATS.map((c) => `<option value="${c.key}" ${p?.category === c.key ? 'selected' : ''}>${c.label}</option>`).join('')}
        </select>
      </div>
      <div class="field field-span-2">
        <label class="field-label">Nama Produk</label>
        <input id="hwName" value="${escapeHtml(p?.name || '')}" placeholder="MKS Fighter V1">
      </div>
      <div class="field">
        <label class="field-label">Harga (Rp)</label>
        <input type="number" id="hwPrice" value="${p?.price || ''}" min="0" step="50000" placeholder="Kosong = harga belum ditetapkan">
      </div>
      <div class="field">
        <label class="field-label">Tag (opsional)</label>
        <input id="hwTag" value="${escapeHtml(p?.tag || '')}" placeholder="BEST SELLER">
      </div>
      <div class="field field-span-2">
        <label class="field-label">Deskripsi singkat</label>
        <textarea id="hwDesc" rows="2" placeholder="Satu-dua kalimat untuk kartu produk">${escapeHtml(p?.desc || '')}</textarea>
      </div>
      <div class="field field-span-2">
        <label class="field-label">Review — "Kenapa Worth It?"</label>
        <textarea id="hwReview" rows="4" placeholder="Narasi jujur untuk halaman detail">${escapeHtml(p?.review || '')}</textarea>
      </div>
      <div class="field field-span-2">
        <label class="field-label">Foto Utama (URL)</label>
        <input type="url" id="hwImage" value="${escapeHtml(p?.image || '')}" placeholder="https://images.unsplash.com/...">
      </div>
      <div class="field field-span-2">
        <label class="field-label">Galeri (satu URL per baris)</label>
        <textarea id="hwGallery" rows="3">${escapeHtml((p?.gallery || []).join('\n'))}</textarea>
      </div>
      <div class="field field-span-2">
        <label class="field-label">Spesifikasi (satu per baris)</label>
        <textarea id="hwSpecs" rows="4" placeholder="Layar 10.1 Inch IPS">${escapeHtml((p?.specs || []).join('\n'))}</textarea>
      </div>
      <div class="field field-span-2">
        <label class="field-label">Isi Paket (satu per baris)</label>
        <textarea id="hwInBox" rows="3" placeholder="Unit Utama, Adaptor, ...">${escapeHtml((p?.inBox || []).join('\n'))}</textarea>
      </div>
      <div class="field">
        <label class="field-label">Berat</label>
        <input id="hwWeight" value="${escapeHtml(p?.weight || '')}" placeholder="2.5 Kg">
      </div>
      <div class="field">
        <label class="field-label">Dimensi</label>
        <input id="hwDim" value="${escapeHtml(p?.dimensions || '')}" placeholder="30 x 25 x 15 cm">
      </div>
    </div>
      </div>
    </div>

    <div class="cd-actionbar">
      <button type="button" class="cd-ab-close" onclick="closeHwPage()" aria-label="Kembali ke daftar">✕</button>
      ${isEdit ? `<button type="button" class="btn btn-danger cd-ab-btn" onclick="deleteHw(${idx})">Hapus</button>` : ''}
      <button type="button" class="btn btn-primary cd-ab-btn" onclick="saveHw(${idx})">${isEdit ? 'Simpan' : 'Tambah'}</button>
    </div>
  `;

  flipCatalogEdit(true);
  setTimeout(() => document.getElementById('hwName')?.focus(), 100);
};

window.closeHwPage = function () {
  flipCatalogEdit(false);
};

window.saveHw = async function (idx = null) {
  if (hwLoadFailed) { showToast('Hardware belum terbaca dari Supabase — muat ulang dulu, simpan diblokir agar koleksi live tidak tertimpa', 3800, 'error'); return; }
  const val = (id) => document.getElementById(id)?.value.trim() || '';
  const item = {
    id: Number(document.getElementById('hwId')?.value) || 0,
    name: val('hwName'),
    price: parseCatalogPrice(val('hwPrice')),
    category: document.getElementById('hwCat')?.value || 'ANDROID',
    tag: val('hwTag') || null,
    desc: val('hwDesc'),
    review: val('hwReview'),
    image: val('hwImage'),
    gallery: linesToList(val('hwGallery')),
    specs: linesToList(val('hwSpecs')),
    inBox: linesToList(val('hwInBox')),
    weight: val('hwWeight'),
    dimensions: val('hwDim'),
  };
  if (!item.name) { showToast('Nama produk wajib diisi', 2000, 'error'); return; }
  if (!item.image) { showToast('URL foto utama wajib diisi', 2000, 'error'); return; }

  const isEdit = idx !== null;
  const snapshot = [...hwItems];
  if (isEdit) hwItems[idx] = item; else hwItems.push(item);
  renderHw();

  try {
    await writeCollection('hardware', hwItems);
    showToast(isEdit ? 'Hardware diperbarui' : 'Hardware ditambahkan', 2000, 'success');
    closeHwPage();
  } catch (e) {
    console.error(e);
    hwItems = snapshot;
    renderHw();
    showToast(e.message, 3000, 'error');
  }
};

window.deleteHw = async function (idx) {
  if (hwLoadFailed) { showToast('Hardware belum terbaca — muat ulang dulu sebelum menghapus', 3200, 'error'); return; }
  const p = hwItems[idx];
  if (!p) return;
  if (!(await confirmDialog(`Hapus produk hardware "${p.name}"? Halaman /hardware akan berubah setelah deploy ulang.`))) return;
  const snapshot = [...hwItems];
  hwItems.splice(idx, 1);
  renderHw();
  try {
    await writeCollection('hardware', hwItems);
    showToast(`${p.name} dihapus`, 2000, 'success');
    closeHwPage();
  } catch (e) {
    console.error(e);
    hwItems = snapshot;
    renderHw();
    showToast(e.message, 3000, 'error');
  }
};

/* ==================== TAB LAYANAN ==================== */

async function loadSvc() {
  try {
    const v = await fetchCollection('services');
    svcItems = Array.isArray(v) ? v : [];
    svcLoadFailed = false;
  } catch (e) {
    console.error(e);
    svcLoadFailed = true;
    showToast('Layanan gagal dimuat — daftar bisa basi/kosong bukan karena tidak ada data', 3400, 'error');
  }
  if (catTab === 'layanan') renderSvc();
  renderTabCounts();
  return !svcLoadFailed;
}
window.refreshSvc = loadSvc;

function renderSvc() {
  const tbody = document.getElementById('svcTableBody');
  const grid = document.getElementById('svcCardList');
  const empty = document.getElementById('svcEmpty');
  if (!tbody || !grid || !empty) return;

  if (!svcItems.length) {
    tbody.innerHTML = '';
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  // ── Tabel (desktop) ──
  tbody.innerHTML = svcItems.map((s, i) => `
    <tr data-idx="${i}" data-id="${escapeHtml(s.id || '')}">
      <td><span class="tag-pill">${escapeHtml(s.id || '—')}</span></td>
      <td>
        <div class="ct-name">${escapeHtml(s.title || '—')}</div>
        <div class="ct-kode">${escapeHtml((s.desc || '').slice(0, 70))}${(s.desc || '').length > 70 ? '…' : ''}</div>
      </td>
      <td><span class="cell-sub">${escapeHtml(s.subtitle || '—')}</span></td>
      <td class="ct-actions">
        <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); openSvcPage(${i})" aria-label="Edit ${escapeHtml(s.title || '')}" title="Edit">${icon('pencil', 14)}</button>
        <button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); deleteSvc(${i})" aria-label="Hapus ${escapeHtml(s.title || '')}" title="Hapus">${icon('trash', 14)}</button>
      </td>
    </tr>`).join('');
  tbody.querySelectorAll('tr').forEach((tr) => {
    tr.style.cursor = 'pointer';
    tr.addEventListener('click', () => openSvcPage(parseInt(tr.dataset.idx)));
  });

  // ── Kartu (mobile) ──
  grid.innerHTML = svcItems.map((s, i) => `
    <div class="oc-row" data-idx="${i}" role="button" tabindex="0" aria-label="Edit ${escapeHtml(s.title || '')}">
      <div class="oc-ava">🛠️</div>
      <div class="oc-main">
        <div class="oc-name">${escapeHtml(s.title || '—')}</div>
        <div class="oc-sub">${escapeHtml(s.subtitle || '')}</div>
      </div>
      <div class="oc-side">
        <button type="button" class="oc-more" aria-label="Edit ${escapeHtml(s.title || '')}" title="Edit" onclick="event.stopPropagation(); openSvcPage(${i})">${icon('pencil', 14)}</button>
      </div>
    </div>`).join('');
  grid.querySelectorAll('.oc-row').forEach((card) => {
    card.addEventListener('click', () => openSvcPage(parseInt(card.dataset.idx)));
  });
}

window.openSvcPage = function (idx = null) {
  const isEdit = idx !== null;
  const s = isEdit ? svcItems[idx] : null;
  const page = document.getElementById('catalogEditPage');
  if (!page) return;

  page.innerHTML = `
    <div class="cd-head cd-head-sticky">
      <div class="cd-title"><h3>${isEdit ? 'Edit Layanan' : 'Tambah Layanan'}</h3></div>
    </div>
    <div class="panel">
      <div class="panel-body">
    <div class="field-grid">
      <div class="field">
        <label class="field-label">ID (slug, unik)</label>
        <input id="svcId" value="${escapeHtml(s?.id || '')}" placeholder="web" ${isEdit ? 'readonly' : ''}>
      </div>
      <div class="field">
        <label class="field-label">Subtitle</label>
        <input id="svcSubtitle" value="${escapeHtml(s?.subtitle || '')}" placeholder="Landing Page / Company Profile">
      </div>
      <div class="field field-span-2">
        <label class="field-label">Judul</label>
        <input id="svcTitle" value="${escapeHtml(s?.title || '')}" placeholder="Web Konversi Tinggi">
      </div>
      <div class="field field-span-2">
        <label class="field-label">Deskripsi</label>
        <textarea id="svcDesc" rows="4" placeholder="Narasi layanan untuk halaman utama">${escapeHtml(s?.desc || '')}</textarea>
      </div>
    </div>
      </div>
    </div>

    <div class="cd-actionbar">
      <button type="button" class="cd-ab-close" onclick="closeSvcPage()" aria-label="Kembali ke daftar">✕</button>
      ${isEdit ? `<button type="button" class="btn btn-danger cd-ab-btn" onclick="deleteSvc(${idx})">Hapus</button>` : ''}
      <button type="button" class="btn btn-primary cd-ab-btn" onclick="saveSvc(${idx})">${isEdit ? 'Simpan' : 'Tambah'}</button>
    </div>
  `;

  flipCatalogEdit(true);
  setTimeout(() => document.getElementById('svcTitle')?.focus(), 100);
};

window.closeSvcPage = function () {
  flipCatalogEdit(false);
};

window.saveSvc = async function (idx = null) {
  if (svcLoadFailed) { showToast('Layanan belum terbaca dari Supabase — muat ulang dulu, simpan diblokir agar koleksi live tidak tertimpa', 3800, 'error'); return; }
  const val = (id) => document.getElementById(id)?.value.trim() || '';
  const slugifyId = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const isEdit = idx !== null;
  const item = {
    id: isEdit ? svcItems[idx].id : (slugifyId(val('svcId')) || slugifyId(val('svcTitle'))),
    title: val('svcTitle'),
    subtitle: val('svcSubtitle'),
    desc: val('svcDesc'),
  };
  if (!item.title) { showToast('Judul layanan wajib diisi', 2000, 'error'); return; }
  if (!item.id) { showToast('ID layanan wajib diisi', 2000, 'error'); return; }
  if (!isEdit && svcItems.some((x) => x.id === item.id)) {
    showToast(`ID "${item.id}" sudah dipakai`, 2500, 'error');
    return;
  }

  const snapshot = [...svcItems];
  if (isEdit) svcItems[idx] = item; else svcItems.push(item);
  renderSvc();

  try {
    await writeCollection('services', svcItems);
    showToast(isEdit ? 'Layanan diperbarui' : 'Layanan ditambahkan', 2000, 'success');
    closeSvcPage();
  } catch (e) {
    console.error(e);
    svcItems = snapshot;
    renderSvc();
    showToast(e.message, 3000, 'error');
  }
};

window.deleteSvc = async function (idx) {
  if (svcLoadFailed) { showToast('Layanan belum terbaca — muat ulang dulu sebelum menghapus', 3200, 'error'); return; }
  const s = svcItems[idx];
  if (!s) return;
  if (!(await confirmDialog(`Hapus layanan "${s.title}"? Section Jasa Digital akan berubah setelah deploy ulang.`))) return;
  const snapshot = [...svcItems];
  svcItems.splice(idx, 1);
  renderSvc();
  try {
    await writeCollection('services', svcItems);
    showToast(`${s.title} dihapus`, 2000, 'success');
    closeSvcPage();
  } catch (e) {
    console.error(e);
    svcItems = snapshot;
    renderSvc();
    showToast(e.message, 3000, 'error');
  }
};

/* ==================== BLUEPRINT DI DALAM PRODUK IDE BISNIS (site_content.ide_bisnis_catalog) ====================
 * SEMUA manajemen Ide Bisnis — daftar blueprint, editor, harga, status,
 * pesanan & verifikasi — berada di dalam detail produk "Ide Bisnis" di tab
 * Software (openIdeProductPage). Tidak ada kartu/panel Ide Bisnis terpisah
 * di luar produk itu.
 * Manajemen katalog web Ide Bisnis dari Control.
 * - Keenam blueprint WAJIB punya entri kanonik berkunci stabil di sini.
 *   Blueprint tanpa entri Control tidak tampil sebagai produk jualan di web.
 * - Harga paket diisi nobi dari Control; null = belum diisi = belum bisa dibeli.
 *   Jangan mengarang harga di kode/seed.
 * - Jumlah bab dinamis per blueprint (chapterCount), bukan template 10 bab.
 * - Kontrol form custom (segmented/stepper), bukan select/checkbox/number bawaan.
 * Kontrak baca web: docs/13-ide-bisnis-catalog.md
 */
const IDE_COLLECTION_KEY = 'ide_bisnis_catalog';
const IDE_PACKAGES = [
  { key: 'blueprint', label: 'Blueprint Saja' },
  { key: 'blueprint_app', label: 'Blueprint + Aplikasi' },
  { key: 'blueprint_app_template', label: 'Blueprint + Aplikasi + Template Siap Pakai' }
];
const IDE_BUNDLE_APPS = ['kaki5', 'laundry', 'retail', 'rosok'];
const IDE_STATUSES = [
  { key: 'draft', label: 'Draft — tidak tampil' },
  { key: 'tampil', label: 'Tampil di katalog web' },
  { key: 'arsip', label: 'Arsip — tidak tampil' }
];
/* Entri kanonik: kunci/slug stabil, status draft, harga kosong sampai diisi dari Control.
   chapterCount awal mengikuti konteks bisnis dan dapat diubah nobi di editor. */
const IDE_CANONICAL = [
  { key: 'IB-SNACK-BOX', slug: 'snack-box-rumahan', name: 'Snack Box Rumahan', category: 'Kuliner', modalLabel: '±Rp3 jt (contoh awal)', place: 'Dari rumah', bundleApp: 'kaki5', chapterCount: 10, orderIndex: 1 },
  { key: 'IB-DIMSUM-FROZEN', slug: 'dimsum-frozen', name: 'Dimsum Frozen', category: 'Kuliner', modalLabel: '', place: 'Dari rumah', bundleApp: 'kaki5', chapterCount: 9, orderIndex: 2 },
  { key: 'IB-KOPI-GEROBAKAN', slug: 'kopi-gerobakan', name: 'Kopi Gerobakan', category: 'Kuliner', modalLabel: '', place: 'Gerobak / luar ruang', bundleApp: 'kaki5', chapterCount: 8, orderIndex: 3 },
  { key: 'IB-LAUNDRY-KILOAN', slug: 'laundry-kiloan', name: 'Laundry Kiloan', category: 'Jasa', modalLabel: '', place: 'Ruko / rumah', bundleApp: 'laundry', chapterCount: 11, orderIndex: 4 },
  { key: 'IB-TOKO-KELONTONG', slug: 'toko-kelontong-modern', name: 'Toko Kelontong Modern', category: 'Retail', modalLabel: '', place: 'Ruko / toko', bundleApp: 'retail', chapterCount: 9, orderIndex: 5 },
  { key: 'IB-AGEN-ROSOK', slug: 'agen-rosok', name: 'Agen Rosok', category: 'Jasa', modalLabel: '', place: 'Gudang / lapangan', bundleApp: 'rosok', chapterCount: 8, orderIndex: 6 }
];
let ideItems = [];

function ideEmptyPackages() {
  const out = {};
  IDE_PACKAGES.forEach((p) => { out[p.key] = { label: p.label, price: null, priceBefore: null }; });
  return out;
}
function ideNormalize(raw, canon) {
  const src = (raw && typeof raw === 'object') ? raw : {};
  const pkgs = ideEmptyPackages();
  IDE_PACKAGES.forEach((p) => {
    const v = (src.packages && typeof src.packages === 'object') ? src.packages[p.key] : null;
    if (v && typeof v === 'object') {
      pkgs[p.key] = {
        label: String(v.label || p.label),
        price: (v.price === null || v.price === undefined || v.price === '') ? null : Math.max(0, parseInt(v.price, 10) || 0),
        priceBefore: (v.priceBefore === null || v.priceBefore === undefined || v.priceBefore === '') ? null : Math.max(0, parseInt(v.priceBefore, 10) || 0)
      };
    }
  });
  const status = IDE_STATUSES.some((s) => s.key === src.status) ? src.status : 'draft';
  return {
    key: canon.key,
    slug: canon.slug,
    name: String(src.name || canon.name),
    description: String(src.description || ''),
    category: String(src.category || canon.category),
    modalLabel: String(src.modalLabel ?? canon.modalLabel ?? ''),
    place: String(src.place || canon.place),
    bundleApp: IDE_BUNDLE_APPS.includes(src.bundleApp) ? src.bundleApp : canon.bundleApp,
    // Turunan tetap kontrak bundle, bukan field harga: lisensi aplikasi bundle
    // sekali bayar seumur hidup. Entri lama tanpa field ini tetap dibaca sama.
    bundleLicense: 'once_pay_lifetime',
    chapterCount: Math.min(30, Math.max(1, parseInt(src.chapterCount, 10) || canon.chapterCount)),
    packages: pkgs,
    status,
    visible: status === 'tampil',
    orderIndex: Number.isFinite(Number(src.orderIndex)) ? Number(src.orderIndex) : canon.orderIndex,
    updatedAt: src.updatedAt || null
  };
}
/* Gabungkan data Control dengan enam entri kanonik: yang belum ada di Control
   muncul sebagai draft berkunci stabil, yang asing/tanpa kunci kanonik diabaikan. */
function ideMerge(stored) {
  const list = Array.isArray(stored) ? stored : [];
  return IDE_CANONICAL.map((canon) => ideNormalize(
    list.find((x) => x && (x.key === canon.key || x.slug === canon.slug)), canon
  )).sort((a, b) => a.orderIndex - b.orderIndex);
}
function ideHasPrice(item) {
  return IDE_PACKAGES.some((p) => item.packages[p.key].price !== null && item.packages[p.key].price > 0);
}
function idePriceSummary(item) {
  const parts = IDE_PACKAGES.map((p) => {
    const v = item.packages[p.key].price;
    return v === null ? '—' : formatRupiah(v);
  });
  return parts.join(' · ');
}

async function loadIde() {
  try {
    const stored = await fetchCollection(IDE_COLLECTION_KEY);
    ideItems = ideMerge(stored);
    ideLoadFailed = false;
  } catch (e) {
    console.error(e);
    ideLoadFailed = true;
    // JANGAN ganti dengan draft kanonik kosong: simpan sesudahnya akan
    // menimpa harga/status live di site_content. Data lama dipertahankan;
    // bila belum pernah termuat, tampilkan kanonik tapi simpan diblokir.
    if (!ideItems.length) ideItems = ideMerge(null);
    showToast('Katalog blueprint Ide Bisnis gagal dimuat — harga/status yang tampil bisa basi, simpan diblokir sampai muat ulang berhasil', 4000, 'error');
  }
  renderIde();
  renderTabCounts();
  if (catalogGrid) renderCatalog();
  const sub = await Promise.allSettled([loadIdePromos(), loadIdeOrders(), loadIdeCmsDocs()]);
  return !ideLoadFailed && sub.every((r) => r.status === 'fulfilled' && r.value !== false);
}
window.refreshIde = loadIde;

function ideStatusChip(item) {
  if (item.status === 'tampil') return '<span class="domain-chip domain-live">Tampil</span>';
  if (item.status === 'arsip') return '<span class="domain-chip domain-none">Arsip</span>';
  return '<span class="domain-chip domain-maint">Draft</span>';
}

function renderIde() {
  const summary = document.getElementById('ideSummary');
  if (summary) {
    const tampil = ideItems.filter((x) => x.status === 'tampil').length;
    const tanpaHarga = ideItems.filter((x) => !ideHasPrice(x)).length;
    const chip = (n, label, cls) => n > 0 ? `<span class="cat-st"><i class="${cls}"></i>${n} ${label}</span>` : '';
    summary.innerHTML = chip(ideItems.length, 'blueprint terhubung Control', '')
      + chip(tampil, 'tampil', 'is-live') + chip(ideItems.length - tampil, 'draft/arsip', 'is-dev')
      + chip(tanpaHarga, 'harga belum diisi', 'is-maint');
  }
  const tbody = document.getElementById('ideTableBody');
  const grid = document.getElementById('ideCardList');
  const empty = document.getElementById('ideEmpty');
  if (!tbody || !grid || !empty) return;
  if (!ideItems.length) { tbody.innerHTML = ''; grid.innerHTML = ''; empty.hidden = false; return; }
  empty.hidden = true;
  tbody.innerHTML = ideItems.map((s, i) => `
    <tr data-idx="${i}">
      <td><div class="ct-name">${escapeHtml(s.name)}</div><div class="ct-kode">${escapeHtml(s.key)} · ${escapeHtml(s.slug)}</div></td>
      <td><span class="tag-pill">${escapeHtml(s.category)}</span></td>
      <td>${escapeHtml(s.bundleApp)}<br><span class="badge gray" title="Paket bundle: lisensi aplikasi sekali bayar seumur hidup, menempel ke Akun Kasol. Perangkat tidak dibatasi; pengguna mengikuti katalog aplikasi.">Sekali bayar · seumur hidup</span></td>
      <td>${s.chapterCount} bab</td>
      <td class="ct-price">${escapeHtml(idePriceSummary(s))}</td>
      <td>${ideStatusChip(s)}</td>
      <td class="ct-actions">${s.key === 'IB-KOPI-GEROBAKAN' ? `<button type="button" class="btn btn-outline btn-sm" onclick="event.stopPropagation(); openKopiCmsPage()" aria-label="CMS konten ${escapeHtml(s.name)}" title="CMS konten">CMS</button> ` : ''}<button type="button" class="btn btn-outline btn-sm" onclick="event.stopPropagation(); openIdePage(${i})" aria-label="Edit ${escapeHtml(s.name)}" title="Edit">${icon('pencil', 14)}</button></td>
    </tr>`).join('');
  tbody.querySelectorAll('tr').forEach((tr) => tr.addEventListener('click', () => openIdePage(parseInt(tr.dataset.idx))));
  grid.innerHTML = ideItems.map((s, i) => `
    <div class="oc-row" data-idx="${i}" role="button" tabindex="0" aria-label="Edit ${escapeHtml(s.name)}">
      <div class="oc-ava">💡</div>
      <div class="oc-main"><div class="oc-name">${escapeHtml(s.name)}</div>
      <div class="oc-sub">${escapeHtml(s.key)} · bundle ${escapeHtml(s.bundleApp)} sekali bayar seumur hidup · ${s.chapterCount} bab · ${escapeHtml(idePriceSummary(s))}</div></div>
      <div class="oc-side">${ideStatusChip(s)}${s.key === 'IB-KOPI-GEROBAKAN' ? ` <button type="button" class="btn btn-outline btn-sm" onclick="event.stopPropagation(); openKopiCmsPage()">CMS</button>` : ''}</div>
    </div>`).join('');
  grid.querySelectorAll('.oc-row').forEach((card) => card.addEventListener('click', () => openIdePage(parseInt(card.dataset.idx))));
}

/* Segmented custom pengganti select/radio bawaan browser. */
function ideSeg(id, options, value) {
  return `<div class="ide-seg" id="${id}" role="radiogroup">${options.map((o) => {
    const v = typeof o === 'string' ? o : o.key;
    const label = typeof o === 'string' ? o : o.label;
    const on = v === value;
    return `<button type="button" class="ide-seg-btn${on ? ' active' : ''}" role="radio" aria-checked="${on}" data-value="${escapeHtml(v)}" onclick="ideSegPick(this)">${escapeHtml(label)}</button>`;
  }).join('')}</div>`;
}
window.ideSegPick = function (btn) {
  btn.parentElement.querySelectorAll('.ide-seg-btn').forEach((b) => {
    const on = b === btn;
    b.classList.toggle('active', on);
    b.setAttribute('aria-checked', String(on));
  });
};
function ideSegValue(id, fallback) {
  return document.querySelector(`#${id} .ide-seg-btn.active`)?.dataset.value || fallback;
}
window.ideChapterStep = function (delta) {
  const inp = document.getElementById('ideChapterCount');
  if (!inp) return;
  const n = Math.min(30, Math.max(1, (parseInt(inp.value, 10) || 1) + delta));
  inp.value = String(n);
};

window.openIdePage = function (idx) {
  const s = ideItems[idx];
  const page = document.getElementById('ideEditor');
  const list = document.getElementById('ideListWrap');
  if (!s || !page) return;
  page.innerHTML = `
    <div class="cd-head cd-head-sticky"><div class="cd-title"><h3>Edit Blueprint Ide Bisnis</h3></div></div>
    <div><div>
      <small class="field-hint">Kunci katalog <b>${escapeHtml(s.key)}</b> · slug <b>${escapeHtml(s.slug)}</b> — stabil, tidak diubah dari editor agar web selalu terhubung ke entri ini.</small>
      <div class="field-grid" style="margin-top:12px">
        <div class="field field-span-2"><label class="field-label" for="ideName">Nama blueprint</label>
          <input id="ideName" value="${escapeHtml(s.name)}"></div>
        <div class="field field-span-2"><label class="field-label" for="ideDesc">Deskripsi katalog web</label>
          <textarea id="ideDesc" rows="3" placeholder="Deskripsi singkat untuk katalog Ide Bisnis">${escapeHtml(s.description)}</textarea></div>
        <div class="field"><label class="field-label" for="ideCategory">Kategori</label>
          <input id="ideCategory" value="${escapeHtml(s.category)}" placeholder="Kuliner / Jasa / Retail"></div>
        <div class="field"><label class="field-label" for="ideModal">Label modal</label>
          <input id="ideModal" value="${escapeHtml(s.modalLabel)}" placeholder="mis. ±Rp3 jt — kosongkan bila belum pasti"></div>
        <div class="field"><label class="field-label" for="idePlace">Tempat menjalankan</label>
          <input id="idePlace" value="${escapeHtml(s.place)}" placeholder="Dari rumah / Gerobak / Ruko"></div>
        <div class="field"><label class="field-label">Jumlah bab (dinamis per blueprint)</label>
          <div class="ide-stepper">
            <button type="button" class="btn btn-outline btn-sm" onclick="ideChapterStep(-1)" aria-label="Kurangi bab">−</button>
            <input id="ideChapterCount" type="text" inputmode="numeric" value="${s.chapterCount}" aria-label="Jumlah bab">
            <button type="button" class="btn btn-outline btn-sm" onclick="ideChapterStep(1)" aria-label="Tambah bab">+</button>
          </div></div>
        <div class="field field-span-2"><label class="field-label">Software bundle</label>
          ${ideSeg('ideBundleApp', IDE_BUNDLE_APPS, s.bundleApp)}
          <small class="field-hint">Paket <b>Blueprint + Aplikasi</b> dan <b>+ Template</b>: lisensi aplikasi bundle <b>sekali bayar berlaku seumur hidup</b>, menempel ke Akun Kasol pembeli sesudah pembayaran terverifikasi. Perangkat tidak dibatasi; jumlah pengguna mengikuti katalog aplikasi. Aktivasi cukup login aplikasi bundle dengan akun yang sama, tanpa serial manual.</small></div>
        <div class="field field-span-2"><label class="field-label">Status tampil</label>
          ${ideSeg('ideStatus', IDE_STATUSES, s.status)}
          <small class="field-hint">Draft/arsip tidak tampil sebagai produk jualan. Tampil dengan harga kosong boleh dibaca, paketnya belum bisa dibeli.</small></div>
      </div>
      <div class="cd-sec-t" style="margin-top:16px">Harga paket — diisi dari Control</div>
      <small class="field-hint">Kosongkan bila belum ditentukan. Angka saja, tanpa titik/koma. Harga coret opsional dan harus lebih besar dari harga.</small>
      <div class="field-grid" style="margin-top:10px">
        ${IDE_PACKAGES.map((p) => `
          <div class="field"><label class="field-label" for="idePrice-${p.key}">${escapeHtml(p.label)} (Rp)</label>
            <input id="idePrice-${p.key}" type="text" inputmode="numeric" value="${s.packages[p.key].price ?? ''}" placeholder="Belum diisi"></div>
          <div class="field"><label class="field-label" for="idePriceBefore-${p.key}">Harga coret ${escapeHtml(p.label)} (Rp)</label>
            <input id="idePriceBefore-${p.key}" type="text" inputmode="numeric" value="${s.packages[p.key].priceBefore ?? ''}" placeholder="Opsional"></div>`).join('')}
      </div>
    </div></div>
    <div class="cd-actionbar">
      <button type="button" class="cd-ab-close" onclick="closeIdePage()" aria-label="Kembali ke daftar">✕</button>
      <button type="button" class="btn btn-primary cd-ab-btn" onclick="saveIde(${idx})">Simpan ke Control</button>
    </div>`;
  if (list) list.hidden = true;
  page.hidden = false;
  document.getElementById('ideEditor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => document.getElementById('ideName')?.focus(), 100);
};
window.closeIdePage = function () {
  const page = document.getElementById('ideEditor');
  const list = document.getElementById('ideListWrap');
  if (page) { page.hidden = true; page.innerHTML = ''; }
  if (list) list.hidden = false;
  renderIde();
};

function ideParsePrice(id, label) {
  const raw = (document.getElementById(id)?.value || '').replace(/[^\d]/g, '');
  if (raw === '') return null;
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${label} harus angka Rp yang valid atau kosong`);
  return n;
}

window.saveIde = async function (idx) {
  if (ideLoadFailed) { showToast('Blueprint belum terbaca dari Supabase — muat ulang dulu, simpan diblokir agar harga/status live tidak tertimpa draft kosong', 4200, 'error'); return; }
  const current = ideItems[idx];
  if (!current) return;
  const val = (id) => document.getElementById(id)?.value.trim() || '';
  let item;
  try {
    const packages = {};
    IDE_PACKAGES.forEach((p) => {
      const price = ideParsePrice(`idePrice-${p.key}`, `Harga ${p.label}`);
      const priceBefore = ideParsePrice(`idePriceBefore-${p.key}`, `Harga coret ${p.label}`);
      if (priceBefore !== null && (price === null || priceBefore <= price)) {
        throw new Error(`Harga coret ${p.label} harus lebih besar dari harganya`);
      }
      packages[p.key] = { label: p.label, price, priceBefore };
    });
    const chapterCount = parseInt(val('ideChapterCount'), 10);
    if (!Number.isFinite(chapterCount) || chapterCount < 1 || chapterCount > 30) {
      throw new Error('Jumlah bab harus 1–30');
    }
    item = ideNormalize({
      ...current,
      name: val('ideName'), description: val('ideDesc'), category: val('ideCategory'),
      modalLabel: val('ideModal'), place: val('idePlace'), chapterCount, packages,
      bundleApp: ideSegValue('ideBundleApp', current.bundleApp),
      status: ideSegValue('ideStatus', current.status),
      updatedAt: new Date().toISOString()
    }, IDE_CANONICAL.find((c) => c.key === current.key));
  } catch (e) { showToast(e.message, 3000, 'error'); return; }
  if (!item.name) { showToast('Nama blueprint wajib diisi', 2000, 'error'); return; }
  if (!item.category) { showToast('Kategori wajib diisi', 2000, 'error'); return; }

  const snapshot = ideItems;
  ideItems = ideItems.map((x, i) => (i === idx ? item : x));
  renderIde(); renderTabCounts();
  try {
    /* Tulis keenam entri sekaligus: koleksi Control selalu lengkap terhubung. */
    await writeCollection(IDE_COLLECTION_KEY, ideItems);
    showToast(`"${item.name}" tersimpan di katalog Control`, 2500, 'success');
    closeIdePage();
  } catch (e) {
    console.error(e);
    ideItems = snapshot;
    renderIde(); renderTabCounts();
    showToast(e.message, 3500, 'error');
  }
};



/* ==================== DETAIL PRODUK IDE BISNIS ====================
 * Dibuka dari baris/kartu produk "Ide Bisnis" di tab Software. Seluruh
 * manajemen web Ide Bisnis ada di halaman detail produk ini: identitas
 * produk ekosistem, daftar blueprint, editor harga/status per blueprint,
 * pesanan masuk & verifikasi pembayaran, penerbitan lisensi bundle.
 * Data blueprint tetap site_content.ide_bisnis_catalog dan pesanan tetap
 * ide_bisnis_orders; kontrak web tidak berubah. */
window.openIdeProductPage = function () {
  const app = ideProductApp();
  const page = document.getElementById('catalogEditPage');
  if (!page) return;
  page.innerHTML = `
    <div class="cd-head cd-head-sticky">
      <div class="cd-title"><h3>Produk Ide Bisnis</h3></div>
    </div>
    <div id="ideProductDetail">
    <div class="cd-sec">
      <div class="cd-sec-t">Identitas produk ekosistem</div>
      <small class="field-hint">Web Ide Bisnis adalah produk ekosistem Kasol di katalog Control, sejajar produk software lain. Daftar blueprint, harga, pesanan, dan verifikasi pembayaran web itu dikelola di dalam produk ini, di bawah identitas ini.</small>
      ${app.ideSynthetic ? `<small class="field-hint" style="display:block;margin-top:8px"><b>Belum tersimpan sebagai baris produk.</b> Baris ini belum tersimpan di database. Tekan <b>Simpan produk Ide Bisnis</b> untuk menyimpannya menjadi baris <b>products</b> (app_type <b>idebisnis</b>, kode <b>IDB</b>) di Supabase Control. Harga jualan tetap per blueprint, diisi di daftar blueprint di bawah.</small>` : ''}
      <div class="field-grid" style="margin-top:12px">
        <div class="field"><label class="field-label" for="ideProdName">Nama produk</label>
          <input id="ideProdName" value="${escapeHtml(app.name || 'Ide Bisnis')}"></div>
        <div class="field"><label class="field-label" for="ideProdStoreUrl">Domain web (store_url)</label>
          <input id="ideProdStoreUrl" value="${escapeHtml(app.storeUrl || '')}" placeholder="https://idebisnis.kasirsolo.com"></div>
        <div class="field field-span-2"><label class="field-label" for="ideProdDesc">Deskripsi produk</label>
          <textarea id="ideProdDesc" rows="3" placeholder="Deskripsi singkat produk Ide Bisnis">${escapeHtml(app.desc || '')}</textarea></div>
        <div class="field"><label class="field-label">Status produk</label>
          ${ideSeg('ideProdStatus', [
            { key: 'development', label: 'Development' },
            { key: 'ready', label: 'Ready' },
            { key: 'live', label: 'Live' },
            { key: 'maintenance', label: 'Maintenance' }
          ], app.status || 'development')}</div>
        <div class="field"><label class="field-label">Tampil di landing</label>
          ${ideSeg('ideProdVisible', [
            { key: 'sembunyi', label: 'Sembunyi' },
            { key: 'tampil', label: 'Tampil' }
          ], app.visible ? 'tampil' : 'sembunyi')}
          <small class="field-hint">Produk ini tidak punya harga tunggal; harga jualan adalah harga paket per blueprint di bawah.</small></div>
      </div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Blueprint web Ide Bisnis</div>
      <small class="field-hint">Sumber kebenaran katalog web Ide Bisnis. Keenam blueprint wajib punya entri di dalam produk ini; blueprint tanpa entri Control tidak tampil sebagai produk jualan. Harga diisi dari sini — kosong berarti paket belum bisa dibeli. Menyimpan blueprint menulis koleksi <b>site_content.ide_bisnis_catalog</b> di Supabase Control.</small>
      <div class="cat-statusline" id="ideSummary" style="margin-top:10px"></div>
      <div id="ideListWrap">
        <div class="catalog-table-wrap" style="margin-top:12px"><div class="table-scroll">
          <table class="data-table catalog-table"><thead><tr>
            <th>Blueprint</th><th>Kategori</th><th>Bundle</th><th>Bab</th><th>Harga paket</th><th>Status</th><th style="text-align:right">Aksi</th>
          </tr></thead><tbody id="ideTableBody"></tbody></table>
        </div></div>
        <div class="oc-list" id="ideCardList"></div>
        <div class="empty-state" id="ideEmpty" hidden>
          <div class="empty-ic">◧</div><div class="empty-t">Katalog blueprint belum dimuat</div>
          <div class="empty-d">Enam entri kanonik akan muncul sebagai draft di dalam produk ini; simpan satu entri untuk membuat koleksinya di Control.</div>
        </div>
      </div>
      <div id="ideEditor" hidden></div>
    </div>

    <div class="cd-sec" id="ideCmsDocsWrap">
      <div class="cd-sec-t">Dokumen CMS blueprint</div>
      <small class="field-hint">Semua dokumen di tabel <b>ide_bisnis_cms_documents</b>, termasuk blueprint di luar enam entri katalog (mis. draft Ayam Geprek). Draf hanya tampil di Control dan <b>tidak diterbitkan dari daftar ini</b>; yang bisa dilakukan di sini hanya menurunkan dokumen tayang kembali ke draf.</small>
      <div class="cat-statusline" id="ideCmsDocSummary" style="margin-top:10px"></div>
      <div class="oc-list" id="ideCmsDocList" style="margin-top:10px"></div>
      <div class="empty-state" id="ideCmsDocEmpty" hidden>
        <div class="empty-ic">📝</div><div class="empty-t" id="ideCmsDocEmptyTitle">Belum ada dokumen CMS</div>
        <div class="empty-d" id="ideCmsDocEmptyDesc">Dokumen CMS blueprint akan muncul di sini.</div>
      </div>
    </div>

    <div class="cd-sec" id="ideCmsWrap" hidden></div>

    <div class="cd-sec" id="idePromosWrap">
      <div class="cd-sec-t">Kode promo</div>
      <small class="field-hint">Kode promo checkout web Ide Bisnis dikelola di dalam produk ini. Validasi dan hitung diskon dilakukan server saat checkout; kode nonaktif, kedaluwarsa, di luar cakupan, atau kuotanya habis ditolak generik.</small>
      <div class="cat-statusline" id="idePromoSummary" style="margin-top:10px"></div>
      <small class="field-hint">Tambah/ubah kode lewat form kode universal di tab Promo &amp; Referral produk ini.</small>
      <div class="oc-list" id="idePromoList" style="margin-top:10px"></div>
      <div class="empty-state" id="idePromoEmpty" hidden>
        <div class="empty-ic">🎟️</div><div class="empty-t" id="idePromoEmptyTitle">Belum ada kode promo</div>
        <div class="empty-d" id="idePromoEmptyDesc">Buat kode promo pertama lewat form kode universal di tab Promo & Referral.</div>
      </div>
    </div>

    <div class="cd-sec" id="ideOrdersWrap">
      <div class="cd-sec-t">Pesanan masuk &amp; verifikasi pembayaran</div>
      <small class="field-hint">Pesanan checkout web Ide Bisnis beserta bukti bayarnya mengalir ke produk ini untuk diverifikasi admin. Data dibaca dari tabel <b>ide_bisnis_orders</b>. Pesanan paket bundle yang terverifikasi menerbitkan lisensi aplikasi <b>sekali bayar seumur hidup</b> ke Akun Kasol pembeli; status lisensinya tampil di baris pesanan.</small>
      <div class="cat-statusline" id="ideOrderSummary" style="margin-top:10px"></div>
      <div class="oc-list" id="ideOrderList" style="margin-top:10px"></div>
      <div class="empty-state" id="ideOrderEmpty" hidden>
        <div class="empty-ic">◧</div><div class="empty-t" id="ideOrderEmptyTitle">Belum ada pesanan masuk</div>
        <div class="empty-d" id="ideOrderEmptyDesc">Pesanan dari checkout web Ide Bisnis akan muncul di dalam produk ini.</div>
      </div>
    </div>
    </div>

    <div class="cd-actionbar">
      <button type="button" class="cd-ab-close" onclick="closeCatalogPage()" aria-label="Kembali ke daftar produk">✕</button>
      <button type="button" class="btn btn-primary cd-ab-btn" onclick="saveIdeProduct()">${app.ideSynthetic ? 'Simpan produk Ide Bisnis' : 'Simpan produk'}</button>
    </div>`;
  flipCatalogEdit(true);
  if (ideItems.length) { renderIde(); renderIdePromos(); renderIdeOrders(); renderIdeCmsDocs(); if (idePromosState === 'belum-dimuat') loadIdePromos(); if (ideCmsDocsState === 'belum-dimuat') loadIdeCmsDocs(); }
  else loadIde();
};

/* Simpan identitas produk Ide Bisnis sebagai baris products (hanya saat
   nobi menekan tombolnya). Harga produk tidak dikirim/dikarang: harga
   jualan adalah harga paket per blueprint di koleksi katalog. */
/* CMS konten Kopi Gerobakan: dibuka dari tombol CMS di baris blueprint
   Kopi, tampil di dalam produk Ide Bisnis ini juga. */
window.openKopiCmsPage = function () {
  const wrap = document.getElementById('ideCmsWrap');
  if (!wrap) { openIdeProductPage(); requestAnimationFrame(() => window.openKopiCmsPage()); return; }
  wrap.hidden = false;
  openKopiCms(wrap, () => { wrap.hidden = true; wrap.innerHTML = ''; });
  wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

window.saveIdeProduct = async function () {
  const app = ideProductApp();
  const name = document.getElementById('ideProdName')?.value.trim() || 'Ide Bisnis';
  const desc = document.getElementById('ideProdDesc')?.value.trim() || '';
  const storeUrl = document.getElementById('ideProdStoreUrl')?.value.trim() || '';
  const status = ideSegValue('ideProdStatus', app.status || 'development');
  const visible = ideSegValue('ideProdVisible', app.visible ? 'tampil' : 'sembunyi') === 'tampil';
  const payload = {
    app_type: IDE_PRODUCT_APP_TYPE,
    kode_produk: 'IDB',
    name,
    tagline: `${name} - Sistem Terbaik`,
    description: desc,
    // Fitur katalog diedit di Control desain; dipertahankan apa adanya.
    features: Array.isArray(app.features) ? app.features : [],
    icon: app.icon || '💡',
    color: app.color || '#F5821F',
    image_url: app.imageUrl || null,
    order_index: app.orderIndex ?? (STATE.catalog || []).length,
    visible,
    status,
    store_url: storeUrl || null,
    vercel_url: app.vercelUrl || null,
    tx_quota: null,
    max_users: null,
    tutorials: Array.isArray(app.tutorials) ? app.tutorials : []
  };
  try {
    const res = app.id
      ? await supabaseFetch(`/rest/v1/products?id=eq.${app.id}`, { method: 'PATCH', data: payload, headers: { Prefer: 'return=representation' } })
      : await supabaseFetch('/rest/v1/products', { method: 'POST', data: payload, headers: { Prefer: 'return=representation' } });
    if (!res.ok || !Array.isArray(res.data) || !res.data.length) {
      showToast(res.status === 409 ? 'Kode produk IDB sudah dipakai — periksa katalog' : 'Gagal menyimpan produk Ide Bisnis (HTTP ' + res.status + ')', 3000, 'error');
      return;
    }
    await refreshCatalogStateAfterWrite();
    showToast('Produk Ide Bisnis tersimpan di katalog Control', 2500, 'success');
    openIdeProductPage();
  } catch (e) {
    console.error(e);
    showToast('Error: ' + e.message, 2500, 'error');
  }
};


/* ==================== DOKUMEN CMS IDE BISNIS (ide_bisnis_cms_documents) ====================
 * Daftar semua dokumen CMS blueprint di dalam produk Ide Bisnis, termasuk
 * dokumen di luar enam blueprint katalog (draft Ayam Geprek). Skema:
 * id/slug/title/status('draft'|'published')/content/meta — content privat
 * sengaja tidak ditarik untuk daftar ini. Status: draf TIDAK diterbitkan dari
 * sini (keputusan tayang tetap jalur CMS pemilik) — satu-satunya update
 * aman = menurunkan tayang/published kembali ke draf/draft secara
 * kondisional pada status asal. */
let ideCmsDocs = [];
let ideCmsDocsState = 'belum-dimuat'; // belum-dimuat | siap | gagal
const IDE_CMS_DRAFT_STATUSES = new Set(['draft', 'draf']);
const IDE_CMS_UNPUBLISH = { tayang: 'draf', published: 'draft' };

function ideCmsDocStatus(doc) {
  return String(doc?.status || '').trim().toLowerCase();
}
function ideCmsDocTitle(doc) {
  const raw = doc?.title || doc?.name || doc?.judul || doc?.blueprint_name
    || doc?.slug || doc?.blueprint_slug || doc?.blueprint_key || doc?.id || 'Dokumen CMS';
  return String(raw).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
async function loadIdeCmsDocs() {
  const res = await supabaseFetch('/rest/v1/ide_bisnis_cms_documents?select=id,slug,title,status,created_at,updated_at&order=updated_at.desc&limit=200')
    .catch(() => null);
  if (!res || !res.ok || !Array.isArray(res.data)) {
    ideCmsDocsState = 'gagal'; // daftar lama dipertahankan
    renderIdeCmsDocs();
    return false;
  }
  ideCmsDocs = [...res.data].sort((a, b) =>
    String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || '')));
  ideCmsDocsState = 'siap';
  renderIdeCmsDocs();
  return true;
}
window.refreshIdeCmsDocs = loadIdeCmsDocs;

function renderIdeCmsDocs() {
  const list = document.getElementById('ideCmsDocList');
  const empty = document.getElementById('ideCmsDocEmpty');
  const summary = document.getElementById('ideCmsDocSummary');
  if (!list || !empty) return;
  const nDraf = ideCmsDocs.filter((d) => IDE_CMS_DRAFT_STATUSES.has(ideCmsDocStatus(d))).length;
  const nTayang = ideCmsDocs.filter((d) => ideCmsDocStatus(d) in IDE_CMS_UNPUBLISH).length;
  if (summary) {
    summary.innerHTML = ideCmsDocsState === 'gagal'
      ? '<span class="cat-st"><i class="is-maint"></i>⚠️ dokumen CMS gagal dimuat/basi</span>'
      : ideCmsDocsState === 'siap'
      ? `<span class="cat-st"><i></i>${ideCmsDocs.length} dokumen CMS</span>`
        + (nDraf ? `<span class="cat-st"><i class="is-maint"></i>${nDraf} draf</span>` : '')
        + (nTayang ? `<span class="cat-st"><i class="is-live"></i>${nTayang} tayang</span>` : '')
      : '';
  }
  if (!ideCmsDocs.length) {
    list.innerHTML = '';
    empty.hidden = false;
    const t = document.getElementById('ideCmsDocEmptyTitle');
    const d = document.getElementById('ideCmsDocEmptyDesc');
    if (ideCmsDocsState === 'gagal') {
      if (t) t.textContent = 'Dokumen CMS belum terbaca';
      if (d) d.textContent = 'Tabel ide_bisnis_cms_documents belum bisa dibaca dari Supabase Control (periksa allowlist proxy/koneksi), lalu muat ulang produk ini. Kosong di sini bukan berarti tidak ada dokumen.';
    } else if (ideCmsDocsState === 'belum-dimuat') {
      if (t) t.textContent = 'Memuat dokumen CMS…';
      if (d) d.textContent = 'Daftar draf/tayang sedang diambil dari Supabase Control.';
    } else {
      if (t) t.textContent = 'Belum ada dokumen CMS';
      if (d) d.textContent = 'Dokumen CMS blueprint akan muncul di sini.';
    }
    return;
  }
  empty.hidden = true;
  list.innerHTML = ideCmsDocs.map((doc, i) => {
    const status = ideCmsDocStatus(doc);
    const isDraft = IDE_CMS_DRAFT_STATUSES.has(status);
    const isLive = status in IDE_CMS_UNPUBLISH;
    const chip = isLive
      ? '<span class="domain-chip domain-live">Tayang</span>'
      : isDraft
      ? '<span class="domain-chip domain-maint">Draf</span>'
      : `<span class="domain-chip domain-none">${escapeHtml(doc.status || 'tanpa status')}</span>`;
    const ref = doc.slug || doc.blueprint_slug || doc.blueprint_key || '';
    const updated = doc.updated_at || doc.created_at || '';
    return `
    <div class="oc-row" style="cursor:default">
      <div class="oc-ava">📝</div>
      <div class="oc-main">
        <div class="oc-name">${escapeHtml(ideCmsDocTitle(doc))}</div>
        <div class="oc-sub">${ref ? escapeHtml(String(ref)) + ' · ' : ''}${isDraft ? 'Draf — hanya di Control, tidak diterbitkan dari daftar ini' : isLive ? 'Tayang — dibaca pembeli; menurunkan ke draf tidak menarik versi tayang terakhir dari site_content' : 'Status tidak dikenal — hanya dibaca'}${updated ? ' · ' + escapeHtml(String(updated).slice(0, 16).replace('T', ' ')) : ''}</div>
      </div>
      <div class="oc-side" style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        ${chip}
        ${isLive && doc.id ? `<button type="button" class="btn btn-outline btn-sm" onclick="ideCmsDocUnpublish(${i}, this)">Turunkan ke draf</button>` : ''}
      </div>
    </div>`;
  }).join('');
}

window.ideCmsDocUnpublish = async function (idx, btn) {
  const doc = ideCmsDocs[idx];
  const status = ideCmsDocStatus(doc);
  const target = IDE_CMS_UNPUBLISH[status];
  if (!doc || !doc.id || !target) return;
  if (btn.dataset.armed !== '1') {
    btn.dataset.armed = '1';
    btn.textContent = 'Yakin turunkan ke draf?';
    setTimeout(() => { if (btn.isConnected) { btn.dataset.armed = ''; renderIdeCmsDocs(); } }, 4000);
    return;
  }
  btn.disabled = true;
  try {
    // Kondisional pada status asal; hanya field status yang ditulis.
    const res = await supabaseFetch(
      `/rest/v1/ide_bisnis_cms_documents?id=eq.${encodeURIComponent(doc.id)}&status=eq.${encodeURIComponent(doc.status)}`, {
      method: 'PATCH',
      data: { status: target },
      headers: { Prefer: 'return=representation' }
    }).catch(() => null);
    if (!res || !res.ok || !(res.data || []).length) {
      throw new Error('Status dokumen sudah berubah di server / gagal diturunkan — muat ulang');
    }
    showToast(`"${ideCmsDocTitle(doc)}" diturunkan ke draf — versi tayang terakhir di site_content belum ditarik`, 4200, 'success');
    await loadIdeCmsDocs();
  } catch (e) {
    showToast(e.message || 'Gagal menurunkan dokumen ke draf', 3600, 'error');
    btn.disabled = false;
    btn.dataset.armed = '';
    renderIdeCmsDocs();
  }
};

/* ==================== KODE PROMO IDE BISNIS (ide_bisnis_promos) ====================
 * Dikelola admin di dalam produk Ide Bisnis, sejajar daftar blueprint dan
 * pesanan. Validasi + hitung diskon hanya server-side di Edge Function
 * ide-bisnis-orders; tabel RLS default deny, anon tidak bisa membaca kode.
 * Awal kosong — tidak ada kode promo aktif yang dikarang di kode/seed.
 * Kontrol custom (segmented/toggle), bukan select/checkbox/date bawaan.
 */
let idePromos = [];
let idePromosState = 'belum-dimuat'; // belum-dimuat | siap | gagal
const IDE_PROMO_COLS = 'id,created_at,updated_at,code,description,discount_type,discount_value,max_discount,min_amount,starts_at,ends_at,quota,per_account_limit,used_count,active,blueprint_keys,package_keys';

async function loadIdePromos() {
  const res = await supabaseFetch(
    `/rest/v1/ide_bisnis_promos?select=${IDE_PROMO_COLS}&order=created_at.desc&limit=200`
  ).catch(() => null);
  if (!res || !res.ok || !Array.isArray(res.data)) {
    idePromosState = 'gagal'; // daftar lama dipertahankan
    renderIdePromos();
    return false;
  }
  idePromos = res.data;
  idePromosState = 'siap';
  renderIdePromos();
  return true;
}
window.refreshIdePromos = loadIdePromos;

function idePromoDiscountLabel(p) {
  if (p.discount_type === 'percent') {
    return `Diskon ${p.discount_value}%` + (p.max_discount ? ` maks ${formatRupiah(p.max_discount)}` : '');
  }
  return `Diskon ${formatRupiah(p.discount_value)}`;
}
function idePromoScopeLabel(p) {
  const bp = Array.isArray(p.blueprint_keys) && p.blueprint_keys.length
    ? p.blueprint_keys.map((k) => (ideItems.find((x) => x.key === k) || {}).name || k).join(', ')
    : 'Semua blueprint';
  const pk = Array.isArray(p.package_keys) && p.package_keys.length
    ? p.package_keys.map((k) => (IDE_PACKAGES.find((x) => x.key === k) || {}).label || k).join(', ')
    : 'Semua paket';
  return `${bp} · ${pk}`;
}

function renderIdePromos() {
  const list = document.getElementById('idePromoList');
  const empty = document.getElementById('idePromoEmpty');
  const summary = document.getElementById('idePromoSummary');
  if (!list || !empty) return;
  const aktif = idePromos.filter((p) => p.active).length;
  if (summary) {
    summary.innerHTML = idePromosState === 'gagal'
      ? '<span class="cat-st"><i class="is-maint"></i>⚠️ kode promo gagal dimuat/basi</span>'
      : idePromosState === 'siap'
      ? `<span class="cat-st"><i></i>${idePromos.length} kode promo</span>`
        + (aktif ? `<span class="cat-st"><i class="is-live"></i>${aktif} aktif</span>` : '')
      : '';
  }
  if (!idePromos.length) {
    list.innerHTML = '';
    empty.hidden = false;
    const t = document.getElementById('idePromoEmptyTitle');
    const d = document.getElementById('idePromoEmptyDesc');
    if (idePromosState === 'gagal') {
      if (t) t.textContent = 'Kode promo belum terbaca';
      if (d) d.textContent = 'Tabel kode promo belum bisa dibaca dari Supabase Control. Periksa koneksi/proxy Control, lalu muat ulang produk ini.';
    } else {
      if (t) t.textContent = 'Belum ada kode promo';
      if (d) d.textContent = 'Buat kode promo pertama lewat form kode universal di tab Promo & Referral. Kode yang dibuat nonaktif tidak bisa dipakai checkout.';
    }
    return;
  }
  empty.hidden = true;
  list.innerHTML = idePromos.map((p, i) => `
    <div class="oc-row" style="cursor:default">
      <div class="oc-ava">🎟️</div>
      <div class="oc-main">
        <div class="oc-name">${escapeHtml(p.code)} · ${escapeHtml(idePromoDiscountLabel(p))}</div>
        <div class="oc-sub">${escapeHtml(p.description || 'Tanpa deskripsi')} · min ${formatRupiah(p.min_amount || 0)} · terpakai ${p.used_count || 0}${p.quota ? ' / ' + p.quota : ''} · maks ${p.per_account_limit || 1}× per akun</div>
        <div class="oc-sub">${escapeHtml(idePromoScopeLabel(p))}${p.starts_at || p.ends_at ? ' · ' + escapeHtml(String(p.starts_at || '').slice(0, 16).replace('T', ' ')) + ' s/d ' + escapeHtml(String(p.ends_at || '').slice(0, 16).replace('T', ' ')) : ''}</div>
      </div>
      <div class="oc-side" style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        ${p.active ? '<span class="domain-chip domain-live">Aktif</span>' : '<span class="domain-chip domain-none">Nonaktif</span>'}
      </div>
    </div>`).join('');
}

/* Form kode promo lama dihapus (13 Des 2026): satu-satunya form adalah
   form kode universal frontend desain (universalCodeConfig). */


/* ==================== PESANAN IDE BISNIS (ide_bisnis_orders) ====================
 * Aliran data checkout web Ide Bisnis ke Control, tetap di dalam detail
 * produk Ide Bisnis. Sumber: tabel ide_bisnis_orders (migrasi diterapkan
 * 2026-12-11 atas persetujuan nobi). Bila data belum terbaca, bagian ini
 * tampil kosong apa adanya. Bukti bayar privat di bucket
 * `bukti` dengan path
 * ide-bisnis/<gid>/<orderId>/... dibuka lewat signed URL berumur pendek
 * sesudah proxy memverifikasi proof_path milik pesanan itu.
 */
let ideOrders = [];
let ideOrdersState = 'belum-dimuat'; // belum-dimuat | siap | belum-aktif
let ideOrderLicenses = new Map();
let ideOrderLicensesState = 'belum-dimuat'; // belum-dimuat | siap | gagal

const IDE_ORDER_STATUSES = {
  menunggu_pembayaran: 'Menunggu pembayaran',
  menunggu_verifikasi: 'Menunggu verifikasi',
  terverifikasi: 'Terverifikasi',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan'
};
const IDE_BUNDLE_PACKAGES = new Set(['blueprint_app', 'blueprint_app_template']);

function ideOrderBundleApp(o) {
  const fromOrder = String((o && o.bundle_app) || '').trim();
  if (IDE_BUNDLE_APPS.includes(fromOrder)) return fromOrder;
  const item = ideItems.find((x) => x.key === (o && o.blueprint_key));
  return item && IDE_BUNDLE_APPS.includes(item.bundleApp) ? item.bundleApp : '';
}
function ideOrderIsBundle(o) {
  return !!o && IDE_BUNDLE_PACKAGES.has(o.package_key) && !!ideOrderBundleApp(o);
}
function ideLicenseMapKey(gid, appType) {
  return String(gid || '') + '|' + String(appType || '');
}
function ideOrderLicense(o) {
  if (!ideOrderIsBundle(o)) return null;
  return ideOrderLicenses.get(ideLicenseMapKey(o.global_identity_id, ideOrderBundleApp(o))) || null;
}
function ideLicenseIsLifetimeActive(lic) {
  return !!lic && lic.status === 'active' && !lic.expires_at;
}
function ideOrderLicenseLabel(o) {
  if (!ideOrderIsBundle(o)) return '';
  const app = ideOrderBundleApp(o);
  const lic = ideOrderLicense(o);
  if (ideLicenseIsLifetimeActive(lic)) {
    return `Lisensi bundle ${app}: aktif sekali bayar seumur hidup (Akun Kasol)`;
  }
  if (o.status === 'terverifikasi') {
    return ideOrderLicensesState === 'gagal'
      ? `Lisensi bundle ${app}: status belum terbaca — muat ulang sebelum menerbitkan`
      : `Lisensi bundle ${app}: belum diterbitkan`;
  }
  if (o.status === 'ditolak' || o.status === 'dibatalkan') {
    return `Lisensi bundle ${app}: tidak diterbitkan (${IDE_ORDER_STATUSES[o.status].toLowerCase()})`;
  }
  return `Lisensi bundle ${app}: diterbitkan sesudah verifikasi`;
}

async function loadIdeOrderLicenses() {
  const bundleOrders = ideOrders.filter(ideOrderIsBundle);
  if (!bundleOrders.length) {
    ideOrderLicenses = new Map();
    ideOrderLicensesState = 'siap';
    return;
  }
  const gids = [...new Set(bundleOrders.map((o) => String(o.global_identity_id || '')).filter(Boolean))];
  const apps = [...new Set(bundleOrders.map(ideOrderBundleApp).filter(Boolean))];
  if (!gids.length || !apps.length) {
    ideOrderLicensesState = 'gagal';
    return;
  }
  const quoted = (values) => values.map((v) => '"' + String(v).replace(/"/g, '') + '"').join(',');
  const res = await supabaseFetch(
    '/rest/v1/licenses?select=id,global_identity_id,product_id,app_type,outlet_ref,status,expires_at,created_at'
    + `&global_identity_id=in.(${quoted(gids)})`
    + `&app_type=in.(${quoted(apps)})`
    + '&order=created_at.asc&limit=500'
  ).catch(() => null);
  if (!res || !res.ok || !Array.isArray(res.data)) {
    ideOrderLicensesState = 'gagal'; // peta lama dipertahankan
    return;
  }
  ideOrderLicenses = new Map();
  // Satu status per akun+aplikasi: utamakan lisensi aktif seumur hidup, lalu
  // outlet kosong (jalur bundle Ide Bisnis), lalu baris tertua.
  const rank = (lic) => [
    ideLicenseIsLifetimeActive(lic) ? 0 : 1,
    lic.status === 'active' ? 0 : 1,
    lic.outlet_ref ? 1 : 0,
    String(lic.created_at || '')
  ];
  res.data.forEach((lic) => {
    const key = ideLicenseMapKey(lic.global_identity_id, lic.app_type);
    const prev = ideOrderLicenses.get(key);
    if (!prev || JSON.stringify(rank(lic)) < JSON.stringify(rank(prev))) {
      ideOrderLicenses.set(key, lic);
    }
  });
  ideOrderLicensesState = 'siap';
}

async function loadIdeOrders() {
  const res = await supabaseFetch(
    '/rest/v1/ide_bisnis_orders?select=id,created_at,global_identity_id,buyer_name,buyer_wa,blueprint_key,blueprint_slug,package_key,bundle_app,amount,amount_before_discount,promo_code,promo_discount,payment_method,status,proof_path,proof_uploaded_at,referral_code,verified_at'
    + '&order=created_at.desc&limit=100'
  ).catch(() => null);
  if (!res || !res.ok || !Array.isArray(res.data)) {
    ideOrdersState = 'belum-aktif'; // pesanan lama dipertahankan
    renderIdeOrders();
    return false;
  }
  ideOrders = res.data;
  ideOrdersState = 'siap';
  await loadIdeOrderLicenses();
  renderIdeOrders();
  return ideOrderLicensesState !== 'gagal';
}
window.refreshIdeOrders = loadIdeOrders;

function ideOrderStatusChip(status) {
  if (status === 'terverifikasi') return '<span class="domain-chip domain-live">Terverifikasi</span>';
  if (status === 'menunggu_verifikasi') return '<span class="domain-chip domain-maint">Menunggu verifikasi</span>';
  if (status === 'ditolak' || status === 'dibatalkan') return '<span class="domain-chip domain-none">' + escapeHtml(IDE_ORDER_STATUSES[status]) + '</span>';
  return '<span class="domain-chip domain-maint">' + escapeHtml(IDE_ORDER_STATUSES[status] || status || '—') + '</span>';
}

function renderIdeOrders() {
  const list = document.getElementById('ideOrderList');
  const empty = document.getElementById('ideOrderEmpty');
  const summary = document.getElementById('ideOrderSummary');
  if (!list || !empty) return;
  const menunggu = ideOrders.filter((o) => o.status === 'menunggu_verifikasi').length;
  if (summary) {
    summary.innerHTML = ideOrdersState === 'belum-aktif'
      ? '<span class="cat-st"><i class="is-maint"></i>⚠️ pesanan gagal dimuat/basi</span>'
      : ideOrdersState === 'siap'
      ? `<span class="cat-st"><i></i>${ideOrders.length} pesanan masuk</span>`
        + (menunggu ? `<span class="cat-st"><i class="is-maint"></i>${menunggu} menunggu verifikasi</span>` : '')
      : '';
  }
  if (!ideOrders.length) {
    list.innerHTML = '';
    empty.hidden = false;
    const t = document.getElementById('ideOrderEmptyTitle');
    const d = document.getElementById('ideOrderEmptyDesc');
    if (ideOrdersState === 'belum-aktif') {
      if (t) t.textContent = 'Aliran pesanan belum terbaca';
      if (d) d.textContent = 'Pesanan Ide Bisnis belum bisa dibaca dari Supabase Control. Periksa koneksi/proxy Control, lalu muat ulang produk ini.';
    } else {
      if (t) t.textContent = 'Belum ada pesanan masuk';
      if (d) d.textContent = 'Pesanan dari checkout web Ide Bisnis akan muncul di dalam produk ini beserta bukti bayarnya.';
    }
    return;
  }
  empty.hidden = true;
  const pkgLabel = (k) => (IDE_PACKAGES.find((p) => p.key === k) || {}).label || k || '—';
  const bpName = (o) => (ideItems.find((x) => x.key === o.blueprint_key) || {}).name || o.blueprint_key || o.blueprint_slug || '—';
  list.innerHTML = ideOrders.map((o, i) => {
    const bundle = ideOrderIsBundle(o);
    const lic = ideOrderLicense(o);
    const canIssue = bundle && o.status === 'terverifikasi' && !ideLicenseIsLifetimeActive(lic);
    return `
    <div class="oc-row" style="cursor:default">
      <div class="oc-ava">🧾</div>
      <div class="oc-main">
        <div class="oc-name">${escapeHtml(bpName(o))} · ${escapeHtml(pkgLabel(o.package_key))}</div>
        <div class="oc-sub">${escapeHtml(o.buyer_name || 'Pembeli')} · ${escapeHtml(o.buyer_wa || '')} · ${o.amount === null || o.amount === undefined ? 'harga belum terkonfirmasi' : escapeHtml(formatRupiah(o.amount))} · ${escapeHtml(o.payment_method || '—')}${o.promo_code ? ' · promo ' + escapeHtml(o.promo_code) + ' −' + escapeHtml(formatRupiah(o.promo_discount || 0)) + (o.amount_before_discount ? ' dari ' + escapeHtml(formatRupiah(o.amount_before_discount)) : '') : ''}${o.referral_code ? ' · referral ' + escapeHtml(o.referral_code) : ''}</div>
        <div class="oc-sub">${o.proof_path ? 'Bukti bayar terupload' : 'Bukti bayar belum ada'} · ${escapeHtml(String(o.created_at || '').slice(0, 16).replace('T', ' '))}</div>
        ${bundle ? `<div class="oc-sub">${escapeHtml(ideOrderLicenseLabel(o))}</div>` : ''}
      </div>
      <div class="oc-side" style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        ${ideOrderStatusChip(o.status)}
        <span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
          ${o.proof_path ? `<button type="button" class="btn btn-outline btn-sm" onclick="ideOrderProof(${i}, this)">Lihat bukti</button>` : ''}
          ${canIssue ? `<button type="button" class="btn btn-outline btn-sm" onclick="ideOrderIssueLicense(${i}, this)">Terbitkan lisensi bundle</button>` : ''}
          ${o.status === 'menunggu_verifikasi' ? `<button type="button" class="btn btn-primary btn-sm" onclick="ideOrderVerify(${i}, 'terverifikasi', this)">Verifikasi</button><button type="button" class="btn btn-outline btn-sm" onclick="ideOrderVerify(${i}, 'ditolak', this)">Tolak</button>` : ''}
        </span>
      </div>
    </div>`;
  }).join('');
}

window.ideOrderProof = async function (idx, btn) {
  const o = ideOrders[idx];
  if (!o || !o.proof_path) return;
  const label = btn.textContent;
  // Buka tab SEKARANG, selagi masih dalam gestur klik: window.open sesudah
  // await fetch signed URL diblokir popup blocker browser (terutama Safari/
  // HP), jadi foto bukti tidak pernah tampil walau signed URL-nya valid.
  const win = window.open('', '_blank');
  if (win) {
    try { win.document.write('<!doctype html><title>Bukti bayar</title><p style="font-family:sans-serif">Membuka bukti bayar…</p>'); } catch (e) { /* abaikan */ }
  }
  btn.disabled = true; btn.textContent = 'Membuka…';
  try {
    const signed = await supabaseStorageSign('bukti', o.proof_path, '', o.id);
    if (!signed.ok || !signed.data?.url) throw new Error('Gagal membuat link bukti');
    if (win) { win.opener = null; win.location.replace(signed.data.url); }
    else window.location.assign(signed.data.url);
  } catch (e) {
    if (win) win.close();
    showToast(e.message || 'Foto bukti tidak dapat dibuka', 2500, 'error');
  } finally {
    btn.disabled = false; btn.textContent = label;
  }
};

/* Terbitkan/aktifkan lisensi bundle Ide Bisnis secara idempoten.
 * - Hanya dipanggil untuk pesanan bundle yang sedang diverifikasi atau sudah
 *   terverifikasi; pesanan ditolak/dibatalkan tidak pernah masuk jalur ini.
 * - Lisensi menempel ke global_identity_id pembeli, expires_at=null berarti
 *   sekali bayar seumur hidup. plan/max_devices sengaja tidak dikirim: keduanya
 *   kolom warisan/mirror DB, dan data lama products.max_devices=1 tidak boleh
 *   dibaca sebagai batas perangkat aktif.
 * - Bila akun sudah punya lisensi aplikasi yang sama, baris itu diaktifkan
 *   menjadi seumur hidup, bukan membuat baris dobel. Konflik unik saat insert
 *   bersamaan ditangani dengan membaca ulang lalu mengaktifkan baris pemenang. */
async function ideFetchBundleProduct(appType) {
  const cached = (STATE.catalog || []).find((p) => p.appType === appType && p.id);
  if (cached) return cached;
  const res = await supabaseFetch(
    `/rest/v1/products?select=id,app_type,kode_produk&app_type=eq.${encodeURIComponent(appType)}&limit=1`
  ).catch(() => null);
  const row = res && res.ok && Array.isArray(res.data) ? res.data[0] : null;
  return row ? { id: row.id, appType: row.app_type, kodeProduk: row.kode_produk } : null;
}

async function ideFetchExistingBundleLicenses(gid, appType) {
  const res = await supabaseFetch(
    '/rest/v1/licenses?select=id,global_identity_id,product_id,app_type,outlet_ref,status,expires_at,created_at'
    + `&global_identity_id=eq.${encodeURIComponent(gid)}`
    + `&app_type=eq.${encodeURIComponent(appType)}`
    + '&order=created_at.asc&limit=50'
  ).catch(() => null);
  if (!res || !res.ok || !Array.isArray(res.data)) {
    throw new Error('Lisensi bundle belum bisa diperiksa');
  }
  return res.data;
}

function idePickBundleLicense(rows) {
  const rank = (lic) => [
    ideLicenseIsLifetimeActive(lic) ? 0 : 1,
    lic.status === 'active' ? 0 : 1,
    lic.outlet_ref ? 1 : 0,
    String(lic.created_at || '')
  ];
  return [...rows].sort((a, b) => JSON.stringify(rank(a)).localeCompare(JSON.stringify(rank(b))))[0] || null;
}

async function ideActivateBundleLicenseRow(lic) {
  if (ideLicenseIsLifetimeActive(lic)) return lic;
  const res = await supabaseFetch(`/rest/v1/licenses?id=eq.${encodeURIComponent(lic.id)}`, {
    method: 'PATCH',
    data: { status: 'active', expires_at: null, updated_at: new Date().toISOString() },
    headers: { Prefer: 'return=representation' }
  }).catch(() => null);
  const row = res && res.ok && Array.isArray(res.data) ? res.data[0] : null;
  if (!row || !ideLicenseIsLifetimeActive(row)) {
    throw new Error('Lisensi bundle gagal diaktifkan seumur hidup');
  }
  return row;
}

async function ensureIdeBundleLicense(o) {
  if (!ideOrderIsBundle(o)) return null;
  const gid = String(o.global_identity_id || '').trim();
  const appType = ideOrderBundleApp(o);
  if (!gid || !appType) throw new Error('Akun pembeli/aplikasi bundle pesanan tidak lengkap');

  const product = await ideFetchBundleProduct(appType);
  if (!product || !product.id) throw new Error(`Produk bundle ${appType} tidak ditemukan di katalog Control`);

  const existing = idePickBundleLicense(await ideFetchExistingBundleLicenses(gid, appType));
  if (existing) return ideActivateBundleLicenseRow(existing);

  const res = await supabaseFetch('/rest/v1/licenses', {
    method: 'POST',
    data: {
      global_identity_id: gid,
      product_id: product.id,
      app_type: appType,
      outlet_ref: null,
      status: 'active',
      expires_at: null,
      tx_used: 0,
      tx_adjust: 0
    },
    headers: { Prefer: 'return=representation' }
  }).catch(() => null);
  const row = res && res.ok && Array.isArray(res.data) ? res.data[0] : null;
  if (row) {
    if (!ideLicenseIsLifetimeActive(row)) throw new Error('Lisensi bundle baru belum aktif seumur hidup');
    return row;
  }
  // Insert bersamaan untuk akun+aplikasi yang sama: baca ulang pemenangnya
  // lalu aktifkan baris yang sama, jangan membuat lisensi kedua.
  if (res && res.status === 409) {
    const winner = idePickBundleLicense(await ideFetchExistingBundleLicenses(gid, appType));
    if (winner) return ideActivateBundleLicenseRow(winner);
  }
  throw new Error('Lisensi bundle gagal diterbitkan');
}

window.ideOrderIssueLicense = async function (idx, btn) {
  const stale = ideOrders[idx];
  if (!stale || stale.status !== 'terverifikasi' || !ideOrderIsBundle(stale)) return;
  // Baca ulang pesanan: daftar basi tidak boleh menerbitkan lisensi untuk
  // pesanan yang ternyata sudah ditolak/dibatalkan di server.
  const freshRes = await supabaseFetch(
    '/rest/v1/ide_bisnis_orders?select=id,global_identity_id,blueprint_key,package_key,bundle_app,status'
    + `&id=eq.${encodeURIComponent(stale.id)}&limit=1`
  ).catch(() => null);
  const o = freshRes && freshRes.ok && Array.isArray(freshRes.data) ? freshRes.data[0] : null;
  if (!o || o.status !== 'terverifikasi' || !ideOrderIsBundle(o)) {
    showToast('Status pesanan di server bukan terverifikasi — lisensi tidak diterbitkan, muat ulang', 3800, 'error');
    await loadIdeOrders();
    return;
  }
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Menerbitkan…';
  try {
    await ensureIdeBundleLicense(o);
    showToast(`Lisensi bundle ${ideOrderBundleApp(o)} aktif seumur hidup untuk Akun Kasol pembeli`, 3000, 'success');
    await loadIdeOrders();
  } catch (e) {
    showToast(e.message || 'Lisensi bundle gagal diterbitkan', 3500, 'error');
    btn.disabled = false; btn.textContent = label;
  }
};

/* Konfirmasi dua langkah custom, bukan dialog bawaan browser. */
window.ideOrderVerify = async function (idx, status, btn) {
  const o = ideOrders[idx];
  if (!o) return;
  if (btn.dataset.armed !== '1') {
    btn.dataset.armed = '1';
    btn.textContent = status === 'terverifikasi' ? 'Yakin verifikasi?' : 'Yakin tolak?';
    setTimeout(() => { if (btn.isConnected) { btn.dataset.armed = ''; renderIdeOrders(); } }, 4000);
    return;
  }
  btn.disabled = true;
  const verifiedAt = new Date().toISOString();
  let claimed = false;
  try {
    // Saga sejauh jalur REST existing (belum ada RPC transaksional):
    // 1) klaim pesanan secara kondisional (menunggu_verifikasi -> target)
    //    supaya admin lain/pembatalan tidak tertimpa dan lisensi tidak
    //    terbit untuk pesanan yang gagal diverifikasi;
    // 2) terbitkan lisensi bundle idempoten;
    // 3) lisensi gagal -> rollback klaim ke menunggu_verifikasi.
    const res = await supabaseFetch(`/rest/v1/ide_bisnis_orders?id=eq.${encodeURIComponent(o.id)}&status=eq.menunggu_verifikasi`, {
      method: 'PATCH',
      data: { status, verified_at: verifiedAt },
      headers: { Prefer: 'return=representation' }
    }).catch(() => null);
    if (!res || !res.ok || !(res.data || []).length) {
      throw new Error('Status pesanan sudah berubah di server — muat ulang sebelum verifikasi');
    }
    claimed = true;
    if (status === 'terverifikasi' && ideOrderIsBundle(o)) {
      await ensureIdeBundleLicense(o);
    }
    showToast(status === 'terverifikasi'
      ? (ideOrderIsBundle(o)
        ? `Pesanan terverifikasi — lisensi bundle ${ideOrderBundleApp(o)} aktif seumur hidup`
        : 'Pesanan terverifikasi')
      : 'Pesanan ditolak', 3000, 'success');
    await loadIdeOrders();
  } catch (e) {
    if (claimed && status === 'terverifikasi') {
      const rb = await supabaseFetch(
        `/rest/v1/ide_bisnis_orders?id=eq.${encodeURIComponent(o.id)}&status=eq.terverifikasi&verified_at=eq.${encodeURIComponent(verifiedAt)}`, {
        method: 'PATCH',
        data: { status: 'menunggu_verifikasi', verified_at: null },
        headers: { Prefer: 'return=representation' }
      }).catch(() => null);
      if (!rb || !rb.ok || !(rb.data || []).length) {
        showToast('KRITIS: pesanan ' + o.id + ' terverifikasi tetapi lisensi bundle gagal dan rollback gagal — periksa manual sebelum akses dibuka', 6000, 'error');
        await loadIdeOrders();
        return;
      }
      showToast('Lisensi bundle gagal — verifikasi dibatalkan, pesanan kembali menunggu verifikasi: ' + (e.message || ''), 4800, 'error');
      await loadIdeOrders();
      return;
    }
    showToast(e.message || 'Gagal memperbarui status pesanan', 3500, 'error');
    btn.disabled = false;
    btn.dataset.armed = '';
    renderIdeOrders();
  }
};
