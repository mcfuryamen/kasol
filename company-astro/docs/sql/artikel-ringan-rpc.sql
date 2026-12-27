-- artikel-ringan-rpc.sql — pangkas egress blob artikel Company.
-- Diterapkan 27 Des 2026 (perintah Amin: ISR 300 + pangkas blob).
--
-- Masalah: site_content.artikel satu blob jsonb (±813 kB, 22 artikel,
-- ±765 kB di antaranya isi blocks/content + en). Setiap regenerasi
-- ISR halaman daftar/beranda/kota/rss menarik blob utuh padahal
-- hanya butuh field kartu. Fungsi di bawah memproyeksikan di
-- server: daftar = field ringan + _kata/_kataEn (menit baca &
-- artikel pilar tetap persis), detail = daftar ringan + SATU
-- artikel utuh yang diminta. Satu sumber tetap site_content.artikel;
-- isi artikel tidak diubah, tidak ada tabel/kolom baru.
--
-- Pemakai: company-astro/src/data/artikel-rpc.ts (TTL in-memory
-- 300 detik). RPC gagal/tidak ada -> kode jatuh ke tarikan blob
-- utuh lama, jadi urutan deploy kode vs SQL tidak mengunci.
-- Rollback: drop function public.company_artikel_ringan();
--           drop function public.company_artikel_detail(text);
--           drop function public.company_artikel_kata(jsonb);

