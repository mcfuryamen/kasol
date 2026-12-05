# INVENTARIS INFRASTRUKTUR, DATA & DEPLOY — Repo KASIRSOLO

> **Snapshot:** 23 November 2026 (WIB) · **Repo produksi (sumber):** `C:\Users\Admin\Documents\kasol` · **Branch:** `main` · **HEAD saat inventarisasi:** `31ca30b` (21 Nov 2026 16:25:57 +0700)
>
> Dokumen ini **read-only** terhadap infrastruktur: tidak ada file lain yang diubah,
> tidak ada `git add/commit/push`, tidak ada perintah deploy (`push-beta.ps1` /
> `push-live.ps1` / `vercel` CLI) yang dijalankan, dan tidak ada akses jaringan /
> API Supabase.

---

## Metode verifikasi

Semua angka, tanggal, dan status di dokumen ini berasal dari perintah yang benar-benar
dijalankan di repo produksi pada 23 Nov 2026. Perintah yang dipakai (bisa diulang):

```powershell
# Status & histori repo
git status --porcelain
git log -3 --date=iso --pretty='%h|%ad|%s'
git ls-files --error-unmatch <path>          # cek tracked / tidak tracked
git check-ignore -v <path>                   # cek aturan .gitignore yang cocok

# Inventarisasi file
Get-ChildItem <path> -Recurse -File -Force
Get-ChildItem <path> -Recurse -File -Filter '*.sql'
Get-ChildItem <path> -Recurse -File | Where-Object { $_.Length -gt 2MB }

# Nama variabel env (NILAI TIDAK PERNAH DICETAK)
Get-Content <file.env> | Where-Object { $_ -match '^\s*[A-Za-z0-9_]+\s*=' } |
  ForEach-Object { ($_ -split '=',2)[0].Trim() }
```

> **Aturan penyuntingan nilai:** untuk `.env`, `.env.local`, `.env.staging`,
> `.secure.env`, `mig.json`, `pb.json` — dokumen ini hanya memuat **nama variabel/kunci**
> dan **jenis nilainya** (URL / anon key / service role key / password / token).
> Tidak ada satu pun nilai secret yang disalin ke dokumen ini maupun ke chat.

**Keterbatasan metodologi (wajib dibaca):** status "sudah di-apply ke project mana"
hanya bisa dibuktikan dari **isi file** (komentar header) atau **dokumentasi repo**.
Tidak ada tabel tracking migrasi di database (lihat §1.5) dan tidak ada akses
Management API, sehingga sebagian besar baris berstatus **TIDAK TERVERIFIKASI DARI FILE**.

---

# 1. Migrasi Database (`supabase/`)

## 1.1 Gambaran umum

| Metrik | Nilai | Cara verifikasi |
|---|---|---|
| Total file di `supabase/` | **105** | `Get-ChildItem supabase -Recurse -File -Force` |
| Total `.sql` | **78** | `Get-ChildItem supabase -Recurse -File -Filter '*.sql'` |
| `.sql` di root `supabase/` | **78** | filter `DirectoryName -eq <root>` |
| `.sql` di subfolder `supabase/` | **0** | idem |
| `.mjs` (skrip QA `_qa-*`) | 15 | `Group-Object Extension` |
| `.js` (skrip utilitas/audit) | 6 | idem |
| `.ts` (Supabase Edge Functions) | 3 | idem |
| `.toml` (`config.toml`) | 1 | idem |
| `.json` (`supabase/.temp/linked-project.json`) | 1 | idem |
| Tanpa ekstensi (`supabase/.temp/cli-latest`) | 1 | idem |
| File **ter-track** di `supabase/` | **99** | `git ls-files -- supabase` |
| `.sql` ter-track | **74** | `git ls-files -- 'supabase/*.sql'` |
| `.sql` **belum ter-track** | **4** | `git ls-files --others --exclude-standard -- 'supabase/*.sql'` |

**Struktur isi `supabase/`:**

| Kelompok | Jumlah | Keterangan |
|---|---|---|
| Migrasi (prefix `migration-`) | 73 | inti schema platform/Control/Akun Kasol/Mitra/Masjid |
| Rollback (prefix `rollback-`) | 5 | pembalik migrasi terpilih |
| Seed (prefix `seed-`) | 2 | data awal (masjid owner, mitra demo) |
| Bersihkan (prefix `tmp-`) | 2 | skripcleanup data uji |
| Uji fungsional (`_test-`) | 1 | uji RPC sinkron masjid (dry-run + rollback) |
| Skrip JS utilitas | 6 | `apply-migration.js`, `audit-schema.js`, `audit-query.js`, `deploy-account-functions.js`, `cleanup-account-test.js`, `seed-account-client.js` |
| Skrip QA `.mjs` | 15 | `_qa-*.mjs` (dev harness manual, sudah ter-track di Git) |
| Edge Functions | 3 | `functions/account-register`, `functions/activate-license`, `functions/generate-license` |

> ℹ️ **Catatan:** 15 skrip `_qa-*.mjs` di `supabase/` **sudah ter-track** di git
> (`git ls-files -- 'supabase/_qa-*.mjs'` = 15). Ini adalah harness QA manual yang tersimpan di repo.

## 1.2 Migrasi lain di luar `supabase/` (pola penamaan berbeda per app)

Migrasi **tidak** terpusat di `supabase/`. Tiap app punya folder sendiri dengan gaya
penamaan berbeda — ini akar utama dari §1.6.

| Lokasi | Jumlah | Pola nama | Target project | Sumber |
|---|---|---|---|---|
| `supabase/` | 78 | `migration-<topik>[-fase-X][-YYYY-MM-DD].sql` | `hhywr…` (platform/Control/Akun/Mitra/Masjid) | repo root |
| `control/supabase/migrations/` | 4 | `YYYYMMDD_<topik>.sql` | `hhywr…` | Control |
| `tpa/supabase/migrations/` | 16 | `YYYYMMDD_<topik>.sql` | `ozsjf…` (TPA staging) | TPA |
| `minimarket/supabase/migrations/` | 14 | `NNN_<topik>.sql` (001–014) | `hhywr…` | Minimarket |
| `tpa/migrations-combined.sql` | 1 | gabungan (menggantikan file per tanggal) | `ozsjf…` | TPA |
| `docs/`, `masjid/_qa/`, `tmp/`, `backups/`, `control/scripts/`, `kaki5/docs/`, `rosok/docs/`, `marketing-kit/`, `.devlogs/` | 19 | bebas |various | artefak/QA |

### `control/supabase/migrations/` (4 file)

| Nama file | Isi/maksud |
|---|---|
| `20260823_add_license_audit_trail.sql` | Tabel audit trail lisensi (riwayat generate/aktivasi/revoke) |
| `20260918_outreach_contacts.sql` | Tabel `outreach_contacts` untuk pipeline prospek CRM |
| `20261023_social_posts_status_terjadwal.sql` | Kolom `status` terjadwal + index `idx_social_posts_status_scheduled` + trigger `updated_at` |
| `20261024_content_materials.sql` | Tabel `content_materials` (bank materi marketing, di-seed dari `marketing-kit/`) |

> `20261023_social_posts_status_terjadwal.sql` dan `20261024_content_materials.sql` ini
> **disebut di `CONTEXT.md` §Supabase sebagai "sudah ter-apply di `hhywr…`"** — konsisten
> dengan keberadaan file-nya. Posisi fisiknya di `control/supabase/migrations/`, bukan di
> `supabase/` seperti mittra akun kasol.

### `minimarket/supabase/migrations/` (14 file, `001`–`014`)

`001_users` · `002_products` · `003_orders` · `004_finance` · `005_stock` · `006_promos` ·
`007_settings` · `008_phone_auth` · `009_multi_outlet` · `010_mvp1_business_mode_outlet_core` ·
`011_mvp2_outlet_contract` · `012_fix_outlet_rls_recursion` ·
`013_stage2_business_membership_hardening` · `014_stage3_outlet_contract`

> Berkas `013` & `014` menyebut status "sudah diterapkan di staging" pada
> `minimarket/docs/20-stage3-outlet-contract.md`. Project `minimarket` memakai project
> Supabase yang sama dengan platform (`hhywr…`) — **bukan** project terpisah.

### `tpa/supabase/migrations/` (16 file → project `ozsjf…`, TPA staging)

