import type { APIRoute } from "astro";

/* Sitemap statis halaman publik. Slug blueprint disalin dari data
   sumber React (src/data.ts) — sinkronkan dengan src/data/** (tim B)
   bila katalog blueprint berubah. Halaman privat (saya, masuk,
   belajar, template, checkout) sengaja tidak masuk dan diblokir
   robots.txt. Tanpa <lastmod>: tidak ada tanggal ubah yang jujur
   untuk halaman statis ini, jadi tidak dikarang. */
const SITE = "https://idebisnis.kasirsolo.com";

import { LIVE_ENTRIES } from "../data/catalog-live";
const BLUEPRINT_SLUGS = LIVE_ENTRIES.map((e) => e.slug);

const PATHS: { path: string; priority: string; changefreq: string }[] = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/katalog/", priority: "0.9", changefreq: "weekly" },
  ...BLUEPRINT_SLUGS.map((slug) => ({
    path: `/blueprint/${slug}/`,
    priority: "0.8",
    changefreq: "weekly",
  })),
  { path: "/kalkulator/", priority: "0.7", changefreq: "monthly" },
  { path: "/faq/", priority: "0.6", changefreq: "monthly" },
  { path: "/syarat/", priority: "0.3", changefreq: "yearly" },
  { path: "/refund/", priority: "0.3", changefreq: "yearly" },
  { path: "/privasi/", priority: "0.3", changefreq: "yearly" },
];

export const GET: APIRoute = () => {
  const urls = PATHS.map(
    ({ path, priority, changefreq }) =>
      `  <url>\n    <loc>${SITE}${path}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
  ).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
