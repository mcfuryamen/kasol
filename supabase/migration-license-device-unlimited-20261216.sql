-- Lisensi menempel Akun Kasol: jumlah perangkat tidak dibatasi.
-- Perangkat tetap dicatat/dipantau di public.license_devices.
--
-- Temuan audit 2026-12-16: app_my_license dan license_activate_device sudah
-- tidak menolak device_limit, tetapi hub_redeem_activation_code masih menolak
-- aktivasi baru saat active_devices >= products.max_devices. Migrasi ini
-- mencabut penolakan itu dan membuat semua respons RPC terkait membalas
-- max_devices: null (tanpa batas), selaras app_my_license/license_activate_device.
--
-- Skema warisan TIDAK dihapus: products.max_devices, licenses.max_devices,
-- licenses.plan, product_device_quota(), dan trigger mirror kuota tetap ada
-- untuk kompatibilitas, tetapi tidak lagi menegakkan batas perangkat di RPC.
-- Grant dipertahankan persis seperti produksi sebelum migrasi.

begin;

CREATE OR REPLACE FUNCTION public.hub_redeem_activation_code(p_code text, p_device_code text, p_device_label text DEFAULT NULL::text, p_install_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_code public.hub_activation_codes%rowtype;
  v_license public.licenses%rowtype;
  v_device public.license_devices%rowtype;
  v_hash text;
  v_serial text;
  v_reason text;
begin
  if nullif(btrim(coalesce(p_code, '')), '') is null
     or nullif(btrim(coalesce(p_device_code, '')), '') is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_input', 'reason', 'kode dan perangkat wajib diisi');
  end if;

  v_hash := encode(extensions.digest(upper(btrim(p_code)), 'sha256'), 'hex');
  select * into v_code from public.hub_activation_codes
   where code_hash = v_hash for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'invalid_code', 'reason', 'kode aktivasi tidak valid');
  end if;
  if v_code.redeemed_at is not null then
    return jsonb_build_object('ok', false, 'code', 'already_used', 'reason', 'kode aktivasi sudah dipakai');
  end if;
  if v_code.expires_at <= now() then
    return jsonb_build_object('ok', false, 'code', 'expired_code', 'reason', 'kode aktivasi sudah kedaluwarsa');
  end if;

  select * into v_license from public.licenses where id = v_code.license_id for update;
  if not found or v_license.status <> 'active' then
    return jsonb_build_object('ok', false, 'code', 'license_unavailable', 'reason', 'lisensi tidak aktif');
  end if;
  if v_license.expires_at is not null and v_license.expires_at <= now() then
    return jsonb_build_object('ok', false, 'code', 'license_expired', 'reason', 'lisensi sudah kedaluwarsa');
  end if;

  -- Lisensi menempel Akun Kasol. Jumlah perangkat TIDAK dibatasi dan tidak
  -- ada penolakan karena jumlah perangkat; perangkat tetap dicatat/dipantau di
  -- license_devices (termasuk reaktivasi baris lama).
  select * into v_device from public.license_devices
   where license_id = v_license.id and device_code = btrim(p_device_code)
   limit 1;

  v_serial := coalesce(
    nullif(v_device.serial, ''),
    nullif(v_license.current_serial, ''),
    upper(v_license.app_type) || '-HUB-' || substr(replace(v_license.id::text, '-', ''), 1, 12)
  );

  if found and v_device.status = 'active' then
    update public.license_devices
       set last_seen = now(),
           device_label = coalesce(nullif(btrim(p_device_label), ''), device_label),
           serial = v_serial
     where id = v_device.id;
    v_reason := 'already-active';
  else
    insert into public.license_devices
      (license_id, device_code, device_label, serial, status, activated_at, last_seen)
    values
      (v_license.id, btrim(p_device_code), nullif(btrim(p_device_label), ''), v_serial, 'active', now(), now())
    on conflict (license_id, device_code) do update
      set status = 'active',
          device_label = coalesce(excluded.device_label, public.license_devices.device_label),
          serial = coalesce(nullif(public.license_devices.serial, ''), excluded.serial),
          activated_at = now(),
          last_seen = now(),
          superseded_at = null,
          superseded_by = null;
    v_reason := case when v_device.id is null then 'activated' else 'reactivated' end;
  end if;

  update public.hub_activation_codes
     set redeemed_at = now(), redeemed_device = btrim(p_device_code)
   where id = v_code.id;
  update public.licenses
     set current_serial = v_serial, updated_at = now()
   where id = v_license.id;

  return jsonb_build_object(
    'ok', true, 'reason', v_reason, 'license_id', v_license.id,
    'app_type', v_license.app_type, 'serial', v_serial,
    'max_devices', null::integer,
    'active_devices', (select count(*)::int from public.license_devices where license_id = v_license.id and status = 'active')
  );
