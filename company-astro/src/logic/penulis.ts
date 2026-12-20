/**
 * penulis.ts — lapisan LOGIC halaman penulis artikel Wawasan.
 * Pencocokan penulis persis nama field `author` artikel
 * (dwibahasa: nama penulis sama di versi Inggris, tidak
 * diterjemahkan). Penulis tak dikenal: tidak ada tautan profil.
 */
import { PENULIS, type Penulis } from '../data/penulis';
import type { Artikel } from '../data/artikel';

export const PATH_PENULIS = '/penulis';
export const pathPenulis = (p: Pick<Penulis, 'slug'>) =>
  `${PATH_PENULIS}/${p.slug}`;

/** Penulis dari slug URL; undefined = slug asing (halaman 404). */
export const penulisDariSlug = (slug: string | undefined) =>
  PENULIS.find((p) => p.slug === slug);

/** Penulis dari nama author artikel; undefined = teks biasa saja. */
export const penulisDariNama = (nama: string) =>
  nama ? PENULIS.find((p) => p.nama === nama.trim()) : undefined;

/** Artikel milik penulis itu saja, urutan daftar (terbaru dulu). */
export const artikelPenulis = (list: Artikel[], p: Penulis) =>
  list.filter((a) => a.author.trim() === p.nama);
