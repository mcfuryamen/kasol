// Logika murni entitlement + normalisasi konten Ide Bisnis.
// Dipakai index.ts (Deno) dan harness uji Node; tidak boleh
// menyentuh Deno.env/fetch di file ini.
//
// Aturan (keamanan isi berbayar, 2026-12-14):
// - Anon / JWT tidak valid: tidak ada isi lengkap, termasuk
//   blueprint gratis (gratis tetap wajib masuk Akun Kasol).
// - Draft CMS belum published: isi lengkap tidak pernah keluar.
//   Katalog dimatikan TIDAK mencabut hak pemilik terverifikasi
//   (konten published tetap dilayani ke pemilik); jalur gratis
//   tetap tertutup bila katalog tidak publik.
// - Materi Bab 3+ + checklist/worksheet penuh: pesanan
//   terverifikasi paket apa pun (termasuk warisan blueprint_app),
//   ATAU paket baku gratis (free=true + harga kosong/0 + katalog
//   publik + bundleApp terisi untuk paket 3).
// - Set Template SOP lengkap: pesanan blueprint_template atau
//   blueprint_app_template terverifikasi, ATAU paket template
//   baku gratis. Selain itu hanya 1 dokumen contoh whitelist +
//   metadata terbatas (pruneSopToSample).

import {
  PACKAGE_RANK,
  catalogEntryIsPublic,
  freeStandardPackageKeys,
  isFreeCatalogPackage,
  isTemplatePackage,
} from "../_shared/package-template.ts";

export { isTemplatePackage };
export type JsonRecord = Record<string, unknown>;

export interface CatalogEntryLike {
  key?: unknown;
  slug?: unknown;
  status?: unknown;
  visible?: unknown;
  active?: unknown;
  isActive?: unknown;
  is_active?: unknown;
  published?: unknown;
  tayang?: unknown;
  bundleApp?: unknown;
  packages?: unknown;
}

export interface EntitlementDecision {
  materi: boolean;
  sopFull: boolean;
  free: boolean;
  freePackages: string[];
  ownedPackage: string | null;
  reason:
    | "ok_template"
    | "ok_owned"
    | "ok_free"
    | "not_signed_in"
    | "content_not_published"
    | "not_owned";
}

/* Definisi paket (kunci/urutan/rank/template) satu sumber
   _shared/package-template.ts, cerminan website. */

/* Katalog publik + gratis per paket: SATU definisi di
   _shared/package-template.ts (catalogEntryIsPublic /
   isFreeCatalogPackage), dipakai juga ai-gateway + orders.
   Gratis = katalog publik + paket baku + free=true eksplisit +
   harga kosong/0 + bundleApp terisi untuk paket 3
   (blueprint_app_template); tanpa bundle paket 3 gratis tidak
   membuka materi/SOP diam-diam. Warisan blueprint_app gratis
   tidak membuka apa pun (hanya pesanan lama yang berhak). */
export const catalogIsPublic = catalogEntryIsPublic;

export function isFreePackage(
  entry: CatalogEntryLike | null | undefined,
  packageKey: string,
): boolean {
  return isFreeCatalogPackage(entry, packageKey);
}

export function isFreeBlueprint(
  entry: CatalogEntryLike | null | undefined,
): boolean {
  return isFreePackage(entry, "blueprint");
}

/* Saklar Gratis per paket (pemilik 2026-12-17): paket baku mana
   pun yang free membuka isi paket itu tanpa pesanan berbayar —
   semua paket memuat materi; paket template juga SOP penuh.
   Lisensi aplikasi bundle TIDAK ikut terbuka dari sini (itu
   jalur lisensi/pesanan terverifikasi), lihat laporan. */
export function freePackages(
  entry: CatalogEntryLike | null | undefined,
): string[] {
  return freeStandardPackageKeys(entry);
}

