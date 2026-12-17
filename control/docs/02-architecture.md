# Kasol Control — Arsitektur

Frontend **React 19 + TypeScript SPA** yang dibundle Bun dan disajikan
statis, dengan backend fungsi serverless Node dan database Supabase.
Empat belas menu (Analitik sampai Bantuan), login admin server-side, dan
proxy data ter-whitelist.

> **Diperbarui 2026-12-17.** Dokumen lama menggambarkan arsitektur vanilla
> ESM 3-layer (`js/app.js`, `app-state.js`, `storage.js`, 7 screen). Modul
> itu masih ada di folder `js/` sebagai legacy, tetapi `index.html` tidak
> memuatnya lagi. Satu-satunya file legacy yang masih hidup adalah
> `js/license-core.js`, diimpor server-side untuk HMAC lisensi.

---

## 🏛️ Lapisan

```
┌──────────────────────────────────────────────────────────────────┐
│ Browser                                                          │
│  index.html                                                      │
│    └─ design/theme.css   (hasil salin design-src/theme.css)      │
│    └─ design/app.js      (bundle Bun dari design-src/main.tsx)   │
│         ├─ React 19 + TSX        design-src/App.tsx dkk.        │
│         ├─ TanStack React Query  cache data, invalidasi simpan   │
│         └─ design-src/api.ts     login, token, proxy, bootstrap  │
│  sw.js  service worker network-first, precache aset inti         │
└───────────────┬──────────────────────────────────────────────────┘
                │ same-origin /api/*
┌───────────────▼──────────────────────────────────────────────────┐
│ Server                                                           │
│  Produksi: fungsi serverless Vercel di api/                      │
│  Lokal:    server.js port 8082, route yang sama                 │
│    login/logout/token   sesi admin (cookie HttpOnly + token)     │
│    rest                 proxy Supabase ter-whitelist             │
│    license              lisensi HMAC (js/license-core.js)        │
│    ai-*                 asisten AI, uji provider, variasi        │
│    cloudinary-sign      tanda tangan upload gambar               │
│    social-fb/oauth      posting & OAuth Meta                     │
│    _*.js                modul bersama kedua lingkungan           │
└───────────────┬──────────────────────────────────────────────────┘
                │ service role, server-side saja
┌───────────────▼──────────────────────────────────────────────────┐
│ Supabase produksi — sumber kebenaran katalog, klien/mitra,       │
│ lisensi, pesanan, referral, konten, Grow Up, analitik            │
└──────────────────────────────────────────────────────────────────┘
```

Bukan Next.js/Astro/Vite: tidak ada framework server-render dan tidak ada
dev server bundler. Build hanya satu langkah Bun (lihat
[`07-setup-deploy.md`](07-setup-deploy.md)).

---

## 🖥️ Frontend (`design-src/`)

| File | Peran |
|---|---|
| `main.tsx` | React root, `QueryClientProvider`, viewport toast |
| `App.tsx` | Shell, konstanta `MENUS` (14 menu), gerbang login, layar-layar |
| `api.ts` | Sesi admin, proxy `/api/rest`, bootstrap tabel, mutasi domain |
| `controls.tsx` | Kontrol form custom pengganti bawaan browser |
| `toast.tsx` | Toast custom melayang di tengah layar |
| `sheet-footer.tsx` | Portal aksi modal ke footer sheet |
| `KopiCms.tsx`, `cms/` | CMS blueprint Ide Bisnis |
| `legal.tsx`, `legal-content.ts` | Editor legal; konten dibangkitkan script build |
| `cloudinary.ts` | Upload gambar ke Cloudinary |
| `blueprint-sync.ts` | Sinkronisasi katalog blueprint dan isu sinkron |
| `contact-write.ts` | Tulis kontak/outreach, kontak tambahan maks 10 |
| `assistant-config.ts` | Definisi konfigurasi Asisten Mitra & Ide Bisnis |
| `grow-up-job-seekers.ts`, `grow-up-reply-templates.ts` | Data dan template Grow Up |
| `theme.css` | Token warna, tema, seluruh styling |

Keputusan UI yang mengikat ada di [`../AGENTS.md`](../AGENTS.md): ukuran
modal tetap dengan header/footer sticky dan hanya `.sheet-body` yang
scroll, satu font Plus Jakarta Sans, kartu tanpa tombol Ubah, semua
kontrol bawaan browser diganti custom.

### Data dan cache

- `api.ts` mengambil bootstrap banyak tabel lewat proxy, lalu React Query
  menyimpan cache-nya.
- QueryClient sengaja tanpa refetch otomatis saat fokus/reconnect/mount
  (`staleTime` 60 detik, retry 1). Data segar lewat tombol Muat ulang dan
  invalidasi sesudah simpan, supaya halaman tidak terasa refresh sendiri.
- Token sesi hanya di memori modul `api.ts`; cookie sesi HttpOnly membuat
  refresh tidak meminta kata sandi lagi sampai Keluar.

### Styling

`theme.css` berisi CSS custom properties dan kelas sendiri untuk enam
tema: `neon-cyan` (default), `neon-oranye`, `neon-ungu`, `neon-hijau`,
`dark`, `light`. Pilihan tema disimpan di `localStorage` perangkat.

