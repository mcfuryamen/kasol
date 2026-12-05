# INVENTARI-BACKUPS — Isi folder `backups/` repo KASOL

> **Snapshot:** 23 November 2026 · **Repo produksi:** `C:\Users\Admin\Documents\kasol` · branch `main`, HEAD `31ca30b`.
> Pemeriksaan baca-saja: folder ini **0 berkas ter-track di Git** (di-ignore oleh `.gitignore` baris 154), sehingga isinya tidak akan pernah ikut ter-commit selama aturan itu ada.

## Keadaan setelah pembersihan (23 November 2026)

| Metrik | Nilai |
|---|---|
| Total berkas | **23** |
| Total ukuran | **87,1 MiB** |
| Ter-track di Git | **0** |
| Rentang waktu | 9 Agustus 2026 – 18 November 2026 |

Sebelum pembersihan berisi **371 berkas / 100,8 MiB**; artefak profil browser QA (`live-browser-qa-2026-10-07/profile-live2`, 348 berkas / 13,77 MiB) dihapus pada 23 November 2026 dan dipindah ke tempat sampah (dapat dipulihkan bila diperlukan).

## Berkas langsung di `backups/` (15 berkas, 86,0 MiB)

| Berkas | Ukuran | Tanggal | Keterangan |
|---|---:|---|---|
| `_beta-snapshot.tar` | 59,42 MiB | 2026-11-15 | Snapshot arsip rilis BETA |
| `masjid.zip` | 25,95 MiB | 2026-11-18 | Arsip cadangan proyek masjid |
| `mvp0-backup-2026-10-05.json` | 0,45 MiB | 2026-10-05 | Backup data MVP-0 |
| `mvp0-schema-snapshot-2026-10-05.json` | 0,17 MiB | 2026-10-05 | Snapshot skema MVP-0 |
| `mvp0-backup-2026-10-05.sql` | <0,01 MiB | 2026-10-05 | Dump SQL MVP-0 |
| `stage2` … `stage6` verification + readiness (7 berkas) | <0,01 MiB | 2026-10-06/07 | Hasil verifikasi QA bertanggal |
| `mvp2-pre-2026-10-06.json`, `mvp2-schema-2026-10-06.json` | <0,01 MiB | 2026-10-06 | Snapshot MVP-2 |
| `mig.json`, `mig2.json`, `pb.json` | <0,01 MiB | 2026-08-09 | **Konfigurasi kredensial database** — terlindungi aturan proteksi root di `.gitignore` (baris 89–93) |

## Subfolder `live-browser-qa-2026-10-07/` (8 berkas, ±1,1 MiB)

Sisa setelah pembersihan: 6 screenshot PNG hasil uji live (`01-initial.png`, `live-01-initial.png` … `live-05-menu.png`) dan 2 file hasil (`live-result.json`, `live-menu-result.json`). Profil browser Chromium (`profile-live2/`) sudah dibersihkan; artefak tersebut dapat dibuat ulang kapan saja dan tidak dibutuhkan sebagai bukti.

## Aturan yang berlaku

1. **Jangan memindahkan `mig.json`, `mig2.json`, atau `pb.json`** ke folder yang ter-track — berkas itu berisi kredensial database dan sengaja dilindungi `.gitignore`.
2. **Jangan menghapus** `_beta-snapshot.tar`, `masjid.zip`, backup MVP-0/2, atau hasil verifikasi stage tanpa keputusan pemilik.
3. Pembersihan berkala hanya untuk artefak yang dapat dibuat ulang (cache/profil browser, hasil run QA) — dan tetap dengan persetujuan pemilik.
4. `git status` bersih dari folder ini adalah keadaan benar: berkasnya memang tidak boleh masuk repo.

## Pemeriksaan yang dapat diulang

```powershell
# Jumlah & ukuran total
Get-ChildItem backups -Recurse -File -Force |
  Measure-Object Length -Sum | ForEach-Object { $_.Count; $_.Sum/1MB }

# Pastikan tidak ada yang ter-track
git ls-files -- backups        # harus kosong

# Pastikan folder masih di-ignore (exit 0 = di-ignore)
git check-ignore -q -- backups/example.tmp
```
