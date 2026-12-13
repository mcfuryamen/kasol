/**
 * Control Center Kasir Solo — Clients Module (CRM)
 * Menampilkan & mengelola profil klien yang tersinkron dari app klien (kaki5 dll)
 * ke tabel Supabase `clients`. Kartu klien bisa langsung GENERATE lisensi
 * (tanpa pindah ke menu Lisensi) + kirim serial ke WhatsApp merchant.
 * Analitik: total outlet, aktif 30 hari, per app, sebaran wilayah.
 *
 * Akses: semua data lewat supabaseFetch() → Vercel Serverless /api/rest
 * (service_role key hanya server-side, tidak pernah di browser).
 */

import { showToast } from './toast.js';
import { confirmDialog, promptDialog } from './dialog.js';
import { escapeHtml, formatRelativeTime, formatDate, normalizePhone } from './utils.js';
import { STATE, setState, subscribe } from './app-state.js';
import { supabaseFetch, supabaseStorageSign, licenseApi } from './api.js';
import { updateSidebarBadges } from './navigation.js';
import { icon, appIcon, plainLabel } from './icons.js';
import { openAgentDraft, closeAgentDraft } from './agent-draft-ui.js';

// app_type → produk (HANYA metadata: prefix/ikon/label).
// SECURITY (Fix C1): HMAC salt TIDAK lagi di client — generate/verify lisensi
// dipindah ke Vercel Serverless /api/license yang memegang salt server-side.
export const APP_META = {
  kaki5:  { prefix: 'KK5', icon: '🛵', label: 'Kaki Lima' },
  rosok:  { prefix: 'KSR', icon: '♻️', label: 'Rosok' },
  retail: { prefix: 'RTL', icon: '🏪', label: 'Retail' },
  laundry:{ prefix: 'KSL', icon: '🧺', label: 'Laundry' }
};
const catalogProductFor = (at) => (STATE.catalog || []).find((p) => p.appType === at) || null;
const metaFor = (at) => {
  const product = catalogProductFor(at);
  const fallback = APP_META[at] || { prefix: '', icon: '📦', label: (at || 'Lain') };
  return {
    ...fallback,
    icon: product?.icon || fallback.icon,
    label: product?.name || fallback.label,
    kodeProduk: product?.kodeProduk || fallback.prefix || ''
  };
};

let clients = [];

// ══════════════════════════════════════════════════════════════════════════
// HUB — AKUN UTAMA + LISENSI BERBASIS AKUN (Phase 0, 2026-10-20)
// ══════════════════════════════════════════════════════════════════════════
// Model: satu akun (pemilik) bisa punya banyak aplikasi. Setiap baris `clients`
// = 1 perangkat × 1 aplikasi (unit lama). Tampilan admin dikelompokkan jadi
// "akun" supaya terlihat: siapa yang punya berapa app, lisensi, dan perangkat.
//
// Kunci pengelompokan (berurutan prioritas):
//   1. global_identity_id → akun Hub yang sudah diklaim (sumber kebenaran)
//   2. nomor WhatsApp ternormalisasi → calon akun, sebelum ada akun Hub
//   3. unit_id →klien tanpa WA (satu baris = satu akun)
//
// Lihat docs/HUB-DESIGN-DECISIONS.md untuk keputusan desainnya.
let hubIdentities = [];
let hubLicenses = [];
let hubLicenseDevices = [];
let hubMemberships = [];
let hubLoadError = false;    // true = tabel HUB gagal dimuat → jangan tampilkan data lisensi seolah lengkap
let hubLoadErrorDetail = '';
let clientsLoadError = null;
export function getClientsLoadError() { return clientsLoadError; }
let accounts = [];
let clientViewMode = 'account';   // 'account' = kelompok pemilik | 'device' = baris lama
let pageAccountKey = null;        // akun yang sedang dibuka di halaman detail
let pageAccountReturn = null;     // akun asal saat detail perangkat dibuka dari akun

/** Load tabel HUB (akun + lisensi + perangkat + membership). Gagal = array kosong,
 *  bukan fatal: tab Klien harus tetap jalan walau tabel HUB belum ter-migrasi.
 *  TAPI kegagalan harus TERLIHAT — kalau diam-diam, semua akun akan tampil
 *  "Belum ada lisensi" padahal lisensinya ada → admin bisa menerbitkan
 *  lisensi dobel. */
async function loadHubData() {
  const [idRes, licRes, devRes, memRes] = await Promise.all([
    supabaseFetch('/rest/v1/global_identities?order=created_at.desc'),
    supabaseFetch('/rest/v1/licenses?order=created_at.desc'),
    supabaseFetch('/rest/v1/license_devices?order=activated_at.desc'),
    supabaseFetch('/rest/v1/app_memberships')
  ]);
  // Gagal sebagian: data lama dipertahankan (bukan dikosongkan seolah tidak
  // ada lisensi), tapi hubLoadError menandai tampilan belum lengkap.
  if (idRes.ok && Array.isArray(idRes.data)) hubIdentities = idRes.data;
  if (licRes.ok && Array.isArray(licRes.data)) hubLicenses = licRes.data;
  if (devRes.ok && Array.isArray(devRes.data)) hubLicenseDevices = devRes.data;
  if (memRes.ok && Array.isArray(memRes.data)) hubMemberships = memRes.data;
  const gagal = [];
  if (!idRes.ok || !Array.isArray(idRes.data)) gagal.push('global_identities');
  if (!licRes.ok || !Array.isArray(licRes.data)) gagal.push('licenses');
  if (!devRes.ok || !Array.isArray(devRes.data)) gagal.push('license_devices');
  if (!memRes.ok || !Array.isArray(memRes.data)) gagal.push('app_memberships');
  hubLoadError = gagal.length > 0;
  hubLoadErrorDetail = gagal.join(', ');
  if (hubLoadError) console.warn('[hub] gagal memuat:', hubLoadErrorDetail);
}

/**
 * Apakah akun ini SUDAH punya kredensial login (WA + PIN)?
 * Identitas HUB (`global_identities`) bisa dibuat tanpa auth user — mis. lewat
 * "Buat Akun Hub" atau jalur lama. Akun seperti itu TIDAK bisa masuk ke aplikasi
 * mana pun: `signInWithPassword` gagal karena auth user-nya belum ada.
 * `auth_user_id` yang terisi = kredensialnya sudah disiapkan.
 */
function loginSiap(a) {
  return !!(a && a.identity && a.identity.auth_user_id);
}

/** Kredensial yang baru saja disiapkan (ditampilkan sekali untuk/admin). */
let preparedLogin = null; // { key, wa, pin, nama }

/**
 * Deteksi outlet lisensi yang TIDAK sinkron dengan outlet akun (temuan F1,
 * 2026-11-11).
 *
 * `app_my_license` mencocokkan lisensi lewat
 * `licenses.outlet_ref IS NOT DISTINCT FROM <outlet membership akun>`. Bila
 * lisensi aktif MILIK akun berada di outlet lain, app klien membalas
 * "Belum ada lisensi aktif untuk akun ini" → pelanggan mentok di gerbang login
 * walau lisensinya sah. Control menandainya supaya admin bisa merapikan
 * SEBELUM pelanggan mengeluh.
 *
 * Sengaja konservatif:
 *   • outlet lisensi null → dilewati (membership dibuat otomatis dari outlet
 *     lisensi ⇒ selalu cocok by construction);
 *   • akun TANPA membership untuk app itu → dilewati (alasan yang sama);
 *   • akun dengan >1 outlet untuk app itu → dilewati (tidak ada satu jawaban
 *     yang benar; salah "perbaiki" justru memindahkan lisensi ke tenant lain).
 * @returns {{accountOutlet: string, licenseOutlet: string}|null}
 */
function outletMismatchFor(a, l) {
  if (!a || !l || !l.outlet_ref) return null;
  const outlets = Array.from(new Set(
    a.memberships
      .filter((m) => m.app_key === l.app_type && m.status === 'active')
      .map((m) => m.outlet_ref || '')
  ));
  if (outlets.length !== 1) return null;
  if (outlets[0] === l.outlet_ref) return null;
  return { accountOutlet: outlets[0], licenseOutlet: String(l.outlet_ref) };
}

/** Init module — pipeline tunggal dari tabel `clients` */
let clientChip = ''; // '' = semua status pipeline

/** Chip rail status pipeline — filter + statistik sekaligus (pola outreach).
 *  Di tampilan AKUN, angka = jumlah akun; di tampilan PERANGKAT = jumlah baris. */
function renderClientChips() {
  const host = document.getElementById('clientsChips');
  if (!host) return;
  const byAccount = clientViewMode === 'account' && accounts.length > 0;
  const countFor = (key) => {
    if (!byAccount) return key === '' ? clients.length : clients.filter((c) => c.status === key).length;
    if (key === '') return accounts.length;
    return accounts.filter((a) =>
      a.clients.some((c) => c.status === key)
      || (key === 'aktif' && a.activeLicenses > 0)
    ).length;
  };
  const chips = [{ key: '', short: 'Semua', tone: 'gray', n: countFor('') }]
    .concat(PIPELINE_STAGES.map((st) => ({ key: st.key, short: plainLabel(st.label), tone: st.tone, n: countFor(st.key) })));
  const nArsip = countFor('arsip');
  if (nArsip) chips.push({ key: 'arsip', short: 'Arsip', tone: 'gray', n: nArsip });
  host.innerHTML = chips.map((ch) => `
    <button type="button" class="oc-chip ${clientChip === ch.key ? 'on' : ''}" data-tone="${ch.tone}"
      aria-pressed="${clientChip === ch.key}" onclick="setClientChip('${ch.key}')">
      <i aria-hidden="true"></i>${escapeHtml(ch.short)}<span class="n">${ch.n}</span>
    </button>`).join('');
}

window.setClientChip = function (key) {
  if (clientChip === key) return;
  clientChip = key;
  renderClientChips();
  renderClients();
};

export async function initClients() {
  document.getElementById('clientsSearch')?.addEventListener('input', renderAll);
  document.getElementById('clientsAppFilter')?.addEventListener('change', renderAll);

  // Escape menutup halaman detail (flip page) — halaman detail akun & perangkat.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const page = document.getElementById('clientDetailPage');
    if (page && !page.hidden) { e.preventDefault(); closeClientPage(); }
  });

  window.addEventListener('screen:change', (e) => {
    // 'klien' lama melebur ke CRM (merge 2026-10-28) — refresh saat modul CRM dibuka.
    if (e.detail?.screen === 'crm') { loadClients(); }
  });

  // Harga (STATE.catalog) bisa datang SETELAH klien selesai dimuat (race saat
  // boot) — render ulang begitu katalog tiba supaya revenue tidak menampilkan Rp0.
  subscribe('catalog', () => renderAll());

  await loadClients();
}

/** Halaman Klien = satu tampilan tabel/kartu (pola katalog).
 *  Analitik sudah digabung ke Dashboard; fungsi tetap ada karena navigation
 *  memanggil switchClientView() di setiap perpindahan layar. */
function switchClientView() {
  renderAll();
}
window.switchClientView = switchClientView;

/** Pipeline stages — satu tabel `clients` */
export const PIPELINE_STAGES = [
  { key: 'baru', label: '🆕 Baru', tone: 'blue' },
  { key: 'dihubungi', label: '📞 Dihubungi', tone: 'orange' },
  { key: 'tertarik', label: '💡 Tertarik', tone: 'amber' },
  { key: 'menunggu_verifikasi', label: '⏳ Verifikasi', tone: 'teal' },
  { key: 'aktif', label: '✅ Aktif', tone: 'green' },
  { key: 'batal', label: '❌ Batal', tone: 'red' },
];

function assertRowUpdated(res, pesan) {
  if (!res.ok || !Array.isArray(res.data) || !res.data.length) {
    throw new Error(pesan + ' (HTTP ' + res.status + ')');
  }
  return res.data[0];
}

export function stageMeta(status) {
  if (status === 'arsip') return { key: 'arsip', label: '📦 Arsip', tone: 'gray' };
  return PIPELINE_STAGES.find((s) => s.key === status) || { key: status, label: status || 'Tanpa status', tone: 'gray' };
}

/** Chip status (badge tone) utk sel tabel & kartu */
function statusBadgeHtml(c) {
  const sm = stageMeta(c.status);
  return `<span class="badge ${sm.tone}">${escapeHtml(plainLabel(sm.label))}</span>`;
}

/** Tombol CTA pipeline di sheet — lanjut tahap berikutnya sesuai konteks status */
function sheetCtaHtml(c) {
  const id = escapeHtml(c.id);
  switch (c.status) {
    case 'baru': return `<button type="button" class="btn btn-primary" onclick="moveStage('${id}','next')">📞 Hubungi</button>`;
    case 'dihubungi': return `<button type="button" class="btn btn-primary" onclick="moveStage('${id}','next')">💡 Tawarkan</button>`;
    case 'tertarik': return `<button type="button" class="btn btn-primary" onclick="moveStage('${id}','next')">⏳ Minta Verifikasi</button>`;
    case 'aktif': return ''; // aksi lisensi = tombol Cabut di baris aksi
    default: return '';
  }
}

