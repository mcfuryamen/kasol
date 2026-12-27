/**
 * download-center.ts — loader koleksi site_content.downloadCenter
 * (dikelola modul Control sesi Control). Halaman /download
 * dinamis ISR 300 detik seperti artikel: item yang diterbitkan
 * di Control tampil tanpa deploy ulang.
 *
 * Skema item (array, atau objek { items: [...] }):
 * { id, kategori: 'aplikasi'|'driver'|'manual', judul, deskripsi,
 *   en: { judul, deskripsi }, url, versi, tanggal, urutan, tayang }
 *
 * Koleksi belum ada / kosong / gagal dibaca: null — pemanggil
 * jatuh ke data katalog sekarang (aplikasi + hardware Supabase),
 * bukan daftar karangan. Tombol unduh hanya aktif bila url ada.
 */

export type KategoriDownload = 'aplikasi' | 'driver' | 'manual';

export interface ItemDownloadCenter {
  id: string;
  kategori: KategoriDownload;
  judul: string;
  deskripsi: string;
  en?: { judul?: string; deskripsi?: string };
  url: string | null;
  versi: string | null;
  tanggal: string | null;
  urutan: number;
}

const teks = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const urlAman = (v: unknown): string | null => {
  const u = teks(v);
  return /^https?:\/\//.test(u) || /^\/(?!\/)/.test(u) ? u : null;
};
const KATEGORI: KategoriDownload[] = ['aplikasi', 'driver', 'manual'];

/** Normalisasi nilai site_content.downloadCenter; null bila tak ada item tayang valid. */
export function normalisasiDownloadCenter(nilai: unknown): ItemDownloadCenter[] | null {
  const daftar = Array.isArray(nilai)
    ? nilai
    : Array.isArray((nilai as any)?.items)
      ? (nilai as any).items
      : null;
  if (!daftar) return null;
  const items: ItemDownloadCenter[] = [];
  for (const mentah of daftar) {
    if (!mentah || typeof mentah !== 'object') continue;
    const r = mentah as Record<string, any>;
    if (r.tayang === false) continue;
    const kategori = teks(r.kategori) as KategoriDownload;
    const judul = teks(r.judul);
    if (!KATEGORI.includes(kategori) || !judul) continue;
    const enJudul = teks(r.en?.judul);
    const enDeskripsi = teks(r.en?.deskripsi);
    items.push({
      id: teks(r.id) || judul.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      kategori,
      judul,
      deskripsi: teks(r.deskripsi),
      en: enJudul || enDeskripsi ? { judul: enJudul || undefined, deskripsi: enDeskripsi || undefined } : undefined,
      url: urlAman(r.url),
      versi: teks(r.versi) || null,
      tanggal: teks(r.tanggal) || null,
      urutan: Number.isFinite(Number(r.urutan)) ? Number(r.urutan) : 999,
    });
  }
  if (!items.length) return null;
  return items.sort((a, b) => a.urutan - b.urutan || a.judul.localeCompare(b.judul));
}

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
  envRuntime('NEXT_PUBLIC_SUPABASE_ANON_KEY') ||
  '';

/** Baca site_content.downloadCenter segar; null bila belum ada/gagal. */
export async function ambilDownloadCenterSegar(): Promise<ItemDownloadCenter[] | null> {
  if (!url || !anon) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(
      `${url}/rest/v1/site_content?select=value&key=eq.downloadCenter`,
      {
        headers: { apikey: anon, Authorization: `Bearer ${anon}` },
        signal: ctrl.signal,
        cache: 'no-store',
      },
    );
    clearTimeout(t);
    if (!res.ok) {
      console.warn(`[company] downloadCenter segar HTTP ${res.status}`);
      return null;
    }
    const rows = await res.json();
    const nilai = Array.isArray(rows) ? rows[0]?.value : null;
    return nilai == null ? null : normalisasiDownloadCenter(nilai);
  } catch (e: any) {
    console.warn('[company] downloadCenter segar gagal —', e?.message || e);
    return null;
  }
}
