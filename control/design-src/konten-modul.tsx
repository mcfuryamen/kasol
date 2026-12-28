/* Modul pengelola terstruktur Konten Web untuk koleksi site_content
   yang sebelumnya hanya tampil mentah di Bagian Lain. Setiap koleksi
   punya editor field nyata sesuai bentuk datanya; field tak dikenal
   dipertahankan apa adanya saat simpan. */
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, refreshControlData } from "./api";
import { CustomFileInput, CustomNumberInput, CustomSelect, CustomTextArea, CustomTextInput } from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, unknown>;
const s = (v: unknown): string =>
  v === null || v === undefined ? "" : typeof v === "string" ? v : String(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asRow = (v: unknown): Row =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Row) : {};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null)) as T;

/* Galeri foto proyek: bentuk {url, alt, title, public_id?} persis yang
   dibaca halaman detail portofolio Company. Field lain pada tiap foto
   dipertahankan apa adanya. */
export type GalleryPhoto = Row & { url: string; alt: string; title: string };
export const galleryOf = (project: Row): GalleryPhoto[] =>
  arr(project.gallery ?? project.images ?? project.photos)
    .map((item) => {
      const row = (item && typeof item === "object" ? item : { url: item }) as Row;
      const url = s(row.url ?? row.src).trim();
      const alt = s(row.alt ?? row.caption ?? row.title).trim();
      return { ...row, url, alt, title: s(row.title).trim() || alt };
    })
    .filter((photo) => /^https?:\/\//.test(photo.url));

/* Spek proyek: bentuk kanonis yang dibaca Company
   (company-astro/src/data/spek-proyek.ts):
   spek {teknologi:[{nama,guna,en:{nama,guna}}], fitur:[...]}.
   Bentuk lama juga dibaca tanpa kehilangan: spek array string/objek,
   field lama specs, kunci tech/stack/features, dan alias item
   name/judul/title + desc/deskripsi. Field tak dikenal pada item,
   pada objek spek, dan pada proyek dipertahankan apa adanya.
   Saat simpan selalu ditulis bentuk kanonis dan field lama specs
   dihapus (isinya sudah tergabung ke spek) supaya tidak bangkit
   lagi; spek yang dikosongkan pengguna disimpan jujur sebagai
   {teknologi:[],fitur:[]}. */
export type SpekItemDraft = Row & {
  nama: string; guna: string; en: Row & { nama: string; guna: string };
};
export type SpekDraft = {
  teknologi: SpekItemDraft[]; fitur: SpekItemDraft[]; extra: Row;
};
const spekItemOf = (item: unknown): SpekItemDraft | null => {
  if (typeof item === "string") {
    const nama = item.trim();
    return nama ? { nama, guna: "", en: { nama: "", guna: "" } } : null;
  }
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const row = item as Row;
  const en = asRow(row.en);
  return {
    ...row,
    nama: s(row.nama ?? row.name ?? row.judul ?? row.title).trim(),
    guna: s(row.guna ?? row.desc ?? row.deskripsi).trim(),
    en: {
      ...en,
      nama: s(en.nama ?? en.name ?? en.judul ?? en.title).trim(),
      guna: s(en.guna ?? en.desc ?? en.deskripsi).trim(),
    },
  };
};
const spekListOf = (v: unknown): SpekItemDraft[] =>
  arr(v).map(spekItemOf).filter((x): x is SpekItemDraft => x !== null);
export const spekOf = (project: Row): SpekDraft => {
  const raw = project.spek;
  const legacy = spekListOf(project.specs);
  const gabungLegacy = (teknologi: SpekItemDraft[]): SpekItemDraft[] => [
    ...teknologi,
    ...legacy.filter((l) => !teknologi.some(
      (t) => t.nama === l.nama && t.guna === l.guna)),
  ];
  if (Array.isArray(raw)) {
    return { teknologi: gabungLegacy(spekListOf(raw)), fitur: [], extra: {} };
  }
  const o = asRow(raw);
  const { teknologi: _t, tech: _tech, stack: _stack, fitur: _f, features: _feat, ...extra } = o;
  return {
    teknologi: gabungLegacy(spekListOf(o.teknologi ?? o.tech ?? o.stack)),
    fitur: spekListOf(o.fitur ?? o.features),
    extra,
  };
};
const spekItemKosong = (item: SpekItemDraft): boolean =>
  !item.nama.trim() && !item.guna.trim()
  && !item.en.nama.trim() && !item.en.guna.trim()
  && Object.keys(item).every((k) => ["nama", "guna", "en"].includes(k))
  && Object.keys(item.en).every((k) => ["nama", "guna"].includes(k));
export const validateSpek = (draft: SpekDraft): string => {
  for (const [label, list] of [["Teknologi", draft.teknologi], ["Fitur", draft.fitur]] as const) {
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!spekItemKosong(item) && !item.nama.trim()) {
        return `${label} ${i + 1}: nama wajib diisi bila item spek diisi sebagian.`;
      }
    }
  }
  return "";
};
const spekItemToSave = (item: SpekItemDraft): Row => {
  const { name: _n, judul: _j, title: _t, desc: _d, deskripsi: _dk, en: _en, ...rest } = item;
  const { name: _enN, judul: _enJ, title: _enT, desc: _enD, deskripsi: _enDk, ...enRest } = item.en;
  const en: Row = { ...enRest };
  if (item.en.nama.trim()) en.nama = item.en.nama.trim(); else delete en.nama;
  if (item.en.guna.trim()) en.guna = item.en.guna.trim(); else delete en.guna;
  const out: Row = { ...rest, nama: item.nama.trim() };
  if (item.guna.trim()) out.guna = item.guna.trim(); else delete out.guna;
  if (Object.keys(en).length) out.en = en;
  return out;
};
export const spekToSave = (draft: SpekDraft): Row => ({
  ...draft.extra,
  teknologi: draft.teknologi.filter((i) => !spekItemKosong(i)).map(spekItemToSave),
  fitur: draft.fitur.filter((i) => !spekItemKosong(i)).map(spekItemToSave),
});

type FieldDef = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "url" | "lines" | "number" | "select";
  required?: boolean;
  placeholder?: string;
  rows?: number;
  options?: { value: string; label: string }[];
  hint?: string;
};

function useSave() {
  const queryClient = useQueryClient();
  return async (
    key: string,
    value: unknown,
    snapshot?: Awaited<ReturnType<typeof api.getSiteContentSnapshot>>,
  ) => {
    if (snapshot) {
      await api.saveSiteContentValueIfUnchanged(key, value, snapshot);
    } else {
      await api.saveSiteContentValue(key, value);
    }
    await refreshControlData(queryClient)
      .catch(() => undefined);
  };
}

