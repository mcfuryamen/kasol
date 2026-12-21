import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// Port KamarKos 8090 (registry CONTEXT.md: urutan app klien sesudah 8089).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 8090, strictPort: true, proxy: { "/api": "http://127.0.0.1:8091" } },
  build: { outDir: "dist", sourcemap: false },
});
