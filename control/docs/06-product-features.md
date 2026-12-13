# Control Center — Fitur Lengkap

Penjelasan detail setiap modul di Control Center (modular ESM + kaki5 design system).

> ⚠️ **Dokumen ini menggambarkan modul sejak era localStorage** (Leads/Lisensi masih
> layar terpisah). Layar **terkini** = 7 screen: Dashboard · Katalog · Konten Website ·
> Grow Up · CRM · Agent AI · Pengaturan — lihat [`../README.md`](../README.md) §"7 Modul
> Utama". Bagian di bawah tetap dipakai sebagai rincian per-modul; perubahan 1.13.0
> (batas pengguna, saklar fitur, tab CRM Masjid, bukti pembayaran) ada di §2b, §3b, §6.

---

## 1. Dashboard (Overview)

Menampilkan ringkasan statistik bisnis dengan 6 KPI gradient cards.

### Stat Cards (KPI) — 6 Metrics

| Card | Icon | Metrik | Sumber | Warna Gradient |
|------|------|--------|--------|----------------|
| Total Pipeline | 👥 | `clients.length` | Klien | Brand (orange→red) |
| Deal | 🤝 | status = "Deal" | Leads | Green |
| Aplikasi Aktif | 📦 | `catalog.length` / 8 max | Catalog | Teal |
| Potensial Revenue | 💰 | Σ (harga × klien per app) | Catalog + Klien | Purple |
| Lead Baru | 🆕 | status = "Baru" | Leads | Blue |
| Konversi | 📈 | Deal / Total × 100% | Leads | Red |

**Struktur KPI Card:**
```html
<div class="summary-card brand">
  <div class="kpi-head">
    <span class="icon">👥</span>
    <span class="label">TOTAL LEADS</span>
  </div>
  <div class="value">1,234</div>
</div>
```
- Emoji di kiri label (`.kpi-head` flex row, gap 8px)
- Icon 14px, Label 11px uppercase, Value 22px weight 900

### Bar Charts

**Klien per Aplikasi**
- Mengelompokkan klien berdasarkan kolom `app_type`
- Horizontal bar chart dengan lebar proporsional
- Label dipotong max 22 karakter + ellipsis

**Klien per Status (Pipeline)**
- Mengelompokkan klien berdasarkan kolom `status` (baru/dihubungi/tertarik/menunggu_verifikasi/aktif/batal)
- Horizontal bar chart dengan lebar proporsional

### Empty States

Semua section (KPI, charts, recent activity) pakai `hidden` attribute + semantic classes:
```html
<div id="dashboardEmpty" class="empty-state" hidden>
  <div class="empty-icon">📭</div>
  <div class="empty-title">Belum ada data</div>
  <div class="empty-desc">Data akan muncul otomatis...</div>
</div>
```

### Refresh Data

Tombol **🔄 Refresh Data** di footer sidebar memuat ulang semua data dari storage.

---

## 2. Klien / Pipeline Management

Modul CRM untuk mengelola seluruh pipeline klien (satu tabel `clients`) — dari lead yang
masuk (source `app-kaki5` dll) hingga `aktif`/`batal`, dengan 2 mode tampilan: **List**
(kartu + filter + dropdown status) dan **Kanban** (6 kolom pipeline, drag-drop status).

### Toolbar

| Elemen | Fungsi |
|--------|--------|
| Search input | Filter real-time berdasarkan nama, WA, atau wilayah |
| Status filter | Dropdown pipeline: Semua / Baru / Dihubungi / Tertarik / Menunggu Verifikasi / Aktif / Batal |

### Tabel / Kartu Klien

| Kolom | Isi | Aksi |
|-------|-----|------|
| Warung / Pemilik | `nama_usaha`, `nama_pemilik` | — |
| WhatsApp | `no_whatsapp` | Klik buka `wa.me` link |
| Aplikasi | `app_type` | — |
| Wilayah | `kabkota`, `provinsi` | — |
| Status | Dropdown select | Ubah status (List) / drag-drop (Kanban) → auto-save |

**Empty State:**
```html
<div id="clientsEmpty" class="empty-state" hidden>
  <div class="empty-icon">📭</div>
  <div class="empty-title">Belum ada klien</div>
  <div class="empty-desc">Klien akan otomatis muncul saat ada yang mengisi profil di aplikasi klien (shop / app kaki5).</div>
</div>
```

### Export CSV

