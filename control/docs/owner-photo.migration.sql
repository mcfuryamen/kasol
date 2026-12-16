-- Foto owner Company dari Pengaturan Control.
--
-- Kontrak satu sumber:
--   public.settings key='owner_photo'
--   value={url, alt, title, public_id} saat foto terpasang,
--   value={url:""} saat dihapus.
-- Company membaca value.url saat build; alt/judul/public_id disimpan
-- bersama URL sesuai aturan SEO gambar Cloudinary.
--
-- Baris ini memang publik (foto owner tampil di halaman Tentang),
-- jadi anon/authenticated hanya boleh membaca key ini. Policy lain
-- settings tidak dibuka/dilebarkan.

insert into public.settings (key, value)
values ('owner_photo', '{"url":""}'::jsonb)
on conflict (key) do nothing;

drop policy if exists "settings owner_photo read" on public.settings;
create policy "settings owner_photo read"
  on public.settings
  for select
  to anon, authenticated
  using (key = 'owner_photo');
