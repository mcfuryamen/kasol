-- Ringkasan analitik Ide Bisnis untuk Control (kontrak Astro:
-- idebisnis-astro/docs/sql/ide-bisnis-analytics.sql).
-- Tracking Astro menulis ide_bisnis_analytics_events lewat RPC
-- record_ide_bisnis_events; Control membaca HANYA ringkasan ini
-- lewat proxy admin (service_role) — tabel event tidak dibuka.
-- Kontrak: POST /rest/v1/rpc/ide_bisnis_analytics_summary
--   { p_from, p_to, p_include_test:false }
--   -> { total_events, sessions, visitors, by_event[],
--        by_campaign[], funnel{}, top_blueprints[],
--        top_searches[], dwell_by_page_type[], scroll_depth[] }
-- Guard: service_role (proxy Control ter-gate sesi admin) atau
-- sesi admin Control (is_control_admin). Anon ditolak.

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
  -- Proxy admin Control memanggil dengan service_role (sudah
  -- ter-gate sesi admin di server Control); sesi login admin
  -- langsung tetap lewat is_control_admin().
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.is_control_admin() then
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
  to authenticated, service_role;
