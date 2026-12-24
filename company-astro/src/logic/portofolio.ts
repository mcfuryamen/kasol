/**
 * portofolio.ts — lapisan LOGIC halaman /portfolio + detailnya.
 * Data proyek datang dari site_content.projects (Supabase) lewat
 * data/portfolio.ts; di sini hanya pengelompokan & pemilihan proyek
 * terkait. Tidak ada markup/visual di file ini.
 */
import type { Project, ProjectCategory } from '../data/local';

export type Proyek = Project;

export interface GrupProyek {
  key: ProjectCategory;
  list: Proyek[];
  /** Kunci kamus EN untuk kata kerja judul grup. */
  i18nVerb: string;
  verb: string;
  i18nNote: string;
  note: string;
}

const GRUP: Omit<GrupProyek, 'list'>[] = [
  {
    key: 'PHYSICAL',
    i18nVerb: 'por.terpasang',
    verb: 'Terpasang.',
    i18nNote: 'por.notePhysical',
    note: 'Mesin terpasang, training tim, operasional jalan.',
  },
  {
    key: 'DIGITAL',
    i18nVerb: 'por.dikerjakan',
    verb: 'Dikerjakan.',
    i18nNote: 'por.noteDigital',
    note: 'Web, sistem manajemen, dan optimasi yang dikerjakan dari nol.',
  },
];

/** Grup kategori yang ada isinya saja (kosong jujur bila data kosong). */
export function grupProyek(projects: Proyek[]): GrupProyek[] {
  return GRUP.map((g) => ({
    ...g,
    list: projects.filter((p) => p.category === g.key),
  })).filter((g) => g.list.length > 0);
}

/** Proyek unggulan hero: flag unggulan dari data, else fisik pertama berfoto. */
export function proyekUnggulan(projects: Proyek[]): Proyek | null {
  return (
    projects.find((p) => p.unggulan && p.image) ??
    projects.find((p) => p.category === 'PHYSICAL' && p.image) ??
    projects.find((p) => p.image) ??
    null
  );
}

/** Batas kartu portofolio per halaman paginasi. */
export const MAKS_KARTU_PER_HALAMAN = 8;

export interface Paginasi {
  /** Halaman aktif, 1-based, selalu di dalam rentang yang ada. */
  halaman: number;
  totalHalaman: number;
  /** Indeks 0-based kartu pertama halaman ini di daftar terfilter. */
  mulai: number;
  /** Indeks eksklusif sesudah kartu terakhir halaman ini. */
  akhir: number;
}

/**
 * Hitung paginasi murni dari jumlah kartu terfilter + halaman diminta.
 * Halaman di luar rentang dijepit ke halaman terdekat yang ada;
 * daftar kosong = 1 halaman kosong (mulai/akhir 0).
 */
export function hitungPaginasi(
  total: number,
  halamanDiminta: number,
  perHalaman: number = MAKS_KARTU_PER_HALAMAN,
): Paginasi {
  const totalHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const halaman = Math.min(Math.max(1, Math.trunc(halamanDiminta) || 1), totalHalaman);
  const mulai = (halaman - 1) * perHalaman;
  return { halaman, totalHalaman, mulai, akhir: Math.min(mulai + perHalaman, total) };
}

/**
 * Nomor halaman yang ditampilkan tombol paginasi: semua nomor bila
 * sedikit; bila banyak, jendela di sekitar halaman aktif + ujung
 * pertama/terakhir, celahnya ditandai '…'.
 */
export function daftarNomorHalaman(
  totalHalaman: number,
  halamanAktif: number,
): (number | '…')[] {
  if (totalHalaman <= 7) {
    return Array.from({ length: totalHalaman }, (_, i) => i + 1);
  }
  const nomor = new Set<number>([
    1,
    totalHalaman,
    halamanAktif - 1,
    halamanAktif,
    halamanAktif + 1,
  ]);
  const urut = [...nomor]
    .filter((n) => n >= 1 && n <= totalHalaman)
    .sort((a, b) => a - b);
  const hasil: (number | '…')[] = [];
  for (const n of urut) {
    const sebelum = hasil[hasil.length - 1];
    if (typeof sebelum === 'number' && n - sebelum > 1) hasil.push('…');
    hasil.push(n);
  }
  return hasil;
}

