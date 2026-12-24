/* Kalkulator Layanan: site_content.kalkulatorLayanan — addons
   tambahan berbayar yang dipilih pengunjung Company saat menghitung
   estimasi layanan. Kontrak disepakati dengan sesi Company:
   { judul, judulEn, deskripsi, deskripsiEn, addons: [{ slug, judul,
   judulEn, deskripsi, deskripsiEn, harga, hargaKesepakatan?, periode,
   urutan, tayang, paketSlug }] }. paketSlug kosong = berlaku semua
   paket. Harga kesepakatan = harga null + hargaKesepakatan:true. */
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { CustomSelect, CustomSwitch, CustomTextArea, CustomTextInput } from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, any>;
const s = (v: unknown): string => (v == null ? "" : typeof v === "string" ? v : String(v));
const arr = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null)) as T;
const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const PERIODE_OPTIONS = [
  { value: "sekali-bayar", label: "Sekali bayar" },
  { value: "per-bulan", label: "Per bulan" },
  { value: "per-tahun", label: "Per tahun" },
  { value: "per-proyek", label: "Per proyek" },
];
const PERIODE_ALIAS: Record<string, string> = {
  bulan: "per-bulan", tahun: "per-tahun", proyek: "per-proyek", sekali: "sekali-bayar",
};
export const periodeAddonOf = (v: unknown): string => {
  const raw = s(v);
  return PERIODE_OPTIONS.some((o) => o.value === raw) ? raw : PERIODE_ALIAS[raw] ?? "";
};
export const periodeAddonToSave = (v: string): string => periodeAddonOf(v) || v;

export type AddonDraft = {
  originalSlug: string | null; originalPaketSlug: string; slug: string; judul: string; judulEn: string;
  deskripsi: string; deskripsiEn: string; harga: string; hargaKesepakatan: boolean;
  periode: string; urutan: string; tayang: boolean; paketSlug: string;
};
const emptyDraft = (): AddonDraft => ({
  originalSlug: null, originalPaketSlug: "", slug: "", judul: "", judulEn: "", deskripsi: "", deskripsiEn: "",
  harga: "", hargaKesepakatan: false, periode: "", urutan: "", tayang: true, paketSlug: "",
});
export const addonToSave = (d: AddonDraft, lama: Row): Row => {
  const out: Row = {
    ...clone(lama),
    // Slug selalu disanitasi [a-z0-9-] sebelum simpan:
    // teks bebas tidak boleh merusak wizard Company.
    slug: slugify(d.slug.trim() || d.judul), judul: d.judul.trim(), judulEn: d.judulEn.trim(),
    deskripsi: d.deskripsi.trim(), deskripsiEn: d.deskripsiEn.trim(),
    harga: d.hargaKesepakatan ? null : Number(d.harga),
    periode: periodeAddonToSave(d.periode),
    urutan: d.urutan.trim() === "" ? null : Number(d.urutan),
    tayang: d.tayang, paketSlug: slugify(d.paketSlug.trim()),
  };
  if (d.hargaKesepakatan) out.hargaKesepakatan = true;
  else delete out.hargaKesepakatan;
  return out;
};

