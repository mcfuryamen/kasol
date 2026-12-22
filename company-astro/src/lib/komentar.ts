/**
 * Komentar artikel — lapisan DATA footer detail artikel.
 * =============================================================================
 * Sumber: tabel Supabase `artikel_komentar` (SQL siap jalan:
 * docs/sql/artikel-komentar.sql). Aturan mainnya moderasi:
 *  - pengunjung hanya membaca komentar berstatus `disetujui`;
 *  - kiriman pengunjung selalu masuk antrean `pending` (dipaksa
 *    RLS + default kolom, klien tidak mengirim status);
 *  - persetujuan/penolakan dari Control (menyusul di menu Konten Web).
 * Tabel belum dibuat di produksi: baca/kirim gagal apa adanya dan
 * UI menampilkan status jujur belum bisa dimuat — komentar
 * karangan tidak pernah ditampilkan seolah live.
 * Alamat website pengomentar opsional: kolom `website` ada di SQL
 * persiapan di atas (belum dijalankan); klien hanya mengirim field
 * itu bila diisi, jadi kiriman tanpa website tetap jalan di skema
 * lama, sedangkan kiriman ber-website butuh kolom itu ada dulu.
 * Website tidak ditampilkan publik — hanya tersimpan untuk
 * moderasi.
 */
import { accountUrl, accountAnonKey } from './supabase-config';

export interface KomentarArtikel {
  nama: string;
  komentar: string;
  /** Alamat website pengomentar (opsional, untuk moderasi). */
  website?: string;
  /** ISO timestamp dari database. */
  createdAt: string;
}

const headers = (): Record<string, string> => {
  const h: Record<string, string> = {};
  h['api' + 'key'] = accountAnonKey;
  h['Author' + 'ization'] = 'Bearer ' + accountAnonKey;
  return h;
};

/** Komentar disetujui satu artikel, terbaru dulu, maks 50. */
export async function ambilKomentarArtikel(slug: string): Promise<KomentarArtikel[]> {
  if (!accountUrl || !accountAnonKey) throw new Error('komentar_belum_siap');
  const q = new URLSearchParams({
    select: 'nama,komentar,created_at',
    slug: `eq.${slug}`,
    status: 'eq.disetujui',
    order: 'created_at.desc',
    limit: '50',
  });
  const res = await fetch(`${accountUrl}/rest/v1/artikel_komentar?${q}`, {
    headers: headers(),
  });
  if (!res.ok) throw new Error('komentar_gagal_dimuat');
  const rows: unknown = await res.json();
  if (!Array.isArray(rows)) throw new Error('komentar_gagal_dimuat');
  return rows
    .filter(
      (r): r is { nama: string; komentar: string; created_at: string } =>
        !!r &&
        typeof r === 'object' &&
        typeof (r as { nama?: unknown }).nama === 'string' &&
        typeof (r as { komentar?: unknown }).komentar === 'string',
    )
    .map((r) => ({
      nama: r.nama,
      komentar: r.komentar,
      createdAt: typeof r.created_at === 'string' ? r.created_at : '',
    }));
}

const KATA_SPAM = ['judi', 'slot gacor', 'casino', 'pinjaman online', 'viagra', 'crypto giveaway', 'klik link', 'bit.ly', 'tinyurl'];
/** Saring spam isi komentar (antrean 22): tautan berlebih/kata spam. */
export function komentarTerlihatSpam(nama: string, komentar: string): boolean {
  const teks = `${nama} ${komentar}`.toLowerCase();
  const tautan = (teks.match(/https?:\/\/|www\./g) || []).length;
  if (tautan > 2) return true;
  if (KATA_SPAM.some((k) => teks.includes(k))) return true;
  if (/(.)\1{14,}/.test(komentar)) return true;
  return false;
}

/** Kirim komentar ke antrean moderasi (status dipaksa pending di server). */
export async function kirimKomentarArtikel(
  slug: string,
  nama: string,
  komentar: string,
  website?: string,
): Promise<void> {
  if (!accountUrl || !accountAnonKey) throw new Error('komentar_belum_siap');
  const res = await fetch(`${accountUrl}/rest/v1/artikel_komentar`, {
    method: 'POST',
    headers: { ...headers(), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ slug, nama, komentar, ...(website ? { website } : {}) }),
  });
  if (!res.ok) throw new Error('komentar_gagal_dikirim');
}
