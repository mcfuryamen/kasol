/**
 * artikel.ts — lapisan DATA halaman Artikel/Wawasan.
 * Sumber: Supabase site_content key `artikel` (diatur dari Control).
 * Bentuk yang diterima loader (data/portfolio.ts):
 *   - array artikel langsung, atau
 *   - objek { items: [...], heroBadge, heroTitle, heroSub, ... }
 *     (items juga boleh bernama articles/list).
 * Satu artikel: { slug?, title|judul, excerpt|desc|ringkasan,
 *   category|kategori|tag, image|cover|foto, author|penulis,
 *   date|publishedAt|tanggal, tags?, blocks?, content|body|isi,
 *   en?: { title, excerpt, category, tags, blocks?, content } }.
 * Versi Inggris belum diisi di database: cadangan
 * src/data/artikel-en.ts per slug yang tampil.
 *
 * SKEMA BLOK v1 (editor Control ala Notion — format kanonik):
 *   blocks: BlokMentah[]   // urutan array = urutan tampil
 *   BlokMentah = {
 *     id: string,          // unik per artikel, stabil saat diedit
 *     type: 'paragraph' | 'heading' | 'bullet' | 'numbered'
 *         | 'checklist' | 'quote' | 'callout' | 'image' | 'divider'
 *         | 'product' | 'portfolio' | 'hardware' | 'blueprint',
 *     text?: string,       // paragraph/heading/quote/callout
 *     level?: 2 | 3,       // heading saja (default 2)
 *     items?: (string | { text: string, checked?: boolean })[],
 *                          // bullet/numbered/checklist; checked
 *                          // hanya bermakna di checklist
 *     src?: string,        // image: URL https gambar
 *     alt?: string,        // image: teks alternatif
 *     caption?: string,    // image: keterangan di bawah gambar
 *     ref?: string,        // product/portfolio/hardware manual: slug/id item
 *                          // (hardware: id di site_content.hardware)
 *     mode?: 'auto' | 'manual',
 *                          // product/portfolio/hardware (default: manual
 *                          // bila ref terisi, selain itu auto).
 *                          // auto = acak berbobot dari kandidat yang
 *                          // lolos ambang relevansi (>= 2 kata konteks
 *                          // berbeda cocok di topik + narasi artikel),
 *                          // seed slug artikel + tanggal + id blok
 *                          // (rotasi harian, konsisten per hari)
 *   }
 * Satu kartu sisipan di akhir tiap halaman paginasi artikel
 * (artikel panjang dua subjudul per halaman, artikel lain satu
 * halaman utuh), jenis bergilir product -> hardware ->
 * portfolio dari konteks yang relevan dengan pembahasan
 * halaman itu (ambang di atas dinilai per halaman; halaman
 * lemah tanpa kartu paksa). Blok eksplisit manual dihormati
 * apa adanya tanpa menduplikasi kartu halamannya. Blueprint
 * BUKAN kartu sisipan lagi:
 * blueprint/layanan/mitra/kota/artikel terkait masuk inline
 * narasi sebagai tautan; blok blueprint lama dilewati diam-diam
 * saat render supaya artikel lama tidak rusak.
 * Versi Inggris sejajar: en.blocks dengan id/type/urutan yang sama,
 * text/items/alt/caption diterjemahkan. Bila `blocks` ada dan
 * berisi blok valid, ia menang atas content/body/isi lama.
 * Inline di text/items/caption: **tebal**, *miring*,
 * [tautan](https://… | /jalur-internal | mailto:… | tel:…).
 * HTML mentah tidak dieksekusi (selalu di-escape saat render).
 *
 * Format lama tetap diterima dan dikonversi loader ke blok v1
 * yang sama: string (paragraf dipisah baris kosong, baris "## "
 * jadi heading level 2, baris "- " jadi bullet) atau array
 * { heading?, body|text, list|items|daftar } / string.
 * Belum ada key-nya di Supabase: daftar kosong jujur, editorial
 * cadangan di bawah yang tampil — artikel karangan tidak dibuat.
 */
export type TipeBlokArtikel =
  | 'paragraph'
  | 'heading'
  | 'bullet'
  | 'numbered'
  | 'checklist'
  | 'quote'
  | 'callout'
  | 'image'
  | 'divider'
  | 'product'
  | 'portfolio'
  | 'hardware'
  | 'blueprint';

export interface ItemBlokArtikel {
  text: string;
  /** Hanya checklist: true = sudah dicentang. */
  checked: boolean;
}

/** Blok v1 ternormalisasi hasil loader (semua field selalu ada). */
export interface BlokArtikel {
  id: string;
  type: TipeBlokArtikel;
  text: string;
  level: 2 | 3;
  items: ItemBlokArtikel[];
  src: string;
  alt: string;
  caption: string;
  /** product/portfolio/hardware manual: slug/id item yang ditampilkan. */
  ref: string;
  /** product/portfolio/hardware: auto (acak berbobot lolos ambang) / manual. */
  mode: 'auto' | 'manual';
}

/**
 * TEMPLATE_ISI_ARTIKEL — kerangka baku pengisian artikel, dipetakan
 * dari struktur artikel SOP Kasir Anti Maling (arahan Amin: template
 * dipakai untuk mengisi konten artikel lainnya). Di editor Control
 * kerangka ini adalah ISI AWAL BAKU artikel baru — bukan opsi/flow
 * "artikel baru dari template" terpisah: setiap artikel baru
 * langsung terisi bagian-bagian ini sebagai blok v1 siap diedit
 * (boleh dikurangi/ditambah seperlunya, urutan peran
 * dipertahankan).
 *
 * Meta artikel (di luar blocks): title pola "Topik: Manfaat/
 * Masalah yang Ditutup", excerpt 2–3 kalimat ringkasan janji
 * artikel, category satu label, image cover foto + imageAlt,
 * author nama orang, date, tags ±5. en sejajar penuh.
 */
