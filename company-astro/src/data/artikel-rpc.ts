/**
 * artikel-rpc.ts — tarikan artikel terpangkas dari Supabase.
 *
 * Blob site_content.artikel ±813 kB (isi blocks/content + en
 * ±765 kB). Halaman daftar/beranda/kota/cari/rss/sitemap/llms
 * hanya butuh field kartu, halaman detail hanya satu artikel
 * utuh. RPC Postgres (docs/sql/artikel-ringan-rpc.sql)
 * memproyeksikan di server dari sumber yang sama:
 * - company_artikel_ringan(): {items ringan + _kata/_kataEn,
 *   editorial} ±32 kB.
 * - company_artikel_detail(slug): daftar ringan + detail utuh
 *   satu artikel.
 * RPC gagal/tidak ada: null — pemanggil jatuh ke tarikan blob
 * utuh lama (artikel-live), halaman tidak kosong dan urutan
 * deploy kode vs SQL tidak mengunci.
 */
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

async function panggilRpc(nama: string, badan: unknown): Promise<any | null> {
  if (!url || !anon) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${url}/rest/v1/rpc/${nama}`, {
      method: 'POST',
      headers: {
        apikey: anon,
        Authorization: `Bearer ${anon}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(badan),
      signal: ctrl.signal,
      cache: 'no-store',
    });
    clearTimeout(t);
    if (!res.ok) {
      console.warn(`[company] rpc ${nama} HTTP ${res.status}`);
      return null;
    }
    const nilai = await res.json();
    return nilai && typeof nilai === 'object' && Array.isArray(nilai.items)
      ? nilai
      : null;
  } catch (e: any) {
    console.warn(`[company] rpc ${nama} gagal —`, e?.message || e);
    return null;
  }
}

/** Nilai artikel ringan bentuk site_content.artikel, atau null. */
export function ambilNilaiArtikelRingan(): Promise<any | null> {
  return panggilRpc('company_artikel_ringan', {});
}

/** Daftar ringan + `detail` utuh satu slug (null bila tak ada). */
export function ambilNilaiArtikelDetail(slug: string): Promise<any | null> {
  return panggilRpc('company_artikel_detail', { p_slug: slug });
}
