# Katalog Ide Bisnis — Kontrak Data Control ↔ Web

Keputusan nobi (2026-12-11): web Ide Bisnis adalah satu **produk ekosistem
Kasol** di katalog Control (tab Software, sejajar produk software lain),
dan katalog blueprint-nya dikelola **di dalam produk Ide Bisnis itu** —
bukan kartu/panel terpisah di luar daftar produk. Nilai harga diisi nobi
dari Control. Metode pembayaran checkout (QRIS dan
data rekening) memakai data pembayaran yang **sudah ada di Control**,
bukan pengelolaan duplikat di kartu katalog.
**Semua** blueprint harus terhubung ke katalog Control ini, bukan sebagian.

## Sumber data

- Tabel: `public.site_content` (Supabase mcfury `hhywrvedlwljawgxzpkq`,
  proyek Control/Akun Kasol).
- Baris koleksi: `key = 'ide_bisnis_catalog'`, `value` = array JSON entri.
- Pola yang sama dengan koleksi `hardware` dan `services` yang sudah dikelola
  modul Katalog Control, di dalam detail produk Ide Bisnis — **tidak ada tabel/migrasi baru**.
- Produk: web Ide Bisnis tampil sebagai produk **Ide Bisnis** di tab Software
  katalog Control. Bila baris `products` (`app_type=idebisnis`, kode `IDB`)
  belum tersimpan di produksi, UI beta menampilkannya dari definisi lokal
  berlabel **Belum tersimpan** tanpa menulis produksi dan tanpa harga
  karangan; nobi menyimpannya menjadi baris `products` dari tombol
  **Simpan produk Ide Bisnis** di detail produk. Produk ini tidak punya
  harga tunggal; harga jualan adalah harga paket per blueprint.
- Tulis: hanya dari Control, dari **detail produk Ide Bisnis** di modul Katalog
  (semua manajemen — daftar blueprint, editor, harga, status, pesanan,
  verifikasi — di dalam produk itu; tidak ada kartu/tab/panel Ide Bisnis
  terpisah di luar produk), lewat proxy
  `/api/rest` yang sudah mengizinkan tabel `site_content`.
  Menyimpan di Control menulis ke Supabase produksi Control, termasuk bila
  UI-nya dibuka dari deployment beta — backend-nya sama.
- Baca publik (web Ide Bisnis): anon SELECT `site_content`, pola yang sama
  dengan `company/src/data/portfolio.ts`
  (`GET /rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog`,
  header `apikey` + `Authorization: Bearer <anon key>`).
  Anon key adalah kunci publik RLS; service-role key tidak pernah ke browser.

## Entri kanonik (wajib keenamnya)

Kunci dan slug stabil, tidak diubah dari editor:

| key | slug | bundleApp | chapterCount awal* |
|---|---|---|---|
| `IB-SNACK-BOX` | `snack-box-rumahan` | `kaki5` | 10 |
| `IB-DIMSUM-FROZEN` | `dimsum-frozen` | `kaki5` | 9 |
| `IB-KOPI-GEROBAKAN` | `kopi-gerobakan` | `kaki5` | 8 |
| `IB-LAUNDRY-KILOAN` | `laundry-kiloan` | `laundry` | 11 |
| `IB-TOKO-KELONTONG` | `toko-kelontong-modern` | `retail` | 9 |
| `IB-AGEN-ROSOK` | `agen-rosok` | `rosok` | 8 |

\* Jumlah bab dinamis per blueprint mengikuti konteks bisnis, bukan template
10 bab; nilai awal ini dapat diubah nobi di editor Control dan web wajib
mengikuti `chapterCount` dari entri, bukan angka hardcode.

## Skema entri

```json
{
  "key": "IB-SNACK-BOX",
  "slug": "snack-box-rumahan",
  "name": "Snack Box Rumahan",
  "description": "",
  "category": "Kuliner",
  "modalLabel": "±Rp3 jt (contoh awal)",
  "place": "Dari rumah",
  "bundleApp": "kaki5",
  "bundleLicense": "once_pay_lifetime",
  "chapterCount": 10,
  "packages": {
    "blueprint":                { "label": "Blueprint Saja", "price": null, "priceBefore": null },
    "blueprint_app":            { "label": "Blueprint + Aplikasi", "price": null, "priceBefore": null },
    "blueprint_app_template":   { "label": "Blueprint + Aplikasi + Template Siap Pakai", "price": null, "priceBefore": null }
  },
  "status": "draft",
  "visible": false,
  "featured": false,
  "featuredOrder": null,
  "orderIndex": 1,
  "updatedAt": null
}
```

