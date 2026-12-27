import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import {
  CustomNumberInput,
  CustomSelect,
  CustomSwitch,
  CustomTextArea,
  CustomTextInput,
} from "./controls";
import { pushToast } from "./toast";

/* Tab Demo di menu Katalog — kelola proyek demo Kasol (galeri
   demo.kasirsolo.com). Keputusan Amin 26 Des 2026: editor demo
   tampil di Katalog sebagai tab, bukan menu mandiri.
   Satu sumber data: tabel Supabase demo_projects, project_id='kasol'
   (aturan satu Supabase banyak proyek: setiap tabel data membawa
   project_id, setiap query memfilternya, RLS mengunci antarproyek).
   Bentuk kolom mengikuti katalog.json repo demo-kasol apa adanya
   (slug/judul/domain/kategori/copy/fitur/hint/cover/aksen/tautan)
   supaya galeri bisa membaca tabel ini atau menyinkron katalog dari
   sini tanpa pemetaan ulang. Field katalog tak dikenal disimpan di
   kolom extra dan dipertahankan saat menyimpan.
   Data dimuat malas hanya saat tab ini pertama dibuka (tidak ikut
   bootstrap) supaya tidak menambah egress blob. Migrasi + seed:
   docs/demo-projects.migration.sql dan docs/demo-projects.seed.sql;
   kontrak konsumen galeri: docs/19-demo-kasol.md. */

export const DEMO_PROJECT_ID = "kasol";

export const STATUS_DEMO = [
  { value: "tayang", label: "Tayang", tone: "green" },
  { value: "draf", label: "Draf", tone: "amber" },
  { value: "arsip", label: "Arsip", tone: "grey" },
] as const;

export const TIPE_DEMO = [
  { value: "internal", label: "Internal (folder demo)" },
  { value: "rewrite", label: "Rewrite (prototipe penawaran)" },
] as const;

type Hint = { komponen: string; komponenEn: string; teks: string; teksEn: string } & Record<string, unknown>;

/* Harga paket kartu demo: tier Basic/Standard/Custom yang tampil di
   modal Detail galeri. Bentuk sama dengan tier paketanJasa supaya
   konsumen membaca pola yang sama: harga angka Rupiah, atau
   harga:null + hargaKesepakatan:true untuk Custom. Harga kosong
   (null tanpa flag) = belum ditetapkan, BUKAN gratis — jangan
   diberi label Gratis. Field tier tak dikenal dipertahankan. */
export type PaketDemo = {
  nama: string;
  harga: number | null;
  hargaKesepakatan?: boolean;
  isi: string;
  isiEn: string;
} & Record<string, unknown>;

export const NAMA_PAKET_DEMO = ["Basic", "Standard", "Custom"] as const;

export const formatHargaPaket = (paket: PaketDemo): string =>
  paket.hargaKesepakatan
    ? "Harga kesepakatan"
    : paket.harga == null
      ? "Belum ditetapkan"
      : `Rp${paket.harga.toLocaleString("id-ID")}`;

export type DemoProject = {
  id: string;
  slug: string;
  judul: string;
  judulTampil: string;
  domain: string;
  domainEn: string;
  kategoriKatalog: string;
  kategoriFilter: string[];
  copyKartu: string;
  copyKartuEn: string;
  copyGaleri: string;
  fitur: string[];
  fiturKartu: string[];
  fiturKartuEn: string[];
  hint: Hint[];
  cover: string;
  coverAlt: string;
  coverAltEn: string;
  heroCover: string;
  heroUrutan: number | null;
  aksen: string;
  kataKunci: string;
  kataKunciEn: string;
  targetUsaha: string;
  tautan: string;
  status: string;
  tipe: string;
  targetRewrite: string;
  urutan: number;
  paket: PaketDemo[];
  extra: Record<string, unknown>;
};

const teks = (v: unknown): string =>
  typeof v === "string" ? v : v == null ? "" : String(v);
const daftarTeks = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(teks).filter(Boolean) : teks(v) ? [teks(v)] : [];
const angkaAtauNull = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

export const slugifyDemo = (v: string): string =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/* Paket tersimpan → tier editor. Selalu tiga slot Basic/Standard/
   Custom (nama bawaan hanya label slot; harga tetap kosong sampai
   Amin mengisi), tier ke-4+ dari data lama dipertahankan sesudahnya. */
export function parsePaketDemo(v: unknown): PaketDemo[] {
  const raw = Array.isArray(v)
    ? v.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object")
    : [];
  const tier = (x: Record<string, unknown>, namaBawaan: string): PaketDemo => ({
    ...x,
    nama: teks(x.nama) || namaBawaan,
    harga: x.hargaKesepakatan === true ? null : angkaAtauNull(x.harga),
    hargaKesepakatan: x.hargaKesepakatan === true ? true : undefined,
    isi: teks(x.isi),
    isiEn: teks(x.isiEn),
  });
  const out = NAMA_PAKET_DEMO.map((nama, i) => {
    const hasil = tier(raw[i] ?? {}, nama);
    // Slot Custom tanpa harga angka = harga kesepakatan (sama
    // dengan draft demo baru); Custom berharga angka tidak ditimpa.
    if (nama === "Custom" && hasil.harga == null) hasil.hargaKesepakatan = true;
    return hasil;
  });
  for (const x of raw.slice(NAMA_PAKET_DEMO.length)) out.push(tier(x, ""));
  return out;
}

