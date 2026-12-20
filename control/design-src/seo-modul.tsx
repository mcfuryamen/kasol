/* Menu khusus SEO Control (Amin 20 Des 2026 21:51, koreksi 21:52):
   Backlink, Link Rusak, Pencarian Kosong, Audit Meta/Alt.
   Mesin Artikel TETAP di Konten Web; tab Antrean Keyword di sini
   hanya menaut ke sana, tidak menduplikasi panelnya.
   modul ini mengurus tab lainnya. Satu sumber: backlink di
   settings.seo_backlink, catatan situs di view catatan_situs_ringkasan
   (SQL company-astro/docs/sql/catatan-situs.sql, belum tentu jalan —
   kosong ditampilkan jujur). */
import { useEffect, useState } from "react";
import { api } from "./api";
import { CustomTextInput } from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, unknown>;
const s = (v: unknown): string =>
  v === null || v === undefined ? "" : typeof v === "string" ? v : String(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asRow = (v: unknown): Row =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Row) : {};

export type SeoTab = "backlink" | "mesin" | "link-rusak" | "pencarian-kosong" | "audit";
export const SEO_TABS: { id: SeoTab; title: string }[] = [
  { id: "backlink", title: "Backlink" },
  { id: "mesin", title: "Antrean Keyword" },
  { id: "link-rusak", title: "Link Rusak" },
  { id: "pencarian-kosong", title: "Pencarian Kosong" },
  { id: "audit", title: "Audit Meta/Alt" },
];

function Kosong({ judul, teks }: { judul: string; teks: string }) {
  return (
    <div className="empty-state">
      <div className="empty-t">{judul}</div>
      <div className="empty-d">{teks}</div>
    </div>
  );
}

function Backlink() {
  const [items, setItems] = useState<Row[]>([]);
  const [url, setUrl] = useState("");
  const [anchor, setAnchor] = useState("");
  const [target, setTarget] = useState("/");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    void api.seoData().then((out) => {
      if (alive) setItems(arr(asRow(out.backlink).items).map(asRow));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const simpan = async (next: Row[]) => {
    setBusy(true);
    try {
      await api.saveSettingValue("seo_backlink", { items: next });
      setItems(next);
      pushToast("success", "Backlink tersimpan.");
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Backlink belum tersimpan.");
    } finally { setBusy(false); }
  };
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h3>Backlink</h3>
          <div className="card-sub">Tautan masuk dari situs lain ke kasirsolo.com, dicatat manual satu sumber di settings.seo_backlink.</div>
        </div>
      </div>
      {items.length === 0
        ? <Kosong judul="Belum ada backlink tercatat" teks="Tambah backlink pertama lewat form di bawah." />
        : (
          <div className="prod-list">
            {items.map((b, i) => (
              <div className="prod-row" key={i}>
                <div className="prod-row-main">
                  <b>{s(b.anchor) || s(b.url)}</b>
                  <span>{s(b.url)} → {s(b.target) || "/"} · {s(b.status) || "aktif"}</span>
                </div>
                <div className="prod-row-side">
                  <button type="button" className="btn ghost small" disabled={busy}
                    onClick={() => void simpan(items.filter((_, j) => j !== i))}>Hapus</button>
                </div>
              </div>
            ))}
          </div>
        )}
      <div className="crud-form dense" style={{ marginTop: 12 }}>
        <label>URL sumber backlink<CustomTextInput value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://contoh.com/artikel" /></label>
        <label>Anchor text<CustomTextInput value={anchor} onChange={(e) => setAnchor(e.target.value)} placeholder="mesin kasir solo" /></label>
        <label>Halaman tujuan<CustomTextInput value={target} onChange={(e) => setTarget(e.target.value)} placeholder="/" /></label>
        <button type="button" className="btn primary" disabled={busy || !url.trim()}
          onClick={() => { void simpan([...items, { url: url.trim(), anchor: anchor.trim(), target: target.trim() || "/", status: "aktif" }]); setUrl(""); setAnchor(""); }}>
          Tambah backlink
        </button>
      </div>
    </section>
  );
}

function Catatan({ jenis, judul, sub }: { jenis: string; judul: string; sub: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    let alive = true;
    void api.seoData().then((out) => {
      if (alive) setRows(arr(out.catatan).map(asRow).filter((r) => s(r.jenis) === jenis));
    }).catch(() => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, [jenis]);
  return (
    <section className="card">
      <div className="card-head"><div><h3>{judul}</h3><div className="card-sub">{sub}</div></div></div>
      {rows === null
        ? <p className="muted">Memuat…</p>
        : rows.length === 0
          ? <Kosong judul="Belum ada catatan" teks="Catatan tampil sesudah SQL catatan situs dijalankan atas ijin Amin dan ada kejadian tercatat." />
          : (
            <div className="prod-list">
              {rows.map((r, i) => (
                <div className="prod-row" key={i}>
                  <div className="prod-row-main">
                    <b>{s(r.nilai)}</b>
                    <span>{s(r.path) ? `dari ${s(r.path)} · ` : ""}terakhir {s(r.terakhir).slice(0, 16).replace("T", " ")}</span>
                  </div>
                  <div className="prod-row-side"><span className="prod-chip">{s(r.jumlah)}×</span></div>
                </div>
              ))}
            </div>
          )}
    </section>
  );
}

function AuditMetaAlt() {
  const [busy, setBusy] = useState(false);
  const [hasil, setHasil] = useState("");
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h3>Audit Meta/Alt</h3>
          <div className="card-sub">Judul/meta dobel + alt gambar halaman kunci. Audit terakhir 20 Des 2026: judul/meta unik, alt lengkap, 80 URL sitemap 0 rusak (company-astro/docs/audit-cwv-a11y-seo-backup-20261220.md).</div>
        </div>
      </div>
      <button type="button" className="btn primary" disabled={busy} onClick={() => {
        setBusy(true);
        void api.mesinArtikel({ action: "audit-seo", limit: 5 })
          .then((out) => setHasil(JSON.stringify(out).slice(0, 600)))
          .catch((e: unknown) => setHasil(e instanceof Error ? e.message : "Audit belum jalan."))
          .finally(() => setBusy(false));
      }}>
        Jalankan audit SEO artikel
      </button>
      {hasil && <p className="muted" style={{ marginTop: 10, overflowWrap: "anywhere" }}>{hasil}</p>}
    </section>
  );
}

export function SeoPanel({ tab, onMesin }: { tab: SeoTab; onMesin: () => void }) {
  if (tab === "mesin") return (
    <section className="card">
      <div className="card-head"><div>
        <h3>Antrean Keyword</h3>
        <div className="card-sub">Antrean keyword dikelola di Mesin Artikel (Konten Web) supaya tidak dobel. Satu sumber: settings.mesin_artikel.keywords.</div>
      </div></div>
      <button type="button" className="btn primary" onClick={onMesin}>
        Buka Konten Web → Mesin Artikel
      </button>
    </section>
  );
  if (tab === "backlink") return <Backlink />;
  if (tab === "link-rusak") return <Catatan jenis="link-rusak" judul="Link Rusak" sub="URL 404 yang kena pengunjung, tanpa IP/data pribadi." />;
  if (tab === "pencarian-kosong") return <Catatan jenis="pencarian-kosong" judul="Pencarian Kosong" sub="Kata kunci pencarian tanpa hasil — bahan artikel berikutnya." />;
  return <AuditMetaAlt />;
}
