-- Tabel pelengkap Control — perintah nobi 2026-12-12.
-- Target: Supabase mcfury hhywrvedlwljawgxzpkq (Control/Akun Kasol).
-- Menambah tabel yang belum ada agar desain Control live lengkap:
-- pegawai/lowongan/kandidat, kontak masuk, stok & garansi hardware,
-- jadwal/kuota/pemesanan jasa, transaksi keuangan terpadu, notifikasi
-- admin, status sinkronisasi, bantuan/FAQ.
-- Semua tabel mulai KOSONG (tidak ada data contoh). RLS aktif tanpa policy
-- publik; hanya service_role (proxy Control admin-gated) yang berhak.
-- Tidak menghapus/mengubah tabel atau data lama.

create or replace function public.control_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── Pegawai, lowongan, kandidat ─────────────────────────────────────
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  global_identity_id text references public.global_identities(id) on delete set null,
  name text not null check (btrim(name) <> ''),
  wa text,
  email text,
  role text not null default 'operator'
    check (role in ('owner','admin','operator','support','sales','finance')),
  -- Izin menu Control per pegawai, mis. {"katalog":true,"laporan":false}.
  permissions jsonb not null default '{}'::jsonb,
  status text not null default 'percobaan'
    check (status in ('percobaan','aktif','nonaktif','berhenti')),
  joined_at date,
  probation_ends_at date,
  note text not null default ''
);
create index if not exists employees_status_role_idx on public.employees (status, role);
create index if not exists employees_gid_idx on public.employees (global_identity_id)
  where global_identity_id is not null;

create table if not exists public.job_openings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null check (btrim(title) <> ''),
  role text not null default 'operator'
    check (role in ('owner','admin','operator','support','sales','finance')),
  description text not null default '',
  requirements text not null default '',
  location text not null default '',
  employment_type text not null default 'penuh_waktu'
    check (employment_type in ('penuh_waktu','paruh_waktu','kontrak','magang')),
  quota integer not null default 1 check (quota > 0),
  status text not null default 'draf' check (status in ('draf','tayang','ditutup')),
  opens_at timestamptz,
  closes_at timestamptz,
  check (closes_at is null or opens_at is null or closes_at > opens_at)
);
create index if not exists job_openings_status_idx on public.job_openings (status, created_at desc);

create table if not exists public.job_candidates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  opening_id uuid references public.job_openings(id) on delete set null,
  name text not null check (btrim(name) <> ''),
  wa text,
  email text,
  cv_url text,
  cover_note text not null default '',
  status text not null default 'baru'
    check (status in ('baru','screening','wawancara','diterima','ditolak')),
  -- Terisi saat kandidat diterima dan dibuatkan baris pegawai.
  employee_id uuid references public.employees(id) on delete set null,
  note text not null default ''
);
create index if not exists job_candidates_status_idx on public.job_candidates (status, created_at desc);
create index if not exists job_candidates_opening_idx on public.job_candidates (opening_id);

-- ── Kontak masuk ────────────────────────────────────────────────────
create table if not exists public.contact_inbox_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source text not null default 'website'
    check (source in ('website','whatsapp','email','lainnya')),
  name text not null default '',
  contact text not null default '',
  subject text not null default '',
  message text not null check (btrim(message) <> ''),
  status text not null default 'baru'
    check (status in ('baru','dibaca','dibalas','selesai','spam')),
  assigned_employee_id uuid references public.employees(id) on delete set null,
  replied_at timestamptz,
  reply_note text not null default '',
  external_ref text
);
create unique index if not exists contact_inbox_external_ref_uidx
  on public.contact_inbox_messages (source, external_ref) where external_ref is not null;
create index if not exists contact_inbox_status_idx
  on public.contact_inbox_messages (status, created_at desc);

-- ── Hardware: stok, unit, garansi ───────────────────────────────────
create table if not exists public.hardware_stock (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Kunci produk hardware di site_content.hardware bila ada.
  product_key text,
  name text not null check (btrim(name) <> ''),
  sku text unique,
  stock_on_hand integer not null default 0 check (stock_on_hand >= 0),
  stock_reserved integer not null default 0 check (stock_reserved >= 0),
  reorder_level integer not null default 0 check (reorder_level >= 0),
  location text not null default '',
  note text not null default '',
  check (stock_reserved <= stock_on_hand)
);
create index if not exists hardware_stock_product_idx on public.hardware_stock (product_key);

create table if not exists public.hardware_units (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  stock_id uuid references public.hardware_stock(id) on delete set null,
  serial_number text not null unique check (btrim(serial_number) <> ''),
  status text not null default 'tersedia'
    check (status in ('tersedia','terjual','servis','retur','rusak')),
  sold_at timestamptz,
  buyer_name text not null default '',
  buyer_wa text,
  warranty_starts_at date,
  warranty_ends_at date,
  note text not null default '',
  check (warranty_ends_at is null or warranty_starts_at is null
         or warranty_ends_at >= warranty_starts_at)
);
create index if not exists hardware_units_status_idx on public.hardware_units (status);
create index if not exists hardware_units_warranty_idx on public.hardware_units (warranty_ends_at)
  where warranty_ends_at is not null;

