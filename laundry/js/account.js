// ==================== AKUN KASOL — LAUNDRY (tanpa DOM) ====================
// Login memakai Akun Kasol (WA + PIN) — akun yang SAMA dengan mitra/HUB.
// Role diambil dari `app_memberships` per-aplikasi (`app_key='laundry'`) lewat
// RPC `app_my_access`. Identitas = SESI (Supabase Auth), bukan parameter bebas.
//
// Diadaptasi dari kaki5/js/account.js (v1.0.150) untuk laundry:
//   • storageKey sesi sendiri: `ksr_laundry_session` (JANGAN pakai kunci kaki5)
//   • cache akses: `akunKasolLaundryV1` (disimpan via shim db.js laundry)
//   • label perangkat di lisensi: 'Laundry' (lihat license.sync.js)
//   • tanpa ubah-nama / atur-PIN pegawai (v225 kaki5 — di luar Item 1)
//
// Prinsip (docs/ACCOUNT-KASOL.md §4b/§4e): app klien tetap offline-first &
// standalone. Modal login = LAYER PERTAMA saat boot (gerbang). Akses anonim
// DIHAPUS total (paritas kaki5 v222): semua pemakai WAJIB login/daftar;
// tanpa login, peran efektif = null (bukan 'owner').
//
// Kredensial: HANYA anon key (window.KASIRSOLO_SUPABASE_ANON_KEY). Service key
// tidak pernah ada di bundle. RPC app_* hanya grant ke `authenticated`.
import { getSetting, setSetting } from './db.js';
import { ACCOUNT_CACHE_KEY, ACCOUNT_OUTLET_KEY, ACCOUNT_SESSION_KEY, LICENSE_SETTINGS_KEY } from './storage-policy.js';

const APP_KEY = 'laundry';
const CACHE_KEY = ACCOUNT_CACHE_KEY;

/** Pesan login SELALU generik — jangan bocorkan nomor terdaftar/tidak. */
export const LOGIN_ERROR = 'Nomor WhatsApp atau PIN tidak valid.';

let _client = null;
let _access = null;   // { gid, nama, wa, role, status, member_id, outlet_id, outlet_nama, has_access, outlets, requires_outlet_pick, loginAt, apps, _sessionUserId }
let _cacheLoaded = false;
let _sessionUserId = null;   // auth user id sesi yang sedang hidup (pengikat cache peran)

/**
 * Event window: sesi dianggap MATI oleh server (token dicabut / logout dari
 * perangkat lain / refresh token tak sah). account.ui.js mendengarkannya →
 * peran di-nolkan + gerbang login dimunculkan lagi.
 */
export const EVT_SESI_MATI = 'akun:sesi-mati';
let _suppressSesiMatiUntil = 0;   // logout yang disengaja → jangan EVENT

export const ROLE_RANK = { kasir: 1, manajer: 2, owner: 3 };
export const ROLE_LABEL = { owner: 'Pemilik', manajer: 'Manajer', kasir: 'Kasir' };

// ── Outlet aktif (pilihan toko) ─────────────────────────────────────────────
// Satu akun boleh punya membership aktif di beberapa outlet. Pilihan toko
// disimpan di localStorage dan dikirim sebagai `p_outlet_id` ke RPC app_* —
// server menolak outlet yang tidak cocok dengan membership sesi.
const OUTLET_KEY = ACCOUNT_OUTLET_KEY;

export function outletTerpilih() {
  try { return localStorage.getItem(OUTLET_KEY) || null; } catch { return null; }
}

export function clearOutletPilihan() {
  try { localStorage.removeItem(OUTLET_KEY); } catch { /* abaikan */ }
}

/** Pilih toko → ambil ulang akses ber-scope outlet itu. */
export async function pilihOutlet(outletId) {
  if (!outletId) return null;
  try { localStorage.setItem(OUTLET_KEY, outletId); } catch { /* abaikan */ }
  return muatAkses(outletId);
}

