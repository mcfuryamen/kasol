-- Request produk/layanan/aplikasi dari katalog mitra.
-- Target: Supabase mcfury hhywrvedlwljawgxzpkq (Control/Akun Kasol).
-- Publik (anon/authenticated) hanya boleh INSERT request baru.
-- SELECT hanya admin Control: service_role (proxy admin) atau sesi
-- authenticated yang terbukti owner/admin aktif. Publik tidak bisa
-- membaca, mengubah, atau menghapus request siapa pun.

create table if not exists public.product_requests (
  id uuid primary key default gen_random_uuid(),
  jenis text not null
    check (jenis in ('produk', 'layanan', 'aplikasi')),
  nama_kebutuhan text not null check (
    btrim(nama_kebutuhan) <> '' and length(nama_kebutuhan) <= 200
  ),
  cerita text not null check (
    btrim(cerita) <> '' and length(cerita) <= 4000
  ),
  nama text not null check (
    btrim(nama) <> '' and length(nama) <= 160
  ),
  whatsapp text not null check (
    length(whatsapp) between 8 and 20
    and whatsapp ~ '^\+?[0-9][0-9 -]{6,18}[0-9]$'
  ),
  anggaran text check (anggaran is null or length(anggaran) <= 80),
  kode_referral text check (
    kode_referral is null or (
      length(kode_referral) <= 64
      and kode_referral ~ '^[A-Za-z0-9][A-Za-z0-9._-]*$'
    )
  ),
  status text not null default 'baru'
    check (status in ('baru','ditinjau','dihubungi','selesai','ditolak','spam')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tabel live mungkin sudah dibuat lebih dulu dengan kolom inti yang sama;
-- lengkapi hanya bagian yang belum ada, tanpa mengganti data/kolom lama.
alter table public.product_requests
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.product_requests'::regclass
      and conname = 'product_requests_nama_kebutuhan_check'
  ) then
    alter table public.product_requests
      add constraint product_requests_nama_kebutuhan_check
      check (btrim(nama_kebutuhan) <> '' and length(nama_kebutuhan) <= 200);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.product_requests'::regclass
      and conname = 'product_requests_cerita_check'
  ) then
    alter table public.product_requests
      add constraint product_requests_cerita_check
      check (btrim(cerita) <> '' and length(cerita) <= 4000);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.product_requests'::regclass
      and conname = 'product_requests_nama_check'
  ) then
    alter table public.product_requests
      add constraint product_requests_nama_check
      check (btrim(nama) <> '' and length(nama) <= 160);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.product_requests'::regclass
      and conname = 'product_requests_whatsapp_check'
  ) then
    alter table public.product_requests
      add constraint product_requests_whatsapp_check
      check (
        length(whatsapp) between 8 and 20
        and whatsapp ~ '^\+?[0-9][0-9 -]{6,18}[0-9]$'
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.product_requests'::regclass
      and conname = 'product_requests_anggaran_check'
  ) then
    alter table public.product_requests
      add constraint product_requests_anggaran_check
      check (anggaran is null or length(anggaran) <= 80);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.product_requests'::regclass
      and conname = 'product_requests_kode_referral_check'
  ) then
    alter table public.product_requests
      add constraint product_requests_kode_referral_check
      check (
        kode_referral is null or (
          length(kode_referral) <= 64
          and kode_referral ~ '^[A-Za-z0-9][A-Za-z0-9._-]*$'
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.product_requests'::regclass
      and conname = 'product_requests_status_check'
  ) then
    alter table public.product_requests
      add constraint product_requests_status_check
      check (status in ('baru','ditinjau','dihubungi','selesai','ditolak','spam'));
  end if;
end;
$$;

create index if not exists product_requests_status_created_idx
  on public.product_requests (status, created_at desc);
create index if not exists product_requests_whatsapp_idx
  on public.product_requests (whatsapp, created_at desc);

drop trigger if exists product_requests_touch on public.product_requests;
create trigger product_requests_touch
  before update on public.product_requests
  for each row execute function public.control_touch_updated_at();

-- Admin Control untuk RLS. app_metadata hanya bisa diubah server;
-- jalur pegawai memakai gid sesi yang terverifikasi, bukan user_metadata.
create or replace function public.is_control_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(auth.jwt() -> 'app_metadata' ->> 'control_role', '')
      in ('owner', 'admin')
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
      in ('owner', 'admin')
    or exists (
      select 1
      from public.employees e
      where e.global_identity_id = public.current_global_identity_id()
        and e.role in ('owner', 'admin')
        and e.status = 'aktif'
    )
$$;

revoke all on function public.is_control_admin() from public, anon;
grant execute on function public.is_control_admin()
  to authenticated, service_role;

alter table public.product_requests enable row level security;

-- Default ACL Supabase memberi hak luas ke anon/authenticated pada tabel
-- baru, jadi cabut dulu lalu beri hak minimum secara eksplisit.
revoke all on table public.product_requests
  from public, anon, authenticated;

-- Publik hanya bisa mengisi kolom form. id/status/waktu tidak bisa
-- ditentukan pengirim; status selalu mulai dari default 'baru'.
grant insert (
  jenis,
  nama_kebutuhan,
  cerita,
  nama,
  whatsapp,
  anggaran,
  kode_referral
) on table public.product_requests to anon, authenticated;

-- Grant SELECT authenticated hanya membuka jalur RLS; policy di bawah
-- membatasi barisnya khusus admin, user biasa mendapat 0 baris.
grant select on table public.product_requests to authenticated;

-- Proxy Control admin memakai service_role server-side.
grant select, insert, update, delete
  on table public.product_requests to service_role;

drop policy if exists product_requests_insert
  on public.product_requests;
drop policy if exists product_requests_public_insert
  on public.product_requests;
create policy product_requests_public_insert
  on public.product_requests
  for insert
  to anon, authenticated
  with check (status = 'baru');

drop policy if exists product_requests_admin_select
  on public.product_requests;
create policy product_requests_admin_select
  on public.product_requests
  for select
  to authenticated
  using (public.is_control_admin());

-- service_role memang bypass RLS; policy ini membuat maksud akses admin
-- eksplisit dan tetap benar bila bypass suatu saat dimatikan.
drop policy if exists product_requests_service_role_select
  on public.product_requests;
create policy product_requests_service_role_select
  on public.product_requests
  for select
  to service_role
  using (true);

comment on table public.product_requests is
  'Request produk/layanan/aplikasi publik: anon/authenticated hanya INSERT request baru; SELECT hanya admin Control (service_role atau owner/admin aktif).';
comment on function public.is_control_admin() is
  'True untuk app_metadata control_role/role owner-admin atau pegawai owner/admin aktif milik sesi login.';
