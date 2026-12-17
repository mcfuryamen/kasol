# Supabase Integration — KASIRSOLO

Panduan lengkap integrasi Supabase untuk Control Center dan shop KASIRSOLO.

> **Catatan frontend (2026-12-17):** Control sekarang React di
> `design-src/`; lapisan datanya `design-src/api.ts` yang login lewat
> `/api/login`, mengambil token sesi dari `/api/token`, lalu membaca/
> menulis lewat proxy `/api/rest`. Rujukan `js/api.js`, `js/env-loader.js`,
> dan `js/supabase-client.js` di dokumen ini adalah jalur legacy yang
> tidak lagi dimuat `index.html`. Prinsip server-side-nya tetap sama:
> service role key hanya di server, proxy ter-whitelist tabel/RPC, dan
> whitelist lokal (`server.js`) wajib parity dengan produksi
> (`api/rest.js`) — jalankan `npm run check:parity`.

---

## 🎯 Overview

Supabase digunakan sebagai cloud backend untuk:
- **Katalog produk** (tabel `products`)
- **Admin CRUD** (service_role key)
- **Shop** (anon key, read-only)
- **CRM Klien** (tabel `clients`) — profil outlet dari aplikasi klien (kaki5, rosok, retail)
  - Data masuk via **onboarding** (user baru) & **update profil** (user lama) di app klien
  - Satu tabel `clients` untuk keduanya (dedupe by `unit_id`)
- **Sistem Lisensi** — generate & validasi serial HMAC-SHA256 + Base32

---

## 🛠️ Aturan membuat tabel/kolom (keputusan pemilik 2026-12-14)

Kalau tabel atau kolom yang dibutuhkan **belum ada** di Supabase, **langsung bikin** — tidak perlu menunggu izin terpisah. Syaratnya satu: **cek dulu skema live** dan pastikan benar-benar belum ada, supaya tidak dobel (tabel/kolom kembar dengan nama mirip).

- Cek keberadaan lewat skema live (mis. `information_schema.tables` / `information_schema.columns`), bukan dari ingatan atau dokumen lama.
- Buat dengan pola aman idempoten (`create table if not exists`, `add column if not exists`) dan aktifkan RLS mengikuti pola tabel sejenis.
- Izin ini hanya untuk membuat tabel/kolom. **Push/deploy aplikasi tetap butuh izin eksplisit terpisah** per rilis.

---

## 🧭 Data katalog ikut Supabase — jangan hardcoded (keputusan pemilik 2026-12-14)

Supabase adalah sumber kebenaran katalog. Kode hanya membaca dan menampilkan data apa adanya; kode tidak boleh menjadi tempat menyimpan salinan harga/status/nama yang bisa basi.