/**
 * Ambil akses dan DETAKSI pilihan toko basi: kalau klien mengirim p_outlet_id
 * yang ternyata tidak cocok dengan membership sesi, server menolak
 * `invalid_outlet` → hapus pilihan lama lalu query ulang TANPA outlet supaya
 * server mengembalikan daftar toko + flag requires_outlet_pick.
 * @param {string} [outletId]
 */
export async function muatAkses(outletId) {
  const sb = client(); if (!sb) return null;
  try {
    const { data: sess } = await sb.auth.getSession();
    const user = sess && sess.session && sess.session.user;
    if (user && !user.is_anonymous) {
      if (_access && _access._sessionUserId && _access._sessionUserId !== user.id) {
        await bersihkanCachePeran();   // cache pengguna sebelumnya
      }
      _sessionUserId = user.id;
    }
  } catch { /* sesi lokal tak terbaca — RPC di bawah yang menilai */ }
  const ambil = async (oid) => {
    const params = { p_app_key: APP_KEY };
    if (oid) params.p_outlet_id = oid;
    const { data, error } = await sb.rpc('app_my_access', params);
    return { data, error };
  };
  try {
    const oid = outletId || outletTerpilih();
    let { data, error } = await ambil(oid);

    // Sesi DITOLAK server (JWT tak sah / sesi dicabut / belum login) → ini
    // BUKAN masalah jaringan. Cache HARUS dibersihkan, kalau tidak peran lama
    // tetap tampil di UI sementara semua RPC sudah 401.
    if (error && (error.status === 401 || error.code === '42501')) {
      await tandaiSesiMati('permission_denied');
      return null;
    }
    if (!error && data && data.ok === false && data.code === 'not_signed_in') {
      await tandaiSesiMati('not_signed_in');
      return null;
    }
    // Identitas SUDAH DIHAPUS: gid masih terbaca dari JWT, tapi baris
    // global_identities-nya sudah tidak ada → `wa` null. Server balas
    // ok:true, jadi tanpa guard ini aplikasi tetap terbuka dengan peran
    // kosong tanpa penjelasan.
    if (!error && data && data.ok === true && data.gid && !data.wa) {
      await tandaiSesiMati('identity_missing');
      return null;
    }
    // Jaringan putus / error lain → JANGAN sentuh cache (offline-first).
    if (error) return null;

    if (data && data.ok === false && data.code === 'invalid_outlet') {
      clearOutletPilihan();
      ({ data, error } = await ambil(null));
    }
    if (!data || data.ok === false) return null;
    if (data.loginAt === undefined) data.loginAt = Date.now();
    if (_access && _access.gid && data.gid && _access.gid !== data.gid) clearOutletPilihan();
    await simpanCache(data);
    return data;
  } catch { return null; }
}

/**
 * Sesi tidak berlaku lagi → bersihkan state lokal & beri tahu UI.
 * (Cache + pilihan toko dihapus supaya tak ada peran basi tertinggal.)
 */
async function tandaiSesiMati(reason) {
  await bersihkanCachePeran();
  if (Date.now() < _suppressSesiMatiUntil) return;   // logout disengaja → UI sudah tahu
  try {
    window.dispatchEvent(new CustomEvent(EVT_SESI_MATI, { detail: { reason } }));
  } catch { /* abaikan */ }
}

// ── Grace offline ───────────────────────────────────────────────────────────
// Setiap kontak server yang sukses (login / refresh akses) memperbarui
// `loginAt`. Tanpa kontak server selama GRACE_MS (7 hari) → wajib login ulang.
const GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export function sesiKedaluwarsa() {
  if (!_access || !_access.gid) return false;
  const t = Number(_access.loginAt || 0);
  if (!t) return false;
  return Date.now() - t > GRACE_MS;
}

function ready() {
  const u = window.KASIRSOLO_SUPABASE_URL;
  const a = window.KASIRSOLO_SUPABASE_ANON_KEY;
  if (!window.supabase || !u || !a) return false;
  const s = String(a);
  return !(s.includes('***') || s.includes('...') || /^PASTE/i.test(s) || !s.includes('.'));
}

