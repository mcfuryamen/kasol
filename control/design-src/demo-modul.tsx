import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { api } from "./api";
import {
  CustomNumberInput,
  CustomSelect,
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
   kolom extra dan dipertahankan saat menyimpan. Field katalog
   tanpa kolom sendiri yang diedit di sini — judulTampilEn,
   kategoriKatalogEn, copyGaleriEn, fiturEn, targetUsahaEn, dan
   jenis (demo-contoh / klien-nyata, mis. Pasirmas) — juga tinggal di
   extra: dibaca dari extra, disimpan balik ke extra, extra lain
   tidak dihapus.
   Harga kartu demo SATU SUMBER dari site_content.paketanJasa
   (keputusan Amin 27 Des 2026): demo hanya menunjuk layanan relevan
   lewat kolom paket_layanan (slug layanan), harga Basic/Standard/
   Custom diturunkan dari tier layanan itu — ganti harga di editor
   Paketan Jasa, kartu demo ikut. Kolom paket lama = legacy, tidak
   lagi diedit dan tidak ditimpa diam-diam.
   Daftar demo dimuat malas hanya saat tab ini pertama dibuka
   (tidak ikut bootstrap) supaya tidak menambah egress blob.
   paketanJasa TIDAK dimuat ulang di sini: baris site_content itu
   sudah ikut bootstrap Control (sumber yang sama yang dibaca
   editor Paketan Jasa) dan diteruskan sebagai prop dari Katalog,
   jadi tidak ada query dobel; sesudah harga Paketan Jasa disimpan,
   bootstrap diinvalidasi dan pratinjau di tab ini ikut segar dalam
   sesi yang sama walau panel tetap terpasang tersembunyi.
   Form tambah/ubah tinggal di modal kartu sederhana, pola sama
   dengan Prospek (permintaan Amin 28 Des 2026): tombol + Tambah
   demo di kanan kotak cari membuka modal kosong, klik kartu
   membuka modal edit; status/urutan/hapus hanya di dalam modal.
   Migrasi + seed:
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
  { value: "rewrite", label: "Rewrite (tautan luar)" },
] as const;

/* Jenis kartu di extra.jenis, kosakata kanonis DB + galeri:
   demo-contoh = demo contoh/prototipe (18 baris produksi; galeri
   juga men-default-kan nilai selain klien-nyata ke demo-contoh),
   klien-nyata = website klien asli yang tayang sebagai portofolio
   (mis. Pasirmas, tipe rewrite ke URL aslinya — bukan prototipe).
   Kosong = belum ditandai (galeri menampilkannya demo contoh);
   nilai tak dikenal (termasuk "contoh" lama) dipertahankan apa
   adanya sebagai opsi berlabel jelas, tidak dihapus/diubah
   diam-diam. */
export const JENIS_DEMO = [
  { value: "", label: "Belum ditandai (galeri: demo contoh)" },
  { value: "demo-contoh", label: "Demo contoh (bukan klien asli)" },
  { value: "klien-nyata", label: "Klien nyata" },
] as const;

export const opsiJenisDemo = (current: string) =>
  JENIS_DEMO.some((x) => x.value === current)
    ? JENIS_DEMO.map((x) => ({ value: x.value as string, label: x.label }))
    : [
        ...JENIS_DEMO.map((x) => ({ value: x.value as string, label: x.label })),
        { value: current, label: `${current} — nilai lama, dipertahankan` },
      ];

type Hint = { komponen: string; komponenEn: string; teks: string; teksEn: string } & Record<string, unknown>;

/* Harga kartu demo satu sumber dari paketanJasa: demo menunjuk
   layanan relevan (kolom paket_layanan = slug layanan), harga tier
   diturunkan dari layanan itu. Tidak ada angka harga per demo.
   Kosong = belum ditetapkan (BUKAN gratis); slug yang layanannya
   sudah tidak ada di paketanJasa = hilang, ditampilkan apa adanya
   supaya dipilih ulang, bukan diam-diam jadi kosong/gratis. */
export type TierLayanan = {
  nama: string;
  harga: number | null;
  hargaKesepakatan?: boolean;
  isi: string;
  isiEn: string;
} & Record<string, unknown>;

export type LayananPaket = {
  slug: string;
  judul: string;
  judulEn: string;
  tayang: boolean;
  urutan: number | null;
  tiers: TierLayanan[];
};

export const formatHargaTier = (tier: TierLayanan): string =>
  tier.hargaKesepakatan
    ? "Harga kesepakatan"
    : tier.harga == null
      ? "Belum ditetapkan"
      : `Rp${tier.harga.toLocaleString("id-ID")}`;

