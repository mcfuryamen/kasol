// ==================== LICENSE SYNC (ESM) ====================
// Supabase activation & status sync. NO DOM operations.
// Cloud-first: lisensi diaktifkan OTOMATIS oleh admin lewat edge function
// `activate-license` (PATCH clients.license_*) + Supabase Realtime push.
// User TIDAK perlu request serial manual — cukup beli (QRIS) & tunggu
// verifikasi admin. Input serial manual hanya fallback offline.
import { ensureSynced, pullCloudProfileTo, ensureAuthSession } from './sync.js';
import { getUnitId, getDeviceCode, getInstallId, getDeviceIdentity, getLicense, saveLicense, markLicenseRevoked, bumpClockAnchor, currentTxMonth, cloudProfileMatchesLocal, hmacSignature } from './license.logic.js';
import { akunKlien, clearOutletPilihan, outletTerpilih } from './account.js';
import {
  quotaMarkOnline, nilaiLisensiServer, statusLisensiCloud,
  penghitungKuotaBulan, turunKeGratis,
} from './quota.offline.js';
import { setSetting, getSetting } from './db.js';
import { rateLimiters } from './helpers.pure.js';

// Audit toast 2026-09-07: modul ini "NO DOM operations" — toast dijalankan
// lazy via dynamic import hanya di titik yang wajib mengabarkan user.
// Batasi frekuensi: polling 60 dtk bisa memicu event yang sama berulang.
const _licenseToastFlags = {};
async function _toastOnce(key, msg, type, duration) {
  if (_licenseToastFlags[key]) return;
  _licenseToastFlags[key] = Date.now();
  try {
    const { showToast } = await import('./helpers.js');
    showToast(msg, type, duration);
  } catch (_) { /* helpers gagal — jangan ganggu alur sync */ }
}

const LICENSE_SYNC_KEY = 'licenseSync';

/**
 * Ada sesi Akun Kasol? 'ya' | 'tidak' | 'error'.
 * Bila ya, app_my_license adalah satu-satunya sumber kebenaran lisensi:
 * jalur perangkat lama (clients/unit_id/serial) tidak boleh menghidupkan
 * lisensi akun yang dicabut maupun mengunci lisensi akun yang sah.
 * Error cek sesi = jangan jalankan jalur legacy (fail-closed).
 */
export async function adaSesiAkun() {
  try {
    const sb = akunKlien();
    if (!sb) return 'tidak';
    const { data, error } = await sb.auth.getSession();
    if (error) return 'error';
    const user = data && data.session && data.session.user;
    return (user && !user.is_anonymous) ? 'ya' : 'tidak';
  } catch (_) { return 'error'; }
}
const APP_TYPE = 'laundry';
const PRODUCT_PREFIX = 'KSL';

// Cache for product salt (fetched once per session)
let _productSaltCache = null;

function classifyCloudError(error) {
  const status = Number(error?.status || error?.statusCode || 0);
  const code = String(error?.code || '').toUpperCase();
  if (status === 404 || code === 'PGRST116') return 'not-found';
  return 'network';
}

// Baca baris lisensi via unit_id — kunci natural yang stabil. (Dulu via
// device_code; fingerprint V3/T14 bisa mengubah device_code pada perangkat
// yang sama, sedangkan unit_id kekal — lihat getUnitId yang mempertahankan
// nilai tersimpan. tx_month/tx_used/tx_adjust ikut dibaca utk reconcile kuota.)
async function readLicenseRow(sb, unitId) {
  try {
    const { data, error } = await sb
      .from('clients')
      .select('license_status, status, bukti_url, license_serial, license_expires_at, first_seen, tx_month, tx_used, tx_adjust, tx_updated_at, nama_usaha, nama_pemilik, no_whatsapp, provinsi_id, provinsi, kabkota_id, kabkota, kecamatan_id, kecamatan, desa_id, desa, alamat_detail')
      .eq('unit_id', unitId)
      .eq('app_type', APP_TYPE)
      .maybeSingle();
    if (error) return { kind: classifyCloudError(error), error };
    if (!data) return { kind: 'not-found' };
    return { kind: 'ok', data };
  } catch (error) {
    return { kind: 'network', error };
  }
}

async function isKnownDevice(sb, deviceCode) {
  try {
    const unitId = await getUnitId();
    const { data, error } = await sb.rpc('device_known', {
      p_unit_id: unitId, p_device_code: deviceCode, p_app_type: APP_TYPE
    });
    return error ? null : data === true;
  } catch (_) {
    return null;
  }
}


// Placeholder anon key => JWT gagal auth => semua query reject RLS.
function isPlaceholderKey(k) {
  if (!k) return true;
  const s = String(k);
  return s.includes('***') || s.includes('...') || /^PASTE/i.test(s) || /^xxxx/i.test(s) || !s.includes('.');
}