/** Update status pipeline klien (prev/next tab status) */
async function updateClientStatus(id, status) {
  const prev = clients.find((c) => c.id === id);
  if (!prev || prev.status === status) return;
  // Transisi lisensi tidak boleh lewat chip pipeline polos: 'aktif' wajib
  // generate serial + verified_at (satu PATCH di restoreClientLicense),
  // 'batal' dari aktif wajib cabut serial (revokeClientLicense).
  if (status === 'aktif') { restoreClientLicense(id); return; }
  if (status === 'batal' && (prev.status === 'aktif' || prev.license_serial)) {
    revokeClientLicense(id); return;
  }
  clients = clients.map((c) => c.id === id ? { ...c, status } : c);
  renderAll();
  refreshClientPage();
  updateSidebarBadges({ clients: clients.length });
  try {
    // Kondisional pada status asal: balapan admin lain tidak tertimpa diam-diam.
    const res = await supabaseFetch(
      `/rest/v1/clients?id=eq.${encodeURIComponent(id)}&status=eq.${encodeURIComponent(prev.status)}`, {
      method: 'PATCH',
      data: { status },
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Status klien sudah berubah di server — muat ulang');
    showToast(`Status → ${plainLabel(stageMeta(status).label)}`, 1800, 'success');
  } catch (e) {
    clients = clients.map((c) => c.id === id ? prev : c);
    renderAll();
    refreshClientPage();
    console.error(e);
    showToast(e.message || 'Gagal update status', 2800, 'error');
  }
}

/**
 * REVOKE lisensi klien + set status pipeline ke "batal".
 * Mencabut license_serial, license_status, dan activated_at agar perangkat
 * terkunci di sisi klien (realtime) pada refresh berikutnya.
 */
async function revokeClientLicense(id) {
  const c = clients.find((x) => x.id === id);
  if (!c) return;
  const danger = await confirmDialog('Revoke lisensi untuk "' + (c.nama_usaha || c.nama_pemilik || c.device_code || 'klien ini') + '"?\n\nLisensi akan dicabut, perangkat akan terkunci, dan klien tidak bisa memakai aplikasi sampai dipulihkan. Lanjutkan?');
  if (!danger) return;

  // optimistic update supaya UI langsung merespon
  const prev = { ...c };
  const now = new Date().toISOString();
  clients = clients.map((x) => x.id === id ? {
    ...x,
    status: 'batal',
    license_status: 'batal',
    license_serial: null,
    activated_at: null,
    revoked_at: now
  } : x);
  renderAll();
  refreshClientPage();

  try {
    const res = await supabaseFetch(`/rest/v1/clients?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      data: {
        status: 'batal',
        license_status: 'batal',
        license_serial: null,
        activated_at: null,
        revoked_at: now
      },
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Gagal mencabut lisensi');
    showToast('🚫 Lisensi dicabut & perangkat terkunci', 2500, 'success');
  } catch (e) {
    // rollback
    const roll = clients.find((x) => x.id === id);
    clients = clients.map((x) => x.id === id ? prev : x);
    renderAll();
  refreshClientPage();
    console.error(e);
    showToast('Gagal revoke lisensi', 2500, 'error');
  }
}

/** Arsipkan klien — status 'arsip' (non-destruktif; tanpa menyentuh lisensi). */
window.archiveClient = async function (id) {
  const c = clients.find((x) => x.id === id);
  if (!c) return;
  const ok = await confirmDialog('Arsipkan "' + (c.nama_usaha || c.nama_pemilik || c.device_code || 'klien ini') + '"?\n\nKlien keluar dari pipeline aktif tapi tidak dihapus — bisa dikeluarkan dari arsip kapan saja. Lanjutkan?');
  if (!ok) return;

  const prev = { ...c };
  clients = clients.map((x) => x.id === id ? { ...x, status: 'arsip' } : x);
  renderAll();
  refreshClientPage();

  try {
    const res = await supabaseFetch(`/rest/v1/clients?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      data: { status: 'arsip' },
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Gagal mengarsipkan klien');
    showToast('📦 Klien diarsipkan', 2200, 'success');
  } catch (e) {
    clients = clients.map((x) => x.id === id ? prev : x);
    renderAll();
    refreshClientPage();
    console.error('[archiveClient]', e);
    showToast('Gagal mengarsipkan klien', 2500, 'error');
  }
};

/** Keluarkan klien dari arsip — kembali ke tahap 'baru'. */
window.unarchiveClient = async function (id) {
  const c = clients.find((x) => x.id === id);
  if (!c) return;
  const prev = { ...c };
  clients = clients.map((x) => x.id === id ? { ...x, status: 'baru' } : x);
  renderAll();
  refreshClientPage();

  try {
    const res = await supabaseFetch(`/rest/v1/clients?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      data: { status: 'baru' },
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Gagal mengeluarkan klien dari arsip');
    showToast('📤 Klien keluar dari arsip → Baru', 2200, 'success');
  } catch (e) {
    clients = clients.map((x) => x.id === id ? prev : x);
    renderAll();
    refreshClientPage();
    console.error('[unarchiveClient]', e);
    showToast('Gagal mengeluarkan klien dari arsip', 2500, 'error');
  }
};

/** Aktifkan klien — generate lisensi valid + set status 'aktif' + simpan ke Supabase.
 *  Contoh app_type: 'kaki5' → prefix 'KK5'. Serial lifetime (99) dibuat di
 *  server (/api/license) agar cocok dengan salt yang sama dipakai app klien.
 */
async function restoreClientLicense(id) {
  const c = clients.find((x) => x.id === id);
  if (!c) return;

  const appType = c.app_type || '';
  const prefix = (APP_META[appType] || {}).prefix || '';
  const deviceCode = c.device_code || '';

  if (!prefix || !deviceCode) {
    showToast('Data aplikasi/device code belum lengkap untuk generate lisensi', 2500, 'error');
    return;
  }

  // Optimistic: langsung set status aktif + license placeholder di UI
  const prev = { ...c };
  clients = clients.map((x) => x.id === id ? {
    ...x,
    status: 'aktif',
    license_status: 'aktif',
    license_serial: '⏳ Generating...',
    activated_at: new Date().toISOString(),
    verified_at: new Date().toISOString()
  } : x);
  renderAll();
  refreshClientPage();

  try {
    // 1) Generate serial via server (salt server-side only)
    const gen = await licenseApi('generate', {
      prefix,
      deviceCode,
      expCode: '99' // lifetime
    });

    if (!gen.ok || !gen.data?.serial) {
      throw new Error(gen.data?.error || 'Gagal generate serial lisensi');
    }
    const serial = gen.data.serial;

    // 2) Verifikasi cepat (pastikan format valid sebelum disimpan)
    const verify = await licenseApi('verify', {
      prefix,
      serial,
      deviceCode
    });
    if (!verify.ok || !verify.data?.valid) {
      throw new Error('Serial tidak valid setelah generate: ' + (verify.data?.reason || 'unknown'));
    }

    // 3) Simpan ke Supabase (status aktif + serial + license_status + activated_at + verified_at + restored_at)
    const now = new Date().toISOString();
    const patchData = {
      status: 'aktif',
      license_status: 'aktif',
      license_serial: serial,
      activated_at: now,
      verified_at: now,
      restored_at: now
    };

    // Satu PATCH kondisional = verifikasi+serial+status atomik di baris ini;
    // bila admin lain sudah mengaktifkan, 0 baris -> gagal jujur, serial
    // hasil generate tidak disimpan menimpa lisensi yang sudah aktif.
    const res = await supabaseFetch(
      `/rest/v1/clients?id=eq.${encodeURIComponent(id)}&status=neq.aktif`, {
      method: 'PATCH',
      data: patchData,
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Gagal menyimpan lisensi / klien sudah aktif di server');

    // 4) Update local state dengan data final
    clients = clients.map((x) => x.id === id ? {
      ...x,
      status: 'aktif',
      license_status: 'aktif',
      license_serial: serial,
      activated_at: now,
      verified_at: now,
      restored_at: now
    } : x);
    renderAll();
  refreshClientPage();

    showToast(`✅ Lisensi aktif • ${prefix}-${serial.slice(-13)}`, 3000, 'success');
  } catch (e) {
    // Rollback
    clients = clients.map((x) => x.id === id ? prev : x);
    renderAll();
  refreshClientPage();
    console.error('[restoreClientLicense]', e);
    showToast('Gagal aktivasi lisensi: ' + (e.message || 'unknown'), 3500, 'error');
  }
}

/** Reassign unit_id CLIENT secara manual (Opsi 3: 1 serial → 1 unit_id → 1 profil).
 *  Dipakai bila perangkat berpindah tanpa jalur otomatis device_assign, atau ada
 *  unit_id yang salah/korup di sisi admin. Validasi konflik unit_id terhadap klien
 *  lain yang masih AKTIF sebelum disimpan ke Supabase.
 */
async function reassignClientUnit(id) {
  const row = clients.find((x) => x.id === id);
  if (!row) return;

  const curUnit = row.unit_id || '';
  const curDevice = row.device_code || '';
  const newUnit = await promptDialog(
    'Reassign unit untuk "' + (row.nama_usaha || row.nama_pemilik || curDevice || 'klien ini') + '".\n\n'
    + 'Aturan (Opsi 3): 1 serial → 1 unit_id → 1 profil.\n'
    + 'Mengubah unit_id di sini TIDAK mengubah serial/js aktivasi.\n\n'
    + 'Unit ID saat ini  : ' + curUnit + '\n'
    + 'Device code saat ini : ' + curDevice + '\n\n'
    + 'Masukkan Unit ID BARU:',
    curUnit || ''
  );
  if (newUnit === null) return;
  const unit = String(newUnit || '').trim();
  if (!unit) { showToast('Unit ID tidak boleh kosong', 2500, 'error'); return; }
  if (unit === curUnit) { showToast('Unit ID tidak berubah', 1800, 'info'); return; }

  // Konflik: unit_id sudah terpakai klien lain yang masih AKTIF (lisensi berjalan)
  const conflict = clients.find((x) => x.id !== id && x.unit_id === unit && x.status === 'aktif');
  if (conflict) {
    showToast('Unit ID ' + unit + ' sudah dipakai klien aktif: ' + (conflict.nama_usaha || conflict.nama_pemilik || conflict.device_code || 'lainnya'), 3500, 'error');
    return;
  }

  // Optimistic update supaya UI langsung merespon
  const prev = { ...row };
  clients = clients.map((x) => x.id === id ? { ...x, unit_id: unit } : x);
  renderAll();
  refreshClientPage();

  try {
    const res = await supabaseFetch(`/rest/v1/clients?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      data: { unit_id: unit },
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Gagal reassign unit');
    showToast('↔️ Unit ID → ' + unit, 2500, 'success');
  } catch (e) {
    // Rollback
    clients = clients.map((x) => x.id === id ? prev : x);
    renderAll();
  refreshClientPage();
    console.error('[reassignClientUnit]', e);
    showToast('Gagal reassign unit', 2500, 'error');
  }
}

window.revokeClientLicense = revokeClientLicense;
window.restoreClientLicense = restoreClientLicense;
window.reassignClientUnit = reassignClientUnit;

/** Render all (stats + view aktif) */
// --- Info perangkat klien (sheet detail) ---
function deviceInfoHtml(c, esc) {
  const typeTxt = c.device_type ? (c.device_type[0].toUpperCase() + c.device_type.slice(1)) : '';
  const osTxt = c.os ? c.os : '';
  const browserTxt = c.browser || '';
  const bits = [typeTxt, osTxt, browserTxt].filter(Boolean);
  const full = bits.join(' · ');
  return `<span>${esc(full) || '—'}</span>`;
}

function renderAll() {
  buildAccounts();
  renderHubNotice();
  renderClientChips();
  renderClients();
  renderAnalytics();
}

/** Banner peringatan saat tabel HUB gagal dimuat. Tanpa ini, admin melihat
 *  "Belum ada lisensi" untuk semua akun padahal lisensinya ada di DB. */
function renderHubNotice() {
  const el = document.getElementById('hubNotice');
  if (!el) return;
  if (!hubLoadError) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `
    <div class="hub-notice-ic" aria-hidden="true">⚠️</div>
    <div class="hub-notice-txt">
      <strong>Data lisensi &amp; akun tidak termuat.</strong>
      Tabel HUB (${escapeHtml(hubLoadErrorDetail || 'akun/lisensi/perangkat')}) gagal diakses, jadi kolom Lisensi dan tombol
      “Buat Akun Hub” sengaja dinonaktifkan. <b>Jangan terbitkan lisensi baru sebelum
      data termuat</b> — admin bisa melihat “belum ada lisensi” padahal lisensinya ada.
    </div>
    <button type="button" class="btn btn-outline btn-sm" onclick="refreshClients()">⟳ Muat ulang</button>`;
}

/** Render daftar klien: TABEL padat di desktop, KARTU di mobile (pola katalog) */
function renderClients() {
  // ── Tampilan AKUN (default): satu baris = satu pemilik/akun, semua app-nya
  //    digabung. Tampilan PERANGKAT = baris lama (1 perangkat × 1 aplikasi).
  const accWrap = document.getElementById('accountsTableWrap');
  const accCards = document.getElementById('accountsCardList');
  const devWrap = document.getElementById('clientsTableWrap');
  const devCards = document.getElementById('clientsCardList');
  if (clientViewMode === 'account') {
    if (accWrap) accWrap.hidden = false;
    if (accCards) accCards.hidden = false;
    if (devWrap) devWrap.hidden = true;
    if (devCards) devCards.hidden = true;
    renderAccounts();
    return;
  }
  if (accWrap) accWrap.hidden = true;
  if (accCards) accCards.hidden = true;
  if (devWrap) devWrap.hidden = false;
  if (devCards) devCards.hidden = false;

  const tbody = document.getElementById('clientsTableBody');
  const grid = document.getElementById('clientsCardList');
  const empty = document.getElementById('clientsEmpty');
  if (!tbody || !grid || !empty) return;

  const q = (document.getElementById('clientsSearch')?.value || '').toLowerCase();
  const qNorm = (c) => [c.nama_usaha, c.nama_pemilik, c.device_code, c.no_whatsapp, c.email, c.kabkota, c.provinsi, c.unit_id, c.license_serial]
    .some((v) => (v || '').toLowerCase().includes(q));
  const appF = document.getElementById('clientsAppFilter')?.value || '';
  const rows = clients.filter((c) => {
    if (appF && c.app_type !== appF) return false;
    if (clientChip && c.status !== clientChip) return false;
    return q ? qNorm(c) : true;
  });

  if (!rows.length) {
    tbody.innerHTML = '';
    grid.innerHTML = '';
    empty.hidden = false;
    if (clients.length) {
      empty.querySelector('.empty-t').textContent = 'Tidak ada yang cocok';
      empty.querySelector('.empty-d').textContent = 'Ubah kata kunci atau filter app/status.';
    } else if (clientsLoadError) {
      empty.querySelector('.empty-t').textContent = 'Data klien gagal dimuat';
      empty.querySelector('.empty-d').textContent = 'Ini bukan berarti belum ada klien — periksa koneksi/proxy lalu muat ulang.';
    } else {
      empty.querySelector('.empty-t').textContent = 'Belum ada klien';
      empty.querySelector('.empty-d').textContent = 'Data klien muncul otomatis saat aplikasi klien pertama kali terhubung.';
    }
    return;
  }
  empty.hidden = true;

  // ── Tabel (desktop) ──
  // Device code yang sama bisa punya >1 baris di cloud (re-anchor/reinstall).
  // Tandai supaya dua baris yang identik itu jelas BUKAN dua perangkat berbeda.
  const rowsByDevice = new Map();
  clients.forEach((c) => {
    if (!c.device_code) return;
    rowsByDevice.set(c.device_code, (rowsByDevice.get(c.device_code) || 0) + 1);
  });
  tbody.innerHTML = rows.map((c) => {
    const m = metaFor(c.app_type);
    // Baris tanpa nama usaha (mis. 5 baris rosok yang belum isi profil) akan
    // tampil "— —" dan IDENTIK satu sama lain. Pakai device code sebagai
    // identitas, unit_id sebagai sub-teks (unik per baris, termasuk device
    // yang punya 2 baris cloud).
    const nama = c.nama_usaha || c.nama_pemilik || c.device_code || '—';
    const kontak = normalizePhone(c.no_whatsapp) || c.email || '';
    const sub = [c.nama_usaha ? c.nama_pemilik : '', kontak].filter(Boolean).join(' · ')
      || c.unit_id || c.device_code || '—';
    const dupN = rowsByDevice.get(c.device_code) || 1;
    const dupBadge = dupN > 1
      ? `<span class="badge amber" title="Device code ini punya ${dupN} baris di cloud — indikasi duplikat">⚠ ${dupN} baris</span>`
      : '';
    return `
      <tr data-id="${escapeHtml(c.id)}">
        <td><div class="ct-icon">${appIcon(c.app_type, 16)}</div></td>
        <td>
          <div class="ct-name">${escapeHtml(nama)}</div>
          <div class="ct-kode">${escapeHtml(sub)}</div>
        </td>
        <td>
          <div class="ct-name" style="font-weight:600">${escapeHtml(m.label)}</div>
          <div class="ct-kode mono">${escapeHtml(c.unit_id || c.device_code || m.kodeProduk || '—')}</div>
        </td>
        <td>${dupBadge ? dupBadge + ' ' : ''}${statusBadgeHtml(c)}</td>
        <td>${escapeHtml(c.kabkota || c.provinsi || '—')}</td>
        <td class="ct-quota">${txInfoHtml(c)}</td>
        <td class="ct-seen">${formatRelativeTime(c.last_seen)}</td>
        <td class="ct-actions">
          <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); openClientPage('${escapeHtml(c.id)}')" aria-label="Detail ${escapeHtml(nama)}" title="Detail">${icon('pencil', 14)}</button>
        </td>
      </tr>`;
  }).join('');
  tbody.querySelectorAll('tr').forEach((tr) => {
    tr.style.cursor = 'pointer';
    tr.addEventListener('click', () => { rememberFocusOrigin(tr); openClientPage(tr.dataset.id); });
  });

  // ── Kartu (mobile) — dense rows ala native, reuse sistem .oc-* outreach ──
  grid.innerHTML = rows.map((c) => {
    const m = metaFor(c.app_type);
    const nama = c.nama_usaha || c.nama_pemilik || c.device_code || '—';
    const kontak = normalizePhone(c.no_whatsapp) || c.email || '';
    const sm = stageMeta(c.status);
    const q = Number(catalogProductFor(c.app_type)?.txQuota) || 100;
    return `
      <div class="oc-row" data-id="${escapeHtml(c.id)}" role="button" tabindex="0" aria-label="Detail ${escapeHtml(nama)}">
        <div class="oc-ava" title="${escapeHtml(m.label)}">${appIcon(c.app_type, 18)}</div>
        <div class="oc-main">
          <div class="oc-name">${escapeHtml(nama)}</div>
          <div class="oc-sub">${escapeHtml([m.label, c.kabkota].filter(Boolean).join(' · ') || '—')} · <span class="mono">${txInfoHtml(c)}</span></div>
        </div>
        <div class="oc-side">
          <span class="badge ${sm.tone}">${escapeHtml(plainLabel(sm.label))}</span>
          <button class="oc-more" aria-label="Detail ${escapeHtml(nama)}" title="Detail">${icon('pencil', 14)}</button>
        </div>
      </div>`;
  }).join('');
  grid.querySelectorAll('.oc-row').forEach((row) => {
    row.addEventListener('click', () => { rememberFocusOrigin(row); openClientPage(row.dataset.id); });
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rememberFocusOrigin(row); openClientPage(row.dataset.id); }
    });
  });
}

// ══════════════════════════════════════════════════════════════════════════
// HUB — pengelompokan akun (pemilik) + daftar akun
// ══════════════════════════════════════════════════════════════════════════

/** Kunci akun untuk satu baris klien.
 *  WA dinormalisasi (normalizePhone: 08xx → 62xx) supaya 082325103336 dan
 *  6282325103336 dianggap orang yang sama. Tanpa WA → satu baris = satu akun. */
function hubAccountKeyFor(c) {
  const wa = normalizePhone(c.no_whatsapp || '');
  if (wa) return 'wa:' + wa;
  return 'unit:' + (c.unit_id || c.id || '');
}

/** Bangun grup akun dari baris clients + data lisensi HUB.
 *  Pengelompokan PRIMER = nomor WA (satu orang = satu akun, berapa pun app &
 *  perangkatnya). GID hanya menempel sebagai identitas akun — bukan pemisah
 *  grup: baris instalasi yang sudah diklaim punya GID, yang belum tidak punya.
 *  Kalau GID jadi pemisah, akunnya terpecah jadi dua. */
function buildAccounts() {
  const identById = new Map(hubIdentities.map((i) => [i.id, i]));
  const licById = new Map(hubLicenses.map((l) => [l.id, l]));
  // Satu baris/outlet bisa punya >1 lisensi (lisensi lama dicabut + lisensi
  // baru). Kumpulkan SEMUA — `set` menimpa, dan karena daftar lisensi diurutkan
  // created_at DESC, lisensi TERLAMA justru yang menang (lisensi terbaru hilang).
  const licByClient = new Map();
  const licByOutlet = new Map();
  const pushLic = (map, key, l) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(l);
  };
  hubLicenses.forEach((l) => {
    pushLic(licByClient, l.source_client_id, l);
    pushLic(licByOutlet, l.outlet_ref, l);
  });
  const devByLic = new Map();
  const licByDevice = new Map();
  hubLicenseDevices.forEach((d) => {
    if (!devByLic.has(d.license_id)) devByLic.set(d.license_id, []);
    devByLic.get(d.license_id).push(d);
    const l = licById.get(d.license_id);
    if (l && d.status === 'active') licByDevice.set(d.device_code, l);
  });

  const groups = new Map();
  clients.forEach((c) => {
    const key = hubAccountKeyFor(c);
    let g = groups.get(key);
    if (!g) {
      g = { key, gid: null, wa: '', clients: [], licenseIds: new Set() };
      groups.set(key, g);
    }
    if (c.global_identity_id) g.gid = c.global_identity_id;
    if (!g.wa && c.no_whatsapp) g.wa = normalizePhone(c.no_whatsapp);
    g.clients.push(c);
    // Tautan lisensi → baris clients: baris asal (source_client_id), unit/outlet
    // (outlet_ref), atau perangkat aktif. Satu lisensi bisa ketemu lewat lebih
    // dari satu jalur — Set licenseIds yang mencegah dobel.
    const linked = [];
    if (licByClient.has(c.id)) linked.push(...licByClient.get(c.id));
    if (licByOutlet.has(c.unit_id)) linked.push(...licByOutlet.get(c.unit_id));
    const byCode = licByDevice.get(c.device_code);
    if (byCode) linked.push(byCode);
    linked.forEach((l) => g.licenseIds.add(l.id));
  });

  // Gabungkan kelompok yang ternyata satu akun (GID sama) — mis. baris ber-WA
  // dan baris tanpa WA yang milik orang yang sama.
  const byGid = new Map();
  groups.forEach((g) => { if (g.gid) { if (!byGid.has(g.gid)) byGid.set(g.gid, []); byGid.get(g.gid).push(g); } });
  byGid.forEach((list) => {
    if (list.length < 2) return;
    const main = list[0];
    list.slice(1).forEach((other) => {
      main.clients.push(...other.clients);
      other.licenseIds.forEach((id) => main.licenseIds.add(id));
      groups.delete(other.key);
      if (!main.wa && other.wa) main.wa = other.wa;
    });
  });

  // Lisensi yang tertaut ke sebuah akun (GID) ikut masuk grup akun tersebut,
  // walau baris clients-nya belum ada / belum ter-taut.
  // GID = kepemilikan MUTLAK. Kalau lisensi sudah diklaim ke akun A tapi baris
  // clients-nya nempel ke akun B, lisensi itu nongol di dua akun → jumlah
  // lisensi aktif terhitung dobel. Karena itu lisensi dilepas dari grup lain.
  hubLicenses.forEach((l) => {
    if (!l.global_identity_id) return;
    let target = null;
    groups.forEach((g) => { if (!target && g.gid === l.global_identity_id) target = g; });
    if (!target) {
      // Akun tanpa baris instalasi `clients` (lisensi diklaim/dibuat dari
      // Control) tetap punya identitas HUB. Ambil nama & WA dari identitas itu —
      // tanpa ini akun berlisensi tampil "Tanpa nama · tanpa WA" sehingga tidak
      // bisa dibedakan dari akun lain walau identitasnya lengkap.
      const ident = identById.get(l.global_identity_id);
      target = {
        key: 'gid:' + l.global_identity_id,
        gid: l.global_identity_id,
        wa: normalizePhone((ident && ident.phone_e164) || ''),
        clients: [],
        licenseIds: new Set()
      };
      groups.set(target.key, target);
    }
    groups.forEach((g) => { if (g !== target) g.licenseIds.delete(l.id); });
    target.licenseIds.add(l.id);
  });

  accounts = Array.from(groups.values()).map((g) => {
    const licenses = Array.from(g.licenseIds).map((id) => licById.get(id)).filter(Boolean);
    const devices = [];
    licenses.forEach((l) => (devByLic.get(l.id) || []).forEach((d) => devices.push({ ...d, license: l })));

    const apps = new Map();
    g.clients.forEach((c) => apps.set(c.app_type, (apps.get(c.app_type) || 0) + 1));
    licenses.forEach((l) => { if (!apps.has(l.app_type)) apps.set(l.app_type, 0); });

    // Nama akun harus DETERMINISTIK dan SINKRON dengan Akun Kasol.
    // Urutan `clients` berubah-ubah (last_seen), jadi "ambil yang pertama"
    // bikin nama akun melompat tiap ada perangkat yang heartbeat. Dan
    // nama usaha outlet (mis. "Warung mcfury pc" dari Kaki5) BUKAN nama
    // akun — aplikasi lain (KamarKos, Masjid) menampilkan nama Akun
    // Kasol (`global_identities.display_name`, mis. "amin maghfuri"),
    // jadi Control harus menampilkan nama yang sama untuk WA yang sama
    // (laporan 2026-12-11). Nama usaha tetap tampil di baris
    // Perangkat & Outlet dan baris Usaha/outlet di detail akun.
    // Prioritas:
    //   1) nama Akun Kasol (identitas HUB) bila akun sudah diklaim
    //   2) outlet pemilik lisensi aktif (yang bayar)
    //   3) nama usaha pertama, diurutkan stabil (unit_id)
    //   4) nama pemilik → 5) nomor WA → 6) "Tanpa nama"
    const identity = g.gid ? (identById.get(g.gid) || null) : null;
    const byUnit = [...g.clients].sort((x, y) =>
      String(x.unit_id || '').localeCompare(String(y.unit_id || ''), 'id'));
    const activeLicenses = licenses.filter((l) => l.status === 'active');
    const licOwner = activeLicenses
      .map((l) => g.clients.find((c) => c.id === l.source_client_id)
        || g.clients.find((c) => c.unit_id === l.outlet_ref))
      .find((c) => c && (c.nama_usaha || '').trim());
    const withUsaha = licOwner || byUnit.find((c) => (c.nama_usaha || '').trim());
    const withPemilik = byUnit.find((c) => (c.nama_pemilik || '').trim());
    const nama = (identity && (identity.display_name || '').trim())
      || (withUsaha && withUsaha.nama_usaha)
      || (withPemilik && withPemilik.nama_pemilik)
      || g.wa
      || 'Tanpa nama';

    // Perangkat terpakai + jatah dihitung dari lisensi AKTIF saja. Kalau lisensi
    // lama (dicabut/expired) ikut dihitung, kuotanya ngaco ("1/2 dev" padahal
    // paketnya cuma 1 perangkat).
    const activeDevices = activeLicenses.reduce((s, l) =>
      s + (devByLic.get(l.id) || []).filter((d) => d.status === 'active').length, 0);
    const deviceCodes = Array.from(new Set(g.clients.map((c) => c.device_code).filter(Boolean)));
    // Baris client per kode device (device yang sama bisa punya >1 baris cloud —
    // artefak re-anchor/re-install). Dipakai untuk menandai duplikat di detail.
    const rowsByDevice = new Map();
    g.clients.forEach((c) => {
      if (!c.device_code) return;
      rowsByDevice.set(c.device_code, (rowsByDevice.get(c.device_code) || 0) + 1);
    });
    const memberships = hubMemberships.filter((m) => m.global_identity_id === g.gid);
    return {
      key: g.key,
      gid: g.gid,
      identity,
      wa: g.wa,
      nama,
      clients: g.clients,
      licenses,
      devices,
      apps: Array.from(apps.keys()),
      appCount: apps.size,
      activeLicenses: activeLicenses.length,
      activeDevices,
      deviceCodes,
      rowsByDevice,
      // Catatan 2026-12-05: kuota perangkat DIHAPUS — satu akun boleh dipakai di
      // berapa pun perangkat, jadi `deviceQuota` tidak lagi dihitung. Yang
      // dibatasi sekarang jumlah PENGGUNA (`products.max_users`, diatur di
      // Control > Katalog; ditegakkan `app_add_member` di DB).
      memberships,
      claimed: !!identity,
      claimable: !identity && licenses.length > 0 && !!g.wa && !hubLoadError
    };
  });

  // Urutan: akun ber-lisensi dulu, lalu multi-aplikasi, lalu alfabetis.
  accounts.sort((a, b) =>
    (b.activeLicenses - a.activeLicenses)
    || (b.appCount - a.appCount)
    || String(a.nama).localeCompare(String(b.nama), 'id')
  );
  return accounts;
}

