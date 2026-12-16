# Matriks Paritas Ide Bisnis React → Astro

Sumber: beta React commit 17874ca + footer final preview (satu baris tengah FAQ·legal).
Status diisi QA 2026-12-12 (lokal saja, env kosong, request non-localhost diblokir):
⬜ belum, ✅ lolos + bukti, ❌ gagal, ⚠️ batas uji.
Bukti: `qa/screenshots/{astro,react}-*.png` (64 tangkapan: 8 halaman × desktop 1440/HP 390 × gelap/terang),
`qa/results.json`, `qa/results2.json`, `qa/seo-audit.json`, rincian di `docs/QA-REPORT.md`.
QA ulang terfokus 2026-12-12 sesudah perbaikan koordinator (`[hidden]{display:none!important}`,
overflow-wrap label banding, trailing slash checkout): gerbang 5, 6, 8, 9 diperbarui di bawah;
bukti `qa/run-recheck.mjs`, `qa/results-recheck.json` (24/25 cek lolos), `qa/screenshots/recheck-*.png` (15 tangkapan).
QA ulang titik C5 2026-12-12 sesudah perbaikan modal banding (flex column + overflow hidden,
`.compare-scroll` flex `min-height:0`, footer z-index/background): gerbang 8 ✅;
bukti `qa/run-recheck2-c5.mjs`, `qa/results-recheck2-c5.json` (12/12 cek lolos),
`qa/screenshots/recheck2-banding-*.png` (4 tangkapan).

