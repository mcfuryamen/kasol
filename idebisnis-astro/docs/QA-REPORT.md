# Laporan QA Paritas Ketat — Ide Bisnis React → Astro

Tanggal: 2026-12-12 · Lingkup: lokal saja. Dist Astro + dist React sumber diserve lokal
(python-equivalent static server di script QA), Playwright-core + Chromium cache lokal.
Semua request non-localhost **diblokir** (font Google ikut terblokir — screenshot memakai
font fallback; tidak ada panggilan Supabase/produksi). Env Astro kosong
(tidak ada `.env`, hanya `.env.example`). Tidak push/deploy, tidak ubah data produksi,
tidak sentuh artifact React, tidak edit `src/` (temuan dilaporkan di sini).

Artefak: `qa/run-qa.mjs`, `qa/run-flows2.mjs`, `qa/run-recheck.mjs` (QA ulang terfokus),
`qa/results-recheck.json`, `qa/screenshots/recheck-*.png`, `qa/run-recheck2-c5.mjs` +
`qa/results-recheck2-c5.json` + `qa/screenshots/recheck2-banding-*.png` (QA ulang titik C5), `qa/audit-seo.py`,
`qa/results.json`, `qa/results2.json`, `qa/seo-audit.json`,
`qa/screenshots/` (64 tangkapan banding `{astro,react}-{halaman}-{desktop1440,hp390}-{dark,light}.png`
+ tangkapan alur + lembar kontak `contact-*.png`).

## QA ulang terfokus (sesudah perbaikan koordinator)

Perbaikan yang diuji: `[hidden]{display:none!important}`, overflow-wrap label banding,
trailing slash URL checkout JSON-LD. Metode sama (dist lokal, request non-localhost diblokir,
font Google ikut terblokir), **tanpa workaround DOM**. Script `qa/run-recheck.mjs`,
hasil `qa/results-recheck.json`: **24/25 cek lolos**, 1 gagal saat itu (C5 HP; selesai di QA ulang titik C5 di bawah, 12/12).
Screenshot `qa/screenshots/recheck-*.png` (15: desktop 1440 + HP 390 gelap, terang spot-check).

- **C1 SELESAI** — Beranda + katalog: audit elemen `[hidden]` dengan display bukan none = 0;
  `#compare-backdrop`, `#compare-tray`, `#compare-toast` display=none sejak muat di desktop
  1440, HP 390, dan terang spot-check; overflow-X 0.
- **C2 SELESAI** — Katalog 6 kartu awal; cari "dimsum" tepat **1 kartu** (`dimsum-frozen`)
  di desktop, HP, dan terang; pencarian dikosongkan kembali 6 kartu. Panel filter
  Modal/Kategori/Tempat tertutup semua sejak muat.
- **C3 SELESAI** — Detail snack-box: awal panel Materi saja; tab Template → panel Template
  tunggal (Materi `hidden` + display=none, `aria-selected` pindah); balik tab Materi tunggal
  lagi; hash lama `/#detail/snack-box-rumahan/template` →
  `/blueprint/snack-box-rumahan/?tab=template` dengan panel tunggal. HP 390 sama.
- **C4 SELESAI** — JSON-LD Offer 6 slug semua
  `https://idebisnis.kasirsolo.com/checkout/?slug=<slug>&paket=blueprint_app_template`
  (trailing slash sebelum `?`).
