# Kontrak Checkout Toko Hardware — Company ↔ Control

Status: lokal, **belum aktif**. Tombol bayar mati
("Pembayaran online belum aktif") sampai RPC atomik Control
terpasang di produksi + endpoint Control LIVE terverifikasi +
deploy atas perintah Amin. `hardware_orders` sudah live di
Supabase produksi.

Jalur pembuatan pesanan atomik server adalah RPC Control
`public.app_create_hardware_order` (SQL file lokal sisi Control:
`control/docs/hardware-checkout-atomik.migration.sql` di repo
kasol, **belum produksi**): reservasi stok + idempotency +
validasi referral/promo + harga server di dalam satu transaksi
RPC. Company tidak membuat pesanan/reservasi sendiri.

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

Stok SATU SUMBER `hardware_stock` (kolam `<id>` /
`<id>:<varian_id>`; `varian[].stok` JSON dipensiunkan, tidak
dibaca Company lagi — peta lengkap `docs/gid-stok-satu-sumber.md`).
Semua permukaan membaca lewat jalur tunggal
`src/logic/stok-hardware.ts` berurutan: RPC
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

Menambah `global_identity_id` (gid KANONIS
`current_global_identity_id()` yang diselesaikan proxy dari JWT
pembeli — bukan auth uid mentah; gagal menyelesaikan = pesanan
ditolak, lihat `docs/gid-stok-satu-sumber.md`) + `buyer_wa` dari
JWT terverifikasi
dan meneruskan JWT pembeli server-ke-server (header
`Authorization: Bearer …`, HTTPS, tidak lewat URL/log) supaya
Control memanggil RPC sebagai `authenticated` pembeli.
`discount_amount` TIDAK dikirim Company sama sekali — diskon
hanya hasil `referral_validate_code` di dalam RPC.
`shipping_cost` hanya dari hitung ulang server RajaOngkir yang
cocok pilihan klien (+ `shipping_courier: "KURIR LAYANAN"`);
selain itu `shipping_cost: 0` fallback konfirmasi admin. Kode
referral/promo diteruskan apa adanya (trim + huruf besar saja)
untuk divalidasi RPC; field UI aktif, diskon hanya tampil dari
respons server. Diskon referral 5% pembelian pertama / promo
terbesar saja; fee tier (Bronze 8/Silver 10/Gold 15, cap
Rp300rb/item) dicatat server saat verifikasi dan **tidak tampil
ke pembeli**. Server lama yang belum mendukung kode wajib
menolak `promo_belum_aktif` SEBELUM pesanan/reservasi dibuat;
respons sukses tanpa gemaan validasi (`discount_amount`) diberi
peringatan jujur ke pembeli oleh proxy Company, bukan pura-pura
diskon diterapkan.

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
Company mengirim `shipping_destination_id` + `shipping_courier`
+ `shipping_service` ke Control untuk disimpan di pesanan
(termasuk saat ongkir fallback admin). **Celah RPC saat ini:**
`app_create_hardware_order` belum punya parameter destination/
note, jadi Control harus menambah parameter
`p_shipping_destination_id`/`p_note` (usulan, belum fakta) atau
menyimpan keduanya dalam transaksi yang sama; sampai itu proxy
memberi peringatan jujur bila gemaan `shipping_destination_id`
tidak ada di respons. Alamat tujuan tetap `buyer_address`.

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
dibuat, **plus panel bukti susulan** di halaman keranjang
(nomor pesanan + file, wajib masuk Akun Kasol yang sama) untuk
pesanan `menunggu_bayar`/`menunggu_verifikasi` sesudah
meninggalkan halaman. Selama checkout belum aktif panel mati
jujur (tombol nonaktif + catatan; server menjawab
`checkout_belum_aktif`). Jalur token sekali-pakai (tautan
susulan tanpa akun) menunggu Control: token di-hash di server,
kedaluwarsa, sekali pakai — Company tidak mengarang verifikasi
token sendiri.

