// ============================================================================
// ide-bisnis-learning — Supabase Edge Function (Deno)
// Progress belajar + worksheet + salinan edit Template SOP + ISI LENGKAP
// blueprint web Ide Bisnis (keamanan isi berbayar, 2026-12-14).
// ============================================================================
// Kontrak:
//   POST /functions/v1/ide-bisnis-learning
//   headers: Authorization: Bearer <JWT sesi Akun Kasol>, apikey: <anon key>
//   Blueprint diidentifikasi blueprint_key kanonik katalog, atau
//   blueprint_slug (slug katalog, slug website lama, atau slug dinamis
//   apa pun dari katalog/CMS — tidak ada allowlist 6 hardcoded lagi).
//   body salah satu:
//     { action: 'get_state', blueprint_key? | blueprint_slug? }
//     { action: 'get_paid_content', blueprint_key | blueprint_slug }
//     { action: 'save_worksheet', blueprint_key|blueprint_slug,
//       entries: [{ field_key, value, data? }] }        // 1..80 entri
//     { action: 'verify_checklist', blueprint_key|blueprint_slug,
//       item_key }  // atau chapter_index + item_index (0-based)
//     { action: 'unverify_checklist', ...sama seperti verify... }
//     { action: 'save_template_edit', blueprint_key|blueprint_slug,
//       document_id, content: { title, purpose, useWhen,
//       sections: [{ heading, items[] }] } }
//     { action: 'reset_template_edit', blueprint_key|blueprint_slug,
//       document_id }
//     { action: 'toggle_favorite', blueprint_key|blueprint_slug,
//       favorite: boolean }  // favorit server per akun
//   get_state juga mengembalikan favorites: [website_slug] server.
//   200 { ok: true, ... }
//   400 invalid_body/invalid_request | 401 no_session/not_signed_in
//   403 origin_not_allowed/not_owned/template_not_owned/
//       content_not_published
//   404 content_not_available | 405 method_not_allowed
//   409 checklist_locked/worksheet_incomplete/worksheet_not_available
//   413 body_too_large | 500 server_error
//
// Gerbang isi lengkap (get_paid_content, server bukan UI):
// - Anon/JWT tidak valid ditolak 401, termasuk blueprint gratis.
// - Draft tidak pernah keluar: konten hanya dari CMS privat
//   ide_bisnis_cms_documents status published, salinan server
//   blueprint bawaan SISA (bundled-content.ts, hanya kopi-gerobak
//   + es-teh-jumbo yang SOP CMS-nya belum lengkap per cek
//   2026-12-18), atau salinan publik lama yang masih lengkap
//   berstatus tayang/tampil (dipertahankan selama migrasi dua
//   blueprint itu belum tuntas; sesudahnya jalur bundled + publik
//   lama dihapus dan CMS satu-satunya sumber). Blueprint bawaan
//   lain yang CMS-nya lengkap tidak lagi punya fallback kode:
//   CMS tidak terbaca = content_not_available jujur. Dokumen CMS
//   draft tanpa katalog tampil = content_not_published.
// - Materi Bab 3+ + checklist/worksheet penuh: pesanan
//   ide_bisnis_orders 'terverifikasi' paket apa pun milik gid,
//   ATAU blueprint gratis (penanda free=true + harga Blueprint
//   Saja kosong/0 + katalog tayang/tampil/aktif eksplisit).
// - Set Template SOP lengkap: paket blueprint_template atau
//   blueprint_app_template terverifikasi. Selain itu SOP yang dikirim hanya 1 dokumen
//   contoh + metadata, sama seperti publik.
// - Struktur learning (jumlah checklist, kolom worksheet, kolom
//   inti required) diturunkan dari konten CMS/bundled blueprint
//   itu sendiri, jadi blueprint dinamis langsung jalan.
// - gid TIDAK pernah dipercaya dari body: JWT diverifikasi ke
//   Supabase Auth, gid dari RPC account_my_profile sesi itu.
// - Bab 1-2 preview gratis: checklist/worksheet-nya bisa
//   dikerjakan tanpa membeli, tetap berurutan. Materi gratis
//   (preview Bab 1-2 / paket gratis) tetap terbuka dibaca;
//   yang terkunci step checklist-nya. Poin checklist dalam bab
//   berurutan terkunci: verify_checklist satu poin ditolak 409
//   checklist_locked (+ prerequisite_chapter/prerequisite_item
//   1-based poin belum terverifikasi paling awal) sampai semua
//   poin sebelumnya — bab sebelumnya dan poin lebih awal bab
//   yang sama — terverifikasi. Poin yang sudah terverifikasi
//   tidak terkunci (verify ulang idempoten, edit/batal boleh).
//   save_worksheet isian terisi poin terkunci juga ditolak 409
//   yang sama; mengosongkan kolom selalu boleh. Verify/save bab
//   >= 3 mengikuti entitlement materi di atas. save_worksheet
//   tidak pernah menandai checklist selesai; mengosongkan kolom
//   inti membatalkan verifikasi item pemiliknya.
// - Salinan edit Template SOP mengikuti akun
//   (ide_bisnis_template_edits); save/reset hanya pemilik paket
//   +Template terverifikasi. Dokumen master tidak berubah.
// - Tabel progress/worksheet/template_edits RLS default deny.
//   Service role hanya di function ini.
//
// ENV otomatis runtime Supabase: SUPABASE_URL, SUPABASE_ANON_KEY,
// SUPABASE_SERVICE_ROLE_KEY. Opsional IDE_BISNIS_CORS_ORIGIN.
// ============================================================================

