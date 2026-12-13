# 📊 Control Center Kasir Solo

Dashboard internal untuk mengelola seluruh ekosistem KASIRSOLO — CRM (klien/mitra/outreach), katalog & lisensi, konten web, Grow Up (sosmed), dan Agent AI.

> **Nav final (2026-11-11):** Dashboard · Katalog · Konten Website · Grow Up · CRM ·
> Agent AI · Pengaturan. Screen **Leads** & **Lisensi** terpisah sudah tidak ada
> (`leads.js`/`license-ui.js` dihapus; fungsinya pindah ke modul di bawah).

[![License](https://img.shields.io/badge/license-Proprietary-red.svg)](LICENSE)
[![Architecture](https://img.shields.io/badge/architecture-Modular%20ESM-blue.svg)](docs/02-architecture.md)
[![Design System](https://img.shields.io/badge/design-DESIGN.md-orange.svg)](DESIGN.md)

---

## 🚀 Quick Start

```bash
# 1. Clone repository
cd /c/Users/Admin/Documents/kasol

# 2. Start local server — PORT RESMI app ini = 8082 (lihat Port Registry: kasol/CONTEXT.md)
#    API routes (/api/rest, /api/license) butuh runtime Vercel. JALANKAN DARI ROOT REPO:
cd /c/Users/Admin/Documents/kasol
node control/server.js 8082

#    (Catatan: server lokal memakai API same-origin dan bind loopback secara default.
#     Env dibaca dari .env di root repo.)

# 3. Open browser
http://127.0.0.1:8082

# 4. Login
Password: admin123
```

**Requirements:**
- Browser modern (Chrome, Firefox, Safari, Edge) dengan ES Modules support
- Node.js 18+ & Vercel CLI (`npm i -g vercel`), sudah login via `vercel login`
- `.env` di root repo berisi `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, dan `ADMIN_API_KEY` (dev) — jangan di-commit
- **Opsional (static-only, tanpa API):** `python -m http.server 8082` — cukup
  untuk preview UI, tapi semua panggilan `/api/*` akan 501

---

## 📐 Arsitektur

**Modular Vanilla ESM SPA** — Zero build, runs in browser

```
control/
├── index.html              # Entry point (7 screen section)
├── style.css               # Design system
├── DESIGN.md              # Formal design tokens spec
├── js/
│   ├── app.js              # Entry: boot + routing
│   ├── app-state.js        # State management
│   ├── navigation.js       # Screen switching (7 screen)
│   ├── auth.js             # Auth gate
│   ├── storage.js          # Storage abstraction (localStorage → Supabase ready)
│   ├── api.js + env-loader.js  # Proxy /api/rest + env dari Vercel
│   ├── dashboard.js        # Dashboard + analytics (stageMeta/renderAnalytics)
│   ├── catalog.js          # Katalog: produk, serial, kode diskon
│   ├── content.js          # Konten Website (landing)
│   ├── growup.js + growup-connector.js + sosmed.js + kalender.js  # Grow Up
│   ├── crm.js + clients.js + partners.js + outreach.js + crm-whatsapp.js + codes.js  # CRM
│   ├── agents.js + agent-draft.js + agent-draft-ui.js  # Agent AI
│   ├── license-core.js     # Pure HMAC (reusable)
│   ├── icons.js + emoji-picker.js + overlay-a11y.js + toast.js + utils.js  # util
│   └── settings.js         # Pengaturan (forms + backup)
└── docs/                   # Documentation (13 files: 00–12)
```

**3-Layer Architecture:**
- **Entry Layer:** `app.js` — boot, routing, screen switching
- **State/Data Layer:** `app-state.js`, `storage.js` — state management + storage abstraction
- **Core/UI/Utils Layer:** modules + license-core + utilities

---

## 🎨 Design System

**Theme:** Warm orange accent (#E65100) + professional gray hierarchy

| Aspect | Detail |
|--------|--------|
| **Colors** | 9 tokens: primary/secondary/tertiary/accent/neutral/ink + semantic |
| **Typography** | 7 scales: h1/h2, body-lg/md/sm, caption, mono |
| **Spacing** | 7-step scale: xs-xxxl (4px-32px) |
| **Rounded** | 4 radius: sm (12px), md (16px), lg (20px), full (9999px) |
| **Responsive** | 4 tiers: HP (<768) / Tablet (768-1023) / Desktop (≥1024) / Large (≥1440) |

**Formal spec:** [`DESIGN.md`](DESIGN.md) — Google DESIGN.md format dengan machine-readable tokens

---

## 📦 7 Modul Utama (nav per 2026-11-11)

### 1. 📊 Dashboard
- **KPI cards + grafik** leads/konversi/analytics (detail: `js/dashboard.js`,
  analytics memakai `stageMeta`/`renderAnalytics` dari `clients.js`)

### 2. 📦 Katalog
- **Card grid responsif:** produk/registry, serial & kode diskon (`license_codes`)
- **Sheet form:** edit/tambah produk
- **Batas pengguna per akun** (`products.max_users`; kosong = tanpa batas) & **saklar 🔒 kunci / 🙈 sembunyikan fitur** (`products.gate`) — diatur di halaman detail, dibaca app klien lewat RPC `app_feature_gate`

### 3. 🌐 Konten Website
- Kelola konten landing page (`content.js`)

### 4. 📈 Grow Up
- Modul sosmed + kalender konten + konektor (**merge 2026-10-28**, lihat
  `../docs/CRM-CONTROL-MERGE-PLAN.md` untuk konteks pemisahan menu)

### 5. 👥 CRM
- **5 tab:** Kontak (view terpadu `crm_contacts`) · Klien · Mitra · Outreach · **Masjid** (situs & lisensi masjid — baca-saja)
- Merge 2026-10-28 (Opsi B + tab Outreach ke-4) — rencana & status eksekusi:
  [`../docs/CRM-CONTROL-MERGE-PLAN.md`](../docs/CRM-CONTROL-MERGE-PLAN.md)

### 6. 🤖 Agent AI
- Agent draft + UI (`agents.js`, `agent-draft*.js`) — lihat `docs/12-agent-ai.md`

### 7. ⚙️ Pengaturan
- **Info usaha / shop config / Backup-Restore:** Export-import JSON

> **Catatan:** screen **Leads** (tabel 5 kolom) dan **Lisensi** terpisah sudah
> tidak ada — lihat nav di atas.

---

## 🗄️ Data & Storage

### Tahap Awal (localStorage)

| Key | Fungsi | Penulis | Pembaca |
|-----|--------|---------|---------|
| `kasirsolo:catalog` | Katalog aplikasi | Control Center | Shop |
| `kasirsolo:settings` | Pengaturan shop | Control Center | Shop |
| `kasirsolo:leads` | Data leads | Shop form | Control Center |
| `kasirsolo:stats` | Analytics | Shop | Control Center |
| `kasirsolo_license_products_v3` | Product registry | Admin | Admin |

### Tahap Lanjut (Supabase) — Roadmap

Migrasi ke cloud dengan RLS (Row Level Security):
- `users` — Multi-user (owner & tim)
- `businesses` — Data bisnis klien
- `licenses` — Generate + **validasi server** (status active/expired/revoked)
- `leads`, `products`, `settings`, `stats`

**Keuntungan storage abstraction:** Hanya `storage.js` yang perlu diubah, semua module lain tetap.

---

## 🚢 Deploy (Alur 2-MIRROR — detail di [`../DEPLOYMENT.md`](../DEPLOYMENT.md))

> ⚠️ **Alur lama "push branch `kasol-beta` / `kasol` langsung" sudah tidak dipakai**
> (sejak refactor 2026-08-29). Folder kerja **tidak boleh push langsung ke GitHub**.

```powershell
# 1. Edit di folder produksi (WORKING TREE)
#    C:\Users\Admin\Documents\kasol\control\
# 2. Tes lokal
node control/server.js 8082        # http://localhost:8082
# 3. Rilis BETA (dari root repo folder kerja)
.\push-beta.ps1                     # → mirror kasol-beta → GitHub BETA → ctrlbeta.vercel.app
# 4. Tes di URL beta; stabil → rilis LIVE (dari mirror beta)
.\push-live.ps1                     # → mirror kasol → GitHub LIVE → ctrl.kasirsolo.com
```

**Vercel Project Settings:**
- **Project:** `control` (repo `mcfuryamen/kasol` LIVE / `mcfuryamen/kasol-beta` BETA)
- **Root Directory:** `control/`
- **Build Command:** `node scripts/build-env-loader.mjs` (menulis `js/env-loader.js` dari env Vercel — key Supabase tidak pernah di-commit)
- **Output Directory:** `.`
- **Domain LIVE:** `ctrl.kasirsolo.com` (alias lama `admin-kasol.vercel.app`)
- **Domain BETA:** `ctrlbeta.vercel.app`
- **Env:** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_API_KEY` (tipe: sensitive)

**Catatan:** Env vars tipe "sensitive" tidak bisa dibaca via Management API (hanya envelope). Untuk patch value, gunakan PATCH `/v13/projects/{id}/env` dengan field `value` + `target` saja (jangan kirim `type`).

---

## 🔐 Keamanan

| Aspek | Saat Ini | Rencana |
|-------|----------|---------|
| **Auth** | ⏸️ Password hardcoded `admin123` — **DI-SKIP sementara** (keputusan 2026-08-10). Agent jangan ubah sampai pemilik beresin (auth Supabase + RLS). JWT secret sudah di env hermes. |
| **Data** | Supabase via proxy `/api/rest` + service-role (Fase 2 selesai); localStorage hanya untuk cache/backup lokal | Lanjutan RLS per-role |
| **Multi-user** | Single user | RLS policies (owner write, team read) |
| **Lisensi** | HMAC-SHA256 + device-bound; **binding perangkat kini server-side via akun** (`app_my_license`, F1 2026-11-11) | Revoke terpusat + step-up PIN |

⚠️ **Production:** Ganti password di `js/auth.js` sebelum deploy.

---

## 📚 Dokumentasi Lengkap

| File | Isi |
|------|-----|
| [`docs/00-ekosistem.md`](docs/00-ekosistem.md) | Peta ekosistem KASIRSOLO (Control Center, shop, apps, Supabase) |
| [`docs/01-overview.md`](docs/01-overview.md) | Ringkasan proyek + struktur aplikasi |
| [`docs/02-architecture.md`](docs/02-architecture.md) | Arsitektur 3-layer + data flow + module dependencies |
| [`docs/03-data-schema.md`](docs/03-data-schema.md) | Schema localStorage + rencana Supabase |
| [`docs/04-license-system.md`](docs/04-license-system.md) | Algoritma HMAC-SHA256 + reference code + validasi flow |
| [`docs/05-design-system.md`](docs/05-design-system.md) | Color palette + typography + components + responsive |
| [`docs/06-product-features.md`](docs/06-product-features.md) | Spec detail modul (Dashboard/Katalog/Lisensi/Settings) |
| [`docs/07-setup-deploy.md`](docs/07-setup-deploy.md) | Setup lokal + deploy Vercel + migrasi Supabase |
| [`docs/08-supabase-integration.md`](docs/08-supabase-integration.md) | Integrasi Supabase Control |
| [`docs/09-auto-license-qris.md`](docs/09-auto-license-qris.md) | Lisensi otomatis via QRIS |
| [`docs/10-license-purchase-automation.md`](docs/10-license-purchase-automation.md) | Otomasi pembelian lisensi |
| [`docs/11-auto-license-implementation.md`](docs/11-auto-license-implementation.md) | Implementasi lisensi otomatis |
| [`docs/12-agent-ai.md`](docs/12-agent-ai.md) | Modul Agent AI |

---

## 🛠️ Development

### Menambah Screen Baru

1. **HTML:** Tambah sidebar link + screen section di `index.html`
2. **JS Module:** Buat file baru di `js/new-screen.js` dengan `render` function
3. **Import:** Tambah ke `app.js` dan wire ke `showScreen`
4. **CSS:** Tambah styling di `style.css` (ikuti design system)

### Mengubah Password

Edit `js/auth.js`:
```javascript
export const ADMIN_PASSWORD = 'admin123';  // ← GANTI
```

### Testing Checklist

- [ ] Login dengan password
- [ ] Dashboard: KPI cards + grafik
- [ ] Katalog: card grid, tambah/edit/hapus, kode diskon
- [ ] Konten Website: edit konten landing
- [ ] Grow Up: sosmed + kalender konten
- [ ] CRM: tab Kontak/Klien/Mitra/Outreach/Masjid + deep-link `#crm?tab=…`
- [ ] Agent AI: agent draft
- [ ] Pengaturan: forms, backup/restore
- [ ] Responsive: HP/Tablet/Desktop/Large
- [ ] No console errors

---

## 🗺️ Roadmap

### ✅ Fase 1 — Modular Refactor (Selesai)
- 3-layer architecture (Entry/State/Data/Core/UI/Utils)
- Storage abstraction (localStorage → Supabase ready)
- Kaki5 design system adoption
- 4-tier responsive layout
- DESIGN.md formal spec

### ✅ Fase 2 — Cloud Integration (Selesai)
- ✅ Supabase project setup (kasol, region ap-southeast-1)
- ✅ Schema: `products`, `clients` (pipeline konsolidasi v1.4.0)
- ✅ `storage.js` → Supabase REST via `/api/rest` (proxy + gate)
- ✅ RLS policies (service_role untuk admin, anon untuk klien)
- ✅ License server-side validation (`/api/license` + HMAC)
- ✅ Katalog `products` — kode_produk, tx_quota, salt
- ✅ Klien `clients` — pipeline CRM, kuota transaksi, adjust admin
- ✅ Outreach `outreach_contacts` (2026-09-18) — kampanye reaktivasi klien lama:
  impor CSV (dedupe per nomor, prefix 628 saja), status alur
  belum→terkirim→bales→minat→beli (+mati/optout), catatan, KPI strip,
  ekspor CSV. RLS tanpa policy publik (service role saja); whitelist tabel
  di `server.js` + `api/rest.js`.

### 📋 Fase 3 — Dashboard Hub (Planned)
- [ ] Client-facing dashboard (`hub.kasirsolo.com`)
- [ ] Per-unit + global aggregate stats
- [ ] Real-time sync (offline-first apps → cloud)
- [ ] 3-layer global schema compliance

**Rujukan lengkap:** [`../CLOUD-ROADMAP.md`](../CLOUD-ROADMAP.md)

---

## 🤝 Contributing

**Folder produksi:** `C:\Users\Admin\Documents\kasol\` (monorepo — app di `control\`)  
**Mirror rilis:** `C:\Users\Admin\Documents\GitHub\kasol-beta` (BETA) & `GitHub\kasol` (LIVE) —
**bukan** untuk edit manual; diisi otomatis oleh script rilis.

**Workflow:**
1. Edit di folder kerja produksi (`kasol\control\`)
2. Test di `http://localhost:8082` (`node control/server.js 8082`)
3. Rilis via `.\push-beta.ps1` lalu `.\push-live.ps1` (lihat `../DEPLOYMENT.md`)
4. **Jangan push langsung ke GitHub dari folder kerja** (aturan monorepo)

**Commit conventions:**
- `admin: <subject>` — general changes
- `control/docs: <subject>` — documentation only
- `control/js: <subject>` — JavaScript modules
- `control/css: <subject>` — styling

---

## 📄 License

Proprietary — PT Mesin Kasir Solo

---

## 🔗 Links

- **Live (Production):** https://ctrl.kasirsolo.com (alias lama: admin-kasol.vercel.app)
- **Live (Beta):** https://ctrlbeta.vercel.app
- **Shop:** `../shop/`
- **Aplikasi Klien:** `../kaki5/`
- **Design System:** [`DESIGN.md`](DESIGN.md)
- **Cloud Roadmap:** [`../CLOUD-ROADMAP.md`](../CLOUD-ROADMAP.md)

---

**Built with ❤️ by PT Mesin Kasir Solo**  
Control Center Kasir Solo — KASIRSOLO Ecosystem
