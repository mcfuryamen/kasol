-- ============================================================================
-- Field gambar produk + thumbnail placeholder ikon/warna
-- Disiapkan 2026-12-14 dari preview Control; DITERAPKAN ke produksi
-- (proyek hhywrvedlwljawgxzpkq) dan terverifikasi lewat Management API:
-- kolom text nullable, 13 produk masih image_url null, role anon
-- membaca 11 produk tampil termasuk kolom baru ini.
--
-- Latar: tabel public.products sebelumnya tidak punya kolom gambar
-- sama sekali (image/image_url/gambar/thumbnail/poster/cover/logo
-- semua ditolak 400), sehingga kartu katalog mitra/Control tidak
-- bisa mengambil thumbnail dari data sebenarnya.
--
-- Kontrak thumbnail satu sumber: products.image_url + products.icon
-- + products.color.
--   * image_url terisi URL http/https = gambar itu yang tampil.
--   * image_url kosong/gagal dimuat = placeholder ikon emoji
--     (products.icon) di atas tint warna (products.color);
--     ikon kosong = inisial nama produk.
-- Gambar diisi lewat URL saja dari Control (modal detail produk /
-- form Tambah Software), bukan upload berkas; berkas gambarnya
-- sendiri tidak disimpan di Supabase oleh fitur ini.
-- Gambar blueprint Ide Bisnis tetap terpisah
-- (ide_bisnis_cms_documents.meta.image_url), bukan kolom ini.
--
-- Grant products bersifat per-kolom (lihat
-- docs/mitra-katalog-publik.migration.sql), jadi kolom baru wajib
-- di-grant eksplisit agar katalog mitra (anon/authenticated) bisa
-- membacanya. RLS lama "Public can read visible products" tidak
-- berubah: publik tetap hanya membaca produk visible = true, dan
-- kolom rahasia (salt dkk.) tetap tidak dibuka.
-- ============================================================================

alter table public.products
  add column if not exists image_url text;

comment on column public.products.image_url is
  'URL gambar thumbnail katalog produk (http/https). Kosong = placeholder ikon (icon) + warna (color). Diisi dari Kasol Control.';

grant select (image_url) on public.products to anon, authenticated;
