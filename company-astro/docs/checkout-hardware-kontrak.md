# Kontrak Checkout Toko Hardware — Company ↔ Control

Status: lokal, **belum aktif**. Tombol bayar mati sampai endpoint
Control LIVE terverifikasi + deploy atas perintah Amin.
`hardware_orders` sudah live di Supabase produksi.

## Jalur aman (kunci tidak ke browser)

```
Browser (JWT Akun Kasol)
  -> POST /api/hardware-orders            (server Company, Astro ISR)
       verifikasi JWT ke Supabase Auth, global_identity_id +
       buyer_wa dari akun, whitelist field, ongkir/diskon klien = 0
  -> POST https://ctrl.kasirsolo.com/api/hardware-orders
       header x-mesin-key dari env SERVER Company saja
       body action=create
```

Env server Company (Vercel, bukan publik, tidak pernah ke klien):

- `HARDWARE_CHECKOUT_AKTIF=1` — saklar aktif (default mati)
- `HARDWARE_ORDER_MESIN_KEY` — nilai sama `MESIN_ARTIKEL_KEY`
  Control (fallback nama `MESIN_ARTIKEL_KEY`)
- `HARDWARE_ORDER_ENDPOINT` — opsional, default
  `https://ctrl.kasirsolo.com/api/hardware-orders`
- `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY` — hanya
  untuk upload bukti privat + cek kepemilikan pesanan di server
  Company (sudah ada di Vercel Company; tidak pernah ke klien)

Tanpa saklar/kunci: `POST /api/hardware-orders` menjawab
`503 {ok:false,error:"checkout_belum_aktif"}` dan UI tombol mati.

## Sesi Akun Kasol: masuk inline di origin Company

Sesi Supabase Auth tersimpan per-origin (localStorage
`ksr_account_session`, `detectSessionInUrl: false` di
`src/lib/account.ts`). Masuk di `mitra.kasirsolo.com` karena itu
TIDAK terbaca di `www.kasirsolo.com`, dan sebaliknya — nama
storageKey sama tidak menyeberangkan sesi antar-origin.

Checkout karena itu punya form masuk/daftar WA+PIN inline di
`/hardware/keranjang` memakai `masuk()`/`daftar()`/`keluar()`/
`sesiSekarang()`/`profil()` yang sudah ada: sesi lahir dan
tersimpan di origin Company, status sudah masuk tampil (nama +
WA tersamar) dengan tombol keluar, dan access token hanya
dikirim sebagai header `Authorization` ke `/api/hardware-orders`
se-origin. **Token tidak pernah diterima/dikirim lewat URL**
(query/hash) — tidak ada jalur "kembali dari Mitra membawa
token", dan jangan ditambah: token di URL bocor ke riwayat,
log, dan referer.

Kontrak kembali Mitra: tautan Mitra di checkout sekunder saja
("Buka Akun Kasol di Mitra ↗", tab baru) untuk mengelola akun/
memantau pesanan (`/akun?tab=pesanan` sesudah pesanan dibuat).
Kembali ke checkout = kembali ke tab Company; bila sesi Company
belum ada, pengguna masuk lagi di form inline dengan WA+PIN
yang sama (satu akun, sesi per-origin). Halaman lain yang masih
menautkan tombol akun ke Mitra (nav, detail hardware) tidak
menjadi prasyarat checkout.

## Stok publik terbatas

Etalase/checkout membaca stok server-side berurutan
(`src/data/toko-hardware-live.ts`): RPC
`hardware_stock_publik()` dulu (hanya `product_key` +
`stok_tersedia`), fallback tabel `hardware_stock`, keduanya
gagal = stok `null` → status "Stok dikonfirmasi saat pesan".
Usulan SQL RPC `security definer` + grant anon/authenticated
ada di `docs/sql/hardware-stock-publik.sql` — **belum
dijalankan ke produksi**, menunggu perintah Amin; tabel
`hardware_stock` tidak dibuka ke anon.

## Request browser → server Company

`Authorization: Bearer <access token Akun Kasol>` wajib.
Tanpa sesi valid: `401 wajib_akun_kasol`. Checkout wajib masuk
Akun Kasol dulu; WA ketikan bebas tidak dipakai sebagai kaitan
pesanan/garansi.

```json
{
  "items": [{"hardware_id": 1, "varian_id": "std", "qty": 1}],
  "buyer_name": "Nama penerima",
  "buyer_address": "Alamat, Kota",
  "payment_method": "qris",
  "referral_code": null,
  "promo_code": null,
  "note": "",
  "idempotency_key": "uuid per percobaan checkout"
}
```

Harga snapshot client tidak dikirim dan tidak dipercaya.

## Server Company → Control (`action=create`)

Menambah `global_identity_id` + `buyer_wa` dari JWT terverifikasi,
memaksa `shipping_cost: 0`, `discount_amount: 0` (ongkir server +
validasi referral/promo penuh belum ada di Control; klien tidak
boleh menentukan ongkir/diskon). Kode referral/promo terisi
DITOLAK `promo_belum_aktif` (field UI nonaktif + catatan jujur) —
kode tidak dicatat diam-diam tanpa diskon; diskon 5% pembelian
pertama + fee tier (Bronze 8/Silver 10/Gold 15, cap
Rp300rb/item, fee tidak tampil ke pembeli) menunggu validasi
server Control, baru field dihidupkan lagi.

