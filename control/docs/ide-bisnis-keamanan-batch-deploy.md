# Batch keamanan Ide Bisnis (selain OTP) — urutan deploy gabungan

Status 2026-12-14 malam: semua workstream A (paid-content lockdown),
B (AI/auth/sesi), C (pesanan/referral), D (Control/Cloudinary) +
integrasi client selesai **lokal** di dua salinan repo
(`idebisnis-beta-batch-wt` dan `idebisnis-deploy-20261212-night`,
file batch identik). **Belum ada push/deploy/perubahan produksi**
dari batch ini. Deploy hanya atas perintah eksplisit nobi per tahap
(beta dulu, LIVE perintah tersendiri), hemat kuota Vercel: batch,
jangan push kecil-kecil.

Dokumen pendamping: `keamanan-ide-bisnis-d.md`,
`ide-bisnis-ai-auth-hardening.md`,
`ide-bisnis-keamanan-patch-instruction.md`, kepala tiap migrasi.

## Prinsip urutan (kenapa tidak bisa dibalik)

1. Migrasi yang menambah tabel/kolom/RPC baru jalan **sebelum** Edge
   Function yang memanggilnya (AI kuota, pesanan/referral), kecuali
   lockdown CMS yang justru **terakhir** (web lama mengandalkan
   salinan publik lengkap untuk pemilik sah).
2. Edge Function baru jalan sebelum web yang mengandalkannya
   (account-login, get_paid_content, orders v3). Client punya
   fallback transisi terbatas (login 404, katalog active/free belum
   ada) supaya deploy web mendahului tidak mengosongkan katalog /
   mengunci login, tetapi urutan resmi tetap server dulu dan
   fallback dicabut sesudah terbukti live + backfill.
3. Control yang membaca kolom pesanan baru (is_test, expires_at,
   fee_hold, dst.) deploy **sesudah** migrasi C, kalau tidak
   bootstrap Control gagal membaca kolom yang belum ada.

## Urutan deploy yang aman

### Tahap 0 — persiapan + backfill katalog (sebelum gerbang ketat)

1. Di Control, sinkronkan semua blueprint tayang supaya `visible`,
   `active`, dan `packages.blueprint.free` tertulis eksplisit ke
   `site_content.ide_bisnis_catalog`; centang **Gratis** hanya untuk
   blueprint yang memang gratis. Verifikasi: tidak ada entri
   `status=tampil` yang `active`/`visible`-nya belum ada, dan
   blueprint harga kosong yang bukan gratis sudah `free=false`.
   Client batch ini masih memakai fallback transisi (active/visible
   belum ada = lolos bila status tampil; free belum ada + harga
   kosong = gratis), jadi tahap ini tidak mengosongkan katalog —
   tetapi fallback **wajib dicabut** (client `catalogEntryIsSellable`
   / `catalogBlueprintIsFree` di `idebisnis/src/api.ts` + server
   `entitlement.ts` `catalogIsPublic`/`isFreeBlueprint`) sesudah
   backfill terverifikasi, supaya harga kosong tidak lagi berarti
   gratis dan entri tanpa active tidak lagi tampil.
2. Kunci preset Cloudinary di konsol (doc D §3): folder `idebisnis`,
   format jpg/jpeg/png/webp, maks 5 MB, 6000×6000, overwrite off,
   moderasi manual, fetch nonaktif/terbatas `*.supabase.co`.
   Bukti wajib: unggah uji dari luar website (curl tanpa login)
   berkas .svg, >5 MB, dan folder lain — ketiganya ditolak konsol.
   Aset snack-box fetched di root jangan disentuh tanpa keputusan
   nobi.
3. Siapkan env (nilai jangan lewat chat/commit):
   - Edge Supabase: `IDE_BISNIS_SIGNAL_SALT` acak panjang (C).
   - Vercel Control beta+LIVE: `CONTROL_SESSION_EPOCH` awal
     (mis. `1` bila mau mencabut semua sesi lama saat deploy),
     opsional `CONTROL_SESSION_TTL_DAYS` (1–400; bawaan tetap
     keputusan pemilik), `CONTROL_ADMIN_TOTP_SECRET` **kosong
     dulu** (TOTP mati = login persis seperti sekarang).
   - Ide Bisnis: `VITE_CLOUDINARY_UPLOAD_PRESET` bila preset khusus
     baru dibuat; `VITE_CLOUDINARY_FETCH=1` hanya sesudah fetch
     dibatasi di konsol.

### Tahap 1 — migrasi aditif (Supabase Control, satu per satu)

Urutan antar-migrasi ini bebas satu sama lain; semuanya idempoten
kecuali catatan preflight-nya. **Jangan** jalankan lockdown CMS
di tahap ini.

1. `ide-bisnis-ai-auth-hardening.migration.sql` (kuota AI atomik +
   lockout login). Wajib sebelum ai-gateway/account-login.