- `price` / `priceBefore`: integer Rupiah atau `null`.
  `null` = belum diisi nobi dari Control. **Harga tidak boleh dikarang**
  di kode web, seed, atau fallback.
- `status`: `draft` | `tampil` | `arsip`. `visible` turunan (`status === 'tampil'`).
- `featured` / `featuredOrder` (keputusan nobi 2026-12-14): Kartu Pilihan
  yang dipilih nobi dari Control. `featuredOrder` integer 1-based,
  `null` bila bukan pilihan. Cermin kanonis editor di
  `ide_bisnis_cms_documents.meta.featured` / `meta.featuredOrder`
  (hanya terisi pada blueprint pilihan). Web menampilkan kartu pilihan
  hanya bila `featured === true` **dan** `status === 'tampil'` **dan**
  `visible === true`, urut `featuredOrder` naik; pilihan yang
  draft/tidak tampil tidak muncul. Jumlah pilihan tidak dikunci skema.
  Seed awal 2026-12-14: 3 hampers Natal
  (`hampers-natal-rumahan-modal-kecil` 1, `hampers-natal-korporat-kantor` 2,
  `hampers-natal-self-care` 3), migrasi
  [`ide-bisnis-kartu-pilihan.migration.sql`](./ide-bisnis-kartu-pilihan.migration.sql).
- `bundleApp`: `kaki5` | `laundry` | `retail` | `rosok` — software bundle
  yang menyertai paket `blueprint_app*`.
- `bundleLicense`: selalu `"once_pay_lifetime"` untuk paket bundle. Lisensi
  aplikasi bundle **sekali bayar berlaku seumur hidup**, menempel ke Akun
  Kasol pembeli, bukan per perangkat dan bukan langganan/trial berbatas waktu.
  Jumlah perangkat tidak dibatasi; jumlah pengguna mengikuti
  `products.max_users` katalog aplikasi bundle (kosong = tanpa batas).
  `products.max_devices` adalah kolom warisan/legacy dan tidak boleh
  ditampilkan atau dipakai sebagai batas aktif, termasuk bila data lama
  masih bernilai `1`. Entri katalog lama tanpa field ini tetap dibaca dengan
  makna yang sama.

## Metode pembayaran checkout — sumber yang sudah ada

QRIS dan rekening **tidak** dikelola ulang di produk Ide Bisnis dan
**tidak** disimpan di koleksi `ide_bisnis_catalog`. Datanya sudah ada di
Control (panel Pengaturan → Pembayaran, `control/js/settings.js`) dan
tersimpan di tabel `public.settings` proyek Supabase Control yang sama:

| key | value | isi |
|---|---|---|
| `qris_url` | `{ "url": "https://…" }` | URL gambar QRIS merchant |
| `bank_info` | `{ "bank": "…", "account_number": "…", "account_name": "…" }` | nama bank, nomor rekening, nama pemilik rekening |

Dicek read-only 2026-12-11: kedua baris ada dan terisi (QRIS URL https
terisi; bank terisi, nomor rekening terisi, nama pemilik terisi) dan
terbaca anon SELECT pola yang sama dengan katalog:

`GET /rest/v1/settings?key=in.(qris_url,bank_info)&select=key,value`

Web checkout membaca dari situ. Nama penerima QRIS mengikuti
`bank_info.account_name` bila perlu ditampilkan; tidak ada field penerima
QRIS terpisah di sumber yang ada. Mengubah QRIS/rekening tetap dari panel
pembayaran Control yang sudah ada, satu sumber untuk semua.

## Aturan wajib di web Ide Bisnis

1. Setiap blueprint yang tampil sebagai produk jualan **wajib** terhubung ke
   entri Control berkunci kanonik di atas (cocokkan `key`, fallback `slug`).
