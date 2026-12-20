/** POST /api/pengingat-hardware {email, produk_slug, produk_nama}
 *  POST /api/pengingat-hardware {aksi:'berhenti', token}
 *  SQL docs/sql/pengingat-hardware.sql belum dijalankan -> 503. */
import type { APIRoute } from 'astro';
import { cekAntiSpam } from '../../logic/anti-spam';
import { URL_SB, ANON, jsonLayanan, teksLayanan, insertLayanan, rpcLayanan } from '../../logic/layanan-server';
export const prerender = false;
export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return jsonLayanan(400, { ok: false, message: 'Data tidak terbaca.' }); }
  if (body.aksi === 'berhenti') {
    const token = teksLayanan(body.token, 200);
    if (token.length < 16) return jsonLayanan(400, { ok: false, message: 'Tautan berhenti tidak lengkap.' });
    if (!URL_SB || !ANON) return jsonLayanan(503, { ok: false, message: 'Pengingat belum aktif.' });
    const r = await rpcLayanan('berhenti_pengingat_hardware', { p_token: token });
    if (r.ok) return jsonLayanan(200, { ok: true, message: 'Permintaan berhenti pengingat sudah kami terima.' });
    return jsonLayanan(r.belumAktif ? 503 : 502, { ok: false, message: r.belumAktif ? 'Pengingat belum aktif.' : 'Gagal memproses, coba lagi.' });
  }
  const spam = await cekAntiSpam(request, 'pengingat-hardware', body);
  if (!spam.ok) return jsonLayanan(429, { ok: false, message: 'Tunggu sebentar lalu coba lagi.' });
  const email = teksLayanan(body.email, 160).toLowerCase();
  const slug = teksLayanan(body.produk_slug, 120);
  const nama = teksLayanan(body.produk_nama, 160);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return jsonLayanan(400, { ok: false, message: 'Format email belum benar.' });
  if (!slug) return jsonLayanan(400, { ok: false, message: 'Pilih produk dulu.' });
  if (!URL_SB || !ANON) return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Pengingat stok/harga belum aktif.' });
  const res = await insertLayanan('pengingat_hardware', { email, produk_slug: slug, produk_nama: nama });
  if (res?.status === 201) return jsonLayanan(201, { ok: true, message: 'Siap, kamu bakal diingatkan kalau stok/harga produk ini berubah.' });
  const t = res ? await res.text().catch(() => '') : '';
  if (res?.status === 409 || t.includes('23505')) return jsonLayanan(200, { ok: true, sudah: true, message: 'Email ini sudah terdaftar buat produk itu, aman.' });
  if (!res || res.status === 404 || t.includes('42P01') || t.includes('PGRST205'))
    return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Pengingat stok/harga belum aktif.' });
  return jsonLayanan(502, { ok: false, message: 'Pengingat gagal disimpan, coba lagi.' });
};
