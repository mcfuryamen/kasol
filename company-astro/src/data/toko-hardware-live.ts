/**
 * toko-hardware-live.ts — stok toko segar (server ISR).
 * Katalog hardware TIDAK ditarik lagi di sini: sudah disegarkan
 * middleware grup umum (data/portfolio.ts) sebelum render —
 * tarikan duplikat site_content.hardware dihapus (hemat egress).
 * Stok dicoba berurutan:
 *   1. RPC publik terbatas hardware_stock_publik() — hanya
 *      product_key + stok_tersedia (usulan SQL:
 *      docs/sql/hardware-stock-publik.sql, BELUM dijalankan ke
 *      produksi; selama belum ada, panggilan ini gagal 404 dan
 *      jatuh ke fallback di bawah).
 *   2. Tabel hardware_stock (product_key = id) — hanya terbaca
 *      bila RLS mengizinkan anon.
 * Keduanya gagal/kosong = stok null -> status 'konfirmasi',
 * halaman tetap tampil jujur (bukan "tersedia"/"habis" karangan).
 */
import { hardware } from './portfolio';
import { daftarProdukToko, type ProdukToko } from './toko-hardware';
import { ambilPetaStokHardware } from '../logic/stok-hardware';

declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;

const envRuntime = (nama: string): string =>
  (typeof process !== 'undefined' ? process.env?.[nama] : '') || '';

const url = (
  (typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__) ||
  (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) ||
  envRuntime('PUBLIC_SUPABASE_URL') ||
  envRuntime('SUPABASE_URL') ||
  ''
).replace(/\/$/, '');
const anon =
  (typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined'
    ? ''
    : __MKS_SUPABASE_ANON_KEY__) ||
  (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  envRuntime('PUBLIC_SUPABASE_ANON_KEY') ||
  envRuntime('SUPABASE_ANON_KEY') ||
  '';

async function ambilSegar(
  path: string,
  init?: { method?: string; body?: string },
): Promise<unknown> {
  if (!url || !anon) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${url}${path}`, {
      method: init?.method || 'GET',
      headers: {
        apikey: anon,
        Authorization: `Bearer ${anon}`,
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: init?.body,
      signal: ctrl.signal,
      cache: 'no-store',
    });
    clearTimeout(t);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Peta stok segar dari jalur tunggal logic/stok-hardware
 * (RPC publik -> fallback tabel). Tidak terbaca = peta kosong
 * -> semua stok null ('konfirmasi' jujur).
 */
async function ambilStokSegar(): Promise<Map<string, number>> {
  return (await ambilPetaStokHardware(ambilSegar)) ?? new Map();
}

/** Produk toko: katalog hardware hasil refresh middleware +
 *  stok segar. Saringan tayangToko sama persis daftarProdukToko. */
export async function ambilProdukTokoSegar(): Promise<ProdukToko[]> {
  const rowsStok = await ambilStokSegar();
  return daftarProdukToko(hardware as any[], rowsStok);
}

/** Checkout aktif hanya dari env server Company (bukan publik):
 *  HARDWARE_CHECKOUT_AKTIF=1 + kunci mesin terisi. Default mati
 *  sampai endpoint Control LIVE terverifikasi + perintah Amin. */
export const checkoutAktifServer = (): boolean =>
  envRuntime('HARDWARE_CHECKOUT_AKTIF') === '1' &&
  (envRuntime('HARDWARE_ORDER_MESIN_KEY') || envRuntime('MESIN_ARTIKEL_KEY')).length > 0;
