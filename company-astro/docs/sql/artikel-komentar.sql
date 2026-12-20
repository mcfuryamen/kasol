-- Komentar artikel Company (footer detail artikel) — moderasi dulu.
-- Jalankan sekali di Supabase SQL editor (keputusan pemilik; belum
-- dijalankan dari repo ini). Sesudah tabel ada, footer komentar di
-- /artikel/<slug> langsung hidup tanpa rebuild: baca komentar
-- `disetujui`, kiriman pengunjung masuk `pending`.
-- Moderasi (setujui/tolak) menyusul di Control menu Konten Web;
-- sementara lewat Table Editor: ubah status pending -> disetujui.

create table if not exists public.artikel_komentar (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,120}$'),
  nama text not null check (char_length(btrim(nama)) between 2 and 60),
  -- Opsional; tidak ditampilkan publik, hanya untuk moderasi.
  website text check (website is null or char_length(btrim(website)) between 4 and 200),
  komentar text not null check (char_length(btrim(komentar)) between 3 and 1000),
  status text not null default 'pending'
    check (status in ('pending', 'disetujui', 'ditolak')),
  created_at timestamptz not null default now()
);

create index if not exists artikel_komentar_slug_status_idx
  on public.artikel_komentar (slug, status, created_at desc);

alter table public.artikel_komentar enable row level security;

-- Publik hanya membaca yang sudah disetujui.
drop policy if exists artikel_komentar_baca_disetujui on public.artikel_komentar;
create policy artikel_komentar_baca_disetujui
  on public.artikel_komentar
  for select to anon, authenticated
  using (status = 'disetujui');

-- Publik hanya bisa mengirim ke antrean moderasi (tidak bisa
-- menyetujui komentarnya sendiri, tidak bisa mengubah/menghapus).
drop policy if exists artikel_komentar_kirim_pending on public.artikel_komentar;
create policy artikel_komentar_kirim_pending
  on public.artikel_komentar
  for insert to anon, authenticated
  with check (status = 'pending');

-- Moderasi (antrean 22): antrean pending siap Control + tandai spam.
-- FILE SAJA — jangan jalankan produksi tanpa ijin Amin.
create or replace view public.artikel_komentar_antrean as
  select id, slug, nama, website, komentar, status, created_at
  from public.artikel_komentar
  where status = 'pending'
  order by created_at asc;
-- Setujui/tolak dari Control (service_role):
--   update public.artikel_komentar set status='disetujui' where id=$1;
--   update public.artikel_komentar set status='ditolak'  where id=$1;