/* Baris demo_projects (snake_case) → bentuk editor (camelCase katalog). */
export function parseDemoProject(row: Record<string, unknown>): DemoProject {
  const hintRaw = Array.isArray(row.hint) ? row.hint : [];
  return {
    id: teks(row.id),
    slug: teks(row.slug),
    judul: teks(row.judul),
    judulTampil: teks(row.judul_tampil),
    domain: teks(row.domain),
    domainEn: teks(row.domain_en),
    kategoriKatalog: teks(row.kategori_katalog),
    kategoriFilter: daftarTeks(row.kategori_filter),
    copyKartu: teks(row.copy_kartu),
    copyKartuEn: teks(row.copy_kartu_en),
    copyGaleri: teks(row.copy_galeri),
    fitur: daftarTeks(row.fitur),
    fiturKartu: daftarTeks(row.fitur_kartu),
    fiturKartuEn: daftarTeks(row.fitur_kartu_en),
    hint: hintRaw
      .filter((h): h is Record<string, unknown> => Boolean(h) && typeof h === "object")
      .map((h) => ({
        ...h,
        komponen: teks(h.komponen),
        komponenEn: teks(h.komponenEn),
        teks: teks(h.teks),
        teksEn: teks(h.teksEn),
      })),
    cover: teks(row.cover),
    coverAlt: teks(row.cover_alt),
    coverAltEn: teks(row.cover_alt_en),
    heroCover: teks(row.hero_cover),
    heroUrutan: angkaAtauNull(row.hero_urutan),
    aksen: teks(row.aksen),
    kataKunci: Array.isArray(row.kata_kunci) ? daftarTeks(row.kata_kunci).join(' ') : teks(row.kata_kunci),
    kataKunciEn: Array.isArray(row.kata_kunci_en) ? daftarTeks(row.kata_kunci_en).join(' ') : teks(row.kata_kunci_en),
    targetUsaha: teks(row.target_usaha),
    tautan: teks(row.tautan),
    status: teks(row.status) || "draf",
    tipe: teks(row.tipe) || "internal",
    targetRewrite: teks(row.target_rewrite),
    urutan: angkaAtauNull(row.urutan) ?? 0,
    paket: parsePaketDemo(
      Array.isArray(row.paket) && row.paket.length
        ? row.paket
        : (row.extra as Record<string, unknown> | undefined)?.paket,
    ),
    extra:
      row.extra && typeof row.extra === "object" && !Array.isArray(row.extra)
        ? (row.extra as Record<string, unknown>)
        : {},
  };
}

/* Bentuk editor → baris demo_projects. project_id selalu 'kasol';
   field kosong teks disimpan apa adanya, hero_urutan kosong = null. */
export function demoProjectRow(p: DemoProject): Record<string, unknown> {
  return {
    project_id: DEMO_PROJECT_ID,
    slug: slugifyDemo(p.slug),
    judul: p.judul.trim(),
    judul_tampil: p.judulTampil.trim(),
    domain: p.domain.trim(),
    domain_en: p.domainEn.trim(),
    kategori_katalog: p.kategoriKatalog.trim(),
    kategori_filter: p.kategoriFilter,
    copy_kartu: p.copyKartu.trim(),
    copy_kartu_en: p.copyKartuEn.trim(),
    copy_galeri: p.copyGaleri.trim(),
    fitur: p.fitur,
    fitur_kartu: p.fiturKartu,
    fitur_kartu_en: p.fiturKartuEn,
    hint: p.hint,
    cover: p.cover.trim(),
    cover_alt: p.coverAlt.trim(),
    cover_alt_en: p.coverAltEn.trim(),
    hero_cover: p.heroCover.trim(),
    hero_urutan: p.heroUrutan,
    aksen: p.aksen.trim(),
    kata_kunci: p.kataKunci.trim(),
    kata_kunci_en: p.kataKunciEn.trim(),
    target_usaha: p.targetUsaha.trim(),
    tautan: p.tautan.trim(),
    status: p.status,
    tipe: p.tipe,
    target_rewrite: p.tipe === "rewrite" ? p.targetRewrite.trim() : "",
    urutan: p.urutan,
    paket: p.paket.map((x) => {
      const { hargaKesepakatan, ...sisa } = x;
      return {
        ...sisa,
        nama: x.nama.trim(),
        harga: hargaKesepakatan ? null : x.harga,
        ...(hargaKesepakatan ? { hargaKesepakatan: true } : {}),
        isi: x.isi.trim(),
        isiEn: x.isiEn.trim(),
      };
    }),
    // paket kini kolom sendiri; jangan simpan salinan kedua di extra.
    extra: Object.fromEntries(Object.entries(p.extra).filter(([k]) => k !== "paket")),
  };
}