2. Blueprint tanpa entri Control (koleksi belum ada, entri hilang, atau kunci
   tidak dikenal) **tidak tampil sebagai produk jualan** — tidak ada kartu,
   harga, atau checkout dari data hardcode lokal. Konten preview belajar
   boleh tetap ada, tetapi bukan penawaran jualan.
3. `status !== 'tampil'` → tidak tampil di katalog jualan.
4. Paket dengan `price === null` → tampil sebagai "harga belum diisi /
   dikonfirmasi admin", tombol beli/checkout paket itu nonaktif.
   Paket lain yang harganya terisi tetap bisa dibeli.
5. Nama, deskripsi, kategori, label modal, tempat, bundle, jumlah bab, dan
   harga yang ditampilkan berasal dari entri Control; data lokal web hanya
   untuk konten bab/checklist, bukan katalog jualan.
6. Metode pembayaran checkout hanya dari `settings.qris_url` +
   `settings.bank_info` di atas: QRIS tampil bila `qris_url.url` terisi,
   transfer bank tampil bila bank + nomor rekening + nama pemilik lengkap.
   Tidak ada QRIS/rekening hardcode di web dan tidak ada salinan kedua di
   koleksi katalog. Bila sumber itu kosong/gagal dibaca, checkout
   menyatakan pembayaran belum diatur admin.
7. Fallback bila fetch gagal: katalog jualan kosong + pesan jujur
   "katalog belum tersambung", bukan menampilkan enam blueprint hardcode.
   Cache terakhir yang berhasil boleh dipakai bila diberi label waktu.

## Aliran data pesanan + bukti bayar ke Control

Keputusan nobi (2026-12-11): data pesanan/bukti bayar Ide Bisnis dialirkan
ke Control KasirSolo, dikelola di dalam produk Ide Bisnis yang sama.

### Pemetaan pola yang sudah ada

| Sumber yang ada | Dipakai untuk | Kenapa bukan tempat pesanan |
|---|---|---|
| `site_content.ide_bisnis_catalog` | katalog blueprint + harga | terbaca anon/publik; pesanan & bukti adalah data pribadi |
| `settings.qris_url` / `settings.bank_info` | QRIS + rekening checkout | hanya data pembayaran merchant, bukan transaksi |
| `clients` (+ `bukti_url`, status `menunggu_verifikasi`) | pipeline outlet/perangkat + bukti lisensi aplikasi kasir | 1 baris per unit; pesanan Ide Bisnis banyak per akun/blueprint/paket, menumpang akan menimpa bukti & status lisensi |
| bucket privat `bukti` + signed URL proxy Control | **dipakai ulang** untuk file bukti bayar | — |
| `global_identities` | **dipakai ulang** sebagai identitas pembeli Akun Kasol | — |
| `licenses` | hak pakai aplikasi bundle sesudah terverifikasi | diterbitkan sesudah verifikasi, bukan catatan pesanan |

### Aliran pesanan

- Tabel `public.ide_bisnis_orders` — migrasi di
  [`ide-bisnis-orders.migration.sql`](./ide-bisnis-orders.migration.sql)
  **sudah diterapkan 2026-12-11** atas persetujuan nobi ke target eksplisit
  Supabase mcfury `hhywrvedlwljawgxzpkq`.
- Satu baris = satu pesanan: `global_identity_id` pembeli, snapshot nama/WA,
  `blueprint_key` kanonik katalog + slug, `package_key`, `bundle_app`,
  snapshot `amount` dari harga katalog Control saat checkout,
  `payment_method` (`qris` | `transfer_bank`), `referral_code`, `note`,
  `status`, `proof_path`, `proof_uploaded_at`, `verified_at`.
- Status: `menunggu_pembayaran` → `menunggu_verifikasi` (wajib ada bukti) →
  `terverifikasi` | `ditolak`; `dibatalkan` untuk batal sebelum bayar.
- Bukti bayar: file privat di bucket `bukti` yang sudah ada, path
  `ide-bisnis/<global_identity_id>/<order_id>/<epoch_ms>-<acak>.<ext>`
  (jpg/png/webp, maks 5 MB, dicek magic bytes di Edge Function). Yang disimpan
  di tabel hanya `proof_path`, bukan URL publik.
