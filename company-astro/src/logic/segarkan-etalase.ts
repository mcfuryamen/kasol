// Logic (atomic): penyegaran etalase beranda saat halaman dibuka.
// Data dari src/lib/katalog (Supabase), visual di src/pages/index.astro
// hanya memanggil fungsi ini — tidak ada logic katalog di halaman.
import { ambilKatalog } from '../lib/katalog';
import { formatLabelHarga, labelBadgePromo } from './harga';
import { badgeProduk, pathProduk } from './inovasi';

export function segarkanEtalase() {
  ambilKatalog(true).then(({ produk }) => {
    const tampil = produk.slice(0, 3);

    // Kartu yang produknya sudah tidak tayang disembunyikan, bukan
    // dibiarkan menampilkan nama/harga lama dari saat build.
    document.querySelectorAll<HTMLElement>('[data-app-card]').forEach((card, i) => {
      const a = tampil[i];
      card.hidden = !a;
      if (!a) return;

      const h = card.querySelector('h3');
      if (h) h.textContent = a.name;

      const badge = card.querySelector('[data-etalase-badge]');
      if (badge) badge.textContent = badgeProduk(a);

      const desc = card.querySelector('[data-etalase-desc]');
      if (desc) desc.textContent = a.description;

      const link = card.querySelector<HTMLAnchorElement>('[data-etalase-link]');
      if (link) {
        link.href = pathProduk(a);
        link.setAttribute('aria-label', `Lihat dan beli ${a.name}`);
      }

      const labelHarga = a.priceLabel || a.priceStatusLabel;
      const priceWrap = card.querySelector<HTMLElement>('[data-etalase-price-wrap]');
      if (priceWrap) priceWrap.hidden = !(labelHarga || a.priceBeforeLabel);

      const price = card.querySelector('[data-etalase-price]');
      if (price) price.textContent = formatLabelHarga(labelHarga) ?? '';

      // Harga coret + badge promo mengikuti database: tampil
      // hanya bila price_before_label ada dan benar lebih mahal.
      const coret = card.querySelector<HTMLElement>('[data-etalase-price-before]');
      if (coret) {
        coret.textContent = formatLabelHarga(a.priceBeforeLabel) ?? '';
        coret.hidden = !a.priceBeforeLabel;
      }
      const discount = card.querySelector<HTMLElement>('[data-etalase-discount]');
      if (discount) {
        const label = labelBadgePromo(a.priceLabel, a.priceBeforeLabel);
        discount.textContent = label ?? '';
        discount.hidden = label === null;
      }

      const img = card.querySelector<HTMLImageElement>('[data-etalase-img]');
      if (img) {
        img.hidden = !a.imageUrl;
        if (a.imageUrl) {
          img.src = a.imageUrl;
          img.alt = a.name;
        } else {
          img.removeAttribute('src');
          img.alt = a.name;
        }
      }
    });

    // Kartu harga hero mengikuti produk pertama yang tayang:
    // nama, tautan, foto, dan harga semuanya dari katalog terbaru.
    const hero = document.querySelector<HTMLAnchorElement>('[data-hero-product]');
    const produkHero = tampil[0];
    if (hero) {
      const labelHarga = produkHero?.priceLabel || produkHero?.priceStatusLabel || null;
      hero.hidden = !produkHero || !labelHarga;
      if (produkHero && labelHarga) {
        hero.href = pathProduk(produkHero);

        const nama = hero.querySelector('[data-hero-product-name]');
        if (nama) nama.textContent = produkHero.name;

        const harga = hero.querySelector('[data-hero-product-price]');
        if (harga) harga.textContent = labelHarga.replace(/^Rp\s+/, 'Rp');

        const thumb = hero.querySelector<HTMLImageElement>('[data-hero-product-img]');
        if (thumb) {
          thumb.hidden = !produkHero.imageUrl;
          if (produkHero.imageUrl) {
            thumb.src = produkHero.imageUrl;
            thumb.alt = produkHero.name;
          } else {
            thumb.removeAttribute('src');
            thumb.alt = produkHero.name;
          }
        }
      }
    }
  }).catch(() => {});
}
