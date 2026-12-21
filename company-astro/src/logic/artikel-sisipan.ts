/**
 * artikel-sisipan.ts — lapisan LOGIC kartu sisipan artikel.
 * Aturan final Amin: SATU kartu di AKHIR tiap halaman paginasi
 * artikel (bukan maks satu per konteks seartikel). Ukuran
 * halaman mengikuti paginasi Company yang sebenarnya — artikel
 * panjang (>= 700 kata, > 2 subjudul) dua subjudul (bagian)
 * per halaman, artikel lain satu halaman utuh — BUKAN 10 blok
 * ala Control; beda itu dilaporkan, ukuran Company jadi acuan
 * bersama dan tidak diubah diam-diam. Jenis kartu bergilir
 * product -> hardware -> portfolio antar halaman dari konteks
 * yang lolos relevansi di halaman itu. Blueprint/layanan/
 * mitra/kota/artikel terkait BUKAN kartu sisipan; mereka masuk
 * inline narasi sebagai tautan biasa. Blok blueprint eksplisit
 * lama dilewati diam-diam supaya artikel lama tidak rusak.
 * Murni, tanpa DOM/markup.
 *
 * AMBANG RELEVANSI (definisi sama dengan Control): kartu auto
 * hanya tampil bila kandidatnya punya >= 2 kata konteks
 * BERBEDA yang cocok di pembahasan halaman itu (teks blok
 * halaman tersebut; halaman pertama juga judul/tags/kategori/
 * ringkasan karena hero tampil di sana) — software, hardware,
 * dan portofolio dinilai sendiri-sendiri. Yang dihitung hanya
 * kata yang benar-benar ada di halaman; sinonim hardware
 * (mis. kasir -> pos/android) membantu skor pilihan tapi tidak
 * ikut menghitung ambang. Halaman yang tidak nyambung konteks
 * mana pun (atau < 3 blok isi) tidak dipaksa: 0 kartu di
 * halaman itu. Blok manual eksplisit tetap dihormati apa
 * adanya (pilihan editor) dan menekan kartu sistem di
 * halamannya supaya tidak duplikat; blok auto eksplisit kena
 * ambang halaman tempatnya berada.
 *
 * Pemilihan kandidat dalam konteks terpilih: ACAK BERBOBOT
 * dari kandidat lolos ambang (peluang sebanding kuadrat skor
 * kecocokan kata halaman vs teks kandidat), deterministik
 * ber-seed slug artikel + tanggal hari ini (WIB) + id halaman
 * (halaman-<n>) untuk kartu sistem, id blok asli untuk blok
 * auto eksplisit. Item yang sama persis dengan kartu halaman
 * sebelumnya tidak diulang: dicoba kandidat/konteks lain,
 * bila tidak ada halaman itu tanpa kartu (bukan duplikat).
 */
import type { Artikel, BlokArtikel } from '../data/artikel';
import type { ProdukKatalog } from '../data/portfolio';
import { hwCategoryLabel, type HardwareItem, type Project } from '../data/local';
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

/** Ambang relevansi kartu auto: minimal kata konteks berbeda
 *  yang cocok di topik + narasi artikel (sama dengan Control). */
export const AMBANG_KATA_KONTEKS = 2;

type Berbobot = Map<string, number>;
const tambahKata = (peta: Berbobot, teks: string, bobot: number) => {
  for (const k of new Set(kataKunci(teks))) {
    peta.set(k, Math.max(peta.get(k) ?? 0, bobot));
  }
};

/** Kata kunci artikel berbobot dari topik + narasi: judul/tags
 *  terberat, kategori + subjudul menengah, ringkasan + isi
 *  blok narasi (paragraf/daftar/quote/callout/caption) ringan.
 *  Blok sisipan/blueprint tidak ikut dinilai. */
