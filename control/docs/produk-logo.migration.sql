-- Logo aplikasi satu sumber: products.logo_url (pratinjau 1:1 di Control).
-- Jalankan sebelum menyimpan logo dari Control; grant per-kolom agar
-- katalog publik bisa membacanya.
alter table public.products
  add column if not exists logo_url text;

comment on column public.products.logo_url is
  'URL logo aplikasi (http/https), pratinjau 1:1. Terpisah dari image_url thumbnail katalog. Diisi dari Kasol Control.';

grant select (logo_url) on public.products to anon, authenticated;
