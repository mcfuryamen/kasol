/* Cache sesi katalog bersama (hemat egress 2026-12-25,
   TTL dilonggarkan 300 detik 2026-12-27 sejajar ISR):
   satu kunci sessionStorage untuk tarikan bersama
   scripts/catalog-live-data dan pembaca katalog island
   (lib/api checkout/dashboard), supaya navigasi
   katalog -> checkout/detail tidak menarik katalog
   208KB berulang dalam 5 menit. Gagal/parsial tidak
   dikunci: yang disimpan hanya entri katalog terbaca;
   CMS/populer dipertahankan dari simpanan sebelumnya
   bila pembaca katalog saja yang menulis. */

export type CatalogSessionEntry = Record<string, any>;

export interface CatalogSessionData {
  entries: CatalogSessionEntry[] | null;
  cmsRows: CatalogSessionEntry[] | null;
  popularRows: CatalogSessionEntry[] | null;
}

export const CATALOG_SESSION_TTL_MS = 300_000;
const SESSION_KEY = "idebisnis-catalog-live-v1";

export function readCatalogSession(
  base: string,
): CatalogSessionData | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as {
      base?: unknown;
      at?: unknown;
      entries?: unknown;
      cmsRows?: unknown;
      popularRows?: unknown;
    };
    if (cached.base !== base) return null;
    if (typeof cached.at !== "number") return null;
    if (Date.now() - cached.at > CATALOG_SESSION_TTL_MS) return null;
    if (!Array.isArray(cached.entries)) return null;
    return {
      entries: cached.entries as CatalogSessionEntry[],
      cmsRows: Array.isArray(cached.cmsRows)
        ? (cached.cmsRows as CatalogSessionEntry[])
        : null,
      popularRows: Array.isArray(cached.popularRows)
        ? (cached.popularRows as CatalogSessionEntry[])
        : null,
    };
  } catch {
    return null; /* sessionStorage tidak tersedia: fetch biasa */
  }
}

export function writeCatalogSession(
  base: string,
  data: CatalogSessionData,
) {
  if (!data.entries) return;
  try {
    const prev = readCatalogSession(base);
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        base,
        at: Date.now(),
        entries: data.entries,
        cmsRows: data.cmsRows ?? prev?.cmsRows ?? null,
        popularRows: data.popularRows ?? prev?.popularRows ?? null,
      }),
    );
  } catch {
    /* kuota/origin buram: abaikan, promise per pageview tetap jalan */
  }
}
