/* Resolusi kunci paket yang boleh dikirim ke server orders.
   Server menolak paket +Aplikasi (blueprint_app /
   blueprint_app_template) bila bundleApp katalog kosong
   (not_available, tanpa penurunan diam-diam). Sebagian entri
   bundleApp kosong sebenarnya paket template: slot
   blueprint_template terisi, atau slot blueprint_app_template
   berlabel template tanpa "Aplikasi" (mis. "Blueprint +
   Template SOP") — paket itu dikirim sebagai
   blueprint_template. Paket yang benar-benar aplikasi tapi
   bundleApp kosong = tidak tersedia jujur, tidak ditawarkan
   dan tidak dikirim. Harga/label selalu dari slot sumber data
   katalog, tidak diubah di sini. */
export type PackageKey =
  | "blueprint"
  | "blueprint_app"
  | "blueprint_template"
  | "blueprint_app_template";

export interface PackageSlot {
  label: string;
  price: number | null;
  priceBefore?: number | null;
  free?: boolean;
}

export interface PackageEntry {
  bundleApp?: string | null;
  packages: Partial<Record<PackageKey, PackageSlot>>;
}

export interface ResolvedPackage {
  requested: PackageKey;
  /** Kunci yang dikirim ke server; null = tidak tersedia. */
  key: PackageKey | null;
  /** Slot katalog sumber harga/label; null = tidak tersedia. */
  sourceKey: PackageKey | null;
  available: boolean;
  reason: "ok" | "bundle_app_empty" | "not_offered";
}

/** SATU predikat gratis slot paket (K-04): saklar Gratis
 * eksplisit free=true DAN harga kosong/0. Harga kosong saja
 * = belum diatur, bukan gratis; free=true ber-harga juga
 * bukan gratis. Semua permukaan mengimpor ini — jangan
 * tulis ulang rumusnya. Cerminan server entitlement/orders. */
export const isFreeSlot = (
  slot: { free?: boolean; price?: number | null } | null | undefined,
): boolean => Boolean(slot && slot.free === true && !(slot.price ?? 0));

const offered = (slot: PackageSlot | undefined): boolean =>
  Boolean(slot && ((slot.price ?? 0) > 0 || isFreeSlot(slot)));

/** Label slot app_template yang sebenarnya template SOP. */
export const isTemplateOnlyLabel = (label: string | undefined): boolean =>
  Boolean(label && /template/i.test(label) && !/aplikasi/i.test(label));

export function resolvePackage(
  entry: PackageEntry | null | undefined,
  requested: PackageKey,
): ResolvedPackage {
  const unavailable = (
    reason: ResolvedPackage["reason"],
  ): ResolvedPackage => ({
    requested,
    key: null,
    sourceKey: null,
    available: false,
    reason,
  });
  if (!entry) return unavailable("not_offered");
  const bundleApp = entry.bundleApp?.trim() ?? "";
  const packages = entry.packages;

  if (requested === "blueprint") {
    return offered(packages.blueprint)
      ? { requested, key: "blueprint", sourceKey: "blueprint", available: true, reason: "ok" }
      : unavailable("not_offered");
  }

  if (requested === "blueprint_app") {
    if (!bundleApp) return unavailable("bundle_app_empty");
    /* Kunci lama blueprint_app hanya untuk pesanan lama
       (P1 gembok 2026-12-18): tidak pernah ditawarkan/
       dikirim untuk pesanan baru. Permintaan lama itu
       MELEBUR ke paket 3 (Blueprint + Aplikasi + SOP) bila
       paket 3 benar-benar ditawarkan — satu opsi, harga
       tampil+dibeli = harga paket 3, kunci kirim
       blueprint_app_template. Bila paket 3 tidak ada,
       aplikasi-saja tidak ditawarkan apa adanya. */
    if (offered(packages.blueprint_app_template)) {
      return {
        requested,
        key: "blueprint_app_template",
        sourceKey: "blueprint_app_template",
        available: true,
        reason: "ok",
      };
    }
    return unavailable("not_offered");
  }

  /* Paket template (diminta langsung atau lewat slot
     app_template): sumbernya slot blueprint_template bila
     ditawarkan, selain itu slot app_template berlabel template
     saja. Kunci kirim selalu blueprint_template. */
  const templateSource: PackageKey | null = offered(packages.blueprint_template)
    ? "blueprint_template"
    : offered(packages.blueprint_app_template) &&
        isTemplateOnlyLabel(packages.blueprint_app_template?.label)
      ? "blueprint_app_template"
      : null;

  if (requested === "blueprint_template") {
    return templateSource
      ? { requested, key: "blueprint_template", sourceKey: templateSource, available: true, reason: "ok" }
      : unavailable("not_offered");
  }

  /* blueprint_app_template */
  if (bundleApp) {
    return offered(packages.blueprint_app_template)
      ? {
          requested,
          key: "blueprint_app_template",
          sourceKey: "blueprint_app_template",
          available: true,
          reason: "ok",
        }
      : unavailable("not_offered");
  }
  /* Slot app_template yang ditawarkan berlabel Aplikasi =
     benar-benar paket aplikasi: bundleApp kosong berarti tidak
     tersedia, BUKAN diturunkan diam-diam ke paket template
     yang lebih murah. Resolusi ke blueprint_template hanya
     bila slot app_template sendiri berlabel template, atau
     slot itu tidak ditawarkan dan blueprint_template ada. */
  if (
    offered(packages.blueprint_app_template) &&
    !isTemplateOnlyLabel(packages.blueprint_app_template?.label)
  ) {
    return unavailable("bundle_app_empty");
  }
  if (templateSource) {
    return {
      requested,
      key: "blueprint_template",
      sourceKey: templateSource,
      available: true,
      reason: "ok",
    };
  }
  return unavailable("not_offered");
}