function FieldInput({ def, value, disabled, onChange, idPrefix }: {
  def: FieldDef; value: string; disabled: boolean;
  onChange: (next: string) => void; idPrefix: string;
}) {
  const id = `${idPrefix}-${def.key.replace(/[^a-z0-9]+/gi, "-")}`;
  return (
    <div className="crud-field">
      <label className="crud-label" htmlFor={id}>{def.label}{def.required ? " *" : ""}</label>
      {def.type === "select" ? (
        <CustomSelect id={id} ariaLabel={def.label} className="form-input"
          value={value} disabled={disabled}
          placeholder={def.placeholder ?? "Belum dipilih (kosong)"}
          options={[
            ...(def.options ?? []),
            ...(value && !(def.options ?? []).some((o) => o.value === value)
              ? [{ value, label: `${value} (nilai lama)` }] : []),
          ]}
          onChange={onChange} />
      ) : def.type === "textarea" || def.type === "lines" ? (
        <CustomTextArea id={id} className="form-input" rows={def.rows ?? 3}
          value={value} placeholder={def.placeholder} disabled={disabled}
          onChange={(e) => onChange(e.target.value)} />
      ) : def.type === "number" ? (
        <CustomNumberInput id={id} ariaLabel={def.label} value={value}
          placeholder={def.placeholder} disabled={disabled} onChange={onChange} />
      ) : (
        <CustomTextInput id={id} className="form-input" value={value}
          placeholder={def.placeholder} disabled={disabled}
          inputMode={def.type === "url" ? "url" : undefined}
          onChange={(e) => onChange(e.target.value)} />
      )}
      {def.type === "lines" && <div className="card-sub">Satu baris satu item.</div>}
      {def.hint && <span className="crud-hint">{def.hint}</span>}
    </div>
  );
}

const fieldText = (item: Row, def: FieldDef): string =>
  def.type === "lines"
    ? arr(item[def.key]).map((x) => s(x)).join("\n")
    : s(item[def.key]);

export const applyField = (item: Row, def: FieldDef, text: string): Row => ({
  ...item,
  [def.key]: def.type === "lines"
    ? text.split("\n").map((x) => x.trim()).filter(Boolean)
    : def.type === "number"
      ? (text.trim() === "" ? null : Number(text))
      : text.trim(),
});

export function validateFields(
  draft: Record<string, string>, defs: FieldDef[],
): string {
  for (const def of defs) {
    const value = (draft[def.key] ?? "").trim();
    if (def.required && !value) return `${def.label} wajib diisi.`;
    if (def.type === "url" && value && !/^https?:\/\//i.test(value)) {
      return `${def.label} harus diawali http:// atau https://, atau dikosongkan.`;
    }
    if (def.type === "number" && value
      && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
      return `${def.label} harus angka nol atau lebih.`;
    }
  }
  return "";
}

/* Identitas stabil satu item koleksi untuk gabung segar saat
   simpan: uniqueKey (mis. slug proyek) bila terisi, selain itu
   gabungan judul+klien+kota/nama. Kosong = tidak bisa dicocokkan
   dengan aman, simpan harus berhenti dengan error spesifik. */
export const itemIdentity = (item: Row, uniqueKey?: string): string => {
  if (uniqueKey && s(item[uniqueKey]).trim()) {
    return `${uniqueKey}:${s(item[uniqueKey]).trim()}`;
  }
  const parts = ["title", "client", "city", "name", "business"]
    .map((k) => s(item[k]).trim().toLowerCase()).filter(Boolean);
  return parts.length ? `isi:${parts.join("|")}` : "";
};

/* Gabungkan hasil edit satu item ke daftar TERSEGAR dari server:
   item lain diambil apa adanya dari server, bukan dari snapshot
   yang dimuat browser saat tab dibuka. Ini akar perbaikan nilai
   proyek yang "diganti tapi balik lagi": simpan blob utuh dari
   snapshot basi menimpa perubahan yang lebih baru. */
export const mergeFreshItems = (
  fresh: unknown,
  original: Row | null,
  edited: Row | null,
  uniqueKey?: string,
): Row[] => {
  const freshItems = arr(fresh).map((item) => asRow(item));
  if (original === null) {
    return edited ? [...freshItems, edited] : freshItems;
  }
  const identity = itemIdentity(original, uniqueKey);
  const matches = identity
    ? freshItems
        .map((item, i) => (itemIdentity(item, uniqueKey) === identity ? i : -1))
        .filter((i) => i >= 0)
    : [];
  if (matches.length > 1) {
    throw new Error(
      "Ada lebih dari satu item dengan identitas yang sama di data terakhir. Muat ulang halaman dan bedakan judul/klien/kotanya dulu supaya edit tidak mengenai item yang salah.",
    );
  }
  const idx = matches[0] ?? -1;
  if (idx < 0) {
    throw new Error(
      "Item ini sudah berubah atau terhapus di data terakhir. Muat ulang halaman lalu edit lagi supaya perubahan lain tidak tertimpa.",
    );
  }
  return edited === null
    ? freshItems.filter((_, i) => i !== idx)
    : freshItems.map((item, i) => (i === idx ? edited : item));
};

/* Gabung tiga arah untuk item yang sedang diedit: basisnya item
   TERSEGAR dari server, dan hanya field yang benar-benar diubah
   pengguna dari snapshot awal yang ditulis. Field yang tidak
   disentuh (mis. nilai proyek yang baru diganti di tab/proses
   lain) mempertahankan nilai segar, bukan angka basi di draf. */
export const mergeEditedFields = (
  freshBase: Row,
  originalDraft: Record<string, string> | null,
  draft: Record<string, string>,
  fields: FieldDef[],
  enFields: FieldDef[] = [],
): Row => {
  let row: Row = { ...freshBase };
  for (const def of fields) {
    if (originalDraft && (draft[def.key] ?? "") === (originalDraft[def.key] ?? "")) continue;
    row = applyField(row, def, draft[def.key] ?? "");
  }
  if (enFields.length) {
    let en: Row = { ...asRow(row.en) };
    for (const def of enFields) {
      const key = `en.${def.key}`;
      if (originalDraft && (draft[key] ?? "") === (originalDraft[key] ?? "")) continue;
      en = applyField(en, def, draft[key] ?? "");
    }
    row = { ...row, en };
  }
  return row;
};

/* ---------- koleksi berbentuk daftar item ---------- */

type ArrayCardConfig = {
  contentKey: string;
  title: string;
  sub: string;
  itemLabel: string;
  titleKey: string;
  fields: FieldDef[];
  enFields?: FieldDef[];
  uniqueKey?: string;
  subKeys?: string[];   // keterangan kecil di kartu pemilih, mis. klien · kota
  chipKeys?: string[];  // label kategori di kartu pemilih, ambil yang pertama terisi
  projectGallery?: boolean; // galeri foto ikut draf editor item yang sama
  projectSpek?: boolean; // editor spek teknologi+fitur ikut draf yang sama
};

