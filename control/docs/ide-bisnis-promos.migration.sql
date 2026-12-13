-- Kode promo Ide Bisnis — perintah nobi 2026-12-11.
-- Target: Supabase mcfury hhywrvedlwljawgxzpkq (Control/Akun Kasol).
-- Promo dikelola admin di dalam produk Ide Bisnis Control; validasi dan
-- hitung diskon hanya server-side di Edge Function ide-bisnis-orders.
-- Awal kosong: tidak ada kode promo aktif yang dikarang di migrasi ini.
-- license_codes yang sudah ada adalah kode diskon/referral lisensi aplikasi
-- (cakupan app_type), bukan promo blueprint/paket Ide Bisnis, jadi tidak
-- dicampur agar kuota dan cakupannya tidak saling menimpa.

create table if not exists public.ide_bisnis_promos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  code text not null unique check (code = upper(code) and code ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'),
  description text not null default '',
  discount_type text not null check (discount_type in ('percent','fixed')),
  -- percent: 1..100; fixed: nominal Rupiah > 0.
  discount_value bigint not null check (discount_value > 0),
  max_discount bigint check (max_discount is null or max_discount > 0),
  min_amount bigint not null default 0 check (min_amount >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  quota integer check (quota is null or quota > 0),
  per_account_limit integer not null default 1 check (per_account_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  active boolean not null default false,
  -- Kosong = semua blueprint/paket. Isi hanya kunci kanonik.
  blueprint_keys text[] not null default '{}',
  package_keys text[] not null default '{}',

  check (discount_type <> 'percent' or discount_value <= 100),
  check (discount_type = 'percent' or max_discount is null),
  check (ends_at is null or starts_at is null or ends_at > starts_at),
  check (blueprint_keys <@ array['IB-SNACK-BOX','IB-DIMSUM-FROZEN','IB-KOPI-GEROBAKAN','IB-LAUNDRY-KILOAN','IB-TOKO-KELONTONG','IB-AGEN-ROSOK']::text[]),
  check (package_keys <@ array['blueprint','blueprint_app','blueprint_app_template']::text[])
);

create index if not exists ide_bisnis_promos_active_idx
  on public.ide_bisnis_promos (active, starts_at, ends_at);

alter table public.ide_bisnis_promos enable row level security;
revoke all on table public.ide_bisnis_promos from public, anon, authenticated;

-- Snapshot promo di pesanan. amount tetap nominal akhir yang dibayar.
alter table public.ide_bisnis_orders
  add column if not exists promo_code text,
  add column if not exists promo_discount bigint not null default 0
    check (promo_discount >= 0),
  add column if not exists amount_before_discount bigint
    check (amount_before_discount is null or amount_before_discount >= 0);

create index if not exists ide_bisnis_orders_promo_idx
  on public.ide_bisnis_orders (promo_code, global_identity_id, status)
  where promo_code is not null;

-- Buat pesanan + redeem promo atomik. Hanya service role (Edge Function)
-- yang boleh memanggil; harga katalog dibaca Edge Function dari Control dan
-- diteruskan sebagai p_amount, promo dihitung ulang di sini dari baris promo
-- yang dikunci FOR UPDATE agar kuota/per-akun tidak jebol oleh request paralel.
create or replace function public.ide_bisnis_create_order_with_promo(
  p_global_identity_id text,
  p_buyer_name text,
  p_buyer_wa text,
  p_blueprint_key text,
  p_blueprint_slug text,
  p_package_key text,
  p_bundle_app text,
  p_amount bigint,
  p_payment_method text,
  p_referral_code text,
  p_note text,
  p_promo_code text
) returns public.ide_bisnis_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_promo public.ide_bisnis_promos%rowtype;
  v_discount bigint := 0;
  v_account_uses integer := 0;
  v_order public.ide_bisnis_orders%rowtype;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;

  if p_promo_code is not null and btrim(p_promo_code) <> '' then
    select * into v_promo
      from public.ide_bisnis_promos
     where code = upper(btrim(p_promo_code))
     for update;
    if not found
       or not v_promo.active
       or (v_promo.starts_at is not null and now() < v_promo.starts_at)
       or (v_promo.ends_at is not null and now() >= v_promo.ends_at)
       or p_amount < v_promo.min_amount
       or (cardinality(v_promo.blueprint_keys) > 0
           and not (p_blueprint_key = any(v_promo.blueprint_keys)))
       or (cardinality(v_promo.package_keys) > 0
           and not (p_package_key = any(v_promo.package_keys)))
       or (v_promo.quota is not null and v_promo.used_count >= v_promo.quota)
    then
      raise exception 'promo_invalid' using errcode = 'P0001';
    end if;

    select count(*) into v_account_uses
      from public.ide_bisnis_orders
     where promo_code = v_promo.code
       and global_identity_id = p_global_identity_id
       and status not in ('ditolak','dibatalkan');
    if v_account_uses >= v_promo.per_account_limit then
      raise exception 'promo_invalid' using errcode = 'P0001';
    end if;

    if v_promo.discount_type = 'percent' then
      v_discount := floor(p_amount * v_promo.discount_value / 100.0)::bigint;
      if v_promo.max_discount is not null then
        v_discount := least(v_discount, v_promo.max_discount);
      end if;
    else
      v_discount := v_promo.discount_value;
    end if;
    v_discount := least(v_discount, p_amount);
    if v_discount <= 0 then
      raise exception 'promo_invalid' using errcode = 'P0001';
    end if;
  end if;

  insert into public.ide_bisnis_orders (
    global_identity_id, buyer_name, buyer_wa, blueprint_key, blueprint_slug,
    package_key, bundle_app, amount, amount_before_discount, promo_code,
    promo_discount, payment_method, referral_code, note, status
  ) values (
    p_global_identity_id, coalesce(p_buyer_name,''), coalesce(p_buyer_wa,''),
    p_blueprint_key, p_blueprint_slug, p_package_key, p_bundle_app,
    p_amount - v_discount, p_amount,
    case when v_discount > 0 then v_promo.code else null end,
    v_discount, p_payment_method, p_referral_code, p_note,
    'menunggu_pembayaran'
  ) returning * into v_order;

  if v_discount > 0 then
    update public.ide_bisnis_promos
       set used_count = used_count + 1, updated_at = now()
     where id = v_promo.id;
  end if;

  return v_order;
end;
$$;

revoke all on function public.ide_bisnis_create_order_with_promo(
  text,text,text,text,text,text,text,bigint,text,text,text,text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_create_order_with_promo(
  text,text,text,text,text,text,text,bigint,text,text,text,text)
  to service_role;
