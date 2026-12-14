-- ============================================================================
-- Ide Bisnis: lockdown isi berbayar/draft dari anon (2026-12-14)
-- BELUM DITERAPKAN. Target: Supabase Control/Akun Kasol
-- hhywrvedlwljawgxzpkq (proyek yang sama dengan katalog/pesanan/CMS).
-- ============================================================================
-- Masalah terbukti audit: anon bisa membaca site_content
-- key like 'ide_bisnis_cms_%' = isi lengkap 40 blueprint (372 bab,
-- 451 SOP, worksheet) termasuk 1 draft. Gerbang Bab 1-2 lama hanya
-- di browser.
--
-- Migrasi ini, dalam satu transaksi:
--   1. Cadangan salinan publik lama ke tabel privat
--      ide_bisnis_cms_public_lockdown_backup (RLS deny, anon
--      dicabut) untuk rollback persis.
--   2. Backfill isi lengkap ke CMS privat
--      ide_bisnis_cms_documents (service_role saja) dari salinan
--      publik, termasuk draft sebagai draft privat, supaya tidak
--      ada isi yang hilang saat publik dipangkas. Baris privat
--      published yang babnya lebih sedikit diperbarui; yang lebih
--      lengkap tidak ditimpa.
--   3. Baris publik draft dihapus; baris tayang dipangkas jadi
--      metadata + Bab 1-2 + worksheet Bab 1-2 + 1 dokumen SOP
--      contoh + metadata dokumen lain (checklistCount Bab 3+
--      dipertahankan). Field di luar whitelist dibuang.
--   4. Trigger guard: publish berikutnya ke site_content
--      ide_bisnis_cms_* otomatis (a) draft tidak ditulis ke
--      publik, (b) isi lengkap yang masuk disimpan dulu ke CMS
--      privat, (c) yang tersimpan di publik selalu terpangkas.
--      Control tidak perlu berubah supaya aman, walau idealnya
--      Control menulis privat penuh + publik terpangkas sendiri.
--   5. Grant anon/authenticated di site_content dibatasi SELECT
--      saja (katalog publik + salinan terpangkas tetap terbaca;
--      tulis hanya service_role lewat proxy Control). Policy
--      SELECT publik yang sudah ada tidak diubah: site_content
--      dipakai bersama situs Control/mitra, dan baris CMS-nya
--      sesudah migrasi ini aman dibaca siapa pun.
--   6. Constraint blueprint_key progress/worksheet/template_edits
--      dilonggarkan dari allowlist 6 ke pola IB-... supaya
--      learning blueprint dinamis (slug dari CMS/katalog) jalan.
--   7. Pemeriksaan akhir: transaksi GAGAL (rollback) bila masih
--      ada baris publik CMS draft / Bab 3+ ber-sections/checklist
--      / dokumen SOP ke-2+ ber-sections.
--
-- URUTAN DEPLOY BATCH YANG AMAN (jangan dibalik):
--   a. Deploy Edge Function ide-bisnis-learning baru dulu
--      (get_paid_content + learning dinamis). Web lama tidak
--      berubah perilaku; function membaca CMS privat/bundled/
--      salinan publik lama yang masih lengkap.
--   b. Deploy web Ide Bisnis batch ini (bundle preview +
--      fetchPaidContent) ke BETA, uji: anon hanya preview,
--      belum bayar ditolak, terverifikasi materi penuh,
--      +Template SOP penuh, gratis materi penuh SOP contoh,
--      draft tidak muncul. Lalu LIVE atas perintah pemilik.
--   c. BARU terapkan migrasi ini. Alasan: web lama mengandalkan
--      salinan publik lengkap untuk pemilik; memangkas sebelum
--      web+function baru live akan mengunci pemilik sah.
--   d. Verifikasi anon sesudah migrasi (query di bawah) +
--      ulangi uji b di LIVE. Pantau publish CMS berikutnya dari
--      Control: baris publik harus tetap terpangkas (trigger).
--
-- ROLLBACK (bila perlu, jalankan manual sebagai satu transaksi):
--   begin;
--   drop trigger if exists ide_bisnis_cms_public_guard
--     on public.site_content;
--   delete from public.site_content
--     where key like 'ide\_bisnis\_cms\_%' escape '\';
--   insert into public.site_content (key, value)
--     select key, value
--     from public.ide_bisnis_cms_public_lockdown_backup;
--   -- Grant tulis anon TIDAK dikembalikan (tidak pernah dibutuhkan
--   -- publik). Constraint IB-... tidak dipersempit lagi bila sudah
--   -- ada baris blueprint dinamis.
--   commit;
--   Catatan: rollback mengembalikan kebocoran isi lengkap ke anon;
--   hanya untuk pemulihan darurat, lalu terapkan lagi migrasi ini.
-- ============================================================================

