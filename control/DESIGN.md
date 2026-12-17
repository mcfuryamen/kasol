---
version: alpha
name: KASIRSOLO Admin
description: Professional admin dashboard with warm orange accent and clear hierarchy
colors:
  primary: "#E65100"
  secondary: "#555555"
  tertiary: "#2E7D32"
  accent: "#8E44AD"
  neutral: "#FFFAF5"
  ink: "#1A1A1A"
  success: "#2E7D32"
  warning: "#F97316"
  danger: "#C62828"
  info: "#1565C0"
typography:
  # SKALA COMPACT (audit 2026-09-18; konsolidasi penuh 2026-11-02) — 9 nilai via CSS var di style.css :root.
  # Font: Plus Jakarta Sans (heading/angka), Inter (body), Space Mono (serial).
  # Catatan: kontrol center sengaja compact (base 13.5px) — BUKAN era body-md 16.
  # ATURAN MUTLAK (audit tipografi 2026-11-02): 9 token ini adalah SATU-SATUNYA
  # sumber font-size teks. Dilarang menulis font-size px baru di style.css/JS —
  # pakai var(--fs-*). Pengecualian sah: ukuran ikon/glyph (nav-ic, fab, empty-ic,
  # sheet-x) dan input 16px anti-auto-zoom iOS. Ukuran lama di luar skala
  # (sheet-title 20px, login-title 22px, judul topbar/empty 16px) sudah DEPRECATED
  # dan dipetakan: 20/22px → fs-title, 16px judul → fs-stat2.
  fs-eyebrow:
    fontSize: "10px"
    fontWeight: 800
    usage: "Label UPPERCASE — KPI label, eyebrow hero, table th, tile label, badge mini"
  fs-sub:
    fontSize: "11.5px"
    fontWeight: 600-700
    usage: "Sub-baris list, meta/hint, badge, mono serial, statline"
  fs-ui:
    fontSize: "12px"
    fontWeight: 700
    usage: "Chip, segmen kontrol, btn-sm, field-label, avatar inisial"
  fs-body:
    fontSize: "13px"
    fontWeight: 500-700
    usage: "Body list (oc-name/ct-name/row-title), tombol, sel tabel, search/select, empty-desc"
  fs-base:
    fontSize: "13.5px"
    fontWeight: 400-500
    usage: "Body dasar (body), input desktop, brand-name"
  fs-stat2:
    fontSize: "16px"
    fontWeight: 800
    usage: "Angka sekunder (funnel kampanye)"
  fs-title:
    fontSize: "18px"
    fontWeight: 800
    usage: "Judul detail/sheet (cd-title h3, sheet-title, sheet-head h3, oc-sh-name)"
  fs-stat:
    fontSize: "19px"
    fontWeight: 800
    usage: "Angka KPI (k-val, db-tile-v)"
  fs-hero:
    fontSize: "32px"
    fontWeight: 800
    letterSpacing: "-0.02em"
    usage: "Hero dashboard (db-hero-big) — satu-satunya blok berani"

rounded:
  sm: 12px
  md: 16px
  lg: 20px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 24px
  xxxl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 12px 24px
  button-primary-hover:
    backgroundColor: "#BF360C"
    textColor: "#FFFFFF"
  button-secondary:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 12px 24px
  card:
    backgroundColor: "#FFFFFF"
    rounded: "{rounded.md}"
    padding: 16px
  kpi-card:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    padding: 16px
  input:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 12px 16px
---

## Overview

> **Catatan keadaan (2026-12-17):** token di file ini berasal dari era
> `style.css`. Frontend Control sekarang React di `design-src/` dan
> sumber styling yang berlaku adalah `design-src/theme.css` (CSS custom,
> satu font Plus Jakarta Sans, tema neon-cyan/neon-oranye/neon-ungu/
> neon-hijau/dark/light), ditambah aturan UI tetap di `AGENTS.md`. Bila
> ada pertentangan, `theme.css` dan `AGENTS.md` yang menang; file ini
> rujukan historis sampai tokennya ditulis ulang.

KASIRSOLO Admin adalah dashboard profesional untuk mengelola ekosistem aplikasi kasir. Design system ini menggabungkan kehangatan warna oranye sebagai identitas brand dengan hierarki visual yang jelas dan responsif di semua perangkat.

