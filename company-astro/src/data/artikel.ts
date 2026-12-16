/**
 * artikel.ts — lapisan DATA halaman Artikel/Wawasan.
 * Sumber: Supabase site_content key `artikel` (diatur dari Control).
 * Bentuk yang diterima loader (data/portfolio.ts):
 *   - array artikel langsung, atau
 *   - objek { items: [...], heroBadge, heroTitle, heroSub, ... }
 *     (items juga boleh bernama articles/list).
 * Satu artikel: { slug?, title|judul, excerpt|desc|ringkasan,
 *   category|kategori|tag, image|cover|foto, author|penulis,
 *   date|publishedAt|tanggal, tags?, content|body|isi,
 *   en?: { title, excerpt, category, tags, content } }.
 * Versi Inggris belum diisi di database: cadangan
 * src/data/artikel-en.ts per slug yang tampil.
 * Isi boleh string (paragraf dipisah baris kosong, baris "## "
 * jadi subjudul, baris "- " jadi daftar) atau array blok
 * { heading?, body|text } / string.
 * Belum ada key-nya di Supabase: daftar kosong jujur, editorial
 * cadangan di bawah yang tampil — artikel karangan tidak dibuat.
 */
export interface BlokArtikel {
  heading: string;
  paragraf: string[];
  daftar: string[];
}

/** Versi bahasa Inggris satu artikel; tampil saat bahasa Inggris
 *  dipilih. Urutan bloknya sejajar versi Indonesia. */
export interface ArtikelEn {
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  blok: BlokArtikel[];
  /** Perkiraan menit baca versi Inggris (0 bila isi kosong). */
  menitBaca: number;
}

export interface Artikel {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  image: string | null;
  imageBesar: string | null;
  author: string;
  /** ISO date (YYYY-MM-DD) atau kosong bila database tidak mengisi. */
  date: string;
  /** Tanggal diperbarui (YYYY-MM-DD) dari database; kosong bila tidak ada. */
  dateModified: string;
  /** Alt foto utama dari database; fallback judul artikel. */
  imageAlt: string;
  /** Jumlah kata isi (JSON-LD wordCount). */
  kata: number;
  tags: string[];
  blok: BlokArtikel[];
  /** Perkiraan menit baca dari isi database (0 bila isi kosong). */
  menitBaca: number;
  /** Versi Inggris dari field `en` database, atau cadangan
   *  src/data/artikel-en.ts; null bila belum ada terjemahannya. */
  en: ArtikelEn | null;
}

export interface ArtikelEditorial {
  heroBadge: string;
  heroTitle: string;
  heroSub: string;
  kosongTitle: string;
  kosongDesc: string;
  ctaTitle: string;
  ctaSub: string;
  ctaButton: string;
}

export const artikelEditorialCadangan: ArtikelEditorial = {
  heroBadge: 'Wawasan',
  heroTitle: 'Belajar dulu, biar nggak salah pilih.',
  heroSub:
    'Panduan praktis soal mesin kasir, aplikasi usaha, dan cara bikin usaha makin rapi — ditulis dari pengalaman lapangan, bukan teori.',
  kosongTitle: 'Artikelnya lagi disiapkan.',
  kosongDesc:
    'Belum ada artikel yang tayang di sini. Sambil menunggu, lihat katalog mesin kasir atau portofolio usaha yang sudah kami bereskan — atau tanya langsung ke founder.',
  ctaTitle: 'Masih bingung milih yang pas?',
  ctaSub:
    'Ceritakan kebutuhan usahamu, kami bantu pilihkan yang paling pas — tanpa maksa.',
  ctaButton: 'Chat Founder',
};
