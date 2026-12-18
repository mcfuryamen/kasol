-- Modul Pegawai Control: absensi, cuti & izin, gaji, dokumen, kinerja.
-- BELUM dijalankan ke produksi — menunggu perintah Amin.
-- Semua data dinamis dari Supabase; tidak ada data contoh.
-- RLS aktif tanpa policy publik: hanya service role (proxy admin Control).

create table if not exists public.employee_attendance (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  tanggal date not null,
  status text not null check (status in ('hadir','izin','sakit','cuti','alpa')),
  jam_masuk time,
  jam_pulang time,
  catatan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, tanggal)
);

create table if not exists public.employee_leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  jenis text not null check (jenis in ('cuti','izin','sakit')),
  mulai date not null,
  selesai date not null,
  alasan text not null default '',
  status text not null default 'diajukan' check (status in ('diajukan','disetujui','ditolak')),
  catatan_admin text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (selesai >= mulai)
);

create table if not exists public.employee_salary_components (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  nama text not null,
  jenis text not null check (jenis in ('pokok','tunjangan','potongan')),
  jumlah numeric not null default 0 check (jumlah >= 0),
  aktif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.employee_payroll_slips (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  periode text not null check (periode ~ '^[0-9]{4}-[0-9]{2}$'),
  komponen jsonb not null default '[]'::jsonb,
  total_pokok numeric not null default 0,
  total_tunjangan numeric not null default 0,
  total_potongan numeric not null default 0,
  total_bersih numeric not null default 0,
  catatan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, periode)
);

create table if not exists public.employee_documents (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  judul text not null,
  jenis text not null default '',
  url text not null,
  catatan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.employee_performance_notes (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  tanggal date not null default current_date,
  judul text not null,
  isi text not null default '',
  skor integer check (skor is null or (skor >= 1 and skor <= 5)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.employee_attendance enable row level security;
alter table public.employee_leave_requests enable row level security;
alter table public.employee_salary_components enable row level security;
alter table public.employee_payroll_slips enable row level security;
alter table public.employee_documents enable row level security;
alter table public.employee_performance_notes enable row level security;
