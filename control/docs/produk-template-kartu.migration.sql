-- ============================================================================
-- Template kartu produk katalog (products.card_template)
-- Disiapkan 2026-12-15 untuk pilihan Standar/Etalase di pengaturan
-- produk Kasol Control.
--
-- Pemeriksaan skema live sebelum membuat (aturan pemilik 2026-12-14,
-- cek dulu agar tidak dobel): kolom card_template SUDAH ada di
-- public.products sebagai text NOT NULL DEFAULT 'standar', grant
-- SELECT anon/authenticated sudah ada, dan isinya saat dicek:
-- 12 produk 'standar', 1 produk 'etalase' (Ide Bisnis). Karena itu
-- kolom tidak dibuat ulang dan data tidak diubah oleh pekerjaan UI
-- ini. Constraint nilai dan comment kolom belum ada di live; blok
-- idempoten di bawah disiapkan untuk melengkapinya bila dijalankan.
--
-- Kontrak satu sumber untuk Control + etalase katalog:
--   * 'standar' = kartu katalog biasa (default produk baru).
--   * 'etalase' = kartu etalase.
--   * Nilai lain tidak dipakai; Control menolaknya saat simpan.
-- RLS lama "Public can read visible products" tidak berubah: publik
-- tetap hanya membaca produk visible = true, kolom rahasia (salt
-- dkk.) tetap tidak dibuka.
-- ============================================================================

alter table public.products
  add column if not exists card_template text not null default 'standar';

comment on column public.products.card_template is
  'Template kartu katalog produk dari Kasol Control: standar atau etalase. Default standar.';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'products_card_template_check'
  ) then
    alter table public.products
      add constraint products_card_template_check
      check (card_template in ('standar', 'etalase'));
  end if;
end $$;

grant select (card_template) on public.products to anon, authenticated;
