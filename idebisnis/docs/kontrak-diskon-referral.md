# Kontrak diskon referral 5% — Edge Function `ide-bisnis-orders`

Status per 13 Des 2026: **terhubung produksi.** Validator bersama
`referral_validate_code` + kolom `referral_discount` + RPC atomik
`ide_bisnis_create_order_v2` diterapkan ke Supabase Control
(migrasi `control/docs/ide-bisnis-referral-diskon.migration.sql`),
Edge Function `ide-bisnis-orders` v8 ter-deploy dengan aksi
`validate_referral`. Basis diskon = harga sesudah promo.
Pembelian pertama = belum ada pesanan terverifikasi dan belum
pernah diskon referral pada pesanan aktif. Transaksi uji
MKS-F36FB9: Rp29.000 − Rp1.450 = Rp27.550, terverifikasi tes
tanpa uang, fee Rp2.204 tercatat. Dokumen ini kontrak yang harus dipenuhi Edge
Function produksi sebelum diskon referral benar-benar memotong
harga. Client tidak menghitung potongan dari tebakannya sendiri:
baris "Diskon referral 5%" di ringkasan checkout hanya tampil dari
angka yang dikembalikan server, dan selama aksi di bawah belum ada,
tombol Pakai pada kolom referral menjawab jujur "Validasi kode
referral belum terhubung, jadi harga belum dipotong. Kodemu tetap
tercatat di pesanan ini." Checkout tidak terblokir dan total tidak
berubah.

## Aturan bisnis (keputusan nobi)

- Kode referral memberi **diskon 5% untuk pembelian pertama** pembeli.
- Kode harus ada dan aktif, dan **bukan kode milik pembeli sendiri**.
- Fee untuk pemilik kode adalah urusan terpisah (tier mitra/user
  biasa, cap per item) dan tidak mengubah kontrak ini.
- Aturan tumpuk referral + promo adalah keputusan nobi; kontrak di
  bawah sudah menyiapkan rincian gabungan satu hitungan server
  supaya keputusan apa pun (boleh tumpuk / pilih terbesar / dll.)
  ditegakkan server, bukan dijumlahkan client.

## Aksi baru: `validate_referral`

Request (JWT Akun Kasol seperti aksi lain, `POST
/functions/v1/ide-bisnis-orders`):

```json
{
  "action": "validate_referral",
  "blueprint_key": "<kunci katalog Control>",
  "package_key": "blueprint | blueprint_app | blueprint_app_template",
  "referral_code": "MKS-XXXXXX",
  "promo_code": "<opsional, hanya bila promo sudah terpakai>"
}
```

Server wajib memeriksa, dari data Control/Supabase (bukan dari
kiriman client):

1. Sesi pembeli valid; identitas pembeli dari JWT.
2. `referral_code` dinormalkan (trim, tidak peka huruf besar/kecil),
   ada, dan aktif.
3. Pemilik kode bukan pembeli sendiri.
4. Pembelian pertama: pembeli belum punya pesanan terverifikasi
   sebelumnya (definisi persis — semua blueprint atau per blueprint,
   dan status apa yang dihitung — mengikuti keputusan nobi; client
   tidak menebaknya).
5. Harga paket dari katalog Control saat itu (`original_amount`).
6. `referral_discount = round(5% × basis)` — basis (harga awal atau
   sesudah promo) mengikuti aturan tumpuk keputusan nobi.
7. Bila `promo_code` dikirim dan aturan tumpuk mengizinkan, hitung
   juga `promo_discount` dalam rincian yang sama; bila tidak
   diizinkan tumpuk, tolak dengan kode error di bawah supaya client
   membatalkan preview dan pembeli memilih.

Respons sukses (`ok: true`, client membaca field ini persis;
camelCase juga diterima client):

```json
{
  "ok": true,
  "referral": {
    "referral_code": "MKS-XXXXXX",
    "original_amount": 289000,
    "referral_discount": 14450,
    "promo_discount": 0,
    "final_amount": 274550
  }
}
```

