/* Harness regresi bootstrap per menu Control (mock fetch, TANPA data
   produksi). Jalankan per skenario (proses segar = cache kosong):
     bun scripts/test-bootstrap-units.ts <skenario>
   Skenario: urutan | manual | tombol | sinkronisasi | ringkas-tulis
   Keluar 0 bila semua assert skenario lolos, 1 bila ada yang gagal. */
import { readFileSync } from "node:fs";

type Row = Record<string, unknown>;

/* ---------- database mock ---------- */
const siteDb = new Map<string, unknown>([
  ["hardware", { items: ["hardware"] }],
  ["services", { items: ["services"] }],
  ["ide_bisnis_catalog", { items: [{ slug: "kopi" }] }],
  ["artikel", { items: [{ title: "Artikel Asli" }] }],
  ["site", { name: "Kasir Solo" }],
  ["legal_documents", { docs: {} }],
  ["ide_bisnis_cms_kopi", { slug: "kopi", chapters: 3 }],
  ["ide_bisnis_cms_teh", { slug: "teh", chapters: 2 }],
  ["koleksi_aneh", { catatan: "tanpa modul" }],
]);
const settingsDb = new Map<string, unknown>([
  ["referral_config", { tiers: [{ nama: "Bronze" }] }],
  ["ai_providers", []],
  ["biz_info", { nama: "PT Mesin Kasir Solo" }],
]);

const tableRows: Record<string, Row[]> = {
  products: [{
    id: "p1", app_type: "kaki5", name: "Kaki Lima", tagline: "Kasir",
    price_label: "Rp100rb", image_url: "https://img/p1.png",
    status: "live", visible: true, active: true,
  }],
  product_requests: [{
    id: "r1", status: "baru", nama_kebutuhan: "Butuh kasir", nama: "Budi",
  }],
  grow_up_research_keywords: [{
    id: "k1", kategori: "usaha", frasa: "usaha sampingan", aktif: true,
  }],
  product_share_events: [{
    id: "e1", item_type: "product", item_slug: "kaki5",
    item_name: "Kaki Lima", created_at: "2026-12-25T00:00:00Z",
  }],
  ide_bisnis_cms_documents: [{
    id: "d1", slug: "kopi", title: "Kopi", status: "terbit",
    meta: { image_url: "https://img/kopi.png" },
    created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-02T00:00:00Z",
  }],
};

const SLIM_SELECTS = new Set([
  "id,status,visible,active",
  "id,app_type,nama_usaha,nama_pemilik,kabkota,provinsi,created_at,license_status,status,price_paid",
  "id,app_type,plan,status,created_at",
  "id,last_seen",
  "id,created_at,buyer_name,blueprint_slug,package_key,amount,payment_method,status,referral_fee",
  "id,status,kategori",
  "id,status,tier,is_mitra",
  "id,amount_rupiah,status,created_at",
  "id,created_at",
  "id,app_type,is_test",
  "id,status,nama_kebutuhan,nama",
  "id,status",
  "id,slug,title,status,created_at,updated_at",
  "id",
  "id,is_read",
]);

let slimDelayMs = 0;
const queryLog: string[] = [];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function project(row: Row, select: string): Row {
  if (select === "*") return { ...row };
  const out: Row = {};
  for (const col of select.split(",")) {
    if (col in row) out[col] = row[col];
  }
  return out;
}

function keyRows(db: Map<string, unknown>, path: string, select: string): Row[] {
  const eq = /[?&]key=eq\.([^&]+)/.exec(path)?.[1];
  const inList = /[?&]key=in\.\(([^)]*)\)/.exec(path)?.[1];
  const like = /[?&]key=like\.([^&]+)/.exec(path)?.[1];
  let keys: string[];
  if (eq) keys = [decodeURIComponent(eq)];
  else if (inList) keys = inList.split(",").filter(Boolean);
  else if (like) {
    const prefix = decodeURIComponent(like).replace(/%$/, "").replace(/\*$/, "");
    keys = [...db.keys()].filter((k) => k.startsWith(prefix));
  } else keys = [...db.keys()];
  return keys
    .filter((k) => db.has(k))
    .map((k) => project(
      { key: k, value: db.get(k), updated_at: "2026-12-25T00:00:00Z" },
      select,
    ));
}

