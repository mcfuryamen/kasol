import type { APIRoute } from "astro";
import snapshot from "../data/catalog-live.json";
import { LIVE_ENTRIES } from "../data/catalog-live";
import { cloudinaryImage } from "../lib/seo";

/* Sitemap halaman publik saja (audit SEO 2026-12-16).
   - Slug + foto blueprint dari katalog Supabase snapshot build
     (site_content.ide_bisnis_catalog, tayang saja); halaman privat
     (saya/masuk/belajar/template/checkout) tidak masuk — noindex
     meta + X-Robots-Tag yang menjaga, robots.txt tidak memblokir
     crawl-nya supaya noindex terbaca mesin pencari.
   - <lastmod> dari fetchedAt snapshot katalog (tanggal data
     Supabase diambil saat build), bukan tanggal karangan.
   - Image sitemap: foto blueprint Cloudinary + judulnya. */
const SITE = "https://idebisnis.kasirsolo.com";
const lastmod = (snapshot.fetchedAt ?? "").slice(0, 10);

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

interface UrlEntry {
  path: string;
  priority: string;
  changefreq: string;
  image?: { loc: string; title: string };
}

const PATHS: UrlEntry[] = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/katalog/", priority: "0.9", changefreq: "weekly" },
  ...LIVE_ENTRIES.map((e) => ({
    path: `/blueprint/${e.slug}/`,
    priority: "0.8",
    changefreq: "weekly",
    image: e.imageUrl
      ? {
          loc: cloudinaryImage(e.imageUrl, 1200) ?? e.imageUrl,
          title: e.imageAlt ?? e.name,
        }
      : undefined,
  })),
  { path: "/kalkulator/", priority: "0.7", changefreq: "monthly" },
  { path: "/faq/", priority: "0.6", changefreq: "monthly" },
  { path: "/syarat/", priority: "0.3", changefreq: "yearly" },
  { path: "/refund/", priority: "0.3", changefreq: "yearly" },
  { path: "/privasi/", priority: "0.3", changefreq: "yearly" },
];

export const GET: APIRoute = () => {
  const urls = PATHS.map(({ path, priority, changefreq, image }) => {
    const img = image
      ? `\n    <image:image>\n      <image:loc>${esc(image.loc)}</image:loc>\n      <image:title>${esc(image.title)}</image:title>\n    </image:image>`
      : "";
    const mod = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
    return `  <url>\n    <loc>${SITE}${path}</loc>${mod}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>${img}\n  </url>`;
  }).join("\n");
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
