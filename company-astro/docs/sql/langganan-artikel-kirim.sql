-- Catatan kirim email artikel baru — BUTUH IJIN AMIN sebelum jalan produksi.
-- Dedupe pengirim: satu artikel hanya terkirim sekali ke satu email.
-- Satu sumber bersama public.langganan_artikel (langganan-artikel.sql).
create table if not exists public.langganan_kirim (
  id uuid primary key default gen_random_uuid(),
  artikel_slug text not null,
  email text not null,
  sent_at timestamptz not null default now(),
  unique (artikel_slug, email)
);
alter table public.langganan_kirim enable row level security;
-- Tanpa policy publik: hanya service_role (pengirim di server)
-- yang membaca/menulis; daftar email tidak terbuka.
revoke all on public.langganan_kirim from anon, authenticated;
