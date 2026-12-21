/**
 * Akun Kasol + multi-role untuk kaki5 (tanpa DOM).
 * =============================================================================
 * Login memakai Akun Kasol (WA + PIN) — akun yang SAMA dengan mitra/HUB.
 * Role diambil dari `app_memberships` per-aplikasi (`app_key='kaki5'`) lewat
 * RPC `app_my_access`. Identitas = SESI (Supabase Auth), bukan parameter bebas.
 *
 * Prinsip (docs/HUB-DESIGN-DECISIONS.md §11): app klien tetap offline-first &
 * standalone. Sejak 2026-11-04 modal login = LAYER PERTAMA saat boot (gerbang).
 * Sejak v222 (2026-11-09) akses anonim DHAPUS total: semua pemakai WAJIB
 * login/daftar; gerbang tidak bisa dilewati (HARD_GATE) dan tautan khusus
 * `#akses-perangkat` dari dashboard mitra TIDAK lagi memuat mode perangkat.
 * Tanpa login, peran efektif = null (bukan 'owner') — UI gerbang yang tampil.
 *
 * Kredensial: HANYA anon key (window.KASIRSOLO_SUPABASE_ANON_KEY). Service key
 * tidak pernah ada di bundle. RPC app_* hanya grant ke `authenticated`.
 */
import { getSetting, setSetting } from './db.js';

const APP_KEY = 'kaki5';
const CACHE_KEY = 'akunKasolV1';

/** Pesan login SELALU generik — jangan bocorkan nomor terdaftar/tidak. */
export const LOGIN_ERROR = 'Nomor WhatsApp atau PIN tidak valid.';

let _client = null;
let _access = null;   // { gid, nama, wa, role, status, member_id, outlet_id, outlet_nama, has_access, outlets, requires_outlet_pick, loginAt, apps }
let _cacheLoaded = false;

/**
 * Event window: sesi dianggap MATI oleh server (token dicabut / logout dari
 * perangkat lain / refresh token tak sah). account.ui.js mendengarkannya →
 * peran di-nolkan + gerbang login dimunculkan lagi.
 * (Audit 2026-11-10: sebelumnya tidak ada listener sama sekali — peran lama
 * tetap tampil "Pemilik" padahal semua RPC sudah 401, dan gerbang tak pernah
 * muncul karena cache dianggap bukti login.)
 */
export const EVT_SESI_MATI = 'akun:sesi-mati';
let _suppressSesiMatiUntil = 0;   // logout yang disengaja → janganEVENT

export const ROLE_RANK = { kasir: 1, manajer: 2, owner: 3 };
export const ROLE_LABEL = { owner: 'Pemilik', manajer: 'Manajer', kasir: 'Kasir' };

// ── Outlet aktif (pilihan toko) ─────────────────────────────────────────────
// v222: outlet = BISNIS multi-perangkat. Satu akun boleh punya membership aktif
// di beberapa outlet (pegawai pindah kerja, multi-usaha). Pilihan toko disimpan
// di localStorage dan dikirim sebagai `p_outlet_id` ke RPC app_* — server
// menolak outlet yang tidak cocok dengan membership sesi (anti-nyasar lintas-bisnis).
const OUTLET_KEY = 'akunOutletAktifV1';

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
 * yang ternyata tidak cocok dengan membership sesi (ganti akun, membership
 * dicabut), server menolak `invalid_outlet` → hapus pilihan lama lalu query
 * ulang TANPA outlet supaya server mengembalikan daftar toko + flag
 * requires_outlet_pick (pemilih tampil lagi, anti-nyasar lintas-bisnis).
 * @param {string} [outletId]
 */
export async function muatAkses(outletId) {
  const sb = client(); if (!sb) return null;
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
    // Identitas SUDAH DIHAPUS (akun dihapus admin / data dibersihkan): gid
    // masih terbaca dari JWT (`current_global_identity_id()` ambil dari
    // app_metadata, tidak memverifikasi baris tabel), tapi baris
    // global_identities-nya sudah tidak ada → `wa` null (phone_e164 NOT NULL).
    // Server balas ok:true, jadi tanpa guard ini aplikasi tetap terbuka dengan
    // peran kosong tanpa penjelasan.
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
    await simpanCache(data);
    return data;
  } catch { return null; }
}

/**
 * Sesi tidak berlaku lagi → bersihkan state lokal & beri tahu UI.
 * (Cache + pilihan toko dihapus supaya tak ada peran basi tertinggal.)
 */
async function tandaiSesiMati(reason) {
  _access = null;
  try { await setSetting(CACHE_KEY, ''); } catch { /* abaikan */ }
  clearOutletPilihan();
  if (Date.now() < _suppressSesiMatiUntil) return;   // logout disengaja → UI sudah tahu
  try {
    window.dispatchEvent(new CustomEvent(EVT_SESI_MATI, { detail: { reason } }));
  } catch { /* abaikan */ }
}

