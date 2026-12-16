/* Helper SEO murni (lapisan lib, audit SEO 2026-12-16).
   Data tetap dari Supabase (katalog live snapshot): helper ini hanya
   membentuk title/description/URL gambar dari field yang sudah ada,
   tidak mengarang harga/status/isi. */

export const SITE_ORIGIN = "https://idebisnis.kasirsolo.com";

/* Potong deskripsi meta di batas kata (maks 160) supaya tidak
   kepotong tengah kata di hasil pencarian. */
export function trimDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  /* Utamakan batas kalimat utuh tanpa ellipsis. */
  const lastSentence = cut.lastIndexOf(". ");
  if (lastSentence > 100) return cut.slice(0, lastSentence + 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[,;:—-]+$/, "") + "…";
}

/* Transformasi Cloudinary: format+kompresi otomatis dan lebar
   sesuai kebutuhan tampil. URL bukan Cloudinary dikembalikan apa
   adanya. Nama file SEO + alt dari Supabase tidak diubah. */
export function cloudinaryImage(
  url: string | null | undefined,
  width: number,
  crop: "limit" | "fill" = "limit",
  height?: number,
): string | undefined {
  if (!url) return undefined;
  const marker = "/image/upload/";
  const at = url.indexOf(marker);
  if (!url.includes("res.cloudinary.com") || at < 0) return url;
  const rest = url.slice(at + marker.length);
  /* Sudah ada transformasi (segmen pertama bukan versi vNNN/folder):
     jangan tumpuk. */
  const first = rest.split("/")[0] ?? "";
  if (/^(f_|q_|w_|h_|c_)/.test(first)) return url;
  const size =
    crop === "fill" && height
      ? `c_fill,g_auto,w_${width},h_${height}`
      : `c_limit,w_${width}`;
  return `${url.slice(0, at + marker.length)}f_auto,q_auto,${size}/${rest}`;
}

export function cloudinarySrcset(
  url: string | null | undefined,
  widths: number[],
): string | undefined {
  if (!url || !url.includes("res.cloudinary.com")) return undefined;
  return widths
    .map((w) => `${cloudinaryImage(url, w)} ${w}w`)
    .join(", ");
}

/* Gambar OG/Twitter standar 1200x630 dari foto blueprint Supabase. */
export const ogImageUrl = (url: string | null | undefined) =>
  cloudinaryImage(url, 1200, "fill", 630);

interface SeoEntry {
  name: string;
  category: string;
  modalLabel: string | null;
  chapterCount: number | null;
  documentCount: number | null;
  chapters: unknown[];
  templates: unknown[];
  seo: {
    title?: string;
    description?: string;
    keywords?: string[];
  } | null;
}

/* Title blueprint: pakai seo.title Supabase bila ada (suffix brand
   dilepas bila kepanjangan, brand tampil dari nama situs), selain
   itu bentuk dari nama + konteks modal/HPP/SOP. Target <=65. */
export function blueprintSeoTitle(e: SeoEntry): string {
  const fromCms = e.seo?.title?.trim();
  if (fromCms) {
    if (fromCms.length <= 65) return fromCms;
    const noBrand = fromCms.replace(/\s*[|—-]\s*Ide Bisnis( by)? KasirSolo\s*$/, "");
    if (noBrand.length <= 65) return noBrand;
    return trimDescription(noBrand, 65).replace(/…$/, "");
  }
  for (const suffix of [" — Modal, HPP & SOP", " — Blueprint Ide Bisnis", " — Blueprint"]) {
    if ((e.name + suffix).length <= 65) return e.name + suffix;
  }
  return trimDescription(e.name, 65).replace(/…$/, "");
}

/* Description blueprint: seo.description Supabase bila ada, selain
   itu rakit dari field katalog Supabase (modal, bab, dokumen SOP)
   — unik per blueprint, <=160, bukan potongan 300 karakter materi. */
export function blueprintSeoDescription(e: SeoEntry): string {
  const fromCms = e.seo?.description?.trim();
  if (fromCms) return trimDescription(fromCms);
  const chapters = e.chapterCount ?? e.chapters.length;
  const docs = e.documentCount ?? e.templates.length;
  const modal = e.modalLabel ? ` modal ${e.modalLabel}` : "";
  const isi = docs > 0 ? `${chapters} bab + ${docs} dokumen SOP` : `${chapters} bab materi`;
  return trimDescription(
    `Blueprint usaha ${e.name}${modal}: riset, HPP & BEP, SOP, checklist eksekusi. ${isi}. Bab 1–2 gratis.`,
  );
}

export function blueprintKeywords(e: SeoEntry): string | undefined {
  const kw = e.seo?.keywords?.filter(Boolean);
  if (kw && kw.length > 0) return kw.join(", ");
  return `ide bisnis ${e.name.toLowerCase()}, blueprint usaha ${e.category.toLowerCase()}, modal usaha, HPP, SOP`;
}
