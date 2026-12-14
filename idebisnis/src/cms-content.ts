/* Konten tayang dari Supabase CMS (site_content.ide_bisnis_cms_*)
   yang dibaca klien berkala. Keamanan isi berbayar (2026-12-14):
   salinan publik itu HANYA metadata + preview Bab 1-2 +
   worksheet Bab 1-2 + 1 dokumen SOP contoh (migrasi lockdown
   memangkasnya di server, trigger menjaga publish berikutnya,
   dan applyCmsContent di data.ts memangkas lagi apa pun yang
   diterima jalur publik). Isi lengkap Bab 3+/SOP lengkap hanya
   datang dari Edge Function ide-bisnis-learning aksi
   get_paid_content sesudah JWT valid + pesanan terverifikasi
   paket yang sesuai / blueprint gratis katalog tampil, masuk
   registri berbayar di bawah. Draft tidak pernah masuk kedua
   registri: publik hanya status tayang/tampil, server menolak
   draft untuk semua orang. */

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

/* Registri isi lengkap dari server (get_paid_content): hanya
   terisi sesudah JWT valid + entitlement terverifikasi/gratis,
   dan menang atas salinan publik terpangkas. Polling CMS publik
   (replaceCmsOverrides) tidak pernah menghapus registri ini;
   logout wajib clearPaidOverrides supaya isi berbayar tidak
   tertinggal untuk pengguna berikutnya di perangkat yang sama. */
let paidOverrides: Record<string, CmsOverride> = {};

export function cmsOverrideFor(slug: string): CmsOverride | undefined {
  const pub = overrides[slug];
  const paid = paidOverrides[slug];
  if (!paid) return pub;
  if (!pub) return paid;
  return { ...pub, ...paid };
}

export function registerPaidOverride(
  slug: string,
  override: CmsOverride,
): void {
  paidOverrides = { ...paidOverrides, [slug]: override };
}

export function clearPaidOverrides(): void {
  paidOverrides = {};
}

export function hasPaidContent(slug: string): boolean {
  return Boolean(paidOverrides[slug]?.chapters?.length);
}

/* Ganti seluruh registri publik dengan hasil fetch CMS terakhir
   yang berhasil: entri yang dicabut dari CMS (status kembali
   draft atau baris dihapus) otomatis kembali ke konten bawaan
   preview. Registri berbayar tidak disentuh di sini. */
export function replaceCmsOverrides(
  next: Record<string, CmsOverride>,
): void {
  overrides = next;
}

/* --- Pemangkasan publik (pertahanan berlapis) ---
   Salinan publik site_content sesudah migrasi lockdown sudah
   terpangkas di server, tetapi klien tetap memangkas apa pun
   yang diterima jalur publik: Bab 3+ hanya metadata
   (judul/subjudul/ringkasan/rujukan dokumen/jumlah checklist),
   worksheet hanya Bab 1-2, SOP hanya 1 dokumen contoh lengkap
   + metadata sisanya. Isi lengkap hanya boleh masuk lewat
   registri berbayar di atas. */
export const FREE_PREVIEW_CHAPTERS = 2;

export function pruneChaptersForPublic(chapters: Chapter[]): Chapter[] {
  return chapters.map((chapter, index) =>
    index < FREE_PREVIEW_CHAPTERS
      ? chapter
      : {
          title: chapter.title,
          subtitle: chapter.subtitle,
          summary: chapter.summary,
          sections: [],
          documents: chapter.documents,
          checklist: [],
          checklistCount:
            chapter.checklistCount ?? chapter.checklist.length,
        },
  );
}

export function pruneWorksheetForPublic(
  worksheet: Record<number, WsGroup[]>,
): Record<number, WsGroup[]> {
  const out: Record<number, WsGroup[]> = {};
  for (const [key, groups] of Object.entries(worksheet)) {
    out[Number(key)] = Number(key) < FREE_PREVIEW_CHAPTERS ? groups : [];
  }
  return out;
}

export function pruneSopForPublic(
  documents: TemplateDocument[],
): TemplateDocument[] {
  return documents.map((doc, index) =>
    index === 0 ? doc : { ...doc, sections: [] },
  );
}
