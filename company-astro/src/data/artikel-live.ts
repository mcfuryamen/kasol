/**
 * artikel-live.ts — pembaca artikel SEGAR saat request (runtime).
 *
 * Artikel BUKAN statis: daftar, detail, dan sitemap dirender
 * on-demand (ISR Vercel 3600 detik, lihat astro.config.mjs) dan
 * membaca site_content.artikel dari Supabase produksi. Artikel
 * baru terbit / diupdate di Control tampil tanpa deploy ulang
 * (maksimal menunggu jendela ISR 3600 detik + satu request
 * regenerasi; keputusan Amin 27 Des 2026 melonggarkan 30→300
 * demi kuota ISR Writes + egress Supabase).
 *
 * Tarikan terpangkas (data/artikel-rpc.ts): daftar hanya field
 * ringan + _kata, detail hanya satu artikel utuh. Hasil di-cache
 * in-memory 120 detik per instance — regenerasi banyak halaman
 * dalam jendela itu berbagi satu tarikan. RPC gagal: jatuh ke
 * blob utuh lama; itu pun gagal: hasil segar terakhir, lalu null
 * (cadangan snapshot pemanggil) — halaman tidak kosong.
 *
 * Aturan normalisasi persis loader build (normalisasiArtikel di
 * data/portfolio.ts): draft tidak tayang, blok v1, dual bahasa.
 */
import {
  normalisasiArtikel,
  type Artikel,
  type ArtikelEditorial,
} from './portfolio';
import {
  ambilNilaiArtikelRingan,
  ambilNilaiArtikelDetail,
} from './artikel-rpc';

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

/** TTL in-memory artikel 120 detik. */
const TTL_MS = 120_000;

let prosesArtikel: Promise<ArtikelSegar | null> | null = null;
let artikelTerakhir: { nilai: ArtikelSegar; sampai: number } | null = null;
const detailTerakhir = new Map<
  string,
  { nilai: ArtikelSegar; sampai: number }
>();
const prosesDetail = new Map<string, Promise<ArtikelSegar | null>>();

/** Blob utuh lama — hanya cadangan bila RPC ringan gagal. */
async function ambilBlobUtuh(): Promise<any | null> {
  if (!url || !anon) return null;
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
      return null;
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows[0]?.value ?? null : null;
  } catch (e: any) {
    console.warn('[company] artikel segar gagal —', e?.message || e);
    return null;
  }
}

const keSegar = (nilai: any): ArtikelSegar | null => {
  if (nilai == null) return null;
  const { artikel, artikelEditorial } = normalisasiArtikel(nilai);
  return { artikel, artikelEditorial };
};

/**
 * Daftar artikel segar (ringan: tanpa blok isi, kata/menit baca
 * tetap persis lewat _kata). Satu-satunya tarikan daftar —
 * bundle middleware tidak menarik artikel, tidak ada duplikat.
 */
export function ambilArtikelSegar(): Promise<ArtikelSegar | null> {
  if (artikelTerakhir && Date.now() < artikelTerakhir.sampai)
    return Promise.resolve(artikelTerakhir.nilai);
  if (prosesArtikel) return prosesArtikel;
  prosesArtikel = (async () => {
    const segar =
      keSegar(await ambilNilaiArtikelRingan()) ??
      keSegar(await ambilBlobUtuh());
    if (segar)
      artikelTerakhir = { nilai: segar, sampai: Date.now() + TTL_MS };
    return segar ?? artikelTerakhir?.nilai ?? null;
  })().finally(() => {
    prosesArtikel = null;
  });
  return prosesArtikel;
}

/**
 * Detail satu artikel: daftar ringan (terkait/sebelah/pilar)
 * dengan artikel slug ini diganti versi utuh berblok. Slug tidak
 * ada di daftar tayang: daftar apa adanya, pemanggil 404 jujur.
 * RPC gagal / detail kosong padahal slug tayang (mis. slug hasil
 * dedupe loader): jatuh ke blob utuh lama.
 */
export function ambilArtikelDetailSegar(
  slug: string,
): Promise<ArtikelSegar | null> {
  const cache = detailTerakhir.get(slug);
  if (cache && Date.now() < cache.sampai) return Promise.resolve(cache.nilai);
  const berjalan = prosesDetail.get(slug);
  if (berjalan) return berjalan;
  const proses = (async () => {
    const nilai = await ambilNilaiArtikelDetail(slug);
    let segar = keSegar(nilai);
    if (segar && nilai?.detail) {
      const utuh = normalisasiArtikel({
        ...nilai,
        items: [nilai.detail],
      }).artikel[0];
      if (utuh)
        segar = {
          ...segar,
          artikel: segar.artikel.map((a) => (a.slug === slug ? utuh : a)),
        };
    }
    if (!segar || (segar.artikel.some((a) => a.slug === slug) &&
        !segar.artikel.find((a) => a.slug === slug)?.blok.length)) {
      // RPC gagal, atau slug tayang tapi badan kosong (detail RPC
      // tidak ketemu): blob utuh memastikan isi tidak hilang.
      segar = keSegar(await ambilBlobUtuh()) ?? segar;
    }
    if (segar)
      detailTerakhir.set(slug, { nilai: segar, sampai: Date.now() + TTL_MS });
    return segar ?? detailTerakhir.get(slug)?.nilai ?? null;
  })().finally(() => {
    prosesDetail.delete(slug);
  });
  prosesDetail.set(slug, proses);
  return proses;
}

/**
 * Header cache halaman artikel: browser selalu revalidasi,
 * CDN/ISR 3600 detik TANPA stale-while-revalidate panjang — HTML
 * basi sesudah deploy (menunjuk chunk JS hash lama / kode scroll
 * lama) tidak boleh disajikan lebih lama dari jendela itu ke
 * pembaca yang baru hard refresh (kejadian 25 Des 2026).
 */
export const CACHE_ARTIKEL =
  'public, max-age=0, must-revalidate, s-maxage=3600';
