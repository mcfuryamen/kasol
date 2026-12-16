// Logic (atomic): penyegaran halaman produk /inovasi/[slug] saat
// dibuka. Nama, deskripsi, harga, foto, fitur, dan tautan aplikasi
// dibaca ulang dari tabel `products` Supabase (src/lib/katalog)
// supaya ganti data di Control tampil tanpa rebuild. Visual di
// src/pages/inovasi/[slug].astro hanya memanggil fungsi ini.
import { ambilKatalog } from '../lib/katalog';

const formatHarga = (label: string | null) =>
  label ? label.replace(/^Rp\s+/, 'Rp') : null;

export function segarkanProduk(appType: string) {
  if (!appType) return;
  ambilKatalog(true)
    .then(({ produk }) => {
      const p = produk.find((x) => x.appType === appType);
      if (!p) return;

      const nama = document.querySelector('[data-produk-nama]');
      if (nama && p.name) nama.textContent = p.name;
      const crumb = document.querySelector('[data-produk-crumb]');
      if (crumb && p.name) crumb.textContent = p.name;
      const desc = document.querySelector('[data-produk-desc]');
      if (desc && p.description) desc.textContent = p.description;

      const harga = document.querySelector('[data-produk-harga]');
      const label = formatHarga(p.priceLabel || p.priceStatusLabel);
      if (harga && label) harga.textContent = label;
      const coret = document.querySelector('[data-produk-harga-coret]');
      const labelCoret = formatHarga(p.priceBeforeLabel);
      if (coret && labelCoret) coret.textContent = labelCoret;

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
          ...fitur.map((f) => {
            const li = document.createElement('li');
            li.className = 'ip-fitur-item';
            const teks = document.createElement('span');
            teks.textContent = f;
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
