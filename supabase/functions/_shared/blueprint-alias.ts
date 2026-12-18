// Peta alias slug blueprint — SATU sumber untuk semua Edge Function
// server (ide-bisnis-learning + ai-gateway). Sebelumnya peta yang sama
// disalin di entitlement.ts (KNOWN_BLUEPRINTS) dan ai-gateway/logic.ts
// (WEBSITE_SLUG_TO_KEY) dan bisa saling menyimpang.
//
// Kenapa peta ini masih ada: entri katalog produksi
// (site_content.ide_bisnis_catalog, dicek 2026-12-18, 48 entri) TIDAK
// punya field alias/websiteSlug — slug website lama 3 blueprint
// (kopi-gerobak, toko-kelontong, rosok-lapak) hanya dikenal lewat peta
// ini. Kebutuhan Control: tambah field alias per entri katalog
// (mis. `aliases: string[]` berisi slug website lama); sesudah field
// itu terisi di produksi, peta statis ini bisa dihapus dan resolusi
// alias murni dari katalog. Kode di bawah sudah membaca field alias
// katalog bila ada, jadi migrasi itu tidak perlu ubah logika lagi.
//
// Alias HANYA alat resolusi slug lama -> entri katalog. Alias tidak
// pernah menciptakan entitlement: blueprint yang tidak ada di katalog
// tidak dimunculkan sebagai entitlement (ghost) di mana pun.

export interface BlueprintAlias {
  key: string;
  catalogSlug: string;
  websiteSlug: string;
}

export const BLUEPRINT_ALIASES: BlueprintAlias[] = [
  { key: "IB-SNACK-BOX", catalogSlug: "snack-box-rumahan", websiteSlug: "snack-box-rumahan" },
  { key: "IB-DIMSUM-FROZEN", catalogSlug: "dimsum-frozen", websiteSlug: "dimsum-frozen" },
  { key: "IB-KOPI-GEROBAKAN", catalogSlug: "kopi-gerobakan", websiteSlug: "kopi-gerobak" },
  { key: "IB-LAUNDRY-KILOAN", catalogSlug: "laundry-kiloan", websiteSlug: "laundry-kiloan" },
  { key: "IB-TOKO-KELONTONG", catalogSlug: "toko-kelontong-modern", websiteSlug: "toko-kelontong" },
  { key: "IB-AGEN-ROSOK", catalogSlug: "agen-rosok", websiteSlug: "rosok-lapak" },
  { key: "IB-AYAM-GEPREK-RUMAHAN", catalogSlug: "ayam-geprek-rumahan", websiteSlug: "ayam-geprek-rumahan" },
  { key: "IB-ES-TEH-JUMBO", catalogSlug: "es-teh-jumbo", websiteSlug: "es-teh-jumbo" },
];

export const WEBSITE_SLUG_TO_KEY: Record<string, string> =
  Object.fromEntries(BLUEPRINT_ALIASES.map((b) => [b.websiteSlug, b.key]));

export function aliasByKey(key: string): BlueprintAlias | undefined {
  return BLUEPRINT_ALIASES.find((b) => b.key === key);
}

export function aliasBySlug(slug: string): BlueprintAlias | undefined {
  return BLUEPRINT_ALIASES.find(
    (b) => b.catalogSlug === slug || b.websiteSlug === slug,
  );
}

/* Alias yang dinyatakan entri katalog sendiri (field masa depan dari
   Control): `aliases`/`alias` (string atau string[]) dan
   `websiteSlug`/`website_slug`. Produksi saat ini belum punya field
   ini; kosong berarti hanya peta statis di atas yang berlaku. */
export function catalogEntryAliases(
  entry: Record<string, unknown> | null | undefined,
): string[] {
  if (!entry) return [];
  const out: string[] = [];
  const push = (v: unknown) => {
    if (typeof v === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(v)) {
      out.push(v);
    }
  };
  push(entry.websiteSlug);
  push(entry.website_slug);
  push(entry.alias);
  if (Array.isArray(entry.aliases)) entry.aliases.forEach(push);
  if (Array.isArray(entry.alias)) entry.alias.forEach(push);
  return [...new Set(out)];
}

/** Slug website untuk entri katalog: alias katalog menang, lalu peta
 *  statis, lalu slug katalog itu sendiri. */
export function websiteSlugForEntry(
  entry: Record<string, unknown> | null | undefined,
  key: string,
  catalogSlug: string,
): string {
  const fromCatalog = catalogEntryAliases(entry)[0];
  if (fromCatalog) return fromCatalog;
  return aliasByKey(key)?.websiteSlug ??
    aliasBySlug(catalogSlug)?.websiteSlug ??
    catalogSlug;
}
