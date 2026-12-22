/**
 * Konfigurasi Supabase publik Company — URL + anon/publishable key saja.
 * Dipisah dari lib/account.ts supaya halaman yang hanya membaca data
 * publik (katalog beranda, komentar, sidebar) tidak ikut menarik
 * bundle @supabase/supabase-js (~220 KB) yang hanya dibutuhkan
 * fitur akun. Nilai diisi astro.config.mjs lewat define dari env;
 * secret/service-role tidak pernah masuk sini.
 */
declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;
const buildUrl = typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__;
const buildAnon = typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined' ? '' : __MKS_SUPABASE_ANON_KEY__;
export const accountUrl = (buildUrl || (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) || '').replace(/\/$/, '');
export const accountAnonKey = buildAnon || (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) || '';
export const accountReady = Boolean(accountUrl && accountAnonKey);
