/* Isi blueprint (bab, worksheet, dokumen SOP) HANYA dari CMS
   Supabase Control lewat registri cms-live (diisi
   api.getCmsContent). Tidak ada salinan bundel: CMS belum/gagal
   terbaca = kosong, dan permukaan pemanggil menampilkan pesan
   "belum terbaca" jujur — bukan materi basi blueprint lama.
   Anon menerima preview Bab 1–2 + judul; isi penuh Bab 3+/SOP
   jalur Edge sesudah verifikasi entitlement (server). */
import { cmsOverrideFor } from "./cms-live";
import type {
  Blueprint,
} from "./data";
import type {
  BlueprintTemplateSet,
  Chapter,
  TemplateDocument,
  WsGroup,
} from "./content-types";

export type { BlueprintTemplateSet, Chapter, TemplateDocument, WsGroup };

export function chaptersFor(b: Blueprint): Chapter[] {
  return cmsOverrideFor(b.slug)?.chapters ?? [];
}

export function chapterCountFor(b: Blueprint): number {
  return chaptersFor(b).length;
}

export function worksheetFor(slug: string): Record<number, WsGroup[]> {
  return cmsOverrideFor(slug)?.worksheet ?? {};
}

export function templatesFor(slug: string): BlueprintTemplateSet {
  const documents = cmsOverrideFor(slug)?.sopDocuments ?? [];
  if (documents.length === 0) {
    return { headline: "", intro: "", coreIntro: "", sdmIntro: "", documents: [] };
  }
  return {
    headline: "Dokumen SOP blueprint ini",
    intro:
      "Set dokumen operasional dan SDM khas usaha ini, dirujuk dari bab materinya. Dokumen bisa disesuaikan jadi versimu dan diunduh PDF di paket +Template.",
    coreIntro: "",
    sdmIntro: "",
    documents,
  };
}

export function templateCountFor(slug: string): number {
  return templatesFor(slug).documents.length;
}

/* Dokumen yang dirujuk satu bab materi, lengkap dengan nomor
   urutnya di perpustakaan template blueprint itu (label
   "Dokumen N" yang sama dengan halaman template). Id tak
   dikenal dilewati supaya rujukan bab tidak menunjuk dokumen
   kosong. */
export function chapterTemplateDocuments(
  slug: string,
  documentIds: string[],
): { doc: TemplateDocument; index: number; total: number }[] {
  const documents = templatesFor(slug).documents;
  return documentIds.flatMap((id) => {
    const index = documents.findIndex((doc) => doc.id === id);
    const doc = documents[index];
    return doc ? [{ doc, index, total: documents.length }] : [];
  });
}