function client() {
  if (!ready()) return null;
  if (!_client) {
    _client = window.supabase.createClient(
      window.KASIRSOLO_SUPABASE_URL,
      window.KASIRSOLO_SUPABASE_ANON_KEY,
      { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'ksr_laundry_session' } }
    );
    // Deteksi sesi mati: Supabase memberitahu saat refresh token tak sah /
    // sesi dicabut dari perangkat lain → SIGNED_OUT. Tanpa listener ini,
    // cache akses lokal tetap hidup dan UI menampilkan peran basi.
    try {
      _client.auth.onAuthStateChange((event, session) => {
        const user = session && session.user;
        if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !session)) {
          // Jangan panggil API Supabase langsung di dalam callback (deadlock).
          setTimeout(() => { tandaiSesiMati(event); }, 0);
          return;
        }
        if (user && !user.is_anonymous) {
          // Sesi berganti akun (login lain / tab lain): cache peran akun
          // sebelumnya tidak boleh memberi peran ke sesi baru.
          if (_access && !cacheMatchesSession(_access, user).ok) {
            setTimeout(() => { bersihkanCachePeran().then(() => { _sessionUserId = user.id; }); }, 0);
          } else {
            _sessionUserId = user.id;
          }
        }
      });
    } catch { /* abaikan */ }
  }
  return _client;
}

/** Normalisasi WA: 08xx / 8xx / +62xx → 62xx (pola sama dengan mitra & server). */
export function normWa(input) {
  let v = String(input || '').replace(/[^0-9]/g, '');
  if (!v) return null;
  if (v.startsWith('0')) v = '62' + v.slice(1);
  else if (v.startsWith('8')) v = '62' + v;
  if (v.length < 9 || v.length > 15) return null;
  return v;
}

function emailForWa(wa) {
  const n = normWa(wa);
  return n ? `${n}@accounts.kasirsolo.local` : null;
}

/**
 * Cache peran hanya sah untuk sesi/akun yang membuatnya (murni, harness):
 *  - cache terikat _sessionUserId → wajib sama dengan user sesi;
 *  - cache lama tanpa ikatan → WA cache wajib sama dengan WA email sesi;
 *  - tak bisa diverifikasi → tidak sah (peran tidak diberikan dari cache).
 */
export function cacheMatchesSession(cache, user) {
  if (!cache || !cache.gid) return { ok: false, reason: 'cache-kosong' };
  if (!user || !user.id) return { ok: false, reason: 'tanpa-sesi' };
  if (cache._sessionUserId) {
    return cache._sessionUserId === user.id
      ? { ok: true, reason: 'terikat-sesi' }
      : { ok: false, reason: 'sesi-berbeda' };
  }
  const emailWa = normWa(String(user.email || '').split('@')[0]);
  const cacheWa = normWa(cache.wa);
  if (emailWa && cacheWa) {
    return emailWa === cacheWa
      ? { ok: true, reason: 'wa-cocok-legacy' }
      : { ok: false, reason: 'wa-berbeda' };
  }
  return { ok: false, reason: 'tak-terverifikasi' };
}

async function bersihkanCachePeran() {
  _access = null;
  _sessionUserId = null;
  clearOutletPilihan();
  try { await setSetting(CACHE_KEY, ''); } catch { /* abaikan */ }
}

export function akunSiap() { return ready(); }
export function aksesMemori() { return _access; }

/**
 * Klien Supabase yang menyimpan SESI AKUN (`storageKey: ksr_laundry_session`).
 * Dipakai license.sync.js untuk RPC `app_my_license` — klien anon bawaan
 * license.sync.js memakai storageKey berbeda, jadi JWT-nya BUKAN sesi akun.
 * Diekspor read-only (instance yang sama, bukan klien baru).
 */
export function akunKlien() { return client(); }

