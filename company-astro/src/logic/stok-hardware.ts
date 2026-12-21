/**
 * stok-hardware.ts — SATU jalur baca stok hardware Company.
 *
 * Sumber tunggal: tabel hardware_stock (keputusan Control
 * 21 Des 2026). Semua permukaan (etalase SSR, refresh klien,
 * detail, bandingkan, keranjang, pengingat, guard checkout)
 * membaca lewat urutan yang sama di sini:
 *   1. RPC publik terbatas hardware_stock_publik() — hanya
 *      product_key + stok_tersedia (product_key = '<id>' kolam
 *      produk atau '<id>:<varian_id>' kolam varian).
 *   2. Fallback tabel hardware_stock — hanya terbaca bila RLS/
 *      peran pemanggil mengizinkan (server service key / masa
 *      transisi sebelum RPC terpasang).
 * Array kosong dari RPC = jawaban sah (belum ada baris stok),
 * tidak perlu fallback. Keduanya gagal = null = stok TIDAK
 * diketahui: pemanggil menampilkan status 'konfirmasi' jujur
 * atau mempertahankan tampilan segar terakhir, tidak pernah
 * mengarang angka/0. varian[].stok JSON katalog tidak dibaca
 * di mana pun lagi (dipensiunkan, lihat toko-hardware.ts).
 */
import { petaStokHardware } from '../data/toko-hardware.ts';

export const PATH_RPC_STOK_PUBLIK = '/rest/v1/rpc/hardware_stock_publik';
export const PATH_TABEL_STOK =
  '/rest/v1/hardware_stock?select=product_key,stock_on_hand,stock_reserved';

export type AmbilJson = (
  path: string,
  init?: { method?: string; body?: string },
) => Promise<unknown>;

/**
 * Baris stok mentah dari sumber tunggal; null = tidak terbaca.
 * `ambil` milik pemanggil (anon di etalase/klien, service key
 * di cron pengingat) — urutan RPC->tabelnya sama persis.
 */
export async function ambilBarisStokHardware(
  ambil: AmbilJson,
): Promise<unknown> {
  const rpc = await ambil(PATH_RPC_STOK_PUBLIK, {
    method: 'POST',
    body: '{}',
  }).catch(() => null);
  if (Array.isArray(rpc)) return rpc;
  return ambil(PATH_TABEL_STOK).catch(() => null);
}

/**
 * Peta product_key -> stok tersedia; null = stok tidak terbaca
 * (beda dari peta kosong = terbaca, memang belum ada baris).
 * Pemanggil yang sudah punya tampilan segar (refresh klien)
 * memakai null untuk tidak menimpa; pemanggil SSR memakai
 * peta kosong -> status 'konfirmasi'.
 */
export async function ambilPetaStokHardware(
  ambil: AmbilJson,
): Promise<Map<string, number> | null> {
  const rows = await ambilBarisStokHardware(ambil);
  return Array.isArray(rows) ? petaStokHardware(rows) : null;
}
