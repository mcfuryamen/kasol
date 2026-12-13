import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

/* Aplikasi mandiri Ide Bisnis (port dev 13133, registry CONTEXT.md).
   Env Supabase deployment: nama build-time Vite VITE_SUPABASE_URL +
   VITE_SUPABASE_ANON_KEY; nama SUPABASE_URL + SUPABASE_ANON_KEY yang
   sama di environment deployment juga diterima dan dipetakan ke
   nama VITE_* (anon key publik, bukan secret; service-role tidak
   pernah dibaca di sini). */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL || "";
  const supabaseAnonKey =
    env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || "";
  return {
    plugins: [react(), tailwindcss()],
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(supabaseUrl),
      "import.meta.env.VITE_SUPABASE_ANON_KEY":
        JSON.stringify(supabaseAnonKey),
    },
    server: { host: "127.0.0.1", port: 13133, strictPort: true },
    preview: { host: "127.0.0.1", port: 13133, strictPort: true },
  };
});
