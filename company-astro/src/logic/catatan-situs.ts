/**
 * catatan-situs.ts — pencatatan ringan tanpa data pribadi
 * (antrean 18 pencarian kosong, 19 link rusak, 30 error JS).
 * Hanya kata kunci/path/pesan error terpotong; tanpa IP, tanpa
 * identitas, tanpa stack. Endpoint diam 204, gagal pun diam.
 */
import { kirimBeaconApi } from './alamat-api';

type Jenis = 'pencarian-kosong' | 'link-rusak' | 'error-js';

export function kirimCatatan(jenis: Jenis, nilai: string, path = location.pathname) {
  try {
    const body = JSON.stringify({ jenis, nilai: nilai.slice(0, 200), path: path.slice(0, 200) });
    kirimBeaconApi('/api/catatan-situs', body);
  } catch { /* diam */ }
}

/** Error JS pengunjung: pesan saja, maks 5 per halaman. */
export function pasangCatatanError() {
  let terkirim = 0;
  const catat = (pesan: string) => {
    if (terkirim >= 5 || !pesan) return;
    terkirim++;
    kirimCatatan('error-js', pesan);
  };
  addEventListener('error', (e) => catat(String(e.message || 'error')));
  addEventListener('unhandledrejection', (e) =>
    catat(String((e.reason as Error)?.message || e.reason || 'rejection')));
}
