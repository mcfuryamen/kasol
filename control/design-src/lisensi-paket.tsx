/* Paket lisensi per produk (keputusan Amin 19 Des 2026: dua
   paket — tahunan + seumur hidup, dan seterusnya banyak paket).
   Satu template data-driven untuk semua aplikasi: baris
   license_packages (label, harga, durasi bulan 0 = seumur
   hidup, aktif, urutan) yang dibaca modul Beli Lisensi Mitra.
   Harga tidak pernah dikarang di kode: paket baru mulai dari
   harga kosong dan nonaktif sampai pemilik mengisi + mengaktifkan.
   Tabel belum dibuat -> pesan jujur, bukan daftar kosong palsu. */
import { useState } from "react";
import { api } from "./api";
import { CustomNumberInput, CustomSwitch, CustomTextInput } from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, unknown>;
const s = (v: unknown): string => (v == null ? "" : String(v));
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const rp = (v: unknown): string =>
  v == null || s(v) === "" ? "Harga belum diisi" : `Rp${Math.round(num(v)).toLocaleString("id-ID")}`;
const durationLabel = (months: unknown): string =>
  num(months) === 0 ? "Seumur hidup" : num(months) === 12 ? "1 tahun" : `${num(months)} bulan`;

type Draft = {
  id: string;
  label: string;
  price: string;
  months: string;
  active: boolean;
  sort: string;
};

const draftOf = (row: Row): Draft => ({
  id: s(row.id),
  label: s(row.label),
  price: row.price_amount == null ? "" : s(row.price_amount),
  months: s(row.license_months ?? ""),
  active: row.active === true,
  sort: s(row.sort_order ?? ""),
});

