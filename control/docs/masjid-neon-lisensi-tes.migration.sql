-- Masjid Neon / lisensi aplikasi: penawaran harga katalog + aktivasi TES.
-- Diterapkan 13 Des 2026 atas perintah nobi (sambungkan sampai beres,
-- pembayaran uji tanpa uang beneran). Harga TIDAK dikarang di sini:
-- dibaca dari public.products (Manajemen Masjid app_type='masjid',
-- price_label yang sudah ada di katalog Control). Produk itu
-- visible=false sehingga RLS products menyembunyikannya dari aplikasi;
-- RPC app_license_offer memberi harga ke sesi login tanpa menerbitkan
-- produk ke katalog publik.

-- 1) Penawaran lisensi per aplikasi (sesi Akun Kasol / service_role).
create or replace function public.app_license_offer(p_app_key text)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_p public.products%rowtype; v_price bigint;
begin
  select * into v_p from public.products
   where app_type = btrim(coalesce(p_app_key,''))
     and coalesce(active,true)
   order by order_index nulls last, created_at asc limit 1;
  if not found then
    return jsonb_build_object('ok',false,'code','product_not_found',
      'app_type',p_app_key);
  end if;
  v_price := nullif(regexp_replace(coalesce(v_p.price_label,''),'[^0-9]','','g'),'')::bigint;
  return jsonb_build_object(
    'ok', v_price is not null and v_price > 0,
    'code', case when v_price is null or v_price<=0 then 'price_not_set' end,
    'product_id', v_p.id, 'name', v_p.name, 'app_type', v_p.app_type,
    'kode_produk', v_p.kode_produk, 'price', v_price,
    'price_label', v_p.price_label, 'status', v_p.status,
    'visible', v_p.visible);
end $$;
revoke all on function public.app_license_offer(text) from public, anon;
grant execute on function public.app_license_offer(text)
  to authenticated, service_role;

-- 2) Aktivasi lisensi TES (Control/server saja, service_role).
--    Memvalidasi kode lewat validator universal, mengaktifkan lisensi
--    bertanda TES untuk akun uji, mencatat item referral is_test=true
--    (fee_test, tidak bisa dicairkan). Idempoten per p_order_ref.
create or replace function public.control_activate_test_license(
  p_buyer_gid text, p_app_type text, p_order_ref text,
  p_referral_code text default null, p_expires_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_offer jsonb; v_price bigint; v_val jsonb;
  v_discount bigint := 0; v_final bigint;
  v_product_id uuid; v_kode text; v_serial text;
  v_license_id uuid; v_record jsonb;
begin
  if coalesce(btrim(p_buyer_gid),'')='' or coalesce(btrim(p_app_type),'')=''
     or coalesce(btrim(p_order_ref),'')='' then
    return jsonb_build_object('ok',false,'code','invalid_input');
  end if;
  if not exists (select 1 from public.global_identities where id=p_buyer_gid) then
    return jsonb_build_object('ok',false,'code','buyer_not_found');
  end if;
  v_offer := public.app_license_offer(p_app_type);
  if not coalesce((v_offer->>'ok')::boolean,false) then
    return jsonb_build_object('ok',false,'code',v_offer->>'code','offer',v_offer);
  end if;
  v_price := (v_offer->>'price')::bigint;
  v_product_id := (v_offer->>'product_id')::uuid;
  v_kode := coalesce(nullif(v_offer->>'kode_produk',''), upper(p_app_type));

  v_final := v_price;
  if coalesce(btrim(p_referral_code),'')<>'' then
    v_val := public.referral_validate_code(
      p_referral_code, v_price, p_app_type, p_buyer_gid, null, v_kode, null);
    if not coalesce((v_val->>'valid')::boolean,false) then
      return jsonb_build_object('ok',false,'code','code_invalid','validator',v_val);
    end if;
    v_discount := coalesce((v_val->>'discount_amount')::bigint,0);
    v_final := coalesce((v_val->>'final_amount')::bigint, v_price);
  end if;

  insert into public.app_memberships
    (global_identity_id, app_key, role, outlet_ref, status)
  values (p_buyer_gid, p_app_type, 'owner', null, 'active')
  on conflict (global_identity_id, app_key, coalesce(outlet_ref,''))
  do update set status='active', updated_at=now();

  v_serial := 'TES-' || upper(p_app_type) || '-' ||
              upper(substr(md5(p_order_ref),1,12));
  select id into v_license_id from public.licenses
   where global_identity_id=p_buyer_gid and product_id=v_product_id
     and outlet_ref is null limit 1;
  if v_license_id is null then
    insert into public.licenses
      (global_identity_id, product_id, app_type, outlet_ref, plan,
       max_devices, status, expires_at, current_serial)
    values (p_buyer_gid, v_product_id, p_app_type, null, 'single',
       greatest(coalesce((select max_devices from public.products
                           where id=v_product_id),1),1),
       'active', p_expires_at, v_serial)
    returning id into v_license_id;
  else
    update public.licenses
       set status='active', expires_at=p_expires_at,
           current_serial=v_serial, updated_at=now()
     where id=v_license_id;
  end if;

  v_record := public.referral_record_verified_item(
    p_app_type, p_order_ref, v_kode, p_buyer_gid, v_final,
    nullif(btrim(coalesce(p_referral_code,'')),''),
    now(), true, v_discount, null,
    'TES aktivasi lisensi uji tanpa uang');

  return jsonb_build_object(
    'ok',true,'is_test',true,'app_type',p_app_type,
    'product',v_offer->>'name','kode_produk',v_kode,
    'price',v_price,'discount_amount',v_discount,'final_amount',v_final,
    'license_id',v_license_id,'license_serial',v_serial,
    'license_status','active','expires_at',p_expires_at,
    'validator',v_val,'referral_record',v_record);
end $$;
revoke all on function public.control_activate_test_license(
  text,text,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.control_activate_test_license(
  text,text,text,text,timestamptz) to service_role;

-- 3) Cabut lisensi TES + bersihkan baris referral TES (service_role).
create or replace function public.control_revoke_test_license(
  p_buyer_gid text, p_app_type text, p_order_ref text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_lic int; v_items int; v_ledger int;
begin
  update public.licenses set status='revoked', updated_at=now()
   where global_identity_id=p_buyer_gid and app_type=p_app_type
     and current_serial like 'TES-%';
  get diagnostics v_lic = row_count;
  delete from public.referral_items
   where app_type=p_app_type and order_ref=p_order_ref and is_test;
  get diagnostics v_items = row_count;
  delete from public.referral_purchase_ledger
   where app_type=p_app_type and order_ref=p_order_ref and is_test;
  get diagnostics v_ledger = row_count;
  return jsonb_build_object('ok',true,'licenses_revoked',v_lic,
    'referral_items_deleted',v_items,'purchase_ledger_deleted',v_ledger);
end $$;
revoke all on function public.control_revoke_test_license(text,text,text)
  from public, anon, authenticated;
grant execute on function public.control_revoke_test_license(text,text,text)
  to service_role;