// ── Grace offline (v222) ────────────────────────────────────────────────────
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
      // flowType pkce: OAuth Google (account-google.js) balik dengan ?code=
      // yang ditukar manual di callback; login WA+PIN tidak terpengaruh.
      { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce', storageKey: 'ksr_kaki5_session' } }
    );
    // Deteksi sesi mati (2026-11-10): Supabase memberitahu saat refresh token
    // tak sah / sesi dicabut dari perangkat lain → SIGNED_OUT. Tanpa listener
    // ini, cache akses lokal tetap hidup dan UI menampilkan peran basi
    // ("Pemilik") padahal server sudah menolak semua RPC.
    try {
      _client.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !session)) {
          // Jangan panggil API Supabase langsung di dalam callback (deadlock).
          setTimeout(() => { tandaiSesiMati(event); }, 0);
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

export function akunSiap() { return ready(); }
export function aksesMemori() { return _access; }

/**
 * Klien Supabase yang menyimpan SESI AKUN (`storageKey: ksr_kaki5_session`).
 * Dipakai license.sync.js untuk RPC `app_my_license` — klien anon bawaan
 * license.sync.js memakai storageKey berbeda, jadi JWT-nya BUKAN sesi akun.
 * Diekspor read-only (instance yang sama, bukan klien baru).
 */
export function akunKlien() { return client(); }

/** Muat cache lokal (boot, sebelum jaringan). Idempoten per sesi halaman. */
export async function muatCache() {
  if (_cacheLoaded) return _access;
  _cacheLoaded = true;
  try {
    const raw = await getSetting(CACHE_KEY, '');
    if (raw) _access = JSON.parse(raw);
  } catch { /* cache korup → abaikan, mulai dari kosong */ }
  return _access;
}

async function simpanCache(obj) {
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
  // Keputusan Amin 19 Des 2026: PIN tepat 6 digit di semua aplikasi.
  // PIN lama >6 digit tidak bisa masuk lagi dan harus reset lewat admin.
  if (!/^[0-9]{6}$/.test(String(pin || ''))) return { ok: false, reason: 'PIN harus tepat 6 digit angka. PIN lama yang lebih dari 6 digit tidak bisa dipakai lagi — reset PIN lewat chat WhatsApp admin.' };
  const { error } = await sb.auth.signInWithPassword({ email, password: pin });
  if (error) return { ok: false, reason: LOGIN_ERROR };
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
 * Daftar akun baru (2026-11-06): POST Edge Function `account-register` —
 * backend SAMA dengan situs mitra (auth user + global_identities + auto-taut
 * lisensi lama + kode referral). Hanya anon key; service role tetap di server.
 * Setelah sukses, pemanggil (account.ui.js) menjalankan masuk() untuk sesi.
 * Kontrak respons: 201 {ok,gid,...} / 400 invalid_* / 409 registration_conflict/weak_pin /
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
  if (!/^[0-9]{6}$/.test(pinv)) return { ok: false, code: 'invalid_pin', reason: 'PIN harus tepat 6 digit angka.' };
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
        code: String(data.code || (res.status === 409 ? 'registration_conflict' : 'failed')),
        reason: String(data.code === 'weak_pin'
          ? 'PIN itu terlalu mudah ditebak. Pilih 6 digit lain yang tidak berurutan atau berulang ya.'
          : data.code === 'registration_conflict' || res.status === 409
            ? 'Pendaftaran dengan nomor ini tidak bisa dilanjutkan. Kalau kamu sudah punya Akun Kasol, coba masuk ya.'
            : data.reason || 'Pendaftaran gagal. Coba lagi sebentar.'),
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
  // scope 'local' (2026-11-11): default supabase-js = 'global' → tombol "Keluar
  // Akun" di SATU perangkat ikut mencabut refresh token di perangkat lain
  // (mis. HP pelanggan yang masih dipakai). Keluar di sini = akhiri sesi
  // perangkat INI saja. "Keluar dari semua perangkat" punya jalurnya sendiri
  // (signOut({scope:'global'}) eksplisit dari dashboard mitra / Control).
  try { if (sb) await sb.auth.signOut({ scope: 'local' }); } catch { /* abaikan */ }
  await simpanCache(null);
  clearOutletPilihan(); // pilihan toko ikut terhapus (ganti akun ≠ pilihan lama)
}

// ── Gerbang login (layer pertama) ───────────────────────────────────────────
// v222: TIDAK ADA lagi akses anonim / "Pemilik perangkat tanpa akun".
// Semua pemakai WAJIB login/daftar. Gerbang tidak bisa dilewati (HARD_GATE),
// dan tautan khusus `#akses-perangkat` dari dashboard mitra TIDAK lagi
// mengizinkan masuk tanpa akun (fungsi applyAksesPerangkatLink dihapus).

// ── Kelola pegawai (ops di server dibatasi owner-only, scope outlet aktif) ──
export async function daftarPegawai() {
  const sb = client(); if (!sb) return { ok: false, reason: 'offline' };
  try {
    const params = { p_app_key: APP_KEY };
    const oid = outletTerpilih() || _access?.outlet_id;
    if (oid) params.p_outlet_id = oid;
    const { data, error } = await sb.rpc('app_list_members', params);
    if (error || !data) return { ok: false, reason: 'rpc' };
    return data; // { ok, role, outlet_id, members: [...] }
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

/**
 * Ubah NAMA pegawai (v225). Nomor WhatsApp TIDAK bisa diubah — nomor itu kunci
 * login; ganti nomor = hapus lalu tambah pegawai baru.
 * Server: RPC app_update_member (owner-only, scope outlet aktif) → menulis
 * global_identities.display_name, sumber yang sama dengan app_list_members.
 */
export async function ubahNamaPegawai(memberId, nama) {
  const sb = client(); if (!sb) return { ok: false, code: 'offline', reason: 'Perlu koneksi internet.' };
  const nm = String(nama || '').trim();
  if (nm.length < 2) return { ok: false, code: 'invalid_nama', reason: 'Nama minimal 2 huruf.' };
  try {
    const { data, error } = await sb.rpc('app_update_member', { p_member_id: memberId, p_nama: nm });
    if (error) return { ok: false, code: 'rpc', reason: error.message };
    return data || { ok: false, code: 'empty' };
  } catch { return { ok: false, code: 'network', reason: 'Gagal menghubungi server.' }; }
}

/**
 * Atur / ganti PIN pegawai (v225) — PIN = password akun login pegawai, jadi
 * TIDAK bisa ditulis dari klien (butuh service_role + Admin API Supabase).
 * Jalur satu-satunya = Edge Function `account-set-member-pin` dengan JWT sesi
 * PEMILIK yang sedang login (server memverifikasi owner + mengaitkan auth user).
 * Kontrak: 200 {ok,wa,gid,created} | 401 no_session | 403 forbidden |
 * 404 not_found | 400 invalid_pin | 409 auth_rejected | 429 | 500.
 */
export async function aturPinPegawai(memberId, pin) {
  const url = window.KASIRSOLO_SUPABASE_URL;
  const key = window.KASIRSOLO_SUPABASE_ANON_KEY;
  if (!ready() || !url || !key) return { ok: false, code: 'not_ready', reason: 'Akun belum tersedia di perangkat ini.' };
  const pinv = String(pin || '').trim();
  if (!/^[0-9]{6}$/.test(pinv)) return { ok: false, code: 'invalid_pin', reason: 'PIN harus tepat 6 digit angka.' };
  const s = await sesi();
  const token = s?.access_token;
  if (!token) return { ok: false, code: 'no_session', reason: 'Sesi pemilik tidak ditemukan. Masuk lagi dulu.' };
  try {
    const res = await fetch(`${String(url).replace(/\/$/, '')}/functions/v1/account-set-member-pin`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_id: memberId, pin: pinv }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        code: String(data.code || 'failed'),
        reason: String(data.reason || 'Gagal menyimpan PIN. Coba lagi.'),
      };
    }
    return { ok: true, created: !!data.created };
  } catch {
    return { ok: false, code: 'network', reason: 'Gagal menghubungi server. Periksa koneksi.' };
  }
}

// ── Peran & izin ────────────────────────────────────────────────────────────
/** Peran efektif:
 *  · role sesi AKTIF bila punya akses nyata (owner/manajer/kasir);
 *  · null saat BELUM login (v222: akses anonim DHAPUS — semua user wajib
 *    login/daftar, jadi tidak ada lagi "Pemilik perangkat" tanpa akun);
 *  · null bila SUDAH login tapi belum punya akses/membership — BUKAN owner:
 *    server menolak semua operasi owner (forbidden). */
export function peran() {
  if (_access && _access.has_access && ROLE_RANK[_access.role]) return _access.role;
  return null;
}

/** true bila peran sekarang >= tier. Peran null (login tanpa akses) = 0. */
export function boleh(tier) {
  const need = ROLE_RANK[tier] || 0;
  return (ROLE_RANK[peran()] || 0) >= need;
}

export function sudahLogin() {
  return !!(_access && _access.gid);
}

export function infoAkun() {
  return _access ? { ..._access } : null;
}