-- ============================================================================
-- Jenis produk katalog (products.jenis_produk) + isi hardware & layanan
-- Disiapkan 2026-12-16 untuk pilihan Aplikasi/Hardware/Layanan di
-- pengaturan produk Kasol Control dan pengelompokan katalog mitra.
--
-- Pemeriksaan skema live sebelum membuat (aturan pemilik 2026-12-14,
-- cek dulu agar tidak dobel): kolom jenis_produk SUDAH ada di
-- public.products sebagai text NOT NULL DEFAULT 'aplikasi', grant
-- SELECT anon/authenticated sudah ada, dan 13 produk lama semuanya
-- 'aplikasi'. Karena itu kolom tidak dibuat ulang; blok idempoten di
-- bawah hanya melengkapi comment, constraint nilai, dan grant.
--
-- Sumber hardware & layanan yang sebenarnya (bukan karangan):
--   * public.site_content key 'hardware' — katalog hardware yang
--     sama dengan yang dikelola tab Hardware Control dan dibaca
--     halaman /hardware company (6 item saat dicek 2026-12-16).
--   * public.site_content key 'services' — jasa digital yang sama
--     dengan tab Jasa Layanan Control dan section Jasa company
--     (3 item saat dicek 2026-12-16).
-- Harga hardware disalin persis dari site_content.hardware[].price;
-- jasa tidak punya harga di sumbernya, jadi price_label tetap kosong
-- dengan price_status_label 'Sesuai penawaran' (label yang sudah
-- dipakai analitik jasa Control). Tidak ada harga yang dikarang.
--
-- Baris baru masuk products dengan status 'live', visible=true,
-- active=true (tiga status penentu dijual/tayang) supaya tampil di
-- katalog mitra. Insert hanya untuk app_type yang belum ada, jadi
-- menjalankan ulang file ini tidak menimpa suntingan pemilik di
-- Control sesudahnya. Detail hardware/jasa (spesifikasi, isi paket,
-- ruang lingkup) tetap dikelola di tab Hardware/Jasa dari
-- site_content; baris products ini adalah kartu katalog mitranya.
-- RLS lama "Public can read visible products" tidak berubah.
-- ============================================================================

alter table public.products
  add column if not exists jenis_produk text not null default 'aplikasi';

comment on column public.products.jenis_produk is
  'Jenis produk katalog dari Kasol Control: aplikasi, hardware, atau layanan. Default aplikasi.';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'products_jenis_produk_check'
  ) then
    alter table public.products
      add constraint products_jenis_produk_check
      check (jenis_produk in ('aplikasi', 'hardware', 'layanan'));
  end if;
end $$;

grant select (jenis_produk) on public.products to anon, authenticated;

-- ── Hardware dari site_content.hardware ─────────────────────────────────────
insert into public.products (
  app_type, name, tagline, description, price_label, price_status_label,
  features, icon, color, image_url, card_template, jenis_produk,
  order_index, visible, status, active, store_url
)
select
  'hardware-' || trim(both '-' from regexp_replace(lower(h.item ->> 'name'), '[^a-z0-9]+', '-', 'g')),
  h.item ->> 'name',
  nullif(h.item ->> 'desc', ''),
  coalesce(nullif(h.item ->> 'review', ''), nullif(h.item ->> 'desc', '')),
  case
    when coalesce((h.item ->> 'price')::numeric, 0) > 0
      then 'Rp ' || replace(to_char((h.item ->> 'price')::numeric, 'FM999,999,999,999'), ',', '.')
  end,
  null,
  coalesce(h.item -> 'specs', '[]'::jsonb)
    || coalesce((
      select jsonb_agg('Isi paket: ' || x)
      from jsonb_array_elements_text(coalesce(h.item -> 'inBox', '[]'::jsonb)) as x
    ), '[]'::jsonb),
  '📦',
  '#F5821F',
  nullif(h.item ->> 'image', ''),
  'standar',
  'hardware',
  109 + h.ord,
  true,
  'live',
  true,
  'https://www.kasirsolo.com/hardware#p' || (h.item ->> 'id')
from public.site_content sc
cross join lateral jsonb_array_elements(sc.value) with ordinality as h(item, ord)
where sc.key = 'hardware'
  and jsonb_typeof(sc.value) = 'array'
  and nullif(h.item ->> 'name', '') is not null
  and not exists (
    select 1 from public.products p
    where p.app_type = 'hardware-' || trim(both '-' from regexp_replace(lower(h.item ->> 'name'), '[^a-z0-9]+', '-', 'g'))
  );

-- ── Layanan/jasa dari site_content.services ─────────────────────────────────
insert into public.products (
  app_type, name, tagline, description, price_label, price_status_label,
  features, icon, color, image_url, card_template, jenis_produk,
  order_index, visible, status, active, store_url
)
select
  'layanan-' || trim(both '-' from regexp_replace(lower(coalesce(nullif(s.item ->> 'id', ''), s.item ->> 'title')), '[^a-z0-9]+', '-', 'g')),
  s.item ->> 'title',
  nullif(s.item ->> 'subtitle', ''),
  nullif(s.item ->> 'desc', ''),
  null,
  'Sesuai penawaran',
  case
    when nullif(s.item ->> 'subtitle', '') is not null
      then jsonb_build_array(s.item ->> 'subtitle')
    else '[]'::jsonb
  end,
  '💼',
  '#F5821F',
  null,
  'standar',
  'layanan',
  119 + s.ord,
  true,
  'live',
  true,
  'https://www.kasirsolo.com/#jasa'
from public.site_content sc
cross join lateral jsonb_array_elements(sc.value) with ordinality as s(item, ord)
where sc.key = 'services'
  and jsonb_typeof(sc.value) = 'array'
  and nullif(s.item ->> 'title', '') is not null
  and not exists (
    select 1 from public.products p
    where p.app_type = 'layanan-' || trim(both '-' from regexp_replace(lower(coalesce(nullif(s.item ->> 'id', ''), s.item ->> 'title')), '[^a-z0-9]+', '-', 'g'))
  );
