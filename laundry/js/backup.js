// ==================== BACKUP & RESTORE v5 (laundry — Item 3, 2026-12-06) ====================
// Adaptasi kaki5/js/backup.js ke laundry (ditulis baru, bukan salinan).
// Perbedaan utama dari kaki5: sumber kebenaran = DB in-memory + localStorage
// `ksldry_db_v2` (via window.LaundryCore), BUKAN Dexie — Dexie Item 2 baru
// cermin via flush; backup membaca dari LaundryCore.getDB(), dan restore
// memanggil saveDB() sehingga flush Dexie ikut jalan. Tabel laundry:
// products/orders/purchases/customers/suppliers/kas/kasShift + settings
// PROFIL USAHA saja (whitelist). Nomor order `LD{yy}{mm}-{nnnn}` dibangun
// ulang dari data hasil restore (nomorCounter di-nol-kan, pola
// nextOrderNumber() yang sudah ada — tahan restore/impor, tidak dobel).
//
// Format file v5 (naik dari v3 inline):
//   • File lokal: payload + `_signature` HMAC (skema kaki5: hmacSignature(
//     deviceCode + JSON.stringify(payload)), salt produk
//     `KASIRSOLO-LAUNDRY-HMAC-V2` — TIDAK ada kunci baru di file ini).
//     Tanda tangan terikat perangkat: file HANYA pulih di perangkat yang
//     sama. Ganti HP / install ulang → pakai Pulihkan Cloud (envelope).
//   • Cloud: envelope { cloudFormatVersion:1, unitId, createdAt, payload,
//     payloadHash } (SHA-256, tanpa signature device-bound supaya bisa
//     dipulihkan lintas perangkat) — path `<unitId>/cadangan-<stamp>.json`,
//     simpan 10 terakhir.
//   • File lama tetap diterima: envelope v3 (hash+unit) & payload mentah
//     v1/v2/v3 tanpa signature (status 'untrusted' → konfirmasi dengan
//     peringatan). Signature rusak / unit tidak cocok → DITOLAK.
//   • Validasi 3 lapis: (1) struktur per tabel, (2) field per baris +
//     id unik, (3) trust signature/envelope. Restore atomik: validasi penuh
//     dulu, baru tulis via applyBackup(); gagal di tengah = data lama utuh
//     (applyBackup hanya jalan setelah konfirmasi + validasi lolos).
//   • LARANGAN (pelajaran insiden overwrite 2026-09-08): lisensi,
//     deviceIdentity, unitId, clockAnchor, quotaMeta & kunci teknis lain
//     TIDAK BOLEH masuk file cadangan maupun ikut ter-restore. Profil usaha
//     yang ikut hanya whitelist PROFILE_SETTINGS_KEYS; sumber kebenaran
//     profil tetap Supabase (di-pull ulang setelah restore).
// Guard peran manajer (_ksrPeranOk) TIDAK di sini — ada di wrapper inline
// index.html (Item 1), semua aksi backup/restore/hapus lewat sana.
import { getDeviceIdentity, getUnitId, isLicensed, hmacSignature } from './license.logic.js';
import { getSupabaseClient } from './license.sync.js';
import { getSetting, setSetting } from './db.js';
import { ensureAuthSession, pullCloudProfileIfOnline } from './sync.js';
import { showToast } from './helpers.js';
import { todayStr } from './helpers.pure.js';
import { CLOUD_BUCKET, CLOUD_KEEP, BACKUP_MAX_FILE_BYTES, isAllowedStorageObjectPath,
  BUSINESS_DB_KEY, CART_STORAGE_KEY, HELD_STORAGE_KEY } from './storage-policy.js';
import { setResumedHeldId } from './app-state.js';

export const BACKUP_FORMAT_VERSION = 5;
export const CLOUD_FORMAT_VERSION = 1;
export const BACKUP_MAX_ROWS = 20000;
const ID_RE = /^[A-Za-z0-9_-]{1,48}$/;
const ORDER_STATUSES = ['diterima', 'dicuci', 'disetrika', 'siap', 'diambil'];
const STATUS_BAYAR = ['lunas', 'dp', 'belum'];
const RESTORE_OFFER_KEY = 'restoreOfferAt';

// Profil usaha yang BOLEH ikut cadangan (whitelist). Di luar daftar ini —
// payOptions, lastCloudBackupAt, deviceInfo, profileSavedAt, fiturKas, dan
// semua kunci teknis — tetap lokal, tidak ikut backup/restore.
export const PROFILE_SETTINGS_KEYS = [
  'namaToko', 'namaPemilik', 'alamat', 'wa',
  'provinsiId', 'provinsi', 'kabkotaId', 'kabkota',
  'kecamatanId', 'kecamatan', 'desaId', 'desa'
];
// Kunci yang DILARANG di file cadangan (top-level payload maupun settings).
// Muncul = file ditolak.
const FORBIDDEN_KEYS = [
  'license', 'deviceIdentity', 'unitId', 'clockAnchor', 'quotaMeta',
  'installId', 'deviceCode', 'serial', 'onboarded', 'sync', 'tcAcceptedAt'
];

function coreDB() {
  try { return window.LaundryCore && window.LaundryCore.getDB ? window.LaundryCore.getDB() : null; } catch (_) { return null; }
}
function coreSave() {
  try { if (window.LaundryCore && window.LaundryCore.saveDB) window.LaundryCore.saveDB(); } catch (_) { /* saveDB gagal → penangkap di pemanggil */ }
}
function toMs(v) {
  return (typeof v === 'number' ? v : new Date(v).getTime());
}

// Pure: buang semua kunci settings di luar whitelist profil (dipakai ekspor
// DAN impor, supaya file lama yang masih memuat settings penuh pun aman).
export function sanitizeProfileSettings(settings) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return {};
  const out = {};
  for (const key of PROFILE_SETTINGS_KEYS) {
    const v = settings[key];
    if (typeof v === 'string' && v !== '') out[key] = v;
  }
  return out;
}

