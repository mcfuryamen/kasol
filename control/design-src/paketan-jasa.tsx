/* Paketan Jasa: koleksi site_content.paketanJasa — SUMBER TUNGGAL
   paket layanan, dibaca Company /layanan/paketan-jasa dan katalog
   Mitra. Ubah harga/isi di sini tayang tanpa deploy. */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { CustomTextArea, CustomTextInput } from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, any>;
const s = (v: unknown): string => (v == null ? "" : typeof v === "string" ? v : String(v));
const arr = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null)) as T;
const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type TierDraft = { nama: string; harga: string; hari: string; revisi: string; isi: string; isiEn: string; cocok: string; cocokEn: string };
type PaketDraft = {
  originalSlug: string | null; slug: string; judul: string; judulEn: string;
  ringkas: string; ringkasEn: string; cocok: string; cocokEn: string;
  belumTermasuk: string; belumTermasukEn: string; urutan: string; tayang: boolean;
  linkFastwork: string; linkFreelancer: string; gambarUrl: string;
  tiers: TierDraft[];
};
const emptyTier = (): TierDraft => ({ nama: "", harga: "", hari: "", revisi: "", isi: "", isiEn: "", cocok: "", cocokEn: "" });
const emptyDraft = (): PaketDraft => ({
  originalSlug: null, slug: "", judul: "", judulEn: "", ringkas: "", ringkasEn: "",
  cocok: "", cocokEn: "", belumTermasuk: "", belumTermasukEn: "", urutan: "", tayang: true,
  linkFastwork: "", linkFreelancer: "", gambarUrl: "",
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
    tiers: [0, 1, 2].map((i) => {
      const t = arr(item.tiers)[i] ?? {};
      return { nama: s(t.nama), harga: s(t.harga), hari: s(t.hari), revisi: s(t.revisi), isi: s(t.isi), isiEn: s(t.isiEn), cocok: s(t.cocok), cocokEn: s(t.cocokEn) };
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
    const tiers = draft.tiers.filter((t) => t.nama.trim() || t.harga.trim());
    if (!tiers.length || tiers.some((t) => !t.nama.trim() || !(Number(t.harga) > 0))) {
      setError("Setiap tier yang diisi wajib punya nama dan harga lebih dari 0."); return;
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
        tiers: tiers.map((t) => ({
          nama: t.nama.trim(), harga: Number(t.harga), hari: Number(t.hari) || 0,
          revisi: Number(t.revisi) || 0, isi: t.isi.trim(), isiEn: t.isiEn.trim(), cocok: t.cocok.trim(), cocokEn: t.cocokEn.trim(),
        })),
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
  const tierField = (i: number, label: string, key: keyof TierDraft, area = false) => (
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
            {s(item.judul) || s(item.slug)}{item.tayang === false ? " · draf" : ""}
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
            {tierField(i, "Harga (Rp)", "harga")}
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
