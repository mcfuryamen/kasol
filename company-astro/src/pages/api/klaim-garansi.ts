/** POST /api/klaim-garansi {nama,wa,produk,keluhan} -> {kode}
 *  GET  /api/klaim-garansi?kode=&wa_akhir= -> status (RPC). */
import type { APIRoute } from 'astro';
import { cekAntiSpam } from '../../logic/anti-spam';
import { URL_SB, ANON, jsonLayanan, teksLayanan, buatKodeLayanan, insertLayanan, rpcLayanan } from '../../logic/layanan-server';
export const prerender = false;
export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return jsonLayanan(400, { ok: false, message: 'Data tidak terbaca.' }); }
  const spam = await cekAntiSpam(request, 'klaim-garansi', body);
  if (!spam.ok) return jsonLayanan(429, { ok: false, message: 'Tunggu sebentar lalu coba lagi.' });
  const nama = teksLayanan(body.nama, 120), wa = teksLayanan(body.wa, 20);
  const produk = teksLayanan(body.produk, 160), keluhan = teksLayanan(body.keluhan, 2000);
  if (nama.length < 2) return jsonLayanan(400, { ok: false, message: 'Nama wajib diisi.' });
  if (wa.replace(/\D/g, '').length < 9) return jsonLayanan(400, { ok: false, message: 'Nomor WhatsApp tidak valid.' });
  if (produk.length < 2) return jsonLayanan(400, { ok: false, message: 'Nama produk wajib diisi.' });
  if (keluhan.length < 10) return jsonLayanan(400, { ok: false, message: 'Ceritakan keluhannya sedikit lebih lengkap.' });
  if (!URL_SB || !ANON) return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Klaim garansi online belum aktif, hubungi WhatsApp.' });
  const kode = buatKodeLayanan('GRN');
  const res = await insertLayanan('klaim_garansi', { kode, nama, wa, produk, keluhan });
  if (res?.status === 201) return jsonLayanan(201, { ok: true, kode, message: 'Klaim tercatat. Simpan kode ini buat cek status.' });
  const t = res ? await res.text().catch(() => '') : '';
  if (!res || res.status === 404 || t.includes('42P01') || t.includes('PGRST205'))
    return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Klaim garansi online belum aktif, hubungi WhatsApp.' });
  return jsonLayanan(502, { ok: false, message: 'Klaim gagal disimpan, coba lagi.' });
};
export const GET: APIRoute = async ({ url }) => {
  const kode = (url.searchParams.get('kode') || '').slice(0, 32);
  const waAkhir = (url.searchParams.get('wa_akhir') || '').slice(0, 8);
  if (!kode || waAkhir.replace(/\D/g, '').length < 4)
    return jsonLayanan(400, { ok: false, message: 'Isi kode klaim + 4 digit terakhir WhatsApp.' });
  if (!URL_SB || !ANON) return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Cek status belum aktif.' });
  const r = await rpcLayanan('status_klaim_garansi', { p_kode: kode, p_wa_akhir: waAkhir });
  if (!r.ok) return jsonLayanan(r.belumAktif ? 503 : 502, { ok: false, message: r.belumAktif ? 'Cek status belum aktif.' : 'Gagal membaca status, coba lagi.' });
  const baris = Array.isArray(r.data) ? r.data[0] : null;
  if (!baris) return jsonLayanan(404, { ok: false, message: 'Klaim tidak ditemukan. Cek lagi kode + 4 digit terakhir WhatsApp.' });
  return jsonLayanan(200, { ok: true, status: baris.status, produk: baris.produk, dibuat: baris.created_at, diperbarui: baris.updated_at });
};
