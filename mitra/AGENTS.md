# Panduan agen — Mitra

Baca `../CONTEXT.md`, `README.md`, konfigurasi Astro, dan dokumentasi Akun Kasol yang relevan sebelum mengubah portal. Proyek Astro memiliki toolchain lokal sendiri; jangan memasukkannya ke workspace root tanpa keputusan. Jangan mengubah alur autentikasi, hak akses, data referral, atau konfigurasi env tanpa menelusuri kontrak server dan melaporkan risiko. Nilai rahasia tidak boleh dicetak atau disalin. Status domain/deploy harus diverifikasi langsung; jangan commit/push tanpa perintah eksplisit.

## Kode atomic (aturan pemilik, 2026-12-16)

Data, visual, dan logic dipisah jelas per lapisan — berlaku sekarang dan untuk kode berikutnya. Fitur baru/yang disentuh dirapikan ke `src/features/<fitur>/{data,visual,logic}`: `data/` satu-satunya jalur baca/tulis Supabase/API (visual dan logic tidak memanggil Supabase langsung), `visual/` markup komponen + CSS fitur itu (tanpa akses data), `logic/` render + handler yang merangkai data ke visual. Fondasi bersama (klien Supabase) di `src/lib/supabase-client.ts`; halaman (`src/pages`) hanya merakit. Contoh yang sudah jalan: `src/features/profil/`. Refactor atomic tidak mengubah tampilan/perilaku.
