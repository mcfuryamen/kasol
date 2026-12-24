/* Paketan Jasa: koleksi site_content.paketanJasa — SUMBER TUNGGAL
   paket layanan, dibaca Company /layanan/paketan-jasa dan katalog
   Mitra. Ubah harga/isi di sini tayang tanpa deploy. */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { CustomSelect, CustomSwitch, CustomTextArea, CustomTextInput } from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, any>;
const s = (v: unknown): string => (v == null ? "" : typeof v === "string" ? v : String(v));
const arr = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null)) as T;
const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* Platform jual per paket: "" = belum dipilih (default), konsumen
   (Company/Mitra) menentukan tampilan tombol dari nilai ini. */
export type PlatformPaket = "" | "fastwork" | "freelancer" | "keduanya";
const PLATFORM_OPTIONS: { value: Exclude<PlatformPaket, "">; label: string }[] = [
  { value: "fastwork", label: "Fastwork saja" },
  { value: "freelancer", label: "Freelancer saja" },
  { value: "keduanya", label: "Fastwork + Freelancer" },
];
const platformOf = (v: unknown): PlatformPaket =>
  v === "fastwork" || v === "freelancer" || v === "keduanya" ? v : "";

/* Periode harga per paket: "" = belum dipilih (default), konsumen
   (Company/Mitra) menampilkan label periode dari nilai ini. */
export type PeriodePaket = "" | "sekali-bayar" | "per-bulan" | "per-tahun" | "per-proyek";
const PERIODE_OPTIONS: { value: Exclude<PeriodePaket, "">; label: string }[] = [
  { value: "sekali-bayar", label: "Sekali bayar" },
  { value: "per-bulan", label: "Per bulan" },
  { value: "per-tahun", label: "Per tahun" },
  { value: "per-proyek", label: "Per proyek" },
];
/* Alias lama di data live (bulan/tahun/proyek/sekali) dikenali dan
   ditampilkan sebagai pilihan kanonisnya; saat simpan ditulis nilai
   kanonis editor (per-bulan dst) hanya bila memang itu nilainya.
   Nilai lain yang tak dikenal tidak dibuang diam-diam: ditampilkan
   sebagai nilai lama dan dipertahankan apa adanya bila pengguna
   tidak mengubah pilihan. Berlaku sama untuk platform. */
const PERIODE_ALIAS: Record<string, PeriodePaket> = {
  bulan: "per-bulan", tahun: "per-tahun", proyek: "per-proyek", sekali: "sekali-bayar",
};
export const periodeOf = (v: unknown): PeriodePaket =>
  v === "sekali-bayar" || v === "per-bulan" || v === "per-tahun" || v === "per-proyek"
    ? v : PERIODE_ALIAS[s(v)] ?? "";
const periodeLabel = (v: unknown): string =>
  PERIODE_OPTIONS.find((o) => o.value === periodeOf(v))?.label ?? s(v);
const platformLabel = (v: unknown): string =>
  PLATFORM_OPTIONS.find((o) => o.value === platformOf(v))?.label ?? s(v);
/* Nilai simpan pilihan: kanonis bila dikenal/alias, nilai lama apa
   adanya bila tak dikenal, "" bila memang kosong/dikosongkan. */
export const periodeToSave = (v: string): string => periodeOf(v) || v;
export const platformToSave = (v: string): string => platformOf(v) || v;

export type TierDraft = { nama: string; harga: string; hargaKesepakatan: boolean; hari: string; revisi: string; isi: string; isiEn: string; cocok: string; cocokEn: string };
/* Tier tersimpan: digabung ke tier lama per indeks supaya field tier
   tak dikenal awet. Harga kesepakatan (Custom) = harga null +
   hargaKesepakatan:true; mati = harga angka dan flag absen.
   Hari/revisi kosong = null, bukan 0. */