export function decideEntitlement(input: {
  authenticated: boolean;
  contentPublished: boolean;
  catalogEntry: CatalogEntryLike | null | undefined;
  verifiedPackages: string[];
}): EntitlementDecision {
  const freePkgs = freePackages(input.catalogEntry);
  const free = freePkgs.length > 0;
  const owned = [...input.verifiedPackages]
    .filter((pkg) => pkg in PACKAGE_RANK)
    .sort((a, b) => (PACKAGE_RANK[b] ?? 0) - (PACKAGE_RANK[a] ?? 0))[0] ??
    null;
  const base = { free, freePackages: freePkgs, ownedPackage: owned };
  if (!input.authenticated) {
    return { ...base, materi: false, sopFull: false, reason: "not_signed_in" };
  }
  if (!input.contentPublished) {
    return {
      ...base,
      materi: false,
      sopFull: false,
      reason: "content_not_published",
    };
  }
  const sopFree = freePkgs.some((k) => isTemplatePackage(k));
  if (owned && isTemplatePackage(owned)) {
    return { ...base, materi: true, sopFull: true, reason: "ok_template" };
  }
  if (owned) {
    return { ...base, materi: true, sopFull: sopFree, reason: "ok_owned" };
  }
  if (free) {
    return { ...base, materi: true, sopFull: sopFree, reason: "ok_free" };
  }
  return { ...base, materi: false, sopFull: false, reason: "not_owned" };
}

/* --- Normalisasi konten CMS ---
   Bentuk content dokumen CMS bervariasi antar generasi produksi:
   { chapters, worksheet[][], sop[] } atau
   { blueprint, chapters, worksheet{}, templates[] }. Di sini
   diseragamkan jadi chapters + worksheet per bab + sop, dengan
   batas ukuran supaya respons tidak meledak. Konten rusak ->
   null (server menjawab content_not_available, bukan isi
   karangan).

   Batas bentuk (2026-12-18): batas lama (30 bab, SOP 40, sections
   40/bab, checklist 30/bab, worksheet 30 grup/bab) MEMOTONG isi
   diam-diam lewat slice/drop. Sekarang batas dinaikkan longgar
   dan pelampauan batas = konten ditolak utuh (null + issue),
   BUKAN dipotong: pembeli tidak pernah menerima isi terpangkas
   yang terlihat lengkap. Entri satuan yang rusak (dokumen SOP
   tanpa id/judul sah, grup worksheet tanpa checklistIndex/fields)
   tetap dibuang, tapi dicatat sebagai issue supaya pemanggil
   me-log-nya — tidak lagi diam-diam. Isi tidak diubah selain
   penyeragaman bentuk yang sudah ada sebelumnya. */
export const CONTENT_LIMITS = {
  chapters: 120,
  sectionsPerChapter: 200,
  checklistPerChapter: 200,
  documentsPerChapter: 100,
  worksheetGroupsPerChapter: 200,
  worksheetFieldsPerGroup: 200,
  sopDocuments: 200,
  titleChars: 1000,
  subtitleChars: 2000,
  summaryChars: 20000,
  checklistItemChars: 5000,
  documentNameChars: 500,
} as const;

export interface NormalizedChapter {
  title: string;
  subtitle: string;
  summary: string;
  sections: JsonRecord[];
  documents: string[];
  checklist: string[];
  checklistCount?: number;
}

