// SATU definisi template paket server (aturan arsitektur pemilik
// 2026-12-18) — template-nya cerminan website
// idebisnis-astro/src/lib/package.ts, ubah keduanya bersama.
// Helper katalog/gratis di bawah khusus server (sumber tunggal
// learning + ai-gateway + orders).
// Taksonomi baku TIGA paket: 1 Blueprint Saja (blueprint),
// 2 Blueprint + SOP (blueprint_template),
// 3 Blueprint + Aplikasi + SOP (blueprint_app_template).
// Kunci lama blueprint_app (aplikasi saja) HANYA untuk pesanan
// lama (entitlement pemilik lama tetap): tidak ditawarkan,
// tidak bisa checkout/klaim sebagai paket baru — permintaan
// blueprint_app dilebur ke paket 3 bila paket 3 ditawarkan
// (berharga untuk checkout, gratis untuk klaim) dan bundleApp
// terisi; selain itu ditolak, tidak diam-diam jadi paket lain.

export type PackageKey =
  | "blueprint"
  | "blueprint_template"
  | "blueprint_app_template"
  | "blueprint_app";

export interface PackageTemplate {
  key: PackageKey;
  label: string;
  desc: string;
}

export const PACKAGE_TEMPLATE: PackageTemplate[] = [
  {
    key: "blueprint",
    label: "Blueprint Saja",
    desc: "Materi bab, checklist, dan worksheet blueprint tersebut di web.",
  },
  {
    key: "blueprint_template",
    label: "Blueprint + SOP",
    desc: "Semua isi Blueprint Saja, ditambah perpustakaan dokumen Template SOP khusus blueprint tersebut, termasuk fitur menyesuaikan isi dokumen sebagai salinan versi sendiri yang tersimpan di akunmu — tanpa aplikasi.",
  },
  {
    key: "blueprint_app_template",
    label: "Blueprint + Aplikasi + SOP",
    desc: "Semua isi Blueprint Saja, ditambah aplikasi Kasol pendukungnya dan perpustakaan dokumen Template SOP khusus blueprint tersebut, termasuk fitur menyesuaikan isi dokumen sebagai salinan versi sendiri yang tersimpan di akunmu.",
  },
];

export const LEGACY_PACKAGE_TEMPLATE: PackageTemplate = {
  key: "blueprint_app",
  label: "Blueprint + Aplikasi",
  desc: "Semua isi Blueprint Saja, ditambah aplikasi Kasol yang sesuai dengan jenis usahanya untuk operasional usaha tersebut.",
};

/** Urutan tampil: tiga baku, warisan aplikasi-saja terakhir.
 *  Hanya untuk urutan/rank data lama; penawaran baru memakai
 *  STANDARD_PACKAGE_KEYS. */
export const PACKAGE_ORDER: PackageKey[] = [
  ...PACKAGE_TEMPLATE.map((p) => p.key),
  LEGACY_PACKAGE_TEMPLATE.key,
];

export const PACKAGE_KEYS: ReadonlySet<string> = new Set(PACKAGE_ORDER);

/** Tiga paket baku yang boleh ditawarkan/checkout/klaim baru. */
export const STANDARD_PACKAGE_KEYS: ReadonlySet<string> = new Set(
  PACKAGE_TEMPLATE.map((p) => p.key),
);

export const LEGACY_PACKAGE_KEY: PackageKey = LEGACY_PACKAGE_TEMPLATE.key;

export const isLegacyPackageKey = (k: string): boolean =>
  k === LEGACY_PACKAGE_KEY;

export const isStandardPackageKey = (k: string): boolean =>
  STANDARD_PACKAGE_KEYS.has(k);

/** Paket yang menyertakan aplikasi bundle (termasuk warisan). */
export const APP_PACKAGE_KEYS: ReadonlySet<string> = new Set([
  "blueprint_app_template",
  "blueprint_app",
]);

export const isTemplatePackage = (k: string): boolean =>
  k === "blueprint_template" || k === "blueprint_app_template";

/** Peringkat kelengkapan paket milik (owned package):
 * aplikasi+SOP > SOP > aplikasi warisan > saja. */
export const PACKAGE_RANK: Record<string, number> = {
  blueprint: 1,
  blueprint_app: 2,
  blueprint_template: 3,
  blueprint_app_template: 4,
};

export function canonicalPackageLabel(
  bundleApp: string | null | undefined,
  key: string,
): string {
  const app = bundleApp?.trim() ?? "";
  if (key === "blueprint_template") return "Blueprint + SOP";
  if (key === "blueprint_app_template")
    return app
      ? `Blueprint + Aplikasi ${app} + SOP`
      : "Blueprint + Aplikasi + SOP";
  if (key === "blueprint_app")
    return app ? `Blueprint + Aplikasi ${app}` : "Blueprint + Aplikasi";
  return "Blueprint Saja";
}