- **Harga produk** dibaca dari `products.price_label` (dan harga coret dari `products.price_before_label`). Jangan menulis harga produk sebagai literal/konstanta/fallback di kode, termasuk memulihkan harga lama dari ingatan atau dokumen.
- **Penentu dijual/tayang adalah ketiga status Supabase sekaligus**: `products.status` Tayang (`live`) **dan** `products.visible=true` (Tampil di katalog) **dan** `products.active=true` (Produk aktif). Kalau ketiganya valid, produk dijual/tayang. Kalau salah satu tidak valid, produk tidak dijual/tayang — apa pun harganya. Jangan menambah syarat lain (harga, URL live/beta, nama produk, atau pengecualian produk tertentu) di kode.
- **`price_label` kosong (`null`/string kosong/`0`) hanya berarti harga katalog belum ditetapkan.** Harga kosong **bukan** penentu dalam pengembangan/belum dijual, bukan harga Rp0, dan bukan gratis; jangan diberi label “Gratis” kecuali memang tertulis begitu di Supabase, dan jangan dipulihkan harganya dari ingatan/dokumen. Contohnya produk berharga per blueprint/konten di dalamnya bisa tetap dijual walau `price_label` katalognya kosong, selama ketiga status di atas valid. Label kosong yang jujur di permukaan admin/katalog: “Harga belum ditetapkan”.
- **Status produk** (`products.status`, mis. `development`) tampil apa adanya dari Supabase; kode tidak boleh menimpanya menjadi pengembangan hanya karena harga kosong, dan tidak boleh menaikkan produk berstatus pengembangan menjadi tayang hanya karena harga terisi.
- **Jenis produk** dibaca dari `products.jenis_produk` (`aplikasi`/`hardware`/`layanan`, default `aplikasi`): satu tabel `products` untuk pengelompokan katalog mitra, dipilih di pengaturan produk Control. Hardware dan layanan/jasa yang tampil di katalog mitra adalah baris `products` berjenis itu (diisi dari katalog `site_content.hardware`/`site_content.services` yang sama dengan tab Hardware/Jasa Control, harga disalin persis dari sumbernya; jasa tanpa harga sumber tetap kosong dengan `price_status_label` dari Supabase). Migrasi: `docs/produk-jenis-katalog.migration.sql`.
- **Hardware Company** diatur lengkap dari tab Katalog → Hardware Control ke `site_content.hardware` (satu sumber halaman Mesin Kasir Company): `id` angka (dipertahankan saat simpan, hardware baru = id terbesar + 1), `name`, `category` hanya `ANDROID`/`PC`/`PERIPHERALS`, `price` angka (kosong = harga belum ditetapkan), `image` foto utama, `gallery` daftar URL foto, `desc`, `review`, `specs`, `inBox`, `weight`, `dimensions`, `tag`. Unggah foto masuk Cloudinary `company/produk` nama SEO `hardware-<nama>-<penanda>`, alamatnya disimpan di database; galeri kosong = foto utama yang tampil.
- **Artikel Wawasan Company** diatur lengkap dari menu Konten Web → Artikel Wawasan Company ke `site_content.artikel` (satu sumber halaman `/artikel` Company): objek `{items, heroBadge, heroTitle, heroSub, kosongTitle, kosongDesc, ctaTitle, ctaSub, ctaButton}`; satu artikel `{id, slug, title, excerpt, category, image, image_alt, image_public_id, author, date, tags, content, status, published}`. Draft (`status='draft'`/`published=false`) tidak ditayangkan, urutan tampil mengikuti tanggal terbaru, isi `content` teks (`## ` subjudul, baris kosong paragraf, `- ` daftar). Sampul unggahan masuk Cloudinary `company/artikel` nama SEO `artikel-<judul>-<penanda>`, alamatnya disimpan di database. Migrasi: `docs/artikel-company.migration.sql`.
- **Nama produk** dibaca dari `products.name`. Jangan membuat pengecualian khusus berdasarkan nama produk untuk harga/status jual — termasuk untuk Masjid Neon dan Ide Bisnis. Harga kosong yang disengaja pemilik tetap kosong sampai pemilik mengisi harga baru di Supabase.
- Contoh angka pada `placeholder` input bukan data katalog dan tidak boleh dipakai sebagai fallback tampilan/checkout.
- Kalau data berubah di Supabase, tampilan ikut berubah sesudah bootstrap/sinkronisasi berikutnya. Cache/snapshot tidak boleh menghidupkan lagi harga/status lama sesudah data segar terbaca.
- Aturan paket blueprint Ide Bisnis adalah konteks terpisah dari harga produk katalog di atas; jangan mencampur makna kosong pada `products.price_label` dengan aturan paket blueprint.

Audit katalog 2026-12-14 (data live Supabase `products`, 13 produk): yang memenuhi ketiga status valid (Tayang + Tampil + Aktif) hanya **Kasir Kaki5**, **Kasir Rosok**, dan **Ide Bisnis** — Ide Bisnis `price_label`-nya kosong karena harganya per blueprint, dan tetap dijual. Sepuluh produk lain berstatus `development` sehingga tidak dijual/tayang, termasuk yang `visible=true`/`active=true` tetapi statusnya masih pengembangan, dan dua yang juga sembunyi dari katalog. Bootstrap Control membaca `products` termasuk `name`, `price_label`, `price_before_label`, `visible`, `status`, dan `active`; grup Tayang, hitungan produk dijual/tayang, kartu, detail, analitik, dan pencarian memakai ketiga status itu, sedangkan harga kosong tampil “Harga belum ditetapkan”, bukan “Belum Dijual”/“Gratis”. Editor legacy `control/js/catalog.js` diselaraskan dengan aturan yang sama: status dibaca apa adanya dari Supabase (bukan diturunkan dari URL), harga kosong tampil “Harga belum ditetapkan”, dan simpan kosong menulis `price_label: null`.

