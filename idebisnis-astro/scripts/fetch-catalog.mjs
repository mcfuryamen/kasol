/* Ambil katalog + CMS tayang dari Supabase Control (anon, baca saja)
 * untuk halaman statis Astro: beranda/katalog/detail 37 blueprint
 * tampil sama seperti React sekarang, tanpa hardcode harga/nama.
 *
 * Hanya entri katalog status "tampil" + visible dan CMS status
 * tayang/tampil yang masuk snapshot; draft dibuang. Isi berbayar
 * TIDAK ikut: snapshot hanya meta kartu, judul bab/dokumen, dan
 * preview Bab 1-2 (yang memang gratis di React). Materi penuh
 * tetap gerbang server sesudah verifikasi pembeli.
 *
 * Jalankan sebelum build bila katalog berubah:
 *   PUBLIC_SUPABASE_URL=... PUBLIC_SUPABASE_ANON_KEY=... \
 *     node scripts/fetch-catalog.mjs
 * Hasil: src/data/catalog-live.json (snapshot build lokal). */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
/* Env deployment menang; .env lokal dibaca supaya build lokal
   selalu mengambil katalog/CMS terbaru dari Supabase (snapshot
   tidak lagi basi menunggu perintah manual). Tanpa env sama
   sekali build tetap jalan memakai snapshot terakhir, dengan
   peringatan keras di log. */