Tombol **⬇️ Export CSV** menghasilkan file `clients-kasirsolo.csv`:
```csv
Nama,Alamat,WhatsApp,Aplikasi,Status,Tanggal Daftar
"Toko Maju Jaya","Jl. Contoh No.1","081234567890","Kasir Retail - Rp250.000","Baru","01 Agu 2026 10:30"
```

### HP Responsive (<768px)

- Stack: Nama + WhatsApp di `.lead-contact` (flex column)
- Dropdown status full-width
- Action buttons stacked vertically

### 2b. Bukti Pembayaran & 🔐 Siapkan Login Klien (1.13.0)

Di **tab CRM → Klien**, kartu detail akun punya dua bagian baru:

- **Riwayat bukti pembayaran** — daftar bukti transfer yang dikirim pelanggan
  saat beli lisensi. Gambar **tidak** dibuka lewat URL Storage mentah, melainkan
  lewat proxy bertanda tangan: `api/_receipt-path.js` menyusun path
  (`unitId/…`) dan `supabaseStorageSign(bucket, path, unitId)` membuat link
  berumur pendek → klien disajikan `/api/receipt?...`. Tujuannya: bucket tidak
  perlu dibuka publik, dan satu akun tidak bisa mengintip bukti akun lain.
- **🔐 Siapkan Login** — menyiapkan kredensial akun klien (jalur admin), dipakai
  saat pemilik toko minta bantuan masuk. Tombol ini **mengubah data akun nyata**;
  saat uji, jangan diklik tanpa alasan (cukup diverifikasi lewat kontrak RPC).

---

## 3. Katalog Management

Modul CRUD untuk aplikasi yang tampil di shop.

### Card Grid (Responsive)

| Breakpoint | Kolom |
|------------|-------|
| HP (<768) | 1 |
| Tablet (768-1023) | 2 |
| Desktop (≥1024) | 3 |
| Large (≥1440) | 4 |

### Card Structure

```html
<article class="catalog-card">
  <div class="catalog-card-cover" style="background: var(--orange-50);">📦</div>
  <div class="catalog-card-body">
    <h3 class="catalog-card-title">Nama Aplikasi</h3>
    <p class="catalog-card-meta">Deskripsi singkat...</p>
    <div class="catalog-card-meta">
      <span class="badge badge-hot">Hot</span>
      <span>Bisnis · Rp250.000</span>
    </div>
  </div>
  <div class="catalog-card-actions">
    <button class="btn btn-sm" onclick="openCatalogSheet(app)">Edit</button>
    <button class="btn btn-sm btn-danger" onclick="deleteCatalog(app.id)">Hapus</button>
  </div>
</article>
```

### Tambah Aplikasi Baru

Tombol **➕ Tambah Aplikasi** → buka Sheet Modal dengan form kosong (default values).

### Edit Aplikasi (Sheet Modal)

Klik **Edit** pada card → buka **Sheet Modal** (`.overlay` + `.sheet`) dengan form `.field-grid`:

**Form Fields (`.field-grid` 1 kolom HP, 2 kolom Tablet+):**

| Field | Input | Constraints | Grid Span |
|-------|-------|-------------|-----------|
| Ikon | Text (emoji) | Max 4 karakter | 1 |
| Nama | Text | Required | 1 |
| Deskripsi | Textarea (rows=3) | — | 2 (`.field-span-2`) |
| Kategori | Select | bisnis / institusi / kesehatan | 1 |
| Harga | Number | Min 0, step 10000 | 1 |
| Hot | Checkbox | — | 1 |

### Simpan & Hapus

| Aksi | Perilaku |
|------|----------|
| **Simpan** | Update object di array → `storage.set('catalog', ...)` → `setState` → toast "Aplikasi disimpan" |
| **Hapus** | Konfirmasi dialog → splice array → simpan → toast "Aplikasi dihapus" |

### Empty State

```html
<div id="catalogEmpty" class="empty-state" hidden>
  <div class="empty-icon">📭</div>
  <div class="empty-title">Belum ada aplikasi</div>
  <div class="empty-desc">Klik "Tambah Aplikasi" untuk memulai.</div>
</div>
```

### 3b. Batas Pengguna & Saklar Fitur (1.13.0)

Dua kontrol katalog yang **langsung dibaca aplikasi klien** (bukan cuma data
tampilan). Keduanya duduk di **halaman detail produk setelah kartu diklik** —
bukan di kartu daftar (aturan pemilik 2026-11-19).

