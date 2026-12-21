/**
 * blueprint.ts — lapisan DATA blueprint Ide Bisnis untuk Company.
 * Sumber: Supabase `site_content` key `ide_bisnis_catalog` (katalog
 * Control yang sama dengan idebisnis.kasirsolo.com). Hanya entri
 * Tayang + Tampil + Aktif (status "tampil", visible & active bukan
 * false) yang dipakai; draft/nonaktif tidak pernah ditampilkan.
 * Dipakai bersama loader build (data/portfolio.ts) dan penyegaran
 * live di browser (logic/blueprint-sidebar.ts).
 */

export interface BlueprintSidebar {
  /** Kunci katalog Control (mis. IB-KOPI-GEROBAKAN); ref blok manual. */
  kunci: string;
  slug: string;
  nama: string;
  kategori: string;
  foto: string | null;
  fotoAlt: string;
  modalLabel: string;
  /** Deskripsi katalog (materi relevansi sisipan artikel). */
  deskripsi: string;
  /** Jenis tempat usaha katalog, bila ada. */
  tempat: string;
  bab: number | null;
  /** Harga paket Blueprint Saja; null bila kosong di database. */
  harga: number | null;
  gratis: boolean;
  /** Halaman detail blueprint di situs Ide Bisnis. */
  url: string;
  /** Teks Inggris dari site_content.blueprintEn (kunci slug katalog). */
  en?: { name?: string; category?: string; imageAlt?: string; modalLabel?: string; description?: string };
}

/* Slug katalog Control sebagian beda dari slug website Ide Bisnis. */
const ALIAS_SLUG: Record<string, string> = {
  'kopi-gerobakan': 'kopi-gerobak',
  'toko-kelontong-modern': 'toko-kelontong',
  'agen-rosok': 'rosok-lapak',
};

const rekaman = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
const teks = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const urlAman = (v: unknown): string | null =>
  typeof v === 'string' && /^https:\/\//.test(v) ? v : null;

/** Foto Cloudinary dinaikkan transformasi lebar sidebar (320px x2). */
export function fotoBlueprint(url: string | null): string | null {
  if (!url) return null;
  const penanda = '/image/upload/';
  const at = url.indexOf(penanda);
  if (!url.includes('res.cloudinary.com') || at < 0) return url;
  const sisa = url.slice(at + penanda.length);
  if (/^(f_|q_|w_|h_|c_)/.test(sisa.split('/')[0] ?? '')) return url;
  return `${url.slice(0, at + penanda.length)}f_auto,q_auto,w_640/${sisa}`;
}

function normalisasiEntri(
  value: unknown,
  enMap?: Record<string, BlueprintSidebar['en']>,
): BlueprintSidebar | null {
  const row = rekaman(value);
  if (row.status !== 'tampil' || row.visible === false || row.active === false) {
    return null;
  }
  const slugMentah = teks(row.slug);
  const nama = teks(row.name);
  if (!slugMentah || !nama) return null;
  const slug = ALIAS_SLUG[slugMentah] ?? slugMentah;
  const paket = rekaman(rekaman(row.packages).blueprint);
  const harga =
    typeof paket.price === 'number' && paket.price > 0 ? paket.price : null;
  const bab =
    typeof row.chapterCount === 'number' && row.chapterCount > 0
      ? Math.round(row.chapterCount)
      : null;
  return {
    kunci: teks(row.key),
    slug,
    nama,
    kategori: teks(row.category),
    foto: fotoBlueprint(urlAman(row.imageUrl) ?? urlAman(row.image_url)),
    fotoAlt: teks(row.imageAlt) || nama,
    modalLabel: teks(row.modalLabel) || teks(rekaman(row.estimate).modal),
    deskripsi: teks(row.description),
    tempat: teks(row.place),
    bab,
    harga,
    gratis: paket.free === true,
    url: `https://idebisnis.kasirsolo.com/blueprint/${slug}/`,
    en: enMap?.[slugMentah] ?? enMap?.[slug],
  };
}

/** Nilai `site_content.ide_bisnis_catalog` -> daftar blueprint tayang. */
export function daftarBlueprintTayang(
  value: unknown,
  enValue?: unknown,
): BlueprintSidebar[] {
  const enMap =
    enValue && typeof enValue === 'object' && !Array.isArray(enValue)
      ? (enValue as Record<string, BlueprintSidebar['en']>)
      : undefined;
  let isi: unknown = value;
  if (typeof isi === 'string') {
    try {
      isi = JSON.parse(isi) as unknown;
    } catch {
      return [];
    }
  }
  if (!Array.isArray(isi)) return [];
  return isi
    .map((v) => normalisasiEntri(v, enMap))
    .filter((b): b is BlueprintSidebar => b !== null);
}

/** Satu blueprint acak; `kecualiSlug` menghindari pengulangan saat diacak ulang. */
export function blueprintAcak(
  daftar: BlueprintSidebar[],
  kecualiSlug?: string,
): BlueprintSidebar | null {
  if (!daftar.length) return null;
  const pilihan =
    daftar.length > 1 && kecualiSlug
      ? daftar.filter((b) => b.slug !== kecualiSlug)
      : daftar;
  return pilihan[Math.floor(Math.random() * pilihan.length)] ?? null;
}

/** Beberapa blueprint acak berbeda slug (susunan sidebar). */
export function blueprintAcakBanyak(
  daftar: BlueprintSidebar[],
  jumlah: number,
): BlueprintSidebar[] {
  const acak = [...daftar];
  for (let i = acak.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [acak[i], acak[j]] = [acak[j]!, acak[i]!];
  }
  return acak.slice(0, Math.max(0, jumlah));
}

export function labelModalSingkat(label: string): string {
  return label.replace(/^Rp\s*/i, '').replace(/\s+/g, '');
}

export const labelHargaBlueprint = (b: BlueprintSidebar): string =>
  b.gratis
    ? 'Gratis'
    : b.harga
      ? `Rp${b.harga.toLocaleString('id-ID')}`
      : '';
