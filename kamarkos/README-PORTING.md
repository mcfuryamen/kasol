# KamarKos — porting keluar Ruang Muse (lokal, 21 Des 2026)

Aplikasi mandiri hasil porting source Ruang `kos-kasol`
(`kamarkos-audit-20261221/repo/`, termasuk 3 perbaikan lokal audit:
pill tombol, laba minus, meteran desimal). **Lokal saja** — belum
deploy, belum push, Supabase produksi/harga/WA/transaksi asli tidak
disentuh. Akun tujuan: mcfury (keputusan Amin 21 Des 2026).

## Cara jalan

```bash
npm install
npm run build        # build produksi lokal -> dist/
npm start            # node server.mjs -> http://127.0.0.1:8090
# atau dev (Vite 8090 + API 8091):
npm run dev
npm run typecheck
npm test             # uji otorisasi + integrasi P1 host lokal (7 uji)
```

- Gerbang login Akun Kasol: `http://127.0.0.1:8090/`
- Mode contoh eksplisit: `http://127.0.0.1:8090/?contoh=1`
  (atau tombol "Lihat contoh Kos Melati [CONTOH]" di gerbang).
  Data contoh "Kos Melati [CONTOH]" terpisah, jalan penuh tanpa login.
- Port 8090 = urutan app klien sesudah 8089 (registry `kasol/CONTEXT.md`;
  belum ditulis ke CONTEXT.md — itu di luar folder tugas ini).

## Arsitektur

```
src/            client React (salinan client/src repo audit)
  api.ts        klien HTTP: POST /api/actions {action,args},
                Authorization Bearer dari sesi lokal bila ada,
                header x-kamarkos-contoh hanya mode contoh eksplisit
  main.tsx      QueryClient sendiri, tanpa SDK Ruang
  akunKasol.ts  login WA+PIN tepat 6 digit; anon key TIDAK lagi tertanam
  p1.ts         patch P1 uang sisi klien (terbit/pindah/koreksi/WA)
server.mjs      host Node murni: statis dist + /api/actions + /api/health
server/seed.mjs seed "Kos Melati" dari server/src/seed.ts repo audit
server/p1.mjs   patch P1 uang sisi server (confirm/reject/archive/bukti)
data-lokal/     JSON per akun (<gid>.json, contoh.json) + foto data URL;
                gitignore, ditulis atomik (tmp+rename)
public/         manifest PWA dasar + icon.svg
test/           uji otorisasi (node --test)
scripts/        screenshot bukti 390/360 (playwright-core + chromium lokal)
```

Dependensi npm: react, react-dom, @tanstack/react-query, lucide-react;
dev: vite, @vitejs/plugin-react, tailwindcss v4 + @tailwindcss/vite,
tailwindcss-safe-area, typescript. Tidak ada `@hatch/space-sdk`,
tidak ada `lucide-react@file:`.

## Otorisasi (peran dari sesi server)

- Data kos **tidak di-fetch sebelum gerbang login lolos**, kecuali mode
  contoh eksplisit (`?contoh=1`, bisa dimatikan `KAMARKOS_MODE_CONTOH=0`
  untuk publik). Mode contoh = pemilik contoh, hanya data contoh.
- Login asli: klien login WA+PIN lewat `kasolProxy` (allowlist jalur
  Supabase di server), lalu setiap action membawa
  `Authorization: Bearer <access token>`. Server memverifikasi token ke
  Supabase Auth (`/auth/v1/user`) dan membaca peran dari RPC
  `app_my_access('kamarkos')` (owner→pemilik, manajer/kasir→penjaga;
  belum punya peran = pemilik workspace-nya sendiri, ter-scope gid).
  Hasil verifikasi di-cache 60 detik per token.
- `role`/`viewRole` dari klien yang **lebih tinggi** dari sesi ditolak
  403 dengan pesan spesifik; yang lebih rendah diabaikan (simulasi
  penghuni oleh pemilik). KTP hanya untuk pemilik (redaksi server).
  Penjaga tidak bisa ubah profil kos/rekening, harga kamar, KTP/deposit,
  dan action pemilik (hapus/impor/ekspor/API key) ditolak server.
- Tanpa env Supabase, jalur asli ditolak 503 dengan pesan menyebut
  `SUPABASE_URL`/`SUPABASE_ANON_KEY` belum diisi — login asli **belum
  diuji** (tanpa kredensial Amin, sesuai tugas).
- Refresh token sesi tidak pernah dikembalikan ke klien
  (`getKasolSessions`/`refreshKasolSession` menghapusnya dari salinan).

## Env (nama saja, nilai diisi pemilik di server)

Lihat `.env.example`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`KAMARKOS_MODE_CONTOH`, `PORT`. Jangan commit nilai asli.

## Perbaikan ikut porting

- Modal saldo terbuka tergeser (P1 tampilan): `scrollIntoView` saat
  pertama terbuka dihapus; ganti langkah hanya menggulir kontainer
  sheet (`data-sheet-scroll`) ke atas. Bukti `../bukti/saldo-*.png`:
  Status/Saldo/Rp100.000 terpilih langsung terlihat.
- Janji WA "otomatis dikenali" dihapus/dilunakkan jujur di
  `model.ts` (linkPenghuniText) dan UI link penghuni: akses aktif
  setelah pemilik/penjaga memastikan ikatan nomor ke kamar.
- Font Plus Jakarta Sans async dari `index.html` (preload+onload),
  bukan `@import` render-blocking. `user-scalable=no` dibuang.
- Appbar 360px tidak melebar saat nama kos panjang + font asli termuat.

## Pemetaan ke kasol/kamarkos/ (nanti, atas perintah Amin)

```
app/src/*        -> kasol/kamarkos/src/*
app/server.mjs   -> kasol/kamarkos/server.mjs
                    (atau dibungkus api/actions.js pola Vercel functions
                     laundry/api/ bila deploy Vercel dipilih)
app/server/seed.mjs, app/server/p1.mjs, public/, index.html, vite.config.ts,
package.json, tsconfig.json -> kasol/kamarkos/
data-lokal/      TIDAK ikut (data runtime lokal, gitignore)
```

Sebelum publik: matikan mode contoh (`KAMARKOS_MODE_CONTOH=0`), isi env
di hosting, daftarkan port/domain, allowlist `account-register`,
dan mesin potong saldo Rp300/hari tetap urusan server Control
(belum ada di porting ini — tampilan saldo jujur "belum termuat"
di mode contoh karena tidak ada lisensi server).

## Yang belum beres (jujur)

- Login asli + sinkron Supabase + isi saldo asli belum diuji (tanpa
  env/kredensial; memang dilarang tugas ini).
- Sesi anon/atribusi sebelum login tidak persisten server-side
  (butuh sesi terverifikasi; klien jatuh ke cache lokal + pesan jujur).
- Penyimpanan file JSON lokal cukup untuk satu host; multi-instance
  publik butuh database sungguhan.
- Bundle JS ±563 kB (gzip ±163 kB), belum code-split.
