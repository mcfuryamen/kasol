-- Mesin toko online hardware — RANCANGAN, belum dijalankan.
-- Produk toko: site_content.hardware diperluas per item:
--   tayangToko boolean, garansiBulan int, beratGram int,
--   varian [{id,label,harga,stok}] (harga hanya diubah Amin di Control),
--   stok dari hardware_stock (product_key = id hardware).
-- Pembeli diarahkan masuk Akun Kasol (WA+PIN) saat checkout;
-- pesanan + garansi unit tercatat di akun itu.
-- Pesanan hardware pola Ide Bisnis (QRIS/transfer + kode unik +
-- bukti bayar privat + verifikasi admin) + ongkir/kirim.
create table if not exists public.hardware_orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  global_identity_id uuid, -- Akun Kasol pembeli (satu akun semua produk)
  buyer_name text not null,
  buyer_wa text not null, -- nomor WA Akun Kasol, kunci kaitan pesanan+garansi
  buyer_address text not null default '',
  items jsonb not null default '[]', -- [{hardware_id,varian_id,label,qty,unit_price}]
  subtotal bigint not null default 0,
  shipping_cost bigint not null default 0,
  shipping_courier text not null default '',
  shipping_resi text not null default '',
  unique_code int,
  payable_amount bigint not null default 0,
  payment_method text not null default 'qris', -- qris | transfer
  proof_path text,
  proof_uploaded_at timestamptz,
  status text not null default 'menunggu_bayar',
  -- menunggu_bayar | menunggu_verifikasi | terverifikasi | dikemas | dikirim | selesai | batal
  verified_at timestamptz,
  verified_by text,
  shipped_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  referral_code text,
  promo_code text,
  discount_amount bigint not null default 0,
  discount_source text,
  amount_before_discount bigint not null default 0,
  referral_fee bigint not null default 0, -- snapshot tampilan Control saja
  note text not null default '',
  idempotency_key text unique
);
alter table public.hardware_orders enable row level security;
-- Akses hanya service role (server Control/website), pola ide_bisnis_orders.

-- items snapshot per baris: {hardware_id,varian_id,label,qty,
-- unit_price,garansi_bulan,serial_numbers[]} — garansi+serial
-- dibekukan saat verifikasi/pengiriman, dibaca tab Pesanan Mitra.
-- RPC pesanan milik akun yang login (pola account_my_* Mitra):
create or replace function public.account_my_hardware_orders()
returns setof public.hardware_orders
language sql security definer set search_path = public as $$
  select * from public.hardware_orders
  where global_identity_id = auth.uid()
  order by created_at desc;
$$;
revoke all on function public.account_my_hardware_orders() from public;
grant execute on function public.account_my_hardware_orders() to authenticated;
-- Referral Mitra: validasi ulang server saat pesanan dibuat; kode
-- sendiri tanpa diskon/fee; diskon pemakai 5% pembelian pertama;
-- atribusi 30 hari klik terakhir. Fee/tier otoritatif dicatat
-- sesudah terverifikasi per item via referral_record_verified_item
-- (p_app_type 'hardware', order_ref, item_ref=hardware_id/varian,
-- buyer_gid, item_price, referral_code, discount_amount, promo_code).
-- Tier Bronze 1-10 8% / Silver 11-50 10% / Gold 51+ 15%, cap
-- Rp300.000/item. Fee tidak ditampilkan ke pembeli.
-- Kontrak kembali login: allowlist kasirsolo.com (+subdomain toko)
-- di pengaturan auth/redirect, disiapkan sisi Mitra/Company.

-- Reservasi stok atomik (BELUM dijalankan, batch berikut):
-- update hardware_stock set stock_reserved = stock_reserved + qty
-- where product_key = $1 and stock_on_hand - stock_reserved >= qty;
-- lepas reservasi saat batal/kedaluwarsa (status menunggu_bayar
-- lewat 24 jam) oleh job server. Endpoint create menolak stok kurang
-- dari varian; reservasi gudang menyusul RPC ini.
