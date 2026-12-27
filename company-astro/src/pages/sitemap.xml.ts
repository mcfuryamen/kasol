import type { APIRoute } from 'astro';
import { projects, cities, cityInfo, katalogProduk, hardware, artikel as artikelBuild } from '../data/portfolio';
import { daftarProdukToko, pathHardware } from '../data/toko-hardware';
import { ambilArtikelSegar, CACHE_ARTIKEL } from '../data/artikel-live';

// Sitemap dinamis (ISR 300 detik): URL artikel baru masuk
// sitemap tanpa deploy.
export const prerender = false;
import { PATH_ARTIKEL, pathArtikel } from '../logic/artikel';
import { PENULIS } from '../data/penulis';
import { pathPenulis } from '../logic/penulis';
import { pathKategoriArtikel, pathTagArtikel, semuaKategori, semuaTag } from '../logic/kategori-artikel';
import { pathProduk } from '../logic/inovasi';
import { PATH_COMPANY_PROFILE } from '../logic/layanan-webapp';
import { PATH_OPTIMASI_SEO, PATH_GOOGLE_BISNIS } from '../logic/layanan-jasa-digital';
import { PATH_LEGAL, HALAMAN_LEGAL, pathLegal } from '../data/legal';

export const GET: APIRoute = async ({ site }) => {
  const artikel = (await ambilArtikelSegar())?.artikel ?? artikelBuild;
  const base = site ?? 'https://www.kasirsolo.com';
  const urls = [
    { path: '/', priority: '1.0', freq: 'weekly' },
    { path: '/about', priority: '0.8', freq: 'monthly' },
    { path: '/rekrutmen', priority: '0.7', freq: 'monthly' },
    { path: '/hardware', priority: '0.9', freq: 'weekly' },
    ...daftarProdukToko(hardware as any[]).map((p) => ({ path: pathHardware(p), priority: '0.8', freq: 'weekly' as const })),
    { path: '/download', priority: '0.8', freq: 'monthly' },
    { path: '/portfolio', priority: '0.9', freq: 'weekly' },
    { path: '/jangkauan', priority: '0.9', freq: 'weekly' },
    { path: PATH_ARTIKEL, priority: '0.8', freq: 'weekly' },
    ...artikel.map((a) => ({ path: pathArtikel(a), priority: '0.7', freq: 'monthly' as const, lastmod: a.dateModified || a.date })),
    ...PENULIS.map((p) => ({ path: pathPenulis(p), priority: '0.6', freq: 'monthly' as const })),
    ...semuaKategori(artikel).map((k) => ({ path: pathKategoriArtikel(k), priority: '0.6', freq: 'weekly' as const })),
    ...semuaTag(artikel).map((t) => ({ path: pathTagArtikel(t), priority: '0.5', freq: 'monthly' as const })),
    { path: PATH_COMPANY_PROFILE, priority: '0.9', freq: 'weekly' },
    { path: PATH_OPTIMASI_SEO, priority: '0.9', freq: 'weekly' },
    { path: PATH_GOOGLE_BISNIS, priority: '0.9', freq: 'weekly' },
    { path: PATH_LEGAL, priority: '0.6', freq: 'monthly' },
    ...HALAMAN_LEGAL.map((h) => ({ path: pathLegal(h.slug), priority: '0.6', freq: 'monthly' as const })),
    // Kota indexable:false (ditahan di Control) tidak masuk sitemap.
    ...cities
      .filter((c) => cityInfo[c.slug]?.indexable !== false)
      .map((c) => ({ path: `/kota/${c.slug}`, priority: '0.8', freq: 'monthly' as const })),
    ...projects.map((p) => ({ path: `/portfolio/${p.slug}`, priority: '0.7', freq: 'monthly' as const })),
    ...katalogProduk.map((p) => ({ path: pathProduk(p), priority: '0.9', freq: 'weekly' as const })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
    .map(
      (u) => `  <url>
    <loc>${new URL(u.path, base)}</loc>
${'lastmod' in u && u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : ''}    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n')}
</urlset>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': CACHE_ARTIKEL },
  });
};