begin;

-- 1) Cadangan persis salinan publik lama (sekali saja; rerun tidak
--    menimpa cadangan pertama).
create table if not exists public.ide_bisnis_cms_public_lockdown_backup as
  select key, value, now() as backed_up_at
  from public.site_content
  where key like 'ide\_bisnis\_cms\_%' escape '\';
alter table public.ide_bisnis_cms_public_lockdown_backup
  enable row level security;
revoke all on public.ide_bisnis_cms_public_lockdown_backup
  from public, anon, authenticated;

-- Normalisasi nilai site_content yang bisa jsonb objek atau teks
-- JSON (kedua bentuk pernah ada): hasil selalu jsonb dokumen.
create or replace function public.ide_bisnis_cms_normalize_doc(raw jsonb)
returns jsonb
language plpgsql
immutable
as $$
begin
  if raw is null then
    return null;
  end if;
  if jsonb_typeof(raw) = 'string' then
    begin
      return (raw #>> '{}')::jsonb;
    exception when others then
      return null;
    end;
  end if;
  return raw;
end;
$$;

-- Pemangkasan satu dokumen CMS publik.
create or replace function public.ide_bisnis_cms_prune_doc(doc jsonb)
returns jsonb
language plpgsql
immutable
as $$
declare
  content jsonb := coalesce(doc -> 'content', '{}'::jsonb);
  meta jsonb := coalesce(doc -> 'meta', '{}'::jsonb);
  chapters jsonb;
  worksheet jsonb;
  sop jsonb;
  templates jsonb;
  documents jsonb;
  pruned_content jsonb;
  pruned_meta jsonb;
  result jsonb;
begin
  if jsonb_typeof(content) <> 'object' then
    content := '{}'::jsonb;
  end if;
  if jsonb_typeof(meta) <> 'object' then
    meta := '{}'::jsonb;
  end if;

  -- Bab: 1-2 utuh; 3+ metadata saja.
  select coalesce(jsonb_agg(
    case when idx < 2 then ch
    else jsonb_build_object(
      'title', ch -> 'title',
      'subtitle', coalesce(ch -> 'subtitle', '""'::jsonb),
      'summary', coalesce(ch -> 'summary', '""'::jsonb),
      'sections', '[]'::jsonb,
      'documents', coalesce(ch -> 'documents', '[]'::jsonb),
      'checklist', '[]'::jsonb,
      'checklistCount', coalesce(
        ch -> 'checklistCount',
        to_jsonb(jsonb_array_length(
          case when jsonb_typeof(ch -> 'checklist') = 'array'
               then ch -> 'checklist' else '[]'::jsonb end)))
    ) end order by idx), '[]'::jsonb)
  into chapters
  from jsonb_array_elements(
    case when jsonb_typeof(content -> 'chapters') = 'array'
         then content -> 'chapters' else '[]'::jsonb end
  ) with ordinality as t(ch, ord)
  cross join lateral (select (ord - 1)::int as idx) s;

  -- Worksheet: grup Bab 1-2 utuh; bab lain array kosong.
  -- Bentuk array per bab dan objek {"0": [...]} sama-sama dijaga.
  if jsonb_typeof(content -> 'worksheet') = 'array' then
    select coalesce(jsonb_agg(
      case when idx < 2 then groups else '[]'::jsonb end
      order by idx), '[]'::jsonb)
    into worksheet
    from jsonb_array_elements(content -> 'worksheet')
      with ordinality as t(groups, ord)
    cross join lateral (select (ord - 1)::int as idx) s;
  elsif jsonb_typeof(content -> 'worksheet') = 'object' then
    select coalesce(jsonb_object_agg(
      k, case when k in ('0', '1') then v else '[]'::jsonb end),
      '{}'::jsonb)
    into worksheet
    from jsonb_each(content -> 'worksheet') as t(k, v);
  else
    worksheet := '[]'::jsonb;
  end if;

  -- SOP (sop/templates/documents): dokumen pertama contoh utuh,
  -- sisanya metadata tanpa sections.
  select coalesce(jsonb_agg(
    case when idx = 0 then d
    else (d - 'sections') || jsonb_build_object('sections', '[]'::jsonb)
    end order by idx), '[]'::jsonb)
  into sop
  from jsonb_array_elements(
    case when jsonb_typeof(content -> 'sop') = 'array'
         then content -> 'sop' else '[]'::jsonb end
  ) with ordinality as t(d, ord)
  cross join lateral (select (ord - 1)::int as idx) s;

  select coalesce(jsonb_agg(
    case when idx = 0 then d
    else (d - 'sections') || jsonb_build_object('sections', '[]'::jsonb)
    end order by idx), '[]'::jsonb)
  into templates
  from jsonb_array_elements(
    case when jsonb_typeof(content -> 'templates') = 'array'
         then content -> 'templates' else '[]'::jsonb end
  ) with ordinality as t(d, ord)
  cross join lateral (select (ord - 1)::int as idx) s;

  select coalesce(jsonb_agg(
    case when idx = 0 then d
    else (d - 'sections') || jsonb_build_object('sections', '[]'::jsonb)
    end order by idx), '[]'::jsonb)
  into documents
  from jsonb_array_elements(
    case when jsonb_typeof(content -> 'documents') = 'array'
         then content -> 'documents' else '[]'::jsonb end
  ) with ordinality as t(d, ord)
  cross join lateral (select (ord - 1)::int as idx) s;

  -- Whitelist field content + meta: field tak dikenal (berpotensi
  -- isi berbayar/catatan privat) tidak ikut ke publik.
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb)
  into pruned_content
  from jsonb_each(content) as t(k, v)
  where k in ('blueprint', 'estimate', 'estimates', 'seo', 'hpp',
              'calc', 'description');
  pruned_content := pruned_content || jsonb_build_object(
    'chapters', chapters, 'worksheet', worksheet);
  if content ? 'sop' then
    pruned_content := pruned_content ||
      jsonb_build_object('sop', sop);
  end if;
  if content ? 'templates' then
    pruned_content := pruned_content ||
      jsonb_build_object('templates', templates);
  end if;
  if content ? 'documents' then
    pruned_content := pruned_content ||
      jsonb_build_object('documents', documents);
  end if;

  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb)
  into pruned_meta
  from jsonb_each(meta) as t(k, v)
  where k in ('seo', 'hpp', 'estimate', 'estimates', 'image_url',
              'imageUrl', 'description', 'counts', 'chapterCount',
              'sopCount');

  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb)
  into result
  from jsonb_each(doc) as t(k, v)
  where k in ('status', 'description', 'image_url', 'imageUrl',
              'updatedAt', 'estimate', 'estimates', 'seo', 'hpp');
  result := result || jsonb_build_object(
    'content', pruned_content, 'meta', pruned_meta);
  return result;