exception when unique_violation then
  return jsonb_build_object('ok', false, 'code', 'device_conflict', 'reason', 'Perangkat sudah terdaftar pada lisensi ini');
end;
$function$;

CREATE OR REPLACE FUNCTION public.app_my_license(p_app_key text, p_device_code text, p_device_label text DEFAULT NULL::text, p_outlet_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_gid          text := public.current_global_identity_id();
  v_app          text := nullif(btrim(coalesce(p_app_key, '')), '');
  v_dev          text := nullif(btrim(coalesce(p_device_code, '')), '');
  v_label        text := nullif(btrim(coalesce(p_device_label, '')), '');
  v_ident_status text;
  v_role         text;
  v_outlet       text;
  v_outlet_cnt   integer := 0;
  v_owner_gid    text;
  v_lic          public.licenses%rowtype;
  v_dev_row      public.license_devices%rowtype;
  v_has_dev      boolean := false;
  v_active       integer;
  v_serial       text;
  v_reason       text;
  v_adopted      boolean := false;   -- F1: lisensi dipakai dari outlet lain
begin
  if v_gid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in',
      'reason', 'Masuk dengan Akun Kasol dulu.');
  end if;
  if v_app is null or v_dev is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_input',
      'reason', 'Aplikasi dan kode perangkat wajib diisi.');
  end if;

  select g.status into v_ident_status
    from public.global_identities g where g.id = v_gid;
  if v_ident_status is null then
    return jsonb_build_object('ok', false, 'code', 'identity_missing');
  end if;
  if v_ident_status = 'suspended' then
    return jsonb_build_object('ok', false, 'code', 'identity_suspended');
  end if;

  -- Scope outlet: eksplisit p_outlet_id → harus milik sesi; tanpa → tunggal.
  select count(*)::int into v_outlet_cnt
    from (
      select distinct m.outlet_ref from public.app_memberships m
       where m.global_identity_id = v_gid and m.app_key = v_app and m.status = 'active'
    ) t;

  if v_outlet_cnt = 0 then
    -- Auto-provision owner (paritas app_my_access) bila pegang lisensi.
    if exists (
      select 1 from public.licenses l
       where l.global_identity_id = v_gid and l.app_type = v_app
    ) then
      insert into public.app_memberships
        (global_identity_id, app_key, role, outlet_ref, status)
      select v_gid, v_app, 'owner', nullif(l.outlet_ref,''), 'active'
        from public.licenses l
       where l.global_identity_id = v_gid and l.app_type = v_app limit 1
      on conflict (global_identity_id, app_key, coalesce(outlet_ref, ''))
      do update set status = 'active', updated_at = now()
      returning role, outlet_ref into v_role, v_outlet;
    end if;
    if v_role is null then
      return jsonb_build_object('ok', false, 'code', 'no_access',
        'reason', 'Akun ini belum punya akses ke aplikasi ini. Minta pemilik menambahkanmu sebagai pegawai.');
    end if;
  else
    if p_outlet_id is not null then
      select m.role, m.outlet_ref into v_role, v_outlet
        from public.app_memberships m
       where m.global_identity_id = v_gid and m.app_key = v_app
         and m.outlet_ref = p_outlet_id::text and m.status = 'active'
       limit 1;
      if v_role is null then
        return jsonb_build_object('ok', false, 'code', 'invalid_outlet',
          'reason', 'Outlet tidak cocok dengan membership akun ini.');
      end if;
    elsif v_outlet_cnt = 1 then
      select m.role, m.outlet_ref into v_role, v_outlet
        from public.app_memberships m
       where m.global_identity_id = v_gid and m.app_key = v_app and m.status = 'active'
       limit 1;
    else
      return jsonb_build_object('ok', false, 'code', 'outlet_required',
        'reason', 'Beberapa toko terhubung ke akun ini — pilih toko dulu.');
    end if;
  end if;

  -- WHO yang membayar: akun sendiri bila pegang lisensi di outlet ini;
  -- kalau tidak (pegawai), owner membership pada scope outlet yang SAMA.
  select l.global_identity_id into v_owner_gid
    from public.licenses l
   where l.global_identity_id = v_gid and l.app_type = v_app
     and l.outlet_ref is not distinct from v_outlet
   limit 1;

  if v_owner_gid is null then
    -- Hitung kandidat OWNER BERLISENSI di outlet yang sama. >1 → ambiguous,
    -- 0 → tidak ada lisensi. Tidak pernah menebak tenant lain.
    select count(*)::int into v_outlet_cnt
      from public.app_memberships m
     where m.app_key = v_app
       and m.role = 'owner' and m.status = 'active'
       and m.outlet_ref is not distinct from v_outlet
       and exists (
         select 1 from public.licenses l
          where l.global_identity_id = m.global_identity_id
            and l.app_type = v_app
            and l.outlet_ref is not distinct from v_outlet
       );
    if v_outlet_cnt = 0 then
      v_owner_gid := null;
    elsif v_outlet_cnt = 1 then
      select m.global_identity_id into v_owner_gid
        from public.app_memberships m
       where m.app_key = v_app
         and m.role = 'owner' and m.status = 'active'
         and m.outlet_ref is not distinct from v_outlet
         and exists (
           select 1 from public.licenses l
            where l.global_identity_id = m.global_identity_id
              and l.app_type = v_app
              and l.outlet_ref is not distinct from v_outlet
         )
       limit 1;
    else
      return jsonb_build_object('ok', false, 'code', 'license_ambiguous',
        'reason', 'Beberapa pemilik lisensi ditemukan untuk aplikasi ini — minta admin merapikan scope outlet akun.');
    end if;
  end if;

  if v_owner_gid is null then
    -- F1 (2026-11-11): akun SENDIRI memegang lisensi untuk app ini, tapi di
    -- outlet yang BERBEDA dari outlet membership-nya
    -- (app_memberships.outlet_ref <> licenses.outlet_ref). Dulu balasannya
    -- 'no_license' ("Belum ada lisensi aktif...") padahal lisensinya aktif dan
    -- milik akun -> pelanggan mentok di gerbang login tanpa penjelasan.
    -- Sekarang lisensi itu DIPAKAI. Aman lintas-tenant: barisnya wajib milik
    -- v_gid sendiri, jadi tidak mungkin mengambil lisensi tenant lain.
    -- v_outlet sengaja TIDAK diubah supaya p_outlet_id yang dikirim app
    -- (outlet membership) tetap konsisten pada panggilan berikutnya.
    select count(*)::int into v_outlet_cnt
      from public.licenses l
     where l.global_identity_id = v_gid
       and l.app_type = v_app
       and l.outlet_ref is distinct from v_outlet;
    if v_outlet_cnt > 0 then
      select * into v_lic
        from public.licenses l
       where l.global_identity_id = v_gid
         and l.app_type = v_app
         and l.outlet_ref is distinct from v_outlet
       order by (l.status = 'active') desc,
                (l.expires_at is null) desc,
                l.expires_at desc nulls last,
                l.created_at desc
       limit 1
       for update;
      if coalesce(v_lic.status, '') <> 'active' then
        return jsonb_build_object('ok', false, 'code', 'license_revoked');
      end if;
      if v_lic.expires_at is not null and v_lic.expires_at <= now() then
        return jsonb_build_object('ok', false, 'code', 'license_expired');
      end if;
      v_owner_gid := v_gid;
      v_adopted   := true;
    else
      return jsonb_build_object('ok', false, 'code', 'no_license',
        'reason', 'Belum ada lisensi aktif untuk akun ini. Aktifkan lisensi lewat HUB / Control.');
    end if;
  end if;

  if not v_adopted then
    select * into v_lic
      from public.licenses
     where global_identity_id = v_owner_gid
       and app_type = v_app
       and outlet_ref is not distinct from v_outlet
     order by (status = 'active') desc,
              (expires_at is null) desc,
              expires_at desc nulls last,
              created_at asc
     limit 1
     for update;
    if not found then
      return jsonb_build_object('ok', false, 'code', 'no_license',
        'reason', 'Belum ada lisensi aktif untuk akun ini.');
    end if;
  end if;
  if v_lic.status <> 'active' then
    return jsonb_build_object('ok', false, 'code', 'license_revoked');
  end if;
  if v_lic.expires_at is not null and v_lic.expires_at <= now() then
    return jsonb_build_object('ok', false, 'code', 'license_expired');
  end if;

  select * into v_dev_row
    from public.license_devices
   where license_id = v_lic.id and device_code = v_dev
   limit 1;
  v_has_dev := found;

  v_serial := coalesce(
    nullif(v_dev_row.serial, ''),
    nullif(v_lic.current_serial, ''),
    upper(v_app) || '-HUB-' || substr(replace(v_lic.id::text, '-', ''), 1, 12)
  );

  if v_has_dev and v_dev_row.status = 'active' then
    update public.license_devices
       set last_seen = now(),
           device_label = coalesce(v_label, device_label),
           serial = v_serial
     where id = v_dev_row.id;
    v_reason := 'already-active';
  else
    select count(*)::int into v_active
      from public.license_devices
     where license_id = v_lic.id and status = 'active';
    if v_has_dev then
      update public.license_devices
         set status = 'active', serial = v_serial,
             device_label = coalesce(v_label, device_label),
             activated_at = now(), last_seen = now(), superseded_at = null
       where id = v_dev_row.id;
      v_reason := 'reactivated';
    else
      insert into public.license_devices
        (license_id, device_code, device_label, serial, status, activated_at, last_seen)
      values
        (v_lic.id, v_dev, v_label, v_serial, 'active', now(), now());
      v_reason := 'activated';
    end if;
    update public.licenses
       set current_serial = v_serial, updated_at = now()
     where id = v_lic.id;
  end if;

  select count(*)::int into v_active
    from public.license_devices
   where license_id = v_lic.id and status = 'active';

  return jsonb_build_object(
    'ok', true, 'source', 'account', 'code', v_reason,
    'license_id', v_lic.id, 'app_type', v_app,
    'status', 'active', 'license_status', 'aktif',
    'license_serial', v_serial,
    'license_expires_at', v_lic.expires_at,
    'max_devices', null::integer, 'active_devices', v_active,
    'role', v_role, 'gid', v_gid, 'owner_gid', v_owner_gid,
    'outlet_id', v_outlet,
    -- F1: true = lisensi akun dipakai dari outlet yang berbeda dari membership
    'outlet_mismatch', v_adopted,
    'license_outlet', v_lic.outlet_ref,
    'tx_month', v_lic.tx_month, 'tx_used', v_lic.tx_used, 'tx_adjust', v_lic.tx_adjust
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'device_conflict',
      'reason', 'Perangkat sudah terdaftar pada lisensi ini — coba lagi.');
