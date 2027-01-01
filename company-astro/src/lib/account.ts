/**
 * Akun Kasol untuk Company — pola sama dengan Mitra.
 * Satu akun WA + PIN untuk seluruh ekosistem. Browser hanya memakai anon key;
 * pendaftaran lewat Edge Function account-register (kunci server di server).
 * Nama akun adalah nama orang, bukan nama usaha.
 * Masuk satu pintu lewat account-login membawa token Turnstile
 * opsional (CAPTCHA, rencana keamanan 1 Jan 2027); grant langsung
 * hanya cadangan 404. Secret Turnstile tidak pernah ada di klien.
 */
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { accountUrl, accountAnonKey, accountReady } from './supabase-config';

export { accountUrl, accountAnonKey, accountReady };
const anonKey = accountAnonKey;

let _sb: SupabaseClient | null = null;
export function accountClient(): SupabaseClient | null {
  if (!accountReady) return null;
  if (!_sb) _sb = createClient(accountUrl, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'ksr_account_session' } });
  return _sb;
}
export function normWa(input: string): string | null {
  let v = String(input || '').replace(/[^0-9]/g, '');
  if (!v) return null;
  if (v.startsWith('0')) v = '62' + v.slice(1);
  else if (v.startsWith('8')) v = '62' + v;
  return v.length >= 9 && v.length <= 15 ? v : null;
}
export const emailForWa = (wa: string) => { const n = normWa(wa); return n ? `${n}@accounts.kasirsolo.local` : null; };
export const LOGIN_ERROR = 'Nomor WhatsApp atau PIN tidak valid. Periksa lagi nomornya — kalau lupa PIN, reset PIN lewat tautan di bawah ini.';

export interface HasilAkun {
  ok: boolean;
  code?: string;
  reason?: string;
}

const PESAN_CAPTCHA =
  'Verifikasi keamanan gagal atau sudah kedaluwarsa. Tunggu kotak verifikasi selesai, lalu coba masuk lagi ya.';
const PESAN_JARINGAN =
  'Tidak bisa menghubungi server akun. Periksa koneksi lalu coba lagi ya.';
const PESAN_BATAS =
  'Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi ya.';
const PESAN_SERVER = 'Login ditolak server. Coba lagi sebentar.';

function timeoutSignal(): AbortSignal | undefined {
  try {
    return AbortSignal.timeout(15000);
  } catch {
    return undefined;
  }
}

/** Simpan sesi dari balasan account-login ke storage yang sama
 *  (ksr_account_session, storageKey klien Supabase di atas), lalu
 *  setSession dicoba supaya getSession/auto-refresh hidup — pola
 *  sesi lama persis, sama seperti signInWithPassword menyimpannya. */
async function simpanSesi(data: Record<string, unknown>): Promise<boolean> {
  const sb = accountClient();
  if (!sb || typeof data.access_token !== 'string') return false;
  const expiresIn = typeof data.expires_in === 'number' ? data.expires_in : 3600;
  const stored = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    token_type: typeof data.token_type === 'string' ? data.token_type : 'bearer',
    expires_in: expiresIn,
    expires_at:
      typeof data.expires_at === 'number'
        ? data.expires_at
        : Math.floor(Date.now() / 1000) + expiresIn,
    user: data.user,
  };
  try {
    localStorage.setItem('ksr_account_session', JSON.stringify(stored));
  } catch {
    /* storage tak tersedia: setSession di bawah tetap dicoba */
  }
  try {
    await sb.auth.setSession({
      access_token: data.access_token,
      refresh_token: String(data.refresh_token || ''),
    });
  } catch {
    /* sesi manual di atas sudah cukup untuk getSession */
  }
  return true;
}

/**
 * Grant langsung lama — HANYA cadangan bila account-login 404 (belum
 * terdeploy di lingkungan ini, token belum terpakai). Token Turnstile
 * diteruskan options.captchaToken supaya jalur ini tidak langsung
 * ditolak begitu CAPTCHA aktif. Retry jaringan/5xx hanya tanpa
 * token: token sekali pakai tidak boleh dikirim ulang.
 */
