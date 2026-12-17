/**
 * galeri-portofolio.ts — lapisan LOGIC galeri foto detail proyek.
 * Visual: components/GaleriProyek.astro (grid landscape + modal
 * custom). Di sini hanya keadaan modal: foto aktif, buka/tutup,
 * prev/next, tombol Esc/panah, klik latar, fokus kembali ke
 * thumbnail yang membuka. Tanpa dialog bawaan browser.
 */
export function pasangGaleriPortofolio(): void {
  const galeri = document.querySelector<HTMLElement>('.pd-galeri');
  const modal = document.querySelector<HTMLElement>('.pd-modal');
  if (!galeri || !modal) return;

  const thumbs = [...galeri.querySelectorAll<HTMLButtonElement>('.pd-galeri-item')];
  const gambar = modal.querySelector<HTMLImageElement>('.pd-modal-img');
  const keterangan = modal.querySelector<HTMLElement>('.pd-modal-caption');
  const hitungan = modal.querySelector<HTMLElement>('.pd-modal-count');
  const tombolTutup = modal.querySelector<HTMLButtonElement>('.pd-modal-tutup');
  const tombolPrev = modal.querySelector<HTMLButtonElement>('.pd-modal-prev');
  const tombolNext = modal.querySelector<HTMLButtonElement>('.pd-modal-next');
  if (!thumbs.length || !gambar) return;

  let aktif = 0;
  let pembuka: HTMLButtonElement | null = null;

  function tampilkan(indeks: number): void {
    aktif = (indeks + thumbs.length) % thumbs.length;
    const thumb = thumbs[aktif];
    if (!thumb) return;
    gambar!.src = thumb.dataset.besar ?? '';
    const en = document.documentElement.getAttribute('data-lang') === 'en';
    const alt = en && thumb.dataset.altEn ? thumb.dataset.altEn : thumb.dataset.alt ?? '';
    gambar!.alt = alt;
    if (keterangan) {
      keterangan.dataset.artId = thumb.dataset.alt ?? '';
      if (thumb.dataset.altEn) keterangan.dataset.artEn = thumb.dataset.altEn;
      keterangan.textContent = alt;
    }
    if (hitungan) {
      hitungan.textContent =
        thumbs.length > 1 ? `${aktif + 1} / ${thumbs.length}` : '';
    }
    if (tombolPrev) tombolPrev.hidden = thumbs.length <= 1;
    if (tombolNext) tombolNext.hidden = thumbs.length <= 1;
  }

  function buka(indeks: number, dari: HTMLButtonElement): void {
    pembuka = dari;
    tampilkan(indeks);
    modal!.hidden = false;
    document.documentElement.classList.add('pd-modal-terbuka');
    tombolTutup?.focus();
  }

  function tutup(): void {
    modal!.hidden = true;
    document.documentElement.classList.remove('pd-modal-terbuka');
    pembuka?.focus();
  }

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', () => buka(i, thumb));
  });
  tombolTutup?.addEventListener('click', tutup);
  tombolPrev?.addEventListener('click', () => tampilkan(aktif - 1));
  tombolNext?.addEventListener('click', () => tampilkan(aktif + 1));
  // Klik latar (di luar gambar/kontrol) menutup modal.
  modal.addEventListener('click', (event) => {
    if (event.target === modal) tutup();
  });
  // Swipe menyamping di modal (HP): geser kiri foto berikut, kanan sebelum.
  let sentuhX: number | null = null;
  modal.addEventListener(
    'touchstart',
    (event) => {
      sentuhX = event.changedTouches[0]?.clientX ?? null;
    },
    { passive: true },
  );
  modal.addEventListener(
    'touchend',
    (event) => {
      const akhirX = event.changedTouches[0]?.clientX;
      if (sentuhX === null || akhirX === undefined) return;
      const geser = akhirX - sentuhX;
      sentuhX = null;
      if (Math.abs(geser) < 48) return;
      tampilkan(aktif + (geser < 0 ? 1 : -1));
    },
    { passive: true },
  );
  document.addEventListener('keydown', (event) => {
    if (modal.hidden) return;
    if (event.key === 'Escape') tutup();
    else if (event.key === 'ArrowLeft') tampilkan(aktif - 1);
    else if (event.key === 'ArrowRight') tampilkan(aktif + 1);
  });
}
