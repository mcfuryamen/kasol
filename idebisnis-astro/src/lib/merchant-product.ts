/* Satu sumber pemetaan blueprint -> produk Google Merchant,
   dipakai feed XML dan merchant-sync API supaya judul,
   deskripsi, dan varian paket tidak drift (audit
   misrepresentation 2026-12-22).
   Harga = paket BERBAYAR termurah yang ditawarkan, dan
   label paket itu WAJIB tampil di judul+deskripsi: 10
   blueprint paket Saja-nya gratis, harga feed-nya harga
   +SOP — tanpa label varian, reviewer membaca harga feed
   bertabrakan dengan label Gratis di halaman. */
import { resolvePackage, type PackageKey } from "./package";
import type { LiveEntry } from "../data/catalog-live";

const PACKAGE_KEYS: PackageKey[] = [
  "blueprint",
  "blueprint_template",
  "blueprint_app_template",
];

export interface MerchantProduct {
  price: number;
  packageKey: PackageKey;
  packageLabel: string;
  title: string;
  description: string;
}

/** Buang awalan berulang dari nama katalog (judul dobel). */
const cleanName = (name: string): string =>
  name
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(panduan digital( blueprint bisnis)?|blueprint bisnis|panduan bisnis)\s*[:\-–]?\s*/i, "")
    .replace(/^(panduan digital( blueprint bisnis)?|blueprint bisnis)\s*[:\-–]?\s*/i, "");

/** Potong di batas kata, bukan tengah kata. */
const cap = (s: string, max: number): string =>
  s.length <= max ? s : s.slice(0, s.lastIndexOf(" ", max)).trim();

/** Kalimat isi yang aman: tanpa narasi bab, tanpa angka klaim. */
const safeSentences = (text: string | null | undefined): string => {
  if (!text) return "";
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter(
      (s) =>
        !/^bab ini/i.test(s) &&
        !/bab ini/i.test(s) &&
        !/\bRp\s?\d/.test(s) &&
        !/\b(margin|bep|balik modal|omzet|profit|untung)\b[^.]*\d/i.test(s) &&
        !/\b(pasti|dijamin|garansi)\b/i.test(s),
    )
    .slice(0, 2)
    .join(" ")
    .trim();
  return cap(sentences, 320);
};

export function merchantProduct(e: LiveEntry): MerchantProduct | null {
  let best: { price: number; key: PackageKey; label: string } | null = null;
  for (const key of PACKAGE_KEYS) {
    const r = resolvePackage(e, key);
    if (!r.available || !r.sourceKey) continue;
    const slot = e.packages[r.sourceKey];
    const price = slot?.price;
    if (typeof price !== "number" || price <= 0) continue;
    if (!best || price < best.price) {
      best = { price, key, label: slot.label?.trim() || key };
    }
  }
  if (!best) return null;

  const name = cleanName(e.name);
  const title = cap(`Panduan Digital ${name} — ${best.label}`, 150);
  const isi = safeSentences(e.seo?.description || e.description);
  const bab = e.chapterCount ? `${e.chapterCount} bab materi` : "materi bab";
  const sop =
    best.key === "blueprint"
      ? "Dokumen SOP lengkap tidak termasuk paket ini."
      : e.documentCount
        ? `Termasuk ${e.documentCount} dokumen SOP/template.`
        : "Termasuk dokumen SOP/template.";
  const description = cap(
    `Produk digital dari PT Mesin Kasir Solo: panduan bisnis online ` +
      `yang dibaca di web Ide Bisnis, bukan barang fisik dan tidak ada ` +
      `pengiriman barang. Paket yang dijual pada listing ini: ` +
      `${best.label} (${bab}). ${sop} ` +
      (isi ? `${isi} ` : "") +
      `Preview Bab 1–2 bisa dibaca gratis di halaman produk sebelum ` +
      `membeli. Akses materi penuh dibuka sesudah pembayaran ` +
      `terverifikasi admin. Angka modal, margin, dan balik modal di ` +
      `materi adalah estimasi contoh, bukan janji penghasilan.`,
    5000,
  );
  return {
    price: best.price,
    packageKey: best.key,
    packageLabel: best.label,
    title,
    description,
  };
}