const kataArtikel = (
  a: Pick<Artikel, 'title' | 'excerpt' | 'tags' | 'category' | 'blok'>,
) => {
  const peta: Berbobot = new Map();
  tambahKata(peta, a.title, 3);
  for (const t of a.tags) tambahKata(peta, t, 3);
  tambahKata(peta, a.category, 2);
  tambahKata(peta, a.excerpt, 1);
  for (const b of a.blok) {
    if (b.type === 'heading') tambahKata(peta, b.text, 2);
    else if (
      b.type === 'paragraph' || b.type === 'quote' || b.type === 'callout'
    ) tambahKata(peta, b.text, 1);
    else if (b.type === 'bullet' || b.type === 'numbered' || b.type === 'checklist') {
      for (const item of b.items) tambahKata(peta, item.text, 1);
    } else if (b.type === 'image') tambahKata(peta, b.caption, 1);
  }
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
  kataAsli?: ReadonlySet<string>,
): KandidatSisipan<T> => {
  const peta: Berbobot = new Map();
  for (const [teks, bobot] of bidang) tambahKata(peta, teks, bobot);
  let skor = 0;
  const kataCocok: string[] = [];
  for (const [k, bobotArtikel] of kata) {
    const bobotKandidat = peta.get(k);
    if (bobotKandidat) {
      skor += bobotArtikel * bobotKandidat;
      // Ambang relevansi hanya menghitung kata yang benar-benar
      // ada di topik + narasi artikel, bukan sinonim turunan.
      if (!kataAsli || kataAsli.has(k)) kataCocok.push(k);
    }
  }
  return { item, skor, kataCocok };
};

/** Semua produk katalog tayang dinilai relevansinya (hanya
 *  yang lolos ambang >= 2 kata konteks), urut skor menurun. Katalog dari loader sudah hanya
 *  live+visible+active. */
export const kandidatProdukArtikel = (
  a: Pick<Artikel, 'title' | 'excerpt' | 'tags' | 'category' | 'blok'>,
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
    .filter((k) => k.skor > 0 && k.kataCocok.length >= AMBANG_KATA_KONTEKS)
    .sort((x, y) => y.skor - x.skor);
};

/** Semua proyek portofolio dinilai relevansinya (hanya yang
 *  lolos ambang >= 2 kata konteks). */
export const kandidatPortofolioArtikel = (
  a: Pick<Artikel, 'title' | 'excerpt' | 'tags' | 'category' | 'blok'>,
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
    .filter((k) => k.skor > 0 && k.kataCocok.length >= AMBANG_KATA_KONTEKS)
    .sort((x, y) => y.skor - x.skor);
};

const SINONIM_HARDWARE: Record<string, string[]> = {
  kasir: ['pos', 'android'],
  struk: ['thermal', 'printer'],
  nota: ['thermal', 'printer'],
  dapur: ['thermal', 'printer'],
  barcode: ['scanner'],
  laci: ['drawer'],
  uang: ['drawer'],
  tablet: ['android'],
  komputer: ['pc', 'touchscreen'],
  makanan: ['cafe', 'warung', 'restoran', 'resto'],
  kuliner: ['cafe', 'warung', 'restoran', 'resto'],
  menu: ['cafe', 'restoran', 'resto'],
  karyawan: ['drawer'],
};

/** Semua hardware katalog dinilai relevansinya (hanya yang
 *  lolos ambang >= 2 kata konteks),
 *  urut skor menurun. Data dari site_content.hardware loader. */
export const kandidatHardwareArtikel = (
  a: Pick<Artikel, 'title' | 'excerpt' | 'tags' | 'category' | 'blok'>,
  daftar: HardwareItem[],
): KandidatSisipan<HardwareItem>[] => {
  const kata = kataArtikel(a);
  const kataAsli = new Set(kata.keys());
  for (const [k, bobot] of [...kata]) {
    for (const sinonim of SINONIM_HARDWARE[k] ?? []) {
      // Sinonim berbobot separuh dan tidak ikut ambang relevansi.
      kata.set(sinonim, Math.max(kata.get(sinonim) ?? 0, bobot / 2));
    }
  }
  return daftar
    .map((h) =>
      nilaiKandidat(kata, h, [
        [h.name, 3],
        [`${hwCategoryLabel[h.category] ?? h.category} ${h.category} ${h.tag ?? ''}`, 2],
        [h.desc, 1],
        [(h.specs ?? []).join(' '), 1],
        [h.en?.name ?? '', 1],
        [h.en?.desc ?? '', 1],
      ], kataAsli),
    )
    .filter((k) => k.skor > 0 && k.kataCocok.length >= AMBANG_KATA_KONTEKS)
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
  /** Selalu true: auto lolos ambang relevansi, manual pilihan editor. */
  terkait: boolean;
}

