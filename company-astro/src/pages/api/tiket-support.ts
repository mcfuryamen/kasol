/** POST /api/tiket-support {nama,wa,topik,pesan} -> {kode}
 *  GET  /api/tiket-support?kode=&wa_akhir= -> status (RPC). */
import type { APIRoute } from 'astro';
import { cekAntiSpam } from '../../logic/anti-spam';
import { URL_SB, ANON, jsonLayanan, teksLayanan, buatKodeLayanan, insertLayanan, rpcLayanan } from '../../logic/layanan-server';
export const prerender = false;
export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return jsonLayanan(400, { ok: false, message: 'Data tidak terbaca.' }); }
  const spam = await cekAntiSpam(request, 'tiket-support', body);
  if (!spam.ok) return jsonLayanan(429, { ok: false, message: 'Tunggu sebentar lalu coba lagi.' });
  const nama = teksLayanan(body.nama, 120), wa = teksLayanan(body.wa, 20);
  const topik = teksLayanan(body.topik, 160), pesan = teksLayanan(body.pesan, 4000);
  if (nama.length < 2) return jsonLayanan(400, { ok: false, message: 'Nama wajib diisi.' });
  if (wa.replace(/\D/g, '').length < 9) return jsonLayanan(400, { ok: false, message: 'Nomor WhatsApp tidak valid.' });
  if (topik.length < 3) return jsonLayanan(400, { ok: false, message: 'Topik wajib diisi.' });
  if (pesan.length < 10) return jsonLayanan(400, { ok: false, message: 'Ceritakan masalahnya sedikit lebih lengkap.' });
  if (!URL_SB || !ANON) return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Tiket support online belum aktif, hubungi WhatsApp.' });
  const kode = buatKodeLayanan('TKT');
  const res = await insertLayanan('tiket_support', { kode, nama, wa, topik, pesan });
  if (res?.status === 201) return jsonLayanan(201, { ok: true, kode, message: 'Tiket tercatat. Simpan kode ini buat cek status.' });
  const t = res ? await res.text().catch(() => '') : '';
  if (!res || res.status === 404 || t.includes('42P01') || t.includes('PGRST205'))
    return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Tiket support online belum aktif, hubungi WhatsApp.' });
  return jsonLayanan(502, { ok: false, message: 'Tiket gagal disimpan, coba lagi.' });
};
export const GET: APIRoute = async ({ url }) => {
  const kode = (url.searchParams.get('kode') || '').slice(0, 32);
  const waAkhir = (url.searchParams.get('wa_akhir') || '').slice(0, 8);
  if (!kode || waAkhir.replace(/\D/g, '').length < 4)
    return jsonLayanan(400, { ok: false, message: 'Isi kode tiket + 4 digit terakhir WhatsApp.' });
  if (!URL_SB || !ANON) return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Cek status belum aktif.' });
  const r = await rpcLayanan('status_tiket_support', { p_kode: kode, p_wa_akhir: waAkhir });
  if (!r.ok) return jsonLayanan(r.belumAktif ? 503 : 502, { ok: false, message: r.belumAktif ? 'Cek status belum aktif.' : 'Gagal membaca status, coba lagi.' });
  const baris = Array.isArray(r.data) ? r.data[0] : null;
  if (!baris) return jsonLayanan(404, { ok: false, message: 'Tiket tidak ditemukan. Cek lagi kode + 4 digit terakhir WhatsApp.' });
  return jsonLayanan(200, { ok: true, status: baris.status, topik: baris.topik, dibuat: baris.created_at, diperbarui: baris.updated_at });
};