**👥 Maksimal Pengguna per Akun** — field `products.max_users` (menggantikan
"📱 Maksimal Perangkat per Akun"):

| Nilai | Arti di klien |
|---|---|
| kosong | **tanpa batas** — akun berlisensi bebas menambah pegawai |
| 1–999 | akun berlisensi dibatasi sebanyak itu (pemilik + pegawai); akun tanpa lisensi tetap hanya pemilik |

- Daftar & kartu katalog menampilkan badge 👥 (`maks N pengguna` /
  `pengguna tanpa batas`); badge "x/y dev" dan "Multi perangkat (N)" dihapus.
- **Simpan angka ini dimintai konfirmasi** (menyebut jumlah lisensi terdaftar +
  akibat naik/turun); field dipulihkan bila dibatalkan.
- `max_devices` tidak dikirim lagi saat Simpan (kolom NOT NULL default 2 tetap
  ada di DB sebagai warisan).

**🔒 Kunci Fitur Aplikasi Ini** — blok `#catGateSec`, tersimpan di kolom jsonb
`products.gate` sebagai map per fitur, **dua saklar per fitur**:

| Saklar | ON | OFF |
|---|---|---|
| 🔒 **Kunci** | pengguna tanpa lisensi melihat gate (🔒) di app | fitur nyala terus, tanpa gate |
| 🙈 **Sembunyikan** | menu fitur tidak tampil sama sekali di app | menu tampil normal |

- Tersimpan **langsung saat saklar diklik** (tanpa tombol Simpan).
- Daftar fitur per aplikasi ada di `js/catalog.js` (`GATE_FEATURES`); saat ini
  baru `masjid` (`GATE_APP_TYPES`) yang punya daftar.
- Klien membacanya lewat RPC `app_feature_gate`.

---

## 4. Lisensi Management

Modul terintegrasi dari generator lisensi universal (HMAC-SHA256).

### 4a. Product Registry

Daftar produk dengan prefix & salt (grid responsif `.app-row` 3-tier).

**Grid Responsive:**
| Breakpoint | Kolom |
|------------|-------|
| HP (<768) | 1 (stacked) |
| Tablet (768-1023) | 3 (name+prefix, salt, actions) |
| Desktop (≥1024) | 4 (name, prefix, salt, actions) |

**Form Tambah Produk:**

| Field | Input | Constraints |
|-------|-------|-------------|
| Nama Produk | Text | Required |
| Prefix | Text (uppercase) | 3-5 huruf kapital, unik |
| Salt | Text | Minimal 10 karakter |

**Tombol:**
- **➕ Tambah Produk Baru** — membuka form inline
- **🎲 Acak** — generate salt otomatis: `KASIRSOLO-{PREFIX}-{24 random chars}`
- **💾 Simpan Produk** — validasi → push ke array → simpan
- **🗑️ Hapus** — konfirmasi → filter → simpan

### 4b. Generate Serial

Form untuk membuat serial baru (Sheet Modal).

| Field | Input | Contoh |
|-------|-------|--------|
| Pilih Produk | Dropdown | Rosok (KSR) |
| Device Code | Text (auto-format) | A1B2-C3D4 |
| Masa Berlaku | Dropdown | Seumur Hidup / 12 Bulan / 6 Bulan / 7 Hari / 3 Bulan / 1 Bulan |

**Auto-format:** Device code input otomatis dinormalisasi saat blur (uppercase, strip non-alphanum, pad 8 char, insert hyphen).

**Hasil Output:**
```
┌─────────────────────────────────┐
│   KSR-A1B2-C3D4-99-X7K9M2      │  ← monospace, selectable
│                                 │
│   Produk: Rosok (KASIRSOLO)     │
│   Device: A1B2-C3D4             │
│   Exp: Seumur Hidup             │
│                                 │
│   [📋 Salin Serial]             │
└─────────────────────────────────┘
```

### 4c. Verifikasi Serial

Form untuk memvalidasi serial (Sheet Modal).

| Field | Input |
|-------|-------|
| Pilih Produk | Dropdown |
| Nomor Serial | Text (auto-format dengan prefix) |
| Device Code | Text (opsional) |

**Hasil Verifikasi:**

| Status | Tampilan |
|--------|----------|
| ✅ Valid | `.verify-badge.success` + `.verify-detail` rows (Device Code, Expiry, Signature) |
| ❌ Invalid | `.verify-badge.error` + alasan penolakan |

**Alasan invalid:**
- Format serial tidak sesuai
- Signature HMAC tidak cocok
- Device code tidak match