/* --- Kontrak katalog + gratis bersama (learning/ai-gateway/orders) ---
   Satu definisi supaya tiga Edge Function tidak saling menyimpang:
   katalog publik, bundleApp sah, dan paket gratis. */

export interface CatalogEntryLike {
  key?: unknown;
  slug?: unknown;
  status?: unknown;
  visible?: unknown;
  active?: unknown;
  isActive?: unknown;
  is_active?: unknown;
  published?: unknown;
  tayang?: unknown;
  bundleApp?: unknown;
  packages?: unknown;
}

/* Katalog publik = tayang/tampil + visible=true + aktif eksplisit
   (active/isActive/is_active=true, tidak ada yang false tegas) +
   published/tayang tidak false. Field kosong menggugurkan. */
export function catalogEntryIsPublic(
  entry: CatalogEntryLike | null | undefined,
): boolean {
  if (!entry) return false;
  const status = typeof entry.status === "string"
    ? entry.status.toLowerCase()
    : "";
  if (status !== "tampil" && status !== "tayang") return false;
  if (entry.visible !== true) return false;
  if (!(entry.active === true || entry.isActive === true ||
        entry.is_active === true)) return false;
  if (entry.active === false || entry.isActive === false) return false;
  if (entry.is_active === false) return false;
  if (entry.published === false || entry.tayang === false) return false;
  return true;
}

/* bundleApp = string bebas dari katalog Control (bukan allowlist
   nama di kode): aplikasi bundle baru cukup diisi di katalog.
   Kosong/bukan string/pola tidak sah = tanpa aplikasi (null). */
const BUNDLE_APP_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;

export function bundleAppOf(
  entry: CatalogEntryLike | null | undefined,
): string | null {
  const raw = typeof entry?.bundleApp === "string"
    ? entry.bundleApp.trim()
    : "";
  return BUNDLE_APP_RE.test(raw) ? raw : null;
}

export const packageRequiresBundle = (k: string): boolean =>
  APP_PACKAGE_KEYS.has(k);

function packageRecord(
  entry: CatalogEntryLike | null | undefined,
  packageKey: string,
): Record<string, unknown> | null {
  const packages = entry?.packages;
  if (!packages || typeof packages !== "object" || Array.isArray(packages)) {
    return null;
  }
  const pkg = (packages as Record<string, unknown>)[packageKey];
  return pkg && typeof pkg === "object" && !Array.isArray(pkg)
    ? pkg as Record<string, unknown>
    : null;
}

/** Harga paket katalog: null = kosong (null/undefined/""),
 *  undefined = tidak terbaca/tidak sah, selain itu angka. */
export function catalogPackagePrice(
  entry: CatalogEntryLike | null | undefined,
  packageKey: string,
): number | null | undefined {
  const pkg = packageRecord(entry, packageKey);
  if (!pkg) return undefined;
  const price = pkg.price;
  if (price === null || price === undefined || price === "") return null;
  if (typeof price === "number" && Number.isFinite(price)) return price;
  if (typeof price === "string" && price.trim()) {
    const parsed = Number(price.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/* Gratis per paket = katalog publik + paket baku (bukan warisan
   blueprint_app) + free===true eksplisit + harga kosong/0 persis
   + bundleApp terisi untuk paket beraplikasi
   (blueprint_app_template). Tanpa bundle, paket 3 gratis TIDAK
   ditawarkan dan TIDAK membuka materi/SOP/Mentor diam-diam —
   slotnya menunggu Control mengisi bundleApp. Harga kosong
   tanpa free=true = harga belum diatur, bukan gratis; harga
   negatif/tidak terbaca bukan gratis (fail-closed). */
export function isFreeCatalogPackage(
  entry: CatalogEntryLike | null | undefined,
  packageKey: string,
): boolean {
  if (!isStandardPackageKey(packageKey)) return false;
  if (!catalogEntryIsPublic(entry)) return false;
  if (packageRequiresBundle(packageKey) && !bundleAppOf(entry)) {
    return false;
  }
  const price = catalogPackagePrice(entry, packageKey);
  if (price !== null && price !== 0) return false;
  return packageRecord(entry, packageKey)?.free === true;
}

/** Paket baku gratis entri katalog, urutan template. */
export function freeStandardPackageKeys(
  entry: CatalogEntryLike | null | undefined,
): string[] {
  return PACKAGE_TEMPLATE.map((p) => p.key)
    .filter((k) => isFreeCatalogPackage(entry, k));
}
