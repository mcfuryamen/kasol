import { createClient } from "@supabase/supabase-js";

/* Konfigurasi Supabase Control (proyek mcfury, sama dengan katalog /
   pesanan / promo / progress Ide Bisnis) untuk aplikasi mandiri
   `idebisnis` di kasol-beta.

   Nilai dibaca dari environment deployment saat build (Vite hanya
   mengekspos variabel berawalan VITE_ ke browser):
   - VITE_SUPABASE_URL
   - VITE_SUPABASE_ANON_KEY
   vite.config.ts juga menerima nama SUPABASE_URL / SUPABASE_ANON_KEY
   yang sama di environment deployment lalu memetakannya ke nama
   VITE_* di atas, jadi env Vercel cukup diisi salah satu pasangan.

   Tidak ada nilai cadangan hardcode dan tidak ada secret di kode:
   anon key adalah kunci publik RLS; service-role key tidak pernah
   ada di website ini. Penulisan pesanan, bukti bayar, penebusan
   promo, progress, dan worksheet dilakukan Edge Function
   ide-bisnis-orders / ide-bisnis-learning di Supabase Control dengan
   kredensial servernya sendiri, diverifikasi dari JWT sesi Akun
   Kasol pengguna. Bila env belum diisi, aplikasi tetap tampil dan
   katalog/pembayaran dilaporkan belum tersambung (tidak dikarang). */

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? "")
  .trim()
  .replace(/\/+$/, "");
export const SUPABASE_ANON_KEY = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? ""
).trim();

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const SUPABASE_CONFIG_ERROR =
  "Konfigurasi Supabase belum diisi di deployment ini (VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY). Katalog, login, dan pesanan belum bisa dibaca.";

/* Sesi Akun Kasol hidup di browser (Supabase Auth, auto-refresh).
   JWT-nya dipakai sebagai Authorization Bearer ke Edge Functions;
   tidak ada sesi/token perangkat buatan website dan tidak ada
   database lokal untuk progress/worksheet.
   Sesi tersimpan (porting perbaikan preview 2026-12-12): nilai
   sesi supabase-js disimpan di DUA tempat — localStorage +
   cookie pihak pertama 30 hari (dipecah per 2.800 huruf karena
   batas ukuran cookie) — dan dibaca dari mana pun yang masih
   ada, lalu ditulis balik ke keduanya (saling menyembuhkan
   bila salah satu penyimpanan dibersihkan browser). Cookie-nya
   bukan HttpOnly (ditulis klien, paparan sama seperti
   localStorage sesi supabase-js pada umumnya). */
const SESSION_COOKIE_PREFIX = "idebisnis_kasol_auth_";
const SESSION_COOKIE_MAX_AGE = 30 * 24 * 60 * 60;
const SESSION_CHUNK = 2800;

function readSessionCookies(): string | null {
  try {
    const parts = new Map<number, string>();
    for (const part of document.cookie.split(";")) {
      const [name, ...rest] = part.trim().split("=");
      if (!name?.startsWith(SESSION_COOKIE_PREFIX)) continue;
      const idx = Number(name.slice(SESSION_COOKIE_PREFIX.length));
      if (Number.isInteger(idx) && idx >= 0) {
        parts.set(idx, decodeURIComponent(rest.join("=")));
      }
    }
    if (parts.size === 0) return null;
    const chunks: string[] = [];
    for (let i = 0; i < parts.size; i += 1) {
      const chunk = parts.get(i);
      if (chunk === undefined) return null;
      chunks.push(chunk);
    }
    return chunks.join("");
  } catch {
    return null;
  }
}

function writeSessionCookies(value: string | null): void {
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    const clear = (idx: number) => {
      document.cookie = `${SESSION_COOKIE_PREFIX}${idx}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    };
    if (!value) {
      for (let i = 0; i < 8; i += 1) clear(i);
      return;
    }
    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += SESSION_CHUNK) {
      chunks.push(value.slice(i, i + SESSION_CHUNK));
    }
    chunks.forEach((chunk, idx) => {
      document.cookie = `${SESSION_COOKIE_PREFIX}${idx}=${encodeURIComponent(chunk)}; Path=/; Max-Age=${SESSION_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
    });
    for (let i = chunks.length; i < 8; i += 1) clear(i);
  } catch {
    /* cookie tidak tersedia di konteks ini */
  }
}

const AUTH_STORAGE_KEY = "idebisnis-kasol-auth";
const dualSessionStorage = {
  getItem(key: string): string | null {
    if (key !== AUTH_STORAGE_KEY) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    }
    let fromStorage: string | null = null;
    try {
      fromStorage = window.localStorage.getItem(key);
    } catch {
      /* localStorage tidak tersedia */
    }
    if (fromStorage) {
      writeSessionCookies(fromStorage);
      return fromStorage;
    }
    const fromCookie = readSessionCookies();
    if (fromCookie) {
      try {
        window.localStorage.setItem(key, fromCookie);
      } catch {
        /* localStorage tidak tersedia; cookie jadi sandaran */
      }
    }
    return fromCookie;
  },
  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* localStorage tidak tersedia; cookie di bawah jadi sandaran */
    }
    if (key === AUTH_STORAGE_KEY) writeSessionCookies(value);
  },
  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* localStorage tidak tersedia */
    }
    if (key === AUTH_STORAGE_KEY) writeSessionCookies(null);
  },
};

export const supabase = createClient(
  SUPABASE_URL || "https://belum-dikonfigurasi.supabase.co",
  SUPABASE_ANON_KEY || "belum-dikonfigurasi",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: AUTH_STORAGE_KEY,
      storage: dualSessionStorage,
    },
  },
);
