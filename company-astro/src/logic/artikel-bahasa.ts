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
 *   data-art-id        innerHTML Indonesia terbaru (diisi penyegaran
 *                      database yang menimpa teks sesudah snapshot)
 * Saklar bahasa (i18n/client.ts) mengubah html[data-lang] dan
 * menyiarkan event mks:lang; di sini teks ditukar per elemen di
 * tempat, jadi paginasi/daftar isi/progres tidak terganggu.
 * Dipasang sekali dari Base.astro; halaman tanpa artikel
 * berterjemahan tidak punya elemennya dan tidak terpengaruh.
 */
export function pasangBahasaArtikel(): void {
  const artikel = document.querySelector<HTMLElement>('[data-art-judul-en]');

  type Asli = {
    html: string;
    aria: string | null;
    href: string | null;
    alt: string | null;
  };
  const asli = new WeakMap<HTMLElement, Asli>();
  // Elemen hasil penyegaran database lahir sesudah init; pindai ulang
  // tiap terapkan supaya mereka ikut ditukar bahasanya.
  const pindai = (): HTMLElement[] => {
    const elemen = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-art-en], [data-art-en-aria], [data-art-en-href], [data-art-en-alt]',
      ),
    ];
    for (const el of elemen) {
      if (!asli.has(el)) {
        asli.set(el, {
          html: el.dataset.artId ?? el.innerHTML,
          aria: el.getAttribute('aria-label'),
          href: el.getAttribute('href'),
          alt: el.getAttribute('alt'),
        });
      }
    }
    return elemen;
  };
  const judulAsli = document.title;
  // Title/meta/OG mode Inggris dari Base (meta mks:*-en).
  const metaEn = (nama: string) =>
    document
      .querySelector<HTMLMetaElement>(`meta[name="${nama}"]`)
      ?.getAttribute('content') || null;
  const judulEn = metaEn('mks:title-en');
  const deskripsiEn = metaEn('mks:description-en');
  const ogAltEn = metaEn('mks:og-image-alt-en');
  const metaAsli = new Map<string, string | null>();
  const tukarMeta = (selek: string, nilaiEn: string | null, en: boolean) => {
    const el = document.querySelector<HTMLMetaElement>(selek);
    if (!el || !nilaiEn) return;
    if (!metaAsli.has(selek)) metaAsli.set(selek, el.getAttribute('content'));
    el.setAttribute('content', en ? nilaiEn : metaAsli.get(selek) ?? '');
  };
  const bagikan = document.querySelector<HTMLElement>('[data-art-judul-bagikan-en]');
  const judulBagikanAsli = bagikan?.dataset.artJudul ?? '';

  const terapkan = () => {
    const en = document.documentElement.getAttribute('data-lang') === 'en';
    for (const el of pindai()) {
      const awal = asli.get(el);
      if (!awal) continue;
      if (el.dataset.artEn !== undefined) {
        el.innerHTML = en ? el.dataset.artEn : el.dataset.artId ?? awal.html;
      }
      if (el.dataset.artEnAria !== undefined) {
        const aria = en ? el.dataset.artEnAria : el.dataset.artIdAria ?? awal.aria;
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
    if (judulEn) {
      document.title = en ? judulEn : judulAsli;
    } else if (artikel?.dataset.artJudulEn) {
      document.title = en
        ? `${artikel.dataset.artJudulEn} | Insights PT Mesin Kasir Solo`
        : judulAsli;
    }
    tukarMeta('meta[name="description"]', deskripsiEn, en);
    tukarMeta('meta[property="og:title"]', judulEn, en);
    tukarMeta('meta[property="og:description"]', deskripsiEn, en);
    tukarMeta('meta[name="twitter:title"]', judulEn, en);
    tukarMeta('meta[name="twitter:description"]', deskripsiEn, en);
    tukarMeta('meta[property="og:image:alt"]', ogAltEn, en);
    tukarMeta('meta[name="twitter:image:alt"]', ogAltEn, en);
    tukarMeta('meta[property="og:locale"]', 'en_US', en);
    if (bagikan?.dataset.artJudulBagikanEn) {
      bagikan.dataset.artJudul = en
        ? bagikan.dataset.artJudulBagikanEn
        : judulBagikanAsli;
    }
  };

  terapkan();
  window.addEventListener('mks:lang', terapkan);
}
