-- Atribusi referral otomatis Ide Bisnis (keputusan nobi 2026-12-14).
-- BELUM DITERAPKAN — lokal saja, menunggu perintah nobi untuk
-- menerapkan ke Supabase Control + deploy Edge Function ide-bisnis-orders.
--
-- Aturan: kode undangan dari tautan (?ref=MKS-…) otomatis terbawa
-- sampai checkout, berlaku 30 hari sejak klik terakhir (klik terakhir
-- menang, ditegakkan client). Diskon 5% hanya pembelian pertama;
-- pembelian berikutnya dalam masa atribusi kode TETAP tercatat di
-- pesanan (referral_discount 0) supaya fee pengundang tetap jalan
-- saat pembayaran terverifikasi. Promo boleh ditumpuk dengan
-- referral (basis diskon referral = harga sesudah promo, seperti
-- fungsi sebelumnya); pembeli memilih lewat pilihan visual checkout
-- (tumpuk / promo saja / referral saja) dan pilihan itu yang dikirim
-- sebagai promo_code/referral_code ke fungsi ini.
--
-- Perubahan dari ide_bisnis_create_order_v2 sebelumnya hanya dua:
-- 1) referral_not_first_purchase tidak lagi raise;
-- 2) referral_code selalu disimpan ternormalisasi bila dikirim.
-- Kode tidak valid / tidak aktif / kode sendiri tetap ditolak
-- validator bersama referral_validate_code.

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
  v_not_first boolean := false;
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
    -- Pembelian berikutnya bukan penolakan: diskon hanya pembelian
    -- pertama, kode tetap disimpan di pesanan supaya fee pengundang
    -- tercatat saat pembayaran terverifikasi. Penanda bukan-pembelian-
    -- pertama dari pesanan Ide Bisnis sendiri tetap dihitung di sini
    -- (bukan hanya buku ledger ekosistem) supaya diskon tidak dobel.
    v_not_first := exists (select 1 from public.ide_bisnis_orders
                where global_identity_id = p_global_identity_id
                  and (status = 'terverifikasi'
                       or (referral_discount > 0
                           and status not in ('ditolak', 'dibatalkan'))));
    v_referral := public.referral_validate_code(
      p_referral_code, p_global_identity_id, p_amount - v_promo_discount);
    if coalesce((v_referral ->> 'ok')::boolean, false) is not true then
      raise exception '%', coalesce(v_referral ->> 'code', 'referral_invalid')
        using errcode = 'P0001';
    end if;
    v_referral_discount := case when v_not_first then 0
      else coalesce((v_referral ->> 'referral_discount')::bigint, 0) end;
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
    case when p_referral_code is not null and btrim(p_referral_code) <> ''
         then upper(btrim(p_referral_code)) else null end,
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
