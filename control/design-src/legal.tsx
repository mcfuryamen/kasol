import { useMemo, useRef, useState, type ReactNode } from "react";
import { CustomTextArea } from "./controls";
import { LEGAL_DOCS } from "./legal-content";

/* ---------- editor legal Control: Syarat, Privasi, Refund ----------
   Control adalah tempat produksi/editor dokumen legal; tautan dan
   halaman legal tampil di aplikasi masing-masing, bukan di Control.
   Hasil editor disimpan ke Supabase site_content.legal_documents
   sebagai rujukan aplikasi lain. */

export type LegalSlug = "syarat" | "privasi" | "refund";

export const LEGAL_PAGES: {
  slug: LegalSlug;
  label: string;
  short: string;
  title: string;
  sub: string;
}[] = [
  {
    slug: "syarat",
    label: "Syarat & Ketentuan",
    short: "Syarat",
    title: "Syarat & Ketentuan",
    sub: "Aturan main membeli dan memakai aplikasi, hardware, dan jasa layanan Kasir Solo.",
  },
  {
    slug: "privasi",
    label: "Kebijakan Privasi",
    short: "Privasi",
    title: "Kebijakan Privasi",
    sub: "Data apa yang kami kumpulkan, untuk apa dipakai, dan hak kamu atas data itu.",
  },
  {
    slug: "refund",
    label: "Kebijakan Refund",
    short: "Refund",
    title: "Kebijakan Refund",
    sub: "Ketentuan pengembalian dana pembelian dan fee transaksi yang direfund.",
  },
];


/* Render markdown sederhana untuk teks legal: judul bagian, paragraf,
   daftar, dan tabel lampiran. Tanpa HTML mentah dari teks. */
function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