---

## 📋 Supabase Project

| Item | Nilai |
|------|-------|
| Project URL | `https://hhywrvedlwljawgxzpkq.supabase.co` |
| Project Ref | `hhywrvedlwljawgxzpkq` |
| Tables | `products`, `clients` |
| RLS | Enabled |
| Auth | Anonymous (klien), Email/Password (admin - planned) |

---

## 🔑 API Keys

### Anon Key (Public)
- Digunakan oleh **shop** (read-only products)
- Digunakan oleh **aplikasi klien** (kaki5, dll) untuk sync profil via anonymous auth
- Aman di-expose ke browser
- Policy: `public_read_products` (hanya baca `visible=true`), `clients own select/insert/update` (RLS anon)

### Service Role Key (Private)
- Digunakan oleh **Control Center** (full CRUD products, clients)
- **JANGAN** di-commit ke GitHub
- Simpan di `.env.local` (lokal saja)
- Policy: `service_role_all_products`, `service_role_all_clients` (BYPASS RLS)
- ⚠️ **RISIKO**: Saat ini di-inject ke browser via `env-loader.js` → siapa pun dengan devtools dapat akses penuh DB. Lihat Security Hardening di bawah.

---

## 🗄️ Database Schema

### Tabel `products` (Katalog)

```sql
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_type TEXT NOT NULL,
  name TEXT NOT NULL,
  kode_produk TEXT,          -- NEW 2026-08-13: kode lisensi (KK5/KSR/RTL/dll), UNIQUE
  tagline TEXT,
  description TEXT,
  price_label TEXT,          -- source of truth harga (satu-satunya; clients.harga DI-DROP)
  features JSONB DEFAULT '[]',
  icon TEXT,
  color TEXT,
  order_index INTEGER DEFAULT 0,
  visible BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_products_visible ON products(visible);
CREATE INDEX idx_products_order ON products(order_index);
CREATE UNIQUE INDEX products_kode_produk_key ON products(kode_produk);
```

### Tabel `clients` (CRM — Sinkron Profil Klien)

```sql
-- 1 baris per outlet/perangkat (unit_id unik per device)
create table if not exists public.clients (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null, -- pemilik (anonymous user)
  unit_id       text not null unique,       -- contoh: K5-XXXX-XXXX (kunci natural, dedupe)
  app_type      text not null,              -- kaki5 | rosok | retail | ...
  device_code   text not null,              -- contoh: XXXX-XXXX
  install_id    text,
  nama_usaha   text,
  nama_pemilik  text,
  no_whatsapp   text,
  -- Wilayah Indonesia (id kanonik + nama, untuk agregasi analitik yang akurat)
  provinsi_id   text,
  provinsi      text,
  kabkota_id    text,
  kabkota       text,
  kecamatan_id  text,
  kecamatan     text,
  desa_id       text,        -- NEW 2026-08: support desa/kelurahan
  desa          text,
  alamat_detail text,
  first_seen    timestamptz default now(),
  last_seen     timestamptz default now(),
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- index untuk filter ringan
create index if not exists clients_app_type_idx  on public.clients (app_type);
create index if not exists clients_provinsi_idx on public.clients (provinsi_id);
create index if not exists clients_kabkota_idx  on public.clients (kabkota_id);
create index if not exists clients_last_seen_idx on public.clients (last_seen);

-- RLS
alter table public.clients enable row level security;

-- Tiap perangkat (anonymous user) hanya bisa lihat/insert/update baris miliknya.
create policy "clients own select" on public.clients
  for select using (auth.uid() = user_id);

create policy "clients own insert" on public.clients
  for insert with check (auth.uid() = user_id);

create policy "clients own update" on public.clients
  for update using (auth.uid() = user_id);

-- NOTE:
--  * Admin read/write SEMUA baris via service_role key (BYPASS RLS) — tidak
--    perlu policy khusus anon.
--  * Upsert dari klien pakai `ON CONFLICT (unit_id) DO UPDATE`; policy update
--    memeriksa baris lama milik anon yang sama. Jika perangkat di-reset dan
--    mendapat anonymous user baru, baris lama perlu di-merge admin.

-- updated_at otomatis
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists clients_set_updated on public.clients;
create trigger clients_set_updated
  before update on public.clients
  for each row execute function public.set_updated_at();
```

