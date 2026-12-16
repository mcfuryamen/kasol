/* Pecah paket ruang (space/ide-bisnis-astro.html) jadi part muat
 * bertahap untuk artifact ide-bisnis-astro-2:
 * - shell: rute inti + chunk kecil (kalkulator/katalog) + logo,
 *   gambar lain placeholder transparan berfragmen __SPACE_IMG_n__;
 * - data: sisa halaman + semua gambar;
 * - chunks-private: chunk PrivateApp (Saya/Masuk/Checkout/Belajar);
 * - chunks-rest: chunk Compare/LegalPage/dll.
 * Rekonstruksi shell+part = DATA paket asli (diverifikasi di sini).
 * Jalankan sesudah package-space.mjs:
 *   node scripts/package-parts.mjs
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "space/ide-bisnis-astro.html"), "utf8");
const marker = "const DATA = ";
const start = html.indexOf(marker);
if (start < 0) throw new Error("package-parts: DATA tidak ditemukan");
const jsonStart = start + marker.length;
/* JSON DATA diakhiri ";\n" sesudah kurung tutup seimbang. */
let depth = 0;
let inString = false;
let escaped = false;
let end = -1;
for (let i = jsonStart; i < html.length; i++) {
  const ch = html[i];
  if (inString) {
    if (escaped) escaped = false;
    else if (ch === "\\") escaped = true;
    else if (ch === '"') inString = false;
    continue;
  }
  if (ch === '"') inString = true;
  else if (ch === "{" || ch === "[") depth++;
  else if (ch === "}" || ch === "]") {
    depth--;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
}
if (end < 0) throw new Error("package-parts: akhir DATA tidak ditemukan");
const data = JSON.parse(html.slice(jsonStart, end));
const head = html.slice(0, jsonStart);
const tail = html.slice(end);

const CORE_ROUTES = [
  "/",
  "/katalog/",
  "/saya/",
  "/masuk/",
  "/checkout/",
  "/faq/",
  "/kalkulator/",
  "/syarat/",
  "/refund/",
  "/privasi/",
  "/404/",
  "/blueprint/hampers-natal-rumahan-modal-kecil/",
  "/blueprint/hampers-natal-korporat-kantor/",
  "/blueprint/hampers-natal-self-care/",
];
const TRANSPARENT =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const privateIdx = new Set(
  Object.entries(data.chunkRefs)
    .filter(([name]) => name.startsWith("PrivateApp") || name.startsWith("client."))
    .map(([, idx]) => idx),
);
const shellChunkIdx = new Set(
  data.chunkCodes
    .map((code, idx) => ({ idx, size: code?.length ?? 0 }))
    .filter(({ idx, size }) => !privateIdx.has(idx) && size < 50_000)
    .map(({ idx }) => idx),
);

const shellPages = {};
const dataPages = {};
for (const [route, page] of Object.entries(data.pages)) {
  if (CORE_ROUTES.includes(route)) shellPages[route] = page;
  else dataPages[route] = page;
}
const shellData = {
  pages: shellPages,
  chunkCodes: data.chunkCodes.map((code, idx) =>
    shellChunkIdx.has(idx) ? code : null,
  ),
  chunkRefs: data.chunkRefs,
  images: data.images.map((uri, idx) =>
    idx === 0 ? uri : `${TRANSPARENT}#__SPACE_IMG_${idx}__`,
  ),
};
const shellJson = JSON.stringify(shellData).replaceAll("</script", "<\\/script");
const shell = head + shellJson + tail;

const parts = {
  shell,
  data: JSON.stringify({ pages: dataPages, images: data.images }),
  "chunks-private": JSON.stringify({
    chunkCodes: Object.fromEntries(
      [...privateIdx].map((idx) => [idx, data.chunkCodes[idx]]),
    ),
  }),
  "chunks-rest": JSON.stringify({
    chunkCodes: Object.fromEntries(
      data.chunkCodes
        .map((code, idx) => [idx, code])
        .filter(([idx]) => !privateIdx.has(idx) && !shellChunkIdx.has(idx)),
    ),
  }),
};

/* Verifikasi rekonstruksi identik DATA asli. */
const mergedPages = { ...shellData.pages, ...dataPages };
const mergedChunks = [...shellData.chunkCodes];
for (const part of [parts["chunks-private"], parts["chunks-rest"]]) {
  for (const [idx, code] of Object.entries(JSON.parse(part).chunkCodes)) {
    mergedChunks[Number(idx)] = code;
  }
}
const identical =
  Object.keys(mergedPages).length === Object.keys(data.pages).length &&
  Object.entries(data.pages).every(
    ([route, page]) => JSON.stringify(mergedPages[route]) === JSON.stringify(page),
  ) &&
  JSON.stringify(mergedChunks) === JSON.stringify(data.chunkCodes);
if (!identical) throw new Error("package-parts: rekonstruksi tidak identik");

const version = `${html.length}-${createHash("sha256").update(html).digest("hex").slice(0, 12)}`;
const entries = Object.entries(parts)
  .map(([id, raw]) => {
    const gzipB64 = gzipSync(Buffer.from(raw, "utf8"), { level: 9 }).toString("base64");
    console.log(
      `part ${id}: raw ${raw.length} chars, gzip-b64 ${gzipB64.length} chars`,
    );
    return `  ${JSON.stringify(id)}: { raw: ${JSON.stringify(raw)}, gzipB64: ${JSON.stringify(gzipB64)} },`;
  })
  .join("\n");

const out = `/* Paket Astro Ide Bisnis, dipecah untuk muat bertahap (hasil generate
 * scripts/package-parts.mjs di proyek Astro dari paket
 * space/ide-bisnis-astro.html; jangan edit manual).
 * Shell rute inti dirender duluan; part latar (sisa halaman+gambar,
 * chunk PrivateApp, chunk lain) menyusul dan digabung klien ke DATA
 * iframe tanpa reload. Rekonstruksi terverifikasi identik DATA asli
 * saat generate. Tiap part disimpan raw + gzip-base64. */

export const PACKAGE_VERSION = ${JSON.stringify(version)};

export type PackagePartId = "shell" | "data" | "chunks-private" | "chunks-rest";

export const PACKAGE_PARTS: Record<
  PackagePartId,
  { raw: string; gzipB64: string }
> = {
${entries}
};
`;
const outPath = join(
  root,
  "../ts-spaces/ide-bisnis-astro-2/server/src/astro-parts.ts",
);
writeFileSync(outPath, out);
console.log(`package-parts: versi ${version} -> ${outPath} (${out.length} chars)`);
