# Audit data Ide Bisnis Astro — semua ambil/tulis Supabase

Tanggal: 2026-12-16. Aturan pemilik: setiap field/tampilan/aksi
harus ambil atau nulis di Supabase; tidak ada mockup/hardcoded
yang tampil seolah live.

## Peta data → sumber Supabase

| Data / aksi | Sumber Supabase | Jalur |
| --- | --- | --- |
| Katalog, nama, kategori, foto, badge gratis, featured | `site_content.ide_bisnis_catalog` | snapshot build (fetch-catalog otomatis tiap `npm run build`) + refresh live saat halaman dibuka (`LiveCatalog.astro`); kartu yang tidak tampil/visible/active disembunyikan |
| Harga/paket/priceBefore detail | katalog yang sama | snapshot + refresh live; checkout membaca ulang live (`api.getCatalog`) |
| Estimasi modal/margin/BEP/balik modal, bab/dokumen count, bundle app | katalog (`estimate`, `chapterCount`, `documentCount`, `bundleApp`) | snapshot + refresh live |
| Deskripsi, pelanggan/produk/kanal/risiko, alat/bahan, SEO/FAQ detail | CMS `site_content.ide_bisnis_cms_*` + katalog | snapshot build |
| Preview Bab 1–2, judul bab, daftar dokumen | CMS tayang (anon) | snapshot build (detail) + `api.getCmsContent` (belajar) |
| Materi Bab 3+, worksheet, isi SOP lengkap | CMS tayang (JWT pembeli terverifikasi; anon dikosongkan server) | `api.getCmsContent` saat halaman privat dibuka, dimuat ulang sesudah login |
| Preset kalkulator | CMS `content.blueprint.calc` | snapshot + refresh live; 6 blueprint lama yang belum punya calc ditulis ke CMS 2026-12-16 (angka preset yang sama seperti sebelumnya) |
| Daftar akun | Edge `account-register` | `api.registerAccount` |
| Login/sesi | Supabase Auth (email sintetis WA + PIN) | `api.loginAccount`; sesi browser supabase-js |
| Profil, nama, WA, kode referral | RPC `account_my_profile` (+ `account_ensure_referral`) | `api.getState`, kartu bagikan |
| Favorit | tabel `ide_bisnis_favorites` via Edge `ide-bisnis-learning` (`toggle_favorite`, `get_state.favorites`) | kartu publik + dashboard; wajib login, tanpa salinan lokal |
| Bagikan | RPC `record_product_share` → `product_share_events` | kartu beranda/katalog/detail/dashboard, wajib login (tanpa login diarahkan masuk), tautan berkode referral sendiri, tercatat sesudah bagikan/salin berhasil dengan kontrak Mitra `p_channel=perangkat\|salin` + `p_device_type=hp\|desktop` + `p_event_id` uuid (best-effort) |
| Atribusi referral `?ref=` | RPC `referral_capture_attribution` sesudah login + `referral_code` di pesanan | cache perangkat 30 hari hanya jembatan sampai login/checkout |
| Checkout: promo, kode unik, pesanan, bukti bayar, status | Edge `ide-bisnis-orders` (`validate_promo`, `reserve_unique_code`, `create`, `list`, `upload_proof`, `proof_url`) | harga snapshot + kode unik ditentukan server |
| QRIS, rekening bank, tautan aplikasi bundle | `settings.qris_url`, `settings.bank_info`, `settings.app_links` | `api.getPaymentMethods` |
| WA admin konfirmasi/legal | `site_content.site.whatsapp` | `api.getPaymentMethods` |
| Progress/checklist | Edge `ide-bisnis-learning` (`verify_checklist`, `unverify_checklist`, `get_state`) | gerbang berurutan + bab berbayar di server |
| Worksheet | Edge `ide-bisnis-learning` (`save_worksheet`, `get_state`) | semua blueprint (struktur kolom dari CMS) |
| Salinan edit Template SOP | tabel `ide_bisnis_template_edits` via Edge (`save_template_edit`, `reset_template_edit`, `get_state`) | gerbang paket +Template di server |
| Statistik tier/fee/riwayat referral | RPC `referral_stats` (cadangan `account_my_ide_referral`) | angka server apa adanya; gagal baca = "Belum terbaca" |
| Ajukan + riwayat pencairan fee | RPC `account_request_ide_referral_payout`, `account_my_ide_referral_payouts` | form di panel Referral & Fee dashboard |
| Asisten/Mentor | Edge `ai-gateway` (config + katalog server) | wajib login |
| Perbandingan blueprint | katalog live (`api.getCatalog`) | pilihan bandingkan hanya keadaan UI perangkat |
| Legal/FAQ | teks editorial repo (kanonis legal di repo Control) | bukan data transaksi; WA kontak live dari Supabase; skema fee FAQ diselaraskan tier bulanan 2026-12-16 |

