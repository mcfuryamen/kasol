-- ============================================================
-- Pemantauan pembagian produk & blueprint (keputusan nobi
-- 15 Des 2026): satu sumber data Supabase untuk semua aplikasi
-- Kasir Solo. Control hanya membaca; aplikasi pencatat menulis
-- lewat RPC record_product_share di bawah, tidak INSERT langsung.
--
-- Kontrak kejadian:
--   item_type     'product' | 'blueprint'
--   item_slug     slug blueprint, atau app_type produk
--   item_name     nama dari katalog Supabase (diisi server)
--   sharer_gid    Akun Kasol pembagi; null bila tamu
--   sharer_name   nama akun saat kejadian; null bila tamu
--   referral_code kode milik pembagi; null bila tidak ada/tamu
--   channel       whatsapp | telegram | facebook | x |
--                 copy_link | native_share | lainnya
--   device_type   hp | tablet | desktop | tidak_diketahui
--   os_name       Android | iOS | Windows | macOS | Linux |
--                 ChromeOS | Lainnya | Tidak diketahui
--   browser_name  Chrome | Safari | Firefox | Edge |
--                 Samsung Internet | Opera | Lainnya |
--                 Tidak diketahui
--   source_app    aplikasi asal, mis. ide-bisnis / mitra
--   created_at    waktu server mencatat kejadian
--
-- Nama item, gid, nama pembagi, dan kode referral TIDAK dipercaya
-- dari browser: RPC memvalidasi item ke katalog dan mengambil
-- identitas dari sesi Akun Kasol. User-agent mentah tidak disimpan.
-- ============================================================

begin;

create table if not exists public.product_share_events (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null default gen_random_uuid(),
  item_type text not null,
  item_slug text not null,
  item_name text not null,
  sharer_gid text references public.global_identities(id) on delete set null,
  sharer_name text,
  referral_code text,
  channel text not null,
  device_type text not null default 'tidak_diketahui',
  os_name text not null default 'Tidak diketahui',
  browser_name text not null default 'Tidak diketahui',
  source_app text,
  created_at timestamptz not null default now(),
  constraint product_share_events_event_id_key unique (event_id),
  constraint product_share_events_item_type_check
    check (item_type in ('product', 'blueprint')),
  constraint product_share_events_item_slug_check
    check (item_slug ~ '^[a-z0-9][a-z0-9-]{0,127}$'),
  constraint product_share_events_item_name_check
    check (char_length(item_name) between 1 and 240),
  constraint product_share_events_sharer_name_check
    check (sharer_name is null or char_length(sharer_name) between 1 and 160),
  constraint product_share_events_referral_code_check
    check (referral_code is null or char_length(referral_code) between 1 and 64),
  constraint product_share_events_channel_check
    check (channel in (
      'whatsapp', 'telegram', 'facebook', 'x',
      'copy_link', 'native_share', 'lainnya'
    )),
  constraint product_share_events_device_type_check
    check (device_type in ('hp', 'tablet', 'desktop', 'tidak_diketahui')),
  constraint product_share_events_os_name_check
    check (char_length(os_name) between 1 and 40),
  constraint product_share_events_browser_name_check
    check (char_length(browser_name) between 1 and 40),
  constraint product_share_events_source_app_check
    check (source_app is null or source_app ~ '^[a-z0-9][a-z0-9-]{0,63}$')
);

create index if not exists product_share_events_created_idx
  on public.product_share_events (created_at desc);
create index if not exists product_share_events_item_idx
  on public.product_share_events (item_type, item_slug, created_at desc);
create index if not exists product_share_events_sharer_idx
  on public.product_share_events (sharer_gid, created_at desc)
  where sharer_gid is not null;
create index if not exists product_share_events_referral_idx
  on public.product_share_events (referral_code, created_at desc)
  where referral_code is not null;
create index if not exists product_share_events_channel_idx
  on public.product_share_events (channel, created_at desc);

alter table public.product_share_events enable row level security;
-- Tanpa policy publik: baca hanya service_role lewat proxy admin
-- Control; tulis hanya RPC security definer di bawah.
revoke all on table public.product_share_events from public, anon, authenticated;
grant all on table public.product_share_events to service_role;

