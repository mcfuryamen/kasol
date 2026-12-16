-- Tracking perilaku Ide Bisnis (dipasang 2026-12-16, sebelum iklan
-- poster 17 Des 2026). Sumber kebenaran skema analitik Ide Bisnis.
--
-- Model keamanan (pola product_share_events):
-- - Tabel RLS aktif TANPA policy publik dan tanpa grant anon/
--   authenticated: tidak bisa dibaca/ditulis langsung dari browser.
-- - Tulis hanya lewat RPC record_ide_bisnis_events (security
--   definer, tervalidasi: allowlist event, batas batch/ukuran,
--   kunci sensitif dibuang). Boleh dipanggil anon + authenticated.
-- - Baca hanya admin Control: RPC ide_bisnis_analytics_summary
--   memeriksa is_control_admin(); grant execute authenticated saja.
--   Kontrak baca untuk Control (jangan deploy dari sini):
--     POST /rest/v1/rpc/ide_bisnis_analytics_summary
--     body { "p_from": "<iso>", "p_to": "<iso>", "p_include_test": false }
--     -> jsonb { total_events, sessions, visitors, by_event[],
--        by_campaign[], funnel{}, top_blueprints[], top_searches[],
--        dwell_by_page_type[], scroll_depth[] }
-- - Event uji (host bukan idebisnis.kasirsolo.com atau
--   ?tracking_test=1) ditandai is_test=true dan dikecualikan dari
--   ringkasan bawaan.
-- - Tidak ada PIN/password/nomor WA mentah/form sensitif yang
--   disimpan: client tidak mengirimnya, RPC membuang kunci props
--   berbau sensitif sebagai pagar kedua.

create table if not exists public.ide_bisnis_analytics_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  event_name text not null,
  session_id text not null,
  visitor_id text not null,
  page_path text not null,
  page_type text,
  blueprint_slug text,
  package_key text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  referrer_host text,
  device_type text,
  viewport_w int,
  viewport_h int,
  is_test boolean not null default false,
  props jsonb not null default '{}'::jsonb
);

create index if not exists ide_bisnis_analytics_created_idx
  on public.ide_bisnis_analytics_events (created_at desc);
create index if not exists ide_bisnis_analytics_event_idx
  on public.ide_bisnis_analytics_events (event_name, created_at desc);
create index if not exists ide_bisnis_analytics_campaign_idx
  on public.ide_bisnis_analytics_events (utm_campaign, created_at desc);
create index if not exists ide_bisnis_analytics_session_idx
  on public.ide_bisnis_analytics_events (session_id, created_at);

alter table public.ide_bisnis_analytics_events enable row level security;
revoke all on public.ide_bisnis_analytics_events from anon, authenticated;

create or replace function public.record_ide_bisnis_events(p_events jsonb)
returns int
language plpgsql
security definer
set search_path to ''
as $function$
declare
  ev jsonb;
  clean_props jsonb;
  k text;
  inserted int := 0;
  allowed constant text[] := array[
    'page_view','page_dwell','section_dwell','scroll_depth',
    'catalog_search','catalog_filter','catalog_sort','catalog_page',
    'blueprint_card_click','favorite_click','compare_click','share_click',
    'detail_tab','preview_open','package_select','calculator_open',
    'checkout_cta_click','checkout_view','payment_method_select',
    'promo_apply','order_submit','order_created','order_failed',
    'login_submit','login_success','login_failed',
    'register_submit','register_success','register_failed',
    'auth_gate_view','chapter_click','template_doc_click',
    'assistant_open','cta_click'
  ];
begin
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    return 0;
  end if;
  if jsonb_array_length(p_events) < 1 or jsonb_array_length(p_events) > 50 then
    return 0;
  end if;

  for ev in select value from jsonb_array_elements(p_events)
  loop
    -- Validasi keras per event; event tidak sah dilewati diam-diam
    -- supaya satu event rusak tidak menggagalkan batch/UI.
    if coalesce(ev->>'event_name','') <> all (allowed) then continue; end if;
    if coalesce(ev->>'session_id','') !~ '^[A-Za-z0-9-]{8,64}$' then continue; end if;
    if coalesce(ev->>'visitor_id','') !~ '^[A-Za-z0-9-]{8,64}$' then continue; end if;
    if coalesce(ev->>'page_path','') !~ '^/[A-Za-z0-9/._-]{0,199}$' then continue; end if;
    if ev->>'blueprint_slug' is not null
       and ev->>'blueprint_slug' !~ '^[a-z0-9][a-z0-9-]{0,79}$' then continue; end if;
    if ev->>'package_key' is not null
       and ev->>'package_key' not in
         ('blueprint','blueprint_app','blueprint_template','blueprint_app_template')
    then continue; end if;

    clean_props := '{}'::jsonb;
    if jsonb_typeof(ev->'props') = 'object'
       and length((ev->'props')::text) <= 2048 then
      for k in select jsonb_object_keys(ev->'props')
      loop
        if k ~* '(pin|password|passwd|wa|phone|telp|email|token|secret|otp|nama|alamat|rekening|qris)' then
          continue;
        end if;
        clean_props := clean_props || jsonb_build_object(k, ev->'props'->k);
      end loop;
    end if;

    insert into public.ide_bisnis_analytics_events (
      event_name, session_id, visitor_id, page_path, page_type,
      blueprint_slug, package_key,
      utm_source, utm_medium, utm_campaign, utm_content, utm_term,
      referrer_host, device_type, viewport_w, viewport_h, is_test, props
    ) values (
      ev->>'event_name',
      ev->>'session_id',
      ev->>'visitor_id',
      split_part(ev->>'page_path', '?', 1),
      left(nullif(ev->>'page_type',''), 40),
      nullif(ev->>'blueprint_slug',''),
      nullif(ev->>'package_key',''),
      left(nullif(ev->>'utm_source',''), 120),
      left(nullif(ev->>'utm_medium',''), 120),
      left(nullif(ev->>'utm_campaign',''), 120),
      left(nullif(ev->>'utm_content',''), 120),
      left(nullif(ev->>'utm_term',''), 120),
      left(nullif(ev->>'referrer_host',''), 120),
      case when ev->>'device_type' in ('hp','tablet','desktop')
           then ev->>'device_type' else null end,
      case when (ev->>'viewport_w') ~ '^[0-9]{2,5}$'
           then (ev->>'viewport_w')::int end,
      case when (ev->>'viewport_h') ~ '^[0-9]{2,5}$'
           then (ev->>'viewport_h')::int end,
      coalesce((ev->>'is_test')::boolean, false),
      clean_props
    );
    inserted := inserted + 1;
  end loop;
  return inserted;
