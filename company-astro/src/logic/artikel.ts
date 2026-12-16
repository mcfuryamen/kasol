/**
 * artikel.ts — lapisan LOGIC halaman Artikel/Wawasan (murni, tanpa DOM
 * kecuali pasangFilterArtikel + sesuaikanTanggalArtikel).
 * Data artikel dari Supabase site_content.artikel lewat data/portfolio.ts.
 */
import type { Artikel } from '../data/artikel';

export const PATH_ARTIKEL = '/artikel';
export const pathArtikel = (a: Pick<Artikel, 'slug'>) => `${PATH_ARTIKEL}/${a.slug}`;

/** Kategori unik + jumlahnya, urut kemunculan pertama. */
export const kategoriArtikel = (list: Artikel[]) => {
  const peta = new Map<string, number>();
  for (const a of list) {
    if (a.category) peta.set(a.category, (peta.get(a.category) ?? 0) + 1);
  }
  return [...peta.entries()].map(([label, jumlah]) => ({ label, jumlah }));
};

/** Artikel lain: kategori sama dulu, lalu sisanya, maks `maks`. */
export const artikelTerkait = (list: Artikel[], kini: Artikel, maks = 3) => {
  const lain = list.filter((a) => a.slug !== kini.slug);
  return [
    ...lain.filter((a) => a.category && a.category === kini.category),
    ...lain.filter((a) => !a.category || a.category !== kini.category),
  ].slice(0, maks);
};

const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const BULAN_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "2026-12-16" -> "16 Desember 2026" / "December 16, 2026". */
export const formatTanggalArtikel = (iso: string, lang: 'id' | 'en' = 'id') => {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!cocok) return '';
  const [, tahun, bulan, tanggal] = cocok;
  const idx = Number(bulan) - 1;
  if (idx < 0 || idx > 11) return '';
  return lang === 'en'
    ? `${BULAN_EN[idx]} ${Number(tanggal)}, ${tahun}`
    : `${Number(tanggal)} ${BULAN_ID[idx]} ${tahun}`;
};

/**
 * Tanggal artikel mengikuti bahasa aktif: markup membawa teks ID +
 * atribut data-en; saklar bahasa mengubah html[data-lang], jadi
 * pantau atribut itu dan tukar teksnya.
 */
export function sesuaikanTanggalArtikel(): void {
  const elemen = document.querySelectorAll<HTMLElement>('[data-tanggal-en]');
  if (!elemen.length) return;
  const terapkan = () => {
    const en = document.documentElement.getAttribute('data-lang') === 'en';
    elemen.forEach((el) => {
      const teks = en ? el.dataset.tanggalEn : el.dataset.tanggalId;
      if (teks) el.textContent = teks;
    });
  };
  terapkan();
  new MutationObserver(terapkan).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-lang'],
  });
}

/** Chip filter kategori daftar artikel (custom, bukan select bawaan). */
export function pasangFilterArtikel(): void {
  const chip = [...document.querySelectorAll<HTMLButtonElement>('[data-art-filter]')];
  const kartu = [...document.querySelectorAll<HTMLElement>('[data-art-category]')];
  if (!chip.length || !kartu.length) return;
  chip.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.artFilter ?? '';
      chip.forEach((b) => {
        const aktif = b === btn;
        b.classList.toggle('aktif', aktif);
        b.setAttribute('aria-pressed', String(aktif));
      });
      kartu.forEach((k) => {
        k.hidden = key !== '' && k.dataset.artCategory !== key;
      });
    });
  });
}