2. `ide-bisnis-keamanan-pesanan-referral.migration.sql` — jalankan
   preflight duplikat payout/bukti (bagian 11) dulu; migrasi
   berhenti sendiri bila duplikat aktif ditemukan.
3. `admin-audit-log.migration.sql` (audit Control pindah dari
   `admin_notifications`; kode Control sudah fallback sebelum
   migrasi, jadi boleh juga sesudah deploy Control).
4. `ide-bisnis-template-edits-kuota.migration.sql` — jalankan query
   pemeriksaan baris existing di ekor migrasi dulu.

### Tahap 2 — Edge Functions

Deploy sesudah migrasi tahap 1, sebelum web/Control batch:

1. `ai-gateway`, `account-login`, lalu `account-register` versi
   baru, `account-set-member-pin` (PIN lemah ditolak).
2. `ide-bisnis-orders` (v3 + bukti) + `referral-attribution`
   (folder baru di repo — cocokkan kontrak dulu bila produksi
   punya fungsi senama dari jalur lain).
3. `ide-bisnis-learning` (get_paid_content + entitlement +
   document_id SOP nyata + kuota template). Web lama tidak berubah
   perilaku; function membaca CMS privat/bundled/salinan publik
   lama yang masih lengkap.

Uji server sesudah tahap ini (akun TES, bukan data produksi):
login salah 5× terkunci, daftar PIN `123456` ditolak `weak_pin`,
Mentor bab 3 tanpa pesanan `not_entitled`, kuota asisten sub-cap,
pesanan dobel klik satu pesanan (idempotency), bukti dobel
`proof_duplicate`.

### Tahap 3 — Control beta, lalu web Ide Bisnis beta

1. Control beta (hook manual-main atas perintah nobi): keputusan
   ber-checklist + total bayar persis, kunci bukti saat panel
   verifikasi dibuka, toggle TES, review fee ditahan, TOTP mati,
   `.vercelignore` source publik. Uji: verifikasi pesanan TES
   berbukti (checklist), tanpa bukti tertolak, payout TES, audit
   terbaca, `curl -I https://<control-beta>/server.js` dan
   `/design-src/App.tsx` wajib 404/SPA.
2. Web Ide Bisnis beta: katalog tiga status + gratis eksplisit
   (fallback transisi aktif), paid-content fetch per akun aktif,
   login account-login, cookie referral host-only, checkout
   idempotency + device_signal + `expires_at`, error pesanan baru.
   Uji beta dengan akun TES:
   - anon: hanya preview Bab 1–2 + 1 SOP contoh; Bab 3+ metadata
     terkunci; draft tidak muncul; Ayam/Es Teh hanya tampil bila
     entri katalog nyatanya tiga-status valid.
   - masuk belum bayar: get_paid_content 403, preview tetap tampil.
   - terverifikasi paket apa pun: materi penuh; +Template: SOP
     penuh + editor; gratis: materi penuh, SOP contoh saja.
   - logout/ganti akun: isi berbayar hilang dari tampilan.
   - checkout: dobel klik/retry satu pesanan, "Bayar sebelum …"
     tampil, kode referral tidak menampilkan nama pemilik.
3. Sesudah Control beta terbukti memanggil kunci bukti, nyalakan
   `update public.ide_bisnis_security_config set value='1'::jsonb
   where key='proof_lock_required_for_verify';` — verifikasi tanpa
   kunci sesudah itu ditolak DB.

### Tahap 4 — LIVE (perintah eksplisit nobi per rilis)

Control LIVE lalu web Ide Bisnis LIVE dengan urutan uji yang sama
seperti beta (TES). Pantau: login, katalog tidak kosong, materi
pemilik lama terbuka, checkout + bukti, verifikasi Control.

### Tahap 5 — lockdown CMS (terakhir, sesudah web+function LIVE)

1. Terapkan `ide-bisnis-paid-content-lockdown.migration.sql`.
   Transaksi gagal/rollback sendiri bila masih ada baris publik
   draft / Bab 3+ ber-isi / SOP ke-2+ ber-sections.
2. Verifikasi anon sesudah migrasi (query di kepala migrasi):
   `site_content` CMS hanya metadata + Bab 1–2 + worksheet Bab 1–2
   + 1 SOP contoh; draft tidak ada. Ulangi uji entitlement LIVE
   (anon/belum bayar/terverifikasi/+Template/gratis).
3. Publish CMS berikutnya dari Control: baris publik harus tetap
   terpangkas (trigger guard), isi lengkap masuk CMS privat.

### Tahap 6 — dashboard Supabase + pengetatan lanjutan