async function grantCadangan(
  email: string,
  pin: string,
  captchaToken?: string,
): Promise<HasilAkun> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia. Coba lagi sebentar.' };
  const maksPercobaan = captchaToken ? 1 : 3;
  for (let attempt = 0; attempt < maksPercobaan; attempt++) {
    try {
      const { error } = await sb.auth.signInWithPassword({
        email,
        password: pin,
        ...(captchaToken ? { options: { captchaToken } } : {}),
      });
      if (!error) return { ok: true };
      const kode = String(
        (error as { code?: unknown }).code || '',
      );
      if (/captcha/i.test(`${error.message || ''} ${kode}`)) {
        return { ok: false, code: 'captcha_failed', reason: PESAN_CAPTCHA };
      }
      if (kode === 'over_request_rate_limit' || error.status === 429) {
        return { ok: false, code: 'rate_limited', reason: PESAN_BATAS };
      }
      const status = error.status ?? 0;
      if (status >= 400 && status < 500) {
        return { ok: false, code: kode || undefined, reason: LOGIN_ERROR };
      }
      /* status 0 (jaringan) / 5xx: boleh diulang hanya tanpa token,
         dibatasi maksPercobaan di atas. */
    } catch {
      /* jaringan: sama seperti status 0 di atas */
    }
    if (attempt < maksPercobaan - 1) {
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
  return { ok: false, code: 'network', reason: PESAN_JARINGAN };
}

/**
 * Masuk WA + PIN satu pintu lewat Edge Function account-login
 * (lockout progresif server + token Turnstile diteruskan ke Supabase
 * Auth). Tanpa token payload sama persis seperti lama, jadi login
 * tetap jalan selama CAPTCHA dashboard belum aktif dan widget gagal
 * dimuat tidak mengunci pengguna. Token sekali pakai: tidak ada
 * retry otomatis dengan token yang sama. Cadangan grant langsung
 * HANYA bila account-login 404 (token belum terpakai); 429/401/503
 * dari account-login TIDAK di-fallback (pagarnya bekerja /
 * fail-closed), dan Edge tidak menjawab = error jaringan spesifik,
 * bukan kirim ulang dan bukan jatuh ke grant langsung (token mungkin
 * sudah terpakai di server, lockout tidak boleh dilewati).
 * Pesan galat statis (bukan teks server) supaya peta EN di
 * keranjang.astro selalu kena.
 */
async function masukSatuPintu(
  wa: string,
  pin: string,
  captchaToken?: string,
): Promise<HasilAkun> {
  const sb = accountClient();
  const email = emailForWa(wa);
  if (!sb) return { ok: false, reason: 'Akun belum tersedia. Coba lagi sebentar.' };
  if (!email) return { ok: false, reason: LOGIN_ERROR };

  let res: Response;
  try {
    res = await fetch(`${accountUrl}/functions/v1/account-login`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        wa: normWa(wa) ?? wa,
        pin,
        ...(captchaToken ? { captchaToken } : {}),
      }),
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      signal: timeoutSignal(),
    });
  } catch {
    return { ok: false, code: 'network', reason: PESAN_JARINGAN };
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok && data.ok === true) {
    return (await simpanSesi(data))
      ? { ok: true }
      : { ok: false, code: 'network', reason: PESAN_SERVER };
  }
  if (res.status === 404) {
    return grantCadangan(email, pin, captchaToken);
  }
  const code = String(data.code || '');
  if (code === 'captcha_failed') {
    /* Bukan PIN salah: token basi/gagal. Form me-reset widget untuk
       token segar sebelum percobaan berikutnya. */
    return { ok: false, code, reason: PESAN_CAPTCHA };
  }
  if (code === 'locked' || code === 'rate_limited' || res.status === 429) {
    return { ok: false, code: code || 'rate_limited', reason: PESAN_BATAS };
  }
  if (code === 'invalid_credentials') {
    return { ok: false, code, reason: LOGIN_ERROR };
  }
  if (code === 'pin_reset_required') {
    return {
      ok: false,
      code,
      reason: 'PIN wajib tepat 6 digit angka. Reset PIN lewat chat admin KasirSolo ya.',
    };
  }
  if (code === 'origin_not_allowed') {
    return {
      ok: false,
      code,
      reason: 'Alamat halaman ini belum diizinkan server akun. Buka situs ini dari alamat resminya ya.',
    };
  }
  return { ok: false, code: code || undefined, reason: PESAN_SERVER };
}