/**
 * Produk sisipan otomatis: acak berbobot kandidat yang lolos
 * ambang relevansi (seed slug+tanggal+id blok). Tidak ada yang
 * lolos ambang: null — kartu tidak tampil, tanpa cadangan.
 */
export const produkSisipanOtomatis = (
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category' | 'blok' | 'autoCards'>,
  katalog: ProdukKatalog[],
  tanggal = tanggalSeedHariIni(),
  idBlok = 'product-auto',
): SisipanTerpilih<ProdukKatalog> | null => {
  const terpilih = pilihAcakBerbobot(
    kandidatProdukArtikel(a, katalog),
    `${a.slug}|${tanggal}|${idBlok}`,
  );
  return terpilih ? { ...terpilih, terkait: true } : null;
};

/** Portofolio sisipan otomatis; tanpa kandidat lolos ambang: null. */
export const portofolioSisipanOtomatis = (
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category' | 'blok'>,
  proyek: Project[],
  tanggal = tanggalSeedHariIni(),
  idBlok = 'portfolio-auto',
): SisipanTerpilih<Project> | null => {
  const terpilih = pilihAcakBerbobot(
    kandidatPortofolioArtikel(a, proyek),
    `${a.slug}|${tanggal}|${idBlok}`,
  );
  return terpilih ? { ...terpilih, terkait: true } : null;
};

/**
 * Hardware sisipan otomatis: acak berbobot kandidat relevan
 * (seed slug+tanggal+id blok — blok auto eksplisit memakai id
 * blok aslinya, kartu auto sistem id sintetis hardware-auto).
 * Tidak ada yang lolos ambang: null — kartu tidak tampil.
 */
