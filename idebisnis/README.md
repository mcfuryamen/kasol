# Ide Bisnis KasirSolo (`idebisnis/`)

Website Ide Bisnis (idebisnis.kasirsolo.com): katalog blueprint
bisnis siap implementasi + perbandingan blueprint, preview gratis
bab 1–2, belajar + checklist wizard + worksheet, perpustakaan
Template SOP per blueprint (dokumen pertama contoh terbuka, set
lengkap untuk paket +Template terverifikasi, editor salinan dokumen
termasuk paket itu), kalkulator modal/HPP, checkout QRIS/transfer +
kode promo, dan Blueprint Saya (upload bukti + konfirmasi
WhatsApp admin dari kontak Control) — satu Akun Kasol (WA + PIN)
yang sama dengan kaki5/mitra. Tema N2 neon cyan-magenta, gelap
default; branding logo PT Mesin Kasir Solo (header, favicon,
apple-touch-icon, manifest PWA + ikon di `public/`).

Porting penuh dari website artifact `ide-bisnis-kasirsolo`
(2026-12-11, disinkronkan ulang ke batch preview terbaru
2026-12-12 malam: FAQ, konten lengkap 7 blueprint termasuk
Ayam Geprek tampil, CMS tayang, favorit, referral, Mentor
Kasol gateway, sesi tersimpan). Tiga draft batch 2 (Es Teh
Jumbo, Seblak Prasmanan, Cuci Sepatu/Helm/Tas) berkasnya ada
di `src/` sebagai draf belum publik dan sengaja tidak diimpor
`data.ts`, jadi isinya tidak masuk bundle publik.
Aplikasi web mandiri Vite + React + TypeScript, workspace root
kasol-beta, port dev **13133** (registry `../CONTEXT.md`).

## Data: semua di Supabase Control, tanpa database lokal

- Katalog + harga: `site_content.ide_bisnis_catalog` (dikelola di
  Control, di dalam produk Ide Bisnis). Harga tidak hardcode.
- Pembayaran checkout: `settings.qris_url` + `settings.bank_info`
  yang sudah ada di Control. QRIS/rekening tidak hardcode.
- Login: Edge Function `account-register` (daftar) + Supabase Auth
  (masuk, email sintetis `<62xx>@accounts.kasirsolo.local` + PIN) +
  RPC `account_my_profile`. Sesi Supabase Auth disimpan browser
  (supabase-js, auto-refresh); JWT-nya dipakai ke Edge Functions.
- Pesanan / bukti bayar / kode promo: Edge Function
  `ide-bisnis-orders` (`validate_promo`, `create`, `list`,
  `upload_proof`, `proof_url`).
- Progress belajar + worksheet + salinan edit Template SOP: Edge
  Function `ide-bisnis-learning` (`get_state`, `save_worksheet`,
  `verify_checklist`, `unverify_checklist`, `save_template_edit`,
  `reset_template_edit`). Menyimpan worksheet tidak pernah menandai
  checklist selesai — hanya tombol akhir modal detail checklist
  (`verify_checklist`). Gerbang server: bab 1–2 preview gratis
  berurutan, bab berbayar hanya untuk pesanan `terverifikasi`,
  simpan/reset salinan template hanya pemilik paket +Template
  terverifikasi. Salinan edit mengikuti Akun Kasol antarperangkat
  (tabel `ide_bisnis_template_edits`, RLS default-deny); salinan
  lokal lama dimigrasikan sekali saat login bila server kosong.
  Kontrak lengkap: `../control/docs/13-ide-bisnis-catalog.md`.
- Service-role key tidak pernah ada di website ini; anon key hanya
  kunci publik RLS.

Konten bab/checklist/worksheet ada di `src/data.ts`,
`src/blueprint-chapters.ts`, dan berkas `src/*-content.ts` /
`src/*-worksheet.ts` per blueprint; dokumen Template SOP di
`src/blueprint-templates.ts` + `src/*-sop.ts` (+ unduh PDF
`src/template-pdf.ts`). Konten CMS berstatus tayang menimpa
konten bawaan lewat `src/cms-content.ts`.
Salinan hasil edit dokumen tersimpan di server mengikuti Akun
Kasol antarperangkat (Edge Function `ide-bisnis-learning`, gerbang
simpan/reset paket +Template terverifikasi ditegakkan server);
salinan lokal lama di perangkat dimigrasikan sekali saat login bila
server kosong untuk dokumen itu dan tidak dihapus diam-diam bila
gagal. Jumlah item checklist per bab wajib sinkron dengan Edge
Function `ide-bisnis-learning` bila outline berubah — hitungan
termasuk item checklist SDM tersinkron 2026-12-12.
Halaman legal Syarat & Ketentuan (`#syarat`), Kebijakan Refund
(`#refund`), dan Kebijakan Privasi (`#privasi`) tertaut dari footer
dan persetujuan ringkas checkout; kontak WhatsApp admin di halaman
itu dibaca dari pengaturan yang sama dengan tombol konfirmasi. Semua kontrol native browser diganti komponen custom
(keputusan pemilik 2026-12-11), termasuk fitur baru.

## Jalankan lokal

```sh
npm install        # dari root repo (workspace) atau di folder ini
cp .env.example .env   # isi VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
npm run dev        # http://127.0.0.1:13133
npm run build      # tsc --noEmit && vite build -> dist/
```

Tanpa env Supabase aplikasi tetap tampil, tetapi katalog,
pembayaran, login, pesanan, dan progress dilaporkan belum
tersambung (tidak ada data karangan).

Catatan origin: Edge Function `ide-bisnis-orders`,
`ide-bisnis-learning`, `ai-gateway`, dan `account-register`
hanya menerima
Origin yang terdaftar (baseline `https://idebisnis.kasirsolo.com`
+ localhost Control). Origin dev/preview/beta lain (termasuk
`http://127.0.0.1:13133`) wajib ditambahkan lewat secret Supabase
`IDE_BISNIS_CORS_ORIGIN` (orders + learning) dan
`ACCOUNT_CORS_ORIGIN` (daftar akun), pisah koma — tanpa itu
panggilan terautentikasi dari origin tersebut ditolak
`origin_not_allowed`.

## Deploy Vercel

- Root Directory: `idebisnis`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: bawaan Vercel (npm, workspace root terbaca dari
  `package.json` root repo bila root directory repo; bila root
  directory `idebisnis`, install di folder ini saja juga jalan
  karena dependensi app lengkap di `idebisnis/package.json`)
- Environment: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`
  (nama `SUPABASE_URL` + `SUPABASE_ANON_KEY` juga diterima,
  dipetakan `vite.config.ts`). Nilai dari proyek Supabase Control
  (mcfury) yang sama dengan katalog/pesanan; jangan isi
  service-role key.
- Routing hash (`#katalog`, `#detail/...`, `#belajar/...`,
  `#checkout/...`, `#blueprint-saya`) — tidak butuh rewrite SPA.
- Jalur rilis: BETA (`kasol-beta`) dulu; LIVE/domain hanya atas
  perintah eksplisit pemilik per rilis.
