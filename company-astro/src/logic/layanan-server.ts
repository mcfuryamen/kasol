/**
 * layanan-server.ts — helper endpoint layanan pelanggan
 * (klaim garansi, tiket support, lacak pesanan): env Supabase,
 * kode singkat, insert/RPC anon. Tabel/RPC di
 * docs/sql/layanan-pelanggan.sql (belum dijalankan produksi).
 */
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
export const URL_SB = (env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL')).replace(/\/$/, '');
export const ANON = env('PUBLIC_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY');
export const jsonLayanan = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const teksLayanan = (v: unknown, maks: number) =>
  (typeof v === 'string' ? v.trim().slice(0, maks) : '');

const ABJAD = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const buatKodeLayanan = (prefix: string) => {
  let kode = '';
  while (kode.length < 8) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b >= 248 || kode.length >= 8) continue;
      kode += ABJAD[b % 31];
    }
  }
  return `${prefix}-${kode.slice(0, 4)}-${kode.slice(4)}`;
};

export async function insertLayanan(tabel: string, baris: Record<string, unknown>) {
  return fetch(`${URL_SB}/rest/v1/${tabel}`, {
    method: 'POST',
    headers: { apikey: ANON, authorization: `Bearer ${ANON}`, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify(baris),
  }).catch(() => null);
}

export async function rpcLayanan(nama: string, args: Record<string, unknown>) {
  const res = await fetch(`${URL_SB}/rest/v1/rpc/${nama}`, {
    method: 'POST',
    headers: { apikey: ANON, authorization: `Bearer ${ANON}`, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  }).catch(() => null);
  if (!res) return { ok: false as const, belumAktif: false, data: null };
  const teks = await res.text().catch(() => '');
  if (!res.ok) {
    return { ok: false as const, belumAktif: res.status === 404 || teks.includes('PGRST202') || teks.includes('42P01'), data: null };
  }
  try { return { ok: true as const, belumAktif: false, data: JSON.parse(teks) }; }
  catch { return { ok: true as const, belumAktif: false, data: null }; }
}