- Siapa boleh apa:
  - **Edge Function `ide-bisnis-orders`** (service role hanya di function):
    server web tidak memegang service-role key. Website meneruskan JWT sesi
    Akun Kasol pembeli ke `POST /functions/v1/ide-bisnis-orders`; function
    memverifikasi JWT, mengambil `global_identity_id` dari sesi (tidak pernah
    dari body), membaca amount snapshot dari katalog status `tampil`, membuat
    pesanan, menerima upload bukti, mendaftar pesanan milik sendiri, dan
    memberi signed URL bukti 15 menit hanya ke pemilik. Aksi JSON:
    `create` (`blueprint_key`, `package_key`, `payment_method`,
    `referral_code?`, `note?`), `list`, `upload_proof` (`order_id`,
    `proof_base64`), `proof_url` (`order_id`). Function tidak memverifikasi
    pembayaran dan tidak menerbitkan lisensi.
  - **Control** lewat proxy `/api/rest` (service role server-side, gate
    admin): membaca daftar pesanan di dalam produk Ide Bisnis, membuka
    bukti lewat signed URL sesudah proxy mencocokkan `proof_path` dengan
    pesanan itu, dan mengubah status verifikasi.
  - **Anon/authenticated langsung ke tabel: tidak ada akses** (RLS default
    deny). Service-role key tidak pernah ke browser.
- Sesudah `terverifikasi`: akses belajar blueprint dibuka untuk akun itu di
  web. Untuk paket `blueprint_app*`, Control menerbitkan/mengaktifkan
  lisensi `bundle_app` lewat tabel `licenses` yang sudah ada untuk
  `global_identity_id` pembeli, dengan `status='active'` dan
  `expires_at=null` (di respons aplikasi: `license_expires_at=null`) =
  **sekali bayar seumur hidup**. Penerbitan idempoten: akun yang sudah punya
  lisensi aplikasi yang sama tidak dibuatkan baris dobel; baris lama
  diaktifkan menjadi seumur hidup. Pesanan belum terverifikasi, `ditolak`,
  atau `dibatalkan` tidak menerbitkan lisensi.
- Aktivasi pembeli cukup login aplikasi bundle dengan Akun Kasol yang sama
  sesudah verifikasi. Tidak ada serial manual. Perangkat tidak dibatasi;
  pengguna mengikuti `products.max_users` katalog aplikasi bundle.

### Keadaan implementasi beta

- Detail produk Ide Bisnis sudah punya bagian **Pesanan masuk & verifikasi
  pembayaran** di dalam produk yang sama: daftar pesanan, status, tombol
  Lihat bukti (signed URL), Verifikasi/Tolak dua langkah. Proxy Control
  (`api/rest.js` + `server.js`, parity) mengizinkan tabel
  `ide_bisnis_orders` dan penandatanganan bukti per pesanan.
- Baris pesanan paket bundle menampilkan status lisensi bundle-nya di kartu
  yang sama. Verifikasi paket bundle menerbitkan lisensi seumur hidup lebih
  dulu secara idempoten; bila penerbitan gagal, pesanan tetap
  `menunggu_verifikasi` agar bisa dicoba lagi. Pesanan bundle yang sudah
  `terverifikasi` tetapi lisensinya belum ditemukan punya tombol
  **Terbitkan lisensi bundle** untuk pemulihan idempoten.
- Katalog kaki5 di Control memberi penanda eksplisit **Sekali bayar ·
  seumur hidup** tanpa field/migrasi baru dan tanpa mengubah harga katalog
  kaki5 atau baris `products` produksi.

## Kode promo checkout

Keputusan nobi (2026-12-11): fitur kode promo di checkout web Ide Bisnis,
dikelola admin **di dalam produk Ide Bisnis** Control sejajar daftar
blueprint dan pesanan — bukan kartu/panel terpisah di luar produk.

