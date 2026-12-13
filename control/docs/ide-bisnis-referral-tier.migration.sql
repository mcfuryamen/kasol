-- ============================================================
-- SUPERSEDED 13 Des 2026 — JANGAN JALANKAN ULANG.
-- Skema lama di bawah (kumulatif selamanya, cap per pesanan,
-- cair sesudah masa refund) digantikan skema tier bulanan per
-- item: docs/referral-tier-bulanan.migration.sql (draf, belum
-- diterapkan). Berkas ini dipertahankan sebagai catatan skema
-- yang pernah/ sedang berjalan di produksi sampai migrasi baru
-- diterapkan atas persetujuan eksplisit nobi.
-- ============================================================
-- Tier referral Ide Bisnis (keputusan nobi 2026-12-12).
-- Penjualan terverifikasi kumulatif per pemilik kode: 0-10 fee 8%,
-- 11-50 fee 10%, 51+ fee 15%. Cap Rp300.000/pesanan. Naik tier berlaku
-- pesanan berikutnya (fee dikunci saat verifikasi, tidak retroaktif).
-- Cair sesudah verifikasi + masa refund (settings.ide_bisnis_referral_config
-- refund_days, default 7). Payout minimal Rp100.000. Beli kode sendiri
-- tidak menghasilkan fee. Target: Supabase Control hhywrvedlwljawgxzpkq.

alter table public.ide_bisnis_orders
  add column if not exists referral_fee bigint check (referral_fee is null or referral_fee >= 0),
  add column if not exists referral_tier_pct int check (referral_tier_pct in (8,10,15)),
  add column if not exists referral_sale_no int check (referral_sale_no is null or referral_sale_no > 0),
  add column if not exists referral_ready_at timestamptz,
  add column if not exists referral_paid_at timestamptz;

create or replace function public.ide_bisnis_referral_fee_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_owner text; v_count int; v_pct int; v_refund_days int;
begin
  -- Refund/batal sesudah terverifikasi: fee yang belum cair gugur.
  if tg_op = 'UPDATE' and old.status = 'terverifikasi'
     and new.status <> 'terverifikasi' and new.referral_paid_at is null then
    new.referral_fee := 0; new.referral_ready_at := null; return new;
  end if;
  if new.status = 'terverifikasi'
     and (tg_op = 'INSERT' or coalesce(old.status,'') <> 'terverifikasi')
     and new.referral_code is not null and btrim(new.referral_code) <> ''
     and new.referral_fee is null then
    select global_identity_id into v_owner from public.referral_partners
      where upper(btrim(code)) = upper(btrim(new.referral_code)) limit 1;
    if v_owner is null or v_owner = new.global_identity_id then
      new.referral_fee := 0; return new; -- kode tak dikenal / beli sendiri
    end if;
    select count(*) into v_count from public.ide_bisnis_orders o
      join public.referral_partners p on upper(btrim(p.code)) = upper(btrim(o.referral_code))
      where p.global_identity_id = v_owner and o.status = 'terverifikasi'
        and coalesce(o.referral_fee,0) > 0 and o.id <> new.id;
    new.referral_sale_no := v_count + 1;
    v_pct := case when new.referral_sale_no <= 10 then 8
                  when new.referral_sale_no <= 50 then 10 else 15 end;
    new.referral_tier_pct := v_pct;
    new.referral_fee := least(300000, floor(coalesce(new.amount,0) * v_pct / 100.0)::bigint);
    select coalesce((value->>'refund_days')::int, 7) into v_refund_days
      from public.settings where key = 'ide_bisnis_referral_config';
    new.referral_ready_at := coalesce(new.verified_at, now())
      + make_interval(days => coalesce(v_refund_days,7));
  end if;
  return new;
end $$;

drop trigger if exists ide_bisnis_referral_fee on public.ide_bisnis_orders;
create trigger ide_bisnis_referral_fee before insert or update on public.ide_bisnis_orders
  for each row execute function public.ide_bisnis_referral_fee_trigger();

-- Ringkasan referral Ide Bisnis milik akun login (portal mitra).
create or replace function public.account_my_ide_referral()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_gid text; v_code text; v_sales int; v_pct int;
begin
  select (auth.jwt() -> 'app_metadata' ->> 'gid') into v_gid;
  if v_gid is null then return jsonb_build_object('ok', false); end if;
  select code into v_code from public.referral_partners
    where global_identity_id = v_gid limit 1;
  select count(*) into v_sales from public.ide_bisnis_orders
    where upper(btrim(coalesce(referral_code,''))) = upper(btrim(coalesce(v_code,'')))
      and status = 'terverifikasi' and coalesce(referral_fee,0) > 0;
  v_pct := case when v_sales < 10 then 8 when v_sales < 50 then 10 else 15 end;
  return jsonb_build_object('ok', true, 'code', v_code, 'sales', v_sales,
    'tier_pct', v_pct,
    'next_tier_at', case when v_sales < 10 then 11 when v_sales < 50 then 51 end,
    'fee_total', coalesce((select sum(referral_fee) from public.ide_bisnis_orders
      where upper(btrim(coalesce(referral_code,''))) = upper(btrim(coalesce(v_code,'')))
        and status='terverifikasi'),0),
    'fee_ready', coalesce((select sum(referral_fee) from public.ide_bisnis_orders
      where upper(btrim(coalesce(referral_code,''))) = upper(btrim(coalesce(v_code,'')))
        and status='terverifikasi' and referral_ready_at <= now()
        and referral_paid_at is null),0),
    'payout_min', 100000,
    'orders', coalesce((select jsonb_agg(jsonb_build_object(
        'blueprint', blueprint_slug, 'amount', amount, 'fee', referral_fee,
        'tier_pct', referral_tier_pct, 'sale_no', referral_sale_no,
        'ready_at', referral_ready_at, 'paid_at', referral_paid_at,
        'verified_at', verified_at) order by verified_at desc)
      from public.ide_bisnis_orders
      where upper(btrim(coalesce(referral_code,''))) = upper(btrim(coalesce(v_code,'')))
        and status='terverifikasi'), '[]'::jsonb));
end $$;
revoke all on function public.account_my_ide_referral() from public, anon;
grant execute on function public.account_my_ide_referral() to authenticated;

-- Konfigurasi skema (refund 7 hari keputusan nobi 2026-12-12).
insert into public.settings (key, value)
values ('ide_bisnis_referral_config', jsonb_build_object(
  'refund_days', 7, 'payout_min', 100000, 'fee_cap', 300000,
  'tiers', jsonb_build_array(
    jsonb_build_object('max_sales', 10, 'pct', 8),
    jsonb_build_object('max_sales', 50, 'pct', 10),
    jsonb_build_object('max_sales', null, 'pct', 15))))
on conflict (key) do nothing;

-- referral_stats: dibaca web Ide Bisnis (kartu Program Referral) dan
-- portal mitra; angka nyata milik akun login saja.
create or replace function public.referral_stats()
returns jsonb language sql security definer set search_path = public as $$
  select public.account_my_ide_referral()
    || jsonb_build_object('refund_days', 7, 'fee_cap', 300000,
         'tiers', jsonb_build_array(
           jsonb_build_object('max_sales', 10, 'pct', 8),
           jsonb_build_object('max_sales', 50, 'pct', 10),
           jsonb_build_object('max_sales', null, 'pct', 15)))
$$;
revoke all on function public.referral_stats() from public, anon;
grant execute on function public.referral_stats() to authenticated;
