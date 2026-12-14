-- ============================================================
-- Keamanan pesanan / referral / bukti bayar / payout Ide Bisnis
-- Workstream C, 14 Des 2026. BELUM DITERAPKAN — lokal saja.
-- Target: Supabase Control hhywrvedlwljawgxzpkq.
--
-- Temuan yang ditutup:
--  1) Spam pesanan tanpa rate limit/idempotensi/kedaluwarsa
--     menghabiskan kode unik 1..999 dan kuota promo tidak kembali.
--  2) Akun alt tanpa OTP bisa diskon + fee ke diri sendiri.
--     Mitigasi: skor sinyal sama -> fee DITAHAN untuk review admin
--     (bukan blokir buta). TIDAK TUNTAS tanpa OTP: pelaku dengan
--     perangkat, nomor, dan nama yang semuanya berbeda tetap lolos.
--  3) Flag TES dari catatan pembeli (kata 'protes' ikut kena).
--  4) Bukti bayar bisa diganti berulang tanpa hash/dedup/EXIF,
--     balapan dengan admin yang sedang memverifikasi.
--  5) Pengajuan payout dobel paralel.
--  6) Enumerasi kode referral mengembalikan nama pemilik.
--
-- Prasyarat (sudah diterapkan menurut catatan migrasi masing-masing):
--  ide-bisnis-orders, ide-bisnis-promos, ide-bisnis-referral-diskon,
--  referral-tier-bulanan, ide-bisnis-kode-unik-saldo,
--  ide-bisnis-atribusi-referral-otomatis (create_order_v2 tumpuk
--  promo+referral; v3 di sini meneruskan semantik tumpuk itu).
--
-- Urutan deploy (jangan dibalik):
--  1) Preflight duplikat payout/bukti (query di bagian 11; migrasi
--     ini juga berhenti sendiri bila duplikat aktif ditemukan).
--  2) Migrasi ini ke Supabase Control.
--  3) Env Edge: IDE_BISNIS_SIGNAL_SALT (acak panjang, rahasia).
--  4) Deploy Edge ide-bisnis-orders + referral-attribution.
--  5) Patch client/Control: lihat
--     control/docs/ide-bisnis-keamanan-patch-instruction.md.
--     Sesudah Control memanggil kunci bukti, nyalakan
--     proof_lock_required_for_verify=1 di ide_bisnis_security_config.
-- Rollback: Edge lama tetap jalan di atas skema baru (kolom tambahan
-- diabaikan; create_order_v2 tidak diubah). Matikan v3 cukup dengan
-- mengembalikan Edge ke v2; jangan drop kolom berisi data audit.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 0) Konfigurasi keamanan (tabel sendiri, default deny; tabel
--    settings terbaca anon jadi ambang tidak ditaruh di sana).
-- ------------------------------------------------------------
create table if not exists public.ide_bisnis_security_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.ide_bisnis_security_config enable row level security;
revoke all on table public.ide_bisnis_security_config
  from public, anon, authenticated;

insert into public.ide_bisnis_security_config (key, value) values
  ('order_ttl_hours', '48'::jsonb),
  ('max_active_orders', '5'::jsonb),
  ('create_per_hour', '10'::jsonb),
  ('proof_max_replacements', '3'::jsonb),
  ('alt_hold_threshold', '50'::jsonb),
  ('proof_lock_required_for_verify', '0'::jsonb)
on conflict (key) do nothing;

create or replace function public.ide_bisnis_security_cfg_int(
  p_key text, p_default int)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(
    (select (value #>> '{}')::int
       from public.ide_bisnis_security_config where key = p_key),
    p_default)
$$;
revoke all on function public.ide_bisnis_security_cfg_int(text, int)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_security_cfg_int(text, int)
  to service_role;

-- ------------------------------------------------------------
-- 1) Kolom keamanan pada pesanan.
-- ------------------------------------------------------------
alter table public.ide_bisnis_orders
  add column if not exists is_test boolean not null default false,
  add column if not exists is_test_set_by text,
  add column if not exists is_test_set_at timestamptz,
  add column if not exists idempotency_key text,
  add column if not exists idempotency_fingerprint text,
  add column if not exists expires_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancel_reason text,
  add column if not exists promo_quota_returned_at timestamptz,
  add column if not exists proof_sha256 text,
  add column if not exists proof_replace_count int not null default 0,
  add column if not exists proof_locked_at timestamptz,
  add column if not exists proof_locked_by text,
  add column if not exists buyer_ip_hash text,
  add column if not exists device_signal_hash text,
  add column if not exists fee_hold boolean not null default false,
  add column if not exists fee_hold_score int not null default 0,
  add column if not exists fee_hold_reasons text[] not null default '{}',
  add column if not exists fee_review_status text
    check (fee_review_status is null
           or fee_review_status in ('menunggu_review','disetujui','ditolak')),
  add column if not exists fee_reviewed_by text,
  add column if not exists fee_reviewed_at timestamptz;

-- Satu kunci idempotensi = satu pesanan per akun.
create unique index if not exists ide_bisnis_orders_idempotency_idx
  on public.ide_bisnis_orders (global_identity_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists ide_bisnis_orders_expiry_idx
  on public.ide_bisnis_orders (expires_at)
  where status = 'menunggu_pembayaran';

-- Dedup bukti lintas pesanan: satu hash hanya boleh aktif di satu
-- pesanan (menunggu verifikasi / terverifikasi). Pesanan ditolak
-- membebaskan hash-nya untuk unggahan ulang yang sah.
-- Bukti lama proof_sha256-nya null: dedup hanya berlaku unggahan baru.
create unique index if not exists ide_bisnis_orders_proof_hash_idx
  on public.ide_bisnis_orders (proof_sha256)
  where proof_sha256 is not null
    and status in ('menunggu_verifikasi', 'terverifikasi');

-- Pesanan menunggu bayar yang sudah ada diberi tenggat 48 jam sejak
-- migrasi (bukan sejak dibuat) agar tidak langsung kedaluwarsa massal.
update public.ide_bisnis_orders
   set expires_at = now() + interval '48 hours'
 where status = 'menunggu_pembayaran' and expires_at is null;

-- Item referral bisa ditahan fee-nya (lihat bagian 8).
alter table public.referral_items
  add column if not exists fee_hold boolean not null default false;

-- ------------------------------------------------------------
-- 2) Rate limit jendela tetap. Bucket key selalu hash (tidak ada
--    IP/nomor mentah yang disimpan). Atomik lewat upsert.
-- ------------------------------------------------------------
create table if not exists public.ide_bisnis_rate_limits (
  bucket_key text not null,
  window_start timestamptz not null,
  hit_count int not null default 0,
  primary key (bucket_key, window_start)
);
alter table public.ide_bisnis_rate_limits enable row level security;
revoke all on table public.ide_bisnis_rate_limits
  from public, anon, authenticated;

create or replace function public.ide_bisnis_rate_limit_hit(
  p_bucket text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count int;
begin
  if p_bucket is null or btrim(p_bucket) = '' or p_limit <= 0
     or p_window_seconds <= 0 then
    return false;
  end if;
  insert into public.ide_bisnis_rate_limits (bucket_key, window_start, hit_count)
  values (p_bucket, v_window, 1)
  on conflict (bucket_key, window_start)
  do update set hit_count = ide_bisnis_rate_limits.hit_count + 1
  returning hit_count into v_count;
  -- Bersihkan jendela lama bucket ini saja (murah, terindeks PK).
  delete from public.ide_bisnis_rate_limits
   where bucket_key = p_bucket
     and window_start < now() - interval '2 days';
  return v_count <= p_limit;
end $$;
revoke all on function public.ide_bisnis_rate_limit_hit(text, int, int)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_rate_limit_hit(text, int, int)
  to service_role;

-- ------------------------------------------------------------
-- 3) Sinyal akun untuk deteksi alt. Hanya hash ber-salt dari Edge
--    (HMAC IDE_BISNIS_SIGNAL_SALT); nilai mentah tidak pernah masuk DB.
-- ------------------------------------------------------------
create table if not exists public.ide_bisnis_account_signals (
  global_identity_id text not null,
  signal_type text not null check (signal_type in ('device','ip')),
  signal_hash text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (global_identity_id, signal_type, signal_hash)
);
create index if not exists ide_bisnis_account_signals_hash_idx
  on public.ide_bisnis_account_signals (signal_type, signal_hash);
