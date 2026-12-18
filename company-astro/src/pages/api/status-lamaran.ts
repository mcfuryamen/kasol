/**
 * POST /api/status-lamaran — cek lamaran, dua jalur saja:
 * 1) Login Akun Kasol (Authorization Bearer JWT): daftar lamaran
 *    profil itu sendiri (global_identity_id = auth.uid) via RPC
 *    lamaran_saya dengan JWT user.
 * 2) Tanpa login: HANYA kode lamaran hasil generate sistem saat
 *    kirim CV ({kode_lacak} UUID penuh) via RPC cek_lamaran_kode.
 *    Cari nama/nomor WA publik TIDAK ada (keputusan Amin 18 Des 2026):
 *    nama/WA yang dikirim ditolak, bukan dicocokkan.
 * RPC belum ada di produksi -> 503 jujur. Tabel tidak dibaca langsung.
 */
import type { APIRoute } from 'astro';
export const prerender = false;
const env = (n: string) => (typeof process !== 'undefined' ? process.env?.[n] : '') || '';
const URL_SB = (env('PUBLIC_SUPABASE_URL') || env('SUPABASE_URL')).replace(/\/$/, '');
const ANON = env('PUBLIC_SUPABASE_ANON_KEY') || env('SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY');
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function rpc(nama: string, token: string, args: Record<string, unknown>) {
  const res = await fetch(`${URL_SB}/rest/v1/rpc/${nama}`, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const rows = await res.json().catch(() => null);
  return Array.isArray(rows) ? rows : null;
}
const daftar = (rows: any[], denganKode: boolean) => rows.map((r) => ({
  posisi: r.posisi, status: r.status, dibuat: r.created_at,
  // Kode hanya dikembalikan ke pemilik profil login, tidak ke publik.
  ...(denganKode ? { kode_lacak: r.kode_lacak ?? null } : {}),
}));

export const POST: APIRoute = async ({ request }) => {
  if (!URL_SB || !ANON) return json(503, { ok: false, message: 'Cek lamaran online belum aktif.' });
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (token) {
    const user = await fetch(`${URL_SB}/auth/v1/user`, {
      headers: { apikey: ANON, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    if (user?.ok) {
      const rows = await rpc('lamaran_saya', token, {});
      if (!rows) return json(503, { ok: false, message: 'Cek lamaran profil belum aktif.' });
      return json(200, { ok: true, sumber: 'profil', lamaran: daftar(rows, true) });
    }
    // Token ada tapi tidak sah: jangan jatuh ke jalur publik diam-diam
    // kecuali kode lamaran memang disertakan di bawah.
  }
  const body = await request.json().catch(() => ({}));
  const kode = String(body.kode_lacak || body.kode || '').trim();
  if (!UUID.test(kode))
    return json(400, { ok: false, message: 'Masukkan kode lamaran lengkap dari sistem saat kamu kirim CV.' });
  const rows = await rpc('cek_lamaran_kode', ANON, { p_kode_lacak: kode });
  if (!rows) return json(503, { ok: false, message: 'Cek lamaran online belum aktif.' });
  if (!rows.length) return json(404, { ok: false, message: 'Lamaran tidak ditemukan. Periksa lagi kode lamarannya.' });
  return json(200, { ok: true, sumber: 'kode', lamaran: daftar(rows.slice(0, 1), false) });
};
