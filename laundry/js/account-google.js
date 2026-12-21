// ==================== AKUN GOOGLE — LAUNDRY (lapisan data, tanpa DOM) ====================
// Google = cara masuk TAMBAHAN ke Akun Kasol yang sama (WA + PIN tetap
// sumber lisensi/peran). Kontrak: docs/GOOGLE-AKUN-KASOL.md; pola terbukti
// Mitra (mitra/src/features/akun-google/data/google-account.ts).
// SQL + Edge Function `account-google` sudah produksi 21 Des 2026.
//
// Batas server saat ini (functions/account-google/index.ts): action
// `status`/`taut`/`putus` hanya menerima sesi Google; sesi WA yang memanggil
// status/putus dibalas `bukan_sesi_google`. `buat-token` sebaliknya hanya
// sesi WA (`perlu_login_wa` bila bukan). Klien tidak menebak status tautan
// dari email — email Google tidak pernah mencocokkan akun WA otomatis.
//
// App offline: Google hanya online di gerbang login / Pengaturan. Mode
// perangkat & grace offline tidak berubah.
import { akunKlien, akunSiap, keluarLokalSaja } from './account.js';
import { ACCOUNT_SESSION_KEY } from './storage-policy.js';

// Token taut + penanda "perlu taut sesudah WA" hanya di sessionStorage
// (hilang saat tab/aplikasi ditutup, tidak pernah permanen). Token server
// sekali pakai, kedaluwarsa 10 menit; salinan lokal ikut dibersihkan
// sesudah dipakai / gagal / kedaluwarsa.
const KUNCI_TOKEN = 'ksr_laundry_google_token_taut';
const KUNCI_PERLU_TAUT = 'ksr_laundry_google_perlu_taut';
const TOKEN_UMUR_MS = 10 * 60 * 1000;

function simpanSession(kunci, nilai) {
  try {
    if (nilai === null) sessionStorage.removeItem(kunci);
    else sessionStorage.setItem(kunci, nilai);
  } catch { /* sessionStorage bisa diblokir; alur WA tetap jalan */ }
}
function ambilSession(kunci) {
  try { return sessionStorage.getItem(kunci); } catch { return null; }
}

export function simpanTokenTaut(token) {
  simpanSession(KUNCI_TOKEN, JSON.stringify({ token: String(token), exp: Date.now() + TOKEN_UMUR_MS }));
}
/** Ambil token taut tersimpan; kedaluwarsa/rusak = dibersihkan, balik null. */
export function ambilTokenTaut() {
  const raw = ambilSession(KUNCI_TOKEN);
  if (!raw) return null;
  try {
    const isi = JSON.parse(raw);
    if (!isi?.token || !isi?.exp || Date.now() > Number(isi.exp)) {
      simpanSession(KUNCI_TOKEN, null);
      return null;
    }
    return String(isi.token);
  } catch {
    simpanSession(KUNCI_TOKEN, null);
    return null;
  }
}
export function hapusTokenTaut() { simpanSession(KUNCI_TOKEN, null); }
export function tandaiPerluTaut(ya) { simpanSession(KUNCI_PERLU_TAUT, ya ? '1' : null); }
export function perluTautSesudahWa() { return ambilSession(KUNCI_PERLU_TAUT) === '1'; }

/** URL kembali OAuth: halaman ini sendiri, tanpa query/hash sisa. */
export function urlKembaliGoogle() {
  return location.origin + location.pathname;
}

/**
 * Mulai OAuth Google (scope hanya openid/email/profile, selalu pilih akun
 * supaya akun bersama tidak diam-diam terpakai). Sukses = browser pindah
 * ke Google; balik {ok:false, reason} hanya bila gagal mulai.
 */
export async function masukGoogle() {
  const sb = akunKlien();
  if (!sb || !akunSiap()) return { ok: false, code: 'not_ready', reason: 'Tahap mulai Google: akun belum tersedia di perangkat ini. Masuk dengan WhatsApp + PIN dulu.' };
  if (!navigator.onLine) return { ok: false, code: 'offline', reason: 'Tahap mulai Google: perangkat sedang offline. Masuk dengan Google perlu internet — sambungkan dulu, atau masuk dengan WhatsApp + PIN.' };
  try {
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: urlKembaliGoogle(), scopes: 'openid email profile', queryParams: { prompt: 'select_account' } },
    });
    return error
      ? { ok: false, code: 'oauth_start', reason: `Tahap mulai Google: Google menolak membuka halaman masuk (${error.message}). Coba lagi sebentar, atau masuk dengan WhatsApp + PIN.` }
      : { ok: true };
  } catch (e) {
    return { ok: false, code: 'network', reason: `Tahap mulai Google: tidak bisa menghubungi server (${e?.message || 'jaringan putus'}). Periksa koneksi lalu coba lagi.` };
  }
}

