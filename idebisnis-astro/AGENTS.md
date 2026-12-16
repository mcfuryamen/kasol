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
- Status 2026-12-16: folder ini di repo kasol branch `preview`, proyek Vercel
  `idebisnis-astro` (Preview=`preview`, Production=`main`),
  Preview terdeploy; **Production belum dideploy, belum cutover**.
  Rencana Vercel satu proyek Preview branch (uji) + Production
  branch (LIVE) menunggu perintah eksplisit pemilik per tahap;
  `vercel.json` `git.deploymentEnabled: false` (auto-deploy mati,
  hemat kuota). Jangan commit/push/deploy tanpa perintah
  eksplisit pemilik.
