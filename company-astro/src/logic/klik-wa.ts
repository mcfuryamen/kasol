/**
 * klik-wa.ts — pencatatan klik WhatsApp per halaman/tombol
 * (antrean 7), tanpa data pribadi: hanya path halaman dan
 * label tombol (data-wa / aria-label / teks tombol), dikirim
 * sendBeacon ke /api/klik-wa. Tidak menghalangi buka WhatsApp;
 * gagal catat = diam saja.
 */
import { kirimBeaconApi } from './alamat-api';

export function pasangKlikWa(): void {
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as Element)?.closest?.('a[href*="wa.me/"]') as HTMLAnchorElement | null;
      if (!a) return;
      const label =
        a.dataset.wa ||
        a.getAttribute('aria-label') ||
        (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) ||
        'whatsapp';
      const body = JSON.stringify({ path: location.pathname, tombol: label });
      kirimBeaconApi('/api/klik-wa', body);
    },
    true,
  );
}
