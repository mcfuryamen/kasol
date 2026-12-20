-- Booking demo/konsultasi — BUTUH IJIN AMIN sebelum jalan produksi.
-- Slot diatur Control di settings.booking_demo
--   { "slots": [{ "id": "senin-10", "label": "Senin 10.00 WIB", "kapasitas": 2 }] }
-- Tabel ini hanya mencatat permintaan; konfirmasi tetap lewat WhatsApp.
create table if not exists public.booking_demo (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (length(nama) <= 120),
  wa text not null check (length(wa) <= 20),
  kebutuhan text not null default '' check (length(kebutuhan) <= 1000),
  slot_id text not null check (length(slot_id) <= 64),
  slot_label text not null default '' check (length(slot_label) <= 120),
  status text not null default 'baru' check (status in ('baru','dikonfirmasi','selesai','batal')),
  created_at timestamptz not null default now()
);
alter table public.booking_demo enable row level security;
drop policy if exists booking_insert_publik on public.booking_demo;
create policy booking_insert_publik on public.booking_demo
  for insert to anon, authenticated with check (status = 'baru');
revoke all on public.booking_demo from anon, authenticated;
grant insert on public.booking_demo to anon, authenticated;
-- Daftar booking (nama/WA) tidak terbuka ke publik; Control
-- membacanya lewat service_role/dashboard.