-- ── Jasa: jadwal/kuota dan pemesanan ────────────────────────────────
create table if not exists public.service_schedules (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Kunci jasa di site_content.services bila ada.
  service_key text,
  name text not null check (btrim(name) <> ''),
  schedule_date date not null,
  starts_at time,
  ends_at time,
  quota integer not null default 1 check (quota > 0),
  booked_count integer not null default 0 check (booked_count >= 0),
  assigned_employee_id uuid references public.employees(id) on delete set null,
  location text not null default '',
  status text not null default 'terbuka' check (status in ('terbuka','penuh','ditutup','selesai')),
  check (booked_count <= quota),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index if not exists service_schedules_date_idx
  on public.service_schedules (schedule_date, status);

create table if not exists public.service_bookings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  schedule_id uuid references public.service_schedules(id) on delete set null,
  service_key text,
  customer_name text not null default '',
  customer_wa text,
  global_identity_id text references public.global_identities(id) on delete set null,
  scheduled_at timestamptz,
  status text not null default 'menunggu'
    check (status in ('menunggu','terkonfirmasi','selesai','batal')),
  assigned_employee_id uuid references public.employees(id) on delete set null,
  amount bigint check (amount is null or amount >= 0),
  note text not null default ''
);
create index if not exists service_bookings_status_idx
  on public.service_bookings (status, scheduled_at);
create index if not exists service_bookings_schedule_idx on public.service_bookings (schedule_id);

-- ── Keuangan terpadu ────────────────────────────────────────────────
-- Satu ledger untuk laporan: lisensi aplikasi, Ide Bisnis, hardware,
-- jasa, mitra, dan lain-lain dicatat sebagai baris transaksi.
create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  kind text not null check (kind in ('pemasukan','pengeluaran')),
  category text not null default '',
  source text not null default 'lainnya'
    check (source in ('lisensi','ide_bisnis','hardware','jasa','mitra','lainnya')),
  -- Id baris asal (pesanan/klien/dll) agar tidak tercatat dobel.
  source_ref text,
  description text not null default '',
  amount bigint not null check (amount > 0),
  occurred_at timestamptz not null default now(),
  payment_method text check (payment_method is null
    or payment_method in ('qris','transfer_bank','tunai','lainnya')),
  global_identity_id text references public.global_identities(id) on delete set null,
  status text not null default 'terverifikasi'
    check (status in ('terverifikasi','menunggu','ditolak')),
  note text not null default ''
);
create unique index if not exists finance_transactions_source_uidx
  on public.finance_transactions (source, source_ref) where source_ref is not null;
create index if not exists finance_transactions_occurred_idx
  on public.finance_transactions (occurred_at desc, kind, status);
create index if not exists finance_transactions_source_idx
  on public.finance_transactions (source, occurred_at desc);

-- ── Notifikasi admin ────────────────────────────────────────────────
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  kind text not null default 'info',
  title text not null check (btrim(title) <> ''),
  body text not null default '',
  link text,
  severity text not null default 'info' check (severity in ('info','peringatan','kritis')),
  is_read boolean not null default false,
  read_at timestamptz,
  dedupe_key text
);
create unique index if not exists admin_notifications_dedupe_uidx
  on public.admin_notifications (dedupe_key) where dedupe_key is not null;
create index if not exists admin_notifications_unread_idx
  on public.admin_notifications (is_read, created_at desc);

-- ── Status sinkronisasi ─────────────────────────────────────────────
create table if not exists public.sync_status (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source text not null unique check (btrim(source) <> ''),
  app_type text,
  status text not null default 'belum_pernah'
    check (status in ('ok','tertunda','error','belum_pernah')),
  last_synced_at timestamptz,
  last_error text,
  rows_synced integer check (rows_synced is null or rows_synced >= 0)
);
create index if not exists sync_status_status_idx on public.sync_status (status);

-- ── Bantuan / FAQ ───────────────────────────────────────────────────
create table if not exists public.help_articles (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  title text not null check (btrim(title) <> ''),
  category text not null default '',
  body text not null default '',
  sort_order integer not null default 0,
  published boolean not null default false
);
create index if not exists help_articles_published_idx
  on public.help_articles (published, category, sort_order);

-- ── Trigger updated_at + keamanan semua tabel baru ──────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'employees','job_openings','job_candidates','contact_inbox_messages',
    'hardware_stock','hardware_units','service_schedules','service_bookings',
    'finance_transactions','admin_notifications','sync_status','help_articles'
  ] loop
    execute format('drop trigger if exists %I on public.%I', t || '_touch', t);
    execute format(
      'create trigger %I before update on public.%I '
      'for each row execute function public.control_touch_updated_at()',
      t || '_touch', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;
end;
$$;
