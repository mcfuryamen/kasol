# Cloudinary — upload gambar bersama ekosistem Kasol

Keputusan pemilik 2026-12-14: Cloudinary diintegrasikan untuk semua proyek
Kasir Solo. Dokumen ini panduan kanonisnya; sesi aplikasi mengikuti dokumen
ini, bukan membuat pola upload sendiri-sendiri.

## Pembagian peran (penting)

- **Cloudinary = gambar publik** yang memang ditampilkan ke pengunjung:
  foto produk/thumbnail katalog, foto blueprint Ide Bisnis, gambar katalog
  mitra, avatar, banner, materi promosi/Grow Up. Keuntungannya transformasi
  otomatis (`f_auto,q_auto`, resize) dan CDN.
- **Supabase Storage privat tetap** untuk berkas yang tidak boleh publik:
  bukti pembayaran, dokumen pesanan, berkas verifikasi. Jangan memindahkan
  berkas privat ke Cloudinary publik.
- **Supabase tetap sumber kebenaran data**: yang disimpan di tabel adalah URL
  (atau `public_id`) hasil upload, sama seperti `products.image_url`
  sekarang. Cloudinary tidak menggantikan database.

## Aturan keamanan keras

1. **API secret tidak pernah di frontend**: tidak di bundle, tidak di env
   publik (`VITE_*`/`NEXT_PUBLIC_*`), tidak di repo, tidak di chat.
2. Dua jalur upload yang sah, pilih per permukaan:
   - **Unsigned preset** untuk permukaan pengguna umum (mis. avatar,
     foto usaha dari aplikasi klien): preset dibuat di konsol Cloudinary
     dan **dikunci** — folder tetap, format gambar saja, ukuran maks,
     tanpa overwrite. Nama preset bukan rahasia, tapi preset longgar =
     siapa pun bisa upload; kunci seketat mungkin.
   - **Signed lewat server** untuk permukaan admin/terpercaya (Control,
     editor blueprint): browser meminta tanda tangan ke server aplikasi
     sendiri yang sudah ter-gate login; secret hanya di env server.
3. Folder selalu dari allowlist kode, bukan input bebas pengguna.
4. Validasi di klien (jenis gambar, maks 10 MB di modul bersama) hanya
   kenyamanan; penegakan sebenarnya di preset/parameter signed.

## Optimasi SEO gambar sebelum upload (wajib semua proyek)

Keputusan pemilik 2026-12-14 pukul 20.06 WIB: gambar untuk semua proyek
Kasir Solo harus sudah dioptimasi SEO **sebelum** diupload ke Cloudinary.
Transformasi Cloudinary (`f_auto,q_auto`, resize) adalah pelengkap, bukan
pengganti penyiapan berkas sumber. Upload ditahan bila nama berkas,
`public_id`, alt text, judul, atau ukuran/format belum siap.

1. **Nama berkas deskriptif berisi kata kunci.** Gunakan slug bahasa
   Indonesia yang menjelaskan isi dan konteks gambar secara alami,
   huruf kecil ASCII, kata dipisah tanda hubung, ringkas, tanpa
   penumpukan kata kunci. Nama mentah seperti `IMG_1234.jpg`,
   `screenshot.png`, `banner-final-2.png`, UUID, atau nama acak dilarang.
   Contoh: `aplikasi-kasir-kaki-lima-untuk-warung.webp`,
   `usaha-hampers-natal-rumahan-modal-kecil.webp`.
2. **`public_id` mengikuti nama SEO.** Bentuknya folder nama proyek
   (+ subfolder keperluan bila ada) + slug nama berkas tanpa ekstensi,
   misalnya `idebisnis/blueprint/usaha-hampers-natal-rumahan-modal-kecil`.
   Preset unsigned atau parameter signed harus diatur dan diverifikasi
   agar Cloudinary tidak menggantinya dengan nama acak. Bila slug sudah
   dipakai gambar lain, tambahkan pembeda yang bermakna (konteks/varian),
   bukan sufiks acak; jangan menimpa gambar lama tanpa keputusan sadar.
3. **Alt text wajib dan deskriptif.** Tulis kalimat singkat yang
   menjelaskan isi gambar untuk pembaca layar dan mesin pencari, kata
   kunci hanya bila relevan dan alami. Alt text bukan salinan nama berkas
   atau judul, dan tidak diawali frasa kosong seperti “gambar dari”
   kecuali memang perlu. Target ringkas, sekitar 125 karakter atau kurang.
