/**
 * Logika murni CRUD artikel Wawasan Company.
 *
 * Satu sumber: Supabase `site_content` key `artikel`, bentuk objek
 * `{ items: [...], heroBadge, heroTitle, ... }` persis yang dibaca
 * Company (`company-astro/src/data/portfolio.ts`). Bentuk lama array
 * langsung dan alias `articles`/`list` tetap diterima saat dibaca,
 * lalu dinormalkan ke `items` saat disimpan. Field tak dikenal di
 * level editorial maupun artikel dipertahankan apa adanya.
 */

export type Row = Record<string, unknown>;

export const ARTIKEL_EDITORIAL_FIELDS = [
  { key: "heroBadge", label: "Lencana pembuka", placeholder: "cth. Wawasan", maxLength: 80 },
  { key: "heroTitle", label: "Judul pembuka", placeholder: "Judul halaman Wawasan", maxLength: 180 },
  { key: "heroSub", label: "Subjudul pembuka", placeholder: "Penjelasan singkat halaman Wawasan", maxLength: 500, multiline: true },
  { key: "kosongTitle", label: "Judul saat kosong", placeholder: "Judul bila belum ada artikel tayang", maxLength: 180 },
  { key: "kosongDesc", label: "Isi saat kosong", placeholder: "Penjelasan bila belum ada artikel tayang", maxLength: 600, multiline: true },
  { key: "ctaTitle", label: "Judul penutup", placeholder: "Judul ajakan penutup", maxLength: 180 },
  { key: "ctaSub", label: "Subjudul penutup", placeholder: "Kalimat ajakan penutup", maxLength: 500, multiline: true },
  { key: "ctaButton", label: "Tombol penutup", placeholder: "cth. Chat Founder", maxLength: 80 },
] as const;

export type ArtikelEditorialKey = (typeof ARTIKEL_EDITORIAL_FIELDS)[number]["key"];

export type ArtikelContent = Row & {
  items: Row[];
};

const asRow = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? { ...(value as Row) } : {};

const text = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value).trim();

const firstText = (row: Row, keys: string[]): string => {
  for (const key of keys) {
    const value = text(row[key]);
    if (value) return value;
  }
  return "";
};

