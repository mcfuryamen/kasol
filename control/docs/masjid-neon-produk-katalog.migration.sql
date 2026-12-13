-- Produk katalog Masjid Neon terpisah dari Manajemen Masjid.
-- Diterapkan 13 Des 2026 atas keputusan nobi: harga lisensi Masjid Neon
-- Rp500.000. Manajemen Masjid tetap produk sendiri
-- (app_type='masjid', kode MASJID, Rp200.000). Lisensi TES lama
-- TES-MASJID-F7FE709CF237 tidak diubah dan tetap menjadi catatan tes
-- pada produk Manajemen Masjid.
--
-- Status development + visible=false: kartu tampil di katalog Control
-- sebagai produk tersembunyi, belum diterbitkan ke katalog publik.
-- Idempoten: tidak membuat duplikat dan tidak menimpa perubahan katalog
-- berikutnya dari Control.

insert into public.products (
  app_type, name, tagline, description, price_label, features, icon, color,
  order_index, visible, status, kode_produk, price_before_label, tx_quota,
  tutorials, active, max_devices, max_users, gate
)
select
  'masjid-neon', 'Masjid Neon', 'Aplikasi masjid Kasir Solo',
  'Lisensi aplikasi Masjid Neon.', 'Rp 500.000', '[]'::jsonb, '🕌', '#00B8D9',
  7, false, 'development', 'MASJID-NEON', null, null,
  '[]'::jsonb, true, 2, null, null
where not exists (
  select 1
  from public.products
  where app_type = 'masjid-neon'
     or lower(name) = 'masjid neon'
     or kode_produk = 'MASJID-NEON'
);
