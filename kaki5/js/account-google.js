/**
 * Hubungkan / Masuk dengan Google untuk Akun Kasol di kaki5 (tanpa DOM).
 * =============================================================================
 * Kontrak: docs/GOOGLE-AKUN-KASOL.md. Google = cara masuk TAMBAHAN, bukan
 * akun baru: satu Akun Kasol (WA + PIN tepat 6 digit) tetap sumber
 * lisensi/peran. Email Google TIDAK pernah dicocokkan otomatis ke akun WA.
 *
 * Alur penautan (bukti dua sisi):
 *   sesi WA+PIN -> Edge Function account-google {action:'buat-token'}
 *   -> token sekali pakai 10 menit disimpan sessionStorage
 *   -> OAuth Google (Supabase Auth PKCE, redirect balik ke origin ini)
 *   -> callback {action:'taut', token} dengan sesi Google.
 * Gerbang login: OAuth Google -> callback {action:'status'}; tertaut =
 * sesi dipakai masuk seperti biasa, belum tertaut = diarahkan masuk/daftar
 * WA+PIN dulu lalu hubungkan dari dalam akun (tidak dibuatkan akun terpisah).
 * Putus tautan: {action:'putus'} (server mensyaratkan sesi Google).
 *
 * App offline: Google hanya jalan online di gerbang login / area akun.
 * Mode offline & data perangkat tidak berubah sama sekali.
 */
import { akunKlien, akunSiap } from './account.js';

const KUNCI_TOKEN = 'ksr_kaki5_google_token_taut';
const KUNCI_PUTUS = 'ksr_kaki5_google_putus_tertunda';
const KUNCI_EMAIL = 'ksr_kaki5_google_email';

/** Redirect balik OAuth = origin + path saat ini (live kaki5 / dev lokal). */
export function redirectGoogle() {
  return location.origin + location.pathname;
}

function simpanSesi(kunci, nilai) {
  try {
    if (nilai === null) sessionStorage.removeItem(kunci);
    else sessionStorage.setItem(kunci, nilai);
  } catch { /* sessionStorage bisa diblokir (sandbox) — alur WA tetap jalan */ }
}
function ambilSesi(kunci) {
  try { return sessionStorage.getItem(kunci); } catch { return null; }
}

/** Token taut sementara: simpan beserta kedaluwarsa, hapus sesudah tebus/gagal. */
export function simpanTokenTaut(token, expiresInDetik) {
  const exp = Date.now() + Math.max(60, Number(expiresInDetik || 600)) * 1000;
  simpanSesi(KUNCI_TOKEN, JSON.stringify({ token: String(token), exp }));
}
export function ambilTokenTaut() {
  try {
    const raw = ambilSesi(KUNCI_TOKEN);
    if (!raw) return null;
    const { token, exp } = JSON.parse(raw);
    if (!token || Date.now() > Number(exp || 0)) { simpanSesi(KUNCI_TOKEN, null); return null; }
    return String(token);
  } catch { simpanSesi(KUNCI_TOKEN, null); return null; }
}
export function hapusTokenTaut() { simpanSesi(KUNCI_TOKEN, null); }

export function tandaiPutusTertunda(on) { simpanSesi(KUNCI_PUTUS, on ? '1' : null); }
export function putusTertunda() { return ambilSesi(KUNCI_PUTUS) === '1'; }

/**
 * Penanda lokal email Google tertaut (hanya tampilan status di area akun
 * saat sesi WA — server hanya menjawab status untuk sesi Google).
 * Bukan bukti otorisasi; server tetap sumber kebenaran tautan.
 */
export function simpanEmailGoogle(email) {
  try {
    if (email) localStorage.setItem(KUNCI_EMAIL, String(email));
    else localStorage.removeItem(KUNCI_EMAIL);
  } catch { /* abaikan */ }
}
export function emailGoogleTersimpan() {
  try { return localStorage.getItem(KUNCI_EMAIL) || null; } catch { return null; }
}

/** Mulai OAuth Google (PKCE). Sukses = browser pindah ke Google. */
export async function mulaiGoogle() {
  const sb = akunKlien();
  if (!sb || !akunSiap()) return { ok: false, code: 'not_ready', reason: 'Akun belum tersedia di perangkat ini.' };
  if (!navigator.onLine) return { ok: false, code: 'offline', reason: 'Masuk dengan Google perlu internet. Periksa koneksi, atau masuk dengan WhatsApp + PIN.' };
  try {
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectGoogle(),
        scopes: 'openid email profile',
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) return { ok: false, code: 'oauth_gagal', reason: 'Google menolak mulai masuk: ' + error.message };
    return { ok: true };
  } catch {
    return { ok: false, code: 'network', reason: 'Gagal menghubungi Google. Periksa koneksi lalu coba lagi.' };
  }
}