| # | Halaman/fitur React | Astro | Bukti | Status |
|---|---|---|---|---|
| 1 | Tema N2 gelap default + toggle tersimpan | layout/theme-init | Default dark; klik toggle → light + localStorage `idebisnis-theme=light`, tetap light sesudah reload (konteks bersih, `results2.json`); screenshot gelap+terang 8 halaman | ✅ |
| 2 | Header logo + IdeBisnis by KasirSolo | shell | Screenshot desktop/HP sama React (HP: subjudul by KasirSolo disembunyikan, sama seperti React) | ✅ |
| 3 | Footer satu baris tengah FAQ·Syarat·Refund·Privasi | shell | Tepat 4 tautan `/faq/ /syarat/ /refund/ /privasi/` di 13 halaman publik (audit SEO); klik Syarat → `/syarat/`. Dist React lama masih footer multi-baris (acuan = footer final preview) | ✅ |
| 4 | Favicon/apple/PWA/manifest | public | `favicon-16/32`, `apple-touch-icon`, `icon-192/512/maskable`, `manifest.webmanifest` ada di dist + tertaut di head. Install PWA tidak diuji | ✅ |
| 5 | Beranda | / | ✅ QA ulang: audit `[hidden]` bocor = 0; `#compare-backdrop/#compare-tray/#compare-toast` display=none sejak muat (desktop 1440 + HP 390 gelap, terang spot-check), overflow-X 0. Screenshot `recheck-beranda-*.png` | ✅ |
| 6 | Katalog cari+filter rata kanan | /katalog | ✅ QA ulang: modal/tray/toast tidak bocor; 3 panel filter (Modal/Kategori/Tempat) tertutup sejak muat; 6 kartu awal; cari "dimsum" tepat 1 kartu (`dimsum-frozen`, desktop+HP+terang), dikosongkan kembali 6. Screenshot `recheck-katalog-*.png`, `recheck-katalog-cari-dimsum-*.png` | ✅ |
| 7 | Kartu estimasi 33/30/37 + Bandingkan/Lihat Detail | /katalog | CSS `.kpis{33fr 30fr 37fr}` (theme.css:412) + tombol ada (screenshot alur sesudah workaround QA), terjangkau sesudah perbaikan hidden (QA ulang gerbang 6/8) | ✅ |
| 8 | Banding maks3 tray sorotan Beda legenda | /katalog | ✅ QA ulang + QA ulang titik C5 tanpa workaround: tray "Bandingkan (2)", modal terbuka "BEDA 6 dari 13 poin berbeda — baris bertanda Beda disorot, baris tanpa tanda sama…", label teks wrap (14 sel label tanpa scroll-overflow/menjulur). C5 SELESAI: desktop 1440 + HP 390 gelap, `elementFromPoint` 9/9 titik tombol Kembali = tombol itu sendiri (sebelum & sesudah tabel discroll ke dasar: desktop scrollTop 664/664, HP 863/863), tidak ada sel label terpaint di atas Kembali, klik nyata Kembali menutup modal (display=none). Screenshot `recheck2-banding-modal-{desktop1440,hp390}-dark{,-scroll}.png`, hasil `qa/results-recheck2-c5.json` 12/12 | ✅ |
| 9 | Detail 6 blueprint tab Materi\|Template + HPP | /blueprint/[slug] | ✅ QA ulang snack-box: awal panel Materi saja; klik tab Template → panel Template tunggal (Materi `hidden`+display=none, aria-selected pindah), klik balik Materi tunggal lagi; hash lama `/#detail/snack-box-rumahan/template` → `/blueprint/snack-box-rumahan/?tab=template` panel tunggal; HP 390 sama, overflow-X 0. Screenshot `recheck-detail-tab-template-*.png`, `recheck-hash-redirect-desktop1440-dark.png` | ✅ |
| 10 | Ikon status 30px, tanpa ikon terbuka | detail/belajar/template | `StatusIcon.astro` 30×30, kind open tidak dirender; mata/gembok terlihat di screenshot detail. Belajar/template privat tidak teruji visual (login) | ✅ |
| 11 | Kartu paket ringkas + harga Control | detail | Kartu ringkas sama React; harga snapshot +Template 6 slug di HTML (289/289/279/639/2.639/619 rb). Harga paket lain "Harga belum terbaca" — env kosong, harga live tidak teruji | ⚠️ |
| 12 | Kalkulator Untung | /kalkulator | Halaman penuh (React: modal — beda disengaja SEO); ubah target 40→99.999, estimasi laba berubah (Rp6,6 jt→Rp17,99 M), HPP/margin/BEP tampil | ✅ |
| 13 | FAQ | /faq | Halaman sendiri 1 kolom (React: seksi 2 kolom di beranda — beda disengaja); 5 pertanyaan sama, akordeon pertama terbuka | ✅ |
| 14 | Legal syarat/refund/privasi | /syarat /refund /privasi | Syarat visual nyaris identik React; refund/privasi konten HTML statis; klik footer legal jalan | ✅ |
| 15 | Login/daftar Akun Kasol WA+PIN | island | Env kosong → gerbang jujur "Layanan akun belum tersambung" di `/masuk/`+`/saya/`; form WA+PIN tidak terjangkau, login produksi tidak diuji | ⚠️ |
| 16 | Checkout 2 langkah QRIS\|Transfer promo ringkasan | /checkout | Tanpa login+env kosong → gerbang jujur yang sama, tanpa narasi Control/Supabase. Langkah bayar/QRIS/promo tidak teruji | ⚠️ |
| 17 | Blueprint Saya grid kartu + smart bukti | /saya | Gerbang jujur; grid/bukti tidak teruji (butuh login) | ⚠️ |
| 18 | Modal konfirmasi + WA sticky, tanpa tujuan/Tutup | /saya | Tidak terjangkau tanpa login — batas uji eksplisit | ⚠️ |
| 19 | Mode belajar checklist/worksheet/progress | /belajar | Tidak teruji interaktif (login); hitungan bab/checklist/worksheet persis via verify-content (gerbang 26) | ⚠️ |
| 20 | Sidebar set dokumen, tanpa panel panduan/bundle | /belajar | Tidak teruji (login) | ⚠️ |
| 21 | Perpustakaan + pembaca template PDF/salin | /template | Rute statis 6 slug + dokumen ada (96 halaman), noindex; pembaca/PDF/salin tidak teruji (login) | ⚠️ |
| 22 | Editor Sesuaikan + gerbang +Template server | /template | Tidak teruji (login + server) | ⚠️ |
| 23 | Mobile bottom nav/sheet/FAB ≥44px | semua | HP 390: overflow-X 0 di 6 rute, bottom nav 52px, screenshot HP gelap+terang. Sheet/FAB privat tidak teruji | ⚠️ |
| 24 | SEO meta/OG/JSON-LD/sitemap/robots/noindex | build | Audit `qa/seo-audit.json`: 13 halaman publik title/desc/canonical/OG lengkap, JSON-LD Product+Offer 6 detail, sitemap tepat 13 URL, robots blokir privat, 15 rute privat noindex | ✅ |
| 25 | HTML publik tanpa JS + URL bersih + hash redirect | build | Teks HTML statis 1.138–6.591 char/halaman publik; URL bersih trailing-slash; `/#detail/snack-box-rumahan/template` → `/blueprint/snack-box-rumahan/?tab=template` panel tunggal sesudah perbaikan hidden (QA ulang gerbang 9) | ✅ |
| 26 | Hitung konten bab/checklist/worksheet/dokumen | scripts | `node scripts/verify-content.mjs` LOLOS: bab/checklist/dokumen persis, worksheet Snack 85 field | ✅ |