export async function daftar(
  input: { wa: string; pin: string; nama: string },
  captchaToken?: string,
): Promise<HasilAkun> {
  const sb = accountClient();
  if (!sb) return { ok: false, reason: 'Akun belum tersedia. Coba lagi sebentar.' };
  const email = emailForWa(input.wa);
  if (!email) return { ok: false, reason: 'Nomor WhatsApp tidak valid.' };
  if (!/^[0-9]{6}$/.test(input.pin)) return { ok: false, reason: 'PIN harus tepat 6 digit angka.' };
  if (input.nama.trim().length < 2) return { ok: false, reason: 'Isi nama lengkap kamu.' };
  try {
    const res = await fetch(`${accountUrl}/functions/v1/account-register`, { method: 'POST', headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ wa: input.wa, pin: input.pin, nama: input.nama.trim() }) });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || !data.ok) return { ok: false, reason: String(data.reason || (res.status === 409 ? 'Nomor ini sudah punya akun. Coba masuk.' : 'Pendaftaran gagal. Coba lagi sebentar.')) };
    /* account-register sendiri tidak kena CAPTCHA (Admin API); token
       form daftar diteruskan ke masuk otomatis satu pintu. */
    const login = await masukSatuPintu(input.wa, input.pin, captchaToken);
    if (login.ok) return { ok: true };
    // Akun sudah terbuat; user tinggal masuk manual (jangan daftar
    // ulang). Gagal verifikasi disebut apa adanya, bukan PIN salah.
    return login.code === 'captcha_failed'
      ? {
          ok: false,
          code: 'created_login_failed',
          reason: 'Akunmu sudah jadi, tapi verifikasi keamanan untuk masuk otomatis gagal atau sudah kedaluwarsa. Masuk manual dengan mode Masuk ya, jangan daftar ulang.',
        }
      : { ok: false, code: 'created_login_failed', reason: 'Akun dibuat, tapi masuk otomatis gagal. Coba masuk manual.' };
  } catch { return { ok: false, code: 'network', reason: 'Gagal menghubungi server. Periksa koneksi.' }; }
}
export async function masuk(
  wa: string,
  pin: string,
  captchaToken?: string,
): Promise<HasilAkun> {
  return masukSatuPintu(wa, pin, captchaToken);
}
export async function keluar() { await accountClient()?.auth.signOut({ scope: 'local' }).catch(() => {}); }
export async function sesiSekarang(): Promise<Session | null> { const sb = accountClient(); if (!sb) return null; const { data } = await sb.auth.getSession(); return data.session ?? null; }

async function rpcSafe<T = unknown>(sb: SupabaseClient, fn: string) {
  const call = () => (sb.rpc as unknown as (f: string, a: Record<string, unknown>) => Promise<{ data: T | null; error: unknown }>)(fn, {});
  let r = await call();
  if (r.error) { await new Promise((res) => setTimeout(res, 1200)); r = await call(); }
  return r;
}
export interface ProfilAkun { nama: string | null; wa: string | null; avatarUrl: string | null; licenseCount: number; mitraCode: string | null; }
export async function profil(): Promise<ProfilAkun | null> {
  const sb = accountClient(); if (!sb) return null;
  const { data, error } = await rpcSafe<Record<string, unknown>>(sb, 'account_my_profile');
  if (error || !data || data.ok === false) return null;
  const m = data.mitra as Record<string, unknown> | null;
  return { nama: (data.nama as string) ?? null, wa: (data.wa as string) ?? null, avatarUrl: (data.avatar_url as string) ?? null, licenseCount: Number(data.license_count || 0), mitraCode: m?.code ? String(m.code) : null };
}
export interface AplikasiAkun { appKey: string; namaProduk: string | null; licenseStatus: string | null; usaha: string | null; }
export async function aplikasiSaya(): Promise<AplikasiAkun[]> {
  const sb = accountClient(); if (!sb) return [];
  const { data, error } = await sb.rpc('account_my_apps');
  if (error || !Array.isArray(data)) return [];
  return (data as Array<Record<string, unknown>>).map((r) => ({ appKey: String(r.app_key || ''), namaProduk: (r.nama_produk as string) ?? null, licenseStatus: (r.license_status as string) ?? null, usaha: (r.usaha as string) ?? null }));
}
