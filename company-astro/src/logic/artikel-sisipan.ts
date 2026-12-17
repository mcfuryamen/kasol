/**
 * artikel-sisipan.ts — lapisan LOGIC kartu sisipan tengah artikel
 * (produk katalog / portofolio terkait). Murni, tanpa DOM/markup.
 *
 * Relevansi: kecocokan kata kunci artikel (judul, ringkasan, tags,
 * kategori — berbobot) terhadap teks kandidat (produk: nama,
 * tagline, deskripsi, fitur; proyek: judul, klien, kategori/tag,
 * kota, deskripsi — berbobot). Skor = jumlah bobot artikel ×
 * bobot kandidat untuk tiap kata yang cocok; kata cocoknya
 * dikembalikan supaya pilihan bisa diaudit/dilaporkan.
 *
 * Pemilihan otomatis (arahan Amin): ACAK BERBOBOT dari kandidat
 * relevan (skor > 0), bukan selalu skor tertinggi — peluang
 * sebanding kuadrat skor, jadi yang jauh lebih relevan jauh
 * lebih berpeluang tapi kandidat relevan lain tetap bisa tampil.
 * Acaknya deterministik ber-seed slug artikel +
 * tanggal hari ini (WIB): build pada hari yang sama konsisten,
 * artikel yang sama berotasi kartu dari hari ke hari.
 * Skor nol semua: produk jatuh ke produk pertama katalog dengan
 * label jujur "Produk Kasol" (bukan "terkait"); portofolio dan
 * blueprint dilewati — tidak ada kartu karangan. Blueprint Ide
 * Bisnis (43+ tayang) dinilai dari nama, kategori, tempat, dan
 * deskripsi katalognya: katalognya banyak, jadi hampir tiap
 * topik usaha punya blueprint yang benar-benar relevan sebagai
 * materi narasi, bukan sekadar tautan artikel terkait.
 */
import type { Artikel, BlokArtikel } from '../data/artikel';
import type { ProdukKatalog } from '../data/portfolio';
import type { Project } from '../data/local';
import type { BlueprintSidebar } from '../data/blueprint';
import { slugProduk } from './inovasi';

const KATA_BUANG = new Set([
  // Indonesia
  'yang', 'dan', 'atau', 'untuk', 'dengan', 'dari', 'pada', 'ini', 'itu',
  'tidak', 'bisa', 'akan', 'juga', 'sudah', 'ada', 'dalam', 'agar', 'biar',
  'cara', 'saat', 'ketika', 'lebih', 'paling', 'tanpa', 'harus', 'jadi',
  'buat', 'kamu', 'anda', 'kami', 'kita', 'mereka', 'dia', 'nya', 'pun',
  'oleh', 'sebagai', 'antara', 'setelah', 'sebelum', 'sampai', 'kalau',
  'jika', 'maka', 'namun', 'tetapi', 'tapi', 'seperti', 'hingga', 'per',
  'usaha', 'bisnis',
  // Inggris
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'you',
  'are', 'how', 'why', 'what', 'when', 'into', 'without', 'more', 'most',
]);

/** Kata kunci ternormalisasi: huruf kecil, tanpa diakritik/tanda
 *  baca, min 3 huruf, tanpa kata buang. */
export const kataKunci = (teks: string): string[] =>
  teks
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((k) => k.length >= 3 && !KATA_BUANG.has(k));

type Berbobot = Map<string, number>;
const tambahKata = (peta: Berbobot, teks: string, bobot: number) => {
  for (const k of new Set(kataKunci(teks))) {
    peta.set(k, Math.max(peta.get(k) ?? 0, bobot));
  }
};

/** Kata kunci artikel berbobot: judul/tags terberat. */
const kataArtikel = (a: Pick<Artikel, 'title' | 'excerpt' | 'tags' | 'category'>) => {
  const peta: Berbobot = new Map();
  tambahKata(peta, a.title, 3);
  for (const t of a.tags) tambahKata(peta, t, 3);
  tambahKata(peta, a.category, 2);
  tambahKata(peta, a.excerpt, 1);
  return peta;
};

export interface KandidatSisipan<T> {
  item: T;
  skor: number;
  kataCocok: string[];
}