end;
$function$;

CREATE OR REPLACE FUNCTION public.license_activate_device(p_license_id uuid, p_device_code text, p_device_label text DEFAULT NULL::text, p_serial text DEFAULT NULL::text, p_exp_code text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_lic        public.licenses%rowtype;
  v_active     integer;
  v_old_id     uuid;
  v_old_status text;
  v_gid        text;
begin
  if nullif(btrim(coalesce(p_device_code, '')), '') is null then
    return jsonb_build_object('ok', false, 'reason', 'missing-device-code');
  end if;

  select * into v_lic from public.licenses where id = p_license_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'license-not-found');
  end if;
  if v_lic.status <> 'active' then
    return jsonb_build_object('ok', false, 'reason', 'license-' || v_lic.status);
  end if;
  if v_lic.expires_at is not null and v_lic.expires_at <= now() then
    return jsonb_build_object('ok', false, 'reason', 'license-expired');
  end if;

  v_gid := public.current_global_identity_id();
  if auth.role() <> 'service_role'
     and v_gid is not null
     and v_lic.global_identity_id is distinct from v_gid then
    return jsonb_build_object('ok', false, 'reason', 'not-owner');
  end if;

  select id, status into v_old_id, v_old_status
    from public.license_devices
   where license_id = p_license_id
     and device_code = btrim(p_device_code)
   limit 1;

  if v_old_id is not null and v_old_status = 'active' then
    update public.license_devices
       set last_seen = now(),
           device_label = coalesce(nullif(btrim(p_device_label), ''), device_label),
           serial = coalesce(nullif(btrim(p_serial), ''), serial)
     where id = v_old_id;
    return jsonb_build_object(
      'ok', true, 'reason', 'already-active', 'license_id', p_license_id,
      'device_code', p_device_code, 'max_devices', null::integer,
      'active_devices', (select count(*)::int from public.license_devices where license_id = p_license_id and status = 'active')
    );
  end if;

  select count(*)::int into v_active
    from public.license_devices
   where license_id = p_license_id and status = 'active';

  insert into public.license_devices
    (license_id, device_code, device_label, serial, status, activated_at, last_seen)
  values
    (p_license_id, btrim(p_device_code), nullif(btrim(p_device_label), ''), nullif(btrim(p_serial), ''), 'active', now(), now())
  on conflict (license_id, device_code) do update
    set status = 'active',
        device_label = coalesce(excluded.device_label, public.license_devices.device_label),
        serial = coalesce(excluded.serial, public.license_devices.serial),
        last_seen = now(),
        superseded_at = null;

  return jsonb_build_object(
    'ok', true, 'reason', 'activated', 'license_id', p_license_id,
    'device_code', p_device_code, 'max_devices', null::integer,
    'active_devices', (select count(*)::int from public.license_devices where license_id = p_license_id and status = 'active')
  );
