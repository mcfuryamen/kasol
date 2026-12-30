import { defineMiddleware } from 'astro:middleware';
import { segarkanKonten } from './data/portfolio';

/**
 * CORS terbatas untuk /api/*: form Company di Ruang lokal Amin
 * (host *.metaaivm.com) mengirim ke https://www.kasirsolo.com
 * lewat helper alamatApi (logic/alamat-api.ts), jadi origin
 * Ruang + domain sendiri di-reflect. Origin lain tidak dapat
 * header CORS sama sekali. Tanpa Allow-Credentials: tidak ada
 * cookie yang ikut, token (kalau ada) lewat header Authorization.
 */
const ORIGIN_TETAP = new Set([
  'https://www.kasirsolo.com',
  'https://kasirsolo.com',
]);

function originDiizinkan(origin: string | null): string | null {
  if (!origin) return null;
  if (ORIGIN_TETAP.has(origin)) return origin;
  try {
    const u = new URL(origin);
    if (u.protocol === 'https:' && u.hostname.endsWith('.metaaivm.com')) return origin;
  } catch { /* origin tidak valid */ }
  return null;
}

function headerCors(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

/**
 * Semua halaman Company dinamis ISR ~3600 detik (astro.config:
 * adapter Vercel isr.expiration=3600). Sebelum render regenerasi,
 * site_content + settings disegarkan dari Supabase supaya konten
 * Control — termasuk settings.owner_photo (foto hero/founder)
 * dan site_content.about.founder.portrait — tayang tanpa deploy.
 * API checkout/ongkir punya jalur data servernya sendiri.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const api = pathname.startsWith('/api/');
  const origin = api ? originDiizinkan(context.request.headers.get('origin')) : null;
  if (api && context.request.method === 'OPTIONS') {
    // Preflight dijawab di sini; endpoint tidak diubah perilakunya.
    return new Response(null, {
      status: 204,
      headers: origin ? headerCors(origin) : { Vary: 'Origin' },
    });
  }
  // manifest.json/sitemap.xml/rss.xml/llms.txt tidak memicu
  // bundle konten: artikelnya dibaca segar endpoint itu sendiri
  // (artikel-live), sisanya nilai terakhir/snapshot. Hemat egress.
  const halaman =
    context.request.method === 'GET' &&
    !api &&
    !/\.(?:css|js|mjs|json|xml|png|jpe?g|webp|svg|ico|woff2?|txt)$/i.test(pathname);
  if (halaman) await segarkanKonten(pathname);
  const response = await next();
  if (origin) {
    for (const [k, v] of Object.entries(headerCors(origin))) {
      response.headers.set(k, v);
    }
  }
  if (
    halaman &&
    response.status === 200 &&
    !response.headers.has('Cache-Control')
  ) {
    // Tanpa stale-while-revalidate panjang: HTML basi sesudah
    // deploy tidak disajikan ber-menit-menit (25 Des 2026).
    response.headers.set(
      'Cache-Control',
      'public, max-age=0, must-revalidate, s-maxage=3600',
    );
  }
  return response;
});
