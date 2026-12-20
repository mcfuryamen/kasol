-- Pencatatan klik WhatsApp per halaman/tombol — BUTUH IJIN AMIN
-- sebelum jalan produksi. Tanpa data pribadi: hanya path,
-- label tombol, waktu. Publik hanya INSERT (RLS).
create table if not exists public.klik_whatsapp (
  id bigint generated always as identity primary key,
  path text not null check (length(path) <= 200),
  tombol text not null check (length(tombol) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists klik_whatsapp_waktu_idx
  on public.klik_whatsapp (created_at desc);
alter table public.klik_whatsapp enable row level security;
drop policy if exists klik_wa_insert_publik on public.klik_whatsapp;
create policy klik_wa_insert_publik on public.klik_whatsapp
  for insert to anon, authenticated with check (true);
revoke all on public.klik_whatsapp from anon, authenticated;
grant insert on public.klik_whatsapp to anon, authenticated;

-- Ringkasan siap dibaca Control (service_role / dashboard):
create or replace view public.klik_whatsapp_ringkasan as
select path, tombol, count(*) as klik,
       max(created_at) as terakhir,
       count(*) filter (where created_at >= now() - interval '7 days') as klik_7_hari
  from public.klik_whatsapp
 group by path, tombol
 order by klik desc;
revoke all on public.klik_whatsapp_ringkasan from anon, authenticated;
