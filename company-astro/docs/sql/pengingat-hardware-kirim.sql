-- Pengingat stok/harga hardware — kolom pengirim.
-- BUTUH IJIN AMIN sebelum dijalankan ke Supabase produksi.
-- Status saat file ini ditulis: BELUM DIJALANKAN.
--
-- Tabel public.pengingat_hardware sudah jalan produksi
-- (docs/sql/pengingat-hardware.sql). File ini hanya menambah:
--   stok_tercatat  baseline stok saat daftar / diisi diam-diam
--                  oleh pengirim; pemicu kirim stok 0 -> ada.
--   terkirim_at    waktu email pengingat terkirim (status
--                  berubah aktif -> terkirim oleh pengirim).
--
-- Endpoint POST /api/pengingat-hardware dan pemicu
-- /api/kirim-pengingat-stok TETAP JALAN tanpa kolom ini:
-- insert/select yang gagal karena stok_tercatat belum ada
-- diulangi tanpa kolom itu, pengirim bekerja harga-saja
-- (stok tidak pernah memicu sebelum kolom ini ada).
-- Sesudah SQL ini jalan, pendaftar lama yang stok_tercatat-nya
-- null diisi baseline stok kini diam-diam oleh pengirim —
-- tidak ada email "stok tersedia" untuk keadaan yang sudah
-- ada sebelum baseline tercatat.

alter table public.pengingat_hardware
  add column if not exists stok_tercatat integer
    check (stok_tercatat is null or stok_tercatat >= 0);

alter table public.pengingat_hardware
  add column if not exists terkirim_at timestamptz;

comment on column public.pengingat_hardware.stok_tercatat is
  'Baseline stok tersedia saat daftar / diisi pengirim diam-diam; null = belum tercatat, bukan 0.';
comment on column public.pengingat_hardware.terkirim_at is
  'Waktu email pengingat terkirim oleh /api/kirim-pengingat-stok; null = belum terkirim.';

-- RLS/policy/grant tidak berubah: anon tetap hanya insert
-- (baseline harga/stok ikut baris insert), baca/ubah baris
-- hanya service_role pengirim, berhenti lewat RPC
-- berhenti_pengingat_hardware yang sudah ada.

-- Verifikasi sesudah dijalankan (SQL editor):
--   select column_name, data_type from information_schema.columns
--    where table_schema = 'public'
--      and table_name = 'pengingat_hardware'
--      and column_name in ('stok_tercatat', 'terkirim_at');
--   -- harus 2 baris: stok_tercatat integer, terkirim_at timestamptz
-- Lalu uji pemicu tanpa mengirim: GET /api/kirim-pengingat-stok?dry=1
-- dengan Bearer CRON_SECRET -> kolomStokAda harus true.

-- Rollback bila perlu (endpoint kembali harga-saja otomatis):
--   alter table public.pengingat_hardware drop column if exists terkirim_at;
--   alter table public.pengingat_hardware drop column if exists stok_tercatat;