/** Status agregat sebuah akun: lisensi dulu, kalau belum ada → pipeline. */
function accountStatusMeta(a) {
  if (a.activeLicenses > 0) return { key: 'aktif', label: '✅ Aktif', tone: 'green' };
  for (const st of PIPELINE_STAGES) {
    if (a.clients.some((c) => c.status === st.key)) return st;
  }
  if (a.clients.some((c) => c.status === 'arsip')) return { key: 'arsip', label: '📦 Arsip', tone: 'gray' };
  return { key: '', label: 'Tanpa status', tone: 'gray' };
}

/** Sub-teks baris akun.
 *  Desktop: identitas saja (WA). Jumlah perangkat sudah ada di kolom sendiri —
 *    memunculkannya dua kali dengan arti berbeda bikin membingungkan.
 *  Mobile (compact): WA + aplikasi. `.oc-sub` sengaja satu baris (nowrap +
 *  ellipsis) supaya baris rapat, jadi isinya harus pendek — kalau terlalu
 *  panjang, app pertama ketimpa jadi "Kasir …" yang tidak informatif.
 *  Akun tanpa WA ditampilkan pakai device code, tanpa itu semua akun
 *  "Tanpa nama" jadi baris identik dan tidak bisa dibedakan. */
function accountSubText(a, compact) {
  const labels = a.apps.map((at) => metaFor(at).label);
  const appTxt = labels.length > 1
    ? labels[0] + ' +' + (labels.length - 1)
    : (labels[0] || '');
  if (compact) {
    const id = a.wa || ('tanpa WA ' + (a.deviceCodes[0] || ''));
    return appTxt ? id + ' · ' + appTxt : id;
  }
  if (a.wa) return a.wa;
  const codes = a.deviceCodes.slice(0, 2).join(', ');
  const more = a.deviceCodes.length > 2 ? ' +' + (a.deviceCodes.length - 2) : '';
  return 'tanpa WA' + (codes ? ' · ' + codes + more : '');
}

