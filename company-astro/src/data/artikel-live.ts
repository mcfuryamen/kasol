/**
 * artikel-live.ts — pembaca artikel SEGAR saat request (runtime).
 *
 * Artikel BUKAN statis: daftar, detail, dan sitemap dirender
 * on-demand (ISR Vercel 30 detik, lihat astro.config.mjs) dan
 * membaca site_content.artikel langsung dari Supabase produksi
 * setiap regenerasi. Artikel baru terbit / artikel diupdate di
 * Control tampil tanpa deploy ulang (maksimal menunggu jendela
 * ISR 30 detik + satu request regenerasi).
 *
 * Aturan normalisasi persis loader build (normalisasiArtikel di
 * data/portfolio.ts): draft tidak tayang, blok v1, dual bahasa.
 * Supabase gagal dibaca: null — pemanggil jatuh ke data build
 * terakhir (halaman tidak kosong), bukan artikel karangan.
 */
import {
  normalisasiArtikel,
  type Artikel,
  type ArtikelEditorial,
} from './portfolio';

declare const __MKS_SUPABASE_URL__: string;
declare const __MKS_SUPABASE_ANON_KEY__: string;

const envRuntime = (nama: string): string =>
  (typeof process !== 'undefined' ? process.env?.[nama] : '') || '';

const url = (
  (typeof __MKS_SUPABASE_URL__ === 'undefined' ? '' : __MKS_SUPABASE_URL__) ||
  (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) ||
  envRuntime('PUBLIC_SUPABASE_URL') ||
  envRuntime('SUPABASE_URL') ||
  envRuntime('NEXT_PUBLIC_SUPABASE_URL') ||
  ''
).replace(/\/$/, '');
const anon =
  (typeof __MKS_SUPABASE_ANON_KEY__ === 'undefined'
    ? ''
    : __MKS_SUPABASE_ANON_KEY__) ||
  (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  envRuntime('PUBLIC_SUPABASE_ANON_KEY') ||
  envRuntime('SUPABASE_ANON_KEY') ||
  envRuntime('SUPABASE_PUBLISHABLE_KEY') ||
  envRuntime('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ||
  '';

export interface ArtikelSegar {
  artikel: Artikel[];
  artikelEditorial: ArtikelEditorial;
}

let prosesArtikel: Promise<ArtikelSegar | null> | null = null;
let artikelTerakhir: ArtikelSegar | null = null;

/**
 * Baca site_content.artikel segar dari Supabase; ini satu-satunya
 * tarikan artikel (bundle middleware tidak lagi menariknya, jadi
 * tidak ada duplikat). Regenerasi bersamaan berbagi satu tarikan.
 * Gagal: hasil segar terakhir, lalu null (cadangan snapshot
 * pemanggil) — halaman tidak kosong.
 */
export function ambilArtikelSegar(): Promise<ArtikelSegar | null> {
  if (prosesArtikel) return prosesArtikel;
  prosesArtikel = ambilArtikelSegarSekali().finally(() => {
    prosesArtikel = null;
  });
  return prosesArtikel;
}

async function ambilArtikelSegarSekali(): Promise<ArtikelSegar | null> {
  if (!url || !anon) return artikelTerakhir;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(
      `${url}/rest/v1/site_content?select=value&key=eq.artikel`,
      {
        headers: { apikey: anon, Authorization: `Bearer ${anon}` },
        signal: ctrl.signal,
        cache: 'no-store',
      },
    );
    clearTimeout(t);
    if (!res.ok) {
      console.warn(`[company] artikel segar HTTP ${res.status}`);
      return artikelTerakhir;
    }
    const rows = await res.json();
    const nilai = Array.isArray(rows) ? rows[0]?.value : null;
    if (nilai == null) return artikelTerakhir;
    const { artikel, artikelEditorial } = normalisasiArtikel(nilai);
    artikelTerakhir = { artikel, artikelEditorial };
    return artikelTerakhir;
  } catch (e: any) {
    console.warn('[company] artikel segar gagal —', e?.message || e);
    return artikelTerakhir;
  }
}

/**
 * Header cache halaman artikel: browser selalu revalidasi,
 * CDN/ISR 30 detik TANPA stale-while-revalidate panjang — HTML
 * basi sesudah deploy (menunjuk chunk JS hash lama / kode scroll
 * lama) tidak boleh disajikan ber-menit-menit ke pembaca yang
 * baru hard refresh (kejadian 25 Des 2026).
 */
export const CACHE_ARTIKEL =
  'public, max-age=0, must-revalidate, s-maxage=30';
