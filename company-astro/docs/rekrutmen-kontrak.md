# Kontrak rekrutmen Company ↔ Control

## Slot foto (data-driven, tanpa deploy konten)
- Hero beranda: `settings.hero_photo {url}`
- About + avatar Visi-Misi: `settings.owner_photo {url}` (cadangan `biz_info.ownerPhotoUrl`, lalu `about.founder.portrait`)
- Rekrutmen: `site_content.rekrutmen.foto` (URL atau `{url}`) → `settings.rekrutmen_photo {url}` → fallback `hero_photo`.
  Catatan: key settings baru butuh policy RLS baca anon seperti hero_photo; jalur site_content sudah terbaca.

## Lowongan
- Sumber: Control menu Pegawai → `job_openings`, tayang bila `status='tayang'` (form Control "Dibuka"), dalam jendela opens/closes.
- Company membaca REST `job_openings?status=eq.tayang` (RLS tayang, SQL belum dijalankan);
  cadangan `site_content.rekrutmen.lowongan[]` bentuk sama (judul/departemen/lokasi/tipe/deskripsi/syarat/kuota/dibuka/ditutup).
- Kebutuhan Control: form lowongan belum punya syarat/kuota/tanggal buka-tutup/departemen terpetakan — tambah field itu agar detail lengkap.

## Kirim CV
- Form Company per lowongan + spontan → `POST /api/kirim-cv` multipart nama/wa/email/posisi/pesan/cv PDF ≤5MB (magic bytes dicek).
- Server unggah bucket privat `cv-pelamar` path `yyyy/mm/<uuid>-<berkas>.pdf`, insert `job_applications` (nama, wa, email, posisi, pesan, cv_path, job_opening_id, kode_lacak generate server, global_identity_id pemilik bila login) status `baru`
  (kontrak `control/docs/job-applications-schema.sql`, belum dijalankan → endpoint menjawab 503 jujur).
- Admin Control: list/update status/catatan + signed URL CV (`/api/job-applications`).

## Status pelamar — Cek Lamaran (kode sistem / profil login)
- Tahap: baru → dilihat → wawancara → diterima/ditolak.
- Kirim CV: server menggenerate kode lamaran SINGKAT 8 karakter
  `kode_singkat` (abjad tanpa 0/O/1/I/L, tampil `XXXX-XXXX`, unik
  dikunci indeks database, bentrok digenerate ulang) dan wajib
  menyimpannya; kode itu ditampilkan ke pelamar sekali saat kirim.
  `kode_lacak` UUID tetap disimpan sebagai kunci internal/legacy.
  Login Akun Kasol: JWT diverifikasi, insert memakai JWT pemilik dan
  `job_applications.global_identity_id` = auth.uid. Tanpa login gid
  selalu null. Token tidak sah ditolak 401, tidak ada fallback
  melepas gid/kode diam-diam.
- Cek Lamaran login: RPC `lamaran_saya()` (JWT user) hanya lamaran
  `global_identity_id = auth.uid()`, tampil daftar posisi/tanggal/status.
- Cek Lamaran tanpa login: HANYA kode singkat 8 karakter dari sistem
  (`POST /api/status-lamaran {kode_singkat}`, tanda hubung/huruf
  kecil diterima) → RPC `cek_lamaran_kode_singkat(p_kode_singkat)`
  mengembalikan satu lamaran; kode UUID lama tetap diterima via
  RPC `cek_lamaran_kode`. Batas tebak 30 percobaan/10 menit/IP.
  (posisi/tanggal/status, tanpa kode/WA/email/CV). Cari nama/nomor WA
  publik tidak ada dan ditolak (keputusan Amin 18 Des 2026); fungsi
  lama `daftar_lamaran_profil`/`cek_status_lamaran(kode,wa)` di-drop
  di SQL usulan.
- Kunci insert (RLS di SQL usulan): anon hanya gid null, login hanya
  gid sendiri; status/catatan/jadwal/pegawai tidak bisa diisi pengirim.
- SQL: docs/sql/rekrutmen-publik.sql bagian 2–4, belum dijalankan
  produksi; selama itu endpoint cek/kirim menjawab 503 jujur.
