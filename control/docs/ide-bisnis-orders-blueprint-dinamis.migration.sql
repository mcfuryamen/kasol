-- Ide Bisnis: pesanan blueprint dinamis + paket +Template tanpa aplikasi.
-- Diterapkan ke Supabase Control hhywrvedlwljawgxzpkq 2026-12-14
-- bersama deploy Edge Function ide-bisnis-orders v13.
-- Constraint lama hanya mengizinkan 6 blueprint awal, sehingga
-- checkout blueprint baru (mis. Hampers Natal) gagal server_error
-- walau katalognya tampil dan harganya terisi. Katalog Control
-- tetap penentu bisa dibeli; constraint cukup pola kunci IB-...

alter table public.ide_bisnis_orders
  drop constraint ide_bisnis_orders_blueprint_key_check;
alter table public.ide_bisnis_orders
  add constraint ide_bisnis_orders_blueprint_key_check
  check (blueprint_key ~ '^IB-[A-Z0-9][A-Z0-9-]{0,79}$');

-- Paket Blueprint + Template SOP tanpa aplikasi menyimpan
-- bundle_app null; paket +Aplikasi tetap divalidasi Edge Function.
alter table public.ide_bisnis_orders
  drop constraint ide_bisnis_orders_bundle_app_check;
alter table public.ide_bisnis_orders
  add constraint ide_bisnis_orders_bundle_app_check
  check (bundle_app is null
         or bundle_app = any (array['kaki5','laundry','retail','rosok']));
