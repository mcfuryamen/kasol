# Konten & data Ide Bisnis (migrasi Astro) — export + hitungan terverifikasi

Sumber: `idebisnis/src/` web React (kasol-beta). Konten diporting **apa
adanya** (file data disalin verbatim; hanya `legal.tsx` diekstrak jadi
data murni `legal.ts` dan env Supabase diganti nama Astro). Nama export
dipertahankan agar tim layout/pages (C) dan islands (D) memakai nama
yang sama dengan sumber.

Verifikasi: `node scripts/verify-content.mjs` (mengompilasi
`src/data/*.ts` ke folder sementara, mengassert semua angka di bawah
terhadap angka sumber + `CHECKLIST_COUNTS` Edge Function
`ide-bisnis-learning`; gagal = exit 1). Hasil run 2026-12-12:

```
| Blueprint | Bab | Checklist per bab (total) | Dokumen SOP | Bagian dokumen | Poin dokumen |
|---|---:|---|---:|---:|---:|
| snack-box-rumahan | 10 | 4,4,4,4,4,4,4,5,4,4 (41) | 12 | 27 | 117 |
| dimsum-frozen | 9 | 3,3,3,3,4,3,3,4,3 (29) | 11 | 25 | 106 |
| kopi-gerobak | 8 | 4,3,3,3,4,3,4,3 (27) | 11 | 25 | 106 |
| laundry-kiloan | 11 | 3,4,3,3,4,4,3,3,4,3,3 (37) | 12 | 27 | 117 |
| toko-kelontong | 9 | 3,3,3,3,3,4,3,4,3 (29) | 11 | 25 | 102 |
| rosok-lapak | 8 | 3,3,3,4,3,3,5,3 (27) | 11 | 25 | 106 |
Worksheet Snack Box: 10 bab, grup/bab 4,4,4,4,4,4,4,4,4,4, field/bab 30,11,13,4,4,4,4,5,6,4, total 85 field (69 wajib, termasuk 25 field 5 pesaing Bab 1).
Legal: syarat 9 bagian/14 paragraf/3 poin, refund 4/7/3, privasi 8/9/10; berlaku 12 Desember 2026.
LOLOS: semua hitungan sama persis dengan sumber + CHECKLIST_COUNTS Edge Function.
```

Catatan isi yang memang begitu di sumber (jangan "diperbaiki" sepihak):

- Snack Box = konten bab lengkap (`sections` per bab
  4,4,4,4,4,4,4,6,3,5) + worksheet. Blueprint lain = outline
  (judul/subjudul/ringkasan/checklist/rujukan dokumen); `sections`
  hanya ada di bab SDM-nya (2 section), selebihnya kosong.
- Worksheet Snack Box: 4 grup per bab di semua bab, termasuk Bab 8
  yang checklist-nya 5 item (grup mengikuti `checklistIndex` 0–3).
  Menyimpan worksheet **tidak** menandai checklist selesai; hanya
  `api.toggleProgress({done:true})` (verify_checklist server).
- Gambar blueprint + logo = modul teks data-URI di
  `src/data/assets/*.ts` (webp; logo PNG), persis sumber.
  `BLUEPRINTS[].img` sudah berisi data URI-nya. Perhatian bundle:
  mengimpor `src/data/index.ts` (barrel) menarik seluruh konten +
  gambar (±900 KB teks base64). Halaman/island yang hanya butuh
  sebagian impor modul spesifiknya langsung.

## Export `src/data/**`

Impor dari modul spesifik (disarankan) atau barrel `src/data/index.ts`.

| Modul | Export |
|---|---|
| `data/data.ts` | `BLUEPRINTS: Blueprint[]` (6, urutan: snack-box-rumahan, dimsum-frozen, kopi-gerobak, laundry-kiloan, toko-kelontong, rosok-lapak), `PACKAGES`, `SELLABLE_PACKAGES` (= PACKAGES, tanpa harga), `chaptersFor(b)`, `chapterCountFor(b)`, `chapterRationaleFor(b)`, `rupiah(n)`, `modalLabel(b)`; tipe `Blueprint`, `CalcPreset`, `BlueprintSlug`, `Chapter` |
| `data/blueprint-chapters.ts` | `CHAPTER_OUTLINES` (5 blueprint non-Snack), `CHAPTER_RATIONALE`; tipe `BlueprintSlug`, `Chapter` (`title/subtitle/summary/sections?/documents: string[]/checklist: string[]`) |
| `data/snack-box-content.ts` | `SNACK_BOX_CHAPTERS: FullChapter[]` (10); tipe `FullChapter`, `ChapterSection` (`heading/paragraphs?/bullets?/note?`) |
| `data/snack-box-worksheet.ts` | `SNACK_WORKSHEET: Record<number, WsGroup[]>` (kunci 0 = Bab 1), `worksheetFieldsForChapter(ch)`, `allWorksheetFields()` (85), `competitorFields()` (25), `COMPETITOR_COUNT` (5), `parseNum(v)`, `competitorsFrom(entries)`, `buildRecommendation(entries)`; tipe `WsField`, `WsGroup`, `WsFieldType`, `Competitor`, `Recommendation` |
| `data/blueprint-templates.ts` | `BLUEPRINT_TEMPLATES: Record<BlueprintSlug, BlueprintTemplateSet>`, `templatesFor(slug)`, `templateCountFor(slug)`, `chapterTemplateDocuments(slug, documentIds)` → `{doc, index, total}[]`; tipe `TemplateDocument` (`id/category/title/purpose/useWhen/sections`), `TemplateSection`, `BlueprintTemplateSet` (`headline/intro/coreIntro/sdmIntro/documents`) |
| `data/legal.ts` | `LEGAL_CONTENT: Record<LegalPageId, LegalContent>`, `LEGAL_PAGES` (syarat/refund/privasi + label), `LEGAL_EFFECTIVE_DATE` ("12 Desember 2026"), `legalWaText(page)`; tipe `LegalPageId`, `LegalContent`, `LegalSection` (`heading/paragraphs?/bullets?/bulletsFirst?` — bila `bulletsFirst`, poin tampil sebelum paragraf penutup) |
| `data/assets/*.ts` | default export data URI: `snack`, `dimsum`, `kopi`, `laundry`, `kelontong`, `rosok` (webp), `kasirsolo-logo` (PNG; juga diekspor barrel sebagai `kasirsoloLogo`) |
| `data/index.ts` | barrel semua di atas + `kasirsoloLogo` |

