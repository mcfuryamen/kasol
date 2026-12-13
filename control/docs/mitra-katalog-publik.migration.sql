-- ============================================================================
-- Katalog publik untuk portal mitra (identitas aplikasi dari Supabase)
-- Disiapkan 2026-12-13, DITERAPKAN ke produksi 2026-12-13 01:45 WIB
-- atas persetujuan nobi. Terverifikasi REST anon: products visible 200,
-- settings.app_links 200, kolom salt 401, produk sembunyi kosong.
--
-- Temuan kroscek repo kontrol + Supabase produksi hhywrvedlwljawgxzpkq:
--   * Identitas aplikasi ada di public.products (name, app_type, tagline,
--     description, price_label, price_before_label, icon, color,
--     store_url, vercel_url, status, visible, active, order_index).
--     Control membaca tabel yang sama (control/design-src/api.ts,
--     control/js/catalog.js) dengan sesi admin.
--   * Policy "Public can read visible products" sudah ada
--     (SELECT, visible = true), TETAPI grant SELECT untuk anon/
--     authenticated tidak ada -> REST publik balas 42501 permission denied.
--   * settings.app_links ada (peta app_type -> URL), tetapi policy baca
--     publik hanya mengizinkan key qris_url dan bank_info.
--   * Kolom products.salt adalah rahasia HMAC: grant dibuat per kolom
--     aman saja, salt/test_col/outlet_id/gate/tx_quota TIDAK dibuka.
--
-- URL tombol "Lihat & beli" di portal mitra:
--   products.store_url, fallback settings.app_links[app_type],
--   fallback products.vercel_url.
-- ============================================================================

-- 1) Baca katalog publik: hanya kolom identitas aman, baris visible
--    dibatasi policy yang sudah ada.
grant select (
  id, app_type, name, tagline, description,
  price_label, price_before_label, features, icon, color,
  order_index, visible, store_url, vercel_url, status,
  kode_produk, active
) on public.products to anon, authenticated;

-- 2) Baca fallback URL aplikasi (settings.app_links) untuk publik.
--    Policy lama qris_url/bank_info tidak disentuh.
drop policy if exists "settings app_links read" on public.settings;
create policy "settings app_links read"
  on public.settings
  for select
  to anon, authenticated
  using (key = 'app_links');
