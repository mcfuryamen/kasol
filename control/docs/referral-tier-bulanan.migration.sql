-- ============================================================
-- Skema tier mitra bulanan per item + validator kode universal
-- Keputusan nobi 13 Des 2026; diterapkan ke Supabase Control
-- hhywrvedlwljawgxzpkq atas perintah eksplisit nobi 13 Des 07:15 WIB.
-- Menggantikan skema lama (kumulatif, cap/pesanan, refund 7 hari, poin,
-- diskon referral fixed Rp50rb).
-- Aturan:
-- * Tier mitra dari ITEM terverifikasi sebulan kalender (Asia/Jakarta):
--   Bronze 1-10 item 8%, Silver 11-50 10%, Gold 51+ 15%; persen final
--   berlaku ke SEMUA item bulan itu; reset tiap bulan; item yang
--   verifikasinya lewat bulan ikut bulan verifikasi selesai.
-- * Fee per item, cap Rp300.000 PER ITEM, dari nominal yang dibayar.
-- * User biasa (punya kode, bukan mitra terdaftar) Bronze tetap 8%.
-- * Cair mitra maks tgl 7, user biasa maks tgl 14 bulan berikutnya;
--   minimum cair Rp100.000; saldo tunai atau beli lisensi.
-- * Diskon pemakai kode referral 5% pembelian pertama pembeli;
--   beli kode sendiri: tanpa diskon, tanpa fee.
-- * Tumpuk referral+promo: ambil diskon TERBESAR, tidak digabung
--   (keputusan implementasi 13 Des, menunggu konfirmasi nobi).
-- ============================================================

begin;

-- 1) Pembeda mitra terdaftar vs user biasa.
alter table public.referral_partners
  add column if not exists is_mitra boolean not null default false,
  add column if not exists mitra_since timestamptz;

-- 2) Buku item referral: satu baris per ITEM terverifikasi, semua aplikasi.
create table if not exists public.referral_items (
  id uuid primary key default gen_random_uuid(),
  owner_gid text not null,
  referral_code text not null,
  buyer_gid text not null,
  app_type text not null,
  order_ref text not null,
  item_ref text not null,
  item_price bigint not null check (item_price >= 0),
  verified_at timestamptz not null,
  period_month date generated always as
    (date_trunc('month', verified_at at time zone 'Asia/Jakarta')::date) stored,
  status text not null default 'terverifikasi'
    check (status in ('terverifikasi','dibatalkan','direfund')),
  is_test boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (app_type, order_ref, item_ref),
  check (buyer_gid <> owner_gid)
);
create index if not exists referral_items_owner_period_idx
  on public.referral_items (owner_gid, period_month) where status='terverifikasi';
alter table public.referral_items enable row level security;
revoke all on public.referral_items from public, anon, authenticated;

-- 3) Buku pembelian terverifikasi semua aplikasi (penentu pembelian pertama,
--    termasuk pembelian tanpa kode referral).
create table if not exists public.referral_purchase_ledger (
  id uuid primary key default gen_random_uuid(),
  buyer_gid text not null,
  app_type text not null,
  order_ref text not null,
  item_ref text not null,
  item_price bigint not null check (item_price >= 0),
  referral_code text,
  promo_code text,
  discount_amount bigint not null default 0 check (discount_amount >= 0),
  verified_at timestamptz not null,
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  unique (app_type, order_ref, item_ref)
);
create index if not exists referral_purchase_ledger_buyer_idx
  on public.referral_purchase_ledger (buyer_gid, verified_at);
alter table public.referral_purchase_ledger enable row level security;
revoke all on public.referral_purchase_ledger from public, anon, authenticated;

-- 4) Saldo fee ledger append-only (tunai / beli lisensi / koreksi).
create table if not exists public.referral_balance_ledger (
  id uuid primary key default gen_random_uuid(),
  owner_gid text not null,
  period_month date,
  kind text not null check (kind in
    ('fee_bulanan','pencairan_tunai','beli_lisensi','koreksi_refund','fee_tes')),
  amount bigint not null,
  ref text,
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  unique (owner_gid, period_month, kind, ref)
);
alter table public.referral_balance_ledger enable row level security;
revoke all on public.referral_balance_ledger from public, anon, authenticated;

-- 5) Kolom diskon referral pada pesanan Ide Bisnis.
alter table public.ide_bisnis_orders
  add column if not exists referral_discount bigint not null default 0,
  add column if not exists discount_source text
    check (discount_source is null or discount_source in ('referral','promo'));

