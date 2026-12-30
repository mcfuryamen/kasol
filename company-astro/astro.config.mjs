import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// Company — situs publik PT Mesin Kasir Solo (Astro, port 13131).
// Pola env sama dengan Mitra: URL + anon/publishable key diambil dari nama
// env mana pun yang tersedia lalu diekspos ke bundle lewat define.
// Secret/service-role/JWT TIDAK PERNAH diambil di sini.
const env = process.env;
const supabaseUrl = env.PUBLIC_SUPABASE_URL || env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnon = env.PUBLIC_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

export default defineConfig({
  site: 'https://www.kasirsolo.com',
  // Semua halaman Company dinamis: prerender=false -> on-demand
  // ISR Vercel, regenerasi maks tiap 3600 detik (1 jam, dilonggarkan 2026-12-31 hemat ISR Writes; sebelumnya 300 detik). Middleware
  // menyegarkan site_content/settings dari Supabase sebelum
  // render, jadi konten Control (artikel, foto owner/founder,
  // katalog, kota, proyek) tayang tanpa deploy. exposeErrBody:
  // badan 404 slug tidak ada tampil apa adanya.
  output: 'static',
  adapter: vercel({ isr: { expiration: 3600, exposeErrBody: true, exclude: [/^\/api\//] } }),
  server: { port: 13131 },
  redirects: {
    '/akun': 'https://mitra.kasirsolo.com/akun',
    '/daftar': 'https://mitra.kasirsolo.com/akun',
    '/login': 'https://mitra.kasirsolo.com/akun',
    // Visi & Misi menyatu halaman Profil; alamat lama ke seksinya.
    '/visi-misi': '/about#visi-misi',
  },
  build: { inlineStylesheets: 'never' },
  vite: {
    // CORS dev bawaan Vite dicegat sebelum middleware: matikan supaya
    // preflight /api/* dijawab middleware (CORS terbatas) sama seperti
    // produksi. Hanya berpengaruh di dev lokal.
    server: { cors: false },
    build: { assetsInlineLimit: 0 },
    define: {
      __MKS_SUPABASE_URL__: JSON.stringify(supabaseUrl),
      __MKS_SUPABASE_ANON_KEY__: JSON.stringify(supabaseAnon),
    },
  },
});
