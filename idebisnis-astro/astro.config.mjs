// @ts-check
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";

/* Ide Bisnis by KasirSolo — Astro (SEO) + island React privat.
   Halaman umum tetap statis (prerender). Katalog/beranda/
   detail blueprint/belajar/template/sitemap TIDAK statis:
   prerender=false -> on-demand ISR Vercel, regenerasi maks
   tiap 300 detik (5 menit, dilonggarkan 2026-12-27 hemat ISR Writes/egress) dari Supabase segar (src/data/catalog-server),
   jadi materi/harga/status/kategori baru yang tayang di
   Control tampil tanpa deploy (keputusan pemilik 2026-12-17:
   "Buat dinamis, materi tayang tanpa deploy"; pola artikel
   Company Kasol hari yang sama).

   Env: hanya nama PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY
   yang dibaca Astro (prefiks PUBLIC_ = terekspos ke browser,
   anon key memang kunci publik RLS). Loader server juga
   menerima nama lama SUPABASE_URL / SUPABASE_ANON_KEY sebagai
   cadangan runtime; service-role key tidak pernah ada di sini. */
export default defineConfig({
  site: "https://idebisnis.kasirsolo.com",
  output: "static",
  adapter: vercel({ isr: { expiration: 300, exclude: [/^\/api\//] } }), // endpoint API (merchant-sync POST) tidak boleh ISR
  // URL bersih konsisten: /katalog/, /blueprint/<slug>/, dst.
  // Semua tautan internal, canonical, dan sitemap memakai garis
  // miring di akhir; jangan campur tanpa garis miring.
  trailingSlash: "always",
  build: {
    // /katalog/index.html -> URL /katalog/ (bukan /katalog.html).
    format: "directory",
  },
  integrations: [react()],
  vite: {
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  },
});
