/**
 * Paketan Jasa di katalog Mitra — SATU SUMBER dengan Company.
 * =============================================================================
 * Sumber tunggal: koleksi Supabase `site_content` key `paketanJasa`,
 * diedit lewat Control (Konten Web), dibaca Company
 * /layanan/paketan-jasa dan katalog Mitra ini. Harga/isi TIDAK
 * ditulis di kode: ubah di Control, katalog ikut berubah.
 *
 * Skema koleksi:
 * { paket: [{ slug, judul, judulEn, ringkas, ringkasEn, cocok?,
 *     cocokEn?, belumTermasuk?, belumTermasukEn?, tayang?, urutan?,
 *     tiers: [{ nama, harga, hari, revisi, isi, isiEn }] }],
 *   ketentuan: [{ id, en }], linkFreelancer, linkFastwork }
 *
 * Pola fetch anon sama seperti lib/katalog.ts (products). Koleksi
 * kosong/gagal/tidak valid -> daftar kosong, seksi disembunyikan
 * diam-diam oleh logic (bukan daftar karangan).
 */
import { accountUrl, accountAnonKey } from '../../../lib/account';

export interface TierPaketJasa {
  nama: string;
  harga: number;
  hari: number;
  revisi: number;
}

export interface PaketJasaKatalog {
  slug: string;
  judul: string;
  judulEn: string;
  ringkas: string;
  ringkasEn: string;
  tiers: TierPaketJasa[];
  /** Harga tier termurah — badge "Mulai Rp …" di kartu. */
  hargaMulai: number;
  /** Thumbnail dari Control (field gambar); kosong = ikon. */
  gambarUrl: string;
}

const teks = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const angkaPositif = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Normalisasi nilai site_content.paketanJasa -> paket tayang valid. */
function normalisasi(value: unknown): PaketJasaKatalog[] {
  const daftar = (value as { paket?: unknown } | null)?.paket;
  if (!Array.isArray(daftar)) return [];
  const hasil: Array<PaketJasaKatalog & { urutan: number }> = [];
  daftar.forEach((mentah, indeks) => {
    const p = (mentah || {}) as Record<string, unknown>;
    if (p.tayang === false) return;
    const slug = teks(p.slug);
    const judul = teks(p.judul);
    // Slug masuk anchor tautan Company — hanya format aman yang lewat.
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !judul) return;
    const tiers: TierPaketJasa[] = (Array.isArray(p.tiers) ? p.tiers : [])
      .map((t) => {
        const tier = (t || {}) as Record<string, unknown>;
        return {
          nama: teks(tier.nama),
          harga: angkaPositif(tier.harga),
          hari: angkaPositif(tier.hari),
          revisi: angkaPositif(tier.revisi),
        };
      })
      .filter((t) => t.nama && t.harga > 0);
    if (!tiers.length) return;
    hasil.push({
      slug,
      judul,
      judulEn: teks(p.judulEn) || judul,
      ringkas: teks(p.ringkas),
      ringkasEn: teks(p.ringkasEn) || teks(p.ringkas),
      tiers,
      hargaMulai: Math.min(...tiers.map((t) => t.harga)),
      gambarUrl: [p.gambarUrl, p.gambar, p.imageUrl, p.image_url].map(teks).find((u) => /^https:\/\//.test(u)) || '',
      urutan: Number.isFinite(Number(p.urutan)) && p.urutan != null ? Number(p.urutan) : indeks,
    });
  });
  return hasil
    .sort((a, b) => a.urutan - b.urutan)
    .map(({ urutan: _urutan, ...paket }) => paket);
}

/**
 * Ambil paketan jasa tayang dari Supabase. Gagal/kosong -> []
 * (seksi sembunyi), tidak pernah jatuh ke daftar cadangan lokal.
 */
export async function ambilPaketanJasa(): Promise<PaketJasaKatalog[]> {
  if (!accountUrl || !accountAnonKey) return [];
  try {
    const res = await fetch(
      `${accountUrl}/rest/v1/site_content?select=value&key=eq.paketanJasa`,
      {
        headers: {
          apikey: accountAnonKey,
          Authorization: `Bearer ${accountAnonKey}`,
        },
      }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{ value?: unknown }>;
    return normalisasi(Array.isArray(rows) ? rows[0]?.value : null);
  } catch {
    return [];
  }
}
