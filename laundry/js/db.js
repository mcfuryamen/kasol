// ==================== DB — Dexie (laundry) ====================
// IndexedDB via Dexie, pola kaki5/js/db.js. Dexie dimuat global lewat
// <script src="dexie.min.js"> di index.html (BUKAN impor npm).
//
// FALLBACK AMAN (Item 2, 2026-12-06): file vendor `laundry/dexie.min.js`
// BELUM ditempatkan pemilik (menyalin file vendor byte-per-byte dilarang).
// Selama `window.Dexie` tidak ada, SEMUA fungsi Dexie di sini no-op dan
// aplikasi tetap jalan penuh di jalur lama (localStorage `ksldry_db_v2` +
// cache in-memory `DB` di index.html). Tidak ada yang rusak, tidak ada
// yang dilempar — initDexie() mengembalikan null.
//
// ARSITEKTUR Item 2 (risiko terkecil) + perbaikan audit 19 Des 2026:
//   • `DB` in-memory di index.html TETAP sumber kebenaran sinkron untuk
//     semua logika inline (getDB()/saveDB() tidak berubah).
//   • `saveDB()` memanggil hook `window._ksrDexieFlush(DB)` (didaftarkan
//     modul ini saat dimuat) → cap revisi/tab + klaim nomor bersama +
//     flush async SATU transaksi ke Dexie. Flush DITAHAN (gate) sampai
//     pemulihan Dexie selesai, supaya seed contoh tidak menimpa data
//     asli di Dexie saat localStorage kosong/rusak.
//   • Pemulihan: localStorage kosong/rusak/seed-saja tapi Dexie punya
//     data → Dexie dipulihkan ke DB + localStorage SEBELUM flush apa
//     pun (seed yang terlanjur ditanam index.html diganti data asli).
//   • Dua tab: listener `storage` menggabungkan DB tab lain secara
//     3-arah (dasar/lokal/remote) per baris — hapus & edit menyebar,
//     tambahan kedua tab sama-sama selamat; nomor order diklaim lewat
//     counter bersama + penomoran ulang bila klaim tabrakan.
//   • Gagal simpan (Dexie/localStorage) dilaporkan jujur via toast
//     spesifik — tidak pernah ditelan diam-diam.
//
// PEMISAHAN YANG WAJIB DIJAGA:
//   • Kunci PROFIL (namaUsaha/noWhatsapp/namaPemilik) → DB.settings aplikasi
//     (getSetting/setSetting di bawah, perilaku PERSIS shim lama). Lewat
//     flush, profil ikut tersimpan di tabel Dexie `settings`.
//   • Kunci TEKNIS lisensi (license/deviceIdentity/unitId/installId/
//     clockAnchor/trialConfig/quotaMeta/unitReanchor/txLastPushAt/
//     licenseSync/...) TETAP di localStorage terpisah
//     `ksldry_license_settings_v1` — jangan terseret backup/restore,
//     jangan pindah ke Dexie.
//   • `DB.license` (objek lisensi inline lama) & `DB.platformMessages`
//     TETAP di localStorage saja. `DB.kas`/`DB.kasShift` dicerminkan ke
//     baris settings `__kasSnapshot` Dexie (19 Des 2026) supaya shift
//     terbuka + riwayat kas pulih walau localStorage ter-reset
//     (mis. kemas ulang Ruang); gabung union per id saat boot.
//
// MIGRASI ADITIF (konvensi kaki5 AGENTS.md 7): `db.version(N)` ke depan
// hanya boleh MENAMBAH store/index. DILARANG drop tabel/kolom.
import { showToast } from './helpers.js';
import { BUSINESS_DB_KEY, LICENSE_SETTINGS_KEY, NOMOR_COUNTER_KEY } from './storage-policy.js';
import { tabId, setDbRev, getPendingNomorCollision, setPendingNomorCollision } from './app-state.js';

const STORE_KEY = LICENSE_SETTINGS_KEY;
const PROFILE_MAP = { namaUsaha: 'namaToko', namaWarung: 'namaToko', noWhatsapp: 'wa', namaPemilik: 'namaPemilik' };
const MIGRATED_KEY = 'licenseModuleMigrated';
const BUSINESS_KEY = BUSINESS_DB_KEY;
const DEXIE_MIGRATED_KEY = 'ksldry_dexie_migrated_v1';
const DB_NAME = 'KasirSoloLaundry';
const DB_VERSION = 1;

/* ---------- helper murni ---------- */
// Epoch ms (pola index.html `toMs`): angka lolos, string ISO lama dikonversi.
function toMs(v){
  if (typeof v === 'number') return v;
  if (v === null || v === undefined || v === '') return null;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? t : null;
}
function num(v, def){
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}
function hasId(r){ return r && typeof r.id === 'string' && r.id !== ''; }
function clone(v){ try { return v == null ? v : JSON.parse(JSON.stringify(v)); } catch (_){ return v; } }
// Kanonik: urutan kunci objek & urutan baris ber-id tidak dianggap beda —
// tanpa ini dua tab bisa ping-pong menerbitkan gabungan yang sama.
function canonical(v){
  if (Array.isArray(v)){
    const arr = v.map(canonical);
    if (arr.length && arr.every(r => r && typeof r === 'object' && typeof r.id === 'string')){
      arr.sort((x, y) => x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
    }
    return arr;
  }
  if (v && typeof v === 'object'){
    const out = {};
    for (const k of Object.keys(v).sort()) if (v[k] !== undefined) out[k] = canonical(v[k]);
    return out;
  }
  return v ?? null;
}
function sameJson(a, b){ return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b)); }

let _saveErrorToastAt = 0;
export function notifySaveError(tahap, err){
  const msg = String((err && err.message) || err || 'penyebab tidak diketahui');
  try { if (typeof window !== 'undefined') window._ksrSaveError = { tahap, msg, at: Date.now() }; } catch (_){}
  console.error('[DB] gagal simpan (' + tahap + '):', msg);
  if (Date.now() - _saveErrorToastAt < 10000) return;
  _saveErrorToastAt = Date.now();
  try {
    showToast('⚠️ Gagal menyimpan data (' + tahap + '): ' + msg.slice(0, 120) +
      ' — data terakhir BELUM aman tersimpan. Buat cadangan file sekarang, lalu kosongkan ruang perangkat.', 'error', 7000);
  } catch (_){ /* tanpa DOM (harness) — error tetap tercatat di atas */ }
}

