# Keamanan Ide Bisnis — Workstream D (2026-12-14)

Lingkup: Control verifikasi, admin Control, Cloudinary, kuota template
edit, katalog, lockfile, source Control publik. Tidak ada push/deploy/
perubahan produksi/konsol Cloudinary yang dilakukan batch ini.

## 1. Control verifikasi — selesai di kode

- Layar detail pesanan (`control/design-src/App.tsx` `OrderDecisionPanel`)
  menampilkan **Total bayar persis** (`payable_amount`), nominal paket, dan
  kode unik terpisah. Daftar antrean/verifikasi/tabel juga memakai total
  bayar; jumlah pendapatan tetap `amount` (kode unik kembali ke saldo).
  `control/design-src/api.ts` kini mengambil `unique_code,payable_amount`.
- Tombol **Verifikasi** hanya aktif bila bukti ada **dan** checklist
  nominal persis + tanggal + tujuan dicentang. Tolak dua langkah.
  Panel yang sama untuk pencairan mitra (nominal + tujuan) — sebelumnya
  tombol "Tandai dibayar" mati karena `payout_requests` read-only di
  proxy dan di `api.ts`; sekarang lewat jalur keputusan khusus.
- Server menegakkan ulang semuanya di `control/api/_admin-decision.js`
  (dipakai `api/rest.js` produksi dan `server.js` dev): bukti wajib,
  checklist wajib, `expected_payable_amount` dari layar wajib sama persis
  dengan database (layar basi → 409 `payable_mismatch`), transisi status
  kondisional, audit intent sebelum status berubah + result sesudahnya,
  audit gagal total → keputusan tidak dijalankan (fail-closed).
- CRUD generik tidak bisa melompati checklist:
  `guardGenericOrderDecision` menolak PATCH/POST `ide_bisnis_orders`
  yang mengubah status menjadi `terverifikasi`/`ditolak` (403
  `decision_requires_checklist`). Edit pesanan yang statusnya sudah sama
  tetap boleh. Legacy `control/js/catalog.js` diselaraskan (total bayar,
  checklist, bukti wajib, jalur keputusan yang sama).
- Audit: tabel baru `docs/admin-audit-log.migration.sql` (belum
  diterapkan). Sebelum migrasi, audit ditulis ke `admin_notifications`
  (`kind='audit'`, `is_read=true`, `dedupe_key` unik); sesudah migrasi
  otomatis pindah ke `admin_audit_log` tanpa ubah kode. Isi audit tidak
  memuat path bukti/nomor rekening/secret.

## 2. Admin Control — audit, cabut sesi, TOTP opsional

- Audit verifikasi + payout: §1.
- **Cabut semua sesi**: naikkan env Vercel `CONTROL_SESSION_EPOCH`
  (mis. `1`, berikutnya `2`) lalu redeploy manual. Token lama (termasuk
  warisan tanpa epoch) ditolak semua endpoint; login berikutnya
  menerbitkan token epoch baru. `control/api/_token.js`.
- **Umur sesi**: bawaan tetap keputusan pemilik (sesi sampai Keluar,
  400 hari) — tidak diubah sepihak. Pemilik bisa memendekkan lewat env
  `CONTROL_SESSION_TTL_DAYS` (1–400) tanpa ubah kode.
- **TOTP 2FA opsional, tidak memutus login existing**: tanpa env
  `CONTROL_ADMIN_TOTP_SECRET`, login kata sandi persis seperti sekarang.
  Mengaktifkan: pemilik menjalankan `node control/scripts/totp-secret.mjs`
  lokal, mendaftarkan URI ke authenticator, mengisi secret ke env Vercel
  beta+live, redeploy manual. Form login sudah punya kolom kode
  verifikasi; server (`control/api/_totp.js`, RFC 6238, jendela ±1
  langkah, anti-replay best-effort per instance) menuntut kode hanya
  bila secret terisi. Menonaktifkan = kosongkan env + redeploy.
  Secret jangan dikirim lewat chat/commit.

## 3. Cloudinary — kode selesai, konsol butuh pemilik

Kode (`idebisnis/src/cloudinary.ts`): folder terkunci `idebisnis`
(bukan `kasol`), validasi tipe+ekstensi+isi berkas (magic bytes
JPG/PNG/WebP; SVG/HTML ganti nama ditolak), maks 5 MB, maks
6000×6000, `public_id` SEO dari nama berkas + suffix acak (anti
overwrite), respons divalidasi (URL milik cloud `khljyz4o`, format,
ukuran), transformasi hanya untuk URL cloud sendiri, fetch hanya
untuk URL publik Supabase Storage (bukan proxy URL sembarang).

**Preset unsigned tetap publik menurut desain** — validasi client
bukan pagar. Yang harus dikunci pemilik di konsol Cloudinary
(Settings → Upload → preset `kasol-unsigned`, atau buat preset baru
khusus Ide Bisnis lalu ganti `VITE_CLOUDINARY_UPLOAD_PRESET`):

1. Signing mode: Unsigned (tetap), **Folder: `idebisnis`** terkunci
   (asset folder tetap; tolak folder lain bila opsi tersedia).