exception when unique_violation then
  return jsonb_build_object('ok', false, 'reason', 'device-conflict');
end;
$function$;

CREATE OR REPLACE FUNCTION public.account_create_activation_code(p_license_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_gid  text := public.current_global_identity_id();
  v_lic  public.licenses%rowtype;
  v_code text;
  v_hash text;
begin
  if v_gid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  if p_license_id is null then
    return jsonb_build_object('ok', false, 'code', 'invalid_input');
  end if;

  select * into v_lic from public.licenses where id = p_license_id;
  if not found or v_lic.status <> 'active' then
    return jsonb_build_object('ok', false, 'code', 'license_unavailable',
      'reason', 'lisensi tidak tersedia');
  end if;
  if v_lic.global_identity_id is distinct from v_gid then
    return jsonb_build_object('ok', false, 'code', 'not_owner',
      'reason', 'lisensi bukan milik akun ini');
  end if;
  if v_lic.expires_at is not null and v_lic.expires_at <= now() then
    return jsonb_build_object('ok', false, 'code', 'license_expired',
      'reason', 'lisensi sudah kedaluwarsa');
  end if;

  update public.hub_activation_codes
     set expires_at = now()
   where license_id = p_license_id
     and redeemed_at is null
     and expires_at > now();

  v_code := 'HUB-' || upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 12));
  v_hash := encode(extensions.digest(v_code, 'sha256'), 'hex');

  insert into public.hub_activation_codes (license_id, code_hash, created_by_gid)
  values (p_license_id, v_hash, v_gid);

  return jsonb_build_object(
    'ok', true,
    'code', v_code,
    'expires_at', now() + interval '10 minutes',
    'app_type', v_lic.app_type,
    'license_id', v_lic.id,
    'max_devices', null::integer
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.hub_my_licenses()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'license_id',  l.id,
          'app_type',    l.app_type,
          'kode_produk', p.kode_produk,
          -- Perangkat tetap dipantau di daftar devices; jumlahnya tidak dibatasi.
          'max_devices', null::integer,
          'status',      l.status,
          'expired',     (l.expires_at is not null and l.expires_at <= now()),
          'outlet_ref',  l.outlet_ref,
          'tx_used',     l.tx_used,
          'tx_quota',    p.tx_quota,
          'devices', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'device_code', d.device_code,
                'label',       d.device_label,
                'status',      d.status,
                'last_seen',   d.last_seen
              ) order by d.activated_at desc
            )
            from public.license_devices d
            where d.license_id = l.id
          ), '[]'::jsonb)
        ) order by l.app_type
      )
      from public.licenses l
      left join public.products p on p.id = l.product_id
      where l.global_identity_id = public.current_global_identity_id()
    ),
    '[]'::jsonb
  )
