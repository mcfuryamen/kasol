-- USULAN — BELUM DIJALANKAN. Jangan jalankan ke Supabase produksi
-- tanpa perintah eksplisit Amin (pemilik skema: Control).
--
-- Tujuan: etalase/checkout Company (anon) bisa membaca stok
-- tersedia TANPA membuka tabel hardware_stock ke publik. Selama
-- RPC ini belum ada, Company jatuh ke fallback baca tabel; bila
-- RLS tabel tertutup untuk anon, stok tampil null dengan status
-- jujur "Stok dikonfirmasi saat pesan" (src/data/toko-hardware-live.ts).
--
-- Yang dibuka HANYA dua kolom: product_key + stok_tersedia
-- (= stock_on_hand - stock_reserved, tidak pernah negatif).
-- stock_on_hand/stock_reserved mentah, nomor seri unit, garansi,
-- dan kolom internal lain TIDAK ikut terbuka. Policy SELECT tabel
-- hardware_stock tidak diubah — RLS tabel tetap apa adanya.

create or replace function public.hardware_stock_publik()
returns table (product_key text, stok_tersedia integer)
language sql
stable
security definer
-- Kunci search_path: fungsi security definer tidak boleh bisa
-- dibelokkan ke skema lain oleh pemanggil.
set search_path = public, pg_temp
as $$
  select
    s.product_key::text,
    greatest(
      0,
      coalesce(s.stock_on_hand, 0) - coalesce(s.stock_reserved, 0)
    )::integer
  from public.hardware_stock as s
  where s.product_key is not null
    and btrim(s.product_key::text) <> ''
$$;

comment on function public.hardware_stock_publik() is
  'Stok hardware publik terbatas: product_key + stok_tersedia saja '
  '(stock_on_hand - stock_reserved, min 0). Untuk etalase Company; '
  'tabel hardware_stock tetap tertutup RLS.';

-- Cabut akses bawaan PUBLIC, beri hanya peran yang perlu:
-- anon (pengunjung etalase) + authenticated (Akun Kasol).
revoke all on function public.hardware_stock_publik() from public;
grant execute on function public.hardware_stock_publik()
  to anon, authenticated;

-- Verifikasi sesudah dijalankan (SQL editor / REST anon):
--   select * from public.hardware_stock_publik();
--   POST /rest/v1/rpc/hardware_stock_publik  body {}
--   -> [{ "product_key": "...", "stok_tersedia": 0 }, ...]
-- Pastikan respons tidak memuat kolom selain dua di atas, dan
-- GET /rest/v1/hardware_stock sebagai anon tetap ditolak/kosong.
--
-- Rollback bila perlu:
--   drop function if exists public.hardware_stock_publik();
-- Company otomatis kembali ke fallback tabel / status konfirmasi.
