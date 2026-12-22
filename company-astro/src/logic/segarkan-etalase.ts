// Logic (atomic): penyegaran etalase beranda saat halaman dibuka.
// Data dari src/lib/katalog (Supabase), visual di src/pages/index.astro
// hanya memanggil fungsi ini — tidak ada logic katalog di halaman.
import { ambilKatalog } from '../lib/katalog';
import { formatLabelHarga, labelBadgePromo } from './harga';
import { badgeProduk, badgeProdukEn, pathProduk } from './inovasi';
import { pasangTeksEn, pasangAriaEn } from './teks-en';
import { varianLebar, srcsetGambar } from './gambar';

export function segarkanEtalase() {
  ambilKatalog(true).then(({ produk }) => {
    const tampil = produk.slice(0, 3);

    // Kartu yang produknya sudah tidak tayang disembunyikan, bukan
    // dibiarkan menampilkan nama/harga lama dari saat build.
    document.querySelectorAll<HTMLElement>('[data-app-card]').forEach((card, i) => {
      const a = tampil[i];
      card.hidden = !a;
      if (!a) return;

      pasangTeksEn(card.querySelector('[data-etalase-name]'), a.name, a.en?.name);
      pasangTeksEn(
        card.querySelector('[data-etalase-badge]'),
        badgeProduk(a),
        badgeProdukEn(a),
      );
      pasangTeksEn(
        card.querySelector('[data-etalase-desc]'),
        a.description,
        a.en?.description,
      );

      const link = card.querySelector<HTMLAnchorElement>('[data-etalase-link]');
      if (link) {
        link.href = pathProduk(a);
        pasangAriaEn(
          link,
          `Lihat dan beli ${a.name}`,
          `View and buy ${a.en?.name || a.name}`,
        );
      }

      const labelHarga = a.priceLabel || a.priceStatusLabel;
      const priceWrap = card.querySelector<HTMLElement>('[data-etalase-price-wrap]');
      if (priceWrap) priceWrap.hidden = !(labelHarga || a.priceBeforeLabel);

      pasangTeksEn(
        card.querySelector('[data-etalase-price]'),
        formatLabelHarga(labelHarga) ?? '',
        formatLabelHarga(a.en?.priceLabel || a.en?.priceStatusLabel) ?? undefined,
      );

      // Harga coret + badge promo mengikuti database: tampil
      // hanya bila price_before_label ada dan benar lebih mahal.
      const coret = card.querySelector<HTMLElement>('[data-etalase-price-before]');
      if (coret) {
        pasangTeksEn(
          coret,
          formatLabelHarga(a.priceBeforeLabel) ?? '',
          formatLabelHarga(a.en?.priceBeforeLabel) ?? undefined,
        );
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
          // src + srcset sama-sama diganti: srcset lama akan
          // menimpa src baru di browser bila dibiarkan.
          img.src = varianLebar(a.imageUrl, 640) ?? a.imageUrl;
          const srcset = srcsetGambar(a.imageUrl, [320, 480, 640, 800]);
          if (srcset) img.srcset = srcset;
          else img.removeAttribute('srcset');
          img.alt = a.name;
        } else {
          img.removeAttribute('src');
          img.removeAttribute('srcset');
          img.alt = a.name;
        }
      }
    });

  }).catch(() => {});
}