/* ---------- murni: gabung DB antar-tab (3-arah) ---------- */
export const MERGE_COLLECTIONS = ['products', 'customers', 'suppliers', 'orders', 'purchases', 'kas', 'kasShift'];
function mergeCollection(baseArr, localArr, remoteArr, label, conflicts){
  const base = new Map(), local = new Map(), remote = new Map();
  const noId = [];
  const fill = (map, arr, keepNoId) => {
    for (const r of Array.isArray(arr) ? arr : []){
      if (hasId(r)) map.set(r.id, r);
      else if (keepNoId && r && typeof r === 'object') noId.push(r);
    }
  };
  fill(base, baseArr, false); fill(local, localArr, true); fill(remote, remoteArr, true);
  const out = [];
  // Urutan deterministik: urutan remote dulu, lalu tambahan lokal —
  // hasil gabung stabil antar-tab (tidak ping-pong).
  const ids = new Set([...remote.keys(), ...local.keys(), ...base.keys()]);
  for (const id of ids){
    const b = base.get(id), l = local.get(id), r = remote.get(id);
    if (l && r){
      if (sameJson(l, r)) out.push(l);
      else if (b && sameJson(l, b)) out.push(r);          // hanya remote berubah
      else if (b && sameJson(r, b)) out.push(l);          // hanya lokal berubah
      else { conflicts.push(label + ':' + id); out.push(r); } // dua-duanya: remote menang
    } else if (l && !r){
      if (!b) out.push(l);                                // tambahan lokal
      else if (!sameJson(l, b)) { conflicts.push(label + ':' + id + ':hapus-vs-edit'); out.push(l); }
      // b ada, l sama, r hilang = dihapus remote → ikut hapus
    } else if (!l && r){
      if (!b) out.push(r);                                // tambahan remote
      else if (!sameJson(r, b)) { conflicts.push(label + ':' + id + ':hapus-vs-edit'); out.push(r); }
      // dihapus lokal & remote tak berubah → tetap terhapus
    }
  }
  const seenNoId = new Set(out.map(r => JSON.stringify(r)));
  for (const r of noId){ const k = JSON.stringify(r); if (!seenNoId.has(k)) { seenNoId.add(k); out.push(r); } }
  return out;
}
function mergeSettings(baseS, localS, remoteS, conflicts){
  const out = {};
  const keys = new Set([...Object.keys(baseS || {}), ...Object.keys(localS || {}), ...Object.keys(remoteS || {})]);
  for (const k of keys){
    const b = baseS ? baseS[k] : undefined, l = localS ? localS[k] : undefined, r = remoteS ? remoteS[k] : undefined;
    let v;
    if (sameJson(l, r)) v = l;
    else if (sameJson(l, b)) v = r;
    else if (sameJson(r, b)) v = l;
    else { conflicts.push('settings:' + k); v = r; }
    if (v !== undefined) out[k] = v;
  }
  return out;
}
export function mergeRemoteSnapshot(base, local, remote){
  const conflicts = [];
  const b = base || {}, l = local || {}, r = remote || {};
  const merged = {};
  const keys = new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)]);
  for (const k of keys){
    if (MERGE_COLLECTIONS.includes(k)) merged[k] = mergeCollection(b[k], l[k], r[k], k, conflicts);
    else if (k === 'settings') merged[k] = mergeSettings(b[k], l[k], r[k], conflicts);
    else if (k === 'nomorCounter'){
      const cand = [l[k], r[k]].filter(c => c && typeof c.month === 'string');
      if (!cand.length) merged[k] = l[k] ?? r[k] ?? null;
      else {
        const month = cand.map(c => c.month).sort().pop();
        merged[k] = { month, last: Math.max(...cand.filter(c => c.month === month).map(c => Number(c.last) || 0)) };
      }
    }
    else if (k === 'seedContohPernah') merged[k] = !!(l[k] || r[k]);
    else if (k === '__rev') merged[k] = Math.max(Number(l[k]) || 0, Number(r[k]) || 0);
    else if (k === '__tabId' || k === '__updatedAt') merged[k] = r[k] ?? l[k];
    else if (sameJson(l[k], r[k])) merged[k] = l[k];
    else if (sameJson(l[k], b[k])) merged[k] = r[k];
    else if (sameJson(r[k], b[k])) merged[k] = l[k];
    else { conflicts.push(k); merged[k] = r[k]; }
  }
  return { merged, conflicts, changedBeyondRemote: !sameJson(merged, r) };
}