4. **Judul wajib dan terbaca manusia.** Judul/caption menjelaskan gambar
   dengan bahasa natural dan berbeda dari alt text. Simpan alt text dan
   judul bersama URL/`public_id` di Supabase (field/meta konten terkait),
   jangan di-hardcode terpisah di tiap permukaan; bila metadata konteks
   Cloudinary dipakai, isinya harus sama dengan data Supabase. Permukaan
   web merender alt text dan judul dari data tersebut.
5. **Ukuran dan format ringan sejak sumber.** Potong dan ubah ukuran ke
   dimensi/aspect ratio tampil terbesar yang benar-benar dibutuhkan;
   jangan upload foto kamera asli beberapa MB. Utamakan WebP/AVIF untuk
   foto, JPEG hanya bila perlu kompatibilitas, PNG hanya untuk
   transparansi/logo/ikon, SVG untuk vektor yang aman. Kompresi sampai
   ringan tanpa penurunan visual yang mengganggu, ruang warna sRGB, dan
   hapus EXIF yang tidak perlu (termasuk lokasi). Target panduan:
   thumbnail/kartu maks sekitar 1280 px dan 200 KB, hero maks sekitar
   1920 px dan 300 KB, avatar maks 512 px dan 100 KB; kebutuhan khusus
   boleh melewati target bila alasannya jelas. Satu berkas sumber cukup;
   varian responsif dibuat transformasi Cloudinary, bukan upload berulang.
6. **Gambar dari pengguna tetap mengikuti aturan tanpa membebani pengguna.**
   Aplikasi menyusun slug, alt text, dan judul dari data nyata yang sudah
   ada (produk, usaha, konteks halaman), lalu menampilkannya untuk
   dikoreksi bila permukaan memang editor. Jangan memasukkan nomor WA,
   alamat persis, data pembayaran, atau identitas sensitif ke nama
   berkas, `public_id`, alt text, maupun judul.

Checklist sebelum upload: folder nama proyek, nama berkas SEO, `public_id`,
alt text, judul, dimensi, format, dan ukuran berkas. Gambar lama yang
sudah tayang tidak diganti namanya massal diam-diam karena URL bisa
putus; aturan ini berlaku penuh untuk upload baru dan gambar lama saat
diganti/diupload ulang secara terverifikasi.

## Konfigurasi (nama env saja; nilai diisi pemilik di Vercel/konsol)

| Env | Di mana | Rahasia? |
|---|---|---|
| `CLOUDINARY_CLOUD_NAME` | server + boleh tampil klien | tidak |
| `CLOUDINARY_UPLOAD_PRESET` | klien (preset unsigned terkunci) | tidak |
| `CLOUDINARY_API_KEY` | server (ikut terkirim saat signed upload) | tidak |
| `CLOUDINARY_API_SECRET` | **server saja** | **ya** |

Tidak ada env folder: folder ditentukan nama proyek oleh modul bersama
(lihat Folder per proyek). Env `CLOUDINARY_FOLDER` lama tidak dipakai
lagi dan tidak mengubah folder tujuan.

Nilai non-rahasia yang sudah disiapkan pemilik (2026-12-14):

| Item | Nilai |
|---|---|
| Cloud name (`CLOUDINARY_CLOUD_NAME`) | `khljyz4o` |
| Upload preset (`CLOUDINARY_UPLOAD_PRESET`) | `kasol-unsigned` (mode unsigned; folder preset awal `kasol`, lihat catatan di bawah) |
| Paket | Free, 0/25 credits saat disiapkan |

Cloud name dan nama preset bukan rahasia, jadi boleh ditulis di dokumen
ini dan tampil di klien. Keduanya menjadi bawaan publik modul
(`khljyz4o` + `kasol-unsigned` di `_cloudinary-core.js` dan klien Control)
agar unggah gambar publik tetap jalan sebelum env server diisi; env tetap
menang bila diisi. API key/secret tetap hanya di env server Vercel, tidak
ditulis di dokumen/repo/chat, dan jalur signed tetap fail-closed
(`cloudinary_not_configured`) tanpa keduanya. Jalur unsigned tidak boleh
menimpa aset lama, jadi unggahan yang bisa diganti (foto owner, galeri)
memakai slug SEO + penanda unik per unggahan dan URL hasil disimpan utuh
di database.

