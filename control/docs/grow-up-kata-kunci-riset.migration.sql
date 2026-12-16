-- Kata kunci riset Grow Up (pencari kerja/kerja sampingan) + promosi mitra, keputusan nobi 2026-12-14.
-- Sumber: ~/workspace/your_files/daftar-pencari-kerja-sampingan.md, bagian "Kata kunci yang dipakai";
-- kategori promosi_mitra dari ~/workspace/your_files/template-balasan-growup-mitra.md.
-- Idempoten: aman dijalankan ulang; frasa sama pada kategori berbeda dipertahankan sebagai asal riset berbeda.

create table if not exists public.grow_up_research_keywords (
  id uuid primary key default gen_random_uuid(),
  kategori text not null check (kategori in ('riset_pertama','riset_kedua_persis','riset_kedua_variasi','riset_ketiga','riset_keempat','riset_kelima','riset_keenam','riset_ketujuh','riset_kesebelas','riset_kedua_belas','riset_ketiga_belas','pola_pencarian_web','promosi_mitra')),
  frasa text not null check (char_length(btrim(frasa)) between 1 and 300),
  sumber text not null default 'daftar-pencari-kerja-sampingan.md',
  tanggal_riset date not null default date '2026-12-14',
  aktif boolean not null default true,
  catatan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists grow_up_research_keywords_kategori_frasa_uidx
  on public.grow_up_research_keywords (kategori, lower(btrim(frasa)));

comment on table public.grow_up_research_keywords is 'Kata kunci riset Grow Up agar riset berikutnya memakai lagi frasa yang sama; baca/tulis hanya jalur admin Control service_role.';
-- Untuk tabel yang sudah ada sebelum kategori promosi_mitra/riset_ketiga/riset_keempat/riset_kelima/riset_keenam/riset_ketujuh/riset_kesebelas/riset_kedua_belas/riset_ketiga_belas: lebarkan constraint-nya.
alter table public.grow_up_research_keywords drop constraint if exists grow_up_research_keywords_kategori_check;
alter table public.grow_up_research_keywords add constraint grow_up_research_keywords_kategori_check
  check (kategori in ('riset_pertama','riset_kedua_persis','riset_kedua_variasi','riset_ketiga','riset_keempat','riset_kelima','riset_keenam','riset_ketujuh','riset_kesebelas','riset_kedua_belas','riset_ketiga_belas','pola_pencarian_web','promosi_mitra'));

comment on column public.grow_up_research_keywords.kategori is 'riset_pertama, riset_kedua_persis, riset_kedua_variasi, riset_ketiga, riset_keempat, riset_kelima, riset_keenam, riset_ketujuh, riset_kesebelas, riset_kedua_belas, riset_ketiga_belas, pola_pencarian_web, atau promosi_mitra.';
comment on column public.grow_up_research_keywords.frasa is 'Frasa pencarian persis dari catatan riset.';

alter table public.grow_up_research_keywords enable row level security;
revoke all on public.grow_up_research_keywords from anon, authenticated;
grant select, insert, update, delete on public.grow_up_research_keywords to service_role;

insert into public.grow_up_research_keywords (kategori, frasa, catatan) values
  ('riset_pertama','cari part time Solo',null),
  ('riset_pertama','loker part time Solo',null),
  ('riset_pertama','cari kerja sampingan',null),
  ('riset_pertama','penghasilan tambahan',null),
  ('riset_pertama','cari kerja Solo Raya',null),
  ('riset_pertama','variasi jam sore–malam/weekend','Variasi jam pada riset pertama.'),
  ('riset_kedua_persis','butuh kerjaan',null),
  ('riset_kedua_persis','info loker Solo',null),
  ('riset_kedua_persis','kerja dari rumah',null),
  ('riset_kedua_persis','freelance Solo',null),
  ('riset_kedua_persis','cari kerjaan tambahan',null),
  ('riset_kedua_persis','butuh penghasilan tambahan',null),
  ('riset_kedua_persis','loker Sukoharjo',null),
  ('riset_kedua_persis','part time Sukoharjo',null),
  ('riset_kedua_persis','kerja sampingan mahasiswa',null),
  ('riset_kedua_persis','cari cuan tambahan',null),
  ('riset_kedua_persis','open freelance Solo',null),
  ('riset_kedua_persis','butuh part time',null),
  ('riset_kedua_variasi','butuh kerjaan Solo/part time',null),
  ('riset_kedua_variasi','lagi butuh kerjaan',null),
  ('riset_kedua_variasi','info loker Surakarta part time',null),
  ('riset_kedua_variasi','cari kerja dari rumah',null),
  ('riset_kedua_variasi','saya lagi cari kerja',null),
  ('riset_kedua_variasi','ada info kerjaan dong',null),
  ('riset_kedua_variasi','pengen kerja part time',null),
  ('riset_kedua_variasi','cari kerja Solo siap kerja',null),
  ('riset_kedua_variasi','saya mencari pekerjaan di Solo',null),
  ('riset_kedua_variasi','open jasa freelance Indonesia',null),
  ('riset_kedua_variasi','saya open freelance',null),
  ('riset_kedua_variasi','ibu rumah tangga cari penghasilan tambahan',null),
  ('riset_kedua_variasi','IRT butuh penghasilan tambahan dari rumah',null),
  ('riset_kedua_variasi','mahasiswa cari part time Solo',null),
  ('riset_kedua_variasi','saya nganggur butuh kerja',null),
  ('riset_kedua_variasi','fresh graduate cari kerja Solo',null),
  ('riset_kedua_variasi','ada loker part time Solo',null),
  ('riset_kedua_variasi','kerja sampingan Solo saya',null),
  ('riset_kedua_variasi','cari kerja sampingan Solo',null),
  ('riset_kedua_variasi','butuh part time Sukoharjo',null),
  ('riset_kedua_variasi','cari loker Sukoharjo Solo Raya',null),
  ('riset_kedua_variasi','butuh kerja Sukoharjo',null),
  ('riset_kedua_variasi','aku cari kerja sampingan',null),
  ('riset_kedua_variasi','saya butuh kerja part time',null),
  ('riset_kedua_variasi','cari kerja tambahan malam hari',null),
  ('riset_kedua_variasi','info loker buat saya Sukoharjo',null),
  ('riset_kedua_variasi','cari part time Solo',null),
  ('riset_kedua_variasi','butuh kerja sampingan',null),
  ('riset_kedua_variasi','info loker Sukoharjo saya cari kerja',null),
  ('riset_kedua_variasi','cari kerja Sukoharjo siap kerja',null),
  ('riset_kedua_variasi','cari kerjaan tambahan Solo Raya',null),
  ('riset_kedua_variasi','mahasiswa cari kerja sampingan',null),
  ('riset_kedua_variasi','info loker part time Solo dong mahasiswa',null),
  ('riset_kedua_variasi','butuh info loker parttime Solo pelajar',null),
  ('riset_kedua_variasi','cari kerja part time Solo Raya',null),
  ('riset_kedua_variasi','open jasa freelance Solo content creator',null),
  ('riset_kedua_variasi','open freelance content creator Solo Sragen',null),
  ('riset_kedua_variasi','siap freelance Solo DM portfolio',null),
  ('pola_pencarian_web','site:threads.com, site:facebook.com/groups, site:tiktok.com, site:instagram.com dengan frasa di atas','Pola pencarian web riset kedua.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('promosi_mitra','program mitra','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','affiliate tanpa modal','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','sebar kode dapat fee','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','penghasilan tambahan dari HP','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','kerja sampingan online','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','mitra referral','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','cuan dari rumah','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','affiliate UMKM','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','komisi penjualan','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.'),
  ('promosi_mitra','fee referral','template-balasan-growup-mitra.md',date '2026-12-14',true,'Kata kunci promosi mitra untuk riset berikutnya.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

-- Riset ketiga (run 14 Des 2026 11:52 WIB): 10 variasi kata kunci baru.
insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('riset_ketiga','cari kerja Karanganyar part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB.'),
  ('riset_ketiga','butuh kerjaan Sukoharjo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB.'),
  ('riset_ketiga','cari part time Boyolali Klaten','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB.'),
  ('riset_ketiga','cari kerja Sragen Wonogiri','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB.'),
  ('riset_ketiga','butuh kerjaan Semarang','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB.'),
  ('riset_ketiga','cari kerja tambahan Jawa Tengah','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB.'),
  ('riset_ketiga','saya lagi cari kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB.'),
  ('riset_ketiga','nganggur butuh kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB.'),
  ('riset_ketiga','cari part time Solo mahasiswa','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB (Instagram).'),
  ('riset_ketiga','butuh kerjaan Solo part time mahasiswa','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset ketiga 14 Des 2026 11:52 WIB (TikTok).')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

-- Riset keempat (14 Des 2026, semua kanal): 40 frasa/pola baru.
insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('riset_keempat','cari kerja Klaten part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','butuh kerjaan Boyolali','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','cari part time Sragen','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','butuh penghasilan tambahan Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','butuh kerjaan Boyolali saya cari kerja','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','cari kerja Wonogiri butuh kerjaan','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','cari part time Sragen saya butuh','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','nganggur butuh kerja Semarang saya','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','cari kerja Wonogiri part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','butuh penghasilan tambahan Solo saya','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','cari cuan tambahan Solo mahasiswa','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','kerja sampingan mahasiswa Solo cari','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Facebook/Threads.'),
  ('riset_keempat','site:facebook.com/groups dan site:threads.com dengan frasa riset keempat','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian web Facebook/Threads riset keempat.'),
  ('riset_keempat','aku butuh kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','info kerja dong Surakarta','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','siap kerja Solo part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','open jasa freelance Solo Raya','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','nganggur butuh kerja Surakarta','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','freelance Solo open jasa','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','info loker kak Semarang/Demak/Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','info loker Solo dong','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','butuh cuan mahasiswa Solo Semarang','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','aku lagi cari kerja Solo Semarang','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat Instagram/TikTok; 0 entri bersih.'),
  ('riset_keempat','site:linkedin.com/posts "cari kerja"/"open to work"/"#OpenToWork"/"sedang mencari pekerjaan"/"aktif mencari peluang kerja"/"mencari peluang kerja baru" Solo/Surakarta/Sukoharjo/Karanganyar/Semarang/Jawa Tengah','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian LinkedIn riset keempat; hasil 3 entri.'),
  ('riset_keempat','site:linkedin.com/in "Open to Work" "Surakarta, Jawa Tengah"','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian LinkedIn riset keempat; hasil 3 entri.'),
  ('riset_keempat','site:linkedin.com/in "looking for new opportunities" Surakarta/Sukoharjo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian LinkedIn riset keempat; hasil 3 entri.'),
  ('riset_keempat','site:x.com dan site:twitter.com dengan frasa riset keempat','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian X riset keempat; 0 entri terverifikasi.'),
  ('riset_keempat','cari kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','butuh kerjaan Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','part time Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','kerja sampingan Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','penghasilan tambahan Solo/Sukoharjo/Jawa Tengah','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','#OpenToWork Solo/Surakarta/Semarang','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','butuh part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','freelance Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','mencari pekerjaan Sukoharjo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','lagi cari kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat X; 0 entri terverifikasi.'),
  ('riset_keempat','grup WhatsApp loker Solo Raya','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat WhatsApp Business; 0 entri, tidak bergabung ke grup.'),
  ('riset_keempat','site:chat.whatsapp.com loker Solo/kerja sampingan/part time Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian WhatsApp Business riset keempat; 0 entri.'),
  ('riset_keempat','komunitas grup lowongan kerja Solo Sukoharjo Jawa Tengah','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keempat WhatsApp Business; 0 entri, tidak bergabung ke grup.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('riset_kelima','lagi nyari kerja Solo part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','butuh kerjaan dong Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','siap kerja apa saja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','cari kerja harian Solo Raya','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','butuh pemasukan tambahan Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','lagi nyari kerja Solo siap kerja','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','cari kerja harian Sukoharjo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','siap kerja apa saja Karanganyar','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','butuh pemasukan tambahan Jawa Tengah','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','aku butuh part time Klaten','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','info part time dong Karanganyar','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','aku lagi cari kerja Semarang','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','butuh kerjaan Boyolali part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','cari sampingan mahasiswa Surakarta','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','nyari kerjaan Semarang siap kerja','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','butuh kerjaan Klaten saya','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','cari kerja harian Boyolali','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','siap kerja apa saja Sragen','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','lagi nganggur cari kerja Wonogiri','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','nyari kerjaan Purwokerto siap kerja','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','butuh kerjaan Kudus saya cari','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','cari kerja harian Tegal Pekalongan','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','siap kerja apa saja Magelang Salatiga','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','lagi nganggur cari kerja Cilacap','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','aku butuh part time Semarang','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','info part time dong Purwokerto','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','aku lagi cari kerja Kudus','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','butuh kerjaan Salatiga part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','open freelance Semarang jasa','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset kelima Threads/Facebook/Instagram.'),
  ('riset_kelima','site:tiktok.com "butuh kerjaan" Solo/Sukoharjo/Semarang part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian TikTok riset kelima; 0 entri bersih.'),
  ('riset_kelima','site:linkedin.com/posts "sedang mencari pekerjaan" Surakarta/Solo/Semarang/Jawa Tengah','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian LinkedIn riset kelima; 0 entri bersih.'),
  ('riset_kelima','site:x.com "cari part time" Solo/Sukoharjo/Semarang/Klaten','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Pola pencarian X riset kelima; 0 entri terverifikasi.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

-- Riset keenam (14 Des 2026 23:52 WIB): 8 frasa baru; X ditolak 403, Instagram/TikTok/LinkedIn 0 entri bersih.
insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('riset_keenam','siap part time Solo pengalaman waiter','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keenam 14 Des 2026 23:52 WIB.'),
  ('riset_keenam','kontrak habis cari freelance Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keenam 14 Des 2026 23:52 WIB.'),
  ('riset_keenam','info freelance Solo mahasiswa farmasi','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keenam 14 Des 2026 23:52 WIB.'),
  ('riset_keenam','butuh sampingan Solo sore malam','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keenam 14 Des 2026 23:52 WIB.'),
  ('riset_keenam','cari kerja Magelang siap kerja apa saja','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keenam 14 Des 2026 23:52 WIB.'),
  ('riset_keenam','butuh kerjaan Purwokerto part time','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keenam 14 Des 2026 23:52 WIB.'),
  ('riset_keenam','lagi nyari kerja Kudus Pati','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keenam 14 Des 2026 23:52 WIB.'),
  ('riset_keenam','siap kerja harian Tegal Pekalongan','daftar-pencari-kerja-sampingan.md',date '2026-12-14',true,'Riset keenam 14 Des 2026 23:52 WIB.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

-- Riset ketujuh (15 Des 2026 05:52 WIB): 4 frasa baru; X 403, 0 kandidat X terverifikasi.
insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('riset_ketujuh','part time liburan sekolah Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-15',true,'Riset ketujuh 15 Des 2026 05:52 WIB.'),
  ('riset_ketujuh','part time libur kuliah Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-15',true,'Riset ketujuh 15 Des 2026 05:52 WIB.'),
  ('riset_ketujuh','marketing freelance Solo Raya tambahan pemasukan','daftar-pencari-kerja-sampingan.md',date '2026-12-15',true,'Riset ketujuh 15 Des 2026 05:52 WIB.'),
  ('riset_ketujuh','butuh kerjaan kuli kenek Kudus merantau','daftar-pencari-kerja-sampingan.md',date '2026-12-15',true,'Riset ketujuh 15 Des 2026 05:52 WIB.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

-- Riset kesebelas (16 Des 2026 05:52 WIB): 11 variasi kata kunci orang-pertama baru.
insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('riset_kesebelas','aku butuh part time Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','info part time dong Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','saya siap kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','saya butuh kerjaan Sukoharjo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','saya cari kerja Semarang siap kerja','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','butuh kerjaan harian Semarang saya','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','cari kerja Purwokerto siap kerja saya','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','butuh kerjaan Klaten saya cari','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','cari part time Boyolali saya','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','aku cari kerja Karanganyar','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.'),
  ('riset_kesebelas','butuh part time Sukoharjo saya','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kesebelas 16 Des 2026 05:52 WIB; variasi orang-pertama.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

-- Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama. 13 variasi kata kunci orang-pertama.
insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('riset_kedua_belas','aku lagi cari kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','saya butuh kerjaan Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','info part time dong Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','saya siap kerja Sukoharjo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','aku butuh part time Klaten Karanganyar','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','saya cari kerja Semarang butuh','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','lagi nganggur butuh kerja Jawa Tengah','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','open jasa freelance Solo DM','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','saya cari kerja Purwokerto butuh','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','aku butuh kerjaan Kudus Pati','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','saya siap kerja Magelang Salatiga','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','info loker dong saya cari kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.'),
  ('riset_kedua_belas','siap berangkat kerja Solo mess','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset kedua belas 16 Des 2026 11:52 WIB; variasi orang-pertama.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();

-- Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama. 16 variasi kata kunci orang-pertama.
insert into public.grow_up_research_keywords (kategori, frasa, sumber, tanggal_riset, aktif, catatan) values
  ('riset_ketiga_belas','aku lagi cari kerja Solo butuh','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','saya siap kerja apa saja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','info part time dong Solo mahasiswa','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','lagi nganggur butuh kerja Solo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','butuh kerjaan harian Semarang saya','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','saya cari kerja Purwokerto butuh','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','aku butuh part time Klaten','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','siap berangkat kerja mess Jawa Tengah saya','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','saya cari kerja Solo siap berangkat','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','butuh kerjaan saya Solo Raya harian','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','cari kerja tambahan sore malam Solo saya','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','info loker dong saya cari kerja Sukoharjo','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','saya cari kerja Tegal Pekalongan butuh','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','aku butuh kerjaan Magelang Salatiga','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','cari kerja harian Kudus Pati saya','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.'),
  ('riset_ketiga_belas','butuh part time Purwokerto saya cari','daftar-pencari-kerja-sampingan.md',date '2026-12-16',true,'Riset ketiga belas 16 Des 2026 17:52 WIB; variasi orang-pertama.')
on conflict (kategori, lower(btrim(frasa))) do update
  set sumber = excluded.sumber,
      tanggal_riset = excluded.tanggal_riset,
      aktif = true,
      catatan = excluded.catatan,
      updated_at = now();
