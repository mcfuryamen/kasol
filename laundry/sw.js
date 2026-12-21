// Service Worker — Kasir Solo Laundry
// Strategi (paritas kaki5 konvensi 8, diadaptasi ke laundry):
//   • /supabase.co            → network-only (API tidak pernah di-cache)
//   • version.json            → network-only (supaya overlay update tetap muncul)
//   • HTML                    → cache-first (navigasi tetap jalan saat offline)
//   • aset statis (JS/CSS/gambar) → cache-first dengan ignoreSearch + isi
//     runtime cache saat miss (sejak kaki5 v187: dulu network-first membuat
//     version.js ter-fetch segar tanpa OKE → overlay update tak pernah muncul;
//     jangan kembalikan ke network-first).
// TANPA skipWaiting otomatis — SW baru masuk status "waiting" dan baru aktif
// saat user klik OKE di overlay update (performForceUpdate mengirim pesan
// 'SKIP_WAITING'). Dulu skipWaiting membuat app self-update diam-diam.
// Rilis 1.0.2 / CACHE v3 (2026-12-06, Item 4):
//   • install TOLERAN (keputusan Item 4, opsi b): tiap aset di-precache
//     sendiri-sendiri dengan catch — satu aset 404 TIDAK lagi menggagalkan
//     seluruh install (cache.addAll gagal total bila satu aset 404).
//     Ini PENTING karena './dexie.min.js' masih BELUM ADA di working copy
//     (penempatan vendor menunggu pemilik, blocked Item 2): dengan addAll,
//     SW v3 pasti gagal install; dengan install toleran, SW v3 ter-install
//     dengan semua aset lain, dexie.min.js dilewati + dicatat di console.
//     Saat pemilik menempatkan dexie.min.js, file itu tetap ter-load dari
//     network (cabang aset statis mengisi runtime cache saat miss) dan ikut
//     precache pada bump versi berikutnya. JANGAN hapus entri dexie.min.js
//     dari CORE_ASSETS tanpa mencatatnya.
//   • CORE_ASSETS + './js/pwa.js' (modul baru Item 4), './js/license.js'
//     (barrel — diimpor purchase.js, sebelumnya tidak ikut precache),
//     './js/printer.js' (modul <script> di index.html, sebelumnya tidak
//     ikut precache), './assets/icon-192.png' + './assets/icon-512.png'
//     (ikon manifest, sebelumnya tidak ikut precache), './js/version.json'
//     (paritas kaki5; fetch-nya tetap network-only, jadi salinan cache ini
//     tidak pernah disajikan).
const CACHE_VERSION = 'v6';
const CACHE_NAME = `kasir-solo-laundry-${CACHE_VERSION}`;
const CORE_ASSETS = ['./', './index.html', './manifest.json', './assets/splash-1028.png', './assets/logo.svg', './assets/logo-kasirsolo.png', './assets/icon-192.png', './assets/icon-512.png', './js/version.js', './js/version.json', './js/update.js', './js/pwa.js', './js/laundry-license.js', './js/license.js', './js/license.logic.js', './js/license.sync.js', './js/license.ui.js', './js/quota.offline.js', './js/db.js', './js/helpers.js', './js/helpers.pure.js', './js/modal.js', './js/purchase.js', './js/kode-referral-form.js', './js/region-loader.js', './js/region.js', './js/settings.js', './js/sync.js', './js/supabase-config.js', './js/supabase.min.js', './js/account.js', './js/account.ui.js', './js/account-google.js', './js/backup.js', './js/sync.health.js', './js/storage-policy.js', './js/printer.js', './js/app-state.js', './js/app.js', './js/bantuan.js', './js/confirm.js', './js/kas.js', './js/kas.logic.js', './js/laporan.js', './js/menu.js', './js/nomor.js', './js/pos.js', './js/pos.logic.js', './js/pos.sync.js', './js/pos.ui.js', './dexie.min.js'];
// PERINGATAN (Item 2, 2026-12-06 — masih berlaku): './dexie.min.js' di atas
// WAJIB sudah ditempatkan pemilik (salin kaki5/dexie.min.js →
// laundry/dexie.min.js) SEBELUM Dexie bisa aktif — tanpa file itu tag
// <script src="dexie.min.js"> 404 dan initDexie() no-op (app tetap jalan di
// localStorage). Sejak Item 4 file yang belum ada TIDAK LAGI menggagalkan
// install SW (install toleran, lihat di bawah), tapi root .gitignore tetap
// butuh pengecualian '!laundry/dexie.min.js' (saat ini *.min.js di-ignore;
// kaki5/rosok/control/retail sudah punya pengecualian, laundry belum)
// supaya file vendor ter-track git saat ditempatkan — tanpa itu deploy =
// `Dexie is not defined` (peringatan CONTEXT.md).

