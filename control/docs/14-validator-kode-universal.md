# Kontrak validator kode universal Kasol

Sumber kebenaran backend: Supabase Control `hhywrvedlwljawgxzpkq`.
Skema berlaku sejak migrasi `referral-tier-bulanan.migration.sql` diterapkan
13 Des 2026 atas perintah nobi.

## Aturan

- Diskon pemakai kode referral **5% pembelian pertama** pembeli di ekosistem
  Kasol. Beli kode sendiri: tanpa diskon dan tanpa fee.
- Fee pemilik kode per item terverifikasi, cap **Rp300.000/item**, dari nominal
  yang dibayar pembeli sesudah diskon.
- Tier mitra bulanan per item terverifikasi (Asia/Jakarta): Bronze 1–10 item
  8%, Silver 11–50 item 10%, Gold 51+ item 15%. Persen final berlaku ke semua
  item bulan itu; reset tiap bulan; item ikut bulan verifikasi selesai.
- User biasa (punya kode, bukan mitra terdaftar): Bronze tetap 8%.
- Cair mitra maks tanggal 7, user biasa maks tanggal 14 bulan berikutnya;
  minimum cair Rp100.000; saldo tunai atau beli lisensi.
- Referral + promo **boleh ditumpuk** (keputusan nobi 2026-12-14,
  menggantikan ambil-terbesar): basis diskon referral = harga sesudah
  promo. Pembeli diberi pilihan visual di tiap aplikasi/layanan
  (tumpuk keduanya / promo saja / referral saja); pilihan pembeli
  yang dikirim ke server.
- Atribusi otomatis (keputusan nobi 2026-12-14): pengunjung lewat
  tautan undangan (`?ref=MKS-…`) otomatis membawa kode pengundang
  sampai checkout di semua produk Kasir Solo, tanpa ketik manual.
  Atribusi berlaku **30 hari sejak klik terakhir**; tautan undangan
  lain menggantikan yang lama (klik terakhir menang). Diskon 5%
  hanya pembelian pertama; pembelian berikutnya dalam masa atribusi
  kode tetap tercatat supaya fee pengundang tetap jalan.
- Fee tetap masuk pada pembelian berikutnya; yang hanya pembelian pertama
  adalah diskon pemakai kode.

## RPC validator

```http
POST https://hhywrvedlwljawgxzpkq.supabase.co/rest/v1/rpc/referral_validate_code
apikey: <anon key>
Authorization: Bearer <JWT sesi Akun Kasol pembeli>
Content-Type: application/json
```

Auth wajib: grant hanya `authenticated` + `service_role`, anon ditolak.
`p_buyer_gid` hanya boleh diisi server (`service_role`); dari sesi pembeli
kosongkan, gid diambil dari JWT (`app_metadata.gid`), tidak pernah dari body
yang bisa dipalsukan. Harga `p_amount` wajib harga katalog server aplikasi,
bukan harga kiriman browser.

Parameter persis:

```json
{
  "p_code": "MKS-F36FB9",
  "p_amount": 29000,
  "p_app_type": "idebisnis",
  "p_buyer_gid": null,
  "p_promo_code": null,
  "p_item_key": "IB-KOPI-GEROBAKAN",
  "p_package_key": "blueprint"
}
```

- `p_code`: satu kolom form universal; boleh kode referral atau kode promo.
- `p_promo_code`: hanya bila aplikasi punya kolom promo terpisah.
- `p_item_key`/`p_package_key`: cakupan promo Ide Bisnis; aplikasi lain
  kirim kunci produk/paketnya atau `null`.

Respons sukses (contoh pembelian pertama Rp29.000):

```json
{
  "ok": true, "valid": true, "kind": "referral", "reason": null,
  "referral_code": "MKS-F36FB9", "promo_code": null,
  "is_mitra": true,
  "is_first_purchase": true, "amount": 29000,
  "referral_discount": 1450, "referral_discount_pct": 5,
  "promo_discount": 0, "promo_valid": false, "promo_reason": null,
  "discount_amount": 1450, "discount_source": "referral",
  "stacking": "stacked", "final_amount": 27550,
  "fee_eligible": true
}
```

Respons gagal: `ok:false, valid:false` + `code`/`reason` salah satu
`invalid_amount`, `not_signed_in`, `buyer_mismatch`, `code_invalid`,
`code_inactive`, `own_code`, `promo_invalid`. Kode referral valid tapi bukan
pembelian pertama: `ok:true, valid:true, reason:"not_first_purchase",
discount_amount:0, fee_eligible:true`.

Validator hanya pratinjau. Saat membuat pesanan, server aplikasi wajib
memvalidasi ulang dalam transaksi pembuatan pesanan (Ide Bisnis:
`ide_bisnis_create_order_v3`, service-role saja) dan menyimpan
`referral_code`, `promo_code`, `discount_amount`/`discount_source`,
`amount_before_discount`, `amount` final.

## RPC catat item terverifikasi

Hanya server aplikasi/Control (`service_role`), sesudah pembayaran benar-benar
terverifikasi admin/sistem:

```http
POST /rest/v1/rpc/referral_record_verified_item
Authorization: Bearer <service role, server saja>
```