comment on table public.product_share_events is
  'Kejadian pembagian produk/blueprint Kasir Solo; satu sumber untuk pemantauan Control.';
comment on column public.product_share_events.item_slug is
  'Slug blueprint atau app_type produk.';
comment on column public.product_share_events.sharer_gid is
  'Akun Kasol pembagi dari sesi server; null berarti tamu.';

create or replace function public.record_product_share(
  p_item_type text,
  p_item_slug text,
  p_channel text,
  p_device_type text default 'tidak_diketahui',
  p_os_name text default 'Tidak diketahui',
  p_browser_name text default 'Tidak diketahui',
  p_source_app text default null,
  p_event_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item_type text := lower(btrim(coalesce(p_item_type, '')));
  v_item_slug text := lower(btrim(coalesce(p_item_slug, '')));
  v_channel_raw text := lower(btrim(coalesce(p_channel, '')));
  v_channel text;
  v_device_raw text := lower(btrim(coalesce(p_device_type, '')));
  v_device_type text;
  v_os_raw text := lower(btrim(coalesce(p_os_name, '')));
  v_os_name text;
  v_browser_raw text := lower(btrim(coalesce(p_browser_name, '')));
  v_browser_name text;
  v_source_app text := nullif(lower(btrim(coalesce(p_source_app, ''))), '');
  v_event_id uuid := coalesce(p_event_id, gen_random_uuid());
  v_item_name text;
  v_sharer_gid text := public.current_global_identity_id();
  v_sharer_name text;
  v_referral_code text;
  v_recent_count integer;
  v_id uuid;
begin
  v_channel := case v_channel_raw
    when 'wa' then 'whatsapp'
    when 'whatsapp' then 'whatsapp'
    when 'tg' then 'telegram'
    when 'telegram' then 'telegram'
    when 'fb' then 'facebook'
    when 'facebook' then 'facebook'
    when 'twitter' then 'x'
    when 'x' then 'x'
    when 'copy' then 'copy_link'
    when 'copy_link' then 'copy_link'
    when 'salin' then 'copy_link'
    when 'salin_tautan' then 'copy_link'
    when 'native' then 'native_share'
    when 'native_share' then 'native_share'
    when 'perangkat' then 'native_share'
    else 'lainnya'
  end;

  v_device_type := case
    when v_device_raw in ('hp', 'mobile', 'phone', 'smartphone') then 'hp'
    when v_device_raw = 'tablet' then 'tablet'
    when v_device_raw in ('desktop', 'komputer', 'pc', 'laptop') then 'desktop'
    else 'tidak_diketahui'
  end;

  v_os_name := case
    when v_os_raw like '%android%' then 'Android'
    when v_os_raw like '%ios%' or v_os_raw like '%iphone%'
      or v_os_raw like '%ipad%' then 'iOS'
    when v_os_raw like '%windows%' then 'Windows'
    when v_os_raw like '%macos%' or v_os_raw like '%mac os%'
      or v_os_raw like '%darwin%' then 'macOS'
    when v_os_raw like '%chromeos%' or v_os_raw like '%chrome os%' then 'ChromeOS'
    when v_os_raw like '%linux%' then 'Linux'
    when v_os_raw in ('', 'tidak diketahui', 'unknown') then 'Tidak diketahui'
    else 'Lainnya'
  end;

  v_browser_name := case
    when v_browser_raw like '%samsung%' then 'Samsung Internet'
    when v_browser_raw like '%edge%' or v_browser_raw = 'edg' then 'Edge'
    when v_browser_raw like '%firefox%' or v_browser_raw like '%fxios%' then 'Firefox'
    when v_browser_raw like '%opera%' or v_browser_raw = 'opr' then 'Opera'
    when v_browser_raw like '%chrome%' or v_browser_raw like '%chromium%'
      or v_browser_raw like '%crios%' then 'Chrome'
    when v_browser_raw like '%safari%' then 'Safari'
    when v_browser_raw in ('', 'tidak diketahui', 'unknown') then 'Tidak diketahui'
    else 'Lainnya'
  end;

  if v_item_type not in ('product', 'blueprint')
     or v_item_slug !~ '^[a-z0-9][a-z0-9-]{0,127}$'
     or (v_source_app is not null
         and v_source_app !~ '^[a-z0-9][a-z0-9-]{0,63}$') then
    return jsonb_build_object('ok', false, 'code', 'invalid_share');
  end if;

  if v_item_type = 'blueprint' then
    select nullif(btrim(item ->> 'name'), '')
      into v_item_name
      from public.site_content sc
      cross join lateral jsonb_array_elements(sc.value) item
     where sc.key = 'ide_bisnis_catalog'
       and jsonb_typeof(sc.value) = 'array'
       and lower(btrim(coalesce(item ->> 'slug', ''))) = v_item_slug
       and lower(btrim(coalesce(item ->> 'status', ''))) = 'tampil'
       and coalesce((item ->> 'visible')::boolean, false) = true
     limit 1;
  else
    select nullif(btrim(name), '')
      into v_item_name
      from public.products
     where visible = true
       and (
         lower(btrim(app_type)) = v_item_slug
         or lower(btrim(coalesce(kode_produk, ''))) = v_item_slug
       )
     order by (lower(btrim(app_type)) = v_item_slug) desc, order_index nulls last
     limit 1;
  end if;

  if v_item_name is null then
    return jsonb_build_object('ok', false, 'code', 'item_not_found');
  end if;

  if v_sharer_gid is not null then
    select nullif(btrim(display_name), '')
      into v_sharer_name
      from public.global_identities
     where id = v_sharer_gid;
    if not found then
      v_sharer_gid := null;
      v_sharer_name := null;
    else
      select nullif(btrim(code), ''), nullif(btrim(nama), '')
        into v_referral_code, v_sharer_name
        from public.referral_partners
       where global_identity_id = v_sharer_gid
         and status = 'aktif'
       order by coalesce(is_mitra, false) desc, created_at asc
       limit 1;
      -- Nama Akun Kasol menang atas nama baris mitra bila terisi.
      select coalesce(nullif(btrim(display_name), ''), v_sharer_name)
        into v_sharer_name
        from public.global_identities
       where id = v_sharer_gid;
    end if;
  end if;

  -- Rem spam ringan: pemantauan tidak boleh mudah digelembungkan
  -- klik berulang. Event id yang sama tetap idempoten di bawah.
  if v_sharer_gid is not null then
    select count(*) into v_recent_count
      from public.product_share_events
     where sharer_gid = v_sharer_gid
       and created_at >= now() - interval '1 hour';
  else
    select count(*) into v_recent_count
      from public.product_share_events
     where sharer_gid is null
       and item_type = v_item_type
       and item_slug = v_item_slug
       and channel = v_channel
       and device_type = v_device_type
       and os_name = v_os_name
       and browser_name = v_browser_name
       and source_app is not distinct from v_source_app
       and created_at >= now() - interval '1 hour';
  end if;
  if v_recent_count >= 120 then
    return jsonb_build_object('ok', false, 'code', 'rate_limited');
  end if;

  insert into public.product_share_events (
    event_id, item_type, item_slug, item_name,
    sharer_gid, sharer_name, referral_code,
    channel, device_type, os_name, browser_name, source_app
  ) values (
    v_event_id, v_item_type, v_item_slug, v_item_name,
    v_sharer_gid, v_sharer_name, v_referral_code,
    v_channel, v_device_type, v_os_name, v_browser_name, v_source_app
  )
  on conflict (event_id) do nothing
  returning id into v_id;

  return jsonb_build_object(
    'ok', true,
    'recorded', v_id is not null,
    'duplicate', v_id is null,
    'event_id', v_event_id
  );
end;
$$;

revoke all on function public.record_product_share(
  text, text, text, text, text, text, text, uuid
) from public;
grant execute on function public.record_product_share(
  text, text, text, text, text, text, text, uuid
) to anon, authenticated, service_role;

comment on function public.record_product_share(
  text, text, text, text, text, text, text, uuid
) is 'Catat satu pembagian produk/blueprint; identitas dan nama item divalidasi server.';

commit;
