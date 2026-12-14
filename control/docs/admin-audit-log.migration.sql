-- ============================================================
-- Audit log tindakan admin Control (keputusan berisiko uang)
-- Workstream keamanan D, 2026-12-14. BELUM DITERAPKAN — terapkan
-- manual ke Supabase Control atas perintah pemilik.
--
-- Sebelum migrasi ini, api/_admin-decision.js menulis audit ke
-- admin_notifications (kind='audit'); sesudah tabel ini ada,
-- audit otomatis pindah ke sini tanpa ubah kode. Urutan aman:
-- deploy Control dulu (fallback jalan), migrasi kapan pun sesudahnya.
--
-- Append-only: tidak ada policy anon/authenticated, grant dicabut;
-- hanya service_role lewat proxy admin yang menulis. dedupe_key
-- unik membuat kirim-ulang keputusan yang sama tidak menggandakan
-- baris audit.
-- ============================================================

begin;

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  action text not null check (btrim(action) <> ''),
  entity text not null check (btrim(entity) <> ''),
  entity_id text not null check (btrim(entity_id) <> ''),
  decision text not null check (btrim(decision) <> ''),
  phase text not null check (phase in ('intent', 'result', 'failed')),
  checklist jsonb not null default '{}'::jsonb
    check (jsonb_typeof(checklist) = 'object'),
  detail jsonb not null default '{}'::jsonb
    check (jsonb_typeof(detail) = 'object'),
  actor text not null default 'admin',
  dedupe_key text not null unique
);

create index if not exists admin_audit_log_entity_idx
  on public.admin_audit_log (entity, entity_id, created_at desc);
create index if not exists admin_audit_log_created_idx
  on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;
revoke all on table public.admin_audit_log from public, anon, authenticated;
grant select, insert on table public.admin_audit_log to service_role;

commit;

-- Contoh baca audit satu pesanan (SQL editor pemilik):
-- select created_at, action, decision, phase, checklist, detail
-- from public.admin_audit_log
-- where entity = 'ide_bisnis_orders' and entity_id = '<order-id>'
-- order by created_at;
