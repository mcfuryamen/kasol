-- ============================================================
-- Kuota salinan edit Template SOP Ide Bisnis
-- Workstream keamanan D, 2026-12-14. BELUM DITERAPKAN — terapkan
-- manual ke Supabase Control atas perintah pemilik, sesudah
-- memeriksa baris existing yang melampaui batas (query di bawah).
--
-- Masalah sebelum migrasi ini (docs/ide-bisnis-template-edits.
-- migration.sql): satu-satunya batas adalah content <= 1 MiB per
-- baris dan unik (gid, blueprint_key, document_id). document_id
-- bebas pola ^[a-z0-9][a-z0-9-]{0,79}$, jadi akun berhak editor
-- bisa membuat baris tanpa batas dengan mengarang document_id —
-- penyimpanan server tidak terkuota per akun.
--
-- Batas yang ditegakkan trigger (hanya baris BARU; update salinan
-- yang sudah ada selalu boleh supaya pengguna lama tidak terkunci):
--   * maks 25 dokumen per akun per blueprint
--     (SOP nyata 7–15 dokumen/blueprint, jadi ini longgar);
--   * maks 150 dokumen per akun total;
--   * maks 4 MiB total content per akun;
--   * content per baris maks 256 KiB untuk tulisan baru/update
--     (check NOT VALID: baris lama >256 KiB tidak menggagalkan
--     migrasi, tapi tulisan berikutnya wajib di bawah batas).
-- Pelanggaran melempar SQLSTATE P0001 'template_edit_quota_exceeded'
-- supaya Edge Function bisa memetakannya ke error kuota yang jelas
-- (patch instruction di docs/keamanan-ide-bisnis-d.md §4).
--
-- Advisory lock per akun menyerialkan insert bersamaan supaya dua
-- request paralel tidak sama-sama lolos hitungan.
-- ============================================================

begin;

-- Batas per baris untuk tulisan baru (baris lama tidak divalidasi ulang).
alter table public.ide_bisnis_template_edits
  add constraint ide_bisnis_template_edits_content_quota
  check (char_length(content::text) <= 262144) not valid;

create or replace function public.ide_bisnis_template_edits_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_per_blueprint integer;
  v_total integer;
  v_bytes bigint;
begin
  -- Update salinan existing selalu boleh (kuota hanya untuk baris baru).
  -- Upsert Edge Function (ON CONFLICT DO UPDATE) menembakkan trigger
  -- INSERT juga, jadi keberadaan kunci unik yang sama = update.
  if tg_op = 'UPDATE' then
    return new;
  end if;
  if exists (
    select 1 from public.ide_bisnis_template_edits
    where global_identity_id = new.global_identity_id
      and blueprint_key = new.blueprint_key
      and document_id = new.document_id
  ) then
    return new;
  end if;

  perform pg_advisory_xact_lock(
    hashtext('ide_bisnis_template_edits:' || new.global_identity_id));

  select
    count(*) filter (where blueprint_key = new.blueprint_key),
    count(*),
    coalesce(sum(char_length(content::text)), 0)
  into v_per_blueprint, v_total, v_bytes
  from public.ide_bisnis_template_edits
  where global_identity_id = new.global_identity_id;

  if v_per_blueprint >= 25
     or v_total >= 150
     or v_bytes + char_length(new.content::text) > 4194304 then
    raise exception 'template_edit_quota_exceeded' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists ide_bisnis_template_edits_quota_trg
  on public.ide_bisnis_template_edits;
create trigger ide_bisnis_template_edits_quota_trg
  before insert or update on public.ide_bisnis_template_edits
  for each row execute function public.ide_bisnis_template_edits_quota();

commit;

-- Periksa dulu sebelum menerapkan (SQL editor pemilik): akun yang
-- sudah melampaui kuota baris baru / baris content > 256 KiB.
-- select global_identity_id, count(*) as dokumen,
--        sum(char_length(content::text)) as total_char,
--        max(char_length(content::text)) as terbesar
-- from public.ide_bisnis_template_edits
-- group by global_identity_id
-- having count(*) > 150 or sum(char_length(content::text)) > 4194304
--     or max(char_length(content::text)) > 262144;