/** Muat cache lokal (boot, sebelum jaringan). Cache hanya dipakai bila
 *  terikat sesi yang sedang hidup; cache pengguna sebelumnya dibuang.
 *  Tanpa sesi sama sekali, cache dipertahankan hanya untuk penilaian
 *  grace offline oleh account.ui (peran() tetap memeriksa kedaluwarsa). */
export async function muatCache(force = false) {
  if (_cacheLoaded && !force) return _access;
  _cacheLoaded = true;
  try {
    const raw = await getSetting(CACHE_KEY, '');
    _access = raw ? JSON.parse(raw) : null;
    if (_access && !_access.gid) _access = null;
  } catch { _access = null; /* cache korup → mulai dari kosong */ }
  if (_access) {
    const s = await sesi().catch(() => null);
    const user = s && s.user && !s.user.is_anonymous ? s.user : null;
    if (user) {
      if (cacheMatchesSession(_access, user).ok) {
        _sessionUserId = user.id;
        if (!_access._sessionUserId) {   // ikat cache legacy yang terbukti cocok
          _access = { ..._access, _sessionUserId: user.id };
          try { await setSetting(CACHE_KEY, JSON.stringify(_access)); } catch { /* abaikan */ }
        }
      } else {
        await bersihkanCachePeran();
        _sessionUserId = user.id;
      }
    }
  }
  return _access;
}

async function simpanCache(obj) {
  // Refresh akses (app_my_access) tidak membawa avatar_url — jangan timpa
  // foto yang sudah tersinkron untuk akun yang sama, nanti avatar balik
  // inisial tiap refresh. Foto akun lain (gid beda) tidak dibawa.
  if (obj && obj.avatar_url === undefined && _access?.avatar_url && _access.gid === obj.gid) {
    obj = { ...obj, avatar_url: _access.avatar_url };
  }
  if (obj && _sessionUserId) obj = { ...obj, _sessionUserId };
  _access = obj || null;
  try { await setSetting(CACHE_KEY, obj ? JSON.stringify(obj) : ''); } catch { /* abaikan */ }
}

export async function sesi() {
  const sb = client(); if (!sb) return null;
  try { const { data } = await sb.auth.getSession(); return data.session || null; }
  catch { return null; }
}

/** Login WA + PIN → sesi + akses. */
export async function masuk(wa, pin) {
  const sb = client();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia di perangkat ini.' };
  const email = emailForWa(wa);
  if (!email) return { ok: false, reason: LOGIN_ERROR };
  // Keputusan 19 Des 2026 20:11 WIB: PIN tepat 6 digit semua aplikasi.
  // PIN lama lebih dari 6 digit tidak bisa masuk — arahkan reset PIN.
  if (/^[0-9]{7,}$/.test(String(pin || ''))) return { ok: false, code: 'pin_lama', reason: 'PIN harus tepat 6 digit. PIN lama lebih dari 6 digit tidak bisa dipakai lagi — reset PIN lewat chat admin Kasir Solo.' };
  if (!/^[0-9]{6}$/.test(String(pin || ''))) return { ok: false, reason: 'PIN harus tepat 6 digit angka.' };
  const waBaru = normWa(wa);
  const { data: signInData, error } = await sb.auth.signInWithPassword({ email, password: pin });
  if (error) return { ok: false, reason: LOGIN_ERROR };
  // Akun berganti: peran/cache/outlet pengguna sebelumnya dibuang SEBELUM
  // akses baru dimuat — gagal muat akses tidak boleh mewarisi peran lama.
  const userBaru = signInData && signInData.user;
  if (_access && (normWa(_access.wa) !== waBaru ||
      (userBaru && _access._sessionUserId && _access._sessionUserId !== userBaru.id))) {
    await bersihkanCachePeran();
  }
  if (userBaru) _sessionUserId = userBaru.id;
  const access = await muatAkses();
  // Sesi sah tapi data akses gagal dimuat (server menolak / jaringan putus).
  // Jangan LEPAS gerbang dalam keadaan ini — nanti user masuk ke aplikasi
  // tanpa peran dan tanpa akses, tanpa tahu ada masalah.
  if (!access) {
    return {
      ok: false,
      code: 'access_failed',
      reason: 'Berhasil masuk, tapi data akses belum termuat. Periksa koneksi lalu tekan Masuk lagi.',
    };
  }
  return { ok: true, access };
}