### RLS Policies (products)

```sql
-- Enable RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public read (shop)
CREATE POLICY "public_read_products" ON products
  FOR SELECT USING (visible = true);

-- Policy 2: Service role full access (admin CRUD)
CREATE POLICY "service_role_all_products" ON products
  FOR ALL USING (true);
```

---

## 🖼️ Bukti Pembayaran (Bucket `bukti`) & Signed URL

Buckets: `qris` **public** (QRIS merchant), `bukti` **private** (foto bukti transfer user).

- Foto bukti di-upload user via **smart button** "Kirim Bukti Bayar" (kaki5) — klik
  langsung buka file picker, preview + nama file muncul, tombol berubah jadi submit
  → satu aksi, tanpa dobel-step.
- `clients.bukti_url` menyimpan **path objek** (mis. `{unit_id}/{ts}.jpg`), BUKAN URL publik.
- Karena bucket `bukti` privat, admin TIDAK bisa langsung buka via URL biasa → butuh
  **signed URL** (15 menit). Di-generate server-side lewat handler `storageSign`
  (`api/rest.js` serverless & `server.js` local dev) memakai service_role;
  helper `js/api.js` → `supabaseStorageSign()`.
- Error `Bucket not found` / `Path bukti tidak valid` / `Gagal membuat link bukti`
  muncul saat bukti_url kosong atau berisi path non-objek — guard di `clients.js`.

### Kepemilikan path (1.13.0) — jangan dilepas

`storageSign` kini **tiga lapis**, bukan sekadar "path bentuknya benar":

| Lapis | Yang diperiksa | Error bila gagal |
|---|---|---|
| Bentuk path | `buktiObjectPath()` menormalkan URL legacy/relatif → object path | `invalid_storage_path` |
| Prefix unit | `buktiPathForUnit(path, unitId)` memastikan path memang milik unit yang diminta | `invalid_storage_path` |
| **Kepemilikan baris** | path harus **persis** sama dengan `clients.bukti_url` baris **non-`arsip`** untuk `unit_id` itu (lookup service-role ke `clients`) | `bukti_not_owned` |

Helper path hidup di file terpisah **`api/_receipt-path.js`** supaya server
serverless dan `server.js` dev memakai aturan yang sama (dulu hanya ada di satu
tempat → dev & prod bisa beda perilaku). Bucket dibatasi
`bucket === 'bukti'` (`invalid_storage_bucket`), masa berlaku `expiresIn: 900`.
Tanpa lapis ketiga, siapa pun yang bisa melewati gate admin bisa meminta signed URL
objek apa pun di bucket `bukti` — jadi **jangan** melonggarkan cek ini saat merapikan.

---

## 🕌 Tabel Read-Only untuk Tab CRM Masjid (1.13.0)

Tab **CRM → 🕌 Masjid** membaca dua tabel yang **hanya boleh GET/HEAD** lewat proxy
(`api/rest.js` menolak POST/PATCH/DELETE untuk keduanya → `403 forbidden_table`):

| Tabel | Dipakai untuk |
|---|---|
| `masjid_sites` | daftar situs masjid (panel "🕌 Situs Masjid") |
| `masjid_website` | status website publik masjid (panel yang sama) |

Penulisan data masjid tetap lewat aplikasi masjid / edge function-nya — Control
hanya membaca. Kalau butuh aksi tulis dari Control, tambahkan endpoint khusus,
jangan buka metode tulis pada tabel ini.

## 🔐 Daftar Izin Proxy (`ALLOWED_REST_TABLES` / `ALLOWED_FUNCTIONS` / `ALLOWED_RPCS`)

Satu-satunya pintu data Control adalah `api/rest.js`. Menambah tabel/fungsi baru
**wajib** diedit di daftar ini (kalau tidak → `403 forbidden_table` / `forbidden_function`).

