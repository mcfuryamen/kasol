#!/usr/bin/env node
/* Generator teks legal Control.
   Sumber kanonis: control/docs/legal/{syarat,privasi,refund,klausul-khusus}.md
   Hasil: control/design-src/legal-content.ts (jangan diedit manual).
   Jalan otomatis di awal `bun run build:design`. Lihat docs/legal/README.md. */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const controlDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const legalDir = join(controlDir, "docs", "legal");

function readLegal(name) {
  let text = readFileSync(join(legalDir, name), "utf8");
  // Buang judul + baris berlaku/penyelenggara: ditampilkan terpisah oleh halaman.
  text = text.replace(/^# .*\n/, "").replace(/^\s*Berlaku mulai .*\n/, "");
  // Buang penanda internal dan catatan penyusunan dari tampilan pengguna.
  text = text.replace(/\s*\[(?:SERAGAM|KHUSUS)[^\]]*\]/g, "");
  text = text.replace(/\nCatatan penyusunan:[\s\S]*$/, "\n");
  text = text.replace(/\n---\n/g, "\n");
  return text.trim();
}

const syarat = readLegal("syarat.md");
const privasi = readLegal("privasi.md");
const refund = readLegal("refund.md");
const klausul = readLegal("klausul-khusus.md")
  // Paragraf pembuka klausul sudah terwakili judul lampiran di halaman.
  .replace(/^Klausul di bawah ini[\s\S]*?pemakaian aplikasi tersebut\.\n/, "")
  .trim();

const content = {
  syarat: `${syarat}\n\n## Lampiran — klausul khusus per aplikasi\n\n${klausul}`,
  privasi,
  refund,
};

const docs = { syarat, privasi, refund, klausul };
const out = [
  "/* Hasil generate scripts/build-legal-content.mjs dari docs/legal/*.md.",
  "   Jangan diedit manual — ubah teks kanonis di control/docs/legal/. */",
  "export const LEGAL_CONTENT: Record<string, string> = {",
  ...Object.entries(content).map(
    ([key, value]) => `  ${key}: ${JSON.stringify(value)},`,
  ),
  "};",
  "",
  "/* Dokumen terpisah untuk editor legal di Pengaturan. */",
  "export const LEGAL_DOCS: Record<string, string> = {",
  ...Object.entries(docs).map(
    ([key, value]) => `  ${key}: ${JSON.stringify(value)},`,
  ),
  "};",
  "",
].join("\n");

writeFileSync(join(controlDir, "design-src", "legal-content.ts"), out);
console.log(
  "legal-content.ts:",
  Object.entries(content)
    .map(([k, v]) => `${k} ${v.length} char`)
    .join(", "),
);
