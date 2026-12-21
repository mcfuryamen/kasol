/** POST /api/pengingat-hardware {email, produk_slug, produk_nama}
 *  POST /api/pengingat-hardware {aksi:'berhenti', token}
 *  Tabel public.pengingat_hardware sudah jalan produksi
 *  (docs/sql/pengingat-hardware.sql).
 *
 *  Saat daftar, server lookup produk dari site_content.hardware
 *  (anon) dan mengisi baseline harga_tercatat = harga tampil
 *  kini (min varian/katalog) + stok_tercatat = stok kini bila
 *  kolomnya ada (docs/sql/pengingat-hardware-kirim.sql; insert
 *  gagal karena kolom belum ada -> ulangi tanpa stok_tercatat).
 *  Harga/stok dari client TIDAK pernah dipercaya. Produk tidak
 *  ketemu/tidak tayang/gagal lookup = baseline null, pengirim
 *  mengisi baseline diam-diam nanti (tidak di-spam). */
import type { APIRoute } from 'astro';
import { cekAntiSpam } from '../../logic/anti-spam';
import { URL_SB, ANON, jsonLayanan, teksLayanan, insertLayanan, rpcLayanan } from '../../logic/layanan-server';
import { hargaTampil, normalisasiProdukToko } from '../../data/toko-hardware';
import { ambilPetaStokHardware } from '../../logic/stok-hardware';
import { stokKiniProduk } from '../../logic/pengingat-stok';
export const prerender = false;

/** Baca anon dengan batas waktu; gagal = null, bukan karangan. */
async function ambilAnon(path: string, init?: { method?: string; body?: string }) {
  try {
    const res = await fetch(`${URL_SB}${path}`, {
      method: init?.method || 'GET',
      headers: {
        apikey: ANON,
        authorization: `Bearer ${ANON}`,
        ...(init?.body ? { 'content-type': 'application/json' } : {}),
      },
      body: init?.body,
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Baseline produk dari katalog segar: nama resmi + harga tampil
 * kini + stok kini. Stok: RPC publik hardware_stock_publik()
 * dulu, fallback tabel hardware_stock (pola toko-hardware-live);
 * keduanya gagal = stok null. Produk tidak tayangToko/hilang =
 * semua null (nama jatuh ke kiriman client).
 */
async function baselineProduk(slug: string) {
  const kosong = { nama: '', harga: null as number | null, stok: null as number | null };
  const [rowsKatalog, petaStokMentah] = await Promise.all([
    ambilAnon('/rest/v1/site_content?select=value&key=eq.hardware'),
    ambilPetaStokHardware(ambilAnon),
  ]);
  const nilai = Array.isArray(rowsKatalog) ? rowsKatalog[0]?.value : null;
  const katalog: any[] = Array.isArray(nilai) ? nilai : Array.isArray(nilai?.items) ? nilai.items : [];
  if (!katalog.length) return kosong;
  const petaStok = petaStokMentah ?? new Map();
  for (const item of katalog) {
    if (!item || typeof item !== 'object' || !item.name) continue;
    const p = normalisasiProdukToko(item, petaStok);
    if (p.slug !== slug) continue;
    if (!p.tayangToko) return kosong;
    return { nama: p.name, harga: hargaTampil(p).harga, stok: stokKiniProduk(p) };
  }
  return kosong;
}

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
  const namaClient = teksLayanan(body.produk_nama, 160);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return jsonLayanan(400, { ok: false, message: 'Format email belum benar.' });
  if (!slug) return jsonLayanan(400, { ok: false, message: 'Pilih produk dulu.' });
  if (!URL_SB || !ANON) return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Pengingat stok/harga belum aktif.' });
  const baseline = await baselineProduk(slug);
  const baris = {
    email,
    produk_slug: slug,
    produk_nama: (baseline.nama || namaClient).slice(0, 160),
    harga_tercatat: baseline.harga,
  };
  let res = await insertLayanan('pengingat_hardware', { ...baris, stok_tercatat: baseline.stok });
  let t = res && res.status !== 201 ? await res.text().catch(() => '') : '';
  if (res && res.status === 400 && (t.includes('PGRST204') || t.includes('stok_tercatat'))) {
    // Kolom stok_tercatat belum ada di produksi: ulangi tanpa kolom itu.
    res = await insertLayanan('pengingat_hardware', baris);
    t = res && res.status !== 201 ? await res.text().catch(() => '') : '';
  }
  if (res?.status === 201) return jsonLayanan(201, { ok: true, message: 'Siap, kamu bakal diingatkan kalau stok/harga produk ini berubah.' });
  if (res?.status === 409 || t.includes('23505')) return jsonLayanan(200, { ok: true, sudah: true, message: 'Email ini sudah terdaftar buat produk itu, aman.' });
  if (!res || res.status === 404 || t.includes('42P01') || t.includes('PGRST205'))
    return jsonLayanan(503, { ok: false, error: 'belum_aktif', message: 'Pengingat stok/harga belum aktif.' });
  return jsonLayanan(502, { ok: false, message: 'Pengingat gagal disimpan, coba lagi.' });
};