/** Render daftar akun: TABEL (desktop) + KARTU (mobile). */
function renderAccounts() {
  const tbody = document.getElementById('accountsTableBody');
  const grid = document.getElementById('accountsCardList');
  const empty = document.getElementById('clientsEmpty');
  if (!tbody || !grid || !empty) return;

  const q = (document.getElementById('clientsSearch')?.value || '').toLowerCase();
  const appF = document.getElementById('clientsAppFilter')?.value || '';

  const rows = accounts.filter((a) => {
    if (appF && !a.apps.includes(appF)) return false;
    if (clientChip) {
      const hit = a.clients.some((c) => c.status === clientChip);
      const licHit = clientChip === 'aktif' && a.activeLicenses > 0;
      if (!hit && !licHit) return false;
    }
    if (!q) return true;
    return [a.nama, a.wa, a.gid, a.apps.join(' '), a.deviceCodes.join(' ')]
      .some((v) => (v || '').toLowerCase().includes(q));
  });

  if (!rows.length) {
    tbody.innerHTML = '';
    grid.innerHTML = '';
    empty.hidden = false;
    if (accounts.length) {
      empty.querySelector('.empty-t').textContent = 'Tidak ada akun yang cocok';
      empty.querySelector('.empty-d').textContent = 'Ubah kata kunci, filter app, atau status pipeline.';
    } else if (clientsLoadError) {
      empty.querySelector('.empty-t').textContent = 'Data akun gagal dimuat';
      empty.querySelector('.empty-d').textContent = 'Ini bukan berarti belum ada akun — periksa koneksi/proxy lalu muat ulang.';
    } else {
      empty.querySelector('.empty-t').textContent = 'Belum ada akun';
      empty.querySelector('.empty-d').textContent = 'Data akun muncul otomatis saat aplikasi klien pertama kali terhubung.';
    }
    return;
  }
  empty.hidden = true;

  // ── Tabel (desktop) ──
  tbody.innerHTML = rows.map((a) => {
    const sm = accountStatusMeta(a);
    const appChips = a.apps.map((at) =>
      `<span class="hub-app-chip">${appIcon(at, 12)} ${escapeHtml(metaFor(at).label)}</span>`
    ).join('');
    // Kolom Lisensi: jumlah lisensi aktif + status akun.
    // Badge "x/y dev" DIHAPUS 2026-12-05 — jatah perangkat sudah tidak ada;
    // jumlah perangkat tetap tampil di kolomnya sendiri.
    // Kolom Perangkat: JUMLAH DEVICE UNIK milik akun (device sama yang punya
    // >1 baris cloud dihitung 1 — itu satu device fisik).
    const licBadge = hubLoadError
      ? '<span class="badge gray">— gagal dimuat</span>'
      : (a.activeLicenses > 0
        ? `<span class="badge green">${a.activeLicenses} aktif</span>`
        : '<span class="badge gray">Belum ada lisensi</span>');
    const acctBadge = hubLoadError ? ''
      : (a.claimed
        ? (loginSiap(a)
          ? '<span class="badge teal">🔑 Akun Hub</span>'
          : '<span class="badge amber" title="Akun ini sudah punya identitas, tapi belum punya kredensial login (WA + PIN). Buka detail → Siapkan Login.">🔐 Belum bisa login</span>')
        : (a.claimable ? '<span class="badge amber">Belum diklaim</span>' : ''));
    const devTxt = a.deviceCodes.length ? `${a.deviceCodes.length}` : '—';
    return `
      <tr data-key="${escapeHtml(a.key)}">
        <td><div class="ct-icon hub-ava">👤</div></td>
        <td>
          <div class="ct-name">${escapeHtml(a.nama)}</div>
          <div class="ct-kode">${escapeHtml(accountSubText(a))}</div>
        </td>
        <td><div class="hub-app-list">${appChips}</div></td>
        <td>${licBadge} ${acctBadge}</td>
        <td class="ct-seen">${escapeHtml(devTxt)}</td>
        <td><span class="badge ${sm.tone}">${escapeHtml(plainLabel(sm.label))}</span></td>
        <td class="ct-actions">
          ${a.wa ? `<button class="oc-wa" data-crm-wa-account="${escapeHtml(a.key)}" aria-label="Kirim pesan WhatsApp" title="Kirim pesan WhatsApp">💬</button>` : ''}
        </td>
      </tr>`;
  }).join('');
  tbody.querySelectorAll('tr').forEach((tr) => {
    tr.style.cursor = 'pointer';
    tr.addEventListener('click', () => { rememberFocusOrigin(tr); openAccountPage(tr.dataset.key); });
  });
  tbody.querySelectorAll('[data-crm-wa-account]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const acct = accounts.find((x) => x.key === el.dataset.crmWaAccount);
      if (acct) window.openCrmWhatsApp({ kind: 'klien', clientId: acct.clients[0]?.id, phone: acct.wa, nama: acct.nama, usaha: acct.nama, produk: acct.apps.map((at) => metaFor(at).label).join(', ') });
    });
  });
  // ── Kartu (mobile) ──
  grid.innerHTML = rows.map((a) => {
    const sm = accountStatusMeta(a);
    return `
      <div class="oc-row" data-key="${escapeHtml(a.key)}" role="button" tabindex="0" aria-label="Detail akun ${escapeHtml(a.nama)}">
        <div class="oc-ava hub-ava">👤</div>
        <div class="oc-main">
          <div class="oc-name">${escapeHtml(a.nama)}</div>
          <div class="oc-sub">${escapeHtml(accountSubText(a, true))}</div>
        </div>
        <div class="oc-side">
          <span class="badge ${sm.tone}">${escapeHtml(plainLabel(sm.label))}</span>
          ${a.wa ? `<button class="oc-wa" data-crm-wa-account="${escapeHtml(a.key)}" aria-label="Kirim pesan WhatsApp" title="Kirim pesan WhatsApp">💬</button>` : ''}
        </div>
      </div>`;
  }).join('');
  grid.querySelectorAll('[data-crm-wa-account]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const acct = accounts.find((x) => x.key === el.dataset.crmWaAccount);
      if (acct) window.openCrmWhatsApp({ kind: 'klien', clientId: acct.clients[0]?.id, phone: acct.wa, nama: acct.nama, usaha: acct.nama, produk: acct.apps.map((at) => metaFor(at).label).join(', ') });
    });
  });
  grid.querySelectorAll('.oc-row').forEach((row) => {
    row.addEventListener('click', () => { rememberFocusOrigin(row); openAccountPage(row.dataset.key); });
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rememberFocusOrigin(row); openAccountPage(row.dataset.key); }
    });
  });
}