async function handleRest(method: string, path: string, data: unknown): Promise<unknown> {
  const table = /^\/rest\/v1\/([a-z_]+)/.exec(path)?.[1] ?? "";
  const select = decodeURIComponent(/[?&]select=([^&]+)/.exec(path)?.[1] ?? "*");
  if (method === "GET") {
    queryLog.push(path);
    if (slimDelayMs && SLIM_SELECTS.has(select)) await sleep(slimDelayMs);
    if (table === "site_content") return keyRows(siteDb, path, select);
    if (table === "settings") return keyRows(settingsDb, path, select);
    let rows = tableRows[table] ?? [{ id: `${table}-1`, status: "aktif" }];
    const slugEq = /[?&]slug=eq\.([^&]+)/.exec(path)?.[1];
    if (slugEq) rows = rows.filter((r) => r.slug === decodeURIComponent(slugEq));
    return rows.map((r) => project(r, select));
  }
  /* Tulis mock: terapkan ke database mock saja. */
  queryLog.push(`${method} ${path}`);
  const patch = (data ?? {}) as Row;
  if (table === "product_requests") {
    const row = tableRows.product_requests![0]!;
    Object.assign(row, patch);
    return [{ ...row }];
  }
  if (table === "site_content" || table === "settings") {
    const db = table === "site_content" ? siteDb : settingsDb;
    const eq = /[?&]key=eq\.([^&]+)/.exec(path)?.[1];
    const bodyRows = (Array.isArray(data) ? data : [data]) as Row[];
    for (const r of bodyRows) {
      const k = String(r.key ?? (eq ? decodeURIComponent(eq) : ""));
      if (k && "value" in r) db.set(k, r.value);
    }
    return bodyRows;
  }
  return Array.isArray(data) ? data : [data];
}

