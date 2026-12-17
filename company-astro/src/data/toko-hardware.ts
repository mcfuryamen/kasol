/**
 * toko-hardware.ts — model toko online hardware (murni, aman client).
 * Skema koordinasi Control (tab Toko Hardware):
 * site_content.hardware per item diperluas:
 *   tayangToko boolean, garansiBulan int|null, beratGram int|null,
 *   kompatibelApp string (cth. "Kaki Lima, SIBOS"),
 *   driverDownloadId/manualDownloadId string (id item Download
 *   Center), varian [{ id, label, harga int|null, stok int|null }]
 * Stok utama: tabel hardware_stock (product_key = String(id hardware)),
 * tersedia = stock_on_hand - stock_reserved. Unit/garansi per unit:
 * hardware_units (serial, status, warranty_*). Pesanan:
 * hardware_orders (rancangan SQL Control, belum dijalankan) status
 * menunggu_bayar|menunggu_verifikasi|terverifikasi|dikemas|dikirim|
 * selesai|batal, kode unik, bukti bayar privat (proof_path).
 * Harga varian null = harga katalog produk. Stok varian null =
 * stok hardware_stock. Belum ada data stok = status 'konfirmasi',
 * bukan karangan "tersedia".
 */
import type { HardwareItem } from './local';

export interface VarianToko {
  id: string;
  label: string;
  /** null = pakai harga katalog produk. */
  harga: number | null;
  /** null = pakai stok hardware_stock produk. */
  stok: number | null;
}

export type StatusStok = 'tersedia' | 'habis' | 'konfirmasi' | 'tidak-tayang';

export interface ProdukToko extends HardwareItem {
  slug: string;
  tayangToko: boolean;
  garansiBulan: number | null;
  beratGram: number | null;
  varian: VarianToko[];
  /** Aplikasi yang kompatibel, dipisah koma; null = belum dicatat. */
  kompatibelApp: string | null;
  /** ID item driver di Download Center; null = belum ditautkan. */
  driverDownloadId: string | null;
  /** ID item manual di Download Center; null = belum ditautkan. */
  manualDownloadId: string | null;
  /** Stok tersedia dari hardware_stock; null = belum ada baris stok. */
  stokTersedia: number | null;
  statusStok: StatusStok;
}

/**
 * Checkout online aktif BERSYARAT: hardware_orders sudah live,
 * tombol bayar hanya hidup bila server Company mengaktifkan
 * HARDWARE_CHECKOUT_AKTIF=1 + kunci mesin di env server
 * (kontrak: docs/checkout-hardware-kontrak.md). Tanpa env itu
 * tombol bayar mati jujur, bukan palsu.
 */
export const ENDPOINT_PESANAN_HARDWARE = '/api/hardware-orders';
/** Default mati: halaman ISR menimpa dari env server
 *  (checkoutAktifServer). Jangan aktifkan sebelum endpoint
 *  Control LIVE terverifikasi + deploy atas perintah Amin. */
export const CHECKOUT_ONLINE_AKTIF = false;

const teks = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const angka = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

export const slugHardware = (nama: string, id?: number | string): string => {
  const slug = teks(nama).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug || `hardware-${id ?? ''}`;
};
export const pathHardware = (p: Pick<ProdukToko, 'slug'>) => `/hardware/${p.slug}`;
export const PATH_KERANJANG = '/hardware/keranjang';

function normalisasiVarian(nilai: unknown): VarianToko[] {
  if (!Array.isArray(nilai)) return [];
  const out: VarianToko[] = [];
  for (const mentah of nilai) {
    if (!mentah || typeof mentah !== 'object') continue;
    const r = mentah as Record<string, any>;
    const label = teks(r.label);
    if (!label) continue;
    const harga = angka(r.harga);
    const stok = angka(r.stok);
    out.push({
      id: teks(r.id) || slugHardware(label),
      label,
      harga: harga != null && harga > 0 ? Math.round(harga) : null,
      stok: stok != null ? Math.max(0, Math.floor(stok)) : null,
    });
  }
  return out;
}

/**
 * Baris stok -> peta product_key -> stok tersedia. Dua bentuk diterima:
 * RPC publik terbatas hardware_stock_publik(): { product_key,
 * stok_tersedia } (satu-satunya bentuk yang boleh dibuka ke anon),
 * dan baris tabel hardware_stock: { product_key, stock_on_hand,
 * stock_reserved } (fallback server). Nilai stok null/tidak dikenal
 * TIDAK dimasukkan peta: produk itu stoknya null -> status
 * 'konfirmasi', bukan 0/habis karangan.
 */
export function petaStokHardware(rows: unknown): Map<string, number> {
  const peta = new Map<string, number>();
  if (!Array.isArray(rows)) return peta;
  for (const mentah of rows) {
    if (!mentah || typeof mentah !== 'object') continue;
    const r = mentah as Record<string, any>;
    const kunci = teks(r.product_key) || (r.product_key != null ? String(r.product_key) : '');
    if (!kunci) continue;
    if ('stok_tersedia' in r) {
      const tersedia = angka(r.stok_tersedia);
      if (tersedia == null) continue;
      peta.set(kunci, Math.max(0, Math.floor(tersedia)));
      continue;
    }
    if (!('stock_on_hand' in r) && !('stock_reserved' in r)) continue;
    const onHand = angka(r.stock_on_hand) ?? 0;
    const reserved = angka(r.stock_reserved) ?? 0;
    peta.set(kunci, Math.max(0, Math.floor(onHand - reserved)));
  }
  return peta;
}

