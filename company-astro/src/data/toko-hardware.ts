/**
 * toko-hardware.ts — model toko online hardware (murni, aman client).
 * Skema koordinasi Control (tab Toko Hardware):
 * site_content.hardware per item diperluas:
 *   tayangToko boolean, garansiBulan int|null, beratGram int|null,
 *   kompatibelApp string (cth. "Kaki Lima, SIBOS"),
 *   driverDownloadId/manualDownloadId string (id item Download
 *   Center), varian [{ id, label, harga int|null, stok int|null }]
 * Stok SATU SUMBER (keputusan Control 21 Des 2026, file
 * hardware-gid-stok-satu-sumber.migration.sql): hanya tabel
 * hardware_stock lewat RPC publik hardware_stock_publik().
 * product_key = String(id) untuk kolam produk, '<id>:<varian_id>'
 * untuk kolam varian; tersedia = stock_on_hand - stock_reserved.
 * varian[].stok di JSON katalog DIPENSIUNKAN — tidak dibaca lagi
 * (dimigrasi Control ke baris '<id>:<varian_id>' lalu kuncinya
 * dibuang; urutan aman SQL dulu baru deploy kode ini, membalik
 * urutan = status 'konfirmasi' jujur sementara). Unit/garansi:
 * hardware_units (serial, status, warranty_*). Pesanan:
 * hardware_orders (rancangan SQL Control, belum dijalankan) status
 * menunggu_bayar|menunggu_verifikasi|terverifikasi|dikemas|dikirim|
 * selesai|batal, kode unik, bukti bayar privat (proof_path).
 * Harga varian null = harga katalog produk. Belum ada baris
 * stok = status 'konfirmasi',
 * bukan karangan "tersedia".
 */
import type { HardwareItem } from './local';

