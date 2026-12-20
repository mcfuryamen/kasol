-- Layanan pelanggan Company: klaim garansi, tiket support,
-- lacak pesanan hardware — BUTUH IJIN AMIN sebelum jalan produksi.
-- Publik hanya INSERT klaim/tiket; status dibaca lewat RPC
-- kode + 4 digit terakhir WA, tanpa membuka data orang lain.

create table if not exists public.klaim_garansi (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  nama text not null check (length(nama) <= 120),
  wa text not null check (length(wa) <= 20),
  produk text not null check (length(produk) <= 160),
  keluhan text not null check (length(keluhan) <= 2000),
  status text not null default 'baru'
    check (status in ('baru','diperiksa','disetujui','ditolak','selesai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.klaim_garansi enable row level security;
drop policy if exists klaim_insert_publik on public.klaim_garansi;
create policy klaim_insert_publik on public.klaim_garansi
  for insert to anon, authenticated with check (status = 'baru');
revoke all on public.klaim_garansi from anon, authenticated;
grant insert on public.klaim_garansi to anon, authenticated;

create table if not exists public.tiket_support (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  nama text not null check (length(nama) <= 120),
  wa text not null check (length(wa) <= 20),
  topik text not null check (length(topik) <= 160),
  pesan text not null check (length(pesan) <= 4000),
  status text not null default 'baru'
    check (status in ('baru','dibalas','selesai','ditutup')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.tiket_support enable row level security;
drop policy if exists tiket_insert_publik on public.tiket_support;
create policy tiket_insert_publik on public.tiket_support
  for insert to anon, authenticated with check (status = 'baru');
revoke all on public.tiket_support from anon, authenticated;
grant insert on public.tiket_support to anon, authenticated;

-- Status klaim: kode + 4 digit terakhir WA. Hasil hanya status
-- + produk + tanggal, tanpa nama/WA lengkap.
create or replace function public.status_klaim_garansi(p_kode text, p_wa_akhir text)
returns table (status text, produk text, created_at timestamptz, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select k.status, k.produk, k.created_at, k.updated_at
    from public.klaim_garansi k
   where upper(k.kode) = upper(trim(p_kode))
     and right(regexp_replace(k.wa, '\D', '', 'g'), 4) = right(regexp_replace(coalesce(p_wa_akhir,''), '\D', '', 'g'), 4)
     and length(regexp_replace(coalesce(p_wa_akhir,''), '\D', '', 'g')) >= 4;
$$;
revoke all on function public.status_klaim_garansi(text, text) from public;
grant execute on function public.status_klaim_garansi(text, text) to anon, authenticated;

create or replace function public.status_tiket_support(p_kode text, p_wa_akhir text)
returns table (status text, topik text, created_at timestamptz, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select t.status, t.topik, t.created_at, t.updated_at
    from public.tiket_support t
   where upper(t.kode) = upper(trim(p_kode))
     and right(regexp_replace(t.wa, '\D', '', 'g'), 4) = right(regexp_replace(coalesce(p_wa_akhir,''), '\D', '', 'g'), 4)
     and length(regexp_replace(coalesce(p_wa_akhir,''), '\D', '', 'g')) >= 4;
$$;
revoke all on function public.status_tiket_support(text, text) from public;
grant execute on function public.status_tiket_support(text, text) to anon, authenticated;

-- Lacak pesanan hardware dari tabel existing hardware_orders:
-- kode pesanan (UUID) + 4 digit terakhir WA pembeli. Hasil hanya
-- status, kurir, resi, tanggal — tanpa nama/alamat/nominal.
create or replace function public.lacak_pesanan_hardware(p_order_id uuid, p_wa_akhir text)
returns table (status text, shipping_courier text, shipping_resi text,
               created_at timestamptz, shipped_at timestamptz, completed_at timestamptz)
language sql security definer set search_path = public as $$
  select o.status, o.shipping_courier, o.shipping_resi,
         o.created_at, o.shipped_at, o.completed_at
    from public.hardware_orders o
   where o.id = p_order_id
     and right(regexp_replace(coalesce(o.buyer_wa,''), '\D', '', 'g'), 4)
         = right(regexp_replace(coalesce(p_wa_akhir,''), '\D', '', 'g'), 4)
     and length(regexp_replace(coalesce(p_wa_akhir,''), '\D', '', 'g')) >= 4;
$$;
revoke all on function public.lacak_pesanan_hardware(uuid, text) from public;
grant execute on function public.lacak_pesanan_hardware(uuid, text) to anon, authenticated;
