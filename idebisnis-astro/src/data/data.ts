/* Identitas blueprint + aturan paket generik Ide Bisnis.
   TIDAK ada lagi salinan bundel 6 blueprint lama (identitas, bab,
   worksheet, SOP, cover base64) — terverifikasi 2026-12-18
   katalog produksi (site_content.ide_bisnis_catalog) + CMS
   tayang memuat identitas dan isi keenamnya, jadi fallback
   bundel hanya menyajikan salinan basi. Identitas blueprint
   dibaca dari entri katalog live (islands/shared registerCatalog-
   Blueprints); isi bab/worksheet/SOP dari CMS (blueprint-
   content.ts). CMS/katalog gagal dibaca = pesan "belum terbaca"
   jujur di permukaan masing-masing, bukan blueprint lain. */
import type { Chapter } from "./content-types";
import {
  LEGACY_PACKAGE_TEMPLATE,
  PACKAGE_TEMPLATE,
} from "../lib/package";

export type { Chapter };

/** Identitas blueprint dari entri katalog live. Field kosong =
    belum terbaca dari katalog, bukan nilai karangan. */
export interface Blueprint {
  slug: string;
  title: string;
  category: string;
  tagline: string;
  img: string;
  imgAlt: string;
  margin: string;
  /** Nama aplikasi bundle dari katalog (bundleApp); kosong =
      tanpa aplikasi bundle. */
  appName: string;
  featured?: boolean;
}

/* Label paket generik = aturan tampilan saja. Label yang tampil
   ke pembeli memakai packages.<key>.label dari data katalog
   bila ada (lihat packageLabelFor di islands/shared); daftar ini
   hanya cadangan generik + deskripsi isi paket. Ketiga paket
   ditawarkan; harga/status tiap paket tetap dari Katalog
   Control, paket yang harganya belum diisi admin tampil belum
   bisa dibeli. Status Gratis per paket = free:true eksplisit di
   data packages (keputusan pemilik 2026-12-17), bukan dari
   daftar ini. */
/* Definisi paket dari SATU template bersama lib/package.ts
   (PACKAGE_TEMPLATE) — jangan tulis label/deskripsi paket
   terpisah di sini. */
export const PACKAGES = [...PACKAGE_TEMPLATE, LEGACY_PACKAGE_TEMPLATE].map((p) => ({
  id: p.key,
  name: p.label,
  desc: p.desc,
}));

export const SELLABLE_PACKAGES = PACKAGES;

export function rupiah(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}
