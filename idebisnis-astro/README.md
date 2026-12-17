# Ide Bisnis by KasirSolo — Astro

Migrasi website Ide Bisnis (`idebisnis.kasirsolo.com`) dari aplikasi
React hash-routing ke **Astro static** supaya halaman publik punya
HTML asli per URL (SEO), sementara bagian privat/interaktif tetap
React sebagai island. Pemilih tema 4 palet (Neon/Tenang/Hangat/
Gelap Premium), default pengguna baru Hangat terang, branding
logo PT Mesin Kasir Solo.

**Status 2026-12-16: LIVE. Folder `idebisnis-astro/` di repo
kasol branch `preview` + `main` (merge PR #3), proyek Vercel
`idebisnis-astro` Preview branch `preview` / Production branch
`main`, Production terdeploy dan `idebisnis.kasirsolo.com`
cutover dari React ke Astro (alias dipindah; pemasangan domain
di proyek React lama belum dilepas).** Ringkasan anti-bounce React sudah diporting
(CTA preview Bab 1–2 di tab Ringkasan detail + ringkasan checkout
stabil berkode unik reservasi server). Rencana Vercel satu proyek
Preview branch untuk uji + Production branch untuk LIVE ada di
`docs/VERCEL-PREVIEW-PRODUCTION.md`, semua tahapnya menunggu
perintah eksplisit pemilik. Data katalog/harga/pembayaran tetap di
Supabase Control (tidak hardcode harga/QRIS/rekening/promo), sesi =
Supabase Auth browser + Edge Function `ide-bisnis-orders` /
`ide-bisnis-learning`, service-role key tidak pernah ada di website.

## Arsitektur

- `astro.config.mjs` — `output: "static"`, `site:
  https://idebisnis.kasirsolo.com`, integrasi React,
  `trailingSlash: "always"`, `build.format: "directory"` (URL bersih
  `/katalog/`, bukan `/katalog.html`). Alias `@/` -> `src/`.
- `src/layouts/BaseLayout.astro` — `<head>` SEO lengkap
  (title/description/canonical/OG/Twitter/JSON-LD slot + prop
  `jsonLd`, prop `noindex` untuk halaman privat), theme-init
  anti-flash, redirect hash lama, shell header/footer.
- `src/components/shell/` — `Header.astro` (logo + teks IdeBisnis by
  KasirSolo, nav, toggle tema, tombol akun; nav yang sama menjadi
  bottom nav tetap di mobile ≤900px, parity React) dan
  `Footer.astro` (final: satu baris tengah `FAQ · Syarat &
  Ketentuan · Kebijakan Refund · Kebijakan Privasi`, tanpa brand/
  Katalog/Kalkulator/Akun Kasol).
- `src/styles/theme.css` — salinan `theme.css` React; kepala file
  disesuaikan karena proyek ini tidak memasang Tailwind (lihat
  komentar di file). `src/styles/shell.css` — cerminan aturan nav/
  footer untuk anchor + footer final + ikon toggle. Tombol kembali
  pink (`.btn-back`) dan Keluar gradasi merah (`.btn-logout`) ada di
  `theme.css` seperti sumber.
- `src/data/**` — data blueprint/bab/template/legal (tim B).
- `src/pages/**` + `src/components/public/**` — halaman publik (tim
  C). `src/islands/**` + halaman privat — island React (tim D).
- `public/` — logo asli, favicon 16/32, apple-touch 180, ikon PWA
  192/512/maskable (PNG dari logo asli, hanya ukuran/sudut/latar
  safe-zone yang diolah), `og-default.png` 1200×630,
  `manifest.webmanifest`, `robots.txt`, `theme-init.js`.
- `src/pages/sitemap.xml.ts` — sitemap halaman publik saja.

Tema: default pengguna baru Hangat terang (keputusan pemilik
2026-12-17); pilihan palet
tersimpan di localStorage `idebisnis-palette`, mode terang/gelap
di kunci lama `idebisnis-theme`. `public/theme-init.js` dimuat
sinkron di `<head>` sebelum paint.

## Rute

Publik (diindeks, masuk sitemap):

| URL | Isi |
|---|---|
| `/` | Beranda (anchor `#cara-kerja`, `#faq` tetap sah) |
| `/katalog/` | Katalog blueprint |
| `/blueprint/<slug>/` | Detail blueprint (6 slug di bawah) |
| `/kalkulator/` | Kalkulator Untung (`?blueprint=<slug>` preselect) |
| `/faq/` | FAQ |
| `/syarat/`, `/refund/`, `/privasi/` | Halaman legal |

Slug blueprint: `snack-box-rumahan`, `dimsum-frozen`, `kopi-gerobak`,
`laundry-kiloan`, `toko-kelontong`, `rosok-lapak`.

Privat (butuh Akun Kasol; `noindex` + diblokir `robots.txt`, tidak
masuk sitemap): `/saya/` (Blueprint Saya), `/masuk/`,
`/belajar/<slug>/`, `/template/<slug>/[<doc>/]`,
`/checkout/?slug=<slug>&paket=<paket>`.
Paket: `blueprint`, `blueprint_app`, `blueprint_app_template`.

Semua tautan internal dan canonical memakai garis miring di akhir,
konsisten dengan `trailingSlash: "always"`.

## Redirect hash lama

Tautan era React (`/#katalog`, `/#detail/...`) dipetakan script kecil
di `BaseLayout` (hanya berjalan di root `/`, memakai
`location.replace` supaya tidak menambah riwayat):

| Hash lama | URL baru |
|---|---|
| `#beranda` | `/` |
| `#katalog` | `/katalog/` |
| `#detail/<slug>` | `/blueprint/<slug>/` |
| `#detail/<slug>/<paket>` | `/blueprint/<slug>/?paket=<paket>` |
| `#detail/<slug>/template` | `/blueprint/<slug>/?tab=template` |
| `#detail/<slug>/<paket>/template` | `/blueprint/<slug>/?paket=<paket>&tab=template` |
| `#belajar/<slug>` | `/belajar/<slug>/` |
| `#template/<slug>[/<doc>]` | `/template/<slug>/[<doc>/]` |
| `#checkout/<slug>/<paket>` | `/checkout/?slug=<slug>&paket=<paket>` |
| `#blueprint-saya`, `#verifikasi` | `/saya/` |
| `#kalkulator[/<slug>]` | `/kalkulator/[?blueprint=<slug>]` |
| `#faq`, `#syarat`, `#refund`, `#privasi` | `/faq/`, `/syarat/`, `/refund/`, `/privasi/` |

Slug/paket tidak dikenal jatuh ke `/katalog/` (detail/checkout) atau
`/saya/` (belajar/template), bukan blueprint pertama
seperti fallback React. Anchor sah (`#cara-kerja`) dan hash tak
dikenal dibiarkan. Halaman detail (tim C) wajib membaca query
`paket`/`tab`, halaman kalkulator membaca `blueprint`.

## Jalankan lokal

```sh
cp .env.example .env   # isi PUBLIC_SUPABASE_URL + PUBLIC_SUPABASE_ANON_KEY
npm run dev            # http://127.0.0.1:13134
npm run check          # astro check
npm run build          # -> dist/
npm run preview        # http://127.0.0.1:13134
```

Tanpa env Supabase halaman publik tetap tampil; katalog, pembayaran,
login, pesanan, dan progress dilaporkan belum tersambung (tidak ada
data karangan). Catatan origin Edge Function sama seperti aplikasi
React: origin dev/preview/beta di luar baseline
`https://idebisnis.kasirsolo.com` wajib terdaftar di secret
`IDE_BISNIS_CORS_ORIGIN` / `ACCOUNT_CORS_ORIGIN`, kalau tidak
panggilan terautentikasi ditolak `origin_not_allowed`.

## Env

Astro hanya mengekspos variabel berprefiks `PUBLIC_` ke browser:
`PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY` (anon key publik
RLS, bukan secret). Nama lama deployment Vercel `SUPABASE_URL` /
`SUPABASE_ANON_KEY` (yang dipetakan `vite.config.ts` aplikasi React)
**belum** dipetakan di proyek ini dan sengaja tidak dibaca
`astro.config.mjs` sekarang. Saat cutover nanti, pilih salah satu
sebelum deploy pertama:

1. Tambahkan `PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY` di
   environment Vercel (nilai sama persis dengan yang lama), atau
2. Pasang pemetaan di `astro.config.mjs` (`vite.define` untuk
   `import.meta.env.PUBLIC_SUPABASE_URL` dari `process.env.SUPABASE_URL`,
   begitu pula anon key) — lalu uji build beta sebelum LIVE.

Jangan isi service-role key di mana pun di website ini.