alter table public.ide_bisnis_account_signals enable row level security;
revoke all on table public.ide_bisnis_account_signals
  from public, anon, authenticated;

-- Retensi sinyal: buang yang > 180 hari tidak terlihat (dipanggil
-- oportunistik dari fungsi kedaluwarsa, bukan cron wajib).
create or replace function public.ide_bisnis_prune_signals()
returns int language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  delete from public.ide_bisnis_account_signals
   where last_seen_at < now() - interval '180 days';
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.ide_bisnis_prune_signals()
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_prune_signals() to service_role;

-- ------------------------------------------------------------
-- 4) Kemiripan nomor/nama + skor alt. Cermin security.ts di Edge
--    (yang diuji Node); keputusan final di sini saat pesanan dibuat.
-- ------------------------------------------------------------
create or replace function public.ide_bisnis_normalize_wa(p_raw text)
returns text language plpgsql immutable as $$
declare v text := regexp_replace(coalesce(p_raw, ''), '\D', '', 'g');
begin
  if v like '62%' then v := '0' || substr(v, 3); end if;
  if v <> '' and v not like '0%' then v := '0' || v; end if;
  return v;
end $$;

create or replace function public.ide_bisnis_wa_similar(p_a text, p_b text)
returns boolean language plpgsql immutable as $$
declare
  x text := public.ide_bisnis_normalize_wa(p_a);
  y text := public.ide_bisnis_normalize_wa(p_b);
  v_suffix int := 0;
  v_diff int := 0;
  i int;
begin
  if x = '' or y = '' then return false; end if;
  if x = y then return true; end if;
  while v_suffix < length(x) and v_suffix < length(y)
        and substr(x, length(x) - v_suffix, 1)
          = substr(y, length(y) - v_suffix, 1) loop
    v_suffix := v_suffix + 1;
  end loop;
  if v_suffix >= 8 then return true; end if;
  if length(x) = length(y) and length(x) >= 10 then
    for i in 1..length(x) loop
      if substr(x, i, 1) <> substr(y, i, 1) then v_diff := v_diff + 1; end if;
    end loop;
    if v_diff <= 2 then return true; end if;
  end if;
  return false;
end $$;

create or replace function public.ide_bisnis_name_similar(p_a text, p_b text)
returns boolean language plpgsql immutable as $$
declare
  x text := btrim(regexp_replace(
    regexp_replace(lower(coalesce(p_a, '')), '[^a-z0-9 ]', ' ', 'g'),
    '\s+', ' ', 'g'));
  y text := btrim(regexp_replace(
    regexp_replace(lower(coalesce(p_b, '')), '[^a-z0-9 ]', ' ', 'g'),
    '\s+', ' ', 'g'));
  xt text[] := string_to_array(x, ' ');
  yt text[] := string_to_array(y, ' ');
begin
  if x = '' or y = '' then return false; end if;
  if x = y then return true; end if;
  if array_length(xt, 1) >= 2 and array_length(yt, 1) >= 2
     and xt[1] = yt[1]
     and xt[array_length(xt, 1)] = yt[array_length(yt, 1)] then
    return true;
  end if;
  return (' ' || x || ' ') like ('% ' || y || ' %')
      or (' ' || y || ' ') like ('% ' || x || ' %');
end $$;

-- Nilai risiko self-referral satu pesanan. Mengembalikan
-- {score, reasons[], hold}. Sinyal pembeli dicatat SEBELUM penilaian
-- oleh pemanggil? Tidak: fungsi ini menilai terhadap sinyal lama,
-- lalu pemanggil (create v3) mencatat sinyal pembeli sesudahnya,
-- supaya pembeli tidak "sama dengan dirinya sendiri".
create or replace function public.ide_bisnis_alt_assess(
  p_buyer_gid text, p_owner_gid text, p_referral_code text,
  p_buyer_wa text, p_buyer_name text,
  p_device_hash text, p_ip_hash text)
returns jsonb language plpgsql stable security definer
set search_path = public as $$
declare
  v_score int := 0;
  v_reasons text[] := '{}';
  v_owner_wa text;
  v_owner_name text;
  v_buyer_new boolean;
  v_owner_new boolean;
begin
  if p_owner_gid is null or p_owner_gid = p_buyer_gid then
    return jsonb_build_object('score', 0, 'reasons', '[]'::jsonb,
                              'hold', false);
  end if;

  select coalesce(nullif(btrim(no_whatsapp), ''), gi.phone_e164), nama
    into v_owner_wa, v_owner_name
    from public.referral_partners rp
    left join public.global_identities gi on gi.id = rp.global_identity_id
   where rp.global_identity_id = p_owner_gid
   order by rp.created_at asc limit 1;

  if p_device_hash is not null and exists (
       select 1 from public.ide_bisnis_account_signals
        where global_identity_id = p_owner_gid
          and signal_type = 'device' and signal_hash = p_device_hash) then
    v_score := v_score + 50;
    v_reasons := array_append(v_reasons, 'perangkat_sama_dengan_pemilik_kode');
  elsif p_device_hash is not null and exists (
       select 1 from public.ide_bisnis_orders o
        where upper(btrim(coalesce(o.referral_code, '')))
              = upper(btrim(coalesce(p_referral_code, '')))
          and o.global_identity_id <> p_buyer_gid
          and o.global_identity_id <> p_owner_gid
          and o.device_signal_hash = p_device_hash
          and o.created_at > now() - interval '90 days') then
    v_score := v_score + 40;
    v_reasons := array_append(v_reasons, 'perangkat_sama_dengan_pembeli_lain_kode_ini');
  end if;

  if public.ide_bisnis_wa_similar(p_buyer_wa, v_owner_wa) then
    v_score := v_score + 40;
    v_reasons := array_append(v_reasons, 'nomor_mirip_pemilik_kode');
  end if;

  if p_ip_hash is not null and exists (
       select 1 from public.ide_bisnis_account_signals
        where global_identity_id = p_owner_gid
          and signal_type = 'ip' and signal_hash = p_ip_hash
          and last_seen_at > now() - interval '30 days') then
    v_score := v_score + 30;
    v_reasons := array_append(v_reasons, 'ip_sama_dengan_pemilik_kode');
  end if;

  if public.ide_bisnis_name_similar(p_buyer_name, v_owner_name) then
    v_score := v_score + 25;
    v_reasons := array_append(v_reasons, 'nama_mirip_pemilik_kode');
  end if;

  select created_at > now() - interval '24 hours' into v_buyer_new
    from public.global_identities where id = p_buyer_gid;
  select bool_or(created_at > now() - interval '72 hours') into v_owner_new
    from public.referral_partners where global_identity_id = p_owner_gid;
  if coalesce(v_buyer_new, false) and coalesce(v_owner_new, false) then
    v_score := v_score + 25;
    v_reasons := array_append(v_reasons, 'akun_baru_pakai_kode_baru');
  end if;

  return jsonb_build_object(
    'score', v_score,
    'reasons', to_jsonb(v_reasons),
    'hold', v_score >= public.ide_bisnis_security_cfg_int(
              'alt_hold_threshold', 50));