const nilaiKandidat = <T>(
  kata: Berbobot,
  item: T,
  bidang: [string, number][],
): KandidatSisipan<T> => {
  const peta: Berbobot = new Map();
  for (const [teks, bobot] of bidang) tambahKata(peta, teks, bobot);
  let skor = 0;
  const kataCocok: string[] = [];
  for (const [k, bobotArtikel] of kata) {
    const bobotKandidat = peta.get(k);
    if (bobotKandidat) {
      skor += bobotArtikel * bobotKandidat;
      kataCocok.push(k);
    }
  }
  return { item, skor, kataCocok };
};

/** Semua produk katalog tayang dinilai relevansinya (skor > 0
 *  saja), urut skor menurun. Katalog dari loader sudah hanya
 *  live+visible+active. */
export const kandidatProdukArtikel = (
  a: Pick<Artikel, 'title' | 'excerpt' | 'tags' | 'category'>,
  katalog: ProdukKatalog[],
): KandidatSisipan<ProdukKatalog>[] => {
  const kata = kataArtikel(a);
  return katalog
    .map((p) =>
      nilaiKandidat(kata, p, [
        [p.name, 3],
        [p.appType, 2],
        [p.tagline, 2],
        [p.description, 1],
        [p.features.join(' '), 1],
      ]),
    )
    .filter((k) => k.skor > 0)
    .sort((x, y) => y.skor - x.skor);
};

/** Semua proyek portofolio dinilai relevansinya (skor > 0 saja). */
export const kandidatPortofolioArtikel = (
  a: Pick<Artikel, 'title' | 'excerpt' | 'tags' | 'category'>,
  proyek: Project[],
): KandidatSisipan<Project>[] => {
  const kata = kataArtikel(a);
  return proyek
    .map((p) =>
      nilaiKandidat(kata, p, [
        [p.title, 2],
        [p.client, 2],
        [`${p.category} ${p.tag}`, 2],
        [p.city, 1],
        [p.desc, 1],
      ]),
    )
    .filter((k) => k.skor > 0)
    .sort((x, y) => y.skor - x.skor);
};

