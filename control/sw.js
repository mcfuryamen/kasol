// Service Worker for Control Center Kasir Solo
// v38 (2026-09-20): alur WA satu sheet (komposer di detail kontak), halaman Agent
// kelola agent + susun tugas, filter sumber prospek, paket robustness g1+g2,
// impor 78 prospek wa_prospects.
// v46 (2026-12-11): kode promo di dalam produk Ide Bisnis.
// v45 (2026-12-11): Ide Bisnis jadi produk ekosistem di katalog; blueprint & verifikasi di dalam detail produknya.
// v44 (2026-12-11): sinkronisasi lisensi kaki5/Ide Bisnis sekali bayar seumur hidup.
// v43 (2026-12-06): Katalog — batas pengguna per akun (`products.max_users`)
// menggantikan kuota perangkat + saklar 🔒 kunci fitur (`products.gate`);
// tab CRM → 🕌 Masjid (baca-saja); link bukti pembayaran dikunci ke unit klien;
// tombol 🔐 "Siapkan Login" untuk akun Hub yang belum punya kredensial.
// Network-first SEMUA aset — cache lama tak menghalangi update (env-loader.js
// yang digenerate ulang tiap build).

const CACHE_NAME = 'kasir-control-v142';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/design/theme.css',
  '/design/app.js',
  '/manifest.json'
];

// Install - precache static assets (offline-ready)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS.map(url => new Request(url, { credentials: 'same-origin' }))))
      .then(() => self.skipWaiting())
  );
});

// Activate - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch - network first, fallback ke cache (offline), fallback Response valid
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip cross-origin requests
  if (url.origin !== location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request)
        .then((cached) => cached || new Response('', { status: 503, statusText: 'Offline' })))
  );
});

// Handle messages from clients
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});
