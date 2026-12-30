/* Katalog SEGAR saat request (runtime server, pola artikel
   Company Kasol 2026-12-17): halaman katalog/beranda/detail/
   belajar/template/sitemap dirender on-demand (ISR Vercel
   ±3600 detik, lihat astro.config.mjs) dan membaca katalog +
   CMS tayang langsung dari Supabase produksi setiap
   regenerasi. Materi/harga/status/kategori baru yang tayang
   di Control tampil tanpa deploy ulang — maksimal menunggu
   jendela ISR 3600 detik + satu request regenerasi.

   Aturan normalisasi persis snapshot build
   (scripts/fetch-catalog.mjs): hanya entri status "tampil" +
   visible + active yang publik; CMS hanya status
   tayang/tampil yang diterapkan. Lapisan kunci kedua di
   sini: sections bab hanya disalin sebagai preview Bab 1–2
   dan dokumen SOP hanya metadata (judul/tujuan/kategori) —
   isi Bab 3+/SOP penuh tidak pernah masuk respons publik,
   bahkan bila salinan publik Supabase suatu saat belum
   terpangkas. Isi penuh tetap jalur island + Edge Function
   sesudah verifikasi pembeli.

   Supabase gagal dibaca: null — pemanggil jatuh ke snapshot
   build terakhir (halaman tidak kosong, slug asing tetap
   404), bukan data karangan. Snapshot BERTANDA
   (snapshot:true): halaman menampilkan pemberitahuan jujur
   bahwa harga/status salinan terakhir dan checkout tertutup
   sampai katalog terbaca lagi — slug yang sudah ditarik/
   harga lama tidak tampil seolah live dan tidak bisa
   checkout (checkout + Edge orders membaca katalog live,
   fail-closed). Respons snapshot no-store, tidak ikut ISR.
   Modul ini server-only: jangan impor dari island/script
   browser. */
import {
  LIVE_ENTRIES,
  sortPrice,
  type LiveEntry,
  type LivePackage,
} from "./catalog-live";
import { websiteSlugFor } from "../lib/slug";
import { isShown } from "../lib/shown";

const envRuntime = (nama: string): string =>
  (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.[nama] ?? "";

const SUPABASE_URL = (
  (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) ||
  envRuntime("PUBLIC_SUPABASE_URL") ||
  envRuntime("SUPABASE_URL") ||
  ""
)
  .trim()
  .replace(/\/+$/, "");
const SUPABASE_ANON = (
  (import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  envRuntime("PUBLIC_SUPABASE_ANON_KEY") ||
  envRuntime("SUPABASE_ANON_KEY") ||
  ""
).trim();

/** Header cache halaman dinamis: CDN/ISR 3600 detik, sesudahnya
 * stale-while-revalidate — pembaca tidak menunggu regenerasi,
 * materi baru tetap tampil dalam hitungan detik. */
export const CACHE_KATALOG =
  "public, s-maxage=3600, stale-while-revalidate=300";

/** Respons dari snapshot build (Supabase gagal dibaca) tidak
 * boleh ikut ISR: slug/harga lama tidak boleh tertahan cache
 * sesudah katalog pulih. */
export const CACHE_SNAPSHOT = "no-store";


type Rec = Record<string, any>;
const asRec = (v: unknown): Rec =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : {};
const text = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;
const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const parseValue = (v: unknown): unknown => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v) as unknown;
  } catch {
    return null;
  }
};