end $$;
revoke all on function public.ide_bisnis_alt_assess(
  text, text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_alt_assess(
  text, text, text, text, text, text, text) to service_role;

-- ------------------------------------------------------------
-- 5) Kedaluwarsa pesanan menunggu bayar + pengembalian kuota promo.
--    Status memakai 'dibatalkan' + cancel_reason (client lama sudah
--    mengenalnya); kode unik bebas karena indeks payable hanya untuk
--    status aktif. Dipanggil oportunistik Edge/create v3; pg_cron
--    opsional (lihat akhir berkas).
-- ------------------------------------------------------------
create or replace function public.ide_bisnis_expire_stale_orders(
  p_limit int default 500)
returns int language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  with stale as (
    select id from public.ide_bisnis_orders
     where status = 'menunggu_pembayaran'
       and expires_at is not null and expires_at <= now()
     order by expires_at
     limit greatest(1, least(coalesce(p_limit, 500), 5000))
     for update skip locked
  )
  update public.ide_bisnis_orders o
     set status = 'dibatalkan',
         cancel_reason = 'kedaluwarsa_otomatis',
         cancelled_at = now(),
         updated_at = now()
    from stale where o.id = stale.id;
  get diagnostics v_n = row_count;
  perform public.ide_bisnis_prune_signals();
  return v_n;
end $$;
revoke all on function public.ide_bisnis_expire_stale_orders(int)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_expire_stale_orders(int)
  to service_role;

-- ------------------------------------------------------------
-- 6) Guard baris pesanan:
--    * is_test hanya berubah lewat RPC admin (setting lokal), tidak
--      pernah dari catatan/nama pembeli dan tidak dari Edge pembeli.
--    * Kuota promo kembali sekali saat pesanan ditolak/dibatalkan
--      (termasuk kedaluwarsa) sebelum terverifikasi.
--    * Verifikasi mengunci bukti; bila config menyala, verifikasi
--      tanpa kunci bukti ditolak (admin wajib mulai verifikasi dulu).
-- ------------------------------------------------------------
create or replace function public.ide_bisnis_order_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_admin boolean :=
    coalesce(current_setting('app.ide_bisnis_admin', true), '') = 'on';
begin
  if tg_op = 'INSERT' then
    if new.is_test and not v_admin then
      new.is_test := false;
      new.is_test_set_by := null;
      new.is_test_set_at := null;
    end if;
    return new;
  end if;

  if new.is_test is distinct from old.is_test and not v_admin then
    raise exception 'is_test_admin_only' using errcode = 'P0001';
  end if;

  if old.status <> 'terverifikasi'
     and new.status in ('ditolak', 'dibatalkan')
     and new.promo_code is not null
     and coalesce(new.promo_discount, 0) > 0
     and new.promo_quota_returned_at is null then
    update public.ide_bisnis_promos
       set used_count = greatest(0, used_count - 1), updated_at = now()
     where code = new.promo_code;
    new.promo_quota_returned_at := now();
  end if;

  -- Ditolak: kunci bukti dilepas agar pembeli bisa unggah ulang
  -- (tetap dibatasi proof_replace_count + dedup hash).
  if new.status = 'ditolak' and old.status <> 'ditolak' then
    new.proof_locked_at := null;
    new.proof_locked_by := null;
  end if;

  if new.status = 'terverifikasi' and old.status <> 'terverifikasi' then
    if public.ide_bisnis_security_cfg_int(
         'proof_lock_required_for_verify', 0) = 1
       and old.proof_locked_at is null
       and coalesce(new.is_test, false) is not true then
      raise exception 'proof_not_locked' using errcode = 'P0001';
    end if;
    new.proof_locked_at := coalesce(new.proof_locked_at, now());
    new.proof_locked_by := coalesce(new.proof_locked_by, 'verifikasi');
  end if;
  return new;
end $$;

drop trigger if exists ide_bisnis_order_guard_trg
  on public.ide_bisnis_orders;
create trigger ide_bisnis_order_guard_trg
  before insert or update on public.ide_bisnis_orders
  for each row execute function public.ide_bisnis_order_guard();