// Payload cadangan bersama (file lokal & cloud): data bisnis + profil usaha
// SAJA. Lisensi / identitas perangkat / kunci teknis tidak pernah di sini.
export function buildBackupPayload() {
  const DB = coreDB() || {};
  return {
    version: BACKUP_FORMAT_VERSION,
    appType: 'laundry',
    exportedAt: Date.now(),
    settings: sanitizeProfileSettings(DB.settings || {}),
    products: DB.products || [],
    customers: DB.customers || [],
    suppliers: DB.suppliers || [],
    orders: DB.orders || [],
    purchases: DB.purchases || [],
    kas: DB.kas || [],
    kasShift: DB.kasShift || []
  };
}

// ==================== Signature HMAC (skema kaki5) ====================
// Tanda tangan = hmacSignature(deviceCode + JSON.stringify(payload)) —
// 6 karakter Base32, salt produk KASIRSOLO-LAUNDRY-HMAC-V2 (diambil dari
// products.salt via license.logic, fallback lokal). deviceCode laundry BEKU
// (guard KSL-IMPORT) sehingga tidak perlu masa tenggang fingerprint lama
// seperti kaki5 (getLegacyV3DeviceCode).
export async function generateBackupSignature(data) {
  const { deviceCode } = await getDeviceIdentity();
  const sig = await hmacSignature(deviceCode + JSON.stringify(data));
  return sig;
}

export async function verifyBackupSignature(data, expectedSig) {
  try {
    const actualSig = await generateBackupSignature(data);
    return actualSig === expectedSig;
  } catch (_) { return false; }
}

// Klasifikasi trust dipisahkan dari validasi field agar semua jalur restore
// memakai kebijakan yang sama.
export function classifyBackupSignatureMetadata(data) {
  const hasSignature = Object.prototype.hasOwnProperty.call(data || {}, '_signature');
  const hasVersion = Object.prototype.hasOwnProperty.call(data || {}, '_signatureVersion');
  if (!hasSignature && !hasVersion) return 'untrusted';
  if (!hasSignature || !hasVersion) return 'invalid';
  if (data._signatureVersion !== 1 || typeof data._signature !== 'string' || !data._signature.trim()) {
    return 'invalid';
  }
  return 'signed';
}

export async function getBackupTrust(data) {
  const metadataTrust = classifyBackupSignatureMetadata(data);
  if (metadataTrust === 'untrusted') return 'untrusted';
  if (metadataTrust === 'invalid') return 'invalid';
  try {
    const { _signature, _signatureVersion, ...payload } = data;
    return await verifyBackupSignature(payload, _signature) ? 'trusted' : 'invalid';
  } catch (_) {
    return 'invalid';
  }
}

function backupTrustError(trust) {
  if (trust === 'invalid') {
    return 'File ditolak: tanda tangan backup tidak valid — file berubah, rusak, atau bukan dari perangkat ini (pakai Pulihkan Cloud untuk ganti HP).';
  }
  return null;
}

function restoreConfirmation(trust, source) {
  if (trust === 'trusted' || trust === 'integrity' || trust === 'cloud-integrity') {
    return {
      text: source === 'file'
        ? 'Layanan & order akan diganti dengan data dari file cadangan terverifikasi. Profil usaha & lisensi tidak berubah. Lanjut?'
        : `Cadangan ${source} terverifikasi. Layanan & order akan diganti. Profil usaha & lisensi tidak berubah. Lanjut?`,
      button: 'Ya, Pulihkan'
    };
  }
  return {
    text: `Cadangan ${source} tidak memiliki tanda tangan dan tidak dapat diverifikasi. Layanan & order akan diganti tanpa jaminan integritas. Lanjutkan?`,
    button: 'Pulihkan tanpa verifikasi'
  };
}

// ==================== Envelope cloud (SHA-256, tanpa signature perangkat) ====================
export function canonicalBackupJson(payload) {
  return JSON.stringify(payload);
}

export async function sha256Hex(value) {
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto tidak tersedia');
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function createCloudBackupEnvelope(payload, unitId, createdAt = new Date().toISOString()) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Payload backup tidak valid');
  if (typeof unitId !== 'string' || !unitId.trim()) throw new Error('Unit backup tidak valid');
  const payloadHash = await sha256Hex(canonicalBackupJson(payload));
  return { cloudFormatVersion: CLOUD_FORMAT_VERSION, unitId, createdAt, payload, payloadHash };
}

export async function unwrapCloudBackup(raw, expectedUnitId) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { status: 'invalid', error: 'Envelope cloud rusak.' };
  const isEnvelope = Object.prototype.hasOwnProperty.call(raw, 'cloudFormatVersion') ||
    Object.prototype.hasOwnProperty.call(raw, 'payloadHash') ||
    Object.prototype.hasOwnProperty.call(raw, 'payload');
  if (!isEnvelope) return { status: 'legacy-untrusted', payload: raw };
  if (raw.cloudFormatVersion !== CLOUD_FORMAT_VERSION || typeof raw.unitId !== 'string' ||
      raw.unitId !== expectedUnitId || typeof raw.createdAt !== 'string' ||
      !raw.payload || typeof raw.payload !== 'object' || Array.isArray(raw.payload) ||
      typeof raw.payloadHash !== 'string' || !/^[a-f0-9]{64}$/.test(raw.payloadHash)) {
    return { status: 'invalid', error: 'Envelope backup tidak valid atau bukan milik unit ini.' };
  }
  try {
    const actualHash = await sha256Hex(canonicalBackupJson(raw.payload));
    if (actualHash !== raw.payloadHash) return { status: 'invalid', error: 'Cadangan cloud berubah atau rusak (hash tidak cocok).' };
  } catch (_) {
    return { status: 'invalid', error: 'Cadangan cloud tidak dapat diverifikasi.' };
  }
  return { status: 'cloud-integrity', payload: raw.payload };
}