/**
 * Daftar akun baru: POST Edge Function `account-register` — backend SAMA
 * dengan situs mitra (auth user + global_identities + auto-taut lisensi lama
 * + kode referral). Hanya anon key; service role tetap di server.
 * Setelah sukses, pemanggil (account.ui.js) menjalankan masuk() untuk sesi.
 * Kontrak respons: 201 {ok,gid,...} / 400 invalid_* / 409 already_registered /
 * 429 rate_limited / 500 server_error (docs/ACCOUNT-KASOL.md).
 */
export async function daftarAkun({ wa, pin, nama }) {
  const url = window.KASIRSOLO_SUPABASE_URL;
  const key = window.KASIRSOLO_SUPABASE_ANON_KEY;
  if (!ready() || !url || !key) return { ok: false, code: 'not_ready', reason: 'Akun belum tersedia di perangkat ini.' };
  const nw = normWa(wa);
  if (!nw) return { ok: false, code: 'invalid_wa', reason: 'Nomor WhatsApp tidak valid.' };
  const nm = String(nama || '').trim();
  if (nm.length < 2) return { ok: false, code: 'invalid_nama', reason: 'Nama minimal 2 huruf.' };
  const pinv = String(pin || '').trim();
  // Aturan ekosistem 19 Des 2026: PIN tepat 6 digit, daftar maupun login.
  if (!/^[0-9]{6}$/.test(pinv)) return { ok: false, code: 'invalid_pin', reason: 'PIN baru harus tepat 6 digit angka.' };
  try {
    const res = await fetch(`${String(url).replace(/\/$/, '')}/functions/v1/account-register`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ wa: nw, pin: pinv, nama: nm }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        code: String(data.code || (res.status === 409 ? 'already_registered' : 'failed')),
        reason: String(data.reason || (res.status === 409
          ? 'Nomor ini sudah punya akun. Coba masuk ya.'
          : 'Pendaftaran gagal. Coba lagi sebentar.')),
      };
    }
    return { ok: true, licensesAttached: Number(data.licenses_attached || 0), referralCode: data.referral_code ?? null };
  } catch {
    return { ok: false, code: 'network', reason: 'Gagal menghubungi server. Periksa koneksi.' };
  }
}

export async function keluar() {
  const sb = client();
  // Suppress event "sesi mati" untuk beberapa detik: logout ini disengaja,
  // UI sudah tahu (keluar() dipanggil dari tombol Keluar Akun / boot).
  _suppressSesiMatiUntil = Date.now() + 2000;
  // Peran dicabut SEKETIKA, sebelum signOut jaringan selesai/gagal —
  // cache lama tidak boleh memberi peran sesudah user menekan Keluar.
  await bersihkanCachePeran();
  // scope 'local' (aturan 2026-11-11): default supabase-js = 'global' →
  // tombol "Keluar Akun" di SATU perangkat ikut mencabut refresh token di
  // perangkat lain. Keluar di sini = akhiri sesi perangkat INI saja.
  try { if (sb) await sb.auth.signOut({ scope: 'local' }); } catch { /* abaikan */ }
  await bersihkanCachePeran();
}

/**
 * Keluar lokal saja dengan batas waktu (dipakai alur Google: sesi belum
 * tertaut / sesudah putus tautan). Sama seperti keluar(), tapi signOut
 * tidak boleh menggantung boot/UI bila jaringan lambat — sesudah 1,5 detik
 * sesi lokal tetap dibersihkan. Event sesi-mati ditekan: pemanggil yang
 * menampilkan gerbang + pesan spesifiknya sendiri.
 */