end;
$$;

-- 2) Backfill isi lengkap ke CMS privat sebelum publik dipangkas.
do $$
declare
  r record;
  doc jsonb;
  v_slug text;
  st text;
begin
  for r in
    select key, value from public.site_content
    where key like 'ide\_bisnis\_cms\_%' escape '\'
  loop
    doc := public.ide_bisnis_cms_normalize_doc(to_jsonb(r.value));
    if doc is null or jsonb_typeof(doc) <> 'object' then
      raise exception
        'lockdown: nilai % tidak bisa dibaca sebagai dokumen CMS, perbaiki dulu', r.key;
    end if;
    v_slug := replace(substr(r.key, length('ide_bisnis_cms_') + 1), '_', '-');
    st := lower(coalesce(doc ->> 'status', ''));
    insert into public.ide_bisnis_cms_documents
      (slug, title, status, content, meta)
    values (
      v_slug,
      coalesce(
        nullif(doc #>> '{content,blueprint,title}', ''),
        nullif(doc #>> '{content,blueprint,name}', ''),
        v_slug),
      case when st in ('tayang', 'tampil', 'published')
           then 'published' else 'draft' end,
      case when jsonb_typeof(doc -> 'content') = 'object'
           then doc -> 'content' else '{}'::jsonb end,
      jsonb_build_object(
        'source', 'lockdown-backfill-2026-12-14',
        'public_key', r.key)
    )
    on conflict (slug) do update
      set content = excluded.content,
          title = excluded.title
      where public.ide_bisnis_cms_documents.status = 'published'
        and excluded.status = 'published'
        and jsonb_array_length(coalesce(
              public.ide_bisnis_cms_documents.content -> 'chapters',
              '[]'::jsonb))
            < jsonb_array_length(coalesce(
              excluded.content -> 'chapters', '[]'::jsonb));
  end loop;
end;
$$;

-- 3) Draft keluar dari publik; tayang dipangkas.
delete from public.site_content
where key like 'ide\_bisnis\_cms\_%' escape '\'
  and lower(coalesce(
        public.ide_bisnis_cms_normalize_doc(to_jsonb(value)) ->> 'status',
        '')) not in ('tayang', 'tampil', 'published');

update public.site_content
set value = public.ide_bisnis_cms_prune_doc(
      public.ide_bisnis_cms_normalize_doc(to_jsonb(value)))
where key like 'ide\_bisnis\_cms\_%' escape '\';

-- 4) Trigger guard publish berikutnya.
create or replace function public.ide_bisnis_cms_public_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  doc jsonb;
  st text;
  v_slug text;
