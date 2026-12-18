/* Tipe konten CMS Ide Bisnis (bab, worksheet, dokumen SOP).
   Isinya TIDAK dibundel lagi: bab/worksheet/SOP semua blueprint
   (termasuk 6 lama) hidup di CMS Supabase Control dan dibaca
   api.getCmsContent ke registri cms-live; tipe di sini hanya
   bentuk datanya. Terverifikasi produksi 2026-12-18: katalog +
   CMS tayang memuat identitas dan isi keenam blueprint lama
   (bab 8–12, SOP 9–14, worksheet per bab). */

export interface ChapterSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  note?: string;
}

export interface Chapter {
  title: string;
  subtitle: string;
  summary: string;
  sections?: ChapterSection[];
  /* Id dokumen Template SOP yang dirujuk bab ini; kosong bila
     bab ini tidak butuh dokumen. */
  documents: string[];
  checklist: string[];
}

export type WsFieldType = "text" | "number" | "textarea";

export interface WsField {
  key: string;
  label: string;
  type: WsFieldType;
  placeholder: string;
  /** Satuan yang ditampilkan di label, dari CMS (mis. "Rp/box"). */
  unit?: string;
  /** Kolom inti: bila semua kolom inti satu item terisi,
      checklist item itu terverifikasi saat disimpan. */
  required?: boolean;
}

export interface WsGroup {
  /** Indeks item checklist dalam bab (0-based). */
  checklistIndex: number;
  hint?: string;
  fields: WsField[];
  /** Grup khusus: tabel pesaing (struktur kolom dari CMS). */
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

export interface BlueprintTemplateSet {
  headline: string;
  intro: string;
  coreIntro: string;
  sdmIntro: string;
  documents: TemplateDocument[];
}
