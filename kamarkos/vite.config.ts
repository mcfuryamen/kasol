import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// Port KamarKos 8090 (registry CONTEXT.md: urutan app klien sesudah 8089).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 8090, strictPort: true, proxy: { "/api": "http://127.0.0.1:8091" } },
  build: {
    outDir: "dist",
    sourcemap: false,
    rollupOptions: {
      output: {
        // Code-split wajar (QA-33): vendor React terpisah dari kode
        // aplikasi supaya cache vendor awet antar rilis dan chunk
        // utama tidak memuat semuanya. Seed contoh tetap terbundel
        // sebagai fallback mode contoh yang disengaja (api.ts) —
        // bukan dibuang di sini. Kemasan Ruang mengemas dist apa
        // adanya; chunk vendor ikut sebagai berkas terpisah yang
        // dimuat index.html, jadi verifikasi Ruang tetap wajib
        // sesudah build ini (koordinator yang mengemas ulang).
        manualChunks(id) {
          // Bentuk fungsi supaya subpath react-dom/client dan
          // scheduler ikut vendor, bukan tertinggal di chunk utama.
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) {
            return "vendor-react";
          }
          return undefined;
        },
      },
    },
  },
});