export const hardwareSisipanOtomatis = (
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category' | 'blok'>,
  daftar: HardwareItem[],
  tanggal = tanggalSeedHariIni(),
  idBlok = 'hardware-auto',
): SisipanTerpilih<HardwareItem> | null => {
  const terpilih = pilihAcakBerbobot(
    kandidatHardwareArtikel(a, daftar),
    `${a.slug}|${tanggal}|${idBlok}`,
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

/** Hardware manual dari ref blok: ref = id hardware di
 *  site_content.hardware (slug nama juga diterima). Null bila
 *  tidak ketemu di katalog hardware. */
export const hardwareDariRef = (
  ref: string,
  daftar: HardwareItem[],
): HardwareItem | null => {
  const kunci = ref.trim();
  if (!kunci) return null;
  return (
    daftar.find(
      (h) => String(h.id) === kunci || slugify(h.name) === slugify(kunci),
    ) ?? null
  );
};

/**
 * Selesaikan satu blok product/portfolio/hardware jadi kartu.
 * Manual: item ref persis, dihormati apa adanya (tidak ketemu
 * = null, kartu dilewati). Auto: acak berbobot kandidat lolos
 * ambang >= 2 kata konteks, seed slug|tanggal|id blok asli;
 * tidak ada yang lolos = null, kartu tidak tampil.
 * Blok blueprint lama: selalu null — blueprint bukan kartu
 * sisipan lagi, tautan inline di narasi yang berlaku.
 */
export type JenisSisipan = 'hardware' | 'portfolio' | 'product';
export type HasilBlokSisipan =
  | { jenis: 'product'; terpilih: SisipanTerpilih<ProdukKatalog> }
  | { jenis: 'portfolio'; terpilih: SisipanTerpilih<Project> }
  | { jenis: 'hardware'; terpilih: SisipanTerpilih<HardwareItem> };

export const selesaikanBlokSisipan = (
  blok: BlokArtikel,
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category' | 'blok'>,
  katalog: ProdukKatalog[],
  proyek: Project[],
  daftarHardware: HardwareItem[] = [],
  tanggal = tanggalSeedHariIni(),
): HasilBlokSisipan | null => {
  if (blok.type === 'product') {
    if (blok.mode === 'manual') {
      const item = produkDariRef(blok.ref, katalog);
      return item
        ? { jenis: 'product', terpilih: { item, skor: 0, kataCocok: [], terkait: true } }
        : null;
    }
    const terpilih = produkSisipanOtomatis(a, katalog, tanggal, blok.id);
    return terpilih ? { jenis: 'product', terpilih } : null;
  }
  if (blok.type === 'portfolio') {
    if (blok.mode === 'manual') {
      const item = portofolioDariRef(blok.ref, proyek);
      return item
        ? { jenis: 'portfolio', terpilih: { item, skor: 0, kataCocok: [], terkait: true } }
        : null;
    }
    const terpilih = portofolioSisipanOtomatis(a, proyek, tanggal, blok.id);
    return terpilih ? { jenis: 'portfolio', terpilih } : null;
  }
  if (blok.type === 'hardware') {
    if (blok.mode === 'manual') {
      const item = hardwareDariRef(blok.ref, daftarHardware);
      return item
        ? { jenis: 'hardware', terpilih: { item, skor: 0, kataCocok: [], terkait: true } }
        : null;
    }
    const terpilih = hardwareSisipanOtomatis(a, daftarHardware, tanggal, blok.id);
    return terpilih ? { jenis: 'hardware', terpilih } : null;
  }
  return null;
};

/** Rotasi jenis kartu antar halaman paginasi (sama dengan
 *  Control): product -> hardware -> portfolio -> product … */
export const ROTASI_SISIPAN: JenisSisipan[] = ['product', 'hardware', 'portfolio'];

/** Satu halaman paginasi Company: nomor 1-based + indeks blok
 *  penyusunnya (dua bagian/subjudul, atau seluruh artikel bila
 *  tidak terpaginasi). */
export interface HalamanPaginasi {
  nomor: number;
  indeksBlok: number[];
}

export interface HasilHalamanSisipan {
  nomor: number;
  /** Kartu sistem di akhir halaman; null bila tidak tampil. */
  kartuSistem: HasilBlokSisipan | null;
  /** Alasan kartu sistem tampil/tidak (audit + laporan). */
  alasanSistem:
    | 'tampil'
    | 'autoCards-mati'
    | 'blok-eksplisit'
    | 'halaman-lemah'
    | 'tidak-ada-konteks-lolos-ambang'
    | 'duplikat-berurutan';
  /** Kartu blok eksplisit yang dirender di halaman ini,
   *  per indeks blok (maks satu, yang pertama berhasil). */
  kartuEksplisit: Map<number, HasilBlokSisipan>;
}

const kunciItem = (kartu: HasilBlokSisipan): string =>
  kartu.jenis === 'product'
    ? `product:${kartu.terpilih.item.id || kartu.terpilih.item.appType}`
    : kartu.jenis === 'hardware'
      ? `hardware:${kartu.terpilih.item.id}`
      : `portfolio:${kartu.terpilih.item.slug}`;

const TIPE_BLOK_ISI = new Set([
  'paragraph', 'heading', 'bullet', 'numbered', 'checklist',
  'quote', 'callout', 'image',
]);

/**
 * Kartu sisipan per halaman paginasi: satu kartu sistem di
 * akhir tiap halaman, jenis bergilir product -> hardware ->
 * portfolio (halaman 1 mulai dari product, halaman 2 hardware,
 * dst; konteks yang tidak lolos ambang dilewati ke konteks
 * berikutnya dalam rotasi). Relevansi dinilai dari pembahasan
 * halaman itu saja (halaman pertama + topik hero). Halaman
 * berisi blok eksplisit product/portfolio/hardware tidak
 * ditambah kartu sistem (tidak duplikat); blok eksplisit
 * pertama yang berhasil diselesaikan dirender di posisinya,
 * sisanya di halaman yang sama dilewati. Item sama dengan
 * kartu halaman sebelumnya dihindari bila bisa.
 */
export const kartuSisipanPerHalaman = (
  a: Pick<Artikel, 'slug' | 'title' | 'excerpt' | 'tags' | 'category' | 'blok'>,
  halaman: HalamanPaginasi[],
  katalog: ProdukKatalog[],
  proyek: Project[],
  daftarHardware: HardwareItem[],
  tanggal = tanggalSeedHariIni(),
): HasilHalamanSisipan[] => {
  let kunciKartuSebelumnya: string | null = null;
  return halaman.map((h) => {
    const blokHalaman = h.indeksBlok.map((i) => a.blok[i]);
    // Konteks penilaian halaman ini: blok halaman; topik hero
    // hanya halaman pertama (di sanalah judul tampil).
    const konteksHalaman = {
      slug: a.slug,
      title: h.nomor === 1 ? a.title : '',
      excerpt: h.nomor === 1 ? a.excerpt : '',
      tags: h.nomor === 1 ? a.tags : [],
      category: h.nomor === 1 ? a.category : '',
      blok: blokHalaman,
    };
    // Blok eksplisit di halaman ini (blueprint lama bukan kartu,
    // tidak menekan kartu sistem).
    // autoCards:false (editor Control): kartu otomatis mati —
    // blok eksplisit mode auto dilewati, manual pilihan editor tetap.
    const indeksEksplisit = h.indeksBlok.filter((i) =>
      ['product', 'portfolio', 'hardware'].includes(a.blok[i].type) &&
      (a.autoCards !== false || a.blok[i].mode === 'manual'),
    );
    const kartuEksplisit = new Map<number, HasilBlokSisipan>();
    for (const i of indeksEksplisit) {
      const hasil = selesaikanBlokSisipan(
        a.blok[i], konteksHalaman, katalog, proyek, daftarHardware, tanggal,
      );
      if (hasil) {
        kartuEksplisit.set(i, hasil);
        break;
      }
    }
    if (a.autoCards === false && indeksEksplisit.length === 0) {
      return {
        nomor: h.nomor,
        kartuSistem: null,
        alasanSistem: 'autoCards-mati' as const,
        kartuEksplisit,
      };
    }
    if (indeksEksplisit.length > 0) {
      const kartu = [...kartuEksplisit.values()][0];
      if (kartu) kunciKartuSebelumnya = kunciItem(kartu);
      return {
        nomor: h.nomor,
        kartuSistem: null,
        alasanSistem: 'blok-eksplisit' as const,
        kartuEksplisit,
      };
    }
    const jumlahBlokIsi = blokHalaman.filter((b) => TIPE_BLOK_ISI.has(b.type)).length;
    if (jumlahBlokIsi < 3) {
      return {
        nomor: h.nomor,
        kartuSistem: null,
        alasanSistem: 'halaman-lemah' as const,
        kartuEksplisit,
      };
    }
    const seed = `${a.slug}|${tanggal}|halaman-${h.nomor}`;
    const mulai = (h.nomor - 1) % ROTASI_SISIPAN.length;
    const urutan = ROTASI_SISIPAN.map(
      (_, k) => ROTASI_SISIPAN[(mulai + k) % ROTASI_SISIPAN.length],
    );
    let adaKandidatLolos = false;
    for (const jenis of urutan) {
      const kandidat =
        jenis === 'product'
          ? kandidatProdukArtikel(konteksHalaman, katalog)
          : jenis === 'hardware'
            ? kandidatHardwareArtikel(konteksHalaman, daftarHardware)
            : kandidatPortofolioArtikel(konteksHalaman, proyek);
      if (!kandidat.length) continue;
      adaKandidatLolos = true;
      const bukanDuplikat = kandidat.filter(
        (k) =>
          kunciItem({ jenis, terpilih: { ...k, terkait: true } } as HasilBlokSisipan) !==
          kunciKartuSebelumnya,
      );
      const terpilih = pilihAcakBerbobot(bukanDuplikat, seed);
      if (terpilih) {
        const kartu = { jenis, terpilih: { ...terpilih, terkait: true } } as HasilBlokSisipan;
        kunciKartuSebelumnya = kunciItem(kartu);
        return {
          nomor: h.nomor,
          kartuSistem: kartu,
          alasanSistem: 'tampil' as const,
          kartuEksplisit,
        };
      }
    }
    return {
      nomor: h.nomor,
      kartuSistem: null,
      alasanSistem: adaKandidatLolos
        ? ('duplikat-berurutan' as const)
        : ('tidak-ada-konteks-lolos-ambang' as const),
      kartuEksplisit,
    };
  });
};
