// @ts-check
import react from "@astrojs/react";
import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";

/* Ide Bisnis by KasirSolo — migrasi Astro (SEO) dari aplikasi React.
   Output static murni: halaman publik dirender jadi HTML saat build,
   bagian privat/interaktif hidup sebagai island React (tim D).
   BELUM cutover: config ini tidak men-deploy apa pun; domain produksi
   tetap dilayani aplikasi React sampai pemilik memerintahkan rilis.

   Env: hanya nama PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY yang
   dibaca Astro (prefiks PUBLIC_ = terekspos ke browser, anon key
   memang kunci publik RLS). Pemetaan nama lama Vercel
   SUPABASE_URL / SUPABASE_ANON_KEY SENGAJA belum dipasang di sini —
   dilakukan saat cutover (lihat README, bagian Env). */
export default defineConfig({
  site: "https://idebisnis.kasirsolo.com",
  output: "static",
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
