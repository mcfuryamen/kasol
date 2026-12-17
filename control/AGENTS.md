# Panduan agen — Control

Baca `../CONTEXT.md` untuk aturan ekosistem dan `README.md` serta `docs/` untuk panduan Control. Periksa `.env.example` untuk nama konfigurasi saja; jangan menampilkan atau menyalin nilai dari file env. Perubahan lisensi, autentikasi, data pelanggan, dan alur deploy berdampak tinggi: laporkan bukti serta rencana dan tunggu keputusan pemilik. Jangan menyimpulkan keadaan live dari catatan lama; verifikasi langsung bila diminta. Jangan commit atau push tanpa perintah eksplisit.

## Stack dan sumber kebenaran kode

- Frontend adalah **React 19 + TypeScript** di `design-src/` dengan
  TanStack React Query, dibundle **Bun** menjadi `design/app.js`;
  styling CSS custom di `design-src/theme.css` disalin menjadi
  `design/theme.css`. Bukan Next/Astro/Vite, dan utility Tailwind tidak
  berlaku (baris import Tailwind dibuang saat build).
- Edit frontend hanya di `design-src/`. Sesudahnya jalankan
  `npm run build:design` di folder ini, lalu naikkan token cache di
  `index.html` dan `CACHE_NAME` di `sw.js`. Jangan mengedit manual
  `design/app.js` atau `design/theme.css`.
- `js/` dan `style.css` adalah legacy yang tidak dimuat `index.html`;
  mengubahnya tidak mengubah tampilan. Pengecualian: `js/license-core.js`
  masih diimpor server-side oleh `api/license.js` dan `server.js`.
- Backend produksi adalah fungsi serverless di `api/`; `server.js`
  (port resmi 8082) meniru route yang sama untuk preview lokal dengan
  data Supabase produksi. Route/tabel/RPC baru wajib parity di keduanya;
  jalankan `npm run check:parity`.
- Login admin aktif dan server-side (env `CONTROL_ADMIN_PASSWORD`,
  cookie HttpOnly). Jangan menulis nilai kata sandi/secret di kode atau
  dokumentasi.

## Aturan UI tetap Kasol Control (keputusan pemilik, berlaku seterusnya)

- Semua modal detail ukurannya tetap (lebar per varian `.sheet` 680,
  `.sheet.contact` 780, `.sheet.wide` 860, `.sheet.xl` 1180; tinggi
  `min(880px, 100dvh - 52px)` desktop, `92dvh` HP), header dan footer
  sticky, hanya `.sheet-body` yang scroll. Footer adalah tempat tombol
  aksi nempel di dasar sheet; tidak ada badge dan tidak ada tombol Tutup
  di footer. Aksi dari komponen isi dirender ke footer lewat portal
  `SheetFooter` (`design-src/sheet-footer.tsx`).
- Modal bertumpuk: menutup modal kembali ke modal/objek sebelumnya.
- Satu keluarga font: Plus Jakarta Sans, termasuk kode/serial/nomor WA.
- Kartu daftar entitas tanpa tombol Ubah/edit; klik kartu membuka modal
  detail, aksi tinggal di dalam modal detail.
- Semua komponen bawaan browser diganti custom (select, checkbox, radio,
  date/time, file, number, password, search, textarea, dialog/confirm)
  lewat `design-src/controls.tsx`; pemberitahuan memakai toast custom
  melayang di tengah layar (`design-src/toast.tsx`).
- Modal detail Katalog dan sub-modalnya memakai konsep modal detail
  klien: avatar inisial, kartu ringkasan chip + 4 statistik, tab
  bergaris bawah ber-badge, kartu info dua kolom, form per bagian.
- Nama kontak adalah nama pemilik, bukan nama usaha; nama usaha hanya
  di tab Usaha / Outlet. Bahasa aplikasi langsung ke pengguna, tanpa
  narasi teknis.