-- 6) payout_requests menerima beli_lisensi (nama baru) + nama lama.
alter table public.payout_requests drop constraint if exists payout_requests_type_chk;
alter table public.payout_requests add constraint payout_requests_type_chk
  check (payout_type in ('withdraw','bayar_lisensi','beli_lisensi'));

-- 7) Konfigurasi skema baru (satu bentuk untuk Control + semua aplikasi).
insert into public.settings (key, value, updated_at) values
('referral_config', jsonb_build_object(
  'basis','item_bulanan',
  'bronze_max_items',10,'bronze_pct',8,
  'silver_max_items',50,'silver_pct',10,'gold_pct',15,
  'user_biasa_pct',8,'fee_cap_per_item',300000,'payout_min',100000,
  'payout_due_day_mitra',7,'payout_due_day_user_biasa',14,
  'diskon_pemakai_kode_pct',5,'diskon_pembelian_pertama_saja',true,
  'tumpuk_diskon','terbesar',
  'tiers', jsonb_build_array(
    jsonb_build_object('name','Bronze','max_items',10,'pct',8),
    jsonb_build_object('name','Silver','max_items',50,'pct',10),
    jsonb_build_object('name','Gold','max_items',null,'pct',15))), now()),
('ide_bisnis_referral_config', jsonb_build_object(
  'basis','item_bulanan',
  'bronze_max_items',10,'bronze_pct',8,
  'silver_max_items',50,'silver_pct',10,'gold_pct',15,
  'user_biasa_pct',8,'fee_cap_per_item',300000,'payout_min',100000,
  'payout_due_day_mitra',7,'payout_due_day_user_biasa',14,
  'diskon_pemakai_kode_pct',5,'diskon_pembelian_pertama_saja',true,
  'tumpuk_diskon','terbesar',
  'tiers', jsonb_build_array(
    jsonb_build_object('name','Bronze','max_items',10,'pct',8),
    jsonb_build_object('name','Silver','max_items',50,'pct',10),
    jsonb_build_object('name','Gold','max_items',null,'pct',15))), now())
on conflict (key) do update set value=excluded.value, updated_at=now();

-- 8) Kode referral lama: fixed Rp50rb -> persen 5, tanpa min purchase.
update public.license_codes
   set discount_type='percent', discount_value=5, min_purchase=0,
       max_discount=null,
       expires_at=greatest(coalesce(expires_at, now()), now()+interval '10 years'),
       updated_at=now()
 where kind='referral' and status='aktif';

-- 9) Ringkasan bulanan satu pemilik kode (tier final + fee bulan itu).
create or replace function public.referral_monthly_summary(
  p_owner_gid text, p_period date)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_is_mitra boolean; v_items int; v_items_test int; v_pct int;
        v_tier text; v_fee bigint; v_fee_test bigint;
begin
  select coalesce(bool_or(is_mitra),false) into v_is_mitra
    from public.referral_partners where global_identity_id=p_owner_gid;
  select count(*), count(*) filter (where is_test) into v_items, v_items_test
    from public.referral_items
   where owner_gid=p_owner_gid and period_month=p_period
     and status='terverifikasi' and buyer_gid<>owner_gid;
  if not v_is_mitra then v_tier:='Bronze'; v_pct:=8;
  elsif v_items>=51 then v_tier:='Gold'; v_pct:=15;
  elsif v_items>=11 then v_tier:='Silver'; v_pct:=10;
  else v_tier:='Bronze'; v_pct:=8; end if;
  select coalesce(sum(least(300000, floor(item_price*v_pct/100.0)::bigint)),0),
         coalesce(sum(least(300000, floor(item_price*v_pct/100.0)::bigint))
                  filter (where is_test),0)
    into v_fee, v_fee_test
    from public.referral_items
   where owner_gid=p_owner_gid and period_month=p_period
     and status='terverifikasi' and buyer_gid<>owner_gid;
  return jsonb_build_object(
    'ok',true,'is_mitra',v_is_mitra,'period_month',p_period,
    'items',v_items,'items_test',coalesce(v_items_test,0),
    'tier_name',v_tier,'tier_pct',v_pct,
    'fee',v_fee,'fee_test',coalesce(v_fee_test,0),
    'fee_non_test',v_fee-coalesce(v_fee_test,0),
    'payout_due_date',(p_period+interval '1 month'
      +make_interval(days=>case when v_is_mitra then 6 else 13 end))::date,
    'payout_min',100000,'fee_cap_per_item',300000,
    'basis','item_bulanan');
end $$;
revoke all on function public.referral_monthly_summary(text,date)
  from public, anon, authenticated;
grant execute on function public.referral_monthly_summary(text,date) to service_role;

