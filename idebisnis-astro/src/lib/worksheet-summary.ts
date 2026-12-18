/* Ringkasan worksheet generik dari definisi worksheet CMS
   blueprint yang sedang dibuka + isian pengguna sendiri.
   Tidak ada narasi/kunci spesifik satu blueprint di sini:
   label, satuan, dan struktur kolom semuanya dari data CMS
   blueprint itu. */
import type { WsField, WsGroup } from "../data/content-types";

/** "15.000" / "Rp15.000" / "15000" → 15000; kosong/invalid → 0. */
export function parseNum(value: string | undefined): number {
  if (!value) return 0;
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const n = Number(digits);
  return Number.isFinite(n) ? n : 0;
}

export interface WorksheetSummary {
  filledPct: number;
  filledCount: number;
  totalCount: number;
  /** Harga pesaing terisi dari grup competitors CMS (kolom
      *_harga), untuk harga tengah pasar generik. */
  competitorPrices: number[];
  competitorMedian: number;
  competitorMin: number;
  competitorMax: number;
  /** Satuan kolom harga pesaing dari CMS, mis. "Rp/box". */
  competitorUnit: string;
  /** Bab (1-based) yang kolom intinya belum lengkap. */
  incompleteChapters: number[];
  /** Baris isian terisi (label dari CMS) untuk ringkasan akhir. */
  filledRows: { chapter: number; label: string; value: string }[];
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

export function buildWorksheetSummary(
  worksheet: Record<number, WsGroup[]>,
  entries: Record<string, string>,
): WorksheetSummary {
  const chapters = Object.keys(worksheet)
    .map(Number)
    .sort((a, b) => a - b);
  const fieldsByChapter = new Map<number, WsField[]>();
  const competitorPriceFields: WsField[] = [];
  for (const chapter of chapters) {
    const fields: WsField[] = [];
    for (const group of worksheet[chapter] ?? []) {
      fields.push(...group.fields);
      if (group.competitors) {
        competitorPriceFields.push(
          ...group.fields.filter((f) => f.key.endsWith("_harga")),
        );
      }
    }
    fieldsByChapter.set(chapter, fields);
  }
  const all = chapters.flatMap((c) => fieldsByChapter.get(c) ?? []);
  const filled = all.filter((f) => (entries[f.key] ?? "").trim());
  const competitorPrices = competitorPriceFields
    .map((f) => parseNum(entries[f.key]))
    .filter((n) => n > 0);
  const incompleteChapters = chapters
    .filter((chapter) =>
      (fieldsByChapter.get(chapter) ?? [])
        .filter((f) => f.required)
        .some((f) => !(entries[f.key] ?? "").trim()),
    )
    .map((chapter) => chapter + 1);
  const filledRows = chapters.flatMap((chapter) =>
    (fieldsByChapter.get(chapter) ?? [])
      .filter((f) => (entries[f.key] ?? "").trim())
      .map((f) => ({
        chapter: chapter + 1,
        label: f.label,
        value: (entries[f.key] ?? "").trim(),
      })),
  );
  return {
    filledPct: all.length ? Math.round((filled.length / all.length) * 100) : 0,
    filledCount: filled.length,
    totalCount: all.length,
    competitorPrices,
    competitorMedian: median(competitorPrices),
    competitorMin: competitorPrices.length ? Math.min(...competitorPrices) : 0,
    competitorMax: competitorPrices.length ? Math.max(...competitorPrices) : 0,
    competitorUnit: competitorPriceFields[0]?.unit ?? "",
    incompleteChapters,
    filledRows,
  };
}