2. **Allowed formats: `jpg,jpeg,png,webp`** saja. Tolak svg/gif/raw/video.
3. **Max file size: 5 MB**; max image width/height **6000**.
4. **Overwrite: off**, unique filename: on.
5. **Moderation: manual** (atau add-on moderasi bila tersedia di Free;
   bila tidak, aset baru wajib ditinjau berkala di Media Library).
6. **Fetch**: biarkan nonaktif sampai dibutuhkan; bila diaktifkan,
   batasi allowed fetch domains ke host Supabase proyek
   (`*.supabase.co`) saja, dan baru sesudah itu set
   `VITE_CLOUDINARY_FETCH=1` di deployment Ide Bisnis.
7. Transformations: batasi ke `f_auto,q_auto,w_*,c_limit` bila opsi
   strict transformations tersedia; matikan transformasi tak perlu.
8. Usage/alert kuota Free aktif; tinjau folder `idebisnis` berkala,
   hapus aset bukan Kasir Solo (aturan pemilik). Aset snack-box
   fetched di root yang belum diputuskan jangan disentuh tanpa
   keputusan pemilik.
9. Bukti terkunci: unggah uji dari luar website (curl tanpa login)
   berkas .svg, >5 MB, dan folder lain — ketiganya wajib ditolak
   konsol. Tanpa bukti ini preset dianggap belum terkunci.

Jangka panjang yang benar-benar aman: signed upload dari server
admin Control (API secret hanya di env server, tanda tangan
berumur pendek per unggahan, preset signed). Itu pekerjaan
terpisah; preset unsigned yang terkunci di atas adalah pagar
sementara yang wajar untuk paket Free.

## 4. Kuota template edit — migrasi siap, Edge perlu patch

Migrasi `docs/ide-bisnis-template-edits-kuota.migration.sql` (belum
diterapkan): maks 25 dokumen/akun/blueprint, 150/akun total, 4 MiB
total/akun, 256 KiB/baris untuk tulisan baru (NOT VALID supaya baris
lama tidak menggagalkan migrasi), advisory lock per akun, update
salinan existing (termasuk upsert ON CONFLICT) selalu boleh.
Pelanggaran: SQLSTATE `P0001` `template_edit_quota_exceeded`.
Jalankan query pemeriksaan di ekor migrasi sebelum menerapkan.

Patch instruction Edge Function `supabase/functions/ide-bisnis-learning/index.ts`
(workstream pemilik file itu):

1. Di `saveTemplateEdit`, sebelum upsert: tolak `document_id` yang
   tidak termasuk daftar dokumen SOP blueprint itu (struktur efektif
   dari `entitlement.ts`), bukan hanya pola regex — document_id
   karangan adalah celah kuota utamanya.
2. Petakan error upsert berisi `template_edit_quota_exceeded` ke
   `fail('template_edit_quota_exceeded', 409, origin)` dan tampilkan
   pesan kuota di UI editor (bukan `server_error` generik).
3. Turunkan batas `parseTemplateEditContent` selaras migrasi
   (30 bagian × 60 poin × 2000 huruf jauh di atas 256 KiB; batasi
   total huruf isi ±200 ribu) supaya penolakan terjadi sebelum DB.

## 5. Katalog — Control selesai, web patch instruction

Selesai di Control: writer sinkron (`blueprint-sync.ts` +
`api.ts`) kini menulis tiga status `status=tampil/draft` +
`visible` + **`active`** (duplikat/revisi: draft+false+false).
Gratis hanya dari penanda eksplisit **`packages.blueprint.free=true`**
+ harga kosong: `blueprintPackageIsFree` ketat, editor harga punya
centang **Gratis** eksplisit, harga kosong tanpa centang tampil
"Harga belum diisi", ringkasan harga tidak lagi mengarang Gratis.

Patch instruction web (`idebisnis/src/api.ts`, `App.tsx`, `data.ts`)
dan Edge (`supabase/functions/ide-bisnis-orders`, `ide-bisnis-learning/entitlement.ts`):

1. **Hapus entri sintetis** di `api.getCatalog`: blok yang mendorong
   `IB-AYAM-GEPREK-RUMAHAN` + `IB-ES-TEH-JUMBO` berstatus `tampil`
   dengan harga Snack Box / fallback hardcode 79000/199000/289000
   bila entri Control belum ada. Ayam/Es Teh hanya tampil dari entri
   katalog Supabase nyata. Komentar harga Snack Box di `data.ts`
   (entri BLUEPRINTS Ayam/Es Teh) ikut dibersihkan; kartu bawaan
   tanpa entri katalog tiga-status-valid tidak boleh tampil sebagai
   dijual (saring `allBlueprints()` dengan katalog, atau turunkan
   kartu sepenuhnya dari katalog+CMS seperti blueprint dinamis).
2. `CatalogEntry` tambah `visible: boolean`, `active: boolean`;
   `CatalogPackage` tambah `free: boolean`. `parseCatalogEntry`
   membaca ketiganya apa adanya (tanpa default true).