-- 10) Validator kode bersama (form universal semua aplikasi).
-- Kontrak persis: lihat control/docs/14-validator-kode-universal.md
create or replace function public.referral_validate_code(
  p_code text,
  p_amount bigint,
  p_app_type text default null,
  p_buyer_gid text default null,
  p_promo_code text default null,
  p_item_key text default null,
  p_package_key text default null)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare
  v_role text := coalesce(nullif(current_setting('request.jwt.claim.role',true),''),
                          auth.role(), 'postgres');
  v_buyer text := coalesce(nullif(btrim(coalesce(p_buyer_gid,'')),''),
                           public.current_global_identity_id());
  v_code text := upper(btrim(coalesce(p_code,'')));
  v_promo_code text := upper(btrim(coalesce(p_promo_code,'')));
  v_partner public.referral_partners%rowtype;
  v_lc public.license_codes%rowtype;
  v_promo public.ide_bisnis_promos%rowtype;
  v_is_referral boolean := false;
  v_first boolean := true;
  v_ref_discount bigint := 0;
  v_promo_discount bigint := 0;
  v_promo_valid boolean := false;
  v_promo_reason text := null;
  v_applied bigint := 0;
  v_source text := null;
  v_reason text := null;
begin
  if p_amount is null or p_amount<=0 then
    return jsonb_build_object('ok',false,'valid',false,'code','invalid_amount',
      'reason','invalid_amount','amount',p_amount);
  end if;
  if v_buyer is null then
    return jsonb_build_object('ok',false,'valid',false,'code','not_signed_in',
      'reason','not_signed_in','amount',p_amount);
  end if;
  if p_buyer_gid is not null and btrim(p_buyer_gid)<>''
     and v_role not in ('service_role','postgres')
     and btrim(p_buyer_gid)<>coalesce(public.current_global_identity_id(),'')
  then
    return jsonb_build_object('ok',false,'valid',false,'code','buyer_mismatch',
      'reason','buyer_mismatch','amount',p_amount);
  end if;
  if v_code='' and v_promo_code='' then
    return jsonb_build_object('ok',true,'valid',false,'kind','none',
      'reason','empty_code','amount',p_amount,'discount_amount',0,
      'final_amount',p_amount,'fee_eligible',false);
  end if;

  -- Pembelian pertama: belum ada pembelian terverifikasi apa pun.
  v_first := not exists (
      select 1 from public.referral_purchase_ledger where buyer_gid=v_buyer)
    and not exists (
      select 1 from public.ide_bisnis_orders
       where global_identity_id=v_buyer and status='terverifikasi');

  -- Kode utama: referral dulu.
  if v_code<>'' then
    select * into v_partner from public.referral_partners
     where upper(btrim(code))=v_code
     order by (status='aktif') desc, created_at asc limit 1;
    if found then
      v_is_referral := true;
      if v_partner.status<>'aktif' then
        v_reason := 'code_inactive';
      elsif v_partner.global_identity_id is not null
            and v_partner.global_identity_id=v_buyer then
        v_reason := 'own_code';
      elsif not v_first then
        v_reason := 'not_first_purchase';
      else
        v_ref_discount := floor(p_amount*5/100.0)::bigint;
      end if;
    else
      -- Bukan referral: mungkin promo di kolom yang sama (form satu kolom).
      if v_promo_code='' then v_promo_code := v_code; end if;
    end if;
  end if;

  -- Promo: Ide Bisnis dari ide_bisnis_promos; aplikasi lain dari license_codes.
  if v_promo_code<>'' and v_promo_code<>v_code or (v_promo_code<>'' and not v_is_referral) then
    if coalesce(p_app_type,'')='idebisnis' then
      select * into v_promo from public.ide_bisnis_promos where code=v_promo_code;
      if not found or not v_promo.active
         or (v_promo.starts_at is not null and now()<v_promo.starts_at)
         or (v_promo.ends_at is not null and now()>=v_promo.ends_at)
         or p_amount<v_promo.min_amount
         or (cardinality(v_promo.blueprint_keys)>0 and p_item_key is not null
             and not (p_item_key=any(v_promo.blueprint_keys)))
         or (cardinality(v_promo.package_keys)>0 and p_package_key is not null
             and not (p_package_key=any(v_promo.package_keys)))
         or (v_promo.quota is not null and v_promo.used_count>=v_promo.quota)
         or (select count(*) from public.ide_bisnis_orders
              where promo_code=v_promo_code and global_identity_id=v_buyer
                and status not in ('ditolak','dibatalkan'))>=v_promo.per_account_limit
      then v_promo_reason:='promo_invalid';
      else
        v_promo_discount := case when v_promo.discount_type='percent'
          then floor(p_amount*v_promo.discount_value/100.0)::bigint
          else v_promo.discount_value end;
        if v_promo.discount_type='percent' and v_promo.max_discount is not null then
          v_promo_discount:=least(v_promo_discount,v_promo.max_discount);
        end if;
        v_promo_discount:=least(v_promo_discount,p_amount);
        v_promo_valid := v_promo_discount>0;
        if not v_promo_valid then v_promo_reason:='promo_invalid'; end if;
      end if;
    else
      select * into v_lc from public.license_codes
       where upper(btrim(code))=v_promo_code and kind<>'referral'
       order by created_at asc limit 1;
      if not found or v_lc.status<>'aktif' or v_lc.expires_at<=now()
         or (v_lc.app_type<>'*' and p_app_type is not null and v_lc.app_type<>p_app_type)
         or p_amount<coalesce(v_lc.min_purchase,0)
         or (v_lc.discount_max_uses is not null
             and v_lc.discount_used_count>=v_lc.discount_max_uses)
         or (v_lc.discount_used_by is not null and v_buyer=any(v_lc.discount_used_by::text[]))
      then v_promo_reason:='promo_invalid';
      else
        v_promo_discount := case when v_lc.discount_type='percent'
          then floor(p_amount*v_lc.discount_value/100.0)::bigint
          else floor(v_lc.discount_value)::bigint end;
        if v_lc.max_discount is not null then
          v_promo_discount:=least(v_promo_discount,floor(v_lc.max_discount)::bigint);
        end if;
        v_promo_discount:=least(v_promo_discount,p_amount);
        v_promo_valid := v_promo_discount>0;
        if not v_promo_valid then v_promo_reason:='promo_invalid'; end if;
      end if;
    end if;
  end if;

  -- Tumpuk: terbesar saja.
  if v_ref_discount>=v_promo_discount and v_ref_discount>0 then
    v_applied:=v_ref_discount; v_source:='referral';
  elsif v_promo_discount>0 then
    v_applied:=v_promo_discount; v_source:='promo';
  end if;

  if not v_is_referral and not v_promo_valid then
    return jsonb_build_object('ok',false,'valid',false,'kind','none',
      'code','code_invalid','reason',coalesce(v_promo_reason,'code_invalid'),
      'amount',p_amount,'discount_amount',0,'final_amount',p_amount,
      'fee_eligible',false,'is_first_purchase',v_first);
  end if;
  if v_is_referral and v_reason='code_inactive' and not v_promo_valid then
    return jsonb_build_object('ok',false,'valid',false,'kind','referral',
      'code','code_inactive','reason','code_inactive','referral_code',v_code,
      'amount',p_amount,'discount_amount',0,'final_amount',p_amount,
      'fee_eligible',false,'is_first_purchase',v_first);
  end if;
  if v_is_referral and v_reason='own_code' and not v_promo_valid then
    return jsonb_build_object('ok',false,'valid',false,'kind','referral',
      'code','own_code','reason','own_code','referral_code',v_code,
      'amount',p_amount,'discount_amount',0,'final_amount',p_amount,
      'fee_eligible',false,'is_first_purchase',v_first);
  end if;

  return jsonb_build_object(
    'ok',true,'valid',true,
    'kind',case when v_is_referral then 'referral' else 'promo' end,
    'reason',v_reason,
    'referral_code',case when v_is_referral then v_code end,
    'promo_code',case when v_promo_valid then v_promo_code end,
    'owner_name',case when v_is_referral then v_partner.nama end,
    'is_mitra',case when v_is_referral then coalesce(v_partner.is_mitra,false) end,
    'is_first_purchase',v_first,
    'amount',p_amount,
    'referral_discount',v_ref_discount,
    'referral_discount_pct',case when v_ref_discount>0 then 5 else 0 end,
    'promo_discount',v_promo_discount,
    'promo_valid',v_promo_valid,
    'promo_reason',v_promo_reason,
    'discount_amount',v_applied,
    'discount_source',v_source,
    'stacking','largest_only',
    'final_amount',p_amount-v_applied,
    'fee_eligible',v_is_referral and v_reason is distinct from 'own_code'
                   and v_reason is distinct from 'code_inactive');
