/**
 * Editor artikel Wawasan ala Notion (Konten Web → Artikel Wawasan).
 *
 * Satu artikel dibuka sebagai halaman editor: sampul di atas, judul
 * besar bisa diedit langsung, ringkasan, baris properti ringkas
 * (kategori, penulis, tanggal, tag, alamat, status), lalu badan
 * artikel berbasis blok — Enter blok baru, "/" menu tipe blok,
 * handle drag urut ulang, menu blok, shortcut markdown.
 *
 * Data tetap satu sumber Supabase `site_content.artikel`; editor ini
 * hanya mengubah draf di layar + autosave draf lokal perangkat.
 * Menulis ke produksi hanya lewat tombol Simpan/Tayangkan yang
 * dikonfirmasi admin. Skema blok: lihat artikel-blocks.ts.
 */

import {
  Fragment, useEffect, useMemo, useRef, useState,
  type KeyboardEvent as ReactKeyboardEvent, type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { CustomDatePicker, CustomFileInput, CustomTextInput } from "./controls";
import { SheetFooter } from "./sheet-footer";
import { pushToast } from "./toast";
import {
  artikelAuthor, artikelCategory, artikelDate, artikelExcerpt, artikelId,
  artikelImage, artikelImageForSave, artikelPublished, artikelSlug, artikelTags, artikelTitle,
  patchArtikelItem, slugifyArtikel, uniqueArtikelSlug, validArtikelDate,
  validArtikelImageUrl, type ArtikelContent, type Row,
} from "./artikel-company";
import {
  ARTIKEL_BLOCK_TYPES, artikelBlocksOf, blocksToContentText, blocksWordCount,
  cleanBlocksForSave, convertBlockType, emptyBlock, markdownShortcut,
  newBlockId, parseInline,
  type ArtikelBlock, type ArtikelBlockType, type ArtikelCheckItem,
} from "./artikel-blocks";

type Lang = "id" | "en";

type EnDraft = { title: string; excerpt: string; category: string; blocks: ArtikelBlock[] };

type Draft = {
  title: string; slug: string; excerpt: string; category: string;
  author: string; date: string; tags: string; published: boolean;
  image: string; imageAlt: string; imagePublicId: string; coverSource: string;
  blocks: ArtikelBlock[];
  autoCards: boolean;
  en: EnDraft | null;
  enRemoved: boolean;
};

const s = (v: unknown): string => (v === null || v === undefined ? "" : String(v));

const draftFromItem = (item: Row): Draft => {
  const enRaw = item.en && typeof item.en === "object" && !Array.isArray(item.en)
    ? item.en as Row : null;
  const blocks = artikelBlocksOf(item);
  return {
    title: artikelTitle(item),
    slug: artikelSlug(item),
    excerpt: artikelExcerpt(item),
    category: artikelCategory(item),
    author: artikelAuthor(item),
    date: artikelDate(item),
    tags: artikelTags(item).join(", "),
    published: artikelPublished(item),
    image: artikelImage(item),
    imageAlt: s(item.image_alt),
    imagePublicId: s(item.image_public_id),
    coverSource: s(item.coverSource),
    blocks: blocks.length ? blocks : [emptyBlock("paragraph")],
    autoCards: item.autoCards !== false,
    en: enRaw ? {
      title: s(enRaw.title ?? enRaw.judul),
      excerpt: s(enRaw.excerpt ?? enRaw.desc),
      category: s(enRaw.category ?? enRaw.kategori),
      blocks: (() => { const b = artikelBlocksOf(enRaw); return b.length ? b : [emptyBlock("paragraph")]; })(),
    } : null,
    enRemoved: false,
  };
};

const fmtDateLong = (iso: string): string => {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso
    : new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(d);
};

const readMinutes = (blocks: ArtikelBlock[]): number => {
  const words = blocksWordCount(blocks);
  return words ? Math.max(1, Math.round(words / 180)) : 0;
};

/* ---------- kartu produk/portofolio terkait ---------- */
export type ArtikelCardOption = {
  ref: string; name: string; desc: string; image: string; meta: string;
};

const STOPWORDS = new Set([
  "yang", "dan", "untuk", "dengan", "dari", "pada", "ini", "itu", "atau",
  "cara", "agar", "lebih", "jadi", "sudah", "tidak", "bisa", "anda",
  "kami", "kita", "the", "and", "for", "with", "your", "how",
]);
const tokensOf = (raw: string): Set<string> =>
  new Set(raw.toLowerCase().split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w)));

/** Skor relevansi sederhana: kata judul/ringkasan/tag/kategori yang
 *  muncul di nama+deskripsi kandidat (judul berbobot lebih). */
const relevanceScore = (articleText: string, titleText: string, candidateText: string): number => {
  const candidate = tokensOf(candidateText);
  let score = 0;
  for (const w of tokensOf(articleText)) if (candidate.has(w)) score += 1;
  for (const w of tokensOf(titleText)) if (candidate.has(w)) score += 2;
  return score;
};

/** Produk yang benar-benar dijual: status live + visible + active. */
export const productCardOptions = (products: Row[]): ArtikelCardOption[] =>
  products
    .filter((p) => s(p.status).toLowerCase() === "live" && p.visible === true && p.active === true)
    .map((p) => ({
      ref: s(p.app_type).trim() || s(p.id).trim(),
      name: s(p.name).trim(),
      desc: s(p.tagline).trim() || s(p.description).trim(),
      image: s(p.image_url).trim(),
      meta: s(p.price_label).trim(),
    }))
    .filter((o) => o.ref && o.name);

/** Proyek portofolio site_content.projects; slug sama seperti Company. */
export const portfolioCardOptions = (projects: Row[]): ArtikelCardOption[] =>
  projects.map((p) => ({
    ref: slugifyArtikel(`${s(p.client)}-${s(p.city)}`),
    name: s(p.title).trim() || s(p.client).trim(),
    desc: s(p.desc ?? p.description).trim(),
    image: s(p.image).trim(),
    meta: [s(p.client).trim(), s(p.city).trim(), s(p.category).trim()].filter(Boolean).join(" · "),
  })).filter((o) => o.ref && o.name);

/** Blueprint Ide Bisnis tayang dari site_content.ide_bisnis_catalog. */
export const blueprintCardOptions = (blueprints: Row[]): ArtikelCardOption[] =>
  blueprints
    .filter((b) => b.visible !== false && b.active !== false && s(b.status).toLowerCase() !== "draft")
    .map((b) => ({
      ref: s(b.slug).trim() || s(b.key).trim(),
      name: s(b.name).trim(),
      desc: s(b.description).trim(),
      image: s(b.imageUrl ?? b.image_url).trim(),
      meta: [s(b.category).trim(), s(b.modalLabel).trim(), s(b.estimate).trim()].filter(Boolean).join(" · "),
    }))
    .filter((o) => o.ref && o.name);

/**
 * Kandidat relevan (skor > 0), lalu dipilih ACAK berbobot skor —
 * bukan selalu teratas. Seed slug artikel + tanggal hari ini
 * membuat pilihan stabil dalam sehari dan berputar harian,
 * sama seperti sisi Company.
 */
