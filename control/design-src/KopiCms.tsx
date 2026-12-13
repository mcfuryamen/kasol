/* Editor konten blueprint Ide Bisnis — ringan ala editor dokumen
   legal: daftar bab/SOP di kiri, satu textarea teks per dokumen,
   mode Tulis/Pratinjau, toolbar sisip format. Struktur Supabase
   (chapters/worksheet/sop di ide_bisnis_cms_documents) tidak
   berubah; teks diurai balik ke struktur yang sama (cms/text-doc).
   Tombol Draf/Tayang menentukan status blueprint dan kartu. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { pushToast } from "./toast";
import { SheetFooter } from "./sheet-footer";
import { CustomTextArea, CustomTextInput } from "./controls";
import { LegalBody } from "./legal";
import { emptyCmsContent, normalizeCmsContent } from "./cms/normalize";
import {
  chapterToText,
  sopToText,
  textToChapter,
  textToSop,
  textWords,
} from "./cms/text-doc";
import { publishableContentError } from "./blueprint-sync";
import type { CmsContent, CmsDocument, CmsStatus } from "./cms/types";

const FIELD_KEY_RE = /^[a-z0-9_]{1,60}$/;

function validate(doc: CmsDocument): string {
  if (doc.status === "belum") return "Pilih status Draf atau Tayang dulu.";
  if (doc.status === "tayang") {
    const contentError = publishableContentError(doc.content);
    if (contentError) return contentError;
  }
  const keys = new Set<string>();
  for (const groups of doc.content.worksheet) {
    for (const group of groups) {
      for (const field of group.fields) {
        if (!FIELD_KEY_RE.test(field.key)) {
          return `Kode kolom "${field.key || "(kosong)"}" tidak valid — hanya huruf kecil, angka, dan garis bawah.`;
        }
        if (keys.has(field.key)) return `Kode kolom "${field.key}" dipakai dua kali.`;
        keys.add(field.key);
      }
    }
  }
  return "";
}

function counts(content: CmsContent) {
  return {
    bab: content.chapters.length,
    checklist: content.chapters.reduce((a, c) => a + c.checklist.length, 0),
    field: content.worksheet.reduce(
      (a, groups) => a + groups.reduce((b, g) => b + g.fields.length, 0),
      0,
    ),
    sop: content.sop.length,
  };
}

export function BlueprintCms({
  slug,
  title,
  chapterCount = 0,
  onBack,
}: {
  slug: string;
  title: string;
  chapterCount?: number;
  onBack: () => void;
}) {
  const query = useQuery({
    queryKey: ["blueprint-cms", slug],
    queryFn: () => api.getBlueprintCms({ slug, title }),
    staleTime: Infinity,
    retry: 1,
  });

  if (query.isPending) {
    return (
      <div className="cms-loading">
        <div className="spinner" />
        <p>Memuat konten {title}…</p>
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="empty">
        <b>Konten belum bisa dimuat</b>
        <p>{query.error instanceof Error ? query.error.message : "Dokumen konten belum dapat dibaca. Coba muat ulang."}</p>
        <SheetFooter>
          <button className="btn" onClick={() => void query.refetch()}>Coba lagi</button>
          <button className="btn ghost" onClick={onBack}>Kembali</button>
        </SheetFooter>
      </div>
    );
  }

  const stored = query.data;
  const normalized = normalizeCmsContent(stored.content);
  /* Status apa adanya dari ide_bisnis_cms_documents; tanpa baris
     dokumen status "belum" dan isi kosong, bukan draf karangan. */
  const initial: CmsDocument = {
    title: stored.title || title,
    status: stored.status,
    content: normalized ?? emptyCmsContent(chapterCount),
  };
  return (
    <BlueprintCmsEditor
      key={slug}
      slug={slug}
      initial={initial}
      initiallySaved={stored.exists}
      initialSavedAt={stored.updatedAt}
      onBack={onBack}
    />
  );
}