function getSupabaseClient() {
  if (!window.supabase) return null;
  const url = window.KASIRSOLO_SUPABASE_URL;
  const anon = window.KASIRSOLO_SUPABASE_ANON_KEY;
  if (!url || isPlaceholderKey(anon)) return null;
  if (!window._ksrSupabaseClient) {
    window._ksrSupabaseClient = window.supabase.createClient(url, anon, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
  }
  return window._ksrSupabaseClient;
}

/** Export client supabase anon (dipakai modul lain seperti app-link). */
export { getSupabaseClient };

/**
 * Fetch product salt from Supabase products table.
 * Returns { salt, version } or null if failed.
 * Uses local fallback if fetch fails.
 */
export async function fetchProductSalt() {
  // Return cached if available
  if (_productSaltCache) return _productSaltCache;

  const sb = getSupabaseClient();
  if (!sb || !navigator.onLine) {
    return getLocalFallbackSalt();
  }

  try {
    // 2026-08-30: kolom asli tabel products = `kode_produk` & `salt` — filter
    // lama (`prefix`/`salt_hmac`/`salt_version`) selalu 400 sehingga fetch ini
    // diam-diam memakai salt fallback lokal selama ini (nilainya identik dengan
    // cloud, makanya validasi serial tak pernah bermasalah).
    const { data, error } = await sb
      .from('products')
      .select('salt')
      .eq('kode_produk', PRODUCT_PREFIX)
      .eq('app_type', APP_TYPE)
      .maybeSingle();

    if (error) {
      console.warn('[LICENSE] Failed to fetch product salt:', error.message);
      return getLocalFallbackSalt();
    }

    if (data && data.salt) {
      const result = { salt: data.salt, version: 2 };
      _productSaltCache = result;
      console.log('[LICENSE] Product salt fetched from Supabase:', result);
      return result;
    }

    console.warn('[LICENSE] No salt found in products table for', PRODUCT_PREFIX);
    return getLocalFallbackSalt();
  } catch (e) {
    console.warn('[LICENSE] Error fetching product salt:', e?.message || e);
    return getLocalFallbackSalt();
  }
}

function getLocalFallbackSalt() {
  // Local fallback for v2 (matches current buildProductSalt in license.logic.js)
  const fallback = { salt: 'KASIRSOLO-LAUNDRY-HMAC-V2', version: 2 };
  _productSaltCache = fallback;
  console.log('[LICENSE] Using local fallback salt:', fallback);
  return fallback;
}

// ===== Kuota transaksi global (products.tx_quota) =====
// Angka default tier gratis, diatur admin lewat kartu produk. Di-cache di
// memori + settings.trialConfig supaya app tetap tahu kuotanya saat offline.
// Kolom kosong/tidak ada → null (app memakai DEFAULT_TX_QUOTA).
let _txQuotaCache = null;
export async function fetchTxQuotaConfig() {
  if (_txQuotaCache != null) return _txQuotaCache;
  const sb = getSupabaseClient();
  if (!sb || !navigator.onLine) return null;
  try {
    const { data, error } = await sb
      .from('products')
      .select('tx_quota')
      .eq('kode_produk', PRODUCT_PREFIX)
      .eq('app_type', APP_TYPE)
      .maybeSingle();
    if (error || !data) return null;
    const q = Number(data.tx_quota);
    if (Number.isFinite(q) && q > 0) {
      _txQuotaCache = Math.floor(q);
      await setSetting('trialConfig', { txQuota: _txQuotaCache });
      return _txQuotaCache;
    }
    return null;
  } catch (e) {
    console.warn('fetchTxQuotaConfig:', e?.message || e);
    return null;
  }
}

/**
 * Clear salt cache (e.g., after manual rotation or for testing)
 */
export function clearProductSaltCache() {
  _productSaltCache = null;
}

/**
 * RE-ANCHOR unit_id (port rosok 2026-09-04). Pergantian fingerprint V3→V4
 * (sinyal `platform` dibuang) menggeser deviceCode → unit_id kanonik ikut
 * bergeser. Instalasi era V3 menyimpan 'K5-'+kodeV3 sementara browser baru
 * menghitung 'K5-'+kodeV4 → satu perangkat fisik dua baris cloud (lisensi
 * tidak ikut pindah, profil fragmentasi, kuota dobel-spend). Konvergensikan
 * ke kanonik — SEKALI, idempoten, dan HANYA untuk perangkat tanpa serial
 * aktif (aturan kaki5: unit terikat serial hanya boleh pindah via
 * device_assign di server).
 *   • Kanonik kosong     → PATCH unit_id+device_code baris sendiri ke kanonik
 *     (claim sesi lama membuat RLS mengizinkan), simpan unitId + claim baru.
 *   • Kanonik sudah ada, profil kosong/cocok → ADOPSI: unitId lokal dipindah
 *     ke kanonik (baris lama ditinggal; pembersihannya keputusan admin).
 *   • Kanonik sudah ada, profil tidak cocok → TOLAK; unit lama DIPERTAHANKAN
 *     dan hasil percobaan DIBLOKIR di settings supaya tidak diulang tiap boot.
 *   • Offline/gagal      → diam; dicoba lagi boot berikutnya.
 *
 * Dua keputusan desain (audit konsol beta 2026-09-04):
 *  1) BACA dulu, tulis kemudian. Respons 4xx dicetak DevTools oleh lapisan
 *     jaringan browser dan tidak bisa dibungkam dari kode — jadi jalur lama
 *     "PATCH lalu menangkan duplicate key" selalu meninggalkan garis merah
 *     tiap boot. Satu SELECT membuat kondisi itu terbaca tanpa menulis.
 *  2) Hasil "profil tidak cocok" disimpan (unitReanchorBlocked) beserta sidik
 *     profil lokal. Selama profil tidak diubah, percobaan tidak diulang —
 *     aplikasi berhenti bicara ke endpoint yang pasti menolak. Sidik berubah
 *     (user menyelaraskan Nama Usaha / No. WA) → blokir gugur, konvergensi
 *     jalan sendiri. Pengaturan → Cek Data Online memaksa ulang (force).
 *
 * CATATAN PESAN: dulu kondisi blokir dilabeli "profil asing". Itu menyesatkan
 * — guard hanya membuktikan profil TIDAK IDENTIK, bukan pemiliknya orang lain.
 * Dua instalasi browser di satu PC (profil awal diketik ulang dengan typo)
 * kena label yang sama. Pesan kini menyebut field yang beda.
 */
const REANCHOR_BLOCK_KEY = 'unitReanchorBlocked';

// Field profil lokal yang dipakai guard cloudProfileMatchesLocal — jangan
// menambah field lain ke sini, nanti sidiknya tidak mencerminkan keputusan
// adopsi (blokir bisa bertahan padahal guard sudah akan bilang "cocok").
async function localProfileFields() {
  const norm = async (k) => { try { return String(await getSetting(k, '') || '').trim().toLowerCase(); } catch (_) { return ''; } };
  const usaha = await norm('namaUsaha') || await norm('namaWarung');
  const wa = await norm('noWhatsapp');
  return { usaha, wa, sig: usaha + '|' + wa };
}

function profileDiff(cloud, local) {
  const cloudUsaha = String(cloud && cloud.nama_usaha || '').trim().toLowerCase();
  const cloudWa = String(cloud && cloud.no_whatsapp || '').trim().toLowerCase();
  const diff = [];
  if (cloudUsaha !== local.usaha) diff.push('nama usaha');
  if (cloudWa !== local.wa) diff.push('no. WhatsApp');
  return diff;
}

/** Status blokir re-anchor terakhir (null bila tidak ada) — untuk diagnostik. */
export async function getReanchorBlock() {
  try { return await getSetting(REANCHOR_BLOCK_KEY, null) || null; } catch (_) { return null; }
}

/** Paksa konvergensi dicoba lagi pada boot berikutnya. */
export async function clearReanchorBlock() {
  try { await setSetting(REANCHOR_BLOCK_KEY, null); return true; } catch (_) { return false; }
}

export async function reanchorUnitId({ force = false } = {}) {
  const sb = getSupabaseClient();
  if (!sb || !navigator.onLine) return { ok: false, reason: 'offline' };
  let unitId = null, lic = null, identity = null;
  try {
    unitId = await getUnitId();
    lic = await getLicense();
    // getDeviceIdentity() — BUKAN baca mentah settings: ini menjalankan
    // konvergensi legacy sekali (kode pra-V5 → kandidat V5) SEBELUM kanonik
    // dihitung. Kalau baca mentah, kanonik memakai kode lama yang belum
    // dimigrasi dan re-anchor diam-diam jadi no-op ('already').
    identity = await getDeviceIdentity();
  } catch (_) { return { ok: false, reason: 'storage' }; }
  if (!identity || !identity.deviceCode) return { ok: false, reason: 'no-identity' };
  const canonical = 'KSL-' + identity.deviceCode;
  if (unitId === canonical) { await setSetting(REANCHOR_BLOCK_KEY, null); return { ok: true, reason: 'already' }; }
  if (lic && lic.status === 'active' && lic.serial) return { ok: false, reason: 'serial-bound' };
  // Pagar anti-osilasi (2026-09-06, kasus satu perangkat dua deviceCode):
  // begitu perangkat pernah konvergen ke kanonik X, jangan konvergen lagi ke
  // kanonik Y yang berbeda — dua kanonik bergantian berarti sinyal fingerprint
  // geser bolak-balik dan migrasi hanya memindah-mindahkan baris. Konvergensi
  // ke target baru hanya lewat force (Pengaturan → Cek Data Online).
  const lastAnchor = await getSetting('unitReanchor', null);
  if (lastAnchor && lastAnchor.to && lastAnchor.to !== canonical && !force) {
    return { ok: false, reason: 'oscillation-guard' };
  }
  const local = await localProfileFields();
  if (!force) {
    const blk = await getSetting(REANCHOR_BLOCK_KEY, null);
    if (blk && blk.from === unitId && blk.to === canonical && blk.sig === local.sig) {
      return { ok: false, reason: blk.reason || 'profile-mismatch', blocked: true, memo: blk };
    }
  }
  const _auth = await ensureAuthSession(sb, unitId); // sesi akun (utama) / anon fallback
  const sbc = (_auth && _auth.sb) || sb;
  const viaAkun = !!(_auth && _auth.via === 'akun');
  // (1) Baca dulu — claim dipindah sebentar ke kanonik supaya RLS mengizinkan.
  // (Audit identitas 2026-10-01: updateUser TIDAK me-refresh access token —
  // klaim di JWT tetap lama sampai refreshSession, sehingga SELECT di bawah
  // dievaluasi dgn klaim basi dan baris kanonik milik sesi lain tak terlihat
  // → adopsi gagal & salah tercatat 'collision-race'.)
  let existing = null;
  try {
    if (!viaAkun) await sbc.auth.updateUser({ data: { unit_id: canonical } });
    try { if (!viaAkun) await sbc.auth.refreshSession(); } catch (_) { /* refresh gagal → lanjut dgn klaim lama */ }
    const { data } = await sbc.from('clients')
      .select('unit_id, nama_usaha, no_whatsapp')
      .eq('unit_id', canonical).eq('app_type', APP_TYPE).maybeSingle();
    existing = data || null;
  } catch (_) { existing = null; }
  if (existing) {
    let adopt = false;
    try { adopt = await cloudProfileMatchesLocal(existing); } catch (_) { adopt = false; }
    if (adopt) {
      await setSetting('unitId', canonical);
      await setSetting('unitReanchor', { from: unitId, to: canonical, at: new Date().toISOString(), adopted: true });
      await setSetting(REANCHOR_BLOCK_KEY, null);
      // Baris kanonik KOSONG profilnya (perangkat baru / lahir dari pemulihan
      // hapus-baris) → seed SEKALI dengan profil lokal via push force: kalau
      // tidak, pull cloud-truth berikutnya menimpa profil lokal dengan KOSONG
      // (aturan C2v2) dan Profil usaha "hilang" di browser pengadopsi.
      if (!String(existing.nama_usaha || '').trim() && !String(existing.no_whatsapp || '').trim()) {
        try {
          const { ensureSynced } = await import('./sync.js');
          await ensureSynced({ force: true, silent: true });
        } catch (_) { /* seed gagal — bisa diulang dari Pengaturan → Cek Data Online */ }
      }
      console.log('[REANCHOR] baris kanonik cocok — unit_id diadopsi:', canonical);
      return { ok: true, reason: 'adopted' };
    }
    try { if (!viaAkun) await sbc.auth.updateUser({ data: { unit_id: unitId } }); } catch (_) {}
    const diff = profileDiff(existing, local);
    const memo = { from: unitId, to: canonical, at: new Date().toISOString(), sig: local.sig, reason: 'profile-mismatch', diff };
    await setSetting(REANCHOR_BLOCK_KEY, memo);
    console.warn('[REANCHOR] ' + canonical + ' sudah dipakai baris dengan profil TIDAK SAMA (beda: '
      + (diff.join(', ') || 'tidak terdeteksi') + ') — unit lama DIPERTAHANKAN. Selaraskan Nama Usaha / No. WA lalu jalankan Pengaturan → Diagnosa.');
    return { ok: false, reason: 'profile-mismatch', blocked: true, memo };
  }
  // Bacaan di atas mengubah claim → kembalikan ke unit lama sebelum PATCH,
  // supaya RLS tetap mengizinkan tulis baris milik sesi ini.
  try { if (!viaAkun) await sbc.auth.updateUser({ data: { unit_id: unitId } }); } catch (_) {}
  // (2) Kanonik kosong → migrasi baris sendiri.
  const { data: migRows, error: migErr } = await sbc.from('clients')
    .update({ unit_id: canonical, device_code: identity.deviceCode })
    .eq('unit_id', unitId).eq('app_type', APP_TYPE)
    .select('unit_id');
  if (!migErr && (!Array.isArray(migRows) || migRows.length === 0)) {
    // Update 0 baris = gagal (RLS/baris tidak ada), bukan sukses diam-diam.
    console.warn('[REANCHOR] update 0 baris — unit lama DIPERTAHANKAN.');
    return { ok: false, reason: 'write-0-rows' };
  }
  if (!migErr) {
    await setSetting('unitId', canonical);
    await setSetting('unitReanchor', { from: unitId, to: canonical, at: new Date().toISOString() });
    try { if (!viaAkun) await sbc.auth.updateUser({ data: { unit_id: canonical } }); } catch (_) {}
    await setSetting(REANCHOR_BLOCK_KEY, null);
    console.log('[REANCHOR] unit_id V3→kanonik:', canonical);
    return { ok: true, reason: 'migrated' };
  }
  if (String(migErr.code || '') === '23505' || /duplicate key/i.test(String(migErr.message || ''))) {
    // Balapan dengan browser lain antara baca & tulis. Sama-sama blokir, tapi
    // alasannya berbeda — jangan ditulis sebagai "profil tidak cocok".
    try { if (!viaAkun) await sbc.auth.updateUser({ data: { unit_id: unitId } }); } catch (_) {}
    const memo = { from: unitId, to: canonical, at: new Date().toISOString(), sig: local.sig, reason: 'collision-race', diff: [] };
    await setSetting(REANCHOR_BLOCK_KEY, memo);
    console.warn('[REANCHOR] ' + canonical + ' baru saja diklaim browser lain — unit lama DIPERTAHANKAN; coba lagi dari Pengaturan → Diagnosa.');
    return { ok: false, reason: 'collision-race', blocked: true, memo };
  }
  console.warn('[REANCHOR] gagal:', migErr.message || migErr);
  return { ok: false, reason: 'write', error: migErr.message };
}

/** Sync local license state to Supabase and apply only authoritative results. */
export async function syncLicenseStatus() {
  // Rate limit: 30 calls per minute
  if (!rateLimiters.syncLicense('sync-license-status')) {
    return { ok: false, reason: 'rate-limited' };
  }

  // Fase B1 (defense-in-depth): lisensi berbasis AKUN dikelola RPC
  // `app_my_license`. Jalur legacy di bawah membaca tabel `clients` by unit_id;
  // kalau dibiarkan jalan, baris clients yang ABSEN akan dianggap "not-found"
  // dan markLicenseRevoked('not-found') MENCABUT lisensi akun yang sah.
  // runLicenseSync() sudah memilih jalur akun lebih dulu — pagar ini menjaga
  // pemanggil lain yang memanggil syncLicenseStatus() langsung.
  const sesiAkun = await adaSesiAkun();
  if (sesiAkun === 'ya') return { ok: true, reason: 'account-managed' };
  if (sesiAkun === 'error') return { ok: false, reason: 'session-error' };

  const sb = getSupabaseClient();
  if (!sb || !navigator.onLine) return { ok: false, reason: 'network' };
  const unitId = await getUnitId();
  const deviceCode = await getDeviceCode();
  let result = await readLicenseRow(sb, unitId);
  if (result.kind === 'not-found') {
    const known = await isKnownDevice(sb, deviceCode);
    const local = await getLicense();
    // A missing row is authoritative only for a device already known locally
    // or confirmed by the claim RPC; a first-ever device must not be revoked.
    if (known === true || local.status === 'active' || local.status === 'revoked') {
      // "Tidak terlihat oleh RLS" ≠ "terhapus". Coba lihat sebagai session
      // bermetadata unit_id dulu (baris user_id NULL / session lain); revoke
      // HANYA kalau setelah itu barisnya memang tidak ada.
      const recheck = await recheckRowWithSession(sb);
      if (recheck === 'found') {
        result = await readLicenseRow(sb, unitId);
      } else if (recheck === 'missing') {
        await markLicenseRevoked('not-found');
        return { ok: false, reason: 'not-found', revoked: true };
      } else {
        // recheck error (network dsb.) — JANGAN revoke dari ketidakpastian.
        return { ok: false, reason: 'network' };
      }
    } else {
      return { ok: false, reason: 'not-found' };
    }
  }
  if (result.kind !== 'ok') return { ok: false, reason: 'network' };

  const cloud = result.data;
  // Jatah OFFLINE (2026-09-20): bicarakan sukses dengan server = check-in — 
  // lastOnlineAt segar → budget offline otomatis ter-barsen (persis alur)
  // untuk device yang benar-benar online.
  try { await quotaMarkOnline(getSetting, setSetting, hmacSignature, deviceCode, Date.now()); } catch (_) { /* non-kritikel */ }

  // ===== Reconcile kuota transaksi (cloud = sumber kebenaran) =====
  // (1) angka kuota global dari products.tx_quota → cache lokal (offline);
  // (2) penghitung: adopsi cloud bila lebih besar (hapus data / ganti browser
  //     tidak menurunkan counter), push lokal bila lebih besar (pemakaian
  //     offline yang belum terkirim); tx_adjust milik admin → selalu ikut cloud.
  await fetchTxQuotaConfig();
  try {
    const local = await getLicense();
    if (local.status) { // semua status: penghitung tidak reset oleh siklus lisensi
      const month = currentTxMonth();
      const cloudMonth = cloud.tx_month || null;
      const cloudUsed = Number(cloud.tx_used) || 0;
      const cloudAdjust = Number(cloud.tx_adjust) || 0;
      const cloudT = cloud.tx_updated_at ? new Date(cloud.tx_updated_at).getTime() : 0;
      let myPushT = 0;
      try { myPushT = Number(await getSetting('txLastPushAt', 0)) || 0; } catch (_) { /* storage gagal */ }
      // Tulisan cloud yang lebih baru dari push terakhir KITA = berasal dari
      // control/instance lain (jam perangkat beda → toleransi 5 detik).
      const cloudNewer = cloudT > myPushT + 5000;
      const adminReset = !cloudMonth && cloudNewer; // admin reset pakai (tx_month null)
      let lic = local;
      if ((Number(lic.txAdjust) || 0) !== cloudAdjust) lic = { ...lic, txAdjust: cloudAdjust };
      if (adminReset) {
        // Reset oleh admin → kuota segar bulan berjalan; hitungan lokal diabaikan.
        lic = { ...lic, txMonth: month, txUsed: 0 };
      } else if (cloudMonth && cloudMonth > (lic.txMonth || '')) {
        // Rollover tercatat di cloud / jam lokal mundur → ikut cloud.
        lic = { ...lic, txMonth: cloudMonth, txUsed: cloudUsed };
      } else if (cloudMonth === lic.txMonth && cloudUsed > (Number(lic.txUsed) || 0)) {
        // Hapus data / ganti browser tidak boleh menurunkan penghitung.
        lic = { ...lic, txUsed: cloudUsed };
      }
      if (lic !== local) await saveLicense(lic);
      const effUsed = lic.txMonth === month ? (Number(lic.txUsed) || 0) : 0;
      // Push lokal → cloud: rollover bulan, atau pemakaian offline bulan
      // berjalan yang belum terkirim (tidak pernah menimpa tulisan admin).
      if ((cloudMonth === month && cloudUsed < effUsed) || (cloudMonth !== month && (effUsed > 0 || !adminReset))) {
        const { data: txRows, error: txErr } = await sb.from('clients')
          .update({ tx_month: month, tx_used: effUsed, tx_updated_at: new Date().toISOString() })
          .eq('unit_id', unitId)
          .select('unit_id');
        if (!txErr && Array.isArray(txRows) && txRows.length > 0) await setSetting('txLastPushAt', Date.now());
        else console.warn('sync tx_used gagal:', txErr ? (txErr.message || txErr) : 'update 0 baris');
      }
    }
  } catch (e) {
    console.warn('reconcile kuota gagal:', e?.message || e);
  }

  const status = statusLisensiCloud(cloud); // penulis pending: `status`, pembaca lama: `license_status`
  if (status === 'batal' || status === 'nonaktif' || status === 'revoked') {
    await markLicenseRevoked('admin'); // turun ke kuota gratis, bukan kunci penuh
    _toastOnce('dicabut', 'ℹ️ Lisensi dicabut server — kamu kembali ke kuota gratis. Data lama tetap bisa dibuka.', 'warning', 6000);
    return { ok: false, reason: 'revoked', revoked: true };
  }
  if (status === 'menunggu_verifikasi') {
    // Pending verifikasi tidak mengaktifkan dan tidak menurunkan lisensi
    // yang sudah sah; cukup laporkan ke pemanggil/UI.
    await setSetting(LICENSE_SYNC_KEY, { lastSuccessfulSync: new Date().toISOString() });
    return { ok: true, reason: 'menunggu_verifikasi', cloud };
  }
  // 'belum' (atau kosong) = cloud TIDAK mencatat lisensi terjual untuk unit
  // ini. Cloud adalah sumber kebenaran: lokal yang masih 'active' adalah cache
  // basi (mis. baris cloud di-reset admin — insiden chip zombie v101,
  // 2026-08-29) dan WAJIB diturunkan ke tier gratis kuota transaksi agar
  // chip/gate kembali jujur. Bukan revoke — 'belum' artinya kembali ke tier
  // gratis, bukan hukuman.
  if (status === 'belum' || status === '') {
    const local = await getLicense();
    if (local.status === 'active') {
      await saveLicense(turunKeGratis(local, {
        month: currentTxMonth(), reason: 'cloud-belum',
        deviceCode: local.deviceCode || (await getDeviceCode()),
        txAdjust: Number(cloud.tx_adjust) || 0
      }));
      await refreshSettingsUI();
      _toastOnce('downgrade', 'ℹ️ Lisensi kembali ke tier gratis oleh server — hubungi admin bila keliru 💬', 'warning', 6000);
    }
  }
  // Pemulihan revoke palsu (H3): revoke bertanda 'not-found' yang ternyata
  // barisnya ADA dan tidak dicabut admin → hapus state revoked lokal supaya
  // perangkat bisa trial/aktivasi normal. Revoke admin asli tidak tersentuh
  // (mereka tertangani cabang status batal/nonaktif di atas).
  {
    const local = await getLicense();
    if (local.status === 'revoked' && local.revokedReason === 'not-found') {
      const { clearLocalLicense } = await import('./license.logic.js');
      await clearLocalLicense();
    }
  }
  if (status === 'aktif') {
    // Baris clients DARI SERVER adalah konfirmasi server (bukan serial
    // ketikan klien). persistCloudLicense memvalidasi tanggal/paket:
    // kosong/rusak tanpa 'seumur_hidup' eksplisit = turun ke kuota gratis.
    const { persistCloudLicense } = await import('./license.logic.js');
    const persisted = await persistCloudLicense(cloud);
    if (!persisted.valid) {
      console.warn('[LICENSE] lisensi cloud tidak diaktifkan:', persisted.message || persisted.reason);
      _toastOnce('lisensi-cloud-tidak-sah', '⚠️ ' + (persisted.message || 'Lisensi cloud belum bisa diaktifkan — kamu tetap di kuota gratis.'), 'warning', 7000);
    } else {
      await pullCloudProfileTo(cloud);
      await refreshSettingsUI();
    }
  }
  // Normalisasi deviceCode record lisensi (2026-09-06): kode tercemat saat
  // aktivasi bisa basi setelah konvergensi identitas legacy (kasus Chrome —
  // lisensi terlanjur aktif sebelum kodenya konvergen). Samakan dengan kode
  // perangkat aktif supaya record & diagnostik tidak menyesatkan.
  try {
    const licNow = await getLicense();
    const curDc = await getDeviceCode();
    if (licNow && licNow.status && licNow.deviceCode && licNow.deviceCode !== curDc) {
      await saveLicense({ ...licNow, deviceCode: curDc });
    }
  } catch (_) { /* normalisasi gagal — tampilan tetap benar via getLicenseStatus */ }
  await setSetting(LICENSE_SYNC_KEY, { lastSuccessfulSync: new Date().toISOString() });
  await bumpClockAnchor(); // T13: sync sukses = bukti app hidup di momen ini
  return { ok: true, cloud };
}

/**
 * Pastikan ada session anonim yang membawa claim unit_id di metadata, lalu
 * baca ulang baris clients. Return 'found' | 'missing' | 'error'.
 *
 * Latar (H3, kejadian nyata 2026-08-17): baris clients dengan user_id NULL /
 * milik session lain TIDAK terlihat oleh select RLS tanpa session bermetadata.
 * syncLicenseStatus dulu menyamakan "tidak terlihat" dengan "terhapus" lalu
 * me-revoke perangkat yang barinya sebenarnya ada — termasuk install baru.
 * Policy "clients hybrid" punya cabang kedua: jwt.user_metadata.unit_id =
 * unit_id, jadi setelah session dibuat dengan metadata yang benar, baris
 * harusnya terbaca. Kalau SETELAH itu masih hilang, baru boleh revoke.
 */
async function recheckRowWithSession(sb) {
  try {
    const unitId = await getUnitId();
    const auth = await ensureAuthSession(sb, unitId);
    if (!auth || !auth.ok || !auth.sb) return 'error';
    const sbc = auth.sb;
    if (auth.via === 'akun') {
      // Baris lama milik sesi lain tidak terlihat policy uid: klaim
      // perangkat dulu (men-SET user_id = akun ini), baru baca ulang.
      try {
        const deviceCode = await getDeviceCode();
        await sbc.rpc('device_known', { p_unit_id: unitId, p_device_code: deviceCode, p_app_type: APP_TYPE });
      } catch (_) { /* klaim gagal → bacaan di bawah yang menentukan */ }
    }
    const re = await readLicenseRow(sbc, unitId);
    if (re.kind === 'ok') return 'found';
    if (re.kind === 'not-found') return 'missing';
    return 'error';
  } catch (_) {
    return 'error';
  }
}

/**
 * Baca profil klien lokal (sumber UI settings) untuk dicocokkan ke cloud.
 * @returns {{nama_usaha:string, nama_pemilik:string, no_whatsapp:string}}
 */
async function readLocalProfile() {
  const { getSetting } = await import('./db.js');
  let nama_usaha = await getSetting('namaUsaha', '');
  // Perangkat lama masih memakai kunci 'namaWarung'.
  if (!nama_usaha) nama_usaha = await getSetting('namaWarung', '');
  const [nama_pemilik, no_whatsapp] = await Promise.all([
    getSetting('namaPemilik', ''),
    getSetting('noWhatsapp', '')
  ]);
  return { nama_usaha, nama_pemilik, no_whatsapp };
}

/**
 * Verifikasi & assign serial (Opsi 3: 1 serial = 1 unit_id = 1 profil).
 *
 * Ketika user memasukkan sebuah serial di perangkat tertentu, alur ini
 * memintakan ke RPC `device_assign`:
 *   - profil lokal COCOK dengan cloud (nama usaha / no WA) → unit_id
 *     perangkat ini di-reassign ke baris milik serial tsb (perangkat jadi
 *     pemilik), lalu serial dipakai.
 *   - profil TIDAK cocok  → RPC menolak ('profile-mismatch'), aplikasi tidak
 *     boleh mengaktifkan — lock layar + hubungi admin.
 *   - serial tidak ada    → 'serial-not-found'.
 *
 * @param {string} serial Serial yang dimasukkan user.
 * @param {string} unitId unit_id perangkat (baru / kandidat).
 * @returns {Promise<{ok:boolean, reason?:string, message?:string}>}
 */
export async function verifyAndAssignSerial(serial, unitId) {
  // Ada sesi akun → lisensi akun yang menang; serial perangkat lama tidak
  // boleh menghidupkan/mengunci apa pun.
  if ((await adaSesiAkun()) !== 'tidak') return { ok: false, reason: 'account-managed' };
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, reason: 'network' };
  try {
    const profile = await readLocalProfile();
    const deviceCode = await getDeviceCode();
    const installId = await getInstallId();
    const { data, error } = await sb.rpc('device_assign', {
      p_serial: serial,
      p_profile: profile,
      p_new_unit_id: unitId,
      p_new_device_code: deviceCode,
      p_new_install_id: installId,
      p_app_type: APP_TYPE
    });
    if (error) {
      console.warn('[ASSIGN] device_assign RPC error:', error?.message || error);
      throw error;
    }
    const res = data || {};
    if (!res.ok) {
      console.warn('[ASSIGN] ditolak:', res.reason);
      return { ok: false, reason: res.reason || 'rejected' };
    }
    return { ok: true, reason: res.reason || 'assigned' };
  } catch (e) {
    console.warn('[ASSIGN] gagal panggil device_assign:', e?.message || e);
    return { ok: false, reason: 'network' };
  }
}