async function getRows(path: string): Promise<Rec[] | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      headers: {
        apikey: SUPABASE_ANON,
        Authorization: `Bearer ${SUPABASE_ANON}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.warn(`[idebisnis] katalog segar HTTP ${res.status} ${path}`);
      return null;
    }
    const rows = (await res.json()) as unknown;
    return Array.isArray(rows) ? (rows as Rec[]) : null;
  } catch (e) {
    console.warn(
      "[idebisnis] katalog segar gagal —",
      e instanceof Error ? e.message : e,
    );
    return null;
  }
}

/** Satu entri katalog + dokumen CMS tayang (bila ada) menjadi
 * LiveEntry publik — pemetaan sama persis fetch-catalog.mjs. */
function normalizeEntry(e: Rec, cms: Rec | null): LiveEntry | null {
  const catalogSlug = text(e.slug);
  if (!catalogSlug) return null;
  const bp = asRec(asRec(cms?.content).blueprint);
  const chaptersRaw = Array.isArray(asRec(cms?.content).chapters)
    ? (asRec(cms?.content).chapters as Rec[])
    : [];
  const sopRaw = Array.isArray(asRec(cms?.content).sop)
    ? (asRec(cms?.content).sop as Rec[])
    : Array.isArray(asRec(cms?.content).templates)
      ? (asRec(cms?.content).templates as Rec[])
      : [];
  const packages: Record<string, LivePackage> = {};
  for (const [k, v] of Object.entries(asRec(e.packages))) {
    const pkg = asRec(v);
    packages[k] = {
      label: text(pkg.label) ?? k,
      price: num(pkg.price),
      priceBefore: num(pkg.priceBefore),
      ...(typeof pkg.free === "boolean" ? { free: pkg.free } : {}),
    };
  }
  return {
    /* Status tampil apa adanya dari baris katalog; penyaringan
       publik satu helper isShown, field ini tidak dibuang. */
    status: text(e.status) ?? "draft",
    visible: e.visible !== false,
    active: e.active !== false,
    key: text(e.key),
    catalogSlug,
    slug: websiteSlugFor(catalogSlug),
    name: text(e.name) ?? text(bp.title) ?? catalogSlug,
    category: text(e.category) ?? text(bp.category) ?? "Lainnya",
    place: text(e.place) ?? text(bp.tempat),
    description: text(e.description) ?? text(bp.description),
    bundleApp: text(e.bundleApp),
    waktuMulai: text(e.waktuMulai),
    chapterCount: num(e.chapterCount) ?? (chaptersRaw.length || null),
    documentCount:
      num(e.documentCount) ?? num(e.templateCount) ?? (sopRaw.length || null),
    modalLabel: text(e.modalLabel) ?? text(bp.modalLabel),
    modalMin: num(bp.modalMin),
    modalMax: num(bp.modalMax),
    margin:
      text(e.marginEstimate) ?? text(asRec(e.estimate).margin) ?? text(bp.margin),
    bep: text(e.bepEstimate) ?? text(asRec(e.estimate).bep) ?? text(bp.bep),
    bepLabel: text(asRec(e.estimate).bepLabel) ?? text(bp.bepLabel),
    balikModal: text(asRec(e.estimate).balikModal) ?? text(bp.balikModal),
    pelanggan: text(bp.pelanggan),
    produkInti: text(bp.produkInti),
    kanal: text(bp.kanal),
    risiko: text(bp.risiko),
    alat: Array.isArray(bp.alat)
      ? bp.alat.filter((x: unknown) => text(x))
      : [],
    bahan: Array.isArray(bp.bahan)
      ? bp.bahan.filter((x: unknown) => text(x))
      : [],
    calc:
      bp.calc && typeof bp.calc === "object"
        ? (bp.calc as Record<string, number | string>)
        : null,
    imageUrl: text(e.imageUrl) ?? text(e.image_url) ?? text(cms?.imageUrl),
    imageAlt: text(e.imageAlt) ?? text(cms?.imageAlt),
    featured: e.featured === true,
    featuredOrder: num(e.featuredOrder),
    orderIndex: num(e.orderIndex),
    packages,
    seo: (cms?.seo ?? e.seo ?? null) as LiveEntry["seo"],
    chapters: chaptersRaw.map((c, i) => ({
      title: text(c.title) ?? `Bab ${i + 1}`,
      subtitle: text(c.subtitle),
      summary: text(c.summary),
      documents: Array.isArray(c.documents)
        ? c.documents.filter((x: unknown) => text(x))
        : [],
      /* Preview gratis Bab 1–2 saja; sections Bab 3+ dibuang
         di sini walau server mengirimnya. */
      preview:
        i < 2 && Array.isArray(c.sections)
          ? (c.sections as Rec[]).map((s) => ({
              heading: text(s.heading),
              paragraphs: Array.isArray(s.paragraphs)
                ? s.paragraphs.filter((p: unknown) => text(p))
                : [],
            }))
          : null,
    })),
    /* Metadata dokumen saja — isi SOP tidak disalin. */
    templates: sopRaw.map((d, i) => ({
      id: text(d.id) ?? `dokumen-${i + 1}`,
      title: text(d.title) ?? `Dokumen ${i + 1}`,
      purpose: text(d.purpose),
      category: text(d.category),
    })),
  };
}


const sortEntries = (entries: LiveEntry[]) =>
  entries.sort(
    (a, b) =>
      (a.orderIndex ?? 999) - (b.orderIndex ?? 999) ||
      a.name.localeCompare(b.name),
  );

/* Skor populer agregat tracking (RPC publik slug+skor).
   RPC belum diterapkan/gagal = map kosong, chip Populer
   tidak tampil — urutan tidak dikarang. */
async function fetchPopular(): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (!SUPABASE_URL || !SUPABASE_ANON) return map;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/rpc/ide_bisnis_popular_blueprints`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON,
          Authorization: `Bearer ${SUPABASE_ANON}`,
          "Content-Type": "application/json",
        },
        body: "{}",
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) return map;
    const rows = (await res.json()) as Rec[];
    if (!Array.isArray(rows)) return map;
    for (const r of rows) {
      const slug = text(r.slug);
      const score = num(r.score);
      if (slug && score !== null && score > 0)
        map.set(websiteSlugFor(slug), score);
    }
  } catch { /* populer kosong jujur */ }
  return map;
}

