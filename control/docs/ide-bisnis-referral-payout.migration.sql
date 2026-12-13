-- Pencairan fee referral Ide Bisnis (keputusan nobi 2026-12-12).
-- Melengkapi ide-bisnis-referral-tier.migration.sql: fee_ready yang sudah
-- lewat masa refund 7 hari bisa diajukan cair (min Rp100.000), admin
-- memproses, dan pesanan yang ikut cair ditandai referral_paid_at.
-- Target: Supabase Control hhywrvedlwljawgxzpkq. DITERAPKAN 2026-12-12
-- 16:45 WIB atas perintah nobi (dry-run rollback dulu, lalu commit;
-- terverifikasi tabel+RLS+grant RPC, anon ditolak). Uji e2e sandbox 7/7:
-- hidden_files/referral-e2e.

create table if not exists public.ide_bisnis_referral_payouts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  global_identity_id text not null,
  referral_code text not null,
  amount bigint not null check (amount >= 100000),
  bank_info text not null,
  order_ids uuid[] not null,
  status text not null default 'menunggu' check (status in ('menunggu','dibayar','ditolak')),
  admin_note text,
  processed_at timestamptz,
  paid_at timestamptz
);
alter table public.ide_bisnis_referral_payouts enable row level security;
revoke all on table public.ide_bisnis_referral_payouts from public, anon, authenticated;

-- Ajukan pencairan: kunci baris pesanan siap-cair milik pemanggil,
-- tolak bila total < Rp100.000 atau ada pengajuan menunggu.
create or replace function public.account_request_ide_referral_payout(p_bank_info text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_gid text; v_code text; v_ids uuid[]; v_total bigint; v_id uuid;
begin
  select (auth.jwt() -> 'app_metadata' ->> 'gid') into v_gid;
  if v_gid is null then return jsonb_build_object('ok', false, 'code', 'no_session'); end if;
  if p_bank_info is null or length(btrim(p_bank_info)) < 4 then
    return jsonb_build_object('ok', false, 'code', 'bank_info_required'); end if;
  select code into v_code from public.referral_partners
    where global_identity_id = v_gid limit 1;
  if v_code is null then return jsonb_build_object('ok', false, 'code', 'no_code'); end if;
  if exists (select 1 from public.ide_bisnis_referral_payouts
             where global_identity_id = v_gid and status = 'menunggu') then
    return jsonb_build_object('ok', false, 'code', 'pending_exists'); end if;
  select array_agg(id), coalesce(sum(referral_fee),0) into v_ids, v_total
    from (select id, referral_fee from public.ide_bisnis_orders
          where upper(btrim(coalesce(referral_code,''))) = upper(btrim(v_code))
            and status = 'terverifikasi' and coalesce(referral_fee,0) > 0
            and referral_ready_at <= now() and referral_paid_at is null
          for update) s;
  if v_total < 100000 then
    return jsonb_build_object('ok', false, 'code', 'below_min', 'fee_ready', v_total); end if;
  insert into public.ide_bisnis_referral_payouts
    (global_identity_id, referral_code, amount, bank_info, order_ids)
  values (v_gid, v_code, v_total, btrim(p_bank_info), v_ids) returning id into v_id;
  return jsonb_build_object('ok', true, 'payout_id', v_id, 'amount', v_total,
    'orders', coalesce(array_length(v_ids,1),0));
end $$;
revoke all on function public.account_request_ide_referral_payout(text) from public, anon;
grant execute on function public.account_request_ide_referral_payout(text) to authenticated;

-- Admin menandai dibayar (hanya service role / proxy Control):
-- pesanan terkait ditandai referral_paid_at agar tidak cair dua kali.
create or replace function public.ide_referral_payout_mark_paid(p_payout_id uuid, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v record;
begin
  select * into v from public.ide_bisnis_referral_payouts
    where id = p_payout_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v.status <> 'menunggu' then
    return jsonb_build_object('ok', false, 'code', 'already_processed', 'status', v.status); end if;
  update public.ide_bisnis_orders set referral_paid_at = now()
    where id = any(v.order_ids) and referral_paid_at is null;
  update public.ide_bisnis_referral_payouts
    set status = 'dibayar', paid_at = now(), processed_at = now(), admin_note = p_note
    where id = p_payout_id;
  return jsonb_build_object('ok', true, 'amount', v.amount);
end $$;
revoke all on function public.ide_referral_payout_mark_paid(uuid, text) from public, anon, authenticated;

-- Daftar pengajuan pencairan milik akun login (status di portal mitra).
-- Tambahan sesi repo mitra 2026-12-12: tabel di atas tertutup untuk
-- authenticated, jadi status menunggu/dibayar/ditolak dibaca lewat RPC ini.
create or replace function public.account_my_ide_referral_payouts()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_gid text;
begin
  select (auth.jwt() -> 'app_metadata' ->> 'gid') into v_gid;
  if v_gid is null then return jsonb_build_object('ok', false, 'code', 'no_session'); end if;
  return jsonb_build_object('ok', true, 'payouts', coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', id, 'amount', amount, 'bank_info', bank_info,
        'orders', coalesce(array_length(order_ids,1),0), 'status', status,
        'admin_note', admin_note, 'created_at', created_at,
        'processed_at', processed_at, 'paid_at', paid_at)
      order by created_at desc)
    from public.ide_bisnis_referral_payouts
    where global_identity_id = v_gid), '[]'::jsonb));
end $$;
revoke all on function public.account_my_ide_referral_payouts() from public, anon;
grant execute on function public.account_my_ide_referral_payouts() to authenticated;