/** Terkait: sekategori dulu, dilengkapi kategori lain sampai `maks`.
 *  Detail proyek menampilkan 3 kartu horizontal saja (Amin 24 Des 2026). */
export function proyekTerkait(
  projects: Proyek[],
  project: Proyek,
  maks = 3,
): Proyek[] {
  const lain = projects.filter((p) => p.slug !== project.slug);
  return [
    ...lain.filter((p) => p.category === project.category),
    ...lain.filter((p) => p.category !== project.category),
  ].slice(0, maks);
}

/** Domain tampilan tombol tautan proyek, mis. dinaraskincare.my.id.
 *  URL tidak valid = string kosong (tombol tidak dirender). */
export function domainProyek(url?: string): string {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export interface KartuCerita {
  judul: string;
  i18nJudul: string;
  isi: string;
  isiEn?: string;
  /** Kunci kamus EN bila isi fallback generik (tanpa isiEn data). */
  i18nIsi?: string;
}

/**
 * Tiga kartu cerita detail proyek. Narasi data proyek
 * (`cerita`, dari Control/cadangan editorial) menang per kartu;
 * kartu yang belum ada narasinya memakai fallback jujur per
 * kategori — proyek digital/website tidak diceritakan seolah
 * instalasi mesin, dan sebaliknya.
 */
export function ceritaProyek(project: Proyek, namaLegal: string): KartuCerita[] {
  const fisik = project.category === 'PHYSICAL';
  const dikerjakanFallback = fisik
    ? `Eksekusi penuh oleh tim ${namaLegal}: survei lokasi, pemasangan & konfigurasi, pelatihan tim operasional, dan pendampingan pasca-install. Satu tujuan — sistem yang dibangun harus mengurangi pekerjaan, bukan menambah.`
    : `Dikerjakan oleh tim ${namaLegal} dari perancangan sampai tayang: struktur halaman dan katalog disusun mengikuti cara pelanggan ${project.client} mencari layanan, lalu dihubungkan ke jalur kontak yang dipakai usaha ini. Detail lingkupnya bisa ditanyakan langsung saat konsultasi.`;
  const hasilFallback = fisik
    ? `Operasional ${project.client} berjalan dengan pencatatan otomatis dan laporan yang bisa dipantau kapan saja. Detail angka & refleksi lengkap bisa ditanyakan langsung saat konsultasi — termasuk apa yang tidak jalan sebelum sistem ini dipasang.`
    : project.url
      ? `Hasilnya bisa diperiksa langsung lewat tombol tautan proyek di halaman ini — website ${project.client} tayang dan terbuka untuk pelanggan. Angka kunjungan atau penjualan tidak diklaim di sini karena belum ada data hasil yang diterbitkan klien.`
      : `Pekerjaan untuk ${project.client} selesai dan dipakai operasional usaha ini. Detail hasil dan refleksi lengkapnya bisa ditanyakan langsung saat konsultasi — termasuk apa yang tidak jalan sebelumnya.`;
  return [
    {
      judul: 'Tantangan',
      i18nJudul: 'por.tantangan',
      isi: project.cerita?.tantangan || project.desc,
      isiEn: project.en?.cerita?.tantangan || project.en?.desc,
    },
    {
      judul: 'Yang Dikerjakan',
      i18nJudul: 'por.dikerjakanJudul',
      isi: project.cerita?.dikerjakan || dikerjakanFallback,
      isiEn: project.en?.cerita?.dikerjakan,
      i18nIsi: project.cerita?.dikerjakan
        ? undefined
        : fisik
          ? 'por.dikerjakanIsi'
          : 'por.dikerjakanIsiDigital',
    },
    {
      judul: 'Hasil',
      i18nJudul: 'por.hasil',
      isi: project.cerita?.hasil || hasilFallback,
      isiEn: project.en?.cerita?.hasil,
      i18nIsi: project.cerita?.hasil
        ? undefined
        : fisik
          ? 'por.hasilIsi'
          : project.url
            ? 'por.hasilIsiDigitalUrl'
            : 'por.hasilIsiDigital',
    },
  ];
}