function ArrayItemsCard({ config, rawValue }: {
  config: ArrayCardConfig; rawValue: unknown;
}) {
  const save = useSave();
  const items = arr(rawValue).map((item) => asRow(item));
  const draftOf = (item: Row | null) => {
    const en = asRow(item?.en);
    const draft: Record<string, string> = {};
    for (const def of config.fields) draft[def.key] = item ? fieldText(item, def) : "";
    for (const def of config.enFields ?? []) draft[`en.${def.key}`] = item ? fieldText(en, def) : "";
    return draft;
  };
  const [selected, setSelected] = useState<number | null>(items.length ? 0 : null);
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    draftOf(items.length ? items[0] : null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [query, setQuery] = useState("");
  const [galleryDraft, setGalleryDraft] = useState<GalleryPhoto[]>(() =>
    items.length ? galleryOf(items[0]) : []);
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [galleryLink, setGalleryLink] = useState("");
  const [uploading, setUploading] = useState(false);
  const [confirmGalleryDelete, setConfirmGalleryDelete] = useState<number | null>(null);
  const [spekDraft, setSpekDraft] = useState<SpekDraft>(() =>
    items.length ? spekOf(items[0]) : { teknologi: [], fitur: [], extra: {} });
  const [confirmSpekDelete, setConfirmSpekDelete] =
    useState<{ list: "teknologi" | "fitur"; index: number } | null>(null);
  const [overlay, setOverlay] = useState<{ src: string; title: string } | null>(null);
  const locked = busy || uploading;
  const pick = (index: number | null) => {
    setSelected(index);
    setDraft(draftOf(index === null ? null : items[index]));
    setGalleryDraft(index === null ? [] : galleryOf(items[index]));
    setSpekDraft(index === null
      ? { teknologi: [], fitur: [], extra: {} } : spekOf(items[index]));
    setConfirmSpekDelete(null);
    setGalleryFile(null); setGalleryLink("");
    setConfirmGalleryDelete(null); setOverlay(null);
    setError(""); setConfirmDelete(false);
  };
  const patch = (key: string, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setError(""); setConfirmDelete(false);
  };
  const onSave = async () => {
    const problem = validateFields(draft, config.fields)
      || validateFields(
        Object.fromEntries((config.enFields ?? []).map((d) => [d.key, draft[`en.${d.key}`] ?? ""])),
        (config.enFields ?? []).map((d) => ({ ...d, required: false })),
      );
    if (problem) { setError(problem); return; }
    if (config.projectSpek) {
      const spekProblem = validateSpek(spekDraft);
      if (spekProblem) { setError(spekProblem); return; }
    }
    setBusy(true); setError("");
    try {
      /* Baca ulang daftar tersegar dari server tepat sebelum
         simpan: basis item + item lain dari server, bukan
         snapshot tab ini. Tanpa ini, simpan dari tab basi
         menimpa perubahan yang lebih baru (mis. nilai proyek
         yang baru diganti balik ke angka lama). Simpan dikunci
         versi snapshot (CAS updated_at) supaya perubahan yang
         masuk di jeda baca→simpan ditolak, bukan ditimpa. */
      const snapshot = await api.getSiteContentSnapshot(config.contentKey);
      const fresh = snapshot.value;
      const original = selected === null ? null : items[selected]!;
      const freshItems = arr(fresh).map((item) => asRow(item));
      const identity = original ? itemIdentity(original, config.uniqueKey) : "";
      const freshBase = original
        ? freshItems.find((item) => itemIdentity(item, config.uniqueKey) === identity)
        : undefined;
      if (original && !freshBase) {
        throw new Error(
          "Item ini sudah berubah atau terhapus di data terakhir. Muat ulang halaman lalu edit lagi supaya perubahan lain tidak tertimpa.",
        );
      }
      if (config.uniqueKey) {
        const value = (draft[config.uniqueKey] ?? "").trim();
        if (value && freshItems.some((item) =>
          item !== freshBase && s(item[config.uniqueKey!]).trim() === value)) {
          throw new Error(`${config.uniqueKey} "${value}" sudah dipakai item lain.`);
        }
      }
      let row = mergeEditedFields(
        freshBase ?? {},
        original ? draftOf(original) : null,
        draft,
        config.fields,
        config.enFields ?? [],
      );
      if (config.projectGallery) {
        const galleryChanged = !original
          || JSON.stringify(galleryDraft) !== JSON.stringify(galleryOf(original));
        if (galleryChanged) row = { ...row, gallery: galleryDraft };
      }
      if (config.projectSpek) {
        const spekChanged = !original
          || JSON.stringify(spekDraft) !== JSON.stringify(spekOf(original));
        if (spekChanged) {
          row = { ...row, spek: spekToSave(spekDraft) };
          delete row.specs;
        }
      }
      const editedIdentity = itemIdentity(row, config.uniqueKey);
      if (editedIdentity && freshItems.some((item) =>
        item !== freshBase
        && itemIdentity(item, config.uniqueKey) === editedIdentity)) {
        throw new Error(
          "Sudah ada item lain dengan identitas yang sama. Bedakan judul/klien/kotanya dulu supaya edit tidak mengenai item yang salah.",
        );
      }
      const next = mergeFreshItems(fresh, original, row, config.uniqueKey);
      await save(config.contentKey, next, snapshot);
      /* Draf disegarkan dari baris tersimpan (sudah terpangkas
         trim) supaya simpan kedua tidak menganggap sisa ketikan
         sebagai perubahan pengguna yang menimpa nilai segar. */
      setDraft(draftOf(row));
      if (config.projectGallery) setGalleryDraft(galleryOf(row));
      if (config.projectSpek) setSpekDraft(spekOf(row));
      const rowIdentity = itemIdentity(row, config.uniqueKey);
      const nextSelected = next.findIndex(
        (item) => itemIdentity(item, config.uniqueKey) === rowIdentity,
      );
      if (nextSelected >= 0) setSelected(nextSelected);
      pushToast("success", `${config.itemLabel} "${s(row[config.titleKey]) || "baru"}" tersimpan.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : `${config.itemLabel} belum bisa disimpan.`);
    } finally { setBusy(false); }
  };
  const onRemove = async () => {
    if (selected === null) return;
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setBusy(true); setError("");
    try {
      const snapshot = await api.getSiteContentSnapshot(config.contentKey);
      await save(
        config.contentKey,
        mergeFreshItems(snapshot.value, items[selected]!, null, config.uniqueKey),
        snapshot,
      );
      setSelected(null); setDraft(draftOf(null)); setGalleryDraft([]);
      setSpekDraft({ teknologi: [], fitur: [], extra: {} });
      setConfirmSpekDelete(null);
      setGalleryFile(null); setGalleryLink(""); setConfirmGalleryDelete(null);
      pushToast("success", `${config.itemLabel} dihapus.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : `${config.itemLabel} belum bisa dihapus.`);
    } finally { setBusy(false); setConfirmDelete(false); }
  };
  const galleryTitle = (draft.title ?? "").trim()
    || (draft.client ?? "").trim() || config.itemLabel;
  const addGalleryPhoto = (photo: GalleryPhoto): boolean => {
    if (galleryDraft.some((item) => item.url === photo.url)) {
      pushToast("error", "Foto itu sudah ada di galeri proyek ini.");
      return false;
    }
    // Galeri yang masih kosong: foto sampul ikut masuk sebagai foto
    // pertama supaya tidak hilang dari halaman detail sesudah foto
    // baru ditambahkan.
    const image = (draft.image ?? "").trim();
    const base = galleryDraft.length === 0 && /^https?:\/\//.test(image) && image !== photo.url
      ? [{ url: image, alt: galleryTitle, title: galleryTitle }]
      : galleryDraft;
    setGalleryDraft([...base, photo]);
    setConfirmGalleryDelete(null);
    return true;
  };
  const moveGalleryPhoto = (index: number, dir: -1 | 1) => {
    const next = [...galleryDraft];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[target], next[index]] = [next[index]!, next[target]!];
    setGalleryDraft(next);
    setConfirmGalleryDelete(null);
  };
  useEffect(() => {
    if (!overlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlay(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [overlay]);
  const q = query.trim().toLowerCase();
  const visible = items
    .map((item, i) => ({ item, i }))
    .filter(({ item }) => !q || config.fields
      .some((def) => s(item[def.key]).toLowerCase().includes(q)));
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>{config.title} ({items.length})</h2>
          <div className="card-sub">{config.sub}</div>
        </div>
        <div className="spacer">
          <button type="button" className="btn ghost small" disabled={locked}
            onClick={() => pick(null)}>+ {config.itemLabel} baru</button>
        </div>
      </div>
      {items.length > 0 && (
        <div className="item-picker">
          <div className="item-picker-tools">
            <CustomTextInput className="form-input item-picker-search"
              value={query} placeholder={`Cari ${config.itemLabel.toLowerCase()}…`}
              aria-label={`Cari ${config.itemLabel.toLowerCase()}`}
              onChange={(e) => setQuery(e.target.value)} />
            <span className="card-sub item-picker-count">
              {visible.length === items.length
                ? `${items.length} item`
                : `${visible.length} dari ${items.length} item`}
            </span>
          </div>
          <div className="item-picker-grid" role="listbox"
            aria-label={`Pilih ${config.itemLabel.toLowerCase()} untuk diedit`}>
            {visible.map(({ item, i }) => {
              const sub = (config.subKeys ?? [])
                .map((k) => s(item[k]).trim()).filter(Boolean).join(" · ");
              const chip = (config.chipKeys ?? [])
                .map((k) => arr(item[k]).length ? s(arr(item[k])[0]) : s(item[k]))
                .map((v) => v.trim()).find(Boolean);
              return (
                <button key={i} type="button" role="option" disabled={locked}
                  aria-selected={selected === i}
                  className={`item-picker-card${selected === i ? " on" : ""}`}
                  onClick={() => pick(i)}>
                  <span className="item-picker-title">
                    {s(item[config.titleKey]) || `${config.itemLabel} ${i + 1}`}
                  </span>
                  {sub && <span className="item-picker-sub">{sub}</span>}
                  {chip && <span className="chip grey item-picker-chip">{chip}</span>}
                  {selected === i && <span className="item-picker-check" aria-hidden="true">✓</span>}
                </button>
              );
            })}
            {visible.length === 0 && (
              <span className="card-sub">Tidak ada {config.itemLabel.toLowerCase()} yang cocok dengan “{query.trim()}”.</span>
            )}
          </div>
        </div>
      )}
      {items.length === 0 && <div className="card-sub modul-empty-note">Belum ada item.</div>}
      <div className="crud-form dense mesin-grid">
        <section className="mesin-box">
          <h3 className="mesin-section-title">{selected === null ? `${config.itemLabel} baru` : config.itemLabel}</h3>
          {config.fields.map((def) => (
            <FieldInput key={def.key} def={def} idPrefix={config.contentKey}
              value={draft[def.key] ?? ""} disabled={locked}
              onChange={(v) => patch(def.key, v)} />
          ))}
        </section>
        {config.enFields?.length ? (
          <section className="mesin-box">
            <h3 className="mesin-section-title">English</h3>
            {config.enFields.map((def) => (
              <FieldInput key={def.key} def={{ ...def, required: false }}
                idPrefix={`${config.contentKey}-en`}
                value={draft[`en.${def.key}`] ?? ""} disabled={locked}
                onChange={(v) => patch(`en.${def.key}`, v)} />
            ))}
          </section>
        ) : null}
      </div>
      {config.projectSpek && (
        <section className="mesin-box project-gallery-editor">
          <div className="project-gallery-editor-head">
            <h3 className="mesin-section-title">Spek proyek</h3>
            <span className={`chip ${spekDraft.teknologi.length + spekDraft.fitur.length ? "green" : "amber"}`}>
              {spekDraft.teknologi.length + spekDraft.fitur.length
                ? `${spekDraft.teknologi.length} teknologi · ${spekDraft.fitur.length} fitur`
                : "Spek kosong"}
            </span>
          </div>
          <div className="card-sub">
            Teknologi dan fitur yang tampil di halaman detail proyek Company
            (kategori Digital). Kosong = seksi spek tidak tampil di Company;
            jangan diisi karangan. Spek cadangan terverifikasi di Company
            tidak terbaca di sini — isi di sini untuk mengambil alih.
            Perubahan tersimpan bersama tombol Simpan {config.itemLabel.toLowerCase()} di bawah.
          </div>
          <div className="crud-form dense mesin-grid">
            {(["teknologi", "fitur"] as const).map((listKey) => {
              const listLabel = listKey === "teknologi" ? "Teknologi" : "Fitur";
              const list = spekDraft[listKey];
              const patchList = (next: SpekItemDraft[]) => {
                setSpekDraft((prev) => ({ ...prev, [listKey]: next }));
                setConfirmSpekDelete(null); setError("");
              };
              const patchItem = (index: number, next: Partial<SpekItemDraft>) =>
                patchList(list.map((item, i) => (i === index ? { ...item, ...next } : item)));
              const moveItem = (index: number, dir: -1 | 1) => {
                const next = [...list];
                const target = index + dir;
                if (target < 0 || target >= next.length) return;
                [next[target], next[index]] = [next[index]!, next[target]!];
                patchList(next);
              };
              return (
                <section className="mesin-box" key={listKey}>
                  <h3 className="mesin-section-title">{listLabel}</h3>
                  {list.length === 0 && (
                    <p className="visi-misi-empty">Belum ada {listLabel.toLowerCase()}.</p>
                  )}
                  {list.map((item, index) => (
                    <div className="modul-subitem" key={index}>
                      <div className="card-sub">{listLabel} {index + 1}</div>
                      <div className="crud-field">
                        <label className="crud-label" htmlFor={`spek-${listKey}-${index}-nama`}>Nama *</label>
                        <CustomTextInput id={`spek-${listKey}-${index}-nama`} className="form-input"
                          aria-label={`Nama ${listLabel.toLowerCase()} ${index + 1}`}
                          value={item.nama} disabled={locked}
                          placeholder={listKey === "teknologi" ? "cth. Supabase" : "cth. Reservasi online"}
                          onChange={(e) => patchItem(index, { nama: e.target.value })} />
                      </div>
                      <div className="crud-field">
                        <label className="crud-label" htmlFor={`spek-${listKey}-${index}-guna`}>Guna buat klien</label>
                        <CustomTextArea id={`spek-${listKey}-${index}-guna`} className="form-input" rows={2}
                          aria-label={`Guna ${listLabel.toLowerCase()} ${index + 1}`}
                          value={item.guna} disabled={locked}
                          onChange={(e) => patchItem(index, { guna: e.target.value })} />
                      </div>
                      <div className="crud-field">
                        <label className="crud-label" htmlFor={`spek-${listKey}-${index}-nama-en`}>Nama (EN)</label>
                        <CustomTextInput id={`spek-${listKey}-${index}-nama-en`} className="form-input"
                          aria-label={`Nama EN ${listLabel.toLowerCase()} ${index + 1}`}
                          value={item.en.nama} disabled={locked}
                          onChange={(e) => patchItem(index, { en: { ...item.en, nama: e.target.value } })} />
                      </div>
                      <div className="crud-field">
                        <label className="crud-label" htmlFor={`spek-${listKey}-${index}-guna-en`}>Guna (EN)</label>
                        <CustomTextArea id={`spek-${listKey}-${index}-guna-en`} className="form-input" rows={2}
                          aria-label={`Guna EN ${listLabel.toLowerCase()} ${index + 1}`}
                          value={item.en.guna} disabled={locked}
                          onChange={(e) => patchItem(index, { en: { ...item.en, guna: e.target.value } })} />
                      </div>
                      <div className="project-gallery-actions">
                        <button type="button" className="mini-btn"
                          disabled={locked || index === 0}
                          aria-label={`Naikkan ${listLabel.toLowerCase()} ${index + 1}`}
                          onClick={() => moveItem(index, -1)}>Naik</button>
                        <button type="button" className="mini-btn"
                          disabled={locked || index === list.length - 1}
                          aria-label={`Turunkan ${listLabel.toLowerCase()} ${index + 1}`}
                          onClick={() => moveItem(index, 1)}>Turun</button>
                        {confirmSpekDelete?.list === listKey && confirmSpekDelete.index === index ? (
                          <span className="payment-confirm">
                            Hapus {listLabel.toLowerCase()} ini?
                            <button type="button" className="btn danger small" disabled={locked}
                              onClick={() => patchList(list.filter((_, i) => i !== index))}>Ya, hapus</button>
                            <button type="button" className="btn ghost small" disabled={locked}
                              onClick={() => setConfirmSpekDelete(null)}>Batal</button>
                          </span>
                        ) : (
                          <button type="button" className="mini-btn danger" disabled={locked}
                            aria-label={`Hapus ${listLabel.toLowerCase()} ${index + 1}`}
                            onClick={() => setConfirmSpekDelete({ list: listKey, index })}>Hapus</button>
                        )}
                      </div>
                    </div>
                  ))}
                  <button type="button" className="btn ghost small modul-add" disabled={locked}
                    onClick={() => patchList([...list, { nama: "", guna: "", en: { nama: "", guna: "" } }])}>
                    + Tambah {listLabel.toLowerCase()}
                  </button>
                </section>
              );
            })}
          </div>
        </section>
      )}
      {config.projectGallery && (
        <section className="mesin-box project-gallery-editor">
          <div className="project-gallery-editor-head">
            <h3 className="mesin-section-title">Galeri foto</h3>
            <span className={`chip ${galleryDraft.length ? "green" : "amber"}`}>
              {galleryDraft.length ? `${galleryDraft.length} foto` : "Galeri kosong"}
            </span>
          </div>
          <div className="card-sub">
            Foto halaman detail proyek ini. Unggahan masuk Cloudinary.
            Galeri kosong = foto sampul yang tampil. Perubahan galeri
            tersimpan bersama tombol Simpan {config.itemLabel.toLowerCase()} di bawah.
          </div>
          {galleryDraft.length === 0 && (
            <p className="visi-misi-empty">
              Galeri masih kosong, halaman detail menampilkan foto sampul proyek saja.
              Foto pertama yang ditambah membuat foto sampul ikut masuk galeri.
            </p>
          )}
          <div className="project-gallery-grid">
            {galleryDraft.map((photo, photoIndex) => {
              const isMain = (draft.image ?? "").trim() !== ""
                && (draft.image ?? "").trim() === photo.url;
              return (
                <div className="project-gallery-item" key={`${photo.url}-${photoIndex}`}>
                  <button
                    type="button" className="project-gallery-thumb"
                    aria-haspopup="dialog"
                    aria-label={`Lihat foto ${photoIndex + 1} ${galleryTitle} ukuran asli`}
                    onClick={() => setOverlay({ src: photo.url, title: photo.alt || galleryTitle })}
                  >
                    <img src={photo.url} alt={photo.alt || galleryTitle} loading="lazy" />
                  </button>
                  <div className="project-gallery-meta">
                    <span className="chip grey">Foto {photoIndex + 1}</span>
                    {isMain && <span className="chip green">Foto sampul</span>}
                  </div>
                  <CustomTextInput
                    className="form-input"
                    aria-label={`Keterangan foto ${photoIndex + 1} ${galleryTitle}`}
                    value={photo.alt} placeholder="Keterangan foto"
                    maxLength={240} disabled={locked}
                    onChange={(e) => setGalleryDraft(galleryDraft.map((item, i) =>
                      i === photoIndex ? { ...item, alt: e.target.value, title: e.target.value } : item))}
                  />
                  <div className="project-gallery-actions">
                    <button type="button" className="mini-btn"
                      disabled={locked || photoIndex === 0}
                      aria-label={`Naikkan foto ${photoIndex + 1}`}
                      onClick={() => moveGalleryPhoto(photoIndex, -1)}>Naik</button>
                    <button type="button" className="mini-btn"
                      disabled={locked || photoIndex === galleryDraft.length - 1}
                      aria-label={`Turunkan foto ${photoIndex + 1}`}
                      onClick={() => moveGalleryPhoto(photoIndex, 1)}>Turun</button>
                    {!isMain && (
                      <button type="button" className="mini-btn" disabled={locked}
                        onClick={() => patch("image", photo.url)}>Jadikan sampul</button>
                    )}
                    {confirmGalleryDelete === photoIndex ? (
                      <span className="payment-confirm">
                        Hapus foto ini?
                        <button type="button" className="btn danger small" disabled={locked}
                          onClick={() => {
                            setGalleryDraft(galleryDraft.filter((_, i) => i !== photoIndex));
                            setConfirmGalleryDelete(null);
                          }}>Ya, hapus</button>
                        <button type="button" className="btn ghost small" disabled={locked}
                          onClick={() => setConfirmGalleryDelete(null)}>Batal</button>
                      </span>
                    ) : (
                      <button type="button" className="mini-btn danger" disabled={locked}
                        aria-label={`Hapus foto ${photoIndex + 1}`}
                        onClick={() => setConfirmGalleryDelete(photoIndex)}>Hapus</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="project-gallery-add">
            <CustomFileInput
              ariaLabel={`Unggah foto galeri ${galleryTitle}`}
              accept="image/png,image/jpeg,image/webp"
              file={galleryFile} disabled={locked}
              buttonLabel={uploading ? "Mengunggah…" : "Unggah foto"}
              onChange={(nextFile) => {
                setGalleryFile(nextFile);
                if (!nextFile) return;
                setUploading(true);
                void api.uploadProjectGalleryPhoto(
                  nextFile,
                  (draft.client ?? "").trim() || galleryTitle,
                  galleryDraft.length + 1,
                )
                  .then((uploaded) => {
                    if (addGalleryPhoto({
                      url: uploaded.url, alt: uploaded.alt,
                      title: uploaded.title, public_id: uploaded.public_id,
                    })) {
                      pushToast("success", "Foto ditambah ke galeri. Simpan proyek untuk menerbitkannya.");
                    }
                  })
                  .catch((error: unknown) => {
                    pushToast("error", error instanceof Error
                      ? error.message : "Foto galeri belum bisa diunggah.");
                  })
                  .finally(() => { setUploading(false); setGalleryFile(null); });
              }}
            />
            <div className="project-gallery-link">
              <CustomTextInput
                className="form-input"
                aria-label={`Tautan foto galeri ${galleryTitle}`}
                value={galleryLink}
                placeholder="Atau tempel tautan foto Cloudinary https://…"
                inputMode="url" autoComplete="off" disabled={locked}
                onChange={(e) => setGalleryLink(e.target.value)}
              />
              <button type="button" className="mini-btn"
                disabled={locked || !galleryLink.trim()}
                onClick={() => {
                  const url = galleryLink.trim();
                  let valid = false;
                  try { valid = new URL(url).protocol === "https:"; } catch { valid = false; }
                  if (!valid) {
                    pushToast("error", "Tautan foto harus alamat https yang valid.");
                    return;
                  }
                  const alt = `${(draft.client ?? "").trim() || galleryTitle} — foto ${galleryDraft.length + 1}`;
                  if (addGalleryPhoto({ url, alt, title: alt })) setGalleryLink("");
                }}>Tambah dari tautan</button>
            </div>
          </div>
        </section>
      )}
      {error && <div className="inline-edit-error" role="alert">{error}</div>}
      <div className="modul-actions">
        <button type="button" className="btn primary" disabled={locked} onClick={() => void onSave()}>
          {busy ? "Menyimpan…" : `Simpan ${config.itemLabel.toLowerCase()}`}
        </button>
        {selected !== null && (
          <button type="button" className="btn ghost" disabled={locked} onClick={() => void onRemove()}>
            {confirmDelete ? `Yakin hapus ${config.itemLabel.toLowerCase()} ini?` : `Hapus ${config.itemLabel.toLowerCase()}`}
          </button>
        )}
      </div>
      {overlay && (
        <div className="proof-overlay" role="dialog" aria-modal="true"
          aria-label={`${overlay.title} ukuran asli`}
          onClick={(e) => { if (e.target === e.currentTarget) setOverlay(null); }}>
          <div className="proof-overlay-head">
            <div className="proof-overlay-title"><b>{overlay.title}</b></div>
            <div className="proof-overlay-tools">
              <a className="proof-tool-btn proof-tool-link" href={overlay.src}
                target="_blank" rel="noreferrer"
                aria-label={`Buka ${overlay.title} ukuran penuh di tab baru`}>
                Ukuran penuh
              </a>
              <button type="button" className="proof-tool-btn" autoFocus
                aria-label={`Tutup ${overlay.title} ukuran asli`}
                onClick={() => setOverlay(null)}>Tutup</button>
            </div>
          </div>
          <div className="proof-overlay-stage"
            onClick={(e) => { if (e.target === e.currentTarget) setOverlay(null); }}>
            <div className="proof-overlay-canvas">
              <img src={overlay.src} alt={overlay.title} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- koleksi berbentuk objek (form + daftar kecil) ---------- */

type ObjectSection = {
  title: string;
  fields?: FieldDef[]; // key boleh jalur bertitik, mis. founder.name
  list?: { path: string; itemLabel: string; fields: FieldDef[] };
};

export function getPath(obj: Row, path: string): unknown {
  return path.split(".").reduce<unknown>(
    (acc, part) => (acc && typeof acc === "object" ? (acc as Row)[part] : undefined), obj);
}
export function setPath(obj: Row, path: string, value: unknown): Row {
  const [head, ...rest] = path.split(".");
  if (!rest.length) return { ...obj, [head]: value };
  return { ...obj, [head]: setPath(asRow(obj[head]), rest.join("."), value) };
}

function ObjectFormCard({ contentKey, title, sub, sections, rawValue }: {
  contentKey: string; title: string; sub: string;
  sections: ObjectSection[]; rawValue: unknown;
}) {
  const save = useSave();
  const raw = asRow(rawValue);
  const [draft, setDraft] = useState<Row>(() => clone(raw));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const patchField = (def: FieldDef, text: string) => {
    setDraft((prev) => {
      const holder = applyField({}, { ...def, key: "v" }, text);
      return setPath(prev, def.key, holder.v);
    });
    setError("");
  };
  const listOf = (path: string): Row[] => arr(getPath(draft, path)).map((x) => asRow(x));
  const patchList = (path: string, next: Row[]) => {
    setDraft((prev) => setPath(prev, path, next));
    setError("");
  };
  const onSave = async () => {
    for (const section of sections) {
      for (const def of section.fields ?? []) {
        const value = def.type === "lines"
          ? arr(getPath(draft, def.key)).map((x) => s(x)).join("\n")
          : s(getPath(draft, def.key));
        const problem = validateFields({ [def.key]: value }, [def]);
        if (problem) { setError(problem); return; }
      }
      if (section.list) {
        for (const item of listOf(section.list.path)) {
          const problem = validateFields(
            Object.fromEntries(section.list.fields.map((d) => [d.key, fieldText(item, d)])),
            section.list.fields,
          );
          if (problem) { setError(`${section.list.itemLabel}: ${problem}`); return; }
        }
      }
    }
    setBusy(true); setError("");
    try {
      // Draf berawal dari salinan utuh data lama: field tak dikenal tetap ikut.
      await save(contentKey, { ...clone(raw), ...draft });
      pushToast("success", `${title} tersimpan.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : `${title} belum bisa disimpan.`);
    } finally { setBusy(false); }
  };
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          <div className="card-sub">{sub}</div>
        </div>
      </div>
      <div className="crud-form dense mesin-grid">
        {sections.map((section) => (
          <section className="mesin-box" key={section.title}>
            <h3 className="mesin-section-title">{section.title}</h3>
            {(section.fields ?? []).map((def) => (
              <FieldInput key={def.key} def={def} idPrefix={contentKey}
                value={def.type === "lines"
                  ? arr(getPath(draft, def.key)).map((x) => s(x)).join("\n")
                  : s(getPath(draft, def.key))}
                disabled={busy}
                onChange={(v) => patchField(def, v)} />
            ))}
            {section.list && (
              <>
                {listOf(section.list.path).map((item, i) => (
                  <div key={i} className="modul-subitem">
                    <div className="card-sub">{section.list!.itemLabel} {i + 1}</div>
                    {section.list!.fields.map((def) => (
                      <FieldInput key={def.key} def={def}
                        idPrefix={`${contentKey}-${section.list!.path}-${i}`}
                        value={fieldText(item, def)} disabled={busy}
                        onChange={(v) => patchList(section.list!.path,
                          listOf(section.list!.path).map((row, j) =>
                            j === i ? applyField(row, def, v) : row))} />
                    ))}
                    <button type="button" className="btn ghost small" disabled={busy}
                      onClick={() => {
                        const tag = `${section.list!.path}-${i}`;
                        if (confirmDelete !== tag) { setConfirmDelete(tag); return; }
                        patchList(section.list!.path,
                          listOf(section.list!.path).filter((_, j) => j !== i));
                        setConfirmDelete("");
                      }}>
                      {confirmDelete === `${section.list.path}-${i}`
                        ? `Yakin hapus ${section.list.itemLabel.toLowerCase()} ini?`
                        : `Hapus ${section.list.itemLabel.toLowerCase()}`}
                    </button>
                  </div>
                ))}
                <button type="button" className="btn ghost small modul-add" disabled={busy}
                  onClick={() => patchList(section.list!.path,
                    [...listOf(section.list!.path), {}])}>
                  + Tambah {section.list.itemLabel.toLowerCase()}
                </button>
              </>
            )}
          </section>
        ))}
      </div>
      {error && <div className="inline-edit-error" role="alert">{error}</div>}
      <div className="modul-actions">
        <button type="button" className="btn primary" disabled={busy} onClick={() => void onSave()}>
          {busy ? "Menyimpan…" : "Simpan perubahan"}
        </button>
        <button type="button" className="btn ghost" disabled={busy}
          onClick={() => { setDraft(clone(raw)); setError(""); setConfirmDelete(""); }}>
          Batalkan draf
        </button>
      </div>
    </section>
  );
}

/* ---------- konfigurasi per koleksi ---------- */

const T = (key: string, label: string, extra: Partial<FieldDef> = {}): FieldDef =>
  ({ key, label, ...extra });
const TA = (key: string, label: string, extra: Partial<FieldDef> = {}): FieldDef =>
  ({ key, label, type: "textarea", ...extra });

export function PortofolioCard({ rawValue }: { rawValue: unknown }) {
  return (
    <ArrayItemsCard rawValue={rawValue} config={{
      contentKey: "projects", title: "Portofolio proyek",
      sub: "Proyek yang tampil di halaman portofolio dan kota Company, termasuk galeri fotonya di editor yang sama.",
      itemLabel: "Proyek", titleKey: "title", uniqueKey: "slug", projectGallery: true,
      projectSpek: true,
      subKeys: ["client", "city"], chipKeys: ["category", "tag"],
      fields: [
        T("title", "Judul proyek", { required: true }),
        T("client", "Klien", { required: true }),
        T("city", "Kota", { required: true }),
        T("slug", "Slug (alamat halaman)", { placeholder: "cth. kopi-gerobakan-solo" }),
        T("category", "Kategori proyek", {
          type: "select",
          options: [
            { value: "PHYSICAL", label: "Fisik" },
            { value: "DIGITAL", label: "Digital" },
          ],
          hint: "Fisik/Digital menentukan pengelompokan proyek di Company; seksi spek hanya tampil untuk Digital. Nilai lama di luar dua ini tampil apa adanya.",
        }),
        T("tag", "Label singkat"),
        T("value", "Nilai proyek", { placeholder: "cth. Rp15 jt" }),
        T("duration", "Durasi", { placeholder: "cth. 2 minggu" }),
        TA("desc", "Deskripsi", { rows: 4 }),
        T("image", "Tautan foto sampul", { type: "url", placeholder: "https://…" }),
      ],
      enFields: [
        T("title", "Title"), T("client", "Client"), T("city", "City"),
        T("categoryLabel", "Category label"), T("tag", "Tag"),
        T("duration", "Duration"), TA("desc", "Description", { rows: 4 }),
      ],
    }} />
  );
}

export function TestimoniCard({ rawValue }: { rawValue: unknown }) {
  return (
    <ArrayItemsCard rawValue={rawValue} config={{
      contentKey: "testimonials", title: "Testimoni klien",
      sub: "Kutipan klien yang tampil di website Company.",
      itemLabel: "Testimoni", titleKey: "name", subKeys: ["business", "since"],
      fields: [
        T("name", "Nama", { required: true }),
        T("business", "Usaha", { required: true }),
        T("since", "Sejak / keterangan", { placeholder: "cth. klien sejak 2024" }),
        TA("quote", "Kutipan", { required: true, rows: 4 }),
      ],
      enFields: [
        T("business", "Business"), T("since", "Since"), TA("quote", "Quote", { rows: 4 }),
      ],
    }} />
  );
}

export function JasaLayananCard({ rawValue }: { rawValue: unknown }) {
  return (
    <ArrayItemsCard rawValue={rawValue} config={{
      contentKey: "services", title: "Jasa layanan",
      sub: "Daftar jasa utama yang tampil di website Company.",
      itemLabel: "Jasa", titleKey: "title", uniqueKey: "id", subKeys: ["subtitle"],
      fields: [
        T("title", "Judul jasa", { required: true }),
        T("subtitle", "Subjudul"),
        T("id", "ID jasa", { placeholder: "cth. pos" }),
        TA("desc", "Deskripsi", { rows: 4 }),
      ],
      enFields: [
        T("title", "Title"), T("subtitle", "Subtitle"), TA("desc", "Description", { rows: 4 }),
      ],
    }} />
  );
}

export function AplikasiKasolCard({ rawValue }: { rawValue: unknown }) {
  return (
    <ArrayItemsCard rawValue={rawValue} config={{
      contentKey: "apps", title: "Aplikasi KasirSolo",
      sub: "Daftar aplikasi yang tampil di website Company.",
      itemLabel: "Aplikasi", titleKey: "name", uniqueKey: "id",
      subKeys: ["type"], chipKeys: ["tags"],
      fields: [
        T("name", "Nama aplikasi", { required: true }),
        T("type", "Jenis", { placeholder: "cth. Aplikasi kasir" }),
        T("id", "ID aplikasi"),
        TA("desc", "Deskripsi", { rows: 3 }),
        T("tags", "Label/tag", { type: "lines", rows: 3 }),
      ],
    }} />
  );
}

export function PortalKlienCard({ rawValue }: { rawValue: unknown }) {
  return (
    <ArrayItemsCard rawValue={rawValue} config={{
      contentKey: "portal", title: "Portal klien",
      sub: "Pintu masuk portal yang tampil di website Company.",
      itemLabel: "Portal", titleKey: "name", uniqueKey: "id", subKeys: ["tagline"],
      fields: [
        T("name", "Nama portal", { required: true }),
        T("tagline", "Tagline"),
        T("id", "ID portal"),
        TA("desc", "Deskripsi", { rows: 3 }),
      ],
    }} />
  );
}

export function AktivitasTerbaruCard({ rawValue }: { rawValue: unknown }) {
  return (
    <ArrayItemsCard rawValue={rawValue} config={{
      contentKey: "pulseEvents", title: "Aktivitas terbaru",
      sub: "Baris aktivitas yang tampil di website Company.",
      itemLabel: "Aktivitas", titleKey: "name",
      subKeys: ["item", "location"], chipKeys: ["time"],
      fields: [
        T("name", "Nama", { required: true }),
        T("item", "Kegiatan/produk", { required: true }),
        T("location", "Lokasi"),
        T("time", "Waktu", { placeholder: "cth. 2 jam lalu" }),
      ],
    }} />
  );
}

export function SlotPendiriCard({ rawValue }: { rawValue: unknown }) {
  return (
    <ObjectFormCard contentKey="founderSlots" title="Slot pendiri"
      sub="Jumlah slot pendiri yang masih dibuka di website Company."
      rawValue={rawValue}
      sections={[{
        title: "Slot tersisa",
        fields: [
          T("onsite", "Slot onsite", { type: "number", required: true }),
          T("digital", "Slot digital", { type: "number", required: true }),
        ],
      }]} />
  );
}

export function TentangCard({ rawValue }: { rawValue: unknown }) {
  const timelineFields = [
    T("year", "Tahun"), T("chapter", "Bab"), T("title", "Judul", { required: true }),
    TA("text", "Cerita", { rows: 4 }), TA("quote", "Kutipan", { rows: 2 }),
    T("icon", "Ikon"), T("tone", "Warna nada"),
  ];
  return (
    <ObjectFormCard contentKey="about" title="Tentang KasirSolo"
      sub="Isi halaman Tentang: pendiri, kantor, cerita, dan garis waktu. Foto pendiri adalah cermin kartu Foto owner — ganti fotonya dari sana."
      rawValue={rawValue}
      sections={[
        {
          title: "Pendiri",
          fields: [
            T("founder.name", "Nama pendiri", { required: true }),
            T("founder.role", "Peran"), T("founder.kicker", "Label kecil"),
            T("founder.tagline", "Tagline"),
            TA("founder.quote", "Kutipan pendiri", { rows: 3 }),
            T("founder.battleTested", "Label bukti lapangan"),
            T("founder.portrait", "Foto pendiri (cermin foto owner)", { type: "url", placeholder: "Diatur dari kartu Foto owner" }),
          ],
        },
        {
          title: "Kantor & cerita",
          fields: [
            T("office.title", "Judul kantor"), TA("office.sub", "Keterangan kantor", { rows: 2 }),
            T("office.image", "Tautan foto kantor", { type: "url", placeholder: "https://…" }),
            TA("story.body", "Cerita utama", { rows: 4 }),
            T("story.turnTitle", "Judul titik balik"),
            T("story.turn", "Paragraf titik balik", { type: "lines", rows: 4 }),
            TA("story.lesson", "Pelajaran", { rows: 2 }),
            T("story.quoteHeading", "Judul kutipan"),
          ],
        },
        {
          title: "Garis waktu",
          list: { path: "timeline", itemLabel: "Bab garis waktu", fields: timelineFields },
        },
        {
          title: "English — pendiri & cerita",
          fields: [
            T("en.founder.role", "Role"), T("en.founder.kicker", "Kicker"),
            T("en.founder.tagline", "Tagline"),
            TA("en.founder.quote", "Founder quote", { rows: 3 }),
            T("en.founder.battleTested", "Battle-tested label"),
            T("en.founder.portrait", "Founder photo (owner photo mirror)", { type: "url", placeholder: "Set from the Owner photo card" }),
            T("en.office.title", "Office title"), TA("en.office.sub", "Office sub", { rows: 2 }),
            TA("en.story.body", "Story", { rows: 4 }),
            T("en.story.turnTitle", "Turning point title"),
            T("en.story.turn", "Turning point paragraphs", { type: "lines", rows: 4 }),
            TA("en.story.lesson", "Lesson", { rows: 2 }),
            T("en.story.quoteHeading", "Quote heading"),
          ],
        },
        {
          title: "English — garis waktu",
          list: {
            path: "en.timeline", itemLabel: "Timeline chapter",
            fields: timelineFields.filter((f) => f.key !== "icon" && f.key !== "tone" && f.key !== "year"),
          },
        },
      ]} />
  );
}

export function IdentitasSitusCard({ rawValue }: { rawValue: unknown }) {
  return (
    <ObjectFormCard contentKey="site" title="Identitas situs"
      sub="Nama, tagline, kontak, alamat, dan angka ringkas website Company."
      rawValue={rawValue}
      sections={[
        {
          title: "Identitas",
          fields: [
            T("brand", "Nama brand", { required: true }),
            T("legalName", "Nama legal perusahaan", { required: true }),
            T("tagline", "Tagline"),
            TA("heroSubtitle", "Subjudul pembuka beranda", { rows: 3 }),
            T("established", "Berdiri / keterangan"),
            T("whatsapp", "Nomor WhatsApp", { placeholder: "cth. 628816566935" }),
            T("phoneDisplay", "Nomor tampil"),
          ],
        },
        {
          title: "Alamat",
          fields: [
            T("address.legal.label", "Label alamat legal"),
            T("address.legal.street", "Jalan alamat legal"),
            T("address.legal.city", "Kota alamat legal"),
            T("address.operational.label", "Label alamat operasional"),
            T("address.operational.street", "Jalan alamat operasional"),
            T("address.operational.city", "Kota alamat operasional"),
          ],
        },
        {
          title: "Angka ringkas",
          list: {
            path: "stats", itemLabel: "Angka",
            fields: [T("value", "Nilai", { required: true }), T("label", "Label", { required: true })],
          },
        },
        {
          title: "English",
          fields: [
            T("en.tagline", "Tagline"), TA("en.heroSubtitle", "Hero subtitle", { rows: 3 }),
            T("en.address.legal.label", "Legal address label"),
            T("en.address.operational.label", "Operational address label"),
          ],
          list: {
            path: "en.stats", itemLabel: "Stat",
            fields: [T("value", "Value", { required: true }), T("label", "Label", { required: true })],
          },
        },
      ]} />
  );
}