end $$;
revoke all on function public.referral_validate_code(text,bigint,text,text,text,text,text)
  from public, anon;
grant execute on function public.referral_validate_code(text,bigint,text,text,text,text,text)
  to authenticated, service_role;

-- 11) Catat item terverifikasi (server aplikasi / Control saja).
create or replace function public.referral_record_verified_item(
  p_app_type text, p_order_ref text, p_item_ref text, p_buyer_gid text,
  p_item_price bigint, p_referral_code text default null,
  p_verified_at timestamptz default now(), p_is_test boolean default false,
  p_discount_amount bigint default 0, p_promo_code text default null,
  p_note text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_code text:=upper(btrim(coalesce(p_referral_code,'')));
        v_partner public.referral_partners%rowtype;
        v_item public.referral_items%rowtype; v_summary jsonb;
begin
  if coalesce(btrim(p_app_type),'')='' or coalesce(btrim(p_order_ref),'')=''
     or coalesce(btrim(p_item_ref),'')='' or coalesce(btrim(p_buyer_gid),'')=''
     or p_item_price is null or p_item_price<0 then
    return jsonb_build_object('ok',false,'code','invalid_input');
  end if;
  insert into public.referral_purchase_ledger
    (buyer_gid,app_type,order_ref,item_ref,item_price,referral_code,
     promo_code,discount_amount,verified_at,is_test)
  values (p_buyer_gid,p_app_type,p_order_ref,p_item_ref,p_item_price,
     nullif(v_code,''),nullif(upper(btrim(coalesce(p_promo_code,''))),''), 
     coalesce(p_discount_amount,0),coalesce(p_verified_at,now()),coalesce(p_is_test,false))
  on conflict (app_type,order_ref,item_ref) do update
     set item_price=excluded.item_price, referral_code=excluded.referral_code,
         promo_code=excluded.promo_code, discount_amount=excluded.discount_amount,
         verified_at=excluded.verified_at, is_test=excluded.is_test;
  if v_code='' then
    return jsonb_build_object('ok',true,'fee_eligible',false,'reason','no_code');
  end if;
  select * into v_partner from public.referral_partners
   where upper(btrim(code))=v_code order by (status='aktif') desc, created_at asc limit 1;
  if not found or v_partner.status<>'aktif' or v_partner.global_identity_id is null then
    return jsonb_build_object('ok',true,'fee_eligible',false,'reason','code_inactive');
  end if;
  if v_partner.global_identity_id=p_buyer_gid then
    return jsonb_build_object('ok',true,'fee_eligible',false,'reason','own_code');
  end if;
  insert into public.referral_items
    (owner_gid,referral_code,buyer_gid,app_type,order_ref,item_ref,
     item_price,verified_at,status,is_test,note)
  values (v_partner.global_identity_id,v_code,p_buyer_gid,p_app_type,
     p_order_ref,p_item_ref,p_item_price,coalesce(p_verified_at,now()),
     'terverifikasi',coalesce(p_is_test,false),p_note)
  on conflict (app_type,order_ref,item_ref) do update
     set owner_gid=excluded.owner_gid, referral_code=excluded.referral_code,
         buyer_gid=excluded.buyer_gid, item_price=excluded.item_price,
         verified_at=excluded.verified_at, status='terverifikasi',
         is_test=excluded.is_test, note=excluded.note, updated_at=now()
  returning * into v_item;
  v_summary := public.referral_monthly_summary(
    v_partner.global_identity_id, v_item.period_month);
  return jsonb_build_object('ok',true,'fee_eligible',true,
    'item_id',v_item.id,'owner_gid',v_partner.global_identity_id,
    'owner_name',v_partner.nama,'referral_code',v_code,
    'is_test',v_item.is_test,'summary',v_summary);
end $$;
revoke all on function public.referral_record_verified_item(
  text,text,text,text,bigint,text,timestamptz,boolean,bigint,text,text)
  from public, anon, authenticated;
grant execute on function public.referral_record_verified_item(
  text,text,text,text,bigint,text,timestamptz,boolean,bigint,text,text)
  to service_role;

-- 12) Trigger fee Ide Bisnis skema baru.
create or replace function public.ide_bisnis_referral_fee_trigger()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_res jsonb; v_summary jsonb; v_is_test boolean;
begin
  if tg_op='UPDATE' and old.status='terverifikasi'
     and new.status<>'terverifikasi' and new.referral_paid_at is null then
    update public.referral_items
       set status=case when new.status='dibatalkan' then 'dibatalkan' else 'direfund' end,
           updated_at=now()
     where app_type='idebisnis' and order_ref=new.id::text and item_ref=new.blueprint_key;
    delete from public.referral_purchase_ledger
     where app_type='idebisnis' and order_ref=new.id::text and item_ref=new.blueprint_key;
    new.referral_fee:=0; new.referral_ready_at:=null; return new;
  end if;
  if new.status='terverifikasi'
     and (tg_op='INSERT' or coalesce(old.status,'')<>'terverifikasi') then
    v_is_test := coalesce(new.note,'') ilike '%TES%'
                 or coalesce(new.buyer_name,'') ilike 'Tes %';
    v_res := public.referral_record_verified_item(
      'idebisnis', new.id::text, new.blueprint_key, new.global_identity_id,
      coalesce(new.amount,0), new.referral_code,
      coalesce(new.verified_at,now()), v_is_test,
      coalesce(new.promo_discount,0), new.promo_code,
      case when v_is_test then 'TES - pembayaran uji tanpa uang' end);
    if coalesce((v_res->>'fee_eligible')::boolean,false) then
      v_summary := v_res->'summary';
      new.referral_sale_no := (v_summary->>'items')::int;
      new.referral_tier_pct := (v_summary->>'tier_pct')::int;
      new.referral_fee := least(300000,
        floor(coalesce(new.amount,0)*(v_summary->>'tier_pct')::int/100.0)::bigint);
      new.referral_ready_at := ((v_summary->>'payout_due_date')::date
        + time '23:59:59') at time zone 'Asia/Jakarta';
    else
      new.referral_fee:=0; new.referral_tier_pct:=null;
      new.referral_sale_no:=null; new.referral_ready_at:=null;
    end if;
  end if;
  return new;