// Lazy-export UI refresh (NO DOM in this module, but we need it post-pull)
async function refreshSettingsUI() {
  try {
    const { loadSettings } = await import('./settings.js');
    if (typeof loadSettings === 'function') await loadSettings();
  } catch (e) {
    console.warn('[C2] settings UI refresh skipped:', e?.message || e);
  }
}

/**
 * Cek apakah perangkat FISIK sudah pernah terdaftar di cloud (tabel `clients`).
 * Basis: unit_id = 'KSL-' + deviceCode (deterministik per hardware), jadi sama
 * walau ganti browser/re-install → onboarding cukup sekali per perangkat.
 *
 * Memanggil RPC `device_known` (SECURITY DEFINER, lihat
 * supabase/migration-device-claim.sql) yang:
 *   - return true  → perangkat dikenal; baris `clients` di-claim ke anon ini
 *                    (user_id = auth.uid()), sehingga RLS select/update lokal
 *                    bekerja & lisensi cloud bisa di-unlock lintas browser.
 *   - return false → perangkat baru (belum ada baris).
 *   - null         → gagal/offline (tidak bisa dipastikan).
 */
export async function isDeviceKnownOnCloud() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  try {
    const unit_id = await getUnitId();
    const auth = await ensureAuthSession(sb, unit_id);
    if (!auth || !auth.ok || !auth.sb) return null;
    const device_code = await getDeviceCode();
    const { data, error } = await auth.sb.rpc('device_known', {
      p_unit_id: unit_id,
      p_device_code: device_code,
      p_app_type: APP_TYPE
    });
    if (error) throw error;
    return data === true;
  } catch (e) {
    console.warn('isDeviceKnownOnCloud:', e?.message || e);
    return null;
  }
}