| Nama file | Isi/maksud | Status |
|---|---|---|
| `20261009_fix_rls_policies.sql` | Perbaikan policy RLS awal | TIDAK TERVERIFIKASI DARI FILE |
| `20261009_identity_recovery_system.sql` | Sistem pemulihan identitas (OTP + approval) versi TPA | TIDAK TERVERIFIKASI DARI FILE |
| `20261010_fix_recovery_schema.sql` | Perbaikan skema pemulihan | TIDAK TERVERIFIKASI DARI FILE |
| `20261011_admin_approval_hardening.sql` | Hardening alur persetujuan admin | TIDAK TERVERIFIKASI DARI FILE |
| `20261012_artifact_only_recovery.sql` | Pemulihan berbasis artefak saja | TIDAK TERVERIFIKASI DARI FILE |
| `20261013_profiles_role_tpa.sql` | Role profil untuk domain TPA | TIDAK TERVERIFIKASI DARI FILE |
| `20261013_tpa_domain_people.sql` | Tabel domain orang (siswa/guru/wali) | TIDAK TERVERIFIKASI DARI FILE |
| `20261014_tpa_academic.sql` | Modul akademik | TIDAK TERVERIFIKASI DARI FILE |
| `20261015_tpa_attendance_and_rls_hardening.sql` | Absensi + hardening RLS | TIDAK TERVERIFIKASI DARI FILE |
| `20261016_tpa_attendance_security_hardening.sql` | Hardening keamanan absensi | TIDAK TERVERIFIKASI DARI FILE |
| `20261017_tpa_people_pii_hardening.sql` | Hardening PII orang | TIDAK TERVERIFIKASI DARI FILE |
| `20261018_tpa_student_detail_directory.sql` | Direktori detail siswa | TIDAK TERVERIFIKASI DARI FILE |
| `20261019_tpa_progress.sql` | Data progres belajar | TIDAK TERVERIFIKASI DARI FILE |
| `20261020_tpa_spp_finance.sql` | Modul SPP/keuangan | ✅ APPLY (`ozsjf`) — `CONTEXT.md`: "SPP/keuangan (20261020) applied, verify 23/23 PASS" |
| `20261021_identity_rpc_hygiene.sql` | Hygiene RPC identity | ✅ APPLY (`ozsjf`) — `CONTEXT.md`: "hygiene identity (20261021) applied, verify 23/23 PASS"; `tpa/STAGING_ACADEMIC_ATTENDANCE_VERIFICATION.md`: "sudah di-apply ke staging `ozsjf…`" |
| `20261023_tpa_fix_sessions_policy_recursion.sql` | Fix recursion policy sessions | TIDAK TERVERIFIKASI DARI FILE |

> Status **live** project `ozsjflxfkbcygbuxgwyf` = **INACTIVE / di-pause** (dicek 2026-11-11,
> `CONTEXT.md`). Jadi "APPLY" di atas berarti *terpasang di database*, **bukan** berarti
> layanan aktif.

## 1.3 Daftar lengkap file migrasi `supabase/`

Kolom **Target** = project Supabase yang file tersebut ditujukan.
Kolom **Status apply** hanya diisi bila ada bukti di dalam file atau di dokumentasi repo.

### 1.3.1 Migrasi inti platform / Control (target `hhywr…`)

| # | File | Tanggal (dari file) | Isi / maksud | Status apply |
|---|---|---|---|---|
| 1 | `migration-clients.sql` | — | Tabel `clients` (1 baris/outlet) + RLS anonymous auth | TIDAK TERVERIFIKASI DARI FILE |
| 2 | `migration-clients-device-info.sql` | — | Kolom metadata perangkat minimal (`browser`, `browser_major`, `os`) di `clients` | TIDAK TERVERIFIKASI DARI FILE |
| 3 | `migration-leads.sql` | — | Tabel `leads` (marketing lead dari landing page) | TIDAK TERVERIFIKASI DARI FILE |
| 4 | `migration-leads-unitid.sql` | — | Leads dari profil user app klien (`unit_id` + RLS own) | TIDAK TERVERIFIKASI DARI FILE |
| 5 | `migration-pipeline-clients.sql` | — | Konsolidasi pipeline: `leads`+`pembelian` → `clients` (status + lisensi), tabel lama di-DROP | TIDAK TERVERIFIKASI DARI FILE |
| 6 | `migration-rename-nama-usaha.sql` | — | Rename `clients.nama_warung` → `nama_usaha` + update `device_assign` | TIDAK TERVERIFIKASI DARI FILE |
| 7 | `migration-drop-clients-harga.sql` | — | Drop kolom `clients.harga` (sumber kebenaran = `products.price_label`) | TIDAK TERVERIFIKASI DARI FILE |
| 8 | `migration-realtime-clients.sql` | 2026-09-04 | Jaminan idempoten Realtime `postgres_changes` pada `clients` (kanal `license:<unitId>`) | TIDAK TERVERIFIKASI DARI FILE |
| 9 | `migration-sync-errors.sql` | 2026-08-17 | Tabel observabilitas `sync_errors` (T29) — mencatat kegagalan sinkron dari semua perangkat | TIDAK TERVERIFIKASI DARI FILE |
| 10 | `migration-device-claim.sql` | — | `device_claim` RPC — onboarding sekali-per-perangkat + kepemilikan lintas-browser | ✅ **APPLY `hhywr…`** — header file: "SUDAH DITERAPKAN via Supabase Management API … `hhywrvedlwljawgxzpkq`" |
| 11 | `migration-device-assign.sql` | 2026-08-27 | `device_assign` RPC — reassign `unit_id` saat serial dipakai perangkat baru (model 1 serial = 1 unit) | TIDAK TERVERIFIKASI DARI FILE |
| 12 | `migration-add-kode-produk-to-products.sql` | — | Tambah kolom `products.kode_produk` (identitas tampil/pilih, idempoten) | TIDAK TERVERIFIKASI DARI FILE |
| 13 | `migration-add-price-before-to-products.sql` | — | Tambah `products.price_before_label` ("harga coret") | ✅ **APPLY `hhywr…`** — `control/CHANGELOG.md`: "migrasi `supabase/migration-add-price-before-to-products.sql`, SUDAH diterapkan" |
| 14 | `migration-add-salt-to-products.sql` | — | Tambah kolom `products.salt` (salt lisensi per produk) | TIDAK TERVERIFIKASI DARI FILE |
| 15 | `migration-add-minimarket-product.sql` | — | Seed katalog software: daftar produk Minimarket ke `public.products` | TIDAK TERVERIFIKASI DARI FILE |
| 16 | `migration-license-qris.sql` | — | Tabel `settings` (key `qris_url`) + tabel `pembelian` + RLS anonymous (Fase 1 lisensi otomatis QRIS) | TIDAK TERVERIFIKASI DARI FILE |
| 17 | `migration-app-links.sql` | — | Key `app_links` di `settings` (peta app_type → URL situs aplikasi) | TIDAK TERVERIFIKASI DARI FILE |
| 18 | `migration-fix-payment-settings-read.sql` | — | Perbaiki policy `settings` agar role `authenticated` (login app) bisa baca info pembayaran | TIDAK TERVERIFIKASI DARI FILE |
| 19 | `migration-fix-pos-order-contract.sql` | — | Rekonsiliasi referensi item order POS dengan katalog `pos_products` | TIDAK TERVERIFIKASI DARI FILE |
| 20 | `migration-fix-catalog-links-2026-10-21.sql` | 2026-10-21 | Perbaikan katalog produk: hapus link mati, pasang link hidup, sembunyikan produk tanpa app | TIDAK TERVERIFIKASI DARI FILE (header menyebut target `hhywr`; ada file rollback pasangannya) |
| 21 | `migration-outreach-whatsapp-history.sql` | — | Tabel `outreach_whatsapp_messages` (riwayat pesan WA yang dibuka dari Control) | TIDAK TERVERIFIKASI DARI FILE |
| 22 | `migration-crm-whatsapp-history.sql` | — | Tabel `crm_whatsapp_messages` (1 baris per pesan WA dari Control) | TIDAK TERVERIFIKASI DARI FILE |
| 23 | `migration-crm-contacts-fase1.sql` | 2026-10-28 | View terpadu Kontak (`crm_contacts`) = gabungan `clients` + `referral_partners` | TIDAK TERVERIFIKASI DARI FILE (header: project `hhywr…`) |
| 24 | `migration-hardening-p0-rpc-grants.sql` | 2026-11-20 | Cabut EXECUTE anon/authenticated pada RPC mati & berbahaya (P0 hardening) | TIDAK TERVERIFIKASI DARI FILE (header: project `hhywr…`) |
| 25 | `migration-hardening-p2-anon-tables.sql` | 2026-11-20 | Cabut grant anon pada tabel yang memang tidak punya akses anon (P2 hardening) | TIDAK TERVERIFIKASI DARI FILE (header: project `hhywr…`) |

### 1.3.2 Migrasi HUB / Akun Kasol (target `hhywr…`)

