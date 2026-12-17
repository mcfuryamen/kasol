/**
 * Logic (atomic) halaman Semua Mesin Kasir (/hardware):
 * filter kategori, pencarian, urutan harga, panduan pilih,
 * modal detail + galeri foto. Visual di src/pages/hardware.astro,
 * data hardware dari Supabase site_content (build + segarkan-
 * hardware.ts saat halaman dibuka). Teks hitungan hasil dimiliki
 * logic ini (dwibahasa mengikuti <html lang>), bukan kamus i18n,
 * karena angkanya berubah tiap filter. Keadaan awal boleh dari
 * alamat: /hardware?kategori=<key> (kartu kategori mega menu
 * menaut ke sini), pola sama dengan ?kategori= halaman Artikel.
 */

type Urutan = 'katalog' | 'murah' | 'mahal';

export function pasangMesinKasir() {
  const grid = document.getElementById('hwGrid');
  if (!grid) return;
  const cards = () =>
    Array.from(grid.querySelectorAll<HTMLElement>('.hw-card'));
  const chips = Array.from(
    document.querySelectorAll<HTMLElement>('[data-hw-filter]'),
  );
  const sortBtns = Array.from(
    document.querySelectorAll<HTMLElement>('[data-hw-sort]'),
  );
  const search = document.getElementById('hwSearch') as HTMLInputElement | null;
  const empty = document.getElementById('hwEmpty');
  const count = document.getElementById('hwCount');

  let kategori = 'ALL';
  let kata = '';
  let urutan: Urutan = 'katalog';

  const terapkan = () => {
    const semua = cards();
    const terurut = [...semua].sort((a, b) => {
      if (urutan === 'katalog')
        return Number(a.dataset.index || 0) - Number(b.dataset.index || 0);
      const pa = Number(a.dataset.price || 0);
      const pb = Number(b.dataset.price || 0);
      return urutan === 'murah' ? pa - pb : pb - pa;
    });
    terurut.forEach((card) => grid.appendChild(card));

    let tampil = 0;
    let total = 0;
    semua.forEach((card) => {
      if (card.dataset.removed === '1') {
        card.hidden = true;
        return;
      }
      total++;
      const cocokKategori =
        kategori === 'ALL' || card.dataset.cat === kategori;
      const cocokKata =
        !kata || (card.dataset.search || '').includes(kata);
      const show = cocokKategori && cocokKata;
      card.hidden = !show;
      if (show) tampil++;
    });
    if (empty) empty.hidden = tampil > 0 || total === 0;
    if (count) {
      const en = document.documentElement.lang === 'en';
      count.textContent = en
        ? `Showing ${tampil} of ${total} machines`
        : `Menampilkan ${tampil} dari ${total} mesin`;
    }
    chips.forEach((chip) => {
      const aktif = chip.dataset.hwFilter === kategori;
      chip.classList.toggle('active', aktif);
      chip.setAttribute('aria-selected', aktif ? 'true' : 'false');
    });
    sortBtns.forEach((btn) => {
      const aktif = btn.dataset.hwSort === urutan;
      btn.classList.toggle('active', aktif);
      btn.setAttribute('aria-pressed', aktif ? 'true' : 'false');
    });
    // Label thumbnail modal mengikuti bahasa aktif.
    const en = document.documentElement.lang === 'en';
    document.querySelectorAll('.hw-thumbs').forEach((baris) => {
      baris
        .querySelectorAll<HTMLElement>('.hw-thumb-btn')
        .forEach((btn, i) =>
          btn.setAttribute('aria-label', en ? `Photo ${i + 1}` : `Foto ${i + 1}`),
        );
    });
  };

  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      kategori = chip.dataset.hwFilter || 'ALL';
      terapkan();
    }),
  );
  document
    .querySelectorAll<HTMLElement>('[data-hw-guide]')
    .forEach((btn) =>
      btn.addEventListener('click', () => {
        kategori = btn.dataset.hwGuide || 'ALL';
        terapkan();
        document
          .getElementById('katalog')
          ?.scrollIntoView({ behavior: 'smooth' });
      }),
    );
  search?.addEventListener('input', () => {
    kata = search.value.trim().toLowerCase();
    terapkan();
  });
  sortBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      const pilih = (btn.dataset.hwSort || 'katalog') as Urutan;
      urutan = urutan === pilih ? 'katalog' : pilih;
      terapkan();
    }),
  );
  window.addEventListener('mks:lang', terapkan);
  window.addEventListener('mks:hardware-segar', terapkan);

  // ---- Modal detail + galeri (delegasi: isi modal disegarkan
  // dari database, jadi handler tidak menempel ke node lama) ----
  let pemicuTerakhir: HTMLElement | null = null;
  const bukaModal = (id: string, pemicu: HTMLElement) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    pemicuTerakhir = pemicu;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal
      .querySelector<HTMLElement>('.hw-modal-close')
      ?.focus({ preventScroll: true });
  };
  const tutupModal = (modal: HTMLElement) => {
    modal.hidden = true;
    document.body.style.overflow = '';
    pemicuTerakhir?.focus({ preventScroll: true });
  };
  const geserGaleri = (modal: HTMLElement, dir: number) => {
    const img = modal.querySelector<HTMLImageElement>('.hw-stage-img');
    const thumbs = Array.from(
      modal.querySelectorAll<HTMLElement>('.hw-thumb-btn'),
    );
    if (!img || thumbs.length === 0) return;
    const cur = Math.max(
      0,
      thumbs.findIndex((t) => t.classList.contains('active')),
    );
    const next = (cur + dir + thumbs.length) % thumbs.length;
    thumbs.forEach((t, i) => t.classList.toggle('active', i === next));
    img.src = thumbs[next]?.dataset.src || img.src;
  };

  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const pembuka = target?.closest?.<HTMLElement>('[data-open]');
    if (pembuka) {
      bukaModal(pembuka.dataset.open || '', pembuka);
      return;
    }
    const penutup = target?.closest?.<HTMLElement>('[data-close]');
    if (penutup) {
      const modal = penutup.closest<HTMLElement>('.hw-modal');
      if (modal) tutupModal(modal);
      return;
    }
    const nav = target?.closest?.<HTMLElement>('.hw-nav');
    if (nav) {
      const modal = nav.closest<HTMLElement>('.hw-modal');
      if (modal) geserGaleri(modal, Number(nav.dataset.dir || 1));
      return;
    }
    const thumb = target?.closest?.<HTMLElement>('.hw-thumb-btn');
    if (thumb) {
      const modal = thumb.closest<HTMLElement>('.hw-modal');
      const img = modal?.querySelector<HTMLImageElement>('.hw-stage-img');
      modal
        ?.querySelectorAll('.hw-thumb-btn')
        .forEach((t) => t.classList.toggle('active', t === thumb));
      if (img && thumb.dataset.src) img.src = thumb.dataset.src;
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    document
      .querySelectorAll<HTMLElement>('.hw-modal:not([hidden])')
      .forEach(tutupModal);
  });

  // Filter awal dari alamat (?kategori=...): hanya diterima bila
  // cocok dengan chip yang ada, selain itu tetap ALL. Kategori
  // valid langsung menggulir ke katalog, seperti panduan pilih.
  const kategoriAwal = new URLSearchParams(location.search).get('kategori');
  const dariUrlValid =
    kategoriAwal !== null &&
    chips.some((chip) => chip.dataset.hwFilter === kategoriAwal);
  if (dariUrlValid) kategori = kategoriAwal;
  terapkan();
  if (dariUrlValid) {
    document
      .getElementById('katalog')
      ?.scrollIntoView({ behavior: 'smooth' });
  }
}