begin
  if NEW.key not like 'ide\_bisnis\_cms\_%' escape '\' then
    return NEW;
  end if;
  doc := public.ide_bisnis_cms_normalize_doc(to_jsonb(NEW.value));
  if doc is null or jsonb_typeof(doc) <> 'object' then
    raise exception
      'dokumen CMS % tidak valid; publish dibatalkan', NEW.key;
  end if;
  st := lower(coalesce(doc ->> 'status', ''));
  if st not in ('tayang', 'tampil', 'published') then
    -- Draft tidak pernah ditulis ke publik. UPDATE yang
    -- mengembalikan status ke draft dilewati: versi tayang
    -- terakhir tetap terbit (perilaku cms-private yang ada).
    return null;
  end if;
  v_slug := replace(substr(NEW.key, length('ide_bisnis_cms_') + 1), '_', '-');
  -- Isi lengkap yang masuk disimpan dulu ke privat, baru
  -- salinan publiknya dipangkas di bawah.
  if jsonb_array_length(coalesce(
       doc #> '{content,chapters}', '[]'::jsonb)) > 2
     and jsonb_array_length(coalesce(
       doc #> '{content,chapters,2,sections}', '[]'::jsonb)) > 0 then
    insert into public.ide_bisnis_cms_documents
      (slug, title, status, content, meta)
    values (
      v_slug,
      coalesce(
        nullif(doc #>> '{content,blueprint,title}', ''),
        nullif(doc #>> '{content,blueprint,name}', ''),
        v_slug),
      'published',
      case when jsonb_typeof(doc -> 'content') = 'object'
           then doc -> 'content' else '{}'::jsonb end,
      jsonb_build_object(
        'source', 'lockdown-trigger-2026-12-14',
        'public_key', NEW.key)
    )
    on conflict (slug) do update
      set content = excluded.content,
          title = excluded.title,
          status = 'published';
  end if;
  NEW.value := public.ide_bisnis_cms_prune_doc(doc);
  return NEW;
end;
$$;

drop trigger if exists ide_bisnis_cms_public_guard
  on public.site_content;
create trigger ide_bisnis_cms_public_guard
  before insert or update on public.site_content
  for each row
  execute function public.ide_bisnis_cms_public_guard();

-- Fungsi guard hanya untuk trigger; anon tidak boleh memanggil
-- fungsi pemangkas/normalisasi langsung.
revoke all on function public.ide_bisnis_cms_public_guard()
  from public, anon, authenticated;
revoke all on function public.ide_bisnis_cms_prune_doc(jsonb)
  from public, anon, authenticated;
revoke all on function public.ide_bisnis_cms_normalize_doc(jsonb)
  from public, anon, authenticated;

-- 5) Anon/authenticated hanya SELECT site_content.
alter table public.site_content enable row level security;
revoke insert, update, delete, truncate, references, trigger
  on public.site_content from public, anon, authenticated;
grant select on public.site_content to anon, authenticated;

-- 6) Learning dinamis: pola kunci IB-... menggantikan allowlist 6.
do $$
declare
  t text;
  c record;
begin
  foreach t in array array[
    'ide_bisnis_progress',
    'ide_bisnis_worksheet_entries',
    'ide_bisnis_template_edits'
  ] loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;
    for c in
      select conname
      from pg_constraint
      where conrelid = ('public.' || t)::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) like '%IB-SNACK-BOX%'
    loop
      execute format(
        'alter table public.%I drop constraint %I', t, c.conname);
    end loop;
    if not exists (
      select 1 from pg_constraint
      where conrelid = ('public.' || t)::regclass
        and conname = t || '_blueprint_key_format'
    ) then
      execute format(
        'alter table public.%I add constraint %I '
        'check (blueprint_key ~ ''^IB-[A-Z0-9][A-Z0-9-]{0,79}$'')',
        t, t || '_blueprint_key_format');
    end if;
  end loop;
end;
$$;

-- 7) Pemeriksaan akhir: gagal = seluruh transaksi rollback.
do $$
declare
  r record;
  doc jsonb;
  bab3 jsonb;
  sop jsonb;
begin
  for r in
    select key, value from public.site_content
    where key like 'ide\_bisnis\_cms\_%' escape '\'
  loop
    doc := public.ide_bisnis_cms_normalize_doc(to_jsonb(r.value));
    if lower(coalesce(doc ->> 'status', ''))
         not in ('tayang', 'tampil', 'published') then
      raise exception 'lockdown gagal: % masih draft di publik', r.key;
    end if;
    bab3 := doc #> '{content,chapters,2}';
    if bab3 is not null
       and (jsonb_array_length(coalesce(
              bab3 -> 'sections', '[]'::jsonb)) > 0
            or jsonb_array_length(coalesce(
              bab3 -> 'checklist', '[]'::jsonb)) > 0) then
      raise exception
        'lockdown gagal: % Bab 3 masih lengkap di publik', r.key;
    end if;
    sop := coalesce(doc #> '{content,sop}',
                    doc #> '{content,templates}',
                    doc #> '{content,documents}');
    if sop is not null and jsonb_typeof(sop) = 'array'
       and jsonb_array_length(sop) > 1
       and jsonb_array_length(coalesce(
             sop -> 1 -> 'sections', '[]'::jsonb)) > 0 then
      raise exception
        'lockdown gagal: % SOP ke-2 masih lengkap di publik', r.key;
    end if;
  end loop;
end;
$$;

commit;

-- Verifikasi sesudah commit (jalankan manual, baca saja):
--   select key,
--     public.ide_bisnis_cms_normalize_doc(to_jsonb(value)) ->> 'status'
--       as status,
--     jsonb_array_length(coalesce(
--       public.ide_bisnis_cms_normalize_doc(to_jsonb(value))
--         #> '{content,chapters}', '[]'::jsonb)) as bab,
--     jsonb_array_length(coalesce(
--       public.ide_bisnis_cms_normalize_doc(to_jsonb(value))
--         #> '{content,chapters,2,sections}', '[]'::jsonb))
--       as sections_bab3
--   from public.site_content
--   where key like 'ide\_bisnis\_cms\_%' escape '\'
--   order by key;
--   -- Semua status tayang/tampil/published, sections_bab3 = 0.
--   select count(*) from public.site_content
--   where key = 'ide_bisnis_catalog';  -- katalog publik tetap ada