end $$;

-- 13) Buat pesanan Ide Bisnis v2: validator bersama + tumpuk terbesar, atomik.
create or replace function public.ide_bisnis_create_order_v2(
  p_global_identity_id text, p_buyer_name text, p_buyer_wa text,
  p_blueprint_key text, p_blueprint_slug text, p_package_key text,
  p_bundle_app text, p_amount bigint, p_payment_method text,
  p_referral_code text, p_note text, p_promo_code text)
returns public.ide_bisnis_orders
language plpgsql security definer set search_path=public as $$
declare v_val jsonb; v_order public.ide_bisnis_orders%rowtype;
        v_discount bigint; v_source text;
begin
  if p_amount is null or p_amount<=0 then
    raise exception 'invalid_amount' using errcode='P0001';
  end if;
  v_val := public.referral_validate_code(
    coalesce(nullif(btrim(coalesce(p_referral_code,'')),''), p_promo_code),
    p_amount, 'idebisnis', p_global_identity_id,
    case when nullif(btrim(coalesce(p_referral_code,'')),'') is not null
         then p_promo_code end,
    p_blueprint_key, p_package_key);
  if coalesce(btrim(coalesce(p_promo_code,'')),'')<>''
     and not coalesce((v_val->>'promo_valid')::boolean,false)
     and coalesce((v_val->>'discount_source')::text,'')<>'referral' then
    raise exception 'promo_invalid' using errcode='P0001';
  end if;
  if coalesce(btrim(coalesce(p_referral_code,'')),'')<>''
     and coalesce(v_val->>'reason','') in ('own_code','code_inactive') then
    raise exception 'referral_invalid' using errcode='P0001';
  end if;
  v_discount := coalesce((v_val->>'discount_amount')::bigint,0);
  v_source := v_val->>'discount_source';
  insert into public.ide_bisnis_orders
    (global_identity_id,buyer_name,buyer_wa,blueprint_key,blueprint_slug,
     package_key,bundle_app,amount,amount_before_discount,promo_code,
     promo_discount,referral_discount,discount_source,payment_method,
     referral_code,note,status)
  values (p_global_identity_id,coalesce(p_buyer_name,''),coalesce(p_buyer_wa,''),
     p_blueprint_key,p_blueprint_slug,p_package_key,p_bundle_app,
     p_amount-v_discount,p_amount,
     case when v_source='promo' then upper(btrim(p_promo_code)) end,
     case when v_source='promo' then v_discount else 0 end,
     case when v_source='referral' then v_discount else 0 end,
     v_source,p_payment_method,
     nullif(upper(btrim(coalesce(p_referral_code,''))),''),p_note,
     'menunggu_pembayaran')
  returning * into v_order;
  if v_source='promo' then
    update public.ide_bisnis_promos
       set used_count=used_count+1,updated_at=now()
     where code=upper(btrim(p_promo_code));
  end if;
  return v_order;