async function fetchCatalogRaw(): Promise<Rec[] | null> {
  const rows = await getRows(
    "/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog",
  );
  if (!rows) return null;
  const value = parseValue(rows[0]?.value ?? []);
  return Array.isArray(value) ? (value as Rec[]) : null;
}

export interface KatalogSegar {
  entries: LiveEntry[];
  fetchedAt: string;
  /* true = salinan snapshot build karena Supabase gagal
     dibaca: harga/status bisa sudah berubah, halaman wajib
     bertanda dan checkout tetap tertutup sampai katalog
     terbaca lagi (checkout/orders membaca katalog live). */
  snapshot: boolean;
}

/**
 * Semua blueprint tampil segar dari Supabase.
 * denganBlueprint=true ikut membaca subfield blueprint CMS
 * (modalMin/calc/pelanggan/dst untuk kartu, filter modal,
 * preset kalkulator) tanpa menarik isi bab/SOP 46 blueprint
 * (±97KB, bukan ±1,26MB). Bab/dokumen per blueprint dibaca
 * ambilDetailSegar.
 */
const BLUEPRINT_SELECT =
  "/rest/v1/site_content?select=key,status:value->>status,blueprint:value->content->blueprint,seo:value->seo,imageUrl:value->>imageUrl&key=like.ide_bisnis_cms_*";

function blueprintMap(bpRows: Rec[] | null): Map<string, Rec> {
  const cmsBySlug = new Map<string, Rec>();
  for (const row of bpRows ?? []) {
    if (!["tayang", "tampil"].includes(row.status)) continue;
    const bp = asRec(row.blueprint);
    const slug =
      text(bp.slug) ??
      String(row.key ?? "")
        .replace(/^ide_bisnis_cms_/, "")
        .replace(/_/g, "-");
    if (slug) {
      cmsBySlug.set(slug, {
        content: { blueprint: bp },
        seo: row.seo ?? null,
        imageUrl: row.imageUrl ?? null,
      });
    }
  }
  return cmsBySlug;
}

export async function ambilKatalogSegar(
  denganBlueprint = false,
): Promise<KatalogSegar | null> {
  const [catalog, bpRows, popular] = await Promise.all([
    fetchCatalogRaw(),
    denganBlueprint ? getRows(BLUEPRINT_SELECT) : Promise.resolve(null),
    fetchPopular(),
  ]);
  if (!catalog) return null;
  const cmsBySlug = blueprintMap(bpRows);
  const entries = sortEntries(
    catalog
      .filter((e) => isShown(e))
      .map((e) => normalizeEntry(e, cmsBySlug.get(text(e.slug) ?? "") ?? null))
      .filter((e): e is LiveEntry => e !== null)
      .map((e) => ({ ...e, popularScore: popular.get(e.slug) ?? null })),
  );
  return { entries, fetchedAt: new Date().toISOString(), snapshot: false };
}

