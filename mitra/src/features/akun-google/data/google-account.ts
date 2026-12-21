/**
 * Masuk dengan Google untuk Akun Kasol — data layer fitur akun-google.
 * Koreksi Amin 21 Des 2026: pengguna Google baru langsung dibuatkan
 * Akun Kasol + masuk dashboard, WA dilengkapi belakangan di Profil.
 * Akun WA existing tetap bisa menautkan Google via token.
 * Kontrak: docs/GOOGLE-AKUN-KASOL.md (SQL + Edge Function produksi).
 */
import { accountAnonKey, accountClient, accountReady, accountUrl } from '../../../lib/supabase-client';

export interface HasilGoogle {
  ok: boolean;
  code?: string;
  linked?: boolean;
  gid?: string | null;
  email?: string | null;
  token?: string;
  baru?: boolean;
  wa?: string | null;
  perlu_wa?: boolean;
  wa_login?: boolean;
  referral_code?: string | null;
  reason?: string;
}

export async function masukGoogle(redirectTo = location.href): Promise<{ ok: boolean; reason?: string }> {
  const sb = accountClient();
  if (!sb || !accountReady) return { ok: false, reason: 'Akun belum tersedia di server ini.' };
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, scopes: 'openid email profile', queryParams: { prompt: 'select_account' } },
  });
  return error ? { ok: false, reason: `Google menolak mulai masuk: ${error.message}` } : { ok: true };
}

async function panggil(action: string, token?: string, jwtOverride?: string, ekstra?: Record<string, unknown>): Promise<HasilGoogle> {
  const sb = accountClient();
  const { data } = (await sb?.auth.getSession()) ?? { data: { session: null } };
  const jwt = jwtOverride || data.session?.access_token;
  if (!jwt) return { ok: false, code: 'no_session' };
  try {
    const res = await fetch(`${accountUrl.replace(/\/$/, '')}/functions/v1/account-google`, {
      method: 'POST',
      headers: { apikey: accountAnonKey, Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, token, ...ekstra }),
    });
    return (await res.json().catch(() => ({ ok: false, code: 'server_error' }))) as HasilGoogle;
  } catch {
    return { ok: false, code: 'network' };
  }
}
export const statusGoogle = () => panggil('status');
export const buatTokenTautGoogle = () => panggil('buat-token'); // saat sesi WA+PIN
export const tautGoogle = (token: string, jwtGoogle?: string) => panggil('taut', token, jwtGoogle); // sesi Google / JWT Google tersimpan
export async function jwtSesiGoogle(): Promise<string | null> {
  const { data } = (await accountClient()?.auth.getSession()) ?? { data: { session: null } };
  return data.session?.access_token ?? null;
}
export const putusGoogle = () => panggil('putus');
export const buatAkunGoogle = () => panggil('buat-akun'); // langsung dashboard, WA belakangan
export const lengkapiWaGoogle = (wa: string, pin?: string) =>
  panggil('lengkapi-wa', undefined, undefined, { wa, pin: pin || undefined });

/**
 * Tangkap callback OAuth Google. Klien bersama memakai
 * detectSessionInUrl:false, jadi sesi dari redirect harus dipasang
 * manual: implicit (#access_token) maupun PKCE (?code=). Token di URL
 * langsung dibersihkan dari address bar sesudahnya.
 * Balik: 'callback' bila ada callback diproses, 'error' bila gagal,
 * null bila URL bukan callback Google.
 */
export async function tangkapCallbackGoogle(): Promise<'callback' | 'error' | null> {
  const sb = accountClient();
  if (!sb) return null;
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(location.search);
  const accessToken = hash.get('access_token');
  const refreshToken = hash.get('refresh_token');
  const code = query.get('code');
  const oauthError = hash.get('error_description') || query.get('error_description');
  if (!accessToken && !code && !oauthError) return null;
  // Bersihkan token/code dari URL apa pun hasilnya.
  query.delete('code');
  query.delete('error');
  query.delete('error_description');
  const bersih = location.pathname + (query.toString() ? `?${query}` : '');
  history.replaceState(null, '', bersih);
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
  } catch {
    return 'error';
  }
  return 'error';
}

/** True bila sesi tersimpan adalah sesi Google (bukan WA+PIN/email). */
export async function sesiAdalahGoogle(): Promise<boolean> {
  const sb = accountClient();
  if (!sb) return false;
  const { data } = await sb.auth.getSession();
  const user = data.session?.user;
  if (!user) return false;
  const meta = user.app_metadata ?? {};
  if (meta.provider === 'google') return true;
  if (Array.isArray(meta.providers) && meta.providers.includes('google')) return true;
  return (user.identities ?? []).some((i) => i.provider === 'google');
}

/** Ambil JWT baru (app_metadata.gid sesudah taut hanya ada di token baru). */
export async function segarkanSesi(): Promise<void> {
  try {
    await accountClient()?.auth.refreshSession();
  } catch {
    /* sesi lama tetap dipakai; current_global_identity_id punya fallback links */
  }
}

/** Keluar lokal saja (sesi Google belum tertaut tidak boleh menggantung). */
export async function keluarLokal(): Promise<void> {
  await Promise.race([
    accountClient()?.auth.signOut({ scope: 'local' }).catch(() => {}),
    new Promise((r) => setTimeout(r, 1500)),
  ]);
  try { localStorage.removeItem('ksr_account_session'); } catch { /* abaikan */ }
}
