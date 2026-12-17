import { defineMiddleware } from 'astro:middleware';
import { segarkanKonten } from './data/portfolio';

/**
 * Semua halaman Company dinamis ISR ~30 detik (astro.config:
 * adapter Vercel isr.expiration=30). Sebelum render regenerasi,
 * site_content + settings disegarkan dari Supabase supaya konten
 * Control — termasuk settings.owner_photo (foto hero/founder)
 * dan site_content.about.founder.portrait — tayang tanpa deploy.
 * API checkout/ongkir punya jalur data servernya sendiri.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const halaman =
    context.request.method === 'GET' &&
    !pathname.startsWith('/api/') &&
    !/\.(?:css|js|mjs|png|jpe?g|webp|svg|ico|woff2?|txt)$/i.test(pathname);
  if (halaman) await segarkanKonten();
  const response = await next();
  if (
    halaman &&
    response.status === 200 &&
    !response.headers.has('Cache-Control')
  ) {
    response.headers.set(
      'Cache-Control',
      'public, s-maxage=30, stale-while-revalidate=300',
    );
  }
  return response;
});