// ==================== Validasi 3 lapis (sinkron; trust dicek terpisah) ====================
// Lapis 1 struktur per tabel, lapis 2 field per baris + id unik, lapis 3
// trust (getBackupTrust / unwrapCloudBackup — async, di pemanggil).
// Mengembalikan array pesan error (kosong = lolos lapis 1–2).
export function validateBackupData(d) {
  const errs = [];
  if (!d || typeof d !== 'object' || Array.isArray(d)) return ['File bukan format cadangan Kasir Solo'];
  // Lapis 1 — struktur & versi.
  if (typeof d.version !== 'number' || d.version < 1 || d.version > BACKUP_FORMAT_VERSION) {
    return ['File tidak valid: versi tidak dikenal!'];
  }
  // appType asing (mis. file kaki5) DITOLAK walau bentuknya mirip; file
  // v5 wajib membawa appType 'laundry', file lama boleh tanpa appType.
  if (d.appType !== undefined && d.appType !== 'laundry') {
    return ['File ditolak: cadangan aplikasi lain (' + String(d.appType).slice(0, 30) + '), bukan Laundry.'];
  }
  if (d.version >= BACKUP_FORMAT_VERSION && d.appType !== 'laundry') {
    return ['File ditolak: penanda aplikasi Laundry hilang.'];
  }
  if (d.exportedAt !== undefined && isNaN(toMs(d.exportedAt))) {
    return ['File ditolak: waktu ekspor tidak valid.'];
  }
  // v5 ketat: kunci top-level hanya yang dikenal format ini.
  if (d.version >= BACKUP_FORMAT_VERSION) {
    const allowedTop = new Set(['version', 'appType', 'exportedAt', 'settings', 'products',
      'customers', 'suppliers', 'orders', 'purchases', 'kas', 'kasShift',
      '_signature', '_signatureVersion']);
    for (const k of Object.keys(d)) {
      if (!allowedTop.has(k)) return ['File ditolak: ada bagian tak dikenal (' + k + ').'];
    }
  }
  for (const k of FORBIDDEN_KEYS) {
    if (Object.prototype.hasOwnProperty.call(d, k)) return ['File berisi data ' + k + ' — tidak boleh'];
  }
  // Payload laundry SELALU membawa products + orders (walau kosong) — file
  // asing (mis. kaki5: menu/penjualan) tidak punya keduanya → ditolak di sini.
  if (!Array.isArray(d.products) || !Array.isArray(d.orders)) {
    return ['File tidak valid: bukan cadangan Laundry (data layanan/order hilang)!'];
  }
  const ok = arr => arr === undefined || (Array.isArray(arr) &&
    arr.every(r => r && typeof r === 'object' && !Array.isArray(r)));
  if (!ok(d.customers) || !ok(d.suppliers) || !ok(d.purchases) || !ok(d.kas) || !ok(d.kasShift)) {
    return ['File tidak valid: isi data rusak!'];
  }
  if (d.settings !== undefined && (typeof d.settings !== 'object' || d.settings === null || Array.isArray(d.settings))) {
    errs.push('Pengaturan tidak valid');
  } else if (d.settings) {
    for (const k of Object.keys(d.settings)) {
      if (FORBIDDEN_KEYS.includes(k)) return ['File berisi pengaturan ' + k + ' — tidak boleh'];
      // v5 ketat: settings hanya boleh kunci profil whitelist. File lama
      // (< v5) boleh membawa kunci lain — dibuang saat apply, bukan ditolak.
      if (d.version >= BACKUP_FORMAT_VERSION && !PROFILE_SETTINGS_KEYS.includes(k)) {
        return ['File ditolak: ada pengaturan di luar daftar profil usaha (' + k + ').'];
      }
      if (PROFILE_SETTINGS_KEYS.includes(k) && typeof d.settings[k] !== 'string') {
        return ['File ditolak: pengaturan ' + k + ' bukan teks.'];
      }
    }
  }
  // Lapis 2 — field per baris.
  const isNum = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const idOk = r => r && typeof r === 'object' && typeof r.id === 'string' && ID_RE.test(r.id);
  const checkRows = (label, arr, fn) => {
    if (arr === undefined) return;
    if (!Array.isArray(arr)) { errs.push(label + ' bukan daftar'); return; }
    if (arr.length > BACKUP_MAX_ROWS) { errs.push(label + ' terlalu banyak baris'); return; }
    arr.forEach((row, i) => { const e = fn(row, i); if (e && errs.length < 8) errs.push(label + ' baris ' + (i + 1) + ': ' + e); });
  };
  // Item order/pembelian: baris null, qty <= 0, harga negatif = file cacat.
  const itemsError = (items, label) => {
    if (!Array.isArray(items)) return 'daftar item tidak valid';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it || typeof it !== 'object' || Array.isArray(it)) return label + ' item ' + (i + 1) + ' rusak (kosong)';
      if (!(typeof it.qty === 'number' && Number.isFinite(it.qty) && it.qty > 0)) return label + ' item ' + (i + 1) + ' qty tidak valid';
      if (!isNum(it.harga)) return label + ' item ' + (i + 1) + ' harga tidak valid';
      if (it.hpp !== undefined && it.hpp !== null && !isNum(it.hpp)) return label + ' item ' + (i + 1) + ' modal tidak valid';
      if (it.productId !== undefined && it.productId !== null && typeof it.productId !== 'string') return label + ' item ' + (i + 1) + ' produk tidak valid';
      if (it.nama !== undefined && typeof it.nama !== 'string') return label + ' item ' + (i + 1) + ' nama tidak valid';
    }
    return null;
  };
  const itemsSum = (items) => items.reduce((a, it) => a + it.qty * it.harga, 0);
  const dekat = (a, b) => Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.001);
  checkRows('Produk', d.products, r => {
    if (!idOk(r)) return 'id tidak valid';
    if (typeof r.nama !== 'string' || !r.nama.trim()) return 'nama tidak valid';
    if (!isNum(r.hargaJual)) return 'harga jual tidak valid';
    if (r.hargaBeli !== undefined && r.hargaBeli !== null && !isNum(r.hargaBeli)) return 'harga modal tidak valid';
    if (r.stok != null && !isNum(r.stok)) return 'stok tidak valid';
    if (r.minStok != null && !isNum(r.minStok)) return 'stok minimum tidak valid';
    if (r.durasiHari != null && !isNum(r.durasiHari)) return 'durasi tidak valid';
    if (r.aktif !== undefined && ![true, false, 0, 1].includes(r.aktif)) return 'status aktif tidak valid';
    if (r.kategori !== undefined && typeof r.kategori !== 'string') return 'kategori tidak valid';
    if (r.tipe !== undefined && r.tipe !== null && typeof r.tipe !== 'string') return 'tipe tidak valid';
    return null;
  });
  const orangError = (r) => {
    if (!idOk(r)) return 'id tidak valid';
    if (typeof r.nama !== 'string' || !r.nama.trim()) return 'nama tidak valid';
    if (r.telp !== undefined && r.telp !== null && typeof r.telp !== 'string') return 'telepon tidak valid';
    if (r.alamat !== undefined && r.alamat !== null && typeof r.alamat !== 'string') return 'alamat tidak valid';
    return null;
  };
  checkRows('Pelanggan', d.customers, orangError);
  checkRows('Supplier', d.suppliers, orangError);
  checkRows('Order', d.orders, r => {
    if (!idOk(r)) return 'id tidak valid';
    if (typeof r.noOrder !== 'string' || !r.noOrder) return 'nomor tidak valid';
    if (isNaN(toMs(r.tanggalMasuk))) return 'tanggal masuk tidak valid';
    if (r.tanggalSelesai != null && isNaN(toMs(r.tanggalSelesai))) return 'tanggal selesai tidak valid';
    const ie = itemsError(r.items, 'order');
    if (ie) return ie;
    if (!isNum(r.total)) return 'total tidak valid';
    for (const k of ['subtotal', 'diskon', 'dibayar', 'sisaBayar', 'uangDiterima', 'kembalian', 'totalKg']) {
      if (r[k] != null && !isNum(r[k])) return k + ' tidak valid';
    }
    if (r.laba !== undefined && r.laba !== null && !(typeof r.laba === 'number' && Number.isFinite(r.laba))) return 'laba tidak valid';
    // Konsistensi aritmetika: subtotal = Σ qty×harga, total = subtotal −
    // diskon, sisa = total − dibayar. Total yang tidak nyambung = file
    // cacat/dimodifikasi — ditolak, bukan ditebak perbaikannya.
    const sum = itemsSum(r.items);
    const subtotal = r.subtotal != null ? r.subtotal : Math.round(sum);
    if (r.subtotal != null && r.items.length && !dekat(r.subtotal, sum)) return 'subtotal tidak sama dengan jumlah item';
    const diskon = r.diskon != null ? r.diskon : 0;
    if (diskon > subtotal) return 'diskon melebihi subtotal';
    if (!dekat(r.total, subtotal - diskon)) return 'total tidak sama dengan subtotal dikurangi diskon';
    const dibayar = r.dibayar != null ? r.dibayar : null;
    if (dibayar != null && dibayar > r.total + 1) return 'dibayar melebihi total tagihan';
    if (r.sisaBayar != null && dibayar != null && !dekat(r.sisaBayar, r.total - dibayar)) return 'sisa bayar tidak konsisten';
    if (r.uangDiterima != null && dibayar != null && r.uangDiterima < dibayar) return 'uang diterima kurang dari dibayar';
    if (r.status && !ORDER_STATUSES.includes(r.status) && r.status !== 'batal') return 'status tidak dikenal';
    if (r.statusBayar && !STATUS_BAYAR.includes(r.statusBayar)) return 'status bayar tidak dikenal';
    if (dibayar != null && r.statusBayar) {
      if (r.statusBayar === 'lunas' && dibayar < r.total - 1) return 'status lunas tapi dibayar kurang dari total';
      if (r.statusBayar === 'belum' && dibayar > 0) return 'status belum bayar tapi sudah ada pembayaran';
      if (r.statusBayar === 'dp' && !(dibayar > 0 && dibayar < r.total)) return 'status DP tidak konsisten dengan dibayar';
    }
    // Ledger pembayaran (bila ada): dipertahankan apa adanya, tapi bentuknya
    // wajib sah — daftar objek, nominal angka berhingga, waktu terbaca.
    if (r.pembayaran !== undefined && r.pembayaran !== null) {
      if (!Array.isArray(r.pembayaran)) return 'ledger pembayaran bukan daftar';
      let ledgerSum = 0;
      for (let i = 0; i < r.pembayaran.length; i++) {
        const pay = r.pembayaran[i];
        if (!pay || typeof pay !== 'object' || Array.isArray(pay)) return 'ledger pembayaran baris ' + (i + 1) + ' rusak';
        const nominal = pay.jumlah ?? pay.nominal ?? pay.amount;
        if (!(typeof nominal === 'number' && Number.isFinite(nominal) && nominal !== 0)) return 'ledger pembayaran baris ' + (i + 1) + ' nominal tidak valid';
        if (pay.jenis !== undefined && !['dp', 'pelunasan', 'refund'].includes(pay.jenis)) return 'ledger pembayaran baris ' + (i + 1) + ' jenis tidak dikenal';
        if (pay.jenis === 'refund' && nominal > 0) return 'ledger pembayaran baris ' + (i + 1) + ' refund harus negatif';
        if (pay.jenis && pay.jenis !== 'refund' && nominal < 0) return 'ledger pembayaran baris ' + (i + 1) + ' nominal negatif bukan refund';
        if (pay.metode !== undefined && typeof pay.metode !== 'string') return 'ledger pembayaran baris ' + (i + 1) + ' metode tidak valid';
        const waktu = pay.waktu ?? pay.tanggal ?? pay.at;
        if (waktu !== undefined && waktu !== null && isNaN(toMs(waktu))) return 'ledger pembayaran baris ' + (i + 1) + ' waktu tidak valid';
        ledgerSum += nominal;
      }
      if (r.pembayaran.length && dibayar != null && !dekat(ledgerSum, dibayar)) {
        return 'jumlah ledger pembayaran tidak sama dengan dibayar';
      }
    }
    return null;
  });
  checkRows('Kas', d.kas, r => {
    if (!idOk(r)) return 'id tidak valid';
    if (isNaN(toMs(r.waktu))) return 'waktu tidak valid';
    if (r.tipe !== 'masuk' && r.tipe !== 'keluar') return 'tipe tidak dikenal';
    if (!isNum(r.jumlah)) return 'jumlah tidak valid';
    return null;
  });
  checkRows('Shift Kas', d.kasShift, r => {
    if (!idOk(r)) return 'id tidak valid';
    if (isNaN(toMs(r.waktuBuka))) return 'waktu buka tidak valid';
    if (r.status !== 'buka' && r.status !== 'tutup') return 'status tidak dikenal';
    if (r.modalAwal !== undefined && r.modalAwal !== null && !isNum(r.modalAwal)) return 'modal awal tidak valid';
    if (r.waktuTutup != null) {
      if (isNaN(toMs(r.waktuTutup))) return 'waktu tutup tidak valid';
      if (toMs(r.waktuTutup) < toMs(r.waktuBuka)) return 'waktu tutup sebelum waktu buka';
    }
    if (r.status === 'tutup' && r.waktuTutup == null) return 'shift tutup tanpa waktu tutup';
    return null;
  });
  checkRows('Pembelian', d.purchases, r => {
    if (!idOk(r)) return 'id tidak valid';
    if (isNaN(toMs(r.tanggal))) return 'tanggal tidak valid';
    const ie = itemsError(r.items, 'pembelian');
    if (ie) return ie;
    if (r.total !== undefined && r.total !== null) {
      if (!isNum(r.total)) return 'total tidak valid';
      if (r.items.length && !dekat(r.total, itemsSum(r.items))) return 'total tidak sama dengan jumlah item';
    }
    return null;
  });
  // Id duplikat dalam satu tabel akan bikin restore gagal di tengah jalan —
  // tolak di depan dengan pesan jelas.
  const dupCheck = (arr, label) => {
    const seen = new Set();
    for (const r of (arr || [])) {
      if (!r || typeof r !== 'object' || r.id === undefined) continue;
      if (seen.has(r.id)) return 'File ditolak: ada ' + label + ' dengan id ganda (' + r.id + ').';
      seen.add(r.id);
    }
    return null;
  };
  const dup = dupCheck(d.products, 'produk') || dupCheck(d.orders, 'order') ||
    dupCheck(d.customers, 'pelanggan') || dupCheck(d.suppliers, 'supplier') ||
    dupCheck(d.purchases, 'pembelian') || dupCheck(d.kas, 'kas') || dupCheck(d.kasShift, 'shift kas');
  if (dup) errs.push(dup);
  const seenNo = new Set();
  for (const o of d.orders || []) {
    if (!o || typeof o.noOrder !== 'string') continue;
    if (seenNo.has(o.noOrder)) { errs.push('File ditolak: ada order dengan nomor ganda (' + o.noOrder + ').'); break; }
    seenNo.add(o.noOrder);
  }
  return errs;
}

