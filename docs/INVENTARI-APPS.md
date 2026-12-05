# Inventaris aplikasi dan proyek di repo KASOL

> Snapshot pemeriksaan lokal: 23 November 2026. Repo: `C:\Users\Admin\Documents\kasol`, branch kerja `main`, HEAD yang tercatat `31ca30b` (2026-11-21). Dokumen ini merangkum bukti dari struktur direktori, `package.json`, README, konfigurasi, dan dokumentasi repo. Ini bukan pemeriksaan kode penuh.
>
> **Status live tidak diperiksa ke jaringan/dashboard.** Semua klaim deployment atau kondisi layanan yang tidak diuji langsung ditulis **TIDAK TERVERIFIKASI**. Nomor port hanya dicantumkan bila ditemukan di README/dokumen lokal.

## Ringkasan direktori

Repo memuat sejumlah aplikasi web, proyek pendukung, dan folder lokal yang bukan aplikasi siap pakai. Daftar di bawah mencakup 20 direktori yang dipetakan pada pemeriksaan ini; keberadaan direktori tidak selalu berarti aplikasi siap dibangun atau aktif.

| Direktori | Jenis / teknologi yang dapat dikenali | Bukti entry / paket | Port lokal dari dokumen | Tes / skrip yang terdata | Status live |
|---|---|---|---|---|---|
| `agent/` | Runner Node lokal untuk otomasi/AI | Tidak ada `package.json`/README akar yang terverifikasi | Tidak diketahui | Tidak diketahui | TIDAK TERVERIFIKASI |
| `api/` | Rute API pendukung di tingkat repo | Tidak ada `package.json`/README akar yang terverifikasi | Tidak diketahui | Tidak diketahui | TIDAK TERVERIFIKASI |
| `company/` | Situs publik Astro | `package.json`, `src/`; README menyebut `kasirsolo.com` | 13131 | `dev`, `build`, `preview` | TIDAK TERVERIFIKASI |
| `control/` | Dasbor admin, Node.js dan HTML/JS | `package.json`, `index.html`, `server.js`; nama paket `kasir-solo-admin` | 8082 (README) | `check:imports`, `check:parity`, `seed:kit`, `seed:kit:dry` | TIDAK TERVERIFIKASI |
| `fnb/` | Folder tanpa source aplikasi | Hanya `.env.example` tercatat dalam pemeriksaan awal | — | — | Bukan aplikasi terverifikasi |
| `kaki5/` | Aplikasi kasir web/PWA; Dexie/IndexedDB dan Supabase untuk fitur cloud tertentu | `package.json`, `index.html`, README, `AGENTS.md` | Tidak diketahui dari pembacaan ringkas ini | Checklist regresi dan panduan pengembang; ada ~19 file `test-*` dan ~26 file `_qa-*` lokal (dev harness) | TIDAK TERVERIFIKASI |
| `kaki5-native/` | Pembungkus Android Capacitor untuk kaki5 | `package.json`; perintah sinkronisasi situs dan build Android | — | `sync:www`, `sync`, `build:debug`, `build:release` | TIDAK TERVERIFIKASI |
| `kelontong/` | Placeholder lokal, bukan source aplikasi terverifikasi | Tidak ada `package.json`; hanya `node_modules/` dan `package-lock.json` terlihat | — | — | Bukan aplikasi terverifikasi |
| `grosir/` | Placeholder lokal, bukan source aplikasi terverifikasi | Tidak ada `package.json`; hanya `node_modules/` dan `package-lock.json` terlihat | — | — | Bukan aplikasi terverifikasi |
| `landing-new/` | Situs Astro/landing yang keberadaannya tercatat di inventaris infra; folder memiliki keluaran `.astro` lokal | `package.json`/README tidak berhasil dikonfirmasi pada pemeriksaan ringkas ini | Tidak diketahui | Tidak diketahui | TIDAK TERVERIFIKASI |
| `laundry/` | Aplikasi kasir laundry berbasis web statis | `index.html`; aturan rilis dalam dokumentasi lokal | 8088 menurut catatan lama; ada benturan dengan TPA | Tidak diketahui | TIDAK TERVERIFIKASI |
| `masjid/` | Dua proyek terkait: `adm-masjid` dan `web-masjid`, terhubung melalui Supabase | README menjelaskan dua proyek; `vercel.json` dan `.vercelignore` ada | Tidak diketahui | Ada berkas QA lokal; tidak dihitung sebagai tes rilis | TIDAK TERVERIFIKASI |
| `marketing-kit/` | Bahan dan templat pemasaran, bukan aplikasi produksi | README ada | — | — | Bukan layanan aplikasi terverifikasi |
| `minimarket/` | Aplikasi web Preact dan TypeScript | `package.json`, `index.html`, README; nama paket `kasir-solo-minimarket` | Tidak diketahui | `dev`, `build`, `preview`, `test`, `test:watch`, `check` | TIDAK TERVERIFIKASI |
| `mitra/` | Portal mitra berbasis Astro | `package.json`, `src/`, `vercel.json`; nama paket `kasir-solo-mitra` | 13132 (README) | `dev`, `build`, `preview` | TIDAK TERVERIFIKASI |
| `retail/` | Aplikasi kasir web | `package.json`, `index.html`, README, `AGENTS.md`; nama paket `kasir-retail` | 8085 (README) | `test` | TIDAK TERVERIFIKASI |
| `retail-enterprise/` | Placeholder lokal, bukan source aplikasi terverifikasi | Tidak ada `package.json`; hanya `node_modules/` dan `package-lock.json` terlihat | — | — | Bukan aplikasi terverifikasi |
| `rosok/` | Aplikasi kasir barang bekas dengan sinkronisasi cloud | `package.json`, `index.html`, README, `AGENTS.md`; nama paket `kasir-rosok` | 8084 (README) | Skrip smoke/persistence terpisah ada, bukan skrip paket | TIDAK TERVERIFIKASI |
| `shop/` | Katalog/toko statis dengan data produk Supabase | `package.json`, `index.html`, README, `vercel.json`; nama paket `kasir-solo-shop` | 8081 (README) | Tidak ada skrip paket yang terdata di ringkasan | TIDAK TERVERIFIKASI |
| `tpa/` | Aplikasi identitas/pemulihan berbasis Vite, TypeScript, dan Supabase | `package.json`, `index.html`, konfigurasi Vercel; nama paket `tpa-identity-recovery` | 8088 menurut catatan lama; bentrok dengan Laundry | `test`, `test:otp`, `test:transport`, `test:identity`, `test:watch`, `dev`, `build`, `preview`; 24 berkas spec terlacak | TIDAK TERVERIFIKASI |