export interface VarianToko {
  id: string;
  label: string;
  /** null = pakai harga katalog produk. */
  harga: number | null;
  /** Stok kolam varian dari hardware_stock ('<id>:<varian_id>');
   *  null = tidak ada baris varian, pakai kolam produk. Bukan
   *  lagi dari JSON katalog (varian[].stok dipensiunkan). */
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
    // r.stok (JSON) sengaja TIDAK dibaca: stok satu sumber
    // hardware_stock, diisi normalisasiProdukToko dari peta stok.
    out.push({
      id: teks(r.id) || slugHardware(label),
      label,
      harga: harga != null && harga > 0 ? Math.round(harga) : null,
      stok: null,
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
  const konflik = new Set<string>();
  const pasang = (kunci: string, nilai: number) => {
    // Baris ganda se-product_key dengan nilai beda = ambigu
    // (unique index Control belum tentu terpasang): tandai
    // tidak diketahui, jangan menebak baris mana yang benar.
    if (peta.has(kunci) && peta.get(kunci) !== nilai) konflik.add(kunci);
    else peta.set(kunci, nilai);
  };
  if (!Array.isArray(rows)) return peta;
  for (const mentah of rows) {
    if (!mentah || typeof mentah !== 'object') continue;
    const r = mentah as Record<string, any>;
    const kunci = teks(r.product_key) || (r.product_key != null ? String(r.product_key) : '');
    if (!kunci) continue;
    if ('stok_tersedia' in r) {
      const tersedia = angka(r.stok_tersedia);
      if (tersedia == null) continue;
      pasang(kunci, Math.max(0, Math.floor(tersedia)));
      continue;
    }
    if (!('stock_on_hand' in r) && !('stock_reserved' in r)) continue;
    const onHand = angka(r.stock_on_hand);
    const reserved = angka(r.stock_reserved);
    // Salah satu null = tidak diketahui (sama seperti RPC
    // greatest(0, on_hand - reserved) -> null), bukan 0/habis.
    if (onHand == null || reserved == null) continue;
    pasang(kunci, Math.max(0, Math.floor(onHand - reserved)));
  }
  for (const kunci of konflik) peta.delete(kunci);
  return peta;
}

/** Kunci kolam stok varian di hardware_stock: '<id>:<varian_id>'. */
export const kunciStokVarian = (id: number | string, varianId: string): string =>
  `${id}:${varianId}`;

/**
 * Stok efektif produk dari kolam-kolamnya tanpa dobel hitung:
 * jumlah kolam varian yang punya baris sendiri + kolam produk
 * SEKALI bila ada varian tanpa baris sendiri (atau tanpa varian).
 * Semua kolam tidak diketahui = null. (Bug lama: 3 varian
 * stok-null + stok produk 5 terhitung 15.)
 */
export function stokEfektifProduk(p: {
  varian: { stok: number | null }[];
  stokTersedia: number | null;
}): number | null {
  let total: number | null = null;
  let adaTanpaBarisSendiri = p.varian.length === 0;
  for (const v of p.varian) {
    if (v.stok == null) adaTanpaBarisSendiri = true;
    else total = (total ?? 0) + v.stok;
  }
  if (adaTanpaBarisSendiri && p.stokTersedia != null)
    total = (total ?? 0) + p.stokTersedia;
  return total;
}

export function normalisasiProdukToko(
  item: HardwareItem & Record<string, any>,
  stok?: Map<string, number>,
): ProdukToko {
  const varian = normalisasiVarian(item.varian).map((v) => ({
    ...v,
    stok: stok?.has(kunciStokVarian(item.id, v.id))
      ? stok.get(kunciStokVarian(item.id, v.id))!
      : null,
  }));
  const stokTersedia = stok?.has(String(item.id)) ? stok.get(String(item.id))! : null;
  const tayangToko = item.tayangToko === true;
  const stokEfektif = stokEfektifProduk({ varian, stokTersedia });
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

/** Hanya saklar Control menyala eksplisit (tayangToko=true) yang
 *  tampil di web Company. false DAN belum diisi (undefined/null)
 *  sama-sama disembunyikan seluruhnya (keputusan Amin 21 Des 2026). */
export const disembunyikanDariWeb = (item: Record<string, any>): boolean =>
  item?.tayangToko !== true;

export const daftarProdukToko = (
  hardware: (HardwareItem & Record<string, any>)[],
  stok?: Map<string, number>,
): ProdukToko[] =>
  hardware
    .filter((h) => !disembunyikanDariWeb(h))
    .map((h) => normalisasiProdukToko(h, stok));

/** Harga katalog valid; null/kosong/<=0 = belum dijual online, bukan Rp0. */
export const hargaKatalog = (p: Pick<ProdukToko, 'price'>): number | null => {
  const n = angka(p.price);
  return n != null && n > 0 ? Math.round(n) : null;
};

/** Harga tampil: varian termurah bila ada harga varian, selain itu katalog. */
export function hargaTampil(p: ProdukToko): { harga: number | null; mulaiDari: boolean } {
  const katalog = hargaKatalog(p);
  if (!p.varian.length) return { harga: katalog, mulaiDari: false };
  const kandidat = p.varian
    .map((v) => v.harga ?? katalog)
    .filter((n): n is number => n != null);
  if (!kandidat.length) return { harga: null, mulaiDari: false };
  const min = Math.min(...kandidat);
  return { harga: min, mulaiDari: new Set(kandidat).size > 1 };
}

export const hargaVarian = (p: ProdukToko, v: VarianToko | null): number | null =>
  v?.harga ?? hargaKatalog(p);

/** Label harga kosong ID/EN — sama dengan status belum dijual online. */
export const LABEL_HARGA_KOSONG = { id: 'Belum dijual online', en: 'Not sold online yet' };

export const stokVarian = (p: ProdukToko, v: VarianToko | null): number | null =>
  v?.stok ?? p.stokTersedia;

export const bisaMasukKeranjang = (p: ProdukToko, v: VarianToko | null = null): boolean => {
  if (!p.tayangToko) return false;
  if (hargaVarian(p, v) == null) return false;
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