// Normalisasi restore: koleksi yang hilang di file lama = KOSONG (ganti
// total), bukan mempertahankan koleksi lama yang lalu bercampur data baru.
// Deep-clone supaya objek file tidak terikat ke DB hidup. Ledger
// `pembayaran` di order ikut utuh lewat clone ini.
export function normalizeRestoreData(d) {
  const clone = (v) => JSON.parse(JSON.stringify(v));
  return {
    ...d,
    settings: sanitizeProfileSettings(d.settings || {}),
    products: clone(d.products || []),
    customers: clone(d.customers || []),
    suppliers: clone(d.suppliers || []),
    orders: clone(d.orders || []),
    purchases: clone(d.purchases || []),
    kas: clone(d.kas || []),
    kasShift: clone(d.kasShift || []),
  };
}

// Konfirmasi in-app (pengganti dialog bawaan) — lewat window.confirmDialog
// inline. Tanpa itu, restore DIBATALKAN (restore tanpa konfirmasi dilarang).
function askRestoreConfirm(title, text, okLabel, onOk) {
  if (typeof window.confirmDialog === 'function') {
    window.confirmDialog(title, text, okLabel, onOk);
  } else {
    showToast('Konfirmasi tidak tersedia — pulihkan dibatalkan', 'error', 4000);
  }
}

