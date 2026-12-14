# Atribusi referral otomatis — kanonis

Status: **migrasi atribusi diterapkan ke Supabase Control produksi**
`hhywrvedlwljawgxzpkq` pada 14 Des 2026 atas perintah nobi, sesudah cek
live membuktikan tabel/RPC atribusi belum ada (tidak dobel). Berkas migrasi:
`referral-atribusi-otomatis.migration.sql` di folder ini. Belum ada push
atau deploy aplikasi dari dokumen ini; penangkapan klik + tampilan checkout
di tiap aplikasi tetap pekerjaan lokal/preview masing-masing sesi. Backend
validator yang hidup tetap kontrak di `14-validator-kode-universal.md`;
dokumen ini mengatur lapisan atribusi di atasnya dan menggantikan poin
"referral + promo ambil terbesar" di dokumen 14 sesudah keputusan nobi
14 Des 2026, tetapi perluasan validator untuk pilihan tumpuk belum
diterapkan (validator produksi masih `largest_only`).

Keputusan nobi 14 Des 2026:

- Pengunjung lewat link referral **otomatis membawa kode pengundang sampai
  checkout** di semua produk/jasa Kasir Solo (aplikasi, Ide Bisnis, layanan
  jasa nanti) — bukan ketik manual.
- Atribusi berlaku **30 hari** sejak klik terakhir yang sah.
- Link dobel: **klik terakhir menang** (last-click), menggantikan atribusi
  sebelumnya yang belum dipakai checkout.
- Pembelian berikutnya: **fee mitra tetap jalan** selama atribusi masih
  dalam masa berlaku; diskon pemakai kode tetap hanya pembelian pertama.
- Promo **bertumpuk** dengan referral; pengguna diberi **pilihan visual** di
  masing-masing aplikasi/layanan (pakai promo saja, referral saja, atau
  keduanya bertumpuk) sebelum bayar. Pilihan pengguna yang tersimpan di
  pesanan adalah yang berlaku, bukan tebakan server.

## Alur kanonis

1. **Tangkap klik.** Link berbagi berbentuk URL produk + parameter kode
   (mis. `?ref=MKS-XXXXXX`). Aplikasi tujuan membaca parameter itu sekali,
   memvalidasi format, lalu menyimpan atribusi lokal (cookie/localStorage
   first-party) berisi: kode, waktu klik, produk/halaman tujuan, dan sumber
   kampanye bila ada. Parameter dibersihkan dari URL tampil sesudah ditangkap
   agar tidak ikut tersalin tanpa sengaja.
2. **Klik terakhir menang.** Klik link referral sah berikutnya menimpa
   atribusi lokal lama dan mengulang masa berlaku 30 hari dari klik baru.
   Klik dengan kode tidak valid/tidak aktif tidak menimpa atribusi lama.
3. **Kedaluwarsa 30 hari.** Atribusi lewat 30 hari dari klik terakhir
   dianggap tidak ada: checkout tidak menampilkan kode, tidak ada diskon,
   tidak ada fee. Tidak ada perpanjangan diam-diam selain klik baru.
4. **Bawa ke checkout.** Saat checkout dibuka, aplikasi membaca atribusi
   lokal dan menampilkan kode pengundang terisi otomatis (bisa dihapus/
   diganti manual oleh pembeli; penghapusan manual dihormati dan tidak
   dihidupkan lagi pada checkout yang sama).
5. **Pilihan visual promo vs referral.** Bila ada promo yang berlaku dan
   kode referral terbawa, checkout menampilkan pilihan visual: nominal
   potongan masing-masing dan gabungannya. Pengguna memilih; server
   menghitung ulang dari harga katalog server, tidak percaya nominal dari
   browser.
6. **Validasi server saat pesanan dibuat.** Server aplikasi memanggil
   validator universal (dokumen 14) dengan kode terbawa + promo terpilih,
   menyimpan di pesanan: `referral_code`, `promo_code`, pilihan tumpuk,
   `discount_amount`/`discount_source`, `amount_before_discount`, `amount`
   final, dan jejak atribusi (waktu klik, sumber). Kode sendiri: tanpa
   diskon, tanpa fee, atribusi ditolak.