export function KalkulatorLayananCard({ rawValue, paketSlugs = [] }: { rawValue: unknown; paketSlugs?: string[] }) {
  const queryClient = useQueryClient();
  const root = (rawValue && typeof rawValue === "object" && !Array.isArray(rawValue) ? rawValue : {}) as Row;
  const items = arr(root.addons).slice().sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999));
  const draftOf = (item: Row): AddonDraft => ({
    originalSlug: s(item.slug) || null, originalPaketSlug: s(item.paketSlug), slug: s(item.slug), judul: s(item.judul), judulEn: s(item.judulEn),
    deskripsi: s(item.deskripsi), deskripsiEn: s(item.deskripsiEn),
    harga: item.harga == null ? "" : s(item.harga), hargaKesepakatan: item.hargaKesepakatan === true,
    periode: s(item.periode), urutan: item.urutan == null ? "" : s(item.urutan),
    tayang: item.tayang !== false, paketSlug: s(item.paketSlug),
  });
  const [draft, setDraft] = useState<AddonDraft>(() => (items.length ? draftOf(items[0]) : emptyDraft()));
  const [judul, setJudul] = useState(s(root.judul));
  const [judulEn, setJudulEn] = useState(s(root.judulEn));
  const [deskripsi, setDeskripsi] = useState(s(root.deskripsi));
  const [deskripsiEn, setDeskripsiEn] = useState(s(root.deskripsiEn));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Sinkron prop segar (P1 QA 25 Des 2026): bootstrap yang
  // di-refresh / sesi lain mengubah koleksi tidak boleh
  // ditimpa state basi. Belum ada editan -> editor ikut
  // data server terbaru; ada editan belum tersimpan ->
  // simpan diblokir sampai pengelola memilih memuat data
  // server (buang editan) — tidak ada timpa diam-diam.
  const [peringatanSegar, setPeringatanSegar] = useState("");
  const kotorRef = useRef({ draft: false, root: false });
  const tandaiKotor = (bagian: "draft" | "root" = "draft") => { kotorRef.current[bagian] = true; };
  const tandaiBersih = () => { kotorRef.current = { draft: false, root: false }; setPeringatanSegar(""); };
  const sidikProp = JSON.stringify(rawValue ?? null);
  const sidikTerakhirRef = useRef(sidikProp);
  const muatDariProp = () => {
    setJudul(s(root.judul)); setJudulEn(s(root.judulEn));
    setDeskripsi(s(root.deskripsi)); setDeskripsiEn(s(root.deskripsiEn));
    const terpilih = draft.originalSlug
      ? items.find((it) => s(it.slug) === draft.originalSlug
          && s(it.paketSlug) === draft.originalPaketSlug)
      : undefined;
    setDraft(terpilih ? draftOf(terpilih) : items.length ? draftOf(items[0]) : emptyDraft());
    tandaiBersih(); setError(""); setConfirmDelete(false);
  };
  useEffect(() => {
    if (sidikProp === sidikTerakhirRef.current) return;
    sidikTerakhirRef.current = sidikProp;
    if (kotorRef.current.draft || kotorRef.current.root) {
      setPeringatanSegar("Data addons di server berubah (muat ulang / sesi lain) sementara editanmu belum tersimpan. Simpan diblokir supaya data terbaru tidak tertimpa — muat data server terbaru dulu, lalu ulangi editanmu.");
      return;
    }
    muatDariProp();
    // muatDariProp membaca root/items/draft render ini.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sidikProp]);
  const patch = (next: Partial<AddonDraft>) => { tandaiKotor(); setDraft((p) => ({ ...p, ...next })); setError(""); setConfirmDelete(false); };
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] }).catch(() => undefined); };
  const simpanKoleksi = async (addons: Row[]) => {
    await api.saveSiteContentValue("kalkulatorLayanan", {
      ...clone(root), judul: judul.trim(), judulEn: judulEn.trim(),
      deskripsi: deskripsi.trim(), deskripsiEn: deskripsiEn.trim(), addons,
    });
    // Bersih SEBELUM refresh: prop segar hasil simpan
    // sendiri bukan perubahan luar yang harus diblokir.
    tandaiBersih();
    await refresh();
  };
  const save = async () => {
    if (peringatanSegar) { setError(peringatanSegar); return; }
    if (!draft.judul.trim()) { setError("Judul addon wajib diisi."); return; }
    if (!draft.hargaKesepakatan && !/^\d+$/.test(draft.harga.trim())) {
      setError("Harga addon wajib angka rupiah polos tanpa titik/koma/huruf (mis. 1500000), atau nyalakan Harga kesepakatan (Custom)."); return;
    }
    if (!draft.hargaKesepakatan && !(Number(draft.harga) > 0)) {
      setError("Harga addon wajib lebih dari 0, atau nyalakan Harga kesepakatan (Custom)."); return;
    }
    if (draft.urutan.trim() !== "" && !/^\d+$/.test(draft.urutan.trim())) {
      setError("Urutan harus bilangan bulat 0 atau lebih, atau dikosongkan."); return;
    }
    const slug = slugify(draft.slug.trim() || draft.judul);
    if (!slug) { setError("Slug addon tidak bisa dibuat dari judul itu — isi slug manual."); return; }
    // Slug unik GLOBAL: addon "Semua layanan" dan addon
    // spesifik layanan slug sama akan dobel di wizard
    // layanan itu, jadi dilarang apa pun paketSlug-nya.
    const bentrok = items.find((it) => slugify(s(it.slug)) === slug
      && !(s(it.slug) === draft.originalSlug && s(it.paketSlug) === draft.originalPaketSlug));
    if (bentrok) {
      setError(`Slug "${slug}" sudah dipakai addon "${s(bentrok.judul) || slug}" (${s(bentrok.paketSlug) || "Semua layanan"}). Slug harus unik untuk semua addon, termasuk yang berlaku semua layanan.`); return;
    }
    setBusy(true); setError("");
    try {
      const samaAsal = (it: Row) => s(it.slug) === draft.originalSlug
        && s(it.paketSlug) === draft.originalPaketSlug;
      const lama = draft.originalSlug ? items.find(samaAsal) ?? {} : {};
      const row = addonToSave({ ...draft, slug }, lama);
      const next = draft.originalSlug
        ? items.map((it) => (samaAsal(it) ? row : it))
        : [...items, row];
      await simpanKoleksi(next);
      setDraft(draftOf(row));
      pushToast("success", `Addon "${draft.judul.trim()}" tersimpan — kalkulator Company ikut berubah.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Addon belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  const remove = async () => {
    if (peringatanSegar) { setError(peringatanSegar); return; }
    if (!draft.originalSlug) return;
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setBusy(true); setError("");
    try {
      await simpanKoleksi(items.filter((it) => !(s(it.slug) === draft.originalSlug
        && s(it.paketSlug) === draft.originalPaketSlug)));
      setDraft(emptyDraft());
      pushToast("success", "Addon dihapus.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Addon belum bisa dihapus.");
    } finally { setBusy(false); setConfirmDelete(false); }
  };
  const field = (label: string, key: keyof AddonDraft, area = false) => (
    <div className="crud-field">
      <label className="crud-label" htmlFor={`addon-${key}`}>{label}</label>
      {area
        ? <CustomTextArea id={`addon-${key}`} className="form-input" value={s(draft[key])} disabled={busy}
            onChange={(e) => patch({ [key]: e.target.value } as Partial<AddonDraft>)} />
        : <CustomTextInput id={`addon-${key}`} className="form-input" value={s(draft[key])} disabled={busy}
            onChange={(e) => patch({ [key]: e.target.value } as Partial<AddonDraft>)} />}
    </div>
  );
  const rootField = (label: string, id: string, value: string, set: (v: string) => void, area = false) => (
    <div className="crud-field">
      <label className="crud-label" htmlFor={id}>{label}</label>
      {area
        ? <CustomTextArea id={id} className="form-input" value={value} disabled={busy} onChange={(e) => { tandaiKotor("root"); set(e.target.value); }} />
        : <CustomTextInput id={id} className="form-input" value={value} disabled={busy} onChange={(e) => { tandaiKotor("root"); set(e.target.value); }} />}
    </div>
  );
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Addons Kalkulator Layanan ({items.length} addon)</h2>
          <div className="card-sub">Tambahan berbayar di kalkulator estimasi Company. Ubah di sini, kalkulator ikut tanpa deploy. Harga kosong bukan gratis — pakai Harga kesepakatan bila memang disepakati.</div>
        </div>
        <div className="spacer">
          <button type="button" className="btn ghost small" disabled={busy}
            onClick={() => { kotorRef.current.draft = false; setDraft(emptyDraft()); setError(""); setConfirmDelete(false); }}>+ Addon baru</button>
        </div>
      </div>
      <div className="chip-row" style={{ flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {items.map((item) => (
          <button key={`${s(item.paketSlug)}::${s(item.slug)}`} type="button"
            className={`chip ${draft.originalSlug === s(item.slug) && draft.originalPaketSlug === s(item.paketSlug) ? "green" : "grey"}`}
            onClick={() => { kotorRef.current.draft = false; setDraft(draftOf(item)); setError(""); setConfirmDelete(false); }}>
            {s(item.judul) || s(item.slug)}
            {item.hargaKesepakatan === true ? " · Custom" : item.harga != null ? ` · Rp${Number(item.harga).toLocaleString("id-ID")}` : ""}
            {s(item.paketSlug) ? ` · ${s(item.paketSlug)}` : ""}{item.tayang === false ? " · draf" : ""}
          </button>
        ))}
        {items.length === 0 && <span className="card-sub">Belum ada addon — kalkulator tampil tanpa tambahan.</span>}
      </div>
      {error && <p className="crud-hint" role="alert">{error}</p>}
      {peringatanSegar && (
        <p className="crud-hint" role="alert">{peringatanSegar}{" "}
          <button type="button" className="btn ghost small" disabled={busy}
            onClick={() => muatDariProp()}>Muat data server terbaru (buang editan belum tersimpan)</button>
        </p>
      )}
      <div className="crud-form dense mesin-grid">
        <section className="mesin-box">
          <h3 className="mesin-section-title">Kalkulator</h3>
          {rootField("Judul kalkulator", "kalkulator-judul", judul, setJudul)}
          {rootField("Judul kalkulator (EN)", "kalkulator-judul-en", judulEn, setJudulEn)}
          {rootField("Deskripsi kalkulator", "kalkulator-deskripsi", deskripsi, setDeskripsi, true)}
          {rootField("Deskripsi kalkulator (EN)", "kalkulator-deskripsi-en", deskripsiEn, setDeskripsiEn, true)}
          <span className="crud-hint">Judul/deskripsi koleksi ikut tersimpan saat addon disimpan; judul wizard Company saat ini tetap bawaan situs, jadi teks ini belum tampil ke pengunjung.</span>
        </section>
        <section className="mesin-box">
          <h3 className="mesin-section-title">Addon</h3>
          {field("Judul addon", "judul")}
          {field("Judul addon (EN)", "judulEn")}
          {field("Slug (kosong = dari judul)", "slug")}
          <span className="crud-hint">Slug dibersihkan otomatis jadi huruf kecil, angka, dan tanda hubung; slug harus unik untuk semua addon.</span>
          {field("Deskripsi", "deskripsi", true)}
          {field("Deskripsi (EN)", "deskripsiEn", true)}
          <div className="crud-field">
            <label className="crud-label" htmlFor="addon-harga">Harga (Rp)</label>
            <CustomTextInput id="addon-harga" className="form-input"
              value={draft.hargaKesepakatan ? "" : draft.harga}
              placeholder={draft.hargaKesepakatan ? "Harga kesepakatan" : undefined}
              disabled={busy || draft.hargaKesepakatan}
              onChange={(e) => patch({ harga: e.target.value })} />
          </div>
          <div className="crud-field">
            <CustomSwitch label="Harga kesepakatan (Custom)" checked={draft.hargaKesepakatan} disabled={busy}
              onChange={(v) => patch({ hargaKesepakatan: v })} />
            <span className="crud-hint">Menyala = harga tidak dihitung angka di kalkulator, disepakati dengan klien.</span>
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="addon-periode">Periode harga addon</label>
            <CustomSelect id="addon-periode" ariaLabel="Periode harga addon" className="form-input"
              value={periodeAddonOf(draft.periode) || draft.periode} disabled={busy}
              placeholder="Belum dipilih (kosong)"
              options={[
                ...PERIODE_OPTIONS,
                ...(draft.periode && !periodeAddonOf(draft.periode)
                  ? [{ value: draft.periode, label: `${draft.periode} (nilai lama)` }] : []),
              ]}
              onChange={(v) => patch({ periode: v })} />
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="addon-paket">Berlaku untuk paket</label>
            <CustomSelect id="addon-paket" ariaLabel="Berlaku untuk paket" className="form-input"
              value={draft.paketSlug} disabled={busy}
              placeholder="Semua paket"
              options={[
                ...paketSlugs.map((slug) => ({ value: slug, label: slug })),
                ...(draft.paketSlug && !paketSlugs.includes(draft.paketSlug)
                  ? [{ value: draft.paketSlug, label: `${draft.paketSlug} (nilai lama)` }] : []),
              ]}
              onChange={(v) => patch({ paketSlug: v })} />
            <span className="crud-hint">Kosong = addon bisa dipilih untuk paket apa pun.</span>
          </div>
          {field("Urutan", "urutan")}
          <div className="crud-field">
            <span className="crud-label">Tayang</span>
            <button type="button" className={`chip ${draft.tayang ? "green" : "grey"}`} disabled={busy}
              aria-pressed={draft.tayang} onClick={() => patch({ tayang: !draft.tayang })}>
              {draft.tayang ? "Tayang" : "Draf (tidak tampil)"}
            </button>
          </div>
        </section>
      </div>
      <div className="chip-row" style={{ gap: 8, marginTop: 12 }}>
        <button type="button" className="btn primary small" disabled={busy} onClick={() => void save()}>
          {busy ? "Menyimpan…" : "Simpan addon"}
        </button>
        {draft.originalSlug && (
          <button type="button" className="mini-btn danger" disabled={busy} onClick={() => void remove()}>
            {confirmDelete ? "Yakin hapus addon ini?" : "Hapus addon"}
          </button>
        )}
      </div>
    </section>
  );
}
