# Panduan agen — Ide Bisnis Astro

Baca `../CONTEXT.md`, `README.md` folder ini, dan
`docs/VERCEL-PREVIEW-PRODUCTION.md` sebelum mengubah app ini.
Port dev tetap **13134** (React Ide Bisnis 13133, Mitra Astro
13132, Company Astro 13131 — jangan ditukar).

- Proyek Astro toolchain lokal sendiri (pola `company/`/`mitra/`):
  `npm install` DI DALAM folder ini, jangan masuk workspace root
  tanpa keputusan pemilik.
- Katalog/harga/pembayaran/promo/pesanan/progress adalah data
  Control/Supabase: jangan hardcode harga, QRIS, rekening, kode
  promo, kode unik, atau status. Kode unik pembayaran direservasi
  server (`reserve_unique_code` Edge `ide-bisnis-orders`), browser
  tidak mengarang kode; total ringkasan = harga + kode unik persis
  sama sebelum masuk, sesudah masuk, dan di pesanan tercatat.
- Env hanya `PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY`
  publik (anon RLS). Service-role key tidak pernah ada di website.
  `.env` lokal tidak ikut commit.
- Ringkasan anti-bounce (2026-12-16): detail tab Ringkasan satu
  CTA "Baca Preview Gratis Bab 1–2" di bawah judul (HP: judul →
  foto → CTA → deskripsi ringkas), ringkasan checkout barisnya
  selalu terpasang setinggi aslinya (skeleton) sejak data dimuat
  sampai nominal/kode unik/total terisi — jangan kembalikan baris
  muncul-hilang yang menggeser tombol bayar.
- Semua objek bawaan browser (select, checkbox, radio, date/time,
  file upload, dialog/alert/confirm, kontrol native lain) wajib
  komponen custom, termasuk fitur baru.
