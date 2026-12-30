export const prerender = false;
import type { APIRoute } from 'astro';
import { logoVarian } from '../data/portfolio';

// Manifest PWA: ikon dari logo Kasol database (settings.biz_logo
// Cloudinary) supaya ganti logo di Control ikut ke ikon aplikasi
// tanpa deploy (ISR 300 detik). Maskable tetap file lokal turunan logo yang sama
// (butuh padding zona aman + latar). Logo kosong: ikon lokal.
export const GET: APIRoute = () => {
  const manifest = {
    name: 'KASIRSOLO — Portofolio',
    short_name: 'KASIRSOLO',
    description: 'Portofolio PT Mesin Kasir Solo — aplikasi kasir, mesin, dan portal R&D.',
    start_url: '/',
    display: 'standalone',
    background_color: '#050505',
    theme_color: '#FF5F1F',
    lang: 'id',
    icons: [
      { src: logoVarian(192) || '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: logoVarian(512) || '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: logoVarian(192) || '/icon-192-maskable.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: logoVarian(512) || '/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=300' },
  });
};
