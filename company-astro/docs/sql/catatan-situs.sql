-- Catatan situs tanpa data pribadi (antrean 18/19/30).
-- FILE SAJA — jangan jalankan produksi tanpa ijin Amin.
-- Pencarian kosong (bahan artikel), link rusak 404, error JS.
-- Agregasi per nilai+path, tanpa IP/identitas/stack.

create table if not exists public.pencarian_kosong (
  kata text primary key,
  jumlah bigint not null default 1,
  terakhir timestamptz not null default now()
);
create table if not exists public.link_rusak (
  path text not null,
  referrer_path text not null default '',
  jumlah bigint not null default 1,
  terakhir timestamptz not null default now(),
  primary key (path, referrer_path)
);
create table if not exists public.error_js (
  pesan text not null,
  path text not null default '',
  jumlah bigint not null default 1,
  terakhir timestamptz not null default now(),
  primary key (pesan, path)
);

alter table public.pencarian_kosong enable row level security;
alter table public.link_rusak enable row level security;
alter table public.error_js enable row level security;
-- Tanpa policy publik: tulis hanya lewat RPC security definer,
-- baca hanya service_role (Control).

create or replace function public.catat_pencarian_kosong(p_nilai text, p_path text default '')
returns void language sql security definer set search_path = public as $$
  insert into public.pencarian_kosong (kata) values (left(lower(trim(p_nilai)), 120))
  on conflict (kata) do update set jumlah = pencarian_kosong.jumlah + 1, terakhir = now();
$$;
create or replace function public.catat_link_rusak(p_nilai text, p_path text default '')
returns void language sql security definer set search_path = public as $$
  insert into public.link_rusak (path, referrer_path)
  values (left(p_nilai, 200), left(coalesce(p_path, ''), 200))
  on conflict (path, referrer_path)
  do update set jumlah = link_rusak.jumlah + 1, terakhir = now();
$$;
create or replace function public.catat_error_js(p_nilai text, p_path text default '')
returns void language sql security definer set search_path = public as $$
  insert into public.error_js (pesan, path)
  values (left(p_nilai, 200), left(coalesce(p_path, ''), 200))
  on conflict (pesan, path)
  do update set jumlah = error_js.jumlah + 1, terakhir = now();
$$;

revoke all on function public.catat_pencarian_kosong(text, text) from public;
revoke all on function public.catat_link_rusak(text, text) from public;
revoke all on function public.catat_error_js(text, text) from public;
grant execute on function public.catat_pencarian_kosong(text, text) to anon, authenticated;
grant execute on function public.catat_link_rusak(text, text) to anon, authenticated;
grant execute on function public.catat_error_js(text, text) to anon, authenticated;

-- Ringkasan siap Control:
create or replace view public.catatan_situs_ringkasan as
  select 'pencarian-kosong' as jenis, kata as nilai, '' as path, jumlah, terakhir
    from public.pencarian_kosong
  union all
  select 'link-rusak', path, referrer_path, jumlah, terakhir from public.link_rusak
  union all
  select 'error-js', pesan, path, jumlah, terakhir from public.error_js;