**Prinsip desain:**
- **Warm & Professional** — Orange accent memberikan kehangatan tanpa mengorbankan kredibilitas
- **Clear Hierarchy** — Typography scale dan spacing yang konsisten memandu mata user
- **Data-Dense** — Mengakomodasi 6 KPI cards, tables, dan charts tanpa terasa sesak
- **Mobile-First** — Layout responsif dengan breakpoint 768px, 1024px, 1440px

## Colors

- **Primary (#E65100):** Orange yang kuat untuk CTA dan elemen interaktif utama
- **Secondary (#555555):** Gray untuk teks sekunder dan elemen pendukung
- **Tertiary (#2E7D32):** Green untuk indikator sukses dan status positif
- **Accent (#8E44AD):** Purple untuk highlight data penting di KPI cards
- **Neutral (#FFFAF5):** Warm white background yang lembut di mata
- **Ink (#1A1A1A):** Hitam hangat untuk body text

**Semantic colors:**
- Success: Green (#2E7D32) — deals, active status
- Warning: Orange (#F97316) — pending actions
- Danger: Red (#C62828) — errors, cancelled status
- Info: Blue (#1565C0) — informational badges

## Typography

**Font stack:** Plus Jakarta Sans (heading/angka, weight 700-800) + Inter (body) + Space Mono (serial/kode). Dimuat via Google Fonts di `index.html`.

**Skala = 9 nilai via CSS variable** (lihat `style.css` `:root`). IKAT PERAN, bukan angka — jangan hardcode px baru:

| Token | Nilai | Peran |
|---|---|---|
| `--fs-eyebrow` | 10px | Label UPPERCASE (KPI label, eyebrow, table th, badge mini) |
| `--fs-sub` | 11.5px | Sub-baris list, meta/hint, badge, mono serial |
| `--fs-ui` | 12px | Chip, segmen kontrol, btn-sm, field-label |
| `--fs-body` | 13px | Body list, tombol, sel tabel, search/select |
| `--fs-base` | 13.5px | Body dasar, input desktop |
| `--fs-stat2` | 16px | Angka sekunder (funnel) |
| `--fs-title` | 18px | Judul detail/sheet |
| `--fs-stat` | 19px | Angka KPI |
| `--fs-hero` | 32px | Hero dashboard |

**Aturan mobile:** semua input/select/search WAJIB ≥16px di ≤640px (anti auto-zoom iOS) — sudah di-handle media query `style.css`; jangan tambah input baru di luar override itu.

**Larangan:** jangan pakai ukuran di luar skala (9px/14px/15px/20px/22px untuk teks sudah DIHAPUS dari audit 2026-09-18). Ikon glyph di tombol/avatar boleh ukuran bebas.

## Layout

**Grid system:**
- Mobile (<768px): 1 column, bottom nav fixed
- Tablet (768-1023px): 2-3 columns, bottom nav fixed
- Desktop (≥1024px): Sidebar 250px + main content, no bottom nav
- Large (≥1440px): Same as desktop, wider KPI grid (6 cols)

**Spacing scale:** 4px increment (xs=4, sm=8, md=12, lg=16, xl=20, xxl=24, xxxl=32)

## Components

### Button Primary
Orange background (#E65100), white text, 12px vertical padding. Hover darkens to #BF360C. Used for main actions: Simpan, Tambah Aplikasi, Generate Serial.

### Button Secondary
White background with subtle border, ink text. Used for Cancel, Batal, secondary actions.

### KPI Card
Gradient background (primary/green/purple/red), white text, 16px radius. Contains emoji icon (14px), uppercase label (caption typography), and large value (body-lg or custom 22px/900).

### Card
Standard white card, 16px padding, 16px radius, subtle shadow. Used for forms, tables, product registry.

### Input
White background, ink text, 12px radius, 12px vertical + 16px horizontal padding. 2px border on focus (orange).

## Do's and Don'ts

**Do:**
- Use orange sparingly — only for primary CTAs and active states
- Pair KPI gradient cards with white cards for visual balance
- Stack forms vertically on mobile, 2-column grid on tablet+
- Use emoji icons (👥📦💰) for quick visual recognition in KPI cards

**Don't:**
- Overuse gradients — limit to KPI cards only
- Mix rounded corners — stick to 12px (inputs/buttons) and 16px (cards)
- Place more than 6 KPI cards on one screen
- Use pure black (#000000) — always use warm ink (#1A1A1A)