Sesudah client semua aplikasi Akun Kasol siap (doc B §3; berdampak
lintas aplikasi, bukan cuma Ide Bisnis): matikan signup publik,
rate limit Auth, CAPTCHA (verifikasi staging dulu — bisa menolak
password grant account-login bila token tidak diteruskan),
kebijakan password, time-box/inactivity sesi 7 hari, redirect URL
resmi saja. Single-session jangan tanpa keputusan nobi.
Aktifkan TOTP Control bila nobi siap (doc D §2: buat secret lokal,
daftar authenticator, isi env beta+LIVE, redeploy manual).
Cabut fallback transisi katalog + fallback login 404 sesudah
backfill dan account-login terbukti live.

## Rollback

- **Web/Control**: redeploy commit/hook sebelumnya (manual-main).
  Client batch ini kompatibel mundur dengan server lama kecuali
  Control membaca kolom migrasi C — rollback Control ke versi lama
  aman di atas skema baru.
- **Edge**: kembalikan versi function sebelumnya. Orders lama tetap
  jalan di atas skema C (kolom tambahan diabaikan, create_order_v2
  tidak diubah); jangan drop kolom berisi data audit. ai-gateway
  lama di atas skema kuota baru aman; account-login dimatikan =
  client fallback 404 ke login langsung (lockout hilang — catat
  sebagai penurunan keamanan, bukan keadaan normal).
- **Migrasi aditif** (AI/auth, pesanan/referral, audit, kuota):
  biarkan skema; matikan pemakainya di Edge/Control/config
  (`proof_lock_required_for_verify=0` bila perlu). Jangan drop
  tabel audit/sinyal berisi data.
- **Lockdown CMS**: rollback persis dari
  `ide_bisnis_cms_public_lockdown_backup` (SQL di kepala migrasi);
  grant tulis anon tidak dikembalikan. Rollback ini membuka lagi
  isi berbayar ke anon — hanya darurat, catat waktunya.
- **Cloudinary**: preset dikembalikan manual di konsol; aset yang
  sudah terunggah tidak ikut terhapus.
- **Sesi Control**: naikkan `CONTROL_SESSION_EPOCH` + redeploy
  mencabut semua token lama; TOTP dimatikan dengan mengosongkan
  env + redeploy.

## Verifikasi yang sudah ada lokal (belum produksi)

- Build `idebisnis` hijau di dua salinan; grep string Bab 3+/SOP
  non-contoh (≥60 huruf, di luar preview) di `dist` = 0 bocor.
- `git diff --check` bersih dua salinan.
- Harness workstream: ai-gateway logic, orders security,
  entitlement, admin-decision, blueprint-sync (lihat dokumen
  masing-masing); SQL test pesanan/referral transaksi rollback
  belum dijalankan ke database mana pun dari batch integrasi ini.

## Keputusan nobi yang masih terbuka

1. **OTP tetap di luar batch** — kepemilikan nomor WA tidak
   terbukti; account squatting + alt referral perangkat/nomor/nama
   serba beda tidak tertutup. Mitigasi manual admin + fee ditahan.
2. Backfill katalog selesai → setuju fallback transisi
   active/free + fallback login 404 dicabut kapan.
3. Dashboard Supabase: signup publik mati, rate limit, CAPTCHA,
   time-box sesi 7 hari, single-session (ya/tidak).
4. TOTP Control diaktifkan atau tidak; umur sesi Control
   dipendekkan atau tetap sampai Keluar; epoch awal.
5. Preset Cloudinary: kunci preset `kasol-unsigned` yang ada atau
   buat preset khusus Ide Bisnis; fetch diaktifkan atau tidak;
   aset snack-box fetched di root dihapus atau tidak.
6. Alur ganti PIN sendiri di Ide Bisnis (sekarang banner PIN lemah
   mengarahkan hubungi admin) + PIN lama lemah dipaksa ganti atau
   tidak.
7. Portal mitra: panggil `record_signal` saat dashboard dibuka +
   pesan payout `pending_exists` (patch instruction C §5/§7 belum
   dikerjakan di aplikasi mitra).
8. Klien Akun Kasol lain (mitra/kaki5/rosok/masjid) dialihkan ke
   account-login sebelum CAPTCHA dashboard dinyalakan.
9. View/RPC katalog publik tersaring tiga status (sekarang entri
   draft katalog masih terbaca anon dari `site_content`; client
   hanya menyembunyikan tampilannya).
10. Signed upload Cloudinary jangka panjang vs preset unsigned
    terkunci; kuota AI per akun (pool 100, asisten 30) diterima
    atau diubah; gerbang gratis Mentor mengikuti penanda `free`
    eksplisit sesudah backfill (server entitlement saat ini masih
    harga kosong = gratis sebagai fallback transisi yang sama).

## Audit aliran database (tambahan 14 Des 2026 malam) — status per item

Deploy tetap ditahan; semua di bawah kode/migrasi lokal siap deploy,
belum ada yang menyentuh produksi.