// ── Install: precache shell assets (TOLERAN — Item 4, opsi b) ────────────────
// Tiap aset di-cache sendiri-sendiri; yang gagal (404) dilewati + dicatat,
// sisanya tetap ter-precache dan install tetap sukses. cache:'reload' →
// precache selalu ambil LANGSUNG dari network (bypass HTTP cache) supaya
// cache versi baru tidak berisi salinan basi (pola kaki5).
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      const jobs = CORE_ASSETS.map(u =>
        cache.add(new Request(u, { cache: 'reload' })).catch(err => {
          console.warn('[SW] Precache dilewati (aset belum ada?):', u, err && err.message ? err.message : err);
        })
      );
      return Promise.all(jobs);
    })
  );
});

// Tombol OKE di overlay update yang memicu aktifasi SW yang menunggu.
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

// ── Activate: clean old caches, take control immediately ─────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ── Fetch: smart strategy per resource type ──────────────────────────────────
self.addEventListener('fetch', event => {
  const { request } = event;

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // ── version.json: selalu network, tidak pernah dari SW cache ───────────────
  // Ini memastikan overlay update muncul tanpa bergantung pada timing SW update.
  // Tanpa ini, SW lama bisa serve version.json dari precache → overlay tidak muncul.
  if (request.url.includes('/version.json')) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  // ── API calls: network-only, no cache ─────────────────────────────────────
  if (request.url.includes('/supabase.co')) {
    event.respondWith(
      fetch(request).catch(() => {
        return new Response(JSON.stringify({ error: 'offline' }), {
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }

  // ── HTML pages: cache-first for offline navigation ────────────────────────
  if (request.headers.get('accept')?.includes('text/html') ||
      new URL(request.url).pathname.endsWith('/') ||
      new URL(request.url).pathname.match(/^[^ .]+\.(html)?$/)) {
    event.respondWith(
      caches.match(request).then(cached => {
        return cached || fetch(request).then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, clone)).catch(() => {});
          }
          return response;
        }).catch(() => {
          return caches.match('./index.html');
        });
      })
    );
    return;
  }

  // ── Static assets (JS, CSS, images): CACHE-FIRST ──────────────────────────
  // Cache-first: app lama tetap berjalan sampai user klik OKE; versi baru
  // berlaku hanya lewat aktifasi SW yang dipicu tombol OKE (SKIP_WAITING) +
  // reload. Miss (aset non-precache — mis. dexie.min.js yang ditempatkan
  // pemilik setelah SW v3 ter-install) → isi runtime cache untuk kunjungan
  // offline berikutnya.
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(cached => {
      // ignoreSearch: precache menyimpan URL tanpa '?v=NNN', halaman meminta
      // dengan query — tanpa ini app.js?v=3 MISS -> fetch fresh = self-update.
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.status === 200 && response.type === 'basic') {
          // Abaikan request dengan scheme yang tidak didukung Cache API
          // (mis. chrome-extension:// dari plugin browser) — tangkap rejection
          // agar tidak terjadi "Uncaught (in promise)" di console.
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone)).catch(() => {});
        }
        return response;
      });
    })
  );
});
