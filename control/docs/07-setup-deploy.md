# Kasol Control — Setup & Deploy

Panduan menjalankan, membangun, dan men-deploy Control: frontend React 19 +
TypeScript dibundle Bun, API serverless Node di Vercel, data Supabase
produksi lewat proxy `/api/rest`.

> **Diperbarui 2026-12-17.** Panduan lama ("modular ESM, tanpa build,
> login dinonaktifkan") sudah tidak berlaku. Sekarang ada langkah build
> Bun dan login admin server-side yang aktif.

---

## 🖥️ Menjalankan lokal

Port resmi Control adalah **8082** (registry di `../../CONTEXT.md`).
Jangan memakai port lain untuk preview resmi dan jangan mengubah registry
tanpa keputusan pemilik.

```bash
# dari root repo kasol
node control/server.js 8082
# buka http://127.0.0.1:8082
```

`server.js` menyajikan `index.html` + `design/` sekaligus route API
same-origin yang meniru fungsi serverless di `api/` (`/api/login`,
`/api/token`, `/api/rest`, `/api/license`, AI, Cloudinary, sosial).
Server bind ke `127.0.0.1` secara default. `CONTROL_HOST` hanya dipakai
dengan sengaja; jangan mengekspos endpoint admin ke LAN.

Static server polos tidak cukup untuk QA: tanpa handler `/api/*`,
gerbang login dan data tidak akan jalan.

### Prasyarat

- Node.js 18+ (engines root repo).
- Bun, untuk membangun ulang frontend.
- Env lokal berisi nama variabel di `../.env.example`. Server lokal
  membaca `control/.env.local`, lalu `../.secure.env` sebagai fallback.
  Nama yang relevan antara lain `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `CONTROL_ADMIN_PASSWORD`, `ADMIN_API_KEY`,
  serta opsional Facebook OAuth, Cloudinary, dan salt lisensi.
  **Nilai env tidak pernah di-commit dan tidak ditulis di dokumentasi.**

### Login

Login aktif. Kata sandi dimasukkan di gerbang login, diteruskan ke
`POST /api/login`, dan dicek server-side terhadap env
`CONTROL_ADMIN_PASSWORD` (fail-closed bila env kosong, ada rate limit).
Sesi berupa cookie HttpOnly; token sesi dari `GET /api/token` hanya
disimpan di memori browser. Keluar menghapus cookie sesi.

Mengubah kata sandi berarti mengubah env di lingkungan terkait (lokal,
beta, live) — bukan mengedit kode. Perubahan autentikasi berdampak
tinggi: laporkan rencana dan tunggu keputusan pemilik.

### Data preview = data produksi

Proxy lokal menunjuk Supabase produksi yang sama dengan LIVE. Preview
adalah repo asli lokal dengan data asli, bukan tiruan dan bukan data
contoh. Setiap Simpan/Hapus dari preview mengubah data produksi.

---

## 🔨 Membangun frontend

Sumber ada di `design-src/`; yang disajikan browser adalah hasil build
`design/app.js` dan `design/theme.css`. Keduanya ikut di-commit, jadi
build ulang wajib setiap `design-src/` berubah.

```bash
cd control
npm run build:design
```

Isi script `build:design` di `package.json`:

1. `node scripts/build-legal-content.mjs` — membangkitkan
   `design-src/legal-content.ts`.
2. `bun build design-src/main.tsx --minify --target=browser
   --outfile=design/app.js` — bundle React 19 + TypeScript + React Query.
3. Salin `design-src/theme.css` ke `design/theme.css` sambil membuang
   baris `@import "tailwindcss"`.

Sesudah build:

1. Naikkan token cache `design/app.js?v=…` dan `design/theme.css?v=…` di
   `index.html`.
2. Naikkan `CACHE_NAME` di `sw.js`.
3. Jalankan guard yang relevan:

```bash
npm run check:parity    # whitelist /api/rest lokal vs produksi
npm run check:imports   # guard import modul legacy js/
```

Catatan: `check:parity` memindai tabel terpakai dari `js/` legacy, bukan
`design-src/api.ts`. Tabel/RPC baru yang dipakai `api.ts` tetap harus
dimasukkan manual ke whitelist `api/rest.js` **dan** `server.js`.

Dependensi frontend dinyatakan di `control/package.json`
(`react`, `react-dom`, `@tanstack/react-query`); `control` adalah
workspace npm dari root repo.

---

## 🧩 Menambah/mengubah layar

1. Tambah/ubah komponen di `design-src/`; menu didefinisikan di konstanta
   `MENUS` pada `App.tsx` dan layar dirender dari state `view`.
2. Akses data lewat `design-src/api.ts`. Tabel/RPC baru masuk whitelist
   `api/rest.js` dan `server.js`, lalu `npm run check:parity`.
3. Route API baru dibuat sebagai file di `api/` **dan** padanannya di
   `server.js`, memakai modul bersama `_*.js` bila logikanya sama.
4. Kontrol form memakai komponen custom `controls.tsx`; aksi modal ke
   footer lewat `SheetFooter`; notifikasi lewat toast custom. Aturan UI
   tetap ada di [`../AGENTS.md`](../AGENTS.md).
5. Styling di `design-src/theme.css` (CSS custom, satu font Plus Jakarta
   Sans). Jangan mengandalkan utility Tailwind; import-nya dibuang build.
6. Build ulang, naikkan token cache + `CACHE_NAME`, uji di port 8082.

Jangan mengedit `design/app.js`, `design/theme.css`, atau frontend legacy
`js/`/`style.css` untuk mengubah tampilan; ketiganya bukan sumber.

---

## ☁️ Deploy Vercel

Pengaturan proyek:

| Item | Nilai |
|---|---|
| Root Directory | `control/` |
| Framework Preset | Other (`framework: null` di `vercel.json`) |
| Output Directory | `.` |
| Rewrite | Semua path non-`/api/` → `index.html` |
| Domain LIVE | `ctrl.kasirsolo.com` |
| Domain BETA | `ctrlbeta.vercel.app` |

`vercel.json` juga mengatur header keamanan (CSP termasuk
`frame-ancestors 'none'`, nosniff, referrer same-origin) dan cache
(`design/` mengikuti token versi, `sw.js` must-revalidate, manifest dan
aset immutable, `js/` no-store untuk legacy).

`.vercelignore` mengecualikan antara lain `node_modules`, `*.md`,
`docs/`, `.env*`, dan `js/env-loader.js` hasil generate.

### Aturan rilis

- **Push tidak memicu deploy.** `vercel.json` berisi
  `git.deploymentEnabled: false`. Deploy hanya lewat hook `manual-main`
  per proyek atas perintah eksplisit pemilik.
- Jangan disconnect Git dan jangan memakai `github.enabled: false`;
  hook deploy ikut hilang.
- Alur beta/live dan mirror mengikuti [`../../DEPLOYMENT.md`](../../DEPLOYMENT.md)
  serta aturan rilis [`../../CONTEXT.md`](../../CONTEXT.md). Rilis LIVE
  wajib perintah eksplisit pemilik per rilis; persetujuan perbaikan atau
  rilis BETA bukan izin LIVE.
- Kerja lokal dulu dan batch untuk menghemat kuota Vercel. "Lokal"
  berarti preview yang benar-benar terlihat pemilik.

### Checklist sebelum rilis

- [ ] `design-src/` berubah → `npm run build:design` sudah dijalankan
- [ ] Token cache `index.html` dan `CACHE_NAME` `sw.js` dinaikkan
- [ ] `npm run check:parity` lolos; whitelist lokal/produksi sama
- [ ] Tidak ada nilai env/secret/kata sandi di diff
- [ ] Uji lokal port 8082: login, menu yang berubah, simpan, responsif
- [ ] Ingat uji simpan mengubah data produksi
- [ ] Perintah deploy/LIVE eksplisit dari pemilik sudah ada

---

## 📂 Struktur deploy

```
control/
├── index.html            # Entry SPA
├── design/               # Bundle hasil build yang disajikan
├── design-src/           # Sumber React/TSX + theme.css
├── api/                  # Fungsi serverless + modul bersama _*.js
├── server.js             # Server lokal (tidak dipakai Vercel)
├── scripts/ · tests/     # Build/guard/seed/tes
├── docs/                 # Dokumentasi (dikecualikan dari deploy)
├── manifest.json · sw.js # PWA
├── vercel.json           # Framework null, rewrite, header, git deploy off
├── .vercelignore
└── js/ · style.css       # Legacy; hanya js/license-core.js dipakai server
```
