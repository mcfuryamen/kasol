-- Populer katalog Ide Bisnis (2026-12-23, perintah pemilik):
-- agregat publik HANYA slug + skor dari tracking nyata,
-- tanpa data pengunjung. Skor 90 hari terakhir, event uji
-- dikecualikan: page_view detail = 1, blueprint_card_click
-- = 3, order_created = 10. Tabel events tetap tertutup;
-- fungsi security definer ini satu-satunya jalur baca anon.
-- Diterapkan ke produksi 2026-12-23 atas perintah pemilik.
-- Kode katalog membaca RPC ini dan chip Populer hanya
-- tampil bila skor > 0 benar-benar terbaca.

create or replace function public.ide_bisnis_popular_blueprints()
returns table (slug text, score bigint)
language sql
stable
security definer
set search_path to ''
as $function$
  select
    blueprint_slug as slug,
    sum(case event_name
      when 'page_view' then 1
      when 'blueprint_card_click' then 3
      when 'order_created' then 10
      else 0
    end)::bigint as score
  from public.ide_bisnis_analytics_events
  where not is_test
    and blueprint_slug is not null
    and created_at >= now() - interval '90 days'
    and event_name in ('page_view', 'blueprint_card_click', 'order_created')
  group by blueprint_slug
  having sum(case event_name
      when 'page_view' then 1
      when 'blueprint_card_click' then 3
      when 'order_created' then 10
      else 0
    end) > 0;
$function$;

revoke all on function public.ide_bisnis_popular_blueprints() from public;
grant execute on function public.ide_bisnis_popular_blueprints()
  to anon, authenticated;
