// ==================== APP STATE (ESM) — Item 5(g) ====================
// Satu-satunya holder state level dispatcher (pola kaki5 js/app-state.js).
// Binding diekspor READ-ONLY; mutasi HANYA lewat setter di bawah.
// CATATAN BATAS (2026-12-06): state bisnis legacy (`let DB`, `let cart`,
// `posCat`, `orderTab`, `lapPeriod`, …) masih hidup di skrip klasik
// `index.html` dan tetap menjadi sumber kebenaran sinkron sampai migrasi
// penuh — skrip klasik dieksekusi saat parse, SEBELUM modul ESM dimuat,
// jadi `init()` tidak bisa menunggu modul ini. File ini memegang cermin
// dispatcher (halaman aktif, cache shift, held yang sedang dibuka, state
// dialog konfirmasi) yang disinkronkan dispatcher/kas.js, BUKAN duplikat
// DB. Jangan menulis properti binding ini langsung dari modul fitur.

// --- Navigasi (cermin dispatcher; sumber kebenaran nav tetap navStack inline) ---
export let currentPage = 'dashboard';
export function setCurrentPage(value) {
  if (typeof value === 'string' && value) currentPage = value;
}

// --- POS: kategori aktif di grid (cermin; sumber kebenaran `posCat` inline) ---
export let posCat = 'all';
export function setPosCat(value) { posCat = value || 'all'; }

// --- Antrian: tab aktif (cermin) ---
export let orderTab = 'aktif';
export function setOrderTab(value) { orderTab = value || 'aktif'; }

// --- Laporan: periode + tanggal acuan + rentang custom (cermin) ---
export let reportPeriod = 'harian';
export let reportDate = '';
export let customStart = '';
export let customEnd = '';
export function setReportPeriod(value) { reportPeriod = value || 'harian'; }
export function setReportDate(value) { reportDate = value || ''; }
export function setCustomStart(value) { customStart = value || ''; }
export function setCustomEnd(value) { customEnd = value || ''; }

// --- Kas / shift (pola kaki5 v161) ---
// Cache baris `kasShift` berstatus 'buka' (atau null) untuk gerbang POS yang
// cepat; SUMBER KEBENARAN tetap `DB.kasShift` (localStorage `ksldry_db_v2`).
// kas.js memanggil refreshShiftCache() tiap status kas berubah.
export let openShift = null;
export function setOpenShift(value) { openShift = value || null; }

// --- Held order yang SEDANG DIBUKA kembali di keranjang ---
// null = keranjang manual, bukan hasil buka-tahanan. Disimpan agar resume
// tidak membuat dobel record saat dibayar (pola kaki5 v154).
export let resumedHeldId = null;
export function setResumedHeldId(value) {
  resumedHeldId = (value === null || value === undefined || value === '') ? null : String(value);
}
export function getResumedHeldId() { return resumedHeldId; }

// --- Sinkronisasi antar-tab (db.js) ---
// tabId membedakan tulisan tab ini dari tab lain pada event `storage`;
// dbRev = revisi DB terakhir yang tab ini tulis/terima (merge 3-arah di
// db.js memakai snapshot dasarnya sendiri). pendingNomorCollision =
// klaim nomor order yang ternyata sudah diklaim tab lain — order yang
// muncul sesudahnya dinomori ulang sebelum tersimpan (anti nomor dobel).
export const tabId = 'tab-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
export let dbRev = 0;
export function setDbRev(value) { dbRev = Number(value) || 0; }
export let pendingNomorCollision = null;
export function setPendingNomorCollision(value) { pendingNomorCollision = value || null; }
export function getPendingNomorCollision() { return pendingNomorCollision; }

// --- Dialog konfirmasi (confirm.js) ---
export let confirmCallback = null;
export let confirmState = { open: false, title: '', text: '', okLabel: '' };
export function setConfirmCallback(value) { confirmCallback = value; }
export function setConfirmState(value) { confirmState = value || { open: false, title: '', text: '', okLabel: '' }; }
