-- Pengingat stok/harga hardware per produk — SUDAH JALAN di produksi 20 Des 2026 atas ijin Amin.
-- File ini cermin skema produksi.
-- Email + produk, token hash buat berhenti (pola langganan artikel).
create extension if not exists pgcrypto;
create table if not exists public.pengingat_hardware (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 160),
  produk_slug text not null check (length(produk_slug) <= 120),
  produk_nama text not null default '' check (length(produk_nama) <= 160),
  harga_tercatat bigint,
  status text not null default 'aktif' check (status in ('aktif','berhenti','terkirim')),
  token_hash text unique,
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  unique (email, produk_slug)
);
alter table public.pengingat_hardware enable row level security;
drop policy if exists pengingat_insert_publik on public.pengingat_hardware;
create policy pengingat_insert_publik on public.pengingat_hardware
  for insert to anon, authenticated with check (status = 'aktif');
revoke all on public.pengingat_hardware from anon, authenticated;
grant insert on public.pengingat_hardware to anon, authenticated;

create or replace function public.berhenti_pengingat_hardware(p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_token is null or length(p_token) < 16 then return true; end if;
  update public.pengingat_hardware
     set status = 'berhenti', unsubscribed_at = now()
   where token_hash = encode(digest(p_token, 'sha256'), 'hex') and status = 'aktif';
  return true;
end;
$$;
revoke all on function public.berhenti_pengingat_hardware(text) from public;
grant execute on function public.berhenti_pengingat_hardware(text) to anon, authenticated;
-- Pengirim (service_role, sesudah provider email dipilih):
-- bandingkan stok/harga kini vs harga_tercatat, kirim sekali,
-- tandai status='terkirim', sertakan token berhenti.