/* ---------- murni: nomor order anti-dobel ---------- */
export function monthKeyOf(d = new Date()){
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
export function orderPrefix(monthKey){ return 'LD' + String(monthKey).slice(2, 4) + String(monthKey).slice(5, 7) + '-'; }
function maxOrderNum(orders, monthKey){
  const prefix = orderPrefix(monthKey);
  let max = 0;
  for (const o of Array.isArray(orders) ? orders : []){
    if (o && typeof o.noOrder === 'string' && o.noOrder.startsWith(prefix)){
      const n = parseInt(o.noOrder.slice(prefix.length), 10);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return max;
}
// Nomorikan ulang order yang nomornya tabrakan (duplikat di DB, atau
// klaim pending yang sudah diklaim tab lain). Mutasi `db` di tempat —
// objek order yang sama yang dipegang checkout, jadi toast/nota sesudah
// saveDB menampilkan nomor final. Mengembalikan daftar renumber.
export function renumberCollidingOrders(db, shared, pending, ownTabId){
  const renumbered = [];
  if (!db || !Array.isArray(db.orders)) return renumbered;
  const byNumber = new Map();
  for (const o of db.orders){
    if (!o || typeof o.noOrder !== 'string' || !o.noOrder) continue;
    if (!byNumber.has(o.noOrder)) byNumber.set(o.noOrder, []);
    byNumber.get(o.noOrder).push(o);
  }
  const targets = [];
  for (const [no, list] of byNumber) if (list.length > 1) targets.push(...list.slice(1).map(o => ({ o, from: no })));
  if (pending && shared && shared.tabId && shared.tabId !== ownTabId &&
      shared.month === pending.month && Number(shared.last) >= Number(pending.last)){
    const no = orderPrefix(pending.month) + String(pending.last).padStart(4, '0');
    const hit = db.orders.find(o => o && o.noOrder === no);
    if (hit && !targets.some(t => t.o === hit)) targets.push({ o: hit, from: no });
  }
  for (const { o, from } of targets){
    const month = (db.nomorCounter && db.nomorCounter.month) || monthKeyOf();
    const next = Math.max(maxOrderNum(db.orders, month),
      shared && shared.month === month ? Number(shared.last) || 0 : 0,
      db.nomorCounter && db.nomorCounter.month === month ? Number(db.nomorCounter.last) || 0 : 0) + 1;
    o.noOrder = orderPrefix(month) + String(next).padStart(4, '0');
    db.nomorCounter = { month, last: next };
    renumbered.push({ id: o.id, from, to: o.noOrder });
  }
  return renumbered;
}

/* ---------- murni: keputusan pemulihan Dexie ---------- */
export const SEED_PRODUCT_NAMES = new Set([
  'Cuci Kering Lipat (Reguler 3 Hari)', 'Cuci Setrika (Reguler 3 Hari)', 'Express (1 Hari)',
  'Cuci Sepatu', 'Cuci Bed Cover / Selimut', 'Setrika Saja (per pcs)',
  'Pewangi Laundry Botol', 'Plastik Kemasan', 'Deterjen Eceran (1kg)'
]);
function dexieHasRealData(snap){
  if (!snap) return false;
  if ((snap.orders || []).length || (snap.customers || []).length ||
      (snap.purchases || []).length || (snap.kas || []).length || (snap.kasShift || []).length) return true;
  if ((snap.products || []).some(p => p && !SEED_PRODUCT_NAMES.has(p.nama))) return true;
  const s = snap.settings || {};
  return !!((s.namaToko && s.namaToko !== 'Laundry Saya') || s.namaPemilik || s.wa || s.alamat);
}
function localIsSeedOnly(db){
  if (!db) return true;
  if ((db.orders || []).length || (db.customers || []).length ||
      (db.purchases || []).length || (db.kas || []).length || (db.kasShift || []).length) return false;
  if ((db.products || []).some(p => p && !SEED_PRODUCT_NAMES.has(p.nama))) return false;
  const s = db.settings || {};
  if ((s.namaToko && s.namaToko !== 'Laundry Saya') || s.namaPemilik || s.wa || s.alamat) return false;
  return true;
}
// rawState: 'missing' | 'corrupt' | 'ok' (keadaan localStorage SEBELUM seed
// index.html sempat menulis ulang — dinilai dari isi DB in-memory + raw).
export function decideDexieRecovery(rawState, localDb, dexieSnap){
  if (!dexieHasRealData(dexieSnap)) return { recover: false, reason: 'dexie-kosong' };
  if (rawState === 'missing' || rawState === 'corrupt') return { recover: true, reason: 'localstorage-' + rawState };
  if (localIsSeedOnly(localDb)) return { recover: true, reason: 'local-seed-saja' };
  return { recover: false, reason: 'local-ada-data' };
}
export function mergeRecoveredSnapshot(localDb, dexieSnap){
  const local = localDb || {}, dex = dexieSnap || {};
  const out = { ...local };
  for (const k of MERGE_COLLECTIONS){
    const byId = new Map();
    for (const r of Array.isArray(dex[k]) ? dex[k] : []) if (hasId(r)) byId.set(r.id, r);
    // Baris lokal yang tidak ada di Dexie (edit sebelum pemulihan) selamat,
    // kecuali produk seed contoh — itu bukan data asli.
    for (const r of Array.isArray(local[k]) ? local[k] : []){
      if (!hasId(r) || byId.has(r.id)) continue;
      if (k === 'products' && SEED_PRODUCT_NAMES.has(r.nama) && (dex.products || []).length) continue;
      byId.set(r.id, r);
    }
    out[k] = [...byId.values()];
  }
  // Shift 'tutup' menang atas 'buka' untuk id sama (pola restoreKas).
  const shiftById = new Map();
  for (const sh of [...(dex.kasShift || []), ...(local.kasShift || [])]){
    if (!sh || !sh.id) continue;
    const lama = shiftById.get(sh.id);
    if (!lama || (lama.status !== 'tutup' && sh.status === 'tutup')) shiftById.set(sh.id, sh);
  }
  out.kasShift = [...shiftById.values()];
  const settings = { ...(local.settings || {}), ...(dex.settings || {}) };
  for (const [k, v] of Object.entries(local.settings || {})){
    if (v && v !== 'Laundry Saya' && !(dex.settings || {})[k]) settings[k] = v;
  }
  out.settings = settings;
  const cand = [local.nomorCounter, dex.nomorCounter].filter(c => c && typeof c.month === 'string');
  if (cand.length){
    const month = cand.map(c => c.month).sort().pop();
    out.nomorCounter = { month, last: Math.max(...cand.filter(c => c.month === month).map(c => Number(c.last) || 0)) };
  }
  out.seedContohPernah = true;
  return out;
}

/* ---------- Dexie: setup ---------- */
let _dexieDb = null;
let _initPromise = null;
let _dexieGateOpen = false;   // flush ditahan sampai pemulihan Dexie selesai
let _queuedFlush = null;     // { snap, resolve } snapshot terakhir saat gate tertutup
let _baseSnapshot = null;    // snapshot terakhir yang tab ini tulis/terima (dasar merge 3-arah)

export function isDexieAvailable(){
  try { return typeof window !== 'undefined' && typeof window.Dexie === 'function'; }
  catch (_){ return false; }
}
export function getDexieDb(){ return _dexieDb; }
export function dexieReady(){ return _initPromise || Promise.resolve(null); }

export async function initDexie(){
  if (_initPromise) return _initPromise;
  _initPromise = (async () => {
    if (!isDexieAvailable()){
      console.warn('[DB] window.Dexie tidak ada (dexie.min.js belum ditempatkan) — Dexie nonaktif, jalur localStorage tetap jalan.');
      _dexieGateOpen = true;
      if (_queuedFlush){ const q = _queuedFlush; _queuedFlush = null; q.resolve({ ok: false, reason: 'dexie-off' }); }
      return null;
    }
    try {
      const db = new window.Dexie(DB_NAME);
      // Guard `blocked` (pola kaki5 db.js): upgrade terblokir tab lama →
      // reload sekali per tab (sessionStorage guard anti-loop).
      let _blockedReloaded = false;
      db.on('blocked', () => {
        if (_blockedReloaded) return;
        try {
          if (sessionStorage.getItem('ksl:db-blocked-reload')) return;
          sessionStorage.setItem('ksl:db-blocked-reload', String(Date.now()));
        } catch (_){ /* storage blokir — tetap reload sekali */ }
        _blockedReloaded = true;
        console.warn('[DB] Upgrade terblokir koneksi lain — memuat ulang halaman...');
        setTimeout(() => location.reload(), 300);
      });
      // v1 (baru): skema sesuai EVALUASI-MODUL.md §2.
      // PK `id` (string uid('p'/'o'/'c'/...) ala laundry) — BUKAN `++id`
      // numerik kaki5, supaya id lama & baru identik lintas migrasi.
      // `aktif` disimpan 1/0 (boolean tidak selalu ter-index konsisten).
      db.version(1).stores({
        settings: 'key',
        menu: 'id, nama, kategori, tipe, aktif',
        pesanan: 'id, noOrder, tanggalMasuk, status, statusBayar, customerId',
        pembelian: 'id, tanggal, supplierId',
        pembelianItem: 'id, pembelianId, productId',
        pelanggan: 'id, nama, telp',
        supplier: 'id, nama, telp'
      });
      await db.open();
      _dexieDb = db;
      // PEMULIHAN DULU, flush kemudian: gate flush masih tertutup selama
      // blok ini, jadi saveDB() seed/contoh tidak bisa menimpa Dexie.
      let recovered = false;
      try { recovered = await recoverBusinessFromDexie(db); }
      catch (e){ console.warn('[DB] pemulihan Dexie gagal:', e && e.message ? e.message : e); }
      if (!recovered) await migrateBusinessDataOnce(db);
      await restoreKasFromDexie(db);
      _dexieGateOpen = true;
      if (_queuedFlush){
        const queued = _queuedFlush; _queuedFlush = null;
        // Snapshot antrean dari sebelum pemulihan = seed basi: buang,
        // flush DB hasil pemulihan. Tanpa pemulihan: flush antrean.
        const c = core();
        flushBusinessToDexie(recovered && c ? c.getDB() : queued.snap)
          .then(queued.resolve, queued.resolve);
      }
      return db;
    } catch (e){
      console.warn('[DB] initDexie gagal — jalur localStorage tetap jalan:', e && e.message ? e.message : e);
      notifySaveError('penyimpanan perangkat (IndexedDB tidak bisa dibuka)', e);
      _dexieDb = null;
      _dexieGateOpen = true;
      if (_queuedFlush){ const q = _queuedFlush; _queuedFlush = null; q.resolve({ ok: false, reason: 'dexie-off' }); }
      return null;
    }
  })();
  return _initPromise;
}

/* ---------- pemetaan baris localStorage → Dexie ---------- */
function mapMenu(p){
  return {
    ...p,
    id: p.id, nama: String(p.nama || ''), kategori: String(p.kategori || ''),
    tipe: p.tipe || null, durasiHari: p.durasiHari == null ? null : num(p.durasiHari, null),
    aktif: p.aktif === false || p.aktif === 0 ? 0 : 1,
    hargaJual: num(p.hargaJual, 0), hargaBeli: num(p.hargaBeli, 0),
    stok: p.stok == null ? null : num(p.stok, null),
    minStok: p.minStok == null ? null : num(p.minStok, null)
  };
}
function mapPesanan(o){
  return {
    // Spread dulu: field order di luar daftar eksplisit (termasuk ledger
    // `pembayaran` bila ada) TIDAK boleh hilang di cermin Dexie.
    ...o,
    id: o.id, noOrder: String(o.noOrder || ''),
    tanggalMasuk: toMs(o.tanggalMasuk), tanggalSelesai: toMs(o.tanggalSelesai),
    customerId: o.customerId || null, namaPelanggan: String(o.namaPelanggan || ''),
    status: String(o.status || ''), statusBayar: String(o.statusBayar || ''),
    metode: o.metode || null, totalKg: num(o.totalKg, 0),
    eta: o.eta == null ? '' : String(o.eta), catatan: o.catatan == null ? '' : String(o.catatan),
    items: Array.isArray(o.items) ? o.items : [],
    total: num(o.total, 0), laba: num(o.laba, 0),
    subtotal: o.subtotal == null ? null : num(o.subtotal, 0),
    diskon: num(o.diskon, 0),
    dibayar: o.dibayar == null ? null : num(o.dibayar, 0),
    sisaBayar: o.sisaBayar == null ? null : num(o.sisaBayar, 0),
    buktiRef: o.buktiRef || null,
    uangDiterima: o.uangDiterima == null ? null : num(o.uangDiterima, 0),
    kembalian: num(o.kembalian, 0),
    pembayaran: Array.isArray(o.pembayaran) ? o.pembayaran : (o.pembayaran ?? null)
  };
}
function mapPembelian(pu){
  const { items: _items, ...rest } = pu;
  return {
    ...rest,
    id: pu.id, tanggal: toMs(pu.tanggal),
    supplierId: pu.supplierId || null, supplierNama: pu.supplierNama == null ? '' : String(pu.supplierNama),
    total: num(pu.total, 0)
  };
}
function mapPembelianItems(pu){
  if (!Array.isArray(pu.items)) return [];
  return pu.items.map((it, i) => ({
    id: pu.id + ':' + i, pembelianId: pu.id,
    productId: (it && it.productId) || null, nama: (it && it.nama) || '',
    qty: num(it && it.qty, 0), harga: num(it && it.harga, 0)
  }));
}
function snapshotToRows(snap){
  const rows = { settings: [], menu: [], pesanan: [], pembelian: [], pembelianItem: [], pelanggan: [], supplier: [] };
  const settings = (snap && snap.settings) || {};
  for (const [key, value] of Object.entries(settings)) rows.settings.push({ key, value });
  if (snap && snap.nomorCounter) rows.settings.push({ key: 'nomorCounter', value: snap.nomorCounter });
  rows.settings.push({ key: '__meta', value: {
    savedAt: Date.now(), rev: Number(snap && snap.__rev) || 0,
    seedContohPernah: !!(snap && snap.seedContohPernah),
  } });
  rows.settings.push({ key: '__kasSnapshot', value: {
    kas: Array.isArray(snap && snap.kas) ? snap.kas : [],
    kasShift: Array.isArray(snap && snap.kasShift) ? snap.kasShift : [],
    savedAt: Date.now(),
  } });
  for (const p of (snap && snap.products) || []) if (hasId(p)) rows.menu.push(mapMenu(p));
  for (const o of (snap && snap.orders) || []) if (hasId(o)) rows.pesanan.push(mapPesanan(o));
  for (const pu of (snap && snap.purchases) || []){
    if (!hasId(pu)) continue;
    rows.pembelian.push(mapPembelian(pu));
    rows.pembelianItem.push(...mapPembelianItems(pu));
  }
  for (const c of (snap && snap.customers) || []) if (hasId(c)) rows.pelanggan.push(c);
  for (const s of (snap && snap.suppliers) || []) if (hasId(s)) rows.supplier.push(s);
  return rows;
}
async function writeAllTables(db, rows){
  await db.transaction('rw', [db.settings, db.menu, db.pesanan, db.pembelian, db.pembelianItem, db.pelanggan, db.supplier], async () => {
    await db.settings.clear();
    await db.menu.clear();
    await db.pesanan.clear();
    await db.pembelian.clear();
    await db.pembelianItem.clear();
    await db.pelanggan.clear();
    await db.supplier.clear();
    if (rows.settings.length) await db.settings.bulkPut(rows.settings);
    if (rows.menu.length) await db.menu.bulkPut(rows.menu);
    if (rows.pesanan.length) await db.pesanan.bulkPut(rows.pesanan);
    if (rows.pembelian.length) await db.pembelian.bulkPut(rows.pembelian);
    if (rows.pembelianItem.length) await db.pembelianItem.bulkPut(rows.pembelianItem);
    if (rows.pelanggan.length) await db.pelanggan.bulkPut(rows.pelanggan);
    if (rows.supplier.length) await db.supplier.bulkPut(rows.supplier);
  });
}

/* ---------- migrasi SATU KALI localStorage → Dexie ---------- */
export async function migrateBusinessDataOnce(db){
  const target = db || _dexieDb;
  if (!target) return { ok: false, reason: 'dexie-off' };
  try {
    if (localStorage.getItem(DEXIE_MIGRATED_KEY)) return { ok: true, reason: 'already-flagged' };
    // Idempotent: tabel sudah berisi data → anggap sudah migrasi, tandai.
    const counts = await Promise.all([
      target.settings.count(), target.menu.count(), target.pesanan.count(),
      target.pembelian.count(), target.pelanggan.count(), target.supplier.count()
    ]);
    if (counts.some(n => n > 0)){
      try { localStorage.setItem(DEXIE_MIGRATED_KEY, String(Date.now())); } catch (_){}
      return { ok: true, reason: 'already-has-data', counts };
    }
    let snap = null;
    try { snap = JSON.parse(localStorage.getItem(BUSINESS_KEY) || 'null'); } catch (_){ snap = null; }
    if (!snap || typeof snap !== 'object'){
      try { localStorage.setItem(DEXIE_MIGRATED_KEY, String(Date.now())); } catch (_){}
      return { ok: true, reason: 'no-legacy-data' };
    }
    const rows = snapshotToRows(snap);
    await writeAllTables(target, rows);
    try { localStorage.setItem(DEXIE_MIGRATED_KEY, String(Date.now())); } catch (_){}
    const total = rows.settings.length + rows.menu.length + rows.pesanan.length + rows.pembelian.length + rows.pembelianItem.length + rows.pelanggan.length + rows.supplier.length;
    console.log('[DB] Migrasi localStorage → Dexie v1 selesai: ' + total + ' baris (menu ' + rows.menu.length + ', pesanan ' + rows.pesanan.length + ', pembelian ' + rows.pembelian.length + ', pelanggan ' + rows.pelanggan.length + ', supplier ' + rows.supplier.length + ', settings ' + rows.settings.length + '). Data localStorage TIDAK dihapus.');
    return { ok: true, reason: 'migrated', counts: rows };
  } catch (e){
    console.warn('[DB] Migrasi ke Dexie gagal — data localStorage utuh, dicoba lagi boot berikutnya:', e && e.message ? e.message : e);
    return { ok: false, reason: 'error', error: e };
  }
}

/* ---------- flush: cermin in-memory DB → Dexie (dipanggil saveDB) ---------- */
// Antre berantai supaya dua saveDB berurutan tidak menabrak transaksi.
// Full rewrite (clear+bulkPut) per flush — data laundry kecil; diff-based
// flush = optimasi nanti bila volume membesar. Gagal dilaporkan JUJUR
// (toast spesifik via notifySaveError) — pemanggil tidak boleh mengira
// data aman. Selama gate pemulihan tertutup, snapshot terakhir diantre.
let _flushChain = Promise.resolve();
export function flushBusinessToDexie(snapshot){
  if (!snapshot) return Promise.resolve({ ok: false, reason: 'dexie-off' });
  if (!_dexieGateOpen){
    return new Promise((resolve) => {
      if (_queuedFlush) _queuedFlush.resolve({ ok: false, reason: 'superseded' });
      _queuedFlush = { snap: snapshot, resolve };
    });
  }
  if (!_dexieDb) return Promise.resolve({ ok: false, reason: 'dexie-off' });
  const snap = clone(snapshot);
  _flushChain = _flushChain.then(async () => {
    try {
      await writeAllTables(_dexieDb, snapshotToRows(snap));
      try { if (typeof window !== 'undefined') window._ksrSaveError = null; } catch (_){}
      return { ok: true };
    } catch (e){
      notifySaveError('penyimpanan perangkat (IndexedDB)', e);
      return { ok: false, reason: 'error', error: e };
    }
  }).catch(() => ({ ok: false, reason: 'error' }));
  return _flushChain;
}

/* ---------- pemulihan Dexie → DB (localStorage kosong/rusak/seed) ---------- */
function localRawState(){
  try {
    const raw = localStorage.getItem(BUSINESS_KEY);
    if (!raw) return 'missing';
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 'corrupt';
    for (const k of MERGE_COLLECTIONS) if (parsed[k] !== undefined && !Array.isArray(parsed[k])) return 'corrupt';
    return 'ok';
  } catch (_){ return 'corrupt'; }
}
export async function recoverBusinessFromDexie(db){
  const target = db || _dexieDb;
  if (!target) return false;
  const snap = await loadBusinessFromDexie(target);
  const c = core();
  const localDb = c && typeof c.getDB === 'function' ? c.getDB() : null;
  if (!localDb) return false;
  const decision = decideDexieRecovery(localRawState(), localDb, snap);
  if (!decision.recover) return false;
  const merged = mergeRecoveredSnapshot(localDb, snap);
  for (const k of Object.keys(localDb)) if (!(k in merged)) delete localDb[k];
  Object.assign(localDb, merged);
  try { localStorage.setItem(BUSINESS_KEY, JSON.stringify(localDb)); }
  catch (e){ notifySaveError('penyimpanan lokal (localStorage)', e); }
  _baseSnapshot = clone(localDb);
  try { if (typeof window.renderDashboard === 'function') window.renderDashboard(); } catch (_){}
  try { if (typeof window.renderKasCard === 'function') window.renderKasCard(); } catch (_){}
  try { if (typeof window.applyHeaderBizName === 'function') window.applyHeaderBizName(); } catch (_){}
  try {
    showToast('✅ Data dipulihkan dari penyimpanan perangkat — ' +
      (merged.orders || []).length + ' order, ' + (merged.products || []).length +
      ' layanan kembali. Data contoh tidak menimpa data asli.', 'success', 6000);
  } catch (_){}
  console.log('[DB] Pemulihan dari Dexie (' + decision.reason + '): order ' +
    (merged.orders || []).length + ', layanan ' + (merged.products || []).length + '.');
  return true;
}

/* ---------- baca balik Dexie → snapshot ---------- */
// Dipakai pemulihan boot (recoverBusinessFromDexie) saat localStorage
// kosong/rusak/seed-saja. Field ekstra order (termasuk ledger
// `pembayaran`) dipertahankan lewat spread baris Dexie.
export async function loadBusinessFromDexie(dbArg){
  const db = dbArg || _dexieDb;
  if (!db) return null;
  const [settingsRows, menu, pesanan, pembelian, pembelianItem, pelanggan, supplier] = await Promise.all([
    db.settings.toArray(), db.menu.toArray(), db.pesanan.toArray(),
    db.pembelian.toArray(), db.pembelianItem.toArray(), db.pelanggan.toArray(), db.supplier.toArray()
  ]);
  const settings = {};
  let nomorCounter = null;
  let kas = [], kasShift = [], seedContohPernah = false;
  for (const r of settingsRows){
    if (r.key === '__kasSnapshot') {
      kas = Array.isArray(r.value && r.value.kas) ? r.value.kas : [];
      kasShift = Array.isArray(r.value && r.value.kasShift) ? r.value.kasShift : [];
    }
    else if (r.key === '__meta') seedContohPernah = !!(r.value && r.value.seedContohPernah);
    else if (r.key === 'nomorCounter') nomorCounter = r.value;
    else settings[r.key] = r.value;
  }
  const itemsByPembelian = {};
  for (const it of pembelianItem){
    (itemsByPembelian[it.pembelianId] = itemsByPembelian[it.pembelianId] || []).push({
      productId: it.productId, nama: it.nama, qty: it.qty, harga: it.harga
    });
  }
  return {
    settings,
    products: menu.map(m => ({
      ...m,
      id: m.id, kategori: m.kategori, tipe: m.tipe, nama: m.nama,
      hargaBeli: m.hargaBeli, hargaJual: m.hargaJual, durasiHari: m.durasiHari,
      aktif: m.aktif === 1 || m.aktif === true, stok: m.stok, minStok: m.minStok
    })),
    orders: pesanan.map(o => ({
      ...o,
      id: o.id, noOrder: o.noOrder, tanggalMasuk: o.tanggalMasuk,
      customerId: o.customerId, namaPelanggan: o.namaPelanggan, items: o.items,
      totalKg: o.totalKg, eta: o.eta, catatan: o.catatan,
      status: o.status, statusBayar: o.statusBayar, metode: o.metode,
      total: o.total, laba: o.laba, tanggalSelesai: o.tanggalSelesai,
      subtotal: o.subtotal, diskon: o.diskon || 0, dibayar: o.dibayar, sisaBayar: o.sisaBayar, buktiRef: o.buktiRef || null,
      uangDiterima: o.uangDiterima, kembalian: o.kembalian || 0,
      pembayaran: Array.isArray(o.pembayaran) ? o.pembayaran : (o.pembayaran ?? null)
    })),
    purchases: pembelian.map(pu => ({
      ...pu,
      id: pu.id, tanggal: pu.tanggal, supplierId: pu.supplierId,
      supplierNama: pu.supplierNama, items: itemsByPembelian[pu.id] || [], total: pu.total
    })),
    customers: pelanggan, suppliers: supplier, nomorCounter,
    kas, kasShift, seedContohPernah
  };
}

/* ---------- dua tab: cap revisi, klaim nomor, listener storage ---------- */
function readSharedCounter(){
  try { const v = JSON.parse(localStorage.getItem(NOMOR_COUNTER_KEY) || 'null'); return v && typeof v === 'object' ? v : null; }
  catch (_){ return null; }
}
function writeSharedCounter(month, last){
  try { localStorage.setItem(NOMOR_COUNTER_KEY, JSON.stringify({ month, last, tabId, at: Date.now() })); } catch (_){}
}
// Dipanggil hook saveDB SETELAH index.html menulis localStorage: cap
// revisi/tab, selesaikan klaim nomor bersama, lalu tulis ulang versi
// tercap supaya tab lain menerima event storage yang bisa digabung.
export function tabSyncOnLocalSave(db){
  if (!db || typeof db !== 'object') return db;
  try {
    const shared = readSharedCounter();
    const baseCounter = _baseSnapshot && _baseSnapshot.nomorCounter;
    const counter = db.nomorCounter;
    const isClaim = !!(counter && typeof counter.month === 'string' && Number(counter.last) > 0 &&
      (!baseCounter || baseCounter.month !== counter.month || Number(counter.last) > Number(baseCounter.last || 0)));
    if (isClaim && shared && shared.tabId !== tabId && shared.month === counter.month &&
        Number(shared.last) >= Number(counter.last)){
      setPendingNomorCollision({ month: counter.month, last: Number(counter.last) });
    }
    const renumbered = renumberCollidingOrders(db, shared, getPendingNomorCollision(), tabId);
    if (renumbered.length){
      setPendingNomorCollision(null);
      try {
        showToast('⚠️ Nomor order ' + renumbered.map(r => r.from + ' → ' + r.to).join(', ') +
          ' (tab lain memakai nomor yang sama) — nota memakai nomor baru.', 'warning', 6000);
      } catch (_){}
    }
    // Counter bersama lebih tinggi (tab lain sudah menerbitkan nomor):
    // naikkan counter lokal supaya nomor berikutnya tidak dobel; nomor
    // yang sudah terbit tidak pernah dipakai ulang (termasuk pasca-restore).
    const monthNow = monthKeyOf();
    if (shared && shared.month === monthNow && Number(shared.last) > 0){
      if (!db.nomorCounter || db.nomorCounter.month !== monthNow || Number(db.nomorCounter.last || 0) < Number(shared.last)){
        if (!getPendingNomorCollision()) db.nomorCounter = { month: monthNow, last: Number(shared.last) };
      }
    }
    if (db.nomorCounter && typeof db.nomorCounter.month === 'string' && Number(db.nomorCounter.last) > 0 &&
        (!shared || shared.month !== db.nomorCounter.month || Number(db.nomorCounter.last) >= Number(shared.last || 0))){
      writeSharedCounter(db.nomorCounter.month, Number(db.nomorCounter.last));
    }
    db.__rev = Math.max(Number(db.__rev) || 0, Number(_baseSnapshot && _baseSnapshot.__rev) || 0) + 1;
    db.__tabId = tabId;
    db.__updatedAt = Date.now();
    setDbRev(db.__rev);
    try { localStorage.setItem(BUSINESS_KEY, JSON.stringify(db)); }
    catch (e){ notifySaveError('penyimpanan lokal (localStorage)', e); }
    _baseSnapshot = clone(db);
  } catch (e){ console.warn('[DB] tabSyncOnLocalSave gagal:', e && e.message ? e.message : e); }
  return db;
}

let _remoteToastAt = 0;
export function handleRemoteStorageEvent(event){
  try {
    if (!event) return false;
    if (event.key === NOMOR_COUNTER_KEY){
      const shared = readSharedCounter();
      const c = core(); const db = c && c.getDB ? c.getDB() : null;
      if (db && shared && shared.month === monthKeyOf() &&
          (!db.nomorCounter || db.nomorCounter.month !== shared.month ||
           Number(db.nomorCounter.last || 0) < Number(shared.last || 0))){
        db.nomorCounter = { month: shared.month, last: Number(shared.last) || 0 };
      }
      return true;
    }
    if (event.key !== BUSINESS_KEY || !event.newValue) return false;
    let remote = null;
    try { remote = JSON.parse(event.newValue); } catch (_){ return false; }
    if (!remote || typeof remote !== 'object' || remote.__tabId === tabId) return false;
    const c = core(); const db = c && c.getDB ? c.getDB() : null;
    if (!db) return false;
    const { merged, conflicts, changedBeyondRemote } =
      mergeRemoteSnapshot(_baseSnapshot || remote, db, remote);
    for (const k of Object.keys(db)) if (!(k in merged)) delete db[k];
    Object.assign(db, merged);
    if (changedBeyondRemote){
      // Gabungan memuat tambahan lokal yang belum ada di remote: terbitkan
      // supaya tab lain ikut menerima. Tab lain menggabung tanpa tambahan
      // baru → tidak menerbitkan lagi (konvergen, tidak ping-pong).
      tabSyncOnLocalSave(db);
      flushBusinessToDexie(db);
    } else {
      _baseSnapshot = clone(db);
      setDbRev(Number(db.__rev) || 0);
    }
    try { if (typeof window.renderDashboard === 'function') window.renderDashboard(); } catch (_){}
    try { if (typeof window.renderKasCard === 'function') window.renderKasCard(); } catch (_){}
    try { if (typeof window.renderCartBar === 'function') window.renderCartBar(); } catch (_){}
    try { window.dispatchEvent(new CustomEvent('ksldry:db-remote', { detail: { conflicts } })); } catch (_){}
    if (conflicts.length && Date.now() - _remoteToastAt > 10000){
      _remoteToastAt = Date.now();
      try { showToast('⚠️ Data yang sama diubah di dua tab — versi tab lain dipakai untuk: ' + conflicts.slice(0, 3).join(', '), 'warning', 6000); } catch (_){}
    }
    return true;
  } catch (e){ console.warn('[DB] gabung tab lain gagal:', e && e.message ? e.message : e); return false; }
}

let _tabSyncInstalled = false;
export function installTabSync(){
  if (_tabSyncInstalled || typeof window === 'undefined') return;
  _tabSyncInstalled = true;
  try {
    const c = core();
    if (c && c.getDB && !_baseSnapshot) _baseSnapshot = clone(c.getDB());
  } catch (_){}
  // Hook yang dipanggil saveDB() inline: sinkronisasi tab dulu (sinkron,
  // termasuk penomoran ulang), baru cermin Dexie (async, bergate).
  try {
    window._ksrDexieFlush = (snap) => { tabSyncOnLocalSave(snap); return flushBusinessToDexie(snap); };
  } catch (_){}
  try { window.addEventListener('storage', handleRemoteStorageEvent); } catch (_){}
}
installTabSync();

/* ==================== getSetting / setSetting (INTERFACE BEKU) ====================
// Perilaku PERSIS shim lama — modul lisensi + Item 1 (akun) tidak boleh
// merasakan perbedaan apa pun:
//   • PROFIL → DB.settings in-memory via window.LaundryCore (satu sumber
//     kebenaran profil; saveDB() ikut flush ke Dexie bila tersedia).
//   • TEKNIS lisensi → localStorage ksldry_license_settings_v1.
*/
function core(){ return typeof window !== 'undefined' ? (window.LaundryCore || null) : null; }
function loadStore(){ try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (_){ return {}; } }
function saveStore(s){
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); return true; }
  catch (e){ notifySaveError('penyimpanan lokal (localStorage)', e); return false; }
}

export async function getSetting(key, def = null){
  try {
    const c = core();
    if (c && Object.prototype.hasOwnProperty.call(PROFILE_MAP, key)){
      const db = c.getDB();
      const v = db && db.settings ? db.settings[PROFILE_MAP[key]] : null;
      return (v === null || v === undefined || v === '') ? def : v;
    }
    const s = loadStore();
    return (key in s) ? s[key] : def;
  } catch (_){ return def; }
}

// Mengembalikan true/false jujur: pemanggil lama yang mengabaikan nilai
// balik tidak berubah perilaku, pemanggil baru bisa membedakan sukses
// sungguhan dari gagal simpan (sebelumnya gagal ditelan diam-diam).
export async function setSetting(key, value){
  try {
    const c = core();
    if (c && Object.prototype.hasOwnProperty.call(PROFILE_MAP, key)){
      const db = c.getDB();
      if (!db.settings) db.settings = {};
      db.settings[PROFILE_MAP[key]] = value == null ? '' : String(value);
      c.saveDB();
      // saveDB() inline tidak mengembalikan status: verifikasi tulisan
      // localStorage benar-benar memuat nilai baru.
      try {
        const raw = JSON.parse(localStorage.getItem(BUSINESS_KEY) || 'null');
        const ok = raw && raw.settings && raw.settings[PROFILE_MAP[key]] === db.settings[PROFILE_MAP[key]];
        if (!ok){ notifySaveError('penyimpanan lokal (localStorage)', new Error('nilai profil tidak terbaca sesudah disimpan')); return false; }
      } catch (e){ notifySaveError('penyimpanan lokal (localStorage)', e); return false; }
      return true;
    }
    const s = loadStore();
    if (value === null || value === undefined) delete s[key]; else s[key] = value;
    return saveStore(s);
  } catch (e){ notifySaveError('penyimpanan lokal (localStorage)', e); return false; }
}

/* ===== MIGRASI SEKALI: state lisensi lama (DB.license v2 inline) → modul kaki5 =====
   (VERBATIM dari shim lama — jangan diubah.)
   Peta status: 'free' (kuota) → 'trial' (tier gratis kaki5); 'active' → 'active'.
   deviceCode LAMA DIPERTAHANKAN (fpVersion 'KSL-IMPORT' → getDeviceIdentity
   membeku tanpa konvergensi ke fingerprint kaki5) supaya unitId & baris cloud
   pemilik tidak berubah. */
export async function migrateLegacyLicenseState(){
  try {
    if (await getSetting(MIGRATED_KEY, null)) return;
    const c = core();
    if (!c) return;
    const db = c.getDB();
    const old = (db && db.license) || {};
    if (old.status && old.status !== 'none'){
      if (old.status === 'active'){
        await setSetting('license', {
          status: 'active',
          startedAt: old.activatedAt ? new Date(old.activatedAt).toISOString() : new Date().toISOString(),
          serial: old.serial || '',
          deviceCode: old.deviceCode || '',
          expCode: '99',
          expiryLabel: 'Seumur Hidup',
          source: 'migrated'
        });
      } else {
        const d = new Date();
        const nowMonth = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        await setSetting('license', {
          status: 'trial',
          txMonth: old.txMonth || (Number(old.txCount) > 0 ? nowMonth : null),
          txUsed: Number(old.txCount) || 0,
          txAdjust: 0,
          deviceCode: old.deviceCode || ''
        });
      }
      if (old.deviceCode){
        await setSetting('deviceIdentity', { deviceCode: old.deviceCode, installId: old.installId || null, fingerprint: null, fpVersion: 'KSL-IMPORT' });
        await setSetting('unitId', 'KSL-' + old.deviceCode);
        if (old.installId) await setSetting('installId', old.installId);
      }
    }
    /* Penanda WAJIB lewat setSetting — jangan saveStore(salinan lama),
       itu akan menimpa hasil setSetting di atas (bug store stale). */
    await setSetting(MIGRATED_KEY, Date.now());
  } catch (_){ /* migrasi gagal — dicoba lagi boot berikutnya */ }
}

/* ---------- pulihkan kas/shift dari cermin Dexie ----------
   Gabung UNION per id antara localStorage dan cermin: shift terbuka
   tidak hilang saat localStorage ter-reset, riwayat tidak terhapus.
   Status 'tutup' menang atas 'buka' untuk id yang sama (tutup adalah
   aksi eksplisit terakhir); baris kas union per id. */
export async function restoreKasFromDexie(db) {
  const target = db || _dexieDb;
  if (!target) return { ok: false, reason: 'dexie-off' };
  try {
    const row = await target.settings.get('__kasSnapshot');
    const snap = row && row.value;
    if (!snap || (!Array.isArray(snap.kas) && !Array.isArray(snap.kasShift))) return { ok: true, reason: 'no-snapshot' };
    const c = core();
    if (!c || typeof c.getDB !== 'function') return { ok: false, reason: 'core-off' };
    const DB = c.getDB();
    const shiftById = new Map();
    for (const sh of [...(snap.kasShift || []), ...(Array.isArray(DB.kasShift) ? DB.kasShift : [])]) {
      if (!sh || !sh.id) continue;
      const lama = shiftById.get(sh.id);
      if (!lama) { shiftById.set(sh.id, sh); continue; }
      // tutup menang; selain itu yang waktuTutup/waktuBuka lebih baru menang.
      if (lama.status !== 'tutup' && sh.status === 'tutup') shiftById.set(sh.id, sh);
      else if (lama.status === sh.status && (Number(sh.waktuTutup) || Number(sh.waktuBuka) || 0) > (Number(lama.waktuTutup) || Number(lama.waktuBuka) || 0)) shiftById.set(sh.id, sh);
    }
    const kasById = new Map();
    for (const e of [...(snap.kas || []), ...(Array.isArray(DB.kas) ? DB.kas : [])]) {
      if (e && e.id && !kasById.has(e.id)) kasById.set(e.id, e);
    }
    const kasShift = [...shiftById.values()].sort((a, b) => (Number(a.waktuBuka) || 0) - (Number(b.waktuBuka) || 0));
    const kas = [...kasById.values()].sort((a, b) => (Number(a.waktu) || 0) - (Number(b.waktu) || 0));
    const berubah = kasShift.length !== (DB.kasShift || []).length || kas.length !== (DB.kas || []).length
      || kasShift.some((sh, i) => sh !== (DB.kasShift || [])[i]);
    DB.kasShift = kasShift;
    DB.kas = kas;
    if (berubah) {
      tabSyncOnLocalSave(DB);
      try { if (typeof window.renderKasCard === 'function') window.renderKasCard(); } catch (_) {}
      try { if (typeof window.renderDashboard === 'function') window.renderDashboard(); } catch (_) {}
      // Modal Buka Kas yang terlanjur muncul sebelum pulih: tutup bila
      // ternyata shift masih terbuka (kas tidak perlu dibuka ulang).
      try {
        const adaBuka = kasShift.some(sh => sh.status === 'buka');
        const backdrop = document.getElementById('modalBackdrop');
        const modal = document.getElementById('modalBox');
        if (adaBuka && backdrop && backdrop.classList.contains('open') && modal && /Buka Kas/.test(modal.textContent || '')
            && typeof window.closeModal === 'function') window.closeModal();
      } catch (_) {}
    }
    return { ok: true, kas: kas.length, kasShift: kasShift.length };
  } catch (e) {
    console.warn('[DB] Pulihkan kas dari Dexie gagal (data localStorage utuh):', e && e.message ? e.message : e);
    return { ok: false, reason: 'error', error: e };
  }
}