export function normalisasiProdukToko(
  item: HardwareItem & Record<string, any>,
  stok?: Map<string, number>,
): ProdukToko {
  const varian = normalisasiVarian(item.varian);
  const stokTersedia = stok?.has(String(item.id)) ? stok.get(String(item.id))! : null;
  const tayangToko = item.tayangToko === true;
  const stokEfektif = varian.length
    ? varian.reduce<number | null>((acc, v) => {
        const s = v.stok ?? stokTersedia;
        return s == null ? acc : (acc ?? 0) + s;
      }, null)
    : stokTersedia;
  const statusStok: StatusStok = !tayangToko
    ? 'tidak-tayang'
    : stokEfektif == null
      ? 'konfirmasi'
      : stokEfektif > 0
        ? 'tersedia'
        : 'habis';
  const kompatibel = Array.isArray(item.kompatibelApp)
    ? item.kompatibelApp.map((x: unknown) => teks(x)).filter(Boolean).join(', ')
    : teks(item.kompatibelApp);
  const garansi = angka(item.garansiBulan);
  const berat = angka(item.beratGram);
  return {
    ...item,
    slug: teks(item.slug) || slugHardware(item.name, item.id),
    tayangToko,
    garansiBulan: garansi != null && garansi > 0 ? Math.floor(garansi) : null,
    beratGram: berat != null && berat > 0 ? Math.floor(berat) : null,
    varian,
    kompatibelApp: kompatibel || null,
    driverDownloadId: teks(item.driverDownloadId) || null,
    manualDownloadId: teks(item.manualDownloadId) || null,
    stokTersedia,
    statusStok,
  };
}

export const daftarProdukToko = (
  hardware: (HardwareItem & Record<string, any>)[],
  stok?: Map<string, number>,
): ProdukToko[] => hardware.map((h) => normalisasiProdukToko(h, stok));

/** Harga tampil: varian termurah bila ada harga varian, selain itu katalog. */
export function hargaTampil(p: ProdukToko): { harga: number; mulaiDari: boolean } {
  if (!p.varian.length) return { harga: p.price, mulaiDari: false };
  const kandidat = p.varian.map((v) => v.harga ?? p.price);
  const min = Math.min(...kandidat);
  return { harga: min, mulaiDari: new Set(kandidat).size > 1 };
}

export const hargaVarian = (p: ProdukToko, v: VarianToko | null): number =>
  v?.harga ?? p.price;

export const stokVarian = (p: ProdukToko, v: VarianToko | null): number | null =>
  v?.stok ?? p.stokTersedia;

export const bisaMasukKeranjang = (p: ProdukToko, v: VarianToko | null = null): boolean => {
  if (!p.tayangToko) return false;
  const stok = stokVarian(p, v);
  return stok == null || stok > 0;
};

/** Label status stok ID/EN (chrome toko; data produk tetap database). */
export const LABEL_STOK: Record<StatusStok, { id: string; en: string }> = {
  tersedia: { id: 'Stok tersedia', en: 'In stock' },
  habis: { id: 'Stok habis', en: 'Out of stock' },
  konfirmasi: { id: 'Stok dikonfirmasi saat pesan', en: 'Stock confirmed on order' },
  'tidak-tayang': { id: 'Belum dijual online', en: 'Not sold online yet' },
};

export const labelGaransi = (p: ProdukToko): { id: string; en: string } =>
  p.garansiBulan
    ? { id: `Garansi ${p.garansiBulan} bulan`, en: `${p.garansiBulan}-month warranty` }
    : {
        id: 'Garansi mengikuti ketentuan produk',
        en: 'Warranty follows the product terms',
      };

/** Daftar aplikasi kompatibel dari field kompatibelApp (pisah koma). */
export const daftarKompatibelApp = (p: ProdukToko): string[] =>
  (p.kompatibelApp || '').split(',').map((x) => x.trim()).filter(Boolean);

/** Tautan Download Center menuju item driver/manual terkait. */
export const pathDownloadTerkait = (
  kategori: 'driver' | 'manual',
  id: string,
): string => `/download?kategori=${kategori}#${encodeURIComponent(id)}`;

/** Catatan garansi per unit (nomor seri dicatat per unit terjual). */
export const catatanGaransiPerUnit = (p: ProdukToko): { id: string; en: string } => ({
  id: p.garansiBulan
    ? `Garansi ${p.garansiBulan} bulan berlaku per unit — nomor seri tiap unit dicatat saat terjual, masa garansi berjalan dari tanggal pembelian unit itu.`
    : 'Garansi berlaku per unit mengikuti ketentuan produk — nomor seri tiap unit dicatat saat terjual, masa garansi berjalan dari tanggal pembelian unit itu.',
  en: p.garansiBulan
    ? `The ${p.garansiBulan}-month warranty applies per unit — each unit's serial number is recorded when sold, and its warranty runs from that unit's purchase date.`
    : "Warranty applies per unit under the product terms — each unit's serial number is recorded when sold, and its warranty runs from that unit's purchase date.",
});
