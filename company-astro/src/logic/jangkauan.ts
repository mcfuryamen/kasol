/**
 * jangkauan.ts — lapisan LOGIC halaman kota (/kota/[slug]).
 * Data kota dari Supabase site_content.cities + cityInfo (dikelola
 * Control > Konten Web > Jangkauan/Kota); file ini hanya menormalkan
 * bentuknya dan menentukan layak indeks. Tidak ada markup/visual.
 *
 * Anti halaman tipis: kota hanya layak indeks bila tidak ditandai
 * indexable:false di cityInfo. Default tetap layak indeks supaya
 * halaman lama tidak tiba-tiba hilang dari Google; menahan kota
 * adalah keputusan sadar lewat Control.
 */

export interface FaqKota {
  q: string;
  a: string;
}

export interface InfoKota {
  intro: string;
  landmark: string;
  /** Kecamatan/area yang dilayani di kota ini. */
  districts: string[];
  /** Jenis usaha yang cocok dilayani di kota ini. */
  businessTypes: string[];
  faq: FaqKota[];
  indexable: boolean;
}

const teks = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

const daftarTeks = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(teks).filter(Boolean) : [];

const daftarFaq = (v: unknown): FaqKota[] =>
  Array.isArray(v)
    ? v
        .map((x: any) => ({ q: teks(x?.q), a: teks(x?.a) }))
        .filter((x) => x.q && x.a)
    : [];

/** Normalkan satu entri cityInfo mentah dari Supabase/fallback lokal. */
export function infoKota(raw: unknown): InfoKota {
  const r: Record<string, any> =
    raw && typeof raw === 'object' ? (raw as Record<string, any>) : {};
  return {
    intro: teks(r.intro),
    landmark: teks(r.landmark),
    districts: daftarTeks(r.districts),
    businessTypes: daftarTeks(r.businessTypes),
    faq: daftarFaq(r.faq),
    indexable: r.indexable !== false,
  };
}

/** Peta slug -> InfoKota ternormalkan dari cityInfo mentah. */
export function petaInfoKota(
  raw: unknown,
): Record<string, InfoKota> {
  const hasil: Record<string, InfoKota> = {};
  if (raw && typeof raw === 'object') {
    for (const [slug, nilai] of Object.entries(raw as Record<string, unknown>)) {
      hasil[slug] = infoKota(nilai);
    }
  }
  return hasil;
}

/** Kota tetangga untuk internal linking antarhalaman jangkauan. */
const TETANGGA: Record<string, string[]> = {
  solo: ['sukoharjo', 'karanganyar', 'boyolali', 'klaten', 'sragen'],
  sukoharjo: ['solo', 'klaten', 'wonogiri', 'karanganyar'],
  klaten: ['solo', 'sukoharjo', 'boyolali', 'jogja'],
  boyolali: ['solo', 'klaten', 'semarang', 'sragen'],
  sragen: ['solo', 'karanganyar', 'ngawi', 'boyolali'],
  karanganyar: ['solo', 'sragen', 'sukoharjo', 'wonogiri'],
  wonogiri: ['sukoharjo', 'karanganyar', 'solo', 'klaten'],
  semarang: ['boyolali', 'solo', 'jogja'],
  jogja: ['klaten', 'solo', 'semarang'],
  surabaya: ['madiun', 'ngawi', 'sragen'],
  madiun: ['ngawi', 'surabaya', 'sragen', 'solo'],
  ngawi: ['madiun', 'sragen', 'surabaya', 'solo'],
};

export interface KotaRingkas {
  slug: string;
  name: string;
  type: string;
}

/** Daftar kota tetangga yang benar-benar ada di data cities. */
export function kotaTetangga(
  cities: KotaRingkas[],
  slug: string,
): KotaRingkas[] {
  const ada = new Map(cities.map((c) => [c.slug, c]));
  return (TETANGGA[slug] ?? [])
    .map((s) => ada.get(s))
    .filter((c): c is KotaRingkas => Boolean(c));
}

/** Slug kota dari nama kota proyek portofolio (via alias CITY_ALIASES). */
export function slugKotaDariNama(
  aliases: Record<string, string[]>,
  namaKota: string,
): string | null {
  const cari = namaKota.trim().toLowerCase();
  for (const [slug, nama] of Object.entries(aliases)) {
    if (nama.some((n) => n.toLowerCase() === cari)) return slug;
  }
  return null;
}

/** Alamat halaman khusus jangkauan (induk semua /kota/<slug>). */
export const PATH_JANGKAUAN = '/jangkauan';

export interface RingkasanJangkauan {
  totalKota: number;
  kandang: number;
  ekspansi: number;
  totalProyek: number;
}

/** Angka ringkas halaman /jangkauan — selalu dihitung dari data. */
export function ringkasanJangkauan(
  cities: KotaRingkas[],
  totalProyek: number,
): RingkasanJangkauan {
  return {
    totalKota: cities.length,
    kandang: cities.filter((c) => c.type === 'Kandang').length,
    ekspansi: cities.filter((c) => c.type === 'Ekspansi').length,
    totalProyek,
  };
}

export interface KartuKotaData {
  slug: string;
  name: string;
  type: string;
  kandang: boolean;
  jumlahProyek: number;
  ringkas: string;
  path: string;
}

/**
 * Data kartu kota halaman /jangkauan: gabungan cities + cityInfo +
 * jumlah proyek lokal. Teks ringkas memakai landmark, cadangan intro.
 */
export function daftarKartuKota(
  cities: KotaRingkas[],
  info: Record<string, InfoKota>,
  jumlahProyekKota: (slug: string) => number,
): KartuKotaData[] {
  return cities.map((c) => {
    const i = info[c.slug];
    return {
      slug: c.slug,
      name: c.name,
      type: c.type,
      kandang: c.type === 'Kandang',
      jumlahProyek: jumlahProyekKota(c.slug),
      ringkas: i?.landmark || i?.intro || '',
      path: `/kota/${c.slug}`,
    };
  });
}
