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
boleh menentukan ongkir/diskon). Referral/promo code diteruskan
untuk dicatat; diskon 5% pembelian pertama + fee tier
(Bronze 8/Silver 10/Gold 15, cap Rp300rb/item, fee tidak tampil
ke pembeli) menunggu validasi server Control.

Control memvalidasi ulang dari `site_content.hardware`:
`tayangToko`, harga katalog/varian, stok varian; kode unik 3
digit; `payable_amount = subtotal + ongkir - diskon + kode unik`;
status awal `menunggu_bayar`; idempotency mengembalikan pesanan
lama (`duplicate:true`).

Respons diteruskan apa adanya: `{ok:true, order:{...}}` atau
`{ok:false, error, message}`. Error dikenal: `wajib_akun_kasol`,
`data_kurang`, `tidak_tayang`, `harga_belum`, `stok_habis`,
`unauthorized`, `bad_json`, `aksi_tidak_dikenal`, `server`.
Instruksi bayar resmi (QRIS/rekening) belum dikembalikan endpoint
— UI hanya menampilkan total tepat + kode unik + metode, dan
tautan pantau `mitra.kasirsolo.com/akun?tab=pesanan`.

## Bukti bayar (`action=proof`)

Gate Control diperluas: `x-mesin-key` boleh `create` + `proof`.
Namun action proof saat ini hanya mem-patch `proof_path` teks;
jalur upload file ke storage privat belum ada. Proxy Company
menjawab `501 proof_belum_aktif` dan tombol bukti di UI mati
jujur sampai upload privat + kepemilikan pesanan (global_identity_id
sama dengan JWT) divalidasi server.

## Celah diketahui sebelum aktif

1. Reservasi stok belum atomik (`hardware_stock.stock_reserved`
   belum dipegang saat create, belum lepas saat batal/kedaluwarsa).
2. Validasi referral/promo + diskon belum server-side penuh.
3. Ongkir belum dihitung server (UI: dikonfirmasi admin).
4. Instruksi bayar resmi belum dari endpoint.
5. Varian tidak ditemukan di Control jatuh ke harga produk —
   proxy/UI mengandalkan katalog segar; perketat di Control.
6. Upload bukti privat belum ada (di atas).

Aktifkan hanya sesudah: endpoint Control LIVE terverifikasi,
env server Company terisi Amin, deploy Company atas perintah Amin.
