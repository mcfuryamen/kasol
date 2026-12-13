-- CMS privat generik Ide Bisnis — fondasi aman Control (2026-12-12)
-- ============================================================================
-- Tabel: public.ide_bisnis_cms_documents (SUDAH ADA di Supabase Control
-- hhywrvedlwljawgxzpkq dengan 1 baris draft Ayam Geprek; file ini idempoten
-- dan TIDAK membuat tabel duplikat, TIDAK men-seed, TIDAK mempublikasikan
-- draf apa pun).
--
-- Model generik per blueprint (satu baris per slug):
--   slug    = slug blueprint katalog, unik.
--             Contoh: 'kopi-gerobakan', 'ayam-geprek-rumahan'.
--   title   = judul tampilan blueprint.
--   status  = 'draft' | 'published'
--             (UI Control: Draf | Tayang).
--   content = dokumen CMS blueprint sebagai jsonb. Bentuk isi per blueprint
--             boleh beda dan ditampung apa adanya, mis.:
--             Kopi   : { chapters[], worksheet[][], sop[] }
--             Geprek : { blueprint{}, chapters[], worksheet{}, templates[] }
--   meta    = catatan privat (sumber, counts, public_key site_content,
--             published_at). Bukan untuk publik.
--
-- Alur publikasi:
--   * Draf HANYA hidup di tabel ini. Menyimpan draf TIDAK menulis
--     public.site_content.
--   * Hanya status Tayang/published yang diterbitkan aplikasi Control ke
--     site_content dengan key lama per blueprint
--     (Kopi: 'ide_bisnis_cms_kopi_gerobakan').
--   * Mengembalikan status ke Draf tidak menulis site_content; versi tayang
--     terakhir tetap terbit sampai ada aksi unpublish tersendiri.
--
-- Keamanan: RLS aktif TANPA policy untuk anon/authenticated (deny), grant
-- dicabut dari anon/authenticated, hanya service_role (lewat proxy admin
-- Control /api/rest yang ter-gate login) yang bisa baca/tulis. Tabel ini
-- masuk allowlist parity api/rest.js + server.js, TANPA DELETE.
-- ============================================================================

create table if not exists public.ide_bisnis_cms_documents (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  title      text not null,
  status     text not null default 'draft'
             check (status in ('draft', 'published')),
  content    jsonb not null,
  meta       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Jaga bentuk slug & dokumen (hanya ditambah bila belum ada; baris Geprek
-- yang sudah ada memenuhi keduanya).
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.ide_bisnis_cms_documents'::regclass
      and conname = 'ide_bisnis_cms_documents_slug_format'
  ) then
    alter table public.ide_bisnis_cms_documents
      add constraint ide_bisnis_cms_documents_slug_format
      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.ide_bisnis_cms_documents'::regclass
      and conname = 'ide_bisnis_cms_documents_content_object'
  ) then
    alter table public.ide_bisnis_cms_documents
      add constraint ide_bisnis_cms_documents_content_object
      check (jsonb_typeof(content) = 'object' and jsonb_typeof(meta) = 'object');
  end if;
end $$;

-- updated_at selalu segar walau penulis lupa mengisinya.
create or replace function public.ide_bisnis_cms_documents_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists ide_bisnis_cms_documents_touch
  on public.ide_bisnis_cms_documents;
create trigger ide_bisnis_cms_documents_touch
  before update on public.ide_bisnis_cms_documents
  for each row execute function public.ide_bisnis_cms_documents_touch();

-- RLS deny: aktif, tanpa policy anon/authenticated.
alter table public.ide_bisnis_cms_documents enable row level security;

revoke all on public.ide_bisnis_cms_documents from anon;
revoke all on public.ide_bisnis_cms_documents from authenticated;
grant select, insert, update, delete
  on public.ide_bisnis_cms_documents to service_role;

comment on table public.ide_bisnis_cms_documents is
  'CMS privat generik per blueprint Ide Bisnis. Draf hanya di sini (RLS deny, service_role saja); hanya status published/tayang yang diterbitkan Control ke site_content key lama per blueprint.';