// Bersihkan keranjang + held TERSIMPAN (bukan hanya state layar):
// tanpa ini keranjang/held lama bangkit lagi saat reload sesudah restore.
export function clearCartAndHeldStorage() {
  try { localStorage.removeItem(CART_STORAGE_KEY); } catch (_) {}
  try { localStorage.removeItem(HELD_STORAGE_KEY); } catch (_) {}
  try { setResumedHeldId(null); } catch (_) {}
  try {
    if (window.LaundryCore && typeof window.LaundryCore.setCart === 'function') window.LaundryCore.setCart([]);
    window._ksrHeldPayment = null;
    window._ksrOrderDraft = null;
    if (window._ksr_pos && typeof window._ksr_pos.lupakanHeldAktif === 'function') window._ksr_pos.lupakanHeldAktif();
    if (window._ksr_pos && typeof window._ksr_pos.renderHeldBar === 'function') window._ksr_pos.renderHeldBar();
  } catch (_) {}
}

// Terapkan data tervalidasi secara ATOMIK semua-atau-tidak: snapshot DB +
// localStorage + keranjang/held diambil dulu; applier inline jalan;
// hasil diverifikasi (DB & localStorage benar-benar memuat data baru).
// Gagal di titik mana pun → snapshot dikembalikan utuh + toast error
// spesifik. Sukses → profil ditarik ulang dari cloud.
export function doApplyBackup(data) {
  if (typeof window.applyBackup !== 'function') {
    showToast('Penerap cadangan tidak tersedia — muat ulang halaman', 'error', 4000);
    return false;
  }
  const normalized = normalizeRestoreData(data);
  const DB = coreDB();
  if (!DB) { showToast('Data tidak tersedia — muat ulang halaman', 'error', 4000); return false; }
  const snapshotDb = JSON.parse(JSON.stringify(DB));
  const snapshotRaw = (() => { try { return localStorage.getItem(BUSINESS_DB_KEY); } catch (_) { return null; } })();
  const snapshotCart = (() => { try { return localStorage.getItem(CART_STORAGE_KEY); } catch (_) { return null; } })();
  const snapshotHeld = (() => { try { return localStorage.getItem(HELD_STORAGE_KEY); } catch (_) { return null; } })();
  const rollback = (sebab) => {
    for (const k of Object.keys(DB)) delete DB[k];
    Object.assign(DB, JSON.parse(JSON.stringify(snapshotDb)));
    try {
      if (snapshotRaw == null) localStorage.removeItem(BUSINESS_DB_KEY);
      else localStorage.setItem(BUSINESS_DB_KEY, snapshotRaw);
      if (snapshotCart == null) localStorage.removeItem(CART_STORAGE_KEY);
      else localStorage.setItem(CART_STORAGE_KEY, snapshotCart);
      if (snapshotHeld == null) localStorage.removeItem(HELD_STORAGE_KEY);
      else localStorage.setItem(HELD_STORAGE_KEY, snapshotHeld);
    } catch (_) { /* rollback storage gagal — DB in-memory sudah kembali */ }
    coreSave();
    console.error('[BACKUP] restore dibatalkan & dikembalikan:', sebab);
    showToast('❌ Pulihkan gagal (' + String(sebab).slice(0, 100) + ') — data lama dikembalikan utuh, tidak ada yang berubah.', 'error', 7000);
    return false;
  };
  try {
    clearCartAndHeldStorage();
    window.applyBackup(normalized);
    // Verifikasi: koleksi DB = data baru (termasuk ledger pembayaran),
    // dan localStorage benar-benar tertulis (saveDB tidak gagal diam-diam).
    for (const k of ['products', 'customers', 'suppliers', 'orders', 'purchases', 'kas', 'kasShift']) {
      const got = DB[k] || [];
      if (got.length !== normalized[k].length ||
          got.some((r, i) => !r || r.id !== normalized[k][i].id)) {
        return rollback('hasil terapan ' + k + ' tidak cocok dengan file');
      }
    }
    const raw = JSON.parse(localStorage.getItem(BUSINESS_DB_KEY) || 'null');
    if (!raw || !Array.isArray(raw.orders) || raw.orders.length !== normalized.orders.length ||
        raw.orders.some((r, i) => !r || r.id !== normalized.orders[i].id)) {
      return rollback('penyimpanan lokal tidak memuat data hasil pulihkan');
    }
    clearCartAndHeldStorage();
  } catch (e) {
    return rollback(e && e.message ? e.message : e);
  }
  try { pullCloudProfileIfOnline().catch(() => {}); } catch (_) { /* non-blocking */ }
  return true;
}