| Daftar | Isi ringkas (2026-12-06) |
|---|---|
| Tabel | `clients`, `products`, `settings`, `site_content`, `outreach_contacts`, `agent_tasks`, `agent_outputs`, `social_posts`, `content_materials`, `global_identities`, `licenses`, `license_devices`, `app_memberships`, `license_codes`, `code_redemptions`, `referral_partners`, `referral_wallets`, `payout_requests`, `crm_whatsapp_messages`, `outreach_whatsapp_messages`, `crm_contacts`, **`masjid_sites`, `masjid_website`** (read-only) |
| Edge Functions | `activate-license`, **`account-register`** — dipakai tombol **🔐 Siapkan Login** (jalur backend SAMA dengan app klien mitra/kaki5, jadi identitas + auth user konsisten; dipanggil server-ke-server tanpa header Origin) |
| RPC | `license_claim_identity`, `license_activate_device`, `partner_approve`, `partner_issue_token`, `referral_resolve_pending` |

> ⚠️ `server.js` (dev) membungkus respons upstream non-2xx menjadi
> `{error:'upstream_error'}`, sedangkan `api/rest.js` produksi meneruskan body
> upstream apa adanya. Akibatnya cabang kode tingkat pesan (mis.
> `already_registered` dari `account-register`) tidak tampil di dev meski jalan di
> produksi — selisih ini **belum diperbaiki** (menunggu keputusan).

---

## 🔧 Client Implementation

### Control Center Files

| File | Purpose |
|------|---------|
| `js/env-loader.js` | Load env vars publik ke `window` (SUPABASE_URL, ANON_KEY) — **STATIS & di-commit** (bukan generated at build, tanpa buildCommand)
| `js/supabase-client.js` | Supabase REST client untuk shop (anon key) |
| `js/api.js` | Helper `supabaseFetch()` — semua operasi data lewat Vercel Serverless `/api/rest`; plus `supabaseStorageSign()` untuk **signed URL** bukti bayar (bucket `bukti` privat) |
| `api/rest.js` | **Vercel Serverless Proxy** — satu-satunya tempat service_role key (server-side); whitelist tabel/fungsi/RPC (lihat daftar izin di atas) + handler `storageSign` (signed URL bukti, cek kepemilikan path) |
| `api/_receipt-path.js` | Helper path bukti (`buktiObjectPath`, `buktiPathForUnit`) — dipakai bersama `api/rest.js` & `server.js` dev |
| `js/catalog.js` | CRUD products via `supabaseFetch()` (service key di server) + field `max_users` & blok saklar `gate` |
| `js/clients.js` | **CRM Klien** — baca/tulis `clients` via `supabaseFetch()`, generate lisensi, badge 👥 batas pengguna, bukti pembayaran (signed URL), tombol 🔐 Siapkan Login |
| `js/crm.js` | **CRM** — tab Kontak (`crm_contacts`), Klien, Mitra, Outreach, dan **Masjid** (read-only `masjid_sites`/`masjid_website`) |
| `js/codes.js` | Tab **Kode Diskon** katalog (`license_codes`, `code_redemptions`) |
| `js/license-core.js` | Pure logic HMAC-SHA256 + Base32 (portable ke client apps) |
| `js/settings.js` | **MASIH localStorage** — rencana migrasi ke Supabase |

> `js/license-ui.js` **sudah tidak ada** (dokumen lama menyebutnya); generator
> serial/verifikasi kini menyatu di alur katalog & `license-core.js`.

### Client App Files (kaki5, rosok, retail)

| File | Purpose |
|------|---------|
| `js/supabase-config.js` | Embed anon key + URL (public, aman) |
| `js/sync.js` | `ensureSynced()` — push profil ke `clients` via anonymous auth + RLS (onboarding + update profil) |
| `js/region.js` | API wilayah Indonesia (provinsi → kab/kota → kecamatan → desa) |
| `js/license.js` | Validasi serial lokal (replikasi verifySerial dari license-core) |

---

## 🔐 License System (HMAC-SHA256 + Base32)

**File utama:** `control/api/license.js` (Vercel Serverless — memegang salt & crypto)

