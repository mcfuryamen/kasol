# Demo Kasol — kontrak Control ↔ galeri

Keputusan Amin 26 Des 2026: proyek demo dikelola dari Control.
Editornya tab **Demo** di menu **Katalog** Control
(`design-src/demo-modul.tsx`, komponen `DemoTab`; urutan tab
Produk · Hardware · Jasa Layanan · Demo · Request — bukan menu
mandiri), satu sumber data tabel Supabase `demo_projects`.
Pencarian + tombol Tambah katalog disembunyikan saat tab Demo
karena editor punya pencarian dan form tambah sendiri; panel
editor tetap terpasang tersembunyi saat pindah tab supaya draf
tidak hilang dan daftar tidak diunduh ulang.

## Skema

- Tabel `public.demo_projects`, migrasi `docs/demo-projects.migration.sql`,
  seed 19 demo dari `katalog.json` repo demo-kasol di
  `docs/demo-projects.seed.sql`. Produksi Supabase
  `hhywrvedlwljawgxzpkq` sudah punya tabel ini: 19 baris tayang
  (urutan 1–19, Pasirmas urutan 19) dan
  kolom `paket_layanan` sudah ditambah + diisi pemetaan layanan
  (terverifikasi 27–28 Des 2026). Migrasi/seed idempoten
  (`if not exists` / `on conflict do nothing`); jalankan ulang hanya
  atas perintah Amin.
- Aturan satu Supabase banyak proyek: `project_id` wajib
  (`'kasol'` untuk Demo Kasol), setiap query memfilter `project_id`,
  RLS mengunci antarproyek. Unik per `(project_id, slug)`.
- Kolom mengikuti field `katalog.json` apa adanya dalam snake_case:
  `slug, judul, judul_tampil, domain, domain_en, kategori_katalog,
  kategori_filter[], copy_kartu, copy_kartu_en, copy_galeri, fitur[],
  fitur_kartu[], fitur_kartu_en[], hint[{komponen,komponenEn,teks,teksEn}],
  cover, cover_alt, cover_alt_en, hero_cover, hero_urutan, aksen,
  kata_kunci, kata_kunci_en, target_usaha, tautan`, ditambah kolom
  `paket_layanan` (penunjuk layanan untuk harga, di bawah) dan kolom
  legacy `paket`. `kata_kunci`
  kanonis **string pisah spasi** mengikuti katalog.json apa adanya
  (kolom text, bukan array); editor dan loader memperlakukannya string.
  Field katalog tak dikenal masuk kolom `extra` dan dipertahankan
  editor saat menyimpan. Field katalog tanpa kolom sendiri —
  `judulTampilEn`, `kategoriKatalogEn`, `copyGaleriEn`, `fiturEn`,
  `targetUsahaEn`, dan `jenis` (kosakata kanonis `demo-contoh` /
  `klien-nyata` — bukan `contoh`; kosong = belum ditandai dan
  galeri menampilkannya sebagai `demo-contoh`, nilai tak dikenal
  dipertahankan editor apa adanya) — tinggal di
  `extra` dan diedit editor tab Demo dari sana (fiturEn textarea
  satu per baris); menyimpan menulisnya balik ke `extra` tanpa
  menghapus `extra` lain. Ke-19 baris produksi + seed terisi field
  EN itu dari katalog (disinkron 28 Des 2026) dan `jenis` eksplisit:
  18 demo `jenis=demo-contoh`, Pasirmas `jenis=klien-nyata`.
  `katalog.json` repo demo 18 barisnya tanpa `jenis` (default
  galeri `demo-contoh`, Pasirmas `klien-nyata`) dan tidak diubah;
  seed menulis `jenis` eksplisit supaya hasil seed sama persis
  dengan DB produksi.