- Tabel `public.ide_bisnis_promos` — migrasi
  [`ide-bisnis-promos.migration.sql`](./ide-bisnis-promos.migration.sql)
  diterapkan 2026-12-11 ke Supabase mcfury `hhywrvedlwljawgxzpkq`.
  Awal **kosong**: tidak ada kode promo aktif yang dikarang.
  `license_codes` yang sudah ada adalah kode diskon/referral lisensi
  aplikasi (cakupan `app_type`), bukan promo blueprint/paket, jadi tidak
  dicampur agar kuota/cakupannya tidak saling menimpa.
- Skema promo: `code` unik huruf besar, `description`, `discount_type`
  (`percent` | `fixed`), `discount_value`, `max_discount` (khusus persen),
  `min_amount`, `starts_at`, `ends_at`, `quota` (kosong = tanpa batas),
  `per_account_limit`, `used_count`, `active`, `blueprint_keys` dan
  `package_keys` (array kosong = semua blueprint/paket).
- RLS default deny: anon/authenticated tidak bisa membaca daftar kode.
  Admin mengelola lewat proxy Control `/api/rest` (allowlist
  `ide_bisnis_promos`, parity `api/rest.js` + `server.js`) dari bagian
  **Kode promo** di dalam produk Ide Bisnis, kontrol custom.
- Validasi dan hitung diskon **wajib server-side** di Edge Function
  `ide-bisnis-orders` dengan JWT sesi Akun Kasol:
  - `validate_promo` untuk preview checkout mengembalikan
    `{ ok:true, promo:{ code, discount_type, discount_value,
    original_amount, discount_amount, final_amount } }`; kode tidak ada,
    nonaktif, belum/sudah lewat masa berlaku, di bawah minimal belanja,
    di luar cakupan, kuota habis, atau batas per akun tercapai semuanya
    ditolak generik `promo_invalid` (400) tanpa membocorkan alasannya.
  - `create` menerima `promo_code?` dan menerapkan ulang validasi yang
    sama secara atomik lewat RPC `ide_bisnis_create_order_with_promo`
    (service-role only): baris promo dikunci `FOR UPDATE`, kuota dan
    batas per akun dicek dari pesanan yang tidak ditolak/dibatalkan,
    diskon dihitung ulang, pesanan dibuat, `used_count` naik — satu
    transaksi, request paralel tidak bisa melewati kuota.
  - Snapshot di pesanan: `amount` = nominal akhir sesudah diskon,
    `amount_before_discount` = harga katalog, `promo_code`,
    `promo_discount`. Tanpa promo: `promo_code=null`, `promo_discount=0`,
    `amount_before_discount=amount`.
  - Preview tidak mengunci kuota; kuota baru terpakai saat `create`
    berhasil. Pesanan yang kemudian ditolak/dibatalkan admin tidak
    mengembalikan kuota `used_count` otomatis.
- Web checkout wajib memakai hasil `validate_promo`/`create` dari server
  untuk nominal yang ditampilkan dan dibayar, tidak menghitung diskon
  sendiri sebagai kebenaran.


## Progress belajar + worksheet di Supabase (porting penuh tahap 1)

Keputusan nobi (2026-12-11): progress belajar, worksheet, dan kebutuhan
sesi belajar dipindah dari SQLite artifact website ke Supabase mcfury
`hhywrvedlwljawgxzpkq` yang sama dengan katalog/pesanan/promo.

- Tabel `public.ide_bisnis_progress` dan
  `public.ide_bisnis_worksheet_entries` — migrasi
  [`ide-bisnis-learning.migration.sql`](./ide-bisnis-learning.migration.sql)
  **sudah diterapkan 2026-12-11** (dry-run transaksi rollback dulu, lalu
  verifikasi: RLS aktif, 0 policy, 0 grant anon/authenticated/PUBLIC,
  0 baris awal — tidak ada progress uji produksi yang dibuat).
  - Progress: `global_identity_id` (text, FK `global_identities`),
    `blueprint_key` kanonik + `blueprint_slug` katalog, `chapter_index` /
    `item_index` 0-based, `item_key` (`bab<n>-<m>`, awalan `v2-` untuk
    outline khusus selain Snack Box), `done`, `verified_at`, timestamp.
    Unik per `(global_identity_id, blueprint_key, item_key)`.
  - Worksheet: satu baris per kolom isian — `field_key`, `chapter_index`
    bab pemilik kolom, `value` teks maks 2.000 karakter (angka diurai
    klien), `data` jsonb objek untuk isian terstruktur berikutnya,
    timestamp. Unik per `(global_identity_id, blueprint_key, field_key)`.
  - Anon/authenticated langsung ke tabel: tidak ada akses (RLS default
    deny, grant dicabut). Service-role hanya di Edge Function.
