import type { APIRoute } from "astro";
import snapshot from "../data/catalog-live.json";
import { cloudinaryImage } from "../lib/seo";
import {
  CACHE_KATALOG,
  CACHE_SNAPSHOT,
  ambilKatalogSegar,
  entriSnapshot,
} from "../data/catalog-server";

/* Sitemap halaman publik saja (audit SEO 2026-12-16), dinamis
   ISR ±300 detik dari Supabase (2026-12-17): slug blueprint
   baru yang tayang masuk sitemap tanpa deploy, draft/
   non-visible/non-active tidak masuk.
   - Halaman privat (saya/masuk/belajar/template/checkout)
     tidak masuk — noindex meta + X-Robots-Tag yang menjaga,
     robots.txt tidak memblokir crawl-nya supaya noindex
     terbaca mesin pencari.
   - <lastmod> tanggal data katalog segar diambil (atau
     fetchedAt snapshot build bila Supabase tidak terjangkau),
     bukan tanggal karangan.
   - Image sitemap: foto blueprint Cloudinary + judulnya. */
export const prerender = false;

const SITE = "https://idebisnis.kasirsolo.com";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

interface UrlEntry {
  path: string;
  priority: string;
  changefreq: string;
  image?: { loc: string; title: string };
}

export const GET: APIRoute = async () => {
  const segar = await ambilKatalogSegar();
  const katalog = segar ?? entriSnapshot();
  const { entries } = katalog;
  const lastmod = (segar?.fetchedAt || snapshot.fetchedAt || "").slice(0, 10);
  const paths: UrlEntry[] = [
    { path: "/", priority: "1.0", changefreq: "weekly" },
    { path: "/katalog/", priority: "0.9", changefreq: "weekly" },
    ...entries.map((e) => ({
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
    { path: "/faq/", priority: "0.6", changefreq: "monthly" },
    { path: "/syarat/", priority: "0.3", changefreq: "yearly" },
    { path: "/refund/", priority: "0.3", changefreq: "yearly" },
    { path: "/privasi/", priority: "0.3", changefreq: "yearly" },
  ];
  const urls = paths
    .map(({ path, priority, changefreq, image }) => {
      const img = image
        ? `\n    <image:image>\n      <image:loc>${esc(image.loc)}</image:loc>\n      <image:title>${esc(image.title)}</image:title>\n    </image:image>`
        : "";
      const mod = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
      return `  <url>\n    <loc>${SITE}${path}</loc>${mod}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>${img}\n  </url>`;
    })
    .join("\n");
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": katalog.snapshot ? CACHE_SNAPSHOT : CACHE_KATALOG,
    },
  });
};