// ==================== File lokal: ekspor & impor ====================
export async function exportData() {
  try {
    const data = await buildBackupPayload();
    // Jangan membuat file cadangan yang akan ditolak restore sendiri:
    // data lokal cacat dilaporkan sekarang, bukan saat dibutuhkan.
    const errs = validateBackupData(data);
    if (errs.length) {
      showToast('❌ Cadangan tidak dibuat — data saat ini tidak valid: ' + errs[0], 'error', 6000);
      return;
    }
    // Tanda tangan HMAC device-bound (gagal di konteks non-secure — tanpa
    // guard ini tidak ada file DAN tidak ada kabar, audit toast kaki5).
    const signature = await generateBackupSignature(data);
    data._signature = signature;
    data._signatureVersion = 1;
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup-kasirsolo-laundry-' + todayStr() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    // Penanda lokal (bukan profil — tidak ikut cadangan): dibaca Diagnosa langkah 13.
    try { await setSetting('lastLocalBackupAt', new Date().toISOString()); } catch (_) { /* non-kritikal */ }
    showToast('✅ Data tersimpan ke file!');
  } catch (e) {
    console.error('[BACKUP] export file gagal:', e?.message || e);
    showToast('❌ Gagal membuat file cadangan — coba lagi', 'error', 4000);
  }
}

export async function importData(event) {
  const file = event && event.target && event.target.files ? event.target.files[0] : null;
  if (!file) return;
  if (file.size > BACKUP_MAX_FILE_BYTES) {
    showToast('File ditolak: ukuran melebihi 5 MB — bukan file cadangan Laundry yang sah.', 'error', 6000);
    try { event.target.value = ''; } catch (_) {}
    return;
  }
  try {
    const text = await file.text();
    const raw = JSON.parse(text);
    const unitId = await getUnitId();
    // File baru v5 = payload bertanda tangan; file v3 = envelope cloud-format;
    // file v1/v2 = payload mentah tanpa signature (untrusted).
    const unwrapped = await unwrapCloudBackup(raw, unitId);
    if (unwrapped.status === 'invalid') { showToast(unwrapped.error, 'error', 6000); return; }
    const data = unwrapped.payload;
    const errs = validateBackupData(data);
    if (errs.length) { showToast('Backup ditolak: ' + errs[0], 'error', 6000); return; }
    // Lapis 3 — trust: envelope = integrity (hash+unit terverifikasi);
    // payload bertanda tangan = cek HMAC; tanpa tanda tangan = untrusted.
    let trust = 'untrusted';
    if (unwrapped.status === 'cloud-integrity') trust = 'cloud-integrity';
    else {
      trust = await getBackupTrust(data);
      const trustErr = backupTrustError(trust);
      if (trustErr) { showToast(trustErr, 'error', 6000); return; }
    }
    const legacyWarning = unwrapped.status === 'legacy-untrusted'
      ? ' File lama tanpa verifikasi integritas.' : '';
    const confirmation = restoreConfirmation(trust, 'file');
    askRestoreConfirm('Pulihkan Data?',
      'Semua data saat ini akan diganti dengan isi file backup.' + legacyWarning +
      ' Lisensi perangkat tidak ikut berubah. ' + confirmation.text,
      confirmation.button, () => { doApplyBackup(data); });
  } catch (e) {
    console.error('[BACKUP] import gagal:', e?.message || e);
    showToast('Gagal membaca file!', 'error');
  } finally {
    try { if (event && event.target) event.target.value = ''; } catch (_) { /* abaikan */ }
  }
}

