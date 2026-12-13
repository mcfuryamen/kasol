/* Editor blueprint ringan ala editor legal: satu bab / satu dokumen
   SOP = satu teks markdown sederhana di satu textarea. Struktur
   Supabase (chapters/worksheet/sop) tidak berubah — teks hanya
   tampilan editnya, diurai balik ke struktur yang sama saat
   mengetik. Format baris khusus:
   - Bab: "# Judul", "Subjudul:", "Ringkasan:", "Dokumen SOP: id, id",
     "## Subbab" (paragraf, "- poin", "> catatan"),
     "## Checklist" ("- [ ] langkah"),
     "## Worksheet" ("### Checklist 1 — petunjuk" lalu
     "- Label | kode | text/number/textarea | contoh isian | satuan: x | wajib").
   - SOP: "# Judul", "Kategori:", "Kode:", "Tujuan:",
     "Kapan dipakai:", "## Bagian" ("- butir"). */

import type {
  FullChapter,
  TemplateDocument,
  WsField,
  WsGroup,
} from "./types";

const slugKey = (label: string, fallback: string) =>
  label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) || fallback;

function fieldToLine(field: WsField): string {
  const parts = [field.label, field.key, field.type, field.placeholder ?? ""];
  if (field.unit) parts.push(`satuan: ${field.unit}`);
  if (field.required) parts.push("wajib");
  while (parts.length > 1 && !parts[parts.length - 1]) parts.pop();
  return `- ${parts.join(" | ")}`;
}

function lineToField(line: string, index: number): WsField {
  const parts = line.split("|").map((p) => p.trim());
  const label = parts[0] || `Kolom ${index + 1}`;
  const type = parts[2];
  const field: WsField = {
    label,
    key: parts[1] || slugKey(label, `kolom_${index + 1}`),
    type: type === "number" || type === "textarea" ? type : "text",
    placeholder: parts[3] ?? "",
  };
  for (const extra of parts.slice(4)) {
    const unit = extra.match(/^(?:satuan|unit)\s*:\s*(.+)$/i);
    if (unit) field.unit = unit[1]!.trim();
    else if (/^wajib$/i.test(extra)) field.required = true;
  }
  return field;
}

export function chapterToText(chapter: FullChapter, worksheet: WsGroup[]): string {
  const out: string[] = [`# ${chapter.title}`];
  if (chapter.subtitle) out.push(`Subjudul: ${chapter.subtitle}`);
  if (chapter.summary) out.push(`Ringkasan: ${chapter.summary}`);
  if (chapter.documents.length) out.push(`Dokumen SOP: ${chapter.documents.join(", ")}`);
  for (const section of chapter.sections) {
    out.push("", `## ${section.heading}`);
    for (const paragraph of section.paragraphs ?? []) {
      if (paragraph.trim()) out.push("", paragraph.trim());
    }
    const bullets = (section.bullets ?? []).filter((b) => b.trim());
    if (bullets.length) out.push("", ...bullets.map((b) => `- ${b.trim()}`));
    if (section.note?.trim()) out.push("", `> Catatan: ${section.note.trim()}`);
  }
  out.push("", "## Checklist");
  if (chapter.checklist.length) {
    out.push(...chapter.checklist.map((item) => `- [ ] ${item}`));
  }
  if (worksheet.length) {
    out.push("", "## Worksheet");
    for (const group of worksheet) {
      out.push(
        "",
        `### Checklist ${group.checklistIndex + 1}${group.hint ? ` — ${group.hint}` : ""}${group.competitors ? " [kompetitor]" : ""}`,
        ...group.fields.map(fieldToLine),
      );
    }
  }
  return out.join("\n").trimEnd() + "\n";
}