$function$;

CREATE OR REPLACE FUNCTION public.partner_my_apps(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_partner public.referral_partners%rowtype;
  v_gid     text;
begin
  if p_token is null or btrim(p_token) = '' then
    return jsonb_build_object('ok', false, 'reason', 'token kosong');
  end if;

  select * into v_partner
  from public.referral_partners
  where portal_token_hash = encode(extensions.digest(btrim(p_token), 'sha256'), 'hex')
    and (portal_token_expires_at is null or portal_token_expires_at > now())
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'invalid_token',
      'reason', 'token tidak valid atau kedaluwarsa');
  end if;
  if v_partner.status <> 'aktif' then
    return jsonb_build_object('ok', false, 'code', 'not_active',
      'reason', 'status mitra: ' || v_partner.status,
      'status', v_partner.status);
  end if;

  -- Identitas global mitra; fallback jalur lama (mitra lawan tanpa gid).
  v_gid := v_partner.global_identity_id;
  if v_gid is null and v_partner.client_id is not null then
    select c.global_identity_id into v_gid
      from public.clients c
     where c.id = v_partner.client_id;
  end if;
  if v_gid is null then
    return jsonb_build_object('ok', true, 'apps', '[]'::jsonb);
  end if;

  -- Sumber kebenaran = licenses (HUB). Satu akun bisa punya banyak lisensi
  -- (multi-unit / multi-app) → baris per lisensi.
  return jsonb_build_object(
    'ok', true,
    'apps', coalesce((
      select json_agg(json_build_object(
        'license_id',         l.id,
        'app_type',           l.app_type,
        'hub_status',         l.status,
        'serial',             l.current_serial,
        'plan',               l.plan,
        'max_devices',        null::integer,
        'license_status',     case
            when l.status = 'active' and (l.expires_at is null or l.expires_at > now())
              then 'aktif'
            when l.status = 'revoked'
              then 'dicabut'
            when l.expires_at is not null and l.expires_at <= now()
              then 'kedaluwarsa'
            else l.status
        end,
        'license_expires_at', to_char(l.expires_at, 'YYYY-MM-DD'),
        'unit_id', coalesce(l.outlet_ref,
                     (select c.unit_id from public.clients c
                       where c.id = l.source_client_id))
      ) order by l.app_type, l.outlet_ref nulls last)
      from public.licenses l
      where l.global_identity_id = v_gid
    ), '[]'::jsonb)
  );