-- Admin menandai/melepas TES (service role / proxy Control saja).
-- Sesudah terverifikasi flag terkunci: ledger saldo + item referral
-- sudah terlanjur mengikuti flag lama, mengubahnya mengacaukan buku.
create or replace function public.ide_bisnis_order_set_test(
  p_order_id uuid, p_is_test boolean, p_admin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v public.ide_bisnis_orders%rowtype;
begin
  perform set_config('app.ide_bisnis_admin', 'on', true);
  select * into v from public.ide_bisnis_orders
   where id = p_order_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if v.status = 'terverifikasi' then
    return jsonb_build_object('ok', false, 'code', 'already_verified');
  end if;
  update public.ide_bisnis_orders
     set is_test = coalesce(p_is_test, false),
         is_test_set_by = nullif(btrim(coalesce(p_admin, '')), ''),
         is_test_set_at = now(),
         updated_at = now()
   where id = p_order_id
   returning * into v;
  return jsonb_build_object('ok', true, 'order_id', v.id,
                            'is_test', v.is_test);
end $$;
revoke all on function public.ide_bisnis_order_set_test(uuid, boolean, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_order_set_test(uuid, boolean, text)
  to service_role;

-- ------------------------------------------------------------
-- 7) Bukti bayar: kunci admin + attach atomik.
-- ------------------------------------------------------------
-- Admin mulai verifikasi: bukti terkunci, pembeli tidak bisa mengganti
-- di tengah pemeriksaan. Idempoten (kunci pertama yang berlaku).
create or replace function public.ide_bisnis_order_lock_proof(
  p_order_id uuid, p_admin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v public.ide_bisnis_orders%rowtype;
begin
  select * into v from public.ide_bisnis_orders
   where id = p_order_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if v.status not in ('menunggu_verifikasi', 'terverifikasi') then
    return jsonb_build_object('ok', false, 'code', 'not_lockable',
                              'status', v.status);
  end if;
  update public.ide_bisnis_orders
     set proof_locked_at = coalesce(proof_locked_at, now()),
         proof_locked_by = coalesce(proof_locked_by,
                           nullif(btrim(coalesce(p_admin, '')), '')),
         updated_at = now()
   where id = p_order_id
   returning * into v;
  return jsonb_build_object('ok', true, 'order_id', v.id,
    'proof_locked_at', v.proof_locked_at, 'proof_sha256', v.proof_sha256);
end $$;
revoke all on function public.ide_bisnis_order_lock_proof(uuid, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_order_lock_proof(uuid, text)
  to service_role;

-- Pasang bukti baru secara atomik (Edge sudah mengunggah berkas yang
-- EXIF-nya dibuang + menghitung sha256; di sini keputusan final).
-- Mengembalikan previous_proof_path agar Edge menghapus berkas lama.
-- Balapan admin: baris dikunci FOR UPDATE; verifikasi admin yang
-- menang membuat status terverifikasi -> attach ditolak dan Edge
-- menghapus berkas yang baru diunggah.
create or replace function public.ide_bisnis_attach_proof(
  p_order_id uuid, p_gid text, p_proof_path text, p_proof_sha256 text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v public.ide_bisnis_orders%rowtype;
  v_prev text;
  v_max_replace int := public.ide_bisnis_security_cfg_int(
    'proof_max_replacements', 3);
begin
  if p_proof_sha256 is null or p_proof_sha256 !~ '^[0-9a-f]{64}$'
     or p_proof_path is null or btrim(p_proof_path) = '' then
    return jsonb_build_object('ok', false, 'code', 'invalid_proof');
  end if;
  select * into v from public.ide_bisnis_orders
   where id = p_order_id and global_identity_id = p_gid
   for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if v.status not in ('menunggu_pembayaran', 'menunggu_verifikasi',
                      'ditolak') then
    return jsonb_build_object('ok', false, 'code', 'not_uploadable',
                              'status', v.status);
  end if;
  if v.proof_locked_at is not null then
    return jsonb_build_object('ok', false, 'code', 'proof_locked');
  end if;
  if v.status = 'menunggu_pembayaran'
     and v.expires_at is not null and v.expires_at <= now() then
    return jsonb_build_object('ok', false, 'code', 'order_expired');
  end if;
  -- Unggahan pertama bebas; penggantian dibatasi.
  if v.proof_path is not null
     and v.proof_replace_count >= v_max_replace then
    return jsonb_build_object('ok', false, 'code', 'proof_replace_limit');
  end if;
  -- Dedup lintas pesanan (indeks unik parsial pengaman terakhir).
  if exists (select 1 from public.ide_bisnis_orders o
              where o.id <> p_order_id
                and o.proof_sha256 = p_proof_sha256
                and o.status in ('menunggu_verifikasi',
                                 'terverifikasi')) then
    return jsonb_build_object('ok', false, 'code', 'proof_duplicate');
  end if;

  -- Unggah ulang sesudah ditolak: kuota promo yang sempat kembali
  -- ditarik lagi; bila kuota sudah habis dipakai orang lain, tolak
  -- (pembeli buat pesanan baru tanpa promo itu).
  if v.status = 'ditolak' and v.promo_code is not null
     and coalesce(v.promo_discount, 0) > 0
     and v.promo_quota_returned_at is not null then
    update public.ide_bisnis_promos
       set used_count = used_count + 1, updated_at = now()
     where code = v.promo_code
       and (quota is null or used_count < quota);
    if not found then
      return jsonb_build_object('ok', false,
                                'code', 'promo_quota_exhausted');
    end if;
  end if;

  v_prev := v.proof_path;
  begin
    update public.ide_bisnis_orders
       set proof_path = p_proof_path,
           proof_sha256 = p_proof_sha256,
           proof_uploaded_at = now(),
           proof_replace_count = proof_replace_count
             + case when v_prev is null then 0 else 1 end,
           status = 'menunggu_verifikasi',
           -- Ditolak lalu unggah ulang: beri tenggat baru (kuota promo
           -- sudah ditarik lagi di atas).
           expires_at = case when v.status = 'ditolak'
             then now() + make_interval(hours =>
               public.ide_bisnis_security_cfg_int('order_ttl_hours', 48))
             else expires_at end,
           promo_quota_returned_at = case when v.status = 'ditolak'
             then null else promo_quota_returned_at end,
           updated_at = now()
     where id = p_order_id
     returning * into v;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'proof_duplicate');
  end;
  return jsonb_build_object('ok', true, 'order_id', v.id,
    'status', v.status, 'proof_replace_count', v.proof_replace_count,
    'previous_proof_path', v_prev);
end $$;
revoke all on function public.ide_bisnis_attach_proof(uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_attach_proof(uuid, text, text, text)
  to service_role;

-- ------------------------------------------------------------
-- 8) Trigger lama diganti: TES hanya dari kolom is_test (admin),
--    fee ditahan tidak masuk ringkasan/payout sebelum review.
-- ------------------------------------------------------------
create or replace function public.ide_bisnis_unique_code_credit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.unique_code, 0) <= 0 then
    return new;
  end if;
  if new.status = 'terverifikasi'
     and (tg_op = 'INSERT' or coalesce(old.status, '') <> 'terverifikasi')
     and new.unique_code_credited_at is null then
    new.unique_code_credit_cycle := new.unique_code_credit_cycle + 1;
    insert into public.account_balance_ledger
      (global_identity_id, kind, amount, ref, is_test)
    values (new.global_identity_id, 'kode_unik_kembali', new.unique_code,
            new.id::text || ':' || new.unique_code_credit_cycle,
            coalesce(new.is_test, false))
    on conflict (global_identity_id, kind, ref) do nothing;
    new.unique_code_credited_at := coalesce(new.verified_at, now());
  elsif tg_op = 'UPDATE'
     and old.status = 'terverifikasi'
     and new.status <> 'terverifikasi'
     and new.unique_code_credited_at is not null then
    insert into public.account_balance_ledger
      (global_identity_id, kind, amount, ref, is_test)
    values (new.global_identity_id, 'kode_unik_balik', -new.unique_code,
            new.id::text || ':balik:' || new.unique_code_credit_cycle,
            coalesce(new.is_test, false))
    on conflict (global_identity_id, kind, ref) do nothing;
    new.unique_code_credited_at := null;
  end if;
  return new;
end $$;

create or replace function public.ide_bisnis_referral_fee_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_res jsonb; v_summary jsonb;
begin
  if tg_op = 'UPDATE' and old.status = 'terverifikasi'
     and new.status <> 'terverifikasi' and new.referral_paid_at is null then
    update public.referral_items
       set status = case when new.status = 'dibatalkan'
                         then 'dibatalkan' else 'direfund' end,
           updated_at = now()
     where app_type = 'idebisnis' and order_ref = new.id::text
       and item_ref = new.blueprint_key;
    delete from public.referral_purchase_ledger
     where app_type = 'idebisnis' and order_ref = new.id::text
       and item_ref = new.blueprint_key;
    new.referral_fee := 0; new.referral_ready_at := null; return new;
  end if;
  if new.status = 'terverifikasi'
     and (tg_op = 'INSERT' or coalesce(old.status, '') <> 'terverifikasi') then
    v_res := public.referral_record_verified_item(
      'idebisnis', new.id::text, new.blueprint_key, new.global_identity_id,
      coalesce(new.amount, 0), new.referral_code,
      coalesce(new.verified_at, now()), coalesce(new.is_test, false),
      coalesce(new.promo_discount, 0), new.promo_code,
      case when new.is_test then 'TES - pembayaran uji tanpa uang' end);
    if coalesce((v_res ->> 'fee_eligible')::boolean, false) then
      -- Tandai hold pada item sebelum ringkasan dihitung ulang.
      update public.referral_items
         set fee_hold = coalesce(new.fee_hold, false), updated_at = now()
       where app_type = 'idebisnis' and order_ref = new.id::text
         and item_ref = new.blueprint_key;
      v_summary := public.referral_monthly_summary(
        (v_res ->> 'owner_gid'),
        date_trunc('month',
          coalesce(new.verified_at, now()) at time zone 'Asia/Jakarta')::date);
      new.referral_sale_no := nullif((v_summary ->> 'items')::int, 0);
      new.referral_tier_pct := (v_summary ->> 'tier_pct')::int;
      if coalesce(new.fee_hold, false)
         and coalesce(new.fee_review_status, '') <> 'disetujui' then
        -- Fee belum diakui sampai review admin menyetujui.
        new.referral_fee := 0;
        new.referral_ready_at := null;
        new.fee_review_status := 'menunggu_review';
      else
        new.referral_fee := least(300000,
          floor(coalesce(new.amount, 0)
                * (v_summary ->> 'tier_pct')::int / 100.0)::bigint);
        new.referral_ready_at := ((v_summary ->> 'payout_due_date')::date
          + time '23:59:59') at time zone 'Asia/Jakarta';
      end if;
    else
      new.referral_fee := 0; new.referral_tier_pct := null;
      new.referral_sale_no := null; new.referral_ready_at := null;
    end if;
  end if;
  return new;
end $$;

-- Ringkasan bulanan: item ditahan tidak dihitung tier maupun fee
-- sampai review menyetujui (anti alt menggelembungkan tier).
create or replace function public.referral_monthly_summary(
  p_owner_gid text, p_period date)
returns jsonb language plpgsql stable security definer
set search_path = public as $$
declare
  v_is_mitra boolean; v_items int; v_items_test int; v_items_held int;
  v_pct int; v_tier text; v_fee bigint; v_fee_test bigint; v_fee_held bigint;
begin
  select coalesce(bool_or(is_mitra), false) into v_is_mitra
    from public.referral_partners where global_identity_id = p_owner_gid;
  select count(*) filter (where not coalesce(fee_hold, false)),
         count(*) filter (where is_test
                            and not coalesce(fee_hold, false)),
         count(*) filter (where coalesce(fee_hold, false))
    into v_items, v_items_test, v_items_held
    from public.referral_items
   where owner_gid = p_owner_gid and period_month = p_period
     and status = 'terverifikasi' and buyer_gid <> owner_gid;
  if not v_is_mitra then v_tier := 'Bronze'; v_pct := 8;
  elsif v_items >= 51 then v_tier := 'Gold'; v_pct := 15;
  elsif v_items >= 11 then v_tier := 'Silver'; v_pct := 10;
  else v_tier := 'Bronze'; v_pct := 8; end if;
  select coalesce(sum(least(300000,
           floor(item_price * v_pct / 100.0)::bigint))
           filter (where not coalesce(fee_hold, false)), 0),
         coalesce(sum(least(300000,
           floor(item_price * v_pct / 100.0)::bigint))
           filter (where is_test and not coalesce(fee_hold, false)), 0),
         coalesce(sum(least(300000,
           floor(item_price * v_pct / 100.0)::bigint))
           filter (where coalesce(fee_hold, false)), 0)
    into v_fee, v_fee_test, v_fee_held
    from public.referral_items
   where owner_gid = p_owner_gid and period_month = p_period
     and status = 'terverifikasi' and buyer_gid <> owner_gid;
  return jsonb_build_object(
    'ok', true, 'is_mitra', v_is_mitra, 'period_month', p_period,
    'items', v_items, 'items_test', coalesce(v_items_test, 0),
    'items_held', coalesce(v_items_held, 0),
    'tier_name', v_tier, 'tier_pct', v_pct,
    'fee', v_fee, 'fee_test', coalesce(v_fee_test, 0),
    'fee_held', coalesce(v_fee_held, 0),
    'fee_non_test', v_fee - coalesce(v_fee_test, 0),
    'payout_due_date', (p_period + interval '1 month'
      + make_interval(days => case when v_is_mitra then 6 else 13 end))::date,
    'payout_min', 100000, 'fee_cap_per_item', 300000,
    'basis', 'item_bulanan');
end $$;
revoke all on function public.referral_monthly_summary(text, date)
  from public, anon, authenticated;
grant execute on function public.referral_monthly_summary(text, date)
  to service_role;

-- Review admin atas fee ditahan. Disetujui: hold lepas, fee + jadwal
-- cair dihitung dari ringkasan bulan verifikasi. Ditolak: item gugur,
-- fee tetap 0. Berlaku sebelum maupun sesudah pesanan terverifikasi.
create or replace function public.ide_bisnis_order_review_fee_hold(
  p_order_id uuid, p_decision text, p_admin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v public.ide_bisnis_orders%rowtype;
  v_owner text;
  v_summary jsonb;
begin
  if p_decision not in ('disetujui', 'ditolak') then
    return jsonb_build_object('ok', false, 'code', 'invalid_decision');
  end if;
  select * into v from public.ide_bisnis_orders
   where id = p_order_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  if not coalesce(v.fee_hold, false) then
    return jsonb_build_object('ok', false, 'code', 'not_held');
  end if;
  if v.referral_paid_at is not null then
    return jsonb_build_object('ok', false, 'code', 'already_paid');
  end if;

  select global_identity_id into v_owner
    from public.referral_partners
   where upper(btrim(code)) = upper(btrim(coalesce(v.referral_code, '')))
   order by (status = 'aktif') desc, created_at asc limit 1;

  if p_decision = 'disetujui' then
    update public.referral_items
       set fee_hold = false, updated_at = now()
     where app_type = 'idebisnis' and order_ref = v.id::text
       and item_ref = v.blueprint_key;
    if v.status = 'terverifikasi' and v_owner is not null then
      v_summary := public.referral_monthly_summary(v_owner,
        date_trunc('month',
          coalesce(v.verified_at, now()) at time zone 'Asia/Jakarta')::date);
      update public.ide_bisnis_orders
         set fee_hold = false, fee_review_status = 'disetujui',
             fee_reviewed_by = nullif(btrim(coalesce(p_admin, '')), ''),
             fee_reviewed_at = now(),
             referral_sale_no = nullif((v_summary ->> 'items')::int, 0),
             referral_tier_pct = (v_summary ->> 'tier_pct')::int,
             referral_fee = least(300000, floor(coalesce(v.amount, 0)
               * (v_summary ->> 'tier_pct')::int / 100.0)::bigint),
             referral_ready_at = ((v_summary ->> 'payout_due_date')::date
               + time '23:59:59') at time zone 'Asia/Jakarta',
             updated_at = now()
       where id = p_order_id returning * into v;
    else
      update public.ide_bisnis_orders
         set fee_hold = false, fee_review_status = 'disetujui',
             fee_reviewed_by = nullif(btrim(coalesce(p_admin, '')), ''),
             fee_reviewed_at = now(), updated_at = now()
       where id = p_order_id returning * into v;
    end if;
  else
    update public.referral_items
       set status = 'dibatalkan', updated_at = now()
     where app_type = 'idebisnis' and order_ref = v.id::text
       and item_ref = v.blueprint_key;
    update public.ide_bisnis_orders
       set fee_review_status = 'ditolak',
           fee_reviewed_by = nullif(btrim(coalesce(p_admin, '')), ''),
           fee_reviewed_at = now(),
           referral_fee = 0, referral_ready_at = null,
           updated_at = now()
     where id = p_order_id returning * into v;
  end if;
  return jsonb_build_object('ok', true, 'order_id', v.id,
    'fee_review_status', v.fee_review_status,
    'referral_fee', v.referral_fee);
end $$;
revoke all on function public.ide_bisnis_order_review_fee_hold(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_order_review_fee_hold(uuid, text, text)
  to service_role;

-- ------------------------------------------------------------
-- 9) Validator referral: tanpa nama pemilik, rate limit per pembeli,
--    promo+referral DITUMPUK (keputusan atribusi 14 Des 2026):
--    promo dulu, referral 5% dari sisa. Kontrak sama dengan preview
--    checkout (validate_referral) dan ide_bisnis_create_order_v3 —
--    tidak ada lagi largest_only yang membuat preview != server.
--    anon/belum login ditolak. Overload lama 3-argumen dibuang agar
--    tidak ada jalur validator tanpa rate limit.
--    Catatan: fungsi tidak lagi STABLE karena mencatat hit rate limit.
-- ------------------------------------------------------------
drop function if exists public.referral_validate_code(text, text, bigint);

create or replace function public.referral_validate_code(
  p_code text,
  p_amount bigint,
  p_app_type text default null,
  p_buyer_gid text default null,
  p_promo_code text default null,
  p_item_key text default null,
  p_package_key text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    auth.role(), 'postgres');
  v_buyer text := coalesce(nullif(btrim(coalesce(p_buyer_gid, '')), ''),
                           public.current_global_identity_id());
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_promo_code text := upper(btrim(coalesce(p_promo_code, '')));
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
  if p_amount is null or p_amount <= 0 then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'invalid_amount', 'reason', 'invalid_amount',
      'amount', p_amount);
  end if;
  if v_buyer is null then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'not_signed_in', 'reason', 'not_signed_in',
      'amount', p_amount);
  end if;
  if p_buyer_gid is not null and btrim(p_buyer_gid) <> ''
     and v_role not in ('service_role', 'postgres')
     and btrim(p_buyer_gid)
         <> coalesce(public.current_global_identity_id(), '') then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'buyer_mismatch', 'reason', 'buyer_mismatch',
      'amount', p_amount);
  end if;
  -- Enumerasi kode: maks 30 validasi / 10 menit per akun pembeli.
  if not public.ide_bisnis_rate_limit_hit(
       'validate:akun:' || md5(v_buyer), 30, 600) then
    return jsonb_build_object('ok', false, 'valid', false,
      'code', 'rate_limited', 'reason', 'rate_limited',
      'amount', p_amount);
  end if;
  if v_code = '' and v_promo_code = '' then
    return jsonb_build_object('ok', true, 'valid', false, 'kind', 'none',
      'reason', 'empty_code', 'amount', p_amount, 'discount_amount', 0,
      'final_amount', p_amount, 'fee_eligible', false);
  end if;

  -- Pembelian pertama: belum ada pembelian terverifikasi non-TES.
  v_first := not exists (
      select 1 from public.referral_purchase_ledger
       where buyer_gid = v_buyer and not is_test)
    and not exists (
      select 1 from public.ide_bisnis_orders
       where global_identity_id = v_buyer and status = 'terverifikasi'
         and not coalesce(is_test, false));

  if v_code <> '' then
    select * into v_partner from public.referral_partners
     where upper(btrim(code)) = v_code
     order by (status = 'aktif') desc, created_at asc limit 1;
    if found then
      v_is_referral := true;
      if v_partner.status <> 'aktif' then
        v_reason := 'code_inactive';
      elsif v_partner.global_identity_id is not null
            and v_partner.global_identity_id = v_buyer then
        v_reason := 'own_code';
      elsif not v_first then
        v_reason := 'not_first_purchase';
      else
        -- Basis sementara harga penuh; dihitung ulang dari sisa
        -- sesudah promo di bawah (tumpuk).
        v_ref_discount := floor(p_amount * 5 / 100.0)::bigint;
      end if;
    else
      if v_promo_code = '' then v_promo_code := v_code; end if;
    end if;
  end if;

  if v_promo_code <> '' and v_promo_code <> v_code
     or (v_promo_code <> '' and not v_is_referral) then
    if coalesce(p_app_type, '') = 'idebisnis' then
      select * into v_promo from public.ide_bisnis_promos
       where code = v_promo_code;
      if not found or not v_promo.active
         or (v_promo.starts_at is not null and now() < v_promo.starts_at)
         or (v_promo.ends_at is not null and now() >= v_promo.ends_at)
         or p_amount < v_promo.min_amount
         or (cardinality(v_promo.blueprint_keys) > 0
             and p_item_key is not null
             and not (p_item_key = any(v_promo.blueprint_keys)))
         or (cardinality(v_promo.package_keys) > 0
             and p_package_key is not null
             and not (p_package_key = any(v_promo.package_keys)))
         or (v_promo.quota is not null
             and v_promo.used_count >= v_promo.quota)
         or (select count(*) from public.ide_bisnis_orders
              where promo_code = v_promo_code
                and global_identity_id = v_buyer
                and status not in ('ditolak', 'dibatalkan'))
             >= v_promo.per_account_limit then
        v_promo_reason := 'promo_invalid';
      else
        v_promo_discount := case when v_promo.discount_type = 'percent'
          then floor(p_amount * v_promo.discount_value / 100.0)::bigint
          else v_promo.discount_value end;
        if v_promo.discount_type = 'percent'
           and v_promo.max_discount is not null then
          v_promo_discount := least(v_promo_discount, v_promo.max_discount);
        end if;
        v_promo_discount := least(v_promo_discount, p_amount);
        v_promo_valid := v_promo_discount > 0;
        if not v_promo_valid then v_promo_reason := 'promo_invalid'; end if;
      end if;
    else
      select * into v_lc from public.license_codes
       where upper(btrim(code)) = v_promo_code and kind <> 'referral'
       order by created_at asc limit 1;
      if not found or v_lc.status <> 'aktif' or v_lc.expires_at <= now()
         or (v_lc.app_type <> '*' and p_app_type is not null
             and v_lc.app_type <> p_app_type)
         or p_amount < coalesce(v_lc.min_purchase, 0)
         or (v_lc.discount_max_uses is not null
             and v_lc.discount_used_count >= v_lc.discount_max_uses)
         or (v_lc.discount_used_by is not null
             and v_buyer = any(v_lc.discount_used_by::text[])) then
        v_promo_reason := 'promo_invalid';
      else
        v_promo_discount := case when v_lc.discount_type = 'percent'
          then floor(p_amount * v_lc.discount_value / 100.0)::bigint
          else floor(v_lc.discount_value)::bigint end;
        if v_lc.max_discount is not null then
          v_promo_discount := least(v_promo_discount,
                                    floor(v_lc.max_discount)::bigint);
        end if;
        v_promo_discount := least(v_promo_discount, p_amount);
        v_promo_valid := v_promo_discount > 0;
        if not v_promo_valid then v_promo_reason := 'promo_invalid'; end if;
      end if;
    end if;
  end if;

  -- Tumpuk: promo dulu, referral 5% pembelian pertama dari sisa.
  if v_ref_discount > 0 then
    v_ref_discount := floor((p_amount - v_promo_discount) * 5 / 100.0)::bigint;
  end if;
  v_applied := least(p_amount, v_promo_discount + v_ref_discount);
  v_source := case
    when v_promo_discount > 0 and v_ref_discount > 0 then 'promo+referral'
    when v_ref_discount > 0 then 'referral'
    when v_promo_discount > 0 then 'promo' end;

  if not v_is_referral and not v_promo_valid then
    return jsonb_build_object('ok', false, 'valid', false, 'kind', 'none',
      'code', 'code_invalid',
      'reason', coalesce(v_promo_reason, 'code_invalid'),
      'amount', p_amount, 'discount_amount', 0,
      'final_amount', p_amount, 'fee_eligible', false,
      'is_first_purchase', v_first);
  end if;
  if v_is_referral and v_reason = 'code_inactive' and not v_promo_valid then
    return jsonb_build_object('ok', false, 'valid', false,
      'kind', 'referral', 'code', 'code_inactive',
      'reason', 'code_inactive', 'referral_code', v_code,
      'amount', p_amount, 'discount_amount', 0,
      'final_amount', p_amount, 'fee_eligible', false,
      'is_first_purchase', v_first);
  end if;
  if v_is_referral and v_reason = 'own_code' and not v_promo_valid then
    return jsonb_build_object('ok', false, 'valid', false,
      'kind', 'referral', 'code', 'own_code', 'reason', 'own_code',
      'referral_code', v_code, 'amount', p_amount, 'discount_amount', 0,
      'final_amount', p_amount, 'fee_eligible', false,
      'is_first_purchase', v_first);
  end if;

  -- owner_name / owner_gid SENGAJA tidak dikembalikan ke siapa pun
  -- lewat validator (enumerasi kode tidak boleh memanen identitas).
  return jsonb_build_object(
    'ok', true, 'valid', true,
    'kind', case when v_is_referral then 'referral' else 'promo' end,
    'reason', v_reason,
    'referral_code', case when v_is_referral then v_code end,
    'promo_code', case when v_promo_valid then v_promo_code end,
    'is_mitra', case when v_is_referral
                     then coalesce(v_partner.is_mitra, false) end,
    'is_first_purchase', v_first,
    'amount', p_amount,
    'referral_discount', v_ref_discount,
    'referral_discount_pct', case when v_ref_discount > 0 then 5 else 0 end,
    'promo_discount', v_promo_discount,
    'promo_valid', v_promo_valid,
    'promo_reason', v_promo_reason,
    'discount_amount', v_applied,
    'discount_source', v_source,
    'stacking', 'stacked',
    'final_amount', p_amount - v_applied,
    'fee_eligible', v_is_referral
      and v_reason is distinct from 'own_code'
      and v_reason is distinct from 'code_inactive');
