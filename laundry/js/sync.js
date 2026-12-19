// ==================== SYNC ADAPTER (laundry) ====================
// Modul lisensi kaki5 mengimpor dari './sync.js':
//   • ensureSynced({force, silent}) — push profil (backfill-only; force = user-intent)
//   • pullCloudProfileTo(cloudRow)  — tarik profil cloud → lokal. Nilai cloud
//     KOSONG tidak menimpa nilai lokal yang terisi (bug 2026-12-19: profil yang
//     baru disimpan lokal dikosongkan pull berikutnya bila baris cloud masih
//     kosong/push belum mendarat → banner "Lengkapi Profil" balik lagi).
//   • pullCloudProfileIfOnline({silent}) — P1 paritas kaki5 (2026-10-03):
//     tarik profil cloud SETIAP boot & saat halaman Pengaturan dibuka,
//     lengkap dengan klaim device (RPC device_known) + guard tabrakan identitas.
//   • resolveSessionClient(unitId, fallbackSb?) — sesi Akun Kasol yang sudah
//     login sebagai jalur utama; sesi anonim HANYA fallback belum login
//     (anonymous signup mati di produksi — bug 2026-12-19 "Signups not
//     allowed" saat Amin sudah login tapi push profil bikin sesi anonim).
//   • ensureAuthSession(sb, unitId?) — kompatibilitas pemanggil lama,
//     kini mengembalikan juga klien yang benar-benar bersesi (auth.sb).