## Paket root dan workspace

`package.json` root menyatakan workspace `control`, `kaki5`, `shop`, `retail`, dan `rosok`. Entri `porto` sudah dihapus karena direktori tersebut tidak ada. Tidak ada workspace tambahan yang direkomendasikan dalam inventaris ini: beberapa aplikasi membutuhkan pemasangan perkakas dari direktori masing-masing, dan bukti kompatibilitas workspace belum lengkap.

## Panduan lokal yang sudah tersedia

- Panduan ditemukan sebelum A2 di `kaki5/`, `masjid/`, `retail/`, dan `rosok/`.
- Dalam tahap A2 ditambahkan panduan pengarah umum di root serta stub ringkas untuk `agent/`, `api/`, `company/`, `control/`, `kaki5-native/`, `landing-new/`, `laundry/`, `minimarket/`, `mitra/`, `shop/`, dan `tpa/`. Stub hanya menunjuk sumber aturan yang ada serta menyebut batas rahasia, rilis, atau konflik yang sudah terdokumentasi; bukan audit teknis penuh.
- Direktori `api/` berisi subsistem `recovery/` dan rute serverless pendukung, bukan aplikasi mandiri (sudah dilengkapi stub pengarah ringkas); `fnb/`, `grosir/`, `kelontong/`, dan `retail-enterprise/` belum memiliki source aplikasi yang terverifikasi. Panduan khusus tidak ditambahkan ke direktori placeholder ini agar tetap diperlakukan sesuai keputusan pemilik.
- `control/`, `shop/`, `kaki5/`, dan `rosok/` memiliki dokumentasi proyek dalam subfolder `docs/`; `tpa/` memiliki panduan deployment dan pemeriksaan; `minimarket/` memiliki README dengan perintah build/test.

## Hal yang perlu perhatian pemilik

1. **Port 8088:** dokumentasi lama menunjukkan Laundry dan TPA sama-sama memakai port itu. Konflik belum diputuskan dan tidak diubah.
2. **Folder placeholder:** `grosir/`, `kelontong/`, dan `retail-enterprise/` berisi dependensi lokal besar dan berkas kunci paket, tanpa source aplikasi yang terverifikasi. `fnb/` hanya menunjukkan `.env.example` dalam pemeriksaan sebelumnya. Tidak ada folder yang dihapus.
3. **Lingkungan dan hasil build:** beberapa direktori memuat `node_modules`, hasil build, profil browser, atau berkas lokal. Tidak berarti semuanya bagian dari source yang harus dirilis.
4. **Deploy:** konfigurasi lokal (`vercel.json`, skrip, README, atau catatan `STATUS-LIVE.md`) bukan bukti kondisi saat ini di penyedia hosting. Status domain, build terakhir, dan layanan aktif semuanya **TIDAK TERVERIFIKASI**.
5. **Aplikasi tanpa metadata paket:** beberapa aplikasi berupa HTML/JS statis atau subsistem tanpa `package.json` di akar; alur build dan pengujiannya perlu ditetapkan dari dokumentasi masing-masing sebelum perubahan besar.

## Batas dan cara memperbarui

Inventaris ini tidak menjalankan tes aplikasi, tidak menghubungi layanan hosting/Supabase, tidak mengubah konfigurasi deploy, dan tidak menetapkan port baru. Untuk memperbarui status live, periksa URL dan dashboard terkait secara langsung lalu catat tanggal, hasil HTTP, dan bukti sumber. Untuk memetakan aplikasi lebih dalam, periksa README, `package.json`, konfigurasi, entry point, tes, serta instruksi `AGENTS.md` di masing-masing folder.