end $$;
revoke all on function public.ide_bisnis_create_order_v2(
  text,text,text,text,text,text,text,bigint,text,text,text,text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_create_order_v2(
  text,text,text,text,text,text,text,bigint,text,text,text,text) to service_role;

-- 14) Statistik referral akun login: bulanan per item, semua aplikasi.
create or replace function public.account_my_ide_referral()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_gid text:=public.current_global_identity_id();
        v_partner public.referral_partners%rowtype;
        v_period date:=date_trunc('month',now() at time zone 'Asia/Jakarta')::date;
        v_summary jsonb; v_fee_total bigint; v_fee_ready bigint;
begin
  if v_gid is null then return jsonb_build_object('ok',false,'code','not_signed_in'); end if;
  select * into v_partner from public.referral_partners
   where global_identity_id=v_gid order by created_at asc limit 1;
  v_summary := public.referral_monthly_summary(v_gid,v_period);
  select coalesce(sum((public.referral_monthly_summary(v_gid,p)->>'fee_non_test')::bigint),0),
         coalesce(sum((public.referral_monthly_summary(v_gid,p)->>'fee_non_test')::bigint)
                  filter (where p<v_period),0)
    into v_fee_total, v_fee_ready
    from (select distinct period_month p from public.referral_items
           where owner_gid=v_gid and status='terverifikasi') s;
  v_fee_ready := greatest(0, coalesce(v_fee_ready,0) - coalesce((
    select sum(amount) from public.ide_bisnis_referral_payouts
     where global_identity_id=v_gid and status in ('menunggu','dibayar')),0));
  return jsonb_build_object(
    'ok',true,'code',v_partner.code,'is_mitra',coalesce(v_partner.is_mitra,false),
    'basis','item_bulanan','period_month',v_period,
    'items_this_month',(v_summary->>'items')::int,
    'items_test_this_month',(v_summary->>'items_test')::int,
    'tier_name',v_summary->>'tier_name','tier_pct',(v_summary->>'tier_pct')::int,
    'fee_this_month',(v_summary->>'fee')::bigint,
    'fee_test_this_month',(v_summary->>'fee_test')::bigint,
    'fee_total',coalesce(v_fee_total,0),'fee_ready',v_fee_ready,
    'payout_due_date',v_summary->>'payout_due_date','payout_min',100000,
    'fee_cap_per_item',300000,'diskon_pemakai_kode_pct',5,
    'balance_for_license',v_fee_ready,
    'items',coalesce((select jsonb_agg(jsonb_build_object(
        'app_type',app_type,'order_ref',order_ref,'item_ref',item_ref,
        'item_price',item_price,'verified_at',verified_at,
        'period_month',period_month,'is_test',is_test)
        order by verified_at desc)
      from public.referral_items
     where owner_gid=v_gid and status='terverifikasi'),'[]'::jsonb));
