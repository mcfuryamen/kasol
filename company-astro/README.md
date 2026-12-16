# Company — Situs Publik Kasir Solo (Astro)

Situs PT Mesin Kasir Solo (`www.kasirsolo.com`): aplikasi, mesin, portofolio,
halaman kota, dan profil perusahaan. Jalur login diarahkan ke aplikasi Mitra.

## Data

- Katalog aplikasi dibaca dari Supabase `products` — hanya yang Tayang,
  Tampil di katalog, dan Aktif. Nama, harga, status, gambar, dan tautan
  mengikuti Control, tidak ditulis tangan di kode.
- Konten situs dan katalog mesin dibaca dari Supabase `site_content`
  (Control > Konten Web). Bila server gagal, katalog tampil kosong jujur,
  bukan daftar lama.
- Login tidak dibuat ulang di sini: menu Akun dan alamat `/akun`,
  `/daftar`, `/login` diarahkan ke `mitra.kasirsolo.com/akun`
  (Akun Kasol WA + PIN di aplikasi Mitra).

## Menjalankan lokal

```bash
npm install
cp .env.example .env   # isi PUBLIC_SUPABASE_URL + PUBLIC_SUPABASE_ANON_KEY
npm run dev            # http://127.0.0.1:13131
npm run build
```

Port resmi **13131**. Folder ini versi lokal baru; folder `company/` lama
di repo kasol/kasol-beta tidak ditimpa. Push, proyek Vercel, deploy, dan
LIVE menunggu perintah eksplisit pemilik.