Catatan preset: folder preset `kasol-unsigned` yang disiapkan awalnya
`kasol`. Mengikuti aturan folder per proyek di bawah, sebelum aktivasi
folder preset di konsol harus dikosongkan/disesuaikan dan hasil unggah
pertama diverifikasi benar-benar masuk folder nama proyek yang diminta
(mis. `idebisnis/`), bukan tertahan di `kasol/`. Bila preset memaksa
satu folder, buat preset unsigned terkunci per proyek; jangan menerima
folder bersama hanya karena preset lama.

## Folder per proyek (wajib)

Keputusan pemilik 2026-12-14 pukul 20.09 WIB: folder Cloudinary
dipisah **per nama proyek**, misalnya `idebisnis`, `control`, `mitra`,
`rosok`, `kaki5`, biar aset antarproyek tidak nyampur.

Aturan namanya:

- Folder akar = nama proyek persis seperti folder proyek di repo
  ekosistem, huruf kecil, tanpa awalan `kasol/` dan tanpa tanda hubung
  buatan: `idebisnis` (bukan `ide-bisnis`), `kaki5` (bukan `kaki-5`).
- Satu proyek satu folder akar. Aset proyek lain tidak boleh dititipkan
  ke folder proyek ini, dan folder bersama seperti `kasol/`, `produk/`,
  `avatar/`, atau `promosi/` sebagai folder akar tidak dipakai lagi.
- Subfolder hanya untuk keperluan di dalam proyek itu, dari daftar
  baku modul bersama: `produk`, `blueprint`, `avatar`, `promosi`,
  `banner`, `materi`, `qris`, `logo`, `tes`, `portofolio`, `artikel`.
  Contoh: `mitra/avatar`, `idebisnis/blueprint`, `idebisnis/promosi`,
  `control/qris`, `control/logo`, galeri foto proyek portofolio
  Company `company/portofolio`, sampul artikel Wawasan Company
  `company/artikel`, dan tes unggah `<proyek>/tes`.
- Foto/thumbnail produk katalog masuk folder proyek produk tersebut
  (thumbnail Rosok ke `rosok/`, Kaki5 ke `kaki5/`); produk umum yang
  memang milik Control ke `control/produk`.
- Avatar dan materi promosi mengikuti proyek permukaannya, mis.
  `mitra/avatar` dan `mitra/promosi`, bukan folder akar bersama.

| Folder akar | Proyek |
|---|---|
| `idebisnis/` | Ide Bisnis (blueprint, materi, promosi Ide Bisnis) |
| `control/` | Control (QRIS, logo, gambar admin Control) |
| `mitra/` | Mitra (katalog/permukaan mitra, avatar mitra) |
| `rosok/` | Kasir Rosok |
| `kaki5/` | Kasir Kaki5 |
| `retail/`, `minimarket/`, `laundry/`, `tpa/`, `masjid/`, `kamarkos/`, `shop/`, `company/` | proyek ekosistem lain, pola yang sama |

Proyek baru: tambahkan nama proyeknya ke allowlist modul bersama
(`CLOUDINARY_PROJECT_FOLDERS` di klien + server) dan tabel ini
bersamaan, bukan dibuat diam-diam dari satu aplikasi. Pola lama
`kasol/<tujuan>` ditolak modul bersama; aset lama yang sudah telanjur
di folder lama tidak dipindah massal diam-diam (URL bisa putus),
aturan ini berlaku penuh untuk unggahan baru dan penggantian
terverifikasi.

## Modul bersama yang sudah siap (Control, lokal)

- Klien: `control/design-src/cloudinary.ts`
  - `uploadCloudinaryUnsigned(cfg, file, folder, options?)`
  - `uploadCloudinarySigned(cfg, file, folder, options?)` — minta tanda
    tangan ke `cfg.signEndpoint`, lalu upload langsung ke Cloudinary.
  - `uploadCloudinary(cfg, file, folder, options?)` — jalur gabungan admin:
    `options` membawa slug `publicId`, `altText`, `title`, dan
    `overwrite` SEO; signed menandatangani parameter yang sama.
    signed dulu, gagal coba ulang unsigned preset bila tersedia.
  - `cloudinaryUrl(cloudName, publicIdOrUrl, { width, height, crop })` —
    URL tampil `f_auto,q_auto` + resize; URL non-Cloudinary apa adanya,
    jadi gambar lama Supabase tetap tampil selama masa transisi.