end $$;
revoke all on function public.account_my_ide_referral() from public, anon;
grant execute on function public.account_my_ide_referral() to authenticated, service_role;

create or replace function public.referral_stats()
returns jsonb language sql stable security definer set search_path=public as $$
  select public.account_my_ide_referral() || jsonb_build_object(
    'basis','item_bulanan','fee_cap_per_item',300000,'payout_min',100000,
    'diskon_pemakai_kode_pct',5,'tumpuk_diskon','terbesar',
    'tiers',jsonb_build_array(
      jsonb_build_object('name','Bronze','max_items',10,'pct',8),
      jsonb_build_object('name','Silver','max_items',50,'pct',10),
      jsonb_build_object('name','Gold','max_items',null,'pct',15)))
$$;
revoke all on function public.referral_stats() from public, anon;
grant execute on function public.referral_stats() to authenticated, service_role;

-- 15) Pengajuan cair: hanya fee non-TES bulan yang sudah tutup.
create or replace function public.account_request_ide_referral_payout(p_bank_info text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_gid text:=public.current_global_identity_id(); v_stats jsonb;
        v_total bigint; v_ids uuid[]; v_id uuid;
begin
  if v_gid is null then return jsonb_build_object('ok',false,'code','no_session'); end if;
  if p_bank_info is null or length(btrim(p_bank_info))<4 then
    return jsonb_build_object('ok',false,'code','bank_info_required'); end if;
  v_stats:=public.account_my_ide_referral();
  if v_stats->>'code' is null then
    return jsonb_build_object('ok',false,'code','no_code'); end if;
  if exists (select 1 from public.ide_bisnis_referral_payouts
              where global_identity_id=v_gid and status='menunggu') then
    return jsonb_build_object('ok',false,'code','pending_exists'); end if;
  v_total:=coalesce((v_stats->>'fee_ready')::bigint,0);
  if v_total<100000 then
    return jsonb_build_object('ok',false,'code','below_min','fee_ready',v_total); end if;
  select coalesce(array_agg(id),'{}') into v_ids from public.ide_bisnis_orders
   where upper(btrim(coalesce(referral_code,'')))=upper(btrim(v_stats->>'code'))
     and status='terverifikasi' and coalesce(referral_fee,0)>0
     and referral_paid_at is null
     and coalesce(note,'') not ilike '%TES%';
  insert into public.ide_bisnis_referral_payouts
    (global_identity_id,referral_code,amount,bank_info,order_ids)
  values (v_gid,v_stats->>'code',v_total,btrim(p_bank_info),v_ids)
  returning id into v_id;
  return jsonb_build_object('ok',true,'payout_id',v_id,'amount',v_total);
end $$;
revoke all on function public.account_request_ide_referral_payout(text) from public, anon;
grant execute on function public.account_request_ide_referral_payout(text)
  to authenticated, service_role;

commit;

-- 16) Kode referral baru: persen 5, tanpa min purchase.
begin;
CREATE OR REPLACE FUNCTION public.account_ensure_referral_for_gid(p_gid text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_gi   public.global_identities%rowtype;
  v_p    public.referral_partners%rowtype;
  v_code text;
  v_nama text;
  v_cfg  jsonb := '{}'::jsonb;
  v_discount    numeric := 5;
  v_min_purchase numeric := 0;
  v_expire_days integer := 3650;
  v_new_count   integer := 0;
begin
  if p_gid is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_input');
  end if;

  select * into v_gi from public.global_identities where id = p_gid;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'identity_not_found');
  end if;
  if v_gi.phone_e164 like 'unverified:%' then
    return jsonb_build_object('ok', false, 'code', 'no_phone',
      'reason', 'akun belum punya nomor WhatsApp');
  end if;

  v_p := public.account_partner_for_gid(p_gid);

  -- Belum punya baris mitra → buat (ini yang membuat kode jadi otomatis).
  if v_p.id is null then
    select count(*)::int into v_new_count
      from public.referral_partners
     where created_at > now() - interval '1 hour';
    if v_new_count >= 200 then
      return jsonb_build_object('ok', false, 'code', 'rate_limited');
    end if;

    v_nama := coalesce(
      nullif(btrim(coalesce(v_gi.display_name, '')), ''),
      'Akun ' || right(v_gi.phone_e164, 4)
    );

    insert into public.referral_partners (
      code, nama, no_whatsapp, status, tier, registered_via,
      approved_at, approved_by, global_identity_id
    )
    values (
      public.partner_gen_code(), v_nama, v_gi.phone_e164,
      'aktif', 'bronze', 'akun', now(), 'auto', p_gid
    )
    returning * into v_p;
  end if;

  -- Pastikan tautan gid terisi (data lama bisa null).
  if v_p.global_identity_id is null then
    update public.referral_partners
       set global_identity_id = p_gid, updated_at = now()
     where id = v_p.id;
    v_p.global_identity_id := p_gid;
  end if;

  -- Dompet (kalau belum ada).
  insert into public.referral_wallets (partner_id, app_type)
  values (v_p.id, 'kaki5')
  on conflict (partner_id) do nothing;

  -- Kode referral universal.
  select code into v_code
    from public.license_codes
   where owner_partner_id = v_p.id
     and kind = 'referral'
   order by created_at asc
   limit 1;

  if v_code is null then
    select coalesce(value, '{}'::jsonb) into v_cfg
      from public.settings where key = 'referral_config';
    v_discount     := coalesce((v_cfg->>'diskon_pemakai_kode_pct')::numeric, 5);
    v_min_purchase := 0;
    v_expire_days  := 3650;

    v_code := v_p.code;

    insert into public.license_codes (
      code, kind, app_type, owner_partner_id, created_by, status, expires_at,
      discount_type, discount_value, min_purchase, notes
    )
    values (
      v_code, 'referral', '*', v_p.id, 'mitra', 'aktif',
      now() + (v_expire_days || ' days')::interval,
      'percent', v_discount, v_min_purchase, 'Kode referral akun (universal)'
    )
    on conflict (code) do update
      set owner_partner_id = v_p.id,
          app_type = '*',
          status = 'aktif',
          updated_at = now();
  else
    -- Kode ada tapi mungkin kedaluwarsa/nonaktif → segarkan masa berlaku.
    update public.license_codes
       set status = 'aktif',
           expires_at = greatest(coalesce(expires_at, now()), now() + interval '3650 days'),
           updated_at = now()
     where code = v_code
       and (status <> 'aktif' or expires_at <= now());
  end if;

  return jsonb_build_object(
    'ok', true,
    'code', v_code,
    'partner_id', v_p.id,
    'status', v_p.status,
    'kota', v_p.kota,
    'provinsi', v_p.provinsi,
    'tier', v_p.tier
  );
end;
$function$;
commit;