const barisDari = (v: string): string[] =>
  v.split("\n").map((x) => x.trim()).filter(Boolean);
const komaDari = (v: string): string[] =>
  v.split(",").map((x) => x.trim()).filter(Boolean);

type PaketDraft = Omit<PaketDemo, "harga" | "hargaKesepakatan"> & {
  harga: string;
  hargaKesepakatan: boolean;
};

type Draft = Omit<
  DemoProject,
  "kategoriFilter" | "fitur" | "fiturKartu" | "fiturKartuEn" | "heroUrutan" | "urutan" | "paket"
> & {
  kategoriFilter: string;
  fitur: string;
  fiturKartu: string;
  fiturKartuEn: string;
  heroUrutan: string;
  urutan: string;
  paket: PaketDraft[];
};

const paketDraftKosong = (): PaketDraft[] =>
  NAMA_PAKET_DEMO.map((nama) => ({
    nama, harga: "", hargaKesepakatan: nama === "Custom", isi: "", isiEn: "",
  }));

const draftKosong = (urutanBerikut: number): Draft => ({
  id: "", slug: "", judul: "", judulTampil: "", domain: "", domainEn: "",
  kategoriKatalog: "", kategoriFilter: "", copyKartu: "", copyKartuEn: "",
  copyGaleri: "", fitur: "", fiturKartu: "", fiturKartuEn: "", hint: [],
  cover: "", coverAlt: "", coverAltEn: "", heroCover: "", heroUrutan: "",
  aksen: "", kataKunci: "", kataKunciEn: "", targetUsaha: "", tautan: "",
  status: "draf", tipe: "internal", targetRewrite: "",
  urutan: String(urutanBerikut), paket: paketDraftKosong(), extra: {},
});

const draftDari = (p: DemoProject): Draft => ({
  ...p,
  kategoriFilter: p.kategoriFilter.join(", "),
  fitur: p.fitur.join("\n"),
  fiturKartu: p.fiturKartu.join("\n"),
  fiturKartuEn: p.fiturKartuEn.join("\n"),
  heroUrutan: p.heroUrutan == null ? "" : String(p.heroUrutan),
  urutan: String(p.urutan),
  paket: p.paket.map((x) => ({
    ...x,
    harga: x.harga == null ? "" : String(x.harga),
    hargaKesepakatan: x.hargaKesepakatan === true,
  })),
  hint: p.hint.map((h) => ({ ...h })),
});

const projectDariDraft = (d: Draft): DemoProject => ({
  ...d,
  slug: slugifyDemo(d.slug || d.judul),
  kategoriFilter: komaDari(d.kategoriFilter),
  fitur: barisDari(d.fitur),
  fiturKartu: barisDari(d.fiturKartu),
  fiturKartuEn: barisDari(d.fiturKartuEn),
  kataKunci: d.kataKunci.trim(),
  kataKunciEn: d.kataKunciEn.trim(),
  heroUrutan: (() => { const n = angkaAtauNull(d.heroUrutan); return n == null ? null : Math.round(n); })(),
  urutan: Math.round(angkaAtauNull(d.urutan) ?? 0),
  paket: d.paket.map((x) => ({
    ...x,
    nama: x.nama.trim(),
    harga: x.hargaKesepakatan ? null : angkaAtauNull(x.harga.replace(/[\s.]/g, "")),
    hargaKesepakatan: x.hargaKesepakatan ? true : undefined,
    isi: x.isi.trim(),
    isiEn: x.isiEn.trim(),
  })),
  hint: d.hint.filter((h) => h.komponen.trim() || h.teks.trim() || h.komponenEn.trim() || h.teksEn.trim() || Object.keys(h).length > 4),
});

const labelStatus = (v: string) =>
  STATUS_DEMO.find((x) => x.value === v)?.label ?? v;
const toneStatus = (v: string) =>
  STATUS_DEMO.find((x) => x.value === v)?.tone ?? "grey";
const opsiStatus = (current: string) =>
  STATUS_DEMO.some((x) => x.value === current)
    ? STATUS_DEMO.map((x) => ({ value: x.value as string, label: x.label }))
    : [
        ...STATUS_DEMO.map((x) => ({ value: x.value as string, label: x.label })),
        { value: current, label: current || "Tanpa status" },
      ];