- **Harga kartu demo satu sumber dari Paketan Jasa** (keputusan Amin
  27 Des 2026: "isi dari kartu paket layanan. sesuaikan dengan
  layanan yang relevan. koordinasi dengan demo dan company. tiap
  harga paket diganti, harga di web demo juga harus ikut"). Demo
  tidak menyimpan angka harga sendiri; kolom `paket_layanan` text
  berisi slug layanan relevan di `site_content.paketanJasa`
  (`{paket:[{slug,judul,judulEn,tiers:[{nama,harga,
  hargaKesepakatan?,isi,isiEn,hari,revisi}],tayang,urutan,...}]}`,
  9 layanan; editornya Paketan Jasa di Control, dibaca Company).
  Harga Basic/Standard/Custom kartu demo = tier layanan yang
  ditunjuk, diturunkan saat tampil — ganti harga tier di Paketan
  Jasa, kartu demo ikut tanpa menyunting demo. Pemetaan 19 demo
  produksi/seed: `toko-online` (maison-elise, custom-jewelry,
  physical-products), `company-profile` (photo-editing, arini,
  kralovna, pasirmas), `sistem-kasir` (epos-bar, laundry-kiloan,
  bengkel-prima, apotek-sehat, sekolah-lms, arini-dashboard),
  `sistem-booking` (murid-mengaji, klinik-sehat, salon-barbershop,
  gym-fitness, hotel-penginapan, rental-mobil).
  Editor tab Demo: pemilih "Paket layanan relevan" (layanan tayang
  urut `urutan`; nilai lama tak dikenal / tidak tayang dipertahankan
  berlabel jelas) + pratinjau tier read-only. `paket_layanan` kosong
  = **belum ditetapkan, bukan gratis** — galeri jangan memberi label
  Gratis; tampilkan "Belum ditetapkan". Slug yang layanannya sudah
  tidak ada di paketanJasa = harga belum bisa ditampilkan, tampilkan
  apa adanya (bukan diam-diam kosong/gratis). Custom =
  `harga:null` + `hargaKesepakatan:true` di tier layanan →
  "Harga kesepakatan". Di editor tab Demo, paketanJasa dibaca dari
  bootstrap Control (baris `site_content` itu sudah ikut dimuat di
  sana, sumber yang sama dengan editor Paketan Jasa) dan diteruskan
  sebagai prop — tidak ada query terpisah/dobel. Sesudah harga
  Paketan Jasa disimpan, bootstrap diinvalidasi sehingga pratinjau
  harga turunan tab Demo ikut segar dalam sesi yang sama walau
  panelnya tetap terpasang tersembunyi.
- Kolom `paket` jsonb = **legacy** harga per demo lama
  (`[{nama, harga, hargaKesepakatan?, isi, isiEn}]`, produksi masih
  `[]` semua). Editor tidak lagi mengeditnya dan simpan menulisnya
  balik apa adanya (tidak dihapus diam-diam; `extra` termasuk
  `extra.paket` lama juga utuh). Galeri **mengabaikan** `paket` bila
  `paket_layanan` terisi.
- Kelola dari Control: `status` (`tayang` tampil di galeri, `draf`
  belum tampil, `arsip` disimpan tapi tidak tampil), `urutan`
  (urutan galeri, naik/turun dari kartu), `tipe` (`internal` folder
  demo sendiri, `rewrite` tautan luar) + `target_rewrite`
  (label editor netral "Target tautan/rewrite": rewrite bisa
  prototipe penawaran maupun website klien nyata seperti Pasirmas
  `https://pasirmas.vercel.app/` ber-`jenis=klien-nyata`, yang di
  kartu/modal editor berchip "Klien nyata", bukan prototipe),
  tambah/ubah/hapus (hapus dua langkah), cari + filter status.
- Control membaca/menulis lewat proxy admin `/api/rest`
  (whitelist `demo_projects` parity `api/rest.js` + `server.js`),
  dimuat malas hanya saat tab Demo pertama dibuka — tidak ikut bootstrap,
  supaya tidak menambah egress.
- RLS aktif, policy select `anon`/`authenticated` hanya
  `project_id='kasol' and status='tayang'`. Grant produksi
  diperbaiki 28 Des 2026: default privileges Supabase sempat
  memberi `anon`/`authenticated` ALL (termasuk
  insert/update/delete/truncate) karena migrasi awal hanya
  `grant select` tanpa revoke; sekarang `revoke all` lalu
  `grant select` saja untuk `anon`/`authenticated`, `service_role`
  ALL — tercatat di migrasi supaya tabel baru tidak mengulanginya.
  Baca anon REST terverifikasi 19 baris sesudah perbaikan.

## Konsumen galeri (sesi Demo) — opsi 1 dipilih

Keputusan koordinasi 26 Des 2026: **opsi 1, galeri membaca Supabase
langsung dengan fallback katalog** — yang sudah dikerjakan sesi
Demo baru sebatas **harga**; kartu galeri **belum** dari DB.
Control tidak mengubah galeri. Loader harga galeri **sudah ada di
lokal** (sesudah perbaikan QA): di-fetch malas saat modal Detail
pertama dibuka, bukan saat halaman galeri dimuat. Loader lokal
itu **belum dideploy**, jadi harga galeri live belum mengikuti
paketanJasa sampai galeri + Control dideploy atas perintah Amin.
Kontrak loader aktualnya:

1. Galeri demo.kasirsolo.com membaca anon key hanya dua query
   sempit untuk harga modal Detail (kolom eksplisit, bukan
   `select=*`, demi egress): `GET
   /rest/v1/demo_projects?select=slug,paket_layanan&project_id=eq.kasol&status=eq.tayang`
   **dan** `GET /rest/v1/site_content?select=value&key=eq.paketanJasa`
   (tanpa `limit=1`). Tidak ada query kolom penuh kartu, tidak ada
   pemetaan snake_case kartu, dan tidak ada penggabungan taksonomi
   `kategoriFilter` dengan baris Supabase: judul, cover, copy,
   kategori/filter, urutan, tautan, dan isi kartu lain masih dari
   katalog.json tertanam galeri, bukan dari `demo_projects`.
   Harga modal Detail **wajib** diturunkan dari paketanJasa lewat
   `paket_layanan` demo (tier layanan yang ditunjuk), bukan angka
   per demo dan bukan salinan harga di katalog.json — supaya tiap
   harga paket diganti di Paketan Jasa, harga web demo ikut.
   Fetch-nya malas: baru jalan saat modal Detail pertama dibuka,
   hasil di-cache di memori sesi halaman itu saja. Tier Custom
   `hargaKesepakatan` → "Harga kesepakatan". Kolom legacy `paket`
   tidak dibaca galeri.
2. **Sukses kosong = otoritatif "Belum ditetapkan"**: fetch yang
   sukses dengan bentuk sah adalah otoritatif, termasuk kosong
   total — `demo_projects` `[]` → semua demo "Belum ditetapkan";
   paketanJasa baris absen `[]` / `value.paket` `[]` → semua
   layanan hilang → "Belum ditetapkan". Sama per demo:
   `paket_layanan` kosong, baris demo tidak ada, slug layanan
   hilang dari paketanJasa, atau layanan `tayang=false` →
   "Belum ditetapkan" (bukan Gratis/Rp0, bukan harga fallback
   katalog lama).
3. **Fallback hanya bila gagal/timeout/bentuk tak sah**: fetch
   gagal, timeout (AbortController 6 detik), atau bentuk tak sah
   (bukan array / objek rusak) diperlakukan gagal, dicatat
   `console.warn` di loader supaya revert diam-diam ke katalog
   lama ketahuan, dan hanya keadaan ini yang fallback — parsial
   per query: `demo_projects` gagal + paketanJasa sukses =
   pemetaan `layananSlug` katalog tertanam dengan harga live
   paketanJasa (paketanJasa sukses kosong tetap "Belum
   ditetapkan", bukan katalog); paketanJasa gagal +
   `demo_projects` sukses = harga katalog tertanam untuk layanan
   yang dikenal katalog, layanan di luar katalog /
   `paket_layanan` kosong → "Belum ditetapkan"; keduanya gagal =
   katalog tertanam.
4. Sesudah loader terdeploy dan baca Supabase terbukti live,
   pilihan `paket_layanan` dari tab Demo di Katalog menentukan
   harga modal Detail galeri. Isi kartu selain harga belum
   mengikuti tab Demo sampai loader kartu dari DB dikerjakan
   tersendiri; sampai itu katalog.json tetap sumber kartu
   galeri, bukan sekadar fallback.

Tabel + pemetaan `paket_layanan` sudah di produksi (27 Des 2026)
dan loader galeri membaca paketanJasa+paket_layanan sudah ada di
lokal; yang belum: loader galeri itu dan Control hasil perubahan
ini dideploy (atas perintah Amin). Sampai keduanya jalan,
mengubah harga di Paketan Jasa / pilihan layanan di tab Demo
belum mengubah harga galeri live; jangan klaim sebaliknya. Kategori filter
galeri (`kategoriFilter` taksonomi di katalog.json) tetap milik
galeri; editor menyimpan id kategori per demo apa adanya.