import {
  catalogIsPublic,
  checklistPrerequisite,
  decideEntitlement,
  freePackages,
  isFullContent,
  normalizeContentDetailed,
  pruneSopToSample,
  stripRevisionSlug,
  structureFromContent,
  type CatalogEntryLike,
  type ContentStructure,
  type JsonRecord,
  type NormalizedContent,
} from "./entitlement.ts";
import {
  aliasByKey,
  aliasBySlug,
  catalogEntryAliases,
  websiteSlugForEntry,
} from "../_shared/blueprint-alias.ts";
import { BUNDLED_CONTENT } from "./bundled-content.ts";
import { PACKAGE_RANK } from "../_shared/package-template.ts";

const SB_URL = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SB_SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const BASELINE_ORIGINS = [
  "https://idebisnis.kasirsolo.com",
  // Ruang Muse Ide Bisnis Lokal (origin persis https://muse.ai,
  // 2026-12-17): materi/progress dari Ruang selama ini 403
  // origin_not_allowed. JWT sesi + entitlement tetap wajib;
  // jangan lebarkan ke wildcard subdomain.
  "https://muse.ai",
  "http://localhost:8082",
  "http://127.0.0.1:8082",
];
const ALLOWED_ORIGINS = Array.from(new Set([
  ...BASELINE_ORIGINS,
  ...(Deno.env.get("IDE_BISNIS_CORS_ORIGIN") || "")
    .split(",").map((s) => s.trim()).filter(Boolean),
]));

const FREE_CHAPTERS = 2; // bab 1-2 preview gratis
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_ENTRIES = 80;
const MAX_VALUE_CHARS = 2000;
const CACHE_TTL_MS = 60_000;
const BLUEPRINT_KEY_RE = /^IB-[A-Z0-9][A-Z0-9-]{0,79}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;

function corsHeaders(origin: string | null): HeadersInit {
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : "";
  const h: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    // Isi berbayar tidak boleh singgah di cache perantara/browser.
    "Cache-Control": "private, no-store",
  };
  if (allow) h["Access-Control-Allow-Origin"] = allow;
  return h;
}

const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
  });

const fail = (
  code: string,
  status: number,
  origin: string | null,
  extra: JsonRecord = {},
) => json({ ok: false, code, ...extra }, status, origin);

