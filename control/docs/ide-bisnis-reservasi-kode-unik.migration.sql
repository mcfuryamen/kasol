-- ============================================================
-- Reservasi kode unik pembayaran Ide Bisnis (15 Des 2026)
-- Keputusan nobi: Ringkasan checkout menampilkan total bayar
-- persis (harga sesudah diskon + kode unik 3 digit) SEBELUM
-- pesanan dibuat, dan kode yang sama dipakai pesanan itu.
-- Kode tidak pernah dikarang browser: server mereservasi kode
-- untuk satu checkout (akun+blueprint+paket+nominal final+
-- promo+referral+metode) selama 15 menit; create order
-- mengklaim reservasi itu di trigger penentuan kode unik.
--
-- Urutan rilis (WAJIB): 1) migrasi ini, 2) Edge Function
-- ide-bisnis-orders (aksi reserve_unique_code + create v4),
-- 3) web Ide Bisnis. Web baru sebelum Edge baru akan gagal
-- mereservasi dan checkout berhenti dengan pesan jujur;
-- Edge baru sebelum migrasi ini gagal di RPC reservasi/v4.
--
-- Keamanan:
-- * Reservasi akun dibuat Edge sesudah JWT Akun Kasol valid;
--   gid tidak pernah dari body browser. Nominal final dihitung
--   Edge dari katalog + validator promo/referral, bukan browser.
-- * Reservasi ANON (sebelum masuk, keputusan nobi 2026-12-15):
--   Ringkasan checkout sebelum masuk tetap menampilkan total
--   persis berkode unik. Baris anon gid-nya kosong dan diikat
--   token klaim acak 64 hex dari browser; DB hanya menyimpan
--   hash SHA-256 token itu. Sesudah masuk, token yang sama
--   menempelkan reservasi ke akun (bind) atau langsung diklaim
--   create v4 — kode tidak berubah. Tanpa token, reservasi
--   anon tidak bisa diklaim siapa pun. Anon dibatasi maks 3
--   reservasi aktif per perangkat/IP (hash) + rate limit Edge,
--   TTL sama 15 menit, nominal = harga katalog (diskon
--   promo/referral baru dihitung sesudah masuk; nominal final
--   berubah = reservasi baru, total baru tampil sebelum create).
-- * payable_amount reservasi unik di antara reservasi belum
--   terpakai dan tidak bertabrakan pesanan aktif; penentuan
--   kode diserialkan advisory lock yang sama dengan trigger
--   pesanan, partial unique index pengaman terakhir.
-- * Reservasi kedaluwarsa 15 menit (diperpanjang bila checkout
--   yang sama meminta lagi), maksimal 5 reservasi aktif/akun
--   (yang tertua dibuang), baris kedaluwarsa dibersihkan
--   oportunistik di RPC reservasi.
-- * Create dengan reservasi kedaluwarsa/salah akun ditolak
--   'unique_reservation_expired' — client mereservasi ulang dan
--   menampilkan total baru, tidak diam-diam mengganti nominal
--   yang sudah dilihat pembeli. Retry sesudah pesanan tercatat
--   (reservasi sudah terpakai pesanan itu) tetap lolos lewat
--   idempotensi/dedup v3.
-- * Client lama tanpa reservasi tetap jalan: trigger memilih
--   kode acak yang menghindari pesanan aktif DAN reservasi
--   aktif, seperti sebelumnya.
-- ============================================================

begin;

-- 1) Tabel reservasi (default deny; hanya service_role lewat RPC).
create table if not exists public.ide_bisnis_unique_code_reservations (
  id uuid primary key default gen_random_uuid(),
  -- Kosong = reservasi anon sebelum masuk, wajib token klaim.
  global_identity_id text
    references public.global_identities(id),
  claim_token_hash text,
  anon_owner_hash text,
  blueprint_key text not null,
  package_key text not null,
  amount bigint not null check (amount > 0),
  unique_code integer not null check (unique_code between 1 and 999),
  payable_amount bigint not null check (payable_amount > 0),
  fingerprint text not null,
  expires_at timestamptz not null,
  consumed_order_id uuid,
  created_at timestamptz not null default now(),
  check (payable_amount = amount + unique_code),
  check (global_identity_id is not null
         or claim_token_hash is not null)
);
create unique index if not exists
  ide_bisnis_unique_reservation_payable_idx
  on public.ide_bisnis_unique_code_reservations (payable_amount)
  where consumed_order_id is null;