- Edge Function **`ide-bisnis-learning`** (terpisah dari
  `ide-bisnis-orders`, pola sesi sama persis; ACTIVE, `verify_jwt=true`,
  tanpa JWT ditolak 401 di gateway). Website meneruskan JWT sesi Akun
  Kasol: `POST /functions/v1/ide-bisnis-learning`, header
  `Authorization: Bearer <JWT>` + `apikey: <anon key>`. gid diambil server
  dari `account_my_profile`, tidak pernah dari body. Blueprint
  diidentifikasi `blueprint_key` kanonik **atau** `blueprint_slug`
  (slug katalog maupun slug website lama `kopi-gerobak`,
  `toko-kelontong`, `rosok-lapak` dipetakan server ke key kanonik);
  respons selalu memuat `blueprint_key`, `blueprint_slug` katalog, dan
  `website_slug`.
- Aksi JSON persis:
  - `get_state` (`blueprint_key?`/`blueprint_slug?` opsional untuk
    filter) → `{ ok, progress: [{blueprint_key, blueprint_slug,
    website_slug, chapter_index, item_index, item_key, done,
    verified_at, updated_at}], worksheet: [{blueprint_key,
    blueprint_slug, website_slug, field_key, chapter_index, value, data,
    updated_at}], template_edits: [{blueprint_key, blueprint_slug,
    website_slug, document_id, content, updated_at}],
    owned_blueprint_keys: [...], entitlements:
    { <blueprint_key>: {blueprint_slug, website_slug, owned,
    free_chapters: 2, chapter_count, checklist_counts} } }` — hanya milik
    gid sesi.
  - `save_worksheet` (`blueprint_key|blueprint_slug`,
    `entries: [{field_key, value, data?}]` 1–80 entri) →
    `{ ok, saved, deleted, unverified_item_keys, worksheet: [baris
    tersimpan] }`. Nilai kosong menghapus baris; mengosongkan kolom inti
    Snack Box membatalkan verifikasi item pemiliknya
    (`unverified_item_keys`). Menyimpan **tidak pernah** menandai
    checklist selesai. Worksheet saat ini hanya Snack Box (85 kolom
    terpetakan per bab, sinkron `snack-box-worksheet.ts` website);
    blueprint lain / kolom tak dikenal ditolak
    (`worksheet_not_available` 409 / `invalid_request` 400).
  - `verify_checklist` (`blueprint_key|blueprint_slug`, `item_key` atau
    `chapter_index`+`item_index` 0-based) → `{ ok, progress: {...} }`.
    Satu-satunya jalan menandai selesai: aksi eksplisit dari trigger
    tombol akhir modal detail checklist.
  - `unverify_checklist` (parameter sama) → `{ ok, progress: {...} }`,
    tanpa gerbang; isian worksheet tetap tersimpan.
  - `save_template_edit` (`blueprint_key|blueprint_slug`, `document_id`,
    `content: {title, purpose, useWhen, sections: [{heading, items[]}]}`)
    → `{ ok, template_edit: {...} }`. Salinan edit Template SOP mengikuti
    akun antarperangkat di tabel `public.ide_bisnis_template_edits`
    (migrasi [`ide-bisnis-template-edits.migration.sql`](./ide-bisnis-template-edits.migration.sql)
    diterapkan 2026-12-12, RLS default deny, 0 policy/grant
    anon-authenticated, unik per gid + blueprint + dokumen).
  - `reset_template_edit` (`blueprint_key|blueprint_slug`, `document_id`)
    → `{ ok, deleted }`, menghapus salinan pemiliknya (dokumen kembali
    ke master).
