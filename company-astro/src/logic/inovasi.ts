/**
 * inovasi.ts — lapisan LOGIC halaman produk /inovasi/[slug].
 * Data produk datang dari tabel `products` Supabase (hanya Tayang +
 * Tampil + Aktif) lewat data/portfolio.ts `katalogProduk`; di sini
 * hanya slug, label harga, dan pemilihan produk lain. Tidak ada
 * markup/visual di file ini.
 */
import type { ProdukKatalog } from '../data/portfolio';

export type ProdukInovasi = ProdukKatalog;

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Slug halaman produk: app_type katalog, cadangan dari nama produk. */
export function slugProduk(p: ProdukInovasi): string {
  return slugify(p.appType || p.name) || slugify(p.name);
}

/** Path halaman produk Company untuk satu produk katalog. */
export function pathProduk(p: ProdukInovasi): string {
  return `/inovasi/${slugProduk(p)}`;
}

/**
 * Label posisi produk di etalase beranda. Label mengikuti produknya,
 * bukan urutan katalog, supaya tidak tertukar saat urutan di Control
 * berubah. Produk baru memakai label netral sampai posisinya jelas.
 */
export function badgeProduk(p: Pick<ProdukInovasi, 'appType' | 'name'>): string {
  const slug = slugProduk(p as ProdukInovasi);
  if (slug === 'kaki5' || slug.endsWith('-kaki5')) return 'Kaki lima';
  if (slug === 'rosok' || slug.endsWith('-rosok')) return 'Warung & toko';
  if (slug === 'idebisnis' || slug.endsWith('-idebisnis')) return 'Blueprint usaha';
  return 'Produk Kasol';
}

/** Label harga tampil: harga database, else label status harga. */
export function labelHarga(p: ProdukInovasi): string | null {
  const label = p.priceLabel || p.priceStatusLabel;
  return label ? label.replace(/^Rp\s+/, 'Rp') : null;
}

/** Harga coret (sebelum diskon) dari database, bila ada. */
export function labelHargaCoret(p: ProdukInovasi): string | null {
  return p.priceBeforeLabel
    ? p.priceBeforeLabel.replace(/^Rp\s+/, 'Rp')
    : null;
}

/** Fitur bersih dari database: trim, buang kosong, tanpa duplikat. */
export function fiturProduk(p: ProdukInovasi): string[] {
  const terlihat = new Set<string>();
  const fitur: string[] = [];
  for (const f of p.features) {
    const teks = f.trim();
    if (!teks || terlihat.has(teks.toLowerCase())) continue;
    terlihat.add(teks.toLowerCase());
    fitur.push(teks);
  }
  return fitur;
}

/** Produk inovasi lain untuk seksi terkait (selain produk ini). */
export function produkLainnya(
  semua: ProdukInovasi[],
  produk: ProdukInovasi,
  maks = 4,
): ProdukInovasi[] {
  return semua.filter((p) => slugProduk(p) !== slugProduk(produk)).slice(0, maks);
}

/** Slug produk yang masuk menu Layanan, bukan dropdown Inovasi. */
export const SLUG_IDE_BISNIS = 'idebisnis';

/** Produk dropdown Inovasi: katalog tayang selain produk menu Layanan. */
export function produkMenuInovasi(semua: ProdukInovasi[]): ProdukInovasi[] {
  return semua.filter((p) => slugProduk(p) !== SLUG_IDE_BISNIS);
}

/** Ide Bisnis untuk kartu khusus panel Inovasi, bila tayang di katalog. */
export function produkIdeBisnis(
  semua: ProdukInovasi[],
): ProdukInovasi | undefined {
  return semua.find((p) => slugProduk(p) === SLUG_IDE_BISNIS);
}

/** Badge etalase versi Inggris; pasangan badgeProduk. */
export function badgeProdukEn(p: Pick<ProdukInovasi, 'appType' | 'name'>): string {
  const slug = slugProduk(p as ProdukInovasi);
  if (slug === 'kaki5' || slug.endsWith('-kaki5')) return 'Street vendors';
  if (slug === 'rosok' || slug.endsWith('-rosok')) return 'Food stalls & shops';
  if (slug === 'idebisnis' || slug.endsWith('-idebisnis')) return 'Business blueprints';
  return 'Kasol product';
}

/** Label harga Inggris dari field en; fallback label Indonesia. */
export function labelHargaEn(p: ProdukInovasi): string | null {
  const label = p.en?.priceLabel || p.en?.priceStatusLabel || labelHarga(p);
  return label ? label.replace(/^Rp\s+/, 'Rp') : null;
}

/** Harga coret Inggris dari field en; fallback label Indonesia. */
export function labelHargaCoretEn(p: ProdukInovasi): string | null {
  const label = p.en?.priceBeforeLabel || p.priceBeforeLabel;
  return label ? label.replace(/^Rp\s+/, 'Rp') : null;
}
