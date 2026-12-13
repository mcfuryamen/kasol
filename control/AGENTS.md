# Panduan agen — Control

Baca `../CONTEXT.md` untuk aturan ekosistem dan `README.md` serta `docs/` untuk panduan Control. Periksa `.env.example` untuk nama konfigurasi saja; jangan menampilkan atau menyalin nilai dari file env. Perubahan lisensi, autentikasi, data pelanggan, dan alur deploy berdampak tinggi: laporkan bukti serta rencana dan tunggu keputusan pemilik. Jangan menyimpulkan keadaan live dari catatan lama; verifikasi langsung bila diminta. Jangan commit atau push tanpa perintah eksplisit.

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
