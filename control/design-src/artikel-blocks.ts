/**
 * Logika murni blok artikel Wawasan (editor ala Notion).
 *
 * Skema bersama dengan Company: artikel di `site_content.artikel`
 * membawa `blocks: [{ id, type, text?, items?, level?, src?, alt?,
 * caption? }]` dengan type paragraph | heading (level 2|3) | bullet |
 * numbered | checklist | quote | callout | image | divider |
 * product | portfolio. Blok kartu: `{ ref?, mode?: 'auto'|'manual' }`,
 * auto (default) dipilih Company dari relevansi artikel; artikel
 * mematikan sisipan otomatis lewat field `autoCards: false`. Versi
 * Inggris sejajar di `en.blocks`.
 *
 * - bullet/numbered: `items` array string.
 * - checklist: `items` array `{ text, checked }` supaya keadaan
 *   centang ikut tersimpan.
 * - Format lama tetap dibuka: `content` string markdown ringan
 *   (## subjudul, - daftar, 1. bernomor, > kutipan, [] ceklis,
 *   --- pemisah, ![alt](src) gambar) dan array blok lama
 *   `{ heading, body, list }` dikonversi ke blocks saat disimpan.
 * - Saat disimpan, `content` string ditulis ulang dari blocks agar
 *   pembaca lama Company tetap menampilkan isi yang sama.
 * - Field tak dikenal pada artikel maupun blok dipertahankan.
 */

import type { Row } from "./artikel-company";

export type ArtikelBlockType =
  | "paragraph" | "heading" | "bullet" | "numbered" | "checklist"
  | "quote" | "callout" | "image" | "divider" | "product" | "portfolio" | "blueprint" | "hardware";

export type ArtikelCheckItem = { text: string; checked: boolean };

export type ArtikelBlock = Row & {
  id: string;
  type: ArtikelBlockType;
  text?: string;
  items?: string[] | ArtikelCheckItem[];
  level?: 2 | 3;
  src?: string;
  alt?: string;
  caption?: string;
  /** Blok kartu product/portfolio: ref slug/id pilihan manual. */
  ref?: string;
  /** auto = dipilih Company dari relevansi artikel; manual = ref. */
  mode?: "auto" | "manual";
};

export const ARTIKEL_BLOCK_TYPES: {
  type: ArtikelBlockType; label: string; hint: string; level?: 2 | 3;
}[] = [
  { type: "paragraph", label: "Paragraf", hint: "Teks biasa" },
  { type: "heading", label: "Subjudul", hint: "Judul bagian", level: 2 },
  { type: "heading", label: "Subjudul kecil", hint: "Judul sub-bagian", level: 3 },
  { type: "bullet", label: "Daftar poin", hint: "Poin tanpa nomor" },
  { type: "numbered", label: "Daftar bernomor", hint: "Langkah berurutan" },
  { type: "checklist", label: "Ceklis", hint: "Poin yang bisa dicentang" },
  { type: "quote", label: "Kutipan", hint: "Kutipan menonjol" },
  { type: "callout", label: "Sorotan", hint: "Kotak penekanan" },
  { type: "image", label: "Gambar", hint: "Foto dari unggahan atau tautan" },
  { type: "divider", label: "Pemisah", hint: "Garis pemisah bagian" },
  { type: "product", label: "Kartu produk", hint: "Produk terkait, otomatis atau pilih sendiri" },
  { type: "portfolio", label: "Kartu portofolio", hint: "Proyek terkait, otomatis atau pilih sendiri" },
  { type: "hardware", label: "Kartu hardware", hint: "Perangkat terkait, otomatis atau pilih sendiri" },
];

const BLOCK_TYPE_SET = new Set<string>([
  "paragraph", "heading", "bullet", "numbered", "checklist",
  "quote", "callout", "image", "divider", "product", "portfolio", "blueprint", "hardware",
]);