export const tierToSave = (t: TierDraft, lama: Row): Row => {
  const out: Row = {
    ...clone(lama), nama: t.nama.trim(),
    harga: t.hargaKesepakatan ? null : Number(t.harga),
    hari: t.hari.trim() === "" ? null : Number(t.hari),
    revisi: t.revisi.trim() === "" ? null : Number(t.revisi),
    isi: t.isi.trim(), isiEn: t.isiEn.trim(), cocok: t.cocok.trim(), cocokEn: t.cocokEn.trim(),
  };
  if (t.hargaKesepakatan) out.hargaKesepakatan = true;
  else delete out.hargaKesepakatan;
  return out;
};
type PaketDraft = {
  originalSlug: string | null; slug: string; judul: string; judulEn: string;
  ringkas: string; ringkasEn: string; cocok: string; cocokEn: string;
  belumTermasuk: string; belumTermasukEn: string; urutan: string; tayang: boolean;
  linkFastwork: string; linkFreelancer: string; gambarUrl: string; platform: string; periode: string;
  tiers: TierDraft[];
};
const emptyTier = (): TierDraft => ({ nama: "", harga: "", hargaKesepakatan: false, hari: "", revisi: "", isi: "", isiEn: "", cocok: "", cocokEn: "" });
const emptyDraft = (): PaketDraft => ({
  originalSlug: null, slug: "", judul: "", judulEn: "", ringkas: "", ringkasEn: "",
  cocok: "", cocokEn: "", belumTermasuk: "", belumTermasukEn: "", urutan: "", tayang: true,
  linkFastwork: "", linkFreelancer: "", gambarUrl: "", platform: "", periode: "",
  tiers: [emptyTier(), emptyTier(), emptyTier()],
});

