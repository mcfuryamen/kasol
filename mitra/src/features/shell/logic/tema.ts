/**
 * Logic Shell — toggle tema terang/gelap, pilihan tersimpan localStorage + cookie.
 */
// Toggle tema: berlaku untuk semua tombol [data-theme-toggle]
// (header publik + dashboard). Pilihan tersimpan.
document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', now);
    try { localStorage.setItem('mitra-theme', now); } catch { /* mode privat */ }
    try { document.cookie = 'mitra-theme=' + now + '; path=/; max-age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch { /* abaikan */ }
  });
});