- **C5 SELESAI di QA ulang titik C5** (dist baru sesudah perbaikan koordinator: modal
  flex column + overflow hidden, `.compare-scroll` flex `min-height:0`, footer
  z-index 6 + background) — Script `qa/run-recheck2-c5.mjs`, hasil
  `qa/results-recheck2-c5.json`: **12/12 cek lolos**. Banding 2 blueprint
  (snack-box-rumahan + dimsum-frozen) desktop 1440 + HP 390 gelap: tray
  "Bandingkan (2)", legenda "BEDA 6 dari 13 poin berbeda…", 14 sel label tanpa
  scroll-overflow/menjulur; `elementFromPoint` 9/9 titik sebar tombol Kembali =
  tombol itu sendiri, tidak ada sel label terpaint di atasnya — sebelum maupun
  sesudah tabel discroll ke dasar (desktop scrollTop 664/664, clientH 516/scrollH
  1180; HP 863/863, clientH 336/scrollH 1199). Cacat lama HP (label "MODAL
  (ESTIMASI) BEDA" menimpa Kembali 43px) dan paint label desktop menjulur tidak
  terulang; klik nyata Kembali menutup modal (hidden + display=none) di kedua
  viewport. Screenshot `qa/screenshots/recheck2-banding-modal-{desktop1440,hp390}-dark.png`
  + varian `-scroll.png`, inspeksi visual bersih.
- Gerbang sesudah QA ulang: 5 ✅, 6 ✅, 8 ✅ (C5 selesai di QA ulang titik C5, 12/12), 9 ✅.
  Gerbang lain tidak diubah (wilayah login/pembayaran/belajar/template tetap batas uji env kosong).
- Error konsol hanya `ERR_FAILED` font Google yang sengaja diblokir QA.

## Hasil ringkas (QA awal, sebelum perbaikan)

**Belum layak cutover.** Satu cacat akar (CSS `[hidden]`) membuat beranda + katalog
tertutup modal kosong sejak dimuat dan tab Template detail menampilkan dua panel.
Di luar itu: SEO/build/konten/tema/footer/legal/kalkulator lolos; wilayah login/
pembayaran/belajar/template-editor tidak teruji karena env kosong + tanpa login
(gerbangnya jujur, tanpa narasi internal).

Gerbang: ✅ 10 (1,2,3,4,10,12,13,14,24,26) · ❌ 4 (5,6,8,9) · ⚠️ 12 (7,11,15–23,25).
Rincian per gerbang: `docs/PARITY-MATRIX.md`.

## Cacat ditemukan (urut severity)

### C1 — KRITIS: `[hidden]` kalah specificity; beranda & katalog tertutup modal banding kosong — SELESAI di QA ulang (lihat atas)
- Bukti: screenshot `astro-beranda-desktop1440-dark.png`, `astro-katalog-*.png` (semua viewport/tema):
  modal "Bandingkan blueprint" kosong + backdrop blur menutup halaman, toast putih kosong
  di atas tengah, tray banding tampil di 0 pilihan. Klik tombol Bandingkan/footer terhalang
  (Playwright: `<div hidden id="compare-backdrop"> intercepts pointer events`).
- Audit DOM (`results2.json`): elemen `[hidden]` tapi display bukan none —
  `/`: `button.custom-search-clear` (grid), `#compare-toast` (flex), `#compare-tray` (flex),
  `#compare-backdrop.ws-modal-backdrop` (grid). `/katalog/`: 8 elemen (tambah
  `.catalog-reset`, `#filter-panel-modal/kategori/tempat`).
  Halaman publik lain bersih.
- Akar: `src/styles/theme.css:33` `[hidden] { display: none; }` — specificity sama dengan
  class (0,1,0) dan kalah urutan dari `.ws-modal-backdrop{display:grid}` (theme.css:1931),
  `.compare-toast/.compare-tray/.filter-accordion-panel/.card` dll.
  Preseden perbaikan lokal sudah ada: `src/components/public/Faq.astro:48` `.faq-answer[hidden]`.
- Saran koordinator (satu baris, lalu uji ulang): `[hidden] { display: none !important; }`
  di theme.css:33. Ini sekaligus menyembuhkan C2 + C3 di bawah.

### C2 — TINGGI: cari katalog tidak menyembunyikan kartu — SELESAI di QA ulang
- Cari "dimsum": judul grup berubah "Kuliner 1 blueprint" tapi 3 kartu Kuliner tetap tampil
  (`astro-flow-katalog-cari-dimsum.png`; kartu terlihat 3, seharusnya 1).
  `card.hidden = !show` (katalog.astro:250) kalah dari `.card{display:flex}`.
  Filter Kategori=Jasa hasil akhir benar (2 kartu) karena grupnya yang disembunyikan.
- Panel filter Modal/Kategori/Tempat terbuka semua sejak muat (seharusnya tertutup,
  React: dropdown tertutup) — akar sama C1.

### C3 — TINGGI: tab Template detail menampilkan panel Materi + Template bertumpuk — SELESAI di QA ulang
- Klik tab Template (dan hash lama `/#detail/snack-box-rumahan/template` →
  `?tab=template`): tab aktif benar, tapi daftar bab Materi tetap tampil di atas
  daftar dokumen Template (`astro-flow-detail-tab-template.png`).
  Panel Materi `class="chapter-list"` (`display:grid`, theme.css:652) mengalahkan `[hidden]`
  yang dipasang `setTab` ([slug].astro:475-477).

### C4 — RENDAH: URL Offer JSON-LD tanpa trailing slash — SELESAI di QA ulang
- 6 detail: `"url": "https://idebisnis.kasirsolo.com/checkout?slug=…"` sedangkan
  konvensi proyek trailingSlash "always" (canonical/sitemap/tautan internal semua `/…/`).
  Sumber: [slug].astro sekitar baris 100.

### C5 — RENDAH (visual): sel label modal banding menjulur — SELESAI di QA ulang titik C5 (lihat atas)
- Di `astro-flow-banding-modal.png`, sel label "MARGIN (ESTIMASI) BEDA" menjulur
  melewati batas bawah barisnya menimpa area tombol Kembali. Fungsional tidak terganggu.

### Bukan cacat (beda disengaja / keadaan uji)
- Kalkulator Astro halaman penuh vs React modal di atas detail; FAQ Astro halaman
  1 kolom vs React seksi 2 kolom di beranda — konsekuensi SEO migrasi.
- Footer Astro satu baris 4 tautan (final preview) vs dist React lama multi-baris —
  acuan paritas memang footer final, dist React belum memuatnya.
- Detail Astro: harga +Template snapshot tampil (Snack Rp289.000) + CTA "Lanjut ke
  Checkout" aktif; React lokal "Harga belum terbaca/Belum bisa dibeli" karena harga
  live terblokir jaringan uji. Harga paket Astro lain juga "Harga belum terbaca" (env kosong).
- `/checkout/`, `/saya/`, `/masuk/` Astro: gerbang "Layanan akun belum tersambung …
  Coba lagi nanti ya" — jujur untuk env kosong, tanpa kata Control/Supabase.
  React lokal menampilkan form login + ringkasan (env-nya terbawa di dist).
- Satu-satunya kata "Supabase" di teks publik: Kebijakan Privasi §4 (pengungkapan
  pemroses data) — wajar legal, bukan narasi internal. "Control" tidak muncul sama sekali.

## Uji alur Astro (hasil)
- Katalog: 6 kartu awal; cari/filter lihat C2; filter Jasa = 2 kartu benar.
- Banding 2 blueprint (sesudah workaround QA menyembunyikan backdrop bocor —
  dicatat, bukan keadaan pengguna): tray "Snack Box Rumahan × Dimsum Frozen × …
  Bandingkan (2)"; modal "BEDA 6 dari 13 poin berbeda — baris bertanda Beda disorot,
  baris tanpa tanda sama di semua blueprint terpilih" + baris beda tersorot.
  Harga di modal "Harga belum terbaca" (env kosong).
- Detail tab Template: lihat C3. Hash redirect lama bekerja (URL akhir benar).
- Kalkulator: ubah target jual 40 → 99.999; estimasi laba/bulan Rp6.600.000 →
  Rp17.999.220.000, HPP Rp9.000/margin 40%/BEP 4 box tampil.
- Footer legal: tepat FAQ · Syarat & Ketentuan · Kebijakan Refund · Kebijakan Privasi;
  klik Syarat mendarat `/syarat/` judul benar (sesudah workaround C1 di beranda).
- Checkout tanpa login: gerbang jujur (di atas), bukan form bayar.
- Tema: default gelap; toggle → terang tersimpan; reload tetap terang.
- HP 390: overflow-X 0 di /, /katalog/, detail, /kalkulator/, /checkout/, /saya/;
  bottom nav 52px (≥44px).
- Error konsol: hanya `ERR_FAILED` font Google yang sengaja diblokir QA.

## SEO / build
- `node scripts/verify-content.mjs` → LOLOS (bab/checklist/dokumen persis sumber;
  worksheet Snack 10 bab, 85 field, 69 wajib; legal 9/4/8 bagian).
- `npm run build` → hijau, **96 halaman**, 8,13 dtk.
- `npx astro check` → 0 errors, 0 warnings, 185 hints (53 file).
- 13 halaman publik: title/description/canonical/OG (title/description/url/image/type)
  lengkap; canonical `https://idebisnis.kasirsolo.com/…/`; konten terbaca tanpa JS
  (teks statis 1.138–6.591 char).
- JSON-LD detail 6 slug: Product + Offer +Template (289.000 snack, 289.000 dimsum,
  279.000 kopi, 639.000 laundry, 2.639.000 kelontong, 619.000 rosok IDR) — sama
  dengan harga snapshot yang tampil.
- Sitemap tepat **13 URL** (beranda, katalog, 6 blueprint, kalkulator, faq, 3 legal).
- robots.txt: Allow /, Disallow /saya/ /belajar/ /template/ /checkout/ /masuk/ + Sitemap.
- Noindex: 15 rute privat terperiksa (checkout, saya, masuk, 6 belajar, 6 template)
  semua `noindex, nofollow`.

## Batas uji eksplisit
- **Login/daftar, checkout 2 langkah, QRIS/Transfer, promo, Blueprint Saya, modal
  konfirmasi WA, belajar/checklist/worksheet interaktif, sidebar dokumen, pembaca
  template PDF/salin, editor Sesuaikan + gerbang server: TIDAK diuji** — env kosong
  dan tanpa akun; gerbang "belum tersambung" menghalangi, dan tugas melarang
  mengubah data produksi/akun/pesanan uji. Modal konfirmasi tidak terjangkau tanpa login.
- Harga live dari katalog server tidak teruji (hanya snapshot +Template).
- Install PWA, sheet/FAB privat HP, ikon status di belajar/template: tidak teruji visual.
- Screenshot tanpa font web (diblokir demi isolasi) — metrik teks bisa beda tipis dari produksi.
- Langkah opsional pemicu approval dilewati sesuai instruksi; tidak ada yang dijalankan
  di luar jalur lokal. `playwright-core` dipasang lokal di `qa/` saja
  (package.json proyek tidak disentuh).

## Rekomendasi urutan perbaikan untuk koordinator
1. C1 satu baris `[hidden]{display:none!important}` (theme.css:33) → build ulang →
   QA ulang beranda/katalog/detail-tab/cari (C2+C3 ikut sembuh, verifikasi tetap wajib).
2. ~~C4 trailing slash URL Offer JSON-LD; C5 sel label modal banding~~ — selesai, terverifikasi QA ulang + QA ulang titik C5 (12/12).
3. Uji wilayah login/pembayaran/belajar/template di lingkungan env terisi
   (bukan produksi) sebelum klaim paritas penuh gerbang 15–22.

## Koreksi 2026-12-12 dini hari — gerbang visual RUANG tidak valid

Nobi membuka artifact `ide-bisnis-astro` dan beranda tampil HTML polos tanpa
CSS (screenshot `workspace/user/media_library/image/image-e80d8a9f.png`).
Seluruh screenshot QA di atas diambil dari dist yang diserve server lokal,
BUKAN rendering ruang sebenarnya — gerbang visual ruang yang tersirat dari
laporan ini dinyatakan **tidak valid**.

Akar masalah (inspeksi artifact 850250b4): bundler CVM meng-inline satu-satunya
berkas CSS situs (`assets/dist/_astro/_slug_.Dg34pCIh.css`, 90.890 byte) ke
`<style data-hatch-cvm-bundle>` dokumen induk shim lalu membuang berkasnya dari
paket; halaman situs hidup di iframe dan menautkan CSS itu secara relatif
sehingga 404 — seluruh 96 halaman polos di runtime pengguna. Probe audit hanya
mengukur shim induk (aria `- iframe`, 0 node interaktif), isi iframe tidak
pernah dinilai.

Perbaikan pengemasan ruang: `scripts/package-space.mjs` menghasilkan
`space/ide-bisnis-astro.html` satu file mandiri (CSS inline, logo data URI,
JS dibundle + blob import, 96 halaman jadi rute hash, island component+renderer
satu bundle React). Uji lokal paket (`qa/shot-space-package.mjs`, hanya file itu
yang diserve, rute lain 404): beranda/katalog/detail/saya desktop 1440 + HP 390
tema gelap — bg `rgb(7,7,26)`, logo termuat, overflow-X 0, island tampil
keadaan jujur "Layanan akun belum tersambung"; screenshot
`qa/screenshots/space-*.png`. Verifikasi visual ruang terpublikasi sesudah
perbaikan tetap wajib dan dicatat terpisah; screenshot lokal paket bukan
penggantinya.

### Hasil perbaikan + verifikasi ruang (2026-12-12 dini hari)

Perbaikan yang terpasang di artifact: CSS Astro yang sama di-inline sebagai
`<style>` ke seluruh 96 halaman dist di ruang (bukan paket satu-file di atas;
paket itu cadangan yang teruji lokal). Verifikasi rendering ruang sebenarnya:
beranda desktop 1440 + HP 390 tema gelap TERBUKTI tampil benar (neon
cyan-magenta, logo termuat, overflow 0, tanpa broken asset/console error).
Katalog + detail: mekanisme inline yang sama terpasang di sumbernya, tetapi
capture rute `#/katalog/` tidak berhasil diambil harness (capture selalu root/
beranda, iframe tidak tertembus probe) — visual katalog/detail di ruang
**belum terbukti** dan tidak diklaim lolos. Bila dist dibangun ulang, inline
CSS wajib diulang sebelum masuk ruang.

### Koreksi lanjutan 2026-12-12 — rute selain beranda loading terus di ruang

Sesudah CSS inline, nobi melaporkan beranda tampil tetapi rute lain
(katalog/detail/dll) loading terus di ruang. Akar: pengemasan v2 tetap
shim iframe multi-file dist; bundler ruang membuang/meng-inline aset dan
fetch rute iframe tidak terlayani runtime ruang satu-entry, jadi navigasi
keluar beranda menggantung. Perbaikan: isi ruang diganti paket satu-file
mandiri `space/ide-bisnis-astro.html` (96 rute hash, tanpa subresource
eksternal selain font Google).

Cacat tambahan ditemukan saat uji paket: island privat (saya/checkout)
tampil kosong karena `component-url` dipasang sesudah `innerHTML`
(astro-island ter-upgrade seketika, hidrasi gagal resolve 'null').
`scripts/package-space.mjs` diperbaiki: atribut island dipasang di string
sebelum sisip; paket diregenerasi (4.841.770 byte).

Uji paket final (`qa/run-space-nav.mjs`, hanya file itu diserve, rute lain
404, request non-localhost diblokir): klik nyata beranda→katalog→detail
Snack Box + 6 detail blueprint + kalkulator/FAQ/syarat/refund/privasi +
masuk/saya/checkout (keadaan jujur "Layanan akun belum tersambung"),
desktop 1440 + HP 390 gelap = **34 rute, 0 loading abadi, overflow-X 0**,
hasil `qa/results-space-nav.json`, screenshot
`qa/screenshots/space-nav-*.png`. Console error hanya font Google yang
sengaja diblokir uji. Verifikasi rendering ruang terpublikasi sesudah
penggantian paket dicatat terpisah di bawah bila sudah terbukti.

Verifikasi ruang terpublikasi sesudah penggantian (audit + probe klik
rendering ruang sebenarnya): paket satu-file terpasang apa adanya sebagai
index.html (md5 identik, 4.843.313 byte), assets multi-file dihapus.
Beranda desktop/HP gelap rapi; klik Katalog Ide → katalog penuh; klik
detail Snack Box → detail + pilihan paket; Kalkulator hidup (HPP Rp9.000,
margin 40%, BEP 4 box/hari); FAQ + Syarat tampil penuh; Blueprint Saya
"Layanan akun belum tersambung" (frame desktop pertama pra-hidrasi kosong,
frame berikutnya + HP benar); katalog HP + bottom nav benar. Console error
kosong; network failure hanya Google Fonts ditolak egress lockdown audit.
Harga dua paket detail "Memuat harga…" di sandbox audit (fetch katalog
terhalang lockdown; +Template Rp289.000 tampil) — harga live di ruang
belum terbukti di luar sandbox. Gerbang visual ruang: katalog/detail kini
✅ terbukti di ruang; wilayah login tetap ⚠️ batas uji env.

## Perbaikan bug bounty 2026-12-12 (fixer utama)

Enam auditor (rute, visual, interaksi, konten, a11y/SEO/keamanan,
build/regresi) menemukan cacat fungsi paket ruang yang tidak
tertangkap QA lama. Rincian per temuan: `qa/bugbounty/FIX-LOG.md`.

Koreksi atribusi lama: harga detail "Memuat harga…" di ruang BUKAN
karena lockdown sandbox — script detail+katalog berada sesudah
`</html>` di dist dan tidak pernah terpanen paket, jadi online pun
macet. Klaim sebaliknya di koreksi lanjutan di atas dinyatakan
salah atribusi.

Sudah diperbaiki + uji ulang klik nyata paket final
(`qa/bugbounty/run-fix-verify.mjs` 33/33 PASS, `qa/run-space-nav.mjs`
34 rute assertion LOLOS, screenshot `qa/bugbounty/shots-fix/`):
panen script seluruh dokumen, submit pencarian di dalam paket,
popstate Back/Forward, eksekusi chunk segar tiap render (revisit
banding/kalkulator/legal hidup, state banding konsisten), anchor
Cara Kerja/skip-link, 404 jujur + redirect hash lama, harga
fallback "Harga belum terbaca" + CTA "Belum bisa dibeli" (batas
waktu 6 dtk), JSON-LD 3 Offer tanpa InStock, judul decode entitas,
header Masuk ke `/masuk/`, istilah internal di pesan error
dihilangkan, catatan definisi BEP kartu vs kalkulator, klaim
worksheet/PDF/materi akurat, footer HP satu baris, h1 tiap halaman,
focus trap modal banding, target sentuh ≥44, kontras CTA ≥4,88:1,
meta description ≤160, trailing slash konsisten, title dokumen
unik, esbuild devDependency, paket deterministik + minify
(4.421.411 byte, md5 `f811b435216acf338188fced055aba56`).
Build 97 halaman (96 rute + 404), astro check 0/0/185,
verify-content LOLOS.

**Risiko cutover yang belum difix (keputusan pemilik):** isi
berbayar bab + dokumen Template SOP ada di bundle publik — gerbang
belajar/+Template hanya gerbang UI; server penentu
checkout/edit/progress, tetapi membaca/menyalin konten terkunci
bisa dilewati dari klien. Rekomendasi: sajikan isi terkunci dari
server sesudah verifikasi sebelum cutover, atau pemilik secara
sadar menerima model jual sistem+progress+lisensi. Kalkulator
halaman penuh vs modal React: keputusan tertunda, isi identik.
Snapshot harga build bisa basi: mitigasi harga live + fallback
jujur terpasang.

Batas uji tetap: env kosong (isi privat + harga live tidak
terverifikasi), rendering artifact terpublikasi sesudah paket ini
belum diverifikasi — update artifact `ide-bisnis-astro` dengan
`space/ide-bisnis-astro.html` masih perlu dilakukan.