> ⚠️ **Security (Fix C1):** Generate & verifikasi lisensi DIJALANKAN SERVER-SIDE.
> `control/js/license-core.js` adalah pure logic yang dipakai server (`api/license.js`).
> **HMAC salt TIDAK PERNAH dikirim ke browser** — salt produk resmi hanya ada di
> env server (`LICENSE_SALT_*` / `LICENSE_SALTS`) dengan fallback konstanta di
> `api/license.js`. Client cuma kirim aksi (`generate`/`verify`) + input polos lewat
> helper `licenseApi()` di `js/api.js`, dilindungi gate `ADMIN_API_KEY`.

### Produk & Salt (WAJIB SAMA antar app klien & server)
```javascript
// Konfigurasi salt SERVER-SIDE (control/api/license.js)
const DEFAULT_SALTS = {
  KK5: process.env.LICENSE_SALT_KAKI5 || 'KASIRSOLO-KAKI5-HMAC-V2',  // kaki5
  KSR: process.env.LICENSE_SALT_ROSOK || 'KASIRSOLO-ROSOK-HMAC-V2',  // rosok
  RTL: process.env.LICENSE_SALT_RETAIL || 'KASIRSOLO-RETAIL-HMAC-V2' // retail
};
```

### Format Serial
`PREFIX-XXXX-XXXX-YY-SIGGGG`
- `PREFIX` = produk (KK5, KSR, RTL)
- `XXXX-XXXX` = device code 8 char (dari install_id)
- `YY` = expiry code (01-99 = bulan, 99 = lifetime)
- `SIGGGG` = HMAC-SHA256(salt, deviceCode+expCode) → Base32 6 char

### Generate (Admin)
```javascript
const serial = await LicenseCore.generateSerial(prefix, salt, deviceCodeRaw, expCode);
// → "KK5-A1B2-C3D4-12-X7K9M2"
```

### Verify (Client App)
```javascript
const result = await LicenseCore.verifySerial(prefix, salt, serialRaw, deviceCodeRaw);
// { valid: true/false, expired: true/false, expCode: '12', deviceCode: 'A1B2C3D4' }
```

> **KRITIS**: Salt di admin HARUS sama persis dengan `PRODUCT_SALT` di client app.
> Jika beda → serial ditolak (valid: false).

---

## 🔄 Data Flow

### Admin → Supabase (Products & Clients)
```
Browser (admin)
  └─ fetch() → Vercel Serverless /api/rest (service_role key, server-side)
      └─ POST/PATCH/DELETE /rest/v1/products
      └─ GET/PATCH/DELETE /rest/v1/clients
          └─ Supabase Cloud (RLS bypassed by service_role)
```

### Shop → Supabase (Products)
```
Browser (shop)
  └─ Anon Key (public)
      └─ GET /rest/v1/products?visible=eq.true
          └─ Supabase Cloud (RLS: public_read_products)
```

### Client App → Supabase (Clients Sync)
```
Browser (kaki5, rosok, dll)
  └─ Anon Key (public, embedded)
      └─ sb.auth.signInAnonymously() → user_id
      └─ UPSERT /rest/v1/clients (onConflict: unit_id)
          └─ Supabase Cloud (RLS: auth.uid() = user_id)
              → Device hanya bisa ubah baris MILIKNYA
              → Data masuk dari: onboarding (user baru) + update profil (user lama)
```

---

## 📁 Environment Files

### `.env.local` (LOKAL SAJA — JANGAN COMMIT)
```bash
SUPABASE_URL=https://hhywrvedlwljawgxzpkq.supabase.co
SUPABASE_ANON_KEY=eyJhbG...4x50
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...aFIU
```

### `.gitignore`
```gitignore
.env*
.env
.env.local
!.env.example
```

### Vercel Environment Variables
```bash
SUPABASE_URL=https://hhywrvedlwljawgxzpkq.supabase.co
SUPABASE_ANON_KEY=eyJhbG...4x50
SUPABASE_SERVICE_ROLE_KEY=svc_...   # HANYA server-side, dibaca api/rest.js
ADMIN_API_KEY=xxx                    # gate proxy — WAJIB di-set (fail-closed: jika kosong → 503, bukan terbuka)
```

