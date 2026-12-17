// Logika murni entitlement + normalisasi konten Ide Bisnis.
// Dipakai index.ts (Deno) dan harness uji Node; tidak boleh
// menyentuh Deno.env/fetch di file ini.
//
// Aturan (keamanan isi berbayar, 2026-12-14):
// - Anon / JWT tidak valid: tidak ada isi lengkap, termasuk
//   blueprint gratis (gratis tetap wajib masuk Akun Kasol).
// - Draft (CMS belum published / katalog belum tampil): isi
//   lengkap tidak pernah keluar, untuk siapa pun lewat jalur ini.
// - Materi Bab 3+ + checklist/worksheet penuh: pesanan
//   terverifikasi paket apa pun, ATAU blueprint gratis (penanda
//   free=true + harga Blueprint Saja kosong/0 + katalog
//   tayang+tampil+aktif eksplisit).
// - Set Template SOP lengkap: pesanan blueprint_template atau
//   blueprint_app_template terverifikasi, ATAU paket template
//   gratis (saklar per paket). Pemilik paket lain dan blueprint
//   gratis non-template hanya 1 dokumen contoh + metadata.

export type JsonRecord = Record<string, unknown>;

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
  packages?: unknown;
}

export interface EntitlementDecision {
  materi: boolean;
  sopFull: boolean;
  free: boolean;
  freePackages: string[];
  ownedPackage: string | null;
  reason:
    | "ok_template"
    | "ok_owned"
    | "ok_free"
    | "not_signed_in"
    | "content_not_published"
    | "not_owned";
}

/* Kontrak package key kanonis sama di katalog/web/Edge:
   blueprint_template = template tanpa aplikasi. */
const PACKAGE_RANK: Record<string, number> = {
  blueprint: 1,
  blueprint_app: 2,
  blueprint_template: 3,
  blueprint_app_template: 4,
};
export const isTemplatePackage = (k: string) =>
  k === "blueprint_template" || k === "blueprint_app_template";

/* Katalog publik = tayang + tampil di katalog + aktif, ketiganya
   eksplisit: status 'tampil'/'tayang' + visible=true + active=true
   (alias isActive/is_active=true = penanda aktif eksplisit).
   Field kosong/false menggugurkan — fallback transisi dicabut
   sesudah backfill active/visible/free 40/40 (2026-12-14). */
