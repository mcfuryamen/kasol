/**
 * galeri-portofolio.ts — lapisan LOGIC galeri foto detail proyek.
 * Visual: components/GaleriProyek.astro (grid landscape + modal
 * custom). Di sini hanya keadaan modal: foto aktif, buka/tutup,
 * prev/next, tombol Esc/panah, klik latar, fokus kembali ke
 * thumbnail yang membuka. Tanpa dialog bawaan browser.
 *
 * Preview modal menampilkan gambar UTUH (full page) di wadah
 * scroll vertikal. Auto-scroll pelan HANYA untuk proyek website
 * halaman panjang: komponen menandai modal data-auto-scroll=
 * "panjang" (detail proyek ber-url), dan di sini auto-scroll
 * tetap diam bila capture tidak lebih tinggi dari wadah,
 * pengguna prefers-reduced-motion, atau sedang berinteraksi
 * (sentuh/klik/wheel/keyboard/manual scroll = jeda, lanjut lagi
 * sesudah beberapa detik diam). Galeri lain tidak auto-scroll.
 */
export function pasangGaleriPortofolio(): void {
  const galeri = document.querySelector<HTMLElement>('.pd-galeri');
  const modal = document.querySelector<HTMLElement>('.pd-modal');
  if (!galeri || !modal) return;

  const thumbs = [...galeri.querySelectorAll<HTMLButtonElement>('.pd-galeri-item')];
  const gambar = modal.querySelector<HTMLImageElement>('.pd-modal-img');
  const wadah = modal.querySelector<HTMLElement>('.pd-modal-scroll');
  const petunjuk = modal.querySelector<HTMLElement>('.pd-modal-hint');
  const keterangan = modal.querySelector<HTMLElement>('.pd-modal-caption');
  const hitungan = modal.querySelector<HTMLElement>('.pd-modal-count');
  const tombolTutup = modal.querySelector<HTMLButtonElement>('.pd-modal-tutup');
  const tombolPrev = modal.querySelector<HTMLButtonElement>('.pd-modal-prev');
  const tombolNext = modal.querySelector<HTMLButtonElement>('.pd-modal-next');
  if (!thumbs.length || !gambar) return;

  const bolehAutoScroll = modal.dataset.autoScroll === 'panjang';
  const gerakDikurangi = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let aktif = 0;
  let pembuka: HTMLButtonElement | null = null;

  /* ---------- auto-scroll preview halaman panjang ---------- */
  const KECEPATAN_PX_PER_DETIK = 52; // pelan, terbaca sambil jalan
  const JEDA_AWAL_MS = 900;
  const JEDA_BAWAH_MS = 2200;
  const LANJUT_SESUDAH_INTERAKSI_MS = 6000;
  let raf = 0;
  let timerMulai = 0;
  let timerLanjut = 0;
  let posisi = 0;
  let waktuTerakhir = 0;
  let jedaSampai = 0;
  let menulisScrollSendiri = false;

  const overflow = () =>
    wadah ? wadah.scrollHeight - wadah.clientHeight : 0;

  function hentikanAuto(): void {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (timerMulai) window.clearTimeout(timerMulai);
    timerMulai = 0;
    if (timerLanjut) window.clearTimeout(timerLanjut);
    timerLanjut = 0;
  }

  function langkahAuto(waktu: number): void {
    raf = 0;
    if (!wadah || modal!.hidden || gerakDikurangi()) return;
    const maks = overflow();
    if (maks <= 4) {
      if (petunjuk) petunjuk.hidden = true;
      return;
    }
    if (waktu < jedaSampai) {
      waktuTerakhir = waktu;
      raf = requestAnimationFrame(langkahAuto);
      return;
    }
    const delta = Math.min(64, waktu - waktuTerakhir || 16);
    waktuTerakhir = waktu;
    posisi = Math.min(maks, posisi + (KECEPATAN_PX_PER_DETIK * delta) / 1000);
    menulisScrollSendiri = true;
    wadah.scrollTop = posisi;
    menulisScrollSendiri = false;
    if (posisi >= maks) {
      // Sampai bawah: diam sebentar, kembali ke atas, ulangi.
      jedaSampai = waktu + JEDA_BAWAH_MS;
      posisi = 0;
      timerMulai = window.setTimeout(() => {
        if (!wadah || modal!.hidden) return;
        menulisScrollSendiri = true;
        wadah.scrollTop = 0;
        menulisScrollSendiri = false;
      }, JEDA_BAWAH_MS);
    }
    raf = requestAnimationFrame(langkahAuto);
  }

  function mulaiAuto(): void {
    hentikanAuto();
    // Label info scroll tampil setiap preview overflow (capture
    // panjang), walau auto-scroll mati/reduced-motion; capture
    // pendek utuh tanpa label.
    if (petunjuk) petunjuk.hidden = !wadah || modal!.hidden || overflow() <= 4;
    if (!bolehAutoScroll || !wadah || modal!.hidden || gerakDikurangi()) return;
    if (overflow() <= 4) return;
    posisi = wadah.scrollTop;
    jedaSampai = performance.now() + JEDA_AWAL_MS;
    waktuTerakhir = performance.now();
    raf = requestAnimationFrame(langkahAuto);
  }

  /** Interaksi pengguna: jeda auto-scroll, lanjut sesudah diam. */
  function jedaKarenaInteraksi(): void {
    if (!bolehAutoScroll || modal!.hidden) return;
    hentikanAuto();
    if (timerLanjut) window.clearTimeout(timerLanjut);
    timerLanjut = window.setTimeout(() => {
      if (!wadah || modal!.hidden) return;
      posisi = wadah.scrollTop;
      mulaiAuto();
    }, LANJUT_SESUDAH_INTERAKSI_MS);
  }

  if (wadah) {
    // Tanpa jeda hover: kursor diam di atas preview sesudah klik
    // tidak boleh memblokir auto-scroll (Amin 24 Des 2026 — gambar
    // jalan sendiri). Jeda hanya sentuh/klik/wheel/keyboard.
    wadah.addEventListener('pointerdown', jedaKarenaInteraksi);
    wadah.addEventListener('touchstart', jedaKarenaInteraksi, { passive: true });
    wadah.addEventListener('wheel', jedaKarenaInteraksi, { passive: true });
    wadah.addEventListener('keydown', jedaKarenaInteraksi);
    wadah.addEventListener(
      'scroll',
      () => {
        // Scroll manual = interaksi. Event scroll dari tulisan
        // auto-scroll sendiri datang async sesudah flag dilepas,
        // jadi kenali dari posisinya: masih di posisi auto = abaikan.
        if (menulisScrollSendiri || !raf) return;
        if (Math.abs(wadah.scrollTop - posisi) < 4) return;
        jedaKarenaInteraksi();
      },
      { passive: true },
    );
  }
  gambar.addEventListener('load', () => {
    if (!modal.hidden) mulaiAuto();
  });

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
    // Capture baru mulai dari atas halaman, lalu auto-scroll bila layak.
    hentikanAuto();
    posisi = 0;
    if (wadah) {
      menulisScrollSendiri = true;
      wadah.scrollTop = 0;
      menulisScrollSendiri = false;
    }
    if (!modal!.hidden) mulaiAuto();
  }

  function buka(indeks: number, dari: HTMLButtonElement): void {
    pembuka = dari;
    modal!.hidden = false;
    document.documentElement.classList.add('pd-modal-terbuka');
    tampilkan(indeks);
    tombolTutup?.focus();
  }

  function tutup(): void {
    hentikanAuto();
    if (petunjuk) petunjuk.hidden = true;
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
  // Swipe menyamping di modal (HP): geser kiri foto berikut, kanan
  // sebelum. Hanya bila dominan horizontal — geser vertikal adalah
  // scroll preview halaman panjang, bukan ganti foto.
  let sentuhX: number | null = null;
  let sentuhY: number | null = null;
  modal.addEventListener(
    'touchstart',
    (event) => {
      sentuhX = event.changedTouches[0]?.clientX ?? null;
      sentuhY = event.changedTouches[0]?.clientY ?? null;
    },
    { passive: true },
  );
  modal.addEventListener(
    'touchend',
    (event) => {
      const akhirX = event.changedTouches[0]?.clientX;
      const akhirY = event.changedTouches[0]?.clientY;
      if (sentuhX === null || akhirX === undefined) return;
      const geserX = akhirX - sentuhX;
      const geserY = sentuhY === null || akhirY === undefined ? 0 : akhirY - sentuhY;
      sentuhX = null;
      sentuhY = null;
      if (Math.abs(geserX) < 48 || Math.abs(geserX) < Math.abs(geserY) * 1.5) return;
      tampilkan(aktif + (geserX < 0 ? 1 : -1));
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