function FormDemo({
  draft,
  setDraft,
  busy,
  prefix,
}: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  busy: boolean;
  prefix: string;
}) {
  const field = (label: string, key: keyof Draft, placeholder: string, wide = false) => (
    <div className={`crud-field${wide ? " wide" : ""}`}>
      <label className="crud-label" htmlFor={`${prefix}-${key}`}>{label}</label>
      <CustomTextInput
        id={`${prefix}-${key}`}
        className="form-input"
        aria-label={label}
        value={String(draft[key] ?? "")}
        placeholder={placeholder}
        disabled={busy}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
      />
    </div>
  );
  const area = (label: string, key: keyof Draft, placeholder: string, rows = 3) => (
    <div className="crud-field wide">
      <label className="crud-label" htmlFor={`${prefix}-${key}`}>{label}</label>
      <CustomTextArea
        id={`${prefix}-${key}`}
        className="form-input"
        aria-label={label}
        rows={rows}
        value={String(draft[key] ?? "")}
        placeholder={placeholder}
        disabled={busy}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
      />
    </div>
  );
  const setPaket = (i: number, patch: Partial<PaketDraft>) =>
    setDraft({
      ...draft,
      paket: draft.paket.map((x, j) => (j === i ? { ...x, ...patch } : x)),
    });
  const setHint = (i: number, patch: Partial<Hint>) =>
    setDraft({
      ...draft,
      hint: draft.hint.map((h, j) => (j === i ? { ...h, ...patch } : h)),
    });

  return (
    <>
      <div className="crud-grid">
        {field("Judul demo", "judul", "mis. Klinik Sehat")}
        {field("Judul tampil (kartu)", "judulTampil", "Kosong = ikut judul")}
        {field("Slug", "slug", "mis. klinik-sehat (kosong = dari judul)")}
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-status`}>Status tayang</label>
          <CustomSelect
            id={`${prefix}-status`}
            ariaLabel="Status tayang demo"
            value={draft.status}
            options={opsiStatus(draft.status)}
            disabled={busy}
            onChange={(v) => setDraft({ ...draft, status: v })}
          />
        </div>
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-tipe`}>Tipe demo</label>
          <CustomSelect
            id={`${prefix}-tipe`}
            ariaLabel="Tipe demo"
            value={draft.tipe}
            options={TIPE_DEMO.map((x) => ({ value: x.value as string, label: x.label }))}
            disabled={busy}
            onChange={(v) => setDraft({ ...draft, tipe: v })}
          />
        </div>
        {draft.tipe === "rewrite" &&
          field("Target rewrite", "targetRewrite", "mis. arini/ atau URL prototipe")}
        {field("Domain / bidang", "domain", "mis. Kesehatan · Klinik")}
        {field("Domain (EN)", "domainEn", "mis. Health · Clinic")}
        {field("Kategori katalog", "kategoriKatalog", "mis. Kesehatan / klinik & dokter")}
        {field("Kategori filter (pisah koma)", "kategoriFilter", "mis. klinik-dokter")}
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-urutan`}>Urutan galeri</label>
          <CustomNumberInput
            id={`${prefix}-urutan`}
            ariaLabel="Urutan galeri demo"
            value={draft.urutan}
            placeholder="mis. 16"
            disabled={busy}
            onChange={(v) => setDraft({ ...draft, urutan: v })}
          />
        </div>
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-heroUrutan`}>Urutan hero (kosong = bukan hero)</label>
          <CustomNumberInput
            id={`${prefix}-heroUrutan`}
            ariaLabel="Urutan hero demo"
            value={draft.heroUrutan}
            placeholder="mis. 1"
            disabled={busy}
            onChange={(v) => setDraft({ ...draft, heroUrutan: v })}
          />
        </div>
        {field("Tautan demo", "tautan", "Kosong = slug/ · atau URL penuh", true)}
        {field("Target usaha", "targetUsaha", "Siapa yang cocok memakai demo ini", true)}
        {area("Copy kartu", "copyKartu", "Ringkasan kartu galeri (ID)…", 2)}
        {area("Copy kartu (EN)", "copyKartuEn", "Gallery card summary (EN)…", 2)}
        {area("Copy galeri / ringkasan panjang", "copyGaleri", "Penjelasan panjang demo, jujur berlabel contoh…", 4)}
        {area("Fitur (satu per baris)", "fitur", "Fitur yang bisa dicoba pengunjung…", 4)}
        {area("Fitur kartu (satu per baris)", "fiturKartu", "Poin singkat di kartu…", 3)}
        {area("Fitur kartu (EN, satu per baris)", "fiturKartuEn", "Short card points (EN)…", 3)}
        {field("Cover (URL / path aset)", "cover", "mis. assets/covers/klinik-sehat.webp", true)}
        {field("Cover alt", "coverAlt", "Deskripsi cover untuk aksesibilitas", true)}
        {field("Cover alt (EN)", "coverAltEn", "Cover description (EN)", true)}
        {field("Hero cover (URL / path aset)", "heroCover", "Kosong bila bukan hero", true)}
        {field("Warna aksen", "aksen", "mis. #0a3d2c")}
        {field("Kata kunci (pisah spasi)", "kataKunci", "mis. klinik dokter booking")}
        {field("Kata kunci (EN, pisah spasi)", "kataKunciEn", "mis. clinic doctor booking", true)}
      </div>

      <div className="card-head" style={{ marginTop: 16 }}>
        <div>
          <h2>Harga paket kartu demo</h2>
          <div className="card-sub">
            Basic, Standard, dan Custom tampil di modal Detail galeri.
            Harga dikosongkan berarti belum ditetapkan (bukan gratis);
            nyalakan Harga kesepakatan untuk paket Custom.
          </div>
        </div>
      </div>
      {draft.paket.map((paket, i) => (
        <div key={i} className="card" style={{ marginBottom: 10, boxShadow: "none" }}>
          <div className="crud-grid">
            <div className="crud-field">
              <label className="crud-label" htmlFor={`${prefix}-paket-${i}-nama`}>Nama paket</label>
              <CustomTextInput
                id={`${prefix}-paket-${i}-nama`}
                className="form-input"
                aria-label={`Nama paket demo ${i + 1}`}
                value={paket.nama}
                placeholder={NAMA_PAKET_DEMO[i] ?? "Nama paket"}
                disabled={busy}
                onChange={(e) => setPaket(i, { nama: e.target.value })}
              />
            </div>
            <div className="crud-field">
              <label className="crud-label" htmlFor={`${prefix}-paket-${i}-harga`}>
                Harga paket {paket.nama || NAMA_PAKET_DEMO[i] || i + 1} (Rp)
              </label>
              <CustomNumberInput
                id={`${prefix}-paket-${i}-harga`}
                ariaLabel={`Harga paket ${paket.nama || i + 1} demo`}
                value={paket.hargaKesepakatan ? "" : paket.harga}
                placeholder={paket.hargaKesepakatan ? "Harga kesepakatan" : "Kosong = belum ditetapkan"}
                disabled={busy || paket.hargaKesepakatan}
                onChange={(v) => setPaket(i, { harga: v })}
              />
            </div>
            <div className="crud-field">
              <label className="crud-label">Harga kesepakatan (Custom)</label>
              <CustomSwitch
                label={`Harga kesepakatan paket ${paket.nama || i + 1}`}
                checked={paket.hargaKesepakatan}
                disabled={busy}
                onChange={(v) => setPaket(i, { hargaKesepakatan: v })}
              />
            </div>
            <div className="crud-field wide">
              <label className="crud-label" htmlFor={`${prefix}-paket-${i}-isi`}>Isi paket</label>
              <CustomTextArea
                id={`${prefix}-paket-${i}-isi`}
                className="form-input"
                aria-label={`Isi paket ${paket.nama || i + 1} demo`}
                rows={2}
                value={paket.isi}
                placeholder="Yang didapat pembeli di paket ini…"
                disabled={busy}
                onChange={(e) => setPaket(i, { isi: e.target.value })}
              />
            </div>
            <div className="crud-field wide">
              <label className="crud-label" htmlFor={`${prefix}-paket-${i}-isiEn`}>Isi paket (EN)</label>
              <CustomTextArea
                id={`${prefix}-paket-${i}-isiEn`}
                className="form-input"
                aria-label={`Isi paket ${paket.nama || i + 1} demo EN`}
                rows={2}
                value={paket.isiEn}
                placeholder="What the buyer gets in this package (EN)…"
                disabled={busy}
                onChange={(e) => setPaket(i, { isiEn: e.target.value })}
              />
            </div>
          </div>
        </div>
      ))}

      <div className="card-head" style={{ marginTop: 16 }}>
        <div>
          <h2>Hint komponen ({draft.hint.length})</h2>
          <div className="card-sub">Penjelasan komponen demo ID/EN yang tampil sebagai hint di galeri.</div>
        </div>
        <button
          type="button"
          className="btn ghost small"
          disabled={busy}
          onClick={() =>
            setDraft({
              ...draft,
              hint: [...draft.hint, { komponen: "", komponenEn: "", teks: "", teksEn: "" }],
            })
          }
        >
          Tambah hint
        </button>
      </div>
      {draft.hint.map((h, i) => (
        <div key={i} className="card" style={{ marginBottom: 10, boxShadow: "none" }}>
          <div className="crud-grid">
            <div className="crud-field">
              <label className="crud-label" htmlFor={`${prefix}-hint-${i}-komponen`}>Komponen</label>
              <CustomTextInput
                id={`${prefix}-hint-${i}-komponen`}
                className="form-input"
                aria-label={`Komponen hint ${i + 1}`}
                value={h.komponen}
                placeholder="mis. Slot jam booking"
                disabled={busy}
                onChange={(e) => setHint(i, { komponen: e.target.value })}
              />
            </div>
            <div className="crud-field">
              <label className="crud-label" htmlFor={`${prefix}-hint-${i}-komponenEn`}>Komponen (EN)</label>
              <CustomTextInput
                id={`${prefix}-hint-${i}-komponenEn`}
                className="form-input"
                aria-label={`Komponen hint ${i + 1} EN`}
                value={h.komponenEn}
                placeholder="mis. Booking time slots"
                disabled={busy}
                onChange={(e) => setHint(i, { komponenEn: e.target.value })}
              />
            </div>
            <div className="crud-field wide">
              <label className="crud-label" htmlFor={`${prefix}-hint-${i}-teks`}>Teks hint</label>
              <CustomTextArea
                id={`${prefix}-hint-${i}-teks`}
                className="form-input"
                aria-label={`Teks hint ${i + 1}`}
                rows={2}
                value={h.teks}
                placeholder="Jelaskan guna komponen ini untuk pemilik usaha…"
                disabled={busy}
                onChange={(e) => setHint(i, { teks: e.target.value })}
              />
            </div>
            <div className="crud-field wide">
              <label className="crud-label" htmlFor={`${prefix}-hint-${i}-teksEn`}>Teks hint (EN)</label>
              <CustomTextArea
                id={`${prefix}-hint-${i}-teksEn`}
                className="form-input"
                aria-label={`Teks hint ${i + 1} EN`}
                rows={2}
                value={h.teksEn}
                placeholder="Explain what this component does (EN)…"
                disabled={busy}
                onChange={(e) => setHint(i, { teksEn: e.target.value })}
              />
            </div>
          </div>
          <div className="section-actions">
            <button
              type="button"
              className="btn ghost small"
              disabled={busy}
              aria-label={`Hapus hint ${i + 1}`}
              onClick={() => setDraft({ ...draft, hint: draft.hint.filter((_, j) => j !== i) })}
            >
              Hapus hint
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

export function DemoTab({ onJumlah }: { onJumlah?: (jumlah: number) => void }) {
  const [list, setList] = useState<DemoProject[]>([]);
  const [state, setState] = useState<"memuat" | "siap" | "tabel-belum-ada" | "gagal">("memuat");
  const [error, setError] = useState("");
  const [form, setForm] = useState<Draft>(() => draftKosong(1));
  const [busy, setBusy] = useState(false);
  const [cari, setCari] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [ubahId, setUbahId] = useState<string | null>(null);
  const [draftUbah, setDraftUbah] = useState<Draft>(() => draftKosong(1));
  const [hapusId, setHapusId] = useState<string | null>(null);
  const busyRef = useRef(false);

  const muat = useCallback(async () => {
    setState("memuat");
    try {
      const rows = await api.getDemoProjects();
      const parsed = rows.map(parseDemoProject);
      setList(parsed);
      setForm((f) => (f.judul || f.slug ? f : draftKosong(parsed.length + 1)));
      setState("siap");
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (/PGRST205|could not find the table|relation .*demo_projects.* does not exist/i.test(msg)) {
        setState("tabel-belum-ada");
      } else {
        setError(msg);
        setState("gagal");
      }
    }
  }, []);

  useEffect(() => {
    void muat();
  }, [muat]);

  useEffect(() => {
    if (state === "siap") onJumlah?.(list.length);
  }, [state, list.length, onJumlah]);

  const simpan = async (draft: Draft, isNew: boolean): Promise<boolean> => {
    const project = projectDariDraft(draft);
    if (!project.judul.trim()) {
      pushToast("error", "Isi judul demo dulu.");
      return false;
    }
    if (!project.slug) {
      pushToast("error", "Slug demo belum bisa dibentuk dari judul itu; isi slug manual.");
      return false;
    }
    for (const [i, paket] of project.paket.entries()) {
      if (!paket.nama) {
        pushToast("error", `Paket ${i + 1}: nama paket wajib diisi.`);
        return false;
      }
      const hargaMentah = draft.paket[i]?.harga.replace(/[\s.]/g, "") ?? "";
      if (!paket.hargaKesepakatan && hargaMentah !== "" &&
          (paket.harga == null || !Number.isFinite(paket.harga) || paket.harga <= 0)) {
        pushToast("error", `Paket ${paket.nama}: harga harus angka Rupiah lebih dari 0, dikosongkan bila belum ditetapkan, atau nyalakan Harga kesepakatan.`);
        return false;
      }
    }
    const bentrok = list.some((p) => p.slug === project.slug && p.id !== project.id);
    if (bentrok) {
      pushToast("error", `Slug "${project.slug}" sudah dipakai demo lain. Ganti slug-nya.`);
      return false;
    }
    if (busyRef.current) {
      pushToast("error", "Simpan sebelumnya masih berjalan, tunggu sebentar.");
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const saved = await api.saveDemoProject(demoProjectRow(project), isNew ? "" : project.id);
      const parsed = parseDemoProject(saved);
      setList((prev) => {
        const next = isNew
          ? [...prev, parsed]
          : prev.map((p) => (p.id === parsed.id ? parsed : p));
        return next.sort((a, b) => a.urutan - b.urutan || a.judul.localeCompare(b.judul));
      });
      return true;
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Demo belum bisa disimpan.");
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const tambah = async () => {
    if (await simpan(form, true)) {
      setForm(draftKosong(list.length + 2));
      pushToast("success", "Demo baru ditambahkan. Status draf belum tampil di galeri.");
    }
  };

  const simpanUbah = async () => {
    if (await simpan(draftUbah, false)) {
      setUbahId(null);
      pushToast("success", "Demo diperbarui.");
    }
  };

  const ubahStatus = async (p: DemoProject, status: string) => {
    if (await simpan({ ...draftDari(p), status }, false)) {
      pushToast("success", `${p.judul} sekarang ${labelStatus(status).toLowerCase()}.`);
    }
  };

  const geserUrutan = async (p: DemoProject, arah: 1 | -1) => {
    const terurut = [...list].sort((a, b) => a.urutan - b.urutan || a.judul.localeCompare(b.judul));
    const idx = terurut.findIndex((x) => x.id === p.id);
    const tetangga = terurut[idx + arah];
    if (!tetangga) return;
    /* Tukar urutan dua demo; bila urutannya sama, beri jarak dulu. */
    const urutanP = tetangga.urutan === p.urutan ? p.urutan + arah : tetangga.urutan;
    const urutanT = tetangga.urutan === p.urutan ? tetangga.urutan : p.urutan;
    if (await simpan({ ...draftDari(p), urutan: String(urutanP) }, false)) {
      await simpan({ ...draftDari(tetangga), urutan: String(urutanT) }, false);
    }
  };

  const hapus = async (p: DemoProject) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await api.deleteDemoProject(p.id);
      setList((prev) => prev.filter((x) => x.id !== p.id));
      setHapusId(null);
      pushToast("success", `Demo ${p.judul} dihapus.`);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Demo belum bisa dihapus.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return list
      .filter((p) => filterStatus === "semua" || p.status === filterStatus)
      .filter((p) => !q || JSON.stringify(p).toLowerCase().includes(q))
      .sort((a, b) => a.urutan - b.urutan || a.judul.localeCompare(b.judul));
  }, [list, cari, filterStatus]);

  if (state === "memuat") {
    return (
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Demo Kasol</h2>
            <div className="card-sub">Memuat daftar demo…</div>
          </div>
        </div>
      </section>
    );
  }

  if (state === "tabel-belum-ada") {
    return (
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Demo Kasol</h2>
            <div className="card-sub">
              Tabel demo_projects belum dibuat di Supabase, jadi daftar demo belum bisa
              dimuat atau diubah dari sini. Migrasi dan seed 18 demo dari katalog sudah
              disiapkan di control/docs/demo-projects.migration.sql dan
              demo-projects.seed.sql — jalankan atas perintah Amin, lalu muat ulang tab ini.
            </div>
          </div>
        </div>
        <div className="section-actions">
          <button type="button" className="btn ghost" onClick={() => void muat()}>
            Coba muat lagi
          </button>
        </div>
      </section>
    );
  }

  if (state === "gagal") {
    return (
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Demo Kasol</h2>
            <div className="card-sub">Daftar demo gagal dimuat: {error}</div>
          </div>
        </div>
        <div className="section-actions">
          <button type="button" className="btn ghost" onClick={() => void muat()}>
            Coba muat lagi
          </button>
        </div>
      </section>
    );
  }

  const tayang = list.filter((p) => p.status === "tayang").length;

  return (
    <>
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Demo Kasol</h2>
            <div className="card-sub">
              {list.length} demo · {tayang} tayang di galeri · {list.length - tayang} draf/arsip.
              Satu sumber tabel demo_projects; perubahan tampil di galeri sesudah galeri
              membaca sumber ini (kontrak docs/19-demo-kasol.md).
            </div>
          </div>
          <button type="button" className="btn ghost small" disabled={busy} onClick={() => void muat()}>
            Muat ulang
          </button>
        </div>
        <div className="seg" role="group" aria-label="Filter status demo" style={{ flexWrap: "wrap" }}>
          <button
            type="button"
            className={filterStatus === "semua" ? "on" : ""}
            onClick={() => setFilterStatus("semua")}
          >
            Semua · {list.length}
          </button>
          {STATUS_DEMO.map((x) => (
            <button
              key={x.value}
              type="button"
              className={filterStatus === x.value ? "on" : ""}
              onClick={() => setFilterStatus(x.value)}
            >
              {x.label} · {list.filter((p) => p.status === x.value).length}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 12 }}>
          <CustomTextInput
            className="form-input"
            aria-label="Cari demo"
            value={cari}
            placeholder="Cari judul, slug, kategori, fitur…"
            onChange={(e) => setCari(e.target.value)}
          />
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>Tambah demo baru</h2>
            <div className="card-sub">
              Demo yang sudah jadi maupun yang akan datang masuk daftar yang sama.
              Mulai sebagai draf; tayangkan sesudah cover dan copy-nya siap.
            </div>
          </div>
        </div>
        <FormDemo draft={form} setDraft={setForm} busy={busy} prefix="demo-baru" />
        <div className="section-actions">
          <button type="button" className="btn" disabled={busy} onClick={() => void tambah()}>
            Tambah demo
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>Daftar demo ({tampil.length})</h2>
            <div className="card-sub">Urut urutan galeri. Ubah status, geser urutan, atau buka ubah untuk field lengkapnya.</div>
          </div>
        </div>
        {tampil.length === 0 ? (
          <p className="crud-hint">
            {list.length === 0
              ? "Belum ada demo. Tambah dari form di atas, atau jalankan seed katalog."
              : "Tidak ada demo yang cocok dengan filter / pencarian ini."}
          </p>
        ) : (
          tampil.map((p) => {
            const tautan = p.tautan || `${p.slug}/`;
            const href = /^https?:\/\//.test(tautan)
              ? tautan
              : `https://demo.kasirsolo.com/${tautan.replace(/^\//, "")}`;
            return (
              <article
                key={p.id}
                className="card"
                style={{ marginBottom: 12, boxShadow: "none" }}
                aria-label={`Demo ${p.judul}`}
              >
                <div className="card-head" style={{ marginBottom: 8 }}>
                  <div>
                    <h2>{p.judulTampil || p.judul}</h2>
                    <div className="card-sub">
                      {[p.slug, p.domain, p.kategoriKatalog].filter(Boolean).join(" · ") || "—"}
                    </div>
                  </div>
                  <div className="spacer row-actions">
                    <span className={`chip ${toneStatus(p.status)}`}>{labelStatus(p.status)}</span>
                    <span className="chip grey">
                      {p.tipe === "rewrite" ? "Rewrite" : "Internal"}
                    </span>
                    <span className="chip blue">Urutan {p.urutan}</span>
                    {p.heroUrutan != null && <span className="chip blue">Hero {p.heroUrutan}</span>}
                  </div>
                </div>
                {p.copyKartu && <p style={{ margin: "0 0 10px" }}>{p.copyKartu}</p>}
                <div className="row-actions" style={{ marginBottom: 8 }} aria-label={`Harga paket ${p.judul}`}>
                  {p.paket.map((paket, i) => (
                    <span key={i} className="chip grey">
                      {paket.nama}: {formatHargaPaket(paket)}
                    </span>
                  ))}
                </div>
                <div className="row-actions" style={{ marginBottom: 8 }}>
                  <a className="btn ghost small" href={href} target="_blank" rel="noreferrer">
                    Buka demo
                  </a>
                  {p.cover && (
                    <a
                      className="btn ghost small"
                      href={/^https?:\/\//.test(p.cover) ? p.cover : `https://demo.kasirsolo.com/${p.cover.replace(/^\//, "")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Cover
                    </a>
                  )}
                </div>

                {ubahId === p.id ? (
                  <>
                    <FormDemo
                      draft={draftUbah}
                      setDraft={setDraftUbah}
                      busy={busy}
                      prefix={`demo-ubah-${p.id}`}
                    />
                    <div className="section-actions">
                      <button type="button" className="btn" disabled={busy} onClick={() => void simpanUbah()}>
                        Simpan perubahan
                      </button>
                      <button type="button" className="btn ghost" disabled={busy} onClick={() => setUbahId(null)}>
                        Batal ubah
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="crud-grid">
                      <div className="crud-field">
                        <label className="crud-label" htmlFor={`demo-status-${p.id}`}>Status tayang</label>
                        <CustomSelect
                          id={`demo-status-${p.id}`}
                          ariaLabel={`Status tayang ${p.judul}`}
                          value={p.status}
                          options={opsiStatus(p.status)}
                          disabled={busy}
                          onChange={(v) => void ubahStatus(p, v)}
                        />
                      </div>
                    </div>
                    <div className="section-actions">
                      <button
                        type="button" className="btn ghost small" disabled={busy}
                        aria-label={`Naikkan urutan ${p.judul}`}
                        onClick={() => void geserUrutan(p, -1)}
                      >
                        ↑ Naik
                      </button>
                      <button
                        type="button" className="btn ghost small" disabled={busy}
                        aria-label={`Turunkan urutan ${p.judul}`}
                        onClick={() => void geserUrutan(p, 1)}
                      >
                        ↓ Turun
                      </button>
                      <button
                        type="button" className="btn ghost small" disabled={busy}
                        aria-label={`Ubah demo ${p.judul}`}
                        onClick={() => { setUbahId(p.id); setDraftUbah(draftDari(p)); setHapusId(null); }}
                      >
                        Ubah
                      </button>
                      {hapusId === p.id ? (
                        <>
                          <span className="crud-delete-confirm">Hapus demo ini dari daftar?</span>
                          <button
                            type="button" className="btn danger small" disabled={busy}
                            aria-label={`Ya, hapus demo ${p.judul}`}
                            onClick={() => void hapus(p)}
                          >
                            Ya, hapus
                          </button>
                          <button
                            type="button" className="btn ghost small" disabled={busy}
                            onClick={() => setHapusId(null)}
                          >
                            Tidak
                          </button>
                        </>
                      ) : (
                        <button
                          type="button" className="btn ghost small" disabled={busy}
                          aria-label={`Hapus demo ${p.judul}`}
                          onClick={() => setHapusId(p.id)}
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </>
                )}
              </article>
            );
          })
        )}
      </section>
    </>
  );
}