export const slugifyArtikel = (value: unknown): string =>
  text(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");

export const artikelTitle = (item: Row): string => firstText(item, ["title", "judul"]);
export const artikelSlug = (item: Row): string =>
  slugifyArtikel(item.slug) || slugifyArtikel(artikelTitle(item));
export const artikelExcerpt = (item: Row): string =>
  firstText(item, ["excerpt", "desc", "description", "ringkasan"]);
export const artikelCategory = (item: Row): string =>
  firstText(item, ["category", "kategori", "tag"]);
export const artikelImage = (item: Row): string =>
  firstText(item, ["image", "cover", "foto", "thumbnail"]);

/**
 * Sampul yang disimpan editor. Field kanonis satu-satunya `image`
 * (alias lama cover/foto/thumbnail hanya dibaca). Draf lokal lama yang
 * dibuat sebelum cover terpasang tidak boleh menghapus cover yang
 * sudah ada di data: image kosong hanya dihormati bila pengguna
 * memang menghapus sampul sendiri (coverSource "manual").
 */
export const artikelImageForSave = (
  item: Row,
  draftImage: string,
  draftCoverSource: string,
): string => {
  const next = text(draftImage);
  if (next) return next;
  if (text(draftCoverSource) === "manual") return "";
  return artikelImage(item);
};
export const artikelAuthor = (item: Row): string => firstText(item, ["author", "penulis"]);
export const artikelDate = (item: Row): string => {
  const raw = firstText(item, ["date", "publishedAt", "published_at", "tanggal"]);
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : "";
};
export const artikelTags = (item: Row): string[] => {
  const raw = item.tags;
  const values = Array.isArray(raw)
    ? raw.map(text)
    : text(raw).split(",").map((value) => value.trim());
  return [...new Set(values.filter(Boolean))];
};
export const artikelPublished = (item: Row): boolean =>
  item.published !== false && text(item.status).toLowerCase() !== "draft";

/** Identitas stabil untuk UI; artikel lama tanpa id memakai slug. */
export const artikelId = (item: Row, index = 0): string =>
  text(item.id) || artikelSlug(item) || `artikel-${index + 1}`;

/**
 * Isi artikel sebagai teks yang bisa diedit. String dipertahankan;
 * array blok lama diubah ke format teks yang sama dengan pembaca
 * Company: `## ` subjudul, baris kosong pemisah paragraf, `- ` daftar.
 */
export const artikelContentText = (item: Row): string => {
  const raw = item.content ?? item.body ?? item.isi;
  if (typeof raw === "string") return raw.trim();
  if (!Array.isArray(raw)) return "";
  const blocks: string[] = [];
  for (const entry of raw) {
    if (typeof entry === "string") {
      if (entry.trim()) blocks.push(entry.trim());
      continue;
    }
    const row = asRow(entry);
    const heading = firstText(row, ["heading", "title", "judul"]);
    const body = firstText(row, ["body", "text", "isi", "desc"]);
    const listRaw = row.list ?? row.items ?? row.daftar;
    const list = (Array.isArray(listRaw) ? listRaw.map(text) : text(listRaw).split("\n"))
      .map((value) => value.trim())
      .filter(Boolean);
    const parts = [
      heading ? `## ${heading}` : "",
      body,
      list.length ? list.map((value) => `- ${value}`).join("\n") : "",
    ].filter(Boolean);
    if (parts.length) blocks.push(parts.join("\n\n"));
  }
  return blocks.join("\n\n").trim();
};

export const parseArtikelContent = (value: unknown): ArtikelContent => {
  if (Array.isArray(value)) {
    return { items: value.filter((item) => item && typeof item === "object").map((item) => ({ ...(item as Row) })) };
  }
  const raw = asRow(value);
  const source = [raw.items, raw.articles, raw.list].find(Array.isArray) ?? [];
  const { articles: _articles, list: _list, ...rest } = raw;
  return {
    ...rest,
    items: source
      .filter((item) => item && typeof item === "object")
      .map((item) => ({ ...(item as Row) })),
  };
};

export const uniqueArtikelSlug = (
  desired: string,
  items: Row[],
  exceptIndex = -1,
): string => {
  const base = slugifyArtikel(desired) || "artikel";
  const used = new Set(
    items
      .map((item, index) => (index === exceptIndex ? "" : artikelSlug(item)))
      .filter(Boolean),
  );
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
};

export const validArtikelImageUrl = (value: string): boolean => {
  if (!value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
};

export const validArtikelDate = (value: string): boolean => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/**
 * Patch satu artikel ke field kanonis Company. Alias lama field yang
 * sama dibuang agar tidak ada dua sumber yang bertentangan, sedangkan
 * field lain yang tidak dikenal tetap dipertahankan.
 */
export const patchArtikelItem = (item: Row, patch: Row): Row => {
  const next: Row = { ...item, ...patch };
  const aliases: Record<string, string[]> = {
    title: ["judul"],
    excerpt: ["desc", "description", "ringkasan"],
    category: ["kategori", "tag"],
    image: ["cover", "foto", "thumbnail"],
    author: ["penulis"],
    date: ["publishedAt", "published_at", "tanggal"],
    content: ["body", "isi"],
  };
  for (const [canonical, oldKeys] of Object.entries(aliases)) {
    if (canonical in patch) for (const key of oldKeys) delete next[key];
  }
  if ("status" in patch || "published" in patch) {
    const published = patch.published !== undefined
      ? patch.published !== false
      : text(patch.status).toLowerCase() !== "draft";
    next.status = published ? "published" : "draft";
    next.published = published;
  }
  return next;
};

export const newArtikelItem = (
  input: { title: string; category?: string; date?: string; status?: string },
  items: Row[],
  now = new Date(),
): Row => {
  const title = input.title.trim();
  const published = ["published", "tayang", "live"].includes(text(input.status).toLowerCase());
  return {
    id: `artikel-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    slug: uniqueArtikelSlug(title, items),
    title,
    excerpt: "",
    category: text(input.category),
    image: "",
    author: "",
    date: input.date || now.toISOString().slice(0, 10),
    tags: [],
    content: "",
    status: published ? "published" : "draft",
    published,
  };
};

export const artikelMatchesSearch = (item: Row, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    artikelTitle(item),
    artikelSlug(item),
    artikelExcerpt(item),
    artikelCategory(item),
    artikelAuthor(item),
    artikelDate(item),
    artikelTags(item).join(" "),
    artikelPublished(item) ? "tayang published" : "draft",
  ].join(" ").toLowerCase();
  return needle.split(/\s+/).every((word) => haystack.includes(word));
};
