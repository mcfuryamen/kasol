# KamarKos by Kasol

Aplikasi kelola kos untuk pemilik dan penjaga: kamar, penghuni, tagihan
nominal unik, bukti pembayaran, komplain/tiket, meteran, pengeluaran, dan
laporan. Satu Akun Kasol (WhatsApp + PIN 6 digit) untuk semua aplikasi
Kasol; saldo rupiah dipotong Rp300/hari per kamar terisi.

## Jalan lokal

```sh
npm install
npm run build
SUPABASE_URL=... SUPABASE_ANON_KEY=... npm start   # http://127.0.0.1:8090
```

Mode contoh [CONTOH] Kos Melati tersedia dari gerbang login
(`KAMARKOS_MODE_CONTOH=0` mematikannya). Env yang dibutuhkan hanya nama
di `.env.example`; anon key publik pola ekosistem, tanpa service-role.

## Deploy

Proyek Vercel akun mcfury, root directory `kamarkos/`, branch `main`,
domain production `kamarkos.kasirsolo.com`. `vercel.json` mematikan deploy otomatis Git
(`git.deploymentEnabled: false`) — deploy manual atas perintah pemilik.
API jalan sebagai Vercel Function `api/actions.mjs` memakai handler yang
sama dengan host lokal (`server.mjs`); data kos asli tersinkron ke
`kamarkos_records` Supabase, scope server lokal hanya cache sesi.

Detail porting: `README-PORTING.md`.
