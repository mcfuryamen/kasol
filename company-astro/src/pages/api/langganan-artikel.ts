/**
 * POST /api/langganan-artikel — langganan artikel baru {email, bahasa}.
 * Insert ke public.langganan_artikel (RLS insert saja, email unik).
 * Tabel belum dibuat (SQL docs/sql/langganan-artikel.sql menunggu
 * ijin Amin) -> 503 jujur, tidak ada sukses palsu. Email dobel
 * dijawab ramah "sudah terdaftar" tanpa membocorkan data lain.
 * Tidak mengirim email apa pun.
 */
import type { APIRoute } from 'astro';
import { cekAntiSpam } from '../../logic/anti-spam';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const URL_SB = (env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL')).replace(/\/$/, '');
const ANON = env('PUBLIC_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY');
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export const POST: APIRoute = async ({ request }) => {
  let body: { email?: unknown; bahasa?: unknown; website?: unknown; mulai?: unknown };
  try { body = await request.json(); } catch { return json(400, { ok: false, error: 'body', message: 'Data tidak terbaca.' }); }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 160) : '';
  const bahasa = body.bahasa === 'en' ? 'en' : 'id';
  const spam = await cekAntiSpam(request, 'langganan-artikel', body);
  if (!spam.ok) return json(429, { ok: false, error: 'terlalu_cepat', message: 'Tunggu sebentar lalu coba lagi.' });
  if (!email) return json(400, { ok: false, error: 'email_kosong', message: 'Email wajib diisi.' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return json(400, { ok: false, error: 'email_invalid', message: 'Format email belum benar, contoh: nama@email.com.' });
  if (!URL_SB || !ANON)
    return json(503, { ok: false, error: 'langganan_belum_aktif', message: 'Langganan artikel belum aktif, coba lagi nanti.' });
  const res = await fetch(`${URL_SB}/rest/v1/langganan_artikel`, {
    method: 'POST',
    headers: { apikey: ANON, authorization: `Bearer ${ANON}`, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify({ email, bahasa, sumber: 'artikel' }),
  }).catch(() => null);
  if (!res) return json(502, { ok: false, error: 'jaringan', message: 'Koneksi ke server gagal, coba lagi.' });
  if (res.status === 201) return json(201, { ok: true, message: 'Berhasil langganan. Artikel baru bakal dikirim ke emailmu.' });
  const teks = await res.text().catch(() => '');
  if (res.status === 409 || teks.includes('23505') || teks.includes('duplicate'))
    return json(200, { ok: true, sudah: true, message: 'Email ini sudah terdaftar, aman.' });
  if (res.status === 404 || teks.includes('42P01') || teks.includes('PGRST205'))
    return json(503, { ok: false, error: 'langganan_belum_aktif', message: 'Langganan artikel belum aktif, coba lagi nanti.' });
  return json(502, { ok: false, error: 'simpan', message: 'Langganan gagal disimpan, coba lagi.' });
};