// ==================== Cadangan cloud (bucket `backups`, keep 10) ====================
// Pola upload meniru js/purchase.js (bucket `bukti`): upload + error toast,
// gagal cloud = data lokal tetap jalan. Bucket `backups` + RLS-nya di sisi
// server belum terverifikasi live — kode defensif, lihat laporan Item 3.
async function cloudCtx() {
  // AWAIT WAJIB: isLicensed() async — tanpa await selalu truthy (pelajaran rosok).
  if (!(await isLicensed())) return { err: 'locked' };
  if (!navigator.onLine) return { err: 'offline' };
  const sb = getSupabaseClient();
  if (!sb) return { err: 'nosupabase' };
  const unitId = await getUnitId().catch(() => null);
  if (!unitId) return { err: 'noid' };
  let auth = null;
  try { auth = await ensureAuthSession(sb, unitId); } catch (_) { /* sesi gagal */ }
  if (!auth || !auth.ok || !auth.sb) return { err: 'session' };
  return { sb: auth.sb, unitId };
}

function cloudErr(kind) {
  const msg = {
    locked: '🔒 Fitur ini khusus lisensi aktif — beli lisensi untuk membuka 💳',
    offline: 'Tidak ada koneksi internet — coba lagi saat online',
    nosupabase: 'Konfigurasi server belum termuat — muat ulang halaman',
    session: 'Sesi server gagal dibuat — coba lagi sebentar',
    noid: 'Identitas perangkat belum siap — buka ulang aplikasi'
  }[kind] || 'Gagal mengakses cloud';
  showToast(msg, 'error', 5000);
  if (kind === 'locked' && typeof window.openPurchaseSheetSafe === 'function') {
    try { window.openPurchaseSheetSafe(); } catch (_) { /* abaikan */ }
  }
}

export async function cloudSaveBackup() {
  const ctx = await cloudCtx();
  if (ctx.err) return cloudErr(ctx.err);
  const { sb, unitId } = ctx;
  try {
    const data = await buildBackupPayload();
    const errs = validateBackupData(data);
    if (errs.length) {
      showToast('❌ Cadangan cloud tidak disimpan — data saat ini tidak valid: ' + errs[0], 'error', 6000);
      return;
    }
    const envelope = await createCloudBackupEnvelope(data, unitId);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const path = `${unitId}/cadangan-${stamp}.json`;
    if (!isAllowedStorageObjectPath(CLOUD_BUCKET, unitId, path)) {
      showToast('Path cadangan tidak valid — batal menyimpan', 'error', 5000);
      return;
    }
    const blob = new Blob([JSON.stringify(envelope)], { type: 'application/json' });
    if (blob.size > BACKUP_MAX_FILE_BYTES) {
      showToast('Cadangan terlalu besar (> 5 MB) — tidak bisa disimpan ke cloud', 'error', 5000);
      return;
    }
    const { error } = await sb.storage.from(CLOUD_BUCKET).upload(path, blob, { contentType: 'application/json', upsert: false });
    if (error) throw error;
    // Housekeeping: sisakan CLOUD_KEEP versi terbaru per unit. Gagal di sini
    // BUKAN kegagalan simpan — jangan tampilkan toast "Gagal" yang menyesatkan.
    try {
      const { data: files } = await sb.storage.from(CLOUD_BUCKET).list(unitId, { sortBy: { column: 'created_at', order: 'desc' } });
      const stale = (files || []).filter(f => f.name !== path.split('/').pop()).slice(Math.max(0, CLOUD_KEEP - 1));
      if (stale.length) await sb.storage.from(CLOUD_BUCKET).remove(stale.map(f => `${unitId}/${f.name}`));
    } catch (e) {
      console.warn('[BACKUP] housekeeping versi lama gagal (cadangan tetap aman):', e?.message || e);
      showToast('⚠️ Cadangan tersimpan — pembersihan versi lama gagal', 'warning', 4000);
    }
    try {
      const DB = coreDB();
      if (DB) { if (!DB.settings) DB.settings = {}; DB.settings.lastCloudBackupAt = new Date().toISOString(); }
      coreSave();
    } catch (_) { /* penanda lokal non-kritikal */ }
    showToast('✅ Cadangan tersimpan ke cloud!');
  } catch (e) {
    console.error('[BACKUP] cloud save gagal:', e);
    showToast('Gagal simpan ke cloud: ' + String(e?.message || e).slice(0, 100), 'error', 6000);
  }
}

