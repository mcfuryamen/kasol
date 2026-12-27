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
  seed 18 demo dari `katalog.json` repo demo-kasol di
  `docs/demo-projects.seed.sql`. Keduanya **belum dijalankan ke
  produksi**; jalankan hanya atas perintah Amin. Selama tabel belum
  ada, tab Demo menampilkan keadaan itu apa adanya.
- Aturan satu Supabase banyak proyek: `project_id` wajib
  (`'kasol'` untuk Demo Kasol), setiap query memfilter `project_id`,
  RLS mengunci antarproyek. Unik per `(project_id, slug)`.
- Kolom mengikuti field `katalog.json` apa adanya dalam snake_case:
  `slug, judul, judul_tampil, domain, domain_en, kategori_katalog,
  kategori_filter[], copy_kartu, copy_kartu_en, copy_galeri, fitur[],
  fitur_kartu[], fitur_kartu_en[], hint[{komponen,komponenEn,teks,teksEn}],
  cover, cover_alt, cover_alt_en, hero_cover, hero_urutan, aksen,
  kata_kunci, kata_kunci_en, target_usaha, tautan`, ditambah kolom
  `paket` (harga paket kartu demo, di bawah). `kata_kunci`
  kanonis **string pisah spasi** mengikuti katalog.json apa adanya
  (kolom text, bukan array); editor dan loader memperlakukannya string.
  Field katalog tak dikenal masuk kolom `extra` dan dipertahankan
  editor saat menyimpan.
- Harga paket kartu demo: kolom `paket` jsonb berisi tier
  `[{nama, harga, hargaKesepakatan?, isi, isiEn}]`, editor selalu
  menampilkan tiga slot **Basic / Standard / Custom** (tier ke-4+
  dari data lama dipertahankan). Bentuk sama dengan tier
  `paketanJasa`: `harga` angka Rupiah, Custom = `harga:null` +
  `hargaKesepakatan:true`. Harga kosong (`null` tanpa flag) berarti
  **belum ditetapkan, bukan gratis** — galeri jangan memberi label
  Gratis; tampilkan "Belum ditetapkan" / "Harga kesepakatan" apa
  adanya di modal Detail. Harga tidak dikarang di seed: seed lama
  tanpa `paket` berarti `[]`, Amin mengisi dari tab Demo.
  `extra.paket` lama terbaca editor lalu dipindah ke kolom `paket`
  saat simpan (satu sumber, tidak ada salinan kedua).
- Kelola dari Control: `status` (`tayang` tampil di galeri, `draf`
  belum tampil, `arsip` disimpan tapi tidak tampil), `urutan`
  (urutan galeri, naik/turun dari kartu), `tipe` (`internal` folder
  demo sendiri, `rewrite` prototipe penawaran) + `target_rewrite`,
  tambah/ubah/hapus (hapus dua langkah), cari + filter status.
- Control membaca/menulis lewat proxy admin `/api/rest`
  (whitelist `demo_projects` parity `api/rest.js` + `server.js`),
  dimuat malas hanya saat tab Demo pertama dibuka — tidak ikut bootstrap,
  supaya tidak menambah egress.

## Konsumen galeri (sesi Demo) — opsi 1 dipilih

Keputusan koordinasi 26 Des 2026: **opsi 1, galeri membaca Supabase
langsung dengan fallback katalog**. Control tidak mengubah galeri;
loader-nya dikerjakan sesi Demo:

1. Galeri demo.kasirsolo.com membaca anon key `GET
   /rest/v1/demo_projects?select=slug,judul,judul_tampil,domain,domain_en,kategori_katalog,kategori_filter,copy_kartu,copy_kartu_en,copy_galeri,fitur,fitur_kartu,fitur_kartu_en,hint,cover,cover_alt,cover_alt_en,hero_cover,hero_urutan,aksen,kata_kunci,kata_kunci_en,target_usaha,tautan,urutan,paket,extra&project_id=eq.kasol&status=eq.tayang&order=urutan.asc`
   (kolom disebut eksplisit, bukan `select=*`, demi egress; loader
   meng-cache hasil, mis. ISR/s-maxage, bukan query tiap pengunjung).
   RLS hanya meloloskan baris tayang project kasol. Petakan
   snake_case kembali ke bentuk katalog (camelCase) di loader galeri,
   gabungkan taksonomi `kategoriFilter` dari katalog.json (tetap milik
   galeri) dengan baris Supabase, `tautan` kosong berarti `slug/`,
   `hero_cover` kosong berarti bukan hero.
2. **Fallback**: bila tabel belum dibuat, query gagal/timeout, atau
   hasilnya kosong, galeri memakai `katalog.json` yang ada sekarang
   apa adanya — galeri tidak boleh kosong gara-gara Supabase, dan
   kegagalan fallback dicatat di log loader supaya revert diam-diam
   ke katalog lama ketahuan. Hasil parsial (sukses tapi jauh lebih
   sedikit dari katalog) juga fallback, bukan tampil subset.
3. Sesudah baca Supabase terbukti live, sunting demo dari tab Demo di Katalog;
   `katalog.json` tinggal fallback, bukan sumber sunting manual.

Sampai loader itu jalan + migrasi/seed dijalankan + Control
dideploy (semua atas perintah Amin), mengubah tab Demo belum
mengubah galeri live; jangan klaim sebaliknya. Kategori filter
galeri (`kategoriFilter` taksonomi di katalog.json) tetap milik
galeri; editor menyimpan id kategori per demo apa adanya.
