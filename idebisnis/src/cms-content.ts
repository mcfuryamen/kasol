/* Konten tayang dari Supabase CMS (site_content.ide_bisnis_cms_*)
   yang dibaca server lewat aksi getCmsContent dan di-polling klien
   berkala, supaya pembaruan materi di CMS langsung tampil tanpa
   deploy, termasuk perubahan struktur (bab/checklist/kolom/
   dokumen baru). Modul ini hanya registri override di memori: isi
   yang masuk ke sini sudah divalidasi konsistensi internalnya di
   data.ts (worksheet sejajar bab, kunci kolom unik), dan gerbang
   server menurunkan struktur efektif dari entri CMS yang sama,
   jadi yang tampil dan yang ditegakkan selalu sinkron.

   Publik hanya menerima konten berstatus tayang dari server;
   draft hanya masuk registri ini di deployment preview yang
   menyetel IDE_BISNIS_CMS_DRAFT_PREVIEW, berlabel mode preview.
   Blueprint yang belum dikenal website (slug belum
   terdaftar) juga disaring server, jadi draf blueprint baru tidak
   bocor ke katalog publik lewat jalur CMS. */

import type { Chapter } from "./blueprint-chapters";
import type { WsGroup } from "./snack-box-worksheet";
import type { TemplateDocument } from "./blueprint-templates";

export interface CmsEstimate {
  modal: string | null;
  margin: string | null;
  bep: string | null;
  bepLabel: string | null;
  balikModal: string | null;
  waktuMulai: string | null;
  modalMin: number | null;
  modalMax: number | null;
}

export interface CmsSeo {
  title: string | null;
  description: string | null;
  keywords: string[];
  imageUrl: string | null;
  canonicalUrl: string | null;
  type: string | null;
  robots: string | null;
  faq: { question: string; answer: string }[];
}

export interface CmsCalcPreset {
  bahan: number;
  kemasan: number;
  lain: number;
  harga: number;
  targetHari: number;
  tetapBulan: number;
  modal: number;
  satuan: string;
}

export interface CmsOverride {
  /* Deskripsi narasi blueprint dari Supabase (description dokumen
     CMS / content.blueprint.description), untuk kartu katalog. */
  description?: string;
  /* Poster blueprint dari Supabase image_url dokumen CMS. */
  imageUrl?: string;
  /* Estimasi usaha dari Supabase (estimate/estimates terbitan CMS). */
  estimate?: CmsEstimate;
  /* SEO detail dari meta.seo dokumen CMS Supabase. */
  seo?: CmsSeo;
  /* Preset kalkulator HPP dari Supabase (meta.hpp /
     content.blueprint.calc), supaya blueprint dinamis tidak
     membuka kalkulator angka nol. */
  calc?: CmsCalcPreset;
  chapters?: Chapter[];
  worksheet?: Record<number, WsGroup[]>;
  sopDocuments?: TemplateDocument[];
  updatedAt: string | null;
}

let overrides: Record<string, CmsOverride> = {};

export function cmsOverrideFor(slug: string): CmsOverride | undefined {
  return overrides[slug];
}

/* Ganti seluruh registri dengan hasil fetch CMS terakhir yang
   berhasil: entri yang dicabut dari CMS (status kembali draft
   atau baris dihapus) otomatis kembali ke konten bawaan. */
export function replaceCmsOverrides(
  next: Record<string, CmsOverride>,
): void {
  overrides = next;
}
