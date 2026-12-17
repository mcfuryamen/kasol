# Registry Migrasi SQL — Kasol

Dibuat 18 Des 2026 (perbaikan audit). Daftar ini inventaris SEMUA file `.sql`
di repo (177 file saat dibuat) beserta status penerapannya.

## Aturan main

1. **JANGAN eksekusi massal / wildcard.** Satu file sekali jalan, dibaca dulu isinya.
2. Status default **belum terverifikasi** artinya: dari repo tidak bisa
   dipastikan file ini sudah pernah dijalankan di project Supabase mana.
   Sebelum menjalankan file apa pun, cek dulu skema live (tabel/kolom/policy
   yang dituju sudah ada atau belum) agar tidak dobel / tidak merusak.
3. File `tmp-*.sql` adalah skrip sekali pakai yang **destruktif**
   (berisi DELETE/UPDATE) — **JANGAN JALANKAN** lagi.
4. Sesudah menjalankan migrasi di produksi, perbarui barisnya di sini:
   status `sudah jalan`, tanggal, project ref tujuan, dan catatan.
5. Migrasi baru wajib ditambahkan ke registry ini pada commit yang sama.

## Daftar file

| File | Status | Tanggal | Catatan |
|------|--------|---------|---------|

| `.devlogs/cleanup-beta-daftar.sql` | belum terverifikasi | |  |
| `.devlogs/cleanup-form-kode-ref.sql` | belum terverifikasi | |  |
| `.devlogs/cleanup-universal-test.sql` | belum terverifikasi | |  |
| `.devlogs/cleanup-voucher-test.sql` | belum terverifikasi | |  |
| `company-astro/docs/sql/artikel-komentar.sql` | belum terverifikasi | |  |
| `company-astro/docs/sql/hardware-stock-publik.sql` | belum terverifikasi | |  |
| `control/docs/admin-audit-log.migration.sql` | belum terverifikasi | |  |
| `control/docs/artikel-company.migration.sql` | belum terverifikasi | |  |
| `control/docs/asisten-ide-bisnis-config.migration.sql` | belum terverifikasi | |  |
| `control/docs/asisten-mitra-config.migration.sql` | belum terverifikasi | |  |
| `control/docs/cms-private.migration.sql` | belum terverifikasi | |  |
| `control/docs/company-contact.migration.sql` | belum terverifikasi | |  |
| `control/docs/control-lengkap.migration.sql` | belum terverifikasi | |  |
| `control/docs/grow-up-kata-kunci-riset.migration.sql` | belum terverifikasi | |  |
| `control/docs/grow-up-status-eksekusi.migration.sql` | belum terverifikasi | |  |
| `control/docs/hardware-orders-schema.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-ai-auth-hardening.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-analytics-summary.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-atribusi-referral-otomatis.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-audit-aliran-db.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-kartu-pilihan.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-keamanan-pesanan-referral.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-keamanan-pesanan-referral.test.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-learning.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-orders-blueprint-dinamis.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-orders.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-paid-content-lockdown.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-promos.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-referral-diskon.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-referral-payout.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-referral-tier.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-reservasi-kode-unik.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-reservasi-kode-unik.test.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-template-edits-kuota.migration.sql` | belum terverifikasi | |  |
| `control/docs/ide-bisnis-template-edits.migration.sql` | belum terverifikasi | |  |
| `control/docs/layanan-jasa-digital-optimasi-seo.migration.sql` | belum terverifikasi | |  |
| `control/docs/layanan-webapp-company-profile.migration.sql` | belum terverifikasi | |  |
| `control/docs/masjid-neon-lisensi-tes.migration.sql` | belum terverifikasi | |  |
| `control/docs/masjid-neon-produk-katalog.migration.sql` | belum terverifikasi | |  |
| `control/docs/mitra-katalog-publik.migration.sql` | belum terverifikasi | |  |
| `control/docs/owner-photo.migration.sql` | belum terverifikasi | |  |
| `control/docs/portofolio-galeri.migration.sql` | belum terverifikasi | |  |
| `control/docs/product-requests.migration.sql` | belum terverifikasi | |  |
| `control/docs/product-share-events.migration.sql` | belum terverifikasi | |  |
| `control/docs/produk-fitur.migration.sql` | belum terverifikasi | |  |
| `control/docs/produk-gambar-thumbnail.migration.sql` | belum terverifikasi | |  |
| `control/docs/produk-jenis-katalog.migration.sql` | belum terverifikasi | |  |
| `control/docs/produk-status-harga.migration.sql` | belum terverifikasi | |  |
| `control/docs/produk-template-kartu.migration.sql` | belum terverifikasi | |  |
| `control/docs/referral-atribusi-otomatis.migration.sql` | belum terverifikasi | |  |
| `control/docs/referral-atribusi-otomatis.sandbox.sql` | belum terverifikasi | |  |
| `control/docs/referral-tier-bulanan.migration.sql` | belum terverifikasi | |  |
| `control/docs/rekrutmen.migration.sql` | belum terverifikasi | |  |
| `control/docs/visi-misi.migration.sql` | belum terverifikasi | |  |
| `control/scripts/migration-product-status.sql` | belum terverifikasi | |  |
| `control/supabase/migrations/20260823_add_license_audit_trail.sql` | belum terverifikasi | |  |
| `control/supabase/migrations/20260918_outreach_contacts.sql` | belum terverifikasi | |  |
| `control/supabase/migrations/20261023_social_posts_status_terjadwal.sql` | belum terverifikasi | |  |
| `control/supabase/migrations/20261024_content_materials.sql` | belum terverifikasi | |  |
| `docs/SYNC-ERRORS-HARDENING-PROPOSAL.sql` | belum terverifikasi | |  |
| `docs/supabase-hardening-clients-2026-10-01.sql` | belum terverifikasi | |  |
| `idebisnis-astro/docs/sql/ide-bisnis-analytics.sql` | belum terverifikasi | |  |
| `kaki5/docs/STAGE2-BACKUPS-STORAGE-POLICY-PROPOSAL.sql` | belum terverifikasi | |  |
| `kaki5/docs/STAGE6-STORAGE-POLICY-PROPOSAL.sql` | belum terverifikasi | |  |
| `marketing-kit/outreach-import.sql` | belum terverifikasi | |  |
| `masjid/_qa/claim-domain.test.sql` | belum terverifikasi | |  |
| `masjid/_qa/masjid-cleanup-qa.sql` | belum terverifikasi | |  |
| `masjid/_qa/probe-default-acl.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/001_users.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/002_products.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/003_orders.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/004_finance.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/005_stock.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/006_promos.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/007_settings.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/008_phone_auth.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/009_multi_outlet.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/010_mvp1_business_mode_outlet_core.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/011_mvp2_outlet_contract.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/012_fix_outlet_rls_recursion.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/013_stage2_business_membership_hardening.sql` | belum terverifikasi | |  |
| `minimarket/supabase/migrations/014_stage3_outlet_contract.sql` | belum terverifikasi | |  |
| `rosok/docs/supabase-hardening-2026-09-14.sql` | belum terverifikasi | |  |
| `supabase/_test-masjid-sync-id-charset.sql` | belum terverifikasi | |  |
| `supabase/_test-masjid-sync.sql` | belum terverifikasi | |  |
| `supabase/migration-account-kasol-app-license-fase-b1.sql` | belum terverifikasi | |  |
| `supabase/migration-account-kasol-app-role-fase-a4.sql` | belum terverifikasi | |  |
| `supabase/migration-account-kasol-fase-a1.sql` | belum terverifikasi | |  |
| `supabase/migration-account-kasol-fase-a2.sql` | belum terverifikasi | |  |
| `supabase/migration-account-kasol-fase-a3.sql` | belum terverifikasi | |  |
| `supabase/migration-account-kasol-update-profile-v3.sql` | belum terverifikasi | |  |
| `supabase/migration-account-kasol-update-profile.sql` | belum terverifikasi | |  |
| `supabase/migration-add-kode-produk-to-products.sql` | belum terverifikasi | |  |
| `supabase/migration-add-minimarket-product.sql` | belum terverifikasi | |  |
| `supabase/migration-add-price-before-to-products.sql` | belum terverifikasi | |  |
| `supabase/migration-add-salt-to-products.sql` | belum terverifikasi | |  |
| `supabase/migration-app-links.sql` | belum terverifikasi | |  |
| `supabase/migration-avatar-foto-profil.sql` | belum terverifikasi | |  |
| `supabase/migration-clients-device-info.sql` | belum terverifikasi | |  |
| `supabase/migration-clients.sql` | belum terverifikasi | |  |
| `supabase/migration-crm-contacts-fase1.sql` | belum terverifikasi | |  |
| `supabase/migration-crm-whatsapp-history.sql` | belum terverifikasi | |  |
| `supabase/migration-device-assign.sql` | belum terverifikasi | |  |
| `supabase/migration-device-claim.sql` | belum terverifikasi | |  |
| `supabase/migration-drop-clients-harga.sql` | belum terverifikasi | |  |
| `supabase/migration-fix-catalog-links-2026-10-21.sql` | belum terverifikasi | |  |
| `supabase/migration-fix-payment-settings-read.sql` | belum terverifikasi | |  |
| `supabase/migration-fix-pos-order-contract.sql` | belum terverifikasi | |  |
| `supabase/migration-hardening-p0-rpc-grants.sql` | belum terverifikasi | |  |
| `supabase/migration-hardening-p2-anon-tables.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-device-activation-fase1.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-device-limit-2.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-device-quota-configurable.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-device-quota-global.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-fase1-jembatan-akun.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-fase2-baca-dari-hub.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-identity-licenses-hardening.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-identity-licenses.sql` | belum terverifikasi | |  |
| `supabase/migration-hub-plan-deprecated.sql` | belum terverifikasi | |  |
| `supabase/migration-identity-global-fase-a1.sql` | belum terverifikasi | |  |
| `supabase/migration-leads-unitid.sql` | belum terverifikasi | | Sama: tabel `leads` tidak ada di produksi (cek 18 Des 2026) |
| `supabase/migration-leads.sql` | belum terverifikasi | | Tabel `leads` TIDAK ADA di kedua project Supabase produksi (cek read-only 18 Des 2026) — jangan jalankan tanpa keputusan pemilik |
| `supabase/migration-license-device-unlimited-20261216.sql` | belum terverifikasi | |  |
| `supabase/migration-license-qris.sql` | belum terverifikasi | |  |
| `supabase/migration-masjid-domain-hardening.sql` | belum terverifikasi | |  |
| `supabase/migration-masjid-draft-isolation.sql` | belum terverifikasi | |  |
| `supabase/migration-masjid-hub-site.sql` | belum terverifikasi | |  |
| `supabase/migration-masjid-one-project.sql` | belum terverifikasi | |  |
| `supabase/migration-masjid-sync-cloud.sql` | belum terverifikasi | |  |
| `supabase/migration-masjid-sync-id-charset.sql` | belum terverifikasi | |  |
| `supabase/migration-masjid-website-draft.sql` | belum terverifikasi | |  |
| `supabase/migration-masjid-website.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-approve-universal-fase2d.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-kode-universal-fase2b.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-myapps-voucher-fase-b1.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-portal-fase1-clients-columns.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-portal-fase1-grants-fix.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-portal-fase1.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-referral-fase3-klien.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-registration-fase2.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-security-hardening-fase-a1-fix.sql` | belum terverifikasi | |  |
| `supabase/migration-mitra-voucher-universal-fase2c.sql` | belum terverifikasi | |  |
| `supabase/migration-outreach-whatsapp-history.sql` | belum terverifikasi | |  |
| `supabase/migration-p3-backfill-membership.sql` | belum terverifikasi | |  |
| `supabase/migration-p3-repository-referral.sql` | belum terverifikasi | |  |
| `supabase/migration-pipeline-clients.sql` | belum terverifikasi | |  |
| `supabase/migration-realtime-clients.sql` | belum terverifikasi | |  |
| `supabase/migration-rename-nama-usaha.sql` | belum terverifikasi | |  |
| `supabase/migration-sync-errors.sql` | belum terverifikasi | |  |
| `supabase/migration-voucher-license-redeem-fase-b2.sql` | belum terverifikasi | |  |
| `supabase/rollback-catalog-links-2026-10-21.sql` | belum terverifikasi | |  |
| `supabase/rollback-crm-contacts-fase1.sql` | belum terverifikasi | |  |
| `supabase/rollback-identity-global-fase-a1.sql` | belum terverifikasi | |  |
| `supabase/rollback-mitra-myapps-voucher-fase-b1.sql` | belum terverifikasi | |  |
| `supabase/rollback-mitra-portal-fase1.sql` | belum terverifikasi | |  |
| `supabase/rollback-mitra-security-hardening-fase-a1-fix.sql` | belum terverifikasi | |  |
| `supabase/seed-masjid-owner-amin.sql` | belum terverifikasi | |  |
| `supabase/seed-mitra-demo.sql` | belum terverifikasi | |  |
| `supabase/tmp-cleanup-b1-test.sql` | belum terverifikasi | | ⚠️ DESTRUKTIF (DELETE/UPDATE) — JANGAN JALANKAN |
| `supabase/tmp-delete-empty-profile-artifacts.sql` | belum terverifikasi | | ⚠️ DESTRUKTIF (DELETE/UPDATE) — JANGAN JALANKAN |
| `tpa/migrations-combined.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261009_fix_rls_policies.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261009_identity_recovery_system.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261010_fix_recovery_schema.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261011_admin_approval_hardening.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261012_artifact_only_recovery.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261013_profiles_role_tpa.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261013_tpa_domain_people.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261014_tpa_academic.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261015_tpa_attendance_and_rls_hardening.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261016_tpa_attendance_security_hardening.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261017_tpa_people_pii_hardening.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261018_tpa_student_detail_directory.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261019_tpa_progress.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261020_tpa_spp_finance.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261021_identity_rpc_hygiene.sql` | belum terverifikasi | |  |
| `tpa/supabase/migrations/20261023_tpa_fix_sessions_policy_recursion.sql` | belum terverifikasi | |  |