/**
 * Ambil nilai sebuah key dari tabel `settings` (key/value, lihat
 * migration-license-qris.sql). Nilai tersimpan sebagai jsonb; dikembalikan
 * sebagai objek/string hasil parse. Return null bila gagal/offline.
 * Dipakai utk hal-hal global seperti `app_links` (link per aplikasi klien).
 */
export async function fetchSetting(key) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from('settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    if (error || !data) return null;
    const v = data.value;
    if (typeof v === 'string') {
      try { return JSON.parse(v); } catch { return v; }
    }
    return v || null;
  } catch (e) {
    console.warn('fetchSetting:', e?.message || e);
    return null;
  }
}

/**
 * Cek status lisensi langsung ke Supabase (tabel `clients`), keyed by unit_id.
 * Mengembalikan { license_status, license_serial, license_expires_at,
 * tx_used/tx_month/tx_adjust } bila baris ditemukan, atau null bila gagal /
 * tidak ada. Field tx_* dipakai reconcile kuota transaksi oleh syncLicenseStatus.
 */
export async function fetchLicenseStatusFromCloud() {
  // Jalur perangkat lama hanya tanpa sesi akun — dengan sesi akun,
  // app_my_license satu-satunya sumber kebenaran.
  if ((await adaSesiAkun()) !== 'tidak') return null;
  const sb = getSupabaseClient();
  if (!sb) return null;
  const unitId = await getUnitId();
  const result = await readLicenseRow(sb, unitId);
  if (result.kind === 'ok') return result.data;
  if (result.kind === 'not-found') return null;
  console.warn('fetchLicenseStatusFromCloud:', result.error?.message || result.error || result.kind);
  return null;
}