/** Ganti tampilan daftar: 'account' (kelompok pemilik) | 'device' (baris lama). */
window.setClientViewMode = function (mode) {
  const next = mode === 'device' ? 'device' : 'account';
  if (clientViewMode === next) return;
  clientViewMode = next;
  document.querySelectorAll('.oc-seg-view .oc-seg-b').forEach((b) => {
    const on = b.dataset.view === next;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  renderAll();
  const page = document.getElementById('clientDetailPage');
  if (page) page.hidden = true;
  pageClientId = null;
  pageAccountKey = null;
  const list = document.getElementById('clientsList');
  if (list) list.hidden = false;
  renderAll();
};

/* ============ Halaman detail akun (flip page) ============ */

window.openAccountPage = function (key) {
  if (!accounts.some((a) => a.key === key)) return;
  if (!pageReturnFocus) rememberFocusOrigin();   // klik sudah sering menyetor pemicunya
  pageAccountKey = key;
  pageClientId = null;
  pageAccountReturn = null;
  renderAccountPage();
  const list = document.getElementById('clientsList');
  const page = document.getElementById('clientDetailPage');
  if (list) list.hidden = true;
  if (page) {
    page.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  focusDetailPage();
};

/** Detail akun: aplikasi, lisensi, perangkat, dan aksi admin. */
function renderAccountPage() {
  const page = document.getElementById('clientDetailPage');
  if (!page || !pageAccountKey) return;
  const keepFocus = captureDetailFocus();
  const a = accounts.find((x) => x.key === pageAccountKey);
  if (!a) { closeClientPage(); return; }
  const esc = escapeHtml;
  const sm = accountStatusMeta(a);

  // Badge status akun Hub — label SAMA dengan di daftar (belum diklaim),
  // supaya tidak terlihat seperti dua state berbeda.
  // 🔐 "Belum bisa login" = identitas sudah ada tapi BELUM punya auth user
  // (kredensial WA + PIN) → pelanggan tidak bisa masuk sama sekali.
  const acctBadge = a.claimed
    ? (loginSiap(a)
      ? '<span class="badge teal">🔑 Akun Hub</span>'
      : '<span class="badge amber" title="Belum punya kredensial login (WA + PIN). Gunakan tombol Siapkan Login di bawah.">🔐 Belum bisa login</span>')
    : (a.claimable ? '<span class="badge amber">Belum diklaim</span>' : '<span class="badge gray">Tanpa akun Hub</span>');

  const claimBtn = !a.claimed && a.claimable
    ? `<button type="button" class="btn btn-primary btn-sm" data-acct-claim="${esc(a.key)}">🔑 Buat Akun Hub</button>`
    : '';

  // Akun sudah ada identitasnya tapi belum bisa login → siapkan kredensialnya.
  const prepareBtn = (a.claimed && !loginSiap(a) && a.wa)
    ? `<button type="button" class="btn btn-outline btn-sm" data-acct-prepare-login="${esc(a.key)}">🔐 Siapkan Login</button>`
    : '';

  // Panel kredensial (muncul setelah "Siapkan Login" sukses) — admin menyalin
  // lalu menyerahkannya ke pelanggan.
  const loginPanelHtml = (preparedLogin && preparedLogin.key === a.key)
    ? `<div class="login-creds" data-login-panel>
         <div class="login-creds-t">🔐 Login sudah siap — serahkan ke pelanggan</div>
         <div class="sheet-info">
           <div class="sheet-info-r"><span class="sheet-info-l">WhatsApp</span><span class="sheet-info-v mono">${esc(preparedLogin.wa)}</span></div>
           <div class="sheet-info-r"><span class="sheet-info-l">PIN</span><span class="sheet-info-v login-creds-pin">${esc(preparedLogin.pin)}</span></div>
         </div>
         <div class="login-creds-row">
           <button type="button" class="btn btn-outline btn-sm" data-login-copy>Salin kredensial</button>
           <button type="button" class="btn btn-outline btn-sm" data-login-hide>Sembunyikan</button>
         </div>
         <div class="muted" style="margin-top:8px">Pelanggan bisa mengganti PIN-nya sendiri di Akun Kasol → Keamanan.</div>
       </div>`
    : '';

  // Baris lisensi per aplikasi
  const licRows = a.licenses.map((l) => {
    const m = metaFor(l.app_type);
    const devs = a.devices.filter((d) => d.license_id === l.id);
    const activeDevs = devs.filter((d) => d.status === 'active');
    const tone = l.status === 'active' ? 'green' : (l.status === 'expired' ? 'amber' : 'gray');
    const statusTxt = l.status === 'active' ? '✅ Lisensi aktif'
      : l.status === 'expired' ? '⏰ Kedaluwarsa'
      : (l.status === 'revoked' ? '🚫 Dicabut' : 'Lisensi belum aktif');
    // Batas PENGGUNA aplikasi ini (products.max_users, diatur di Control >
    // Katalog). null/kosong = tanpa batas. Perangkat TIDAK lagi dibatasi
    // (2026-12-05): `l.max_devices` cuma kolom warisan yang tidak menahan apa
    // pun, jadi tidak ditampilkan sebagai kuota.
    const prod = catalogProductFor(l.app_type);
    const prodMaxUsers = prod ? prod.maxUsers : undefined; // undefined = produk belum termuat
    const penggunaBadge = !prod
      ? ''
      : `<span class="badge blue" title="Batas jumlah pengguna per akun. Diatur di Control > Katalog aplikasi ini.">👥 ${esc(prodMaxUsers === null || prodMaxUsers === undefined ? 'Pengguna tanpa batas' : 'Maks ' + Number(prodMaxUsers) + ' pengguna')}</span>`;
    // F1b: outlet lisensi ≠ outlet akun → app klien tidak menemukan lisensi ini.
    const mm = outletMismatchFor(a, l);
    const mmBadge = mm
      ? `<span class="badge amber" title="Lisensi terdaftar di outlet ${esc(mm.licenseOutlet)}, sedangkan akun memakai outlet ${esc(mm.accountOutlet)}. app_my_license mencocokkan lisensi lewat outlet → pelanggan bisa ditolak dengan pesan &quot;Belum ada lisensi aktif&quot; walau lisensinya aktif.">⚠ Outlet tak sinkron</span>`
      : '';
    const mmBtn = mm
      ? `<button type="button" class="btn btn-outline btn-sm" data-lic-sync-outlet="${esc(l.id)}"
               data-sync-outlet="${esc(mm.accountOutlet)}"
               title="Samakan outlet lisensi dengan outlet akun (${esc(mm.accountOutlet)})">🔗 Sinkronkan outlet</button>`
      : '';
    // Catatan 2026-12-05: kuota perangkat DIHAPUS — `app_my_license` tidak lagi
    // menolak aktivasi karena jumlah perangkat. Tombol nonaktif/aktif di sini
    // tetap berguna untuk mematikan perangkat yang hilang/rusak (memaksa login
    // ulang dari perangkat itu), bukan lagi untuk membebaskan slot kuota.
    const devChip = (d) => {
      const aktif = d.status === 'active';
      const seen = d.last_seen || d.activated_at;
      const title = (aktif ? 'Perangkat aktif' : 'Perangkat nonaktif')
        + (seen ? ' · terakhir terlihat ' + formatRelativeTime(seen) : '');
      return `
          <span class="hub-dev ${esc(d.status)}" title="${esc(title)}">
            ${aktif ? '●' : '○'} ${esc(d.device_code)}${d.device_label ? ' · ' + esc(d.device_label) : ''}
            <button type="button" class="dev-toggle" data-lic-dev-toggle="${esc(d.id)}"
                    data-next-status="${aktif ? 'revoked' : 'active'}"
                    title="${aktif ? 'Nonaktifkan perangkat ini' : 'Aktifkan kembali perangkat'}"
                    aria-label="${aktif ? 'Nonaktifkan' : 'Aktifkan'} ${esc(d.device_code)}">${aktif ? '✕' : '↺'}</button>
          </span>`;
    };
    // Dedupe TAMPILAN (2026-12-11): aplikasi web/preview yang kode
    // perangkatnya acak per sesi (mis. masjid-neon-<acak16> dari
    // localStorage yang selalu baru di browser audit/preview) melahirkan
    // banyak baris untuk PC yang sama. Baris dengan status + label +
    // awalan kode yang sama dilipat jadi satu chip berisi jumlah baris
    // dan terakhir terlihat; ketuk ▾ untuk melihat/menonaktifkan per
    // baris. Data di database TIDAK dihapus atau digabung dari sini.
    const devGroups = new Map();
    for (const d of devs) {
      const code = String(d.device_code || '');
      const prefix = code.replace(/-[0-9a-f]{8,}$/i, '');
      const key = [d.status, d.device_label || '', prefix].join('|');
      if (!devGroups.has(key)) {
        devGroups.set(key, { prefix, label: d.device_label || '', status: d.status, items: [] });
      }
      devGroups.get(key).items.push(d);
    }
    const devHtml = devs.length
      ? [...devGroups.values()].map((g) => {
          if (g.items.length === 1) return devChip(g.items[0]);
          const aktif = g.status === 'active';
          const last = g.items.map((d) => d.last_seen || d.activated_at || '').sort().pop();
          return `
          <span class="hub-dev hub-dev-group ${esc(g.status)}" title="${esc(g.items.length + ' baris perangkat dengan awalan kode dan label yang sama — biasanya sesi dari perangkat yang sama, bukan ' + g.items.length + ' perangkat berbeda')}">
            ${aktif ? '●' : '○'} ${esc(g.prefix)}${g.label ? ' · ' + esc(g.label) : ''} · ${g.items.length} baris${last ? ' · terakhir ' + esc(formatRelativeTime(last)) : ''}
            <button type="button" class="dev-toggle" data-dev-group-toggle aria-expanded="false"
                    title="Lihat ${g.items.length} baris perangkat ini"
                    aria-label="Lihat ${g.items.length} baris perangkat ${esc(g.prefix)}">▾</button>
          </span><span class="hub-dev-sub" hidden>${g.items.map(devChip).join('')}</span>`;
        }).join('')
      : '<span class="muted">Belum ada perangkat terdaftar</span>';
    return `
      <div class="hub-lic-row">
        <div class="hub-lic-app">${appIcon(l.app_type, 16)} ${esc(m.label)}</div>
        <div class="hub-lic-mid">
          <div class="hub-lic-meta">
            <span class="badge ${tone}">${esc(statusTxt)}</span>
            ${l.expires_at
              ? `<span class="badge amber">Berakhir ${esc(formatDate(l.expires_at))}</span>`
              : '<span class="badge gray">Seumur hidup</span>'}
            ${Number(l.tx_used) ? `<span class="badge gray">${Number(l.tx_used)} trx terpakai</span>` : ''}
            ${mmBadge}
          </div>
          <div class="hub-dev-list">${devHtml}</div>
        </div>
        <div class="hub-lic-act">
          ${penggunaBadge}
          ${mmBtn}
          <small class="muted" style="flex:1 0 100%;text-align:right">Batas pengguna dari Katalog · berlaku semua akun</small>
        </div>
      </div>`;
  }).join('') || '<div class="muted" style="padding:var(--s3) 0">Belum ada lisensi untuk akun ini.</div>';

  // Judul bagian: bedakan BARIS instalasi vs JUMLAH PERANGKAT. Device yang
  // sama bisa punya 2 baris cloud → angka sebelumnya bikin "7" vs "6" kelihatan
  // kontradiktif (kolom Perangkat di list = 6, judul = 7).
  const devSecTitle = a.clients.length === a.deviceCodes.length
    ? `Perangkat & Outlet (${a.clients.length})`
    : `Perangkat & Outlet (${a.clients.length} baris · ${a.deviceCodes.length} perangkat)`;

  // Baris perangkat (dari baris clients)
  const clientRows = a.clients.map((c) => {
    // Device code yang sama bisa punya >1 baris di cloud (artefak re-anchor /
    // reinstall). Tandai supaya admin tahu itu duplikat, bukan device berbeda.
    const dupN = a.rowsByDevice.get(c.device_code) || 1;
    const dupBadge = dupN > 1
      ? `<span class="badge amber" title="Device code ini punya ${dupN} baris di cloud — indikasi duplikat">⚠ ${dupN} baris</span>`
      : '';
    return `
    <div class="oc-row" data-client="${esc(c.id)}" role="button" tabindex="0" aria-label="Detail ${esc(c.nama_usaha || c.device_code)}">
      <div class="oc-ava">${appIcon(c.app_type, 18)}</div>
      <div class="oc-main">
        <div class="oc-name">${esc(c.nama_usaha || c.device_code || '—')}</div>
        <div class="oc-sub">${esc(metaFor(c.app_type).label)} · <span class="mono">${esc(c.device_code || '—')}</span>${c.nama_pemilik ? ' · ' + esc(c.nama_pemilik) : ''}</div>
      </div>
      <div class="oc-side">
        ${dupBadge}
        ${statusBadgeHtml(c)}
        ${c.no_whatsapp ? `<button class="oc-wa" data-crm-wa-device="${esc(c.id)}" aria-label="Kirim pesan WhatsApp" title="Kirim pesan WhatsApp">💬</button>` : ''}
        <button class="oc-more" aria-label="Detail" title="Detail">${icon('pencil', 14)}</button>
      </div>
    </div>`;
  }).join('');

  page.innerHTML = `
    <div class="cd-head cd-head-sticky">
      <button type="button" class="cd-ab-close" onclick="closeClientPage()" aria-label="Tutup detail akun">✕</button>
      <div class="cd-title">
        <h3>${esc(a.nama)}</h3>
        <div class="cd-badges">
          <span class="badge ${sm.tone}">${esc(plainLabel(sm.label))}</span>
          ${acctBadge}
          <span class="badge gray">${a.appCount} aplikasi</span>
        </div>
      </div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Akun</div>
      <div class="sheet-info">
        <div class="sheet-info-r"><span class="sheet-info-l">Nama</span><span class="sheet-info-v">${esc(a.nama)}</span></div>
        ${(() => {
          // Nama usaha/outlet per aplikasi (mis. Warung mcfury pc di Kaki5,
          // Kos Melati di KamarKos) — bukan nama akun; nama akun di atas
          // mengikuti Akun Kasol supaya sinkron antar-aplikasi.
          const usaha = [...new Set(a.clients.map((c) => (c.nama_usaha || '').trim()).filter(Boolean))]
            .filter((u) => u !== a.nama);
          return usaha.length
            ? `<div class="sheet-info-r"><span class="sheet-info-l">Usaha/outlet</span><span class="sheet-info-v">${esc(usaha.join(', '))}</span></div>`
            : '';
        })()}
        <div class="sheet-info-r"><span class="sheet-info-l">WhatsApp</span><span class="sheet-info-v">${esc(a.wa || '—')}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Global ID</span><span class="sheet-info-v mono">${esc(a.gid || '— belum ada akun —')}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Status login</span><span class="sheet-info-v">${esc(
          !a.claimed ? '— belum ada akun —'
            : (loginSiap(a) ? '✅ Siap (WA + PIN)'
              : '🔐 Belum ada kredensial — pelanggan belum bisa masuk'))}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Aplikasi</span><span class="sheet-info-v">${esc(a.apps.map((at) => metaFor(at).label).join(', ') || '—')}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Perangkat</span><span class="sheet-info-v">${esc(a.deviceCodes.join(', ') || '—')}</span></div>
      </div>
      ${loginPanelHtml}
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Lisensi per Aplikasi</div>
      <div class="hub-lic-list">${hubLoadError
        ? '<div class="muted" style="padding:var(--s3) 0">Data lisensi gagal dimuat — muat ulang halaman.</div>'
        : licRows}</div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">${esc(devSecTitle)}</div>
      <div class="oc-list" style="padding:0">${clientRows}</div>
    </div>

    <div class="cd-actionbar">
      ${a.wa ? '<button type="button" class="btn btn-primary cd-ab-btn" data-crm-wa-account="' + esc(a.key) + '">💬 Kirim Pesan</button>' : ''}
      ${claimBtn ? claimBtn.replace('btn btn-primary btn-sm', 'btn btn-primary cd-ab-btn') : ''}
      ${prepareBtn ? prepareBtn.replace('btn btn-outline btn-sm', 'btn btn-outline cd-ab-btn') : ''}
    </div>
  `;

  // Aksi: kirim pesan WhatsApp akun
  page.querySelectorAll('[data-crm-wa-account]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const acct = accounts.find((x) => x.key === el.dataset.crmWaAccount);
      if (!acct) return;
      window.openCrmWhatsApp({
        kind: 'klien', clientId: acct.clients[0]?.id || null, phone: acct.wa, nama: acct.nama,
        usaha: acct.nama, produk: acct.apps.map((at) => metaFor(at).label).join(', '),
        kota: acct.clients.find((c) => c.kabkota)?.kabkota || ''
      });
    });
  });

  // Aksi: buat akun Hub
  page.querySelectorAll('[data-acct-claim]').forEach((el) => {
    el.addEventListener('click', () => createHubAccount(el.dataset.acctClaim));
  });

  // Aksi: siapkan kredensial login (WA + PIN) untuk akun tanpa auth user.
  page.querySelectorAll('[data-acct-prepare-login]').forEach((el) => {
    el.addEventListener('click', () => window.prepareAccountLogin(el.dataset.acctPrepareLogin));
  });

  // Aksi: samakan outlet lisensi dengan outlet akun (F1b — cegah gerbang login
  // klien menolak lisensi yang sebenarnya sah).
  page.querySelectorAll('[data-lic-sync-outlet]').forEach((el) => {
    el.addEventListener('click', () => syncLicenseOutlet(el.dataset.licSyncOutlet, el.dataset.syncOutlet));
  });

  // Panel kredensial hasil "Siapkan Login" — ditampilkan sekali supaya admin
  // bisa menyalin lalu menyerahkannya ke pelanggan.
  const plBox = page.querySelector('[data-login-panel]');
  if (plBox) {
    const copyBtn = plBox.querySelector('[data-login-copy]');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const teks = `Akun Kasol\nWhatsApp: ${preparedLogin.wa}\nPIN: ${preparedLogin.pin}`;
        try {
          await navigator.clipboard.writeText(teks);
          showToast('Kredensial disalin.', 2000, 'success');
        } catch {
          showToast('Gagal menyalin — blok teks di atas secara manual.', 3000, 'error');
        }
      });
    }
    const hideBtn = plBox.querySelector('[data-login-hide]');
    if (hideBtn) {
      hideBtn.addEventListener('click', () => { preparedLogin = null; renderAccountPage(); });
    }
  }

  // Batas pengguna TIDAK diatur di sini (2026-12-05): satu angka global per
  // aplikasi ada di Control > Katalog (`products.max_users`) dan langsung dibaca
  // klien lewat `app_add_member`. Kuota perangkat sudah dihapus. Di kartu Klien
  // hanya tersisa aksi nonaktif/aktifkan perangkat.

  // Buka/tutup lipatan baris perangkat sejenis (dedupe tampilan di atas).
  page.querySelectorAll('[data-dev-group-toggle]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const sub = el.closest('.hub-dev-group')?.nextElementSibling;
      if (!sub) return;
      const open = sub.hidden;
      sub.hidden = !open;
      el.setAttribute('aria-expanded', String(open));
      el.textContent = open ? '▴' : '▾';
    });
  });

  // Aksi Fase B1: nonaktifkan / aktifkan kembali perangkat pada lisensi akun.
  page.querySelectorAll('[data-lic-dev-toggle]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      setLicenseDeviceStatus(el.dataset.licDevToggle, el.dataset.nextStatus);
    });
  });

  // Aksi: kirim pesan WhatsApp dari baris perangkat
  page.querySelectorAll('[data-crm-wa-device]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const c = a.clients.find((x) => x.id === el.dataset.crmWaDevice);
      if (!c) return;
      window.openCrmWhatsApp({
        kind: 'klien', clientId: c.id, phone: c.no_whatsapp, nama: c.nama_pemilik || c.nama_usaha || c.device_code,
        usaha: c.nama_usaha || c.nama_pemilik || 'usaha Kakak', produk: metaFor(c.app_type).label,
        kota: c.kabkota || c.kecamatan || ''
      });
    });
  });

  // Aksi: buka detail perangkat (kembali ke akun setelah ditutup)
  page.querySelectorAll('[data-client]').forEach((el) => {
    const go = () => {
      pageAccountReturn = pageAccountKey;
      openClientPage(el.dataset.client);
    };
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
    });
  });

  restoreDetailFocus(keepFocus);
}