export function PaketanJasaCard({ rawValue }: { rawValue: unknown }) {
  const queryClient = useQueryClient();
  const root = (rawValue && typeof rawValue === "object" && !Array.isArray(rawValue) ? rawValue : {}) as Row;
  const items = arr(root.paket).slice().sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999));
  const draftOf = (item: Row): PaketDraft => ({
    originalSlug: s(item.slug) || null, slug: s(item.slug), judul: s(item.judul), judulEn: s(item.judulEn),
    ringkas: s(item.ringkas), ringkasEn: s(item.ringkasEn), cocok: s(item.cocok), cocokEn: s(item.cocokEn),
    belumTermasuk: s(item.belumTermasuk), belumTermasukEn: s(item.belumTermasukEn),
    urutan: item.urutan == null ? "" : s(item.urutan), tayang: item.tayang !== false,
    linkFastwork: s(item.linkFastwork), linkFreelancer: s(item.linkFreelancer),
    gambarUrl: s(item.gambarUrl ?? item.gambar ?? item.imageUrl ?? item.image_url),
    platform: s(item.platform), periode: s(item.periode),
    tiers: [0, 1, 2].map((i) => {
      const t = arr(item.tiers)[i] ?? {};
      return { nama: s(t.nama), harga: t.harga == null ? "" : s(t.harga), hargaKesepakatan: t.hargaKesepakatan === true, hari: t.hari == null ? "" : s(t.hari), revisi: t.revisi == null ? "" : s(t.revisi), isi: s(t.isi), isiEn: s(t.isiEn), cocok: s(t.cocok), cocokEn: s(t.cocokEn) };
    }),
  });
  const [draft, setDraft] = useState<PaketDraft>(() => (items.length ? draftOf(items[0]) : emptyDraft()));
  const [linkFreelancer, setLinkFreelancer] = useState(s(root.linkFreelancer));
  const [linkFastwork, setLinkFastwork] = useState(s(root.linkFastwork));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const patch = (next: Partial<PaketDraft>) => { setDraft((p) => ({ ...p, ...next })); setError(""); setConfirmDelete(false); };
  const patchTier = (i: number, next: Partial<TierDraft>) =>
    patch({ tiers: draft.tiers.map((t, j) => (j === i ? { ...t, ...next } : t)) });
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] }).catch(() => undefined); };
  const simpanKoleksi = async (paket: Row[]) => {
    await api.saveSiteContentValue("paketanJasa", {
      ...clone(root), paket,
      ketentuan: arr(root.ketentuan),
      linkFreelancer: linkFreelancer.trim(), linkFastwork: linkFastwork.trim(),
    });
    await refresh();
  };
  const save = async () => {
    if (!draft.judul.trim()) { setError("Judul paket wajib diisi."); return; }
    const tiers = draft.tiers
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => t.nama.trim() || t.harga.trim() || t.hargaKesepakatan);
    if (!tiers.length) { setError("Isi minimal satu tier paket."); return; }
    for (const { t, i } of tiers) {
      if (!t.nama.trim()) { setError(`Tier ${i + 1}: nama tier wajib diisi.`); return; }
      if (!t.hargaKesepakatan && !(Number(t.harga) > 0)) {
        setError(`Tier ${i + 1}: harga wajib lebih dari 0, atau nyalakan Harga kesepakatan (Custom).`); return;
      }
      for (const [label, v] of [["Hari pengerjaan", t.hari], ["Revisi", t.revisi]] as const) {
        if (v.trim() !== "" && (!Number.isFinite(Number(v)) || Number(v) < 0)) {
          setError(`Tier ${i + 1}: ${label.toLowerCase()} harus angka nol atau lebih, atau dikosongkan.`); return;
        }
      }
    }
    const gambarUrl = draft.gambarUrl.trim();
    if (gambarUrl && !/^https?:\/\/[^\s]+$/i.test(gambarUrl)) {
      setError("Gambar paket harus berupa URL http atau https yang lengkap, atau dikosongkan."); return;
    }
    const slug = draft.slug.trim() || slugify(draft.judul);
    if (items.some((it) => s(it.slug) === slug && slug !== draft.originalSlug)) {
      setError(`Slug "${slug}" sudah dipakai paket lain.`); return;
    }
    setBusy(true); setError("");
    try {
      const lama = draft.originalSlug ? items.find((it) => s(it.slug) === draft.originalSlug) ?? {} : {};
      const row: Row = {
        ...clone(lama), slug, judul: draft.judul.trim(), judulEn: draft.judulEn.trim(),
        ringkas: draft.ringkas.trim(), ringkasEn: draft.ringkasEn.trim(),
        cocok: draft.cocok.trim(), cocokEn: draft.cocokEn.trim(),
        belumTermasuk: draft.belumTermasuk.trim(), belumTermasukEn: draft.belumTermasukEn.trim(),
        urutan: draft.urutan.trim() === "" ? null : Number(draft.urutan), tayang: draft.tayang,
        linkFastwork: draft.linkFastwork.trim(), linkFreelancer: draft.linkFreelancer.trim(), gambarUrl,
        platform: platformToSave(draft.platform), periode: periodeToSave(draft.periode),
        tiers: [
          ...tiers.map(({ t, i }) => tierToSave(t, arr(lama.tiers)[i] ?? {})),
          // Tier lama di luar tiga slot editor dipertahankan apa adanya.
          ...arr(lama.tiers).slice(3).map((t) => clone(t)),
        ],
      };
      const next = draft.originalSlug
        ? items.map((it) => (s(it.slug) === draft.originalSlug ? row : it))
        : [...items, row];
      await simpanKoleksi(next);
      setDraft(draftOf(row));
      pushToast("success", `Paket "${draft.judul.trim()}" tersimpan — Company & Mitra ikut berubah.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Paket belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!draft.originalSlug) return;
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setBusy(true); setError("");
    try {
      await simpanKoleksi(items.filter((it) => s(it.slug) !== draft.originalSlug));
      setDraft(emptyDraft());
      pushToast("success", "Paket dihapus.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Paket belum bisa dihapus.");
    } finally { setBusy(false); setConfirmDelete(false); }
  };
  const field = (label: string, key: keyof PaketDraft, area = false) => (
    <div className="crud-field">
      <label className="crud-label" htmlFor={`paket-${key}`}>{label}</label>
      {area
        ? <CustomTextArea id={`paket-${key}`} className="form-input" value={s(draft[key])} disabled={busy}
            onChange={(e) => patch({ [key]: e.target.value } as Partial<PaketDraft>)} />
        : <CustomTextInput id={`paket-${key}`} className="form-input" value={s(draft[key])} disabled={busy}
            onChange={(e) => patch({ [key]: e.target.value } as Partial<PaketDraft>)} />}
    </div>
  );
  const tierField = (i: number, label: string, key: Exclude<keyof TierDraft, "hargaKesepakatan">, area = false) => (
    <div className="crud-field">
      <label className="crud-label" htmlFor={`paket-tier-${i}-${key}`}>{label}</label>
      {area
        ? <CustomTextArea id={`paket-tier-${i}-${key}`} className="form-input" value={draft.tiers[i][key]} disabled={busy}
            onChange={(e) => patchTier(i, { [key]: e.target.value })} />
        : <CustomTextInput id={`paket-tier-${i}-${key}`} className="form-input" value={draft.tiers[i][key]} disabled={busy}
            onChange={(e) => patchTier(i, { [key]: e.target.value })} />}
    </div>
  );
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Paketan Jasa ({items.length} paket)</h2>
          <div className="card-sub">Sumber tunggal paket layanan: tampil di Company /layanan/paketan-jasa dan katalog Mitra. Ubah di sini, dua-duanya ikut tanpa deploy.</div>
        </div>
        <div className="spacer">
          <button type="button" className="btn ghost small" disabled={busy}
            onClick={() => { setDraft(emptyDraft()); setError(""); }}>+ Paket baru</button>
        </div>
      </div>
      <div className="chip-row" style={{ flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {items.map((item) => (
          <button key={s(item.slug)} type="button"
            className={`chip ${draft.originalSlug === s(item.slug) ? "green" : "grey"}`}
            onClick={() => { setDraft(draftOf(item)); setError(""); }}>
            {s(item.judul) || s(item.slug)}{s(item.platform) ? ` · ${platformLabel(item.platform)}` : ""}{s(item.periode) ? ` · ${periodeLabel(item.periode)}` : ""}{arr(item.tiers).some((t) => t.hargaKesepakatan === true) ? " · Custom" : ""}{item.tayang === false ? " · draf" : ""}
          </button>
        ))}
        {items.length === 0 && <span className="card-sub">Belum ada paket — website memakai cadangan lokal.</span>}
      </div>
      {error && <p className="crud-hint" role="alert">{error}</p>}
      <div className="crud-form dense mesin-grid">
        <section className="mesin-box">
          <h3 className="mesin-section-title">Paket</h3>
          {field("Judul", "judul")}
          {field("Judul (EN)", "judulEn")}
          {field("Slug (kosong = dari judul)", "slug")}
          {field("Ringkas", "ringkas", true)}
          {field("Ringkas (EN)", "ringkasEn", true)}
          {field("Cocok untuk", "cocok", true)}
          {field("Cocok untuk (EN)", "cocokEn", true)}
          {field("Belum termasuk", "belumTermasuk", true)}
          {field("Belum termasuk (EN)", "belumTermasukEn", true)}
          {field("Urutan", "urutan")}
          {field("Gambar paket (URL, kosong = tanpa gambar)", "gambarUrl")}
          {/^https?:\/\/[^\s]+$/i.test(draft.gambarUrl.trim()) && (
            <div className="crud-field">
              <span className="crud-label">Pratinjau gambar</span>
              <img src={draft.gambarUrl.trim()} alt={draft.judul || "Gambar paket"}
                style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 10, display: "block" }} />
            </div>
          )}
          <div className="crud-field">
            <label className="crud-label" htmlFor="paket-platform">Platform jual paket ini</label>
            <CustomSelect id="paket-platform" ariaLabel="Platform jual paket ini" className="form-input"
              value={platformOf(draft.platform) || draft.platform} disabled={busy}
              placeholder="Belum dipilih (kosong)"
              options={[
                ...PLATFORM_OPTIONS,
                ...(draft.platform && !platformOf(draft.platform)
                  ? [{ value: draft.platform, label: `${draft.platform} (nilai lama)` }] : []),
              ]}
              onChange={(v) => patch({ platform: v })} />
            <span className="crud-hint">Kosong = belum ditentukan. Pilihan ini yang menentukan tombol Fastwork/Freelancer yang tampil untuk paket ini.</span>
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="paket-periode">Periode harga paket ini</label>
            <CustomSelect id="paket-periode" ariaLabel="Periode harga paket ini" className="form-input"
              value={periodeOf(draft.periode) || draft.periode} disabled={busy}
              placeholder="Belum dipilih (kosong)"
              options={[
                ...PERIODE_OPTIONS,
                ...(draft.periode && !periodeOf(draft.periode)
                  ? [{ value: draft.periode, label: `${draft.periode} (nilai lama)` }] : []),
              ]}
              onChange={(v) => patch({ periode: v })} />
            <span className="crud-hint">Kosong = belum ditentukan. Pilihan ini yang menentukan label periode di samping harga paket ini.</span>
          </div>
          {field("Link Fastwork paket ini (kosong = BYOB global)", "linkFastwork")}
          {field("Link Freelancer paket ini (kosong = profil)", "linkFreelancer")}
          <div className="crud-field">
            <span className="crud-label">Tayang</span>
            <button type="button" className={`chip ${draft.tayang ? "green" : "grey"}`} disabled={busy}
              aria-pressed={draft.tayang} onClick={() => patch({ tayang: !draft.tayang })}>
              {draft.tayang ? "Tayang" : "Draf (tidak tampil)"}
            </button>
          </div>
        </section>
        {draft.tiers.map((_, i) => (
          <section className="mesin-box" key={i}>
            <h3 className="mesin-section-title">Tier {i + 1}{i === 1 ? " (Populer)" : ""}</h3>
            {tierField(i, "Nama tier", "nama")}
            <div className="crud-field">
              <label className="crud-label" htmlFor={`paket-tier-${i}-harga`}>Harga (Rp)</label>
              <CustomTextInput id={`paket-tier-${i}-harga`} className="form-input"
                value={draft.tiers[i].hargaKesepakatan ? "" : draft.tiers[i].harga}
                placeholder={draft.tiers[i].hargaKesepakatan ? "Harga kesepakatan" : undefined}
                disabled={busy || draft.tiers[i].hargaKesepakatan}
                onChange={(e) => patchTier(i, { harga: e.target.value })} />
            </div>
            <div className="crud-field">
              <CustomSwitch label="Harga kesepakatan (Custom)"
                checked={draft.tiers[i].hargaKesepakatan} disabled={busy}
                onChange={(v) => patchTier(i, { hargaKesepakatan: v })} />
              <span className="crud-hint">Menyala = harga tidak ditampilkan sebagai angka, disepakati dengan klien. Harga tersimpan kosong.</span>
            </div>
            {tierField(i, "Hari pengerjaan", "hari")}
            {tierField(i, "Revisi (x)", "revisi")}
            {tierField(i, "Isi paket", "isi", true)}
            {tierField(i, "Isi paket (EN)", "isiEn", true)}
            {tierField(i, "Cocok buat (kosong = tidak tampil)", "cocok", true)}
            {tierField(i, "Cocok buat (EN)", "cocokEn", true)}
          </section>
        ))}
        <section className="mesin-box">
          <h3 className="mesin-section-title">Tautan platform</h3>
          <div className="crud-field">
            <label className="crud-label" htmlFor="paket-link-freelancer">Freelancer (profil, cadangan)</label>
            <CustomTextInput id="paket-link-freelancer" className="form-input" value={linkFreelancer} disabled={busy}
              onChange={(e) => setLinkFreelancer(e.target.value)} />
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="paket-link-fastwork">Fastwork (link BYOB global)</label>
            <CustomTextInput id="paket-link-fastwork" className="form-input" value={linkFastwork} disabled={busy}
              onChange={(e) => setLinkFastwork(e.target.value)} />
          </div>
        </section>
      </div>
      <div className="chip-row" style={{ gap: 8, marginTop: 12 }}>
        <button type="button" className="btn primary small" disabled={busy} onClick={() => void save()}>
          {busy ? "Menyimpan…" : "Simpan paket"}
        </button>
        {draft.originalSlug && (
          <button type="button" className="mini-btn danger" disabled={busy} onClick={() => void remove()}>
            {confirmDelete ? "Yakin hapus paket ini?" : "Hapus paket"}
          </button>
        )}
      </div>
    </section>
  );
}