export interface DetailSegar {
  /** Semua blueprint tampil (tautan terkait/picks). */
  entries: LiveEntry[];
  /** Blueprint yang diminta, null = tidak tampil/tidak ada. */
  entry: LiveEntry | null;
  fetchedAt: string;
  /* Sama KatalogSegar.snapshot: true = salinan snapshot
     build, harga/status bisa basi, wajib bertanda. */
  snapshot: boolean;
}

/**
 * Detail satu slug (slug website) segar: katalog + satu baris
 * CMS blueprint itu. entry null = slug asing/draft/non-visible/
 * non-active — pemanggil menjawab 404 jujur. Katalog tampil
 * tetapi CMS belum tayang: entry tetap ada dengan bab/dokumen
 * kosong (materi draft tidak bocor, harga katalog memang
 * sudah publik).
 */
export async function ambilDetailSegar(
  slug: string,
): Promise<DetailSegar | null> {
  const [catalog, bpRows] = await Promise.all([
    fetchCatalogRaw(),
    getRows(BLUEPRINT_SELECT),
  ]);
  if (!catalog) return null;
  const cmsBySlug = blueprintMap(bpRows);
  const entries = sortEntries(
    catalog
      .filter((e) => isShown(e))
      .map((e) => normalizeEntry(e, cmsBySlug.get(text(e.slug) ?? "") ?? null))
      .filter((e): e is LiveEntry => e !== null),
  );
  const found = entries.find((e) => e.slug === slug) ?? null;
  if (!found) {
    return { entries, entry: null, fetchedAt: new Date().toISOString(), snapshot: false };
  }
  const cmsKey = `ide_bisnis_cms_${found.catalogSlug.replace(/-/g, "_")}`;
  const rows = await getRows(
    `/rest/v1/site_content?select=key,value&key=eq.${cmsKey}`,
  );
  const doc = rows?.length ? asRec(parseValue(rows[0].value)) : null;
  const cms =
    doc && ["tayang", "tampil"].includes(doc.status) ? doc : null;
  const raw = catalog.find((e) => text(e.slug) === found.catalogSlug);
  const entry = raw ? normalizeEntry(raw, cms) : found;
  if (entry) {
    const at = entries.findIndex((e) => e.slug === entry.slug);
    if (at >= 0) entries[at] = entry;
  }
  return { entries, entry, fetchedAt: new Date().toISOString(), snapshot: false };
}

/**
 * 404 jujur untuk slug asing/draft/non-visible/non-active
 * (pola artikel Company): badan HTML eksplisit karena rewrite
 * ke halaman 404 statis dilarang Astro di rute on-demand.
 * Cache pendek yang sama: slug yang baru tayang sesudahnya
 * tampil maksimal sesudah jendela ISR 3600 detik.
 */
export function respons404(
  pesan = "Blueprint yang dicari tidak ada atau belum ditayangkan.",
): Response {
  return new Response(
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Halaman Tidak Ditemukan — Ide Bisnis by KasirSolo</title><meta name="robots" content="noindex, nofollow"></head><body style="font-family:system-ui,sans-serif;margin:0;padding:48px 20px;text-align:center;color:#14201a;background:#f4f6f5"><p style="letter-spacing:.12em;font-weight:700;color:#0a7a42">404</p><h1>Halaman tidak ditemukan</h1><p>${pesan}</p><p><a href="/katalog/">Lihat Katalog Blueprint</a> · <a href="/">Ke Beranda</a></p></body></html>`,
    {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": CACHE_KATALOG,
      },
    },
  );
}

/** Cadangan snapshot build bila Supabase tidak terjangkau. */
export const entriSnapshot = (): KatalogSegar => ({
  entries: LIVE_ENTRIES,
  fetchedAt: "",
  snapshot: true,
});

export const detailSnapshot = (slug: string): DetailSegar => ({
  entries: LIVE_ENTRIES,
  entry: LIVE_ENTRIES.find((e) => e.slug === slug) ?? null,
  fetchedAt: "",
  snapshot: true,
});

/** Urutan katalog: gratis dulu, lalu termurah (catalog-live). */
export const urutKatalog = (entries: LiveEntry[]) =>
  entries.filter(isShown).sort((a, b) => sortPrice(a) - sortPrice(b));

/** Kartu pilihan Control (featured + featuredOrder), maks 4. */
export const picksDari = (entries: LiveEntry[]) =>
  entries
    .filter((e) => isShown(e) && e.featured)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
    .slice(0, 4);