| # | File | Tanggal (dari file) | Isi / maksud | Status apply |
|---|---|---|---|---|
| 26 | `migration-hub-identity-licenses.sql` | 2026-10-20 | Phase 0 — akun utama + lisensi berbasis akun (`global_identities`, `licenses`) | ✅ **APPLY `hhywr…`** — `docs/HUB-DESIGN-DECISIONS.md` §5 "Phase 0 — sudah di-apply"; header menyebut target `hhywr…` |
| 27 | `migration-hub-identity-licenses-hardening.sql` | 2026-10-20 | Hardening grant (Bagian 2 dari #26) | TIDAK TERVERIFIKASI DARI FILE (header menyebut relasi #26 "sudah di-apply") |
| 28 | `migration-hub-fase1-jembatan-akun.sql` | 29/10/2026 | Jembatan klien → akun HUB (identitas global + lisensi) | TIDAK TERVERIFIKASI DARI FILE |
| 29 | `migration-hub-fase2-baca-dari-hub.sql` | 29/10/2026 | Portal baca lisensi dari HUB (bukan kolom `clients`) | TIDAK TERVERIFIKASI DARI FILE |
| 30 | `migration-hub-device-activation-fase1.sql` | — | Aktivasi lisensi berbasis akun, kode sekali pakai (hash), maks 2 perangkat | TIDAK TERVERIFIKASI DARI FILE |
| 31 | `migration-hub-device-limit-2.sql` | — | Enforce `max_devices = 2` pada lisensi HUB | TIDAK TERVERIFIKASI DARI FILE |
| 32 | `migration-hub-device-quota-configurable.sql` | 2026-11-04 | Kuota perangkat per lisensi diambil dari `licenses.max_devices` (batas lama hardcode `>= 2` dibuang) | TIDAK TERVERIFIKASI DARI FILE |
| 33 | `migration-hub-device-quota-global.sql` | 2026-11-05 | Kuota perangkat = satu angka global di `products.max_devices` (katalog aplikasi) | TIDAK TERVERIFIKASI DARI FILE |
| 34 | `migration-hub-plan-deprecated.sql` | 2026-11-05 | Rapikan sisa kolom warisan `licenses.plan` (`single`/`multi`) | TIDAK TERVERIFIKASI DARI FILE |
| 35 | `migration-identity-global-fase-a1.sql` | 2026-10-27 | Akun global ekosistem — Fase A1 (Opsi B: reuse `global_identities`) | TIDAK TERVERIFIKASI DARI FILE |
| 36 | `migration-account-kasol-fase-a1.sql` | 2026-11-03 | Fase A1 — daftar/login akun universal (WA + PIN) | TIDAK TERVERIFIKASI DARI FILE |
| 37 | `migration-account-kasol-fase-a2.sql` | — | Fase A2 — dashboard akun berbasis sesi (RPC `account_my_summary`, `account_my_referrals`) | TIDAK TERVERIFIKASI DARI FILE |
| 38 | `migration-account-kasol-fase-a3.sql` | 2026-11-03 | Fase A3 — kode referal otomatis untuk setiap akun | TIDAK TERVERIFIKASI DARI FILE |
| 39 | `migration-account-kasol-app-license-fase-b1.sql` | 2026-11-04 | Fase B1 — lisensi berbasis akun (bukan perangkat) | ✅ **APPLY `hhywr…`** — `docs/ACCOUNT-KASOL.md`: "ter-apply & teruji (QA 30 PASS / 0 FAIL)" |
| 40 | `migration-account-kasol-app-role-fase-a4.sql` | 2026-11-04 | Fase A4 — login app klien + multi-role (owner/manajer/kasir) | ✅ **APPLY `hhywr…`** — `docs/STATUS-LIVE.md`: QA `_qa-a4-app-role.mjs` 13 PASS / 0 FAIL |
| 41 | `migration-account-kasol-update-profile.sql` | — | RPC `account_update_profile(p_nama, p_kota, p_provinsi)` | TIDAK TERVERIFIKASI DARI FILE |
| 42 | `migration-account-kasol-update-profile-v3.sql` | — | Versi 3 RPC profil + alamat/kecamatan/desa | TIDAK TERVERIFIKASI DARI FILE |
| 43 | `migration-account-kasol-outlet-multi-v222.sql` | 2026-11-09 | **Outlet = bisnis multi-perangkat** + hapus akses anonim | TIDAK TERVERIFIKASI DARI FILE (kolom `global_identity_id` → target `hhywr…`) |
| 44 | `migration-avatar-foto-profil.sql` | — | Bucket storage `avatars` + kolom foto + RPC (foto profil lintas app) | TIDAK TERVERIFIKASI DARI FILE |
| 45 | `migration-app-my-license-outlet-leniency.sql` | 2026-11-11 | F1 — lisensi milik akun di outlet lain tidak lagi dibalas `no_license` | ✅ **APPLY `hhywr…`** — header file: "SUDAH DI-APPLY ke produksi `hhywrvedlwljawgxzpkq` pada 2026-11-11"; `docs/ACCOUNT-KASOL.md` §4d |
| 46 | `migration-app-feature-gate.sql` | — | **Saklar pengunci fitur per aplikasi** — kolom jsonb `gate` di `products` + RPC publik | TIDAK TERVERIFIKASI DARI FILE (file **belum ter-track**) |
| 47 | `migration-identity-recovery.sql` | 2026-10-09 | RPC pemulihan identitas + RLS yang diperketat | TIDAK TERVERIFIKASI DARI FILE (file **belum ter-track**) — **perhatikan §1.4** |

### 1.3.3 Migrasi Mitra (target `hhywr…`)

| # | File | Tanggal (dari file) | Isi / maksud | Status apply |
|---|---|---|---|---|
| 48 | `migration-mitra-portal-fase1.sql` | — | Fase 1 portal mitra: 5 tabel (`referral_partners`, `referral_wallets`, `payout_requests`, …) + RPC | TIDAK TERVERIFIKASI DARI FILE (header menyebut project `hhywr…`) |
| 49 | `migration-mitra-portal-fase1-clients-columns.sql` | — | Bagian 2 — kolom baru di `clients` dipisah (lock_timeout 2 detik, anti deadlock) | TIDAK TERVERIFIKASI DARI FILE |
| 50 | `migration-mitra-portal-fase1-grants-fix.sql` | — | Cabut grant default EXECUTE per fungsi dari `anon` + `authenticated` | TIDAK TERVERIFIKASI DARI FILE |
| 51 | `migration-mitra-registration-fase2.sql` | 2026-10-26 | Modul registrasi mitra + pencatatan referral (auto-approve) | TIDAK TERVERIFIKASI DARI FILE |
| 52 | `migration-mitra-kode-universal-fase2b.sql` | 26/10/2026 | Kode referral mitra universal (`app_type = '*'`) | ✅ **APPLY `hhywr…`** — `docs/ADR-VOUCHER-REFERRAL.md`: "di `hhywr…` (26/10/2026), dry-run + apply diverifikasi, data uji dibersihin" |
| 53 | `migration-mitra-voucher-universal-fase2c.sql` | 26/10/2026 | Voucher diskon mengikuti produk yang dipilih referee | ✅ **APPLY `hhywr…`** — `docs/ADR-VOUCHER-REFERRAL.md` (companion 2b, 26/10/2026) |
| 54 | `migration-mitra-approve-universal-fase2d.sql` | 27/10/2026 | Kode referral hasil approve admin harus universal | TIDAK TERVERIFIKASI DARI FILE |
| 55 | `migration-mitra-referral-fase3-klien.sql` | 2026-10-26 | Fase 3 — redeem kode diskon & kartu "Ajak Teman" di app klien | TIDAK TERVERIFIKASI DARI FILE |
| 56 | `migration-mitra-myapps-voucher-fase-b1.sql` | — | RPC `partner_my_apps` + voucher per-produk di portal mitra | TIDAK TERVERIFIKASI DARI FILE |
| 57 | `migration-voucher-license-redeem-fase-b2.sql` | — | Tahap B — voucher diredeem menjadi lisensi instan | TIDAK TERVERIFIKASI DARI FILE |
| 58 | `migration-mitra-security-hardening-fase-a1-fix.sql` | — | Fix policy `settings` (bocor `ai_providers` ke anon) + rate limit `partner_claim_referral` | TIDAK TERVERIFIKASI DARI FILE |
| 59 | `migration-p3-backfill-membership.sql` | 20 November 2026 | P3 (1) — backfill `app_memberships` untuk lisensi aktif (arsip dulu) | TIDAK TERVERIFIKASI DARI FILE (header: project `hhywr…`) |
| 60 | `migration-p3-repository-referral.sql` | 20 November 2026 | P3 (2) — repository data referral: kode yatim + dompet kosong (arsip ke `p3_arsip_referral`) | TIDAK TERVERIFIKASI DARI FILE (header: project `hhywr…`) |

### 1.3.4 Migrasi Masjid (target `hhywr…`)

| # | File | Tanggal (dari file) | Isi / maksud | Status apply |
|---|---|---|---|---|
| 61 | `migration-masjid-website.sql` | 2026-11-06 | Website masjid: RPC `masjid_publish(slug, token, data)` | TIDAK TERVERIFIKASI DARI FILE (header: project `hhywr…`) |
| 62 | `migration-masjid-website-draft.sql` | 2026-11-07 | Mini-CMS: kolom `draft` jsonb + `published_at` | TIDAK TERVERIFIKASI DARI FILE |
| 63 | `migration-masjid-draft-isolation.sql` | 2026-11-20 | P1 — isolasi draft website dari jalur publik | TIDAK TERVERIFIKASI DARI FILE |
| 64 | `migration-masjid-sync-cloud.sql` | — | P1 — sinkron data operasional adm-masjid ke cloud (offline-first per record) | TIDAK TERVERIFIKASI DARI FILE |
| 65 | `migration-masjid-hub-site.sql` | 2026-11-14 | Masjid Hub — site per masjid + domain TLD + publish via sesi | TIDAK TERVERIFIKASI DARI FILE (header: project `hhywr…`) |
| 66 | `migration-masjid-one-project.sql` | — | Model 1-project Vercel untuk modul masjid | TIDAK TERVERIFIKASI DARI FILE |
| 67 | `migration-masjid-domain-hardening.sql` | 15 November 2026 | Hardening klaim domain (F1/F2/F3) | TIDAK TERVERIFIKASI DARI FILE (header: project `hhywr…`) |

### 1.3.5 Rollback, seed, cleanup, uji

| # | File | Tanggal (dari file) | Isi / maksud | Status apply |
|---|---|---|---|---|
| 68 | `rollback-catalog-links-2026-10-21.sql` | 2026-10-21 | Pembalik #20 — kembalikan `store_url`/`vercel_url` produk | N/A (rollback) |
| 69 | `rollback-crm-contacts-fase1.sql` | 2026-10-28 | Pembalik #23 — drop view `crm_contacts` | N/A (rollback) |
| 70 | `rollback-identity-global-fase-a1.sql` | — | Pembalik #35 — hapus `identity_upsert_by_phone` | N/A (rollback) |
| 71 | `rollback-mitra-myapps-voucher-fase-b1.sql` | — | Pembalik #56 — drop `partner_my_apps`, kembalikan body `partner_claim_referral` | N/A (rollback) |
| 72 | `rollback-mitra-portal-fase1.sql` | — | Pembalik #48 — ⚠️ **menghapus semua data mitra/saldo/pencairan** | N/A (rollback) |
| 73 | `rollback-mitra-security-hardening-fase-a1-fix.sql` | — | Pembalik #58 — ⚠️ mengembalikan policy `settings` bocor `ai_providers` | N/A (rollback) |
| 74 | `seed-masjid-owner-amin.sql` | 2026-11-14 | Seed: outlet + lisensi MASJID untuk akun owner masjid pertama | TIDAK TERVERIFIKASI DARI FILE |
| 75 | `seed-mitra-demo.sql` | — | Seed data DEMO mitra (1 mitra fiktif + 4 referral + 2 pencairan) | TIDAK TERVERIFIKASI DARI FILE |
| 76 | `tmp-cleanup-b1-test.sql` | — | Cleanup jejak uji Fase B1 | N/A (cleanup) |
| 77 | `tmp-delete-empty-profile-artifacts.sql` | — | Hapus 7 artefak profil otomatis (dengan guard shape) | N/A (cleanup) |
| 78 | `_test-masjid-sync.sql` | — | Uji fungsional RPC sinkron masjid (dry-run + `ROLLBACK`) | N/A (uji) |

## 1.4 File migrasi yang BELUM ter-track (risiko tertinggi §1)

Empat file `.sql` **belum ter-track** — `git status --porcelain -- supabase`:

| File | Ukuran | Isi | Risiko |
|---|---|---|---|
| `supabase/migration-account-kasol-outlet-multi-v222.sql` | 28.913 B | Outlet multi-perangkat + hapus akses anonim (keputusan owner 2026-11-09) | **TINGGI** — perubahan model lisensi besar; kalau hilang dari repo, riwayat & reproducibility hilang |
| `supabase/migration-app-my-license-outlet-leniency.sql` | 13.163 B | F1 leniency lisensi lintas outlet | **TINGGI** — file ini **sudah ter-apply di produksi** (`hhywr…`, 2026-11-11) tapi **tidak ada di git** → tidak ada jejak audit di repo |
| `supabase/migration-app-feature-gate.sql` | 4.299 B | Saklar pengunci fitur per aplikasi (kolom `gate` jsonb di `products`) | **TINGGI** — fitur yang sudah dipakai Control Center tapi sumbernya tidak ter-track |
| `supabase/migration-identity-recovery.sql` | 9.686 B | RPC pemulihan identitas + RLS | **SEDANG–TINGGI** — lihat catatan di bawah |

> ⚠️ **Catatan penting `migration-identity-recovery.sql`:** file ini memakai kolom
> **`global_identity_id`** → bentuknya **menyasar project platform `hhywr…`**. Sementara
> project TPA (`ozsjf…`) memakai kolom **`identity_id`** dan punya file-nya sendiri di
> `tpa/supabase/migrations/20261009_identity_recovery_system.sql`. Dua file dengan nama
> mirip tapi **skema berbeda** — Benderanya dokumentasi sudah memperingatkan
> (`CONTEXT.md` §Supabase aturan no. 5: "Migrasi identity harus memilih kolom secara
> dinamis"). Karena file `supabase/migration-identity-recovery.sql` **belum ter-track**
> dan **tidak menyebut ref project** di header, ada risiko salah-target.

> ℹ️ Catatan tambahan: `migration-app-feature-gate.sql` (4.299 B) dan
> `migration-add-minimarket-product.sql` (4.299 B) memiliki **ukuran identik**, tetapi
> **hash berbeda** (`A09BFC66…` vs `CC740000…`) — jadi ini bukan salinan, hanya
> kebetulan sama panjang.

## 1.5 Temuan: tidak ada tabel tracking migrasi

Pencarian `schema_migrations` / `_migration_history` di seluruh `supabase/*.sql`
menghasilkan **0 hasil**.

**Dampak:**
1. Tidak ada cara mengetahui dari repo mana migrasi sudah terpasang di database mana.
2. "Status apply" di dokumen ini pun wajib berdasar bukti manual (komentar file / dokumen),
   itu sebabnya mayoritas baris berstatus **TIDAK TERVERIFIKASI DARI FILE**.
3. Deployment migrasi baru 100% bergantung pada **ingat/manual** — sumber kebenaran
   (database) tidak pernah tercatat di repo.

**Verifikasi manual yang bisa dilakukan pemilik (butuh Management API):**
`node supabase/apply-migration.js check --ref=hhywrvedlwljawgxzpkq` (dan `--ref=ozsjflxfkbcygbuxgwyf`),
lalu bandingkan daftar tabel/fungsi terhadap daftar di §1.3.

## 1.6 Temuan: pola penamaan migrasi tidak seragam

Terdapat **5 pola penamaan** berbeda di satu repo:

| Pola | Contoh | Jumlah | Masalah |
|---|---|---|---|
| A. `migration-<topik>.sql` | `migration-clients.sql` | ±40 | Tidak ada tanggal → urutan kronologis tidak terbaca |
| B. `migration-<topik>-fase-X.sql` | `migration-mitra-portal-fase1.sql` | ±15 | Fase memberi urutan, tapi **tanggal hilang** |
| C. `migration-<topik>-YYYY-MM-DD.sql` | `migration-fix-catalog-links-2026-10-21.sql` | 2 | Hanya 2 file yang punya tanggal |
| D. `migration-<topik>-v<N>.sql` | `migration-account-kasol-outlet-multi-v222.sql` | 1 | Versi app, bukan urutan migrasi |
| E. `YYYYMMDD_<topik>.sql` | `tpa/…/20261020_tpa_spp_finance.sql`, `control/…/20261024_content_materials.sql` | 20 | Good — tapi hanya di app folder |
| F. `NNN_<topik>.sql` | `minimarket/…/013_stage2_business_membership_hardening.sql` | 14 | Good — tapi hanya di app folder |

**Plus 2 pola lain di luar migrasi:**
- `rollback-<topik>.sql` (5 file) — tidak ada pasangan suffix yang seragam
  (`rollback-catalog-links-2026-10-21.sql` pakai tanggal, `rollback-mitra-portal-fase1.sql` tidak).
- `seed-<topik>.sql` (2), `tmp-<topik>.sql` (2), `_test-<topik>.sql` (1) — awalan `_` / `tmp-`
  untuk "bukan migrasi" sudah bagus, tapi `tmp-` sendiri **bermasalah** (§1.7).

### Usulan pola penamaan seragam (KHUSUS PENGETAHUAN — tidak mengubah/menjalankan apa pun)

> Rekomendasi saja. Tidak ada file migrasi yang diubah atau dijalankan dalam inventarisasi ini.

```
YYYYMMDD_<scope>_<slug>_vNN.sql
```

- `YYYYMMDD` — tanggal apply (bukan tanggal tulis file).
- `<scope>` — domain: `platform` | `akun` | `mitra` | `masjid` | `minimarket` | `tpa`.
- `<slug>` — nama bebas, huruf kecil + tanda hubung.
- `vNN` — nomor urut **dalam scope**, tanpa jeda: `v01`, `v02`, …

Pasangan wajib:
- `…_vNN.sql` (migrasi) dan `…_vNN-rollback.sql` (pembalik) — nama rollback diturunkan
  dari nama mIGRASI, bukan dari topiknya.
- File seed/cleanup dipindah ke folder terpisah (`supabase/seed/`, `supabase/tmp/`),
  bukan dicampur di root migrasi.
- Skrip QA dipindah ke `supabase/qa/` dan **di-track** (kita lihat di §2.4 & §3.3).

Dan tambahkan **satu file manifest** `supabase/MIGRATIONS.md` (atau `.json`) berisi:
`nama file | tanggal apply | project ref | status | bukti` — supaya status apply
tidak lagi bergantung pada ingatan.

## 1.7 Temuan lain yang relevan di `supabase/`

| Temuan | Bukti | Dampak |
|---|---|---|
| Skrip `tmp-*.sql` (2 file) berisi statement `DELETE`/`UPDATE` pada data produksi | `tmp-cleanup-b1-test.sql`, `tmp-delete-empty-profile-artifacts.sql` | Mix file "sementara" dengan file migrasi di folder yang sama → **`supabase/` tidak aman dieksekusi massal** (`psql -f supabase/*.sql` akan menghapus data uji/live) |
| 15 skrip `_qa-*.mjs` | `git ls-files -- 'supabase/_qa-*.mjs'` (15 file ter-track) | Harness QA manual tersimpan di Git |
| `supabase/.temp/linked-project.json` & `cli-latest` ada di disk | `Get-ChildItem supabase/.temp` | Metadata CLI lokal (nama project ref) — **tidak ter-track** (aman), tapi jangan ikut ter-deploy |
| `supabase/config.toml` (21 B) | isi sangat kecil | Tampaknya stub, bukan config Supabase CLI sebenarnya |
| 3 Edge Function (`account-register`, `activate-license`, `generate-license`) | `supabase/functions/*/index.ts` | Berada di repo, tetapi deploy Edge Function **tidak** otomatis oleh Vercel — perlu deploy manual (TIDAK TERVERIFIKASI) |

---

# 2. Env & Secrets

## 2.1 Semua file env di disk repo (produksi)

> Hanya **nama variabel** yang dicatat. Nilai tidak pernah ditampilkan.

| File | Jumlah var | Nama variabel | Git status |
|---|---|---|---|
| `.env` (root) | 5 | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VERCEL_OIDC_TOKEN`, `ADMIN_API_KEY` | ignored (`.gitignore:90:*.env`) |
| `.env.local` (root) | 8 | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_JWT_SECRET`, `VERCEL_OIDC_TOKEN`, `ADMIN_API_KEY`, `ACCOUNT_CORS_ORIGIN` | ignored (`.gitignore:86:.env*`) |
| `.env.staging` (root) | 4 | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_PASSWORD` | ignored |
| `.secure.env` (root) | 2 | `FB_APP_ID`, `FB_APP_SECRET` | ignored — **confirmed tidak ter-track** (`git ls-files --error-unmatch .secure.env` → error) |
| `control/.env.local` | 7 | `ADMIN_API_KEY`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `VERCEL_OIDC_TOKEN` | ignored |
| `control/.env.example` | 11 | `ADMIN_API_KEY`, `CONTROL_PUBLIC_URL`, `FB_APP_ID`, `FB_APP_SECRET`, `LICENSE_SALT_GEROBAK`, `LICENSE_SALT_KAKI5`, `LICENSE_SALT_RETAIL`, `LICENSE_SALT_ROSOK`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL` | ✅ **ter-track** |
| `rosok/.env.example` / `rosok/.env.local` | 3 / 3 | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | example ✅ tracked · local ignored |
| `retail/.env.example` / `retail/.env.local` | 3 / 3 | idem | idem |
| `shop/.env.example` / `shop/.env.local` | 2 / 2 | `SUPABASE_URL`, `SUPABASE_ANON_KEY` | idem |
| `minimarket/.env.example` / `minimarket/.env.local` | 2 / 2 | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | example ⚠️ **TIDAK tracked** (di-ignore `.gitignore:86:.env*`) · local ignored |
| `tpa/.env.local` | 8 | `VITE_API_BASE_URL`, `VITE_APP_ENV`, `VITE_APP_NAME`, `VITE_ENABLE_AUDIT_LOGS`, `VITE_ENABLE_RECOVERY_DEBUG`, `VITE_SESSION_TIMEOUT_MINUTES`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL` | ignored |
| `tpa/.env.local.example` | 10 | `VITE_API_BASE_URL`, `VITE_APP_ENV`, `VITE_APP_NAME`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `MESSAGEBIRD_API_KEY`, `MESSAGEBIRD_ORIGINATOR` | ✅ ter-track |
| `tpa/.env.staging` | 3 | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_ANON_KEY` | ignored |
| `tpa/.env.staging.example` | 9 | `VITE_API_BASE_URL`, `VITE_APP_ENV`, `VITE_APP_NAME`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_PASSWORD`, `SUPABASE_ACCESS_TOKEN` | ✅ ter-track |
| `mitra/.env` / `mitra/.env.example` | 2 / 2 | `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` | example ✅ tracked · `.env` ignored |
| `company/.env` / `company/.env.local` | 2 / 1 | `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` / `VERCEL_OIDC_TOKEN` | ignored |
| `landing-new/.env` / `landing-new/.env.local` | 2 / 7 | `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` / `ADMIN_API_KEY`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `VERCEL_OIDC_TOKEN` | ignored |
| `fnb/.env.example` | 4 | `VITE_APP_NAME`, `VITE_DEFAULT_LANG`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL` | ⚠️ **TIDAK tracked** (di-ignore `.gitignore:86:.env*`) |

**File lain yang di-ignore dan tidak boleh ter-commit (verifikasi via `git check-ignore -v`):**

| File | Aturan yang cocok | Ter-track? |
|---|---|---|
| `.env` | `.gitignore:90:*.env` | tidak |
| `.env.local` | `.gitignore:86:.env*` | tidak |
| `.env.staging` | `.gitignore:86:.env*` | tidak |
| `.secure.env` | `.gitignore:90:*.env` | **tidak** ✅ |
| `mig.json` | `.gitignore:91:mig.json` | tidak |
| `mig2.json` | `.gitignore:92:mig2.json` | tidak |
| `pb.json` | `.gitignore:93:pb.json` | tidak |

## 2.2 Env var per app (dari kode)

Sumber: `import.meta.env.*` (Vite/Astro), `process.env.*` (Node/Vercel), `*.env.example`, dan
`control/scripts/build-env-loader.mjs`.

### `control/` — Control Center (Vercel, Node serverless + dev mirror `server.js`)

| Variabel | Jenis | Sumber | Ada di `.env*`? |
|---|---|---|---|
| `SUPABASE_URL` | URL | `process.env` | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key | `process.env` | ✅ |
| `SUPABASE_SERVICE_KEY` | alias service role key | `process.env` (`api/rest.js`, `api/ai-variasi.js`) | ❌ **tidak ada** (alias cadangan) |
| `SUPABASE_ANON_KEY` | anon key | `process.env` (build script → client) | ✅ |
| `ADMIN_API_KEY` | token (HMAC admin) | `process.env` (`api/_gate.js`, `api/token.js`) | ✅ |
| `CONTROL_PUBLIC_URL` | URL | `process.env` | ✅ (kosong di example) |
| `CONTROL_HOST` | host | `process.env` (`server.js`) | ❌ **tidak ada** |
| `FB_APP_ID` | id aplikasi Meta | `process.env` | ✅ |
| `FB_APP_SECRET` | secret aplikasi Meta | `process.env` | ✅ |
| `LICENSE_SALT_KAKI5` | salt lisensi | `process.env` | ✅ |
| `LICENSE_SALT_ROSOK` | salt lisensi | `process.env` | ✅ |
| `LICENSE_SALT_RETAIL` | salt lisensi | `process.env` | ✅ |
| `LICENSE_SALT_LAUNDRY` | salt lisensi | `process.env` (`api/license.js`, `server.js`) | ❌ **tidak ada di example** |
| `LICENSE_SALT_GEROBAK` | salt lisensi | `process.env` | ✅ (example saja) |
| `LICENSE_SALTS` | JSON override semua salt | `process.env` | ❌ **tidak ada** |
| `VERCEL_URL` | URL (otomatis Vercel) | `process.env` (`api/social-oauth.js`) | n/a — dari platform |
| `SUPABASE_ACCESS_TOKEN` | token Management API | `process.env` | ✅ |
| `SUPABASE_JWT_SECRET` | JWT secret | `process.env` | ✅ |

### `kaki5/`, `rosok/`, `laundry/` — app klien

| Variabel | Jenis | Sumber | Ada di `.env*`? |
|---|---|---|---|
| `SUPABASE_URL` | URL | `process.env` (`api/supabase-config.js`) | ✅ |
| `SUPABASE_ANON_KEY` | anon key | `process.env` (`api/supabase-config.js`) | ✅ |

> ⚠️ **Penting:** `kaki5/js/supabase-config.js`, `rosok/js/supabase-config.js`,
> `laundry/js/supabase-config.js` **menyisipkan URL + anon key sebagai konstanta fallback**
> di dalam file yang **ter-track di git**. Anon key memang *publik by design* (dijaga RLS),
> tapi **URL + anon key hardcoded** melanggar prinsip "key tidak pernah di-commit" yang
> dipakai `control/` sendiri (`control/scripts/build-env-loader.mjs`).
> Catatan positif: file yang sama memuat **fallback yang dipakai kalau Edge Function gagal**,
> dan `DEPLOYMENT.md` mewajibkan fallback di `api/` identik dengan `js/`.

### `minimarket/` — Vite app

| Variabel | Jenis | Sumber | Ada di `.env*`? |
|---|---|---|---|
| `VITE_SUPABASE_URL` | URL | `import.meta.env` (`src/data/supabase.ts`) | ✅ |
| `VITE_SUPABASE_ANON_KEY` | anon key | `import.meta.env` | ✅ |

### `tpa/` — Vite app (project `ozsjf…`)

| Variabel | Jenis | Sumber | Ada di `.env*`? |
|---|---|---|---|
| `VITE_SUPABASE_URL` | URL | `import.meta.env` (`app-boot.js`) | ✅ |
| `VITE_SUPABASE_ANON_KEY` | anon key | `import.meta.env` | ✅ |
| `VITE_API_BASE_URL` | URL | `import.meta.env` | ✅ |
| `VITE_APP_ENV` | teks | `import.meta.env` | ✅ |
| `VITE_APP_NAME` | teks | `import.meta.env` | ✅ |
| `VITE_SESSION_TIMEOUT_MINUTES` | angka | config | ✅ (`.env.local`) |
| `VITE_ENABLE_AUDIT_LOGS` | boolean | config | ✅ (`.env.local`) |
| `VITE_ENABLE_RECOVERY_DEBUG` | boolean | config | ✅ (`.env.local`) |
| `VITE_IDENTITY_HUB_ENABLED` | boolean | `import.meta.env` (`services/identity/supabase-transport.js`) | ❌ **tidak ada di `.env.local` maupun `.env.local.example`** |
| `TWILIO_ACCOUNT_SID` | id akun SMS | `process.env` | ⚠️ hanya di `.example` |
| `TWILIO_AUTH_TOKEN` | token | `process.env` | ⚠️ hanya di `.example` |
| `TWILIO_PHONE_NUMBER` | nomor | `process.env` | ⚠️ hanya di `.example` |
| `TWILIO_WHATSAPP_NUMBER` | nomor | `process.env` | ❌ **tidak ada di example mana pun** |
| `MESSAGEBIRD_API_KEY` | API key | `process.env` | ⚠️ hanya di `.example` |
| `MESSAGEBIRD_ORIGINATOR` | teks | `process.env` | ⚠️ hanya di `.example` |
| `SUPABASE_URL` | URL | `process.env` (skrip migrasi) | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key | `process.env` | ✅ |
| `SUPABASE_DB_PASSWORD` | password DB | `process.env` (`scripts/apply-migrations-pg.js`) | ✅ (di `.env.staging.example`) |
| `SUPABASE_ACCESS_TOKEN` | token Management API | `process.env` | ✅ |
| `VITE_SUPABASE_ANON_KEY` (alias di skrip) | anon key | `process.env` | ✅ |

### `mitra/`, `company/`, `landing-new/` — Astro

| Variabel | Jenis | Sumber | Ada di `.env*`? |
|---|---|---|---|
| `PUBLIC_SUPABASE_URL` | URL | `import.meta.env` | ✅ |
| `PUBLIC_SUPABASE_ANON_KEY` | anon key | `import.meta.env` | ✅ |

> `mitra/astro.config.mjs` memuat **fallback konstanta** untuk `PUBLIC_SUPABASE_*`
> (agar env manual/dev lokal tetap bisa jalan) — perlu dicatat sebagai **duplikasi
> konfigurasi** yang bisa menyimpang dari dashboard Vercel.

### `agent/` — Omniroute runner (Node lokal)

| Variabel | Jenis | Sumber | Ada di `.env*` repo? |
|---|---|---|---|
| `SUPABASE_URL` | URL | `process.env` | ✅ (root `.env`) |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key | `process.env` | ✅ |
| `SERVICE_ROLE_KEY` | alias service role key | `process.env` (`callAI.js`) | ❌ |
| `OMNI_BASE` | URL | `process.env` | ❌ (default `http://127.0.0.1:20128`) |
| `OMNI_KEY` | token | `process.env` | ❌ (nilai bawaan ditulis langsung di kode: `'omniroute'`) |
| `OMNI_FALLBACK_MODEL` | nama model | `process.env` | ❌ |
| `COMPUTERNAME` | env OS | `process.env` | n/a |

### `shop/`, `api/` (root), `masjid/`, `supabase/` (skrip)

| Variabel | Jenis | Sumber | Ada di `.env*`? |
|---|---|---|---|
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | URL / anon key | `shop/supabase-client.js`, `shop/.env.*` | ✅ |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | URL / service role key | `api/recovery/status.js` | ✅ |
| `SUPABASE_ACCESS_TOKEN` | token Management API | `supabase/audit-query.js`, `masjid/_qa/run-sql.mjs`, `masjid/_qa/masjid-website-snapshot.mjs` | ✅ |
| `ACCOUNT_CORS_ORIGIN` | origin | root `.env.local` | ✅ |
| `QA_DUMP` | flag dev | `_qa-rosok-identity.mjs` | ❌ (dev tool) |

## 2.3 Env var yang dipakai >1 app (kandidat shared config)

| Variabel | Dipakai di | Jumlah app | Catatan |
|---|---|---|---|
| `SUPABASE_URL` | control, kaki5, rosok, laundry, retail, shop, minimarket (via `VITE_`), tpa, agent, api, masjid, supabase scripts, landing-new | **≥ 12** | **Paling tersebar.** Semuanya seharusnya menunjuk `hhywr…` — kecuali `tpa/` yang harus `ozsjf…`. Risiko salah target tinggi (lihat §1.4) |
| `SUPABASE_ANON_KEY` | control, kaki5, rosok, laundry, retail, shop, tpa, landing-new, supabase scripts | **≥ 10** | Kunci publik, RLS aktif |
| `SUPABASE_SERVICE_ROLE_KEY` | control, tpa, agent, api, landing-new | **≥ 5** | **Service role = bypass RLS.** Jumlah tempat yang pegang kunci ini sebaiknya sesedikit mungkin |
| `SUPABASE_ACCESS_TOKEN` | root `.env.local`, `control/.env.local`, `landing-new/.env.local`, dipakai `supabase/audit-query.js`, `masjid/_qa/*.mjs`, `control/scripts/composio-publisher.mjs` | **≥ 3** | Token Management API — akses admin penuh ke project |
| `VERCEL_OIDC_TOKEN` | root `.env`, root `.env.local`, `control/.env.local`, `company/.env.local`, `landing-new/.env.local` | **≥ 5** | Token OIDC Vercel (deploy) |
| `ADMIN_API_KEY` | root `.env`, root `.env.local`, `control/.env.local`, `control/.env.example`, `landing-new/.env.local` | **≥ 5** | Kunci HMAC admin Control |
| `SUPABASE_JWT_SECRET` | root `.env.local`, `control/.env.local`, `landing-new/.env.local` | **≥ 3** | Secret JWT Supabase |
| `PUBLIC_SUPABASE_URL` / `PUBLIC_SUPABASE_ANON_KEY` | mitra, company, landing-new | 3 | Kunci publik, konfigurasi Astro |
| `SUPABASE_PASSWORD` (root `.env.staging`) vs `SUPABASE_DB_PASSWORD` (`tpa/.env.staging.example`, dipakai `tpa/scripts/apply-migrations-pg.js`) | — | — | ⚠️ **Dua nama berbeda untuk hal yang sama** → lihat §2.4 |

## 2.4 Temuan: drift env (kode ↔ file env ↔ dashboard)

| # | Temuan | Bukti | Dampak |
|---|---|---|---|
| D1 | **`LICENSE_SALT_LAUNDRY` dipakai kode tapi tidak ada di `control/.env.example`** | `control/api/license.js:27`, `control/server.js:204` vs `control/.env.example` | Salt laundry tidak pernah Terisi → jatuh ke hardcoded default di kode. Tidak fatal, tapi konfigurasi tidak terdokumentasi |
| D2 | **`LICENSE_SALTS` (override JSON) tidak ada di `.env.example` manapun** | `control/api/license.js:33`, `control/server.js:208` | Kemampuan override massal tidak discoverable |
| D3 | **`SUPABASE_SERVICE_KEY` dan `SERVICE_ROLE_KEY` (alias) tidak ada di file env mana pun** | `control/api/rest.js:95`, `control/api/ai-variasi.js:48`, `agent/callAI.js:35` | Dua nama untuk satu hal → mudah salah set. Rekomendasi: satu nama kanonik |
| D4 | **`CONTROL_HOST` tidak ada di file env mana pun** | `control/server.js:455` | Default `127.0.0.1` aman, tapi tidak configurable |
| D5 | **`VITE_IDENTITY_HUB_ENABLED` tidak ada di `tpa/.env.local` maupun `.env.local.example`** | `tpa/services/identity/supabase-transport.js:127` | Fitur adapter identity hub diam-diam nonaktif → sulit didiagnosis |
| D6 | **Nama password DB tidak konsisten**: root `.env.staging` pakai `SUPABASE_PASSWORD`, kode & `tpa/.env.staging.example` pakai `SUPABASE_DB_PASSWORD` | `tpa/scripts/apply-migrations-pg.js:18` | `apply-migrations-pg.js` akan gagal karena env tidak terbaca →-qualify: **menghambat** migrasi DB lokal |
| D7 | **`TWILIO_*` & `MESSAGEBIRD_API_KEY` ada di `tpa/.env.local.example` tapi TIDAK ada di `tpa/.env.local`** | `tpa/.env.local` (8 var) vs `.example` (10 var) | Jalur OTP/SMS tidak terkonfigurasi di mesin ini |
| D8 | **`TWILIO_WHATSAPP_NUMBER` tidak ada di file example mana pun** | `tpa/services/otp/twilio-provider.js:14` | Contoh env tidak lengkap |
| D9 | **`minimarket/.env.example` & `fnb/.env.example` TIDAK ter-track** | `git check-ignore -v` → `.gitignore:86:.env*` | Aturan `.env*` **menelan file contoh** → developer baru tidak punya template env untuk 2 app |
| D10 | **`OMNI_BASE`/`OMNI_KEY`/`OMNI_FALLBACK_MODEL` tidak ada di file env repo** | `agent/callAI.js:39-41` | Secret Omniroute diasumsikan dari env eksternal (hermes). Tidak terdokumentasi di repo |
| D11 | **Tidak ada file env untuk `masjid/`** padahal masjid punya 2 sub-repo & memakai Supabase | `Get-ChildItem masjid -Force -File` | Vercel env untuk masjid harus diisi manual di dashboard; tidak ada template repo |
| D12 | **`ACCOUNT_CORS_ORIGIN` hanya ada di root `.env.local`** | root `.env.local` | Tidak ada di `control/.env.example` → orang lain tidak tahu var ini wajib |
| D13 | **`control/js/env-loader.js` ter-track di git** | `git ls-files --error-unmatch control/js/env-loader.js` → **tracked** | File ini **generated** oleh `control/scripts/build-env-loader.mjs`. Yang ter-commit berisi `window.SUPABASE_URL` + `window.SUPABASE_ANON_KEY` → **anon key (publik, RLS aktif), bukan secret.** Tidak ada kebocoran service role di file ini (dicek: string `service_role` hanya muncul di **komentar baris 3**). Tetap perlu: file generated sebaiknya di-ignore & di-generate saat build |

## 2.5 Pemeriksaan kebocoran secret di file ter-track

Dilakukan dengan pola JWT / prefix kunci API, lalu **klasifikasi role** dari payload (nilai tidak
dicetak):

| Pemeriksaan | Hasil |
|---|---|
| `.secure.env` ter-track? | **TIDAK** ✅ (`git ls-files --error-unmatch .secure.env` → error "did not match any file") |
| `.env` / `.env.local` / `.env.staging` ter-track? | **TIDAK** ✅ |
| `mig.json` / `mig2.json` / `pb.json` ter-track? | **TIDAK** ✅ (ketiganya di-ignore `gitignore:91-93`) |
| Pola JWT (`eyJ…`) di file ter-track | **11 file** — semuanya berisi **anon key (publik)**, **tidak ada** service role / secret |
| Pola kunci API (`sk-xxx`, `sk-or-v1-xxx`, `ghp_xxx`, `sb_secret_xxx`) | **1 file** (`shop/index.html`) — **false positive**: pola yang cocok adalah deretan huruf acak, bukan token API yang sah |
| File ter-track bernama `.env`/`.secure`/`credential`/`secret`/`.pem`/`.key` | Hanya `*.env.example` (7 file) — isinya placeholder/teks contoh, **bukan nilai nyata** |

**Daftar 11 file ter-track yang memuat anon key publik** (semua *anon key*, RLS aktif —
bukan kebocoran, tapi tetap perlu dicatat):

`kaki5/js/supabase-config.js` · `kaki5/api/supabase-config.js` ·
`rosok/js/supabase-config.js` · `laundry/js/supabase-config.js` ·
`laundry/api/supabase-config.js` · `shop/supabase-client.js` · `shop/index.html` ·
`kasol/js/sync.js` · `masjid/adm-masjid/app.js` · `masjid/web-masjid/index.html` ·
`control/js/env-loader.js`

> **Kesimpulan §2.5:** **tidak ditemukan kebocoran secret** (service role key, JWT secret,
> password, token) di file ter-track pada snapshot ini. Semua temuan adalah **anon key publik**
> dan **hardcoded fallback**, yang memang sudah jadi pola yang diketahui di repo ini
> (lihat `DEPLOYMENT.md` §Aturan Penting). Yang perlu diperbaiki adalah **drift konfigurasi**
> (§2.4), bukan kebocoran.

## 2.6 Konsistensi `.gitignore` / `.vercelignore` / `.zcodeignore`

| Aspek | `.gitignore` | `.vercelignore` | `.zcodeignore` | Status |
|---|---|---|---|---|
| `.env`, `.env.local`, `.env.*.local` | ✅ | ✅ | ✅ | **Konsisten** |
| `.env*` (semua varian, termasuk `.env.example`) | ✅ (baris 86) | ❌ | ✅ (baris 81) | ⚠️ **Tidak konsisten** — `.vercelignore` tidak memblokir `.env.staging`/`.env.production`/`.env.example` |
| `*.env` (mis. `.secure.env`) | ✅ (baris 90) | ❌ | ✅ (baris 85) | ⚠️ **Tidak konsisten** |
| `.secure.env` | ✅ eksplisit | ❌ | ✅ eksplisit | ⚠️ **Tidak konsisten** |
| `mig.json`, `mig2.json`, `pb.json` | ✅ | ❌ | ✅ | ⚠️ **Tidak konsisten** |
| `node_modules/`, `dist/`, `build/` | ✅ | sebagian (`node_modules/`) | ✅ | ⚠️ `.vercelignore` tidak punya `dist/`/`build/`/`out/` |
| `*.min.js` + pengecualian Dexie | ✅ | ❌ | ✅ (duplikat `.gitignore`) | ⚠️ `.vercelignore` tidak mengecualikan `dexie.min.js` → kalau `vercel-ignore.sh`/build step masih dipakai, file vendor bisa hilang |
| `tmp/`, `*.log` | ✅ | ✅ | ✅ | Konsisten |
| `*.bak`, `*.backup`, `mojibake*` | ✅ | ❌ | ✅ | ⚠️ Tidak konsisten |
| `.git/`, `.hg/`, `.svn/` | implisit | ✅ | ✅ | Tidak konsisten (tidak masalah) |

**Rekomendasi (usulan, tidak dieksekusi):** `.vercelignore` saat ini **tidak memblokir file
env apa pun selain `.env`/`.env.local`/`.env.*.local`**. Untuk repo yang root deploy-nya
adalah folder app (mis. `control/`), pola `.env*` + `*.env` + `.secure.env` + `mig*.json`
sebaiknya **disalin apa adanya** ke `.vercelignore` — sekarang kalau ada `.env.staging` atau
`.secure.env` di dalam folder app, ia **bisa ikut ter-upload ke Vercel**.
Catatan positif: `.vercelignore` root memuat `.gitignore` di daftar abaikan (baris 12), jadi
`.gitignore` root tidak ikut ter-deploy.

---

# 3. Deploy dan mirror repo

## 3.1 Alur rilis yang tertulis di skrip lokal

Pemeriksaan ini hanya membaca skrip dan metadata Git lokal. Tidak menjalankan fetch, push, deploy, ataupun pemeriksaan jaringan.

| Tahap | Sumber → tujuan | Perilaku yang dibuktikan dari skrip | Status aktual |
|---|---|---|---|
| BETA | Repo kerja `C:\Users\Admin\Documents\kasol` → mirror lokal `C:\Users\Admin\Documents\GitHub\kasol-beta` → GitHub `mcfuryamen/kasol-beta`, branch `main` | `push-beta.ps1` fetch sumber kerja, bangun snapshot squash bersih, periksa kesamaan daftar file dan pola rahasia, lalu meminta persetujuan sebelum `push --force-with-lease` | Skrip lokal dibaca; keberhasilan rilis terakhir **TIDAK TERVERIFIKASI** |
| LIVE | Mirror BETA `kasol-beta` branch `main` → mirror lokal `C:\Users\Admin\Documents\GitHub\kasol` → GitHub `mcfuryamen/kasol`, branch `main` | `push-live.ps1` fetch BETA, buat snapshot squash, periksa drift dan pola rahasia, lalu meminta persetujuan sebelum `push --force-with-lease` | Skrip lokal dibaca; keberhasilan rilis terakhir **TIDAK TERVERIFIKASI** |

Skrip menetapkan `push-beta.ps1` dan `push-live.ps1` sebagai berkas pengecualian dari pemindaian token agar pola token contoh yang tertulis di skrip tidak membuat pemeriksaan gagal sendiri. Pola token berupa prefix, bukan nilai kredensial. Langkah push bersifat destruktif terhadap riwayat branch remote karena memakai `--force-with-lease`; prompt persetujuan di skrip adalah perlindungan sebelum pengiriman.

## 3.2 Keadaan Git lokal yang diperiksa

- Repo kerja memiliki remote lokal bernama `beta` yang mengarah ke mirror `kasol-beta`, dan `mirror` yang mengarah ke mirror `kasol`.
- Ref lokal yang tercatat saat pemeriksaan: `beta/main` pada `dd6db64` (2026-11-09), `beta/preview` pada `91c750b` (2026-08-29), dan `mirror/main` pada `ac2c586` (2026-11-19). Ini adalah catatan ref lokal, bukan bukti bahwa remote GitHub masih sama.
- Skrip rilis menyebut branch `main` saja; komentar skrip menyatakan tidak memakai branch `preview` untuk rilis.
- Pemeriksaan hash pohon mirror pernah dijalankan secara lokal tanpa sinkronisasi. Pada waktu pengukuran itu terdapat 29 path hanya di repo kerja dan 16 path dengan isi berbeda dibanding mirror `kasol` lokal. Artinya snapshot lokal belum identik; sebelum menjalankan alur rilis, drift harus ditinjau. Angka ini berubah jika file berubah dan bukan status terkini.
- Perbandingan `.gitignore` dan `.vercelignore` antara repo kerja dan dua mirror lokal pada pengukuran tersebut menunjukkan hash identik. Itu tidak membuktikan hasil deploy menggunakan isi tersebut.

## 3.3 Batas verifikasi deploy

Tidak ada pemeriksaan URL, dashboard Vercel, GitHub, Supabase Management API, atau status layanan live pada inventarisasi ini. Domain, alias, perlindungan preview, commit yang benar-benar terpasang, dan kondisi aplikasi di pengguna akhir berstatus **TIDAK TERVERIFIKASI**. `docs/STATUS-LIVE.md` adalah dokumentasi repo yang dapat berumur; tanggal dan konteks di dalamnya perlu dicocokkan ulang sebelum dipakai sebagai status kini.

---

# 4. Ukuran direktori dan artefak lokal

## 4.1 Ringkasan ukuran yang dibaca

Angka berikut berasal dari pengukuran lokal yang dilakukan pada 23 November 2026; ukuran folder berubah saat dependensi/build bertambah atau dibersihkan.

| Direktori/artefak | Ukuran atau jumlah | Fakta yang diamati |
|---|---:|---|
| `kelontong/` | sekitar 236,3 MiB | Hanya `node_modules/` dan `package-lock.json` di tingkat atas; tidak ada source aplikasi terverifikasi |
| `retail-enterprise/` | sekitar 236,3 MiB | Hanya `node_modules/` dan `package-lock.json` di tingkat atas; tidak ada source aplikasi terverifikasi |
| `grosir/` | sekitar 236,2 MiB | Hanya `node_modules/` dan `package-lock.json` di tingkat atas; tidak ada source aplikasi terverifikasi |
| `minimarket/` | sekitar 179,2 MiB | Termasuk dependensi lokal; tidak seluruhnya source tracked |
| `kaki5-native/` | sekitar 168,1 MiB | Berisi dependensi/build Android lokal, termasuk APK dan berkas perantara build |
| `mitra/` | sekitar 155,3 MiB | Termasuk dependensi lokal |
| `landing-new/` | sekitar 128,3 MiB | Termasuk dependensi/keluaran lokal |
| `company/` | sekitar 110,4 MiB | Termasuk dependensi lokal |
| Seluruh folder tingkat pertama, tidak termasuk `.git` | sekitar 1,84 GB | Ukuran filesystem saat pengukuran; bukan ukuran checkout Git |
| `.git/` | sekitar 309 MB | Metadata dan objek Git lokal saat pengukuran |

Tiga arsip yang dipindah dari root tercatat berada di `backups/`: `_beta-snapshot.tar` (62.310.400 byte), `masjid.zip` (27.206.397 byte), dan `cmdline-tools.zip` tidak ditemukan di root maupun `backups/` pada pemeriksaan terakhir. Arsip pertama dan kedua adalah cadangan lokal; jangan menghapus tanpa keputusan pemilik.

## 4.2 Berkas besar yang perlu dibedakan dari source

Pemeriksaan file lebih dari 2 MiB (tanpa `node_modules` dan `.git`) menemukan keluaran APK/build di `kaki5-native/android/`, cache browser QA, PDF regulasi di `tpa/regulasi/`, gambar audit lokal di `masjid/_audit/`, dan aset gambar produk. Temuan ini bukan rekomendasi penghapusan: sebagian adalah berkas regulasi/aset yang mungkin memang diperlukan, sementara keluaran build/cache perlu dinilai per proyek. Status tracked atau kelayakan rilis harus diperiksa per path sebelum tindakan.

Folder `backups/` berisi ratusan file dan `logs/` puluhan file. Kedua direktori masuk aturan abaikan pada `.gitignore`; pengabaian hanya mencegah file baru yang belum tracked masuk ke indeks, tidak menghapus file atau mengubah riwayat Git.

---

# 5. Temuan prioritas, keputusan pemilik, dan pemeriksaan ulang

## 5.1 Temuan prioritas

| Prioritas | Temuan | Tindakan yang disarankan (belum dilakukan) |
|---|---|---|
| Tinggi | Status migrasi database tidak memiliki tabel riwayat terpusat; sebagian besar status penerapan tidak dapat dibuktikan dari file | Pemilik/administrator memeriksa database target dengan akses resmi dan menyimpan bukti penerapan tanpa menaruh kredensial di repo |
| Tinggi | `.vercelignore` tidak seketat `.gitignore` untuk sejumlah pola file lingkungan dan arsip konfigurasi, sesuai perbandingan di §2.6 | Tinjau aturan pengiriman Vercel per root proyek agar file lokal tidak ikut terunggah; jangan mengubah tanpa audit alur build |
| Tinggi | Ref mirror lokal yang diukur memiliki drift isi/path dibanding repo kerja | Tinjau beda per path sebelum rilis; jangan menganggap fetch/push menyamakan isi dengan aman tanpa pemeriksaan |
| Sedang | Nama migrasi memakai beberapa pola dan skrip `tmp-*.sql` berada dekat file migrasi | Inventaris dan penamaan seragam dapat direncanakan bertahap; jangan menjalankan kumpulan SQL secara massal |
| Sedang | Tiga direktori tanpa source aplikasi terverifikasi masing-masing memuat sekitar 236 MiB dependensi lokal | Pastikan apakah placeholder masih dibutuhkan sebelum menghapus atau menambahkannya ke workspace |
| Sedang | Beberapa keluaran build, cache, dan profil QA lokal berukuran besar | Tentukan kebijakan pembersihan yang tidak menghapus APK/aset/dokumen yang diperlukan |
| Rendah | Skrip BETA/LIVE memiliki guard drift dan pola rahasia; push memerlukan konfirmasi interaktif | Pertahankan pemeriksaan dan review sebelum rilis; jangan menjalankan skrip otomatis tanpa operator |

## 5.2 Keputusan yang tetap milik pemilik

Tidak diputuskan atau dilakukan dalam inventarisasi ini:

1. Mengubah port 8088 yang didokumentasikan untuk Laundry dan TPA; benturan tetap dicatat untuk keputusan pemilik.
2. Menghapus, mengisi, atau menjadikan `grosir/`, `kelontong/`, `retail-enterprise/`, atau `fnb/` sebagai aplikasi.
3. Mengubah aturan `.gitignore` untuk `masjid/_audit/`; seluruh direktori saat ini berstatus di-ignore oleh Git, sehingga berkas baru di dalamnya tidak masuk ke staging tanpa perintah eksplisit. Berkas audit historis yang sudah tracked tetap dipertahankan.
4. Mengubah strategi `.vercelignore`, struktur migrasi, atau konfigurasi proyek hosting.
5. Menetapkan layanan/domain mana yang live atau menganggap mirror lokal sudah sesuai dengan GitHub.
6. Menjalankan migrasi, deploy, push, menghapus data/file, atau mengubah kredensial.

## 5.3 Cara verifikasi ulang

Perintah di bawah hanya panduan. Perintah yang memerlukan akses jaringan atau kredensial harus dijalankan oleh operator yang berwenang; jangan menyalin nilai rahasia ke terminal bersama, dokumen, atau chat.

```powershell
# Riwayat dan kondisi repo lokal
git status --short
git log -3 --date=iso --pretty='%h|%ad|%s'
git remote -v
git for-each-ref --format='%(refname) %(objectname:short) %(committerdate:short)' refs/remotes

# Periksa skrip rilis sebagai teks saja; jangan menjalankan saat audit read-only
Select-String -Path .\push-beta.ps1,.\push-live.ps1 -Pattern 'fetch|push|force-with-lease|Read-Host|secretPatterns'

# Daftar file/ukuran tanpa mencetak isi env
Get-ChildItem <folder> -Recurse -File -Force |
  Select-Object FullName,Length

# Tampilkan hanya nama variabel env, bukan nilai
Get-Content <file-env> | Where-Object { $_ -match '^\s*[A-Za-z0-9_]+\s*=' } |
  ForEach-Object { ($_ -split '=',2)[0].Trim() }

# Status ignore: kode keluar 0 berarti di-ignore
git check-ignore -q -- <path>
$LASTEXITCODE
```

Untuk status deploy, periksa dashboard resmi dan URL publik secara langsung, catat waktu, URL/domain, kode respons, dan sumber bukti. Untuk status migrasi, bandingkan daftar objek database menggunakan alat resmi dan akses yang sesuai. Jangan mencetak atau menyimpan token, kunci, password, isi header autentikasi, maupun respons yang memuat rahasia.

## Pemeriksaan pola rahasia pada dokumen ini

Pemindaian akhir terhadap teks `docs/INVENTARI-INFRA.md` dilakukan untuk bentuk token JWT, beberapa pola kunci API, header private key, dan assignment password/secret/token. **Tidak ada kecocokan** untuk pola-pola yang diperiksa. Hasil ini bukan jaminan bahwa tidak ada rahasia dalam bentuk lain, file lain, gambar, riwayat Git, atau data eksternal. Nilai rahasia tidak ditampilkan atau disalin.

---

**Batas keseluruhan:** dokumen ini merupakan inventaris berbasis keadaan repo dan catatan lokal yang tersedia pada tanggal pemeriksaan. Pemeriksaan layanan, kredensial, dan status server aktual tidak dilakukan; semua klaim live tetap **TIDAK TERVERIFIKASI**.
