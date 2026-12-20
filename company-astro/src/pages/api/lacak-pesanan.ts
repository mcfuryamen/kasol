/** GET /api/lacak-pesanan?kode=<uuid>&wa_akhir= -> status/resi
 *  pesanan hardware (RPC, tanpa nama/alamat/nominal). */
import type { APIRoute } from 'astro';
import { URL_SB, ANON, jsonLayanan, rpcLayanan } from '../../logic/layanan-server';
export const prerender = false;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const GET: APIRoute = async ({ url }) => {
  const kode = (url.searchParams.get('kode') || '').trim().slice(0, 64);
  const waAkhir = (url.searchParams.get('wa_akhir') || '').slice(0, 8);
  if (!UUID_RE.test(kode) || waAkhir.replace(/\D/g, '').length < 4)
    return jsonLayanan(400, { ok: false, message: 'Isi kode pesanan persis dari checkout + 4 digit terakhir WhatsApp pembeli.' });
  if (!URL_SB || !ANON) return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Lacak pesanan belum aktif.' });
  const r = await rpcLayanan('lacak_pesanan_hardware', { p_order_id: kode, p_wa_akhir: waAkhir });
  if (!r.ok) return jsonLayanan(r.belumAktif ? 503 : 502, { ok: false, message: r.belumAktif ? 'Lacak pesanan belum aktif.' : 'Gagal membaca pesanan, coba lagi.' });
  const baris = Array.isArray(r.data) ? r.data[0] : null;
  if (!baris) return jsonLayanan(404, { ok: false, message: 'Pesanan tidak ditemukan. Cek lagi kode pesanan + 4 digit terakhir WhatsApp.' });
  return jsonLayanan(200, { ok: true, status: baris.status, kurir: baris.shipping_courier, resi: baris.shipping_resi, dibuat: baris.created_at, dikirim: baris.shipped_at, selesai: baris.completed_at });
};