## Celah yang ditemukan & diperbaiki (2026-12-16)

1. Snapshot katalog basi: 3 blueprint tampil baru (abon ayam,
   dekorasi balon, cuci karpet/sofa) belum ada di situs.
   `fetch-catalog` kini jalan otomatis tiap build (env deployment
   atau `.env` lokal) dan halaman publik me-refresh katalog live
   saat dibuka. Katalog 40 → 43 blueprint, 625 halaman.
2. Dokumen CMS 6 blueprint lama tidak terpetakan (slug kosong di
   isi) sehingga bab/dokumennya hilang dari snapshot; slug kini
   diturunkan dari kunci baris.
3. Margin/BEP/balik modal yang hanya ada di `estimate` katalog
   (mis. Kopi Gerobakan) tampil "-"; kini dibaca.
4. Belajar/Template blueprint di luar 6 bawaan hanya placeholder
   dan progress dashboard-nya bisa crash (`chaptersFor` kosong).
   Materi/worksheet/SOP semua blueprint kini dari CMS Supabase
   (`api.getCmsContent`), rute dokumen template semua blueprint,
   worksheet generik (tidak lagi Snack Box saja).
5. Favorit kartu publik hanya localStorage perangkat dan tidak
   sinkron dashboard. Kini wajib login + tersimpan di Supabase;
   salinan lokal favorit dihapus dari kode.
6. Bagikan memakai kode referral tersimpan (bisa kode pengundang)
   dan tidak tercatat. Kini kode sendiri dari profil + tercatat
   `record_product_share`; atribusi `?ref=` ditempel ke akun
   sesudah login.
7. Preset kalkulator 6 blueprint lama hardcoded dan tidak ada di
   CMS. Angka preset yang sama ditulis ke CMS Supabase, preset
   kini hanya dari CMS + refresh live.
8. Pencairan fee hanya tautan keluar ke Mitra. Kini ajukan +
   riwayat langsung di dashboard lewat RPC Supabase yang sama.
9. Tautan aplikasi bundle tidak ditampilkan; kini dari
   `settings.app_links`.
10. Label tombol akun header selalu "Daftar/Masuk"; kini
    mengikuti sesi Akun Kasol tersimpan.
11. FAQ fee masih skema kumulatif lama; diselaraskan tier
    bulanan + pencairan dashboard.

## Sisa yang memang lokal (bukan data bisnis)

- Tema terang/gelap, pilihan bandingkan, sinyal perangkat
  anti-abuse reservasi, sesi Auth browser.
- Cache atribusi referral 30 hari di perangkat (jembatan sampai
  login/checkout; pencatatan resminya di Supabase).
- Personalisasi dokumen template (nama usaha/WA/alamat/jam) dan
  draf edit dokumen contoh: perangkat ini saja, berlabel apa
  adanya di UI. Belum ada kolom/tabel server untuk profil
  personalisasi — butuh keputusan skema pemilik bila mau
  mengikuti akun.
- Salinan edit template lama per perangkat: tetap tampil
  berlabel "perangkat ini" dan dimigrasikan ke akun saat login
  bila server kosong; tidak dihapus diam-diam bila gagal.
- Konten bundel 6 blueprint lama: hanya sandaran bila CMS
  Supabase tidak terjangkau sama sekali; sesudah CMS berhasil
  dimuat, slug tanpa konten tayang tampil kosong jujur.

## Belum teruji login asli

- Isi penuh Bab 3+/SOP sebagai pembeli terverifikasi, simpan
  worksheet blueprint non-Snack, toggle favorit, ajukan
  pencairan, dan atribusi referral sesudah login: jalur dan
  kontraknya sama dengan React/Mitra yang sudah jalan, tetapi
  belum diuji ujung-ke-ujung dengan akun asli di Astro/ruang.
- Tanpa deploy Vercel pada batch ini (keputusan pemilik).
