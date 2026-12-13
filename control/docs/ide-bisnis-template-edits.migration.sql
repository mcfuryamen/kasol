-- Salinan edit dokumen Template SOP Ide Bisnis mengikuti Akun Kasol —
-- sinkronisasi Edge Function atas persetujuan nobi 2026-12-12.
-- Target eksplisit: Supabase mcfury hhywrvedlwljawgxzpkq
-- (Control/Akun Kasol), proyek yang sama dengan katalog/pesanan/
-- progress/worksheet.
--
-- Sebelumnya salinan hasil edit pengguna di klien beta tersimpan di
-- perangkat ini per Akun Kasol (localStorage), jadi tidak mengikuti
-- akun antarperangkat. Tabel ini penyimpanan servernya: satu baris
-- per akun + blueprint + dokumen, isi terstruktur JSON
-- {title, purpose, useWhen, sections:[{heading, items[]}]} — struktur
-- dokumen master di idebisnis/src/blueprint-templates.ts tanpa
-- id/category. Dokumen master tidak pernah berubah; baris ini hanya
-- menimpa tampilan pemiliknya, dan menghapus baris ini
-- ("Kembalikan ke dokumen asli") memulihkan master persis.
--
-- Akses hanya lewat Edge Function ide-bisnis-learning (JWT sesi Akun
-- Kasol, gid dari sesi via account_my_profile, service role hanya di
-- function): baca salinan sendiri; simpan/reset hanya pemilik pesanan
-- paket blueprint_app_template berstatus 'terverifikasi' untuk
-- blueprint itu (dicek server dari ide_bisnis_orders, sama seperti
-- gerbang editor di preview). Validasi isi (judul/Tujuan/Kapan/
-- judul bagian/poin tidak kosong + batas huruf) ditegakkan function.
-- Anon/authenticated langsung ke tabel: tidak ada akses (RLS default
-- deny, grant dicabut) — pola yang sama dengan
-- ide_bisnis_orders/progress/worksheet_entries/promos.

create table if not exists public.ide_bisnis_template_edits (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Identitas Akun Kasol pemilik salinan (text mengikuti
  -- public.global_identities.id produksi, sama dengan
  -- ide_bisnis_orders/progress).
  global_identity_id text not null references public.global_identities(id),

  blueprint_key text not null check (blueprint_key in (
    'IB-SNACK-BOX','IB-DIMSUM-FROZEN','IB-KOPI-GEROBAKAN',
    'IB-LAUNDRY-KILOAN','IB-TOKO-KELONTONG','IB-AGEN-ROSOK')),
  blueprint_slug text not null,

  -- Id dokumen Template SOP di blueprint-templates.ts
  -- (mis. sop-produksi-batch-dimsum).
  document_id text not null check (document_id ~ '^[a-z0-9][a-z0-9-]{0,79}$'),

  -- Isi salinan terstruktur; batas rinci (maks 30 bagian x 60 poin,
  -- poin maks 2.000 huruf, tidak ada yang kosong) divalidasi Edge
  -- Function sebelum menulis. Cap ukuran di sini pagar terakhir.
  content jsonb not null check (jsonb_typeof(content) = 'object')
    check (char_length(content::text) <= 1048576),

  unique (global_identity_id, blueprint_key, document_id)
);

create index if not exists ide_bisnis_template_edits_gid_blueprint_idx
  on public.ide_bisnis_template_edits (global_identity_id, blueprint_key);

alter table public.ide_bisnis_template_edits enable row level security;
-- (sengaja tanpa policy publik: default deny untuk anon/authenticated)
revoke all on table public.ide_bisnis_template_edits from public, anon, authenticated;