end $$;
revoke all on function public.referral_validate_code(
  text, bigint, text, text, text, text, text) from public, anon;
grant execute on function public.referral_validate_code(
  text, bigint, text, text, text, text, text)
  to authenticated, service_role;

-- Wrapper sesi login lama (bila masih ada): pastikan tidak membocorkan
-- owner_gid/owner_name dari hasil validator.
create or replace function public.referral_validate_my_code(
  p_code text, p_amount bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_gid text := public.current_global_identity_id();
  v_result jsonb;
begin
  if v_gid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  v_result := public.referral_validate_code(
    p_code, p_amount, null, v_gid, null, null, null);
  return v_result - 'owner_gid' - 'owner_name';
end $$;
revoke all on function public.referral_validate_my_code(text, bigint)
  from public, anon;
grant execute on function public.referral_validate_my_code(text, bigint)
  to authenticated;

-- ------------------------------------------------------------
-- 10) Buat pesanan v3: idempotensi + batas aktif + rate limit +
--     kedaluwarsa + skor alt, atomik satu transaksi.
--     Semantik diskon meneruskan atribusi 14 Des: promo dan referral
--     DITUMPUK (basis referral = harga sesudah promo), diskon referral
--     5% hanya pembelian pertama, kode tetap tercatat sesudahnya agar
--     fee pengundang jalan. Validator publik memakai kontrak tumpuk
--     yang sama (stacking='stacked'), jadi preview = hasil server.
-- ------------------------------------------------------------
create or replace function public.ide_bisnis_create_order_v3(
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
  p_promo_code text,
  p_idempotency_key text default null,
  p_idempotency_fingerprint text default null,
  p_ip_hash text default null,
  p_device_hash text default null)