// ============================================================================
// FASE B1 — LISENSI BERBASIS AKUN (bukan perangkat)
// ============================================================================
// Sumber kebenaran saat ada sesi Akun Kasol = `licenses.global_identity_id`
// lewat RPC `app_my_license`. Perangkat ini cuma didaftarkan ke
// `license_devices` — jumlah perangkat TIDAK dibatasi (aturan pemilik
// 2026-12-05, §4e ACCOUNT-KASOL.md): respons `max_devices: null` diabaikan
// sebagai batas; yang dibatasi = jumlah PENGGUNA (products.max_users).
// Jalur lama (clients/unit_id) tetap dipakai bila TIDAK ada sesi akun, supaya
// instalasi lama tidak mati mendadak.
//
// Diadaptasi dari kaki5/js/license.sync.js (v1.0.150): APP_TYPE 'laundry',
// label perangkat 'Laundry'. Kode `device_limit` SENGAJA tidak ada di daftar
// penolakan otoritatif — server tidak pernah lagi mengembalikannya.

async function simpanLisensiAkun(d, deviceCode) {
  const nilai = nilaiLisensiServer({
    packageKey: d.package_key || null,
    expiresAt: d.license_expires_at || null
  });
  if (!nilai.valid) return { ok: false, reason: nilai.reason };
  const local = await getLicense();
  const serial = String(d.license_serial || local.serial || '').trim().toUpperCase();
  const expiryLabel = nilai.lifetime
    ? 'Seumur Hidup'
    : new Date(nilai.expiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const c = penghitungKuotaBulan(local, currentTxMonth());
  await saveLicense({
    status: 'active',
    startedAt: local.startedAt || new Date().toISOString(),
    serial,
    deviceCode: local.deviceCode || deviceCode,
    packageKey: String(d.package_key || (nilai.lifetime ? 'seumur_hidup' : 'tahunan')).toLowerCase(),
    lifetime: nilai.lifetime,
    expiresAt: nilai.expiresAt,
    expiryLabel,
    source: 'account',
    serverConfirmedAt: new Date().toISOString(),
    akunLicenseId: d.license_id,
    akunMaxDevices: d.max_devices,
    akunActiveDevices: d.active_devices,
    akunRole: d.role,
    akunGid: d.gid,
    akunDeviceReason: d.code,
    ...c
  });
  return { ok: true };
}

/**
 * Lepas lisensi akun (logout / lisensi akun tidak berlaku) → kembali ke tier
 * gratis berbasis perangkat. BUKAN `markLicenseRevoked()`: itu mengunci app
 * penuh, padahal lisensi akun yang habis semestinya cuma turun ke kuota gratis
 * (pola yang sama dengan cabang 'cloud-belum' di syncLicenseStatus).
 */
export async function lepasLisensiAkun(reason = 'akun-logout') {
  // Lisensi akun dari server MENANG atas state perangkat/serial lama:
  // penolakan otoritatif akun menurunkan state aktif APA PUN sumbernya
  // (termasuk serial lama) ke kuota gratis, penghitung bulan dipertahankan.
  const local = await getLicense();
  if (!local || !local.status) return false;
  if (local.status === 'trial') {
    if (local.downgradedReason === reason) return false;
    await saveLicense({ ...local, downgradedReason: reason, downgradedAt: new Date().toISOString() });
    return true;
  }
  await saveLicense(turunKeGratis(local, {
    month: currentTxMonth(), reason,
    deviceCode: local.deviceCode || (await getDeviceCode())
  }));
  return true;
}

/** Kode respons server yang BERSIFAT otoritatif (bukan gangguan jaringan). */
const AKUN_LISENSI_TIDAK_VALID = new Set([
  'not_signed_in', 'identity_missing', 'identity_suspended', 'no_access',
  'no_license', 'license_revoked', 'license_expired',
  'license_ambiguous'
]);

/**
 * Pesan ramah untuk kode penolakan yang sering terjadi di APLIKASI.
 * Pesan default dari server ("Minta pemilik menambahkanmu sebagai pegawai")
 * SALAH untuk akun baru yang daftar sendiri — belum ada pemiliknya.
 */
const PESAN_AKUN_RAMAH = {
  no_access: 'Akun ini belum punya lisensi di aplikasi ini. Mulai dari paket gratis — beli lisensi kapan siap.',
  no_license: 'Belum ada lisensi aktif untuk akun ini. Beli lisensi dulu supaya lisensi ikut tersinkron.',
  license_ambiguous: 'Lisensi akun ini ambigu (ada beberapa pemilik di toko yang sama) — minta admin merapikan.',
  not_signed_in: 'Sesi akun habis. Silakan masuk lagi.',
};

/**
 * Ambil status + daftarkan perangkat ini pada LISENSI MILIK AKUN.
 *
 * Return selalu objek:
 *   { handled:false }  → tidak ada sesi akun; PEMANGGIL WAJIB pakai jalur
 *                        legacy `syncLicenseStatus()` (mode perangkat/offline).
 *   { handled:true, ok:true,  data } → lisensi akun aktif & tersimpan lokal.
 *   { handled:true, ok:false, code, message } → server menolak; state lokal
 *                        sudah diturunkan ke tier gratis bila otoritatif.
 *
 * Tidak pernah throw: kegagalan jaringan/storage dikembalikan sebagai hasil,
 * supaya boot laundry tidak pernah terhenti (prinsip offline-first).
 */
export async function syncAkunLicense() {
  const sb = akunKlien();
  if (!sb || !navigator.onLine) return { handled: false, reason: 'no-client' };

  let sess = null;
  try { const { data } = await sb.auth.getSession(); sess = data?.session || null; }
  catch (_) { return { handled: false, reason: 'session-error' }; }
  if (!sess) return { handled: false, reason: 'no-session' };

  const deviceCode = await getDeviceCode();
  if (!deviceCode) {
    return { handled: true, ok: false, code: 'missing-device', message: 'Kode perangkat tidak tersedia.' };
  }

  let data = null;
  try {
    const r = await sb.rpc('app_my_license', {
      p_app_key: APP_TYPE,
      p_device_code: deviceCode,
      p_device_label: 'Laundry',
      p_outlet_id: outletTerpilih() || null
    });
    if (r.error) {
      return { handled: true, ok: false, code: 'rpc-error', message: r.error.message || 'Gagal menghubungi server.' };
    }
    data = r.data;
  } catch (e) {
    // Jangan turunkan ke tier gratis hanya karena jaringan putus — aturan
    // CONTEXT.md: "error network TIDAK boleh mencabut state lokal".
    return { handled: true, ok: false, code: 'network', message: e?.message || 'Gagal menghubungi server.' };
  }

  if (!data || data.ok !== true) {
    const code = String(data?.code || 'unknown');
    // Masalah SCOPE toko bukan penolakan lisensi — jangan cabut state lokal.
    // `outlet_required` (multi-outlet belum pilih) & `invalid_outlet`
    // (pilihan tersimpan basi) cukup dilaporkan; pilihan basi dibersihkan agar
    // pemilih toko bisa muncul lagi di siklus berikutnya.
    if (code === 'outlet_required') {
      return { handled: true, ok: false, code, message: 'Pilih toko dulu — akun ini aktif di beberapa toko.', data };
    }
    if (code === 'invalid_outlet') {
      try { clearOutletPilihan(); } catch (_) { /* abaikan */ }
      return { handled: true, ok: false, code, message: 'Pilihan toko tidak berlaku lagi — pilih toko dulu.', data };
    }
    if (AKUN_LISENSI_TIDAK_VALID.has(code)) {
      try { await lepasLisensiAkun('akun-' + code); } catch (_) { /* abaikan */ }
    }
    return {
      handled: true, ok: false, code,
      message: PESAN_AKUN_RAMAH[code] || data?.reason || 'Lisensi akun belum tersedia.',
      max_devices: data?.max_devices, active_devices: data?.active_devices,
      data
    };
  }

  try {
    const simpan = await simpanLisensiAkun(data, deviceCode);
    if (!simpan.ok) {
      // Server bilang aktif tapi tanggal kosong/rusak & paket bukan
      // 'seumur_hidup' eksplisit = BUKAN seumur hidup; turun ke gratis.
      try { await lepasLisensiAkun('akun-tanggal-lisensi-' + simpan.reason); } catch (_) { /* abaikan */ }
      return {
        handled: true, ok: false, code: 'license_date_invalid',
        message: 'Tanggal lisensi dari server kosong/rusak, jadi lisensi belum bisa diaktifkan — kamu tetap di kuota gratis. Hubungi admin untuk memperbaiki tanggal/paket lisensi.',
        data
      };
    }
  } catch (e) {
    return { handled: true, ok: false, code: 'storage', message: 'Lisensi akun gagal disimpan di perangkat.', error: e };
  }
  return { handled: true, ok: true, code: data.code || 'active', data };
}