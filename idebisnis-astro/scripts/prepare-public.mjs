// Pulihkan aset biner public/ dari salinan base64 teks di
// scripts/public-assets/. Jalur push GitHub yang dipakai pemilik
// (snapshot konektor) hanya membawa teks UTF-8, jadi PNG/WebP
// disimpan sebagai .b64 dan didekode persis sebelum build/dev.
// Kalau nanti file biner aslinya sudah tercommit dari PC, script
// ini boleh dihapus beserta folder public-assets dan panggilan
// di package.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assets = [
  "apple-touch-icon.png",
  "blueprint-package-3d.webp",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "logo-kasirsolo.png",
  "mentor-avatar.webp",
  "mitra-bagikan-blueprint.webp",
  "og-default.png",
];
mkdirSync(join(root, "public"), { recursive: true });
for (const name of assets) {
  const b64 = readFileSync(join(root, "scripts/public-assets", name + ".b64"), "utf8");
  writeFileSync(join(root, "public", name), Buffer.from(b64.replace(/\s/g, ""), "base64"));
}
console.log("prepare-public: " + assets.length + " aset biner dipulihkan ke public/");
