/**
 * mega-menu.ts — lapisan LOGIC mega menu header desktop.
 * Menyiapkan data panel dari sumber yang sama dengan halaman
 * (cities, hardware, projects dari Supabase + fallback lokal);
 * tidak ada markup/visual di sini.
 */

export interface KotaMenu {
  slug: string;
  name: string;
  type: string;
  /** Kota markas (Solo) ditonjolkan di panel Jangkauan. */
  utama: boolean;
}

/** Chip kota panel Layanan: urutan data apa adanya, Solo ditandai utama. */
export function kotaMenu(cities: unknown): KotaMenu[] {
  if (!Array.isArray(cities)) return [];
  return cities
    .filter(
      (c: any) =>
        c && typeof c.slug === 'string' && c.slug && typeof c.name === 'string' && c.name,
    )
    .map((c: any) => ({
      slug: c.slug,
      name: c.name,
      type: typeof c.type === 'string' ? c.type : '',
      utama: c.slug === 'solo',
    }));
}

export interface KategoriMesinMenu {
  key: string;
  label: string;
  jumlah: number;
  /** Nama model asli kategori ini (maks 3) untuk panel. */
  model: string[];
  modelEn: string[];
  /** Harga termurah kategori dari data hardware; 0 bila tak ada. */
  hargaMulai: number;
}

/** Kategori mesin + jumlah model + contoh model + harga mulai,
 *  semua dari katalog hardware yang tayang. */
export function kategoriMesinMenu(
  hardware: { category?: string; name?: string; price?: number; en?: { name?: string } }[],
  label: Record<string, string>,
): KategoriMesinMenu[] {
  const grup = new Map<string, { name?: string; price?: number; en?: { name?: string } }[]>();
  for (const h of hardware ?? []) {
    if (!h?.category) continue;
    grup.set(h.category, [...(grup.get(h.category) ?? []), h]);
  }
  return [...grup.entries()].map(([key, items]) => ({
    key,
    label: label[key] ?? key,
    jumlah: items.length,
    model: items.map((i) => i.name).filter(Boolean).slice(0, 3) as string[],
    modelEn: items
      .map((i) => i.en?.name || i.name)
      .filter(Boolean)
      .slice(0, 3) as string[],
    hargaMulai: (() => { const h = items.map((i) => i.price ?? 0).filter((v) => v > 0); return h.length ? Math.min(...h) : 0; })(),
  }));
}

export interface SorotanMesin {
  name: string;
  /** Tautan langsung halaman detail produk unggulan. */
  href: string;
  /** Cover foto produk unggulan dari katalog hardware Supabase
   *  (site_content.hardware image/gallery), bukan aset lokal. */
  cover: string;
  tag: string;
  desc: string;
  price: number;
  en?: { name?: string; tag?: string; desc?: string };
}

/** Mesin unggulan panel: yang bertag BEST SELLER, selain itu
 *  item pertama katalog. Null bila katalog kosong. */
export function sorotanMesin(
  hardware: { id?: number | string; slug?: string; name?: string; tag?: string; desc?: string; price?: number; image?: string; gallery?: string[]; en?: SorotanMesin['en'] }[],
): SorotanMesin | null {
  const daftar = (hardware ?? []).filter((h) => h?.name);
  const pilih = daftar.find((h) => /best/i.test(h.tag ?? '')) ?? daftar[0];
  if (!pilih) return null;
  const slug = pilih.slug || pilih.name!.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `hardware-${pilih.id ?? ''}`;
  return {
    name: pilih.name!,
    href: `/hardware/${slug}`,
    cover: pilih.image || pilih.gallery?.find(Boolean) || '',
    tag: pilih.tag ?? '',
    desc: pilih.desc ?? '',
    price: pilih.price ?? 0,
    en: pilih.en,
  };
}

export interface SorotanPortofolio {
  total: number;
  contoh: { client: string; city: string; slug: string; clientEn?: string; cityEn?: string } | null;
}

/** Sorotan panel Perusahaan: total proyek tercatat + satu contoh asli. */
export function sorotanPortofolio(
  projects: { client?: string; city?: string; slug?: string; en?: { client?: string; city?: string } }[],
): SorotanPortofolio {
  const daftar = Array.isArray(projects) ? projects : [];
  const contoh = daftar.find((p) => p?.client && p?.slug);
  return {
    total: daftar.length,
    contoh: contoh
      ? {
          client: contoh.client!,
          city: contoh.city ?? '',
          slug: contoh.slug!,
          clientEn: contoh.en?.client,
          cityEn: contoh.en?.city,
        }
      : null,
  };
}
