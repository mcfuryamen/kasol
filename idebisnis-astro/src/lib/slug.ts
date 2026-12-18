/* Alias slug katalog Control <-> slug website: SATU modul bersama
   untuk api.ts, catalog-server, dan permukaan lain (compare/
   card-actions/live-catalog di src/scripts mengimpor dari sini
   bila tim scripts mengadopsinya). Sebagian slug katalog lama
   beda dari slug website yang sudah terlanjur jadi URL publik;
   alias ini aturan pemetaan URL, bukan data blueprint — identitas
   blueprint tetap dari katalog live. */
export const CATALOG_SLUG_ALIAS: Record<string, string> = {
  "kopi-gerobakan": "kopi-gerobak",
  "toko-kelontong-modern": "toko-kelontong",
  "agen-rosok": "rosok-lapak",
};

const WEBSITE_SLUG_ALIAS: Record<string, string> = Object.fromEntries(
  Object.entries(CATALOG_SLUG_ALIAS).map(([catalog, website]) => [
    website,
    catalog,
  ]),
);

/** Slug katalog Control -> slug website (URL publik). */
export function websiteSlugFor(catalogSlug: string): string {
  return CATALOG_SLUG_ALIAS[catalogSlug] ?? catalogSlug;
}

/** Slug website -> slug katalog Control (kunci baris CMS dsb). */
export function catalogSlugFor(websiteSlug: string): string {
  return WEBSITE_SLUG_ALIAS[websiteSlug] ?? websiteSlug;
}