- Gerbang server:
  - Bab 1–2 (`chapter_index` 0–1) preview gratis: materi terbuka,
    checklist bisa diverifikasi dan worksheet diisi tanpa membeli.
  - Step checklist berurutan: `verify_checklist` bab N hanya sesudah
    semua item bab sebelumnya terverifikasi penuh (done + kolom inti
    worksheet Snack Box terisi); `save_worksheet` berisi nilai untuk
    bab N>1 menunggu hal yang sama (mengosongkan selalu boleh).
    Pelanggaran: `checklist_locked` 409 + `prerequisite_chapter`
    (1-based). Kolom inti item itu sendiri belum penuh:
    `worksheet_incomplete` 409 + `missing_fields`.
  - Bab berbayar (`chapter_index >= 2`): verify/save hanya bila ada
    pesanan `ide_bisnis_orders` berstatus `terverifikasi` untuk gid +
    `blueprint_key` itu; selain itu `not_owned` 403.
  - Salinan edit Template SOP: baca hanya salinan sendiri lewat
    `get_state`; `save_template_edit`/`reset_template_edit` hanya
    pemilik pesanan paket `blueprint_app_template` berstatus
    `terverifikasi` untuk gid + blueprint itu, dicek server dari
    `ide_bisnis_orders`; selain itu `template_not_owned` 403. Isi
    divalidasi server (judul/Tujuan/Kapan/judul bagian/setiap poin
    tidak kosong — poin kosong ditolak `invalid_request` 400; batas
    judul 200, Tujuan/Kapan 1.000, judul bagian 200, poin 2.000 huruf,
    maks 30 bagian × 60 poin). Klien beta memigrasikan salinan lokal
    lama (localStorage per akun) sekali saat login bila server kosong
    untuk dokumen itu; gagal migrasi tidak menghapus salinan lokal
    diam-diam (tetap tampil berlabel perangkat ini).
  - Error lain: `invalid_body`/`invalid_request` 400,
    `no_session`/`not_signed_in` 401, `origin_not_allowed` 403 (origin
    sama dengan `ide-bisnis-orders`), `method_not_allowed` 405,
    `body_too_large` 413 (maks 2 MiB, menampung salinan dokumen
    terbesar yang sah), `server_error` 500. Semua error
    berbentuk `{ ok: false, code, ... }`.
- Jumlah item checklist per bab ditegakkan server mengikuti outline
  website saat ini, tersinkron 2026-12-12 sesudah manajemen SDM masuk
  bab materi (1 item SDM baru di akhir bab manajemen/operasional tiap
  blueprint, kunci progress item lama tidak bergeser): Snack Box
  4,4,4,4,4,4,4,5,4,4; Dimsum 3,3,3,3,4,3,3,4,3; Kopi
  4,3,3,3,4,3,4,3; Laundry 3,4,3,3,4,4,3,3,4,3,3; Kelontong
  3,3,3,3,3,4,3,4,3; Rosok 3,3,3,4,3,3,5,3. Item di luar hitungan itu
  ditolak `invalid_request`. Wajib diperbarui bersamaan bila outline
  bab website berubah.
- Batas tahap ini: data progress/worksheet lama di SQLite artifact
  **tidak** disalin/diimpor (tidak ada data pengguna produksi yang
  dipindah); website beralih membaca/menulis lewat function ini pada
  tahap builder berikutnya. Harga/katalog/pembayaran tidak diubah.

## Keadaan dan batas yang masih menunggu nobi/data

- Produk Ide Bisnis dan aliran pesanan berada di jalur BETA
  `kasol-beta`; LIVE hanya atas perintah eksplisit nobi per rilis.
- Koleksi `ide_bisnis_catalog` baru terbentuk/berubah di produksi saat nobi
  menyimpan dari Control. Harga blueprint tetap diisi nobi dari Control;
  dokumen/seed tidak mengarang harga.
- Kode beta aman terhadap data lama `products.max_devices=1`: nilai itu
  tidak dibaca/ditampilkan sebagai batas aktif dan tidak dikirim saat
  menerbitkan lisensi bundle. Baris `products` produksi tidak diubah oleh
  sinkronisasi ini.
- Tidak ada lisensi nyata yang diterbitkan oleh perubahan kode ini.
  Lisensi bundle baru terbit saat admin memverifikasi pesanan bundle yang
  benar-benar masuk, atau menekan tombol pemulihan pada pesanan bundle yang
  sudah terverifikasi.
