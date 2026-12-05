# Keadaan repo setelah A1 — kebersihan root

> Tanggal pemeriksaan: 23 November 2026. Repo produksi: `C:\Users\Admin\Documents\kasol`, branch `main`, HEAD `31ca30b`. Tidak ada `git add`, commit, atau push pada pekerjaan ini.

## Perubahan A1 yang terverifikasi

- Root berkurang menjadi **27 file** setelah pemindahan artefak; angka ini termasuk file lokal dan rahasia yang tidak dicatat di sini.
- Folder tujuan berisi: `tools/qa/scripts` — 78 file; `tools/commits` — 11 file; `tools/stray` — 1 file; `logs/` — 69 file; `backups/` — 371 file.
- Pencocokan isi terhadap blob `HEAD` memastikan **72 file tracked** yang dipindah tetap byte-identik. File `-w` dipindah ke `tools/stray/redirect-output.txt`; hash sama dengan `HEAD:-w`. Nama file berubah, isi tidak.
- Artefak root yang dipindahkan meliputi skrip QA dan pemeriksaan ke `tools/qa/scripts/`, teks pesan commit ke `tools/commits/`, arsip catatan QA/log ke `logs/`, serta arsip besar ke `backups/`. File untracked lokal turut ada di folder tujuan; inventaris rinci seluruh 371 berkas cadangan belum dibuat.
- `_push-beta.ps1` masih di root. Ia bukan bagian dari pemindahan yang diverifikasi dan tidak dihitung sebagai file hilang.
- `package.json` hanya menghapus entri workspace `porto`. Hasil parse/`npm pkg get workspaces` menunjukkan workspace tersisa `control`, `kaki5`, `shop`, `retail`, `rosok`. Tidak dilakukan `npm install`.
- `.gitignore` mempertahankan pengecualian vendor wajib yang diuji: `kaki5/dexie.min.js`, `kaki5/js/supabase.min.js`, `rosok/dexie.min.js`, `rosok/js/supabase.min.js`, `control/dexie.min.js`, `retail/dexie.min.js`, dan `laundry/js/supabase.min.js` tidak di-ignore. Direktori `tools/qa/` serta `tools/commits/` juga tidak di-ignore. Arsip root dan `/logs/` di-ignore.
- `node --check` untuk skrip Node yang dipindah: **75 lolos, 0 gagal**; 3 berkas lain bukan skrip Node yang diperiksa dengan perintah itu.

## Pemetaan dan risiko

- Status Git menampilkan penghapusan path root karena perubahan tidak di-stage. Itu belum berarti isi hilang: pencocokan hash memastikan 72 blob tracked dipertahankan pada folder tujuan.
- File `.gitignore` mengabaikan seluruh direktori `/masjid/_audit/`. Seluruh berkas baru (baik gambar maupun laporan Markdown) di bawah `masjid/_audit/` berstatus di-ignore oleh Git, kecuali berkas historis yang sudah terlanjur tracked sebelum aturan dibuat. Pengecualian Markdown khusus tidak aktif pada konfigurasi saat ini.
- `masjid/_audit/laporan-audit-2026-11-20.md`, font masjid, serta empat file migrasi Supabase tampak sebagai untracked saat pemeriksaan. Ini bukan hasil A1 dan tidak disentuh.
- Ada 60 file tracked yang sudah berubah sebelum pekerjaan perapian dimulai. Modifikasi aplikasi/dokumentasi yang sudah ada tidak dibatalkan.
- `logs/` dan `backups/` berisi banyak artefak lokal. Jangan menghapus isinya tanpa inventaris terpisah dan persetujuan pemilik.
- Pengabaian file oleh `.gitignore` tidak menghapus file yang sudah tracked dari riwayat. Penghapusan dari Git tidak dilakukan.
- Satu pemeriksaan hash awal menggunakan cara pemanggilan `rev-parse` yang keliru dan mengeluarkan daftar kecocokan palsu. Pemeriksaan ulang yang memakai `git rev-parse --verify HEAD:<path>` memastikan 72 file tracked sesuai; hasil awal itu tidak dipakai sebagai kesimpulan.

## Status Git dan keselamatan perubahan

Pada snapshot status yang tersedia selama A1, perubahan mencakup path tracked yang dihapus dari lokasi lama akibat pemindahan, file konfigurasi yang diubah, direktori tujuan untracked, serta perubahan yang sudah ada sebelumnya. Tidak ada staging atau commit. Status akhir perlu tetap diperiksa lagi sebelum pekerjaan berikutnya; angka status lama tidak dianggap sebagai keadaan terkini setelah edit dokumentasi tambahan.

## Pemeriksaan yang dapat diulang

```powershell
git status --short
git log -1 --oneline
node -e "const p=require('./package.json'); console.log(JSON.stringify(p.workspaces))"
node --check tools/qa/scripts/<nama-file>.mjs
git rev-parse --verify HEAD:<path-lama>
git hash-object <path-tujuan>
git check-ignore -q <path>
```

Pencocokan hash dilakukan untuk 72 berkas tracked yang dipindah; hasil 72 identik, 0 berubah. Pemeriksaan `node --check` meliputi berkas `.mjs`/`.cjs` saja.