globalThis.fetch = (async (url: string, init?: { body?: string }) => {
  const respond = (body: unknown) => ({
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
  if (url === "/api/token") {
    return respond({ token: "mock", expiresAt: Date.now() + 3600_000 });
  }
  if (url === "/api/rest") {
    const req = JSON.parse(init?.body ?? "{}") as {
      method: string; path: string; data?: unknown;
    };
    return respond(await handleRest(req.method, req.path, req.data));
  }
  throw new Error(`fetch mock tidak kenal: ${url}`);
}) as typeof fetch;

/* ---------- bantu assert ---------- */
let failures = 0;
function check(label: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "LULUS" : "GAGAL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

const apiModule = await import("../design-src/api.ts");
const { api, controlMenuUnits, ensureControlUnits, markAllControlDirty, refreshControlData } =
  apiModule;

/* Gerbang render App.tsx (unitLoaded/scopeLoaded) ditiru persis. */
function scopeLoaded(scope: string, loadedUnits: string[]): boolean {
  const unitLoaded = (unit: string): boolean =>
    loadedUnits.includes(unit) ||
    (unit.endsWith("@ringkas") && loadedUnits.includes(unit.slice(0, -8)));
  return controlMenuUnits(scope).every(unitLoaded);
}

const scenario = process.argv[2] ?? "";

if (scenario === "urutan") {
  /* P1-1: Analitik -> Pengaturan -> Katalog tidak boleh macet. */
  let boot = await api.controlBootstrap("analitik");
  check("analitik termuat", scopeLoaded("analitik", boot.loadedUnits));
  boot = await api.controlBootstrap("pengaturan");
  check("pengaturan termuat", scopeLoaded("pengaturan", boot.loadedUnits));
  const before = queryLog.length;
  boot = await api.controlBootstrap("katalog");
  check("katalog termuat sesudah pengaturan (gerbang render)",
    scopeLoaded("katalog", boot.loadedUnits),
    `loadedUnits katalog kurang: ${controlMenuUnits("katalog").filter((u) => !boot.loadedUnits.includes(u)).join(",") || "-"}`);
  const referral = boot.data.settings!.find((r) => r.key === "referral_config");
  check("referral_config ada nilainya", Boolean(referral && "value" in referral));
  const product = boot.data.products![0]!;
  check("produk lengkap (name/harga/gambar)",
    product.name === "Kaki Lima" && product.price_label === "Rp100rb" &&
    product.image_url === "https://img/p1.png");
  console.log(`query katalog: ${queryLog.length - before}`);
  /* Arah sebaliknya pola yang sama: ai_providers dari grup pengaturan
     harus memuaskan menu Konten/Agent tanpa macet. */
  boot = await api.controlBootstrap("konten");
  check("konten termuat (settings:ai_providers dari grup)",
    scopeLoaded("konten", boot.loadedUnits));
  boot = await api.controlBootstrap("agent");
  check("agent termuat", scopeLoaded("agent", boot.loadedUnits));
} else if (scenario === "urutan-ai") {
  /* Pola P1-1 yang sama: ai_providers termuat lewat grup Pengaturan
     harus memuaskan menu Konten (settings:ai_providers) tanpa macet. */
  let boot = await api.controlBootstrap("pengaturan");
  check("pengaturan termuat", scopeLoaded("pengaturan", boot.loadedUnits));
  boot = await api.controlBootstrap("konten");
  check("konten termuat sesudah pengaturan (gerbang render)",
    scopeLoaded("konten", boot.loadedUnits),
    `kurang: ${controlMenuUnits("konten").filter((u) => !boot.loadedUnits.includes(u)).join(",") || "-"}`);
  boot = await api.controlBootstrap("analitik");
  check("analitik termuat sesudahnya", scopeLoaded("analitik", boot.loadedUnits));
} else if (scenario === "manual") {
  /* P1-2: muat ulang manual, respons ringkas dilambatkan. */
  await api.controlBootstrap("analitik");
  await api.controlBootstrap("pengaturan");
  await api.controlBootstrap("katalog");
  await api.controlBootstrap("konten");
  await api.controlBootstrap("sinkronisasi");
  await api.controlBootstrap("growup");
  await api.controlBootstrap("pembagian");
  const loadedBefore = (await api.controlBootstrap("katalog")).loadedUnits.length;
  queryLog.length = 0;
  slimDelayMs = 60;
  markAllControlDirty();
  const boot = await api.controlBootstrap("katalog");
  slimDelayMs = 0;
  const product = boot.data.products![0]!;
  check("produk tetap lengkap sesudah muat ulang manual",
    product.name === "Kaki Lima" && product.price_label === "Rp100rb" &&
    product.image_url === "https://img/p1.png",
    `name=${String(product.name)} price_label=${String(product.price_label)}`);
  const productQueries = queryLog.filter((q) => q.startsWith("/rest/v1/products?"));
  check("products ditarik sekali saja", productQueries.length === 1,
    `${productQueries.length} query`);
  const catalogKeyQueries = queryLog.filter((q) =>
    q.includes("site_content") && q.includes("ide_bisnis_catalog"));
  check("ide_bisnis_catalog ditarik sekali saja", catalogKeyQueries.length === 1,
    `${catalogKeyQueries.length} query`);
  const referralQueries = queryLog.filter((q) =>
    q.includes("settings") && q.includes("referral_config"));
  check("referral_config ditarik sekali saja", referralQueries.length === 1,
    `${referralQueries.length} query`);
  const aiQueries = queryLog.filter((q) =>
    q.includes("settings") && q.includes("ai_providers"));
  check("ai_providers ditarik sekali saja (grup+key tidak dobel)",
    aiQueries.length === 1, `${aiQueries.length} query`);
  console.log(`unit termuat sebelum muat ulang: ${loadedBefore}`);
  console.log(`JUMLAH QUERY MUAT ULANG MANUAL: ${queryLog.length}`);
  for (const q of queryLog) console.log(`  ${q}`);
} else if (scenario === "tombol") {
  /* P2-1: dua tombol Muat ulang menarik unitnya (bukan toast palsu). */
  const appSource = readFileSync(new URL("../design-src/App.tsx", import.meta.url), "utf8");
  check("tombol kata kunci GrowUp menyebut unitnya di App.tsx",
    appSource.includes('ctx.refresh(["grow_up_research_keywords"])'));
  check("tombol Pembagian menyebut unit menunya di App.tsx",
    appSource.includes('ctx.refresh(controlMenuUnits("pembagian"))'));

  let scope = "growup";
  let last: Awaited<ReturnType<typeof api.controlBootstrap>> | null = null;
  const fakeQueryClient = {
    invalidateQueries: async () => { last = await api.controlBootstrap(scope); },
  };
  await api.controlBootstrap("growup");
  tableRows.grow_up_research_keywords![0]!.frasa = "usaha rumahan baru";
  queryLog.length = 0;
  await refreshControlData(fakeQueryClient, ["grow_up_research_keywords"]);
  check("refresh kata kunci menarik query-nya",
    queryLog.some((q) => q.startsWith("/rest/v1/grow_up_research_keywords?")),
    `${queryLog.length} query`);
  check("frasa kata kunci ikut segar",
    last!.data.grow_up_research_keywords![0]!.frasa === "usaha rumahan baru");

  scope = "pembagian";
  await api.controlBootstrap("pembagian");
  tableRows.product_share_events![0]!.item_name = "Kaki Lima Baru";
  queryLog.length = 0;
  await refreshControlData(fakeQueryClient, controlMenuUnits("pembagian"));
  check("refresh pembagian menarik product_share_events",
    queryLog.some((q) => q.startsWith("/rest/v1/product_share_events?")),
    `${queryLog.length} query`);
  check("data pembagian ikut segar",
    last!.data.product_share_events![0]!.item_name === "Kaki Lima Baru");
} else if (scenario === "sinkronisasi") {
  /* P2-4: placeholder Status Data tidak dianggap termuat. */
  const boot = await api.controlBootstrap("sinkronisasi");
  check("sinkronisasi termuat", scopeLoaded("sinkronisasi", boot.loadedUnits));
  queryLog.length = 0;
  const fresh = await ensureControlUnits(["site:artikel"]);
  check("site:artikel tetap menarik nilai asli sesudah Status Data",
    queryLog.some((q) => q.includes("site_content") && q.includes("key=eq.artikel")),
    `${queryLog.length} query`);
  const artikel = fresh.data.site_content!.find((r) => r.key === "artikel");
  const value = artikel?.value as { items?: { title?: string }[] } | undefined;
  check("nilai artikel asli sampai", value?.items?.[0]?.title === "Artikel Asli");
} else if (scenario === "ringkas-tulis") {
  /* P2-2: tulisan dari scope ringkas menyegarkan data ringkas. */
  let boot = await api.controlBootstrap("analitik");
  check("request awal status baru",
    boot.data.product_requests![0]!.status === "baru");
  await api.setProductRequestStatus({ id: "r1", status: "ditinjau" });
  queryLog.length = 0;
  let last: Awaited<ReturnType<typeof api.controlBootstrap>> | null = null;
  const fakeQueryClient = {
    invalidateQueries: async () => { last = await api.controlBootstrap("analitik"); },
  };
  await refreshControlData(fakeQueryClient);
  check("refresh sesudah tulis menarik ulang product_requests ringkas",
    queryLog.some((q) => q.startsWith("/rest/v1/product_requests?")),
    `${queryLog.length} query: ${queryLog.join(" | ")}`);
  check("status ringkas ikut segar (ditinjau)",
    last!.data.product_requests![0]!.status === "ditinjau");
  /* Refresh kedua tanpa tulisan tidak menarik apa-apa lagi. */
  queryLog.length = 0;
  await refreshControlData(fakeQueryClient);
  check("refresh berikutnya diam (tidak ada query)", queryLog.length === 0,
    `${queryLog.length} query`);
  boot = last!;
  check("analitik tetap termuat", scopeLoaded("analitik", boot.loadedUnits));
} else if (scenario === "slug") {
  /* Dokumen CMS per slug di atas tabel ringkas: muat ulang manual
     tidak boleh menghilangkan meta dokumen. */
  await api.controlBootstrap("analitik");
  let boot = await ensureControlUnits(["ide_bisnis_cms_documents@slug:kopi"]);
  check("meta dokumen termuat dari tarikan slug",
    (boot.data.ide_bisnis_cms_documents![0]!.meta as Row)?.image_url ===
      "https://img/kopi.png");
  queryLog.length = 0;
  slimDelayMs = 60;
  markAllControlDirty();
  boot = await api.controlBootstrap("analitik");
  slimDelayMs = 0;
  const cmsQueries = queryLog.filter((q) =>
    q.startsWith("/rest/v1/ide_bisnis_cms_documents?"));
  check("cms ditarik sekali saat muat ulang manual", cmsQueries.length === 1,
    `${cmsQueries.length} query`);
  check("meta dokumen tetap ada sesudah muat ulang manual",
    (boot.data.ide_bisnis_cms_documents![0]!.meta as Row)?.image_url ===
      "https://img/kopi.png");
} else if (scenario === "manual-ringkas") {
  /* Muat ulang manual dari Analitik saja tetap ringkas (hemat
     egress), tidak naik jadi tarikan lengkap. */
  await api.controlBootstrap("analitik");
  tableRows.products![0]!.status = "draft";
  queryLog.length = 0;
  markAllControlDirty();
  const boot = await api.controlBootstrap("analitik");
  const productQueries = queryLog.filter((q) => q.startsWith("/rest/v1/products?"));
  check("products ringkas ditarik sekali", productQueries.length === 1,
    `${productQueries.length} query`);
  check("status produk ringkas ikut segar",
    boot.data.products![0]!.status === "draft");
  check("tidak naik jadi lengkap (name tidak ikut)",
    boot.data.products![0]!.name === undefined);
  console.log(`JUMLAH QUERY MUAT ULANG MANUAL ANALITIK: ${queryLog.length}`);
} else {
  console.error(`skenario tidak dikenal: ${scenario}`);
  process.exit(2);
}

process.exit(failures ? 1 : 0);
