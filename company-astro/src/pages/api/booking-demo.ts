/**
 * POST /api/booking-demo — permintaan booking demo/konsultasi
 * {nama, wa, kebutuhan, slot_id, slot_label}. Insert
 * public.booking_demo (docs/sql/booking-demo.sql, SQL belum
 * dijalankan) -> 503 jujur; konfirmasi tetap lewat WhatsApp
 * dari halaman. Anti-spam honeypot+waktu+rate-limit.
 */
import type { APIRoute } from 'astro';
import { cekAntiSpam } from '../../logic/anti-spam';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const URL_SB = (env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL')).replace(/\/$/, '');
const ANON = env('PUBLIC_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY');
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const teks = (v: unknown, maks: number) => (typeof v === 'string' ? v.trim().slice(0, maks) : '');

export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json(400, { ok: false, message: 'Data tidak terbaca.' }); }
  const spam = await cekAntiSpam(request, 'booking-demo', body);
  if (!spam.ok) return json(429, { ok: false, error: 'terlalu_cepat', message: 'Tunggu sebentar lalu coba lagi.' });
  const nama = teks(body.nama, 120);
  const wa = teks(body.wa, 20);
  const kebutuhan = teks(body.kebutuhan, 1000);
  const slotId = teks(body.slot_id, 64);
  const slotLabel = teks(body.slot_label, 120);
  if (nama.length < 2) return json(400, { ok: false, message: 'Nama wajib diisi.' });
  if (wa.replace(/\D/g, '').length < 9) return json(400, { ok: false, message: 'Nomor WhatsApp tidak valid.' });
  if (!slotId) return json(400, { ok: false, message: 'Pilih slot jadwal dulu.' });
  if (!URL_SB || !ANON) return json(503, { ok: false, error: 'booking_belum_aktif', message: 'Booking online belum aktif, konfirmasi lewat WhatsApp saja.' });
  const res = await fetch(`${URL_SB}/rest/v1/booking_demo`, {
    method: 'POST',
    headers: { apikey: ANON, authorization: `Bearer ${ANON}`, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify({ nama, wa, kebutuhan, slot_id: slotId, slot_label: slotLabel }),
  }).catch(() => null);
  if (!res) return json(502, { ok: false, message: 'Koneksi ke server gagal, coba lagi.' });
  if (res.status === 201) return json(201, { ok: true, message: 'Permintaan booking tercatat. Lanjut konfirmasi lewat WhatsApp ya.' });
  const t = await res.text().catch(() => '');
  if (res.status === 404 || t.includes('42P01') || t.includes('PGRST205'))
    return json(503, { ok: false, error: 'booking_belum_aktif', message: 'Booking online belum aktif, konfirmasi lewat WhatsApp saja.' });
  return json(502, { ok: false, message: 'Booking gagal disimpan, coba lagi.' });
};
