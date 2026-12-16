-- Status eksekusi Grow Up pencari kerja sampingan, keputusan nobi 2026-12-14.
-- Penanda per entri: belum / sudah_dibalas, ditandai manual oleh nobi atau
-- otomatis hanya saat link postingan dibuka/dilihat; menyalin saran balasan
-- tidak mengubah status (nilai lama 'otomatis_salin' sisa trigger lama).
-- Yang sudah dibalas jangan diangkat lagi: riset berkala wajib dedupe
-- terhadap daftar entri yang sudah ada dan daftar sudah dibalas di tabel
-- ini; link berstatus sudah_dibalas dilewati, tidak dimasukkan lagi sebagai
-- entri baru, dan statusnya tidak direset. Lihat 16-grow-up-pencari-kerja.md.
-- Identitas entri adalah link postingannya (unik di daftar riset), jadi
-- status tetap menempel walau daftar snapshot di kode diperbarui.
-- Entri tanpa baris di tabel ini berarti belum dibalas.
-- Idempoten: aman dijalankan ulang.

create table if not exists public.grow_up_job_seeker_status (
  link text primary key check (
    link = btrim(link)
    and char_length(link) between 1 and 2048
    and link ~ '^https?://[^[:space:]]+$'
  ),
  status text not null default 'belum'
    check (status in ('belum', 'sudah_dibalas')),
  marked_via text
    check (marked_via is null or marked_via in ('manual', 'otomatis_salin', 'otomatis_buka_link')),
  marked_at timestamptz,
  catatan text check (catatan is null or char_length(catatan) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status = 'belum' and marked_via is null and marked_at is null)
    or (status = 'sudah_dibalas' and marked_via is not null and marked_at is not null)
  )
);

create index if not exists grow_up_job_seeker_status_status_idx
  on public.grow_up_job_seeker_status (status);

comment on table public.grow_up_job_seeker_status is 'Penanda eksekusi Grow Up pencari kerja per link postingan; entri tanpa baris berarti belum dibalas. Baca/tulis hanya jalur admin Control service_role.';
comment on column public.grow_up_job_seeker_status.link is 'Link postingan pencari kerja, identitas entri dari daftar riset.';
comment on column public.grow_up_job_seeker_status.status is 'belum atau sudah_dibalas.';
comment on column public.grow_up_job_seeker_status.marked_via is 'manual, otomatis_salin (saran balasan dicopy), atau otomatis_buka_link (link postingan dibuka); kosong bila belum.';
comment on column public.grow_up_job_seeker_status.marked_at is 'Waktu ditandai sudah_dibalas; kosong bila belum.';

alter table public.grow_up_job_seeker_status enable row level security;
revoke all on public.grow_up_job_seeker_status from anon, authenticated;
grant select, insert, update, delete on public.grow_up_job_seeker_status to service_role;