/**
 * Buat akun Hub untuk sebuah akun (grup), lalu klaim lisensinya.
 * Urutan: (1) insert global_identities → (2) rpc license_claim_identity per lisensi.
 * RPC memverifikasi profil (nama usaha / WA) → lisensi orang lain tidak bisa diklaim diam-diam.
 */
window.createHubAccount = async function (key) {
  const a = accounts.find((x) => x.key === key);
  if (!a) { showToast('Akun tidak ditemukan — muat ulang daftar', 2500, 'error'); return; }
  if (!a.wa) {
    showToast('Akun ini belum punya nomor WhatsApp — lengkapi di detail perangkat dulu', 3200, 'error');
    return;
  }
  const defaultName = a.nama || a.wa;
  const input = await promptDialog(
    'Buat Akun Hub untuk ' + a.wa + '\n\n'
    + 'Nama ini yang akan tampil di aplikasi Kasol.\n'
    + 'Akun ini menggabungkan semua aplikasi milik nomor tersebut.',
    defaultName
  );
  if (input === null) return;
  const displayName = String(input).trim() || defaultName;

  const btn = document.querySelector('[data-acct-claim]');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Memproses…'; }

  try {
    // 1) Idempoten: kalau nomor ini sudah punya akun Hub, PAKAI yang ada
    //    (bukan insert lagi → bentrok UNIQUE phone_e164).
    let gid = null;
    const found = await supabaseFetch(
      '/rest/v1/global_identities?phone_e164=eq.' + encodeURIComponent(a.wa) + '&limit=1'
    );
    if (!found.ok || !Array.isArray(found.data)) {
      throw new Error('Gagal memeriksa akun Hub yang sudah ada (HTTP ' + found.status + ')');
    }
    if (found.data[0]) {
      gid = found.data[0].id;
      // lengkapi nama kalau masih kosong
      if (!found.data[0].display_name) {
        const nameRes = await supabaseFetch('/rest/v1/global_identities?id=eq.' + encodeURIComponent(gid), {
          method: 'PATCH', data: { display_name: displayName },
          headers: { Prefer: 'return=representation' }
        });
        assertRowUpdated(nameRes, 'Akun Hub ada, tetapi nama gagal dilengkapi');
      }
    } else {
      const ins = await supabaseFetch('/rest/v1/global_identities', {
        method: 'POST',
        data: {
          phone_e164: a.wa,
          display_name: displayName,
          status: 'active',
          phone_verified_at: new Date().toISOString()
        },
        headers: { Prefer: 'return=representation' }
      });
      gid = ins.ok && ins.data && ins.data[0] && ins.data[0].id;
      if (!gid) {
        const detail = (ins.data && (ins.data.message || ins.data.error)) || ins.status;
        throw new Error('Gagal membuat akun: ' + detail);
      }
    }

    // 2) Klaim lisensi milik akun ini
    let claimed = 0;
    let failed = 0;
    for (const l of a.licenses) {
      const src = a.clients.find((c) => c.id === l.source_client_id)
        || a.clients.find((c) => c.unit_id === l.outlet_ref);
      const res = await supabaseFetch('/rest/v1/rpc/license_claim_identity', {
        method: 'POST',
        data: {
          p_license_id: l.id,
          p_global_identity_id: gid,
          p_profile: {
            nama_usaha: (src && src.nama_usaha) || '',
            no_whatsapp: (src && src.no_whatsapp) || a.wa
          }
        }
      });
      let ok = !!(res.ok && res.data && res.data.ok);
      if (!ok) {
        // Proxy kadang balas 502 padahal query-nya SUDAH jadi → verifikasi nyata.
        const check = await supabaseFetch('/rest/v1/licenses?id=eq.' + encodeURIComponent(l.id) + '&limit=1');
        const licNow = check.ok && check.data && check.data[0];
        ok = !!(licNow && licNow.global_identity_id === gid);
      }
      if (ok) claimed++; else failed++;
    }

    await loadClients();
    // Pengelompokan berbasis WA → kunci akun TIDAK berubah setelah diklaim.
    // Tetap cari ulang supaya halaman nempel di akun yang sama.
    const same = accounts.find((x) => x.key === key) || accounts.find((x) => x.gid === gid);
    if (same) pageAccountKey = same.key;
    pageAccountReturn = null;
    renderAccountPage();
    showToast(
      `🔑 Akun Hub siap • ${claimed} lisensi diklaim` + (failed ? ` • ${failed} gagal` : ''),
      3500,
      failed ? 'info' : 'success'
    );
  } catch (e) {
    console.error('[createHubAccount]', e);
    await loadClients();
    renderAccountPage();
    showToast('Gagal membuat akun: ' + (e.message || 'unknown'), 3500, 'error');
  }
};

/**
 * Siapkan kredensial login (WA + PIN) untuk akun yang SUDAH punya identitas
 * HUB tapi belum punya Supabase Auth user.
 *
 * Kenapa perlu (audit 2026-11-10): "Buat Akun Hub" hanya menulis baris
 * `global_identities` + klaim lisensi — TIDAK pernah membuat auth user.
 * Akun seperti itu tidak bisa masuk ke aplikasi mana pun: `signInWithPassword`
 * untuk `<wa>@accounts.kasirsolo.local` gagal karena user-nya belum ada.
 * Dari 17 identitas live, 12 punya kondisi ini.
 *
 * Cara: panggil Edge Function `account-register` — backend yang SAMA dengan
 * app klien (mitra/kaki5), jadi auth user + tautan identity konsisten.
 * PIN dibuat admin dan diserahkan ke pelanggan; pelanggan bisa menggantinya
 * sendiri di Akun Kasol → Keamanan (mitra).
 */
window.prepareAccountLogin = async function (key) {
  const a = accounts.find((x) => x.key === key);
  if (!a) { showToast('Akun tidak ditemukan — muat ulang daftar', 2500, 'error'); return; }
  if (!a.wa) {
    showToast('Akun ini belum punya nomor WhatsApp — lengkapi di detail perangkat dulu', 3200, 'error');
    return;
  }
  if (loginSiap(a)) {
    showToast('Akun ini sudah punya kredensial login.', 2500, 'info');
    return;
  }

  // PIN awal 6 digit. Admin boleh mengedit sebelum konfirmasi.
  const pinAcak = String(Math.floor(100000 + Math.random() * 900000));
  const input = await promptDialog(
    'Siapkan login untuk ' + a.wa + '\n\n'
    + 'Buat PIN 6 digit untuk masuk di semua aplikasi Kasol.\n'
    + 'PIN ini yang dipakai pelanggan — serahkan lewat WhatsApp.\n'
    + 'Pelanggan bisa menggantinya sendiri di Akun Kasol → Keamanan.',
    pinAcak
  );
  if (input === null) return;
  const pin = String(input).trim();
  if (!/^[0-9]{6,}$/.test(pin)) {
    showToast('PIN harus 6 digit angka.', 2500, 'error');
    return;
  }

  const nama = (a.identity && a.identity.display_name)
    || (a.nama && a.nama !== 'Tanpa nama' ? a.nama : a.wa);

  const btn = document.querySelector('[data-acct-prepare-login]');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Memproses…'; }

  try {
    const res = await supabaseFetch('/functions/v1/account-register', {
      method: 'POST',
      data: { wa: a.wa, pin, nama },
    });
    const body = res.data || {};

    if (res.ok && body.ok) {
      preparedLogin = { key, wa: a.wa, pin, nama };
      await loadClients();
      const same = accounts.find((x) => x.key === key);
      if (same) pageAccountKey = same.key;
      renderAccountPage();
      showToast('🔐 Login siap — serahkan PIN ke pelanggan.', 4000, 'success');
      return;
    }
    if (body.code === 'already_registered') {
      // Auth user sudah ada (mis. pelanggan sudah daftar sendiri) → sinkronkan.
      preparedLogin = null;
      await loadClients();
      renderAccountPage();
      showToast('Akun ini sudah punya kredensial login — data diperbarui.', 3500, 'info');
      return;
    }
    await loadClients();
    renderAccountPage();
    showToast('Gagal menyiapkan login: ' + (body.reason || body.code || res.status), 3500, 'error');
  } catch (e) {
    console.error('[prepareAccountLogin]', e);
    showToast('Gagal menyiapkan login: ' + (e.message || 'unknown'), 3500, 'error');
  }
};

/**
 * Catatan 2026-11-05: `toggleDevicePlan` & `setLicenseMaxDevices` DIHAPUS.
 * Kuota perangkat bukan lagi milik per-akun. Satu angka global ada di
 * `products.max_devices` dan diedit lewat Control > Katalog; trigger DB
 * (`products_propagate_device_quota`) menyinkronkan semua lisensi seketika.
 * Menulis ke `licenses.max_devices` kini ditimpa trigger, jadi kontrol lama
 * hanya akan membohongi admin.
 *
 * Catatan 2026-12-05: kuota perangkat DIHAPUS TOTAL dari ekosistem — satu akun
 * boleh dipasang di berapa pun perangkat, dan `products.max_devices` tinggal
 * kolom warisan yang tidak menahan apa pun. Yang dibatasi sekarang jumlah
 * PENGGUNA (`products.max_users`, juga di Katalog; ditegakkan `app_add_member`).
 *
 * Yang TETAP di kartu Klien: daftar perangkat + tombol nonaktif/aktifkan
 * (`setLicenseDeviceStatus`) — itu memang data per-akun.
 */

/**
 * Nonaktifkan / aktifkan kembali SATU perangkat pada lisensi akun.
 * Menulis `license_devices.status`. Perangkat yang dinonaktifkan tidak bisa
 * memakai lisensi akun ini lagi sampai diaktifkan ulang di sini atau login ulang
 * dari perangkat itu (RPC `license_activate_device`).
 * Catatan 2026-12-05: ini BUKAN lagi soal kuota — jumlah perangkat tidak
 * dibatasi; tombolnya untuk menendang perangkat hilang/rusak.
 */
