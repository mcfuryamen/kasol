/* Logo Kasol dari Supabase (keputusan pemilik 2026-12-17:
   "logonya ambil dari supabase. logo kasol") — sumber kebenaran
   brand yang sama dengan Company Kasol: tabel settings kunci
   biz_logo ({ url, alt }, URL Cloudinary), cadangan biz_info
   (logoUrl/logo). Dibaca anon SELECT seperti katalog; ganti logo
   di Control ikut tampil sesudah build/regenerasi ISR berikutnya
   tanpa edit kode.
 *
 * Supabase gagal/kosong: fallback file lokal utuh
 * /logo-kasirsolo.png (256x256, lingkaran transparan di sudut) —
 * logo tidak pernah tampil sebagai alt text terpotong.
 * Modul server-only: jangan impor dari island/script browser
 * (island login membaca settings yang sama lewat api.getBizLogo). */

export interface LogoKasol {
  url: string;
  alt: string;
  /** true bila url dari Supabase, false bila fallback lokal. */
  dariSupabase: boolean;
}

export const LOGO_KASOL_FALLBACK = "/logo-kasirsolo.png";
export const LOGO_KASOL_ALT = "Logo PT Mesin Kasir Solo";

const envRuntime = (nama: string): string =>
  typeof process !== "undefined" ? (process.env?.[nama] ?? "") : "";

const SUPABASE_URL = (
  (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) ||
  envRuntime("PUBLIC_SUPABASE_URL") ||
  envRuntime("SUPABASE_URL") ||
  ""
)
  .trim()
  .replace(/\/+$/, "");
const SUPABASE_ANON = (
  (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  envRuntime("PUBLIC_SUPABASE_ANON_KEY") ||
  envRuntime("SUPABASE_ANON_KEY") ||
  ""
).trim();

const urlAman = (v: unknown): string | null =>
  typeof v === "string" && /^https:\/\//.test(v.trim()) ? v.trim() : null;
const teks = (v: unknown): string =>
  typeof v === "string" ? v.trim() : "";
const parseValue = (v: unknown): Record<string, unknown> => {
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v) as unknown;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
};

async function ambilLogoKasol(): Promise<LogoKasol> {
  const fallback: LogoKasol = {
    url: LOGO_KASOL_FALLBACK,
    alt: LOGO_KASOL_ALT,
    dariSupabase: false,
  };
  if (!SUPABASE_URL || !SUPABASE_ANON) return fallback;
  try {
    /* Format settings terbaru Control: unik (scope, key), baris Kasol
       scope='global'. Baca scope global dulu; fallback tanpa scope
       hanya pra-migrasi expand (kolom scope belum ada) / kosong. */
    const ambil = async (query: string): Promise<unknown[] | null> => {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/settings?${query}`, {
        headers: {
          apikey: SUPABASE_ANON,
          Authorization: `Bearer ${SUPABASE_ANON}`,
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const rows = (await res.json().catch(() => null)) as unknown;
      return Array.isArray(rows) ? rows : null;
    };
    const scoped = await ambil(
      "scope=eq.global&select=key,value&key=in.(biz_logo,biz_info)",
    );
    const rows =
      scoped && scoped.length > 0
        ? scoped
        : ((await ambil("select=key,value&key=in.(biz_logo,biz_info)")) ??
          scoped);
    if (!rows) return fallback;
    const byKey = new Map<string, Record<string, unknown>>();
    for (const row of rows) {
      const rec = parseValue(row);
      if (typeof rec.key === "string") byKey.set(rec.key, parseValue(rec.value));
    }
    const bizLogo = byKey.get("biz_logo") ?? {};
    const bizInfo = byKey.get("biz_info") ?? {};
    const url =
      urlAman(bizLogo.url) || urlAman(bizInfo.logoUrl) || urlAman(bizInfo.logo);
    if (!url) return fallback;
    return {
      url,
      alt: teks(bizLogo.alt) || LOGO_KASOL_ALT,
      dariSupabase: true,
    };
  } catch {
    return fallback;
  }
}

/* Cache singkat per proses: build statis ratusan halaman cukup
   satu fetch; halaman dinamis ISR membaca ulang maksimal semenit
   sekali supaya ganti logo di Control cepat ikut. */
let cache: { pada: number; janji: Promise<LogoKasol> } | null = null;

export function getLogoKasol(): Promise<LogoKasol> {
  const kini = Date.now();
  if (!cache || kini - cache.pada > 60_000) {
    cache = { pada: kini, janji: ambilLogoKasol() };
  }
  return cache.janji;
}

/** Varian lebar logo Supabase (favicon/apple-touch): transformasi
 *  Cloudinary diganti lebarnya, URL lain dipakai apa adanya.
 *  Fallback lokal: null, pemanggil memakai ikon lokalnya. */
export function logoKasolVarian(
  logo: LogoKasol,
  lebar: number,
): string | null {
  if (!logo.dariSupabase) return null;
  if (/^https:\/\/res\.cloudinary\.com\/khljyz4o\/image\/upload\//.test(logo.url)) {
    return logo.url.replace(
      /\/image\/upload\/(f_auto,q_auto,w_\d+\/)?/,
      `/image/upload/f_auto,q_auto,w_${lebar}/`,
    );
  }
  return logo.url;
}