## Kontrak RPC atomik `app_create_hardware_order` (persis SQL Control lokal)

Definisi dibaca dari `~/workspace/kasol/control/docs/hardware-checkout-atomik.migration.sql`
(21 Des 2026; lokal, belum produksi). Parameter persis:

```sql
public.app_create_hardware_order(
  p_items jsonb,              -- [{hardware_id, varian_id, qty}]
  p_buyer_name text,
  p_buyer_wa text,
  p_buyer_address text default '',
  p_shipping_cost bigint default 0,
  p_shipping_courier text default '',
  p_payment_method text default 'qris',
  p_referral_code text default null,
  p_promo_code text default null,
  p_idempotency_key text default null,
  p_reserve_hours int default 24)
returns jsonb  -- security definer, grant execute: authenticated
```

Pemetaan Company → Control (`action=create`) → RPC: `items`→
`p_items`, `buyer_name`→`p_buyer_name`, `buyer_wa` (dari JWT)→
`p_buyer_wa`, `buyer_address`→`p_buyer_address`,
`shipping_cost` (hitung ulang server Company saja)→
`p_shipping_cost`, `shipping_courier`→`p_shipping_courier`,
`payment_method`→`p_payment_method`, `referral_code`→
`p_referral_code`, `promo_code`→`p_promo_code`,
`idempotency_key` (UUID per percobaan dari klien, divalidasi
bentuk UUID oleh proxy)→`p_idempotency_key`. Identitas pembeli
TIDAK parameter: RPC membaca `current_global_identity_id()` dari
JWT pembeli — karena itu Control wajib memanggil RPC dengan JWT
pembeli yang diteruskan proxy Company, bukan service role.
`global_identity_id` di body Company→Control hanya untuk
pencocokan/log Control, bukan sumber identitas RPC.
`shipping_destination_id`, `shipping_service`, `note` dikirim
Company ke Control tetapi **belum ada parameter RPC-nya**
(usulan Control: `p_shipping_destination_id text`,
`p_note text` + kolom pesanan; lihat SQL usulan Company
`docs/sql/checkout-hardware-atomik.sql`, belum dijalankan).

Semantik RPC yang Company andalkan:

- **Reservasi atomik anti-oversell**: baris `hardware_stock`
  dikunci `FOR UPDATE` urut `product_key` (`<id>` atau
  `<id>:<varian_id>`), tersedia = `stock_on_hand -
  stock_reserved`, qty se-kunci dijumlahkan, reservasi +
  insert pesanan satu transaksi; gagal satu item = rollback
  utuh. `reserved_until` = now + `p_reserve_hours` (default
  24 jam), `stock_state='reserved'`.
- **Lepas/konsumsi**: `admin_release_hardware_reservation`
  (batal admin, idempoten), `admin_expire_hardware_reservations`
  (cron: `menunggu_bayar` lewat `reserved_until` → batal +
  lepas), `admin_consume_hardware_reservation` (verifikasi
  bayar: `stock_on_hand` + `stock_reserved` turun bersama,
  fee referral dicatat pemanggil sesudahnya). Ketiganya
  `service_role` saja, bukan jalur Company/pembeli.
- **Idempotency**: `idempotency_key` sama → pesanan lama
  dikembalikan `duplicate:true` sebelum menyentuh stok;
  balapan unik juga mengembalikan pesanan pemenang. Klien
  membuat UUID per percobaan (sidik isi checkout sama = kunci
  sama; isi berubah = kunci baru) + anti klik dobel di klien.
- **Harga/tayang server**: harga dibaca ulang
  `site_content.hardware` (varian.harga fallback price),
  `tayangToko` wajib `true` persis (false/null sembunyi/ditolak).
