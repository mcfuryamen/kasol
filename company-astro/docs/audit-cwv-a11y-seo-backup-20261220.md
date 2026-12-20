# Audit antrean 24/25/27/28/29 — 20 Des 2026 malam WIB

## 24 Backup Supabase
- Ukuran database tercek read-only: 39 MB (project hhywrvedlwljawgxzpkq).
- Jadwal/bukti backup terakhir TIDAK bisa diverifikasi dari API yang
  tersedia di sesi ini (butuh dashboard Supabase akun Amin:
  Project Settings > Database > Backups). Paket tidak diubah.
- Rekomendasi: Amin cek halaman Backups; bila plan Free, backup
  harian otomatis terbatas — pertimbangkan ekspor berkala manual.

## 25 Core Web Vitals (ukur dev lokal, bukan lapangan)
Ukuran HTML halaman kunci: beranda 327 KB, artikel 392 KB,
hardware 348 KB, paketan jasa 271 KB, bantuan 268 KB, penulis 323 KB.
Gambar Cloudinary f_auto/q_auto + varian lebar; CSS/JS _astro
immutable cache. Perbaikan berat yang sudah jalan: kartu artikel
gambar varian, muat lainnya bertahap. Ukur lapangan (CrUX/PageSpeed)
sesudah deploy production berikutnya — angka dev bukan CWV nyata.

## 27 Aksesibilitas
- Fokus keyboard global ditambah (outline oranye 3px, semua kontrol).
- prefers-reduced-motion dihormati.
- Aria label tombol ikon + lang toggle sudah ada di Base.
- Kontras gelap/terang: teks utama var(--text) di var(--bg/card);
  audit visual final tetap layar Amin.

## 28 Alt gambar + tautan internal
- 6 halaman kunci: semua <img> ber-alt (0 kosong).
- 80 URL sitemap pertama dicek dev: 0 rusak. Sitemap total 135 URL.

## 29 Judul/meta dobel
- 6 halaman kunci judul unik, deskripsi unik 103-233 karakter.
- Canonical + hreflang id/en/x-default konsisten (antrean 15).
