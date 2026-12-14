-- ============================================================================
-- Hardening AI gateway + login PIN (workstream B keamanan Ide Bisnis,
-- 2026-12-14). TANPA OTP WA (keputusan nobi: perbaiki selain OTP).
--
-- Isi:
-- 1. Kuota AI atomik fail-closed: reservasi SEBELUM provider dipanggil,
--    commit sesudah jawaban sah, refund bila provider gagal. Satu pool
--    bulanan per akun (mentor+asisten), sub-cap per fitur, rate limit
--    per menit, dan batas konkurensi — semuanya di dalam satu transaksi
--    ber-advisory-lock per akun, jadi rotasi feature / request paralel
--    tidak bisa menggandakan kuota.
-- 2. Lockout login progresif per akun + IP untuk Edge Function
--    account-login (jalur langsung Supabase Auth tetap ada sampai
--    CAPTCHA/rate-limit dashboard dinyalakan — lihat dokumen pendamping
--    ide-bisnis-ai-auth-hardening.md).
--
-- Urutan deploy: migrasi ini DULU, baru Edge Function ai-gateway +
-- account-login. Semua RPC hanya service_role; tabel RLS default-deny.
-- Idempoten: aman dijalankan ulang.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Kuota AI
-- ----------------------------------------------------------------------------
create table if not exists public.ai_quota_reservations (
  id uuid primary key default gen_random_uuid(),
  gid text not null,
  feature text not null check (feature in ('mentor', 'asisten')),
  period text not null, -- YYYY-MM zona Asia/Jakarta
  state text not null default 'reserved'
    check (state in ('reserved', 'committed', 'refunded')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 minutes',
  settled_at timestamptz
);
create index if not exists ai_quota_reservations_gid_period_idx
  on public.ai_quota_reservations (gid, period, state);
create index if not exists ai_quota_reservations_gid_created_idx
  on public.ai_quota_reservations (gid, created_at desc);

alter table public.ai_quota_reservations enable row level security;
revoke all on public.ai_quota_reservations from anon, authenticated;

create or replace function public.ai_quota_period()
returns text language sql stable as $$
  select to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')
$$;

-- Reservasi atomik. Mengembalikan jsonb:
--   {ok:true, reservation_id, total, used, remaining, feature_used, feature_cap}
--   {ok:false, code:'quota_exceeded'|'feature_quota_exceeded'|'rate_limited'|'busy',
--    total, used, remaining, feature_used, feature_cap, retry_after_sec?}
create or replace function public.ai_quota_reserve(
  p_gid text,
  p_feature text,
  p_total integer,
  p_feature_cap integer,
  p_rate_per_minute integer,
  p_max_concurrent integer
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_period text := public.ai_quota_period();
  v_used integer;
  v_feature_used integer;
  v_recent integer;
  v_active integer;
  v_id uuid;
begin
  if p_gid is null or p_gid = '' or p_feature not in ('mentor', 'asisten') then
    return jsonb_build_object('ok', false, 'code', 'invalid_request');
  end if;
  -- Satu transaksi reservasi per akun pada satu waktu.
  perform pg_advisory_xact_lock(hashtext('ai_quota:' || p_gid));

  -- Reservasi basi (provider timeout / function mati) dikembalikan.
  update public.ai_quota_reservations
     set state = 'refunded', settled_at = now()
   where gid = p_gid and state = 'reserved' and expires_at < now();

  select count(*) filter (where state in ('committed', 'reserved')),
         count(*) filter (where state in ('committed', 'reserved') and feature = p_feature),
         count(*) filter (where state = 'reserved')
    into v_used, v_feature_used, v_active
    from public.ai_quota_reservations
   where gid = p_gid and period = v_period;

  select count(*) into v_recent
    from public.ai_quota_reservations
   where gid = p_gid and created_at > now() - interval '60 seconds';

  if v_recent >= p_rate_per_minute then
    return jsonb_build_object('ok', false, 'code', 'rate_limited',
      'total', p_total, 'used', v_used, 'remaining', greatest(p_total - v_used, 0),
      'feature_used', v_feature_used, 'feature_cap', p_feature_cap,
      'retry_after_sec', 60);
  end if;
  if v_active >= p_max_concurrent then
    return jsonb_build_object('ok', false, 'code', 'busy',
      'total', p_total, 'used', v_used, 'remaining', greatest(p_total - v_used, 0),
      'feature_used', v_feature_used, 'feature_cap', p_feature_cap,
      'retry_after_sec', 10);
  end if;
  if v_used >= p_total then
    return jsonb_build_object('ok', false, 'code', 'quota_exceeded',
      'total', p_total, 'used', v_used, 'remaining', 0,
      'feature_used', v_feature_used, 'feature_cap', p_feature_cap);
  end if;
  if v_feature_used >= p_feature_cap then
    return jsonb_build_object('ok', false, 'code', 'feature_quota_exceeded',
      'total', p_total, 'used', v_used, 'remaining', greatest(p_total - v_used, 0),
      'feature_used', v_feature_used, 'feature_cap', p_feature_cap);
  end if;

  insert into public.ai_quota_reservations (gid, feature, period)
  values (p_gid, p_feature, v_period)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'reservation_id', v_id,
    'total', p_total, 'used', v_used + 1,
    'remaining', greatest(p_total - v_used - 1, 0),
    'feature_used', v_feature_used + 1, 'feature_cap', p_feature_cap);
end $$;

create or replace function public.ai_quota_settle(p_reservation_id uuid, p_state text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_row public.ai_quota_reservations%rowtype;
begin
  if p_state not in ('committed', 'refunded') then
    return jsonb_build_object('ok', false, 'code', 'invalid_request');
  end if;
  update public.ai_quota_reservations
     set state = p_state, settled_at = now()
   where id = p_reservation_id and state = 'reserved'
  returning * into v_row;
  -- Idempoten: settle kedua tidak mengubah apa pun.
  return jsonb_build_object('ok', true, 'changed', found);
end $$;

create or replace function public.ai_quota_status(p_gid text, p_total integer)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_period text := public.ai_quota_period();
  v_used integer;
begin
  update public.ai_quota_reservations
     set state = 'refunded', settled_at = now()
   where gid = p_gid and state = 'reserved' and expires_at < now();
  select count(*) into v_used
    from public.ai_quota_reservations
   where gid = p_gid and period = v_period
     and state in ('committed', 'reserved');
  return jsonb_build_object('ok', true, 'total', p_total, 'used', v_used,
    'remaining', greatest(p_total - v_used, 0), 'period', v_period);
end $$;

revoke all on function public.ai_quota_reserve(text, text, integer, integer, integer, integer)
  from anon, authenticated;
revoke all on function public.ai_quota_settle(uuid, text) from anon, authenticated;
revoke all on function public.ai_quota_status(text, integer) from anon, authenticated;
grant execute on function public.ai_quota_reserve(text, text, integer, integer, integer, integer)
  to service_role;
grant execute on function public.ai_quota_settle(uuid, text) to service_role;
grant execute on function public.ai_quota_status(text, integer) to service_role;

-- ----------------------------------------------------------------------------
-- 2. Lockout login progresif (per akun + IP)
-- ----------------------------------------------------------------------------
create table if not exists public.auth_login_attempts (
  id bigint generated always as identity primary key,
  wa_hash text not null, -- md5(wa ternormalisasi); bukan untuk keamanan, sekadar tidak menyimpan nomor mentah di tabel log
  ip text not null,
  success boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists auth_login_attempts_wa_idx
  on public.auth_login_attempts (wa_hash, created_at desc);
create index if not exists auth_login_attempts_ip_idx
  on public.auth_login_attempts (ip, created_at desc);

alter table public.auth_login_attempts enable row level security;
revoke all on public.auth_login_attempts from anon, authenticated;

-- Gerbang sebelum mencoba password. Gagal beruntun per akun:
-- 5x -> kunci 1 menit, tiap kegagalan berikutnya dobel (2,4,8,... maks 60 menit),
-- dihitung dari kegagalan terakhir dalam jendela 1 jam.
-- Per IP: 30 kegagalan / 15 menit -> kunci 15 menit (menahan credential
-- stuffing lintas akun dari satu IP tanpa mengunci NAT bersama terlalu lama).
create or replace function public.auth_login_guard(p_wa text, p_ip text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_hash text := md5(coalesce(p_wa, ''));
  v_failures integer;
  v_last timestamptz;
  v_lock_seconds integer;
  v_ip_failures integer;
  v_ip_last timestamptz;
begin
  select count(*), max(created_at) into v_failures, v_last
    from public.auth_login_attempts
   where wa_hash = v_hash and success = false
     and created_at > now() - interval '1 hour';
  if v_failures >= 5 then
    v_lock_seconds := least(60 * (2 ^ least(v_failures - 5, 6))::integer, 3600);
    if v_last + make_interval(secs => v_lock_seconds) > now() then
      return jsonb_build_object('ok', false, 'code', 'locked',
        'retry_after_sec',
        ceil(extract(epoch from (v_last + make_interval(secs => v_lock_seconds) - now())))::integer);
    end if;
  end if;
  select count(*), max(created_at) into v_ip_failures, v_ip_last
    from public.auth_login_attempts
   where ip = coalesce(p_ip, 'unknown') and success = false
     and created_at > now() - interval '15 minutes';
  if v_ip_failures >= 30
     and v_ip_last + interval '15 minutes' > now() then
    return jsonb_build_object('ok', false, 'code', 'locked',
      'retry_after_sec',
      ceil(extract(epoch from (v_ip_last + interval '15 minutes' - now())))::integer);
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.auth_login_record(p_wa text, p_ip text, p_success boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_hash text := md5(coalesce(p_wa, ''));
begin
  insert into public.auth_login_attempts (wa_hash, ip, success)
  values (v_hash, coalesce(p_ip, 'unknown'), p_success);
  if p_success then
    -- Login benar membersihkan riwayat gagal akun itu.
    delete from public.auth_login_attempts
     where wa_hash = v_hash and success = false;
  end if;
  delete from public.auth_login_attempts where created_at < now() - interval '7 days';
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.auth_login_guard(text, text) from anon, authenticated;
revoke all on function public.auth_login_record(text, text, boolean) from anon, authenticated;
grant execute on function public.auth_login_guard(text, text) to service_role;
grant execute on function public.auth_login_record(text, text, boolean) to service_role;
