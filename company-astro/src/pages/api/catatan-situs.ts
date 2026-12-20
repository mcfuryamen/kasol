import type { APIRoute } from 'astro';
import { panggilRpc } from '../../logic/layanan-server';

// Catatan situs tanpa data pribadi (antrean 18/19/30). Selalu 204
// diam; RPC belum dipasang (SQL belum jalan) = tidak tercatat.
export const prerender = false;

const RPC: Record<string, string> = {
  'pencarian-kosong': 'catat_pencarian_kosong',
  'link-rusak': 'catat_link_rusak',
  'error-js': 'catat_error_js',
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const b = await request.json().catch(() => ({}));
    const rpc = RPC[String(b.jenis || '')];
    const nilai = String(b.nilai || '').trim().slice(0, 200);
    const path = String(b.path || '').slice(0, 200);
    if (rpc && nilai) await panggilRpc(rpc, { p_nilai: nilai, p_path: path });
  } catch { /* diam */ }
  return new Response(null, { status: 204 });
};