### 4d. Reference Code

Generate blok kode JavaScript universal yang harus disalin ke aplikasi klien.

Tombol **📋 Salin Kode** menyalin ke clipboard.

Kode yang di-generate sesuai dengan produk yang dipilih di dropdown (prefix + salt dari registry).

### 4e. Backup & Restore

| Tombol | Fungsi |
|--------|--------|
| **⬇️ Export JSON** | Download file `kasirsolo-daftar-produk-lisensi-backup.json` |
| **⬆️ Import JSON** | Upload file → replace seluruh product registry |

---

## 5. Pengaturan

Form untuk mengontrol konten shop + backup/restore.

### Info Usaha (`.field-grid` 2 kolom Tablet+)

| Field | ID | Input |
|-------|-----|-------|
| Nama Usaha | `setBizName` | Text (required) |
| Tagline | `setBizTag` | Text |
| Alamat | `setBizAddr` | Textarea (span-2) |
| Telepon | `setBizPhone` | Tel |
| Email | `setBizEmail` | Email (required) |
| WhatsApp (untuk CTA) | `setBizWa` | Tel (required) |
| Instagram (opsional) | `setBizIg` | Text |

### Shop Config (`.field-grid` 2 kolom Tablet+)

| Field | ID | Input |
|-------|-----|-------|
| Hero Title | `setHeroTitle` | Text |
| Hero Description | `setHeroDesc` | Textarea (span-2) |
| CTA Button Text | `setHeroCta` | Text |

### Backup & Restore Data Admin (`.two-col-grid`)

| Tombol | Fungsi |
|--------|--------|
| **📥 Export Backup Admin** | Download JSON berisi: settings, catalog, clients pipeline, products, license |
| **📤 Import Backup Admin** | File input → restore semua section → refresh screen |

### Bantuan & Dukungan

Contact strip cards:
- 💬 WhatsApp: 0881-6566-935 (link wa.me)
- ✉️ Email: owner.kasirsolo@gmail.com (mailto)

### Lainnya

| Tombol | Fungsi |
|--------|--------|
| **🗑️ Hapus Semua Data Admin** | Konfirmasi ganda → `storage.clearAll()` → reset STATE → toast |

### Submit Handler

```javascript
// saveBizSettings()
const newSettings = {
  ...STATE.settings,
  bizName: $('#setBizName').value.trim(),
  bizTag: $('#setBizTag').value.trim(),
  // ...
};
await storage.set('settings', newSettings);
setState('settings', newSettings);
showToast('Info usaha disimpan', 2000, 'success');
```

---

## 6. CRM — 5 Tab & Tab Masjid (baca-saja)

Layar **CRM** (satu menu sejak merge 2026-10-28) punya 5 tab, deep-link lewat
`#crm?tab=…`:

| Tab | Isi |
|---|---|
| **Kontak** | View SQL terpadu `crm_contacts` (gabungan `clients` + `referral_partners`) |
| **Klien** | Akun/outlet aplikasi klien + bukti pembayaran + Siapkan Login (§2b) |
| **Mitra** | Mitra referral & pencairannya |
| **Outreach** | Antrian & riwayat pendekatan calon klien (`js/outreach.js`) |
| **🕌 Masjid** (1.13.0) | **Baca-saja** — dua panel: **Situs Masjid** (proxy daftar situs masjid) & **Lisensi Masjid** (jumlah + daftar lisensi). Tidak ada tombol tulis; refresh lewat **⟳ Muat ulang** |

> Tab Masjid sengaja read-only: sumber datanya tabel masjid di Supabase, dan
> penulisan tetap lewat aplikasi masjid/edge function-nya. Proxy read-only ada di
> `api/rest.js` (daftar tabel diizinkan) — lihat `08-supabase-integration.md`.

---

## 🔄 Sinkronisasi dengan Shop

| Modifikasi di Control Center | Efek di Shop |
|---------------------|-----------------|
| Tambah/ubah/hapus aplikasi di Katalog | Katalog di shop berubah (refresh halaman) |
| Ubah pengaturan kontak/alamat | Footer & CTA WhatsApp di shop berubah |
| Ubah statistik hero | Counter di hero berubah (refresh halaman) |
| Lead baru dari form trial | Muncul di tab Leads admin |

> **Catatan:** Perubahan katalog & pengaturan memerlukan refresh halaman shop untuk terlihat.

---

*Product Features — KASIRSOLO Control Center*