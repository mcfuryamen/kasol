-- Demo Kasol — tabel proyek demo satu sumber untuk menu Demo di Control
-- dan galeri demo.kasirsolo.com. Kontrak: docs/19-demo-kasol.md.
-- Produksi sudah punya tabel ini (19 baris tayang, urutan 1-19,
-- termasuk Pasirmas urutan 19 klien nyata) + kolom
-- paket_layanan (terverifikasi 27-28 Des 2026); file ini idempoten,
-- jalankan hanya atas perintah Amin, lalu
-- docs/demo-projects.seed.sql (19 demo dari katalog.json).
-- Field katalog tanpa kolom sendiri (judulTampilEn,
-- kategoriKatalogEn, copyGaleriEn, fiturEn, targetUsahaEn, jenis)
-- tinggal di kolom extra dan diedit editor tab Demo dari sana.
--
-- Aturan satu Supabase banyak proyek: project_id wajib, setiap query
-- memfilter project_id, RLS mengunci antarproyek. Galeri publik hanya
-- membaca baris project_id='kasol' berstatus tayang lewat anon;
-- Control membaca/menulis semua status lewat proxy admin service_role.

create table if not exists public.demo_projects (
  id uuid primary key default gen_random_uuid(),
  project_id text not null,
  slug text not null,
  judul text not null default '',
  judul_tampil text not null default '',
  domain text not null default '',
  domain_en text not null default '',
  kategori_katalog text not null default '',
  kategori_filter jsonb not null default '[]'::jsonb,
  copy_kartu text not null default '',
  copy_kartu_en text not null default '',
  copy_galeri text not null default '',
  fitur jsonb not null default '[]'::jsonb,
  fitur_kartu jsonb not null default '[]'::jsonb,
  fitur_kartu_en jsonb not null default '[]'::jsonb,
  hint jsonb not null default '[]'::jsonb,
  cover text not null default '',
  cover_alt text not null default '',
  cover_alt_en text not null default '',
  hero_cover text not null default '',
  hero_urutan integer,
  aksen text not null default '',
  kata_kunci text not null default '',
  kata_kunci_en text not null default '',
  target_usaha text not null default '',
  tautan text not null default '',
  status text not null default 'draf'
    check (status in ('tayang', 'draf', 'arsip')),
  tipe text not null default 'internal'
    check (tipe in ('internal', 'rewrite')),
  target_rewrite text not null default '',
  urutan integer not null default 0,
  -- Layanan relevan untuk harga kartu demo: slug layanan di
  -- site_content.paketanJasa (satu sumber harga, keputusan Amin
  -- 27 Des 2026). Harga Basic/Standard/Custom diturunkan dari tier
  -- layanan itu; ganti harga di Paketan Jasa, kartu demo ikut.
  -- Kosong = belum ditetapkan (bukan gratis).
  paket_layanan text not null default '',
  -- LEGACY: harga paket per demo lama [{nama, harga,
  -- hargaKesepakatan?, isi, isiEn}]. Tidak lagi diedit Control dan
  -- diabaikan galeri bila paket_layanan terisi; dipertahankan apa
  -- adanya, jangan dihapus diam-diam.
  paket jsonb not null default '[]'::jsonb,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, slug)
);

-- Bila tabel versi awal sudah pernah dibuat tanpa kolom paket /
-- paket_layanan.
alter table public.demo_projects
  add column if not exists paket jsonb not null default '[]'::jsonb;
alter table public.demo_projects
  add column if not exists paket_layanan text not null default '';

create index if not exists demo_projects_project_urutan_idx
  on public.demo_projects (project_id, status, urutan);

alter table public.demo_projects enable row level security;

-- Publik (galeri demo) hanya membaca demo Kasol yang tayang.
drop policy if exists demo_projects_publik_baca_tayang on public.demo_projects;
create policy demo_projects_publik_baca_tayang
  on public.demo_projects
  for select
  to anon, authenticated
  using (project_id = 'kasol' and status = 'tayang');

-- Tulis hanya service_role (proxy admin Control); tidak ada policy
-- insert/update/delete untuk anon/authenticated. REVOKE dulu:
-- default privileges Supabase memberi anon/authenticated ALL
-- (termasuk insert/update/delete/truncate) pada tabel baru, jadi
-- grant select saja tidak cukup — tanpa revoke, RLS policy select
-- tetap membiarkan grant tulis menggantung. Diperbaiki di
-- produksi 28 Des 2026: anon/authenticated hanya SELECT,
-- service_role ALL.
revoke all on public.demo_projects from anon, authenticated;
grant select on public.demo_projects to anon, authenticated;
grant all on public.demo_projects to service_role;

create or replace function public.demo_projects_sentuh_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists demo_projects_updated_at on public.demo_projects;
create trigger demo_projects_updated_at
  before update on public.demo_projects
  for each row execute function public.demo_projects_sentuh_updated_at();
