/* Katalog live snapshot build (scripts/fetch-catalog.mjs):
   37 blueprint tampil dari Supabase Control + CMS tayang, sama
   seperti React sekarang. Harga di snapshot hanya untuk urutan
   gratis→termurah + tampilan awal; harga checkout tetap dibaca
   live dari Control saat halaman dibuka (island/api.ts). */
import snapshot from "./catalog-live.json";

export interface LivePackage {
  label: string;
  price: number | null;
  priceBefore: number | null;
  /* Status gratis eksplisit Control; hanya paket blueprint. */
  free?: boolean;
}
export interface LiveChapter {
  title: string;
  subtitle: string | null;
  summary: string | null;
  documents: string[];
  preview: { heading: string | null; paragraphs: string[] }[] | null;
}
export interface LiveEntry {
  key: string | null;
  catalogSlug: string;
  slug: string;
  name: string;
  category: string;
  place: string | null;
  description: string | null;
  bundleApp: string | null;
  waktuMulai: string | null;
  chapterCount: number | null;
  documentCount: number | null;
  modalLabel: string | null;
  modalMin: number | null;
  modalMax: number | null;
  margin: string | null;
  bep: string | null;
  bepLabel: string | null;
  balikModal: string | null;
  pelanggan: string | null;
  produkInti: string | null;
  kanal: string | null;
  risiko: string | null;
  alat: string[];
  bahan: string[];
  calc: Record<string, number | string> | null;
  imageUrl: string | null;
  imageAlt: string | null;
  featured: boolean;
  featuredOrder: number | null;
  orderIndex: number | null;
  packages: Record<string, LivePackage>;
  seo: {
    title?: string;
    description?: string;
    keywords?: string[];
    faq?: { q: string; a: string }[];
  } | null;
  chapters: LiveChapter[];
  templates: {
    id: string;
    title: string;
    purpose: string | null;
    category: string | null;
  }[];
}

export const LIVE_ENTRIES = snapshot.entries as unknown as LiveEntry[];
export const liveBySlug = (slug: string) =>
  LIVE_ENTRIES.find((e) => e.slug === slug);

/* Gratis = status eksplisit free=true DAN harga paket Blueprint
   kosong/0, sama persis aturan server isFreeBlueprint
   (supabase/functions/ide-bisnis-learning/entitlement.ts).
   Harga kosong tanpa free=true = harga belum diatur, BUKAN
   gratis — jangan dilabeli Gratis. Entri snapshot ini sudah
   tersaring tampil+visible+active di fetch-catalog. */
export const isFreePackage = (e: LiveEntry, key: string) =>
  e.packages[key]?.free === true && !(e.packages[key]?.price ?? 0);
export const isFreeEntry = (e: LiveEntry) => isFreePackage(e, "blueprint");
/* Paket apa pun gratis (materi ikut terbuka); badge katalog
   tetap hanya untuk Blueprint Saja gratis. */
export const hasFreePackage = (e: LiveEntry) =>
  Object.keys(e.packages).some((k) => isFreePackage(e, k));

/* Urutan katalog React: gratis dulu, lalu termurah (harga paket
   termurah yang ditawarkan), seri mempertahankan urutan katalog. */
export function sortPrice(e: LiveEntry): number {
  /* Gratis selalu paling depan: harga paket +Template yang
     berbayar tidak boleh menyeret blueprint gratis ke halaman
     belakang (sebelumnya gratis Rp25rb template kalah dari
     blueprint berbayar Rp15rb, badge-nya tidak terlihat). */
  if (isFreeEntry(e)) return 0;
  const prices = Object.values(e.packages)
    .map((p) => p.price)
    .filter((p): p is number => typeof p === "number" && p > 0);
  return prices.length ? Math.min(...prices) : 0;
}
export const catalogSorted = [...LIVE_ENTRIES].sort(
  (a, b) => sortPrice(a) - sortPrice(b),
);

/* Kartu pilihan Control (featured + featuredOrder), maks 4 —
   sekarang 3 hampers Natal + Jasa Foto Produk UMKM (urutan 4). */
export const picks = LIVE_ENTRIES.filter((e) => e.featured)
  .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
  .slice(0, 4);
export const picksAreHampers =
  picks.length > 0 && picks.every((e) => e.slug.startsWith("hampers-"));

export const templateOffered = (e: LiveEntry) =>
  (e.packages.blueprint_template?.price ?? 0) > 0 ||
  (e.packages.blueprint_app_template?.price ?? 0) > 0 ||
  isFreePackage(e, "blueprint_template") ||
  isFreePackage(e, "blueprint_app_template");

export const rupiah = (n: number) =>
  "Rp" + n.toLocaleString("id-ID");
