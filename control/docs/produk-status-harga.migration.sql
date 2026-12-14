-- ============================================================================
-- Status/label harga produk katalog (products.price_status_label)
-- Diterapkan 2026-12-14 atas perintah nobi (screenshot katalog Control
-- 08:45 WIB): produk yang harga jualnya kosong di katalog mitra
-- menampilkan status/label harga dari Control, contoh Ide Bisnis
-- "Harga per blueprint" — bukan kosong dan bukan karangan kode.
--
-- Pemeriksaan skema live sebelum membuat (aturan pemilik 2026-12-14,
-- cek dulu agar tidak dobel): kolom price_status_label SUDAH ada di
-- public.products (text nullable) dan baris Ide Bisnis sudah terisi
-- "Harga per blueprint", jadi kolom TIDAK dibuat ulang. Yang belum ada:
-- grant SELECT untuk anon/authenticated (grant products per-kolom,
-- lihat docs/mitra-katalog-publik.migration.sql) sehingga katalog
-- mitra belum bisa membaca kolom ini, comment kolom, dan constraint
-- panjang. Ketiganya dilengkapi di sini secara idempoten.
--
-- Kontrak satu sumber untuk Control + katalog mitra:
--   * price_label terisi  = harga jual itu yang tampil.
--   * price_label kosong  = tampil price_status_label apa adanya dari
--     Supabase (mis. "Harga per blueprint"); kosong juga = tidak ada
--     label, jangan dikarang di kode.
--   * Status dijual/tayang TIDAK ditentukan harga: hanya bila
--     status='live' + visible=true + active=true sekaligus.
-- Produk harga kosong lain dibiarkan price_status_label null sampai
-- pemilik menentukan labelnya di Control; tidak diisi karangan.
-- RLS lama "Public can read visible products" tidak berubah: publik
-- tetap hanya membaca produk visible = true, kolom rahasia (salt dkk.)
-- tetap tidak dibuka.
-- ============================================================================

alter table public.products
  add column if not exists price_status_label text;

comment on column public.products.price_status_label is
  'Label status harga katalog dari Kasol Control, tampil saat price_label kosong (mis. Harga per blueprint). Kosong = tanpa label; jangan dikarang di kode.';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'products_price_status_label_check'
  ) then
    alter table public.products
      add constraint products_price_status_label_check
      check (
        price_status_label is null
        or (length(btrim(price_status_label)) between 1 and 120
            and price_status_label = btrim(price_status_label))
      );
  end if;
end $$;

grant select (price_status_label) on public.products to anon, authenticated;

-- Isi hanya bila masih kosong, agar edit pemilik tidak tertimpa.
update public.products
set price_status_label = 'Harga per blueprint'
where app_type = 'idebisnis'
  and (price_status_label is null or btrim(price_status_label) = '');