```json
{
  "p_app_type": "kamarkos",
  "p_order_ref": "<id pesanan/top-up aplikasi>",
  "p_item_ref": "<kunci produk/paket>",
  "p_buyer_gid": "<gid Akun Kasol pembeli>",
  "p_item_price": 475000,
  "p_referral_code": "MKS-F36FB9",
  "p_verified_at": "2026-12-13T00:00:00Z",
  "p_is_test": false,
  "p_discount_amount": 25000,
  "p_promo_code": null,
  "p_note": null
}
```

Idempoten per `(app_type, order_ref, item_ref)`. Respons berisi
`fee_eligible`, `owner_gid`, dan `summary` bulanan pemilik kode
(`items`, `tier_name`, `tier_pct`, `fee`, `fee_test`, `fee_non_test`,
`payout_due_date`). Pembelian tanpa kode tetap dicatat dengan
`p_referral_code:null` agar pembelian pertama berikutnya terdeteksi.

## KamarKos

- `p_app_type:"kamarkos"`. Harga dari katalog/paket server KamarKos.
- Jalur saldo: top-up saldo rupiah adalah item pembelian. Validator dipanggil
  sebelum top-up dibuat; diskon 5% pembelian pertama memotong nominal bayar
  top-up, saldo yang masuk tetap nominal top-up yang dipilih.
  Contoh top-up Rp500.000 pertama berkode: bayar Rp475.000, saldo masuk
  Rp500.000, fee pemilik kode dari Rp475.000.
- Sesudah bukti top-up terverifikasi: catat item
  `order_ref=<id top-up>`, `item_ref="topup-saldo"`,
  `item_price=<nominal dibayar>`. Pemotongan saldo harian per kamar bukan
  item pembelian dan tidak menghasilkan fee.
- Jalur TES: `p_is_test:true`, catatan diawali `TES`, fee masuk ringkasan
  sebagai `fee_test` dan tidak bisa dicairkan; dibersihkan dengan menghapus
  baris `referral_items`/`referral_purchase_ledger`/`referral_balance_ledger`
  berpenanda TES itu.

## Masjid Neon / Manajemen Masjid

- Harga dari katalog Control produk Masjid (bukan hardcode aplikasi);
  `p_app_type` mengikuti `app_type` produk katalognya, `p_item_key` kode
  produk, `p_package_key` paket lisensi.
- Keadaan katalog 13 Des 2026: dua kartu produk terpisah.
  **Manajemen Masjid** (`app_type=masjid`, kode `MASJID`) berharga
  **Rp 200.000**. **Masjid Neon** (`app_type=masjid-neon`, kode
  `MASJID-NEON`) berharga **Rp 500.000** atas keputusan nobi. Keduanya
  status `development`, `visible=false` — tampil sebagai kartu tersembunyi
  di katalog Control dan RLS `products` menyembunyikannya dari katalog
  publik. Jangan digabung.
- Baca harga tanpa menerbitkan produk: RPC `app_license_offer`
  (JWT sesi Akun Kasol / service_role, anon ditolak),
  `POST /rest/v1/rpc/app_license_offer` body
  `{"p_app_key":"masjid-neon"}` untuk Masjid Neon atau
  `{"p_app_key":"masjid"}` untuk Manajemen Masjid →
  `{ok,name,app_type,kode_produk,price,price_label,status,visible}`.
  Aplikasi memakai `price` ini sebagai `p_amount` validator.
- Order aktivasi lisensi: validator sebelum order dibuat, diskon terbesar
  referral/promo, lisensi aktif sesudah pembayaran terverifikasi, lalu catat
  item `order_ref=<id order>`, `item_ref=<kode produk>`,
  `item_price=<nominal dibayar>`.
- Jalur TES (Control/server saja, service_role): RPC
  `control_activate_test_license(p_buyer_gid,p_app_type,p_order_ref,
  p_referral_code,p_expires_at)` — memvalidasi kode, mengaktifkan lisensi
  serial `TES-<APP>-…` + membership owner akun uji, mencatat item
  `is_test:true` (fee `fee_test`, tidak bisa dicairkan). Idempoten per
  `p_order_ref`. Cabut/bersihkan: `control_revoke_test_license(
  p_buyer_gid,p_app_type,p_order_ref)`.
- Bukti 13 Des 2026: akun Tes Masjid Neon 2026-12-13, kode MKS-F36FB9,
  Rp200.000 − 5% = **Rp190.000**, lisensi TES aktif
  (`TES-MASJID-F7FE709CF237`, order_ref `TES-MASJID-20261213`), fee_test
  item ini Rp15.200 (Bronze 8%) masuk pemilik kode. Sesudah produk Masjid
  Neon Rp500.000 dibuat, lisensi TES lama itu dibiarkan apa adanya sebagai
  catatan tes pada produk Manajemen Masjid.

## Ide Bisnis (sudah hidup)

Edge Function `ide-bisnis-orders` v9: aksi `validate_code`
(`{action:"validate_code",blueprint_key,package_key,referral_code?,promo_code?}`)
dan `create` memakai `ide_bisnis_create_order_v3`. JWT Akun Kasol wajib,
gid dari sesi, harga dari katalog Control.


Catatan batch keamanan 14 Des 2026: promo+referral ditumpuk
(promo dulu, referral 5% pembelian pertama dari sisa) di validator,
preview checkout, dan pembuatan pesanan — kontraknya sama
(`stacking: "stacked"`). Validator tidak lagi mengembalikan
`owner_name`/`owner_gid`.