let blockSeq = 0;
export const newBlockId = (): string =>
  `blok-${Date.now().toString(36)}-${(blockSeq += 1).toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const asRow = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? { ...(value as Row) } : {};

const text = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

export const emptyBlock = (type: ArtikelBlockType = "paragraph", level?: 2 | 3): ArtikelBlock => {
  const block: ArtikelBlock = { id: newBlockId(), type };
  if (type === "heading") block.level = level ?? 2;
  if (type === "bullet" || type === "numbered") block.items = [""];
  else if (type === "checklist") block.items = [{ text: "", checked: false }];
  else if (type === "image") { block.src = ""; block.alt = ""; block.caption = ""; }
  else if (type === "product" || type === "portfolio" || type === "blueprint" || type === "hardware") { block.mode = "auto"; block.ref = ""; }
  else if (type !== "divider") block.text = "";
  return block;
};

const normalizeCheckItems = (raw: unknown): ArtikelCheckItem[] => {
  if (!Array.isArray(raw)) return [{ text: "", checked: false }];
  const items = raw.map((entry) =>
    entry && typeof entry === "object"
      ? { text: text((entry as Row).text), checked: (entry as Row).checked === true }
      : { text: text(entry), checked: false });
  return items.length ? items : [{ text: "", checked: false }];
};

const normalizeStringItems = (raw: unknown, fallbackText: string): string[] => {
  if (Array.isArray(raw)) {
    const items = raw.map((entry) =>
      entry && typeof entry === "object" ? text((entry as Row).text) : text(entry));
    return items.length ? items : [""];
  }
  if (fallbackText.trim()) return fallbackText.split("\n").map((v) => v.trim()).filter(Boolean);
  return [""];
};

/** Satu blok mentah dari database → blok editor (field asing utuh). */
export const normalizeBlock = (raw: unknown): ArtikelBlock | null => {
  const row = asRow(raw);
  const type = text(row.type).trim().toLowerCase();
  if (!BLOCK_TYPE_SET.has(type)) return null;
  const block: ArtikelBlock = {
    ...row,
    id: text(row.id).trim() || newBlockId(),
    type: type as ArtikelBlockType,
  };
  if (block.type === "heading") {
    block.level = Number(row.level) === 3 ? 3 : 2;
    block.text = text(row.text);
    delete block.items;
  } else if (block.type === "bullet" || block.type === "numbered") {
    block.items = normalizeStringItems(row.items, text(row.text));
    delete block.text;
  } else if (block.type === "checklist") {
    block.items = normalizeCheckItems(row.items);
    delete block.text;
  } else if (block.type === "image") {
    block.src = text(row.src ?? row.url ?? row.image);
    block.alt = text(row.alt);
    block.caption = text(row.caption);
    delete block.text;
    delete block.items;
  } else if (block.type === "divider") {
    delete block.text;
    delete block.items;
  } else if (block.type === "product" || block.type === "portfolio" || block.type === "blueprint" || block.type === "hardware") {
    block.ref = text(row.ref).trim();
    block.mode = text(row.mode).trim().toLowerCase() === "manual" && block.ref ? "manual" : "auto";
    if (block.mode === "auto") block.ref = "";
    delete block.text;
    delete block.items;
  } else {
    block.text = text(row.text);
    delete block.items;
  }
  return block;
};

/** Parse `content` string lama (markdown ringan) menjadi blok. */
export const blocksFromContentText = (raw: string): ArtikelBlock[] => {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ArtikelBlock[] = [];
  let paragraph: string[] = [];
  const flushParagraph = () => {
    const joined = paragraph.join("\n").trim();
    paragraph = [];
    if (joined) blocks.push({ ...emptyBlock("paragraph"), text: joined });
  };
  const pushList = (type: "bullet" | "numbered" | "checklist", item: string | ArtikelCheckItem) => {
    flushParagraph();
    const last = blocks[blocks.length - 1];
    if (last && last.type === type && Array.isArray(last.items)) {
      (last.items as unknown[]).push(item);
    } else {
      blocks.push({ ...emptyBlock(type), items: [item] as ArtikelBlock["items"] });
    }
  };
  for (const line of lines) {
    const trimmed = line.trim();
    const heading = /^(#{2,3})\s+(.*)$/.exec(trimmed);
    const check = /^[-*]\s+\[( |x|X)\]\s*(.*)$/.exec(trimmed) || /^\[\s?\]\s*(.*)$/.exec(trimmed);
    const bullet = /^[-*]\s+(.*)$/.exec(trimmed);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    const quote = /^>\s?(.*)$/.exec(trimmed);
    const image = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*(.*)$/.exec(trimmed);
    if (!trimmed) { flushParagraph(); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph();
      blocks.push(emptyBlock("divider"));
    } else if (heading) {
      flushParagraph();
      blocks.push({ ...emptyBlock("heading", heading[1].length === 3 ? 3 : 2), text: heading[2].trim() });
    } else if (image) {
      flushParagraph();
      blocks.push({ ...emptyBlock("image"), alt: image[1], src: image[2], caption: image[3].trim() });
    } else if (check) {
      const checked = check.length === 3 && /x/i.test(check[1]);
      pushList("checklist", { text: (check[check.length - 1] ?? "").trim(), checked });
    } else if (bullet) {
      pushList("bullet", bullet[1].trim());
    } else if (numbered) {
      pushList("numbered", numbered[1].trim());
    } else if (quote) {
      flushParagraph();
      const last = blocks[blocks.length - 1];
      if (last && last.type === "quote") last.text = `${last.text ?? ""}\n${quote[1]}`.trim();
      else blocks.push({ ...emptyBlock("quote"), text: quote[1].trim() });
    } else {
      paragraph.push(line.trim());
    }
  }
  flushParagraph();
  return blocks;
};

/** Array blok lama `{ heading, body, list }` → blok baru. */
const blocksFromLegacyArray = (raw: unknown[]): ArtikelBlock[] => {
  const blocks: ArtikelBlock[] = [];
  for (const entry of raw) {
    if (typeof entry === "string") {
      blocks.push(...blocksFromContentText(entry));
      continue;
    }
    const normalized = normalizeBlock(entry);
    if (normalized) { blocks.push(normalized); continue; }
    const row = asRow(entry);
    const heading = text(row.heading ?? row.title ?? row.judul).trim();
    const body = text(row.body ?? row.text ?? row.isi ?? row.desc).trim();
    const listRaw = row.list ?? row.items ?? row.daftar;
    const list = (Array.isArray(listRaw) ? listRaw.map(text) : text(listRaw).split("\n"))
      .map((v) => v.trim()).filter(Boolean);
    if (heading) blocks.push({ ...emptyBlock("heading", 2), text: heading });
    if (body) blocks.push(...blocksFromContentText(body));
    if (list.length) blocks.push({ ...emptyBlock("bullet"), items: list });
  }
  return blocks;
};

/**
 * Blok editor dari satu sumber artikel (item utama atau `en`):
 * `blocks` baru didahulukan, format lama dikonversi.
 */
export const artikelBlocksOf = (source: Row): ArtikelBlock[] => {
  if (Array.isArray(source.blocks)) {
    const blocks = source.blocks
      .map(normalizeBlock)
      .filter((b): b is ArtikelBlock => b !== null);
    if (blocks.length) return blocks;
  }
  const raw = source.content ?? source.body ?? source.isi;
  if (typeof raw === "string") return blocksFromContentText(raw);
  if (Array.isArray(raw)) return blocksFromLegacyArray(raw);
  return [];
};

/** Blok → `content` string markdown ringan (kompatibilitas lama). */
export const blocksToContentText = (blocks: ArtikelBlock[]): string =>
  blocks.map((block) => {
    switch (block.type) {
      case "heading": return `${block.level === 3 ? "###" : "##"} ${text(block.text).trim()}`;
      case "bullet":
        return (block.items as string[] ?? []).filter((v) => v.trim())
          .map((v) => `- ${v.trim()}`).join("\n");
      case "numbered":
        return (block.items as string[] ?? []).filter((v) => v.trim())
          .map((v, i) => `${i + 1}. ${v.trim()}`).join("\n");
      case "checklist":
        return (block.items as ArtikelCheckItem[] ?? []).filter((v) => v.text.trim())
          .map((v) => `- [${v.checked ? "x" : " "}] ${v.text.trim()}`).join("\n");
      case "quote":
        return text(block.text).split("\n").map((v) => `> ${v}`).join("\n");
      case "callout": return text(block.text).trim();
      case "image":
        return block.src ? `![${text(block.alt)}](${block.src})${block.caption ? ` ${block.caption}` : ""}` : "";
      case "divider": return "---";
      case "product":
      case "portfolio": return "";
      case "blueprint": return "";
      case "hardware": return "";
      default: return text(block.text).trim();
    }
  }).filter((part) => part.trim()).join("\n\n");

/** Blok siap simpan: buang blok kosong, rapikan item kosong. */
export const cleanBlocksForSave = (blocks: ArtikelBlock[]): ArtikelBlock[] =>
  blocks.flatMap((block) => {
    if (block.type === "divider") return [block];
    if (block.type === "product" || block.type === "portfolio" || block.type === "blueprint" || block.type === "hardware") {
      return block.mode === "manual" && block.ref?.trim()
        ? [{ ...block, mode: "manual" as const, ref: block.ref.trim() }]
        : [{ ...block, mode: "auto" as const, ref: "" }];
    }
    if (block.type === "image") {
      return block.src?.trim() ? [{ ...block, src: block.src.trim() }] : [];
    }
    if (block.type === "bullet" || block.type === "numbered") {
      const items = (block.items as string[] ?? []).map((v) => v.trim()).filter(Boolean);
      return items.length ? [{ ...block, items }] : [];
    }
    if (block.type === "checklist") {
      const items = (block.items as ArtikelCheckItem[] ?? [])
        .map((v) => ({ text: v.text.trim(), checked: v.checked }))
        .filter((v) => v.text);
      return items.length ? [{ ...block, items }] : [];
    }
    return text(block.text).trim() ? [{ ...block, text: text(block.text).trim() }] : [];
  });

/** Jumlah kata isi blok (menit baca). */
export const blocksWordCount = (blocks: ArtikelBlock[]): number =>
  blocksToContentText(blocks).split(/\s+/).filter(Boolean).length;

/* ---------- inline markdown ringan: **tebal**, *miring*, [tautan](url) ---------- */

export type InlinePart =
  | { kind: "text"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "em"; text: string }
  | { kind: "link"; text: string; href: string };

const INLINE_RE = /(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)\s]+\))/g;

export const parseInline = (raw: string): InlinePart[] => {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of raw.matchAll(INLINE_RE)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ kind: "text", text: raw.slice(last, index) });
    const token = match[0];
    if (token.startsWith("**")) {
      parts.push({ kind: "strong", text: token.slice(2, -2) });
    } else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      const href = link?.[2] ?? "";
      if (link && /^(https?:\/\/|mailto:|\/)/i.test(href)) {
        parts.push({ kind: "link", text: link[1], href });
      } else {
        parts.push({ kind: "text", text: token });
      }
    } else {
      parts.push({ kind: "em", text: token.slice(1, -1) });
    }
    last = index + token.length;
  }
  if (last < raw.length) parts.push({ kind: "text", text: raw.slice(last) });
  return parts;
};

/**
 * Shortcut markdown di awal blok paragraf: ## / ### heading,
 * - bullet, 1. numbered, > quote, [] checklist, --- divider.
 * Mengembalikan blok hasil ubah + sisa teks, atau null.
 */
export const markdownShortcut = (
  raw: string,
): { type: ArtikelBlockType; level?: 2 | 3; rest: string } | null => {
  const heading = /^(#{2,3})\s(.*)$/.exec(raw);
  if (heading) return { type: "heading", level: heading[1].length === 3 ? 3 : 2, rest: heading[2] };
  const check = /^\[\s?\]\s?(.*)$/.exec(raw) || /^[-*]\s+\[\s?\]\s?(.*)$/.exec(raw);
  if (check) return { type: "checklist", rest: check[1] };
  const bullet = /^[-*]\s(.*)$/.exec(raw);
  if (bullet) return { type: "bullet", rest: bullet[1] };
  const numbered = /^\d+[.)]\s(.*)$/.exec(raw);
  if (numbered) return { type: "numbered", rest: numbered[1] };
  const quote = /^>\s(.*)$/.exec(raw);
  if (quote) return { type: "quote", rest: quote[1] };
  if (/^(-{3,}|\*{3,})$/.test(raw.trim())) return { type: "divider", rest: "" };
  return null;
};

/** Ubah tipe blok sambil membawa teks/item yang sudah ada. */
export const convertBlockType = (
  block: ArtikelBlock,
  type: ArtikelBlockType,
  level?: 2 | 3,
): ArtikelBlock => {
  const currentText = block.type === "bullet" || block.type === "numbered"
    ? (block.items as string[] ?? []).join("\n")
    : block.type === "checklist"
      ? (block.items as ArtikelCheckItem[] ?? []).map((v) => v.text).join("\n")
      : text(block.text);
  const next: ArtikelBlock = { ...block, type };
  delete next.text; delete next.items; delete next.level;
  delete next.src; delete next.alt; delete next.caption;
  delete next.ref; delete next.mode;
  if (type === "heading") { next.level = level ?? 2; next.text = currentText.split("\n")[0] ?? ""; }
  else if (type === "bullet" || type === "numbered") {
    next.items = currentText.split("\n").map((v) => v.trim()).filter(Boolean);
    if (!(next.items as string[]).length) next.items = [""];
  } else if (type === "checklist") {
    next.items = currentText.split("\n").map((v) => v.trim()).filter(Boolean)
      .map((v) => ({ text: v, checked: false }));
    if (!(next.items as ArtikelCheckItem[]).length) next.items = [{ text: "", checked: false }];
  } else if (type === "image") {
    next.src = block.src ?? ""; next.alt = block.alt ?? ""; next.caption = block.caption ?? "";
  } else if (type === "product" || type === "portfolio" || type === "blueprint" || type === "hardware") {
    next.mode = block.mode === "manual" && block.ref ? "manual" : "auto";
    next.ref = next.mode === "manual" ? block.ref : "";
  } else if (type !== "divider") {
    next.text = currentText;
  }
  return next;
};

/**
 * Kerangka baku artikel baru dari template SOP Kasir Anti Maling —
 * urutan dan nama bagian sama dengan TEMPLATE_ISI_ARTIKEL Company
 * (company-astro/src/data/artikel.ts). Blok placeholder berisi
 * petunjuk isi dalam kurung siku yang tinggal diganti penulis,
 * termasuk blok kartu portfolio + product mode auto yang sudah
 * tersisip di tengah kerangka.
 */
export const templateArtikelBlocks = (): ArtikelBlock[] => {
  const para = (text: string): ArtikelBlock => ({ ...emptyBlock("paragraph"), text });
  const head = (text: string): ArtikelBlock => ({ ...emptyBlock("heading", 2), text });
  return [
    // 1. Pembuka: pengalaman/masalah nyata (tanpa heading)
    para("[Paragraf pembuka: pengalaman pahit atau masalah nyata yang dirasakan pembaca. Ceritakan konkret, jangan teori.]"),
    para("[Janji artikel ini: apa yang akan pembaca dapat, buat siapa (warung/toko/kafe/ritel), dan tujuan akhirnya.]"),
    // 2. Kenapa masalah sering tidak ketahuan
    head("Kenapa [Masalah] Sering Tidak Ketahuan"),
    para("[Bentuk masalah sebenarnya: kecil, tersebar, menyamar jadi kesalahan biasa.]"),
    para("[Kenapa cara manual memperparah masalah ini, lalu prinsip penutupnya.]"),
    // 3. Celah/pola yang paling sering dipakai
    head("Celah [Masalah] yang Paling Sering Dipakai"),
    para("[Pengantar pola-pola yang paling sering terjadi di lapangan.]"),
    {
      ...emptyBlock("bullet"),
      items: [
        "[Nama pola 1]: [penjelasan singkat]",
        "[Nama pola 2]: [penjelasan singkat]",
        "[Nama pola 3]: [penjelasan singkat]",
        "[Nama pola 4]: [penjelasan singkat]",
      ],
    },
    para("[Pola umumnya, lalu tautan internal artikel terkait: [teks tautan](/artikel/slug-artikel).]"),
    // 4. Aturan dasar yang wajib jalan
    head("Aturan Dasar [Topik] yang Wajib Jalan"),
    {
      ...emptyBlock("numbered"),
      items: [
        "Aturan pertama: [aturan + alasannya]",
        "Aturan kedua: [aturan + alasannya]",
        "Aturan ketiga: [aturan + alasannya]",
      ],
    },
    // 5. SOP langkah demi langkah
    head("SOP [Proses] Tanpa [Masalah] Misterius"),
    para("[Kenapa langkah-langkah ini penting dan apa yang terjadi kalau dilewati.]"),
    {
      ...emptyBlock("checklist"),
      items: [
        { text: "[Langkah 1 yang bisa langsung dipraktikkan]", checked: false },
        { text: "[Langkah 2]", checked: false },
        { text: "[Langkah 3]", checked: false },
        { text: "[Langkah penutup + siapa yang memeriksa]", checked: false },
      ],
    },
    { ...emptyBlock("callout"), text: "[Prinsip kuncinya, mis. catat apa adanya — selisih yang tercatat bisa ditelusuri, yang ditutupi jadi kebiasaan.]" },
    // Kartu portofolio terkait (otomatis) di tengah kerangka.
    { ...emptyBlock("portfolio"), mode: "auto", ref: "" },
    // 6. Titik paling berbahaya / pengecualian
    head("[Titik Paling Berbahaya]: [Risiko Terbesarnya]"),
    para("[Risiko terbesar di titik ini dan kenapa sering lolos.]"),
    para("[Batas kewenangan yang jelas dan cara memeriksa polanya berkala.]"),
    // 7. Pasangan wajib / pendukung
    head("[Pendukung]: Pasangan Wajib [SOP Utama]"),
    para("[Hal pendukung yang membuat SOP utama benar-benar bekerja.]"),
    para("[Jadwal realistisnya, lalu tautan internal artikel pasangannya: [teks tautan](/artikel/slug-artikel).]"),
    // 8. Peran aplikasi Kasol
    head("Peran Aplikasi Kasir dalam [Menutup Celah/Menyelesaikan Masalah]"),
    para("[Fitur yang perlu dipastikan ada — jujur, tanpa klaim karangan.]"),
    para("[Kaitannya dengan ekosistem Kasir Solo. Alat saja tidak cukup tanpa kebiasaan.]"),
    // Kartu produk terkait (otomatis) sesudah peran aplikasi.
    { ...emptyBlock("product"), mode: "auto", ref: "" },
    // 9. Budaya / sisi manusia
    head("Membangun Budaya [Positif], Bukan Budaya [Negatif]"),
    para("[Cara menjelaskan aturan ini ke tim supaya diterima, bukan ditakuti.]"),
    para("[Jalan keluar manusiawinya, supaya SOP tidak membuat suasana tegang.]"),
    // 10. Kesimpulan + langkah mulai + CTA
    head("Kesimpulan"),
    para("[Ringkasan: celah apa yang tertutup kalau kerangka ini jalan.]"),
    para("[Langkah konkret mulai minggu ini. Tutup dengan CTA halus di kalimat terakhir.]"),
  ];
};