/** Hash string sederhana (FNV-1a) buat seed acak deterministik. */
const hashSeed = (teks: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < teks.length; i++) {
    h ^= teks.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

/** PRNG deterministik mulberry32 dari seed teks. */
const acakDariSeed = (seed: string): number => {
  let t = hashSeed(seed) + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Tanggal hari ini WIB (YYYY-MM-DD) buat seed rotasi harian. */
export const tanggalSeedHariIni = (kini = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(kini);

/**
 * Acak berbobot deterministik: peluang tiap kandidat sebanding
 * kuadrat skornya; seed sama = pilihan sama. Null bila tidak
 * ada kandidat relevan.
 */
export const pilihAcakBerbobot = <T>(
  kandidat: KandidatSisipan<T>[],
  seed: string,
): KandidatSisipan<T> | null => {
  const total = kandidat.reduce((n, k) => n + k.skor * k.skor, 0);
  if (!kandidat.length || total <= 0) return null;
  let undian = acakDariSeed(seed) * total;
  for (const k of kandidat) {
    undian -= k.skor * k.skor;
    if (undian < 0) return k;
  }
  return kandidat[kandidat.length - 1] ?? null;
};

export interface SisipanTerpilih<T> {
  item: T;
  skor: number;
  kataCocok: string[];
  /** true = relevan (label "terkait"); false = cadangan jujur. */
  terkait: boolean;
}

/**
 * Produk sisipan otomatis: acak berbobot kandidat relevan
 * (seed slug+tanggal+jenis). Tidak ada yang relevan: produk
 * pertama katalog sebagai cadangan berlabel jujur; katalog
 * kosong: null.
 */
export const produkSisipanOtomatis = (
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category'>,
  katalog: ProdukKatalog[],
  tanggal = tanggalSeedHariIni(),
): SisipanTerpilih<ProdukKatalog> | null => {
  const terpilih = pilihAcakBerbobot(
    kandidatProdukArtikel(a, katalog),
    `${a.slug}|${tanggal}|product`,
  );
  if (terpilih) return { ...terpilih, terkait: true };
  const cadangan = katalog[0];
  return cadangan
    ? { item: cadangan, skor: 0, kataCocok: [], terkait: false }
    : null;
};

/** Portofolio sisipan otomatis; tanpa kandidat relevan: null. */
export const portofolioSisipanOtomatis = (
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category'>,
  proyek: Project[],
  tanggal = tanggalSeedHariIni(),
): SisipanTerpilih<Project> | null => {
  const terpilih = pilihAcakBerbobot(
    kandidatPortofolioArtikel(a, proyek),
    `${a.slug}|${tanggal}|portfolio`,
  );
  return terpilih ? { ...terpilih, terkait: true } : null;
};

/** Semua blueprint tayang dinilai relevansinya (skor > 0 saja). */
const SINONIM_BLUEPRINT: Record<string, string[]> = {
  kaki: ['gerobakan', 'gerobak'],
  lima: ['gerobakan', 'gerobak'],
  gerobak: ['gerobakan'],
  kasir: ['kelontong'],
  toko: ['kelontong'],
  warung: ['kelontong'],
  menu: ['kuliner'],
  makanan: ['kuliner'],
  minuman: ['kuliner'],
  karyawan: ['kelontong'],
  stok: ['kelontong', 'kemasan'],
  loyalitas: ['kelontong'],
  pelanggan: ['kelontong'],
};

export const kandidatBlueprintArtikel = (
  a: Pick<Artikel, 'title' | 'excerpt' | 'tags' | 'category'>,
  daftar: BlueprintSidebar[],
): KandidatSisipan<BlueprintSidebar>[] => {
  const kata = kataArtikel(a);
  for (const [k, bobot] of [...kata]) {
    for (const sinonim of SINONIM_BLUEPRINT[k] ?? []) {
      kata.set(sinonim, Math.max(kata.get(sinonim) ?? 0, bobot));
    }
  }
  return daftar
    .map((b) =>
      nilaiKandidat(kata, b, [
        [b.nama, 4],
        [b.kategori, 3],
        [b.tempat, 2],
        [b.deskripsi, 1],
        [b.en?.name ?? '', 1],
        [b.en?.description ?? '', 1],
      ]),
    )
    .filter((k) => k.skor > 0)
    .sort((x, y) => y.skor - x.skor);
};

/** Blueprint sisipan otomatis; tanpa kandidat relevan: null. */
export const blueprintSisipanOtomatis = (
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category'>,
  daftar: BlueprintSidebar[],
  tanggal = tanggalSeedHariIni(),
): SisipanTerpilih<BlueprintSidebar> | null => {
  const terpilih = pilihAcakBerbobot(
    kandidatBlueprintArtikel(a, daftar),
    `${a.slug}|${tanggal}|blueprint`,
  );
  return terpilih ? { ...terpilih, terkait: true } : null;
};

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Produk manual dari ref blok: cocok slug produk, id, appType,
 *  atau slug nama. Null bila tidak ketemu di katalog tayang. */
export const produkDariRef = (
  ref: string,
  katalog: ProdukKatalog[],
): ProdukKatalog | null => {
  const kunci = slugify(ref);
  if (!kunci) return null;
  return (
    katalog.find(
      (p) =>
        slugProduk(p) === kunci ||
        slugify(p.id) === kunci ||
        slugify(p.appType) === kunci ||
        slugify(p.name) === kunci,
    ) ?? null
  );
};

/** Proyek manual dari ref blok: cocok slug proyek atau slug klien. */
export const portofolioDariRef = (
  ref: string,
  proyek: Project[],
): Project | null => {
  const kunci = slugify(ref);
  if (!kunci) return null;
  return (
    proyek.find((p) => p.slug === kunci || slugify(p.client) === kunci) ?? null
  );
};

/** Blueprint manual dari ref blok: cocok slug website maupun
 *  slug katalog Control (alias kopi-gerobakan dsb. dinormalisasi
 *  loader; ref nama juga diterima). */
export const blueprintDariRef = (
  ref: string,
  daftar: BlueprintSidebar[],
): BlueprintSidebar | null => {
  const kunci = slugify(ref);
  if (!kunci) return null;
  const alias: Record<string, string> = {
    'kopi-gerobakan': 'kopi-gerobak',
    'toko-kelontong-modern': 'toko-kelontong',
    'agen-rosok': 'rosok-lapak',
  };
  const target = alias[kunci] ?? kunci;
  return (
    daftar.find(
      (b) =>
        b.slug === target ||
        slugify(b.kunci) === kunci ||
        slugify(b.nama) === kunci,
    ) ?? null
  );
};

/**
 * Selesaikan satu blok product/portfolio/blueprint jadi kartu.
 * Manual: item ref (tidak ketemu = null, kartu dilewati).
 * Auto: acak berbobot relevan seperti sisipan otomatis.
 */
export const selesaikanBlokSisipan = (
  blok: BlokArtikel,
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category'>,
  katalog: ProdukKatalog[],
  proyek: Project[],
  daftarBlueprint: BlueprintSidebar[] = [],
  tanggal = tanggalSeedHariIni(),
):
  | { jenis: 'product'; terpilih: SisipanTerpilih<ProdukKatalog> }
  | { jenis: 'portfolio'; terpilih: SisipanTerpilih<Project> }
  | { jenis: 'blueprint'; terpilih: SisipanTerpilih<BlueprintSidebar> }
  | null => {
  if (blok.type === 'product') {
    if (blok.mode === 'manual') {
      const item = produkDariRef(blok.ref, katalog);
      return item
        ? { jenis: 'product', terpilih: { item, skor: 0, kataCocok: [], terkait: true } }
        : null;
    }
    const terpilih = produkSisipanOtomatis(a, katalog, tanggal);
    return terpilih ? { jenis: 'product', terpilih } : null;
  }
  if (blok.type === 'portfolio') {
    if (blok.mode === 'manual') {
      const item = portofolioDariRef(blok.ref, proyek);
      return item
        ? { jenis: 'portfolio', terpilih: { item, skor: 0, kataCocok: [], terkait: true } }
        : null;
    }
    const terpilih = portofolioSisipanOtomatis(a, proyek, tanggal);
    return terpilih ? { jenis: 'portfolio', terpilih } : null;
  }
  if (blok.type === 'blueprint') {
    if (blok.mode === 'manual') {
      const item = blueprintDariRef(blok.ref, daftarBlueprint);
      return item
        ? { jenis: 'blueprint', terpilih: { item, skor: 0, kataCocok: [], terkait: true } }
        : null;
    }
    const terpilih = blueprintSisipanOtomatis(a, daftarBlueprint, tanggal);
    return terpilih ? { jenis: 'blueprint', terpilih } : null;
  }
  return null;
};

/**
 * Posisi sisipan otomatis: indeks blok sesudah mana kartu
 * disisipkan (tengah artikel, ~45%). Diutamakan tepat sebelum
 * heading level 2 terdekat dari titik tengah supaya kartu tidak
 * memotong paragraf; artikel < 4 blok tidak disisipi (-1).
 */
export const posisiSisipanOtomatis = (blok: BlokArtikel[]): number => {
  if (blok.length < 4) return -1;
  const tengah = Math.floor(blok.length * 0.45);
  let terbaik = -1;
  let jarakTerbaik = Infinity;
  blok.forEach((b, i) => {
    if (b.type === 'heading' && b.level === 2 && i >= 2 && i < blok.length) {
      const jarak = Math.abs(i - tengah);
      if (jarak < jarakTerbaik) {
        jarakTerbaik = jarak;
        terbaik = i - 1;
      }
    }
  });
  return terbaik >= 0 ? terbaik : Math.min(Math.max(tengah - 1, 1), blok.length - 2);
};

/**
 * Posisi sisipan blueprint otomatis: lebih ke belakang (~70%
 * isi, sebelum heading level 2 terdekat) supaya tersebar dari
 * sisipan produk/portofolio di ~45% dan tidak menumpuk. Artikel
 * < 6 blok tidak disisipi blueprint otomatis (-1) — cukup satu
 * sisipan saja, artikel tidak dipenuhi kartu.
 */
export const posisiSisipanBlueprint = (blok: BlokArtikel[]): number => {
  if (blok.length < 6) return -1;
  const target = Math.floor(blok.length * 0.7);
  let terbaik = -1;
  let jarakTerbaik = Infinity;
  blok.forEach((b, i) => {
    if (b.type === 'heading' && b.level === 2 && i >= 3 && i < blok.length) {
      const jarak = Math.abs(i - target);
      if (jarak < jarakTerbaik) {
        jarakTerbaik = jarak;
        terbaik = i - 1;
      }
    }
  });
  const posisi =
    terbaik >= 0 ? terbaik : Math.min(Math.max(target - 1, 2), blok.length - 2);
  return posisi;
};
