# Indeks dokumentasi KASOL

Dokumen ini membantu menemukan rujukan. `CONTEXT.md` tetap sumber aturan ekosistem; indeks ini tidak menetapkan kebijakan baru.

## Peta repo dan keadaan

- [Inventaris aplikasi](INVENTARI-APPS.md) — jenis proyek, bukti metadata lokal, port yang tercatat, dan hal yang belum diverifikasi.
- [Inventaris infrastruktur](INVENTARI-INFRA.md) — migrasi, env/secrets, deploy/mirror, ukuran, temuan prioritas, dan langkah verifikasi ulang.
- [Inventaris cadangan](INVENTARI-BACKUPS.md) — isi folder `backups/`, aturan proteksi, dan pembersihan yang aman.
- [Keadaan repo A1](KEADAAN-REPO-A1.md) — kebersihan root, pemindahan, hasil pemeriksaan, dan risiko.
- [Status live](STATUS-LIVE.md) — snapshot cepat basi; baca tanggal dan batas verifikasi sebelum memakai angkanya.
- [Akun Kasol](ACCOUNT-KASOL.md) — catatan sistem akun lintas aplikasi.

## Keputusan dan rencana lintas aplikasi

- [Keputusan desain HUB](HUB-DESIGN-DECISIONS.md)
- [Peta jalan kesetaraan fitur aplikasi](APP-FEATURE-PARITY-ROADMAP.md)
- [Rencana penggabungan CRM Control](CRM-CONTROL-MERGE-PLAN.md)
- [Rencana penggabungan layar Grow Up](GROWUP-SCREEN-MERGE.md)
- [Konektor Grow Up–Composio](GROWUP-COMPOSIO-CONNECTOR.md)
- [Keputusan voucher referral](ADR-VOUCHER-REFERRAL.md)

## Keamanan dan pemeriksaan Supabase

- [Tahap 4 — penguatan sesi autentikasi](STAGE4-AUTH-SESSION-HARDENING.md)
- [Tahap 5 — privasi bukti transaksi](STAGE5-RECEIPT-PRIVACY-HARDENING.md)
- [Tahap 6 — pemeriksaan kebijakan penyimpanan](STAGE6-STORAGE-POLICY-VERIFICATION.md)
- [Usulan penguatan klien Supabase](supabase-hardening-clients-2026-10-01.sql)
- [Usulan penguatan penanganan kesalahan sinkronisasi](SYNC-ERRORS-HARDENING-PROPOSAL.sql)

## Panduan agen per aplikasi

- [`../AGENTS.md`](../AGENTS.md) — panduan umum repo, tunduk pada `CONTEXT.md`.
- `agent/AGENTS.md`, `api/AGENTS.md`, `company/AGENTS.md`, `control/AGENTS.md`, `kaki5-native/AGENTS.md`, `landing-new/AGENTS.md`, `laundry/AGENTS.md`, `minimarket/AGENTS.md`, `mitra/AGENTS.md`, `shop/AGENTS.md`, `tpa/AGENTS.md` — stub pengarah yang dibuat pada tahap A2.
- `kaki5/AGENTS.md`, `masjid/AGENTS.md`, `retail/AGENTS.md`, `rosok/AGENTS.md` — panduan aplikasi yang sudah ada sebelum tahap A2.

## Dokumentasi per aplikasi

- `control/docs/` — gambaran, arsitektur, skema, fitur, lisensi, dan persiapan deploy Control.
- `kaki5/docs/` — panduan pengembang, regresi, serta catatan rilis kaki5.
- `rosok/docs/` — audit, daftar periksa rilis, dan pemeriksaan Rosok.
- `shop/docs/` — gambaran, arsitektur, skema, rancangan, katalog, dan deploy Shop.
- `tpa/` — panduan staging, migrasi, deploy, serta berkas uji.
- `masjid/AGENTS.md` dan `masjid/README.md` — konteks dua aplikasi masjid dan batas implementasinya.

Indeks ini hanya menghubungkan dokumen yang diketahui ada pada saat penulisan. Periksa keberadaan dan isi berkas sebelum mengandalkannya untuk keputusan terkini.
