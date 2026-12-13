-- Progress belajar + worksheet Ide Bisnis — porting penuh ke Supabase,
-- keputusan nobi 2026-12-11 (tahap 1). Target eksplisit: Supabase mcfury
-- hhywrvedlwljawgxzpkq (Control/Akun Kasol). Memindahkan progress/worksheet
-- yang sebelumnya hidup di SQLite artifact website ke Supabase yang sama
-- dengan katalog/pesanan/promo, terikat Akun Kasol (global_identity_id).
--
-- Akses hanya lewat Edge Function ide-bisnis-learning (JWT sesi Akun Kasol,
-- gid dari sesi via account_my_profile, service role hanya di function).
-- Anon/authenticated langsung ke tabel: tidak ada akses (RLS default deny,
-- grant dicabut) — pola yang sama dengan ide_bisnis_orders/promos.
--
-- Bentuk data mengikuti website yang sudah jalan:
--   * progress  = satu baris per item checklist (item_key mis. bab1-1 /
--     v2-bab1-1), done + verified_at. Verifikasi hanya aksi eksplisit
--     verify_checklist (trigger tombol akhir modal), bukan efek samping
--     menyimpan worksheet.
--   * worksheet = satu baris per kolom isian (field_key), value teks
--     (angka diurai klien), data jsonb untuk isian terstruktur berikutnya.
--   * blueprint_key kanonik katalog Control + blueprint_slug katalog;
--     slug website lama (kopi-gerobak dll.) dipetakan server ke key ini.
-- Gerbang (ditegakkan Edge Function, bukan RLS): bab 1-2 preview gratis,
-- step checklist berurutan (bab berikutnya sesudah checklist bab
-- sebelumnya penuh terverifikasi + kolom inti worksheet Snack Box penuh),
-- bab berbayar (>= bab 3) hanya untuk pesanan ide_bisnis_orders
-- berstatus 'terverifikasi' milik gid yang sama.

create table if not exists public.ide_bisnis_progress (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Identitas Akun Kasol pemilik progress (text mengikuti
  -- public.global_identities.id produksi, sama dengan ide_bisnis_orders).
  global_identity_id text not null references public.global_identities(id),

  blueprint_key text not null check (blueprint_key in (
    'IB-SNACK-BOX','IB-DIMSUM-FROZEN','IB-KOPI-GEROBAKAN',
    'IB-LAUNDRY-KILOAN','IB-TOKO-KELONTONG','IB-AGEN-ROSOK')),
  blueprint_slug text not null,

  -- Item checklist: chapter_index/item_index 0-based, item_key kunci
  -- stabil website (bab<n>-<m>, awalan v2- untuk outline khusus).
  chapter_index integer not null check (chapter_index >= 0),
  item_index integer not null check (item_index >= 0),
  item_key text not null check (item_key ~ '^(v2-)?bab[0-9]+-[0-9]+$'),

  done boolean not null default false,
  verified_at timestamptz,

  check (done = (verified_at is not null)),
  unique (global_identity_id, blueprint_key, item_key)
);

create index if not exists ide_bisnis_progress_gid_blueprint_idx
  on public.ide_bisnis_progress (global_identity_id, blueprint_key, chapter_index, item_index);

alter table public.ide_bisnis_progress enable row level security;
-- (sengaja tanpa policy publik: default deny untuk anon/authenticated)
revoke all on table public.ide_bisnis_progress from public, anon, authenticated;

create table if not exists public.ide_bisnis_worksheet_entries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  global_identity_id text not null references public.global_identities(id),

  blueprint_key text not null check (blueprint_key in (
    'IB-SNACK-BOX','IB-DIMSUM-FROZEN','IB-KOPI-GEROBAKAN',
    'IB-LAUNDRY-KILOAN','IB-TOKO-KELONTONG','IB-AGEN-ROSOK')),
  blueprint_slug text not null,

  -- Kolom isian worksheet (mis. pesaing1_nama, hpp_bahan). chapter_index
  -- 0-based bab pemilik kolom; null hanya untuk kolom masa depan yang
  -- belum terpetakan ke bab (function saat ini selalu mengisinya).
  field_key text not null check (field_key ~ '^[a-z0-9_]{1,60}$'),
  chapter_index integer check (chapter_index is null or chapter_index >= 0),

  value text not null default '' check (char_length(value) <= 2000),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),

  unique (global_identity_id, blueprint_key, field_key)
);

create index if not exists ide_bisnis_worksheet_gid_blueprint_idx
  on public.ide_bisnis_worksheet_entries (global_identity_id, blueprint_key, chapter_index);

alter table public.ide_bisnis_worksheet_entries enable row level security;
-- (sengaja tanpa policy publik: default deny untuk anon/authenticated)
revoke all on table public.ide_bisnis_worksheet_entries from public, anon, authenticated;