| Item audit | Status | Bukti / sisa |
|---|---|---|
| Learning dinamis + `get_paid_content` + lockdown CMS satu rilis | Selesai kode lokal; urutan di Tahap 2–5 dokumen ini | Lockdown CMS tetap terakhir sesudah web+function LIVE (Tahap 5), satu batch rilis yang sama |
| Promo+referral preview vs server `largest_only` | Selesai kode+migrasi lokal | Validator `referral_validate_code` kini tumpuk (`stacking='stacked'`, promo dulu, referral 5% dari sisa), sama dengan preview `validate_referral` dan `ide_bisnis_create_order_v3`; dokumen validator diperbarui, `owner_name` tidak lagi keluar |
| Idempotensi/expiry pesanan + race bukti vs verifikasi | Selesai kode+migrasi lokal (workstream C+D) | Kunci idempotensi stabil client, dedup aktif, expiry 48 jam, kunci bukti Control + `proof_lock_required_for_verify` dinyalakan sesudah Control terbukti (Tahap 3.3) |
| Control payable/kode unik + lisensi bundle | Selesai kode lokal | Total bayar persis + checklist server; verifikasi paket aplikasi kini menerbitkan/mengaktifkan lisensi bundle server-side idempoten (`_admin-decision.js`), gagal lisensi dilaporkan di respons+audit, detail pesanan menampilkan label paket + status lisensi; `blueprint_template` tidak menerbitkan lisensi |
| Package key `blueprint_template` (Donat/Nasi Box/Les) | Selesai kode lokal | Kontrak kanonis 4 key sama di katalog Control (design+legacy), web (`PackageKey`/`PACKAGES`/detail/checkout), Edge orders (tidak ditolak, `bundle_app` null, paket aplikasi tanpa bundle ditolak), Edge learning (SOP penuh). Harness entitlement 23 assertion |
| Status/gratis tiga status + `free` eksplisit | Selesai kode lokal, transisi aman | Web, entitlement server, dan `catalogPick` orders: `visible`/`active` belum ada tidak menggugurkan, `false` tegas menggugurkan; `free=false`+harga kosong bukan gratis, `free` belum ada masih gratis sampai backfill (Tahap 0) lalu fallback dicabut |
| Tulis tiga tempat katalog/CMS/publik | Selesai kode lokal (kompensasi+baca ulang) | `saveBlueprintCms` snapshot ketiga tempat, gagal/mismatch baca ulang mengembalikan ketiganya dan melapor jujur; atomik DB sejati butuh RPC server (sisa, lihat bawah) |
| Atribusi referral server dipakai web | Selesai kode+migrasi lokal | Tabel `referral_attributions`; Edge `capture` (anon, jawaban generik, klik terakhir, 30 hari), `resolve` (login, ikat akun, kode sendiri tidak kembali), `checkout_preview` = validator tumpuk; web capture saat `?ref=` + resolve sesudah login, cache lokal tetap |
| Fee/payout/saldo satu buku | Migrasi siap deploy + dokumentasi | Sumber kebenaran: fee `referral_items`+`referral_monthly_summary`, snapshot pesanan hanya tampilan, saldo kode unik `account_balance_ledger`, satu payout aktif per akun; `ide_bisnis_ledger_reconcile()` (service_role, baca saja) melaporkan payout>fee, kredit yatim, kredit hilang |
| Favorit server per akun | Selesai kode+migrasi lokal | Tabel `ide_bisnis_favorites` (RLS tanpa policy publik), Edge learning `toggle_favorite` + `get_state.favorites`; client fallback lokal hanya bila server belum tersedia (`favorites_unavailable`) |

Migrasi baru tahap ini: `ide-bisnis-audit-aliran-db.migration.sql`
— jalankan di Tahap 1 sesudah migrasi pesanan/referral (butuh
`ide_bisnis_rate_limit_hit` + `referral_monthly_summary`), sebelum
deploy Edge learning/referral-attribution versi batch.

Sisa di luar batch ini (jujur, belum dikerjakan):

- Atomik sejati tulis tiga tempat butuh RPC `security definer`
  server; kompensasi+baca ulang menutup setengah-tertulis
  diam-diam, tetapi dua admin menulis bersamaan masih bisa
  saling menimpa katalog (last-write-wins) — perlu kunci versi.
- `account_my_ide_referral()` produksi tidak ada di repo; payout
  membaca `fee_ready` dari sana. Rekonsiliasi membuktikan
  payout tidak melebihi fee, tetapi definisi `fee_ready` perlu
  dicocokkan ke `referral_monthly_summary` saat deploy.
- Portal mitra belum memanggil `record_signal`; klien Akun Kasol
  lain belum ke `account-login`/capture atribusi.
- OTP tetap di luar batch atas keputusan nobi.
