/**
 * Logic Bantuan — accordion tutorial/FAQ, pencarian filter, dan
 * tombol lompat ke tab dashboard terkait. Markup di
 * visual/BantuanPanel.astro; tidak mengakses data/server.
 */
let siap = false;

export function initBantuan(): void {
  if (siap) return;
  const panel = document.querySelector<HTMLElement>('[data-dpanel="bantuan"]');
  if (!panel) return;
  siap = true;

  const items = Array.from(panel.querySelectorAll<HTMLElement>('[data-bantuan-item]'));
  items.forEach((item) => {
    const btn = item.querySelector('.bantuan-q');
    const isi = item.querySelector<HTMLElement>('.bantuan-a');
    btn?.addEventListener('click', () => {
      const buka = !item.classList.contains('open');
      // Satu terbuka per daftar (tutorial dan FAQ terpisah).
      item.parentElement
        ?.querySelectorAll<HTMLElement>('[data-bantuan-item].open')
        .forEach((lain) => {
          lain.classList.remove('open');
          lain.querySelector('.bantuan-q')?.setAttribute('aria-expanded', 'false');
          const lainIsi = lain.querySelector<HTMLElement>('.bantuan-a');
          if (lainIsi) lainIsi.hidden = true;
        });
      if (buka) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        if (isi) isi.hidden = false;
      }
    });
  });

  // Tombol lompat: klik tab dashboard aslinya supaya perilaku sama.
  panel.querySelectorAll<HTMLButtonElement>('[data-bantuan-tab]').forEach((btn) =>
    btn.addEventListener('click', () => {
      document
        .querySelector<HTMLElement>(`[data-dtab="${btn.dataset.bantuanTab}"]`)
        ?.click();
    }),
  );

  // Pencarian: saring topik tutorial + FAQ, judul seksi ikut hilang
  // bila daftarnya kosong semua; keadaan kosong tampil jujur.
  const cari = panel.querySelector<HTMLInputElement>('#bantuanCari');
  const kosong = panel.querySelector<HTMLElement>('#bantuanKosong');
  cari?.addEventListener('input', () => {
    const q = cari.value.trim().toLowerCase();
    let tampil = 0;
    items.forEach((item) => {
      const cocok = !q || (item.textContent || '').toLowerCase().includes(q);
      item.hidden = !cocok;
      if (cocok) tampil++;
    });
    panel.querySelectorAll<HTMLElement>('[data-bantuan-seksi]').forEach((judul) => {
      const daftar = judul.nextElementSibling;
      const ada = daftar
        ? Array.from(daftar.querySelectorAll<HTMLElement>('[data-bantuan-item]')).some(
            (i) => !i.hidden,
          )
        : false;
      judul.hidden = !ada;
    });
    if (kosong) kosong.hidden = tampil > 0;
  });
}
