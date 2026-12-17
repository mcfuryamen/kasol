/**
 * toko-hardware-live.ts — baca segar katalog + stok toko (server ISR).
 * Katalog: site_content.hardware. Stok dicoba berurutan:
 *   1. RPC publik terbatas hardware_stock_publik() — hanya
 *      product_key + stok_tersedia (usulan SQL:
 *      docs/sql/hardware-stock-publik.sql, BELUM dijalankan ke
 *      produksi; selama belum ada, panggilan ini gagal 404 dan
 *      jatuh ke fallback di bawah).
 *   2. Tabel hardware_stock (product_key = id) — hanya terbaca
 *      bila RLS mengizinkan anon.
 * Keduanya gagal/kosong = stok null -> status 'konfirmasi',
 * halaman tetap tampil jujur (bukan "tersedia"/"habis" karangan).
 * Fallback katalog build dari pemanggil bila fetch gagal.
 */
import { hardware as hardwareBuild } from './portfolio';
import {
  daftarProdukToko,
  petaStokHardware,
  type ProdukToko,
} from './toko-hardware';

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
 * Baris stok segar: RPC publik terbatas dulu, fallback tabel.
 * Array kosong dari RPC = jawaban sah (belum ada baris stok) dan
 * tidak perlu fallback; null/bukan array = RPC belum ada/gagal.
 * Keduanya gagal -> null -> semua stok null ('konfirmasi').
 */
async function ambilStokSegar(): Promise<unknown> {
  const rpc = await ambilSegar('/rest/v1/rpc/hardware_stock_publik', {
    method: 'POST',
    body: '{}',
  });
  if (Array.isArray(rpc)) return rpc;
  return ambilSegar(
    '/rest/v1/hardware_stock?select=product_key,stock_on_hand,stock_reserved',
  );
}

/** Produk toko segar (katalog + stok); fallback katalog build. */
export async function ambilProdukTokoSegar(): Promise<ProdukToko[]> {
  const [rowsKatalog, rowsStok] = await Promise.all([
    ambilSegar('/rest/v1/site_content?select=value&key=eq.hardware'),
    ambilStokSegar(),
  ]);
  const nilai = Array.isArray(rowsKatalog)
    ? (rowsKatalog[0] as { value?: unknown } | undefined)?.value
    : null;
  const katalog = Array.isArray(nilai) && nilai.length ? nilai : hardwareBuild;
  return daftarProdukToko(katalog as any[], petaStokHardware(rowsStok));
}

/** Checkout aktif hanya dari env server Company (bukan publik):
 *  HARDWARE_CHECKOUT_AKTIF=1 + kunci mesin terisi. Default mati
 *  sampai endpoint Control LIVE terverifikasi + perintah Amin. */
export const checkoutAktifServer = (): boolean =>
  envRuntime('HARDWARE_CHECKOUT_AKTIF') === '1' &&
  (envRuntime('HARDWARE_ORDER_MESIN_KEY') || envRuntime('MESIN_ARTIKEL_KEY')).length > 0;