/** Paket pesanan yang membuka Template SOP. */
export const isTemplatePackage = (key: string): boolean =>
  key === "blueprint_template" || key === "blueprint_app_template";

/** Urutan taksonomi paket baku (koreksi pemilik
 * 2026-12-18): TIGA paket — 1 Blueprint Saja,
 * 2 Blueprint + SOP, 3 Blueprint + Aplikasi + SOP.
 * Kunci lama blueprint_app (aplikasi saja) bukan taksonomi
 * baku dan hanya hidup di pesanan lama: bila paket 3
 * ditawarkan permintaan lama melebur ke paket 3
 * (harga+kunci paket 3); selain itu tidak ditawarkan
 * untuk pesanan baru. Urutan ini tetap memuatnya di akhir
 * supaya baris hidden/live-refresh tidak mengarang opsi. */
export const PACKAGE_ORDER: PackageKey[] = [
  "blueprint",
  "blueprint_template",
  "blueprint_app_template",
  "blueprint_app",
];

/** Label taksonomi baku persis dari kunci paket. Nama
 * aplikasi ditambahkan hanya bila bundleApp katalog terisi
 * (lebih spesifik jujur, mis. "Blueprint + Aplikasi kaki5
 * + SOP"); label bebas data tidak dipakai untuk tampilan
 * supaya pengaturan Control yang tidak seragam tidak
 * membingungkan. Harga/free tetap dari slot data. */
export function canonicalPackageLabel(
  entry: PackageEntry | null | undefined,
  key: PackageKey,
): string {
  const app = entry?.bundleApp?.trim() ?? "";
  if (key === "blueprint_template") return "Blueprint + SOP";
  if (key === "blueprint_app_template")
    return app
      ? `Blueprint + Aplikasi ${app} + SOP`
      : "Blueprint + Aplikasi + SOP";
  if (key === "blueprint_app")
    return app ? `Blueprint + Aplikasi ${app}` : "Blueprint + Aplikasi";
  return "Blueprint Saja";
}

/**
 * Label tampil per kunci kirim yang benar-benar ditawarkan,
 * urutan taksonomi. Dedupe resolvePackage: bundleApp
 * kosong, slot app_template berlabel template menyatu ke
 * blueprint_template — satu opsi paket 2, paket 3/4 tidak
 * ditawarkan sebagai aplikasi. Label selalu taksonomi
 * seragam, jadi dua opsi identik tidak pernah tampil.
 */
export function packageOptionLabels(
  entry: PackageEntry | null | undefined,
): Map<PackageKey, string> {
  const labels = new Map<PackageKey, string>();
  if (!entry) return labels;
  for (const requested of PACKAGE_ORDER) {
    const r = resolvePackage(entry, requested);
    if (!r.available || !r.key || !r.sourceKey || labels.has(r.key))
      continue;
    labels.set(r.key, canonicalPackageLabel(entry, r.key));
  }
  return labels;
}

/** SATU definisi template paket (aturan arsitektur pemilik
 * 2026-12-18: kode berupa template digerakkan data, bukan
 * berdiri sendiri-sendiri). Kunci, urutan, label taksonomi,
 * dan deskripsi generik hanya didefinisikan di sini;
 * detail/katalog/checkout/dashboard/bandingkan/FAQ/legal
 * mengimpor dari modul ini. Cerminan server:
 * supabase/functions/_shared/package-template.ts — ubah
 * keduanya bersama. Harga/free/coret selalu dari slot data
 * katalog, bukan dari template ini. */
