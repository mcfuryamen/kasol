-- ═══════════════════════════════════════════════════════════════════
-- DRAF skema Paket Lisensi per produk — keputusan Amin 19 Des 2026:
-- lisensi DUA paket (tahunan + seumur hidup), jadi banyak paket per
-- produk, bukan satu opsi di baris products. Menggantikan bagian 1
-- draf mitra/docs/beli-lisensi-schema.sql (products.price_amount +
-- license_months satu opsi): kolom itu TIDAK dipakai lagi; bila
-- terlanjur dibuat, biarkan kosong/deprecated, sumber kebenaran
-- harga+durasi adalah license_packages.
--
-- STATUS: DRAF — BELUM DIJALANKAN. Menjalankan ke Supabase produksi
-- butuh perintah eksplisit Amin. Harga paket TIDAK diisi di file
-- ini; pemilik mengisi + mengaktifkan dari Control (tab Lisensi
-- produk aplikasi → Paket lisensi). Paket nonaktif / harga kosong
-- tidak dijual.
-- ═══════════════════════════════════════════════════════════════════

create table if not exists public.license_packages (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  app_type text not null,                  -- denormalisasi untuk query Mitra/aktivasi
  label text not null,                     -- mis. 'Tahunan', 'Seumur Hidup'
  price_amount bigint check (price_amount is null or price_amount > 0),
                                           -- rupiah; null = harga belum diisi (belum dijual)
  license_months int not null check (license_months >= 0),
                                           -- 12 = tahunan, 0 = seumur hidup eksplisit
  active boolean not null default false,   -- saklar Aktif dijual di Control
  sort_order int not null default 99,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Paket aktif wajib punya harga (sama dengan validasi Control).
  constraint license_packages_active_price
    check (not active or price_amount is not null),
  constraint license_packages_label_unique unique (product_id, label)
);

create index if not exists license_packages_product_idx
  on public.license_packages (product_id, sort_order, license_months);
create index if not exists license_packages_app_active_idx
  on public.license_packages (app_type, active, sort_order);

alter table public.license_packages enable row level security;

-- Beli Lisensi Mitra (sesi Akun Kasol) hanya membaca paket aktif
-- ber-harga. Tulis hanya service role lewat proxy admin Control.
drop policy if exists license_packages_select_active on public.license_packages;
create policy license_packages_select_active on public.license_packages
  for select to authenticated
  using (active and price_amount is not null);

grant select on public.license_packages to authenticated;
-- Tanpa grant insert/update/delete untuk anon/authenticated.

comment on table public.license_packages is
  'Paket lisensi per produk (tahunan/seumur hidup/dst). Diatur di Control tab Lisensi produk; dibaca modul Beli Lisensi Mitra. license_months 0 = seumur hidup.';

-- Penyesuaian pesanan (bagian 2 draf Mitra): snapshot paket yang
-- dibeli, supaya riwayat pesanan tetap benar walau paket diubah.
-- alter table public.license_orders
--   add column if not exists package_id uuid references public.license_packages(id),
--   add column if not exists package_label text;
-- RPC buat pesanan wajib membaca harga+durasi dari license_packages
-- (active + price_amount not null) berdasarkan package_id, bukan
-- dari products.price_amount/license_months dan bukan dari klien.