export interface NormalizedContent {
  chapters: NormalizedChapter[];
  worksheet: JsonRecord[][];
  sop: JsonRecord[];
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

function textArray(value: unknown, maxItems: number, maxLen: number): string[] | null {
  if (!Array.isArray(value) || value.length > maxItems) return null;
  const out: string[] = [];
  for (const item of value) {
    const parsed = text(item, maxLen);
    if (parsed === null) return null;
    out.push(parsed);
  }
  return out;
}

export interface NormalizeResult {
  content: NormalizedContent | null;
  /** Alasan penolakan/pembuangan; pemanggil WAJIB me-log bila ada. */
  issues: string[];
}

export function normalizeContentDetailed(raw: unknown): NormalizeResult {
  const issues: string[] = [];
  const reject = (issue: string): NormalizeResult => {
    issues.push(issue);
    return { content: null, issues };
  };
  const content = asRecord(raw);
  if (!Array.isArray(content.chapters) || content.chapters.length === 0) {
    return reject("chapters_missing_or_empty");
  }
  if (content.chapters.length > CONTENT_LIMITS.chapters) {
    return reject(
      `chapters_over_limit:${content.chapters.length}>${CONTENT_LIMITS.chapters}`,
    );
  }
  const chapters: NormalizedChapter[] = [];
  for (const [index, rawChapter] of content.chapters.entries()) {
    const row = asRecord(rawChapter);
    const title = text(row.title, CONTENT_LIMITS.titleChars);
    if (!title) return reject(`chapter_${index}_title_invalid_or_too_long`);
    const subtitle = row.subtitle === undefined || row.subtitle === null ||
        row.subtitle === ""
      ? ""
      : text(row.subtitle, CONTENT_LIMITS.subtitleChars);
    if (subtitle === null) {
      return reject(`chapter_${index}_subtitle_too_long`);
    }
    const summary = row.summary === undefined || row.summary === null ||
        row.summary === ""
      ? ""
      : text(row.summary, CONTENT_LIMITS.summaryChars);
    if (summary === null) return reject(`chapter_${index}_summary_too_long`);
    const documents = textArray(
      row.documents ?? [],
      CONTENT_LIMITS.documentsPerChapter,
      CONTENT_LIMITS.documentNameChars,
    );
    if (documents === null) {
      return reject(`chapter_${index}_documents_invalid_or_over_limit`);
    }
    const checklist = textArray(
      row.checklist ?? [],
      CONTENT_LIMITS.checklistPerChapter,
      CONTENT_LIMITS.checklistItemChars,
    );
    if (checklist === null) {
      return reject(`chapter_${index}_checklist_invalid_or_over_limit`);
    }
    if (row.sections !== undefined && !Array.isArray(row.sections)) {
      return reject(`chapter_${index}_sections_not_array`);
    }
    const rawSections = Array.isArray(row.sections) ? row.sections : [];
    if (rawSections.length > CONTENT_LIMITS.sectionsPerChapter) {
      return reject(
        `chapter_${index}_sections_over_limit:${rawSections.length}>${CONTENT_LIMITS.sectionsPerChapter}`,
      );
    }
    const sections = rawSections.map(asRecord);
    const checklistCount = typeof row.checklistCount === "number" &&
        Number.isInteger(row.checklistCount) && row.checklistCount >= 0
      ? row.checklistCount
      : undefined;
    chapters.push({
      title,
      subtitle,
      summary,
      sections,
      documents,
      checklist,
      ...(checklistCount !== undefined ? { checklistCount } : {}),
    });
  }

  let worksheetRaw: unknown[] = [];
  if (Array.isArray(content.worksheet)) {
    worksheetRaw = content.worksheet;
  } else if (content.worksheet && typeof content.worksheet === "object") {
    const record = content.worksheet as JsonRecord;
    // Kunci = indeks bab; celah (bab tanpa worksheet) dipertahankan
    // supaya grup tidak bergeser ke bab yang salah.
    worksheetRaw = [];
    for (const key of Object.keys(record)) {
      if (/^\d+$/.test(key)) worksheetRaw[Number(key)] = record[key];
    }
  }
  const worksheet: JsonRecord[][] = [];
  for (const index of chapters.keys()) {
    const groups = worksheetRaw[index];
    if (groups === undefined || groups === null) {
      worksheet.push([]);
      continue;
    }
    if (!Array.isArray(groups)) {
      return reject(`worksheet_${index}_not_array`);
    }
    if (groups.length > CONTENT_LIMITS.worksheetGroupsPerChapter) {
      return reject(
        `worksheet_${index}_groups_over_limit:${groups.length}>${CONTENT_LIMITS.worksheetGroupsPerChapter}`,
      );
    }
    const kept: JsonRecord[] = [];
    for (const [groupIndex, rawGroup] of groups.entries()) {
      const group = asRecord(rawGroup);
      if (
        !Number.isInteger(group.checklistIndex) ||
        !Array.isArray(group.fields)
      ) {
        issues.push(`worksheet_${index}_group_${groupIndex}_dropped_invalid`);
        continue;
      }
      if (group.fields.length > CONTENT_LIMITS.worksheetFieldsPerGroup) {
        return reject(
          `worksheet_${index}_group_${groupIndex}_fields_over_limit:${group.fields.length}>${CONTENT_LIMITS.worksheetFieldsPerGroup}`,
        );
      }
      kept.push(group);
    }
    worksheet.push(kept);
  }

  const sopRaw = Array.isArray(content.sop)
    ? content.sop
    : Array.isArray(content.templates)
      ? content.templates
      : Array.isArray(content.documents)
        ? content.documents
        : [];
  if (sopRaw.length > CONTENT_LIMITS.sopDocuments) {
    return reject(
      `sop_over_limit:${sopRaw.length}>${CONTENT_LIMITS.sopDocuments}`,
    );
  }
  const sop: JsonRecord[] = [];
  for (const [index, rawDoc] of sopRaw.entries()) {
    const doc = asRecord(rawDoc);
    if (
      typeof doc.id === "string" && /^[a-z0-9-]+$/.test(doc.id) &&
      typeof doc.title === "string" && doc.title.trim()
    ) {
      sop.push(doc);
    } else {
      issues.push(`sop_${index}_dropped_invalid_id_or_title`);
    }
  }

  return { content: { chapters, worksheet, sop }, issues };
}

export function normalizeContent(raw: unknown): NormalizedContent | null {
  return normalizeContentDetailed(raw).content;
}

/* Isi dianggap lengkap bila Bab 3 (bila ada) punya sections +
   checklist nyata. Salinan publik terpangkas gagal di sini,
   jadi tidak pernah disajikan sebagai isi berbayar. */
export function isFullContent(content: NormalizedContent): boolean {
  if (content.chapters.length <= 2) return true;
  const bab3 = content.chapters[2];
  return Boolean(
    bab3 && bab3.sections.length > 0 && bab3.checklist.length > 0,
  );
}

/* SOP contoh publik: dokumen pertama contoh lengkap, sisanya
   metadata terbatas. WHITELIST field, bukan blacklist: field isi
   lain (content/body/items/useWhen/worksheetKeys/catatan internal
   dsb.) tidak pernah bocor, termasuk di dokumen contoh — contoh
   hanya id/title/purpose/useWhen/sections{heading,items string}.
   Dokumen terkunci hanya id/title/purpose terpangkas + sections
   kosong (kompatibel pembaca lama yang membaca sections.length). */
const SOP_SAMPLE_PURPOSE_MAX = 240;
const SOP_TITLE_MAX = 300;

function sopText(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

export function pruneSopToSample(sop: JsonRecord[]): JsonRecord[] {
  return sop.map((doc, index) => {
    const out: JsonRecord = {};
    const id = sopText(doc.id, 120);
    if (id) out.id = id;
    const title = sopText(doc.title, SOP_TITLE_MAX);
    if (title) out.title = title;
    if (index === 0) {
      const purpose = sopText(doc.purpose, 4000);
      if (purpose) out.purpose = purpose;
      const useWhen = sopText(doc.useWhen, 4000);
      if (useWhen) out.useWhen = useWhen;
      const sections = Array.isArray(doc.sections) ? doc.sections : [];
      out.sections = sections.map((raw) => {
        const section = asRecord(raw);
        const kept: JsonRecord = {};
        const heading = sopText(section.heading, 1000);
        if (heading) kept.heading = heading;
        kept.items = Array.isArray(section.items)
          ? section.items.filter(
            (item): item is string => typeof item === "string",
          )
          : [];
        return kept;
      });
      return out;
    }
    const purpose = sopText(doc.purpose, SOP_SAMPLE_PURPOSE_MAX);
    if (purpose) out.purpose = purpose;
    out.sections = [];
    return out;
  });
}

export interface ContentStructure {
  checklistCounts: number[];
  fieldChapter: Map<string, number>;
  /** Kolom worksheet -> poin checklist pemiliknya (bab + indeks
      poin), untuk gerbang berurutan save_worksheet. */
  fieldItem: Map<string, { chapter: number; item: number }>;
  requiredByItem: Map<string, string[]>;
  requiredFieldItem: Map<string, string>;
}

/* Gerbang berurutan poin checklist (cerminan klien
   idebisnis-astro/src/lib/checklist-gate.ts): poin hanya bisa
   diverifikasi sesudah SEMUA poin sebelumnya terverifikasi —
   poin bab sebelumnya dan poin lebih awal dalam bab yang sama.
   Bab tanpa checklist tidak mengunci. Gerbang ini tidak
   mengunci materi gratis (preview Bab 1–2 / paket gratis tetap
   terbuka dibaca); yang terkunci step checklist-nya. */
export function checklistPrerequisite(
  checklistCounts: readonly number[],
  isVerified: (chapter: number, item: number) => boolean,
  chapter: number,
  item: number,
): { chapter: number; item: number } | null {
  for (let p = 0; p < chapter; p++) {
    const total = checklistCounts[p] ?? 0;
    for (let j = 0; j < total; j++) {
      if (!isVerified(p, j)) return { chapter: p, item: j };
    }
  }
  for (let j = 0; j < item; j++) {
    if (!isVerified(chapter, j)) return { chapter, item: j };
  }
  return null;
}

/* Struktur learning diturunkan dari konten CMS/bundled sisa itu
   sendiri (slug dinamis apa pun), bukan allowlist blueprint
   hardcoded: jumlah checklist per bab, kolom worksheet per bab,
   dan kolom inti (required) per item checklist. */
export function structureFromContent(
  content: NormalizedContent,
  itemKeyOf: (chapter: number, item: number) => string,
): ContentStructure {
  const checklistCounts = content.chapters.map((chapter) =>
    chapter.checklist.length || chapter.checklistCount || 0
  );
  const fieldChapter = new Map<string, number>();
  const fieldItem = new Map<string, { chapter: number; item: number }>();
  const requiredByItem = new Map<string, string[]>();
  const requiredFieldItem = new Map<string, string>();
  content.worksheet.forEach((groups, chapterIndex) => {
    for (const group of groups) {
      const itemIndex = group.checklistIndex as number;
      const fields = Array.isArray(group.fields) ? group.fields : [];
      for (const rawField of fields) {
        const field = asRecord(rawField);
        const key = typeof field.key === "string" ? field.key : "";
        if (!/^[a-z0-9_]{1,60}$/.test(key)) continue;
        if (!fieldChapter.has(key)) fieldChapter.set(key, chapterIndex);
        if (!fieldItem.has(key)) {
          fieldItem.set(key, { chapter: chapterIndex, item: itemIndex });
        }
        if (field.required === true) {
          const itemId = `${chapterIndex}-${itemIndex}`;
          const list = requiredByItem.get(itemId) ?? [];
          list.push(key);
          requiredByItem.set(itemId, list);
          requiredFieldItem.set(key, itemKeyOf(chapterIndex, itemIndex));
        }
      }
    }
  });
  return {
    checklistCounts,
    fieldChapter,
    fieldItem,
    requiredByItem,
    requiredFieldItem,
  };
}

/* Peta alias slug website lama <-> slug katalog + key kanonik kini
   satu sumber di ../_shared/blueprint-alias.ts (dipakai juga
   ai-gateway); jangan salin lagi ke sini. */

export function stripRevisionSlug(slug: string): string {
  return slug.replace(/-optimasi-\d+$/, "");
}
