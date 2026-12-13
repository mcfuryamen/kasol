-- MIGRASI DITERAPKAN 2026-12-11 atas persetujuan nobi ("Setujui migrasi dan
-- aliran produksi"). Target eksplisit: Supabase mcfury hhywrvedlwljawgxzpkq
-- (Control/Akun Kasol). Penyesuaian saat apply: global_identity_id text
-- mengikuti global_identities.id produksi, grant anon/authenticated dicabut.
--
-- Aliran data pesanan + bukti bayar Ide Bisnis ke Control.
-- Kenapa tabel baru, bukan menumpang yang sudah ada:
--   * clients  = 1 baris per outlet/perangkat aplikasi kasir (pipeline lisensi),
--                bukti_url-nya milik unit itu. Pesanan Ide Bisnis bisa banyak
--                per akun, per blueprint/paket — menumpang clients akan
--                menimpa bukti/status lisensi aplikasi.
--   * site_content = koleksi katalog yang terbaca anon (publik). Pesanan dan
--                bukti bayar adalah data pribadi, tidak boleh di situ.
--   * licenses = hak pakai aplikasi bundle; diterbitkan sesudah pesanan
--                terverifikasi, bukan pengganti catatan pesanan.
-- Bukti bayar memakai bucket privat `bukti` yang sudah ada, prefix khusus:
--   ide-bisnis/<global_identity_id>/<order_id>/<epoch_ms>-<acak>.<jpg|png|webp>

create table if not exists public.ide_bisnis_orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Identitas Akun Kasol pembeli (satu akun untuk semua aplikasi).
  -- Tipe text mengikuti public.global_identities.id yang ada di produksi.
  global_identity_id text not null references public.global_identities(id),
  buyer_name text not null default '',
  buyer_wa text not null default '',

  -- Terhubung ke entri katalog Control (site_content.ide_bisnis_catalog).
  blueprint_key text not null check (blueprint_key in (
    'IB-SNACK-BOX','IB-DIMSUM-FROZEN','IB-KOPI-GEROBAKAN',
    'IB-LAUNDRY-KILOAN','IB-TOKO-KELONTONG','IB-AGEN-ROSOK')),
  blueprint_slug text not null,
  package_key text not null check (package_key in (
    'blueprint','blueprint_app','blueprint_app_template')),
  bundle_app text check (bundle_app in ('kaki5','laundry','retail','rosok')),

  -- Snapshot harga dari katalog Control saat checkout (integer Rupiah).
  -- null hanya bila harga paket belum diisi nobi; pesanan seperti itu tidak
  -- boleh masuk menunggu_verifikasi sebelum harga terkonfirmasi admin.
  amount bigint check (amount is null or amount >= 0),
  payment_method text check (payment_method in ('qris','transfer_bank')),
  referral_code text,
  note text,

  status text not null default 'menunggu_pembayaran' check (status in (
    'menunggu_pembayaran','menunggu_verifikasi','terverifikasi',
    'ditolak','dibatalkan')),

  -- Referensi bukti bayar privat di bucket `bukti` (bukan URL publik).
  proof_path text,
  proof_uploaded_at timestamptz,
  verified_at timestamptz,
  verified_by text,

  check (status <> 'menunggu_verifikasi' or proof_path is not null)
);

create index if not exists ide_bisnis_orders_status_created_idx
  on public.ide_bisnis_orders (status, created_at desc);
create index if not exists ide_bisnis_orders_gid_idx
  on public.ide_bisnis_orders (global_identity_id, created_at desc);
create index if not exists ide_bisnis_orders_blueprint_idx
  on public.ide_bisnis_orders (blueprint_key, status);

-- RLS: tidak ada akses anon/authenticated langsung. Penulis/pembaca hanya
-- server tepercaya dengan service role:
--   * server web Ide Bisnis — membuat pesanan + upload bukti sesudah
--     memverifikasi sesi Akun Kasol pembeli di server, dan hanya untuk
--     global_identity_id milik sesi itu;
--   * proxy Control /api/rest — admin membaca daftar pesanan di kartu
--     Katalog Ide Bisnis dan mengubah status verifikasi.
alter table public.ide_bisnis_orders enable row level security;
-- (sengaja tanpa policy publik: default deny untuk anon/authenticated)
-- Cabut juga grant bawaan Supabase agar tidak ada jalur tulis/baca langsung.
revoke all on table public.ide_bisnis_orders from public, anon, authenticated;

-- Bucket `bukti` sudah ada dan privat. Policy storage untuk prefix
-- ide-bisnis/ mengikuti pola yang sama: upload hanya lewat server web
-- (service role), baca hanya signed URL berumur pendek sesudah cek
-- kepemilikan proof_path (pemilik pesanan di web, admin di Control).
-- Tidak ada policy publik baru yang perlu dibuat di sini.

-- Sesudah pesanan 'terverifikasi' (keputusan terpisah nobi):
--   * akses belajar blueprint dibuka untuk global_identity_id itu di web;
--   * paket blueprint_app* menerbitkan/menghubungkan lisensi bundle_app
--     lewat jalur licenses yang sudah ada di Control, bukan tabel baru.
