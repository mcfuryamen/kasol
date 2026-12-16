-- Galeri foto proyek portofolio Company (2026-12-16).
-- Field gallery di site_content.projects[] belum ada; halaman detail
-- portofolio Company membacanya sebagai daftar {url, alt, title,
-- public_id?} dan jatuh ke foto utama (image) bila galeri kosong.
-- Seed ini mengisi gallery dari foto utama yang sudah ada, hanya
-- untuk proyek yang galerinya belum ada/kosong — suntingan pemilik
-- berikutnya tidak ditimpa bila migrasi dijalankan lagi.
-- Unggahan baru dari Control masuk Cloudinary company/portofolio;
-- alamatnya disimpan di field ini (docs/17-cloudinary.md).
update public.site_content sc
set value = (
  select jsonb_agg(
    case
      when (not (e ? 'gallery')
            or jsonb_typeof(e -> 'gallery') <> 'array'
            or jsonb_array_length(e -> 'gallery') = 0)
           and coalesce(e ->> 'image', '') <> ''
      then e || jsonb_build_object(
        'gallery', jsonb_build_array(jsonb_build_object(
          'url', e ->> 'image',
          'alt', coalesce(e ->> 'title', ''),
          'title', coalesce(e ->> 'title', '')
        ))
      )
      else e
    end
    order by ord
  )
  from jsonb_array_elements(sc.value) with ordinality as t(e, ord)
)
where sc.key = 'projects'
  and jsonb_typeof(sc.value) = 'array';
