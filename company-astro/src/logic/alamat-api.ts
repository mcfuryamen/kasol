/**
 * alamat-api.ts — alamat endpoint /api Company yang benar di
 * semua host. Di kasirsolo.com (dan dev lokal) cukup relatif;
 * di Ruang lokal (host *.metaaivm.com) fetch relatif menembak
 * host Ruang dan gagal, jadi diarahkan absolut ke produksi.
 * Server menjawab CORS terbatas untuk origin Ruang (middleware).
 */
const HOST_RELATIF = new Set([
  'kasirsolo.com',
  'www.kasirsolo.com',
  'localhost',
  '127.0.0.1',
]);

export function alamatApi(path: string): string {
  const host = typeof location !== 'undefined' ? location.hostname : '';
  return HOST_RELATIF.has(host) ? path : 'https://www.kasirsolo.com' + path;
}

/** True bila halaman berjalan di luar host produksi/dev (Ruang). */
export function apiLintasOrigin(): boolean {
  const host = typeof location !== 'undefined' ? location.hostname : '';
  return !HOST_RELATIF.has(host);
}

/**
 * Kirim catatan ringan (klik WA / catatan situs) tanpa pernah
 * mengganggu pengunjung. Lintas origin, sendBeacon dengan Blob
 * application/json memicu preflight yang tidak bisa dilakukan
 * sendBeacon — jadi pakai text/plain (server tetap parse JSON
 * dari body apa pun content-type-nya). Gagal = diam saja.
 */
export function kirimBeaconApi(path: string, body: string): void {
  try {
    const url = alamatApi(path);
    if (navigator.sendBeacon) {
      const tipe = apiLintasOrigin() ? 'text/plain;charset=UTF-8' : 'application/json';
      if (navigator.sendBeacon(url, new Blob([body], { type: tipe }))) return;
    }
    fetch(url, {
      method: 'POST',
      body,
      keepalive: true,
      headers: { 'content-type': 'application/json' },
    }).catch(() => {});
  } catch { /* pencatatan tidak boleh mengganggu pengunjung */ }
}
