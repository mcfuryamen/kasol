// Logic (atomic): penyegaran halaman produk /inovasi/[slug] saat
// dibuka. Nama, deskripsi, harga, foto, fitur, dan tautan aplikasi
// dibaca ulang dari tabel `products` Supabase (src/lib/katalog)
// supaya ganti data di Control tampil tanpa rebuild. Visual di
// src/pages/inovasi/[slug].astro hanya memanggil fungsi ini.
import { ambilKatalog } from '../lib/katalog';
import { pasangTeksEn } from './teks-en';

const formatHarga = (label: string | null) =>
  label ? label.replace(/^Rp\s+/, 'Rp') : null;

export function segarkanProduk(appType: string) {
  if (!appType) return;
  ambilKatalog(true)
    .then(({ produk }) => {
      const p = produk.find((x) => x.appType === appType);
      if (!p) return;

      if (p.name) {
        pasangTeksEn(document.querySelector('[data-produk-nama]'), p.name, p.en?.name);
        pasangTeksEn(document.querySelector('[data-produk-crumb]'), p.name, p.en?.name);
      }
      if (p.description)
        pasangTeksEn(
          document.querySelector('[data-produk-desc]'),
          p.description,
          p.en?.description,
        );

      const label = formatHarga(p.priceLabel || p.priceStatusLabel);
      if (label)
        pasangTeksEn(
          document.querySelector('[data-produk-harga]'),
          label,
          formatHarga(p.en?.priceLabel || p.en?.priceStatusLabel) ?? undefined,
        );
      const labelCoret = formatHarga(p.priceBeforeLabel);
      if (labelCoret)
        pasangTeksEn(
          document.querySelector('[data-produk-harga-coret]'),
          labelCoret,
          formatHarga(p.en?.priceBeforeLabel) ?? undefined,
        );

      const img = document.querySelector(
        '[data-produk-foto]',
      ) as HTMLImageElement | null;
      if (img && p.imageUrl) {
        img.src = p.imageUrl;
        img.alt = p.name;
      }

      const cta = document.querySelector(
        '[data-produk-cta]',
      ) as HTMLAnchorElement | null;
      if (cta && p.url) cta.href = p.url;

      // Fitur dari database: isi grid bila Control sudah mengisinya,
      // kartu kosong jujur disembunyikan.
      const fitur = p.features.map((f) => f.trim()).filter(Boolean);
      const grid = document.querySelector('[data-produk-fitur]');
      if (grid && fitur.length) {
        grid.replaceChildren(
          ...fitur.map((f, i) => {
            const li = document.createElement('li');
            li.className = 'ip-fitur-item';
            const teks = document.createElement('span');
            pasangTeksEn(teks, f, p.en?.features?.[i]);
            li.append(teks);
            return li;
          }),
        );
        document
          .querySelector('[data-produk-fitur-kosong]')
          ?.setAttribute('hidden', '');
        grid.removeAttribute('hidden');
      }
    })
    .catch(() => {});
}