export function catalogIsPublic(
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

function packagePrice(
  entry: CatalogEntryLike | null | undefined,
  packageKey: string,
): number | null | undefined {
  const packages = entry?.packages;
  if (!packages || typeof packages !== "object" || Array.isArray(packages)) {
    return undefined;
  }
  const pkg = (packages as JsonRecord)[packageKey];
  if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) return undefined;
  const price = (pkg as JsonRecord).price;
  if (price === null || price === undefined || price === "") return null;
  if (typeof price === "number" && Number.isFinite(price)) return price;
  if (typeof price === "string" && price.trim()) {
    const parsed = Number(price.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/* Gratis = katalog publik + harga Blueprint kosong/0 + penanda
   free=true eksplisit. Harga kosong tanpa free=true (false maupun
   field belum ada) = harga belum diatur, bukan gratis; harga
   kosong draft/arsip juga BUKAN gratis. Fallback transisi free
   kosong dicabut sesudah backfill 2026-12-14. */
export function isFreePackage(
  entry: CatalogEntryLike | null | undefined,
  packageKey: string,
): boolean {
  if (!catalogIsPublic(entry)) return false;
  const price = packagePrice(entry, packageKey);
  if (price !== null && price !== 0) return false;
  const packages = entry?.packages as JsonRecord | undefined;
  const pkg = packages?.[packageKey] as JsonRecord | undefined;
  return pkg?.free === true;
}

export function isFreeBlueprint(
  entry: CatalogEntryLike | null | undefined,
): boolean {
  return isFreePackage(entry, "blueprint");
}

/* Saklar Gratis per paket (pemilik 2026-12-17): paket mana pun
   yang free membuka isi paket itu tanpa pesanan berbayar —
   semua paket memuat materi; paket template juga SOP penuh.
   Lisensi aplikasi bundle TIDAK ikut terbuka dari sini (itu
   jalur lisensi/pesanan terverifikasi), lihat laporan. */
export function freePackages(
  entry: CatalogEntryLike | null | undefined,
): string[] {
  return Object.keys(PACKAGE_RANK).filter((k) => isFreePackage(entry, k));
}

export function decideEntitlement(input: {
  authenticated: boolean;
  contentPublished: boolean;
  catalogEntry: CatalogEntryLike | null | undefined;
  verifiedPackages: string[];
}): EntitlementDecision {
  const freePkgs = freePackages(input.catalogEntry);
  const free = freePkgs.length > 0;
  const owned = [...input.verifiedPackages]
    .filter((pkg) => pkg in PACKAGE_RANK)
    .sort((a, b) => (PACKAGE_RANK[b] ?? 0) - (PACKAGE_RANK[a] ?? 0))[0] ??
    null;
  const base = { free, freePackages: freePkgs, ownedPackage: owned };
  if (!input.authenticated) {
    return { ...base, materi: false, sopFull: false, reason: "not_signed_in" };
  }
  if (!input.contentPublished) {
    return {
      ...base,
      materi: false,
      sopFull: false,
      reason: "content_not_published",
    };
  }
  const sopFree = freePkgs.some((k) => isTemplatePackage(k));
  if (owned && isTemplatePackage(owned)) {
    return { ...base, materi: true, sopFull: true, reason: "ok_template" };
  }
  if (owned) {
    return { ...base, materi: true, sopFull: sopFree, reason: "ok_owned" };
  }
  if (free) {
    return { ...base, materi: true, sopFull: sopFree, reason: "ok_free" };
  }
  return { ...base, materi: false, sopFull: false, reason: "not_owned" };
}

/* --- Normalisasi konten CMS ---
   Bentuk content dokumen CMS bervariasi antar generasi produksi:
   { chapters, worksheet[][], sop[] } atau
   { blueprint, chapters, worksheet{}, templates[] }. Di sini
   diseragamkan jadi chapters + worksheet per bab + sop, dengan
   batas ukuran supaya respons tidak meledak. Konten rusak ->
   null (server menjawab content_not_available, bukan isi
   karangan). */

export interface NormalizedChapter {
  title: string;
  subtitle: string;
  summary: string;
  sections: JsonRecord[];
  documents: string[];
  checklist: string[];
  checklistCount?: number;
}

export interface NormalizedContent {
  chapters: NormalizedChapter[];
  worksheet: JsonRecord[][];
  sop: JsonRecord[];
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

function textArray(value: unknown, maxItems: number, maxLen: number): string[] | null {
  if (!Array.isArray(value) || value.length > maxItems) return null;
  const out: string[] = [];
  for (const item of value) {
    const parsed = text(item, maxLen);
    if (parsed === null) return null;
    out.push(parsed);
  }
  return out;
}

export function normalizeContent(raw: unknown): NormalizedContent | null {
  const content = asRecord(raw);
  if (!Array.isArray(content.chapters) || content.chapters.length === 0 ||
      content.chapters.length > 30) {
    return null;
  }
  const chapters: NormalizedChapter[] = [];
  for (const rawChapter of content.chapters) {
    const row = asRecord(rawChapter);
    const title = text(row.title, 300);
    const subtitle = text(row.subtitle, 500) ?? "";
    const summary = text(row.summary, 4000) ?? "";
    const documents = textArray(row.documents ?? [], 20, 120) ?? [];
    const checklist = textArray(row.checklist ?? [], 30, 1000);
    if (!title || checklist === null) return null;
    const sections = Array.isArray(row.sections) &&
        row.sections.length <= 40
      ? (row.sections as unknown[]).map(asRecord)
      : [];
    const checklistCount = typeof row.checklistCount === "number" &&
        Number.isInteger(row.checklistCount) && row.checklistCount >= 0
      ? row.checklistCount
      : undefined;
    chapters.push({
      title,
      subtitle,
      summary,
      sections,
      documents,
      checklist,
      ...(checklistCount !== undefined ? { checklistCount } : {}),
    });
  }

  let worksheetRaw: unknown[] = [];
  if (Array.isArray(content.worksheet)) {
    worksheetRaw = content.worksheet;
  } else if (content.worksheet && typeof content.worksheet === "object") {
    const record = content.worksheet as JsonRecord;
    // Kunci = indeks bab; celah (bab tanpa worksheet) dipertahankan
    // supaya grup tidak bergeser ke bab yang salah.
    worksheetRaw = [];
    for (const key of Object.keys(record)) {
      if (/^\d+$/.test(key)) worksheetRaw[Number(key)] = record[key];
    }
  }
  const worksheet: JsonRecord[][] = chapters.map((_, index) => {
    const groups = worksheetRaw[index];
    if (!Array.isArray(groups)) return [];
    return groups.slice(0, 30).map(asRecord).filter((group) =>
      Number.isInteger(group.checklistIndex) &&
      Array.isArray(group.fields)
    );
  });

  const sopRaw = Array.isArray(content.sop)
    ? content.sop
    : Array.isArray(content.templates)
      ? content.templates
      : Array.isArray(content.documents)
        ? content.documents
        : [];
  const sop = sopRaw.slice(0, 40).map(asRecord).filter((doc) =>
    typeof doc.id === "string" && /^[a-z0-9-]+$/.test(doc.id) &&
    typeof doc.title === "string" && doc.title.trim()
  );

  return { chapters, worksheet, sop };
}

/* Isi dianggap lengkap bila Bab 3 (bila ada) punya sections +
   checklist nyata. Salinan publik terpangkas gagal di sini,
   jadi tidak pernah disajikan sebagai isi berbayar. */
export function isFullContent(content: NormalizedContent): boolean {
  if (content.chapters.length <= 2) return true;
  const bab3 = content.chapters[2];
  return Boolean(
    bab3 && bab3.sections.length > 0 && bab3.checklist.length > 0,
  );
}

/* SOP contoh publik: dokumen pertama lengkap, sisanya metadata. */
export function pruneSopToSample(sop: JsonRecord[]): JsonRecord[] {
  return sop.map((doc, index) =>
    index === 0 ? doc : { ...doc, sections: [] }
  );
}

export interface ContentStructure {
  checklistCounts: number[];
  fieldChapter: Map<string, number>;
  requiredByItem: Map<string, string[]>;
  requiredFieldItem: Map<string, string>;
}

/* Struktur learning diturunkan dari konten CMS/bundled itu
   sendiri (slug dinamis apa pun), bukan allowlist blueprint
   hardcoded: jumlah checklist per bab, kolom worksheet per bab,
   dan kolom inti (required) per item checklist. */
export function structureFromContent(
  content: NormalizedContent,
  itemKeyOf: (chapter: number, item: number) => string,
): ContentStructure {
  const checklistCounts = content.chapters.map((chapter) =>
    chapter.checklist.length || chapter.checklistCount || 0
  );
  const fieldChapter = new Map<string, number>();
  const requiredByItem = new Map<string, string[]>();
  const requiredFieldItem = new Map<string, string>();
  content.worksheet.forEach((groups, chapterIndex) => {
    for (const group of groups) {
      const itemIndex = group.checklistIndex as number;
      const fields = Array.isArray(group.fields) ? group.fields : [];
      for (const rawField of fields) {
        const field = asRecord(rawField);
        const key = typeof field.key === "string" ? field.key : "";
        if (!/^[a-z0-9_]{1,60}$/.test(key)) continue;
        if (!fieldChapter.has(key)) fieldChapter.set(key, chapterIndex);
        if (field.required === true) {
          const itemId = `${chapterIndex}-${itemIndex}`;
          const list = requiredByItem.get(itemId) ?? [];
          list.push(key);
          requiredByItem.set(itemId, list);
          requiredFieldItem.set(key, itemKeyOf(chapterIndex, itemIndex));
        }
      }
    }
  });
  return { checklistCounts, fieldChapter, requiredByItem, requiredFieldItem };
}

/* Alias slug website lama <-> slug katalog + key kanonik untuk
   8 blueprint bawaan. Blueprint dinamis tidak butuh entri di
   sini: slug katalog = slug website = slug CMS. */
export const KNOWN_BLUEPRINTS: {
  key: string;
  catalogSlug: string;
  websiteSlug: string;
}[] = [
  { key: "IB-SNACK-BOX", catalogSlug: "snack-box-rumahan", websiteSlug: "snack-box-rumahan" },
  { key: "IB-DIMSUM-FROZEN", catalogSlug: "dimsum-frozen", websiteSlug: "dimsum-frozen" },
  { key: "IB-KOPI-GEROBAKAN", catalogSlug: "kopi-gerobakan", websiteSlug: "kopi-gerobak" },
  { key: "IB-LAUNDRY-KILOAN", catalogSlug: "laundry-kiloan", websiteSlug: "laundry-kiloan" },
  { key: "IB-TOKO-KELONTONG", catalogSlug: "toko-kelontong-modern", websiteSlug: "toko-kelontong" },
  { key: "IB-AGEN-ROSOK", catalogSlug: "agen-rosok", websiteSlug: "rosok-lapak" },
  { key: "IB-AYAM-GEPREK-RUMAHAN", catalogSlug: "ayam-geprek-rumahan", websiteSlug: "ayam-geprek-rumahan" },
  { key: "IB-ES-TEH-JUMBO", catalogSlug: "es-teh-jumbo", websiteSlug: "es-teh-jumbo" },
];

export function stripRevisionSlug(slug: string): string {
  return slug.replace(/-optimasi-\d+$/, "");
}