> **Phase A (FIXED):** service_role key TIDAK ada di client. `js/env-loader.js` adalah **statis & di-commit** (tanpa build step; `buildCommand` dihapus dari `vercel.json`) dan hanya memuat `SUPABASE_URL` + `SUPABASE_ANON_KEY` (publik). Service key + ADMIN_API_KEY hidup **hanya** di Vercel Serverless `/api/rest`. Preview & production memakai env-vars Vercel yang konsisten; tidak ada fail-closed saat build.
>
> **H1 (FIXED v1.3.2):** gate `/api/rest` & `/api/license` memakai helper `api/_gate.js` — **fail-closed + constant-time** (`timingSafeEqual`). Jika `ADMIN_API_KEY` tidak diset di env, kedua endpoint return `503 server_not_configured`, TIDAK pernah membiarkan request lewat. Login admin resmi tetap ditunda (lihat `../CONTEXT.md`); upgrade ke JWT admin = follow-up terpisah.

---

## 🔐 Supabase Access Token (Hermes Env)

**Access Token Supabase sudah disimpan di Hermes environment** (`C:\Users\Admin\AppData\Local\hermes\.env`):

```bash
SUPABASE_PROJECT_REF=hhywrvedlwljawgxzpkq
SUPABASE_ACCESS_TOKEN=sbp_xxx...  # Personal Access Token dengan scope admin
```

### Kegunaan
Agent/assistant (Hermes) **bisa eksekusi migration SQL langsung** via Supabase Management API tanpa manual ke dashboard:

```bash
# Contoh: Jalankan migration via Management API
curl -X POST "https://api.supabase.com/v1/projects/${SUPABASE_PROJECT_REF}/database/query" \
  -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"query": "CREATE TABLE ..."}'
```

### Workflow Migration (Otomatis)
1. **Agent baca file SQL** dari `supabase/migration-*.sql`
2. **Agent POST ke Management API** pakai `SUPABASE_ACCESS_TOKEN`
3. **Supabase eksekusi query** → return hasil
4. **Agent verifikasi** → update checklist/docs

> **Tidak perlu manual** buka Supabase Dashboard → SQL Editor → paste query. Agent handle end-to-end.

---

## 🚀 Seed Data (products)

11 produk default sudah di-insert ke Supabase:

| No | App Type | Name | Price | Order |
|----|----------|------|-------|-------|
| 1 | retail | Kasir Retail | Rp 250.000 | 0 (HOT) |
| 2 | rosok | Kasir Rosok | Rp 200.000 | 1 |
| 4 | kaki5 | Kasir Kaki5 | Rp 180.000 | 3 |
| 5 | konveksi | Manajemen Konveksi | Rp 350.000 | 4 |
| 6 | bengkel | Bengkel + Sparepart | Rp 400.000 | 5 |
| 7 | masjid | Manajemen Masjid | Rp 200.000 | 6 |
| 8 | tpa | Manajemen TPA/TPQ | Rp 200.000 | 7 |
| 9 | klinik | Klinik THT | Rp 500.000 | 8 |
| 10 | apotek | Apotek | Rp 450.000 | 9 |
| 11 | dapur | Dapur SPPG | Rp 300.000 | 10 |

---

## ⚠️ Security Hardening

### Status Phase A
**FIXED:** Sebelumnya Control Center meng-inject **service_role key** ke `window` via `js/env-loader.js` → siapa pun dengan DevTools bisa akses penuh DB. Sekarang service key **tidak pernah** masuk browser; semua operasi Supabase lewat Vercel Serverless Proxy `/api/rest` (service key server-side) + whitelist tabel + gate `ADMIN_API_KEY`.

### Follow-up (Phase B / setelah admin password beres)
1. **Supabase Auth (Email/Password) + RLS per role**
   - Enable Email/Password auth di Supabase
   - Admin login pakai kredensial sesungguhnya (bukan hardcoded `admin123`)
   - RLS policy: `auth.role() = 'authenticated'` untuk admin CRUD
   - Anon key tetap dipakai shop + client apps

2. **Vercel Serverless Proxy (Edge Function)**
   - Buat `/api/supabase/*` proxy di Vercel
   - Service role key hanya di server-side env Vercel (tidak ke browser)
   - Admin JS panggil `/api/supabase/products` → proxy forward ke Supabase dgn service_role

