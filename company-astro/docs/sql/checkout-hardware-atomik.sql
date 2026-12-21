-- USULAN COMPANY — BELUM DIJALANKAN, JANGAN JALANKAN.
-- Butuh ijin eksplisit Amin + koordinasi Control (pemilik skema).
-- Tanpa SQL produksi dalam tahap ini.
--
-- Konteks: RPC atomik Control `app_create_hardware_order`
-- (control/docs/hardware-checkout-atomik.migration.sql, lokal
-- belum produksi) sudah menangani reservasi stok atomik,
-- idempotency_key, validasi referral/promo server, reserved_until
-- + stock_state. File ini HANYA usulan pelengkap sisi Company
-- untuk celah yang belum ada di RPC itu:
--   1. shipping_destination_id / shipping_service / note belum
--      punya parameter RPC + kolom pesanan.
--   2. Jaminan unik idempotency_key di level kolom (RPC
--      mengandalkan unique_violation; pastikan indeksnya ada).
--   3. Token bukti susulan sekali-pakai (hash + kedaluwarsa),
--      bila Control memilih jalur token selain jalur akun.
-- Semua idempoten (if not exists) supaya aman ditinjau ulang.
-- Nama kolom/tabel mengikuti kontrak Company:
-- docs/checkout-hardware-kontrak.md.

-- 1) Tujuan ongkir + catatan tersimpan di pesanan.
alter table public.hardware_orders
  add column if not exists shipping_destination_id text,
  add column if not exists shipping_service text,
  add column if not exists note text;

comment on column public.hardware_orders.shipping_destination_id is
  'destination_id RajaOngkir pilihan pembeli (Company), untuk audit ongkir; bukan alamat kirim.';
comment on column public.hardware_orders.shipping_service is
  'Layanan kurir pilihan pembeli (mis. REG); shipping_courier tetap label gabungan.';

-- Usulan parameter RPC (diubah Control, bukan di sini):
--   p_shipping_destination_id text default null,
--   p_shipping_service text default null,
--   p_note text default ''
-- lalu ikut insert + dikembalikan di respons jsonb RPC sebagai
-- shipping_destination_id/shipping_service supaya proxy Company
-- bisa memverifikasi gemaan (tanpa gemaan = peringatan jujur).

-- 2) Unik idempotency: satu kunci = satu pesanan.
--    Partial index: pesanan lama tanpa kunci tidak bentrok.
create unique index if not exists hardware_orders_idempotency_key_uidx
  on public.hardware_orders (idempotency_key)
  where idempotency_key is not null and btrim(idempotency_key) <> '';

-- 3) Token bukti susulan sekali-pakai (OPSIONAL, keputusan Control).
--    Jalur akun (JWT + kepemilikan) sudah siap di Company; token
--    hanya untuk tautan susulan tanpa akun. Simpan HASH saja,
--    jangan token mentah. Verifikasi + konsumsi token wajib
--    server Control, sekali pakai, kedaluwarsa pendek.
alter table public.hardware_orders
  add column if not exists proof_token_hash text,
  add column if not exists proof_token_expires_at timestamptz,
  add column if not exists proof_token_used_at timestamptz;

-- Verifikasi sesudah dijalankan (atas ijin Amin, oleh Control):
--   \d public.hardware_orders
--   select indexname from pg_indexes
--    where tablename = 'hardware_orders'
--      and indexname = 'hardware_orders_idempotency_key_uidx';
-- Rollback: drop index/column di atas (data destination/note ikut
-- hilang; putuskan dulu sebelum rollback).
