/**
 * kategori-artikel.ts — slug + path halaman kategori/tag artikel
 * (antrean 14). Label kategori/tag dari data artikel apa adanya;
 * slug hanya bentuk URL-nya.
 */
import type { Artikel } from '../data/artikel';

export const slugLabelArtikel = (label: string) =>
  label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const pathKategoriArtikel = (label: string) =>
  `/artikel/kategori/${slugLabelArtikel(label)}`;
export const pathTagArtikel = (label: string) =>
  `/artikel/tag/${slugLabelArtikel(label)}`;

/** Label asli dari slug URL; undefined = slug asing (404). */
export const labelDariSlug = (labels: string[], slug: string | undefined) =>
  labels.find((l) => slugLabelArtikel(l) === slug);

export const semuaKategori = (list: Artikel[]) =>
  [...new Set(list.map((a) => a.category).filter(Boolean))];
export const semuaTag = (list: Artikel[]) =>
  [...new Set(list.flatMap((a) => a.tags).filter(Boolean))];
export const artikelKategori = (list: Artikel[], label: string) =>
  list.filter((a) => a.category === label);
export const artikelTag = (list: Artikel[], label: string) =>
  list.filter((a) => a.tags.includes(label));