## Koreksi 2026-12-12 dini hari — visual ruang

Matriks di atas membuktikan paritas dist lokal, bukan rendering artifact
`ide-bisnis-astro`. Di ruang sebenarnya CSS tidak termuat (bundler CVM
meng-inline berkas CSS ke dokumen induk shim dan membuangnya; halaman iframe
menautkannya relatif → 404), sehingga tampilan ruang polos. Gerbang visual
ruang: ❌ gagal sampai perbaikan pengemasan terverifikasi dari rendering ruang
terpublikasi (beranda/katalog/detail, desktop+HP). Paket satu-file
`space/ide-bisnis-astro.html` + `scripts/package-space.mjs` disiapkan sebagai
pengemasan ruang yang tidak bergantung subresource eksternal; bukti lokal
`qa/screenshots/space-*.png`, rincian di `docs/QA-REPORT.md`.
Hasil: beranda ruang desktop+HP gelap ✅ terbukti sesudah CSS di-inline ke 96
halaman; katalog/detail ruang ⚠️ belum terbukti visual (capture rute gagal,
mekanisme sama terpasang). Jangan klaim katalog/detail lolos dari screenshot
beranda.

Koreksi lanjutan: rute selain beranda loading terus di ruang (shim iframe
multi-file). Isi ruang diganti paket satu-file `space/ide-bisnis-astro.html`;
uji paket final `qa/run-space-nav.mjs` 34 rute desktop+HP gelap, 0 loading
abadi, klik beranda→katalog→detail terbukti, privat keadaan jujur.
Bukti lokal paket bukan bukti ruang terpublikasi; status gerbang visual
ruang mengikuti verifikasi rendering ruang sesudah penggantian.
Hasil ruang terpublikasi: klik beranda→katalog→detail, kalkulator, FAQ,
legal, privat jujur terbukti desktop+HP gelap, console bersih (font audit
lockdown saja). Gerbang visual ruang katalog/detail ✅; login/harga live ⚠️.

## Koreksi bug bounty 2026-12-12

Audit 6 auditor + perbaikan fixer (rincian `qa/bugbounty/FIX-LOG.md`)
mengoreksi status ruang: gerbang 6 (cari/filter katalog), 8
(banding revisit), 9 (tab Template + pilihan paket detail) di
paket ruang sebelumnya ❌ fungsi (script sesudah `</html>` tidak
terpanen, chunk ter-cache) meski visual ✅ — kini ✅ terverifikasi
klik nyata paket final (`qa/bugbounty/run-fix-verify.mjs` 33/33).
Gerbang 3 footer HP kini satu baris terverifikasi 390px; gerbang
11 harga: fallback jujur + CTA nonaktif terverifikasi env kosong,
harga live tetap ⚠️; gerbang 12 kalkulator revisit ✅, bentuk
halaman penuh vs modal React keputusan tertunda; gerbang 23 target
sentuh utama ≥44 terverifikasi, sheet/FAB privat tetap ⚠️;
gerbang 24/25: h1 tiap halaman, meta ≤160, 404.html, JSON-LD
3 Offer tanpa InStock, hash lama diterjemahkan router paket.
Risiko cutover terbuka: isi berbayar di bundle publik (gerbang UI)
— keputusan pemilik sebelum cutover. Update artifact terpublikasi
dengan paket final masih perlu dilakukan; bukti di atas dari file
paket yang sama diserve lokal.
