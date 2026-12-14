# Panduan agen — repo KASOL

Sebelum memeriksa atau mengubah aplikasi klien, baca `CONTEXT.md`. File tersebut adalah sumber aturan dan keputusan ekosistem; dokumen ini hanya peta kerja dan tidak menggantikannya. Untuk alur rilis, baca `DEPLOYMENT.md` serta panduan khusus aplikasi terkait.

## Batas kerja

- Kerjakan hanya lingkup yang diminta. Temuan di luar lingkup dilaporkan sebagai saran; jangan memperbaikinya sendiri.
- Jangan menghapus, menimpa, atau merapikan perubahan yang sudah ada tanpa memastikan pemiliknya dan cakupannya.
- Jangan menampilkan, menyalin, atau memasukkan nilai rahasia ke berkas yang dapat dikirim. Saat menginventarisasi env, catat nama variabel dan jenisnya saja.
- Jangan menganggap catatan di `docs/STATUS-LIVE.md` masih berlaku tanpa pemeriksaan baru. Beri tanggal dan bukti pada setiap pembaruan status.
- Jangan mengubah port yang tercatat dalam `CONTEXT.md`, termasuk konflik port 8088, tanpa keputusan pemilik.
- Jangan menghapus atau mengubah status folder placeholder hanya berdasarkan ukurannya atau karena belum memiliki source.
- Tabel/kolom Supabase yang dibutuhkan tapi belum ada: langsung bikin, tanpa menunggu izin terpisah — tapi cek dulu benar-benar belum ada (skema live) agar tidak dobel (keputusan pemilik 2026-12-14). Izin ini hanya untuk membuat tabel/kolom; push/deploy aplikasi tetap butuh izin eksplisit terpisah.
- Grow Up pencari kerja (keputusan pemilik 2026-12-14): yang sudah pernah dibalas jangan diangkat lagi. Riset berkala wajib dedupe terhadap daftar entri yang sudah ada **dan** daftar sudah dibalas di Supabase `grow_up_job_seeker_status` (identitas = link postingan, `status='sudah_dibalas'` dilewati dan tidak direset); entri sudah dibalas tidak tampil di daftar aktif Control, hanya lewat filter arsip. Rincian: `control/docs/16-grow-up-pencari-kerja.md`.
- Data katalog ikut Supabase apa adanya, jangan hardcoded (keputusan pemilik 2026-12-14): harga, status jual/tampil, nama produk, dan pengecualian produk tertentu tidak ditulis sebagai nilai tetap di kode. Produk **dijual/tayang hanya bila ketiga status Supabase valid sekaligus**: `products.status` Tayang (`live`), `products.visible=true` (Tampil di katalog), dan `products.active=true` (Produk aktif). `products.price_label` kosong hanya berarti harga katalog belum ditetapkan — **bukan** penentu pengembangan/belum dijual, bukan gratis, dan jangan diberi label “Gratis” kecuali memang tertulis begitu di Supabase. Kalau data Supabase berubah, tampilan harus ikut berubah sesudah data dimuat ulang.

## Git dan rilis

- Jangan menjalankan `git add`, commit, atau push tanpa perintah eksplisit pemilik.
- LIVE memerlukan perintah eksplisit tersendiri untuk setiap rilis. Perubahan kode, persetujuan perbaikan, atau rilis BETA bukan izin untuk rilis LIVE.
- Kerja lokal dulu dan batch; "lokal" = preview yang terlihat pemilik. Push tidak memicu deploy (2026-12-13): `git.deploymentEnabled: false` di `vercel.json` semua root folder, deploy hanya via hook `manual-main` per proyek atas perintah pemilik. Jangan disconnect Git, jangan `github.enabled: false`, Ignored Build Step Automatic.
- Pekerjaan proyek dari sesi utama wajib dikabarkan konteksnya ke sesi proyek terkait agar sesi itu tidak ngelantur (2026-12-13).
- Sebelum perubahan yang berdampak luas, jelaskan bukti, rencana, risiko, dan tunggu keputusan pemilik.
- Sebelum rilis, ikuti `DEPLOYMENT.md` dan aturan rilis dalam `CONTEXT.md`; periksa perubahan, pola rahasia, drift mirror, versi/cache, serta vendor yang wajib ikut dikirim.

## Peta dokumentasi

- `CONTEXT.md` — standar, port, dan keputusan ekosistem yang berlaku.
- `DEPLOYMENT.md` — alur deploy dan rilis.
- `docs/README.md` — indeks dokumentasi.
- `docs/INVENTARI-APPS.md` — inventaris aplikasi, berbasis bukti lokal; bukan audit kode penuh.
- `docs/INVENTARI-INFRA.md` — inventaris migrasi, env, deploy, dan batas verifikasi.
- `docs/KEADAAN-REPO-A1.md` — catatan kebersihan root A1 dan validasi pemindahan.
- `docs/STATUS-LIVE.md` — catatan yang cepat basi; status lama wajib diverifikasi ulang sebelum dikutip.

`AGENTS.md` di folder aplikasi berisi konteks setempat. Jika ada perbedaan, jangan menyimpulkan kebijakan baru: rujuk keputusan pemilik dan sumber aturan yang ditunjuk.