create index if not exists ide_bisnis_unique_reservation_gid_idx
  on public.ide_bisnis_unique_code_reservations
    (global_identity_id, expires_at)
  where consumed_order_id is null;
create unique index if not exists
  ide_bisnis_unique_reservation_claim_idx
  on public.ide_bisnis_unique_code_reservations (claim_token_hash)
  where claim_token_hash is not null and consumed_order_id is null;
create index if not exists ide_bisnis_unique_reservation_anon_idx
  on public.ide_bisnis_unique_code_reservations
    (anon_owner_hash, expires_at)
  where consumed_order_id is null;
alter table public.ide_bisnis_unique_code_reservations
  enable row level security;
revoke all on public.ide_bisnis_unique_code_reservations
  from public, anon, authenticated;

-- 2) RPC reservasi: pakai ulang reservasi checkout yang sama
--    (sidik sama) sambil memperpanjang masa berlakunya, atau
--    buat baru dengan kode yang bebas dari pesanan aktif dan
--    reservasi aktif lain.
create or replace function public.ide_bisnis_reserve_unique_code(
  p_global_identity_id text,
  p_blueprint_key text,
  p_package_key text,
  p_amount bigint,
  p_fingerprint text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_ttl interval := interval '15 minutes';
  v_res public.ide_bisnis_unique_code_reservations%rowtype;
  v_code integer;
begin
  if p_amount is null or p_amount <= 0
     or coalesce(btrim(p_fingerprint), '') = '' then
    raise exception 'invalid_reservation' using errcode = 'P0001';
  end if;
  -- Serial dengan trigger penentuan kode pesanan: reservasi dan
  -- pesanan tidak pernah memilih payable_amount yang sama.
  perform pg_advisory_xact_lock(hashtext('ide_bisnis_unique_code'));

  delete from public.ide_bisnis_unique_code_reservations
   where consumed_order_id is null and expires_at <= now();

  select * into v_res
    from public.ide_bisnis_unique_code_reservations
   where global_identity_id = p_global_identity_id
     and fingerprint = p_fingerprint
     and consumed_order_id is null
   order by created_at desc limit 1
   for update;
  if found then
    if v_res.amount <> p_amount
       or v_res.blueprint_key <> p_blueprint_key
       or v_res.package_key <> p_package_key then
      raise exception 'invalid_reservation' using errcode = 'P0001';
    end if;
    update public.ide_bisnis_unique_code_reservations
       set expires_at = now() + v_ttl
     where id = v_res.id
     returning * into v_res;
    return jsonb_build_object(
      'reservation_id', v_res.id,
      'unique_code', v_res.unique_code,
      'amount', v_res.amount,
      'payable_amount', v_res.payable_amount,
      'expires_at', v_res.expires_at);
  end if;

  -- Batas reservasi aktif per akun: buang yang tertua supaya
  -- ganti-ganti paket/promo tidak mengunci 999 kode.
  delete from public.ide_bisnis_unique_code_reservations
   where id in (
     select id from public.ide_bisnis_unique_code_reservations
      where global_identity_id = p_global_identity_id
        and consumed_order_id is null
      order by created_at asc
      offset 4);

  select c into v_code
    from generate_series(1, 999) as c
   where not exists (
     select 1 from public.ide_bisnis_orders o
      where o.payable_amount = p_amount + c
        and o.status in ('menunggu_pembayaran', 'menunggu_verifikasi'))
     and not exists (
     select 1 from public.ide_bisnis_unique_code_reservations r
      where r.payable_amount = p_amount + c
        and r.consumed_order_id is null)
   order by random()
   limit 1;
  if v_code is null then
    raise exception 'unique_code_exhausted' using errcode = 'P0001';
  end if;

  insert into public.ide_bisnis_unique_code_reservations (
    global_identity_id, blueprint_key, package_key, amount,
    unique_code, payable_amount, fingerprint, expires_at)
  values (
    p_global_identity_id, p_blueprint_key, p_package_key, p_amount,
    v_code, p_amount + v_code, p_fingerprint, now() + v_ttl)
  returning * into v_res;

  return jsonb_build_object(
    'reservation_id', v_res.id,
    'unique_code', v_res.unique_code,
    'amount', v_res.amount,
    'payable_amount', v_res.payable_amount,
    'expires_at', v_res.expires_at);
end $$;
revoke all on function public.ide_bisnis_reserve_unique_code(
  text, text, text, bigint, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_reserve_unique_code(
  text, text, text, bigint, text) to service_role;


-- 2b) Reservasi anon sebelum masuk: token klaim (hash) adalah
--     satu-satunya bukti kepemilikan; pakai ulang token+isi yang
--     sama memperpanjang TTL dengan kode yang sama.
create or replace function public.ide_bisnis_reserve_unique_code_anon(
  p_blueprint_key text,
  p_package_key text,
  p_amount bigint,
  p_fingerprint text,
  p_claim_token_hash text,
  p_anon_owner_hash text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_ttl interval := interval '15 minutes';
  v_res public.ide_bisnis_unique_code_reservations%rowtype;
  v_code integer;
begin
  if p_amount is null or p_amount <= 0
     or coalesce(btrim(p_fingerprint), '') = ''
     or coalesce(btrim(p_claim_token_hash), '') = ''
     or coalesce(btrim(p_anon_owner_hash), '') = '' then
    raise exception 'invalid_reservation' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('ide_bisnis_unique_code'));
  delete from public.ide_bisnis_unique_code_reservations
   where consumed_order_id is null and expires_at <= now();

  select * into v_res
    from public.ide_bisnis_unique_code_reservations
   where claim_token_hash = p_claim_token_hash
     and consumed_order_id is null
   for update;
  if found then
    if v_res.fingerprint <> p_fingerprint
       or v_res.amount <> p_amount
       or v_res.blueprint_key <> p_blueprint_key
       or v_res.package_key <> p_package_key then
      raise exception 'invalid_reservation' using errcode = 'P0001';
    end if;
    update public.ide_bisnis_unique_code_reservations
       set expires_at = now() + v_ttl
     where id = v_res.id
     returning * into v_res;
    return jsonb_build_object(
      'reservation_id', v_res.id,
      'unique_code', v_res.unique_code,
      'amount', v_res.amount,
      'payable_amount', v_res.payable_amount,
      'expires_at', v_res.expires_at);
  end if;

  -- Maks 3 reservasi anon aktif per perangkat/IP: buang tertua.
  delete from public.ide_bisnis_unique_code_reservations
   where id in (
     select id from public.ide_bisnis_unique_code_reservations
      where anon_owner_hash = p_anon_owner_hash
        and global_identity_id is null
        and consumed_order_id is null
      order by created_at asc
      offset 2);

  select c into v_code
    from generate_series(1, 999) as c
   where not exists (
     select 1 from public.ide_bisnis_orders o
      where o.payable_amount = p_amount + c
        and o.status in ('menunggu_pembayaran', 'menunggu_verifikasi'))
     and not exists (
     select 1 from public.ide_bisnis_unique_code_reservations r
      where r.payable_amount = p_amount + c
        and r.consumed_order_id is null)
   order by random()
   limit 1;
  if v_code is null then
    raise exception 'unique_code_exhausted' using errcode = 'P0001';
  end if;

  insert into public.ide_bisnis_unique_code_reservations (
    global_identity_id, claim_token_hash, anon_owner_hash,
    blueprint_key, package_key, amount,
    unique_code, payable_amount, fingerprint, expires_at)
  values (
    null, p_claim_token_hash, p_anon_owner_hash,
    p_blueprint_key, p_package_key, p_amount,
    v_code, p_amount + v_code, p_fingerprint, now() + v_ttl)
  returning * into v_res;

  return jsonb_build_object(
    'reservation_id', v_res.id,
    'unique_code', v_res.unique_code,
    'amount', v_res.amount,
    'payable_amount', v_res.payable_amount,
    'expires_at', v_res.expires_at);
end $$;
revoke all on function public.ide_bisnis_reserve_unique_code_anon(
  text, text, bigint, text, text, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_reserve_unique_code_anon(
  text, text, bigint, text, text, text) to service_role;

-- 2c) Tempel reservasi anon ke akun sesudah masuk: token klaim
--     wajib cocok, isi+nominal wajib sama dengan checkout akun.
--     Kode tidak berubah; sidik diperbarui ke sidik akun supaya
--     perpanjangan berikutnya memakai jalur reservasi akun.
create or replace function public.ide_bisnis_bind_unique_reservation(
  p_global_identity_id text,
  p_reservation_id uuid,
  p_claim_token_hash text,
  p_blueprint_key text,
  p_package_key text,
  p_amount bigint,
  p_fingerprint text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_res public.ide_bisnis_unique_code_reservations%rowtype;
begin
  perform pg_advisory_xact_lock(hashtext('ide_bisnis_unique_code'));
  select * into v_res
    from public.ide_bisnis_unique_code_reservations
   where id = p_reservation_id
   for update;
  if not found
     or v_res.consumed_order_id is not null
     or v_res.expires_at <= now()
     or v_res.blueprint_key <> p_blueprint_key
     or v_res.package_key <> p_package_key
     or v_res.amount <> p_amount
     or (v_res.global_identity_id is null
         and v_res.claim_token_hash is distinct from p_claim_token_hash)
     or (v_res.global_identity_id is not null
         and v_res.global_identity_id <> p_global_identity_id) then
    raise exception 'unique_reservation_expired' using errcode = 'P0001';
  end if;
  update public.ide_bisnis_unique_code_reservations
     set global_identity_id = p_global_identity_id,
         fingerprint = p_fingerprint,
         expires_at = now() + interval '15 minutes'
   where id = v_res.id
   returning * into v_res;
  return jsonb_build_object(
    'reservation_id', v_res.id,
    'unique_code', v_res.unique_code,
    'amount', v_res.amount,
    'payable_amount', v_res.payable_amount,
    'expires_at', v_res.expires_at);
end $$;
revoke all on function public.ide_bisnis_bind_unique_reservation(
  text, uuid, text, text, text, bigint, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_bind_unique_reservation(
  text, uuid, text, text, text, bigint, text) to service_role;

-- 3) Trigger penentuan kode: klaim reservasi yang dibawa create
--    (GUC transaksi dari RPC v4), selain itu acak menghindari
--    pesanan aktif + reservasi aktif (jalur client lama).
create or replace function public.ide_bisnis_assign_unique_code()
returns trigger language plpgsql security definer set search_path=public as $$
declare
  v_code integer;
  v_reservation_id text :=
    nullif(current_setting('ide_bisnis.reservation_id', true), '');
  v_claim_hash text :=
    nullif(current_setting('ide_bisnis.reservation_claim_hash', true), '');
  v_res public.ide_bisnis_unique_code_reservations%rowtype;
begin
  if new.unique_code is not null then
    new.payable_amount := coalesce(new.amount, 0) + new.unique_code;
    return new;
  end if;
  if new.amount is null or new.amount <= 0 then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext('ide_bisnis_unique_code'));

  if v_reservation_id is not null then
    select * into v_res
      from public.ide_bisnis_unique_code_reservations
     where id = v_reservation_id::uuid
     for update;
    if found and v_res.consumed_order_id is null
       and v_res.expires_at > now()
       and (v_res.global_identity_id = new.global_identity_id
            or (v_res.global_identity_id is null
                and v_res.claim_token_hash is not null
                and v_res.claim_token_hash = v_claim_hash))
       and v_res.blueprint_key = new.blueprint_key
       and v_res.package_key = new.package_key
       and v_res.amount = new.amount then
      update public.ide_bisnis_unique_code_reservations
         set consumed_order_id = new.id,
             global_identity_id = new.global_identity_id
       where id = v_res.id;
      new.unique_code := v_res.unique_code;
      new.payable_amount := v_res.payable_amount;
      return new;
    end if;
    -- Reservasi tidak sah/kedaluwarsa: v4 sudah menolak sebelum
    -- insert; sampai sini berarti balapan — tolak, jangan ganti
    -- nominal diam-diam.
    raise exception 'unique_reservation_expired' using errcode = 'P0001';
  end if;

  select c into v_code
    from generate_series(1, 999) as c
   where not exists (
     select 1 from public.ide_bisnis_orders o
      where o.payable_amount = new.amount + c
        and o.status in ('menunggu_pembayaran', 'menunggu_verifikasi'))
     and not exists (
     select 1 from public.ide_bisnis_unique_code_reservations r
      where r.payable_amount = new.amount + c
        and r.consumed_order_id is null
        and r.expires_at > now())
   order by random()
   limit 1;
  if v_code is null then
    raise exception 'unique_code_exhausted' using errcode = 'P0001';
  end if;
  new.unique_code := v_code;
  new.payable_amount := new.amount + v_code;
  return new;
end $$;

-- 4) Create v4 = v3 + reservasi. Reservasi diperiksa sebelum
--    insert; yang sudah terpakai pesanan pembeli yang sama
--    dibiarkan lewat supaya retry idempoten/dedup v3 mengembalikan
--    pesanan yang sama, bukan error.
create or replace function public.ide_bisnis_create_order_v4(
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
  p_device_hash text default null,
  p_reservation_id uuid default null,
  p_reservation_claim_token_hash text default null)