export interface PackageTemplate {
  key: PackageKey;
  /** Label taksonomi tanpa nama aplikasi. */
  label: string;
  /** Deskripsi generik FAQ/legal/kartu generik. */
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
/** Warisan data lama di luar taksonomi baku tiga paket. */
export const LEGACY_PACKAGE_TEMPLATE: PackageTemplate = {
  key: "blueprint_app",
  label: "Blueprint + Aplikasi",
  desc: "Semua isi Blueprint Saja, ditambah aplikasi Kasol yang sesuai dengan jenis usahanya untuk operasional usaha tersebut.",
};

/** Deskripsi opsi paket per blueprint dari template yang
 * sama (nama/jumlah bab/dokumen/nama aplikasi dari data). */
export function packageDescription(
  entry: PackageEntry | null | undefined,
  key: PackageKey,
  ctx: { name: string; chapterCount: number; docCount: number },
): string {
  const app = entry?.bundleApp?.trim() ?? "";
  if (key === "blueprint_app")
    return app
      ? `Semua isi Blueprint Saja, ditambah aplikasi ${app} untuk operasional usaha ini.`
      : "Semua isi Blueprint Saja, ditambah aplikasi untuk operasional usaha ini.";
  if (key === "blueprint_template")
    return `Isi Blueprint Saja + ${ctx.docCount} template SOP khas ${ctx.name}, bisa disesuaikan & diunduh PDF.`;
  if (key === "blueprint_app_template")
    return app
      ? `Isi Blueprint Saja + ${ctx.docCount} template SOP khas ${ctx.name} + aplikasi ${app}, bisa disesuaikan & diunduh PDF.`
      : `Isi Blueprint Saja + ${ctx.docCount} template SOP khas ${ctx.name}, bisa disesuaikan & diunduh PDF.`;
  return `${ctx.chapterCount} bab + checklist di web.`;
}

export interface PackageOption {
  /** Kunci kirim ke checkout/orders. */
  id: PackageKey;
  requested: PackageKey;
  sourceKey: PackageKey;
  label: string;
  desc: string;
  price: number | null;
  priceBefore: number | null;
  /** Coret tampil hanya bila priceBefore > harga dan tidak gratis. */
  showBefore: boolean;
  free: boolean;
  offered: boolean;
  complete: boolean;
}

/**
 * Semua baris opsi paket satu blueprint dari template
 * bersama: urutan taksonomi, dedupe per kunci kirim
 * (bundleApp kosong slot 4 berlabel template menyatu ke
 * paket 2), label/deskripsi template, harga/free/coret
 * dari slot sumber data. Baris tidak ditawarkan tetap
 * dikembalikan offered=false supaya permukaan bisa
 * merender hidden dan refresh live memunculkannya.
 */
export function packageOptions(
  entry: PackageEntry,
  ctx: { name: string; chapterCount: number; docCount: number },
): PackageOption[] {
  const seen = new Set<string>();
  const options = PACKAGE_ORDER.map((requested) => {
    const r = resolvePackage(entry, requested);
    const sourceKey = r.sourceKey ?? requested;
    const slot = entry.packages[sourceKey];
    const free = Boolean(
      r.available && isFreeSlot(slot),
    );
    const duplicate = Boolean(r.key && seen.has(r.key));
    if (r.key && r.available) seen.add(r.key);
    const price = free ? null : (slot?.price ?? null);
    const priceBefore = slot?.priceBefore ?? null;
    return {
      id: r.key ?? requested,
      requested,
      sourceKey,
      label: canonicalPackageLabel(entry, r.key ?? requested),
      desc: packageDescription(entry, r.key ?? requested, ctx),
      price,
      priceBefore,
      showBefore: Boolean(
        !free && price && priceBefore && priceBefore > price,
      ),
      free,
      offered: r.available && !duplicate,
      complete: false,
    };
  });
  const completeKey = options.some(
    (p) => p.offered && p.id === "blueprint_app_template",
  )
    ? "blueprint_app_template"
    : options.some((p) => p.offered && p.id === "blueprint_template")
      ? "blueprint_template"
      : null;
  for (const p of options) p.complete = p.offered && p.id === completeKey;
  return options;
}

/** Isi yang dibuka tiap kunci paket. Perbandingan
 * setara-atau-lebih-tinggi memakai himpunan isi ini, bukan
 * urutan taksonomi semata: paket lama aplikasi-saja tidak
 * menutupi +SOP, dan +SOP tidak menutupi aplikasi. */
export type PackageContent = "materi" | "sop" | "aplikasi";
export function packageContents(key: string): ReadonlySet<PackageContent> {
  switch (key) {
    case "blueprint_template":
      return new Set(["materi", "sop"]);
    case "blueprint_app":
      return new Set(["materi", "aplikasi"]);
    case "blueprint_app_template":
      return new Set(["materi", "sop", "aplikasi"]);
    default:
      return new Set(["materi"]);
  }
}
/** true bila paket `owned` membuka semua isi paket `wanted`. */
export function packageCovers(owned: string, wanted: string): boolean {
  const ownedSet = packageContents(owned);
  return [...packageContents(wanted)].every((c) => ownedSet.has(c));
}

export interface OfferedPackage {
  key: PackageKey;
  sourceKey: PackageKey;
  label: string;
  price: number | null;
  free: boolean;
}
/** Paket yang benar-benar ditawarkan (dedupe kunci kirim,
 * urutan taksonomi) dari template bersama ini. Paket 3
 * tanpa bundleApp dan kunci lama aplikasi-saja tidak
 * pernah masuk daftar ini. */
export function offeredPackages(
  entry: PackageEntry | null | undefined,
): OfferedPackage[] {
  if (!entry) return [];
  const out: OfferedPackage[] = [];
  const seen = new Set<string>();
  for (const requested of PACKAGE_ORDER) {
    const r = resolvePackage(entry, requested);
    if (!r.available || !r.key || !r.sourceKey || seen.has(r.key)) continue;
    seen.add(r.key);
    const slot = entry.packages[r.sourceKey];
    const free = isFreeSlot(slot);
    out.push({
      key: r.key,
      sourceKey: r.sourceKey,
      label: canonicalPackageLabel(entry, r.key),
      price: free ? null : (slot?.price ?? null),
      free,
    });
  }
  return out;
}
/** Paket bawaan permukaan pilihan: paket gratis dulu
 * (yang paling lengkap bila ada beberapa), selain itu
 * paket berbayar termurah yang ditawarkan. Seri harga
 * dimenangkan urutan taksonomi. */
export function defaultOfferedPackage(
  entry: PackageEntry | null | undefined,
): OfferedPackage | null {
  const offered = offeredPackages(entry);
  const free = offered.filter((p) => p.free);
  if (free.length > 0) {
    return free.reduce((best, p) =>
      packageContents(p.key).size > packageContents(best.key).size ? p : best,
    );
  }
  const paid = offered.filter((p) => p.price !== null && p.price > 0);
  if (paid.length === 0) return offered[0] ?? null;
  return paid.reduce((best, p) =>
    (p.price ?? Infinity) < (best.price ?? Infinity) ? p : best,
  );
}
/** Harga paket BERBAYAR termurah yang benar-benar
 * ditawarkan (resolusi template bersama), null bila tidak
 * ada. Satu sumber untuk hero, urutan katalog, dan feed
 * Merchant — jangan hitung ulang per permukaan (K-03/K-04).
 * Paket gratis tidak ikut: pemanggil yang menampilkan
 * label Gratis memutuskannya lewat freePackageCovering/
 * defaultOfferedPackage. */
export function cheapestOfferedPrice(
  entry: PackageEntry | null | undefined,
): number | null {
  const paid = offeredPackages(entry)
    .map((p) => p.price)
    .filter((price): price is number => price !== null && price > 0);
  return paid.length ? Math.min(...paid) : null;
}
/** Paket upsell Template SOP yang nyata ditawarkan:
 * +SOP bila ada, selain itu paket 3 bila ada. null =
 * tidak ada paket template yang bisa dibeli/diklaim —
 * permukaan tidak boleh mengarah ke checkout paket yang
 * tidak tersedia (termasuk paket 3 tanpa bundleApp). */
export function templateUpsellPackage(
  entry: PackageEntry | null | undefined,
): OfferedPackage | null {
  const offered = offeredPackages(entry);
  return (
    offered.find((p) => p.key === "blueprint_template") ??
    offered.find((p) => p.key === "blueprint_app_template") ??
    null
  );
}
/** Paket gratis ditawarkan yang isinya menutupi `wanted`
 * (setara atau lebih tinggi), paling lengkap dulu. */
export function freePackageCovering(
  entry: PackageEntry | null | undefined,
  wanted: string,
): OfferedPackage | null {
  const covering = offeredPackages(entry).filter(
    (p) => p.free && packageCovers(p.key, wanted),
  );
  if (covering.length === 0) return null;
  return covering.reduce((best, p) =>
    packageContents(p.key).size > packageContents(best.key).size ? p : best,
  );
}