- Status 2026-12-16: folder ini di repo kasol branch `preview` +
  `main` (merge PR #3, main 95455f6), proyek Vercel
  `idebisnis-astro` (Preview=`preview`, Production=`main`).
  **LIVE**: Production terdeploy dari main
  (dpl_CHpSDoaSwtNZdaevovru8acXRaEz) dan alias
  `idebisnis.kasirsolo.com` dipindah ke deployment itu
  (cutover dari React, atas perintah pemilik). Domain masih
  terpasang di proyek React lama `idebisnis` (konektor tidak
  bisa melepasnya): deploy Production berikutnya wajib
  assign_alias ulang sampai domain dipindah manual di
  dashboard. Default tema pengguna baru Hangat terang
  (keputusan pemilik 2026-12-17; pilihan tersimpan dihormati).
  Rencana Vercel satu proyek Preview branch (uji) + Production
  branch (LIVE) menunggu perintah eksplisit pemilik per tahap;
  `vercel.json` `git.deploymentEnabled: false` (auto-deploy mati,
  hemat kuota). Jangan commit/push/deploy tanpa perintah
  eksplisit pemilik.

- Dashboard Blueprint Saya (2026-12-16): layout rombakan ruang
  (hero gradasi, panel Tier bulan ini kanan, kode referral bawah
  sapaan + salin/bagikan, tab Blueprint Saya/Favorit/Referral &
  Fee, kartu grid 2 kolom, panel referral kompak) sudah diport ke
  `src/islands/mine.tsx` + CSS `.mine-dash` di akhir
  `src/styles/theme.css`; data asli server (pesanan/progress/
  favorit `toggle_favorite`/referral `referral_stats`), statistik
  belum terbaca tampil belum tersedia. Sesi/data contoh sudah
  dibersihkan dari ruang Muse juga: /saya/ + /checkout/ gerbang
  login Akun Kasol asli. Katalog/settings REST Supabase live dari
  origin mana pun (CORS `*` Auth/REST).
- CORS Preview + auto-deploy (2026-12-16): origin
  `https://idebisnis-astro-git-preview-mcfury.vercel.app` terdaftar
  di secret `IDE_BISNIS_CORS_ORIGIN` (nilai lama
  beta+127.0.0.1:13133+localhost:13133 dipertahankan persis),
  `ACCOUNT_CORS_ORIGIN`, dan `REFERRAL_CORS_ORIGIN` (beta
  dipertahankan); `ai-gateway` yang daftar originnya hardcoded
  di-deploy ulang dari sumber terdeploy yang sama + origin Preview
  + membaca env `IDE_BISNIS_CORS_ORIGIN`. Teruji preflight + POST
  dari origin Preview ke orders/learning/register/login/ai-gateway/
  referral-attribution: diterima (error tersisa auth/validasi),
  produksi+beta tetap, origin asing/`null` ditolak. Auto-deploy
  Git mati terverifikasi: `idebisnis-astro/vercel.json` branch
  `preview` memuat `git.deploymentEnabled:false`, Git tetap
  terhubung (deploy terakhir dari commit preview), deploy manual
  saja atas perintah pemilik. Login dashboard di ruang Muse
  statis lama tidak bisa (origin buram iframe), jadi ruang
  server-backed `ide-bisnis-astro-server` dibuat atas pilihan
  pemilik: build Astro lokal apa adanya, panggilan Supabase
  diteruskan transport server pola Mitra, tanpa sesi/data contoh.
  Navigasi ruang server terkonfirmasi sukses di layar pemilik
  2026-12-16 (router shell mencegat klik + render langsung,
  handler delegasi didedupe); dashboard sesudah login akun asli
  tampil. Statistik referral/tier dashboard dibaca RPC
  `referral_stats` (cadangan `account_my_ide_referral`), BUKAN
  aksi Edge `ide-bisnis-orders` — memanggil ke Edge membuat
  label "Belum terbaca". Ruang statis lama belum dihapus.
  `@vercel/analytics/astro` terpasang di `BaseLayout` (pola Mitra).

- Kode atomic (keputusan pemilik 2026-12-16, berlaku sekarang dan
  seterusnya): data, visual, dan logic dipisah jelas per lapisan.
  Data di `src/data/` (+ snapshot Supabase) dan helper murni di
  `src/lib/`; visual di `src/components/` (markup saja),
  `src/layouts/`, dan `src/styles/` (`theme.css` hanya manifes
  urutan lapisan `src/styles/layers/01..08` — urutan impor adalah
  kontrak cascade, jangan ditukar); logic di `src/scripts/`
  (perilaku komponen publik: asisten, kalkulator modal, kartu,
  bandingkan, katalog live, FAQ, legal, pencarian) dan
  `src/islands/` (aplikasi privat React). Komponen `.astro` tidak
  menanam script logic besar; cukup
  `<script>import "../../scripts/<nama>"</script>`. Halaman di
  `src/pages/` hanya komposisi + data halaman. Fitur baru mengikuti
  lapisan yang sama.

- Tracking perilaku (2026-12-16, sebelum iklan poster): 
  `src/scripts/tracking.ts` + `components/public/Tracking.astro`
  di BaseLayout semua halaman -> RPC Supabase
  `record_ide_bisnis_events` -> tabel `ide_bisnis_analytics_events`
  (RLS tanpa akses publik; baca admin Control saja via
  `ide_bisnis_analytics_summary`). Skema + kontrak baca Control di
  `docs/sql/ide-bisnis-analytics.sql`. Jangan catat PIN/password/
  WA mentah; kata cari tersanitasi; event host non-produksi
  ditandai `is_test`.

- Status Gratis per paket (keputusan pemilik 2026-12-17):
  saklar Gratis di Control menulis `packages.<key>.free`
  boolean eksplisit untuk tiap paket (blueprint/blueprint_app/
  blueprint_template/blueprint_app_template); nyala =
  `free:true` + harga kosong, mati = `free:false` + harga
  manual. Harga kosong tanpa `free:true` = belum diatur,
  paket tidak ditawarkan — BUKAN gratis. Status ini sumber
  tunggal label Gratis + pemicu gembok di semua permukaan
  (badge/filter katalog hanya Blueprint Saja gratis; opsi
  paket free tetap tampil; paket mana pun free membuka
  materi, paket template free membuka SOP penuh; preview
  Bab 1–2 + dokumen pertama tetap aturan umum). Jangan
  hardcode slug/harga kosong sebagai penentu kunci. Aturan
  yang sama di server `ide-bisnis-learning/entitlement.ts`
  (`isFreePackage`) + ai-gateway; lisensi aplikasi bundle
  tetap jalur pesanan terverifikasi/admin, belum terbuka
  otomatis dari paket +Aplikasi gratis.

- Materi dinamis tanpa deploy (keputusan pemilik 2026-12-17:
  "Buat dinamis, materi tayang tanpa deploy"): adapter
  `@astrojs/vercel` ISR ±300 detik (dilonggarkan 2026-12-27), `output: "static"` tetap;
  beranda/katalog/detail blueprint/belajar/template(+dokumen)/
  kalkulator/sitemap `prerender=false` membaca katalog + CMS
  tayang segar dari Supabase lewat `src/data/catalog-server.ts`
  (pola artikel Company). Blueprint/harga/status/kategori/
  featured baru yang tayang di Control tampil tanpa deploy;
  draft/non-visible/non-active tidak publik dan slug asing
  404. Snapshot `catalog-live.json` hanya cadangan bila
  Supabase tidak terjangkau — jangan kembalikan
  `getStaticPaths` dari snapshot untuk rute-rute itu, dan
  jangan render Bab 3+/SOP penuh ke respons publik (loader
  hanya menyalin preview Bab 1–2 + metadata dokumen; isi
  penuh jalur island/Edge sesudah verifikasi). Deploy hanya
  untuk perubahan kode/adapter/env, bukan materi.
