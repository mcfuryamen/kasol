# Audit SEO seluruh lapisan — 2026-12-16

Cakupan: 625 halaman hasil build (beranda, katalog, 43 detail
blueprint, kalkulator, FAQ, legal, 404, dan halaman privat
saya/masuk/checkout/belajar/template), sitemap, robots, header
Vercel, gambar Cloudinary + aset lokal, JSON-LD, tautan internal,
kecepatan muat. Data SEO tetap dari Supabase (katalog live
snapshot build + field `seo` CMS); tidak ada harga/status/isi
yang dikarang di kode.

## Celah ditemukan → perbaikan

1. **Description blueprint 31/43 berupa potongan 300 karakter
   deskripsi materi** (kepotong tengah kata, bukan ringkasan
   jualan). Sekarang dirakit dari field Supabase (nama, modal,
   jumlah bab/dokumen) ≤160 karakter; `seo.description` CMS tetap
   dipakai bila ada dan dipotong di batas kalimat/kata.
   Title blueprint tanpa `seo.title` CMS kini "Nama — Modal, HPP
   & SOP"; title CMS kepanjangan dilepas suffix brand-nya.
   Keywords dari `seo.keywords` CMS (sebelumnya tidak pernah
   dirender) + turunan kategori/nama bila kosong.
2. **Title duplikat** /masuk/ dan /saya/ sama-sama "Blueprint
   Saya" → /masuk/ jadi "Masuk Akun Kasol". Title >65 di halaman
   publik: 16 → 0 (suffix brand tidak ditambah bila judul sudah
   panjang). 625 title + 625 description kini unik semua.
3. **Foto Cloudinary mentah tanpa transformasi** di kartu, detail,
   dan OG (file asli penuh). Sekarang `f_auto,q_auto,c_limit,w_*`
   + `srcset/sizes` + `width/height` + `title` nama blueprint;
   OG/Twitter 1200×630 `c_fill,g_auto` + `og:image:width/height`.
   Refresh katalog live (live-catalog.ts) menjaga transformasi
   yang sama, tidak mengembalikan URL mentah. Alt dari Supabase
   dipertahankan apa adanya.
4. **robots.txt memblokir crawl halaman privat** sehingga meta
   noindex tidak pernah terbaca mesin pencari (URL bisa terindeks
   tanpa isi). Disallow dicabut; penjaganya meta noindex +
   header `X-Robots-Tag: noindex, nofollow` baru di vercel.json
   untuk /saya/ /masuk/ /checkout/ /belajar/ /template/, dan
   halaman privat tetap tidak masuk sitemap.
5. **Sitemap** tanpa gambar dan lastmod → image sitemap 43 foto
   blueprint (loc tertransformasi + title alt Supabase) dan
   `<lastmod>` dari `fetchedAt` snapshot katalog Supabase.
   50 URL publik, semua trailing slash, privat tidak masuk.
6. **JSON-LD**: Product dilengkapi `url`+`sku` (key katalog
   Supabase) dan gambar OG; BreadcrumbList baru di detail +
   katalog (breadcrumb terlihat juga di detail); Organization
   ber-`@id`+logo; WebSite `SearchAction` ke /katalog/?q=.
   Semua JSON-LD terparse valid.
7. **Heading**: katalog loncat h1→h3 (judul kartu) → h2 sr-only
   "Blueprint pilihan" + "Semua blueprint ide bisnis". Semua
   halaman tepat satu h1.
8. **Tautan internal**: detail kini menaut blueprint terkait
   sekategori (maks 4) + katalog; semua tautan internal trailing
   slash (canonical konsisten `trailingSlash: always`).
9. **Kecepatan**: font pindah dari `@import` CSS (blokir render
   berantai) ke `<link>` + preconnect (termasuk res.cloudinary.com);
   aset lokal dikecilkan ke ukuran tampil (mitra-bagikan
   319→83KB, blueprint-package 230→38KB, mentor-avatar 25→10KB,
   logo 49→29KB; salinan .b64 ikut diperbarui); cache header aset
   statis publik 7 hari + stale-while-revalidate; semua `<img>`
   ber-`loading` + dimensi (anti-CLS), foto detail
   `fetchpriority=high`, kartu lazy.
10. **Isi berbayar**: terverifikasi tidak bocor — snapshot hanya
    memuat preview Bab 1–2 (bab 3+ tanpa preview), halaman
    belajar/template statis hanya shell island, meta/sitemap
    tidak memuat isi SOP/materi berbayar.

## Sudah benar sebelum audit (dipertahankan)

Canonical trailing slash semua halaman, OG/Twitter dasar,
lang="id", viewport, manifest, favicon set, URL bersih
/blueprint/<slug>/, FAQPage JSON-LD, ItemList katalog/beranda,
harga Offer JSON-LD dari paket Supabase, alt foto blueprint
dari Supabase, paginasi katalog semua kartu ada di HTML statis.

## Sisa / keputusan pemilik

- Baru 12/43 blueprint punya `seo` lengkap di CMS Supabase;
  sisanya memakai rakitan otomatis dari field katalog. Mengisi
  `seo.title/description/keywords/faq` di Control untuk 31
  blueprint lain akan menaikkan kualitas snippet + FAQ rich
  result — pekerjaan konten, bukan kode.
- Belum deploy: semua perbaikan lokal + ruang preview; naik ke
  Preview/Production Vercel hanya atas perintah pemilik.