-- Hitung kata meniru blokArtikel+kataBlok di src/data/portfolio.ts:
-- blocks v1 valid menang; selain itu content/body/isi lama.
create or replace function public.company_artikel_kata(item jsonb)
returns integer
language sql
stable
set search_path = public
as $$
  with blok as (
    select b
    from jsonb_array_elements(
      case when jsonb_typeof(item->'blocks') = 'array'
           then item->'blocks' else '[]'::jsonb end
    ) as b
    where b->>'type' in ('paragraph','heading','bullet','numbered',
      'checklist','quote','callout','image','divider','product',
      'portfolio','hardware','blueprint')
      and (
        b->>'type' in ('divider','product','portfolio','hardware','blueprint')
        or (b->>'type' = 'image'
            and coalesce(b->>'src','') ~ '^https?://')
        or btrim(coalesce(b->>'text','')) <> ''
        or exists (
          select 1
          from jsonb_array_elements(
            case when jsonb_typeof(b->'items') = 'array'
                 then b->'items' else '[]'::jsonb end
          ) as it
          where btrim(coalesce(
            case when jsonb_typeof(it) = 'string' then it#>>'{}'
                 else it->>'text' end, '')) <> ''
        )
      )
  ),
  kata_blok as (
    select coalesce(sum(
      (select count(*) from regexp_split_to_table(
         btrim(concat_ws(' ',
           case when btrim(coalesce(b->>'text','')) <> '' then b->>'text' end,
           case when btrim(coalesce(b->>'caption','')) <> '' then b->>'caption' end,
           (select string_agg(
              case when jsonb_typeof(it) = 'string' then it#>>'{}'
                   else it->>'text' end, ' ')
            from jsonb_array_elements(
              case when jsonb_typeof(b->'items') = 'array'
                   then b->'items' else '[]'::jsonb end) as it
            where btrim(coalesce(
              case when jsonb_typeof(it) = 'string' then it#>>'{}'
                   else it->>'text' end, '')) <> '')
         )), '\s+') as w where w <> '')
    ), 0)::integer as kata,
    count(*) as jumlah
    from blok
  )
  select case
    when (select jumlah from kata_blok) > 0
      then (select kata from kata_blok)
    when jsonb_typeof(coalesce(item->'content', item->'body', item->'isi')) = 'string'
      then (select count(*)::integer from regexp_split_to_table(
              btrim(regexp_replace(
                coalesce(item->>'content', item->>'body', item->>'isi', ''),
                '(?m)^\s*(##|-)\s+', '', 'g')), '\s+') as w
            where w <> '')
    when jsonb_typeof(coalesce(item->'content', item->'body', item->'isi')) = 'array'
      then coalesce((
        select sum((select count(*) from regexp_split_to_table(
                 btrim(concat_ws(' ',
                   case when jsonb_typeof(el) = 'string' then el#>>'{}' end,
                   el->>'heading', el->>'title', el->>'judul',
                   el->>'body', el->>'text', el->>'isi', el->>'desc',
                   (select string_agg(x#>>'{}', ' ')
                    from jsonb_array_elements(
                      case when jsonb_typeof(coalesce(el->'list', el->'items', el->'daftar')) = 'array'
                           then coalesce(el->'list', el->'items', el->'daftar')
                           else '[]'::jsonb end) as x
                    where jsonb_typeof(x) = 'string')
                 )), '\s+') as w where w <> ''))
        from jsonb_array_elements(
          coalesce(item->'content', item->'body', item->'isi')) as el
      ), 0)::integer
    else 0
  end;
$$;

-- Daftar ringan: bentuk sama seperti nilai site_content.artikel
-- ({items, heroBadge, ...}) supaya normalisasiArtikel tidak berubah
-- jalurnya; item hanya field yang dibaca normalisasi + _kata.
create or replace function public.company_artikel_ringan()
returns jsonb
language sql
stable
set search_path = public
as $$
  with sumber as (
    select value as v from public.site_content where key = 'artikel'
  ),
  daftar as (
    select case
      when jsonb_typeof(v) = 'array' then v
      when jsonb_typeof(v->'items') = 'array' then v->'items'
      when jsonb_typeof(v->'articles') = 'array' then v->'articles'
      when jsonb_typeof(v->'list') = 'array' then v->'list'
      else '[]'::jsonb
    end as items,
    case when jsonb_typeof(v) = 'object' then v else '{}'::jsonb end as ed
    from sumber
  )
  select jsonb_build_object(
    'heroBadge', ed->'heroBadge', 'heroTitle', ed->'heroTitle',
    'heroSub', ed->'heroSub', 'kosongTitle', ed->'kosongTitle',
    'kosongDesc', ed->'kosongDesc', 'ctaTitle', ed->'ctaTitle',
    'ctaSub', ed->'ctaSub', 'ctaButton', ed->'ctaButton',
    'items', coalesce((
      select jsonb_agg(
        (select coalesce(jsonb_object_agg(k, item->k), '{}'::jsonb)
         from unnest(array['slug','title','judul','excerpt','desc',
           'description','ringkasan','category','kategori','tag','tags',
           'image','cover','foto','thumbnail','imageAlt','image_alt',
           'alt','fotoAlt','author','penulis','date','publishedAt',
           'published_at','tanggal','updatedAt','updated_at',
           'dateModified','diperbarui','autoCards','published','status']) as k
         where item ? k)
        || jsonb_build_object(
             '_kata', public.company_artikel_kata(item),
             '_kataEn', case when jsonb_typeof(item->'en') = 'object'
                             then public.company_artikel_kata(item->'en')
                             else 0 end)
        || case when jsonb_typeof(item->'en') = 'object'
                then jsonb_build_object('en',
                  (select coalesce(jsonb_object_agg(k, item->'en'->k), '{}'::jsonb)
                   from unnest(array['title','excerpt','desc','description',
                     'category','kategori','tags','imageAlt','image_alt']) as k
                   where item->'en' ? k))
                else '{}'::jsonb end
        order by ord)
      from jsonb_array_elements(items) with ordinality as t(item, ord)
      where jsonb_typeof(item) = 'object'
    ), '[]'::jsonb)
  )
  from daftar;
$$;

-- Detail: daftar ringan + satu artikel utuh (detail) yang slug-nya
-- cocok; slug dihitung seperti slugify loader (slug, atau judul).
create or replace function public.company_artikel_detail(p_slug text)
returns jsonb
language sql
stable
set search_path = public
as $$
  with sumber as (
    select value as v from public.site_content where key = 'artikel'
  ),
  daftar as (
    select case
      when jsonb_typeof(v) = 'array' then v
      when jsonb_typeof(v->'items') = 'array' then v->'items'
      when jsonb_typeof(v->'articles') = 'array' then v->'articles'
      when jsonb_typeof(v->'list') = 'array' then v->'list'
      else '[]'::jsonb
    end as items
    from sumber
  )
  select public.company_artikel_ringan() || jsonb_build_object(
    'detail', (
      select item
      from jsonb_array_elements((select items from daftar)) as item
      where jsonb_typeof(item) = 'object'
        and trim(both '-' from regexp_replace(
              lower(coalesce(nullif(btrim(coalesce(item->>'slug','')), ''),
                             item->>'title', item->>'judul', '')),
              '[^a-z0-9]+', '-', 'g')) = p_slug
      limit 1
    )
  );
$$;

-- Anon membaca site_content.artikel yang sama lewat RLS; fungsi
-- security invoker (bawaan) tidak membuka data baru.
grant execute on function public.company_artikel_kata(jsonb) to anon, authenticated;
grant execute on function public.company_artikel_ringan() to anon, authenticated;
grant execute on function public.company_artikel_detail(text) to anon, authenticated;
