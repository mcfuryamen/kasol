/**
 * Fondasi data Supabase Akun Kasol — satu klien browser (anon key) untuk
 * seluruh fitur. Layer data fitur (mis. features/profil/data) mengimpor
 * dari sini; visual/logic tidak membuat klien sendiri.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;

const buildUrl = typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__;
const buildAnon = typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined' ? '' : __MKS_SUPABASE_ANON_KEY__;

export const accountUrl = (
  buildUrl || (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) || ''
).replace(/\/$/, '');
const anonKey =
  buildAnon || (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) || '';

/** Kunci publik (anon) — dipakai katalog.ts membaca katalog tayang. */
export const accountAnonKey = anonKey;

/** False = akun belum bisa dipakai (env belum diset) — UI harus menampilkan
 *  keadaan "belum siap", bukan error. */
export const accountReady = Boolean(accountUrl && anonKey);

let _sb: SupabaseClient | null = null;

export function accountClient(): SupabaseClient | null {
  if (!accountReady) return null;
  if (!_sb) {
    _sb = createClient(accountUrl, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'ksr_account_session',
      },
    });
  }
  return _sb;
}

/**
 * Panggil RPC dengan 1x retry.
 * Tiba setelah login, PostgREST kadang balas 401 "JWT issued at future" karena
 * selisih beberapa detik jam server — gejalanya sesaat, sesi tetap sah.
 * Retry sekali setelah jeda pendek supaya profil/foto tetap kebaca.
 */
export async function rpcSafe<T = unknown>(
  sb: SupabaseClient,
  fn: string,
  args?: Record<string, unknown>
): Promise<{ data: T | null; error: unknown }> {
  const call = () => (
    sb.rpc as unknown as (
      f: string,
      a: Record<string, unknown>
    ) => Promise<{ data: T | null; error: unknown }>
  )(fn, args ?? {});
  let r = await call();
  if (r.error) {
    await new Promise((res) => setTimeout(res, 1200));
    r = await call();
  }
  return r;
}