returns public.ide_bisnis_orders
language plpgsql security definer set search_path = public as $$
declare
  v_promo public.ide_bisnis_promos%rowtype;
  v_promo_discount bigint := 0;
  v_referral_discount bigint := 0;
  v_account_uses int := 0;
  v_not_first boolean := false;
  v_owner_gid text;
  v_alt jsonb := jsonb_build_object('score', 0, 'reasons', '[]'::jsonb,
                                    'hold', false);
  v_order public.ide_bisnis_orders%rowtype;
  v_referral_code text := nullif(upper(btrim(coalesce(p_referral_code, ''))), '');
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(
    hashtextextended('ide_bisnis_buyer:' || p_global_identity_id, 0));

  -- Bebaskan pesanan basi dulu (kode unik + kuota promo kembali).
  perform public.ide_bisnis_expire_stale_orders(200);

  -- Idempotensi: kunci sama + isi sama = pesanan yang sama (retry
  -- jaringan tidak membuat pesanan/kode unik kedua). Kunci sama isi
  -- beda = konflik, client harus membuat kunci baru.
  if p_idempotency_key is not null and btrim(p_idempotency_key) <> '' then
    select * into v_order from public.ide_bisnis_orders
     where global_identity_id = p_global_identity_id
       and idempotency_key = p_idempotency_key
     limit 1;
    if found then
      if coalesce(v_order.idempotency_fingerprint, '')
         <> coalesce(p_idempotency_fingerprint, '') then
        raise exception 'idempotency_conflict' using errcode = 'P0001';
      end if;
      return v_order;
    end if;
  end if;

  -- Dedup alami: pesanan aktif yang persis sama (blueprint+paket+
  -- nominal+promo+referral) dikembalikan, bukan dibuatkan kode unik
  -- baru. Blueprint digital tidak butuh dua tagihan identik aktif.
  select * into v_order from public.ide_bisnis_orders
   where global_identity_id = p_global_identity_id
     and blueprint_key = p_blueprint_key
     and package_key = p_package_key
     and payment_method = p_payment_method
     and amount_before_discount = p_amount
     and coalesce(promo_code, '') = coalesce(
           nullif(upper(btrim(coalesce(p_promo_code, ''))), ''), '')
     and coalesce(referral_code, '') = coalesce(v_referral_code, '')
     and status in ('menunggu_pembayaran', 'menunggu_verifikasi')
   order by created_at desc limit 1;
  if found then
    return v_order;
  end if;

  -- Rate limit pembuatan per akun (pesanan nyata terakhir 1 jam;
  -- replay idempoten/dedup di atas tidak dihitung).
  if (select count(*) from public.ide_bisnis_orders
       where global_identity_id = p_global_identity_id
         and created_at > now() - interval '1 hour')
     >= public.ide_bisnis_security_cfg_int('create_per_hour', 10) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Batas pesanan aktif per akun.
  if (select count(*) from public.ide_bisnis_orders
       where global_identity_id = p_global_identity_id
         and status in ('menunggu_pembayaran', 'menunggu_verifikasi'))
     >= public.ide_bisnis_security_cfg_int('max_active_orders', 5) then
    raise exception 'too_many_active_orders' using errcode = 'P0001';
  end if;

  if p_promo_code is not null and btrim(p_promo_code) <> '' then
    select * into v_promo from public.ide_bisnis_promos
     where code = upper(btrim(p_promo_code)) for update;
    if not found or not v_promo.active
       or (v_promo.starts_at is not null and now() < v_promo.starts_at)
       or (v_promo.ends_at is not null and now() >= v_promo.ends_at)
       or p_amount < v_promo.min_amount
       or (cardinality(v_promo.blueprint_keys) > 0
           and not (p_blueprint_key = any(v_promo.blueprint_keys)))
       or (cardinality(v_promo.package_keys) > 0
           and not (p_package_key = any(v_promo.package_keys)))
       or (v_promo.quota is not null
           and v_promo.used_count >= v_promo.quota) then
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
      v_promo_discount := floor(p_amount * v_promo.discount_value
                                / 100.0)::bigint;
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

  if v_referral_code is not null then
    select global_identity_id into v_owner_gid
      from public.referral_partners
     where upper(btrim(code)) = v_referral_code and status = 'aktif'
       and global_identity_id is not null
     order by created_at asc limit 1;
    if v_owner_gid is null then
      raise exception 'referral_not_found' using errcode = 'P0001';
    end if;
    if v_owner_gid = p_global_identity_id then
      raise exception 'referral_own_code' using errcode = 'P0001';
    end if;
    v_not_first := exists (
      select 1 from public.ide_bisnis_orders
       where global_identity_id = p_global_identity_id
         and not coalesce(is_test, false)
         and (status = 'terverifikasi'
              or (referral_discount > 0
                  and status not in ('ditolak', 'dibatalkan'))))
      or exists (
      select 1 from public.referral_purchase_ledger
       where buyer_gid = p_global_identity_id and not is_test);
    v_referral_discount := case when v_not_first then 0
      else floor((p_amount - v_promo_discount) * 5 / 100.0)::bigint end;

    -- Skor alt dinilai terhadap sinyal lama, sebelum sinyal pembeli
    -- dicatat di bawah.
    v_alt := public.ide_bisnis_alt_assess(
      p_global_identity_id, v_owner_gid, v_referral_code,
      p_buyer_wa, p_buyer_name, p_device_hash, p_ip_hash);
  end if;

  insert into public.ide_bisnis_orders (
    global_identity_id, buyer_name, buyer_wa, blueprint_key,
    blueprint_slug, package_key, bundle_app, amount,
    amount_before_discount, promo_code, promo_discount,
    referral_discount, payment_method, referral_code, note, status,
    idempotency_key, idempotency_fingerprint, expires_at,
    buyer_ip_hash, device_signal_hash,
    fee_hold, fee_hold_score, fee_hold_reasons, fee_review_status)
  values (
    p_global_identity_id, coalesce(p_buyer_name, ''),
    coalesce(p_buyer_wa, ''), p_blueprint_key, p_blueprint_slug,
    p_package_key, p_bundle_app,
    p_amount - v_promo_discount - v_referral_discount, p_amount,
    case when v_promo_discount > 0 then v_promo.code else null end,
    v_promo_discount, v_referral_discount, p_payment_method,
    v_referral_code, p_note, 'menunggu_pembayaran',
    nullif(btrim(coalesce(p_idempotency_key, '')), ''),
    p_idempotency_fingerprint,
    now() + make_interval(hours =>
      public.ide_bisnis_security_cfg_int('order_ttl_hours', 48)),
    p_ip_hash, p_device_hash,
    coalesce((v_alt ->> 'hold')::boolean, false),
    coalesce((v_alt ->> 'score')::int, 0),
    coalesce((select array_agg(x) from jsonb_array_elements_text(
                v_alt -> 'reasons') x), '{}'),
    case when coalesce((v_alt ->> 'hold')::boolean, false)
         then 'menunggu_review' end)
  returning * into v_order;

  if v_promo_discount > 0 then
    update public.ide_bisnis_promos
       set used_count = used_count + 1, updated_at = now()
     where id = v_promo.id;
  end if;

  -- Catat sinyal pembeli (hash saja) untuk penilaian berikutnya.
  if p_device_hash is not null then
    insert into public.ide_bisnis_account_signals
      (global_identity_id, signal_type, signal_hash)
    values (p_global_identity_id, 'device', p_device_hash)
    on conflict (global_identity_id, signal_type, signal_hash)
    do update set last_seen_at = now();
  end if;
  if p_ip_hash is not null then
    insert into public.ide_bisnis_account_signals
      (global_identity_id, signal_type, signal_hash)
    values (p_global_identity_id, 'ip', p_ip_hash)
    on conflict (global_identity_id, signal_type, signal_hash)
    do update set last_seen_at = now();
  end if;

  return v_order;