async function setLicenseDeviceStatus(deviceId, nextStatus) {
  const status = nextStatus === 'active' ? 'active' : 'revoked';
  const label = status === 'active' ? 'mengaktifkan kembali' : 'menonaktifkan';
  if (!deviceId) return;
  if (!(await confirmDialog(`${status === 'active' ? 'Aktifkan kembali' : 'Nonaktifkan'} perangkat ini?\n\n`
    + (status === 'active'
      ? 'Perangkat ini boleh memakai lisensi akun lagi.'
      : 'Perangkat ini tidak bisa memakai lisensi akun lagi sampai diaktifkan ulang di sini atau login ulang dari perangkat itu.')))) return;
  try {
    const res = await supabaseFetch(`/rest/v1/license_devices?id=eq.${encodeURIComponent(deviceId)}`, {
      method: 'PATCH',
      data: {
        status,
        superseded_at: status === 'active' ? null : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Gagal mengubah status perangkat');
    await loadClients();
    renderAccountPage();
    showToast(status === 'active' ? '✅ Perangkat diaktifkan kembali' : '📱 Perangkat dinonaktifkan', 2500, 'success');
  } catch (e) {
    console.error('[setLicenseDeviceStatus]', e);
    showToast(`Gagal ${label} perangkat`, 2500, 'error');
  }
}

/**
 * Samakan `licenses.outlet_ref` dengan outlet membership akun (F1b).
 *
 * Dipakai tombol "🔗 Sinkronkan outlet" di detail akun saat `outletMismatchFor`
 * menemukan ketidakcocokan. Arah perbaikannya lisensi → akun (bukan akun →
 * lisensi): outlet membership adalah outlet yang BENAR-BENAR dipakai app, dan
 * satu outlet bisa dipakai beberapa pegawai — mengubah lisensi hanya
 * menyentuh satu baris, mengubah membership bisa menyentuh banyak orang.
 *
 * Hanya menulis satu kolom: trigger `licenses_set_updated` cuma memperbarui
 * `updated_at`; trigger kuota (`licenses_sync_device_quota`) hanya menyala saat
 * product_id / max_devices / plan berubah, jadi kuota perangkat tidak tersentuh.
 */
async function syncLicenseOutlet(licenseId, accountOutlet) {
  const a = accounts.find((x) => x.key === pageAccountKey);
  const l = a && a.licenses.find((x) => x.id === licenseId);
  if (!l || !accountOutlet) return;
  if (!(await confirmDialog('Samakan outlet lisensi ini dengan outlet akun?\n\n'
    + 'Outlet lisensi : ' + (l.outlet_ref || '—') + '\n'
    + 'Outlet akun    : ' + accountOutlet + '\n\n'
    + 'Setelah disamakan, app klien bisa menemukan lisensi ini. Sebelumnya app '
    + 'membalas "Belum ada lisensi aktif" walau lisensinya aktif.'))) return;
  try {
    const res = await supabaseFetch(`/rest/v1/licenses?id=eq.${encodeURIComponent(licenseId)}`, {
      method: 'PATCH',
      data: { outlet_ref: accountOutlet },
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Gagal menyamakan outlet lisensi');
    await loadClients();
    renderAccountPage();
    showToast('🔗 Outlet lisensi disamakan dengan outlet akun', 3000, 'success');
  } catch (e) {
    console.error('[syncLicenseOutlet]', e);
    showToast('Gagal menyamakan outlet lisensi', 2500, 'error');
  }
}

/* ============ Halaman detail klien (flip page — daftar diganti detail) ============ */

let pageClientId = null;
let pageReturnFocus = null;   // elemen pemicu → fokus dikembalikan saat ditutup

/** Fokus ke halaman detail yang baru dibuka.
 *  Tanpa ini fokus jatuh ke <body> → pengguna keyboard/screen reader kehilangan
 *  tempatnya dan harus menabak-tabak dari awal halaman. */
function focusDetailPage() {
  const page = document.getElementById('clientDetailPage');
  if (!page) return;
  const h = page.querySelector('h3');
  if (h) {
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
    return;
  }
  page.focus({ preventScroll: true });
}

/** Simpan elemen yang sedang fokus sebelum halaman detail dibuka, supaya
 *  fokus bisa dikembalikan ke sana saat ditutup. */
function rememberFocusOrigin(el) {
  const cand = el || document.activeElement;
  if (!cand || cand === document.body || !document.contains(cand)) {
    pageReturnFocus = null;
    return;
  }
  // Kalau elemennya sendiri tidak bisa difokus (mis. <tr>), ambil tombol
  // di dalamnya supaya fokus tetap bisa dikembalikan.
  const focusable = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  const target = (cand.matches && cand.matches(focusable))
    ? cand
    : (cand.querySelector && cand.querySelector(focusable));
  pageReturnFocus = target || null;
}

/** Elemen benar-benar terlihat? Wrapper tabel disembunyikan di <=1024px
 *  (mobile pakai daftar kartu), jadi fallback fokus harus sadar ini. */
function isVisibleEl(el) {
  return !!(el && (el.offsetParent || el.getClientRects().length));
}

/** Kembalikan fokus ke pemicu (atau kontrol pertama yang terlihat di daftar
 *  kalau pemicunya sudah hilang karena re-render). */
function restoreFocusOrigin() {
  let target = (pageReturnFocus && document.contains(pageReturnFocus) && isVisibleEl(pageReturnFocus))
    ? pageReturnFocus
    : null;
  if (!target) {
    const cands = [
      document.querySelector('#accountsCardList .oc-more'),
      document.querySelector('#accountsTableBody [data-acct-open]'),
      document.querySelector('#clientsCardList .oc-more'),
      document.querySelector('#clientsTableBody [data-acct-open]'),
    ];
    target = cands.find(isVisibleEl) || null;
  }
  pageReturnFocus = null;
  if (target) target.focus({ preventScroll: true });
}

/** Re-render halaman detail mengganti seluruh isinya → tombol yang sedang
 *  difokus hilang dan fokus jatuh ke <body>. Simpan identitas elemennya dulu
 *  supaya bisa dikembalikan setelah render ulang (mis. setelah loadClients). */
function captureDetailFocus() {
  const page = document.getElementById('clientDetailPage');
  if (!page || page.hidden) return null;
  const el = document.activeElement;
  if (!el || !page.contains(el)) return null;
  for (const attr of ['data-acct-claim', 'data-lic-dev-toggle', 'data-client']) {
    const v = el.getAttribute && el.getAttribute(attr);
    if (v) return { attr, v };
  }
  return null;
}

function restoreDetailFocus(saved) {
  if (!saved) return;
  const page = document.getElementById('clientDetailPage');
  if (!page) return;
  let el = null;
  try { el = page.querySelector('[' + saved.attr + '="' + CSS.escape(saved.v) + '"]'); }
  catch { el = null; }
  if (el) el.focus({ preventScroll: true });
}

window.openClientPage = function (id) {
  const c = clients.find((x) => x.id === id);
  if (!c) return;
  if (!pageReturnFocus) rememberFocusOrigin();   // klik sudah sering menyetor pemicunya
  pageClientId = id;
  pageAccountKey = null;   // kini yang terbuka = detail perangkat
  renderClientPage();
  const list = document.getElementById('clientsList');
  const page = document.getElementById('clientDetailPage');
  if (list) list.hidden = true;
  if (page) {
    page.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  focusDetailPage();
};

window.closeClientPage = function () {
  // Kalau detail perangkat dibuka DARI halaman akun → kembali ke akun, bukan daftar.
  const back = pageAccountReturn;
  pageAccountReturn = null;
  pageClientId = null;
  const list = document.getElementById('clientsList');
  const page = document.getElementById('clientDetailPage');
  if (page) page.hidden = true;
  if (back && accounts.some((a) => a.key === back)) {
    openAccountPage(back);
    return;
  }
  pageAccountKey = null;
  if (list) {
    list.hidden = false;
    renderClients();
  }
  restoreFocusOrigin();
};

/** Re-render halaman detail bila sedang terbuka (setelah mutasi / reload data) */
function refreshClientPage() {
  // Mode akun: halaman detail akun yang terbuka
  if (pageAccountKey) {
    if (!accounts.some((a) => a.key === pageAccountKey)) { closeClientPage(); return; }
    renderAccountPage();
    return;
  }
  if (!pageClientId) return;
  if (!clients.some((x) => x.id === pageClientId)) { closeClientPage(); return; }
  renderClientPage();
}

/**
 * Ambil object path bucket `bukti` dari nilai `clients.bukti_url`.
 *
 * Mendukung dua bentuk yang hidup berdampingan (Stage 5 privacy hardening):
 *   • path relatif privat  `<unit>/<ts>-<suffix>.jpg` (kaki5 + Rosok baru), dan
 *   • URL legacy           `.../storage/v1/object/(public|sign)/bukti/<...>`
 *     atau nama flat lama    `<unit>_<ts>_<suffix>.jpg`.
 *
 * Ini HANYA normalisasi untuk UI; validasi bentuk + kepemilikan unit tetap
 * dilakukan ulang di server (`control/api/rest.js`) — UI tidak boleh jadi
 * satu-satunya penjaga.
 * @returns {string|null} object path, atau null bila bukan nilai bukti
 */
function buktiObjectPath(raw) {
  let s = String(raw || '').trim();
  if (!s || s.length > 1200) return null;
  if (/^https?:\/\//i.test(s) || s.startsWith('/storage/v1/object/')) {
    const marker = '/storage/v1/object/';
    const idx = s.indexOf(marker);
    if (idx < 0) return null;
    s = s.slice(idx + marker.length).split('?')[0].split('#')[0];
    try { s = decodeURIComponent(s); } catch { return null; }
    const parts = s.split('/').filter(Boolean);
    let head = parts.shift();
    if (head === 'public' || head === 'sign' || head === 'authenticated') head = parts.shift();
    if (head !== 'bukti') return null;
    s = parts.join('/');
  }
  s = s.replace(/^\/+/, '');
  if (s.startsWith('bukti/')) s = s.slice('bukti/'.length);
  return s || null;
}

function renderClientPage() {
  const page = document.getElementById('clientDetailPage');
  if (!page || !pageClientId) return;
  const keepFocus = captureDetailFocus();
  const c = clients.find((x) => x.id === pageClientId);
  if (!c) { closeClientPage(); return; }
  const m = metaFor(c.app_type);
  const esc = escapeHtml;
  const id = esc(c.id);
  const nama = c.nama_usaha || c.nama_pemilik || c.device_code || 'Klien';
  const harga = Number(catalogProductFor(c.app_type)?.price) || 0;
  const sm = stageMeta(c.status);

  // Chip lisensi/aktivasi
  const lic = (c.license_status || '').toLowerCase();
  const licChips = [];
  if (lic === 'aktif' || lic === 'active') licChips.push('<span class="lic-chip on">✓ Lisensi Aktif</span>');
  else if (c.activated_at) licChips.push(`<span class="lic-chip">✓ Diaktifkan ${esc(formatDate(c.activated_at))}</span>`);
  if (c.verified_at) licChips.push(`<span class="lic-chip">🔎 Verifikasi ${esc(formatDate(c.verified_at))}</span>`);

  // Bukti pembayaran (hanya saat menunggu verifikasi). `data-bukti-unit` ikut
  // dikirim supaya server bisa memastikan path memang milik unit ini — path
  // relatif privat Rosok tidak punya prefix URL yang bisa diparse sendiri.
  const buktiBtn = (c.status === 'menunggu_verifikasi' && c.bukti_url)
    ? `<button type="button" class="btn btn-outline" data-bukti="${esc(c.bukti_url)}" data-bukti-unit="${esc(c.unit_id || '')}">🧾 Lihat Bukti Pembayaran</button>` : '';

  page.innerHTML = `
    <div class="cd-head cd-head-sticky">
      <button type="button" class="cd-ab-close" onclick="closeClientPage()" aria-label="Tutup detail klien">✕</button>
      <div class="cd-title">
        <h3>${esc(nama)}</h3>
        <div class="cd-badges">
          <span class="badge ${sm.tone}">${esc(plainLabel(sm.label))}</span>
          ${licChips.join('')}
        </div>
      </div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Pipeline — tap untuk pindah tahap</div>
      <div class="oc-seg" role="group" aria-label="Status pipeline">
        ${PIPELINE_STAGES.map((st) => `
          <button type="button" class="oc-seg-b ${c.status === st.key ? 'on' : ''}" data-tone="${st.tone}"
            aria-pressed="${c.status === st.key}" onclick="setClientStage('${id}','${st.key}')">
            <i aria-hidden="true"></i>${esc(plainLabel(st.label))}
          </button>`).join('')}
      </div>
      ${buktiBtn ? `<div class="cd-btnrow" style="margin-top:10px">${buktiBtn}</div>` : ''}
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Profil Outlet</div>
      <div class="sheet-info">
        <div class="sheet-info-r"><span class="sheet-info-l">Pemilik</span><span class="sheet-info-v">${esc(c.nama_pemilik || '—')}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Kontak</span><span class="sheet-info-v">${esc(normalizePhone(c.no_whatsapp) || c.email || '—')}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Lokasi</span><span class="sheet-info-v">${esc([c.desa, c.kecamatan, c.kabkota].filter(Boolean).join(', ') || '—')}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Aplikasi</span><span class="sheet-info-v">${esc(m.label)}${m.kodeProduk ? ' · ' + esc(m.kodeProduk) : ''}</span></div>
        ${harga ? `<div class="sheet-info-r"><span class="sheet-info-l">Harga Deal</span><span class="sheet-info-v">Rp ${harga.toLocaleString('id-ID')}</span></div>` : ''}
        ${c.unit_id ? `<div class="sheet-info-r"><span class="sheet-info-l">Unit ID</span><span class="sheet-info-v mono">${esc(c.unit_id)}</span></div>` : ''}
        <div class="sheet-info-r"><span class="sheet-info-l">Device Code</span><span class="sheet-info-v mono">${esc(c.device_code || '—')}</span></div>
        ${c.device_type || c.browser ? `<div class="sheet-info-r"><span class="sheet-info-l">Perangkat</span><span class="sheet-info-v">${deviceInfoHtml(c, esc)}</span></div>` : ''}
      </div>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Pembelian & Kode</div>
      <div class="sheet-info">
        <div class="sheet-info-r"><span class="sheet-info-l">Kode voucher/referral</span><span class="sheet-info-v mono">${esc(c.purchase_code || '—')}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Diskon</span><span class="sheet-info-v">${Number(c.purchase_discount) > 0 ? 'Rp ' + Number(c.purchase_discount).toLocaleString('id-ID') : '—'}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Nominal dibayar</span><span class="sheet-info-v">${c.price_paid != null ? 'Rp ' + Number(c.price_paid).toLocaleString('id-ID') : '—'}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Voucher ID</span><span class="sheet-info-v mono">${esc(c.voucher_id || '—')}</span></div>
        <div class="sheet-info-r"><span class="sheet-info-l">Sumber referral</span><span class="sheet-info-v mono">${esc(c.referred_by_code || '—')}</span></div>
      </div>
      <p class="muted" style="margin:8px 0 0">Cocokkan nominal transfer dengan “Nominal dibayar” sebelum mengaktifkan lisensi.</p>
    </div>

    <div class="cd-sec">
      <div class="cd-sec-t">Kuota Transaksi Gratis</div>
      <div class="oc-sh-stats" style="border:none;padding:0 0 10px">
        <div class="oc-sh-stat"><span class="oc-sh-sl">Pakai / Efektif</span><span class="oc-sh-sv" style="color:var(--green)">${txInfoHtml(c)}</span></div>
      </div>
      <div class="cd-btnrow">
        <button type="button" class="btn btn-outline btn-sm" onclick="adjustTxQuota('${id}', -10)">−10</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="adjustTxQuota('${id}', 10)">+10</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="adjustTxQuota('${id}', 50)">+50</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="resetTxUsage('${id}')">↺ Reset Pakai</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="reassignClientUnit('${id}')">↔️ Unit</button>
      </div>
    </div>

    <div class="cd-actionbar">
      <button type="button" class="btn btn-outline cd-ab-btn cd-draft-btn" data-client-id="${id}" data-nama-usaha="${esc(c.nama_usaha || c.nama_pemilik || c.device_code || 'Klien')}" data-app-type="${c.app_type}">💬 Draft Pesan</button>
      ${c.status === 'aktif'
        ? `<button type="button" class="btn btn-danger cd-ab-btn" onclick="revokeClientLicense('${id}')">🚫 Cabut Lisensi</button>`
        : `<button type="button" class="btn btn-primary cd-ab-btn" onclick="restoreClientLicense('${id}')">🟢 Aktifkan Lisensi</button>`}
      ${c.status === 'arsip'
        ? `<button type="button" class="btn btn-ghost cd-ab-btn" onclick="unarchiveClient('${id}')">📤 Keluarkan dari Arsip</button>`
        : `<button type="button" class="btn btn-ghost cd-ab-btn" onclick="archiveClient('${id}')">📦 Arsipkan</button>`}
    </div>
  `;

  // Bukti transaksi → signed URL (bucket `bukti`). Nilai bisa URL legacy
  // maupun path relatif privat `<unit>/<ts>-<suffix>.jpg` (Rosok/kaki5).
  page.querySelectorAll('[data-bukti]').forEach((el) => {
    el.addEventListener('click', async () => {
      const raw = el.dataset.bukti;
      const unitId = el.dataset.buktiUnit || '';
      if (!raw) return;
      try {
        el.textContent = '⏳ Membuka bukti…';
        if (!unitId) throw new Error('Unit ID klien tidak ada');
        const objectPath = buktiObjectPath(raw);
        if (!objectPath || objectPath.includes('..') || objectPath.includes('\\')) {
          throw new Error('Path bukti tidak valid');
        }
        // Server memvalidasi ulang bentuk path + prefix unit + kepemilikan
        // baris `clients`; jangan longgarkan di sisi UI.
        const signed = await supabaseStorageSign('bukti', objectPath, unitId);
        if (!signed.ok || !signed.data?.url) throw new Error('Gagal membuat link bukti');
        window.open(signed.data.url, '_blank', 'noopener');
      } catch (err) {
        console.error(err);
        showToast('Foto bukti tidak dapat dibuka', 2200, 'error');
      } finally { el.textContent = '🧾 Lihat Bukti Pembayaran'; }
    });
  });

  // Draft Pesan button — buka modal dengan data klien
  const draftBtn = page.querySelector('.cd-draft-btn');
  if (draftBtn) {
    draftBtn.addEventListener('click', () => {
      const clientId = draftBtn.dataset.clientId;
      const clientData = {
        id: clientId,
        nama_usaha: c.nama_usaha || c.nama_pemilik || c.device_code || 'Klien',
        app_type: c.app_type,
        status: c.status
      };
      openAgentDraft(clientId, clientData);
    });
  }

  restoreDetailFocus(keepFocus);
}

// ===== Kuota transaksi gratis (2026-08-29) =====
// Kuota efektif = products.tx_quota (kartu Produk) + clients.tx_adjust (bonus
// admin per pelanggan, bisa negatif). Admin bisa reset penghitung bulanan.
function txInfoHtml(c) {
  const q = Number(catalogProductFor(c.app_type)?.txQuota) || 100;
  const adj = Number(c.tx_adjust) || 0;
  const used = Number(c.tx_used) || 0;
  const eff = q + adj;
  const badge = adj ? ` <span class="badge ${adj > 0 ? 'green' : 'red'}">${adj > 0 ? '+' : ''}${adj} admin</span>` : '';
  return `${used}/${eff} trx${badge}`;
}

window.adjustTxQuota = async function (id, delta) {
  const c = clients.find((x) => x.id === id);
  if (!c) return;
  const next = (Number(c.tx_adjust) || 0) + delta;
  try {
    const res = await supabaseFetch(`/rest/v1/clients?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      data: { tx_adjust: next },
      headers: { Prefer: 'return=representation' }
    });
    const row = assertRowUpdated(res, 'Gagal mengubah kuota');
    c.tx_adjust = Number(row.tx_adjust) || 0;
    renderAll();
    refreshClientPage();
    showToast(next > 0 ? `Bonus kuota kini +${next}` : next < 0 ? `Kuota kini ${next} dari global` : 'Bonus kuota dihapus', 2000, 'success');
  } catch (err) {
    console.error(err);
    showToast('Gagal mengubah kuota', 2200, 'error');
  }
};

window.resetTxUsage = async function (id) {
  const c = clients.find((x) => x.id === id);
  if (!c) return;
  if (!(await confirmDialog('Reset penghitung transaksi bulan ini ke 0 untuk klien ini?'))) return;
  try {
    const res = await supabaseFetch(`/rest/v1/clients?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      data: { tx_used: 0, tx_month: null, tx_updated_at: new Date().toISOString() },
      headers: { Prefer: 'return=representation' }
    });
    assertRowUpdated(res, 'Gagal reset penghitung');
    c.tx_used = 0; c.tx_month = null;
    renderAll();
    refreshClientPage();
    showToast('Penghitung transaksi direset — kuota segar', 2200, 'success');
  } catch (err) {
    console.error(err);
    showToast('Gagal reset penghitung', 2200, 'error');
  }
};

/** Pindah kartu ke tahap lain — dir='prev'|'next' ATAU key stage langsung */
function moveStage(id, dir) {
  const c = clients.find((x) => x.id === id);
  if (!c) return;
  let target;
  if (dir === 'next') {
    const idx = PIPELINE_STAGES.findIndex((s) => s.key === c.status);
    if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return;
    target = PIPELINE_STAGES[idx + 1].key;
  } else if (dir === 'prev') {
    const idx = PIPELINE_STAGES.findIndex((s) => s.key === c.status);
    if (idx <= 0) return;
    target = PIPELINE_STAGES[idx - 1].key;
  } else {
    // target stage key langsung (dari drag & drop)
    if (!PIPELINE_STAGES.some((s) => s.key === dir) || dir === c.status) return;
    target = dir;
  }
  updateClientStatus(id, target);
}
window.moveStage = moveStage;
/** Chip status di halaman detail — satu tap langsung pindah tahap */
window.setClientStage = function (id, status) {
  const c = clients.find((x) => x.id === id);
  if (!c || c.status === status) return;
  updateClientStatus(id, status);
};

/** Buka detail klien dari dashboard → pindah ke layar Klien + buka sheet */
window.openClientAccordion = async function (id) {
  try { window.showScreen('klien'); } catch {}
  // tunggu semua load asinkron (coalesced) selesai supaya data terbaru
  await loadClients();
  window.openClientPage(id);
};

/** Load all clients from Supabase */
async function loadClients() {
  if (loadClients._inflight) return loadClients._inflight;
  const p = (async () => {
    let ok = true;
    try {
      const res = await supabaseFetch('/rest/v1/clients?order=last_seen.desc');
      if (!res.ok || !Array.isArray(res.data)) {
        throw new Error('Gagal memuat klien (HTTP ' + res.status + ')');
      }
      clients = res.data;
      clientsLoadError = null;
    } catch (e) {
      // Pertahankan data lama; error tidak boleh tampil seperti "belum ada klien".
      ok = false;
      clientsLoadError = e;
      console.error('load clients', e);
      showToast('Data klien gagal dimuat — tampilan bisa basi/kosong bukan karena tidak ada klien', 3400, 'error');
    }
    try {
      await loadHubData();
      if (hubLoadError) ok = false;
    } catch (e) {
      ok = false;
      hubLoadError = true;
      hubLoadErrorDetail = e.message || 'hub';
      console.error('load hub data', e);
    }
    renderAll();
    refreshClientPage();
    updateSidebarBadges({ clients: clients.length });
    setState('clients', clients);
    return ok;
  })();
  loadClients._inflight = p;
  try { return await p; } finally { loadClients._inflight = null; }
}
window.refreshClients = loadClients;

/** Analitik klien — digabung ke halaman Dashboard (chart pipeline/app/wilayah) */
export function renderAnalytics() {
  // Digabung ke halaman Dashboard (audit ui-ux 2026-09-10) — render ke #dashboardAnalytics.
  const host = document.getElementById('dashboardAnalytics');
  if (!host) return;

  const q = (document.getElementById('clientsSearch')?.value || '').toLowerCase();
  const appF = document.getElementById('clientsAppFilter')?.value || '';
  const rows = clients.filter((c) => {
    if (appF && c.app_type !== appF) return false;
    if (!q) return true;
    return [c.nama_usaha, c.nama_pemilik, c.device_code, c.no_whatsapp, c.kabkota, c.provinsi, c.unit_id]
      .some((v) => (v || '').toLowerCase().includes(q));
  });

  if (!rows.length) {
    host.innerHTML = clientsLoadError
      ? `<div class="empty-state"><div class="empty-ic">${icon('chart', 34)}</div><div class="empty-t">Analitik gagal dimuat</div><div class="empty-d">Data klien belum terbaca dari Supabase — angka kosong ini bukan data nyata. Muat ulang Dashboard.</div></div>`
      : `<div class="empty-state"><div class="empty-ic">${icon('chart', 34)}</div><div class="empty-t">Belum ada data klien</div><div class="empty-d">Data analitik muncul saat klien pertama kali terhubung.</div></div>`;
    return;
  }

  // Per status pipeline (tanpa revenue per status: harga katalog yang
  // belum termuat pernah menghasilkan Rp0 yang terlihat seperti nyata;
  // KPI revenue jujur ada di tile Dashboard).
  const perStatus = PIPELINE_STAGES.map((st) => {
    const list = rows.filter((c) => c.status === st.key);
    return { ...st, n: list.length };
  });
  const maxStage = Math.max(1, ...perStatus.map((s) => s.n));

  // Per aplikasi: semua app_type yang benar-benar ada di data (bukan hanya
  // 4 APP_META lama — masjid/minimarket/dll pernah hilang dari total).
  const perApp = [...new Set(rows.map((c) => c.app_type || 'lain'))].map((at) => ({
    ...metaFor(at), key: at, n: rows.filter((c) => (c.app_type || 'lain') === at).length
  })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const appTotal = perApp.reduce((a, x) => a + x.n, 0);
  const maxApp = Math.max(1, ...perApp.map((x) => x.n));

  // Sebaran wilayah (kabkota/provinsi)
  const wil = {};
  rows.forEach((c) => {
    const w = c.kabkota || c.provinsi;
    if (w) wil[w] = (wil[w] || 0) + 1;
  });
  const topWilayah = Object.entries(wil).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxWil = Math.max(1, ...topWilayah.map(([, n]) => n));

  const barStage = perStatus.filter((s) => s.n > 0).map((s) => `
    <div class="bar-row">
      <span class="bar-label">${escapeHtml(plainLabel(s.label))}</span>
      <div class="bar-track"><div class="bar-fill tone-${s.tone}" style="width:${(s.n / maxStage) * 100}%"></div></div>
      <span class="bar-num">${s.n}</span>
    </div>`).join('') || `<div class="muted">Belum ada klien di pipeline ini.</div>`;

  const barApp = perApp.map((x) => `
    <div class="bar-row">
      <span class="bar-label">${appIcon(x.key, 13)} ${escapeHtml(x.label)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${(x.n / maxApp) * 100}%"></div></div>
      <span class="bar-num">${x.n}</span>
    </div>`).join('');

  const barWil = topWilayah.map(([w, n]) => `
    <div class="bar-row">
      <span class="bar-label">${escapeHtml(w)}</span>
      <div class="bar-track"><div class="bar-fill tone-teal" style="width:${(n / maxWil) * 100}%"></div></div>
      <span class="bar-num">${n}</span>
    </div>`).join('') || `<div class="muted">Belum ada data wilayah.</div>`;

  host.innerHTML = `
    <div class="an-grid">
      <div class="an-box">
        <h4 class="an-title">Pipeline per Status</h4>
        ${barStage}
      </div>
      <div class="an-box">
        <h4 class="an-title">Klien per Aplikasi</h4>
        ${barApp}
        <div class="muted" style="margin-top:var(--s3)">Total ${appTotal} klien</div>
      </div>
      <div class="an-box">
        <h4 class="an-title">Sebaran Wilayah</h4>
        ${barWil}
      </div>
    </div>
  `;
}
