# 📊 Kasol Control — Pusat Kendali Kasir Solo

Dashboard internal untuk mengelola ekosistem Kasir Solo: analitik, katalog &
lisensi, klien & mitra, laporan, pembagian, notifikasi, Agent AI, pegawai,
kontak, konten web, Grow Up, dan pengaturan.

> **Diperbarui 2026-12-17** mengikuti kode lokal aktual. Frontend Control
> sekarang **React**, bukan lagi vanilla ESM. Folder `js/` lama masih ada di
> repo, tetapi tidak dimuat oleh `index.html` (lihat
> [Kode lama](#-kode-lama-legacy)).

[![License](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)
[![Architecture](https://img.shields.io/badge/architecture-React%2019%20%2B%20TypeScript-blue.svg)](docs/02-architecture.md)
[![Design System](https://img.shields.io/badge/design-DESIGN.md-orange.svg)](DESIGN.md)

---

## 🧭 Menu saat ini

Empat belas menu, sesuai `MENUS` di `design-src/App.tsx`:

**Utama**

| Menu | Fungsi |
|---|---|
| Analitik | Pantau pertumbuhan dan antrean tindakan Kasir Solo |
| Katalog | Software, hardware, jasa layanan, lisensi, konten blueprint, request katalog mitra |
| Klien & Mitra | Klien, mitra, outreach, referral, verifikasi pesanan |
| Laporan | Pendapatan, pembayaran, pencairan, dompet mitra |
| Pembagian | Produk/blueprint yang dibagikan, pembagi, kanal, perangkat |
| Notifikasi | Notifikasi admin dan request katalog baru |

**Pengelolaan**

| Menu | Fungsi |
|---|---|
| Agent AI | Draft, tugas, dan bank materi Agent AI |
| Pegawai | Tim internal, lowongan, kandidat, akses Control |
| Kontak | Pesan masuk dan riwayat komunikasi WhatsApp |
| Konten Web | Teks, harga, dan status tampil halaman publik |
| Grow Up | Antrean posting, bank materi, pencari kerja sampingan hasil riset |
| Pengaturan | Profil usaha, pembayaran, Otak AI Global, referral, keamanan |
| Status Data | Periksa data terbaru dan muat ulang |
| Bantuan | Panduan singkat tiap menu |

---

## 🚀 Menjalankan lokal

Port resmi Control adalah **8082** (registry di `../CONTEXT.md`; jangan
diganti).

```bash
# dari root repo kasol
node control/server.js 8082
# buka http://127.0.0.1:8082
```

`server.js` adalah server lokal Node yang menyajikan frontend sekaligus
route API same-origin (`/api/login`, `/api/token`, `/api/rest`, dan
kawan-kawannya), meniru route serverless di `api/`. Server bind ke
`127.0.0.1` secara default; jangan mengekspos endpoint admin ke LAN.

Login memakai kata sandi admin dari env `CONTROL_ADMIN_PASSWORD` lewat
`POST /api/login`; sesi disimpan sebagai cookie HttpOnly dan token sesi
hanya di memori browser. Nilai kata sandi tidak ditulis di dokumentasi.

### Kebutuhan

- Node.js 18+ (engines di `package.json` root repo)
- Bun, hanya bila perlu membangun ulang frontend (lihat di bawah)
- Env lokal untuk API: nama variabelnya ada di `.env.example`
  (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
  `CONTROL_ADMIN_PASSWORD`, `ADMIN_API_KEY`, dan opsional Facebook
  OAuth/Cloudinary/lisensi). Server lokal membaca `control/.env.local`
  lalu `../.secure.env`. **Jangan commit nilai env apa pun.**

> ⚠️ **Data lokal = data produksi.** Proxy `/api/rest` membaca dan menulis
> Supabase produksi. Preview lokal memakai repo asli dengan data produksi
> yang sama — bukan data contoh. Hati-hati saat menyimpan/menghapus dari
> preview.

Static server polos (mis. `python -m http.server`) hanya menampilkan
kerangka UI; semua panggilan `/api/*` gagal, jadi tidak cukup untuk QA
fitur.

### Membangun ulang frontend

Sumber frontend ada di `design-src/`. Hasil build yang disajikan browser
adalah `design/app.js` + `design/theme.css`, dan keduanya ikut di-commit.

```bash
cd control
npm run build:design
```

Script itu menjalankan, berurutan:

1. `node scripts/build-legal-content.mjs` — membangkitkan
   `design-src/legal-content.ts` dari dokumen legal.
2. `bun build design-src/main.tsx --minify --target=browser
   --outfile=design/app.js` — membundle React + TypeScript.
3. Menyalin `design-src/theme.css` ke `design/theme.css` sambil membuang
   baris `@import "tailwindcss"`.

Sesudah build, naikkan token cache di `index.html`
(`design/app.js?v=…` dan `design/theme.css?v=…`) dan `CACHE_NAME` di
`sw.js`, supaya browser/PWA tidak menyajikan bundle lama.

---

## 📐 Arsitektur

**React 19 + TypeScript SPA**, dibundle Bun, disajikan statis; backend
adalah fungsi serverless Node di Vercel (dan `server.js` untuk lokal).
Bukan Next.js, bukan Astro, bukan Vite.

| Lapisan | Teknologi | Lokasi |
|---|---|---|
| UI | React 19.2.5 + React DOM, TSX | `design-src/` |
| Data/cache UI | TanStack React Query 5 | `design-src/main.tsx`, `design-src/api.ts` |
| Styling | CSS custom properties + kelas sendiri, satu font Plus Jakarta Sans | `design-src/theme.css` → `design/theme.css` |
| Bundler | Bun (`bun build`, minify, target browser) | script `build:design` |
| Entry | HTML statis memuat `design/app.js` | `index.html` |
| API produksi | Fungsi serverless Node | `api/` |
| API lokal | Server Node peniru route yang sama | `server.js` (port 8082) |
| Database | Supabase, diakses server-side lewat proxy `/api/rest` | env `SUPABASE_*` |
| PWA | Manifest + service worker network-first | `manifest.json`, `sw.js` |
| Hosting | Vercel, `framework: null`, output `.` | `vercel.json` |

Catatan soal Tailwind: `design-src/theme.css` memang diawali
`@import "tailwindcss"`, tetapi build membuang baris itu dan tidak ada
`@apply`/`@tailwind` di file tersebut. Jadi styling yang benar-benar
berlaku adalah CSS custom di `theme.css`, bukan utility Tailwind.

```
control/
├── index.html              # Entry: memuat design/theme.css + design/app.js, daftar SW
├── design-src/             # SUMBER frontend (edit di sini)
│   ├── main.tsx            #   React root + QueryClient
│   ├── App.tsx             #   Shell, menu, dan layar-layar Control
│   ├── api.ts              #   Lapisan data: login, token, proxy /api/rest, bootstrap
│   ├── controls.tsx        #   Kontrol form custom (pengganti bawaan browser)
│   ├── toast.tsx           #   Toast custom
│   ├── sheet-footer.tsx    #   Portal footer modal
│   ├── KopiCms.tsx, cms/   #   CMS blueprint Ide Bisnis
│   ├── legal.tsx           #   Editor legal
│   ├── cloudinary.ts       #   Upload gambar Cloudinary
│   ├── blueprint-sync.ts   #   Sinkronisasi katalog blueprint
│   ├── contact-write.ts    #   Tulis kontak/outreach
│   ├── assistant-config.ts #   Definisi konfigurasi asisten AI
│   ├── grow-up-*.ts        #   Data/template Grow Up
│   └── theme.css           #   Sumber styling + tema
├── design/                 # HASIL build (jangan edit manual)
│   ├── app.js              #   Bundle Bun dari design-src/main.tsx
│   └── theme.css           #   Salinan theme.css tanpa import Tailwind
├── api/                    # Fungsi serverless Vercel
│   ├── login.js · logout.js · token.js   # Sesi admin
│   ├── rest.js             #   Proxy Supabase (whitelist tabel/RPC, mask secret)
│   ├── license.js          #   Lisensi HMAC
│   ├── ai-asisten.js · ai-test.js · ai-variasi.js
│   ├── cloudinary-sign.js  #   Tanda tangan upload Cloudinary
│   ├── social-fb.js · social-oauth.js
│   └── _*.js               #   Modul bersama (auth, gate, token, AI, dll.)
├── server.js               # Server lokal port 8082, route API same-origin
├── scripts/                # Build legal, guard parity/import, seed, tes modul
├── tests/                  # Tes integrasi lisensi
├── docs/                   # Dokumentasi (00–18 + topik khusus)
├── manifest.json · sw.js   # PWA
├── vercel.json             # framework null, rewrite SPA, header keamanan/cache
└── js/ · style.css         # Kode lama — lihat bagian legacy di bawah
```

Alur data:

```
Browser (React)
  → POST /api/login        kata sandi admin → cookie sesi HttpOnly
  → GET  /api/token        token sesi (memori browser saja)
  → POST /api/rest         proxy ter-whitelist, header x-session-key
  → Supabase (service role, server-side saja)
```

React Query dikonfigurasi tanpa refetch otomatis saat fokus/reconnect/
mount; data segar diambil lewat tombol Muat ulang dan invalidasi sesudah
simpan, supaya halaman tidak terasa refresh sendiri.

---

## 🎨 Desain

- Satu keluarga font: **Plus Jakarta Sans**, termasuk kode/serial/nomor WA.
- Tema dipilih dari tombol palet dan disimpan di perangkat:
  `neon-cyan` (default), `neon-oranye`, `neon-ungu`, `neon-hijau`, `dark`,
  `light`. Token warna ada di `design-src/theme.css`.
- Semua kontrol bawaan browser diganti komponen custom lewat
  `design-src/controls.tsx`; pemberitahuan memakai toast custom
  `design-src/toast.tsx`.
- Aturan modal tetap (ukuran sheet, header/footer sticky, hanya body yang
  scroll, footer lewat portal `SheetFooter`) ada di `AGENTS.md` folder ini
  dan berlaku seterusnya.
- Kartu daftar entitas tanpa tombol Ubah; klik kartu membuka modal detail,
  aksi tinggal di dalam modal.

Spesifikasi token lama di [`DESIGN.md`](DESIGN.md) dan
[`docs/05-design-system.md`](docs/05-design-system.md) berasal dari era
`style.css`; bila bertentangan dengan `design-src/theme.css`, file
`theme.css` yang berlaku.

---

## 🗄️ Data

- **Supabase adalah sumber kebenaran.** Frontend tidak memegang service
  role key; semua baca/tulis lewat proxy `/api/rest` yang membatasi tabel
  dan RPC yang boleh diakses serta menyamarkan secret di respons.
- Produk tayang/dijual hanya bila ketiganya valid sekaligus di Supabase:
  `products.status = 'live'`, `products.visible = true`, dan
  `products.active = true`. Harga kosong berarti belum ditetapkan, bukan
  gratis. Katalog tidak boleh di-hardcode.
- Lisensi menempel Akun Kasol (WhatsApp + PIN). Jumlah perangkat tidak
  dibatasi (tetap dicatat/dipantau); jumlah pengguna mengikuti
  `products.max_users` (kosong = tanpa batas).
- `localStorage` hanya untuk preferensi perangkat (mis. tema), bukan
  sumber data bisnis.

Detail skema dan integrasi: [`docs/03-data-schema.md`](docs/03-data-schema.md)
dan [`docs/08-supabase-integration.md`](docs/08-supabase-integration.md).

---

## 🕰️ Kode lama (legacy)

`js/` (modul vanilla ESM), `style.css`, dan `dexie.min.js` adalah frontend
generasi sebelumnya. **`index.html` tidak memuatnya lagi** — mengedit file
di sana tidak mengubah tampilan Control.

Satu-satunya pengecualian: `js/license-core.js` masih diimpor server-side
oleh `api/license.js` dan `server.js` untuk HMAC lisensi. Jangan hapus
atau ubah file itu tanpa memeriksa kedua pemanggilnya.

Guard lama masih ada dan tetap berguna sebagian:

- `npm run check:imports` — melarang query string pada import modul di
  `js/` (era modul vanilla).
- `npm run check:parity` — memastikan whitelist tabel `/api/rest` di
  `api/rest.js` (produksi) dan `server.js` (lokal) sama. Catatan: bagian
  "tabel dipakai modul" pada script ini masih memindai `js/`, bukan
  `design-src/api.ts`.

---

## 🚢 Deploy

- Vercel project root directory `control/`, framework preset **Other**
  (`framework: null` di `vercel.json`), output directory `.`. Rewrite
  semua path non-`/api/` ke `index.html` (SPA), header CSP dan cache
  diatur di `vercel.json`.
- **Push tidak memicu deploy.** `vercel.json` berisi
  `git.deploymentEnabled: false`; deploy hanya lewat hook `manual-main`
  per proyek atas perintah eksplisit pemilik. Jangan disconnect Git dan
  jangan memakai `github.enabled: false` (hook ikut hilang).
- Alur beta/live dan mirror rilis mengikuti [`../DEPLOYMENT.md`](../DEPLOYMENT.md)
  dan aturan rilis di [`../CONTEXT.md`](../CONTEXT.md). Rilis LIVE wajib
  perintah eksplisit pemilik per rilis.
- Domain LIVE: `ctrl.kasirsolo.com`. Domain BETA: `ctrlbeta.vercel.app`.

Sebelum rilis: build ulang frontend bila `design-src/` berubah, naikkan
token cache + `CACHE_NAME`, jalankan guard, dan periksa tidak ada nilai
env/secret yang ikut ter-commit.

---

## 🔐 Keamanan

| Aspek | Keadaan sekarang |
|---|---|
| Auth admin | Kata sandi dari env `CONTROL_ADMIN_PASSWORD`, dicek server-side di `/api/login`, cookie sesi HttpOnly, rate limit login |
| Token sesi | Diterbitkan `/api/token` hanya untuk admin yang sudah login; di browser hanya di memori |
| Akses data | Proxy `/api/rest` ter-whitelist tabel/RPC; service role key hanya di server |
| Secret | Nilai env tidak pernah di-commit dan tidak ditulis di dokumentasi; `.vercelignore` mengecualikan `.env*`, `*.md`, dan `docs/` |
| Header | CSP `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin` di `vercel.json` |

Perubahan lisensi, autentikasi, data pelanggan, dan alur deploy berdampak
tinggi: laporkan bukti serta rencana dan tunggu keputusan pemilik
(lihat `AGENTS.md`).

---

## 🛠️ Pengembangan

### Mengubah atau menambah layar

1. Edit komponen di `design-src/` (layar utama ada di `App.tsx`; menu
   didefinisikan di konstanta `MENUS`).
2. Data baru lewat `design-src/api.ts`; tabel/RPC baru juga harus masuk
   whitelist `api/rest.js` **dan** `server.js`, lalu jalankan
   `npm run check:parity`.
3. Kontrol form memakai komponen custom di `controls.tsx`, bukan bawaan
   browser. Aksi modal dirender ke footer lewat `SheetFooter`.
4. `npm run build:design`, naikkan token cache di `index.html` dan
   `CACHE_NAME` di `sw.js`.
5. Uji lokal di port 8082. Ingat data yang tampil adalah data produksi.

### Checklist uji manual

- [ ] Login admin dan Keluar
- [ ] Analitik: KPI, antrean tindakan, analitik per produk
- [ ] Katalog: kartu, modal detail, lisensi di tab katalog, blueprint
- [ ] Klien & Mitra: kontak, outreach, referral, verifikasi pesanan
- [ ] Laporan, Pembagian, Notifikasi
- [ ] Agent AI, Pegawai, Kontak, Konten Web
- [ ] Grow Up: antrean posting, bank materi, pencari kerja
- [ ] Pengaturan dan Status Data
- [ ] Responsif HP/tablet/desktop, tema terang/gelap/neon
- [ ] Tidak ada error konsol

---

## 📚 Dokumentasi

| File | Isi |
|---|---|
| [`docs/00-ekosistem.md`](docs/00-ekosistem.md) | Peta ekosistem Kasir Solo |
| [`docs/01-overview.md`](docs/01-overview.md) | Ringkasan proyek dan struktur |
| [`docs/02-architecture.md`](docs/02-architecture.md) | Arsitektur frontend, API, dan alur data |
| [`docs/03-data-schema.md`](docs/03-data-schema.md) | Skema data |
| [`docs/04-license-system.md`](docs/04-license-system.md) | Sistem lisensi HMAC dan Akun Kasol |
| [`docs/05-design-system.md`](docs/05-design-system.md) | Design system (era `style.css`, lihat catatan di file) |
| [`docs/06-product-features.md`](docs/06-product-features.md) | Fitur produk |
| [`docs/07-setup-deploy.md`](docs/07-setup-deploy.md) | Setup lokal, build, dan deploy |
| [`docs/08-supabase-integration.md`](docs/08-supabase-integration.md) | Integrasi Supabase |
| [`docs/09-auto-license-qris.md`](docs/09-auto-license-qris.md) | Lisensi otomatis via QRIS |
| [`docs/10-license-purchase-automation.md`](docs/10-license-purchase-automation.md) | Otomasi pembelian lisensi |
| [`docs/11-auto-license-implementation.md`](docs/11-auto-license-implementation.md) | Implementasi lisensi otomatis |
| [`docs/12-agent-ai.md`](docs/12-agent-ai.md) | Modul Agent AI |
| [`docs/13-ide-bisnis-catalog.md`](docs/13-ide-bisnis-catalog.md) | Katalog Ide Bisnis |
| [`docs/14-validator-kode-universal.md`](docs/14-validator-kode-universal.md) | Validator kode universal |
| [`docs/15-atribusi-referral-otomatis.md`](docs/15-atribusi-referral-otomatis.md) | Atribusi referral otomatis |
| [`docs/16-grow-up-pencari-kerja.md`](docs/16-grow-up-pencari-kerja.md) | Grow Up pencari kerja |
| [`docs/17-cloudinary.md`](docs/17-cloudinary.md) | Gambar Cloudinary |
| [`docs/18-pemantauan-pembagian.md`](docs/18-pemantauan-pembagian.md) | Pemantauan pembagian produk/blueprint |
| [`AGENTS.md`](AGENTS.md) | Aturan agen dan UI tetap Control |
| [`CHANGELOG.md`](CHANGELOG.md) | Riwayat perubahan |

Dokumen topik khusus lain (legal, keamanan Ide Bisnis, migrasi SQL) ada di
folder `docs/` yang sama.

---

## 🤝 Kontribusi

- Kerja lokal dulu, batch, dan preview yang benar-benar terlihat pemilik.
- Jangan commit atau push tanpa perintah eksplisit pemilik; rilis LIVE
  butuh perintah eksplisit tersendiri per rilis.
- Kerjakan hanya lingkup yang diminta; temuan di luar lingkup dilaporkan
  sebagai saran.
- Jangan mengarang fitur, harga, status, atau data. Verifikasi dari kode
  dan Supabase sebelum mengklaim.

**Commit conventions:**

- `control: <subject>` — perubahan umum
- `control/docs: <subject>` — dokumentasi saja
- `control/design: <subject>` — frontend `design-src/`
- `control/api: <subject>` — fungsi serverless

---

## 📄 License

Proprietary — PT Mesin Kasir Solo

## 🔗 Links

- **Live:** https://ctrl.kasirsolo.com
- **Beta:** https://ctrlbeta.vercel.app
- **Aturan ekosistem:** [`../CONTEXT.md`](../CONTEXT.md)
- **Alur rilis:** [`../DEPLOYMENT.md`](../DEPLOYMENT.md)

---

**Built with ❤️ by PT Mesin Kasir Solo**
Kasol Control — Pusat Kendali Kasir Solo