const pickRelevant = (
  options: ArtikelCardOption[], articleText: string, titleText: string, seed: string,
): ArtikelCardOption | null => {
  if (!options.length) return null;
  const scored = options.map((option) => ({
    option,
    score: relevanceScore(articleText, titleText,
      `${option.name} ${option.desc} ${option.meta} ${option.ref.replace(/-/g, " ")}`),
  }));
  const relevant = scored.filter((entry) => entry.score > 0);
  const pool = relevant.length ? relevant : scored;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const total = pool.reduce((sum, entry) => sum + entry.score + 1, 0);
  let roll = ((hash >>> 0) / 4294967296) * total;
  for (const entry of pool) {
    roll -= entry.score + 1;
    if (roll <= 0) return entry.option;
  }
  return pool[pool.length - 1].option;
};

/** Teks inline markdown ringan → elemen aman (tanpa HTML mentah). */
function InlineText({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, i) => {
        if (part.kind === "strong") return <strong key={i}>{part.text}</strong>;
        if (part.kind === "em") return <em key={i}>{part.text}</em>;
        if (part.kind === "link") {
          return <a key={i} href={part.href} target="_blank" rel="noreferrer">{part.text}</a>;
        }
        return <Fragment key={i}>{part.text}</Fragment>;
      })}
    </>
  );
}