- Server: `control/api/_cloudinary-core.js` (signature SHA-1 parameter
  terurut + allowlist folder nama proyek/subfolder keperluan, status
  konfigurasi, fail-closed bila env kosong) dan endpoint
  `/api/cloudinary-sign` (`control/api/cloudinary-sign.js`, mirror dev
  di `server.js`) ter-gate sesi admin Control: `GET` status (nama env
  yang belum terisi + folder proyek, tanpa nilai rahasia),
  `POST { folder }`/`{ purpose }` tanda tangan signed, dengan
  `purpose` = nama proyek persis (mis. `idebisnis`).
- Uji: `control/scripts/test-cloudinary-sign.mjs`.

Aplikasi lain menyalin pola yang sama persis (modul klien + endpoint tanda
tangan di servernya sendiri bila signed), bukan mengimpor lintas repo.

## Rancangan pemakaian per permukaan

- **Control**: unggah QRIS, logo perusahaan, dan foto owner di
  Pengaturan sudah lewat Cloudinary (signed, gagal coba unsigned;
  QRIS ke `control/qris`, logo ke `control/logo`, foto owner ke
  `company/avatar/foto-owner-kasir-solo`), URL hasil disimpan ke field
  yang sudah ada (`settings.qris_url`, `biz_info.bizLogo`,
  `settings.owner_photo` berisi `{url, alt, title, public_id}`).
  Foto owner disiapkan sebagai WebP ringan bernama
  `foto-owner-kasir-solo-<penanda unik>.webp` sebelum upload; hapus foto
  menulis `settings.owner_photo={url:""}`. Env server masih kosong =
  unggah jalan lewat preset unsigned bawaan publik di atas (signed
  menyusul sesudah API key/secret diisi), dan kartu Cloudinary di
  Pengaturan menyebut kredensial signed yang belum terisi, lengkap tombol
  Tes unggah (folder proyek tujuan bisa dipilih, masuk `<proyek>/tes`)
  + Cek lagi begitu env terisi. Upload gambar produk &
  blueprint dari modal detail menyusul pola yang sama (`secure_url` ke
  `products.image_url`, meta/katalog blueprint); URL lama tetap sah.
- **Ide Bisnis**: foto blueprint baru dari editor Control (signed, folder
  `idebisnis/`, subfolder `idebisnis/blueprint` bila perlu); web hanya
  menampilkan `cloudinaryUrl(...)` dari URL katalog Supabase. Bukti
  pembayaran tetap bucket privat Supabase.
- **Mitra**: gambar katalog membaca URL yang sama dari Supabase; upload
  avatar/foto mitra (bila dibuka) memakai **unsigned preset terkunci**
  folder `mitra/` (avatar di `mitra/avatar`), atau signed lewat server
  mitra.
- **Aplikasi klien** (rosok, kaki5, laundry, retail, minimarket, tpa,
  masjid, kamarkos): foto usaha/produk pengguna memakai unsigned preset
  terkunci ke folder nama proyeknya sendiri (`rosok/`, `kaki5/`, dst.;
  proyek baru tambah allowlist dulu); aplikasi offline mengantre upload
  saat online, URL disimpan ke Supabase sesudah berhasil. Tidak ada
  secret di aplikasi klien, apa pun alasannya.

## Urutan aktivasi

1. Pemilik: cloud name `khljyz4o` + preset unsigned `kasol-unsigned`
   sudah disiapkan 2026-12-14, paket Free 0/25 credits. Sisa: sesuaikan
   folder preset agar tidak memaksa `kasol/` (lihat catatan preset di
   atas), lalu API key/secret diisi ke env server Vercel proyek terkait
   (bukan chat), beserta `CLOUDINARY_CLOUD_NAME=khljyz4o` dan
   `CLOUDINARY_UPLOAD_PRESET=kasol-unsigned`.
2. Control lokal: QRIS/logo + kartu status sudah tersambung; uji Tes
   unggah di Pengaturan, lalu unggah QRIS/logo sungguhan dan verifikasi
   URL tersimpan + tampil serta `public_id` benar-benar di folder
   `control/qris` / `control/logo` (tes unggah di `<proyek>/tes`).
   Gambar produk/blueprint menyusul pola sama ke folder
   proyeknya masing-masing.
3. Deploy hanya atas perintah eksplisit pemilik per rilis (beta/LIVE
   terpisah), seperti aturan rilis biasa.
4. Permukaan lain menyusul satu per satu mengikuti rancangan di atas;
   migrasi gambar lama bersifat oportunistik (gambar baru Cloudinary,
   gambar lama tetap URL Supabase), bukan migrasi massal diam-diam.
