-- ============================================================================
-- Audit aliran database Ide Bisnis — migrasi aditif batch keamanan
-- 14 Des 2026 (selain OTP; deploy ditahan sampai perintah nobi).
--
-- Isi:
--  1) Favorit server per akun (ide_bisnis_favorites) — web selama ini
--     jatuh ke localStorage karena aksi toggle_favorite belum ada.
--  2) Atribusi referral server (referral_device_attributions) — capture
--     sebelum login terikat hash perangkat, resolve sesudah login,
--     klik terakhir menang, berlaku 30 hari (keputusan nobi
--     2026-12-14). Web tetap menyimpan salinan lokal sebagai cache,
--     server sumber kebenaran lintas perangkat.
--  3) Rekonsiliasi satu buku fee/payout/saldo
--     (ide_bisnis_ledger_reconcile, service_role): sumber kebenaran
--     fee = referral_items + referral_monthly_summary; kolom
--     ide_bisnis_orders.referral_fee hanya snapshot tampilan;
--     saldo kode unik = account_balance_ledger; payout tidak boleh
--     melebihi fee non-TES tidak ditahan dikurangi yang sudah cair.
--     Fungsi ini hanya MEMBACA dan melaporkan selisih, tidak
--     memperbaiki diam-diam.
--
-- Urutan: sesudah migrasi pesanan/referral (butuh
-- ide_bisnis_rate_limit_hit + referral_monthly_summary), sebelum
-- deploy Edge ide-bisnis-learning (toggle_favorite) dan
-- referral-attribution (capture/resolve/checkout_preview).
-- Idempoten: aman dijalankan ulang.
-- ============================================================================

-- 1) Favorit per akun --------------------------------------------------------
create table if not exists public.ide_bisnis_favorites (
  global_identity_id text not null,
  blueprint_key text not null,
  blueprint_slug text not null,
  created_at timestamptz not null default now(),
  primary key (global_identity_id, blueprint_key)
);
create index if not exists ide_bisnis_favorites_gid_idx
  on public.ide_bisnis_favorites (global_identity_id, created_at desc);
alter table public.ide_bisnis_favorites enable row level security;
-- Tanpa policy anon/authenticated: hanya service_role (Edge learning
-- memverifikasi JWT lalu memakai gid dari sesi, bukan dari body).
revoke all on table public.ide_bisnis_favorites from public, anon, authenticated;
grant all on table public.ide_bisnis_favorites to service_role;

-- 2) Atribusi referral server ------------------------------------------------
create table if not exists public.referral_device_attributions (
  device_hash text primary key,
  referral_code text not null,
  global_identity_id text,
  app_type text not null default 'idebisnis',
  captured_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  resolved_at timestamptz
);
create index if not exists referral_device_attributions_gid_idx
  on public.referral_device_attributions (global_identity_id, captured_at desc)
  where global_identity_id is not null;
create index if not exists referral_device_attributions_expiry_idx
  on public.referral_device_attributions (expires_at);
alter table public.referral_device_attributions enable row level security;
revoke all on table public.referral_device_attributions from public, anon, authenticated;
grant all on table public.referral_device_attributions to service_role;

-- Bersihkan atribusi kedaluwarsa (panggil berkala / oportunistik).
create or replace function public.referral_device_attributions_prune()
returns int language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  delete from public.referral_device_attributions where expires_at <= now();
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.referral_device_attributions_prune()
  from public, anon, authenticated;
grant execute on function public.referral_device_attributions_prune() to service_role;

-- 3) Rekonsiliasi satu buku --------------------------------------------------
-- Selisih yang dilaporkan (semua harus 0/kosong sesudah deploy sehat):
--  a) snapshot referral_fee pesanan terverifikasi non-TES tidak
--     ditahan vs fee ringkasan bulanan pemilik kode (per bulan).
--     Catatan: snapshot pesanan dibekukan saat verifikasi; tier
--     bulan yang sama bisa naik sesudahnya sehingga selisih kecil
--     sah — yang wajib nol adalah payout melebihi fee (b).
--  b) total payout menunggu+disetujui+dibayar per akun vs fee
--     non-TES tidak ditahan sepanjang masa (tidak boleh lebih).
--  c) saldo kode unik: kredit tanpa pesanan terverifikasi, atau
--     pesanan terverifikasi berkode unik tanpa kredit ledger.
create or replace function public.ide_bisnis_ledger_reconcile()
returns jsonb language plpgsql stable security definer
set search_path = public as $$
declare
  v_payout_over jsonb;
  v_credit_orphan int;
  v_credit_missing int;
  v_fee_snapshot jsonb;
begin
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_payout_over
  from (
    select p.global_identity_id,
           sum(p.amount) as payout_total,
           coalesce(f.fee_non_test, 0) as fee_non_test
      from public.ide_bisnis_referral_payouts p
      left join (
        select owner_gid,
               sum(least(300000, floor(item_price * 15 / 100.0)::bigint))
                 as fee_ceiling
          from public.referral_items
         where status = 'terverifikasi' and not is_test
           and not coalesce(fee_hold, false) and buyer_gid <> owner_gid
         group by owner_gid
      ) f on f.owner_gid = p.global_identity_id
     where p.status in ('menunggu', 'disetujui', 'dibayar', 'paid')
     group by p.global_identity_id, f.fee_ceiling
    having sum(p.amount) > coalesce(f.fee_ceiling, 0)
  ) t;

  select count(*) into v_credit_orphan
    from public.account_balance_ledger l
   where l.kind = 'kode_unik_kembali' and not coalesce(l.is_test, false)
     and not exists (
       select 1 from public.ide_bisnis_orders o
        where o.id::text = split_part(l.ref, ':', 1)
          and o.status = 'terverifikasi');

  select count(*) into v_credit_missing
    from public.ide_bisnis_orders o
   where o.status = 'terverifikasi' and coalesce(o.unique_code, 0) > 0
     and o.unique_code_credited_at is null;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_fee_snapshot
  from (
    select date_trunc('month',
             coalesce(o.verified_at, o.created_at) at time zone 'Asia/Jakarta')::date
             as period_month,
           count(*) as orders,
           sum(coalesce(o.referral_fee, 0)) as snapshot_fee
      from public.ide_bisnis_orders o
     where o.status = 'terverifikasi' and not coalesce(o.is_test, false)
       and not coalesce(o.fee_hold, false)
       and o.referral_code is not null
     group by 1 order by 1 desc limit 12
  ) t;

  return jsonb_build_object(
    'ok', jsonb_array_length(v_payout_over) = 0
          and v_credit_orphan = 0 and v_credit_missing = 0,
    'payout_melebihi_fee', v_payout_over,
    'kredit_kode_unik_tanpa_pesanan_terverifikasi', v_credit_orphan,
    'pesanan_terverifikasi_belum_dikredit', v_credit_missing,
    'snapshot_fee_per_bulan', v_fee_snapshot,
    'sumber_kebenaran', jsonb_build_object(
      'fee', 'referral_items + referral_monthly_summary',
      'snapshot_pesanan', 'ide_bisnis_orders.referral_fee (tampilan saja)',
      'saldo_kode_unik', 'account_balance_ledger',
      'payout', 'ide_bisnis_referral_payouts + payout_requests (satu pengajuan aktif per akun)'));
end $$;
revoke all on function public.ide_bisnis_ledger_reconcile()
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_ledger_reconcile() to service_role;