Sebelum diteruskan, proxy membaca katalog + stok segar
server-side (tanpa fallback katalog build) dan menolak:
stok efektif tidak diketahui (tidak ada `varian.stok` dan tidak
ada baris stok publik) = `409 stok_belum_diketahui`; qty
melebihi stok diketahui (item duplikat dijumlahkan per kolam
stok) = `stok_habis`; varian tidak ditemukan di katalog segar
= `varian_tidak_ditemukan`; produk tidak tayang =
`tidak_tayang`. Ini mencegah oversell buta; reservasi atomik
tetap celah Control.

Control memvalidasi ulang dari `site_content.hardware`:
`tayangToko`, harga katalog/varian, stok varian; kode unik 3
digit; `payable_amount = subtotal + ongkir - diskon + kode unik`;
status awal `menunggu_bayar`; idempotency mengembalikan pesanan
lama (`duplicate:true`).

Respons: `{ok:true, order:{...}, payment_instruction:{...}}`
atau `{ok:false, error, message}`. Error dikenal:
`wajib_akun_kasol`, `data_kurang`, `tidak_tayang`,
`harga_belum`, `stok_habis`, `stok_belum_diketahui`,
`varian_tidak_ditemukan`, `promo_belum_aktif`, `unauthorized`,
`bad_json`, `aksi_tidak_dikenal`, `server`.

Sesudah create sukses server Company membaca settings
`bank_info`/`qris_url` (policy payment read anon; bentuk sama
checkout Ide Bisnis: `qris_url={url}`,
`bank_info={bank,account_number,account_name}`) dan melampirkan
`payment_instruction` terstruktur (di respons + di `order`).
Nilai tidak di-hardcode; settings gagal/kosong/sebagian =
`tersedia:false` dan UI menampilkan jujur instruksi belum
tersedia. UI merender QRIS (gambar) atau bank/nama/nomor sesuai
metode (cadangan metode lain bila pilihan belum tersedia).

Ongkir: `payable_amount` saat ini = total barang + kode unik,
ongkir 0 belum termasuk. UI karena itu TIDAK menyuruh "bayar
tepat": teks hasil = total barang + kode unik, ongkir
dikonfirmasi admin, jangan bayar dulu sampai total final dari
admin; instruksi bayar resmi tetap ditampilkan untuk total
final itu. Kontradiksi yang disadari: instruksi tampil sebelum
nominal final diketahui — mitigasinya teks jangan-bayar-dulu;
keputusan bisnis ongkir tidak diubah di sini.

## Bukti bayar (`action=proof`)

Browser mengirim `multipart/form-data` (`order_id` + `file`) ke
proxy Company yang sama (gate checkoutAktif tetap wajib).
Server Company: JWT Akun Kasol valid; query `hardware_orders`
via service key server — pesanan harus milik
`global_identity_id` JWT (bukan milik = 404 `tidak_ada`) dan
status `menunggu_bayar`/`menunggu_verifikasi` (selain itu 409
`status_tidak_bisa_bukti`); file ≤5MB, MIME + magic bytes
jpg/png/webp harus cocok; upload ke bucket privat `bukti` path
`hardware/<order-id>/<uuid>.<ext>` (ekstensi dari magic bytes);
lalu Control `action=proof` dengan `x-mesin-key` +
`proof_path`. Control gagal -> file terunggah dihapus lagi.
Service key server kosong = `503 proof_belum_aktif`. UI: input
file custom + tombol unggah di panel hasil sesudah pesanan
dibuat, status hasil jujur. Unggah ulang sesudah meninggalkan
halaman belum ada jalurnya di Company (pantau via Mitra).

## Celah diketahui sebelum aktif

1. Reservasi stok belum atomik (`hardware_stock.stock_reserved`
   belum dipegang saat create, belum lepas saat batal/kedaluwarsa)
   — guard stok proxy hanya membaca segar, dua checkout bersamaan
   masih bisa sama-sama lolos.
2. Validasi referral/promo + diskon belum server-side penuh —
   sementara kode ditolak `promo_belum_aktif`, field UI nonaktif.
3. Ongkir belum dihitung server (UI: dikonfirmasi admin, jangan
   bayar dulu) — payable belum final sampai admin konfirmasi.
4. Varian tidak ditemukan di Control jatuh ke harga produk —
   proxy sekarang menolaknya dari katalog segar; perketat juga
   di Control untuk jalur lain.
5. Unggah bukti hanya dari panel hasil sesudah pesanan dibuat;
   belum ada jalur unggah susulan di Company/Mitra.
6. `hardware_stock` masih 0 baris: selama stok publik kosong dan
   varian tanpa `stok`, guard menolak semua item
   (`stok_belum_diketahui`) — isi stok dulu sebelum aktivasi.

Aktifkan hanya sesudah: endpoint Control LIVE terverifikasi,
env server Company terisi Amin, deploy Company atas perintah Amin.
