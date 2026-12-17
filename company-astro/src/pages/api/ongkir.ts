/**
 * POST /api/ongkir — mesin ongkir RajaOngkir sisi server Company.
 *
 * API key hanya dari env server RAJAONGKIR_API_KEY (Amin isi
 * kapan-kapan; kosong = ongkir_belum_aktif + fallback
 * konfirmasi_admin, tanpa fetch upstream). Origin pengirim dari
 * RAJAONGKIR_ORIGIN_ID opsional, selain itu dicari "Kartasura"
 * (label memuat Kartasura + Sukoharjo) sekali ter-cache.
 * Berat kemasan opsional ONGKIR_BERAT_KEMASAN_GRAM.
 *
 * Aksi:
 *   {action:'cari_tujuan', q}            q >= 3 karakter
 *     -> {ok:true, tujuan:[{id,label,zip_code}]}
 *   {action:'hitung', destination_id, items:[{hardware_id,varian_id,qty}]}
 *     -> {ok:true, berat_gram, opsi:[{kurir,layanan,deskripsi,ongkir,etd}]}
 *        berat dihitung SERVER dari katalog segar Supabase anon
 *        (pola hardware-orders, tanpa fallback katalog build).
 * Gagal/key kosong/berat tidak diketahui ->
 *   {ok:false, error:'ongkir_belum_aktif'|'ongkir_gagal'|
 *    'berat_belum_diketahui', fallback:'konfirmasi_admin', message}
 * Key dan error mentah upstream tidak pernah bocor ke klien.
 *
 * Same-origin saja + rate limit per IP (x-forwarded-for pertama).
 * Kontrak lengkap: docs/checkout-hardware-kontrak.md bagian Ongkir.
 */
import type { APIRoute } from 'astro';
import { daftarProdukToko } from '../../data/toko-hardware';
import {
  PembatasLaju,
  buatKlienOngkir,
  hitungBeratGram,
  parseBeratKemasanGram,
  type KlienOngkir,
} from '../../logic/ongkir-server';
import { normalisasiItemsPesanan } from './hardware-orders';

export const prerender = false;

const env = (nama: string): string =>
  (typeof process !== 'undefined' ? process.env?.[nama] : '') || '';

const SUPABASE_URL = (
  env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL') || env('NEXT_PUBLIC_SUPABASE_URL')
).replace(/\/$/, '');
const SUPABASE_ANON =
  env('PUBLIC_SUPABASE_ANON_KEY') ||
  env('SUPABASE_ANON_KEY') ||
  env('SUPABASE_PUBLISHABLE_KEY') ||
  env('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');

/** 30 permintaan / menit / IP — cukup untuk ketik-cari tujuan + hitung. */
const pembatas = new PembatasLaju(30, 60_000);

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const teks = (v: unknown, maks = 200): string =>
  typeof v === 'string' ? v.trim().slice(0, maks) : '';

const PESAN = {
  ongkir_belum_aktif:
    'Ongkir otomatis belum aktif. Ongkir dikonfirmasi admin sesudah pesanan dibuat.',
  ongkir_gagal:
    'Ongkir otomatis gagal dihitung. Ongkir dikonfirmasi admin sesudah pesanan dibuat.',
  berat_belum_diketahui:
    'Berat kirim salah satu produk belum tercatat, jadi ongkir belum bisa dihitung otomatis. Ongkir dikonfirmasi admin sesudah pesanan dibuat.',
} as const;

const gagalFallback = (
  status: number,
  error: keyof typeof PESAN,
) =>
  json(status, {
    ok: false,
    error,
    fallback: 'konfirmasi_admin',
    message: PESAN[error],
  });

/** Klien dari env server saat request (cache bersama di ongkir-server). */
const klienDariEnv = (): KlienOngkir =>
  buatKlienOngkir({
    apiKey: env('RAJAONGKIR_API_KEY'),
    originId: env('RAJAONGKIR_ORIGIN_ID'),
  });

/**
 * Katalog segar Supabase anon untuk berat (pola hardware-orders:
 * TANPA fallback katalog build — katalog gagal dibaca = null =
 * berat tidak diketahui, bukan tebakan dari build lama).
 */
async function katalogSegarUntukBerat() {
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/site_content?select=value&key=eq.hardware`,
      {
        headers: SUPABASE_ANON.startsWith('sb_')
          ? { apikey: SUPABASE_ANON }
          : { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
        signal: AbortSignal.timeout(10_000),
        cache: 'no-store',
      },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as { value?: unknown }[];
    const nilai = Array.isArray(rows) ? rows[0]?.value : null;
    if (!Array.isArray(nilai) || !nilai.length) return null;
    return daftarProdukToko(nilai as any[]);
  } catch {
    return null;
  }
}

export const POST: APIRoute = async ({ request }) => {
  // Same-site saja: Origin (bila ada) harus host yang sama.
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host)
        return json(403, { ok: false, error: 'origin_ditolak' });
    } catch {
      return json(403, { ok: false, error: 'origin_ditolak' });
    }
  }

  const ip =
    (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    'tanpa-ip';
  if (!pembatas.izinkan(ip))
    return json(429, {
      ok: false,
      error: 'terlalu_banyak_permintaan',
      fallback: 'konfirmasi_admin',
      message: 'Terlalu banyak permintaan ongkir. Coba lagi sebentar.',
    });

  let body: Record<string, any>;
  try {
    body = (await request.json()) as Record<string, any>;
  } catch {
    return json(400, { ok: false, error: 'bad_json' });
  }

  const klien = klienDariEnv();

  if (body?.action === 'cari_tujuan') {
    const q = teks(body.q, 100);
    if (q.length < 3)
      return json(400, {
        ok: false,
        error: 'kata_kunci_kurang',
        message: 'Ketik minimal 3 huruf nama kecamatan/kota tujuan.',
      });
    const hasil = await klien.cariTujuan(q);
    if (!hasil.ok)
      return gagalFallback(
        hasil.error === 'ongkir_belum_aktif' ? 503 : 502,
        hasil.error,
      );
    return json(200, { ok: true, tujuan: hasil.tujuan });
  }

  if (body?.action === 'hitung') {
    const destinationId =
      typeof body.destination_id === 'number'
        ? String(body.destination_id)
        : teks(body.destination_id, 64);
    const items = normalisasiItemsPesanan(body.items);
    if (!destinationId || /[\s\u0000-\u001f\u007f]/.test(destinationId) || !items.length)
      return json(400, {
        ok: false,
        error: 'data_kurang',
        message: 'Tujuan kirim dan item wajib.',
      });
    // Tanpa key: jangan buang fetch katalog/upstream.
    if (!klien.aktif) return gagalFallback(503, 'ongkir_belum_aktif');

    const kemasan = parseBeratKemasanGram(env('ONGKIR_BERAT_KEMASAN_GRAM'));
    const katalog = kemasan == null ? null : await katalogSegarUntukBerat();
    const berat =
      kemasan == null || !katalog
        ? null
        : hitungBeratGram(items, katalog, kemasan);
    if (berat == null) return gagalFallback(422, 'berat_belum_diketahui');

    const hasil = await klien.hitungOngkir({
      destinationId,
      beratGram: berat,
    });
    if (!hasil.ok)
      return gagalFallback(
        hasil.error === 'ongkir_belum_aktif' ? 503 : 502,
        hasil.error,
      );
    return json(200, { ok: true, berat_gram: berat, opsi: hasil.opsi });
  }

  return json(400, { ok: false, error: 'aksi_tidak_dikenal' });
};
