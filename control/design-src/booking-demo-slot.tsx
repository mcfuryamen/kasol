/* Slot booking demo: SATU sumber settings.booking_demo di Supabase,
   dibaca Company /booking-demo. Label diturunkan dari hari+jam+durasi
   supaya tidak ada teks jadwal kedua yang bisa beda dari datanya. */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { CustomNumberInput, CustomSelect, CustomSwitch, CustomTimePicker } from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, any>;
const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const s = (v: unknown): string => (v == null ? "" : String(v));

type SlotDraft = { id: string; hari: string; jamMulai: string; durasiMenit: string; aktif: boolean; kapasitas: string };

const jamDariLabel = (label: string) => {
  const m = label.match(/(\d{1,2})[.:](\d{2})\s*[–-]\s*(\d{1,2})[.:](\d{2})/);
  if (!m) return { jamMulai: "09:00", durasiMenit: "60" };
  const mulai = Number(m[1]) * 60 + Number(m[2]);
  const selesai = Number(m[3]) * 60 + Number(m[4]);
  return {
    jamMulai: `${m[1].padStart(2, "0")}:${m[2]}`,
    durasiMenit: String(Math.max(15, selesai - mulai)),
  };
};
const draftOf = (item: Row, i: number): SlotDraft => {
  const dariLabel = jamDariLabel(s(item.label));
  const hari = HARI.includes(s(item.hari)) ? s(item.hari)
    : HARI.find((h) => s(item.label).toLowerCase().startsWith(h.toLowerCase())) ?? "Senin";
  return {
    id: s(item.id) || `slot-${i + 1}`,
    hari,
    jamMulai: /^\d{2}:\d{2}$/.test(s(item.jamMulai)) ? s(item.jamMulai) : dariLabel.jamMulai,
    durasiMenit: Number(item.durasiMenit) > 0 ? s(item.durasiMenit) : dariLabel.durasiMenit,
    aktif: item.aktif !== false,
    kapasitas: Number(item.kapasitas) > 0 ? s(item.kapasitas) : "",
  };
};
const labelOf = (d: SlotDraft) => {
  const [h, m] = d.jamMulai.split(":").map(Number);
  const akhir = (h || 0) * 60 + (m || 0) + (Number(d.durasiMenit) || 0);
  const fmt = (t: number) => `${String(Math.floor(t / 60) % 24).padStart(2, "0")}.${String(t % 60).padStart(2, "0")}`;
  return `${d.hari} ${fmt((h || 0) * 60 + (m || 0))}–${fmt(akhir)} WIB`;
};