exception when unique_violation then
  -- Balapan kunci idempotensi / kode unik: kembalikan pesanan yang
  -- menang bila itu kunci yang sama, selain itu teruskan error.
  if p_idempotency_key is not null then
    select * into v_order from public.ide_bisnis_orders
     where global_identity_id = p_global_identity_id
       and idempotency_key = p_idempotency_key limit 1;
    if found then return v_order; end if;
  end if;
  raise;
end $$;
revoke all on function public.ide_bisnis_create_order_v3(
  text, text, text, text, text, text, text, bigint, text, text, text,
  text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_create_order_v3(
  text, text, text, text, text, text, text, bigint, text, text, text,
  text, text, text, text, text) to service_role;

-- ------------------------------------------------------------
-- 11) Payout anti dobel.
--     Preflight manual sebelum deploy (harus 0 baris):
--       select global_identity_id, count(*) from
--         public.ide_bisnis_referral_payouts
--        where status='menunggu' group by 1 having count(*)>1;
--       select partner_id, payout_type, count(*) from
--         public.payout_requests
--        where status in ('pending','disetujui')
--          and partner_id is not null group by 1,2 having count(*)>1;
--     Bila ada duplikat, blok DO di bawah menghentikan migrasi:
--     selesaikan manual (tolak yang dobel), jangan hapus diam-diam.
-- ------------------------------------------------------------
do $$
begin
  if exists (select 1 from public.ide_bisnis_referral_payouts
              where status = 'menunggu'
              group by global_identity_id having count(*) > 1) then
    raise exception 'payout_duplikat_aktif: selesaikan pengajuan menunggu dobel dulu';
  end if;
  if exists (select 1 from public.payout_requests
              where status in ('pending', 'disetujui')
                and partner_id is not null
              group by partner_id, payout_type having count(*) > 1) then
    raise exception 'payout_requests_duplikat_aktif: selesaikan dulu';
  end if;