## Export `src/lib/**`

### `lib/supabase.ts`

`supabase` (client), `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`supabaseConfigured: boolean`, `SUPABASE_CONFIG_ERROR: string`.
Env: **`PUBLIC_SUPABASE_URL`** + **`PUBLIC_SUPABASE_ANON_KEY`** (nama
Astro; pasangan nilai yang sama dengan `VITE_*` sumber). Tanpa
hardcode secret; env kosong = `supabaseConfigured === false` dan
tampilkan `SUPABASE_CONFIG_ERROR` apa adanya (jangan karang katalog/
harga). `storageKey` sesi sama persis sumber: `"idebisnis-kasol-auth"`
(sesi lama terbaca di origin yang sama). Aman diimpor saat SSR/build;
sesi hanya ada di browser.

### `lib/api.ts` — kontrak server tidak diubah

`api` + `SESSION_MARKER` ("akun-kasol", penanda UI saja) + tipe
`PackageKey`, `BundleApp`, `OrderStatus`, `PublicOrder`,
`PublicAccount`, `TemplateEdit`, `TemplateEditContent`, `AppState`,
`PaymentConfig`, `CatalogPackage`, `CatalogEntry`, `CatalogConfig`,
`PromoPreview`, `ProofInput`, `ApiResponse<T,K>`.

**Tidak ada harga fallback statis** (di sumber pun tidak ada): harga/
status paket hanya dari Katalog Control via `getCatalog()`;
`reachable:false` atau `packages[x].price === null` = belum bisa
dibeli, tampilkan apa adanya. QRIS/rekening/WA admin hanya dari
`getPaymentMethods()` (pengaturan Control), tidak hardcode di mana pun.

| Method | Tujuan server |
|---|---|
| `getState({sessionToken?} = {}) → AppState` | profil Akun Kasol + `ide-bisnis-orders` list + `ide-bisnis-learning` get_state (pesanan, progress, worksheet, templateEdits; error jujur di `ordersError`/`learningError`) |
| `registerAccount({name, whatsapp, pin})` | Edge Function `account-register`, lalu masuk |
| `loginAccount({whatsapp, pin})` / `logoutAccount()` | Supabase Auth Akun Kasol (WA + PIN) |
| `getCatalog() → CatalogConfig` | `site_content.ide_bisnis_catalog` (anon SELECT): harga/status 6 blueprint × 3 paket |
| `getPaymentMethods() → PaymentConfig` | `settings.qris_url` + `settings.bank_info` + WA admin `site_content.site.whatsapp` |
| `validatePromo({blueprintSlug, package, promoCode}) → PromoPreview` | `ide-bisnis-orders` validate_promo |
| `createOrder({blueprintSlug, package, paymentMethod, referralCode?, note?, promoCode?, proof?})` | `ide-bisnis-orders` create (snapshot harga server) |
| `uploadPaymentProof({orderId, proof})` | `ide-bisnis-orders` upload_proof (JPG/PNG/WebP, privat) |
| `toggleProgress({blueprintSlug, itemKey, done})` | `ide-bisnis-learning` verify/unverify_checklist |
| `saveWorksheet({blueprintSlug, entries: {fieldKey, value}[]})` | `ide-bisnis-learning` save_worksheet (Snack Box saja) |
| `saveTemplateEdit({blueprintSlug, documentId, content})` | `ide-bisnis-learning` save_template_edit (gerbang paket +Template terverifikasi di server) |
| `resetTemplateEdit({blueprintSlug, documentId})` | `ide-bisnis-learning` reset_template_edit |

Slug yang dipakai API = slug website (`kopi-gerobak`,
`toko-kelontong`, `rosok-lapak`, dst.); pemetaan ke kunci katalog
Control (`IB-*`) internal di `api.ts`. Modul ini untuk browser/islands
(sesi + localStorage salinan template lama), bukan untuk SSR/build.

### `lib/format.ts` / `lib/template-pdf.ts`

- `rupiah(n)`, `modalLabel({modalMin, modalMax})` — implementasi persis
  sumber, berdiri sendiri (tanpa menarik data/aset); salinan yang sama
  tetap diekspor `data/data.ts` demi import lama.
- `buildTemplatePdf(input: TemplatePdfInput) → Blob` — PDF A4 dokumen
  Template SOP sisi klien, persis sumber.

## Typecheck

`npx tsc --noEmit` (tsconfig proyek, strict Astro) lolos 2026-12-12,
termasuk seluruh `src/data/**` + `src/lib/**`.