- **Referral/promo server**: `referral_validate_code(referral,
  subtotal, 'hardware', gid, promo)`; tidak valid → tidak ada
  pesanan/reservasi. Diskon = terbesar saja, dibatasi subtotal.
  Harga/diskon/total klien tidak pernah dibaca RPC maupun proxy.
- **Total**: `payable_amount = max(0, subtotal + shipping_cost
  - discount) + unique_code` (3 digit), status awal
  `menunggu_bayar`.

Respons sukses RPC (datar) yang dinormalkan proxy Company ke
`{ok:true, order:{id:order_id, …}, payment_instruction,
validasi_server}`:

```json
{"ok":true,"order_id":"uuid","status":"menunggu_bayar",
 "subtotal":0,"discount_amount":0,"discount_source":null,
 "shipping_cost":0,"unique_code":123,"payable_amount":0,
 "reserved_until":"timestamptz"}
{"ok":true,"duplicate":true,"order_id":"uuid",
 "status":"menunggu_bayar","payable_amount":0,"unique_code":123}
```

Error RPC `{ok:false, code, reason}` → proxy
`{ok:false, error:code, message}` bahasa pengunjung (tanpa nama
tabel/endpoint): `wajib_akun_kasol`, `data_kurang`,
`ongkir_invalid`, `katalog_kosong`, `tidak_tayang`,
`harga_belum`, `kode_invalid` (reason validator diteruskan,
spesifik per kode), `stok_belum_diisi`, `stok_habis`.
Error proxy Company: `checkout_belum_aktif` (503),
`wajib_akun_kasol` (401), `idempotency_tidak_valid`,
`referral_tidak_valid`/`promo_tidak_valid` (bentuk kode saja),
`stok_belum_diketahui`/`stok_habis`/`tidak_tayang`/
`varian_tidak_ditemukan` (guard katalog segar, sebelum Control),
`promo_belum_aktif` (server lama belum mendukung kode),
`proof_belum_aktif`, `status_tidak_bisa_bukti`, `tidak_ada`,
`bukti_terlalu_besar`, `bukti_format_salah`, `server`.
Guard stok proxy hanya penolak awal; kebenaran reservasi tetap
RPC atomik.

Catatan risiko untuk Control: RPC `grant authenticated` berarti
pembeli login bisa memanggil RPC langsung dan mengisi
`p_shipping_cost` sendiri (mis. 0) melewati hitung ongkir
Company. Sebelum dibuka publik Control perlu menutup celah ini
(ongkir dihitung/diikat server, atau RPC hanya lewat endpoint
Control) — catatan yang sama ada di SQL Control.

## Celah diketahui sebelum aktif

1. RPC atomik + fungsi lepas/konsumsi/kedaluwarsa masih SQL
   file lokal Control, belum produksi; endpoint Control belum
   memanggil RPC dengan JWT pembeli.
2. RPC belum menyimpan `shipping_destination_id`/
   `shipping_service`/`note` (belum ada parameter/kolom) —
   usulan SQL Company di `docs/sql/checkout-hardware-atomik.sql`.
3. Ongkir Company siap tetapi belum aktif sampai Amin mengisi
   `RAJAONGKIR_API_KEY` (+ opsional origin/kemasan) dan
   `beratGram` katalog terisi; fallback konfirmasi admin.
4. Bukti susulan jalur akun siap di Company; jalur token
   sekali-pakai menunggu Control.
5. `hardware_stock` masih 0 baris: RPC menolak
   `stok_belum_diisi` dan guard proxy menolak
   `stok_belum_diketahui` — isi stok dulu sebelum aktivasi.
6. Varian tidak ditemukan: proxy menolak dari katalog segar;
   RPC jatuh ke harga produk bila varian tidak ketemu —
   perketat di RPC/Control untuk jalur lain.

Aktifkan hanya sesudah: SQL RPC atomik dijalankan atas perintah
Amin + endpoint Control memanggil RPC terverifikasi LIVE, stok
terisi, env server Company terisi Amin, deploy Company atas
perintah Amin.
