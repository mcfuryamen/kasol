/**
 * Bootstrap tema sebelum paint — file eksternal supaya cukup dengan
 * CSP `script-src 'self'` (tanpa inline script).
 * Bawaan mengikuti preferensi perangkat; pilihan pengguna tersimpan.
 */
try {
  var t = localStorage.getItem('mitra-theme');
  if (t !== 'light' && t !== 'dark') {
    t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', t);
} catch (e) {
  document.documentElement.setAttribute('data-theme', 'light');
}