export function LegalBody({ markdown }: { markdown: string }) {
  const blocks: ReactNode[] = [];
  const lines = markdown.split("\n");
  let paragraph: string[] = [];
  let list: string[] = [];
  let table: string[][] = [];
  let key = 0;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push(<p key={key++}>{inline(paragraph.join(" "))}</p>);
    paragraph = [];
  };
  const flushList = () => {
    if (list.length === 0) return;
    blocks.push(
      <ul key={key++}>
        {list.map((item, i) => (
          <li key={i}>{inline(item)}</li>
        ))}
      </ul>,
    );
    list = [];
  };
  const flushTable = () => {
    if (table.length === 0) return;
    const [head, ...rows] = table;
    blocks.push(
      <div className="legal-table-wrap" key={key++}>
        <table className="legal-table">
          <thead>
            <tr>{head!.map((cell, i) => <th key={i}>{inline(cell)}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>{row.map((cell, j) => <td key={j}>{inline(cell)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
    table = [];
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushTable();
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushAll();
      continue;
    }
    if (line.startsWith("## ")) {
      flushAll();
      blocks.push(<h2 key={key++}>{inline(line.slice(3))}</h2>);
      continue;
    }
    if (line.startsWith("|")) {
      flushParagraph();
      flushList();
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells.every((c) => /^-+$/.test(c))) continue;
      table.push(cells);
      continue;
    }
    flushTable();
    if (line.startsWith("- ")) {
      flushParagraph();
      list.push(line.slice(2));
      continue;
    }
    if (list.length > 0 && /^\s/.test(raw)) {
      list[list.length - 1] += ` ${line}`;
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  flushAll();
  return <div className="legal-body">{blocks}</div>;
}


/* ---------- editor dokumen legal (Pengaturan → Legal) ---------- */
export type LegalDocKey = "syarat" | "privasi" | "refund" | "klausul";

export const LEGAL_DOC_LIST: {
  key: LegalDocKey;
  label: string;
  sub: string;
}[] = [
  { key: "syarat", label: "Syarat & Ketentuan", sub: "Aturan main katalog aplikasi klien" },
  { key: "privasi", label: "Kebijakan Privasi", sub: "Data yang dikumpulkan dan hak pengguna" },
  { key: "refund", label: "Kebijakan Refund", sub: "Pengembalian dana dan fee transaksi" },
  { key: "klausul", label: "Klausul khusus per aplikasi", sub: "Lampiran Syarat: Kaki5, Ide Bisnis, KamarKos, Masjid, Kadesa, hardware, jasa" },
];

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

export function LegalEditor({
  initialDocs,
  updatedAt,
  onSave,
}: {
  initialDocs?: Record<string, string> | null;
  updatedAt?: string | null;
  onSave: (docs: Record<string, string>) => Promise<void>;
}) {
  const seed = useMemo<Record<LegalDocKey, string>>(() => ({
    syarat: initialDocs?.syarat?.trim() ? initialDocs.syarat : (LEGAL_DOCS.syarat ?? ""),
    privasi: initialDocs?.privasi?.trim() ? initialDocs.privasi : (LEGAL_DOCS.privasi ?? ""),
    refund: initialDocs?.refund?.trim() ? initialDocs.refund : (LEGAL_DOCS.refund ?? ""),
    klausul: initialDocs?.klausul?.trim() ? initialDocs.klausul : (LEGAL_DOCS.klausul ?? ""),
  }), [initialDocs]);
  const [docs, setDocs] = useState(seed);
  const [active, setActive] = useState<LegalDocKey>("syarat");
  const [mode, setMode] = useState<"tulis" | "pratinjau">("tulis");
  const [saving, setSaving] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const dirtyKeys = LEGAL_DOC_LIST.filter((d) => docs[d.key] !== seed[d.key]).map((d) => d.key);
  const dirty = dirtyKeys.length > 0;
  const doc = LEGAL_DOC_LIST.find((d) => d.key === active) ?? LEGAL_DOC_LIST[0]!;

  const insert = (before: string, after = "") => {
    const el = areaRef.current?.querySelector("textarea");
    const text = docs[active];
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const selected = text.slice(start, end) || "teks";
    const next = text.slice(0, start) + before + selected + after + text.slice(end);
    setDocs((prev) => ({ ...prev, [active]: next }));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      await onSave(docs);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="legal-editor">
      <aside className="legal-editor-list" aria-label="Daftar dokumen legal">
        {LEGAL_DOC_LIST.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`legal-editor-item${active === item.key ? " on" : ""}`}
            aria-current={active === item.key ? "true" : undefined}
            onClick={() => setActive(item.key)}
          >
            <span className="legal-editor-item-main">
              <b>{item.label}</b>
              <span>{item.sub}</span>
              <small>{words(docs[item.key]).toLocaleString("id-ID")} kata</small>
            </span>
            {dirtyKeys.includes(item.key) && <span className="chip amber">Belum disimpan</span>}
          </button>
        ))}
        <p className="legal-editor-note">
          {updatedAt
            ? `Terakhir disimpan ${updatedAt}.`
            : "Isi awal dari teks kanonis legal Kasir Solo."}{" "}
          Menyimpan menayangkan isi terbaru di halaman legal.
        </p>
      </aside>

      <section className="legal-editor-main" aria-label={`Editor ${doc.label}`}>
        <div className="legal-editor-head">
          <div>
            <h3>{doc.label}</h3>
            <div className="card-sub">
              {words(docs[active]).toLocaleString("id-ID")} kata ·{" "}
              {docs[active].length.toLocaleString("id-ID")} karakter
              {dirtyKeys.includes(active) ? " · ada perubahan belum disimpan" : ""}
            </div>
          </div>
          <div className="legal-editor-tools">
            <div className="legal-editor-mode" role="tablist" aria-label="Mode editor">
              <button type="button" role="tab" aria-selected={mode === "tulis"}
                className={mode === "tulis" ? "on" : ""} onClick={() => setMode("tulis")}>Tulis</button>
              <button type="button" role="tab" aria-selected={mode === "pratinjau"}
                className={mode === "pratinjau" ? "on" : ""} onClick={() => setMode("pratinjau")}>Pratinjau</button>
            </div>
          </div>
        </div>

        {mode === "tulis" ? (
          <>
            <div className="legal-editor-toolbar" aria-label="Sisipkan format">
              <button type="button" className="mini-btn" onClick={() => insert("\n\n## ", "\n")}>Judul bagian</button>
              <button type="button" className="mini-btn" onClick={() => insert("**", "**")}>Tebal</button>
              <button type="button" className="mini-btn" onClick={() => insert("\n- ", "")}>Butir daftar</button>
            </div>
            <div ref={areaRef}>
              <CustomTextArea
                className="legal-editor-area"
                aria-label={`Isi ${doc.label}`}
                value={docs[active]}
                rows={24}
                onChange={(e) => setDocs((prev) => ({ ...prev, [active]: e.target.value }))}
              />
            </div>
          </>
        ) : (
          <div className="legal-editor-preview">
            <LegalBody markdown={docs[active]} />
          </div>
        )}

        <div className="legal-editor-foot">
          <span>{dirty ? `${dirtyKeys.length} dokumen berubah` : "Tidak ada perubahan"}</span>
          <div className="legal-editor-actions">
            <button type="button" className="btn ghost" disabled={!dirty || saving}
              onClick={() => setDocs(seed)}>Batalkan perubahan</button>
            <button type="button" className="btn" disabled={!dirty || saving} onClick={save}>
              {saving ? "Menyimpan…" : "Simpan & tayangkan"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
