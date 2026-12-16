/**
 * paginasi-portofolio.ts — lapisan LOGIC filter + paginasi /portfolio.
 * Visual: pages/portfolio.astro (chip filter + grup) dan
 * components/Paginasi.astro (tombol prev/next + nomor). Di sini hanya
 * keadaan (kategori terpilih + halaman aktif) dan penerapannya ke DOM:
 * kartu terfilter diiris maks MAKS_KARTU_PER_HALAMAN per halaman,
 * grup kategori tampil hanya bila ada kartu halamannya yang tampil,
 * ganti filter selalu kembali ke halaman 1.
 */
import {
  MAKS_KARTU_PER_HALAMAN,
  daftarNomorHalaman,
  hitungPaginasi,
} from './portofolio';

export function pasangPaginasiPortofolio(): void {
  const chips = document.querySelectorAll<HTMLButtonElement>('.pf-chip');
  const grups = document.querySelectorAll<HTMLElement>('.pf-grup');
  const kartu = [...document.querySelectorAll<HTMLElement>('.pf-grid .kp-card')];
  const nav = document.querySelector<HTMLElement>('.pf-paginasi');
  if (!chips.length || !kartu.length || !nav) return;

  const tombolPrev = nav.querySelector<HTMLButtonElement>('.pf-page-prev');
  const tombolNext = nav.querySelector<HTMLButtonElement>('.pf-page-next');
  const wadahNomor = nav.querySelector<HTMLElement>('.pf-page-nomor');
  const info = nav.querySelector<HTMLElement>('.pf-page-info');
  const seksi = document.getElementById('arsenal');

  let filter = 'ALL';
  let halaman = 1;

  const bahasaInggris = () => document.documentElement.lang === 'en';

  function render(): void {
    const cocok = kartu.filter(
      (k) => filter === 'ALL' || k.dataset.category === filter,
    );
    const pg = hitungPaginasi(cocok.length, halaman, MAKS_KARTU_PER_HALAMAN);
    halaman = pg.halaman;
    const tampil = new Set(cocok.slice(pg.mulai, pg.akhir));

    kartu.forEach((k) => {
      k.hidden = !tampil.has(k);
    });
    grups.forEach((grup) => {
      grup.hidden = ![...grup.querySelectorAll<HTMLElement>('.kp-card')].some(
        (k) => !k.hidden,
      );
    });

    // Satu halaman saja (mis. filter kategori kecil): paginasi sembunyi.
    nav!.hidden = pg.totalHalaman <= 1;
    if (tombolPrev) tombolPrev.disabled = pg.halaman <= 1;
    if (tombolNext) tombolNext.disabled = pg.halaman >= pg.totalHalaman;

    if (wadahNomor) {
      wadahNomor.replaceChildren(
        ...daftarNomorHalaman(pg.totalHalaman, pg.halaman).map((n) => {
          if (n === '…') {
            const elipsis = document.createElement('span');
            elipsis.className = 'pf-page-elipsis';
            elipsis.textContent = '…';
            elipsis.setAttribute('aria-hidden', 'true');
            return elipsis;
          }
          const tombol = document.createElement('button');
          tombol.type = 'button';
          tombol.className = n === pg.halaman ? 'pf-page-btn aktif' : 'pf-page-btn';
          tombol.textContent = String(n);
          tombol.setAttribute(
            'aria-label',
            bahasaInggris() ? `Page ${n}` : `Halaman ${n}`,
          );
          if (n === pg.halaman) tombol.setAttribute('aria-current', 'page');
          tombol.addEventListener('click', () => pindahHalaman(n));
          return tombol;
        }),
      );
    }

    if (info) {
      info.textContent =
        cocok.length === 0
          ? ''
          : bahasaInggris()
            ? `Showing ${pg.mulai + 1}–${pg.akhir} of ${cocok.length} projects`
            : `Menampilkan ${pg.mulai + 1}–${pg.akhir} dari ${cocok.length} proyek`;
    }
  }

  function pindahHalaman(tujuan: number): void {
    if (tujuan === halaman) return;
    halaman = tujuan;
    render();
    // Pengguna ada di bawah grid; bawa kembali ke atas daftar proyek.
    seksi?.scrollIntoView({ behavior: 'smooth' });
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      filter = chip.dataset.filter ?? 'ALL';
      halaman = 1;
      chips.forEach((c) => {
        c.classList.toggle('aktif', c === chip);
        c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
      });
      render();
    });
  });
  tombolPrev?.addEventListener('click', () => pindahHalaman(halaman - 1));
  tombolNext?.addEventListener('click', () => pindahHalaman(halaman + 1));
  // Label dinamis (info + aria nomor) mengikuti saklar bahasa.
  window.addEventListener('mks:lang', render);

  render();
}
