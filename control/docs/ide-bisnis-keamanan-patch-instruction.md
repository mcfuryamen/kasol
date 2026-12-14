# Patch instruction — keamanan pesanan/referral/bukti/payout (workstream C)

Server selesai di: migrasi `ide-bisnis-keamanan-pesanan-referral.migration.sql`,
Edge `ide-bisnis-orders` (v3 + bukti), Edge `referral-attribution` (baru).
Di bawah ini kebutuhan client/Control yang **tidak** dikerjakan workstream C
(file milik workstream lain). Urutan deploy ada di kepala berkas migrasi.

## Client Ide Bisnis (`idebisnis/src/App.tsx`, `api.ts`)

1. **Kunci idempotensi checkout.** Saat checkout dibuka, buat
   `idempotency_key = crypto.randomUUID()`, simpan di state checkout, kirim
   pada aksi `create`, dan **pakai kunci yang sama** untuk retry klik/gagal
   jaringan. Ganti kunci hanya bila isi checkout berubah (blueprint/paket/
   metode/promo/referral) atau checkout baru dibuka. Tanpa ini server
   mengarang kunci sekali pakai; retry hanya tertolong dedup pesanan aktif
   identik.
2. **Sinyal perangkat.** Buat ID perangkat first-party sekali:
   `localStorage['kasol_device_id'] ||= crypto.randomUUID()`, kirim sebagai
   `device_signal` pada `create`. Ini untuk deteksi self-referral (fee
   ditahan untuk review, bukan blokir). Sebutkan di Kebijakan Privasi:
   ID perangkat + IP dipakai (dalam bentuk hash) untuk pencegahan
   penyalahgunaan referral, retensi sinyal 180 hari.
3. **Tampilkan kedaluwarsa.** Respons pesanan sekarang membawa
   `expires_at`, `cancelled_at`, `cancel_reason`, `proof_replace_count`.
   Di Blueprint Saya / instruksi bayar tampilkan "Bayar sebelum <expires_at>"
   (48 jam). Pesanan `dibatalkan` + `cancel_reason='kedaluwarsa_otomatis'`
   tampilkan sebagai "Kedaluwarsa — buat pesanan baru", bukan "dibatalkan
   admin".
4. **Tangani kode error baru** pada `create`/`upload_proof`/`validate_*`:
   `rate_limited` (429, hormati `Retry-After`, pesan "terlalu sering,
   coba lagi nanti"), `too_many_active_orders` ("selesaikan/batalkan
   pesanan aktif dulu, maks 5"), `idempotency_conflict` (buat kunci baru
   lalu ulangi sekali), `proof_locked` ("bukti sedang diperiksa admin,
   tidak bisa diganti"), `proof_duplicate` ("bukti ini sudah dipakai
   pesanan lain"), `proof_replace_limit` ("batas ganti bukti tercapai,
   hubungi admin"), `order_expired`, `promo_quota_exhausted`.
5. **Validator referral tidak lagi mengembalikan nama pemilik.**
   `validate_referral` dan RPC `referral_validate_code` tidak membawa
   `owner_name`/`owner_gid`. UI yang menampilkan "kode milik <nama>"
   harus diganti teks generik ("kode undangan aktif") — jangan ambil nama
   dari jalur lain.
6. Tombol bayar/unggah bukti: nonaktifkan saat request berjalan
   (anti dobel klik) — server sudah idempoten, ini soal UX saja.
7. **Portal mitra**: saat pemilik kode membuka dashboard, panggil Edge
   `referral-attribution` aksi `record_signal` dengan `device_signal`
   yang sama seperti poin 2. Tanpa baseline ini, sinyal perangkat/IP
   pemilik hanya tercatat bila ia pernah checkout Ide Bisnis, dan
   deteksi alt lebih lemah.

## Control (UI admin)

1. **Mulai verifikasi = kunci bukti.** Saat admin membuka bukti pesanan
   untuk diverifikasi, panggil RPC service-role
   `ide_bisnis_order_lock_proof(p_order_id, p_admin)` lewat proxy Control.
   Sesudah semua admin lewat jalur ini, nyalakan
   `update public.ide_bisnis_security_config set value='1'
   where key='proof_lock_required_for_verify'` agar verifikasi tanpa kunci
   ditolak DB (`proof_not_locked`). Tampilkan `proof_locked_at/by` dan
   `proof_sha256` (awal 12 karakter cukup) di detail pesanan.
2. **Flag TES hanya lewat RPC admin**
   `ide_bisnis_order_set_test(p_order_id, p_is_test, p_admin)`.
   Tambahkan toggle "Pesanan TES" di detail pesanan (hanya sebelum
   terverifikasi; sesudahnya RPC menolak `already_verified`).
   Catatan pembeli/nama tidak lagi berpengaruh — kata "protes" aman.
   Tampilkan badge TES dari kolom `is_test` (tambah ke select
   `ide_bisnis_orders` di api Control).
3. **Antrean review fee ditahan.** Pesanan `fee_hold=true` +
   `fee_review_status='menunggu_review'` perlu daftar/tanda di Control:
   tampilkan `fee_hold_score` + `fee_hold_reasons` (bahasa admin, jangan
   tampilkan ke pembeli/pemilik kode), tombol Setujui/Tolak memanggil
   `ide_bisnis_order_review_fee_hold(p_order_id, 'disetujui'|'ditolak',
   p_admin)`. Selama ditahan fee tidak masuk ringkasan tier/payout.
4. **Kolom baru untuk select Control** `ide_bisnis_orders`:
   `is_test, expires_at, cancel_reason, proof_sha256,
   proof_replace_count, proof_locked_at, proof_locked_by, fee_hold,
   fee_hold_score, fee_hold_reasons, fee_review_status`.
   `buyer_ip_hash`/`device_signal_hash` jangan ditampilkan.
5. **Payout dobel** sekarang ditolak indeks unik: pengajuan kedua saat
   masih ada yang `menunggu`/`pending`/`disetujui` mengembalikan
   `pending_exists` (RPC) atau error unik (insert langsung). UI mitra
   tampilkan "pengajuan sebelumnya masih diproses".
6. Pesanan kedaluwarsa otomatis berstatus `dibatalkan` +
   `cancel_reason='kedaluwarsa_otomatis'`; filter/label Control bedakan
   dari pembatalan manual.

## Deploy (ringkas, detail di kepala migrasi)

1. Preflight duplikat payout aktif (query di bagian 11 migrasi).
2. Migrasi SQL ke Supabase Control.
3. Env Edge `IDE_BISNIS_SIGNAL_SALT` (acak panjang).
4. Deploy Edge `ide-bisnis-orders` + `referral-attribution`
   (folder referral-attribution baru di repo — cocokkan kontrak dulu
   bila produksi punya fungsi senama dari jalur lain).
5. Patch client/Control di atas, lalu nyalakan
   `proof_lock_required_for_verify=1`.
6. Uji: `node --test supabase/functions/ide-bisnis-orders/security.test.mjs`
   dan `ide-bisnis-keamanan-pesanan-referral.test.sql` (transaksi rollback).