export function LisensiPaketCard({ product, packages, tableError, onRefresh }: {
  product: Row;
  packages: Row[];
  tableError: string | null;
  onRefresh: () => Promise<void>;
}) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");

  const sorted = [...packages].sort((a, b) =>
    num(a.sort_order) - num(b.sort_order) || num(a.license_months) - num(b.license_months));
  const activeCount = sorted.filter((p) => p.active === true && num(p.price_amount) > 0).length;

  const draftFor = (row: Row): Draft => drafts[s(row.id)] ?? draftOf(row);
  const setDraft = (row: Row, patch: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [s(row.id)]: { ...(prev[s(row.id)] ?? draftOf(row)), ...patch } }));

  const validate = (draft: Draft): Row => {
    const label = draft.label.trim();
    if (!label) throw new Error("Label paket wajib diisi, mis. Tahunan atau Seumur Hidup.");
    if (!/^\d+$/.test(draft.months.trim())) {
      throw new Error("Durasi paket isi jumlah bulan (12 = tahunan, 0 = seumur hidup).");
    }
    const priceRaw = draft.price.trim();
    const price = priceRaw === "" ? null : Number(priceRaw);
    if (price !== null && (!Number.isFinite(price) || price <= 0)) {
      throw new Error("Harga paket harus angka rupiah di atas 0, atau kosongkan selama paket nonaktif.");
    }
    if (draft.active && price === null) {
      throw new Error("Paket aktif wajib punya harga. Isi harga dulu, atau matikan saklar Aktif dijual.");
    }
    return {
      product_id: s(product.id),
      app_type: s(product.app_type),
      label,
      price_amount: price === null ? null : Math.round(price),
      license_months: Number(draft.months),
      active: draft.active,
      sort_order: /^\d+$/.test(draft.sort.trim()) ? Number(draft.sort) : sorted.length + 1,
    };
  };

  const save = async (row: Row) => {
    const draft = draftFor(row);
    setBusy(draft.id || "baru");
    try {
      const data = validate(draft);
      await api.saveCrudRecord({
        entity: "licensePackage",
        externalId: draft.id || crypto.randomUUID(),
        origin: "control",
        data,
      });
      pushToast("success", `Paket ${s(data.label)} tersimpan.`);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[draft.id];
        return next;
      });
      await onRefresh();
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Paket lisensi belum bisa disimpan.");
    } finally { setBusy(""); }
  };

  const addPreset = async (label: string, months: number) => {
    setBusy(`preset-${months}`);
    try {
      await api.saveCrudRecord({
        entity: "licensePackage",
        externalId: crypto.randomUUID(),
        origin: "control",
        data: {
          product_id: s(product.id),
          app_type: s(product.app_type),
          label,
          price_amount: null,
          license_months: months,
          active: false,
          sort_order: sorted.length + 1,
        },
      });
      pushToast("success", `Paket ${label} ditambahkan, nonaktif. Isi harganya lalu aktifkan.`);
      await onRefresh();
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Paket lisensi belum bisa ditambahkan.");
    } finally { setBusy(""); }
  };

  const remove = async (row: Row) => {
    setBusy(s(row.id));
    try {
      await api.deleteCrudRecord({
        entity: "licensePackage", externalId: s(row.id), origin: "control",
      });
      pushToast("success", `Paket ${s(row.label)} dihapus.`);
      setConfirmDelete("");
      await onRefresh();
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Paket lisensi belum bisa dihapus.");
    } finally { setBusy(""); }
  };

  return (
    <section className="card pa-card lp-card">
      <div className="card-head">
        <div>
          <h2>Paket lisensi</h2>
          <div className="card-sub">
            Pilihan yang dijual di modul Beli Lisensi Mitra, dibaca dari data paket ini.
            Paket aktif tanpa harga tidak dijual.
          </div>
        </div>
        <span className={`chip ${activeCount > 0 ? "green" : "grey"}`}>
          {activeCount} paket dijual
        </span>
      </div>

      {tableError ? (
        <div className="card-sub" role="alert">
          Tabel paket lisensi belum dibuat di Supabase, jadi paket belum bisa diatur dari sini.
          Jalankan skema paket lisensi atas perintah pemilik, lalu muat ulang.
        </div>
      ) : (
        <>
          {sorted.length === 0 && (
            <div className="card-sub">
              Belum ada paket lisensi untuk produk ini, jadi belum dijual lewat Beli Lisensi Mitra.
              Tambahkan paket tahunan dan seumur hidup, isi harganya, lalu aktifkan.
            </div>
          )}
          <div className="lp-list">
            {sorted.map((row) => {
              const draft = draftFor(row);
              const isBusy = busy === draft.id;
              return (
                <div key={s(row.id)} className="lp-row">
                  <div className="lp-row-head">
                    <b>{draft.label.trim() || "Paket tanpa label"}</b>
                    <span className="lp-row-meta">
                      {durationLabel(draft.months)} · {rp(draft.price === "" ? null : draft.price)}
                    </span>
                    <span className={`chip ${draft.active ? "green" : "grey"}`}>
                      {draft.active ? "Aktif dijual" : "Nonaktif"}
                    </span>
                  </div>
                  <div className="lp-grid">
                    <label className="field">
                      <span>Label paket</span>
                      <CustomTextInput
                        value={draft.label}
                        placeholder="mis. Tahunan"
                        aria-label="Label paket"
                        onChange={(e) => setDraft(row, { label: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>Harga (Rp)</span>
                      <CustomNumberInput
                        ariaLabel="Harga paket"
                        value={draft.price}
                        placeholder="Kosong = belum dijual"
                        onChange={(value) => setDraft(row, { price: value })}
                      />
                    </label>
                    <label className="field">
                      <span>Durasi (bulan)</span>
                      <CustomNumberInput
                        ariaLabel="Durasi paket dalam bulan"
                        value={draft.months}
                        placeholder="12 tahunan, 0 seumur hidup"
                        onChange={(value) => setDraft(row, { months: value })}
                      />
                    </label>
                    <label className="field">
                      <span>Urutan tampil</span>
                      <CustomNumberInput
                        ariaLabel="Urutan tampil paket"
                        value={draft.sort}
                        placeholder="1"
                        onChange={(value) => setDraft(row, { sort: value })}
                      />
                    </label>
                  </div>
                  <div className="lp-row-foot">
                    <CustomSwitch
                      label="Aktif dijual"
                      checked={draft.active}
                      onChange={(checked) => setDraft(row, { active: checked })}
                    />
                    <span className="lp-actions">
                      {confirmDelete === draft.id ? (
                        <>
                          <button type="button" className="btn danger small" disabled={isBusy}
                            onClick={() => void remove(row)}>
                            Ya, hapus paket
                          </button>
                          <button type="button" className="btn ghost small" disabled={isBusy}
                            onClick={() => setConfirmDelete("")}>
                            Batal
                          </button>
                        </>
                      ) : (
                        <button type="button" className="btn ghost small" disabled={isBusy}
                          onClick={() => setConfirmDelete(draft.id)}>
                          Hapus
                        </button>
                      )}
                      <button type="button" className="btn primary small" disabled={isBusy}
                        onClick={() => void save(row)}>
                        {isBusy ? "Menyimpan…" : "Simpan paket"}
                      </button>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="lp-add">
            <button type="button" className="btn ghost small" disabled={busy !== ""}
              onClick={() => void addPreset("Tahunan", 12)}>
              + Paket tahunan
            </button>
            <button type="button" className="btn ghost small" disabled={busy !== ""}
              onClick={() => void addPreset("Seumur Hidup", 0)}>
              + Paket seumur hidup
            </button>
            <button type="button" className="btn ghost small" disabled={busy !== ""}
              onClick={() => void addPreset("Paket baru", 1)}>
              + Paket lain
            </button>
          </div>
        </>
      )}
    </section>
  );
}