const localEnv = {};
const envPath = join(root, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) localEnv[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}
const base = (process.env.PUBLIC_SUPABASE_URL ?? localEnv.PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const anon = process.env.PUBLIC_SUPABASE_ANON_KEY ?? localEnv.PUBLIC_SUPABASE_ANON_KEY ?? "";
if (!base || !anon) {
  console.warn("fetch-catalog: PUBLIC_SUPABASE_URL/PUBLIC_SUPABASE_ANON_KEY kosong — memakai snapshot catalog-live.json terakhir");
  process.exit(0);
}

const ALIAS = {
  "kopi-gerobakan": "kopi-gerobak",
  "toko-kelontong-modern": "toko-kelontong",
  "agen-rosok": "rosok-lapak",
};
const websiteSlug = (slug) => ALIAS[slug] ?? slug;

async function getRows(path) {
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(`${base}${path}`, {
        headers: { apikey: anon, Authorization: `Bearer ${anon}` },
        signal: AbortSignal.timeout(60000),
      });
      if (!res.ok) throw new Error(`fetch-catalog: ${path} -> ${res.status}`);
      return await res.json();
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastError;
}
const parseValue = (v) => (typeof v === "string" ? JSON.parse(v) : v);
const text = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

const catalogRows = await getRows(
  "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
);
const catalog = parseValue(catalogRows[0]?.value ?? []);
const cmsRows = await getRows(
  "/rest/v1/site_content?select=key,value&key=like.ide_bisnis_cms_*",
);
const cmsBySlug = new Map();
for (const row of cmsRows) {
  const doc = parseValue(row.value);
  if (!doc || typeof doc !== "object") continue;
  if (!["tayang", "tampil"].includes(doc.status)) continue;
  /* Dokumen CMS 6 blueprint lama tidak membawa slug di isi;
     slug katalog diturunkan dari kunci barisnya. */
  const slug =
    text(doc.slug) ??
    text(doc.content?.blueprint?.slug) ??
    row.key.replace(/^ide_bisnis_cms_/, "").replace(/_/g, "-");
  if (slug) cmsBySlug.set(slug, doc);
}

const entries = [];
for (const e of Array.isArray(catalog) ? catalog : []) {
  /* Dijual/tayang = tiga status valid semua: tampil + visible +
     active (mis. undangan-digital-hp tampil tapi active=false,
     tidak ditayangkan). */
  if (e.status !== "tampil" || e.visible === false || e.active === false) continue;
  const catalogSlug = text(e.slug);
  if (!catalogSlug) continue;
  const cms = cmsBySlug.get(catalogSlug) ?? null;
  const bp = cms?.content?.blueprint ?? {};
  const chaptersRaw = Array.isArray(cms?.content?.chapters)
    ? cms.content.chapters
    : [];
  const sopRaw = Array.isArray(cms?.content?.sop)
    ? cms.content.sop
    : Array.isArray(cms?.content?.templates)
      ? cms.content.templates
      : [];
  const packages = {};
  for (const [k, v] of Object.entries(e.packages ?? {})) {
    packages[k] = {
      label: text(v?.label) ?? k,
      price: num(v?.price),
      priceBefore: num(v?.priceBefore),
      /* Status gratis eksplisit dari Control (aturan server
         isFreeBlueprint): jangan dibuang, website membacanya. */
      ...(typeof v?.free === "boolean" ? { free: v.free } : {}),
    };
  }
  entries.push({
    key: text(e.key),
    catalogSlug,
    slug: websiteSlug(catalogSlug),
    name: text(e.name) ?? text(bp.title) ?? catalogSlug,
    category: text(e.category) ?? text(bp.category) ?? "Lainnya",
    place: text(e.place) ?? text(bp.tempat),
    description: text(e.description) ?? text(bp.description),
    bundleApp: text(e.bundleApp),
    waktuMulai: text(e.waktuMulai),
    chapterCount: num(e.chapterCount) ?? chaptersRaw.length ?? null,
    documentCount:
      num(e.documentCount) ?? num(e.templateCount) ?? sopRaw.length ?? null,
    modalLabel: text(e.modalLabel) ?? text(bp.modalLabel),
    modalMin: num(bp.modalMin),
    modalMax: num(bp.modalMax),
    margin:
      text(e.marginEstimate) ?? text(e.estimate?.margin) ?? text(bp.margin),
    bep: text(e.bepEstimate) ?? text(e.estimate?.bep) ?? text(bp.bep),
    bepLabel: text(e.estimate?.bepLabel) ?? text(bp.bepLabel),
    balikModal: text(e.estimate?.balikModal) ?? text(bp.balikModal),
    pelanggan: text(bp.pelanggan),
    produkInti: text(bp.produkInti),
    kanal: text(bp.kanal),
    risiko: text(bp.risiko),
    alat: Array.isArray(bp.alat) ? bp.alat.filter((x) => text(x)) : [],
    bahan: Array.isArray(bp.bahan) ? bp.bahan.filter((x) => text(x)) : [],
    calc: bp.calc && typeof bp.calc === "object" ? bp.calc : null,
    imageUrl: text(e.imageUrl) ?? text(e.image_url) ?? text(cms?.imageUrl),
    imageAlt: text(e.imageAlt) ?? text(cms?.imageAlt),
    featured: e.featured === true,
    featuredOrder: num(e.featuredOrder),
    orderIndex: num(e.orderIndex),
    packages,
    seo: cms?.seo ?? e.seo ?? null,
    chapters: chaptersRaw.map((c, i) => ({
      title: text(c.title) ?? `Bab ${i + 1}`,
      subtitle: text(c.subtitle),
      summary: text(c.summary),
      documents: Array.isArray(c.documents) ? c.documents.filter((x) => text(x)) : [],
      /* Preview gratis Bab 1-2 saja, sama seperti React. */
      preview:
        i < 2 && Array.isArray(c.sections)
          ? c.sections.map((s) => ({
              heading: text(s.heading),
              paragraphs: Array.isArray(s.paragraphs)
                ? s.paragraphs.filter((p) => text(p))
                : [],
            }))
          : null,
    })),
    templates: sopRaw.map((d, i) => ({
      id: text(d.id) ?? `dokumen-${i + 1}`,
      title: text(d.title) ?? `Dokumen ${i + 1}`,
      purpose: text(d.purpose),
      category: text(d.category),
    })),
  });
}
entries.sort(
  (a, b) =>
    (a.orderIndex ?? 999) - (b.orderIndex ?? 999) ||
    a.name.localeCompare(b.name),
);

const out = {
  fetchedAt: new Date().toISOString(),
  source: "Supabase Control site_content.ide_bisnis_catalog + ide_bisnis_cms_* (tayang saja)",
  entries,
};
writeFileSync(
  join(root, "src/data/catalog-live.json"),
  JSON.stringify(out, null, 1) + "\n",
);
console.log(
  `fetch-catalog: ${entries.length} blueprint tampil, featured=${entries.filter((e) => e.featured).length}, cms=${cmsBySlug.size}`,
);