3. Gerbang tampil/dijual satu fungsi bersama:
   `status === "tampil" && visible === true && active === true`.
   Pakai di `fetchCatalog` (draft/hidden dibuang sebelum sampai UI —
   katalog draft tidak boleh terbaca anon sebagai daftar jualan),
   `requireCatalogPrice`, `useCatalogEntry.priceFor`,
   `catalogPriceLabel`, `isPackageHidden`, `cheapestPrice`.
   Edge orders `catalogPick` tambah `entry.active === true`
   (sekarang baru status+visible).
4. Gratis eksplisit: `isFreeBlueprint` (App) dan `isFreeBlueprint`
   (learning `entitlement.ts`) menjadi
   `gerbangTigaStatus && packages.blueprint.free === true && price kosong`.
   Harga kosong tanpa `free` = belum diatur: label "Harga menyusul",
   materi tetap terkunci, paket tidak bisa checkout.
5. **Urutan rilis wajib**: (a) backfill data dulu — di Control,
   centang Gratis untuk blueprint yang memang gratis sekarang dan
   sinkronkan semua blueprint tayang supaya `active`+`free` tertulis
   ke Supabase; (b) baru deploy gerbang web/Edge. Deploy gerbang
   sebelum backfill akan menyembunyikan katalog lama yang belum
   punya `active` dan mengunci materi gratis lama.
6. Anon membaca `site_content.ide_bisnis_catalog` utuh termasuk
   entri draft (harga draft ikut terbaca). Perbaikan penuh butuh
   view/RPC publik tersaring tiga status di Supabase + web membaca
   itu; sampai itu ada, saringan client di poin 3 hanya menyembunyikan
   tampilan, bukan data. Catat sebagai risiko sisa (§8).

## 6. Lockfile + source Control publik

- `idebisnis/package.json`: semua versi dipin persis ke versi yang
  benar-benar terpasang/terbangun (react 19.2.5, vite 7.3.8,
  typescript 5.9.3, supabase-js 2.120.0, dst.) + `engines.node>=20`.
  `idebisnis/package-lock.json` dibuat (lockfileVersion 3, 173 paket).
- **Belum terlacak git**: `.gitignore` root baris 4 `package-lock.json`
  mengabaikannya. Patch instruction pemilik root: tambah
  `!idebisnis/package-lock.json` sesudah baris itu, atau `git add -f
  idebisnis/package-lock.json` saat commit batch. Catatan: root repo
  adalah npm workspace yang memuat idebisnis; lockfile mandiri ini
  untuk deployment root idebisnis (Vercel), bukan pengganti lock root.
- Source Control yang sebelumnya bisa diunduh publik dari deployment
  (outputDirectory `.` + rewrite SPA): `server.js`, `design-src/**`,
  `js/**`, `scripts/**`, `tests/**`, `supabase/**`, `style.css`,
  `dexie.min.js`, `tailwind.theme.json` — kini diabaikan
  `control/.vercelignore`. Yang tetap terdeploy: `index.html`,
  `design/app.js`, `design/theme.css`, `assets/`, `manifest.json`,
  `sw.js`, `api/*.js`, `package.json` (dibutuhkan `type: module`
  fungsi api). `api/_*.js` bukan rute (underscore) dan tidak
  disajikan sebagai berkas statis oleh Vercel; verifikasi sesudah
  deploy: `curl -I https://<control>/server.js` dan
  `/design-src/App.tsx` wajib 404/SPA, bukan isi berkas.

## 7. Urutan deploy yang aman (semua atas perintah pemilik)

1. Deploy Control (beta dulu): keputusan+audit fallback, TOTP mati
   (env kosong), vercelignore. Uji: verifikasi pesanan TES berbukti
   (checklist), tanpa bukti tertolak, payout TES, audit terbaca di
   `admin_notifications`, source publik 404.
2. Terapkan migrasi `admin-audit-log` + kuota template (sesudah query
   pemeriksaan), deploy patch Edge learning §4.
3. Kunci preset Cloudinary §3 + bukti uji tolak dari luar.
4. Backfill katalog §5.5, lalu patch+deploy web/Edge katalog.
5. Aktifkan TOTP §2 bila pemilik siap; catat epoch sesi awal.

## 8. Sisa risiko

- Preset unsigned belum terbukti terkunci sampai pemilik mengunci
  konsol + uji tolak (§3.9); kuota Free bisa diisi pihak luar.
- Katalog draft/hidden masih terbaca anon dari `site_content`
  sampai view/RPC publik tersaring dibuat (§5.6).
- Audit sebelum migrasi menumpang `admin_notifications`; baris audit
  bisa terhapus dari UI notifikasi. Migrasi §7.2 menutupnya.
- Anti-replay TOTP in-memory per instance serverless (best-effort);
  rate limit login tetap pagar utama. Secret TOTP tunggal = satu
  authenticator; kehilangan perangkat = kosongkan env lewat Vercel.
- Sesi bawaan tetap panjang atas keputusan pemilik; mitigasi cabut
  epoch + TTL env tersedia tapi belum diaktifkan.
- Keputusan verifikasi dan penerbitan lisensi bundle belum satu
  transaksi DB (saga legacy dipertahankan); rollback legacy kini
  tanpa filter `verified_at` persis.