end $$;

create unique index if not exists ide_bisnis_referral_payouts_aktif_idx
  on public.ide_bisnis_referral_payouts (global_identity_id)
  where status = 'menunggu';

create unique index if not exists payout_requests_partner_aktif_idx
  on public.payout_requests (partner_id, payout_type)
  where partner_id is not null
    and status in ('pending', 'disetujui');

create unique index if not exists payout_requests_wallet_aktif_idx
  on public.payout_requests (wallet_id, payout_type)
  where wallet_id is not null and partner_id is null
    and status in ('pending', 'disetujui');

-- Pengajuan cair: kunci advisory per akun + indeks unik pengaman,
-- fee TES/ditahan tidak ikut, flag TES dari kolom bukan catatan.
create or replace function public.account_request_ide_referral_payout(
  p_bank_info text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_gid text := public.current_global_identity_id();
  v_stats jsonb; v_total bigint; v_ids uuid[]; v_id uuid;
begin
  if v_gid is null then
    return jsonb_build_object('ok', false, 'code', 'no_session');
  end if;
  if p_bank_info is null or length(btrim(p_bank_info)) < 4 then
    return jsonb_build_object('ok', false, 'code', 'bank_info_required');
  end if;
  perform pg_advisory_xact_lock(
    hashtextextended('ide_bisnis_payout:' || v_gid, 0));
  v_stats := public.account_my_ide_referral();
  if v_stats ->> 'code' is null then
    return jsonb_build_object('ok', false, 'code', 'no_code');
  end if;
  if exists (select 1 from public.ide_bisnis_referral_payouts
              where global_identity_id = v_gid and status = 'menunggu') then
    return jsonb_build_object('ok', false, 'code', 'pending_exists');
  end if;
  v_total := coalesce((v_stats ->> 'fee_ready')::bigint, 0);
  if v_total < 100000 then
    return jsonb_build_object('ok', false, 'code', 'below_min',
                              'fee_ready', v_total);
  end if;
  select coalesce(array_agg(id), '{}') into v_ids
    from public.ide_bisnis_orders
   where upper(btrim(coalesce(referral_code, '')))
         = upper(btrim(v_stats ->> 'code'))
     and status = 'terverifikasi' and coalesce(referral_fee, 0) > 0
     and referral_paid_at is null
     and not coalesce(is_test, false)
     and not coalesce(fee_hold, false);
  begin
    insert into public.ide_bisnis_referral_payouts
      (global_identity_id, referral_code, amount, bank_info, order_ids)
    values (v_gid, v_stats ->> 'code', v_total, btrim(p_bank_info), v_ids)
    returning id into v_id;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'pending_exists');
  end;
  return jsonb_build_object('ok', true, 'payout_id', v_id,
                            'amount', v_total);
end $$;
revoke all on function public.account_request_ide_referral_payout(text)
  from public, anon;
grant execute on function public.account_request_ide_referral_payout(text)
  to authenticated, service_role;

commit;

-- ------------------------------------------------------------
-- Opsional sesudah commit, bila pg_cron tersedia di proyek:
-- kedaluwarsa berkala tanpa menunggu trafik Edge. Tanpa pg_cron,
-- Edge/create v3 memanggil ide_bisnis_expire_stale_orders
-- oportunistik; pesanan basi tetap tidak bisa dibayar (attach bukti
-- menolak order_expired) walau statusnya belum dibalik.
--   select cron.schedule('ide-bisnis-expire-orders', '*/15 * * * *',
--     $$select public.ide_bisnis_expire_stale_orders(1000)$$);
-- ------------------------------------------------------------

-- Perbaikan deploy beta 2026-12-14: constraint lama belum mengizinkan
-- package_key blueprint_template (template tanpa aplikasi) sehingga
-- checkout paket itu gagal 500. Idempoten untuk pemasangan ulang:
do $$
begin
  alter table public.ide_bisnis_orders
    drop constraint if exists ide_bisnis_orders_package_key_check;
  alter table public.ide_bisnis_orders
    add constraint ide_bisnis_orders_package_key_check
    check (package_key = any (array['blueprint','blueprint_app',
      'blueprint_template','blueprint_app_template']));
exception when duplicate_object then null;
end $$;
