# Panduan agen — repo KASOL

Sebelum memeriksa atau mengubah aplikasi klien, baca `CONTEXT.md`. File tersebut adalah sumber aturan dan keputusan ekosistem; dokumen ini hanya peta kerja dan tidak menggantikannya. Untuk alur rilis, baca `DEPLOYMENT.md` serta panduan khusus aplikasi terkait.

## Batas kerja

- Kerjakan hanya lingkup yang diminta. Temuan di luar lingkup dilaporkan sebagai saran; jangan memperbaikinya sendiri.
- Jangan menghapus, menimpa, atau merapikan perubahan yang sudah ada tanpa memastikan pemiliknya dan cakupannya.
- Jangan menampilkan, menyalin, atau memasukkan nilai rahasia ke berkas yang dapat dikirim. Saat menginventarisasi env, catat nama variabel dan jenisnya saja.
- Jangan menganggap catatan di `docs/STATUS-LIVE.md` masih berlaku tanpa pemeriksaan baru. Beri tanggal dan bukti pada setiap pembaruan status.
- Jangan mengubah port yang tercatat dalam `CONTEXT.md`, termasuk konflik port 8088, tanpa keputusan pemilik.
- Jangan menghapus atau mengubah status folder placeholder hanya berdasarkan ukurannya atau karena belum memiliki source.

## Git dan rilis

- Jangan menjalankan `git add`, commit, atau push tanpa perintah eksplisit pemilik.
- LIVE memerlukan perintah eksplisit tersendiri untuk setiap rilis. Perubahan kode, persetujuan perbaikan, atau rilis BETA bukan izin untuk rilis LIVE.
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
