-- Kontak & markas Company dari Pengaturan Control.
--
-- Kontrak satu sumber publik:
--   public.settings key='company_contact'
--   value={
--     email, whatsapp, phone_display,
--     addresses:{
--       legal:{label, street, city, maps_query},
--       operational:{label, street, city, maps_query}
--     }
--   }
-- Company membaca key ini; alamat menjadi sumber peta bila maps_query
-- kosong. biz_info tetap tertutup karena memuat pengaturan internal.
-- Seed hanya bila key belum ada, mengambil email/WA lama dari biz_info
-- dan alamat legal/operasional lama dari site_content.site.

insert into public.settings (key, value)
select
  'company_contact',
  jsonb_build_object(
    'email', coalesce(biz.value->>'bizEmail', ''),
    'whatsapp', case
      when regexp_replace(coalesce(site.value->>'whatsapp', biz.value->>'bizWa', ''), '\D', '', 'g') like '0%'
        then '62' || substr(regexp_replace(coalesce(site.value->>'whatsapp', biz.value->>'bizWa', ''), '\D', '', 'g'), 2)
      else regexp_replace(coalesce(site.value->>'whatsapp', biz.value->>'bizWa', ''), '\D', '', 'g')
    end,
    'phone_display', coalesce(site.value->>'phoneDisplay', ''),
    'addresses', jsonb_build_object(
      'legal', jsonb_build_object(
        'label', coalesce(site.value#>>'{address,legal,label}', 'Markas Legal'),
        'street', coalesce(site.value#>>'{address,legal,street}', ''),
        'city', coalesce(site.value#>>'{address,legal,city}', ''),
        'maps_query', coalesce(site.value#>>'{address,legal,maps_query}', '')
      ),
      'operational', jsonb_build_object(
        'label', coalesce(site.value#>>'{address,operational,label}', 'Markas Operasional'),
        'street', coalesce(site.value#>>'{address,operational,street}', ''),
        'city', coalesce(site.value#>>'{address,operational,city}', ''),
        'maps_query', coalesce(site.value#>>'{address,operational,maps_query}', '')
      )
    )
  )
from (select value from public.settings where key = 'biz_info') biz
cross join (select value from public.site_content where key = 'site') site
on conflict (key) do nothing;

drop policy if exists "settings company_contact read" on public.settings;
create policy "settings company_contact read"
  on public.settings
  for select
  to anon, authenticated
  using (key = 'company_contact');