async function panggilGoogle(action, token) {
  const url = window.KASIRSOLO_SUPABASE_URL;
  const key = window.KASIRSOLO_SUPABASE_ANON_KEY;
  const sb = akunKlien();
  if (!sb || !url || !key) return { ok: false, code: 'not_ready' };
  let jwt = null;
  try { const { data } = await sb.auth.getSession(); jwt = data.session?.access_token || null; } catch { /* abaikan */ }
  if (!jwt) return { ok: false, code: 'no_session' };
  if (!navigator.onLine) return { ok: false, code: 'offline' };
  try {
    const res = await fetch(`${String(url).replace(/\/$/, '')}/functions/v1/account-google`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(token ? { action, token } : { action }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok && data.ok === undefined) data.ok = false;
    if (!data.code && !res.ok) data.code = 'server_error';
    return data;
  } catch {
    // TypeError fetch = jaringan putus ATAU origin aplikasi ini belum
    // diizinkan server penautan (CORS). Jujur dua-duanya, jangan tebak.
    return { ok: false, code: 'network' };
  }
}

export const statusGoogle = () => panggilGoogle('status');
export const buatTokenTautGoogle = () => panggilGoogle('buat-token'); // sesi WA+PIN
export const tautGoogle = (token) => panggilGoogle('taut', token);    // sesi Google
export const putusGoogle = () => panggilGoogle('putus');               // sesi Google

/**
 * Tangkap callback OAuth Google. Klien akun memakai detectSessionInUrl:false,
 * jadi sesi dari redirect dipasang manual: PKCE (?code=) maupun implicit
 * (#access_token). Token/code di URL langsung dibersihkan dari address bar.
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
  const oauthError = hash.get('error_description') || query.get('error_description');
  if (!accessToken && !code && !oauthError) return null;
  query.delete('code');
  query.delete('error');
  query.delete('error_description');
  try { history.replaceState(null, '', location.pathname + (query.toString() ? `?${query}` : '')); } catch { /* abaikan */ }
  if (oauthError) return 'error';
  try {
    if (code) {
      const { error } = await sb.auth.exchangeCodeForSession(code);
      return error ? 'error' : 'callback';
    }
    if (accessToken && refreshToken) {
      const { error } = await sb.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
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
    const user = data.session?.user;
    if (!user) return false;
    const meta = user.app_metadata || {};
    if (meta.provider === 'google') return true;
    if (Array.isArray(meta.providers) && meta.providers.includes('google')) return true;
    return (user.identities || []).some((i) => i.provider === 'google');
  } catch { return false; }
}

/** Email sesi saat ini (untuk status tertaut sesudah taut berhasil). */
export async function emailSesi() {
  const sb = akunKlien();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getSession();
    return data.session?.user?.email || null;
  } catch { return null; }
}

/** JWT baru sesudah taut (app_metadata.gid hanya ada di token baru). */
export async function segarkanSesi() {
  try { await akunKlien()?.auth.refreshSession(); } catch { /* sesi lama tetap dipakai */ }
}

/** Pesan bahasa pedagang per kode server — spesifik penyebabnya. */
export function pesanGoogle(code) {
  switch (code) {
    case 'offline': return 'Perlu internet untuk urusan Google. Periksa koneksi dulu ya.';
    case 'network': return 'Server penautan Google belum bisa dihubungi dari aplikasi ini. Periksa koneksi; kalau tetap gagal, server belum mengizinkan aplikasi ini — hubungi admin.';
    case 'no_session':
    case 'session_invalid': return 'Sesi masuk sudah berakhir. Masuk lagi dulu, lalu coba lagi.';
    case 'perlu_login_wa': return 'Hubungkan Google harus dari akun yang masuk dengan WhatsApp + PIN. Keluar lalu masuk pakai WhatsApp + PIN dulu ya.';
    case 'bukan_sesi_google': return 'Putus tautan harus dibuktikan lewat akun Google-nya. Kami alihkan ke Google sebentar.';
    case 'token_kosong':
    case 'token_expired':
    case 'token_invalid':
    case 'token_used': return 'Penautan Google kedaluwarsa (batas 10 menit). Ulangi dari tombol Hubungkan Google ya.';
    case 'already_linked_other': return 'Akun Google ini sudah tertaut ke Akun Kasol lain. Pakai akun Google lain, atau putuskan dulu dari akun itu.';
    case 'not_ready': return 'Akun belum tersedia di perangkat ini.';
    default: return 'Urusan Google gagal di server. Coba lagi sebentar; kalau tetap gagal, hubungi admin.';
  }
}