end;
$function$;

revoke all on function public.hub_redeem_activation_code(text, text, text, text) from public;
grant execute on function public.hub_redeem_activation_code(text, text, text, text) to anon, authenticated, service_role;

revoke all on function public.app_my_license(text, text, text, uuid) from public, anon;
grant execute on function public.app_my_license(text, text, text, uuid) to authenticated, service_role;

revoke all on function public.license_activate_device(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.license_activate_device(uuid, text, text, text, text) to service_role;

revoke all on function public.account_create_activation_code(uuid) from public, anon;
grant execute on function public.account_create_activation_code(uuid) to authenticated, service_role;

revoke all on function public.hub_my_licenses() from public;
grant execute on function public.hub_my_licenses() to anon, authenticated, service_role;

revoke all on function public.partner_my_apps(text) from public, anon, authenticated;
grant execute on function public.partner_my_apps(text) to service_role;

comment on function public.hub_redeem_activation_code(text, text, text, text) is
  'Tukar kode aktivasi: lisensi menempel akun, perangkat dicatat/dipantau tanpa batas jumlah.';
comment on function public.app_my_license(text, text, text, uuid) is
  'Lisensi aplikasi milik Akun Kasol; perangkat dicatat/dipantau tanpa batas jumlah; max_devices selalu null.';
comment on function public.license_activate_device(uuid, text, text, text, text) is
  'Aktifkan/reaktivasi perangkat untuk pemantauan; jumlah perangkat tidak dibatasi; max_devices selalu null.';

commit;
