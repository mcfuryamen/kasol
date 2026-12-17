/* Aturan sinkron blueprint Ide Bisnis: katalog jualan, dokumen CMS
   privat, dan terbitan publik site_content harus menunjuk blueprint
   yang sama. Revisi hasil optimasi memakai slug `<utama>-optimasi-N`;
   revisi bukan blueprint jualan baru dan tidak boleh diterbitkan
   terpisah dari blueprint utamanya. Helper ini murni (tanpa jaringan)
   supaya bisa dites tanpa menyentuh data produksi. */

export type BlueprintRow = Record<string, unknown>;

const row = (v: unknown): BlueprintRow =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as BlueprintRow) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown): string =>
  typeof v === "string" ? v.trim() : v === null || v === undefined ? "" : String(v).trim();

/** Slug blueprint utama untuk slug revisi optimasi, atau null. */
export function revisionBaseSlug(slug: string): string | null {
  const match = /^(.+)-optimasi-\d+$/.exec(slug.trim().toLowerCase());
  return match?.[1] ?? null;
}

export function blueprintPublicKey(slug: string): string {
  return `ide_bisnis_cms_${slug.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}`;
}

/** Pencarian blueprint tab Blueprint & Konten: huruf kecil, aksen
    dibuang, tanda hubung/garis bawah slug jadi spasi, dan tiap kata
    pencarian harus ketemu (AND) supaya "hampers natal" menyempit,
    bukan melebar. Kosong = semua tampil. */
