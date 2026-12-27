import type { APIRoute } from 'astro';
import { artikel as artikelBuild, site, logoVarian } from '../data/portfolio';
import { ambilArtikelSegar, CACHE_ARTIKEL } from '../data/artikel-live';
import { pathArtikel } from '../logic/artikel';

// RSS 2.0 dinamis (ISR 300 detik, pola sitemap.xml.ts): artikel
// baru tayang di Control masuk feed tanpa deploy. Sumber sama
// persis daftar artikel: site_content.artikel segar dari
// Supabase, cadangan snapshot build bila Supabase gagal dibaca.
// Urutan terbaru dulu (normalisasiArtikel sudah mengurutkan).
export const prerender = false;

/** Escape teks/atribut XML — judul & excerpt dari database. */
const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** Tanggal ISO (YYYY-MM-DD) -> RFC 822 GMT; kosong bila tak valid. */
const rfc822 = (iso: string) => {
  if (!/^\d{4}-\d{2}-\d{2}/.test(iso)) return '';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? '' : d.toUTCString();
};

/** Tipe gambar enclosure dari ekstensi URL cover. */
const tipeGambar = (url: string) => {
  const ext = url.split(/[?#]/)[0].split('.').pop()?.toLowerCase();
  return ext === 'png'
    ? 'image/png'
    : ext === 'webp'
      ? 'image/webp'
      : ext === 'gif'
        ? 'image/gif'
        : ext === 'svg'
          ? 'image/svg+xml'
          : 'image/jpeg';
};

export const GET: APIRoute = async ({ site: situs }) => {
  const segar = await ambilArtikelSegar();
  const artikel = segar?.artikel ?? artikelBuild;
  const ed = segar?.artikelEditorial;
  const base = situs ?? 'https://www.kasirsolo.com';
  const urlArtikel = new URL('/artikel', base).toString();
  const judulKanal = `Artikel & Wawasan ${site.legalName}`;
  const descKanal =
    ed?.heroSub ||
    'Panduan praktis soal mesin kasir, aplikasi usaha, dan cara bikin usaha makin rapi — ditulis dari pengalaman lapangan, bukan teori.';
  const logo = logoVarian(512);
  const terakhir = artikel
    .map((a) => a.dateModified || a.date)
    .filter(Boolean)
    .sort()
    .pop();

  const item = artikel
    .map((a) => {
      const link = new URL(pathArtikel(a), base).toString();
      const tanggal = rfc822(a.date);
      const cover = a.imageBesar || a.image;
      return `    <item>
      <title>${esc(a.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
${a.excerpt ? `      <description>${esc(a.excerpt)}</description>\n` : ''}${a.author ? `      <dc:creator>${esc(a.author)}</dc:creator>\n` : ''}${a.category ? `      <category>${esc(a.category)}</category>\n` : ''}${tanggal ? `      <pubDate>${tanggal}</pubDate>\n` : ''}${cover ? `      <enclosure url="${esc(cover)}" type="${tipeGambar(cover)}" length="0" />\n      <media:content url="${esc(cover)}" medium="image" type="${tipeGambar(cover)}" />\n` : ''}    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${esc(judulKanal)}</title>
    <link>${esc(urlArtikel)}</link>
    <description>${esc(descKanal)}</description>
    <language>id</language>
    <atom:link href="${esc(new URL('/rss.xml', base).toString())}" rel="self" type="application/rss+xml" />
${terakhir && rfc822(terakhir) ? `    <lastBuildDate>${rfc822(terakhir)}</lastBuildDate>\n` : ''}${logo ? `    <image>\n      <url>${esc(logo)}</url>\n      <title>${esc(judulKanal)}</title>\n      <link>${esc(urlArtikel)}</link>\n    </image>\n` : ''}${item}
  </channel>
</rss>`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': CACHE_ARTIKEL,
    },
  });
};
