/**
 * artikel-bahasa.ts — lapisan LOGIC versi bahasa Inggris artikel.
 * Markup membawa teks Indonesia (kanonik) + atribut versi Inggris:
 *   data-art-en        innerHTML Inggris elemen itu
 *   data-art-en-aria   aria-label Inggris
 *   data-art-en-href   href Inggris (tautan bagikan/WhatsApp/tag)
 *   data-art-en-alt    alt gambar Inggris (blok image)
 *   data-art-judul-en  judul Inggris di <article>: judul dokumen
 *                      ikut ditukar saat bahasa Inggris aktif
 *   data-art-judul-bagikan-en  judul Inggris buat bagikan bawaan
 * Saklar bahasa (i18n/client.ts) mengubah html[data-lang] dan
 * menyiarkan event mks:lang; di sini teks ditukar per elemen di
 * tempat, jadi paginasi/daftar isi/progres tidak terganggu.
 * Dipasang sekali dari Base.astro; halaman tanpa artikel
 * berterjemahan tidak punya elemennya dan tidak terpengaruh.
 */
export function pasangBahasaArtikel(): void {
  const elemen = [
    ...document.querySelectorAll<HTMLElement>(
      '[data-art-en], [data-art-en-aria], [data-art-en-href], [data-art-en-alt]',
    ),
  ];
  const artikel = document.querySelector<HTMLElement>('[data-art-judul-en]');
  if (!elemen.length && !artikel) return;

  type Asli = {
    html: string;
    aria: string | null;
    href: string | null;
    alt: string | null;
  };
  const asli = new WeakMap<HTMLElement, Asli>();
  for (const el of elemen) {
    asli.set(el, {
      html: el.innerHTML,
      aria: el.getAttribute('aria-label'),
      href: el.getAttribute('href'),
      alt: el.getAttribute('alt'),
    });
  }
  const judulAsli = document.title;
  const bagikan = document.querySelector<HTMLElement>('[data-art-judul-bagikan-en]');
  const judulBagikanAsli = bagikan?.dataset.artJudul ?? '';

  const terapkan = () => {
    const en = document.documentElement.getAttribute('data-lang') === 'en';
    for (const el of elemen) {
      const awal = asli.get(el);
      if (!awal) continue;
      if (el.dataset.artEn !== undefined) {
        el.innerHTML = en ? el.dataset.artEn : awal.html;
      }
      if (el.dataset.artEnAria !== undefined) {
        const aria = en ? el.dataset.artEnAria : awal.aria;
        if (aria) el.setAttribute('aria-label', aria);
      }
      if (el.dataset.artEnHref !== undefined) {
        const href = en ? el.dataset.artEnHref : awal.href;
        if (href) el.setAttribute('href', href);
      }
      if (el.dataset.artEnAlt !== undefined) {
        const alt = en ? el.dataset.artEnAlt : awal.alt;
        if (alt !== null) el.setAttribute('alt', alt);
      }
    }
    if (artikel?.dataset.artJudulEn) {
      document.title = en
        ? `${artikel.dataset.artJudulEn} | Insights PT Mesin Kasir Solo`
        : judulAsli;
    }
    if (bagikan?.dataset.artJudulBagikanEn) {
      bagikan.dataset.artJudul = en
        ? bagikan.dataset.artJudulBagikanEn
        : judulBagikanAsli;
    }
  };

  terapkan();
  window.addEventListener('mks:lang', terapkan);
}
