/* Normalisasi dokumen CMS blueprint dari Supabase.
   Dokumen ditulis banyak jalur (editor Kopi, tim produksi, tim
   optimasi) sehingga bentuknya beragam: checklist bisa string atau
   objek, worksheet array per bab / objek per bab / daftar grup,
   SOP di kunci sop/templates/documents, materi di
   sections/subbab. Editor membaca satu bentuk kanonis; kunci lain
   di dokumen dipertahankan supaya simpan tidak membuang data. */

import type {
  CmsContent,
  FullChapter,
  TemplateDocument,
  WsField,
  WsGroup,
} from "./types";

type Row = Record<string, unknown>;
const row = (v: unknown): Row =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Row) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string =>
  v === null || v === undefined ? "" : typeof v === "string" ? v : String(v);
const firstStr = (r: Row, keys: string[]): string => {
  for (const k of keys) if (str(r[k]).trim()) return str(r[k]);
  return "";
};
const strList = (v: unknown): string[] => {
  if (typeof v === "string")
    return v.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  return arr(v)
    .map((x) =>
      typeof x === "string" ? x : firstStr(row(x), ["text", "label", "title", "isi", "name"]),
    )
    .filter(Boolean);
};

function normSection(raw: unknown) {
  const r = row(raw);
  return {
    heading: firstStr(r, ["heading", "title", "judul", "name"]) || "Subbab",
    paragraphs: strList(r.paragraphs ?? r.body ?? r.content ?? r.isi ?? r.text),
    bullets: strList(r.bullets ?? r.points ?? r.poin),
    note: firstStr(r, ["note", "catatan"]),
  };
}

function normChapter(raw: unknown, i: number): FullChapter {
  const r = row(raw);
  const sections = arr(r.sections ?? r.subbab ?? r.materials ?? r.materi).map(normSection);
  return {
    title: firstStr(r, ["title", "judul", "name"]) || `Bab ${i + 1}`,
    subtitle: firstStr(r, ["subtitle", "subjudul"]),
    summary: firstStr(r, ["summary", "ringkasan", "description", "deskripsi"]),
    sections: sections.length
      ? sections
      : [{ heading: "Materi", paragraphs: strList(r.body ?? r.content ?? r.isi), bullets: [], note: "" }],
    documents: strList(r.documents ?? r.documentIds ?? r.sopIds ?? r.dokumen),
    checklist: strList(r.checklist),
  };
}

function normField(raw: unknown, i: number): WsField {
  const r = row(raw);
  const label = firstStr(r, ["label", "title", "judul", "name"]) || `Kolom ${i + 1}`;
  const key =
    firstStr(r, ["key", "id", "kode"]) ||
    label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) ||
    `kolom_${i + 1}`;
  const type = str(r.type);
  return {
    key,
    label,
    type: type === "number" || type === "textarea" ? type : "text",
    placeholder: firstStr(r, ["placeholder", "hint", "contoh"]),
    ...(str(r.unit) ? { unit: str(r.unit) } : {}),
    ...(r.required === true ? { required: true } : {}),
  };
}

function normGroup(raw: unknown): WsGroup {
  const r = row(raw);
  const fieldsRaw = arr(r.fields ?? r.columns ?? r.kolom);
  return {
    checklistIndex: Number.isFinite(Number(r.checklistIndex))
      ? Number(r.checklistIndex)
      : 0,
    ...(str(r.hint) ? { hint: str(r.hint) } : {}),
    fields: fieldsRaw.map(normField),
    ...(r.competitors === true ? { competitors: true } : {}),
  };
}

function normWorksheet(raw: unknown, chapterCount: number): WsGroup[][] {
  const out: WsGroup[][] = Array.from({ length: chapterCount }, () => []);
  if (Array.isArray(raw)) {
    // Array per bab: elemennya array grup. Daftar grup datar:
    // elemennya objek grup (punya fields / chapterIndex).
    const perBab = raw.every((x) => Array.isArray(x));
    if (perBab) {
      raw.forEach((groups, i) => {
        if (i < chapterCount) out[i] = arr(groups).map(normGroup);
      });
    } else {
      for (const g of raw) {
        const r = row(g);
        const idx = Number(r.chapterIndex ?? r.babIndex ?? r.chapter ?? 0);
        const at = Number.isFinite(idx) && idx >= 0 && idx < chapterCount ? idx : 0;
        out[at]?.push(normGroup(g));
      }
    }
    return out;
  }
  const obj = row(raw);
  for (const [k, v] of Object.entries(obj)) {
    const idx = Number(k.replace(/[^0-9]/g, ""));
    const at = Number.isFinite(idx) && idx >= 0 && idx < chapterCount ? idx : 0;
    const groups = Array.isArray(v) ? v : arr(row(v).groups ?? row(v).fields ? [v] : []);
    out[at] = [...(out[at] ?? []), ...groups.map(normGroup)];
  }
  return out;
}

function normSop(raw: unknown, i: number): TemplateDocument {
  const r = row(raw);
  const title = firstStr(r, ["title", "judul", "name"]) || `Dokumen SOP ${i + 1}`;
  const sections = arr(r.sections ?? r.bagian).map((sec) => {
    const sr = row(sec);
    return {
      heading: firstStr(sr, ["heading", "title", "judul"]) || "Bagian",
      items: strList(sr.items ?? sr.points ?? sr.poin ?? sr.body ?? sr.isi),
    };
  });
  return {
    id:
      firstStr(r, ["id", "slug", "kode"]) ||
      title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") ||
      `sop-${i + 1}`,
    category: firstStr(r, ["category", "kategori"]) || "Operasional",
    title,
    purpose: firstStr(r, ["purpose", "tujuan"]),
    useWhen: firstStr(r, ["useWhen", "use_when", "kapanDipakai", "kapan"]),
    sections: sections.length
      ? sections
      : [{ heading: "Isi dokumen", items: strList(r.body ?? r.content ?? r.isi) }],
  };
}

export function normalizeCmsContent(raw: unknown): CmsContent | null {
  const outer = row(raw);
  const inner = row(outer.content);
  const src = Array.isArray(outer.chapters) ? outer : inner;
  const chaptersRaw = arr(src.chapters ?? src.bab);
  if (chaptersRaw.length === 0) return null;
  const chapters = chaptersRaw.map(normChapter);
  const sopRaw = arr(src.sop ?? src.templates ?? src.documents ?? src.templateDocuments);
  return {
    ...src,
    chapters,
    worksheet: normWorksheet(src.worksheet, chapters.length),
    sop: sopRaw.map(normSop),
  };
}

export function emptyCmsContent(chapterCount: number): CmsContent {
  const count = Math.max(1, Math.min(30, chapterCount || 1));
  return {
    chapters: Array.from({ length: count }, (_, i) => ({
      title: `Bab ${i + 1}`,
      subtitle: "",
      summary: "",
      sections: [{ heading: "Materi", paragraphs: [""], bullets: [], note: "" }],
      documents: [],
      checklist: [],
    })),
    worksheet: Array.from({ length: count }, () => []),
    sop: [],
  };
}
