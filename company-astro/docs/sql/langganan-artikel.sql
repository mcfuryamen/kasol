-- Langganan artikel Company — SUDAH JALAN di produksi 20 Des 2026 atas ijin Amin.
-- Satu sumber: tabel public.langganan_artikel. File ini cermin skema produksi.
-- Publik hanya bisa INSERT (RLS), daftar email tidak terbuka ke publik.
create table if not exists public.langganan_artikel (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 160),
  sumber text not null default 'artikel',
  bahasa text not null default 'id' check (bahasa in ('id','en')),
  status text not null default 'aktif' check (status in ('aktif','berhenti')),
  created_at timestamptz not null default now()
);
alter table public.langganan_artikel enable row level security;
drop policy if exists langganan_insert_publik on public.langganan_artikel;
create policy langganan_insert_publik on public.langganan_artikel
  for insert to anon, authenticated with check (status = 'aktif');
-- Tanpa policy select/update/delete: anon tidak bisa membaca daftar email.
revoke all on public.langganan_artikel from anon, authenticated;
grant insert on public.langganan_artikel to anon, authenticated;

-- Tahap 6 berhenti langganan (20 Des 2026) — sudah jalan di produksi.
-- Token mentah hanya hidup di tautan email; database menyimpan
-- hash SHA-256-nya saja. Pengirim (service_role) membuat token
-- lewat langganan_buat_token; publik berhenti lewat RPC
-- berhenti_langganan_artikel tanpa bisa membaca daftar email.
create extension if not exists pgcrypto;
alter table public.langganan_artikel
  add column if not exists token_hash text unique,
  add column if not exists unsubscribed_at timestamptz;

-- Dipanggil pengirim email (service_role saja): simpan hash token
-- baru untuk satu email aktif, token lama langsung tidak berlaku.
create or replace function public.langganan_buat_token(p_email text, p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  update public.langganan_artikel
     set token_hash = encode(digest(p_token, 'sha256'), 'hex')
   where email = lower(trim(p_email)) and status = 'aktif';
  return found;
end;
$$;
revoke all on function public.langganan_buat_token(text, text) from public, anon, authenticated;
grant execute on function public.langganan_buat_token(text, text) to service_role;

-- Publik: berhenti dengan token dari email. Selalu mengembalikan
-- true supaya pemanggil tidak bisa menebak token/email valid.
create or replace function public.berhenti_langganan_artikel(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_token is null or length(p_token) < 16 then
    return true;
  end if;
  update public.langganan_artikel
     set status = 'berhenti', unsubscribed_at = now()
   where token_hash = encode(digest(p_token, 'sha256'), 'hex')
     and status = 'aktif';
  return true;
end;
$$;
revoke all on function public.berhenti_langganan_artikel(text) from public;
grant execute on function public.berhenti_langganan_artikel(text) to anon, authenticated;