Baris `@import "tailwindcss"` di awal `design-src/theme.css` dibuang oleh
script build sebelum disalin ke `design/theme.css`, dan tidak ada
`@apply`/`@tailwind` di file itu. Jadi Tailwind tidak ikut menentukan
tampilan; jangan menulis utility class Tailwind mengharapkannya bekerja.

---

## 🔌 Backend (`api/` dan `server.js`)

Route publik (file tanpa awalan `_` di `api/`):

| Route | Fungsi |
|---|---|
| `POST /api/login` | Cek kata sandi admin dari env, terbitkan cookie sesi |
| `POST /api/logout` | Hapus cookie sesi |
| `GET /api/token` | Token sesi untuk admin yang sudah login |
| `POST /api/rest` | Proxy Supabase: whitelist tabel/RPC, mask secret, gate sesi |
| `POST /api/license` | Operasi lisensi HMAC |
| `POST /api/ai-asisten` | Endpoint widget asisten (Mitra/Ide Bisnis) |
| `POST /api/ai-test` | Uji koneksi provider AI |
| `POST /api/ai-variasi` | Variasi materi dengan AI |
| `GET/POST /api/cloudinary-sign` | Status dan tanda tangan upload Cloudinary |
| `POST /api/social-fb` | Executor posting Facebook |
| `GET/POST /api/social-oauth` | OAuth Meta |

Modul bersama berawalan `_` (`_auth.js`, `_gate.js`, `_token.js`,
`_ai-core.js`, `_assistant-config.js`, `_cloudinary-core.js`,
`_payment-settings.js`, `_receipt-path.js`, `_social-*-core.js`, dll.)
dipakai fungsi Vercel dan `server.js` lokal supaya logika tidak dobel.

Parity lokal/produksi yang wajib dijaga:

- Whitelist tabel `/api/rest` ada di dua tempat: `ALLOWED_REST_TABLES` di
  `api/rest.js` dan `allowedTables` di `server.js`. Tabel/RPC baru harus
  masuk keduanya. Guard: `npm run check:parity` (bagian pemindaian tabel
  terpakai pada script itu masih membaca `js/` legacy, bukan
  `design-src/api.ts` — periksa manual tabel baru di `api.ts`).
- Route baru di `api/` perlu padanan di `server.js` agar preview lokal
  sama dengan produksi.

---

## 🔄 Alur data

```
1. Browser membuka index.html → design/app.js (React)
2. api.ts meminta GET /api/token
     401 → gerbang login tampil
     200 → token sesi disimpan di memori
3. Login: POST /api/login { password }
     server membandingkan dengan CONTROL_ADMIN_PASSWORD (env),
     memasang cookie sesi HttpOnly, rate limit percobaan
4. Data: POST /api/rest { method, path, data, headers }
     header x-session-key = token sesi
     server memeriksa sesi, whitelist tabel/RPC, lalu meneruskan
     ke Supabase dengan service role dan menyamarkan secret respons
5. Simpan: mutasi React Query → /api/rest → invalidasi cache terkait
```

Konsekuensi penting: **preview lokal menulis data produksi** karena
proxy lokal menunjuk Supabase yang sama. Tidak ada database contoh.

Aturan katalog yang ditegakkan tampilan: produk tayang/dijual hanya bila
`products.status='live'` **dan** `visible=true` **dan** `active=true`.
Harga kosong berarti belum ditetapkan, bukan gratis, dan katalog tidak
di-hardcode di kode.

---

## 🔐 Lisensi

- Lisensi menempel **Akun Kasol** (WhatsApp + PIN), dikelola dari Katalog
  dan alur klien/pesanan; tidak ada menu Lisensi terpisah.
- HMAC-SHA256 di `js/license-core.js` (legacy yang masih hidup), diimpor
  `api/license.js` dan `server.js`.
- Jumlah perangkat tidak dibatasi, tetapi perangkat dicatat/dipantau
  (`license_devices`). Jumlah pengguna mengikuti `products.max_users`
  (kosong = tanpa batas).
- Detail: [`04-license-system.md`](04-license-system.md).

---

## 🕰️ Legacy

`js/` selain `license-core.js`, `style.css`, dan `dexie.min.js` adalah
frontend generasi vanilla ESM. File-file itu tidak dirujuk `index.html`,
`design-src/`, atau `vercel.json` sebagai entry, jadi mengubahnya tidak
mengubah Control yang tampil. `npm run check:imports` masih menjaga
larangan query string pada import modul di `js/`.

Jangan menghapus legacy tanpa keputusan pemilik: sebagian dokumen topik
dan guard masih merujuknya, dan `license-core.js` masih dipakai produksi.

---

## 🔧 Keputusan teknis saat ini

| Keputusan | Alasan/keadaan |
|---|---|
| React 19 + TSX, bundle Bun | Satu bundle statis `design/app.js`; tanpa framework SSR |
| TanStack React Query | Cache dan invalidasi data; refetch otomatis dimatikan |
| CSS custom, bukan utility Tailwind | Import Tailwind dibuang saat build; token di `theme.css` |
| Proxy `/api/rest` ter-whitelist | Service role tidak pernah sampai browser; secret dimask |
| Sesi cookie HttpOnly + token memori | Refresh tanpa login ulang; token tidak persisten |
| `server.js` meniru route Vercel | Preview lokal asli, data produksi sama, port 8082 |
| Deploy manual via hook | `git.deploymentEnabled: false`; push tidak men-deploy |
| PWA network-first | Aset baru tidak terhalang cache lama; token cache tetap dinaikkan |