end;
$function$;

revoke all on function public.record_ide_bisnis_events(jsonb) from public;
grant execute on function public.record_ide_bisnis_events(jsonb)
  to anon, authenticated;

create or replace function public.ide_bisnis_analytics_summary(
  p_from timestamptz default (now() - interval '7 days'),
  p_to timestamptz default now(),
  p_include_test boolean default false
)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  result jsonb;
begin
  if not public.is_control_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  with ev as (
    select * from public.ide_bisnis_analytics_events
    where created_at >= p_from and created_at < p_to
      and (p_include_test or not is_test)
  )
  select jsonb_build_object(
    'from', p_from,
    'to', p_to,
    'total_events', (select count(*) from ev),
    'sessions', (select count(distinct session_id) from ev),
    'visitors', (select count(distinct visitor_id) from ev),
    'by_event', coalesce((
      select jsonb_agg(jsonb_build_object('event', event_name, 'n', n)
                       order by n desc)
      from (select event_name, count(*) n from ev group by 1) s), '[]'::jsonb),
    'by_campaign', coalesce((
      select jsonb_agg(jsonb_build_object(
               'utm_source', utm_source, 'utm_medium', utm_medium,
               'utm_campaign', utm_campaign, 'sessions', sessions,
               'page_views', page_views, 'orders', orders)
             order by sessions desc)
      from (
        select utm_source, utm_medium, utm_campaign,
               count(distinct session_id) sessions,
               count(*) filter (where event_name = 'page_view') page_views,
               count(*) filter (where event_name = 'order_created') orders
        from ev group by 1, 2, 3
      ) s), '[]'::jsonb),
    'funnel', jsonb_build_object(
      'page_view_sessions', (select count(distinct session_id) from ev where event_name = 'page_view'),
      'card_click_sessions', (select count(distinct session_id) from ev where event_name = 'blueprint_card_click'),
      'preview_sessions', (select count(distinct session_id) from ev where event_name = 'preview_open'),
      'checkout_sessions', (select count(distinct session_id) from ev where event_name = 'checkout_view'),
      'order_sessions', (select count(distinct session_id) from ev where event_name = 'order_created')
    ),
    'top_blueprints', coalesce((
      select jsonb_agg(jsonb_build_object('slug', blueprint_slug, 'n', n)
                       order by n desc)
      from (
        select blueprint_slug, count(*) n from ev
        where event_name = 'blueprint_card_click' and blueprint_slug is not null
        group by 1 order by n desc limit 20
      ) s), '[]'::jsonb),
    'top_searches', coalesce((
      select jsonb_agg(jsonb_build_object('term', term, 'n', n) order by n desc)
      from (
        select props->>'term' term, count(*) n from ev
        where event_name = 'catalog_search' and coalesce(props->>'term','') <> ''
        group by 1 order by n desc limit 20
      ) s), '[]'::jsonb),
    'dwell_by_page_type', coalesce((
      select jsonb_agg(jsonb_build_object(
               'page_type', page_type, 'n', n, 'avg_active_ms', avg_ms,
               'avg_max_scroll_pct', avg_scroll)
             order by n desc)
      from (
        select page_type, count(*) n,
               round(avg((props->>'active_ms')::numeric)) avg_ms,
               round(avg((props->>'max_scroll_pct')::numeric)) avg_scroll
        from ev
        where event_name = 'page_dwell'
          and props->>'active_ms' ~ '^[0-9]+$'
        group by 1
      ) s), '[]'::jsonb),
    'scroll_depth', coalesce((
      select jsonb_agg(jsonb_build_object('depth', depth, 'n', n)
                       order by depth)
      from (
        select (props->>'depth')::int depth, count(*) n from ev
        where event_name = 'scroll_depth' and props->>'depth' ~ '^[0-9]+$'
        group by 1
      ) s), '[]'::jsonb)
  ) into result;
  return result;
end;
$function$;

revoke all on function public.ide_bisnis_analytics_summary(timestamptz, timestamptz, boolean) from public, anon;
grant execute on function public.ide_bisnis_analytics_summary(timestamptz, timestamptz, boolean)
  to authenticated;
