-- Diskon pemakai kode referral 5% pembelian pertama + validator bersama.
-- Keputusan nobi 13 Des 2026. Target Supabase Control hhywrvedlwljawgxzpkq.
-- Validator dipakai bersama semua aplikasi ekosistem kasol: inti
-- referral_validate_code hanya service_role (server checkout tiap aplikasi
-- meneruskan gid pembeli dari sesi terverifikasi, bukan dari body client),
-- wrapper referral_validate_my_code untuk sesi login (gid dari JWT).
-- Pembelian pertama ditegakkan aplikasi pemanggil (definisi per aplikasi);
-- Ide Bisnis: belum ada pesanan terverifikasi dan belum pernah memakai
-- diskon referral pada pesanan aktif.

alter table public.ide_bisnis_orders
  add column if not exists referral_discount bigint not null default 0
    check (referral_discount >= 0);

create index if not exists ide_bisnis_orders_referral_discount_idx
  on public.ide_bisnis_orders (global_identity_id)
  where referral_discount > 0;

-- Inti validator bersama. Mengembalikan jsonb:
-- {ok:true, code, owner_gid, discount_pct:5, original_amount,
--  referral_discount, final_amount} atau {ok:false, code:'referral_...'}.
create or replace function public.referral_validate_code(
  p_code text,
  p_buyer_gid text,
  p_amount bigint
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_owner text;
  v_discount bigint;
begin
  if v_code = '' or p_buyer_gid is null or btrim(p_buyer_gid) = ''
     or p_amount is null or p_amount <= 0 then
    return jsonb_build_object('ok', false, 'code', 'referral_invalid');
  end if;

  select global_identity_id into v_owner
    from public.referral_partners
   where upper(btrim(code)) = v_code
     and status = 'aktif'
     and global_identity_id is not null
   limit 1;
  if v_owner is null then
    return jsonb_build_object('ok', false, 'code', 'referral_not_found');
  end if;
  if v_owner = p_buyer_gid then
    return jsonb_build_object('ok', false, 'code', 'referral_own_code');
  end if;

  v_discount := round(p_amount * 5 / 100.0)::bigint;
  if v_discount <= 0 then
    return jsonb_build_object('ok', false, 'code', 'referral_invalid');
  end if;
  return jsonb_build_object(
    'ok', true,
    'code', v_code,
    'owner_gid', v_owner,
    'discount_pct', 5,
    'original_amount', p_amount,
    'referral_discount', v_discount,
    'final_amount', p_amount - v_discount);
end $$;
revoke all on function public.referral_validate_code(text, text, bigint)
  from public, anon, authenticated;
grant execute on function public.referral_validate_code(text, text, bigint)
  to service_role;

-- Wrapper sesi login untuk form universal: gid dari JWT, owner tidak bocor.
-- Preview saja; checkout server aplikasi wajib menghitung ulang dari harga
-- katalognya sendiri sebelum memotong.
create or replace function public.referral_validate_my_code(
  p_code text,
  p_amount bigint
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gid text := auth.jwt() -> 'app_metadata' ->> 'gid';
  v_result jsonb;
begin
  if v_gid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  v_result := public.referral_validate_code(p_code, v_gid, p_amount);
  return v_result - 'owner_gid';
end $$;
revoke all on function public.referral_validate_my_code(text, bigint)
  from public, anon;
grant execute on function public.referral_validate_my_code(text, bigint)
  to authenticated;

-- Buat pesanan Ide Bisnis atomik: promo + diskon referral satu transaksi.
-- Advisory lock per pembeli mencegah dua checkout paralel sama-sama
-- mengklaim diskon pembelian pertama. Harga katalog (p_amount) dibaca
-- Edge Function dari Control; promo dan referral dihitung ulang di sini.
-- Basis diskon referral = harga sesudah promo, agar total potongan tidak
-- pernah melebihi harga dan persen 5% berlaku atas yang benar-benar dibayar.
create or replace function public.ide_bisnis_create_order_v2(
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
  v_promo_discount bigint := 0;
  v_referral_discount bigint := 0;
  v_referral jsonb;
  v_account_uses integer := 0;
  v_order public.ide_bisnis_orders%rowtype;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(
    hashtextextended('ide_bisnis_buyer:' || p_global_identity_id, 0));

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
       and status not in ('ditolak', 'dibatalkan');
    if v_account_uses >= v_promo.per_account_limit then
      raise exception 'promo_invalid' using errcode = 'P0001';
    end if;
    if v_promo.discount_type = 'percent' then
      v_promo_discount := floor(p_amount * v_promo.discount_value / 100.0)::bigint;
      if v_promo.max_discount is not null then
        v_promo_discount := least(v_promo_discount, v_promo.max_discount);
      end if;
    else
      v_promo_discount := v_promo.discount_value;
    end if;
    v_promo_discount := least(v_promo_discount, p_amount);
    if v_promo_discount <= 0 then
      raise exception 'promo_invalid' using errcode = 'P0001';
    end if;
  end if;

  if p_referral_code is not null and btrim(p_referral_code) <> '' then
    -- Pembelian pertama: belum terverifikasi dan belum pernah diskon referral.
    if exists (select 1 from public.ide_bisnis_orders
                where global_identity_id = p_global_identity_id
                  and (status = 'terverifikasi'
                       or (referral_discount > 0
                           and status not in ('ditolak', 'dibatalkan')))) then
      raise exception 'referral_not_first_purchase' using errcode = 'P0001';
    end if;
    v_referral := public.referral_validate_code(
      p_referral_code, p_global_identity_id, p_amount - v_promo_discount);
    if coalesce((v_referral ->> 'ok')::boolean, false) is not true then
      raise exception '%', coalesce(v_referral ->> 'code', 'referral_invalid')
        using errcode = 'P0001';
    end if;
    v_referral_discount := (v_referral ->> 'referral_discount')::bigint;
  end if;

  insert into public.ide_bisnis_orders (
    global_identity_id, buyer_name, buyer_wa, blueprint_key, blueprint_slug,
    package_key, bundle_app, amount, amount_before_discount, promo_code,
    promo_discount, referral_discount, payment_method, referral_code, note,
    status
  ) values (
    p_global_identity_id, coalesce(p_buyer_name, ''), coalesce(p_buyer_wa, ''),
    p_blueprint_key, p_blueprint_slug, p_package_key, p_bundle_app,
    p_amount - v_promo_discount - v_referral_discount, p_amount,
    case when v_promo_discount > 0 then v_promo.code else null end,
    v_promo_discount, v_referral_discount, p_payment_method,
    case when v_referral_discount > 0
         then upper(btrim(p_referral_code)) else p_referral_code end,
    p_note, 'menunggu_pembayaran'
  ) returning * into v_order;

  if v_promo_discount > 0 then
    update public.ide_bisnis_promos
       set used_count = used_count + 1, updated_at = now()
     where id = v_promo.id;
  end if;
  return v_order;
end $$;
revoke all on function public.ide_bisnis_create_order_v2(
  text,text,text,text,text,text,text,bigint,text,text,text,text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_create_order_v2(
  text,text,text,text,text,text,text,bigint,text,text,text,text)
  to service_role;