export function textToChapter(
  text: string,
  fallbackTitle: string,
): { chapter: FullChapter; worksheet: WsGroup[] } {
  const chapter: FullChapter = {
    title: fallbackTitle,
    subtitle: "",
    summary: "",
    sections: [],
    documents: [],
    checklist: [],
  };
  const worksheet: WsGroup[] = [];
  type Mode = "meta" | "section" | "checklist" | "worksheet";
  let mode: Mode = "meta";
  let section: FullChapter["sections"][number] | null = null;
  let group: WsGroup | null = null;
  let paragraph: string[] = [];
  let metaKey: "subtitle" | "summary" | null = null;

  const flushParagraph = () => {
    if (section && paragraph.length) {
      section.paragraphs = [...(section.paragraphs ?? []), paragraph.join(" ")];
    }
    paragraph = [];
  };

  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("# ")) {
      chapter.title = line.slice(2).trim() || fallbackTitle;
      continue;
    }
    if (line.startsWith("### ") && mode === "worksheet") {
      flushParagraph();
      const head = line.slice(4).trim();
      const num = head.match(/^checklist\s+(\d+)\s*(?:—|-|:)?\s*(.*)$/i);
      const hint = (num ? num[2]! : head).replace(/\s*\[kompetitor\]\s*$/i, "").trim();
      group = {
        checklistIndex: num ? Math.max(0, Number(num[1]) - 1) : worksheet.length,
        ...(hint ? { hint } : {}),
        fields: [],
        ...(/\[kompetitor\]/i.test(head) ? { competitors: true } : {}),
      };
      worksheet.push(group);
      continue;
    }
    if (line.startsWith("## ")) {
      flushParagraph();
      const heading = line.slice(3).trim();
      if (/^checklist$/i.test(heading)) {
        mode = "checklist";
        section = null;
      } else if (/^worksheet$/i.test(heading)) {
        mode = "worksheet";
        section = null;
        group = null;
      } else {
        mode = "section";
        section = { heading: heading || "Materi", paragraphs: [], bullets: [], note: "" };
        chapter.sections.push(section);
      }
      metaKey = null;
      continue;
    }
    if (!line) {
      flushParagraph();
      continue;
    }
    if (mode === "meta") {
      const meta = line.match(/^(subjudul|ringkasan|dokumen sop)\s*:\s*(.*)$/i);
      if (meta) {
        const value = meta[2]!.trim();
        if (/^subjudul$/i.test(meta[1]!)) { chapter.subtitle = value; metaKey = "subtitle"; }
        else if (/^ringkasan$/i.test(meta[1]!)) { chapter.summary = value; metaKey = "summary"; }
        else {
          chapter.documents = value.split(",").map((x) => x.trim()).filter(Boolean);
          metaKey = null;
        }
        continue;
      }
      if (metaKey) {
        chapter[metaKey] = `${chapter[metaKey]} ${line}`.trim();
        continue;
      }
      // Teks bebas sebelum subbab pertama: jadi materi pembuka.
      mode = "section";
      section = { heading: "Materi", paragraphs: [], bullets: [], note: "" };
      chapter.sections.push(section);
    }
    if (mode === "checklist") {
      const item = line.replace(/^-\s*(\[[ xX]\]\s*)?/, "").trim();
      if (item) chapter.checklist.push(item);
      continue;
    }
    if (mode === "worksheet") {
      if (!group) {
        group = { checklistIndex: worksheet.length, fields: [] };
        worksheet.push(group);
      }
      const fieldLine = line.replace(/^-\s*/, "").trim();
      if (fieldLine) group.fields.push(lineToField(fieldLine, group.fields.length));
      continue;
    }
    if (!section) continue;
    if (line.startsWith("- ")) {
      flushParagraph();
      section.bullets = [...(section.bullets ?? []), line.slice(2).trim()];
    } else if (line.startsWith(">")) {
      flushParagraph();
      const note = line.replace(/^>\s*(catatan\s*:\s*)?/i, "").trim();
      section.note = section.note ? `${section.note} ${note}` : note;
    } else {
      paragraph.push(line);
    }
  }
  flushParagraph();
  if (chapter.sections.length === 0) {
    chapter.sections = [{ heading: "Materi", paragraphs: [], bullets: [], note: "" }];
  }
  return { chapter, worksheet };
}

export function sopToText(doc: TemplateDocument): string {
  const out: string[] = [`# ${doc.title}`];
  if (doc.category) out.push(`Kategori: ${doc.category}`);
  out.push(`Kode: ${doc.id}`);
  if (doc.purpose) out.push(`Tujuan: ${doc.purpose}`);
  if (doc.useWhen) out.push(`Kapan dipakai: ${doc.useWhen}`);
  for (const section of doc.sections) {
    out.push("", `## ${section.heading}`);
    const items = section.items.filter((item) => item.trim());
    if (items.length) out.push(...items.map((item) => `- ${item.trim()}`));
  }
  return out.join("\n").trimEnd() + "\n";
}

export function textToSop(text: string, fallback: TemplateDocument): TemplateDocument {
  const doc: TemplateDocument = { ...fallback, sections: [] };
  let section: TemplateDocument["sections"][number] | null = null;
  let metaKey: "purpose" | "useWhen" | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("# ")) {
      doc.title = line.slice(2).trim() || fallback.title;
      continue;
    }
    if (line.startsWith("## ")) {
      section = { heading: line.slice(3).trim() || "Bagian", items: [] };
      doc.sections.push(section);
      metaKey = null;
      continue;
    }
    if (!line) continue;
    if (!section) {
      const meta = line.match(/^(kategori|kode|tujuan|kapan dipakai)\s*:\s*(.*)$/i);
      if (meta) {
        const value = meta[2]!.trim();
        if (/^kategori$/i.test(meta[1]!)) { doc.category = value; metaKey = null; }
        else if (/^kode$/i.test(meta[1]!)) { doc.id = value || fallback.id; metaKey = null; }
        else if (/^tujuan$/i.test(meta[1]!)) { doc.purpose = value; metaKey = "purpose"; }
        else { doc.useWhen = value; metaKey = "useWhen"; }
        continue;
      }
      if (metaKey) {
        doc[metaKey] = `${doc[metaKey]} ${line}`.trim();
        continue;
      }
      section = { heading: "Isi dokumen", items: [] };
      doc.sections.push(section);
    }
    const item = line.replace(/^-\s*/, "").trim();
    if (item) section.items.push(item);
  }
  if (doc.sections.length === 0) doc.sections = [{ heading: "Isi dokumen", items: [] }];
  return doc;
}

export const textWords = (text: string) =>
  text.trim().split(/\s+/).filter(Boolean).length;