### Solusi Jangka Panjang
- **Row Level Security berbasis organizasi** (multi-tenant)
- **Audit log** untuk operasi sensitif (hapus klien, generate lisensi massal)
- **Rate limiting** di Supabase (pg_cron + functions) atau Vercel Edge

---

## 📝 Migration Checklist

- [x] Setup Supabase project
- [x] Create table `products`
- [x] Setup RLS policies `products`
- [x] Seed 11 produk default
- [x] Update admin `catalog.js` untuk CRUD
- [x] Update shop fetch dari Supabase
- [x] Create `.env.local` untuk local dev
- [x] Update `.gitignore`
- [x] Create table `clients` (CRM) + RLS anonymous auth
- [x] Update admin `clients.js` (CRM + generate lisensi)
- [x] Update kaki5 `sync.js` (anonymous auth + upsert unit_id)
- [x] Embed anon key di kaki5 `supabase-config.js`
- [x] Fix API wilayah Indonesia → raw GitHub (support sampai desa)
- [x] **Drop `clients.harga`** (2026-08-13) — harga di-resolve dari `products.price_label` (`migration-drop-clients-harga.sql`)
- [x] **Add `products.kode_produk`** (2026-08-13) + backfill + unique index (`migration-add-kode-produk-to-products.sql`)
- [x] **Signed URL bukti** (`storageSign`, bucket `bukti` privat) — admin bisa lihat foto bukti
- [x] **Bukti hanya untuk pemiliknya** (1.13.0) — cek `bukti_url` baris `clients` non-`arsip` per `unit_id` (`bukti_not_owned`); helper dipisah ke `api/_receipt-path.js`
- [x] **Batas pengguna di Katalog** (1.13.0) — `products.max_users` (kosong = tanpa batas), badge 👥, konfirmasi saat menurunkan angka
- [x] **Saklar kunci/sembunyikan fitur** (1.13.0) — kolom jsonb `products.gate`, dua saklar per fitur, dibaca klien via `app_feature_gate`
- [x] **Tab CRM Masjid read-only** (1.13.0) — `masjid_sites` & `masjid_website` hanya GET/HEAD lewat proxy
- [x] **`account-register` diizinkan dari Control** (1.13.0) — backend sama dengan app klien untuk tombol 🔐 Siapkan Login
- [ ] **Parity dev vs produksi untuk pesan error upstream** — `server.js` membungkus non-2xx jadi `{error:'upstream_error'}`
- [ ] **Migrate `settings` ke Supabase** (rencana)
- [ ] **Migrate `stats` ke Supabase** (rencana)
- [ ] **Security Hardening: Auth + RLS / Serverless Proxy** (prioritas tinggi)
- [ ] **License validation endpoint di Supabase Edge Function** (untuk verifikasi online)

> **Catatan**: Migration sekarang bisa dijalankan otomatis oleh Agent via Supabase Management API menggunakan `SUPABASE_ACCESS_TOKEN` di Hermes env. Tidak perlu manual ke dashboard.

---

## 🔗 Referensi File

| File | Deskripsi |
|------|-----------|
| `supabase/migration-clients.sql` | SQL create table `clients` + RLS + trigger |
| `supabase/migration-device-claim.sql` | RPC `device_known` (SECURITY DEFINER) — onboarding once-per-device lintas browser + transfer ownership anon |
| `supabase/migration-device-assign.sql` | RPC `device_assign` (SECURITY DEFINER) — Opsi 3: reassign `unit_id` saat serial dipakai di perangkat baru (profil cocok) / tolak bila tidak cocok |
| `control/js/license-core.js` | Pure logic HMAC-SHA256 + Base32 (generate/verify) |
| `control/js/clients.js` | CRM module + generate serial di sheet |
| `kaki5/js/sync.js` | `ensureSynced()` — push profil ke clients (onboarding + update profil) |
| `kaki5/js/supabase-config.js` | Anon key embed (public) |
| `kaki5/js/region.js` | API wilayah Indonesia (4-level: prov→kab→kec→desa) |
| `kaki5/js/pwa.js` | PWA install detection |

---

*Supabase Integration — KASIRSOLO (Updated 2026-08-07)*