const normalizeBlueprintSearch = (value: unknown): string =>
  text(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function blueprintMatchesSearch(fields: unknown[], query: string): boolean {
  const tokens = normalizeBlueprintSearch(query).split(" ").filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = ` ${fields.map(normalizeBlueprintSearch).filter(Boolean).join(" ")} `;
  return tokens.every((token) => haystack.includes(token));
}

/** URL gambar blueprint dari sumber Supabase. Kanonisnya
    `ide_bisnis_cms_documents.meta.image_url`; entri katalog
    `ide_bisnis_catalog` menyimpan salinan `image_url` + `imageUrl`
    untuk web. Sumber pertama yang terisi menang, kosong jujur "". */
export function blueprintImageUrl(...sources: unknown[]): string {
  for (const source of sources) {
    const r = row(source);
    const url = text(r.image_url ?? r.imageUrl ?? r.image ?? r.thumbnail ?? r.cover);
    if (url) return url;
  }
  return "";
}

/** Tulis URL gambar ke entri katalog/terbitan dalam dua nama field
    yang dibaca web; kosong menghapus keduanya, bukan menyimpan "". */
export function withBlueprintImage<T extends BlueprintRow>(entry: T, imageUrl: string): T {
  const next = { ...entry } as BlueprintRow;
  const url = text(imageUrl);
  if (url) {
    next.image_url = url;
    next.imageUrl = url;
  } else {
    delete next.image_url;
    delete next.imageUrl;
  }
  return next as T;
}

/** Kategori blueprint dari sumber Supabase. Katalog jualan
    `ide_bisnis_catalog` menyimpan `category` (mis. Kuliner/Jasa/
    Retail) yang dibaca filter web; meta dokumen CMS menyimpan
    salinan kanonis `category` sesudah diatur dari Control.
    Sumber pertama yang terisi menang, kosong jujur "". */
export function blueprintCategory(...sources: unknown[]): string {
  for (const source of sources) {
    const r = row(source);
    const category = text(r.category ?? r.kategori);
    if (category) return category;
  }
  return "";
}

/** Tulis kategori ke entri katalog/terbitan dalam dua nama field
    (category dibaca web, kategori salinan bahasa); kosong
    menghapus keduanya, bukan menyimpan "". */
export function withBlueprintCategory<T extends BlueprintRow>(entry: T, category: string): T {
  const next = { ...entry } as BlueprintRow;
  const value = text(category);
  if (value) {
    next.category = value;
    next.kategori = value;
  } else {
    delete next.category;
    delete next.kategori;
  }
  return next as T;
}

/** Waktu mulai usaha blueprint (tampil "Mulai 1–2 minggu" di web).
    Kanonisnya `meta.waktuMulai` dokumen CMS; entri katalog dan
    terbitan web menyimpan salinan `waktuMulai` + `waktu_mulai`.
    Alias lama tetap dibaca, sumber pertama yang terisi menang,
    kosong jujur "" (web menampilkan "Mulai —"). */
export function blueprintStartTime(...sources: unknown[]): string {
  for (const source of sources) {
    const r = row(source);
    const startTime = text(
      r.waktuMulai ?? r.waktu_mulai ?? r.startTime ?? r.start_time ?? r.mulai,
    );
    if (startTime) return startTime;
  }
  return "";
}

/** Tulis waktu mulai ke entri katalog/terbitan dalam dua nama field
    yang dibaca web; kosong menghapus keduanya dan alias lamanya,
    bukan menyimpan "". */
export function withBlueprintStartTime<T extends BlueprintRow>(
  entry: T, startTime: string,
): T {
  const next = { ...entry } as BlueprintRow;
  const value = text(startTime);
  delete next.startTime;
  delete next.start_time;
  delete next.mulai;
  if (value) {
    next.waktuMulai = value;
    next.waktu_mulai = value;
  } else {
    delete next.waktuMulai;
    delete next.waktu_mulai;
  }
  return next as T;
}

/** Harga paket blueprint: kosong/null/0 berarti GRATIS, bukan
    "belum diatur". Paket Blueprint Saja yang gratis membuka akses
    materi; paket aplikasi/template boleh tetap berbayar sebagai
    peningkatan. Nilai negatif/teks bukan angka dianggap kosong
    supaya label akses tidak mengarang harga. */

/** Kartu Pilihan blueprint (keputusan pemilik 2026-12-14):
    kanonis di `meta.featured` / `meta.featuredOrder` dokumen CMS,
    salinan persis `featured` / `featuredOrder` di entri katalog
    jualan yang dibaca web. Sumber pertama yang punya field
    `featured` menang (meta mengalahkan katalog); tidak ada field
    di mana pun = bukan pilihan. Urutan hanya berarti bila
    featured; selain itu null. */
export type BlueprintFeatured = { featured: boolean; featuredOrder: number | null };
export function blueprintFeatured(...sources: unknown[]): BlueprintFeatured {
  for (const source of sources) {
    const r = row(source);
    if (!Object.prototype.hasOwnProperty.call(r, "featured")) continue;
    const featured = r.featured === true;
    const order = Number(r.featuredOrder);
    return {
      featured,
      featuredOrder: featured && Number.isInteger(order) && order >= 1 ? order : null,
    };
  }
  return { featured: false, featuredOrder: null };
}

/** Tulis Kartu Pilihan ke entri katalog: pilihan menyimpan
    featured=true + featuredOrder 1-based, bukan pilihan eksplisit
    featured=false + featuredOrder=null (kontrak katalog web). */
export function withBlueprintFeatured<T extends BlueprintRow>(
  entry: T, featuredOrder: number | null,
): T {
  const next = { ...entry } as BlueprintRow;
  if (featuredOrder !== null && Number.isInteger(featuredOrder) && featuredOrder >= 1) {
    next.featured = true;
    next.featuredOrder = featuredOrder;
  } else {
    next.featured = false;
    next.featuredOrder = null;
  }
  return next as T;
}

export function blueprintPackagePrice(pkg: unknown): number | null {
  const raw = row(pkg).price;
  if (raw === null || raw === undefined || text(raw) === "") return null;
  const value = typeof raw === "number" ? raw : Number(text(raw).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(value) && value > 0 ? value : null;
}
export function blueprintPackageIsFree(pkg: unknown): boolean {
  /* Gratis hanya bila saklar eksplisit free:true dan harga kosong.
     Harga kosong tanpa free = belum diatur, bukan gratis. */
  return row(pkg).free === true && blueprintPackagePrice(pkg) === null;
}
export type BlueprintMaterialAccess = "gratis" | "berbayar";
export function blueprintMaterialAccess(packages: unknown): BlueprintMaterialAccess {
  const pkgs = row(packages);
  /* Paket dasar yang DIHAPUS tidak sama dengan paket dasar gratis:
     materi hanya gratis bila paket Blueprint Saja memang ada dan
     harganya kosong. Paket aplikasi/template yang tersisa tetap
     berbayar, tidak ikut jadi gratis. */
  return Object.prototype.hasOwnProperty.call(pkgs, "blueprint")
    && blueprintPackageIsFree(pkgs.blueprint)
    ? "gratis"
    : "berbayar";
}
export function blueprintMaterialAccessLabel(packages: unknown): string {
  if (Object.keys(row(packages)).length === 0) return "Belum ada paket harga";
  return blueprintMaterialAccess(packages) === "gratis"
    ? "Gratis · materi bisa dibuka"
    : "Berbayar · materi sesudah pembayaran terverifikasi";
}

/** Paket harga yang sengaja dihapus pemilik. Penandanya disimpan di
    entri katalog + meta.pricing dokumen CMS supaya paket yang sama
    tidak dihidupkan lagi dari sumber satunya saat sinkron/tayang,
    dan supaya paket baku yang dihapus dari blueprint yang belum
    punya harga tidak tampil lagi sebagai baris bawaan. Label ikut
    disimpan supaya paket bisa ditambah kembali dengan nama semula. */
export type DeletedBlueprintPackage = { key: string; label: string };
export function normalizeDeletedBlueprintPackages(
  ...sources: unknown[]
): DeletedBlueprintPackage[] {
  const byKey = new Map<string, DeletedBlueprintPackage>();
  for (const source of sources) {
    const r = row(source);
    const pricing = row(r.pricing);
    const lists = [
      r.deletedPackages, r.deletedPackageKeys,
      pricing.deletedPackages, pricing.deletedPackageKeys,
    ];
    for (const list of lists) {
      for (const entry of arr(list)) {
        const item = row(entry);
        const key = text(typeof entry === "string" ? entry : item.key);
        if (!key || byKey.has(key)) continue;
        byKey.set(key, { key, label: text(item.label) || key });
      }
    }
  }
  return [...byKey.values()];
}
/** Buang paket terhapus dari daftar paket, tanpa mengubah sisanya. */
export function withoutDeletedBlueprintPackages<T extends BlueprintRow>(
  packages: Record<string, T>,
  deleted: DeletedBlueprintPackage[],
): Record<string, T> {
  if (deleted.length === 0) return packages;
  const gone = new Set(deleted.map((d) => d.key));
  return Object.fromEntries(
    Object.entries(packages).filter(([key]) => !gone.has(key)),
  ) as Record<string, T>;
}
/** Tulis penanda paket terhapus ke entri katalog; kosong menghapus
    field-nya, bukan menyimpan daftar kosong. */
export function withDeletedBlueprintPackages<T extends BlueprintRow>(
  entry: T, deleted: DeletedBlueprintPackage[],
): T {
  const next = { ...entry } as BlueprintRow;
  const clean = normalizeDeletedBlueprintPackages({ deletedPackages: deleted });
  if (clean.length > 0) next.deletedPackages = clean;
  else delete next.deletedPackages;
  delete next.deletedPackageKeys;
  return next as T;
}

/** Estimasi usaha blueprint (modal, margin, BEP, balik modal).
    Kanonis di meta.estimate dokumen CMS, disalin ke estimate entri
    katalog + terbitan web. Nilai teks tampilan (mis. "Rp1,85–4 jt",
    "30%", "85 box/bln", "3–6 bulan") supaya rentang tidak dipaksa
    jadi satu angka karangan. Kosong jujur null per field. */
export type BlueprintEstimate = {
  modal: string | null;
  margin: string | null;
  bep: string | null;
  balikModal: string | null;
};
export const EMPTY_BLUEPRINT_ESTIMATE: BlueprintEstimate = {
  modal: null, margin: null, bep: null, balikModal: null,
};
const estimateText = (v: unknown): string | null => text(v) || null;
export function normalizeBlueprintEstimate(v: unknown): BlueprintEstimate {
  const r = row(v);
  /* Bentuk rinci estimates {modalMin,modalMax,modalLabel,...} yang
     ditulis tim konten sama sahnya dengan estimate kanonis; tanpa
     ini modal/balik modal tampil "Belum diisi" padahal datanya ada. */
  const d = row(r.estimates);
  const pick = (...values: unknown[]) => {
    for (const value of values) { const t = estimateText(value); if (t) return t; }
    return null;
  };
  return {
    modal: pick(r.modal, d.modal, r.modalLabel, d.modalLabel, r.modalEstimate, r.modal_estimate, r.capital, r.modalAwal),
    margin: pick(r.margin, d.margin, r.marginEstimate, r.margin_estimate, r.marginPct, r.marginPersen),
    bep: pick(r.bep, d.bep, r.bepEstimate, r.bep_estimate, r.breakEven, r.titikImpas),
    balikModal: pick(r.balikModal, d.balikModal, r.balikModalEstimate, r.balik_modal_estimate, r.payback, r.balik_modal),
  };
}
export function blueprintEstimate(...sources: unknown[]): BlueprintEstimate {
  const out = { ...EMPTY_BLUEPRINT_ESTIMATE };
  for (const source of sources) {
    const r = row(source);
    const found = normalizeBlueprintEstimate(r.estimate ?? r.estimates ?? r.estimasi ?? r);
    (Object.keys(out) as (keyof BlueprintEstimate)[]).forEach((k) => {
      if (!out[k] && found[k]) out[k] = found[k];
    });
  }
  return out;
}
export function hasBlueprintEstimate(e: BlueprintEstimate): boolean {
  return Boolean(e.modal || e.margin || e.bep || e.balikModal);
}
/** Tulis estimasi ke entri katalog/terbitan; semua kosong menghapus
    field estimate, bukan menyimpan objek kosong. */
export function withBlueprintEstimate<T extends BlueprintRow>(
  entry: T, estimate: BlueprintEstimate,
): T {
  const next = { ...entry } as BlueprintRow;
  const clean = normalizeBlueprintEstimate(estimate);
  if (hasBlueprintEstimate(clean)) {
    next.estimate = clean;
    /* Salinan rinci estimates (modalMin/modalMax untuk filter web)
       ikut diselaraskan teksnya, angkanya dipertahankan. */
    const detailed = row(next.estimates);
    next.estimates = {
      ...detailed,
      modalLabel: clean.modal ?? detailed.modalLabel ?? null,
      margin: clean.margin ?? detailed.margin ?? null,
      bep: clean.bep ?? detailed.bep ?? null,
      balikModal: clean.balikModal ?? detailed.balikModal ?? null,
    };
    if (clean.modal) next.modalLabel = clean.modal;
  } else {
    delete next.estimate; delete next.estimates; delete next.estimasi;
    delete next.modalLabel; delete next.modalEstimate;
    delete next.marginEstimate; delete next.bepEstimate;
    delete next.balikModalEstimate;
  }
  return next as T;
}

function chaptersOf(content: unknown): unknown[] {
  const outer = row(content);
  const inner = row(outer.content);
  const src = Array.isArray(outer.chapters) ? outer : inner;
  return arr(src.chapters ?? src.bab);
}

function textList(v: unknown): string[] {
  if (typeof v === "string") return v.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  return arr(v)
    .map((x) => (typeof x === "string" ? x.trim() : text(row(x).text ?? row(x).label ?? row(x).title)))
    .filter(Boolean);
}

/**
 * Isi yang boleh Tayang. Web live menolak bab tanpa judul/subjudul/
 * ringkasan/seksi/checklist (parser CMS-nya mengembalikan null),
 * jadi Control menolak lebih dulu sebelum menulis apa pun — bukan
 * menerbitkan blueprint yang tampil kosong di web.
 * Mengembalikan pesan kesalahan, atau "" bila layak tayang.
 */
export function publishableContentError(content: unknown): string {
  const chapters = chaptersOf(content);
  if (chapters.length === 0) {
    return "Isi blueprint masih kosong — belum ada bab materi. Lengkapi dulu sebelum Tayang.";
  }
  for (let i = 0; i < chapters.length; i++) {
    const chapter = row(chapters[i]);
    const label = `Bab ${i + 1}`;
    if (!text(chapter.title ?? chapter.judul ?? chapter.name)) return `${label} belum punya judul.`;
    if (!text(chapter.subtitle ?? chapter.subjudul)) return `${label} belum punya subjudul.`;
    if (!text(chapter.summary ?? chapter.ringkasan ?? chapter.description ?? chapter.deskripsi)) {
      return `${label} belum punya ringkasan.`;
    }
    const sections = arr(chapter.sections ?? chapter.subbab ?? chapter.materials ?? chapter.materi);
    if (sections.length === 0) return `${label} belum punya materi.`;
    const hasBody = sections.some((section) => {
      const s = row(section);
      return (
        textList(s.paragraphs ?? s.body ?? s.content ?? s.isi ?? s.text).length > 0 ||
        textList(s.bullets ?? s.points ?? s.poin).length > 0
      );
    });
    if (!hasBody) return `${label} materinya masih kosong.`;
    if (textList(chapter.checklist).length === 0) return `${label} belum punya checklist.`;
  }
  return "";
}

/** Jumlah bab terbitan publik; 0 bila kosong/bentuknya tidak terbaca web. */
export function publicChapterCount(value: unknown): number {
  const doc = row(value);
  return chaptersOf(doc.content ?? doc).length;
}

/**
 * Jumlah bab blueprint dari sumber Supabase yang tersedia, urut
 * prioritas pemanggil. Dokumen CMS menyimpan hitungan di
 * `meta.counts.chapters` (bukan `meta.chapterCount`), katalog di
 * `chapterCount`, terbitan publik sebagai array bab. Nilai 0/kosong
 * di satu sumber tidak boleh menutupi sumber berikutnya — itu yang
 * membuat kartu tampil "0 bab" padahal isinya ada.
 */
export function blueprintChapterCount(...sources: unknown[]): number {
  const positive = (v: unknown): number => {
    const x = typeof v === "number" ? v : Number(text(v));
    return Number.isFinite(x) && x > 0 ? Math.floor(x) : 0;
  };
  for (const source of sources) {
    const r = row(source);
    const meta = row(r.meta);
    const counts = row(r.counts ?? meta.counts);
    const found =
      positive(r.chapterCount) ||
      positive(r.chapter_count) ||
      positive(meta.chapterCount) ||
      positive(meta.chapter_count) ||
      positive(counts.chapters) ||
      positive(counts.bab) ||
      (Array.isArray(r.chapters) ? r.chapters.length : positive(r.chapters)) ||
      (Array.isArray(r.bab) ? r.bab.length : positive(r.bab)) ||
      chaptersOf(r.content ?? r).length;
    if (found > 0) return found;
  }
  return 0;
}

export type BlueprintSyncIssue =
  | "published_tanpa_katalog"
  | "published_tanpa_terbitan"
  | "terbitan_kosong"
  | "katalog_tampil_belum_published"
  | "katalog_dobel"
  | "revisi_published_dobel";

export const BLUEPRINT_SYNC_ISSUE_LABEL: Record<BlueprintSyncIssue, string> = {
  published_tanpa_katalog: "Tayang di editor, belum masuk katalog jualan",
  published_tanpa_terbitan: "Tayang di editor, terbitan web belum ada",
  terbitan_kosong: "Terbitan web kosong",
  katalog_tampil_belum_published: "Katalog tampil, editor belum Tayang",
  katalog_dobel: "Entri katalog dobel",
  revisi_published_dobel: "Revisi ikut Tayang sebagai blueprint terpisah",
};

/**
 * Entri dobel yang MASIH aktif tampil. Entri yang sudah disembunyikan
 * sinkron (draft, tidak visible, berpenanda duplicateOf) bukan masalah
 * lagi — menghitungnya membuat badge "Perlu sinkron" tidak pernah
 * hilang walau sinkronisasi berhasil.
 */
export function activeCatalogDuplicateCount(entries: unknown[]): number {
  return entries.filter((entry) => {
    const e = row(entry);
    const hidden = text(e.status).toLowerCase() === "draft" && e.visible === false && Boolean(text(e.duplicateOf));
    return !hidden && (e.visible === true || text(e.status).toLowerCase() === "tampil");
  }).length;
}

export function blueprintSyncIssues(args: {
  status: "tayang" | "draf" | "belum";
  inCatalog: boolean;
  catalogStatus: string;
  catalogVisible: boolean;
  catalogDuplicates: number;
  publicStatus: string;
  publicChapters: number;
  publishedRevisions: number;
}): BlueprintSyncIssue[] {
  const issues: BlueprintSyncIssue[] = [];
  if (args.status === "tayang" && !args.inCatalog) issues.push("published_tanpa_katalog");
  if (args.status === "tayang" && args.publicStatus !== "tayang" && args.publicStatus !== "tampil") {
    issues.push("published_tanpa_terbitan");
  } else if (args.status === "tayang" && args.publicChapters === 0) {
    issues.push("terbitan_kosong");
  }
  if (
    args.inCatalog &&
    (args.catalogStatus === "tampil" || args.catalogVisible) &&
    args.status !== "tayang"
  ) {
    issues.push("katalog_tampil_belum_published");
  }
  if (args.catalogDuplicates > 0) issues.push("katalog_dobel");
  if (args.publishedRevisions > 0) issues.push("revisi_published_dobel");
  return issues;
}

/**
 * Rapikan entri katalog untuk satu slug tanpa menghapus baris apa pun:
 * entri utama (tampil + berharga + terbaru) mengikuti status editor,
 * entri dobel slug/key yang sama disembunyikan dan ditandai duplicateOf.
 * Mengembalikan katalog baru + apakah ada perubahan.
 */
export function syncCatalogEntries(args: {
  catalog: unknown[];
  slug: string;
  key?: string;
  tayang: boolean;
  now: string;
  patchPrimary: (entry: BlueprintRow) => BlueprintRow;
  createPrimary?: () => BlueprintRow;
  /* Simpan harga draft membuat entri katalog draft; simpan konten
     draft tidak. */
  createWhenDraft?: boolean;
}): { catalog: BlueprintRow[]; changed: boolean; found: boolean } {
  const slug = args.slug.trim().toLowerCase();
  const key = text(args.key).toUpperCase();
  const entries = args.catalog.map((entry) => row(entry));
  const matches = entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) =>
      text(entry.slug).toLowerCase() === slug ||
      (key !== "" && text(entry.key).toUpperCase() === key),
    );
  if (matches.length === 0) {
    if ((!args.tayang && !args.createWhenDraft) || !args.createPrimary) {
      return { catalog: entries, changed: false, found: false };
    }
    return {
      catalog: [...entries, {
        ...args.createPrimary(),
        slug: args.slug,
        status: args.tayang ? "tampil" : "draft",
        visible: args.tayang,
        updatedAt: args.now,
      }],
      changed: true,
      found: false,
    };
  }
  const score = (entry: BlueprintRow): number => {
    const packages = row(entry.packages);
    const priced = Object.values(packages).some((pkg) => {
      const price = row(pkg).price;
      return price !== null && price !== undefined && text(price) !== "";
    });
    return (
      (text(entry.slug).toLowerCase() === slug ? 4 : 0) +
      (entry.status === "tampil" || entry.visible === true ? 2 : 0) +
      (priced ? 1 : 0)
    );
  };
  const primary = [...matches].sort((a, b) =>
    score(b.entry) - score(a.entry) ||
    text(b.entry.updatedAt).localeCompare(text(a.entry.updatedAt)) ||
    a.index - b.index,
  )[0]!;
  let changed = false;
  const catalog = entries.map((entry, index) => {
    if (index === primary.index) {
      const next = {
        ...args.patchPrimary(entry),
        slug: args.slug,
        status: args.tayang ? "tampil" : "draft",
        visible: args.tayang,
        updatedAt: args.now,
      };
      if (JSON.stringify(next) !== JSON.stringify(entry)) changed = true;
      return next;
    }
    if (!matches.some((m) => m.index === index)) return entry;
    if (entry.status === "draft" && entry.visible === false && entry.duplicateOf === args.slug) {
      return entry;
    }
    changed = true;
    return {
      ...entry,
      status: "draft",
      visible: false,
      duplicateOf: args.slug,
      updatedAt: args.now,
    };
  });
  return { catalog, changed, found: true };
}