export type DemoProject = {
  id: string;
  slug: string;
  judul: string;
  judulTampil: string;
  /* Field katalog tanpa kolom sendiri, tinggal di extra. */
  judulTampilEn: string;
  domain: string;
  domainEn: string;
  kategoriKatalog: string;
  kategoriKatalogEn: string;
  kategoriFilter: string[];
  copyKartu: string;
  copyKartuEn: string;
  copyGaleri: string;
  copyGaleriEn: string;
  fitur: string[];
  fiturEn: string[];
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
  targetUsahaEn: string;
  /* extra.jenis: "" belum ditandai, "demo-contoh", atau "klien-nyata"
     (nilai tak dikenal dipertahankan apa adanya). */
  jenis: string;
  tautan: string;
  status: string;
  tipe: string;
  targetRewrite: string;
  urutan: number;
  paketLayanan: string;
  /* Kolom paket lama (legacy): dipertahankan apa adanya, tidak diedit. */
  paketLegacy: unknown;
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

/* site_content.paketanJasa ({paket:[...]}) → daftar layanan urut
   urutan (tanpa urutan di belakang, urutan asal dipertahankan).
   Layanan tanpa slug dibuang karena tidak bisa ditunjuk demo. */
export function parsePaketanJasa(value: unknown): LayananPaket[] {
  const root =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const raw = Array.isArray(root.paket)
    ? root.paket.filter(
        (x): x is Record<string, unknown> => Boolean(x) && typeof x === "object",
      )
    : [];
  return raw
    .map((x, i) => ({
      slug: teks(x.slug).trim(),
      judul: teks(x.judul).trim(),
      judulEn: teks(x.judulEn).trim(),
      tayang: x.tayang !== false,
      urutan: angkaAtauNull(x.urutan),
      tiers: (Array.isArray(x.tiers) ? x.tiers : [])
        .filter((t): t is Record<string, unknown> => Boolean(t) && typeof t === "object")
        .map((t) => ({
          ...t,
          nama: teks(t.nama).trim(),
          harga: t.hargaKesepakatan === true ? null : angkaAtauNull(t.harga),
          hargaKesepakatan: t.hargaKesepakatan === true ? true : undefined,
          isi: teks(t.isi),
          isiEn: teks(t.isiEn),
        })),
      _asal: i,
    }))
    .filter((x) => x.slug)
    .sort(
      (a, b) =>
        (a.urutan ?? Number.MAX_SAFE_INTEGER) - (b.urutan ?? Number.MAX_SAFE_INTEGER) ||
        a._asal - b._asal,
    )
    .map(({ _asal, ...x }) => x);
}

export type HargaDemoTurunan =
  | { keadaan: "kosong" }
  | { keadaan: "hilang"; slug: string }
  | { keadaan: "ada"; layanan: LayananPaket };

/* Harga turunan satu demo dari daftar layanan paketanJasa. */
export function hargaDemoTurunan(
  daftar: LayananPaket[],
  paketLayanan: string,
): HargaDemoTurunan {
  const slug = paketLayanan.trim();
  if (!slug) return { keadaan: "kosong" };
  const layanan = daftar.find((x) => x.slug === slug);
  return layanan ? { keadaan: "ada", layanan } : { keadaan: "hilang", slug };
}

/* Opsi pemilih layanan: yang tayang saja, urut urutan. Nilai demo
   sekarang yang tak dikenal / sudah tidak tayang tetap dipertahankan
   sebagai opsi berlabel jelas supaya tidak hilang diam-diam. */
export function opsiPaketLayanan(
  daftar: LayananPaket[],
  nilaiSekarang: string,
): { value: string; label: string }[] {
  const opsi = daftar
    .filter((x) => x.tayang)
    .map((x) => ({ value: x.slug, label: `${x.judul || x.slug} (${x.slug})` }));
  const sekarang = nilaiSekarang.trim();
  if (sekarang && !opsi.some((o) => o.value === sekarang)) {
    const lama = daftar.find((x) => x.slug === sekarang);
    opsi.push({
      value: sekarang,
      label: lama
        ? `${lama.judul || lama.slug} (${sekarang}) — tidak tayang di Paketan Jasa`
        : `${sekarang} — tidak ditemukan di Paketan Jasa`,
    });
  }
  return opsi;
}

/* Ringkasan layanan + harga turunan untuk chip kartu daftar. */
export function ringkasHargaDemo(daftar: LayananPaket[], paketLayanan: string): string {
  const turunan = hargaDemoTurunan(daftar, paketLayanan);
  if (turunan.keadaan === "kosong") return "Paket layanan belum ditetapkan";
  if (turunan.keadaan === "hilang")
    return `Layanan "${turunan.slug}" tidak ditemukan di Paketan Jasa`;
  const { layanan } = turunan;
  const tier = layanan.tiers
    .map((t, i) => `${t.nama || `Tier ${i + 1}`} ${formatHargaTier(t)}`)
    .join(" · ");
  return `${layanan.judul || layanan.slug}${tier ? ` · ${tier}` : " · tier belum diisi"}`;
}

/* Chip harga kartu demo saja (bukan .chip global): boleh wrap
   multi-baris supaya nama layanan + angka tier utuh terbaca di HP
   390/360/320, tidak terpotong ellipsis .chip yang nowrap. Kartu
   merender chip per tier, barisnya flex-wrap, jadi tiap angka
   pindah baris utuh. */
const gayaChipHarga: CSSProperties = {
  whiteSpace: "normal",
  overflow: "visible",
  textOverflow: "clip",
  overflowWrap: "anywhere",
  minWidth: 0,
  lineHeight: 1.45,
  borderRadius: 12,
  textAlign: "left",
};

/* Baris demo_projects (snake_case) → bentuk editor (camelCase katalog). */
export function parseDemoProject(row: Record<string, unknown>): DemoProject {
  const hintRaw = Array.isArray(row.hint) ? row.hint : [];
  const extra =
    row.extra && typeof row.extra === "object" && !Array.isArray(row.extra)
      ? (row.extra as Record<string, unknown>)
      : {};
  return {
    id: teks(row.id),
    slug: teks(row.slug),
    judul: teks(row.judul),
    judulTampil: teks(row.judul_tampil),
    judulTampilEn: teks(extra.judulTampilEn),
    domain: teks(row.domain),
    domainEn: teks(row.domain_en),
    kategoriKatalog: teks(row.kategori_katalog),
    kategoriKatalogEn: teks(extra.kategoriKatalogEn),
    kategoriFilter: daftarTeks(row.kategori_filter),
    copyKartu: teks(row.copy_kartu),
    copyKartuEn: teks(row.copy_kartu_en),
    copyGaleri: teks(row.copy_galeri),
    copyGaleriEn: teks(extra.copyGaleriEn),
    fitur: daftarTeks(row.fitur),
    fiturEn: daftarTeks(extra.fiturEn),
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
    targetUsahaEn: teks(extra.targetUsahaEn),
    jenis: teks(extra.jenis).trim(),
    tautan: teks(row.tautan),
    status: teks(row.status) || "draf",
    tipe: teks(row.tipe) || "internal",
    targetRewrite: teks(row.target_rewrite),
    urutan: angkaAtauNull(row.urutan) ?? 0,
    paketLayanan: teks(row.paket_layanan).trim(),
    paketLegacy: row.paket ?? [],
    extra,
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
    paket_layanan: p.paketLayanan.trim(),
    // Legacy: kolom paket lama ditulis balik apa adanya (editor tidak
    // lagi mengedit angka harga per demo); galeri mengabaikannya bila
    // paket_layanan terisi. extra utuh, termasuk extra.paket lama.
    paket: p.paketLegacy ?? [],
    // Field EN + jenis tanpa kolom sendiri disimpan ke extra;
    // extra lain (termasuk extra.paket lama) utuh. Jenis kosong =
    // belum ditandai, kuncinya dibuang; nilai lain (termasuk tak
    // dikenal) ditulis apa adanya.
    extra: (() => {
      const extra: Record<string, unknown> = {
        ...p.extra,
        judulTampilEn: p.judulTampilEn.trim(),
        kategoriKatalogEn: p.kategoriKatalogEn.trim(),
        copyGaleriEn: p.copyGaleriEn.trim(),
        fiturEn: p.fiturEn,
        targetUsahaEn: p.targetUsahaEn.trim(),
      };
      if (p.jenis.trim()) extra.jenis = p.jenis.trim();
      else delete extra.jenis;
      return extra;
    })(),
  };
}

const barisDari = (v: string): string[] =>
  v.split("\n").map((x) => x.trim()).filter(Boolean);
const komaDari = (v: string): string[] =>
  v.split(",").map((x) => x.trim()).filter(Boolean);

type Draft = Omit<
  DemoProject,
  "kategoriFilter" | "fitur" | "fiturEn" | "fiturKartu" | "fiturKartuEn" | "heroUrutan" | "urutan"
> & {
  kategoriFilter: string;
  fitur: string;
  fiturEn: string;
  fiturKartu: string;
  fiturKartuEn: string;
  heroUrutan: string;
  urutan: string;
};

const draftKosong = (urutanBerikut: number): Draft => ({
  id: "", slug: "", judul: "", judulTampil: "", judulTampilEn: "",
  domain: "", domainEn: "",
  kategoriKatalog: "", kategoriKatalogEn: "", kategoriFilter: "",
  copyKartu: "", copyKartuEn: "",
  copyGaleri: "", copyGaleriEn: "", fitur: "", fiturEn: "",
  fiturKartu: "", fiturKartuEn: "", hint: [],
  cover: "", coverAlt: "", coverAltEn: "", heroCover: "", heroUrutan: "",
  aksen: "", kataKunci: "", kataKunciEn: "", targetUsaha: "",
  targetUsahaEn: "", jenis: "", tautan: "",
  status: "draf", tipe: "internal", targetRewrite: "",
  urutan: String(urutanBerikut), paketLayanan: "", paketLegacy: [], extra: {},
});

const draftDari = (p: DemoProject): Draft => ({
  ...p,
  kategoriFilter: p.kategoriFilter.join(", "),
  fitur: p.fitur.join("\n"),
  fiturEn: p.fiturEn.join("\n"),
  fiturKartu: p.fiturKartu.join("\n"),
  fiturKartuEn: p.fiturKartuEn.join("\n"),
  heroUrutan: p.heroUrutan == null ? "" : String(p.heroUrutan),
  urutan: String(p.urutan),
  hint: p.hint.map((h) => ({ ...h })),
});

const projectDariDraft = (d: Draft): DemoProject => ({
  ...d,
  slug: slugifyDemo(d.slug || d.judul),
  kategoriFilter: komaDari(d.kategoriFilter),
  fitur: barisDari(d.fitur),
  fiturEn: barisDari(d.fiturEn),
  fiturKartu: barisDari(d.fiturKartu),
  fiturKartuEn: barisDari(d.fiturKartuEn),
  kataKunci: d.kataKunci.trim(),
  kataKunciEn: d.kataKunciEn.trim(),
  heroUrutan: (() => { const n = angkaAtauNull(d.heroUrutan); return n == null ? null : Math.round(n); })(),
  urutan: Math.round(angkaAtauNull(d.urutan) ?? 0),
  paketLayanan: d.paketLayanan.trim(),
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
  layanan,
}: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  busy: boolean;
  prefix: string;
  layanan: LayananPaket[];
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
        {field("Judul tampil (EN)", "judulTampilEn", "Display title (EN)")}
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
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-jenis`}>Jenis kartu</label>
          <CustomSelect
            id={`${prefix}-jenis`}
            ariaLabel="Jenis kartu demo"
            value={draft.jenis}
            options={opsiJenisDemo(draft.jenis)}
            disabled={busy}
            onChange={(v) => setDraft({ ...draft, jenis: v })}
          />
        </div>
        {draft.tipe === "rewrite" &&
          field(
            "Target tautan/rewrite",
            "targetRewrite",
            draft.jenis === "klien-nyata"
              ? "mis. https://pasirmas.vercel.app/ (website klien nyata)"
              : "mis. arini/ atau URL tautan luar",
          )}
        {field("Domain / bidang", "domain", "mis. Kesehatan · Klinik")}
        {field("Domain (EN)", "domainEn", "mis. Health · Clinic")}
        {field("Kategori katalog", "kategoriKatalog", "mis. Kesehatan / klinik & dokter")}
        {field("Kategori katalog (EN)", "kategoriKatalogEn", "mis. Health / clinic & doctor")}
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
        {field("Target usaha (EN)", "targetUsahaEn", "Who this demo fits (EN)", true)}
        {area("Copy kartu", "copyKartu", "Ringkasan kartu galeri (ID)…", 2)}
        {area("Copy kartu (EN)", "copyKartuEn", "Gallery card summary (EN)…", 2)}
        {area("Copy galeri / ringkasan panjang", "copyGaleri", "Penjelasan panjang demo, jujur berlabel contoh…", 4)}
        {area("Copy galeri (EN)", "copyGaleriEn", "Long gallery summary (EN)…", 4)}
        {area("Fitur (satu per baris)", "fitur", "Fitur yang bisa dicoba pengunjung…", 4)}
        {area("Fitur (EN, satu per baris)", "fiturEn", "Features (EN, one per line)…", 4)}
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
            Harga mengikuti Paketan Jasa: pilih layanan yang relevan,
            harga Basic/Standard/Custom kartu demo diambil dari paket
            layanan itu. Ubah harga di editor Paketan Jasa, kartu demo
            ikut berubah. Kosong berarti belum ditetapkan (bukan gratis).
          </div>
        </div>
      </div>
      {(() => {
        const turunan = hargaDemoTurunan(layanan, draft.paketLayanan);
        const adaLegacy =
          (Array.isArray(draft.paketLegacy) && draft.paketLegacy.length > 0) ||
          (Array.isArray(draft.extra?.paket) &&
            (draft.extra.paket as unknown[]).length > 0);
        return (
          <div className="card" style={{ marginBottom: 10, boxShadow: "none" }}>
            <div className="crud-grid">
              <div className="crud-field wide">
                <label className="crud-label" htmlFor={`${prefix}-paket-layanan`}>
                  Paket layanan relevan
                </label>
                <CustomSelect
                  id={`${prefix}-paket-layanan`}
                  ariaLabel="Paket layanan relevan untuk harga kartu demo"
                  value={draft.paketLayanan}
                  placeholder="Belum ditetapkan (kosong)"
                  options={opsiPaketLayanan(layanan, draft.paketLayanan)}
                  disabled={busy}
                  onChange={(v) => setDraft({ ...draft, paketLayanan: v })}
                />
                <span className="crud-hint">
                  Harga di bawah hanya pratinjau turunan Paketan Jasa (tidak bisa diubah di sini).
                </span>
              </div>
            </div>
            {turunan.keadaan === "kosong" && (
              <p className="crud-hint">
                Paket layanan belum ditetapkan, jadi kartu demo belum
                menampilkan harga paket. Ini bukan gratis.
              </p>
            )}
            {turunan.keadaan === "hilang" && (
              <p className="crud-hint" role="alert">
                Layanan "{turunan.slug}" tidak ditemukan lagi di Paketan
                Jasa, jadi harga kartu demo belum bisa ditampilkan.
                Pilih layanan lain di atas, atau kosongkan bila memang
                belum ditetapkan.
              </p>
            )}
            {turunan.keadaan === "ada" && (
              <div aria-label={`Pratinjau harga ${turunan.layanan.judul || turunan.layanan.slug}`}>
                <div className="row-actions" style={{ margin: "8px 0" }}>
                  <span className="chip blue">
                    {turunan.layanan.judul || turunan.layanan.slug}
                  </span>
                  {!turunan.layanan.tayang && (
                    <span className="chip amber">Tidak tayang di Paketan Jasa</span>
                  )}
                </div>
                {turunan.layanan.tiers.length === 0 ? (
                  <p className="crud-hint">
                    Layanan ini belum punya tier harga di Paketan Jasa.
                  </p>
                ) : (
                  turunan.layanan.tiers.map((tier, i) => (
                    <div key={i} style={{ marginBottom: 8 }}>
                      <span className="chip grey">
                        {tier.nama || `Tier ${i + 1}`}: {formatHargaTier(tier)}
                      </span>
                      {tier.isi && (
                        <div className="card-sub" style={{ marginTop: 4 }}>{tier.isi}</div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
            {adaLegacy && (
              <p className="crud-hint">
                Harga paket lama per demo masih tersimpan apa adanya
                (legacy) dan tidak diedit di sini; galeri mengabaikannya
                bila paket layanan di atas terisi.
              </p>
            )}
          </div>
        );
      })()}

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

export function DemoTab({
  onJumlah,
  paketanJasa,
}: {
  onJumlah?: (jumlah: number) => void;
  /* Nilai site_content.paketanJasa dari bootstrap Control (sumber
     yang sama dengan editor Paketan Jasa). Sesudah harga disimpan
     di sana, bootstrap diinvalidasi sehingga prop ini segar dan
     pratinjau harga turunan ikut berubah dalam sesi yang sama,
     tanpa query tambahan di tab ini. */
  paketanJasa?: unknown;
}) {
  const [list, setList] = useState<DemoProject[]>([]);
  const [state, setState] = useState<"memuat" | "siap" | "tabel-belum-ada" | "gagal">("memuat");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cari, setCari] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  /* Form demo tinggal di modal kartu sederhana, pola sama dengan
     Prospek (permintaan Amin 28 Des 2026): tombol + Tambah demo di
     kanan kotak cari membuka modal kosong, klik kartu membuka modal
     berisi data kartu itu. null = modal tertutup; id null = demo baru. */
  const [modal, setModal] = useState<{ id: string | null } | null>(null);
  const [draft, setDraft] = useState<Draft>(() => draftKosong(1));
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
  const busyRef = useRef(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const overlayTekanRef = useRef(false);

  /* Layanan dari paketanJasa bootstrap; prop berubah = pratinjau
     harga turunan dihitung ulang dari harga terbaru. Baris yang
     tidak ada di bootstrap menghasilkan daftar kosong dan tampil
     jujur sebagai layanan tidak ditemukan / belum ditetapkan,
     sama seperti editor Paketan Jasa melihat sumber yang sama. */
  const layanan = useMemo(() => parsePaketanJasa(paketanJasa), [paketanJasa]);

  const muat = useCallback(async () => {
    setState("memuat");
    try {
      const rows = await api.getDemoProjects();
      const parsed = rows.map(parseDemoProject);
      setList(parsed);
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

  const simpan = async (draftSimpan: Draft, isNew: boolean): Promise<boolean> => {
    const project = projectDariDraft(draftSimpan);
    if (!project.judul.trim()) {
      pushToast("error", "Isi judul demo dulu.");
      return false;
    }
    if (!project.slug) {
      pushToast("error", "Slug demo belum bisa dibentuk dari judul itu; isi slug manual.");
      return false;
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

  const bukaBaru = () => {
    if (modal || busyRef.current) return;
    setDraft(draftKosong(list.length + 1));
    setKonfirmasiHapus(false);
    setModal({ id: null });
  };
  const bukaUbah = (p: DemoProject) => {
    if (modal || busyRef.current) return;
    setDraft(draftDari(p));
    setKonfirmasiHapus(false);
    setModal({ id: p.id });
  };
  const tutupModal = () => {
    if (!busyRef.current) setModal(null);
  };

  /* Esc menutup modal; latar halaman tidak ikut scroll selama modal
     terbuka. */
  useEffect(() => {
    if (!modal) return;
    /* Fokus awal ke field pertama; Tab berputar di dalam modal saja,
       tidak bocor ke kartu/tab di latar. */
    const sheet = sheetRef.current;
    const bisaFokus = () =>
      sheet
        ? Array.from(sheet.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          )).filter((el) => el.offsetParent !== null)
        : [];
    bisaFokus()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutupModal();
      if (e.key === "Tab") {
        const els = bisaFokus();
        if (els.length === 0) return;
        const pertama = els[0];
        const terakhir = els[els.length - 1];
        if (e.shiftKey && document.activeElement === pertama) {
          e.preventDefault();
          terakhir.focus();
        } else if (!e.shiftKey && document.activeElement === terakhir) {
          e.preventDefault();
          pertama.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const overflowLama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflowLama;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal]);

  const tambah = async () => {
    if (await simpan(draft, true)) {
      setModal(null);
      pushToast("success", "Demo baru ditambahkan. Status draf belum tampil di galeri.");
    }
  };

  const simpanUbah = async () => {
    if (await simpan(draft, false)) {
      setModal(null);
      pushToast("success", "Demo diperbarui.");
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
      /* Draft modal ikut urutan baru begitu baris pertama tersimpan,
         supaya Simpan perubahan sesudahnya tidak mengembalikan
         urutan lama (termasuk bila simpan baris tetangga gagal).
         Field draft lain yang belum disimpan tidak ikut tersimpan. */
      setDraft((d) => ({ ...d, urutan: String(urutanP) }));
      if (await simpan({ ...draftDari(tetangga), urutan: String(urutanT) }, false)) {
        pushToast("success", `${p.judul} digeser ${arah < 0 ? "naik" : "turun"} urutannya.`);
      }
    }
  };

  const hapus = async (p: DemoProject) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await api.deleteDemoProject(p.id);
      setList((prev) => prev.filter((x) => x.id !== p.id));
      setKonfirmasiHapus(false);
      setModal(null);
      pushToast("success", `Demo ${p.judul} dihapus.`);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Demo belum bisa dihapus.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  /* Demo yang sedang dibuka di modal (null saat tambah baru). */
  const demoModal = modal?.id ? list.find((p) => p.id === modal.id) ?? null : null;

  /* Id modal tidak ditemukan lagi (dihapus sesi lain / daftar dimuat
     ulang tanpa demo itu): tutup modal, JANGAN jatuh jadi form
     tambah yang bisa menghidupkan/duplikat demo itu. */
  useEffect(() => {
    if (modal?.id && !demoModal && !busy) {
      setModal(null);
      pushToast("error", "Demo ini sudah tidak ada di daftar, modal ditutup.");
    }
  }, [modal, demoModal, busy]);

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
              dimuat atau diubah dari sini. Migrasi dan seed 19 demo dari katalog sudah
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
  /* Posisi demo modal di urutan galeri penuh (bukan hasil filter),
     untuk menonaktifkan Naik/Turun di ujung daftar. */
  const idxModal = demoModal
    ? [...list]
        .sort((a, b) => a.urutan - b.urutan || a.judul.localeCompare(b.judul))
        .findIndex((x) => x.id === demoModal.id)
    : -1;
  /* Tautan Buka demo/Cover di modal mengikuti draft (termasuk yang
     belum disimpan), sama seperti link WhatsApp/prototipe Prospek. */
  const slugDraft = slugifyDemo(draft.slug || draft.judul);
  const tautanDraft = draft.tautan.trim() || (slugDraft ? `${slugDraft}/` : "");
  const hrefDraft = tautanDraft
    ? /^https?:\/\//.test(tautanDraft)
      ? tautanDraft
      : `https://demo.kasirsolo.com/${tautanDraft.replace(/^\//, "")}`
    : "";
  const coverDraft = draft.cover.trim();
  const hrefCoverDraft = coverDraft
    ? /^https?:\/\//.test(coverDraft)
      ? coverDraft
      : `https://demo.kasirsolo.com/${coverDraft.replace(/^\//, "")}`
    : "";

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
          <button
            type="button" className="btn ghost small" disabled={busy}
            onClick={() => { void muat(); }}
          >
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
        {/* Tombol Tambah demo di sebelah kanan kotak cari, satu baris
            yang sama (permintaan Amin 28 Des 2026) — membuka modal
            tambah, bukan form inline. */}
        <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "stretch" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <CustomTextInput
              className="form-input"
              aria-label="Cari demo"
              value={cari}
              placeholder="Cari judul, slug, kategori, fitur…"
              onChange={(e) => setCari(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn"
            style={{ flexShrink: 0, whiteSpace: "nowrap" }}
            disabled={busy}
            onClick={bukaBaru}
          >
            + Tambah demo
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>Daftar demo ({tampil.length})</h2>
            <div className="card-sub">Klik kartu untuk mengubah status tayang, urutan galeri, harga paket layanan, dan field lengkapnya.</div>
          </div>
        </div>
        {tampil.length === 0 ? (
          <p className="crud-hint">
            {list.length === 0
              ? "Belum ada demo. Tambah lewat tombol + Tambah demo di sebelah kotak cari, atau jalankan seed katalog."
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
                style={{ marginBottom: 12, boxShadow: "none", cursor: "pointer" }}
                aria-label={`Demo ${p.judul}`}
                onClick={() => bukaUbah(p)}
              >
                <div className="card-head" style={{ marginBottom: 8 }}>
                  <div>
                    <h2>
                      <button
                        type="button"
                        aria-label={`Buka demo ${p.judulTampil || p.judul}`}
                        style={{
                          all: "unset", cursor: "pointer", font: "inherit",
                          color: "inherit",
                        }}
                        onClick={(e) => { e.stopPropagation(); bukaUbah(p); }}
                      >
                        {p.judulTampil || p.judul}
                      </button>
                    </h2>
                    <div className="card-sub">
                      {[p.slug, p.domain, p.kategoriKatalog].filter(Boolean).join(" · ") || "—"}
                    </div>
                  </div>
                  <div className="spacer row-actions">
                    <span className={`chip ${toneStatus(p.status)}`}>{labelStatus(p.status)}</span>
                    <span className="chip grey">
                      {p.tipe === "rewrite" ? "Rewrite" : "Internal"}
                    </span>
                    {p.jenis === "klien-nyata" && (
                      <span className="chip green">Klien nyata</span>
                    )}
                    <span className="chip blue">Urutan {p.urutan}</span>
                    {p.heroUrutan != null && <span className="chip blue">Hero {p.heroUrutan}</span>}
                  </div>
                </div>
                {p.copyKartu && (
                  <p style={{
                    margin: "0 0 10px", display: "-webkit-box",
                    WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                  }}>{p.copyKartu}</p>
                )}
                {/* Chip per tier yang wrap rapi; paddingLeft 0 menimpa
                    indent .row-actions HP (53px untuk avatar row-item)
                    khusus baris harga ini, pola global tidak berubah. */}
                <div
                  className="row-actions"
                  style={{ marginBottom: 8, paddingLeft: 0 }}
                  aria-label={`Harga paket ${p.judul}`}
                >
                  {(() => {
                    const turunan = hargaDemoTurunan(layanan, p.paketLayanan);
                    if (turunan.keadaan === "kosong")
                      return (
                        <span className="chip grey" style={gayaChipHarga}>
                          Paket layanan belum ditetapkan
                        </span>
                      );
                    if (turunan.keadaan === "hilang")
                      return (
                        <span className="chip grey" style={gayaChipHarga}>
                          Layanan "{turunan.slug}" tidak ditemukan di Paketan Jasa
                        </span>
                      );
                    const { layanan: layananDemo } = turunan;
                    return (
                      <>
                        <span className="chip blue" style={gayaChipHarga}>
                          {layananDemo.judul || layananDemo.slug}
                        </span>
                        {layananDemo.tiers.length === 0 ? (
                          <span className="chip grey" style={gayaChipHarga}>
                            Tier belum diisi
                          </span>
                        ) : (
                          layananDemo.tiers.map((tier, i) => (
                            <span key={i} className="chip grey" style={gayaChipHarga}>
                              {tier.nama || `Tier ${i + 1}`} {formatHargaTier(tier)}
                            </span>
                          ))
                        )}
                      </>
                    );
                  })()}
                </div>
                <div className="row-actions">
                  <a className="btn ghost small" href={href} target="_blank" rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}>
                    Buka demo
                  </a>
                  {p.cover && (
                    <a
                      className="btn ghost small"
                      href={/^https?:\/\//.test(p.cover) ? p.cover : `https://demo.kasirsolo.com/${p.cover.replace(/^\//, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Cover
                    </a>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>

      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => { overlayTekanRef.current = e.target === e.currentTarget; }}
          onClick={(e) => {
            if (overlayTekanRef.current && e.target === e.currentTarget) tutupModal();
          }}
        >
          <div
            ref={sheetRef}
            className="sheet wide"
            role="dialog"
            aria-modal="true"
            aria-label={demoModal ? `Demo ${demoModal.judulTampil || demoModal.judul}` : "Tambah demo baru"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-head">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2>{demoModal ? demoModal.judulTampil || demoModal.judul : "Tambah demo baru"}</h2>
                <div className="sub">
                  {demoModal
                    ? [
                        labelStatus(demoModal.status),
                        demoModal.jenis === "klien-nyata" ? "Klien nyata" : "",
                        demoModal.slug,
                      ].filter(Boolean).join(" · ")
                    : "Demo yang sudah jadi maupun yang akan datang masuk daftar yang sama. Mulai sebagai draf; tayangkan sesudah cover dan copy-nya siap."}
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Tutup" disabled={busy} onClick={tutupModal}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M5 5l14 14M19 5L5 19" />
                </svg>
              </button>
            </div>
            <div className="sheet-body">
              {demoModal && (
                <div className="row-actions" style={{ marginBottom: 14 }}>
                  <button type="button" className="btn ghost small"
                    disabled={busy || idxModal <= 0}
                    aria-label={`Naikkan urutan ${demoModal.judul}`}
                    onClick={() => void geserUrutan(demoModal, -1)}>
                    ↑ Naik
                  </button>
                  <button type="button" className="btn ghost small"
                    disabled={busy || idxModal < 0 || idxModal >= list.length - 1}
                    aria-label={`Turunkan urutan ${demoModal.judul}`}
                    onClick={() => void geserUrutan(demoModal, 1)}>
                    ↓ Turun
                  </button>
                  {hrefDraft && (
                    <a className="btn ghost small" href={hrefDraft}
                      target="_blank" rel="noreferrer">
                      Buka demo
                    </a>
                  )}
                  {hrefCoverDraft && (
                    <a className="btn ghost small" href={hrefCoverDraft}
                      target="_blank" rel="noreferrer">
                      Cover
                    </a>
                  )}
                </div>
              )}
              <FormDemo
                draft={draft}
                setDraft={setDraft}
                busy={busy}
                prefix={demoModal ? `demo-ubah-${demoModal.id}` : "demo-baru"}
                layanan={layanan}
              />
            </div>
            <div className="sheet-foot">
              {demoModal && (konfirmasiHapus ? (
                <>
                  <span className="crud-delete-confirm">Hapus demo ini dari daftar?</span>
                  <button type="button" className="btn danger" disabled={busy}
                    aria-label={`Ya, hapus demo ${demoModal.judul}`}
                    onClick={() => void hapus(demoModal)}>
                    Ya, hapus
                  </button>
                  <button type="button" className="btn ghost" disabled={busy}
                    onClick={() => setKonfirmasiHapus(false)}>
                    Tidak
                  </button>
                </>
              ) : (
                <button type="button" className="btn ghost" disabled={busy}
                  aria-label={`Hapus demo ${demoModal.judul}`}
                  onClick={() => setKonfirmasiHapus(true)}>
                  Hapus
                </button>
              ))}
              <span className="spacer" />
              <button type="button" className="btn" disabled={busy}
                onClick={() => void (demoModal ? simpanUbah() : tambah())}>
                {demoModal ? "Simpan perubahan" : "Tambah demo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