/**
 * Panggil Edge Function account-google dengan sesi yang sedang hidup.
 * Balik selalu objek {ok, code?, linked?, gid?, email?, token?} —
 * kegagalan jaringan/server dibedakan kodenya supaya UI bisa menyebut
 * tahap + penyebab, bukan pesan generik.
 */
async function panggilGoogle(action, token) {
  const sb = akunKlien();
  if (!sb || !akunSiap()) return { ok: false, code: 'not_ready' };
  if (!navigator.onLine) return { ok: false, code: 'offline' };
  let jwt = null;
  try {
    const { data } = await sb.auth.getSession();
    jwt = data?.session?.access_token || null;
  } catch { /* sesi lokal tak terbaca → no_session di bawah */ }
  if (!jwt) return { ok: false, code: 'no_session' };
  try {
    const url = String(window.KASIRSOLO_SUPABASE_URL || '').replace(/\/$/, '');
    const res = await fetch(`${url}/functions/v1/account-google`, {
      method: 'POST',
      headers: {
        apikey: window.KASIRSOLO_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${jwt}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(token ? { action, token } : { action }),
      credentials: 'omit',
      cache: 'no-store',
    });
    const isi = await res.json().catch(() => null);
    if (!isi || typeof isi !== 'object') return { ok: false, code: 'server_error', status: res.status };
    if (!res.ok && isi.ok !== false) return { ...isi, ok: false, code: isi.code || 'server_error', status: res.status };
    return isi;
  } catch {
    return { ok: false, code: 'network' };
  }
}
export const statusGoogle = () => panggilGoogle('status');            // sesi Google
export const buatTokenTautGoogle = () => panggilGoogle('buat-token'); // sesi WA+PIN
export const tautGoogle = (token) => panggilGoogle('taut', token);    // sesi Google
export const putusGoogle = () => panggilGoogle('putus');              // sesi Google

/**
 * Tangkap callback OAuth saat boot. Klien akun memakai
 * detectSessionInUrl:false, jadi sesi dari redirect dipasang manual:
 * implicit (#access_token) maupun PKCE (?code=). Token/code/error di URL
 * selalu dibersihkan dari address bar, apa pun hasilnya.
 * Balik: 'callback' | 'error' | null (URL bukan callback Google).
 */
export async function tangkapCallbackGoogle() {
  const sb = akunKlien();
  if (!sb) return null;
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(location.search);
  const accessToken = hash.get('access_token');
  const refreshToken = hash.get('refresh_token');
  const code = query.get('code');
  const oauthError = hash.get('error_description') || query.get('error_description')
    || hash.get('error') || query.get('error');
  if (!accessToken && !code && !oauthError) return null;
  query.delete('code');
  query.delete('error');
  query.delete('error_description');
  const bersih = location.pathname + (query.toString() ? `?${query}` : '');
  try { history.replaceState(null, '', bersih); } catch { /* abaikan */ }
  if (oauthError) return 'error';
  try {
    if (accessToken && refreshToken) {
      const { error } = await sb.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      return error ? 'error' : 'callback';
    }
    if (code) {
      const { error } = await sb.auth.exchangeCodeForSession(code);
      return error ? 'error' : 'callback';
    }
  } catch { return 'error'; }
  return 'error';
}

/** True bila sesi tersimpan adalah sesi Google (bukan WA+PIN). */
export async function sesiAdalahGoogle() {
  const sb = akunKlien();
  if (!sb) return false;
  try {
    const { data } = await sb.auth.getSession();
    const user = data?.session?.user;
    if (!user) return false;
    const meta = user.app_metadata || {};
    if (meta.provider === 'google') return true;
    if (Array.isArray(meta.providers) && meta.providers.includes('google')) return true;
    return (user.identities || []).some((i) => i.provider === 'google');
  } catch { return false; }
}

/** JWT baru sesudah taut (app_metadata.gid hanya ada di token baru). */
export async function segarkanSesi() {
  try { await akunKlien()?.auth.refreshSession(); }
  catch { /* sesi lama tetap dipakai; current_global_identity_id punya fallback tautan */ }
}

/**
 * Keluar lokal saja: sesi Google belum tertaut / sesudah putus tidak boleh
 * menggantung seolah sudah masuk. Cache peran + pilihan toko ikut
 * dibersihkan (account.js), event "sesi mati" ditekan karena UI yang
 * menangani gerbang + pesannya sendiri.
 */
export async function keluarLokalGoogle() {
  await keluarLokalSaja();
  try { localStorage.removeItem(ACCOUNT_SESSION_KEY); } catch { /* abaikan */ }
}
