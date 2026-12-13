/* Tipe konten blueprint untuk CMS Ide Bisnis (prototype Kopi
   Gerobakan). Bentuknya mengikuti struktur konten Ide Bisnis yang
   sudah ada: bab -> section materi + checklist, worksheet per item
   checklist, dan dokumen SOP yang dirujuk bab. */

export interface ChapterSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  note?: string;
}

export interface FullChapter {
  title: string;
  subtitle: string;
  summary: string;
  sections: ChapterSection[];
  /** Id dokumen SOP yang dirujuk bab ini. */
  documents: string[];
  checklist: string[];
}

export type WsFieldType = "text" | "number" | "textarea";

export interface WsField {
  key: string;
  label: string;
  type: WsFieldType;
  placeholder: string;
  unit?: string;
  /** Kolom inti: checklist item terkait selesai bila kolom inti terisi. */
  required?: boolean;
}

export interface WsGroup {
  /** Indeks item checklist dalam bab (0-based). */
  checklistIndex: number;
  hint?: string;
  fields: WsField[];
  competitors?: boolean;
}

export interface TemplateSection {
  heading: string;
  items: string[];
}

export interface TemplateDocument {
  id: string;
  category: string;
  title: string;
  purpose: string;
  useWhen: string;
  sections: TemplateSection[];
}

/** Satu dokumen CMS blueprint: yang diedit di Control dan, saat
 *  statusnya Tayang, dibaca web pembeli. Worksheet dinormalkan
 *  menjadi array per bab (indeks = indeks bab). */
export interface CmsContent {
  chapters: FullChapter[];
  worksheet: WsGroup[][];
  sop: TemplateDocument[];
  /** Kunci lain dari dokumen Supabase dipertahankan apa adanya. */
  [key: string]: unknown;
}

/* "belum" = belum ada baris dokumen di ide_bisnis_cms_documents.
   Status tidak pernah dikarang dari katalog/terbitan publik:
   tanpa baris dokumen, statusnya belum, bukan draf. */
export type CmsStatus = "draf" | "tayang" | "belum";

export interface CmsDocument {
  title: string;
  status: CmsStatus;
  content: CmsContent;
}