/** Nama lama dipertahankan untuk pemanggil lama. */
export function KopiCms({ onBack }: { onBack: () => void }) {
  return (
    <BlueprintCms slug="kopi-gerobakan" title="Kopi Gerobakan" chapterCount={8} onBack={onBack} />
  );
}

/* Satu dokumen teks di daftar kiri: bab (materi+checklist+worksheet)
   atau dokumen SOP. */
type DocRef = { kind: "bab" | "sop"; index: number };
const docKey = (ref: DocRef) => `${ref.kind}-${ref.index}`;

function textsOf(doc: CmsDocument): Record<string, string> {
  const out: Record<string, string> = {};
  doc.content.chapters.forEach((chapter, i) => {
    out[docKey({ kind: "bab", index: i })] = chapterToText(
      chapter,
      doc.content.worksheet[i] ?? [],
    );
  });
  doc.content.sop.forEach((sopDoc, i) => {
    out[docKey({ kind: "sop", index: i })] = sopToText(sopDoc);
  });
  return out;
}

function BlueprintCmsEditor({
  slug,
  initial,
  initiallySaved,
  initialSavedAt,
  onBack,
}: {
  slug: string;
  initial: CmsDocument;
  initiallySaved: boolean;
  initialSavedAt: string | null;
  onBack: () => void;
}) {
  const [doc, setDoc] = useState<CmsDocument>(initial);
  const [texts, setTexts] = useState<Record<string, string>>(() => textsOf(initial));
  const [savedTexts, setSavedTexts] = useState<Record<string, string>>(() => textsOf(initial));
  const [lastSavedJson, setLastSavedJson] = useState<string>(JSON.stringify(initial));
  const [hasSaved, setHasSaved] = useState(initiallySaved);
  const queryClient = useQueryClient();
  const [savedAt, setSavedAt] = useState<string | null>(initialSavedAt);
  const [saveError, setSaveError] = useState("");
  const [active, setActive] = useState<DocRef>({ kind: "bab", index: 0 });
  const [mode, setMode] = useState<"tulis" | "pratinjau">("tulis");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const attemptRef = useRef("");
  const textsRef = useRef(texts);
  textsRef.current = texts;

  const docJson = JSON.stringify(doc);
  const dirty = docJson !== lastSavedJson;
  const validation = useMemo(() => validate(doc), [doc]);
  const total = useMemo(() => counts(doc.content), [doc.content]);

  const save = useMutation({
    mutationFn: (toSave: CmsDocument) =>
      api.saveBlueprintCms({
        slug, title: toSave.title, status: toSave.status, content: toSave.content,
      }),
    onSuccess: (data, variables) => {
      setLastSavedJson(JSON.stringify(variables));
      setSavedTexts(textsRef.current);
      setSavedAt(data.updatedAt);
      setSaveError("");
      setHasSaved(true);
      // Status kartu, tab, dan hitungan draf mengikuti editor.
      void queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      void queryClient.invalidateQueries({ queryKey: ["blueprint-cms", slug] });
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Gagal menyimpan.";
      setSaveError(message);
      pushToast("error", `Gagal menyimpan: ${message}`);
    },
  });

  /* Simpan otomatis seperti editor legal/artikel, jeda sesudah
     berhenti mengetik. Satu percobaan per versi isi supaya
     kegagalan tidak berputar; tombol Simpan tetap ada. */
  useEffect(() => {
    if (!dirty || validation || save.isPending) return;
    if (attemptRef.current === docJson) return;
    const timer = window.setTimeout(() => {
      attemptRef.current = docJson;
      save.mutate(doc);
    }, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docJson, dirty, validation, save.isPending]);

  const activeIndex = Math.min(
    active.index,
    Math.max(0, (active.kind === "bab" ? doc.content.chapters.length : doc.content.sop.length) - 1),
  );
  const activeRef: DocRef = { kind: active.kind, index: activeIndex };
  const activeKey = docKey(activeRef);
  const activeText = texts[activeKey] ?? "";
  const activeTitle =
    active.kind === "bab"
      ? doc.content.chapters[activeIndex]?.title ?? `Bab ${activeIndex + 1}`
      : doc.content.sop[activeIndex]?.title ?? `Dokumen SOP ${activeIndex + 1}`;

  /* Ketik di textarea: teks mentah dipertahankan apa adanya (kursor
     tidak dilawan normalisasi), struktur diurai untuk simpan. */
  const editText = (text: string) => {
    setTexts((prev) => ({ ...prev, [activeKey]: text }));
    setDoc((prev) => {
      const next = structuredClone(prev);
      if (activeRef.kind === "bab") {
        const parsed = textToChapter(text, `Bab ${activeIndex + 1}`);
        next.content.chapters[activeIndex] = parsed.chapter;
        next.content.worksheet[activeIndex] = parsed.worksheet;
      } else {
        const fallback = next.content.sop[activeIndex]!;
        next.content.sop[activeIndex] = textToSop(text, fallback);
      }
      return next;
    });
  };

  const insert = (before: string, after = "") => {
    const el = areaRef.current?.querySelector("textarea");
    const start = el?.selectionStart ?? activeText.length;
    const end = el?.selectionEnd ?? activeText.length;
    const selected = activeText.slice(start, end) || "teks";
    editText(activeText.slice(0, start) + before + selected + after + activeText.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  /* Aksi struktur (tambah/hapus/geser dokumen): teks dibangun ulang
     dari struktur supaya urutan daftar dan teks selalu cocok. */
  const applyStructure = (next: CmsDocument, nextActive: DocRef) => {
    setDoc(next);
    setTexts(textsOf(next));
    setActive(nextActive);
    setConfirmDelete(false);
  };

  const addBab = () => {
    const next = structuredClone(doc);
    const n = next.content.chapters.length + 1;
    next.content.chapters.push({
      title: `Bab ${n}`,
      subtitle: "",
      summary: "",
      sections: [{ heading: "Materi", paragraphs: [], bullets: [], note: "" }],
      documents: [],
      checklist: [],
    });
    next.content.worksheet.push([]);
    applyStructure(next, { kind: "bab", index: n - 1 });
  };

  const addSop = () => {
    const next = structuredClone(doc);
    const n = next.content.sop.length + 1;
    next.content.sop.push({
      id: `sop-${n}`,
      category: "Operasional",
      title: `Dokumen SOP ${n}`,
      purpose: "",
      useWhen: "",
      sections: [{ heading: "Isi dokumen", items: [] }],
    });
    applyStructure(next, { kind: "sop", index: n - 1 });
  };

  const deleteActive = () => {
    const next = structuredClone(doc);
    if (activeRef.kind === "bab") {
      if (next.content.chapters.length <= 1) return;
      next.content.chapters.splice(activeIndex, 1);
      next.content.worksheet.splice(activeIndex, 1);
      applyStructure(next, {
        kind: "bab",
        index: Math.min(activeIndex, next.content.chapters.length - 1),
      });
    } else {
      next.content.sop.splice(activeIndex, 1);
      applyStructure(
        next,
        next.content.sop.length
          ? { kind: "sop", index: Math.min(activeIndex, next.content.sop.length - 1) }
          : { kind: "bab", index: 0 },
      );
    }
  };

  const moveActive = (dir: -1 | 1) => {
    const next = structuredClone(doc);
    const list = activeRef.kind === "bab" ? next.content.chapters : next.content.sop;
    const to = activeIndex + dir;
    if (to < 0 || to >= list.length) return;
    const [item] = list.splice(activeIndex, 1);
    list.splice(to, 0, item!);
    if (activeRef.kind === "bab") {
      const [ws] = next.content.worksheet.splice(activeIndex, 1);
      next.content.worksheet.splice(to, 0, ws ?? []);
    }
    applyStructure(next, { kind: activeRef.kind, index: to });
  };

  const setStatus = (status: CmsStatus) =>
    setDoc((prev) => ({ ...prev, status }));

  /* Kembali tidak boleh membuang editan yang belum sempat
     tersimpan otomatis: simpan dulu, baru kembali. */
  const handleBack = async () => {
    if (dirty && !validation) {
      try {
        attemptRef.current = docJson;
        await save.mutateAsync(doc);
      } catch {
        return; // pesan gagal tampil di bar simpan, tetap di editor
      }
    } else if (dirty && validation && !confirmLeave) {
      setConfirmLeave(true);
      return;
    }
    onBack();
  };

  const saveLabel = validation
    ? validation
    : saveError
      ? `Gagal menyimpan: ${saveError}`
      : save.isPending
        ? "Menyimpan…"
        : dirty
          ? "Ada perubahan — tersimpan otomatis sesaat lagi"
          : savedAt
            ? `Tersimpan · ${new Date(savedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB`
            : hasSaved
              ? "Belum ada perubahan"
              : "Belum ada dokumen tersimpan — edit isi atau ubah status untuk membuat";

  const listItem = (ref: DocRef, label: string, sub: string) => {
    const key = docKey(ref);
    const isActive = activeRef.kind === ref.kind && activeIndex === ref.index;
    const itemDirty = (texts[key] ?? "") !== (savedTexts[key] ?? "");
    return (
      <button
        key={key}
        type="button"
        className={`legal-editor-item${isActive ? " on" : ""}`}
        aria-current={isActive ? "true" : undefined}
        onClick={() => { setActive(ref); setConfirmDelete(false); }}
      >
        <span className="legal-editor-item-main">
          <b>{label}</b>
          <span>{sub}</span>
          <small>{textWords(texts[key] ?? "").toLocaleString("id-ID")} kata</small>
        </span>
        {itemDirty && <span className="chip amber">Belum disimpan</span>}
      </button>
    );
  };

  return (
    <div className="cms">
      <button className="cms-back" onClick={() => void handleBack()}>
        {confirmLeave
          ? "Ada perubahan yang belum bisa disimpan — ketuk lagi untuk tetap kembali"
          : "← Kembali ke Ide Bisnis"}
      </button>

      <div className="cms-light-head">
        <CustomTextInput
          className="cms-input cms-title-input cms-light-title"
          aria-label="Nama blueprint"
          value={doc.title}
          onChange={(e) => setDoc((prev) => ({ ...prev, title: e.target.value }))}
        />
        <div className="seg cms-status-seg cms-light-status" role="group" aria-label="Status Draf atau Tayang">
          <button
            className={doc.status === "draf" ? "on" : ""}
            aria-pressed={doc.status === "draf"}
            onClick={() => setStatus("draf")}
          >
            Draf
          </button>
          <button
            className={doc.status === "tayang" ? "on tayang" : ""}
            aria-pressed={doc.status === "tayang"}
            onClick={() => setStatus("tayang")}
          >
            Tayang
          </button>
        </div>
      </div>
      <p className="cms-scope">
        {doc.status === "belum"
          ? "Belum ada dokumen blueprint ini. Pilih Draf atau Tayang untuk membuatnya. "
          : doc.status === "draf"
            ? "Draf: hanya terlihat di Control. "
            : "Tayang: versi inilah yang dibaca pembeli. "}
        {total.bab} bab · Checklist {total.checklist} · Worksheet {total.field} kolom · {total.sop} dokumen SOP.
        Harga paket ada di detail blueprint.
      </p>

      <SheetFooter>
        <span className={validation || saveError ? "cms-save-error" : "cms-save-note"} role="status">
          {saveLabel}
        </span>
        <ResetButton
          onReset={() => {
            const seed = structuredClone(initial);
            seed.status = doc.status;
            setDoc(seed);
            setTexts(textsOf(seed));
            setActive({ kind: "bab", index: 0 });
          }}
        />
        <button
          className="btn"
          disabled={!dirty || save.isPending || Boolean(validation)}
          onClick={() => {
            attemptRef.current = docJson;
            save.mutate(doc);
          }}
        >
          Simpan
        </button>
      </SheetFooter>

      <div className="legal-editor cms-light-editor">
        <aside className="legal-editor-list cms-light-list" aria-label="Daftar bab dan dokumen SOP">
          <div className="cms-light-group">Bab</div>
          {doc.content.chapters.map((chapter, i) =>
            listItem(
              { kind: "bab", index: i },
              `${i + 1}. ${chapter.title}`,
              chapter.subtitle || chapter.summary || "Materi, checklist, worksheet",
            ),
          )}
          <button type="button" className="mini-btn cms-light-add" onClick={addBab}>
            + Bab
          </button>
          <div className="cms-light-group">Dokumen SOP</div>
          {doc.content.sop.map((sopDoc, i) =>
            listItem(
              { kind: "sop", index: i },
              sopDoc.title,
              sopDoc.category || "Dokumen SOP",
            ),
          )}
          <button type="button" className="mini-btn cms-light-add" onClick={addSop}>
            + Dokumen SOP
          </button>
        </aside>

        <section className="legal-editor-main" aria-label={`Editor ${activeTitle}`}>
          <div className="legal-editor-head">
            <div>
              <h3>{activeTitle}</h3>
              <div className="card-sub">
                {textWords(activeText).toLocaleString("id-ID")} kata ·{" "}
                {activeText.length.toLocaleString("id-ID")} karakter
                {(texts[activeKey] ?? "") !== (savedTexts[activeKey] ?? "")
                  ? " · ada perubahan belum disimpan"
                  : ""}
              </div>
            </div>
            <div className="legal-editor-tools">
              <button type="button" className="mini-btn" aria-label="Naikkan dokumen" onClick={() => moveActive(-1)}>↑</button>
              <button type="button" className="mini-btn" aria-label="Turunkan dokumen" onClick={() => moveActive(1)}>↓</button>
              {confirmDelete ? (
                <>
                  <button type="button" className="mini-btn cms-danger-btn" onClick={deleteActive}>
                    Hapus permanen
                  </button>
                  <button type="button" className="mini-btn" onClick={() => setConfirmDelete(false)}>
                    Batal
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="mini-btn cms-danger-btn"
                  disabled={activeRef.kind === "bab" && doc.content.chapters.length <= 1}
                  onClick={() => setConfirmDelete(true)}
                >
                  Hapus
                </button>
              )}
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
                {activeRef.kind === "bab" && (
                  <>
                    <button type="button" className="mini-btn" onClick={() => insert("\n\n## Checklist\n- [ ] ", "")}>Checklist</button>
                    <button type="button" className="mini-btn" onClick={() => insert("\n\n## Worksheet\n\n### Checklist 1\n- ", " | kolom | text")}>Worksheet</button>
                  </>
                )}
              </div>
              <div ref={areaRef}>
                <CustomTextArea
                  className="legal-editor-area"
                  aria-label={`Isi ${activeTitle}`}
                  value={activeText}
                  rows={24}
                  onChange={(e) => editText(e.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="legal-editor-preview">
              <LegalBody
                markdown={activeText
                  .replace(/^# /m, "## ")
                  .replace(/^- \[ \] /gm, "- ☐ ")}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button className="btn ghost" onClick={() => setConfirming(true)}>
        Kembalikan isi awal
      </button>
    );
  }
  return (
    <span className="cms-confirm">
      Buang semua editan?
      <button
        className="btn ghost cms-danger-btn"
        onClick={() => {
          setConfirming(false);
          onReset();
        }}
      >
        Ya, kembalikan
      </button>
      <button className="btn ghost" onClick={() => setConfirming(false)}>
        Batal
      </button>
    </span>
  );
}