/** Textarea yang tingginya mengikuti isi (blok teks ala Notion). */
function AutoText({
  value, onChange, onKeyDown, placeholder, className, ariaLabel, autoFocusRef, disabled,
}: {
  value: string;
  onChange: (next: string, caret: number) => void;
  onKeyDown?: (e: ReactKeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  className?: string;
  ariaLabel: string;
  autoFocusRef?: (el: HTMLTextAreaElement | null) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  const resize = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };
  useEffect(resize, [value]);
  return (
    <textarea
      ref={(el) => { ref.current = el; autoFocusRef?.(el); }}
      className={`notion-text ${className ?? ""}`}
      value={value}
      rows={1}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      onChange={(e) => { onChange(e.target.value, e.target.selectionStart ?? e.target.value.length); }}
      onKeyDown={onKeyDown}
      onFocus={resize}
    />
  );
}

const BLOCK_PLACEHOLDER: Record<string, string> = {
  paragraph: "Ketik / untuk blok",
  heading: "Subjudul",
  quote: "Kutipan",
  callout: "Sorotan penting",
};

export function ArtikelNotionEditor({
  initialContent, initialIndex, onClose, products = [], projects = [], blueprints = [], hardware = [], isNew = false,
}: {
  initialContent: ArtikelContent;
  initialIndex: number;
  onClose: () => void;
  /** Artikel baru dari kerangka template, belum ada di server. */
  isNew?: boolean;
  /** Tabel products apa adanya; editor menyaring live+visible+active. */
  products?: Row[];
  /** site_content.projects apa adanya. */
  projects?: Row[];
  /** site_content.ide_bisnis_catalog apa adanya. */
  blueprints?: Row[];
  /** site_content.hardware apa adanya. */
  hardware?: Row[];
}) {
  const queryClient = useQueryClient();
  const [content, setContent] = useState(initialContent);
  const item = content.items[initialIndex];
  const [draft, setDraft] = useState<Draft | null>(() => (item ? draftFromItem(item) : null));
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    isNew ? "" : item ? JSON.stringify(draftFromItem(item)) : "");
  const [lang, setLang] = useState<Lang>("id");
  const [mode, setMode] = useState<"tulis" | "pratinjau">("tulis");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<null | { publish: boolean }>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [localDraftAt, setLocalDraftAt] = useState<string>("");
  const [restoreOffer, setRestoreOffer] = useState<null | { at: string; draft: Draft }>(null);
  const [coverLink, setCoverLink] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [slashFor, setSlashFor] = useState<null | { blockId: string; query: string; active: number }>(null);
  const [menuFor, setMenuFor] = useState<string>("");
  const [pickerFor, setPickerFor] = useState<string>("");
  const [pickerQuery, setPickerQuery] = useState("");
  const [dragId, setDragId] = useState<string>("");
  const [dropHint, setDropHint] = useState<string>("");
  const fieldRefs = useRef(new Map<string, HTMLTextAreaElement>());
  const pendingFocus = useRef<null | { key: string; caret?: number }>(null);

  const draftKey = item ? `kasol-artikel-draf-${artikelId(item, initialIndex)}` : "";
  const categories = useMemo(
    () => [...new Set(content.items.map(artikelCategory).filter(Boolean))],
    [content.items],
  );
  const dirty = draft !== null && JSON.stringify(draft) !== savedSnapshot;

  /* Draf lokal: tawarkan pulihkan bila ada simpanan perangkat yang
     berbeda dari isi server saat editor dibuka. */
  useEffect(() => {
    if (!draftKey || !item || isNew) return;
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { at?: string; draft?: Draft };
      if (parsed.draft && JSON.stringify(parsed.draft) !== savedSnapshot) {
        setRestoreOffer({ at: s(parsed.at), draft: parsed.draft });
      }
    } catch { /* draf lokal rusak diabaikan */ }
    // hanya sekali saat dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Autosave draf lokal (bukan ke server) tiap perubahan. */
  useEffect(() => {
    if (!draft || !draftKey || restoreOffer) return;
    const timer = window.setTimeout(() => {
      try {
        if (JSON.stringify(draft) === savedSnapshot) {
          window.localStorage.removeItem(draftKey);
          setLocalDraftAt("");
        } else {
          const at = new Date().toISOString();
          window.localStorage.setItem(draftKey, JSON.stringify({ at, draft }));
          setLocalDraftAt(at);
        }
      } catch { /* penyimpanan perangkat penuh/ditolak: abaikan */ }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [draft, draftKey, savedSnapshot, restoreOffer]);

  useEffect(() => {
    if (!pendingFocus.current) return;
    const { key, caret } = pendingFocus.current;
    const el = fieldRefs.current.get(key);
    if (el) {
      el.focus();
      const pos = caret ?? el.value.length;
      try { el.setSelectionRange(pos, pos); } catch { /* abaikan */ }
      pendingFocus.current = null;
    }
  });

  if (!item || !draft) {
    return (
      <div className="notion-empty">
        Artikel tidak ditemukan. Tutup lalu buka lagi daftar artikel.
      </div>
    );
  }

  const blocks = lang === "en" && draft.en ? draft.en.blocks : draft.blocks;
  const setBlocks = (next: ArtikelBlock[]) => {
    setDraft((d) => {
      if (!d) return d;
      if (lang === "en" && d.en) return { ...d, en: { ...d.en, blocks: next } };
      return { ...d, blocks: next };
    });
  };
  const patchDraft = (patch: Partial<Draft>) =>
    setDraft((d) => (d ? { ...d, ...patch } : d));
  const patchEn = (patch: Partial<EnDraft>) =>
    setDraft((d) => (d && d.en ? { ...d, en: { ...d.en, ...patch } } : d));

  const focusBlock = (blockId: string, itemIndex?: number, caret?: number) => {
    pendingFocus.current = {
      key: itemIndex === undefined ? blockId : `${blockId}:${itemIndex}`,
      caret,
    };
  };

  const updateBlock = (blockId: string, next: ArtikelBlock) =>
    setBlocks(blocks.map((b) => (b.id === blockId ? next : b)));

  const insertBlockAfter = (blockId: string, block: ArtikelBlock, focus = true) => {
    const at = blocks.findIndex((b) => b.id === blockId);
    const next = [...blocks];
    next.splice(at + 1, 0, block);
    setBlocks(next);
    if (focus) focusBlock(block.id, block.type === "bullet" || block.type === "numbered" || block.type === "checklist" ? 0 : undefined, 0);
    return block;
  };

  const removeBlock = (blockId: string, focusPrev = true) => {
    const at = blocks.findIndex((b) => b.id === blockId);
    const next = blocks.filter((b) => b.id !== blockId);
    setBlocks(next.length ? next : [emptyBlock("paragraph")]);
    setMenuFor("");
    if (focusPrev && at > 0) {
      const prev = blocks[at - 1];
      focusBlock(prev.id,
        prev.type === "bullet" || prev.type === "numbered" || prev.type === "checklist"
          ? (prev.items?.length ?? 1) - 1 : undefined);
    }
  };

  const moveBlock = (blockId: string, dir: -1 | 1) => {
    const at = blocks.findIndex((b) => b.id === blockId);
    const to = at + dir;
    if (at < 0 || to < 0 || to >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(at, 1);
    next.splice(to, 0, moved);
    setBlocks(next);
  };

  const applySlashChoice = (block: ArtikelBlock, type: ArtikelBlockType, level?: 2 | 3) => {
    const converted = convertBlockType({ ...block, text: "" }, type, level);
    updateBlock(block.id, converted);
    setSlashFor(null);
    focusBlock(block.id,
      type === "bullet" || type === "numbered" || type === "checklist" ? 0 : undefined, 0);
  };

  /* ---------- penanganan ketik blok teks ---------- */
  const onTextBlockChange = (block: ArtikelBlock, value: string) => {
    if (block.type === "paragraph") {
      if (value.startsWith("/") && !value.includes("\n")) {
        updateBlock(block.id, { ...block, text: value });
        setSlashFor({ blockId: block.id, query: value.slice(1).toLowerCase(), active: 0 });
        return;
      }
      const shortcut = markdownShortcut(value);
      if (shortcut && (block.text ?? "") !== value) {
        const converted = convertBlockType({ ...block, text: shortcut.rest }, shortcut.type, shortcut.level);
        if (converted.type === "bullet" || converted.type === "numbered") {
          converted.items = [shortcut.rest];
        } else if (converted.type === "checklist") {
          converted.items = [{ text: shortcut.rest, checked: false }];
        } else if (converted.type !== "divider") {
          converted.text = shortcut.rest;
        }
        updateBlock(block.id, converted);
        if (converted.type === "divider") {
          insertBlockAfter(block.id, emptyBlock("paragraph"));
        } else {
          focusBlock(block.id,
            converted.type === "bullet" || converted.type === "numbered" || converted.type === "checklist"
              ? 0 : undefined, shortcut.rest.length);
        }
        return;
      }
    }
    if (slashFor?.blockId === block.id && !value.startsWith("/")) setSlashFor(null);
    updateBlock(block.id, { ...block, text: value });
  };

  const slashOptions = slashFor
    ? ARTIKEL_BLOCK_TYPES.filter((opt) =>
        !slashFor.query
        || opt.label.toLowerCase().includes(slashFor.query)
        || opt.type.includes(slashFor.query))
    : [];

  const onTextBlockKey = (block: ArtikelBlock) => (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (slashFor?.blockId === block.id && slashOptions.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const dir = e.key === "ArrowDown" ? 1 : -1;
        setSlashFor({ ...slashFor, active: (slashFor.active + dir + slashOptions.length) % slashOptions.length });
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const opt = slashOptions[Math.min(slashFor.active, slashOptions.length - 1)];
        applySlashChoice(block, opt.type, opt.level);
        return;
      }
      if (e.key === "Escape") { setSlashFor(null); return; }
    }
    const el = e.currentTarget;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const caret = el.selectionStart ?? el.value.length;
      const before = el.value.slice(0, caret);
      const after = el.value.slice(caret);
      updateBlock(block.id, { ...block, text: before });
      insertBlockAfter(block.id, { ...emptyBlock("paragraph"), text: after });
    } else if (e.key === "Backspace" && el.selectionStart === 0 && el.selectionEnd === 0) {
      if (!el.value) {
        e.preventDefault();
        removeBlock(block.id);
      } else if (block.type !== "paragraph") {
        e.preventDefault();
        updateBlock(block.id, convertBlockType(block, "paragraph"));
        focusBlock(block.id, undefined, 0);
      }
    }
  };

  /* ---------- penanganan item daftar ---------- */
  const listItems = (block: ArtikelBlock): { text: string; checked?: boolean }[] =>
    block.type === "checklist"
      ? (block.items as ArtikelCheckItem[] ?? [])
      : (block.items as string[] ?? []).map((t) => ({ text: t }));

  const setListItems = (block: ArtikelBlock, items: { text: string; checked?: boolean }[]) => {
    updateBlock(block.id, {
      ...block,
      items: block.type === "checklist"
        ? items.map((v) => ({ text: v.text, checked: v.checked === true }))
        : items.map((v) => v.text),
    } as ArtikelBlock);
  };

  const onListItemKey = (block: ArtikelBlock, index: number) =>
    (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
      const items = listItems(block);
      const el = e.currentTarget;
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (!el.value.trim() && index === items.length - 1) {
          // Enter di item kosong terakhir: keluar daftar jadi paragraf.
          const kept = items.slice(0, index);
          if (kept.length) {
            setListItems(block, kept);
            insertBlockAfter(block.id, emptyBlock("paragraph"));
          } else {
            updateBlock(block.id, convertBlockType({ ...block, items: [] } as ArtikelBlock, "paragraph"));
            focusBlock(block.id, undefined, 0);
          }
          return;
        }
        const caret = el.selectionStart ?? el.value.length;
        const next = [...items];
        next[index] = { ...next[index], text: el.value.slice(0, caret) };
        next.splice(index + 1, 0, { text: el.value.slice(caret), checked: false });
        setListItems(block, next);
        focusBlock(block.id, index + 1, 0);
      } else if (e.key === "Backspace" && el.selectionStart === 0 && el.selectionEnd === 0 && !el.value) {
        e.preventDefault();
        if (items.length <= 1) {
          removeBlock(block.id);
        } else {
          setListItems(block, items.filter((_, i) => i !== index));
          focusBlock(block.id, Math.max(0, index - 1));
        }
      }
    };

  /* ---------- simpan ke produksi ---------- */
  const finalSlug = uniqueArtikelSlug(draft.slug || draft.title, content.items, initialIndex);
  const slugChanged = finalSlug !== artikelSlug(item);

  const validate = (): string => {
    if (!draft.title.trim()) return "Judul artikel wajib diisi.";
    if (!slugifyArtikel(draft.slug)) return "Alamat artikel wajib diisi huruf atau angka.";
    if (!validArtikelDate(draft.date)) return "Tanggal artikel belum valid.";
    if (!validArtikelImageUrl(draft.image)) return "Tautan sampul harus alamat http atau https yang valid.";
    for (const b of [...draft.blocks, ...(draft.en?.blocks ?? [])]) {
      if (b.type === "image" && b.src && !validArtikelImageUrl(b.src)) {
        return "Ada tautan gambar blok yang belum valid (harus http/https).";
      }
    }
    return "";
  };

  const save = async (publish: boolean) => {
    const problem = validate();
    if (problem) { setError(problem); setConfirm(null); return; }
    setBusy(true);
    setError("");
    try {
      const cleanId = cleanBlocksForSave(draft.blocks);
      const patch: Row = {
        title: draft.title.trim(),
        slug: finalSlug,
        excerpt: draft.excerpt.trim(),
        category: draft.category.trim(),
        author: draft.author.trim(),
        date: draft.date,
        tags: [...new Set(draft.tags.split(",").map((v) => v.trim()).filter(Boolean))],
        image: artikelImageForSave(item, draft.image, draft.coverSource),
        image_alt: draft.imageAlt.trim(),
        coverSource: draft.coverSource || undefined,
        image_public_id: draft.imagePublicId,
        blocks: cleanId,
        content: blocksToContentText(cleanId),
        status: publish ? "published" : "draft",
        published: publish,
      };
      let nextItem = patchArtikelItem(item, patch);
      if (draft.autoCards) {
        const { autoCards: _autoCards, ...rest } = nextItem;
        nextItem = rest;
      } else {
        nextItem = { ...nextItem, autoCards: false };
      }
      if (draft.enRemoved) {
        const { en: _en, ...rest } = nextItem;
        nextItem = rest;
      } else if (draft.en) {
        const cleanEn = cleanBlocksForSave(draft.en.blocks);
        const enBefore = item.en && typeof item.en === "object" && !Array.isArray(item.en)
          ? item.en as Row : {};
        nextItem = {
          ...nextItem,
          en: {
            ...enBefore,
            title: draft.en.title.trim(),
            excerpt: draft.en.excerpt.trim(),
            category: draft.en.category.trim(),
            blocks: cleanEn,
            content: blocksToContentText(cleanEn),
          },
        };
      }
      const next: ArtikelContent = {
        ...content,
        items: content.items.map((entry, i) => (i === initialIndex ? nextItem : entry)),
      };
      await api.saveSiteContentValue("artikel", next);
      setContent(next);
      const fresh = draftFromItem(nextItem);
      setDraft(fresh);
      setSavedSnapshot(JSON.stringify(fresh));
      try { window.localStorage.removeItem(draftKey); } catch { /* abaikan */ }
      setLocalDraftAt("");
      setConfirm(null);
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] }).catch(() => undefined);
      pushToast("success", publish
        ? "Artikel tersimpan dan tayang di Wawasan Company."
        : "Artikel tersimpan sebagai draft.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Artikel belum bisa disimpan.");
    } finally {
      setBusy(false);
    }
  };

  const removeArticle = async () => {
    if (isNew && !savedSnapshot) { onClose(); return; }
    setBusy(true);
    try {
      const next: ArtikelContent = {
        ...content,
        items: content.items.filter((_, i) => i !== initialIndex),
      };
      await api.saveSiteContentValue("artikel", next);
      try { window.localStorage.removeItem(draftKey); } catch { /* abaikan */ }
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] }).catch(() => undefined);
      pushToast("success", `Artikel “${draft.title || "tanpa judul"}” sudah dihapus.`);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Artikel belum bisa dihapus.");
      setBusy(false);
    }
  };

  const uploadCover = (file: File) => {
    setBusy(true);
    void api.uploadArticlePhoto(file, draft.title || "Artikel Kasir Solo")
      .then((uploaded) => {
        patchDraft({ image: uploaded.url, imageAlt: uploaded.alt, imagePublicId: uploaded.public_id, coverSource: "manual" });
        pushToast("success", "Sampul terunggah. Klik Simpan untuk menyimpannya ke artikel.");
      })
      .catch((e: unknown) => pushToast("error", e instanceof Error ? e.message : "Sampul belum bisa diunggah."))
      .finally(() => { setBusy(false); setCoverFile(null); });
  };

  const uploadBlockImage = (block: ArtikelBlock, file: File) => {
    setBusy(true);
    void api.uploadArticlePhoto(file, draft.title || "Artikel Kasir Solo")
      .then((uploaded) => {
        updateBlock(block.id, { ...block, src: uploaded.url, alt: block.alt || uploaded.alt });
        pushToast("success", "Gambar terunggah. Klik Simpan untuk menyimpannya ke artikel.");
      })
      .catch((e: unknown) => pushToast("error", e instanceof Error ? e.message : "Gambar belum bisa diunggah."))
      .finally(() => setBusy(false));
  };

  /* ---------- kartu terkait ---------- */
  const cardOptions = (type: "product" | "portfolio" | "blueprint" | "hardware"): ArtikelCardOption[] =>
    type === "product" ? productCardOptions(products) : type === "blueprint" ? blueprintCardOptions(blueprints) : type === "hardware" ? hardwareCardOptions(hardware) : portfolioCardOptions(projects);
  const articleText = [draft.title, draft.excerpt, draft.category, draft.tags].join(" ");
  const resolveCard = (block: ArtikelBlock): ArtikelCardOption | null => {
    const options = cardOptions(block.type as "product" | "portfolio" | "blueprint" | "hardware");
    if (block.mode === "manual" && block.ref) {
      return options.find((o) => o.ref === block.ref) ?? null;
    }
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
    return pickRelevant(options, articleText, draft.title,
      `${draft.slug || draft.title}:${today}:${block.type}:${block.id}`);
  };
  const renderCard = (block: ArtikelBlock, inPreview: boolean): ReactNode => {
    const type = block.type as "product" | "portfolio" | "blueprint" | "hardware";
    const option = resolveCard(block);
    const label = type === "product" ? "Produk software terkait" : type === "blueprint" ? "Blueprint terkait" : type === "hardware" ? "Hardware terkait" : "Portofolio terkait";
    const options = cardOptions(type);
    const needle = pickerQuery.trim().toLowerCase();
    const pickerOptions = options.filter((o) =>
      !needle || `${o.name} ${o.desc} ${o.meta}`.toLowerCase().includes(needle));
    return (
      <div className="notion-card-block">
        <div className="notion-card-head">
          <span className="chip grey">{label}</span>
          <span className={`chip ${block.mode === "manual" ? "blue" : "green"}`}>
            {block.mode === "manual" ? "Pilihan manual" : "Otomatis — acak dari yang relevan, berganti harian"}
          </span>
          {!draft.autoCards && block.mode !== "manual" && (
            <span className="chip amber">Kartu otomatis mati untuk artikel ini</span>
          )}
        </div>
        {option ? (
          <div className="notion-card">
            {option.image
              ? <img src={option.image} alt={option.name} loading="lazy" />
              : <span className="notion-card-thumb-empty" aria-hidden="true">{option.name.slice(0, 1)}</span>}
            <span className="notion-card-main">
              <b>{option.name}</b>
              {option.desc && <span>{option.desc}</span>}
              {option.meta && <span className="notion-card-meta">{option.meta}</span>}
            </span>
          </div>
        ) : (
          <div className="notion-card-empty">
            {block.mode === "manual"
              ? "Pilihan manual ini sudah tidak ada di katalog/portofolio tayang. Pilih ulang atau pakai otomatis."
              : type === "product"
                ? "Belum ada produk tayang yang bisa dipilih otomatis."
                : "Belum ada proyek portofolio yang bisa dipilih otomatis."}
          </div>
        )}
        {!inPreview && (
          <div className="notion-card-actions">
            <button type="button" className="mini-btn" disabled={busy}
              aria-expanded={pickerFor === block.id}
              onClick={() => { setPickerFor(pickerFor === block.id ? "" : block.id); setPickerQuery(""); }}>
              {block.mode === "manual" ? "Ganti pilihan" : "Pilih manual"}
            </button>
            {block.mode === "manual" && (
              <button type="button" className="mini-btn" disabled={busy}
                onClick={() => updateBlock(block.id, { ...block, mode: "auto", ref: "" })}>
                Pakai otomatis
              </button>
            )}
          </div>
        )}
        {!inPreview && pickerFor === block.id && (
          <div className="notion-card-picker">
            <CustomTextInput
              className="form-input"
              aria-label={type === "product" ? "Cari produk" : "Cari proyek portofolio"}
              placeholder={type === "product" ? "Cari produk tayang…" : "Cari proyek portofolio…"}
              value={pickerQuery}
              autoComplete="off"
              disabled={busy}
              onChange={(e) => setPickerQuery(e.target.value)}
            />
            <div className="notion-card-picker-list" role="listbox"
              aria-label={type === "product" ? "Pilih produk" : "Pilih proyek"}>
              {pickerOptions.length === 0
                ? <div className="notion-slash-empty">Tidak ada yang cocok.</div>
                : pickerOptions.slice(0, 30).map((o) => (
                  <button key={o.ref} type="button" role="option"
                    aria-selected={block.mode === "manual" && block.ref === o.ref}
                    className={`notion-menu-item${block.mode === "manual" && block.ref === o.ref ? " active" : ""}`}
                    onClick={() => {
                      updateBlock(block.id, { ...block, mode: "manual", ref: o.ref });
                      setPickerFor("");
                    }}>
                    <b>{o.name}</b>
                    <span>{o.meta || o.desc}</span>
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  /* ---------- render blok ---------- */
  const renderBlockBody = (block: ArtikelBlock): ReactNode => {
    if (block.type === "product" || block.type === "portfolio" || block.type === "blueprint" || block.type === "hardware") {
      return renderCard(block, false);
    }
    if (block.type === "divider") return <hr className="notion-divider" />;
    if (block.type === "image") {
      return (
        <div className="notion-image">
          {block.src ? (
            <img src={block.src} alt={block.alt ?? ""} loading="lazy" />
          ) : (
            <div className="notion-image-empty">
              <CustomFileInput
                ariaLabel="Unggah gambar blok"
                accept="image/png,image/jpeg,image/webp"
                file={null}
                disabled={busy}
                buttonLabel={busy ? "Mengunggah…" : "Unggah gambar"}
                onChange={(f) => { if (f) uploadBlockImage(block, f); }}
              />
              <span className="notion-image-or">atau tempel tautan gambar</span>
              <span className="notion-image-link">
                <CustomTextInput
                  className="form-input"
                  aria-label="Tautan gambar blok"
                  placeholder="https://…"
                  inputMode="url"
                  autoComplete="off"
                  disabled={busy}
                  defaultValue=""
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    const url = (e.currentTarget as HTMLInputElement).value.trim();
                    if (!validArtikelImageUrl(url) || !url) {
                      pushToast("error", "Tautan gambar harus alamat http atau https yang valid.");
                      return;
                    }
                    updateBlock(block.id, { ...block, src: url });
                  }}
                />
              </span>
            </div>
          )}
          {block.src && (
            <div className="notion-image-meta">
              <CustomTextInput
                className="form-input"
                aria-label="Keterangan gambar (alt)"
                placeholder="Keterangan gambar (alt)"
                value={block.alt ?? ""}
                disabled={busy}
                onChange={(e) => updateBlock(block.id, { ...block, alt: e.target.value })}
              />
              <CustomTextInput
                className="form-input"
                aria-label="Caption gambar"
                placeholder="Caption di bawah gambar"
                value={block.caption ?? ""}
                disabled={busy}
                onChange={(e) => updateBlock(block.id, { ...block, caption: e.target.value })}
              />
              <button
                type="button" className="mini-btn" disabled={busy}
                onClick={() => updateBlock(block.id, { ...block, src: "" })}
              >
                Ganti gambar
              </button>
            </div>
          )}
        </div>
      );
    }
    if (block.type === "bullet" || block.type === "numbered" || block.type === "checklist") {
      const items = listItems(block);
      return (
        <div className={`notion-list notion-list-${block.type}`}>
          {items.map((entry, index) => (
            <div key={index} className="notion-list-item">
              {block.type === "checklist" ? (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={entry.checked === true}
                  aria-label={`Centang poin ${index + 1}`}
                  className={`notion-check${entry.checked ? " on" : ""}`}
                  disabled={busy}
                  onClick={() => {
                    const next = [...items];
                    next[index] = { ...next[index], checked: !next[index].checked };
                    setListItems(block, next);
                  }}
                >
                  {entry.checked ? "✓" : ""}
                </button>
              ) : (
                <span className="notion-marker" aria-hidden="true">
                  {block.type === "numbered" ? `${index + 1}.` : "•"}
                </span>
              )}
              <AutoText
                value={entry.text}
                ariaLabel={`Poin ${index + 1}`}
                placeholder="Poin"
                className={entry.checked ? "notion-done" : ""}
                disabled={busy}
                autoFocusRef={(el) => {
                  if (el) fieldRefs.current.set(`${block.id}:${index}`, el);
                  else fieldRefs.current.delete(`${block.id}:${index}`);
                }}
                onChange={(value) => {
                  const next = [...items];
                  next[index] = { ...next[index], text: value };
                  setListItems(block, next);
                }}
                onKeyDown={onListItemKey(block, index)}
              />
            </div>
          ))}
        </div>
      );
    }
    return (
      <AutoText
        value={block.text ?? ""}
        ariaLabel={block.type === "heading" ? "Subjudul" : "Isi blok"}
        placeholder={BLOCK_PLACEHOLDER[block.type] ?? "Ketik di sini"}
        className={`notion-block-${block.type}${block.type === "heading" ? ` notion-h${block.level ?? 2}` : ""}`}
        disabled={busy}
        autoFocusRef={(el) => {
          if (el) fieldRefs.current.set(block.id, el);
          else fieldRefs.current.delete(block.id);
        }}
        onChange={(value) => onTextBlockChange(block, value)}
        onKeyDown={onTextBlockKey(block)}
      />
    );
  };

  const renderBlockMenu = (block: ArtikelBlock) => (
    <div className="notion-menu" role="menu" aria-label="Menu blok">
      <div className="notion-menu-label">Ubah jadi</div>
      {ARTIKEL_BLOCK_TYPES.map((opt) => (
        <button
          key={`${opt.type}-${opt.level ?? ""}`}
          type="button" role="menuitem"
          className="notion-menu-item"
          onClick={() => {
            updateBlock(block.id, convertBlockType(block, opt.type, opt.level));
            setMenuFor("");
          }}
        >
          <b>{opt.label}</b><span>{opt.hint}</span>
        </button>
      ))}
      <div className="notion-menu-sep" />
      <button
        type="button" role="menuitem" className="notion-menu-item"
        onClick={() => {
          const copy: ArtikelBlock = JSON.parse(JSON.stringify(block)) as ArtikelBlock;
          copy.id = newBlockId();
          insertBlockAfter(block.id, copy, false);
          setMenuFor("");
        }}
      >
        <b>Duplikat</b>
      </button>
      <button type="button" role="menuitem" className="notion-menu-item"
        onClick={() => { moveBlock(block.id, -1); setMenuFor(""); }}>
        <b>Naikkan</b>
      </button>
      <button type="button" role="menuitem" className="notion-menu-item"
        onClick={() => { moveBlock(block.id, 1); setMenuFor(""); }}>
        <b>Turunkan</b>
      </button>
      <button type="button" role="menuitem" className="notion-menu-item danger"
        onClick={() => removeBlock(block.id, false)}>
        <b>Hapus blok</b>
      </button>
    </div>
  );

  /* ---------- pratinjau template artikel Company ---------- */
  const previewTitle = lang === "en" && draft.en ? draft.en.title : draft.title;
  const previewExcerpt = lang === "en" && draft.en ? draft.en.excerpt : draft.excerpt;
  const previewCategory = lang === "en" && draft.en ? draft.en.category : draft.category;
  const renderPreviewBlock = (block: ArtikelBlock, key: string): ReactNode => {
    switch (block.type) {
      case "heading":
        return block.level === 3
          ? <h3 key={key}><InlineText text={block.text ?? ""} /></h3>
          : <h2 key={key}><InlineText text={block.text ?? ""} /></h2>;
      case "bullet":
        return <ul key={key}>{(block.items as string[] ?? []).filter(Boolean)
          .map((v, i) => <li key={i}><InlineText text={v} /></li>)}</ul>;
      case "numbered":
        return <ol key={key}>{(block.items as string[] ?? []).filter(Boolean)
          .map((v, i) => <li key={i}><InlineText text={v} /></li>)}</ol>;
      case "checklist":
        return (
          <ul key={key} className="notion-preview-checks">
            {(block.items as ArtikelCheckItem[] ?? []).filter((v) => v.text)
              .map((v, i) => (
                <li key={i} className={v.checked ? "done" : ""}>
                  <span aria-hidden="true">{v.checked ? "✓" : "○"}</span>
                  <InlineText text={v.text} />
                </li>
              ))}
          </ul>
        );
      case "quote":
        return <blockquote key={key}><InlineText text={block.text ?? ""} /></blockquote>;
      case "callout":
        return <aside key={key} className="notion-preview-callout"><InlineText text={block.text ?? ""} /></aside>;
      case "image":
        return block.src ? (
          <figure key={key}>
            <img src={block.src} alt={block.alt ?? ""} loading="lazy" />
            {block.caption && <figcaption>{block.caption}</figcaption>}
          </figure>
        ) : null;
      case "divider":
        return <hr key={key} className="notion-preview-divider" />;
      case "product":
      case "portfolio":
      case "blueprint":
      case "hardware":
        return <div key={key} className="notion-preview-card">{renderCard(block, true)}</div>;
      default:
        return block.text?.trim()
          ? <p key={key}><InlineText text={block.text} /></p> : null;
    }
  };

  const titleValue = lang === "en" && draft.en ? draft.en.title : draft.title;
  const excerptValue = lang === "en" && draft.en ? draft.en.excerpt : draft.excerpt;
  const categoryValue = lang === "en" && draft.en ? draft.en.category : draft.category;

  return (
    <div className="notion-editor">
      {/* Bar atas editor: bahasa, mode, status simpan */}
      <div className="notion-topbar">
        <div className="seg" role="tablist" aria-label="Bahasa artikel">
          <button type="button" role="tab" aria-selected={lang === "id"}
            className={lang === "id" ? "on" : ""} onClick={() => setLang("id")}>
            Indonesia
          </button>
          <button type="button" role="tab" aria-selected={lang === "en"}
            className={lang === "en" ? "on" : ""}
            disabled={!draft.en}
            data-tip={draft.en ? "Versi Inggris" : "Belum ada versi Inggris"}
            onClick={() => setLang("en")}>
            English
          </button>
        </div>
        <div className="seg" role="tablist" aria-label="Mode editor">
          <button type="button" role="tab" aria-selected={mode === "tulis"}
            className={mode === "tulis" ? "on" : ""} onClick={() => setMode("tulis")}>
            Tulis
          </button>
          <button type="button" role="tab" aria-selected={mode === "pratinjau"}
            className={mode === "pratinjau" ? "on" : ""} onClick={() => setMode("pratinjau")}>
            Pratinjau
          </button>
        </div>
        <span className={`chip ${draft.published ? "green" : "amber"}`}>
          {draft.published ? "Tayang" : "Draft"}
        </span>
        <span className="notion-save-state" aria-live="polite">
          {busy ? "Menyimpan…"
            : dirty
              ? `Perubahan belum tersimpan ke server${localDraftAt ? " · draf lokal aman" : ""}`
              : "Tersimpan"}
        </span>
      </div>

      {restoreOffer && (
        <div className="notion-restore" role="alert">
          <span>
            Ada draf lokal di perangkat ini
            {restoreOffer.at ? ` dari ${new Date(restoreOffer.at).toLocaleString("id-ID")}` : ""} yang
            belum tersimpan ke server.
          </span>
          <button type="button" className="mini-btn" onClick={() => {
            setDraft(restoreOffer.draft);
            setRestoreOffer(null);
          }}>
            Pulihkan draf
          </button>
          <button type="button" className="mini-btn" onClick={() => {
            try { window.localStorage.removeItem(draftKey); } catch { /* abaikan */ }
            setRestoreOffer(null);
          }}>
            Buang
          </button>
        </div>
      )}

      {mode === "pratinjau" ? (
        <article className="notion-preview">
          <div className={`notion-preview-hero${draft.image ? "" : " tanpa-foto"}`}>
            {draft.image && <img src={draft.image} alt={draft.imageAlt} />}
            <div className="notion-preview-hero-grad" aria-hidden="true" />
            <div className="notion-preview-hero-isi">
              <nav className="notion-preview-crumb" aria-label="Breadcrumb">
                Beranda <span aria-hidden="true">›</span> Artikel
                {previewCategory && <> <span aria-hidden="true">›</span> {previewCategory}</>}
              </nav>
              {previewCategory && <span className="notion-preview-cat">{previewCategory}</span>}
              <h1>{previewTitle || "Judul artikel"}</h1>
              {previewExcerpt && <p className="notion-preview-lead">{previewExcerpt}</p>}
              <p className="notion-preview-meta">
                {draft.author && <span>Oleh <b>{draft.author}</b></span>}
                {draft.author && draft.date && <span aria-hidden="true">·</span>}
                {draft.date && <span>{fmtDateLong(draft.date)}</span>}
                {readMinutes(blocks) > 0 && <><span aria-hidden="true">·</span><span>{readMinutes(blocks)} menit baca</span></>}
              </p>
            </div>
          </div>
          <div className="notion-preview-body">
            {(() => {
              const clean = cleanBlocksForSave(blocks);
              const rendered = clean.map((b) => renderPreviewBlock(b, b.id));
              if (draft.autoCards) {
                // Satu kartu per halaman paginasi Company (2 subjudul
                // per halaman artikel panjang >=700 kata), jenis
                // bergilir kontekstual sesuai pembahasan halaman.
                const CARD_WORDS: Record<string, string[]> = {
                  hardware: ["printer", "scanner", "perangkat", "hardware", "komputer", "tablet", "laci kasir", "timbangan", "barcode"],
                  portfolio: ["portofolio", "klien", "instalasi", "pemasangan", "proyek", "studi kasus"],
                  product: ["kasir", "aplikasi", "software", "sistem kasir", "transaksi", "stok", "laporan penjualan", "pos"],
                };
                const urutan = ["product", "hardware", "portfolio"] as const;
                const kata = clean.reduce((n, b) => n + (b.text || (b.items || []).join(" ")).split(/\s+/).filter(Boolean).length, 0);
                const subjudul = clean.filter((b) => b.type === "heading" && b.level !== 3).length;
                const halamanBlok: typeof clean[] = [];
                if (kata < 700 || subjudul <= 2) {
                  halamanBlok.push(clean);
                } else {
                  let chunk: typeof clean = [];
                  let judulDiHalaman = 0;
                  for (const b of clean) {
                    if (b.type === "heading" && b.level !== 3) {
                      if (judulDiHalaman >= 2 && chunk.length) { halamanBlok.push(chunk); chunk = []; judulDiHalaman = 0; }
                      judulDiHalaman += 1;
                    }
                    chunk.push(b);
                  }
                  if (chunk.length) halamanBlok.push(chunk);
                }
                const hasil: React.ReactNode[] = [];
                halamanBlok.forEach((chunk, idx) => {
                  hasil.push(...chunk.map((b) => renderPreviewBlock(b, b.id)));
                  if (chunk.some((b) => ["product", "hardware", "portfolio"].includes(b.type))) return;
                  const hay = `${draft.title} ${chunk.map((b) => b.text || (b.items || []).join(" ")).join(" ")}`.toLowerCase();
                  const skor = urutan.map((type) => ({ type, n: CARD_WORDS[type].filter((w) => hay.includes(w)).length }))
                    .sort((a, b) => b.n - a.n);
                  const pilihan = skor[0].n >= 2 ? skor[0].type : urutan[idx % 3];
                  if (skor[0].n >= 1 || idx < 3) {
                    hasil.push(renderPreviewBlock(
                      { id: `auto-${idx}-${pilihan}`, type: pilihan, mode: "auto", ref: "" },
                      `auto-${idx}-${pilihan}`));
                  }
                });
                return hasil;
              }
              return rendered;
            })()}
          </div>
        </article>
      ) : (
        <>
          {/* Sampul */}
          <div className={`notion-cover${draft.image ? "" : " empty"}`}>
            {draft.image
              ? <img src={draft.image} alt={draft.imageAlt || draft.title} />
              : <span className="notion-cover-hint">Belum ada sampul — sampul jadi gambar utama artikel</span>}
            <div className="notion-cover-actions">
              <CustomFileInput
                ariaLabel="Unggah sampul artikel"
                accept="image/png,image/jpeg,image/webp"
                file={coverFile}
                disabled={busy}
                buttonLabel={busy ? "Mengunggah…" : draft.image ? "Ganti sampul" : "Unggah sampul"}
                onChange={(f) => { setCoverFile(f); if (f) uploadCover(f); }}
              />
              <span className="notion-cover-link">
                <CustomTextInput
                  className="form-input"
                  aria-label="Tautan sampul artikel"
                  placeholder="Atau tempel tautan foto https://…"
                  inputMode="url"
                  autoComplete="off"
                  value={coverLink}
                  disabled={busy}
                  onChange={(e) => setCoverLink(e.target.value)}
                />
                <button
                  type="button" className="mini-btn"
                  disabled={busy || !coverLink.trim()}
                  onClick={() => {
                    const url = coverLink.trim();
                    if (!validArtikelImageUrl(url)) {
                      pushToast("error", "Tautan sampul harus alamat http atau https yang valid.");
                      return;
                    }
                    patchDraft({ image: url, imagePublicId: "", coverSource: "manual" });
                    setCoverLink("");
                  }}
                >
                  Pakai tautan
                </button>
              </span>
              {draft.image && (
                <button type="button" className="mini-btn danger" disabled={busy}
                  onClick={() => patchDraft({ image: "", imageAlt: "", imagePublicId: "", coverSource: "manual" })}>
                  Hapus sampul
                </button>
              )}
            </div>
          </div>

          {/* Judul + ringkasan langsung di halaman */}
          <AutoText
            value={titleValue}
            ariaLabel={lang === "en" ? "Judul artikel Inggris" : "Judul artikel"}
            placeholder="Topik: Manfaat/Masalah yang Ditutup"
            className="notion-title"
            disabled={busy}
            onChange={(value) => (lang === "en" && draft.en ? patchEn({ title: value }) : patchDraft({ title: value }))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (blocks[0]) focusBlock(blocks[0].id,
                  blocks[0].type === "bullet" || blocks[0].type === "numbered" || blocks[0].type === "checklist" ? 0 : undefined, 0);
              }
            }}
          />
          <AutoText
            value={excerptValue}
            ariaLabel="Ringkasan artikel"
            placeholder="Ringkasan singkat untuk kartu artikel dan hasil pencarian…"
            className="notion-excerpt"
            disabled={busy}
            onChange={(value) => (lang === "en" && draft.en ? patchEn({ excerpt: value }) : patchDraft({ excerpt: value }))}
          />

          {/* Properti ringkas ala Notion */}
          <dl className="notion-props">
            <div className="notion-prop">
              <dt>Kategori</dt>
              <dd>
                <CustomTextInput
                  className="notion-prop-input"
                  aria-label="Kategori artikel"
                  placeholder="cth. Panduan"
                  value={categoryValue}
                  maxLength={80}
                  autoComplete="off"
                  disabled={busy}
                  onChange={(e) => (lang === "en" && draft.en
                    ? patchEn({ category: e.target.value })
                    : patchDraft({ category: e.target.value }))}
                />
                {lang === "id" && categories.length > 0 && (
                  <span className="inline-edit-chips">
                    {categories.map((value) => (
                      <button key={value} type="button"
                        className={`inline-edit-chip${draft.category === value ? " on" : ""}`}
                        disabled={busy}
                        onClick={() => patchDraft({ category: value })}>
                        {value}
                      </button>
                    ))}
                  </span>
                )}
              </dd>
            </div>
            <div className="notion-prop">
              <dt>Penulis</dt>
              <dd>
                <CustomTextInput
                  className="notion-prop-input"
                  aria-label="Penulis artikel"
                  placeholder="Nama penulis"
                  value={draft.author}
                  maxLength={120}
                  autoComplete="off"
                  disabled={busy}
                  onChange={(e) => patchDraft({ author: e.target.value })}
                />
              </dd>
            </div>
            <div className="notion-prop">
              <dt>Tanggal</dt>
              <dd>
                <CustomDatePicker
                  ariaLabel="Tanggal artikel"
                  value={draft.date}
                  disabled={busy}
                  onChange={(next) => patchDraft({ date: next })}
                />
              </dd>
            </div>
            <div className="notion-prop">
              <dt>Tag</dt>
              <dd>
                <CustomTextInput
                  className="notion-prop-input"
                  aria-label="Tag artikel"
                  placeholder="cth. mesin kasir, warung, panduan"
                  value={draft.tags}
                  maxLength={500}
                  autoComplete="off"
                  disabled={busy}
                  onChange={(e) => patchDraft({ tags: e.target.value })}
                />
              </dd>
            </div>
            <div className="notion-prop">
              <dt>Alamat</dt>
              <dd>
                <span className="notion-slug">
                  <span aria-hidden="true">/artikel/</span>
                  <CustomTextInput
                    className="notion-prop-input"
                    aria-label="Alamat artikel"
                    placeholder="alamat-artikel"
                    value={draft.slug}
                    maxLength={120}
                    autoComplete="off"
                    disabled={busy}
                    onChange={(e) => patchDraft({ slug: e.target.value })}
                  />
                </span>
                {slugChanged && (
                  <span className="crud-hint">
                    Alamat berubah dari /artikel/{artikelSlug(item)} — tautan lama tidak lagi membuka artikel ini.
                  </span>
                )}
              </dd>
            </div>
            <div className="notion-prop">
              <dt>Versi Inggris</dt>
              <dd>
                {draft.en ? (
                  <span className="notion-en-actions">
                    <span className="chip grey">Ada — tab English di atas</span>
                    <button type="button" className="mini-btn danger" disabled={busy}
                      onClick={() => {
                        patchDraft({ en: null, enRemoved: true });
                        setLang("id");
                      }}>
                      Hapus versi Inggris
                    </button>
                  </span>
                ) : (
                  <button type="button" className="mini-btn" disabled={busy}
                    onClick={() => {
                      patchDraft({
                        enRemoved: false,
                        en: { title: "", excerpt: "", category: "", blocks: [emptyBlock("paragraph")] },
                      });
                      setLang("en");
                    }}>
                    Tambah versi Inggris
                  </button>
                )}
              </dd>
            </div>
            <div className="notion-prop">
              <dt>Kartu otomatis</dt>
              <dd>
                <span className="notion-en-actions">
                  <button type="button" aria-pressed={draft.autoCards}
                    className={`crud-check${draft.autoCards ? " on" : ""}`} disabled={busy}
                    onClick={() => patchDraft({ autoCards: true })}>
                    {draft.autoCards ? "✓ " : ""}Hidup — sisipkan kartu terkait
                  </button>
                  <button type="button" aria-pressed={!draft.autoCards}
                    className={`crud-check${!draft.autoCards ? " on" : ""}`} disabled={busy}
                    onClick={() => patchDraft({ autoCards: false })}>
                    {!draft.autoCards ? "✓ " : ""}Mati
                  </button>
                </span>
                <span className="crud-hint">
                  Kartu produk/portofolio relevan disisipkan otomatis di tengah artikel.
                  Blok kartu manual tetap tampil walau ini mati.
                </span>
              </dd>
            </div>
            {draft.image && (
              <div className="notion-prop">
                <dt>Keterangan sampul</dt>
                <dd>
                  <CustomTextInput
                    className="notion-prop-input"
                    aria-label="Keterangan sampul"
                    placeholder="Keterangan foto sampul"
                    value={draft.imageAlt}
                    maxLength={240}
                    autoComplete="off"
                    disabled={busy}
                    onChange={(e) => patchDraft({ imageAlt: e.target.value })}
                  />
                </dd>
              </div>
            )}
          </dl>

          {/* Badan artikel berbasis blok */}
          <div className="notion-blocks" aria-label="Isi artikel">
            {blocks.map((block) => (
              <div
                key={block.id}
                className={`notion-block${dropHint === block.id ? " drop-hint" : ""}${dragId === block.id ? " dragging" : ""}`}
                onDragOver={(e) => {
                  if (!dragId || dragId === block.id) return;
                  e.preventDefault();
                  setDropHint(block.id);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!dragId || dragId === block.id) return;
                  const from = blocks.findIndex((b) => b.id === dragId);
                  const to = blocks.findIndex((b) => b.id === block.id);
                  if (from < 0 || to < 0) return;
                  const next = [...blocks];
                  const [moved] = next.splice(from, 1);
                  next.splice(to, 0, moved);
                  setBlocks(next);
                  setDragId("");
                  setDropHint("");
                }}
              >
                <span className="notion-gutter">
                  <button
                    type="button" className="notion-gutter-btn" aria-label="Tambah blok di bawah"
                    data-tip="Tambah blok di bawah"
                    onClick={() => {
                      const added = insertBlockAfter(block.id, { ...emptyBlock("paragraph"), text: "/" });
                      setSlashFor({ blockId: added.id, query: "", active: 0 });
                    }}
                  >
                    +
                  </button>
                  <button
                    type="button" className="notion-gutter-btn notion-handle"
                    aria-label="Menu blok — seret untuk urut ulang"
                    data-tip="Seret untuk urut ulang · klik untuk menu blok"
                    draggable
                    onDragStart={(e) => {
                      setDragId(block.id);
                      e.dataTransfer.effectAllowed = "move";
                      try { e.dataTransfer.setData("text/plain", block.id); } catch { /* abaikan */ }
                    }}
                    onDragEnd={() => { setDragId(""); setDropHint(""); }}
                    onClick={() => setMenuFor(menuFor === block.id ? "" : block.id)}
                  >
                    ⠿
                  </button>
                </span>
                <div className="notion-block-body">
                  {renderBlockBody(block)}
                  {slashFor?.blockId === block.id && (
                    <div className="notion-slash" role="listbox" aria-label="Pilih tipe blok">
                      {slashOptions.length === 0
                        ? <div className="notion-slash-empty">Tidak ada blok yang cocok.</div>
                        : slashOptions.map((opt, i) => (
                          <button
                            key={`${opt.type}-${opt.level ?? ""}`}
                            type="button" role="option"
                            aria-selected={i === slashFor.active}
                            className={`notion-menu-item${i === slashFor.active ? " active" : ""}`}
                            onMouseDown={(e) => { e.preventDefault(); applySlashChoice(block, opt.type, opt.level); }}
                          >
                            <b>{opt.label}</b><span>{opt.hint}</span>
                          </button>
                        ))}
                    </div>
                  )}
                  {menuFor === block.id && renderBlockMenu(block)}
                </div>
              </div>
            ))}
            <button
              type="button" className="notion-add-block"
              onClick={() => {
                const added = emptyBlock("paragraph");
                setBlocks([...blocks, added]);
                focusBlock(added.id, undefined, 0);
              }}
            >
              + Tambah blok — atau ketik / di blok kosong
            </button>
            <p className="cd-note">
              Enter membuat blok baru. Ketik / untuk memilih tipe blok. Awali baris dengan
              ## subjudul, - daftar, 1. bernomor, &gt; kutipan, [] ceklis.
              Tebal **teks**, miring *teks*, tautan [teks](alamat).
            </p>
          </div>
        </>
      )}

      {error && <div className="inline-edit-error" role="alert">{error}</div>}

      {confirm && (
        <div className="notion-confirm" role="alertdialog" aria-label="Konfirmasi simpan artikel">
          <span>
            {confirm.publish
              ? <>Simpan dan <b>tayangkan</b> artikel ini di Wawasan Company?</>
              : <>Simpan artikel ini sebagai <b>draft</b>? Artikel draft tidak tayang.</>}
            {slugChanged && <> Alamat berubah ke /artikel/{finalSlug}.</>}
          </span>
          <button type="button" className="btn primary small" disabled={busy}
            onClick={() => void save(confirm.publish)}>
            {busy ? "Menyimpan…" : confirm.publish ? "Ya, tayangkan" : "Ya, simpan draft"}
          </button>
          <button type="button" className="btn ghost small" disabled={busy}
            onClick={() => setConfirm(null)}>
            Batal
          </button>
        </div>
      )}

      <SheetFooter>
        {confirmDelete ? (
          <span className="payment-confirm">
            {isNew && !savedSnapshot
              ? "Buang artikel baru ini? Belum ada yang tersimpan ke server."
              : <>Hapus artikel “{draft.title || "tanpa judul"}”? Artikel yang tayang ikut hilang dari Wawasan Company.</>}
            <button type="button" className="btn danger small" disabled={busy}
              onClick={() => void removeArticle()}>
              Ya, hapus
            </button>
            <button type="button" className="btn ghost small" disabled={busy}
              onClick={() => setConfirmDelete(false)}>
              Batal
            </button>
          </span>
        ) : (
          <button type="button" className="btn danger ghost" disabled={busy}
            onClick={() => setConfirmDelete(true)}>
            {isNew && !savedSnapshot ? "Buang artikel baru" : "Hapus artikel"}
          </button>
        )}
        <span className="artikel-form-actions">
          <button type="button" className="btn ghost" disabled={busy || !dirty}
            onClick={() => { setError(validate()); if (!validate()) setConfirm({ publish: false }); }}>
            Simpan draft
          </button>
          <button type="button" className="btn primary" disabled={busy || (!dirty && draft.published)}
            onClick={() => { setError(validate()); if (!validate()) setConfirm({ publish: true }); }}>
            {draft.published ? "Simpan & tetap tayang" : "Tayangkan"}
          </button>
        </span>
      </SheetFooter>
    </div>
  );
}