export async function cloudRestoreLatest() {
  const ctx = await cloudCtx();
  if (ctx.err) return cloudErr(ctx.err);
  const { sb, unitId } = ctx;
  try {
    const { data: files, error: listErr } = await sb.storage.from(CLOUD_BUCKET).list(unitId, { sortBy: { column: 'created_at', order: 'desc' } });
    if (listErr) throw listErr;
    const latest = (files || []).find(f => f.name.endsWith('.json'));
    if (!latest) { showToast('Belum ada cadangan di cloud. Simpan dulu ya!', 'info', 5000); return; }
    const { data: blob, error: dlErr } = await sb.storage.from(CLOUD_BUCKET).download(`${unitId}/${latest.name}`);
    if (dlErr) throw dlErr;
    const raw = JSON.parse(await blob.text());
    const cloud = await unwrapCloudBackup(raw, unitId);
    if (cloud.status === 'invalid') { showToast(cloud.error, 'error', 6000); return; }
    const data = cloud.payload;
    const errs = validateBackupData(data);
    if (errs.length) { showToast('Backup ditolak: ' + errs[0], 'error', 6000); return; }
    const tanggal = latest.name.replace('cadangan-', '').replace('.json', '').slice(0, 16).replace('T', ' ');
    const trust = cloud.status === 'cloud-integrity' ? 'cloud-integrity' : await getBackupTrust(data);
    const trustErr = backupTrustError(trust);
    if (trustErr) { showToast(trustErr, 'error', 6000); return; }
    const confirmation = restoreConfirmation(trust, `cloud (${tanggal})`);
    askRestoreConfirm('Pulihkan Cloud?',
      'Pulihkan cadangan cloud (' + tanggal + ')? Semua data saat ini akan diganti dengan isi cadangan. ' +
      'Lisensi perangkat tidak ikut berubah. ' + confirmation.text,
      confirmation.button, () => { doApplyBackup(data); });
  } catch (e) {
    console.error('[BACKUP] cloud restore gagal:', e);
    showToast('Gagal ambil dari cloud: ' + String(e?.message || e).slice(0, 100), 'error', 6000);
  }
}

// ── Penawaran pulih otomatis untuk perangkat baru / data lokal kosong ──────
// Data transaksi tetap per-browser, tapi perangkat BERLISENSI yang punya
// cadangan cloud DITAWARI pemulihan (bukan restore diam-diam). Maks 1×/hari;
// semua kegagalan ditelan diam — penawaran tidak boleh mengganggu boot.
// Dipanggil deferred dari boot() di js/laundry-license.js.
export async function maybeOfferCloudRestore() {
  try {
    if (!navigator.onLine) return;
    if (!(await isLicensed())) return; // cadangan cloud = lisensi aktif
    const DB = coreDB();
    if (!DB || (DB.orders || []).length > 0) return; // sudah ada data lokal
    const last = Number(await getSetting(RESTORE_OFFER_KEY, 0)) || 0;
    if (Date.now() - last < 24 * 3600 * 1000) return; // sudah ditawari hari ini
    const ctx = await cloudCtx();
    if (ctx.err) return;
    const { sb, unitId } = ctx;
    const { data: files } = await sb.storage.from(CLOUD_BUCKET).list(unitId, { sortBy: { column: 'created_at', order: 'desc' } });
    const latest = (files || []).find(f => f.name.endsWith('.json'));
    if (!latest) return; // belum ada cadangan
    await setSetting(RESTORE_OFFER_KEY, Date.now());
    const { data: blob, error: dlErr } = await sb.storage.from(CLOUD_BUCKET).download(`${unitId}/${latest.name}`);
    if (dlErr || !blob) return;
    const raw = JSON.parse(await blob.text());
    const cloud = await unwrapCloudBackup(raw, unitId);
    if (cloud.status === 'invalid') return;
    const data = cloud.payload;
    if (validateBackupData(data).length) return;
    const tanggal = latest.name.replace('cadangan-', '').replace('.json', '').slice(0, 16).replace('T', ' ');
    const trust = cloud.status === 'cloud-integrity' ? 'cloud-integrity' : await getBackupTrust(data);
    if (backupTrustError(trust)) return;
    const confirmation = restoreConfirmation(trust, `cloud (${tanggal})`);
    askRestoreConfirm('☁️ Pulihkan dari Cloud?',
      `Perangkat ini belum punya data, tapi ada cadangan cloud (${tanggal}). ${confirmation.text}`,
      confirmation.button, () => { doApplyBackup(data); });
  } catch (_) { /* nice-to-have — jangan pernah ganggu boot */ }
}

// ==================== Hapus Semua Data ====================
// Konfirmasi berlapis; lisensi & profil usaha SENGAJA dipertahankan (anti
// reset-trial, pola kaki5). kas/kasShift TIDAK ikut dihapus — sama seperti
// perilaku inline sebelumnya. saveDB() ikut flush cermin Dexie (Item 2),
// jadi hapusan ikut tercermin di IndexedDB.
export function confirmClearAll() {
  askRestoreConfirm('Hapus Semua Data?',
    'SEMUA data usaha (layanan, order, pelanggan, stok) akan dihapus dan tidak bisa dikembalikan. Status lisensi & profil usaha tetap tersimpan. Yakin?',
    'Ya, Hapus', () => {
      askRestoreConfirm('Konfirmasi Terakhir', 'Hapus SEMUA data sekarang?', 'Hapus Sekarang', () => {
        try {
          const DB = coreDB();
          if (!DB) { showToast('Data tidak tersedia — muat ulang halaman', 'error', 4000); return; }
          DB.products = [];
          DB.orders = [];
          DB.purchases = [];
          DB.customers = [];
          DB.suppliers = [];
          DB.nomorCounter = null;
          clearCartAndHeldStorage();
          coreSave();
          const raw = JSON.parse(localStorage.getItem(BUSINESS_DB_KEY) || 'null');
          if (!raw || (raw.products || []).length || (raw.orders || []).length) {
            throw new Error('penyimpanan lokal masih memuat data lama');
          }
        } catch (e) {
          console.error('[BACKUP] clearAll gagal:', e?.message || e);
          showToast('❌ Gagal menghapus data — coba lagi.', 'error', 5000);
          return;
        }
        // Reset state inline (cart, order aktif, dashboard) — hook di index.html.
        try { if (typeof window._ksr_afterClearAll === 'function') window._ksr_afterClearAll(); } catch (_) { /* abaikan */ }
        showToast('Semua data dihapus');
      });
    });
}