returns public.ide_bisnis_orders
language plpgsql security definer set search_path = public as $$
declare
  v_res public.ide_bisnis_unique_code_reservations%rowtype;
  v_existing public.ide_bisnis_orders%rowtype;
begin
  -- Dedup null-safe: metode bayar dipilih sesudah pesanan dibuat,
  -- jadi payment_method bisa null dan perbandingan = v3 tidak
  -- pernah cocok. Pesanan aktif identik dikembalikan apa adanya.
  perform public.ide_bisnis_expire_stale_orders(200);
  select * into v_existing from public.ide_bisnis_orders
   where global_identity_id = p_global_identity_id
     and blueprint_key = p_blueprint_key
     and package_key = p_package_key
     and payment_method is not distinct from p_payment_method
     and amount_before_discount = p_amount
     and coalesce(promo_code, '') = coalesce(
           nullif(upper(btrim(coalesce(p_promo_code, ''))), ''), '')
     and coalesce(referral_code, '') = coalesce(
           nullif(upper(btrim(coalesce(p_referral_code, ''))), ''), '')
     and status in ('menunggu_pembayaran', 'menunggu_verifikasi')
   order by created_at desc limit 1;
  if found then
    return v_existing;
  end if;
  if p_reservation_id is not null then
    select * into v_res
      from public.ide_bisnis_unique_code_reservations
     where id = p_reservation_id;
    if not found
       or v_res.blueprint_key <> p_blueprint_key
       or v_res.package_key <> p_package_key
       or (v_res.global_identity_id is not null
           and v_res.global_identity_id <> p_global_identity_id)
       or (v_res.global_identity_id is null
           and (v_res.claim_token_hash is null
                or v_res.claim_token_hash is distinct from
                   p_reservation_claim_token_hash)) then
      raise exception 'unique_reservation_expired' using errcode = 'P0001';
    end if;
    if v_res.consumed_order_id is null and v_res.expires_at <= now() then
      raise exception 'unique_reservation_expired' using errcode = 'P0001';
    end if;
    -- Reservasi anon nempel ke akun pembeli di transaksi ini juga.
    if v_res.global_identity_id is null
       and v_res.consumed_order_id is null then
      update public.ide_bisnis_unique_code_reservations
         set global_identity_id = p_global_identity_id
       where id = v_res.id;
    end if;
    perform set_config(
      'ide_bisnis.reservation_id', p_reservation_id::text, true);
    perform set_config(
      'ide_bisnis.reservation_claim_hash',
      coalesce(p_reservation_claim_token_hash, ''), true);
  end if;
  return public.ide_bisnis_create_order_v3(
    p_global_identity_id, p_buyer_name, p_buyer_wa,
    p_blueprint_key, p_blueprint_slug, p_package_key,
    p_bundle_app, p_amount, p_payment_method, p_referral_code,
    p_note, p_promo_code, p_idempotency_key,
    p_idempotency_fingerprint, p_ip_hash, p_device_hash);
end $$;
revoke all on function public.ide_bisnis_create_order_v4(
  text, text, text, text, text, text, text, bigint, text, text, text,
  text, text, text, text, text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.ide_bisnis_create_order_v4(
  text, text, text, text, text, text, text, bigint, text, text, text,
  text, text, text, text, text, uuid, text) to service_role;

commit;