export function BookingDemoSlotCard({ rawValue }: { rawValue: unknown }) {
  const queryClient = useQueryClient();
  const root = (rawValue && typeof rawValue === "object" && !Array.isArray(rawValue) ? rawValue : {}) as Row;
  const awal = (Array.isArray(root.slots) ? root.slots : [])
    .filter((x: any) => x && typeof x === "object")
    .map((x: Row, i: number) => draftOf(x, i));
  const [slots, setSlots] = useState<SlotDraft[]>(awal);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const patch = (i: number, next: Partial<SlotDraft>) => {
    setSlots((p) => p.map((d, j) => (j === i ? { ...d, ...next } : d)));
    setError("");
  };
  const save = async () => {
    for (const d of slots) {
      if (!/^\d{2}:\d{2}$/.test(d.jamMulai)) { setError(`Slot ${d.hari}: jam mulai wajib dipilih.`); return; }
      const durasi = Number(d.durasiMenit);
      if (!Number.isInteger(durasi) || durasi < 15 || durasi > 720) {
        setError(`Slot ${d.hari} ${d.jamMulai}: durasi harus 15–720 menit.`); return;
      }
      if (d.kapasitas && !(Number(d.kapasitas) > 0)) {
        setError(`Slot ${d.hari} ${d.jamMulai}: kapasitas harus lebih dari 0 atau dikosongkan.`); return;
      }
    }
    const kunci = slots.map((d) => `${d.hari}|${d.jamMulai}`);
    if (new Set(kunci).size !== kunci.length) { setError("Ada slot hari dan jam mulai yang sama persis — ubah salah satunya."); return; }
    setBusy(true); setError("");
    try {
      const urut = [...slots].sort((a, b) =>
        HARI.indexOf(a.hari) - HARI.indexOf(b.hari) || a.jamMulai.localeCompare(b.jamMulai));
      await api.saveSettingValue("booking_demo", {
        ...root,
        slots: urut.map((d) => ({
          id: d.id, hari: d.hari, jamMulai: d.jamMulai,
          durasiMenit: Number(d.durasiMenit), aktif: d.aktif,
          label: labelOf(d),
          ...(d.kapasitas ? { kapasitas: Number(d.kapasitas) } : {}),
        })),
      });
      setSlots(urut);
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] }).catch(() => undefined);
      pushToast("success", "Slot booking demo tersimpan — halaman Company ikut berubah.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Slot booking demo belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Slot Booking Demo ({slots.filter((d) => d.aktif).length} aktif)</h2>
          <div className="card-sub">Satu sumber jadwal demo di Company /booking-demo. Slot nonaktif tidak ditawarkan ke pengunjung.</div>
        </div>
        <div className="spacer">
          <button type="button" className="btn ghost small" disabled={busy}
            onClick={() => setSlots((p) => [...p, {
              id: `slot-${Date.now()}`, hari: "Senin", jamMulai: "09:00",
              durasiMenit: "60", aktif: true, kapasitas: "",
            }])}>+ Slot</button>
        </div>
      </div>
      {error && <p className="crud-hint" role="alert">{error}</p>}
      {slots.length === 0 && <p className="card-sub">Belum ada slot — halaman booking demo menawarkan WhatsApp saja.</p>}
      <div style={{ display: "grid", gap: 10 }}>
        {slots.map((d, i) => (
          <div key={d.id} className="mesin-box" style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong>{labelOf(d)}</strong>
              <button type="button" className="btn ghost small" disabled={busy}
                onClick={() => setSlots((p) => p.filter((_, j) => j !== i))}>Hapus slot</button>
            </div>
            <div className="crud-form dense mesin-grid">
              <div className="crud-field">
                <span className="crud-label">Hari</span>
                <CustomSelect ariaLabel={`Hari slot ${i + 1}`} value={d.hari} disabled={busy}
                  options={HARI.map((h) => ({ value: h, label: h }))}
                  onChange={(v) => patch(i, { hari: v })} />
              </div>
              <div className="crud-field">
                <span className="crud-label">Jam mulai (WIB)</span>
                <CustomTimePicker ariaLabel={`Jam mulai slot ${i + 1}`} value={d.jamMulai} disabled={busy}
                  onChange={(v) => patch(i, { jamMulai: v })} />
              </div>
              <div className="crud-field">
                <span className="crud-label">Durasi (menit)</span>
                <CustomNumberInput ariaLabel={`Durasi slot ${i + 1}`} value={d.durasiMenit} disabled={busy}
                  onChange={(v) => patch(i, { durasiMenit: v })} />
              </div>
              <div className="crud-field">
                <span className="crud-label">Kapasitas (kosong = tanpa batas tampil)</span>
                <CustomNumberInput ariaLabel={`Kapasitas slot ${i + 1}`} value={d.kapasitas} disabled={busy}
                  onChange={(v) => patch(i, { kapasitas: v })} />
              </div>
              <div className="crud-field">
                <span className="crud-label">Status</span>
                <CustomSwitch label={d.aktif ? "Aktif — ditawarkan" : "Nonaktif — disembunyikan"}
                  checked={d.aktif} disabled={busy}
                  onChange={(v) => patch(i, { aktif: v })} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="chip-row" style={{ gap: 8, marginTop: 12 }}>
        <button type="button" className="btn primary small" disabled={busy} onClick={() => void save()}>
          {busy ? "Menyimpan…" : "Simpan slot booking demo"}
        </button>
      </div>
    </section>
  );
}
