import { isShown } from "./shown";

/* Rekomendasi Ide pendamping dari katalog live: hanya entri
   tampil (isShown), belum dimiliki, bukan blueprint yang sedang
   dibuka; pasangan bundle aplikasi sama didahulukan, lalu
   kategori sama. Blueprint dimatikan tidak pernah masuk. */
export function recommendCatalogEntry<
  T extends {
    websiteSlug: string;
    bundleApp: string;
    category: string;
    status?: string;
    visible?: boolean;
    active?: boolean;
  },
>(
  entries: T[],
  opts: {
    excludeSlug?: string;
    ownedSlugs?: ReadonlySet<string>;
    bundleApp?: string;
    category?: string;
  } = {},
): T | null {
  const pool = entries.filter(
    (e) =>
      isShown(e) &&
      e.websiteSlug !== opts.excludeSlug &&
      !(opts.ownedSlugs?.has(e.websiteSlug) ?? false),
  );
  return (
    (opts.bundleApp
      ? pool.find((e) => e.bundleApp && e.bundleApp === opts.bundleApp)
      : undefined) ??
    (opts.category
      ? pool.find((e) => e.category && e.category === opts.category)
      : undefined) ??
    pool[0] ??
    null
  );
}