export interface BagianTemplateArtikel {
  /** Peran bagian dalam alur artikel. */
  peran: string;
  /** Contoh heading dari artikel SOP (pembuka tanpa heading). */
  contohHeading: string;
  /** Blok v1 yang disarankan untuk bagian ini. */
  blok: string;
  /** Panduan isi singkat buat penulis/editor. */
  panduan: string;
}
export const TEMPLATE_ISI_ARTIKEL: BagianTemplateArtikel[] = [
  {
    peran: 'Pembuka: pengalaman/masalah nyata',
    contohHeading: '',
    blok: '2× paragraph (tanpa heading)',
    panduan:
      'Paragraf 1 pengalaman pahit/masalah yang dirasakan pembaca; paragraf 2 janji artikel + buat siapa (warung/toko/kafe/ritel) + tujuan akhirnya.',
  },
  {
    peran: 'Kenapa masalah sering tidak ketahuan',
    contohHeading: 'Kenapa Kecurangan Kasir Sering Tidak Ketahuan',
    blok: 'heading level 2 + 2× paragraph',
    panduan:
      'Bentuk masalah sebenarnya (kecil, tersebar, menyamar jadi kesalahan), lalu kenapa cara manual memperparah + prinsip penutupnya.',
  },
  {
    peran: 'Celah/pola yang paling sering dipakai',
    contohHeading: 'Celah Kecurangan Karyawan yang Paling Sering Dipakai',
    blok: 'heading level 2 + paragraph + bullet 4–6 item + paragraph',
    panduan:
      'Item bullet format "Nama pola: penjelasan singkat". Tutup dengan pola umumnya + tautan internal artikel terkait [teks](/artikel/slug).',
  },
  {
    peran: 'Aturan dasar yang wajib jalan',
    contohHeading: 'Aturan Dasar Meja Kasir yang Wajib Jalan',
    blok: 'heading level 2 + paragraph per aturan (atau numbered/checklist)',
    panduan:
      'Satu aturan satu paragraf, dibuka "Aturan pertama/kedua/…: …" beserta alasannya. Checklist cocok bila aturan mau dicentang saat diterapkan.',
  },
  {
    peran: 'SOP langkah demi langkah',
    contohHeading: 'SOP Buka dan Tutup Shift Tanpa Selisih Misterius',
    blok: 'heading level 2 + paragraph + numbered/checklist urutan + callout',
    panduan:
      'Konteks kenapa langkah ini penting, urutan langkah yang bisa langsung dipraktikkan, callout prinsip kuncinya (mis. catat apa adanya).',
  },
  {
    peran: 'Titik paling berbahaya / pengecualian',
    contohHeading: 'Void, Refund, dan Diskon: Tiga Tombol Paling Berbahaya',
    blok: 'heading level 2 + 2–3× paragraph',
    panduan:
      'Risiko terbesarnya, batas kewenangan yang jelas, dan cara memeriksa polanya berkala.',
  },
  {
    peran: 'Pasangan wajib / pendukung',
    contohHeading: 'Stok Opname: Pasangan Wajib SOP Kasir',
    blok: 'heading level 2 + 2× paragraph',
    panduan:
      'Hal pendukung yang membuat SOP utama bekerja, jadwal realistisnya, + tautan internal artikel pasangannya.',
  },
  {
    peran: 'Peran aplikasi Kasol',
    contohHeading: 'Peran Aplikasi Kasir dalam Menutup Celah',
    blok: 'heading level 2 + 2× paragraph (+ blok product auto/manual di sekitar sini)',
    panduan:
      'Fitur yang perlu dipastikan ada, lalu kaitannya dengan ekosistem Kasir Solo — jujur, tanpa klaim karangan; alat saja tidak cukup tanpa kebiasaan. Bila topiknya menyentuh jenis usaha tertentu, jadikan blueprint Ide Bisnis yang relevan sebagai contoh konkret di narasi lewat tautan inline (modal/bab dari data katalog, bukan karangan) — blueprint bukan kartu sisipan. Satu kartu sisipan di akhir tiap halaman paginasi, jenis bergilir product/hardware/portfolio, hanya bila relevan dengan pembahasan halaman itu.',
  },
  {
    peran: 'Budaya / sisi manusia',
    contohHeading: 'Membangun Budaya Jujur, Bukan Budaya Curiga',
    blok: 'heading level 2 + 2× paragraph',
    panduan:
      'Cara menjelaskan aturan ke tim dan jalan keluar manusiawinya, supaya SOP tidak membuat suasana tegang.',
  },
  {
    peran: 'Kesimpulan + langkah mulai + CTA',
    contohHeading: 'Kesimpulan',
    blok: 'heading level 2 + 2× paragraph',
    panduan:
      'Ringkasan menutup celah, langkah konkret "mulai minggu ini", CTA halus di kalimat terakhir.',
  },
];

/** Versi bahasa Inggris satu artikel; tampil saat bahasa Inggris
 *  dipilih. Urutan bloknya sejajar versi Indonesia (en.blocks
 *  id/type/urutan sama, teksnya diterjemahkan). */
export interface ArtikelEn {
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  imageAlt?: string;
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
  /** false = editor Control mematikan kartu sisipan otomatis. */
  autoCards?: boolean;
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
  ctaButton: 'Chat Gue',
};