// Klien supabase lokal (identik pola license.sync/purchase) — dibuat sekali,
// menolak placeholder key. Dipakai pullCloudProfileIfOnline; menghindari
// circular import ke license.sync.js.
function getClient() {
  if (!window.supabase) return null;
  const url = window.KASIRSOLO_SUPABASE_URL;
  const anon = window.KASIRSOLO_SUPABASE_ANON_KEY;
  if (!url || !anon || !anon.includes('.')) return null;
  if (!window._ksrSupabaseClient) {
    window._ksrSupabaseClient = window.supabase.createClient(url, anon, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
  }
  return window._ksrSupabaseClient;
}

/** Terjemahkan error auth/sync mentah ke bahasa pemilik usaha. */
export function friendlySyncError(err){
  const msg = String((err && err.message) || err || '');
  if (/signups? not allowed|anonymous.*disabled|signup.*disabled/i.test(msg))
    return 'sesi tamu perangkat dimatikan server — masuk Akun Kasol dulu, lalu simpan profil lagi';
  if (/jwt|token.*expired|invalid.*token|not authenticated|auth session missing/i.test(msg))
    return 'sesi Akun Kasol kedaluwarsa — keluar lalu masuk lagi, kemudian simpan profil lagi';
  if (/row-level security|violates.*policy|permission denied|42501/i.test(msg))
    return 'server menolak akses data perangkat ini untuk akun yang sedang masuk';
  if (/duplicate key|23505/i.test(msg))
    return 'data perangkat ini sudah terdaftar di server dengan identitas lain';
  if (/failed to fetch|network|load failed/i.test(msg))
    return 'koneksi ke server putus di tengah jalan — coba lagi saat sinyal stabil';
  return msg || 'penyebab tidak diketahui';
}

/**
 * Selesaikan klien Supabase yang BENAR-BENAR bersesi untuk jalur
 * profil/lisensi. Jalur utama: sesi Akun Kasol yang sudah login
 * (policy clients lolos auth.uid() = user_id, tanpa klaim unit_id dan
 * tanpa mengubah metadata akun — metadata akun dipakai lintas aplikasi).
 * Sesi anonim hanya fallback bila belum login; kegagalannya (anonymous
 * signup mati di produksi) tidak boleh memblokir jalur akun.
 * Return { ok, sb, userId, via: 'akun'|'anon' } | { ok:false, error }.
 */
export const PROFILE_FIELDS = [
  ['nama_usaha', 'namaToko'], ['no_whatsapp', 'wa'],
  ['alamat_detail', 'alamat'], ['nama_pemilik', 'namaPemilik'],
  ['provinsi', 'provinsi'], ['provinsi_id', 'provinsiId'],
  ['kabkota', 'kabkota'], ['kabkota_id', 'kabkotaId'],
  ['kecamatan', 'kecamatan'], ['kecamatan_id', 'kecamatanId'],
  ['desa', 'desa'], ['desa_id', 'desaId'],
];
function tsMs(v){
  if (v == null || v === '') return null;
  const t = typeof v === 'number' ? v : new Date(v).getTime();
  return Number.isFinite(t) ? t : null;
}
// Versi profil lokal: profileUpdatedAt (baru) / profileSavedAt (form simpan
// di index.html). Versi cloud: profile_updated_at bila server punya,
// selain itu last_seen (diperbarui tiap push profil berhasil).
export function localProfileVersionMs(settings){
  const s = settings || {};
  return tsMs(s.profileUpdatedAt) ?? tsMs(s.profileSavedAt);
}
export function cloudProfileVersionMs(cloud){
  const c = cloud || {};
  return tsMs(c.profile_updated_at) ?? tsMs(c.updated_at) ?? tsMs(c.last_seen) ?? tsMs(c.first_seen);
}
export function profileDiffers(settings, cloud){
  const s = settings || {}, c = cloud || {};
  return PROFILE_FIELDS.some(([ck, lk]) =>
    String(c[ck] || '').trim() !== String(s[lk] || '').trim() &&
    String(c[ck] || '').trim() !== '');
}
/**
 * Keputusan pull profil (murni, diuji harness):
 *  - 'apply'          cloud lebih baru / lokal belum pernah simpan → terapkan
 *  - 'skip-local-newer' edit lokal lebih baru dari cloud → JANGAN timpa
 *  - 'fill-blanks'    versi tak bisa dibandingkan → hanya isi field kosong
 */
export function decideProfilePull(settings, cloud){
  const localMs = localProfileVersionMs(settings);
  const cloudMs = cloudProfileVersionMs(cloud);
  if (localMs == null) return { action: 'apply', reason: 'lokal-belum-simpan', localMs, cloudMs };
  if (cloudMs == null) return { action: 'fill-blanks', reason: 'cloud-tanpa-versi', localMs, cloudMs };
  // Toleransi 2 detik untuk beda jam perangkat/server pada push sendiri.
  if (localMs > cloudMs + 2000) return { action: 'skip-local-newer', reason: 'lokal-lebih-baru', localMs, cloudMs };
  return { action: 'apply', reason: 'cloud-lebih-baru-atau-sama', localMs, cloudMs };
}
/**
 * Guard kepemilikan baris clients (murni): baris yang sudah terikat
 * user_id LAIN tidak boleh ditarik profilnya, diadopsi unit_id-nya,
 * diklaim device_known, atau ditimpa force-push (user_id berpindah).
 * Baris belum terikat (user_id kosong) boleh diklaim sesi ini.
 */
export function profileOwnershipDecision(row, authUserId){
  if (!row) return { ok: true, reason: 'baris-belum-ada' };
  const owner = row.user_id ? String(row.user_id) : '';
  if (!owner) return { ok: true, reason: 'baris-belum-terikat' };
  if (authUserId && owner === String(authUserId)) return { ok: true, reason: 'milik-akun-ini' };
  return { ok: false, reason: 'bound_other' };
}

export async function resolveSessionClient(unitId, fallbackSb){
  try {
    const { akunKlien } = await import('./account.js');
    const akun = akunKlien();
    if (akun) {
      const { data } = await akun.auth.getSession();
      const user = data && data.session && data.session.user;
      if (user && !user.is_anonymous) return { ok: true, sb: akun, userId: user.id, via: 'akun' };
    }
  } catch (_){ /* modul akun belum siap → fallback di bawah */ }
  const sb = fallbackSb || getClient();
  if (!sb) return { ok: false, error: new Error('konfigurasi server belum termuat') };
  try {
    const { data } = await sb.auth.getSession();
    const session = data && data.session;
    if (session && session.user){
      if (!session.user.is_anonymous) return { ok: true, sb, userId: session.user.id, via: 'akun' };
      const cur = (session.user.user_metadata || {}).unit_id;
      if (unitId && cur !== unitId){
        const { error: updErr } = await sb.auth.updateUser({ data: { unit_id: unitId } });
        if (updErr) return { ok: false, error: updErr };
        const { data: ref, error: refErr } = await sb.auth.refreshSession();
        if (refErr) return { ok: false, error: refErr };
        const meta = ref && ref.session && ref.session.user && ref.session.user.user_metadata;
        if (!meta || meta.unit_id !== unitId) return { ok: false, error: new Error('identitas perangkat di sesi belum segar sesudah diperbarui') };
        return { ok: true, sb, userId: ref.session.user.id, via: 'anon' };
      }
      return { ok: true, sb, userId: session.user.id, via: 'anon' };
    }
    const opts = unitId ? { options: { data: { unit_id: unitId } } } : {};
    const { data: anon, error } = await sb.auth.signInAnonymously(opts);
    if (error) return { ok: false, error };
    return { ok: true, sb, userId: anon && anon.user ? anon.user.id : null, via: 'anon' };
  } catch (e){ return { ok: false, error: e }; }
}

export async function ensureAuthSession(sb, unitId){
  return resolveSessionClient(unitId, sb);
}

// Sesi yang SUDAH ada (akun dulu, lalu klien bawaan) tanpa membuat sesi
// anonim baru — untuk guard kepemilikan sebelum push.
async function existingSession(){
  try {
    const { akunKlien } = await import('./account.js');
    const akun = akunKlien();
    if (akun) {
      const { data } = await akun.auth.getSession();
      const user = data && data.session && data.session.user;
      if (user && !user.is_anonymous) return { sb: akun, userId: user.id, via: 'akun' };
    }
  } catch (_){ /* modul akun belum siap */ }
  try {
    const sb = getClient();
    if (sb) {
      const { data } = await sb.auth.getSession();
      const user = data && data.session && data.session.user;
      if (user) return { sb, userId: user.id, via: user.is_anonymous ? 'anon' : 'akun' };
    }
  } catch (_){ /* abaikan */ }
  return null;
}

export async function ensureSynced(opts = {}){
  try {
    const c = window.LaundryCore;
    if (!c || typeof c.ensureSyncedProfile !== 'function') return { offline: true };
    // GUARD sebelum push (termasuk force): baris unit ini yang sudah
    // terikat akun LAIN tidak boleh ditimpa — payload push inline memuat
    // user_id sesi ini + klaim device_known, keduanya memindahkan
    // kepemilikan. Cloud yang lebih baru dari edit lokal juga tidak
    // ditimpa force-push basi (mis. force sesudah login): tarik dulu.
    try {
      const auth = await existingSession();
      const unitId = window.LicenseAPI ? await window.LicenseAPI.getUnitId() : null;
      if (auth && unitId && navigator.onLine) {
        const { data: row, error } = await auth.sb
          .from('clients').select('*')
          .eq('unit_id', unitId).eq('app_type', 'laundry').maybeSingle();
        if (!error && row) {
          const own = profileOwnershipDecision(row, auth.userId);
          if (!own.ok) {
            window._ksrProfilePullError = 'Profil perangkat ini terikat akun Kasol lain — masuk dengan akun pemiliknya, atau hubungi admin bila ini memang usaha kamu.';
            return { ok: false, code: 'bound_other', stage: 'write', error: window._ksrProfilePullError };
          }
          const db = c.getDB ? c.getDB() : null;
          const decision = decideProfilePull(db && db.settings, row);
          if (decision.action === 'apply' && profileDiffers(db && db.settings, row) &&
              localProfileVersionMs(db && db.settings) != null) {
            await pullCloudProfileTo(row, { viaAkun: auth.via === 'akun' && row.user_id === auth.userId });
            return { ok: true, reason: 'cloud-lebih-baru-ditarik' };
          }
        }
      }
    } catch (_){ /* guard gagal baca (offline/RLS) → jalur push lama menilai sendiri */ }
    // Pengikat SESI (bindAkunSesi) dipanggil di DALAM ensureSyncedProfile
    // (index.html) setelah tulis sukses — satu-satunya funnel sync profil,
    // jadi semua jalur (boot / form / retry) terikat tanpa panggilan ganda.
    return await c.ensureSyncedProfile(!!opts.force);
  } catch (_){ /* offline — retry saat online */ }
  return { offline: true };
}

/**
 * Ikat baris app (unitId) ke akun Kasol yang sedang login — RPC
 * `app_bind_client` lewat klien sesi AKUN, bukan klien anon RLS `clients`.
 * Tanpa login / baris sudah milik akun lain (code 'bound_other') = tidak ada
 * yang berubah, bukan kegagalan.
 * (Diadaptasi dari kaki5/js/sync.js; APP_TYPE 'laundry'.)
 */
export async function bindAkunSesi() {
  try {
    const { akunKlien, sudahLogin } = await import('./account.js');
    if (!sudahLogin()) return;
    const sb = akunKlien();
    if (!sb) return;
    const { getUnitId } = await import('./license.logic.js');
    const unitId = await getUnitId();
    if (!unitId) return;
    const { data, error } = await sb.rpc('app_bind_client', { p_app_type: 'laundry', p_unit_id: unitId });
    if (error) { console.warn('[BIND] app_bind_client:', error.message || error); return; }
    if (data && data.ok === false && data.code && data.code !== 'bound_other') {
      console.warn('[BIND] ditolak:', data.code);
    }
  } catch (e) { console.warn('[BIND]', e?.message || e); }
}

export async function pullCloudProfileTo(cloud, opts = {}){
  try {
    if (!cloud) return false;
    const c = window.LaundryCore;
    if (!c) return false;
    // Guard tabrakan identitas (paritas kaki5, port rosok 2026-09-04): sesama
    // model HP dapat menghasilkan unit_id identik — baris cloud yang sudah
    // diprofilkan usaha LAIN TIDAK boleh menimpa profil lokal. Dynamic import
    // menghindari circular import (license.logic ← license.sync ← sync.js).
    // Baris yang ketemu lewat user_id AKUN yang sedang login (opts.viaAkun)
    // melewati guard: kepemilikan akun lebih kuat daripada kecocokan nama —
    // baris itu memang milik akun ini, bukan tabrakan fingerprint.
    if (!opts.viaAkun) {
      try {
        const { cloudProfileMatchesLocal } = await import('./license.logic.js');
        if (!(await cloudProfileMatchesLocal(cloud))) {
          console.warn('[C2] pull profil DILEWATI — baris cloud terisi profil asing (indikasi tabrakan identitas)');
          window._ksrProfilePullError = 'Profil di server terikat nama usaha lain — buka Pengaturan lalu coba lagi, atau hubungi admin bila tetap muncul.';
          return false;
        }
      } catch (_){ /* guard gagal (offline/storage) → lanjut, tidak blokir */ }
    }
    const db = c.getDB();
    if (!db.settings) db.settings = {};
    // Anti-konflik versi: edit lokal yang LEBIH BARU dari baris cloud
    // tidak ditimpa pull (push-nya yang harus menang). Versi cloud tak
    // terbaca → hanya isi field lokal yang kosong.
    const decision = decideProfilePull(db.settings, cloud);
    if (decision.action === 'skip-local-newer') {
      console.warn('[C2] pull profil DILEWATI — edit lokal lebih baru dari cloud, menunggu push.');
      return false;
    }
    // Nilai cloud terisi memperbarui lokal; nilai cloud kosong TIDAK
    // mengosongkan lokal yang sudah terisi (profil hasil Simpan Profil
    // tidak boleh hilang hanya karena baris cloud belum terisi).
    for (const [cloudKey, localKey] of PROFILE_FIELDS) {
      if (cloud[cloudKey] == null) continue;
      const cloudVal = String(cloud[cloudKey] || '');
      const localVal = String(db.settings[localKey] || '');
      if (!cloudVal.trim() && localVal.trim()) continue;
      if (decision.action === 'fill-blanks' && localVal.trim()) continue;
      db.settings[localKey] = cloudVal;
    }
    // Catat versi profil hasil pull supaya perbandingan berikutnya benar
    // (tanpa ini pull lama bisa menimpa edit sesudahnya).
    if (decision.action === 'apply' && decision.cloudMs != null) {
      const iso = new Date(decision.cloudMs).toISOString();
      db.settings.profileUpdatedAt = iso;
      if (!db.settings.profileSavedAt || tsMs(db.settings.profileSavedAt) < decision.cloudMs) {
        db.settings.profileSavedAt = iso;
      }
    }
    // Profil cloud yang LENGKAP = profil sudah pernah dikonfirmasi user
    // (Simpan Profil di perangkat/sesi sebelumnya). Tanpa ini, lokal yang
    // reset (storage Ruang hilang) selamanya dianggap "belum simpan
    // profil": pull berikutnya terblokir gerbang profileSavedAt dan push
    // menolak — modal Lengkapi Profil balik terus walau cloud lengkap
    // (bug 2026-12-19 sesudah kemas ulang Ruang).
    const cloudLengkap = String(cloud.nama_pemilik || '').trim()
      && String(cloud.no_whatsapp || '').trim()
      && (String(cloud.kabkota || '').trim() || String(cloud.alamat_detail || '').trim());
    if (cloudLengkap && !db.settings.profileSavedAt) {
      db.settings.profileSavedAt = cloud.last_seen || cloud.first_seen || new Date().toISOString();
    }
    c.saveDB();
    // Refresh UI: baris Pengaturan + header nama usaha mengikuti profil cloud
    // (N3 — paritas kaki5 2026-09-17: refresh TUNGGU saat pull di background).
    try { if (typeof c.fillSettingsForm === 'function') c.fillSettingsForm(); } catch (_){ }
    try { if (typeof window.applyHeaderBizName === 'function') window.applyHeaderBizName(); } catch (_){ }
    // Nilai ulang banner sesudah pull: profil yang jadi lengkap dari cloud
    // langsung menghilangkan banner tanpa menunggu pindah halaman.
    try { if (typeof window.checkProfileNotification === 'function') window.checkProfileNotification(); } catch (_){ }
    return true;
  } catch (_){ return false; }
}

/**
 * Tarik profil cloud → lokal (paritas kaki5 C2v2, 2026-10-03).
 * Setiap boot & setiap halaman Pengaturan dibuka: sesi Akun Kasol yang
 * sudah login (fallback anonim hanya bila belum login) → baca baris by
 * unit_id; bila belum terlihat, klaim perangkat via RPC device_known lalu
 * baca ulang (device_known TIDAK diandalkan membuat baris) → fallback by
 * device_code → pullCloudProfileTo. Fire-and-forget di boot; silent=false
 * saat dibuka dari Pengaturan (gagal => toast).
 */
export async function pullCloudProfileIfOnline(silent = true) {
  if (!navigator.onLine) { window._ksrProfilePullDone = true; return; }
  // Sesi Akun Kasol yang sudah login BOLEH pull walau lokal belum punya
  // profileSavedAt — justru itu kasus pemulihan: storage lokal reset
  // (kemas ulang Ruang / ganti perangkat) tapi profil cloud sudah lengkap
  // dan terikat akun. Gerbang lama (wajib profileSavedAt lokal) membuat
  // pull tidak pernah jalan pada kasus itu → modal Lengkapi Profil balik
  // terus (bug 2026-12-19). Tanpa sesi akun, gerbang lama tetap: jangan
  // membuat sesi anonim/klaim device sebelum user Simpan Profil.
  let profileSavedAt = false;
  try {
    const localDb = window.LaundryCore && window.LaundryCore.getDB ? window.LaundryCore.getDB() : null;
    profileSavedAt = !!(localDb && localDb.settings && localDb.settings.profileSavedAt);
  } catch (_) { /* anggap belum */ }
  let akunAuth = null;
  try {
    const { akunKlien } = await import('./account.js');
    const akun = akunKlien();
    if (akun) {
      const { data } = await akun.auth.getSession();
      const user = data && data.session && data.session.user;
      if (user && !user.is_anonymous) akunAuth = { ok: true, sb: akun, userId: user.id, via: 'akun' };
    }
  } catch (_){ /* modul akun belum siap */ }
  if (!akunAuth && !profileSavedAt) { window._ksrProfilePullDone = true; return; }
  window._ksrProfilePullPending = true;
  try { if (typeof window.checkProfileNotification === 'function') window.checkProfileNotification(); } catch (_){ }
  try {
    const api = window.LicenseAPI;
    if (!api) return;
    const unitId = await api.getUnitId();
    const auth = akunAuth || await resolveSessionClient(unitId, getClient());
    if (!auth.ok || !auth.sb) {
      console.warn('[C2v2] sesi gagal:', friendlySyncError(auth.error));
      window._ksrProfilePullError = 'Profil di server belum bisa ditarik: ' + friendlySyncError(auth.error) + '.';
      return;
    }
    const sb = auth.sb;
    const deviceCode = (await api.getDeviceCode()) || '';

    // Error query TIDAK boleh ditelan diam-diam: data null karena ditolak
    // server terlihat sama dengan "baris belum ada", dan modal profil
    // muncul tanpa penjelasan (bug 2026-12-19). Error pertama dicatat dan
    // ditampilkan spesifik di modal/toast sesudah pull selesai.
    let queryError = null;
    const catatError = (error) => { if (error && !queryError) queryError = error; };
    const bacaBaris = async () => {
      const { data, error } = await sb
        .from('clients')
        .select('*')
        .eq('unit_id', unitId)
        .eq('app_type', 'laundry')
        .maybeSingle();
      catatError(error);
      return data || null;
    };
    let client = await bacaBaris();
    let viaAkun = !!(client && auth.via === 'akun' && auth.userId && client.user_id === auth.userId);
    // Baris unit ini sudah terikat akun LAIN: jangan tarik, jangan adopsi,
    // jangan klaim — kepemilikan tidak berpindah lewat pull.
    if (client && !profileOwnershipDecision(client, auth.userId).ok) {
      window._ksrProfilePullError = 'Profil perangkat ini terikat akun Kasol lain — masuk dengan akun pemiliknya, atau hubungi admin bila ini memang usaha kamu.';
      return;
    }
    // Baris milik AKUN yang login: storage reset melahirkan unit_id +
    // device_code baru, jadi pencarian by unit/device pasti meleset —
    // baris lama hanya ketemu lewat user_id akun (policy clients lolos
    // auth.uid() = user_id). Adopsi unit_id cloud supaya identitas
    // perangkat kembali ke baris yang sama, bukan bikin baris baru.
    if (!client && auth.via === 'akun' && auth.userId) {
      const { data: byUser, error: byUserErr } = await sb
        .from('clients')
        .select('*')
        .eq('user_id', auth.userId)
        .eq('app_type', 'laundry')
        .order('last_seen', { ascending: false })
        .limit(1);
      catatError(byUserErr);
      if (byUser && byUser[0]) { client = byUser[0]; viaAkun = true; }
    }
    if (!client && profileSavedAt) {
      // Baris mungkin milik sesi lama: klaim perangkat (device_known
      // men-SET user_id = auth.uid() sesi sekarang), lalu baca ulang.
      // Kegagalan klaim bukan akhir — fallback device_code di bawah.
      // Klaim HANYA bila baris belum terlihat terikat akun lain (guard di
      // atas) — baris tersembunyi RLS tetap risiko server, lihat laporan.
      try {
        const { error: claimErr } = await sb.rpc('device_known', {
          p_unit_id: unitId, p_device_code: deviceCode, p_app_type: 'laundry'
        });
        if (claimErr) console.warn('[C2v2] device_known gagal:', claimErr?.message || claimErr);
        else client = await bacaBaris();
      } catch (_claim) { /* lanjut fallback */ }
      if (client && !profileOwnershipDecision(client, auth.userId).ok) {
        window._ksrProfilePullError = 'Profil perangkat ini terikat akun Kasol lain — masuk dengan akun pemiliknya, atau hubungi admin bila ini memang usaha kamu.';
        return;
      }
      viaAkun = !!(client && auth.via === 'akun' && auth.userId && client.user_id === auth.userId);
    }
    // Fallback by device_code bila unit_id mismatch (baris lama / re-install).
    // device_code BUKAN bukti kepemilikan akun: baris yang sudah terikat
    // user_id lain tidak diadopsi unit_id-nya dan tidak ditarik profilnya.
    if (!client && deviceCode) {
      const { data: byDevice, error: byDeviceErr } = await sb
        .from('clients')
        .select('*')
        .eq('device_code', deviceCode)
        .eq('app_type', 'laundry')
        .maybeSingle();
      catatError(byDeviceErr);
      if (byDevice) {
        if (!profileOwnershipDecision(byDevice, auth.userId).ok) {
          window._ksrProfilePullError = 'Perangkat ini terdaftar atas akun Kasol lain — masuk dengan akun pemiliknya, atau hubungi admin bila ini memang usaha kamu.';
          return;
        }
        client = byDevice;
        viaAkun = !!(auth.via === 'akun' && auth.userId && client.user_id === auth.userId);
      }
    }
    if (!client) {
      if (queryError) throw queryError;
      return;
    }
    window._ksrProfilePullError = '';
    const pulled = await pullCloudProfileTo(client, { viaAkun });
    // Adopsi unit_id HANYA sesudah pull lolos guard kepemilikan + kecocokan
    // profil (pullCloudProfileTo) — sebelumnya unit_id orang lain bisa
    // teradopsi walau pull-nya sendiri ditolak guard tabrakan identitas.
    if ((pulled || viaAkun) && client.unit_id && client.unit_id !== unitId) {
      try {
        const { setSetting } = await import('./db.js');
        await setSetting('unitId', client.unit_id);
        console.log('[C2v2] Unit ID disinkronkan dari cloud:', client.unit_id);
      } catch (_){ /* non-kritikel */ }
    }
  } catch (e) {
    console.warn('[C2v2] pullCloudProfileIfOnline gagal:', e?.message || e);
    // Pesan spesifik bahasa pemilik usaha di modal profil + toast sekali —
    // pull gagal tidak boleh diam (modal muncul tanpa sebab = user disuruh
    // isi ulang profil yang sebenarnya sudah ada di server).
    window._ksrProfilePullError = 'Profil di server belum bisa ditarik: ' + friendlySyncError(e) + '. Buka Pengaturan untuk mencoba lagi.';
    if (!pullCloudProfileIfOnline._warned) {
      pullCloudProfileIfOnline._warned = true;
      try {
        const { showToast } = await import('./helpers.js');
        showToast('⚠️ ' + window._ksrProfilePullError, 'warning', 6000);
      } catch (_){ }
    }
  } finally {
    window._ksrProfilePullPending = false;
    window._ksrProfilePullDone = true;
    // Nilai ulang modal/banner SETELAH pull selesai — profil yang pulih
    // dari cloud langsung menghilangkan modal, yang memang belum ada di
    // cloud baru ditampilkan sekarang (bukan sebelum pull).
    try { if (typeof window.checkProfileNotification === 'function') window.checkProfileNotification(); } catch (_){ }
  }
}
