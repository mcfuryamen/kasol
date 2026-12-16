import { createClient } from "@supabase/supabase-js";

/* Konfigurasi Supabase Control (proyek mcfury, sama dengan katalog /
   pesanan / promo / progress Ide Bisnis) untuk migrasi Astro.

   Nilai dibaca dari environment deployment saat build. Astro hanya
   mengekspos variabel berawalan PUBLIC_ ke browser:
   - PUBLIC_SUPABASE_URL
   - PUBLIC_SUPABASE_ANON_KEY
   (Di sumber React/Vite namanya VITE_SUPABASE_URL /
   VITE_SUPABASE_ANON_KEY; isinya pasangan nilai yang sama.)

   Tidak ada nilai cadangan hardcode dan tidak ada secret di kode:
   anon key adalah kunci publik RLS; service-role key tidak pernah
   ada di website ini. Penulisan pesanan, bukti bayar, penebusan
   promo, progress, dan worksheet dilakukan Edge Function
   ide-bisnis-orders / ide-bisnis-learning di Supabase Control dengan
   kredensial servernya sendiri, diverifikasi dari JWT sesi Akun
   Kasol pengguna. Bila env belum diisi, aplikasi tetap tampil dan
   katalog/pembayaran dilaporkan belum tersambung (tidak dikarang):
   cek `supabaseConfigured` / tampilkan `SUPABASE_CONFIG_ERROR`. */

const env: Record<string, string | undefined> =
  (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const SUPABASE_URL = (env.PUBLIC_SUPABASE_URL ?? "")
  .trim()
  .replace(/\/+$/, "");
export const SUPABASE_ANON_KEY = (env.PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const SUPABASE_CONFIG_ERROR =
  "Layanan akun belum tersambung di alamat ini. Katalog harga, login, dan pesanan belum bisa dibaca.";

/* Sesi Akun Kasol hidup di browser (Supabase Auth, localStorage
   supabase-js, auto-refresh). storageKey sama persis dengan web
   sumber ("idebisnis-kasol-auth") supaya sesi yang sudah masuk
   tetap terbaca sesudah migrasi di origin yang sama. JWT-nya
   dipakai sebagai Authorization Bearer ke Edge Functions; tidak
   ada sesi/token perangkat buatan website dan tidak ada database
   lokal untuk progress/worksheet.
   Catatan SSR Astro: modul ini aman diimpor saat build/SSR (client
   dibuat dengan URL placeholder bila env kosong), tetapi sesi
   hanya ada di browser — jangan panggil auth API-nya di server
   untuk membaca data pengguna. */
export const supabase = createClient(
  SUPABASE_URL || "https://belum-dikonfigurasi.supabase.co",
  SUPABASE_ANON_KEY || "belum-dikonfigurasi",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: "idebisnis-kasol-auth",
    },
  },
);
