/**
 * POST /api/berhenti-langganan — berhenti langganan artikel {token}.
 * Token mentah dari tautan email di-hash di database (RPC
 * berhenti_langganan_artikel, docs/sql/langganan-artikel.sql);
 * daftar email tidak pernah terbuka. Respons SELALU generik
 * sukses untuk token berformat valid — tidak membocorkan email
 * ada/tidak, token cocok/tidak, atau sudah berhenti sebelumnya.
 * RPC/tabel belum dibuat (SQL menunggu ijin Amin) -> 503 jujur.
 */
import type { APIRoute } from 'astro';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const URL_SB = (env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL')).replace(/\/$/, '');
const ANON = env('PUBLIC_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY');
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const GENERIK = { ok: true, message: 'Permintaan berhenti langganan sudah kami terima. Kalau emailmu terdaftar, kiriman artikel baru berhenti mulai sekarang.' };

export const POST: APIRoute = async ({ request }) => {
  let body: { token?: unknown };
  try { body = await request.json(); } catch { return json(400, { ok: false, error: 'body', message: 'Data tidak terbaca.' }); }
  const token = typeof body.token === 'string' ? body.token.trim().slice(0, 200) : '';
  if (token.length < 16)
    return json(400, { ok: false, error: 'token', message: 'Tautan berhenti langganan tidak lengkap. Buka tautan persis dari email artikel terbaru.' });
  if (!URL_SB || !ANON)
    return json(503, { ok: false, error: 'langganan_belum_aktif', message: 'Berhenti langganan belum aktif, coba lagi nanti.' });
  const res = await fetch(`${URL_SB}/rest/v1/rpc/berhenti_langganan_artikel`, {
    method: 'POST',
    headers: { apikey: ANON, authorization: `Bearer ${ANON}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_token: token }),
  }).catch(() => null);
  if (!res) return json(502, { ok: false, error: 'jaringan', message: 'Koneksi ke server gagal, coba lagi.' });
  if (res.ok) return json(200, GENERIK);
  const teks = await res.text().catch(() => '');
  if (res.status === 404 || teks.includes('PGRST202') || teks.includes('42P01'))
    return json(503, { ok: false, error: 'langganan_belum_aktif', message: 'Berhenti langganan belum aktif, coba lagi nanti.' });
  return json(502, { ok: false, error: 'proses', message: 'Permintaan belum bisa diproses, coba lagi.' });
};
