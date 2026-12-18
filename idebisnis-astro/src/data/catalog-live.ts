/* Katalog live snapshot build (scripts/fetch-catalog.mjs):
   37 blueprint tampil dari Supabase Control + CMS tayang, sama
   seperti React sekarang. Harga di snapshot hanya untuk urutan
   gratis→termurah + tampilan awal; harga checkout tetap dibaca
   live dari Control saat halaman dibuka (island/api.ts). */
import snapshot from "./catalog-live.json";
import { isShown } from "../lib/shown";
import {
  resolvePackage,
  type PackageEntry,
  type PackageKey,
} from "../lib/package";

export { isShown };

export interface LivePackage {
  label: string;
  price: number | null;
  priceBefore: number | null;
  /* Status gratis eksplisit Control per paket. */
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
  /* Status tampil Supabase apa adanya; isShown() satu-satunya
     penentu publik (status tampil/tayang + visible + active). */
  status: string;
  visible: boolean;
  active: boolean;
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

/* Snapshot build sudah tersaring tampil+visible+active di
   fetch-catalog.mjs, jadi entri snapshot ditandai status itu
   apa adanya; entri segar catalog-server membawa status asli
   baris katalognya. */
export const LIVE_ENTRIES = (
  snapshot.entries as unknown as LiveEntry[]
).map((e) => ({
  ...e,
  status: e.status ?? "tampil",
  visible: e.visible !== false,
  active: e.active !== false,
})).filter(isShown);
export const liveBySlug = (slug: string) =>
  LIVE_ENTRIES.find((e) => e.slug === slug);

/* SATU definisi "materi gratis" untuk semua permukaan
   penemuan (badge/filter/chip katalog, pencarian, hero,
   dashboard, bandingkan, urutan katalog): materi terbuka
   gratis bila paket mana pun yang membuka materi dan
   benar-benar ditawarkan berstatus gratis — Blueprint Saja
   gratis ATAU Blueprint + SOP gratis ATAU paket 3
   (Blueprint + Aplikasi + SOP) gratis, paket 3 hanya bila
   bundleApp terisi. Warisan blueprint_app (aplikasi saja)
   tidak pernah ditawarkan untuk pesanan baru
   (lib/package.ts), jadi tidak ikut dihitung. Resolusi paket dari
   lib/package.ts: slot app_template berlabel template
   dengan bundleApp kosong adalah paket +SOP, sedangkan
   slot berlabel Aplikasi dengan bundleApp kosong tidak
   ditawarkan dan tidak membuka apa pun. Gratis = status
   eksplisit free=true DAN harga slot sumber kosong/0;
   harga kosong tanpa free=true = belum diatur, BUKAN
   gratis. Blueprint tidak tampil (isShown false:
   status bukan tampil/tayang, visible=false, atau
   active=false) tidak pernah gratis/ditawarkan.
   Permukaan client (live-catalog/mine/compare) tidak
   mengimpor modul ini (snapshot build ikut terbundel),
   jadi mereka memakai packageOptions lib/package.ts yang
   sama: opsi offered && free — definisi yang sama, bukan
   definisi kedua. */
export interface MateriFreeEntry {
  status?: string | null;
  visible?: boolean | null;
  active?: boolean | null;
  bundleApp?: string | null;
  packages?: Record<
    string,
    { label?: string; price?: number | null; free?: boolean } | undefined
  >;
}
const MATERI_PACKAGE_KEYS: PackageKey[] = [
  "blueprint",
  "blueprint_template",
  "blueprint_app_template",
];
const asPackageEntry = (e: MateriFreeEntry): PackageEntry => ({
  bundleApp: e.bundleApp ?? null,
  packages: (e.packages ?? {}) as PackageEntry["packages"],
});
/** Paket `key` gratis dan benar-benar ditawarkan (slot
 * sumber hasil resolusi lib/package.ts). */
export const isFreePackage = (
  e: MateriFreeEntry,
  key: string,
): boolean => {
  if (!isShown(e)) return false;
  const r = resolvePackage(asPackageEntry(e), key as PackageKey);
  if (!r.available || !r.sourceKey) return false;
  const slot = e.packages?.[r.sourceKey];
  return slot?.free === true && !(slot?.price ?? 0);
};
/** Materi blueprint ini terbuka gratis (definisi di atas). */
export const isMateriFreeEntry = (e: MateriFreeEntry): boolean =>
  MATERI_PACKAGE_KEYS.some((key) => isFreePackage(e, key));
/* Nama lama dipertahankan sebagai alias definisi yang sama
   supaya permukaan yang sudah mengimpornya (detail,
   modal pencarian) ikut definisi materi gratis ini. */
export const isFreeEntry = isMateriFreeEntry;
export const hasFreePackage = isMateriFreeEntry;

/* Urutan katalog: materi gratis dulu, lalu termurah (harga
   paket termurah yang benar-benar ditawarkan), seri
   mempertahankan urutan katalog. Tanpa paket ditawarkan =
   paling belakang, bukan menyamai gratis. */
export function sortPrice(e: LiveEntry): number {
  if (isMateriFreeEntry(e)) return 0;
  const prices: number[] = [];
  for (const key of MATERI_PACKAGE_KEYS) {
    const r = resolvePackage(asPackageEntry(e), key);
    if (!r.available || !r.sourceKey) continue;
    const price = e.packages[r.sourceKey]?.price;
    if (typeof price === "number" && price > 0) prices.push(price);
  }
  return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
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

/* Template SOP hanya diklaim bila paket template efektif
   ditawarkan (resolusi lib/package.ts), termasuk yang
   gratis; slot aplikasi tanpa bundleApp tidak dihitung. */
export const templateOffered = (e: LiveEntry) =>
  isShown(e) &&
  (resolvePackage(asPackageEntry(e), "blueprint_template").available ||
    resolvePackage(asPackageEntry(e), "blueprint_app_template").available);

export const rupiah = (n: number) =>
  "Rp" + n.toLocaleString("id-ID");