7. **Fee sesudah verifikasi.** Sesudah pembayaran terverifikasi, server
   mencatat item lewat `referral_record_verified_item` (dokumen 14).
   Atribusi yang sudah menghasilkan pesanan terverifikasi tidak dihapus:
   pembelian berikutnya dalam 30 hari sejak klik terakhir tetap memberi fee
   pemilik kode (diskon pemakai hanya pembelian pertama).
8. **Login mengikat atribusi.** Bila pengunjung login/daftar Akun Kasol
   sesudah klik, atribusi lokal diikat ke gid pembeli di server (tabel
   `referral_attributions`) agar pindah perangkat dalam masa berlaku
   tetap terbawa. Atribusi server yang lebih baru (klik terakhir) menang
   atas atribusi lokal yang lebih lama.

## Aturan keras

- Harga dan diskon selalu dihitung server dari katalog; browser hanya
  membawa kode dan pilihan visual.
- Satu pesanan, satu kode referral. Tidak ada fee ganda untuk item yang sama
  (idempoten per `app_type + order_ref + item_ref`, dokumen 14).
- Atribusi tidak pernah menghidupkan kode yang sudah tidak aktif saat
  checkout; validator server yang memutuskan.
- Data uji/TES ditandai `is_test`, fee-nya tidak bisa dicairkan.
- Narasi ke pengguna generik (semua produk/jasa Kasir Solo), tanpa poin,
  satu bahasa fee/komisi rupiah.

## Skema/RPC produksi

Migrasi `referral-atribusi-otomatis.migration.sql` (draf lama
`referral-atribusi-otomatis.sandbox.sql` tidak diterapkan apa adanya; gid
produksi bertipe `text`, bukan `uuid`):

- `referral_attributions` — atribusi terikat gid pembeli (`buyer_gid`
  text, PK, FK `global_identities`): kode, `owner_gid`, klik terakhir,
  kedaluwarsa (`clicked_at + 30 hari`), sumber, produk tujuan. RLS aktif
  tanpa policy publik; anon/authenticated tidak bisa membaca tabel
  langsung, akses hanya RPC di bawah + `service_role`.
- `referral_capture_attribution(p_code, p_source, p_app_type, p_clicked_at)`
  — catat/timpa atribusi pembeli login (gid dari JWT, bukan body),
  last-click: klik lokal lama tidak menimpa atribusi server yang lebih
  baru, masa berlaku dihitung dari `p_clicked_at` asli (kosong = sekarang).
  Menolak kode tidak ditemukan/tidak aktif/kode sendiri/klik kedaluwarsa
  tanpa menimpa atribusi lama. Grant `authenticated` + `service_role`,
  anon ditolak.
- `referral_resolve_attribution()` — baca atribusi aktif pembeli login
  untuk checkout; kedaluwarsa dibersihkan dan dibalas kosong, kode tidak
  aktif/kode sendiri dibalas kosong.
- `referral_clear_attribution()` — hapus atribusi pembeli login
  (penghapusan manual dihormati).
- Pilihan tumpuk promo/referral disimpan di pesanan aplikasi masing-masing
  (`discount_source` boleh `referral`, `promo`, atau `referral+promo`);
  validator produksi perlu diperluas untuk menerima pilihan itu sebelum
  fitur tumpuk dinyatakan hidup.

Bukti apply 14 Des 2026: dry-run rollback lolos, tabel masih belum ada
sesudah dry-run, apply HTTP 201; verifikasi RLS aktif 0 policy, anon
select/execute ditolak, authenticated execute RPC diizinkan; uji fungsi
(capture/resolve/klik lama/kedaluwarsa/kode sendiri/clear) lolos dan
baris uji dibersihkan (sisa 0 baris).

## Belum diputuskan / menunggu nobi

- Bentuk persis parameter link (`ref` vs nama lain) dan domain pendek
  berbagi bila ada.
- Apakah atribusi anonim (belum login) juga dicatat server per perangkat,
  atau cukup lokal sampai login (skema sekarang: cukup lokal sampai login).
- Perluasan validator untuk pilihan tumpuk promo+referral.
