# Rencana Vercel: Preview branch + Production branch

Status 2026-12-16: **folder `idebisnis-astro/` di repo kasol branch
`preview`** (keputusan nobi: folder di repo kasol, bukan repo
baru), proyek Vercel `idebisnis-astro` dibuat dengan Preview
branch `preview` + Production branch `main`, env publik Supabase
terpasang, Preview terdeploy untuk uji. **Production belum
dideploy, domain produksi belum cutover** — tahap itu menunggu
perintah eksplisit nobi berikutnya.

## Keputusan yang sudah disetujui nobi

- Proyek baru `idebisnis-astro` di ekosistem kasol.
- Satu proyek Vercel dengan dua branch: Preview untuk pratinjau,
  Production untuk produksi (menggantikan pola repo beta/LIVE
  terpisah khusus proyek ini, saat waktunya).

## Yang sudah siap lokal

- `astro.config.mjs` — `output: "static"`, `site:
  https://idebisnis.kasirsolo.com`, `trailingSlash: "always"`,
  `build.format: "directory"`, integrasi React (island privat saja).
- `vercel.json` — framework Astro, `npm run build` -> `dist/`,
  trailing slash, header keamanan pola kasol, cache immutable
  `/_astro/`. `git.deploymentEnabled: false` mengikuti pola kasol
  sekarang (auto-deploy mati, hemat kuota): tidak ada deploy yang
  jalan sendiri walau nanti repo terhubung, sampai nobi memutuskan
  mengaktifkannya.
- `.env.example` — `PUBLIC_SUPABASE_URL` +
  `PUBLIC_SUPABASE_ANON_KEY` (anon publik RLS, bukan secret).
- Build lokal terbukti: `npm run build` menghasilkan `dist/`
  halaman statis (beranda/katalog/detail blueprint dari template
  `src/pages/blueprint/[slug].astro`), React hanya island
  privat/interaktif (masuk/checkout/saya/belajar/template).
- Pipeline ruang Muse: `scripts/fetch-catalog.mjs` (katalog
  produksi Supabase, filter tampil+visible+active) ->
  `npm run build` -> `scripts/package-space.mjs` ->
  `scripts/package-artifact.py`.
- CSP belum dipasang di `vercel.json`: build Astro masih memuat
  script inline kecil (redirect hash lama, toggle tema), jadi
  `script-src 'self'` pola mitra akan mematahkan halaman.
  Keputusan CSP (nonce/hash atau eksternalisasi) saat cutover.

## Rencana branch (saat disetujui jalan)

| Branch | Lingkungan Vercel | Domain | Isi |
| --- | --- | --- | --- |
| `preview` | Preview | domain pratinjau (keputusan nobi, mis. subdomain beta) | build Astro terbaru untuk uji nobi |
| `main` | Production | `idebisnis.kasirsolo.com` (cutover, keputusan nobi) | rilis produksi |

Alur: kerja di `preview` -> nobi uji di domain Preview -> merge ke
`main` hanya atas perintah eksplisit nobi -> Production deploy.
Tidak ada push kecil berulang (kuota Vercel): batch dulu.

Pengaturan branch Production (`main`) dan domain Preview adalah
pengaturan dashboard Vercel, tidak bisa dinyatakan di
`vercel.json`; dilakukan saat proyek Vercel dibuat.

## Env yang perlu dipasang di Vercel (saat proyek dibuat)

- `PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY` untuk Preview
  dan Production (nilai sama dengan Supabase Control sekarang;
  nama lama `SUPABASE_URL`/`SUPABASE_ANON_KEY` tidak dibaca Astro).
- Origin domain Preview wajib didaftarkan ke secret Edge Function
  `IDE_BISNIS_CORS_ORIGIN` / `ACCOUNT_CORS_ORIGIN`, kalau tidak
  login/checkout di Preview ditolak `origin_not_allowed`.
- Service-role key tidak pernah masuk proyek ini.

## Keputusan yang masih perlu dari nobi (berurutan)

1. ~~Lokasi repo~~ — diputuskan nobi 2026-12-16: folder
   `idebisnis-astro/` di repo kasol lokal, siap lokal.
2. Perintah push pertama (branch `preview` dulu, tanpa Production).
3. Buat proyek Vercel + hubungkan repo + pasang env di atas.
4. Domain Preview yang dipakai + pendaftaran CORS origin-nya.
5. Aktifkan auto-deploy per branch, atau tetap manual
   (`deploymentEnabled: false` + deploy hook manual pola kasol)?
6. Cutover Production: merge `preview` -> `main`, pindah domain
   `idebisnis.kasirsolo.com` dari aplikasi React ke Astro.
   Login/checkout ujung-ke-ujung wajib teruji di domain Preview
   sebelum langkah ini.
