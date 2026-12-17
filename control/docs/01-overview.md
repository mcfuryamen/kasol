# Kasol Control — Ringkasan Proyek

Dashboard internal untuk mengelola ekosistem Kasir Solo: analitik, katalog &
lisensi, klien & mitra, laporan, pembagian, notifikasi, Agent AI, pegawai,
kontak, konten web, Grow Up, dan pengaturan.

> **Diperbarui 2026-12-17** mengikuti kode lokal aktual. Versi sebelumnya
> dokumen ini menggambarkan frontend vanilla ESM 7 screen; frontend itu
> sudah digantikan React dan tidak lagi dimuat `index.html`. Riwayat
> perubahan ada di [`../CHANGELOG.md`](../CHANGELOG.md).

---

## 📋 Informasi Dasar

| Item | Detail |
|---|---|
| **Nama** | Kasol Control — Pusat Kendali Kasir Solo |
| **Tipe** | SPA React 19 + TypeScript, dibundle Bun |
| **Data/cache UI** | TanStack React Query 5 |
| **Styling** | CSS custom di `design-src/theme.css`, font Plus Jakarta Sans |
| **Backend** | Fungsi serverless Node di `api/` (Vercel); `server.js` untuk lokal |
| **Database** | Supabase produksi, diakses server-side lewat proxy `/api/rest` |
| **Auth** | Kata sandi admin dari env, cookie sesi HttpOnly, token sesi di memori |
| **Hosting** | Vercel, `framework: null`, output `.`, deploy manual via hook |
| **Port lokal** | 8082 (registry `../../CONTEXT.md`, jangan diganti) |
| **PWA** | `manifest.json` + service worker network-first (`sw.js`) |
| **Bahasa UI** | Indonesia, langsung ke pengguna tanpa narasi teknis |

Bukan Next.js, bukan Astro, bukan Vite. `@import "tailwindcss"` di
`design-src/theme.css` dibuang saat build; styling yang berlaku adalah CSS
custom di file itu.

---

## 🎯 Tujuan

Control adalah pusat kendali pemilik/tim Kasir Solo untuk:

1. **Memantau** pertumbuhan, antrean tindakan, laporan, pembagian, dan
   notifikasi.
2. **Mengelola katalog** software/hardware/jasa, lisensi, konten blueprint
   Ide Bisnis, dan request katalog mitra. Produk tayang hanya bila
   `status='live'`, `visible=true`, dan `active=true` di Supabase.
3. **Mengelola klien & mitra** — kontak terpadu, outreach, referral/fee,
   verifikasi pembayaran dan pesanan.
4. **Mengelola konten dan pertumbuhan** — Konten Web, Grow Up (antrean
   posting, bank materi, pencari kerja sampingan), Agent AI.
5. **Mengatur operasional** — pegawai, kontak/WhatsApp, pengaturan usaha,
   pembayaran, Otak AI Global, referral, keamanan, dan status data.

---

## 🧭 Menu

Empat belas menu sesuai konstanta `MENUS` di `design-src/App.tsx`:

- **Utama:** Analitik · Katalog · Klien & Mitra · Laporan · Pembagian ·
  Notifikasi
- **Pengelolaan:** Agent AI · Pegawai · Kontak · Konten Web · Grow Up ·
  Pengaturan · Status Data · Bantuan

Lisensi tidak punya menu terpisah; pengelolaannya berada di dalam Katalog
(modal produk) dan alur klien/pesanan.

---

## 🏗️ Struktur

```
control/
├── index.html          # Entry: design/theme.css + design/app.js, daftar SW
├── design-src/         # Sumber frontend React/TSX (edit di sini)
│   ├── main.tsx        #   React root + QueryClient
│   ├── App.tsx         #   Shell, MENUS, layar-layar
│   ├── api.ts          #   Login, token, proxy /api/rest, bootstrap data
│   ├── controls.tsx    #   Kontrol form custom
│   ├── toast.tsx       #   Toast custom
│   ├── sheet-footer.tsx
│   ├── KopiCms.tsx · cms/ · legal.tsx
│   ├── cloudinary.ts · blueprint-sync.ts · contact-write.ts
│   ├── assistant-config.ts · grow-up-*.ts
│   └── theme.css       #   Styling + tema
├── design/             # Hasil build Bun (jangan edit manual)
├── api/                # Fungsi serverless: login/token/rest/license/AI/dll.
├── server.js           # Server lokal port 8082, API same-origin
├── scripts/ · tests/   # Build legal, guard, seed, tes
├── docs/               # Dokumentasi ini
├── manifest.json · sw.js · vercel.json
└── js/ · style.css     # Legacy, tidak dimuat index.html
```

Pengecualian legacy: `js/license-core.js` masih diimpor server-side oleh
`api/license.js` dan `server.js`.

---

## 💾 Data & Keamanan

- Supabase adalah sumber kebenaran; frontend tidak memegang service role
  key. Semua baca/tulis lewat `/api/rest` yang ter-whitelist tabel/RPC dan
  menyamarkan secret pada respons.
- Preview lokal memakai repo asli dengan **data produksi yang sama**.
  Menyimpan/menghapus dari preview mengubah data produksi.
- Kata sandi admin berasal dari env `CONTROL_ADMIN_PASSWORD`, dicek
  server-side; nilainya tidak ditulis di dokumentasi atau kode frontend.
- Lisensi menempel Akun Kasol (WhatsApp + PIN). Perangkat dicatat/dipantau
  tanpa batas jumlah; pengguna dibatasi `products.max_users` (kosong =
  tanpa batas).
- `localStorage` hanya preferensi perangkat (mis. tema).

Detail: [`02-architecture.md`](02-architecture.md),
[`03-data-schema.md`](03-data-schema.md),
[`04-license-system.md`](04-license-system.md),
[`08-supabase-integration.md`](08-supabase-integration.md).

---

## 🚀 Quick Start

```bash
# dari root repo kasol
node control/server.js 8082
# buka http://127.0.0.1:8082, masuk dengan kata sandi admin dari env
```

Sesudah mengubah `design-src/`:

```bash
cd control
npm run build:design
```

Lalu naikkan token cache di `index.html` dan `CACHE_NAME` di `sw.js`.
Panduan lengkap: [`07-setup-deploy.md`](07-setup-deploy.md).

---

*Kasol Control — PT Mesin Kasir Solo*
