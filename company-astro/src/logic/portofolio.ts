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

/** Proyek unggulan hero: fisik pertama yang berfoto, else proyek pertama. */
export function proyekUnggulan(projects: Proyek[]): Proyek | null {
  return (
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

/** Terkait: sekategori dulu, dilengkapi kategori lain sampai `maks`. */
export function proyekTerkait(
  projects: Proyek[],
  project: Proyek,
  maks = 4,
): Proyek[] {
  const lain = projects.filter((p) => p.slug !== project.slug);
  return [
    ...lain.filter((p) => p.category === project.category),
    ...lain.filter((p) => p.category !== project.category),
  ].slice(0, maks);
}
