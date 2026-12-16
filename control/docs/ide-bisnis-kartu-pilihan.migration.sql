-- Kartu Pilihan blueprint Ide Bisnis (keputusan nobi 2026-12-14).
--
-- Kontrak field (sumber kebenaran katalog, dibaca web Ide Bisnis):
--   site_content.ide_bisnis_catalog[].featured      boolean
--   site_content.ide_bisnis_catalog[].featuredOrder integer 1-based | null
-- Cermin kanonis editor Control:
--   ide_bisnis_cms_documents.meta.featured / meta.featuredOrder
--     (hanya terisi pada blueprint pilihan; tidak ada = bukan pilihan)
--
-- Web menampilkan kartu pilihan hanya bila featured=true DAN
-- status='tampil' DAN visible=true, urut featuredOrder naik.
-- Pilihan yang draft/tidak tampil tidak muncul di web.
-- Jumlah pilihan tidak dikunci skema; saat ini 3.
--
-- Seed awal: 3 hampers Natal yang sekarang tampil di beranda.
-- Idempoten dan tidak menimpa pilihan yang sudah diatur nobi:
-- seed katalog hanya jalan bila belum ada entri featured=true,
-- cermin meta hanya jalan bila blueprint itu belum featured.
-- updatedAt/updated_at sengaja tidak diubah agar urutan
-- "terbaru" katalog web tidak bergeser karena seed ini.

update public.site_content sc
set value = (
  select jsonb_agg(
    case e->>'slug'
      when 'hampers-natal-rumahan-modal-kecil'
        then e || '{"featured": true, "featuredOrder": 1}'::jsonb
      when 'hampers-natal-korporat-kantor'
        then e || '{"featured": true, "featuredOrder": 2}'::jsonb
      when 'hampers-natal-self-care'
        then e || '{"featured": true, "featuredOrder": 3}'::jsonb
      else e || '{"featured": false, "featuredOrder": null}'::jsonb
    end
    order by ord
  )
  from jsonb_array_elements(sc.value) with ordinality as t(e, ord)
)
where sc.key = 'ide_bisnis_catalog'
  and not exists (
    select 1
    from jsonb_array_elements(sc.value) e
    where e->>'featured' = 'true'
  );

update public.ide_bisnis_cms_documents
set meta = coalesce(meta, '{}'::jsonb)
  || '{"featured": true, "featuredOrder": 1}'::jsonb
where slug = 'hampers-natal-rumahan-modal-kecil'
  and coalesce(meta->>'featured', '') <> 'true';

update public.ide_bisnis_cms_documents
set meta = coalesce(meta, '{}'::jsonb)
  || '{"featured": true, "featuredOrder": 2}'::jsonb
where slug = 'hampers-natal-korporat-kantor'
  and coalesce(meta->>'featured', '') <> 'true';

update public.ide_bisnis_cms_documents
set meta = coalesce(meta, '{}'::jsonb)
  || '{"featured": true, "featuredOrder": 3}'::jsonb
where slug = 'hampers-natal-self-care'
  and coalesce(meta->>'featured', '') <> 'true';
