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

export interface InfoKotaEn {
  intro: string;
  landmark: string;
  districts: string[];
  businessTypes: string[];
  faq: FaqKota[];
}

export interface InfoKota {
  intro: string;
  landmark: string;
  /** Versi Inggris dari field `en` cityInfo; kosong = fallback ID. */
  en: InfoKotaEn;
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
  const enRaw: Record<string, any> =
    r.en && typeof r.en === 'object' ? r.en : {};
  const districts = daftarTeks(r.districts);
  const businessTypes = daftarTeks(r.businessTypes);
  const faq = daftarFaq(r.faq);
  const enDistricts = daftarTeks(enRaw.districts);
  const enBusinessTypes = daftarTeks(enRaw.businessTypes);
  const enFaq = daftarFaq(enRaw.faq);
  return {
    intro: teks(r.intro),
    landmark: teks(r.landmark),
    en: {
      intro: teks(enRaw.intro),
      landmark: teks(enRaw.landmark),
      // Daftar EN beda jumlah dari ID = basi; jatuh utuh ke ID,
      // jangan campur per indeks.
      districts: enDistricts.length === districts.length ? enDistricts : [],
      businessTypes: enBusinessTypes.length === businessTypes.length ? enBusinessTypes : [],
      faq: enFaq.length === faq.length ? enFaq : [],
    },
    districts,
    businessTypes,
    faq,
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
  /** Ringkas Inggris (landmark EN, cadangan intro EN); kosong = ID. */
  ringkasEn: string;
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
      ringkasEn: i?.en.landmark || i?.en.intro || '',
      path: `/kota/${c.slug}`,
    };
  });
}

/**
 * Posisi skematis kota di peta /jangkauan (koordinat relatif 0–100,
 * bukan jarak/waktu tempuh). Solo pusat Kandang; kota lain mengikuti
 * arah mata angin kasar dari Solo supaya mudah dibaca sekilas.
 */
export const POSISI_PETA: Record<string, { x: number; y: number }> = {
  semarang: { x: 18, y: 21 },
  jogja: { x: 28, y: 59 },
  boyolali: { x: 50, y: 36 },
  klaten: { x: 43, y: 53 },
  solo: { x: 68, y: 44 },
  sukoharjo: { x: 70, y: 59 },
  karanganyar: { x: 86, y: 49 },
  sragen: { x: 90, y: 31 },
  wonogiri: { x: 85, y: 70 },
  ngawi: { x: 116, y: 33 },
  madiun: { x: 130, y: 47 },
  surabaya: { x: 142, y: 26 },
};