async function fetchJson(
  path: string,
  init: RequestInit,
): Promise<{ status: number; data: unknown }> {
  const res = await fetch(`${SB_URL}${path}`, init);
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

function serviceRest(
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; data: unknown }> {
  return fetchJson(path, {
    ...init,
    headers: {
      apikey: SB_SERVICE,
      Authorization: `Bearer ${SB_SERVICE}`,
      "Content-Type": "application/json",
      ...((init.headers as Record<string, string>) || {}),
    },
  });
}

/** Verifikasi JWT ke Auth, lalu resolusi gid lewat RPC sesi (bukan body). */
async function sessionGid(userJwt: string): Promise<string | null> {
  const user = await fetchJson("/auth/v1/user", {
    headers: { apikey: SB_ANON, Authorization: `Bearer ${userJwt}` },
  });
  if (user.status !== 200) return null;
  const profile = await fetchJson("/rest/v1/rpc/account_my_profile", {
    method: "POST",
    headers: {
      apikey: SB_ANON,
      Authorization: `Bearer ${userJwt}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  const p = profile.data as JsonRecord | null;
  if (
    profile.status !== 200 || !p || p.ok !== true ||
    typeof p.gid !== "string" || !p.gid
  ) return null;
  return p.gid;
}

/* --- Katalog + resolusi blueprint dinamis --- */

interface CatalogEntry extends CatalogEntryLike {
  key: string;
  slug: string;
  chapterCount?: unknown;
}

let catalogCache: { at: number; entries: CatalogEntry[] } | null = null;

async function fetchCatalog(): Promise<CatalogEntry[]> {
  if (catalogCache && Date.now() - catalogCache.at < CACHE_TTL_MS) {
    return catalogCache.entries;
  }
  const res = await serviceRest(
    "/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog&limit=1",
  );
  if (res.status !== 200 || !Array.isArray(res.data)) {
    throw new Error("catalog read failed");
  }
  let value: unknown = (res.data[0] as JsonRecord | undefined)?.value;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = [];
    }
  }
  const entries = (Array.isArray(value) ? value : [])
    .filter((e): e is JsonRecord =>
      Boolean(e) && typeof e === "object" && !Array.isArray(e)
    )
    .filter((e) =>
      typeof e.key === "string" && typeof e.slug === "string" &&
      BLUEPRINT_KEY_RE.test(e.key) && SLUG_RE.test(e.slug)
    )
    .map((e) => e as unknown as CatalogEntry);
  catalogCache = { at: Date.now(), entries };
  return entries;
}

interface ResolvedBlueprint {
  key: string;
  catalogSlug: string;
  websiteSlug: string;
  entry: CatalogEntry | null;
  content: NormalizedContent | null;
  contentSource: "cms_private" | "bundled" | "cms_public_legacy" | null;
  /** Konten boleh dilayani ke yang berhak (bukan draft). */
  contentPublished: boolean;
  structure: ContentStructure | null;
}

const contentCache = new Map<string, { at: number; value: ResolvedBlueprint }>();

const itemKeyOf = (key: string, chapter: number, item: number) =>
  `${key === "IB-SNACK-BOX" ? "" : "v2-"}bab${chapter + 1}-${item + 1}`;

function websiteSlugFor(
  key: string,
  catalogSlug: string,
  entry?: CatalogEntry | null,
): string {
  return websiteSlugForEntry(
    entry as unknown as Record<string, unknown> | null | undefined,
    key,
    catalogSlug,
  );
}

/* Normalisasi tidak lagi memotong diam-diam: issue (penolakan batas
   bentuk / entri rusak dibuang) selalu masuk log server dengan
   slug + sumbernya, supaya isi yang tidak sampai ke pembeli
   terlihat di log, bukan hilang senyap. */
function normalizeLogged(
  raw: unknown,
  source: string,
  slug: string,
): NormalizedContent | null {
  const { content, issues } = normalizeContentDetailed(raw);
  if (issues.length > 0) {
    console.error(
      `ide-bisnis-learning konten ${source} ${slug}: ${issues.join(",")}`,
    );
  }
  return content;
}

async function loadContent(
  catalogSlug: string,
  websiteSlug: string,
): Promise<{
  content: NormalizedContent | null;
  source: ResolvedBlueprint["contentSource"];
  draftPrivate: boolean;
}> {
  const slugs = [...new Set([catalogSlug, websiteSlug])];
  // 1) CMS privat published (sumber kebenaran isi lengkap),
  //    termasuk revisi optimasi terbaru.
  const q = new URLSearchParams({
    select: "slug,status,content,updated_at",
    order: "updated_at.desc",
    limit: "10",
  });
  q.set(
    "or",
    `(${slugs.map((s) => `slug.eq.${s}`).join(",")},${
      slugs.map((s) => `slug.like.${s}-optimasi-*`).join(",")
    })`,
  );
  const priv = await serviceRest(`/rest/v1/ide_bisnis_cms_documents?${q}`);
  let draftPrivate = false;
  if (priv.status === 200 && Array.isArray(priv.data)) {
    for (const raw of priv.data as JsonRecord[]) {
      if (raw.status === "draft") draftPrivate = true;
      if (raw.status !== "published") continue;
      const content = normalizeLogged(
        raw.content,
        "cms_private",
        String(raw.slug ?? catalogSlug),
      );
      if (content && isFullContent(content)) {
        return { content, source: "cms_private", draftPrivate };
      }
      console.error(
        `ide-bisnis-learning CMS privat published ${
          String(raw.slug ?? catalogSlug)
        } tidak lengkap/tidak terbaca; fallback berikutnya dipakai`,
      );
    }
  }
  // 2) Salinan server blueprint bawaan SISA (kopi-gerobak +
  //    es-teh-jumbo saja; blueprint lain CMS satu-satunya sumber).
  const bundled = BUNDLED_CONTENT[websiteSlug] ??
    BUNDLED_CONTENT[catalogSlug];
  if (bundled) {
    const content = normalizeLogged(bundled, "bundled", websiteSlug);
    if (content && isFullContent(content)) {
      return { content, source: "bundled", draftPrivate };
    }
  }
  // 3) Salinan publik lama yang masih lengkap (transisi sebelum
  //    migrasi lockdown memangkasnya). Status draft di salinan
  //    publik tidak pernah dipakai.
  const keys = slugs.map((s) => `ide_bisnis_cms_${s.replaceAll("-", "_")}`);
  const pq = new URLSearchParams({
    select: "key,value",
    limit: "10",
  });
  pq.set(
    "or",
    `(${keys.map((k) => `key.eq.${k}`).join(",")},${
      keys.map((k) => `key.like.${k}_optimasi_*`).join(",")
    })`,
  );
  const pub = await serviceRest(`/rest/v1/site_content?${pq}`);
  if (pub.status === 200 && Array.isArray(pub.data)) {
    let best: { at: string; content: NormalizedContent } | null = null;
    for (const raw of pub.data as JsonRecord[]) {
      let value: unknown = raw.value;
      if (typeof value === "string") {
        try {
          value = JSON.parse(value);
        } catch {
          continue;
        }
      }
      const doc = (value && typeof value === "object" && !Array.isArray(value))
        ? value as JsonRecord
        : {};
      const status = typeof doc.status === "string"
        ? doc.status.toLowerCase()
        : "";
      if (status !== "tayang" && status !== "tampil" &&
          status !== "published") continue;
      const content = normalizeLogged(
        doc.content,
        "cms_public_legacy",
        String(raw.key ?? catalogSlug),
      );
      if (!content || !isFullContent(content)) continue;
      const at = typeof doc.updatedAt === "string" ? doc.updatedAt : "";
      if (!best || at >= best.at) best = { at, content };
    }
    if (best) {
      return { content: best.content, source: "cms_public_legacy", draftPrivate };
    }
  }
  return { content: null, source: null, draftPrivate };
}

async function resolveBlueprint(
  body: JsonRecord,
): Promise<ResolvedBlueprint | null> {
  const requestedKey = typeof body.blueprint_key === "string"
    ? body.blueprint_key
    : null;
  const requestedSlugRaw = typeof body.blueprint_slug === "string"
    ? body.blueprint_slug
    : null;
  if (requestedKey !== null && !BLUEPRINT_KEY_RE.test(requestedKey)) {
    return null;
  }
  if (requestedSlugRaw !== null && !SLUG_RE.test(requestedSlugRaw)) {
    return null;
  }
  if (!requestedKey && !requestedSlugRaw) return null;
  const requestedSlug = requestedSlugRaw
    ? stripRevisionSlug(requestedSlugRaw)
    : null;

  const catalog = await fetchCatalog();
  const known = (requestedKey ? aliasByKey(requestedKey) : undefined) ??
    (requestedSlug ? aliasBySlug(requestedSlug) : undefined);
  const entry = catalog.find((e) =>
    (requestedKey && e.key === requestedKey) ||
    (requestedSlug && stripRevisionSlug(e.slug) === requestedSlug) ||
    (requestedSlug &&
      catalogEntryAliases(e as unknown as Record<string, unknown>)
        .includes(requestedSlug)) ||
    (known && e.key === known.key)
  ) ?? null;
  if (requestedKey && entry && entry.key !== requestedKey) return null;
  if (
    requestedKey && known && known.key !== requestedKey &&
    requestedSlug
  ) return null;

  const key = entry?.key ?? known?.key ?? requestedKey;
  const catalogSlug = entry ? stripRevisionSlug(entry.slug) : known?.catalogSlug ?? requestedSlug;
  if (!key || !catalogSlug) return null;
  const websiteSlug = websiteSlugFor(key, catalogSlug, entry);

  const cacheKey = `${key}|${catalogSlug}`;
  const cached = contentCache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    // Entri katalog bisa berubah status/harga: pakai yang segar.
    return { ...cached.value, entry };
  }

  const { content, source, draftPrivate } = await loadContent(
    catalogSlug,
    websiteSlug,
  );
  // Draft CMS privat + katalog belum tampil = belum terbit,
  // isi lengkap tidak keluar untuk siapa pun. Katalog tampil
  // adalah keputusan terbit yang sah (versi tayang terakhir
  // tetap dilayani walau dokumen kembali draft di Control).
  const contentPublished = Boolean(content) &&
    !(draftPrivate && source !== "cms_private" && !catalogIsPublic(entry));
  const resolved: ResolvedBlueprint = {
    key,
    catalogSlug,
    websiteSlug,
    entry,
    content,
    contentSource: source,
    contentPublished,
    structure: content
      ? structureFromContent(content, (c, i) => itemKeyOf(key, c, i))
      : null,
  };
  contentCache.set(cacheKey, { at: Date.now(), value: resolved });
  return resolved;
}

/* --- Pesanan terverifikasi --- */

interface VerifiedOrder {
  blueprint_key: string;
  blueprint_slug: string;
  package_key: string;
}

async function verifiedOrders(gid: string): Promise<VerifiedOrder[]> {
  const q = new URLSearchParams({
    select: "blueprint_key,blueprint_slug,package_key",
    global_identity_id: `eq.${gid}`,
    status: "eq.terverifikasi",
    limit: "200",
  });
  const res = await serviceRest(`/rest/v1/ide_bisnis_orders?${q}`);
  if (res.status !== 200 || !Array.isArray(res.data)) {
    throw new Error("orders read failed");
  }
  return res.data as VerifiedOrder[];
}

function verifiedPackagesFor(
  orders: VerifiedOrder[],
  b: ResolvedBlueprint,
): string[] {
  return orders
    .filter((o) =>
      o.blueprint_key === b.key ||
      stripRevisionSlug(String(o.blueprint_slug ?? "")) === b.catalogSlug ||
      stripRevisionSlug(String(o.blueprint_slug ?? "")) === b.websiteSlug
    )
    .map((o) => String(o.package_key));
}

async function entitlementFor(gid: string, b: ResolvedBlueprint) {
  const orders = await verifiedOrders(gid);
  return decideEntitlement({
    authenticated: true,
    contentPublished: b.contentPublished,
    catalogEntry: b.entry,
    verifiedPackages: verifiedPackagesFor(orders, b),
  });
}

/* --- Baris milik pengguna --- */

const PROGRESS_COLUMNS =
  "blueprint_key,blueprint_slug,chapter_index,item_index,item_key,done,verified_at,updated_at";
const WORKSHEET_COLUMNS =
  "blueprint_key,blueprint_slug,field_key,chapter_index,value,data,updated_at";
const TEMPLATE_EDIT_COLUMNS =
  "blueprint_key,blueprint_slug,document_id,content,updated_at";

function withWebsiteSlug(row: JsonRecord): JsonRecord {
  const key = String(row.blueprint_key ?? "");
  const slug = String(row.blueprint_slug ?? "");
  return { ...row, website_slug: websiteSlugFor(key, slug) };
}

async function ownRows(
  table: string,
  columns: string,
  gid: string,
  blueprintKey?: string,
): Promise<JsonRecord[]> {
  const q = new URLSearchParams({
    select: columns,
    global_identity_id: `eq.${gid}`,
    order: table === "ide_bisnis_progress"
      ? "blueprint_key.asc,chapter_index.asc,item_index.asc"
      : table === "ide_bisnis_template_edits"
        ? "blueprint_key.asc,document_id.asc"
        : "blueprint_key.asc,chapter_index.asc,field_key.asc",
    limit: "1000",
  });
  if (blueprintKey) q.set("blueprint_key", `eq.${blueprintKey}`);
  const res = await serviceRest(`/rest/v1/${table}?${q}`);
  if (res.status !== 200 || !Array.isArray(res.data)) {
    throw new Error(`${table} read failed`);
  }
  return res.data as JsonRecord[];
}

async function getState(
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const hasFilter = body.blueprint_key !== undefined ||
    body.blueprint_slug !== undefined;
  const filter = hasFilter ? await resolveBlueprint(body) : undefined;
  if (filter === null) return fail("invalid_request", 400, origin);
  const [progress, worksheet, templateEdits, orders, catalog, favorites] =
    await Promise.all([
      ownRows("ide_bisnis_progress", PROGRESS_COLUMNS, gid, filter?.key),
      ownRows("ide_bisnis_worksheet_entries", WORKSHEET_COLUMNS, gid, filter?.key),
      ownRows("ide_bisnis_template_edits", TEMPLATE_EDIT_COLUMNS, gid, filter?.key),
      verifiedOrders(gid),
      fetchCatalog(),
      favoriteSlugs(gid),
    ]);
  const ownedKeys = new Set(orders.map((o) => o.blueprint_key));
  const entitlements: JsonRecord = {};
  const addEntitlement = (
    key: string,
    catalogSlug: string,
    entry: CatalogEntry | null,
    structure: ContentStructure | null,
  ) => {
    const websiteSlug = websiteSlugFor(key, catalogSlug, entry);
    const packages = orders
      .filter((o) => o.blueprint_key === key)
      .map((o) => String(o.package_key));
    entitlements[key] = {
      blueprint_slug: catalogSlug,
      website_slug: websiteSlug,
      owned: ownedKeys.has(key),
      // Paket milik tertinggi menurut rank template bersama
      // (warisan blueprint_app di atas Blueprint Saja).
      owned_package: [...packages]
        .filter((pkg) => pkg in PACKAGE_RANK)
        .sort((a, b) => (PACKAGE_RANK[b] ?? 0) - (PACKAGE_RANK[a] ?? 0))[0] ??
        null,
      free: freePackages(entry).length > 0,
      free_packages: freePackages(entry),
      free_chapters: FREE_CHAPTERS,
      chapter_count: structure?.checklistCounts.length ??
        (typeof entry?.chapterCount === "number" ? entry.chapterCount : null),
      checklist_counts: structure?.checklistCounts ?? null,
    };
  };
  for (const entry of catalog) {
    if (catalogIsPublic(entry) || ownedKeys.has(entry.key)) {
      addEntitlement(
        entry.key,
        stripRevisionSlug(entry.slug),
        entry,
        filter?.key === entry.key ? filter.structure : null,
      );
    }
  }
  /* Tanpa ghost entitlement: blueprint alias yang tidak ada di
     katalog (dan tidak dimiliki) TIDAK dimunculkan. Filter eksplisit
     hanya ditambah bila pembeli memang pemilik terverifikasi
     (mis. entri katalog sudah dicabut sesudah pembelian). */
  if (filter && !entitlements[filter.key] && ownedKeys.has(filter.key)) {
    addEntitlement(filter.key, filter.catalogSlug, filter.entry, filter.structure);
  }
  return json({
    ok: true,
    progress: progress.map(withWebsiteSlug),
    worksheet: worksheet.map(withWebsiteSlug),
    template_edits: templateEdits.map(withWebsiteSlug),
    owned_blueprint_keys: [...ownedKeys],
    favorites,
    entitlements,
  }, 200, origin);
}

/* Favorit server per akun (ide_bisnis_favorites, migrasi audit
   aliran DB). Tabel belum ada (deploy Edge mendahului migrasi)
   -> daftar kosong, client memakai salinan lokalnya; toggle
   gagal jujur 503 supaya client tahu belum tersimpan server. */
async function favoriteSlugs(gid: string): Promise<string[]> {
  const q = new URLSearchParams({
    select: "blueprint_key,blueprint_slug",
    global_identity_id: `eq.${gid}`,
    order: "created_at.desc",
    limit: "200",
  });
  const res = await serviceRest(`/rest/v1/ide_bisnis_favorites?${q}`);
  if (res.status !== 200 || !Array.isArray(res.data)) return [];
  return (res.data as JsonRecord[]).map((r) =>
    websiteSlugFor(String(r.blueprint_key ?? ""), String(r.blueprint_slug ?? ""))
  );
}

async function toggleFavorite(
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const b = await resolveBlueprint(body);
  if (!b) return fail("invalid_request", 400, origin);
  if (typeof body.favorite !== "boolean") {
    return fail("invalid_request", 400, origin);
  }
  if (body.favorite) {
    const res = await serviceRest(
      "/rest/v1/ide_bisnis_favorites?on_conflict=global_identity_id,blueprint_key",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify([{
          global_identity_id: gid,
          blueprint_key: b.key,
          blueprint_slug: b.catalogSlug,
        }]),
      },
    );
    if (res.status !== 200 && res.status !== 201) {
      return fail("favorites_unavailable", 503, origin);
    }
  } else {
    const q = new URLSearchParams({
      global_identity_id: `eq.${gid}`,
      blueprint_key: `eq.${b.key}`,
    });
    const res = await serviceRest(`/rest/v1/ide_bisnis_favorites?${q}`, {
      method: "DELETE",
    });
    if (res.status !== 200 && res.status !== 204) {
      return fail("favorites_unavailable", 503, origin);
    }
  }
  return json({
    ok: true,
    favorite: body.favorite,
    favorites: await favoriteSlugs(gid),
  }, 200, origin);
}

/* Isi lengkap hanya untuk yang berhak; penolakan tidak membawa
   sepotong pun isi Bab 3+/SOP lengkap. */
async function getPaidContent(
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const b = await resolveBlueprint(body);
  if (!b) return fail("invalid_request", 400, origin);
  if (!b.content) {
    return fail("content_not_available", 404, origin, {
      blueprint_key: b.key,
      website_slug: b.websiteSlug,
    });
  }
  const decision = await entitlementFor(gid, b);
  const entitlement = {
    materi: decision.materi,
    sop_full: decision.sopFull,
    free: decision.free,
    free_packages: decision.freePackages,
    owned_package: decision.ownedPackage,
  };
  if (!decision.materi) {
    return fail(decision.reason, 403, origin, {
      blueprint_key: b.key,
      blueprint_slug: b.catalogSlug,
      website_slug: b.websiteSlug,
      entitlement,
    });
  }
  return json({
    ok: true,
    blueprint_key: b.key,
    blueprint_slug: b.catalogSlug,
    website_slug: b.websiteSlug,
    source: b.contentSource,
    entitlement,
    chapters: b.content.chapters,
    worksheet: b.content.worksheet,
    sop: decision.sopFull
      ? b.content.sop
      : pruneSopToSample(b.content.sop),
  }, 200, origin);
}

/* --- Worksheet + checklist --- */

interface LearningState {
  doneSet: Set<string>;
  values: Map<string, string>;
}

async function learningState(
  gid: string,
  b: ResolvedBlueprint,
): Promise<LearningState> {
  const [progress, worksheet] = await Promise.all([
    ownRows("ide_bisnis_progress", PROGRESS_COLUMNS, gid, b.key),
    ownRows("ide_bisnis_worksheet_entries", WORKSHEET_COLUMNS, gid, b.key),
  ]);
  return {
    doneSet: new Set(
      progress.filter((r) => r.done === true).map((r) => String(r.item_key)),
    ),
    values: new Map(
      worksheet.map((r) => [String(r.field_key), String(r.value ?? "")]),
    ),
  };
}

function itemVerified(
  b: ResolvedBlueprint,
  state: LearningState,
  chapter: number,
  item: number,
): boolean {
  if (!state.doneSet.has(itemKeyOf(b.key, chapter, item))) return false;
  const required = b.structure?.requiredByItem.get(`${chapter}-${item}`) ?? [];
  return required.every((f) => (state.values.get(f) ?? "").trim());
}

/* Poin prasyarat yang mengunci satu poin checklist: poin belum
   terverifikasi paling awal sebelumnya (bab sebelumnya / poin
   lebih awal bab yang sama); null = gerbang terbuka. */
function prerequisitePoint(
  b: ResolvedBlueprint,
  state: LearningState,
  chapter: number,
  item: number,
): { chapter: number; item: number } | null {
  return checklistPrerequisite(
    b.structure?.checklistCounts ?? [],
    (c, j) => itemVerified(b, state, c, j),
    chapter,
    item,
  );
}

function checklistLocked(
  origin: string | null,
  prereq: { chapter: number; item: number },
): Response {
  return fail("checklist_locked", 409, origin, {
    prerequisite_chapter: prereq.chapter + 1,
    prerequisite_item: prereq.item + 1,
  });
}

async function saveWorksheet(
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const b = await resolveBlueprint(body);
  if (!b) return fail("invalid_request", 400, origin);
  if (!b.structure || b.structure.fieldChapter.size === 0) {
    return fail("worksheet_not_available", 409, origin);
  }
  if (
    !Array.isArray(body.entries) || body.entries.length < 1 ||
    body.entries.length > MAX_ENTRIES
  ) {
    return fail("invalid_request", 400, origin);
  }
  const entries: {
    field: string;
    chapter: number;
    value: string;
    data: JsonRecord;
  }[] = [];
  const seen = new Set<string>();
  for (const raw of body.entries as unknown[]) {
    const e = (raw && typeof raw === "object" && !Array.isArray(raw))
      ? raw as JsonRecord
      : {};
    const field = typeof e.field_key === "string" ? e.field_key : "";
    const chapter = b.structure.fieldChapter.get(field);
    if (
      chapter === undefined || seen.has(field) ||
      typeof e.value !== "string" || e.value.length > MAX_VALUE_CHARS
    ) {
      return fail("invalid_request", 400, origin);
    }
    const data = e.data === undefined ? {} : e.data;
    if (
      !data || typeof data !== "object" || Array.isArray(data) ||
      JSON.stringify(data).length > 4000
    ) {
      return fail("invalid_request", 400, origin);
    }
    seen.add(field);
    entries.push({
      field,
      chapter,
      value: e.value.trim(),
      data: data as JsonRecord,
    });
  }

  // Gerbang bab berbayar + berurutan per poin untuk isian terisi;
  // kosong = hapus, selalu boleh. Blueprint gratis yang masuk
  // ikut terbuka materinya, step checklist tetap berurutan.
  const filled = entries.filter((e) => e.value);
  if (filled.some((e) => e.chapter >= FREE_CHAPTERS)) {
    const decision = await entitlementFor(gid, b);
    if (!decision.materi) return fail("not_owned", 403, origin);
  }
  if (filled.length > 0) {
    const state = await learningState(gid, b);
    /* Poin yang sudah terverifikasi sebelum simpan ini tidak
       terkunci (edit isian poin selesai tetap boleh walau poin
       sebelumnya belakangan dibatalkan). Dinilai sebelum isian
       baru diterapkan, supaya mengisi ulang kolom inti poin
       yang belum terverifikasi tidak melompati gerbang. */
    const verifiedBefore = new Set(
      filled
        .map((e) => b.structure?.fieldItem.get(e.field))
        .filter((p): p is { chapter: number; item: number } => Boolean(p))
        .filter((p) => itemVerified(b, state, p.chapter, p.item))
        .map((p) => `${p.chapter}-${p.item}`),
    );
    for (const e of filled) state.values.set(e.field, e.value);
    for (const e of filled) {
      const point = b.structure?.fieldItem.get(e.field);
      if (!point) continue;
      if (verifiedBefore.has(`${point.chapter}-${point.item}`)) continue;
      const prereq = prerequisitePoint(b, state, point.chapter, point.item);
      if (prereq !== null) return checklistLocked(origin, prereq);
    }
  }

  const now = new Date().toISOString();
  const upserts = filled.map((e) => ({
    global_identity_id: gid,
    blueprint_key: b.key,
    blueprint_slug: b.catalogSlug,
    field_key: e.field,
    chapter_index: e.chapter,
    value: e.value,
    data: e.data,
    updated_at: now,
  }));
  let savedRows: JsonRecord[] = [];
  if (upserts.length > 0) {
    const res = await serviceRest(
      "/rest/v1/ide_bisnis_worksheet_entries" +
        `?on_conflict=global_identity_id,blueprint_key,field_key&select=${WORKSHEET_COLUMNS}`,
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify(upserts),
      },
    );
    if ((res.status !== 200 && res.status !== 201) || !Array.isArray(res.data)) {
      console.error(`ide-bisnis-learning save worksheet gagal: HTTP ${res.status}`);
      return fail("server_error", 500, origin);
    }
    savedRows = res.data as JsonRecord[];
  }

  const cleared = entries.filter((e) => !e.value);
  let deleted = 0;
  if (cleared.length > 0) {
    const q = new URLSearchParams({
      global_identity_id: `eq.${gid}`,
      blueprint_key: `eq.${b.key}`,
      field_key: `in.(${cleared.map((e) => e.field).join(",")})`,
      select: "field_key",
    });
    const res = await serviceRest(
      `/rest/v1/ide_bisnis_worksheet_entries?${q}`,
      { method: "DELETE", headers: { Prefer: "return=representation" } },
    );
    if (res.status !== 200 || !Array.isArray(res.data)) {
      console.error(`ide-bisnis-learning hapus worksheet gagal: HTTP ${res.status}`);
      return fail("server_error", 500, origin);
    }
    deleted = res.data.length;
  }

  const unverified = [...new Set(
    cleared
      .map((e) => b.structure?.requiredFieldItem.get(e.field))
      .filter((k): k is string => Boolean(k)),
  )];
  if (unverified.length > 0) {
    const q = new URLSearchParams({
      global_identity_id: `eq.${gid}`,
      blueprint_key: `eq.${b.key}`,
      item_key: `in.(${unverified.join(",")})`,
      done: "eq.true",
    });
    const res = await serviceRest(`/rest/v1/ide_bisnis_progress?${q}`, {
      method: "PATCH",
      body: JSON.stringify({ done: false, verified_at: null, updated_at: now }),
    });
    if (res.status !== 200 && res.status !== 204) {
      console.error(`ide-bisnis-learning unverify otomatis gagal: HTTP ${res.status}`);
      return fail("server_error", 500, origin);
    }
  }

  return json({
    ok: true,
    saved: savedRows.length,
    deleted,
    unverified_item_keys: unverified,
    worksheet: savedRows.map(withWebsiteSlug),
  }, 200, origin);
}

function parseItem(
  b: ResolvedBlueprint,
  body: JsonRecord,
): { chapter: number; item: number; itemKey: string } | null {
  const counts = b.structure?.checklistCounts;
  if (!counts) return null;
  let chapter = -1;
  let item = -1;
  if (typeof body.item_key === "string") {
    const m = /^(v2-)?bab(\d+)-(\d+)$/.exec(body.item_key);
    if (!m) return null;
    chapter = Number(m[2]) - 1;
    item = Number(m[3]) - 1;
    if (body.item_key !== itemKeyOf(b.key, chapter, item)) return null;
  } else if (
    Number.isInteger(body.chapter_index) && Number.isInteger(body.item_index)
  ) {
    chapter = body.chapter_index as number;
    item = body.item_index as number;
  } else {
    return null;
  }
  if (
    chapter < 0 || chapter >= counts.length ||
    item < 0 || item >= (counts[chapter] ?? 0)
  ) return null;
  return { chapter, item, itemKey: itemKeyOf(b.key, chapter, item) };
}

async function upsertProgress(
  gid: string,
  b: ResolvedBlueprint,
  chapter: number,
  item: number,
  itemKey: string,
  done: boolean,
): Promise<JsonRecord> {
  const now = new Date().toISOString();
  const res = await serviceRest(
    "/rest/v1/ide_bisnis_progress" +
      `?on_conflict=global_identity_id,blueprint_key,item_key&select=${PROGRESS_COLUMNS}`,
    {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({
        global_identity_id: gid,
        blueprint_key: b.key,
        blueprint_slug: b.catalogSlug,
        chapter_index: chapter,
        item_index: item,
        item_key: itemKey,
        done,
        verified_at: done ? now : null,
        updated_at: now,
      }),
    },
  );
  if (
    (res.status !== 200 && res.status !== 201) ||
    !Array.isArray(res.data) || !res.data[0]
  ) {
    throw new Error(`progress upsert failed HTTP ${res.status}`);
  }
  return withWebsiteSlug(res.data[0] as JsonRecord);
}

async function verifyChecklist(
  body: JsonRecord,
  gid: string,
  origin: string | null,
  done: boolean,
): Promise<Response> {
  const b = await resolveBlueprint(body);
  if (!b) return fail("invalid_request", 400, origin);
  const parsed = parseItem(b, body);
  if (!parsed) return fail("invalid_request", 400, origin);
  const { chapter, item, itemKey } = parsed;

  if (done) {
    if (chapter >= FREE_CHAPTERS) {
      const decision = await entitlementFor(gid, b);
      if (!decision.materi) return fail("not_owned", 403, origin);
    }
    const state = await learningState(gid, b);
    /* Berurutan per poin, termasuk dalam bab yang sama. Poin
       yang sudah terverifikasi tidak terkunci (verify ulang
       idempoten; data lama tidak berurutan tetap sah). */
    if (!itemVerified(b, state, chapter, item)) {
      const prereq = prerequisitePoint(b, state, chapter, item);
      if (prereq !== null) return checklistLocked(origin, prereq);
    }
    const required = b.structure?.requiredByItem.get(`${chapter}-${item}`) ?? [];
    const missing = required.filter((f) => !(state.values.get(f) ?? "").trim());
    if (missing.length > 0) {
      return fail("worksheet_incomplete", 409, origin, {
        missing_fields: missing,
      });
    }
  }
  const progress = await upsertProgress(gid, b, chapter, item, itemKey, done);
  return json({ ok: true, progress }, 200, origin);
}

/* --- Salinan edit Template SOP --- */

interface TemplateEditContent {
  title: string;
  purpose: string;
  useWhen: string;
  sections: { heading: string; items: string[] }[];
}

function trimmedText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

function parseTemplateEditContent(value: unknown): TemplateEditContent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as JsonRecord;
  const title = trimmedText(row.title, 200);
  const purpose = trimmedText(row.purpose, 1000);
  const useWhen = trimmedText(row.useWhen, 1000);
  if (!title || !purpose || !useWhen) return null;
  if (
    !Array.isArray(row.sections) || row.sections.length < 1 ||
    row.sections.length > 30
  ) return null;
  /* Batas total huruf selaras kuota DB (256 KiB/baris): penolakan
     terjadi sebelum DB, bukan sesudah upsert gagal. */
  let totalChars = title.length + purpose.length + useWhen.length;
  const sections: TemplateEditContent["sections"] = [];
  for (const rawSection of row.sections as unknown[]) {
    if (!rawSection || typeof rawSection !== "object" ||
        Array.isArray(rawSection)) return null;
    const section = rawSection as JsonRecord;
    const heading = trimmedText(section.heading, 200);
    if (!heading) return null;
    if (
      !Array.isArray(section.items) || section.items.length < 1 ||
      section.items.length > 60
    ) return null;
    totalChars += heading.length;
    if (totalChars > 200_000) return null;
    const items: string[] = [];
    for (const rawItem of section.items as unknown[]) {
      const item = trimmedText(rawItem, 2000);
      if (!item) return null;
      totalChars += item.length;
      if (totalChars > 200_000) return null;
      items.push(item);
    }
    sections.push({ heading, items });
  }
  return { title, purpose, useWhen, sections };
}

async function parseTemplateTarget(
  body: JsonRecord,
): Promise<{ b: ResolvedBlueprint; documentId: string } | null> {
  const b = await resolveBlueprint(body);
  const documentId = typeof body.document_id === "string"
    ? body.document_id
    : "";
  if (!b || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(documentId)) return null;
  return { b, documentId };
}

async function saveTemplateEdit(
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const target = await parseTemplateTarget(body);
  if (!target) return fail("invalid_request", 400, origin);
  const content = parseTemplateEditContent(body.content);
  if (!content) return fail("invalid_request", 400, origin);
  const decision = await entitlementFor(gid, target.b);
  if (!decision.sopFull) return fail("template_not_owned", 403, origin);
  /* document_id wajib dokumen SOP nyata blueprint itu (struktur
     efektif server), bukan sekadar pola regex: id karangan
     adalah celah kuota salinan. Konten tidak terbaca = tolak. */
  const knownDocIds = new Set(
    (target.b.content?.sop ?? [])
      .map((doc) => (typeof doc.id === "string" ? doc.id : ""))
      .filter(Boolean),
  );
  if (!knownDocIds.has(target.documentId)) {
    return fail("invalid_request", 400, origin);
  }
  const now = new Date().toISOString();
  const res = await serviceRest(
    "/rest/v1/ide_bisnis_template_edits" +
      "?on_conflict=global_identity_id,blueprint_key,document_id" +
      `&select=${TEMPLATE_EDIT_COLUMNS}`,
    {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({
        global_identity_id: gid,
        blueprint_key: target.b.key,
        blueprint_slug: target.b.catalogSlug,
        document_id: target.documentId,
        content,
        updated_at: now,
      }),
    },
  );
  if (
    (res.status !== 200 && res.status !== 201) ||
    !Array.isArray(res.data) || !res.data[0]
  ) {
    if (JSON.stringify(res.data ?? "").includes("template_edit_quota_exceeded")) {
      return fail("template_edit_quota_exceeded", 409, origin);
    }
    console.error(`ide-bisnis-learning save template edit gagal: HTTP ${res.status}`);
    return fail("server_error", 500, origin);
  }
  return json({
    ok: true,
    template_edit: withWebsiteSlug(res.data[0] as JsonRecord),
  }, 200, origin);
}

async function resetTemplateEdit(
  body: JsonRecord,
  gid: string,
  origin: string | null,
): Promise<Response> {
  const target = await parseTemplateTarget(body);
  if (!target) return fail("invalid_request", 400, origin);
  const decision = await entitlementFor(gid, target.b);
  if (!decision.sopFull) return fail("template_not_owned", 403, origin);
  const q = new URLSearchParams({
    global_identity_id: `eq.${gid}`,
    blueprint_key: `eq.${target.b.key}`,
    document_id: `eq.${target.documentId}`,
    select: "document_id",
  });
  const res = await serviceRest(
    `/rest/v1/ide_bisnis_template_edits?${q}`,
    { method: "DELETE", headers: { Prefer: "return=representation" } },
  );
  if (res.status !== 200 || !Array.isArray(res.data)) {
    console.error(`ide-bisnis-learning reset template edit gagal: HTTP ${res.status}`);
    return fail("server_error", 500, origin);
  }
  return json({ ok: true, deleted: res.data.length }, 200, origin);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (req.method !== "POST") return fail("method_not_allowed", 405, origin);
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return fail("origin_not_allowed", 403, origin);
  }
  if (!SB_URL || !SB_ANON || !SB_SERVICE) {
    return fail("server_error", 500, origin);
  }

  const auth = req.headers.get("authorization") || "";
  const userJwt = auth.toLowerCase().startsWith("bearer ")
    ? auth.slice(7).trim()
    : "";
  if (!userJwt) return fail("no_session", 401, origin);

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) return fail("body_too_large", 413, origin);
  let body: JsonRecord;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return fail("body_too_large", 413, origin);
    body = JSON.parse(text) as JsonRecord;
  } catch {
    return fail("invalid_body", 400, origin);
  }

  try {
    const gid = await sessionGid(userJwt);
    if (!gid) return fail("not_signed_in", 401, origin);
    switch (body.action) {
      case "get_state":
        return await getState(body, gid, origin);
      case "get_paid_content":
        return await getPaidContent(body, gid, origin);
      case "save_worksheet":
        return await saveWorksheet(body, gid, origin);
      case "verify_checklist":
        return await verifyChecklist(body, gid, origin, true);
      case "unverify_checklist":
        return await verifyChecklist(body, gid, origin, false);
      case "save_template_edit":
        return await saveTemplateEdit(body, gid, origin);
      case "reset_template_edit":
        return await resetTemplateEdit(body, gid, origin);
      case "toggle_favorite":
        return await toggleFavorite(body, gid, origin);
      default:
        return fail("invalid_request", 400, origin);
    }
  } catch (e) {
    console.error(
      `ide-bisnis-learning: ${e instanceof Error ? e.message : "error"}`,
    );
    return fail("server_error", 500, origin);
  }
});