export async function keluarLokalSaja() {
  const sb = client();
  _suppressSesiMatiUntil = Date.now() + 4000;
  await bersihkanCachePeran();
  try {
    if (sb) {
      await Promise.race([
        sb.auth.signOut({ scope: 'local' }).catch(() => {}),
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }
  } catch { /* abaikan */ }
  try { localStorage.removeItem(ACCOUNT_SESSION_KEY); } catch { /* abaikan */ }
  await bersihkanCachePeran();
}

// ── Kelola pegawai (ops di server dibatasi owner-only, scope outlet aktif) ──
export async function daftarPegawai() {
  const sb = client(); if (!sb) return { ok: false, reason: 'offline' };
  try {
    const params = { p_app_key: APP_KEY };
    const oid = outletTerpilih() || _access?.outlet_id;
    if (oid) params.p_outlet_id = oid;
    const { data, error } = await sb.rpc('app_list_members', params);
    if (error || !data) return { ok: false, reason: 'rpc' };
    return data; // { ok, role, outlet_id, members: [...], licensed, max_users, users }
  } catch { return { ok: false, reason: 'network' }; }
}

export async function tambahPegawai({ wa, nama, role }) {
  const sb = client(); if (!sb) return { ok: false, code: 'offline', reason: 'Perlu koneksi internet.' };
  const nw = normWa(wa);
  if (!nw) return { ok: false, code: 'invalid_wa', reason: 'Nomor WhatsApp tidak valid.' };
  if (!ROLE_RANK[role]) return { ok: false, code: 'invalid_role', reason: 'Role tidak valid.' };
  try {
    const params = {
      p_app_key: APP_KEY, p_wa: nw, p_role: role, p_nama: nama || null,
    };
    const oid = outletTerpilih() || _access?.outlet_id;
    if (oid) params.p_outlet_id = oid;
    const { data, error } = await sb.rpc('app_add_member', params);
    if (error) return { ok: false, code: 'rpc', reason: error.message };
    return data || { ok: false, code: 'empty' };
  } catch { return { ok: false, code: 'network', reason: 'Gagal menghubungi server.' }; }
}

export async function ubahRolePegawai(memberId, role) {
  const sb = client(); if (!sb) return { ok: false, code: 'offline' };
  try {
    const { data, error } = await sb.rpc('app_set_member_role', { p_member_id: memberId, p_role: role });
    if (error) return { ok: false, code: 'rpc' };
    return data || { ok: false, code: 'empty' };
  } catch { return { ok: false, code: 'network' }; }
}

export async function hapusPegawai(memberId) {
  const sb = client(); if (!sb) return { ok: false, code: 'offline' };
  try {
    const { data, error } = await sb.rpc('app_remove_member', { p_member_id: memberId });
    if (error) return { ok: false, code: 'rpc' };
    return data || { ok: false, code: 'empty' };
  } catch { return { ok: false, code: 'network' }; }
}

// ── Peran & izin ────────────────────────────────────────────────────────────
/** Peran efektif:
 *  · role sesi AKTIF bila punya akses nyata (owner/manajer/kasir);
 *  · null saat BELUM login (akses anonim DIHAPUS — semua user wajib
 *    login/daftar, jadi tidak ada lagi "Pemilik perangkat" tanpa akun);
 *  · null bila SUDAH login tapi belum punya akses/membership — BUKAN owner:
 *    server menolak semua operasi owner (forbidden). */
export function peran() {
  if (!_access || !_access.has_access || !ROLE_RANK[_access.role]) return null;
  // Cache terikat sesi lain = peran pengguna sebelumnya, bukan peran ini.
  if (_sessionUserId && _access._sessionUserId && _access._sessionUserId !== _sessionUserId) return null;
  if (sesiKedaluwarsa()) return null;
  return _access.role;
}

/** true bila peran sekarang >= tier. Peran null (login tanpa akses) = 0. */
export function boleh(tier) {
  // Tier tak dikenal = TIDAK boleh (fail-closed): typo data-role tidak
  // boleh berubah jadi izin untuk semua peran.
  const need = ROLE_RANK[tier];
  if (!need) return false;
  return (ROLE_RANK[peran()] || 0) >= need;
}

export function sudahLogin() {
  if (!(_access && _access.gid)) return false;
  if (_sessionUserId && _access._sessionUserId && _access._sessionUserId !== _sessionUserId) return false;
  return true;
}

export function infoAkun() {
  return _access ? { ..._access } : null;
}

/**
 * Foto profil Akun Kasol: sumber kebenaran `global_identities.avatar_url`
 * (bucket storage `avatars`), dibaca lewat RPC `account_my_avatar`
 * dengan sesi akun ini (anon key + JWT). Hasil disimpan ke cache akses
 * supaya render berikutnya langsung menampilkan foto; null = belum ada
 * foto / gagal baca (UI jatuh ke inisial).
 */
let _fotoPromise = null;
export async function muatFotoAkun() {
  const sb = client();
  if (!sb || !_access?.gid) return null;
  if (_fotoPromise) return _fotoPromise;
  _fotoPromise = (async () => {
    try {
      const { data, error } = await sb.rpc('account_my_avatar');
      if (error) {
        console.warn('[AKUN] foto profil gagal dibaca di tahap RPC account_my_avatar:', error.code || '', error.message || error);
        return null;
      }
      if (!data?.ok) {
        console.warn('[AKUN] foto profil tidak terbaca: server menjawab', data?.code || 'tanpa kode');
        return null;
      }
      const url = typeof data.avatar_url === 'string' && /^https:\/\//.test(data.avatar_url)
        ? data.avatar_url : null;
      if (!url) console.info('[AKUN] akun ini belum punya foto profil — avatar inisial dipakai.');
      if (_access && _access.avatar_url !== url) {
        _access = { ..._access, avatar_url: url };
        try { await setSetting(CACHE_KEY, JSON.stringify(_access)); } catch { /* abaikan */ }
      }
      return url;
    } catch (e) {
      console.warn('[AKUN] foto profil gagal dibaca di tahap jaringan:', e?.message || e);
      return null;
    }
    finally { _fotoPromise = null; }
  })();
  return _fotoPromise;
}

// ── Tab lain logout / ganti akun → peran tab ini ikut dicabut ─────────────
// Sesi Supabase & cache peran hidup di localStorage bersama; tanpa listener
// ini tab lama tetap menampilkan peran pengguna sebelumnya.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (event) => {
    try {
      if (!event) return;
      if (event.key === ACCOUNT_SESSION_KEY) {
        if (!event.newValue) { tandaiSesiMati('logout-tab-lain'); return; }
        let user = null;
        try {
          const parsed = JSON.parse(event.newValue);
          user = parsed && (parsed.user || (parsed.currentSession && parsed.currentSession.user));
        } catch { /* format sesi tak dikenal — muatCache yang menilai */ }
        if (user && user.id && _access && !cacheMatchesSession(_access, user).ok) {
          bersihkanCachePeran().then(() => { _sessionUserId = user.id; });
        } else if (user && user.id) {
          _sessionUserId = user.id;
        }
        return;
      }
      if (event.key === LICENSE_SETTINGS_KEY) {
        // Cache peran dibersihkan/diisi akun lain di tab lain.
        let cacheLain = null;
        try {
          const store = JSON.parse(event.newValue || '{}') || {};
          cacheLain = store[CACHE_KEY] ? JSON.parse(store[CACHE_KEY]) : null;
        } catch { cacheLain = null; }
        if (!cacheLain || !cacheLain.gid) {
          if (_access) { _access = null; clearOutletPilihan(); }
        } else if (_access && cacheLain.gid !== _access.gid) {
          _access = null;
          clearOutletPilihan();
          muatCache(true).catch(() => {});
        } else if (JSON.stringify(cacheLain) !== JSON.stringify(_access)) {
          muatCache(true).catch(() => {});   // peran disegarkan tab lain
        }
      }
    } catch { /* abaikan */ }
  });
}