Syarat client menerima preview: `original_amount`,
`referral_discount > 0`, dan `final_amount` semua ada. Kurang dari
itu client menampilkan keadaan belum terhubung dan tidak memotong
harga. Client menampilkan `final_amount` sebagai Total bayar apa
adanya; client tidak menjumlah/mengurang sendiri.

Respons gagal: `{ "ok": false, "code": "..." }` dengan salah satu
kode berikut untuk "kode tidak bisa dipakai" — client menjawab
generik ("Kode referral tidak bisa dipakai untuk pesanan ini…"),
alasan persis tidak dibocorkan ke pembeli:

- `referral_invalid` / `invalid_referral`
- `referral_not_found`
- `referral_own_code`
- `referral_not_first_purchase`

Kode error lain (termasuk aksi belum dikenal) client tampilkan
sebagai belum terhubung, bukan menyalahkan kode pembeli. Sesi
kedaluwarsa dan origin tidak diizinkan diteruskan apa adanya
seperti aksi lain.

## Aksi `create` (sudah ada, perlu diperluas)

Request tidak berubah (`referral_code` dan `promo_code` sudah
dikirim). Server wajib mengulang pemeriksaan yang sama seperti
`validate_referral` saat membuat pesanan (preview bukan bukti;
kuota/status bisa berubah di antara cek dan checkout), lalu
menyimpan dan mengembalikan rincian pada baris pesanan:

- `amount_before_discount` — harga katalog sebelum potongan apa pun
- `promo_discount` — potongan promo saja (0 tanpa promo)
- `referral_discount` — potongan referral saja (0 tanpa referral
  yang lolos)
- `amount` — total akhir yang dibayar
  (`amount_before_discount − promo_discount − referral_discount`)

Bila kode referral ternyata tidak bisa dipakai saat `create`,
server menolak dengan kode error referral di atas dan pesanan harga
penuh **tidak** dibuat diam-diam (pola yang sama seperti promo
saat ini). Client membatalkan preview referral dan menampilkan
pesannya; pembeli bisa mengosongkan kode lalu lanjut.

## Aksi `list` (sudah ada)

Baris pesanan ikut mengembalikan `referral_discount` (dan
`referral_code` seperti sekarang) supaya detail pesanan dan kartu
Blueprint Saya menampilkan baris "Diskon referral 5%" dari data
server. Client hanya membaca field eksplisit `referral_discount`;
selisih harga tidak pernah dilabeli referral oleh client.

## Yang belum dikerjakan / menunggu keputusan

- Client beta: tombol Pakai ada di batch lokal preview; naik ke
  beta mengikuti perintah deploy berikutnya (checkout beta lama
  pun sudah memotong lewat server saat kode dikirim).


## Atribusi otomatis (2026-12-14, lokal — belum deploy)

Keputusan nobi: pengunjung lewat tautan undangan otomatis membawa
kode pengundang sampai checkout, berlaku 30 hari sejak klik
terakhir (klik terakhir menang), promo boleh ditumpuk dengan
referral dan pembeli diberi pilihan visual (tumpuk / promo saja /
referral saja), pembelian berikutnya fee pengundang tetap jalan.

Client lokal: atribusi disimpan localStorage + cookie 30 hari,
dicek otomatis ke `validate_referral` saat checkout dibuka (tanpa
ketik manual), dan tetap dikirim sebagai `referral_code` saat
pesanan dibuat walau pratinjau gagal karena layanan belum
terhubung. `validate_referral` lokal mengembalikan
`referral_discount: 0, is_first_purchase: false, fee_eligible: true`
untuk pembelian berikutnya, bukan penolakan.

Server yang masih harus naik sebelum perilaku ini hidup di
produksi: migrasi `control/docs/ide-bisnis-atribusi-referral-otomatis.migration.sql`
(RPC `ide_bisnis_create_order_v2` tidak lagi menolak
`referral_not_first_purchase`) + deploy Edge Function
`ide-bisnis-orders`. Sampai keduanya naik, server produksi lama
masih menolak kode referral pada pembelian berikutnya.
