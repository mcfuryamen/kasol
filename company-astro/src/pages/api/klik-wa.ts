/**
 * POST /api/klik-wa — catat klik WhatsApp {path, tombol}.
 * Tanpa data pribadi (tanpa IP, tanpa nomor, tanpa identitas).
 * Tabel public.klik_whatsapp (docs/sql/klik-whatsapp.sql,
 * SQL belum dijalankan) -> tetap 204 diam, klik WA tidak
 * pernah diganggu pencatatan.
 */
import type { APIRoute } from 'astro';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const URL_SB = (env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL')).replace(/\/$/, '');
const ANON = env('PUBLIC_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY');

export const POST: APIRoute = async ({ request }) => {
  const diam = new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  let body: { path?: unknown; tombol?: unknown };
  try { body = await request.json(); } catch { return diam; }
  const path = typeof body.path === 'string' ? body.path.slice(0, 200) : '';
  const tombol = typeof body.tombol === 'string' ? body.tombol.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  if (!path.startsWith('/') || !tombol || !URL_SB || !ANON) return diam;
  await fetch(`${URL_SB}/rest/v1/klik_whatsapp`, {
    method: 'POST',
    headers: { apikey: ANON, authorization: `Bearer ${ANON}`, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify({ path, tombol }),
  }).catch(() => null);
  return diam;
};
