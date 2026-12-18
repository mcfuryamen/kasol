-- USULAN Company untuk Control — BELUM dijalankan, jangan jalankan
-- tanpa perintah Amin + kesepakatan Control.
-- Prasyarat: control/docs/job-applications-schema.sql (job_applications
-- + bucket cv-pelamar) dan tabel job_openings sudah ada di produksi.
--
-- 1) Lowongan tayang terbaca publik terbatas (tanpa membuka tabel).
create or replace function public.lowongan_publik()
returns table (
  id uuid, title text, department text, location text,
  employment_type text, description text, requirements text,
  quota integer, opens_at timestamptz, closes_at timestamptz
)
language sql security definer set search_path = public stable as $$
  select id, title, ''::text, location, employment_type, description,
         requirements, quota, opens_at, closes_at
  from public.job_openings
  where status = 'tayang'
    and (opens_at is null or opens_at <= now())
    and (closes_at is null or closes_at >= now())
  order by created_at desc;
$$;
revoke all on function public.lowongan_publik() from public;
grant execute on function public.lowongan_publik() to anon, authenticated;

-- 2) Kode lamaran hasil generate sistem — satu-satunya kunci cek
--    lamaran publik (keputusan Amin 18 Des 2026). Cari nama/nomor WA
--    publik TIDAK ada: fungsi lama kode+WA dan daftar-per-profil
--    dicabut/dihapus di bawah supaya tidak bisa dipakai lagi.
alter table public.job_applications
  add column if not exists kode_lacak uuid default gen_random_uuid();
alter table public.job_applications
  alter column kode_lacak set default gen_random_uuid();
update public.job_applications
  set kode_lacak = gen_random_uuid() where kode_lacak is null;
alter table public.job_applications
  alter column kode_lacak set not null;
create unique index if not exists job_applications_kode_lacak_uidx
  on public.job_applications (kode_lacak);

drop function if exists public.cek_status_lamaran(uuid, text);
drop function if exists public.daftar_lamaran_profil(text);

create or replace function public.cek_lamaran_kode(p_kode_lacak uuid)
returns table (status text, posisi text, created_at timestamptz)
language sql security definer set search_path = public stable as $$
  select status, posisi, created_at
  from public.job_applications
  where kode_lacak = p_kode_lacak
  limit 1;
$$;
revoke all on function public.cek_lamaran_kode(uuid) from public;
grant execute on function public.cek_lamaran_kode(uuid) to anon, authenticated;

-- 3) Profil pelamar: lamaran terikat Akun Kasol bila login saat kirim.
alter table public.job_applications
  add column if not exists global_identity_id uuid;
create index if not exists job_applications_gid_idx
  on public.job_applications (global_identity_id);

-- Kunci insert profil: anon hanya boleh gid null, login hanya boleh
-- gid miliknya sendiri (auth.uid). Kolom admin/jadwal/pegawai juga
-- tidak bisa ditentukan pengirim. Ini menggantikan policy insert
-- longgar di control/docs/job-applications-schema.sql.
alter table public.job_applications enable row level security;
drop policy if exists job_applications_anon_insert on public.job_applications;
create policy job_applications_anon_insert
  on public.job_applications
  for insert
  to anon, authenticated
  with check (
    status = 'baru'
    and catatan_admin = ''
    and interview_at is null
    and interview_location = ''
    and employee_id is null
    and cv_path not like '%..%'
    and cv_path not like '/%'
    and (global_identity_id is null or global_identity_id = auth.uid())
  );
revoke all on public.job_applications from anon, authenticated;
grant insert on public.job_applications to anon, authenticated;

-- Semua lamaran profil login (hanya milik auth.uid).
create or replace function public.lamaran_saya()
returns table (status text, posisi text, created_at timestamptz, kode_lacak uuid)
language sql security definer set search_path = public stable as $$
  select status, posisi, created_at, kode_lacak
  from public.job_applications
  where global_identity_id = auth.uid()
  order by created_at desc;
$$;
revoke all on function public.lamaran_saya() from public, anon;
grant execute on function public.lamaran_saya() to authenticated;

-- 4) Kode lamaran SINGKAT 8 karakter (keputusan Amin 18 Des 2026:
--    UUID kepanjangan untuk disimpan pelamar). Abjad tanpa huruf
--    ambigu 0/O/1/I/L: 31^8 ≈ 8,5e11 kombinasi. Unik dikunci indeks,
--    baris lama di-backfill, kode UUID lama tetap bisa dipakai cek.
create or replace function public.buat_kode_singkat()
returns text
language plpgsql volatile set search_path = public as $$
declare
  abjad constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  kode text;
  i integer;
begin
  loop
    kode := '';
    for i in 1..8 loop
      kode := kode || substr(abjad, 1 + floor(random() * 31)::integer, 1);
    end loop;
    exit when not exists (
      select 1 from public.job_applications where kode_singkat = kode);
  end loop;
  return kode;
end;
$$;
revoke all on function public.buat_kode_singkat() from public, anon, authenticated;

alter table public.job_applications
  add column if not exists kode_singkat text;
alter table public.job_applications
  alter column kode_singkat set default public.buat_kode_singkat();
update public.job_applications
  set kode_singkat = public.buat_kode_singkat() where kode_singkat is null;
alter table public.job_applications
  alter column kode_singkat set not null;
alter table public.job_applications
  drop constraint if exists job_applications_kode_singkat_format;
alter table public.job_applications
  add constraint job_applications_kode_singkat_format
  check (kode_singkat ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$');
create unique index if not exists job_applications_kode_singkat_uidx
  on public.job_applications (kode_singkat);

create or replace function public.cek_lamaran_kode_singkat(p_kode_singkat text)
returns table (status text, posisi text, created_at timestamptz)
language sql security definer set search_path = public stable as $$
  select status, posisi, created_at
  from public.job_applications
  where kode_singkat = upper(regexp_replace(coalesce(p_kode_singkat, ''), '[^A-Za-z0-9]', '', 'g'))
  limit 1;
$$;
revoke all on function public.cek_lamaran_kode_singkat(text) from public;
grant execute on function public.cek_lamaran_kode_singkat(text) to anon, authenticated;

-- lamaran_saya ikut mengembalikan kode singkat pemilik profil.
drop function if exists public.lamaran_saya();
create or replace function public.lamaran_saya()
returns table (status text, posisi text, created_at timestamptz, kode_lacak uuid, kode_singkat text)
language sql security definer set search_path = public stable as $$
  select status, posisi, created_at, kode_lacak, kode_singkat
  from public.job_applications
  where global_identity_id = auth.uid()
  order by created_at desc;
$$;
revoke all on function public.lamaran_saya() from public, anon;
grant execute on function public.lamaran_saya() to authenticated;
