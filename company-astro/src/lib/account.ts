/**
 * Akun Kasol untuk Company — pola sama dengan Mitra.
 * Satu akun WA + PIN untuk seluruh ekosistem. Browser hanya memakai anon key;
 * pendaftaran lewat Edge Function account-register (kunci server di server).
 * Nama akun adalah nama orang, bukan nama usaha.
 */
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;
const buildUrl = typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__;
const buildAnon = typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined' ? '' : __MKS_SUPABASE_ANON_KEY__;
export const accountUrl = (buildUrl || (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) || '').replace(/\/$/, '');
const anonKey = buildAnon || (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) || '';
export const accountAnonKey = anonKey;
export const accountReady = Boolean(accountUrl && anonKey);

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

export async function daftar(input: { wa: string; pin: string; nama: string }) {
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
    const login = await sb.auth.signInWithPassword({ email, password: input.pin });
    return login.error ? { ok: false, reason: 'Akun dibuat, tapi masuk otomatis gagal. Coba masuk manual.' } : { ok: true };
  } catch { return { ok: false, reason: 'Gagal menghubungi server. Periksa koneksi.' }; }
}
export async function masuk(wa: string, pin: string) {
  const sb = accountClient(); const email = emailForWa(wa);
  if (!sb || !email) return { ok: false, reason: LOGIN_ERROR };
  const { error } = await sb.auth.signInWithPassword({ email, password: pin });
  return error ? { ok: false, reason: LOGIN_ERROR } : { ok: true };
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
