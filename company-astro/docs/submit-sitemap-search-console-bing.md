# Submit Sitemap — Search Console & Bing (antrean 19a)

Butuh akses akun Amin; langkah siap jalan, belum dieksekusi.

Sitemap: `https://www.kasirsolo.com/sitemap.xml`
RSS: `https://www.kasirsolo.com/rss.xml`

## Google Search Console
1. Buka search.google.com/search-console, pilih properti kasirsolo.com
   (bila belum ada: tambah properti Domain, verifikasi DNS TXT di Cloudflare).
2. Menu Sitemaps → isi `sitemap.xml` → Kirim.
3. Cek status "Berhasil", jumlah URL terbaca; ulangi cek 2-3 hari kemudian.
4. Opsional: Inspeksi URL beranda + /artikel → Minta pengindeksan.

## Bing Webmaster Tools
1. Buka bing.com/webmasters, impor dari Search Console (paling cepat)
   atau tambah situs + verifikasi DNS/meta.
2. Sitemaps → Submit sitemap → `https://www.kasirsolo.com/sitemap.xml`.
3. Cek status crawl beberapa hari kemudian.

Catatan: sitemap dinamis (ISR) — artikel/kategori/tag/penulis baru
ikut otomatis, tidak perlu submit ulang tiap artikel.
