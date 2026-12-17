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
- `RAJAONGKIR_API_KEY` — kunci RajaOngkir (Komerce) server saja;
  Amin isi kapan-kapan. Kosong = ongkir otomatis belum aktif,
  fallback konfirmasi admin (tanpa fetch upstream)
- `RAJAONGKIR_ORIGIN_ID` — opsional; id tujuan asal pengirim.
  Kosong = server mencari "Kartasura" sekali ter-cache dan
  memilih label yang memuat Kartasura + Sukoharjo
- `ONGKIR_BERAT_KEMASAN_GRAM` — opsional; tambahan berat kemasan
  (gram) di atas total `beratGram` katalog. Kosong = 0; terisi
  bukan angka >= 0 = berat tidak diketahui (fallback jujur)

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
  "shipping": {"destination_id": "12345", "kurir": "jne", "layanan": "REG"},
  "note": "",
  "idempotency_key": "uuid per percobaan checkout"
}
```

Harga snapshot client tidak dikirim dan tidak dipercaya.
`shipping` opsional (boleh `null`/tidak ada = perilaku lama):
isinya HANYA pilihan `destination_id` + `kurir` + `layanan`
dari opsi `/api/ongkir`. Angka ongkir dari klien tidak pernah
dibaca/dipercaya — server menghitung ulang (lihat Ongkir).

## Server Company → Control (`action=create`)

Menambah `global_identity_id` + `buyer_wa` dari JWT terverifikasi,
memaksa `discount_amount: 0` (validasi referral/promo penuh belum
ada di Control; klien tidak boleh menentukan diskon).
`shipping_cost` hanya dari hitung ulang server RajaOngkir yang
cocok pilihan klien (+ `shipping_courier: "KURIR LAYANAN"`);
selain itu `shipping_cost: 0` fallback konfirmasi admin. Kode referral/promo terisi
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

## Ongkir RajaOngkir (server Company)

Mesin: `src/logic/ongkir-server.ts` (murni, fetch injeksi,
diuji `node scripts/uji-ongkir.mjs`) + endpoint
`POST /api/ongkir` (`src/pages/api/ongkir.ts`, prerender false,
same-origin, rate limit 30/menit/IP dari `x-forwarded-for`
pertama -> `429 terlalu_banyak_permintaan`). API key hanya env
server `RAJAONGKIR_API_KEY`, tidak pernah ke klien/log; error
mentah upstream tidak diteruskan. Upstream resmi:
`https://rajaongkir.komerce.id/api/v1`, header `key: <APIKEY>`;
kurir whitelist `jne,jnt,sicepat,anteraja,pos` dalam satu
panggilan `courier` gabungan titik-dua, `price=lowest`.
Hasil cari tujuan + hitung di-cache TTL 10 menit di proses
server; origin Kartasura ter-cache 24 jam.

```json
{"action": "cari_tujuan", "q": "kartasura"}
-> {"ok": true, "tujuan": [{"id": "12345", "label": "...", "zip_code": "57161"}]}

{"action": "hitung", "destination_id": "12345",
 "items": [{"hardware_id": 1, "varian_id": "std", "qty": 1}]}
-> {"ok": true, "berat_gram": 2250,
    "opsi": [{"kurir": "jne", "layanan": "REG", "deskripsi": "...",
              "ongkir": 15000, "etd": "2-3 day"}]}
```

`q` minimal 3 karakter (`400 kata_kunci_kurang`). Berat
`hitung` dihitung server dari katalog segar Supabase anon
(pola hardware-orders, tanpa fallback katalog build):
`sum(qty x beratGram)` + `ONGKIR_BERAT_KEMASAN_GRAM`. Opsi
hanya kurir whitelist dengan cost > 0, urut termurah.
`destination_id` tujuan tidak disimpan Control — yang tercatat
di pesanan hanya `shipping_cost` + `shipping_courier`; alamat
tujuan tetap `buyer_address` ketikan pembeli.

Fallback jujur, tarif tidak pernah dikarang:

- Key kosong -> `503 {ok:false,error:"ongkir_belum_aktif",
  fallback:"konfirmasi_admin",message}` tanpa fetch upstream.
- Upstream gagal/bentuk rusak/tidak ada opsi lolos ->
  `502 ongkir_gagal` + fallback yang sama.
- Ada item `beratGram` null/produk tidak dikenal/katalog segar
  tidak terjangkau -> `422 berat_belum_diketahui` + fallback.

Integrasi pesanan: `body.shipping {destination_id,kurir,
layanan}|null` di `POST /api/hardware-orders` hanya pilihan.
Server menghitung ulang dengan katalog segar guard stok yang
sudah diambil, sebelum Control. Cocok kurir+layanan ->
`shipping_cost` = ongkir hasil server, `shipping_courier` =
`"KURIR LAYANAN"` (mis. `"JNE REG"`), ikut masuk
`payable_amount` Control. Key kosong/gagal/pilihan tidak
cocok/berat tidak diketahui -> `shipping_cost: 0`, pesanan
tetap dibuat seperti sekarang, respons sukses menyertakan
`shipping_fallback: true` + `shipping_fallback_reason`
(`ongkir_belum_aktif`|`ongkir_gagal`|`berat_belum_diketahui`|
`pilihan_tidak_cocok`|`pilihan_tidak_valid`) +
`shipping_fallback_message` (di respons dan di `order`).
Tanpa `shipping` perilaku lama persis (ongkir 0, tanpa field
fallback). Selama ongkir fallback/belum termasuk payable, UI
TIDAK menyuruh "bayar tepat": total barang + kode unik,
ongkir dikonfirmasi admin, jangan bayar dulu sampai total
final dari admin; instruksi bayar resmi tetap ditampilkan
untuk total final itu.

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
3. Mesin ongkir server RajaOngkir sudah ada (`/api/ongkir` +
   hitung ulang di create), tapi belum aktif sampai Amin mengisi
   `RAJAONGKIR_API_KEY` (+ opsional origin/kemasan), `beratGram`
   katalog terisi, dan UI keranjang memakai kontraknya. Sampai
   itu fallback konfirmasi admin; payable belum final.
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
