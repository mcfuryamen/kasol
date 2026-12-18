-- Penerimaan CV pelamar — RANCANGAN, BELUM dijalankan ke produksi.
-- Jalankan hanya atas perintah eksplisit Amin di Supabase
-- hhywrvedlwljawgxzpkq (proyek yang sama dengan site_content/Control).
--
-- Kontrak Company (form kirim CV di www.kasirsolo.com):
--   1. Unggah berkas CV ke bucket privat `cv-pelamar`, path:
--      <yyyy>/<mm>/<uuid>-<nama-berkas-aman>.pdf  (pdf/doc/docx, maks 5 MB)
--      Unggah lewat endpoint/Edge server Company (service role) atau
--      policy anon-insert terbatas di bawah; JANGAN bucket publik.
--   2. Insert satu baris public.job_applications dengan field persis:
--      nama, wa, email, posisi, pesan, cv_path (= path di bucket),
--      job_opening_id (= id lowongan yang dilamar, wajib dari halaman
--      lowongan; posisi diisi judul/posisi lowongan itu),
--      status dibiarkan default 'baru', catatan_admin dibiarkan kosong.
--   3. Pelamar tidak bisa membaca/mengubah lamaran siapa pun (RLS).
-- Control membaca/mengubah lewat endpoint admin /api/job-applications
-- (service role server-side) + signed URL unduh CV berumur pendek.

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  nama text not null check (char_length(trim(nama)) between 2 and 120),
  wa text not null check (char_length(trim(wa)) between 8 and 20),
  email text not null default '' check (char_length(email) <= 160),
  posisi text not null check (char_length(trim(posisi)) between 2 and 120),
  pesan text not null default '' check (char_length(pesan) <= 4000),
  cv_path text not null check (char_length(cv_path) between 4 and 400),
  job_opening_id uuid references public.job_openings(id) on delete set null,
  interview_at timestamptz,
  interview_location text not null default '',
  employee_id uuid references public.employees(id) on delete set null,
  status text not null default 'baru'
    check (status in ('baru','dilihat','wawancara','diterima','ditolak')),
  catatan_admin text not null default '' check (char_length(catatan_admin) <= 4000)
);

create index if not exists job_applications_status_created_idx
  on public.job_applications (status, created_at desc);
create index if not exists job_applications_posisi_idx
  on public.job_applications (posisi);

alter table public.job_applications enable row level security;

-- RLS ketat: tidak ada policy select/update/delete untuk anon/authenticated.
-- Satu-satunya jalan publik adalah INSERT terbatas (form Company), dan
-- status/catatan tidak bisa ditentukan pengirim.
drop policy if exists job_applications_anon_insert on public.job_applications;
create policy job_applications_anon_insert
  on public.job_applications
  for insert
  to anon, authenticated
  with check (
    status = 'baru'
    and catatan_admin = ''
    and cv_path not like '%..%'
    and cv_path not like '/%'
  );

revoke all on public.job_applications from anon, authenticated;
grant insert on public.job_applications to anon, authenticated;

-- Bucket privat CV. public=false; tidak ada policy baca publik.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cv-pelamar', 'cv-pelamar', false, 5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Unggah publik terbatas: hanya INSERT objek baru ke bucket ini,
-- tidak bisa membaca/menimpa/menghapus. Baca hanya service role
-- (signed URL dari endpoint admin Control).
drop policy if exists cv_pelamar_anon_insert on storage.objects;
create policy cv_pelamar_anon_insert
  on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'cv-pelamar'
    and name not like '%..%'
    and name not like '/%'
  );

-- updated_at otomatis saat admin mengubah status/catatan.
create or replace function public.job_applications_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists job_applications_touch on public.job_applications;
create trigger job_applications_touch
  before update on public.job_applications
  for each row execute function public.job_applications_touch_updated_at();

-- ── Lowongan (job_openings sudah ada dari control-lengkap) ──────────
-- Kolom pelengkap end-to-end; aman dijalankan ulang.
alter table public.job_openings
  add column if not exists posisi text not null default '',
  add column if not exists departemen text not null default '',
  add column if not exists gaji_label text not null default '',
  add column if not exists slug text;
create unique index if not exists job_openings_slug_idx
  on public.job_openings (slug) where slug is not null and slug <> '';

-- Company membaca lowongan tayang langsung dari Supabase (anon):
-- hanya status='tayang' dan belum lewat closes_at. Draf/ditutup
-- tidak pernah bocor ke publik.
alter table public.job_openings enable row level security;
drop policy if exists job_openings_public_read on public.job_openings;
create policy job_openings_public_read
  on public.job_openings
  for select
  to anon, authenticated
  using (status = 'tayang' and (closes_at is null or closes_at > now()));
grant select on public.job_openings to anon, authenticated;

-- Kontrak Company lengkap:
--   GET  /rest/v1/job_openings?select=id,slug,title,posisi,departemen,
--        description,requirements,location,employment_type,gaji_label,
--        quota,opens_at,closes_at&order=created_at.desc
--        (RLS menyaring tayang+belum tutup; tampilkan apa adanya,
--         gaji_label kosong = gaji tidak ditampilkan, jangan karang)
--   POST unggah CV ke bucket privat cv-pelamar (policy insert di atas),
--        lalu insert job_applications {nama,wa,email,posisi,pesan,
--        cv_path,job_opening_id}. Status/catatan/interview/employee
--        tidak bisa diisi pengirim (policy + default).
--   Seleksi, jadwal wawancara, diterima→pegawai hanya dari Control
--   (endpoint admin /api/job-applications, service role).
