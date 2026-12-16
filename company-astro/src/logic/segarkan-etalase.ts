// Logic (atomic): penyegaran etalase beranda saat halaman dibuka.
// Data dari src/lib/katalog (Supabase), visual di src/pages/index.astro
// hanya memanggil fungsi ini — tidak ada logic katalog di halaman.
import { ambilKatalog } from '../lib/katalog';
import { formatLabelHarga, labelBadgePromo } from './harga';
export function segarkanEtalase() {
  ambilKatalog(true).then(({ produk }) => {
    produk.slice(0, 3).forEach((a, i) => {
      const card = document.querySelector(`[data-app-card="${i}"]`);
      if (!card) return;
      const h = card.querySelector('h3'); if (h) h.textContent = a.name;
      const price = card.querySelector('[data-etalase-price]');
      if (price && (a.priceLabel || a.priceStatusLabel)) {
        price.textContent = formatLabelHarga(a.priceLabel || a.priceStatusLabel);
      }
      // Harga coret + badge promo mengikuti database: tampil
      // hanya bila price_before_label ada dan benar lebih mahal.
      const coret = card.querySelector<HTMLElement>('[data-etalase-price-before]');
      if (coret) {
        coret.textContent = formatLabelHarga(a.priceBeforeLabel) ?? '';
        coret.hidden = !a.priceBeforeLabel;
      }
      const badge = card.querySelector<HTMLElement>('[data-etalase-discount]');
      if (badge) {
        const label = labelBadgePromo(a.priceLabel, a.priceBeforeLabel);
        badge.textContent = label ?? '';
        badge.hidden = label === null;
      }
      const img = card.querySelector('img') as HTMLImageElement | null;
      if (img && a.imageUrl) { img.src = a.imageUrl; img.alt = a.name; }
      if (i === 0) {
        const thumb = document.querySelector('.hf-thumb') as HTMLImageElement | null;
        if (thumb && a.imageUrl) { thumb.src = a.imageUrl; thumb.alt = a.name; }
        // Kartu harga hero: label tetap "Kasir Solo Ecosystem",
        // harga mengikuti database tiap halaman dibuka.
        const heroPrice = document.querySelector('.hero-float-price b');
        if (heroPrice && (a.priceLabel || a.priceStatusLabel)) {
          heroPrice.textContent = (a.priceLabel || a.priceStatusLabel || '').replace(/^Rp\s+/, 'Rp');
        }
      }
    });
  }).catch(() => {});
}
