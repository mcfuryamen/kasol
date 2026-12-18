/* Modul Pegawai: Absensi, Cuti & Izin, Gaji, Dokumen, Kinerja.
   Semua data dinamis dari Supabase lewat /api/employee-module.
   Tidak ada data contoh/hardcode; tabel belum ada -> pesan jujur.
   Satu template bersama: useModuleRows + ModulShell + renderField. */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "./api";
import {
  CustomDatePicker, CustomField, CustomNumberInput, CustomSelect,
  CustomSwitch, CustomTextArea, CustomTextInput, CustomTimePicker,
} from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, unknown>;
const s = (v: unknown): string => (v == null ? "" : String(v));
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const rp = (v: unknown): string => `Rp${Math.round(num(v)).toLocaleString("id-ID")}`;
const today = (): string => new Date().toISOString().slice(0, 10);
const thisMonth = (): string => new Date().toISOString().slice(0, 7);

function useModuleRows(table: string) {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const load = async () => {
    try {
      const out = await api.employeeModule({ action: "list", table }) as Row;
      setRows(Array.isArray(out.rows) ? out.rows as Row[] : []);
      setError("");
    } catch (e) {
      setRows([]);
      setError(e instanceof Error ? e.message
        : "Data belum bisa dimuat dari Supabase.");
    } finally { setLoaded(true); }
  };
  useEffect(() => { void load(); }, [table]);
  const act = async (body: Row, label: string): Promise<boolean> => {
    try {
      await api.employeeModule({ ...body, table });
      pushToast("success", label);
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Belum bisa disimpan.");
      return false;
    }
  };
  const exampleRows = rows.filter((r) =>
    Object.values(r).some((v) => typeof v === "string" && v.includes("[CONTOH]")));
  const deleteExamples = async () => {
    for (const r of exampleRows) {
      await api.employeeModule({ action: "delete", table, id: s(r.id) });
    }
    pushToast("success", `${exampleRows.length} data contoh dihapus bersih.`);
    await load();
  };
  return { rows, error, loaded, load, act, exampleRows, deleteExamples };
}

type FieldDef = {
  key: string; label: string;
  type: "text" | "textarea" | "date" | "time" | "number" | "select" | "switch" | "url";
  options?: [string, string][]; required?: boolean;
};

function renderField(
  field: FieldDef, value: string, set: (v: string) => void,
): ReactNode {
  const label = field.required ? `${field.label} *` : field.label;
  switch (field.type) {
    case "select":
      return (
        <CustomField key={field.key} label={label}>
          <CustomSelect ariaLabel={field.label} value={value} onChange={set}
            options={(field.options ?? []).map(([v, l]) => ({ value: v, label: l }))} />
        </CustomField>
      );
    case "date":
      return (
        <CustomField key={field.key} label={label}>
          <CustomDatePicker ariaLabel={field.label} value={value} onChange={set} />
        </CustomField>
      );
    case "time":
      return (
        <CustomField key={field.key} label={label}>
          <CustomTimePicker ariaLabel={field.label} value={value} onChange={set} />
        </CustomField>
      );
    case "number":
      return (
        <CustomField key={field.key} label={label}>
          <CustomNumberInput ariaLabel={field.label} value={value} onChange={set} />
        </CustomField>
      );
    case "textarea":
      return (
        <CustomField key={field.key} label={label}>
          <CustomTextArea aria-label={field.label} value={value} rows={3}
            onChange={(e) => set(e.target.value)} />
        </CustomField>
      );
    case "switch":
      return (
        <CustomField key={field.key} label={label}>
          <CustomSwitch label={field.label} checked={value === "true"}
            onChange={(v) => set(v ? "true" : "false")} />
        </CustomField>
      );
    default:
      return (
        <CustomField key={field.key} label={label}>
          <CustomTextInput aria-label={field.label} value={value}
            placeholder={field.type === "url" ? "https://…" : ""}
            onChange={(e) => set(e.target.value)} />
        </CustomField>
      );
  }
}

function ModulShell(props: {
  title: string; sub: string; error: string; loaded: boolean;
  emptyTitle: string; emptyText: string; isEmpty: boolean;
  onReload: () => void; children: ReactNode; form?: ReactNode;
  exampleCount?: number; onDeleteExamples?: () => void;
}) {
  return (
    <section className="card">
      <div className="card-head">
        <div><h2>{props.title}</h2><div className="card-sub">{props.sub}</div></div>
        <div className="spacer">
          {(props.exampleCount ?? 0) > 0 && (
            <button type="button" className="btn ghost small" onClick={props.onDeleteExamples}>
              Hapus bersih data contoh ({props.exampleCount})
            </button>
          )}
          <button type="button" className="btn ghost small" onClick={props.onReload}>Muat ulang</button>
        </div>
      </div>
      {props.error && <div className="inline-edit-error" role="alert">{props.error}</div>}
      {props.form}
      {props.loaded && props.isEmpty && !props.error && (
        <div className="empty-state"><b>{props.emptyTitle}</b><span>{props.emptyText}</span></div>
      )}
      {props.children}
    </section>
  );
}

function EmployeePicker({ employees, value, onChange }: {
  employees: Row[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <CustomField label="Pegawai *">
      <CustomSelect ariaLabel="Pegawai" value={value} onChange={onChange}
        placeholder="Pilih pegawai"
        options={employees.map((e) => ({ value: s(e.id), label: s(e.nama) || s(e.id) }))} />
    </CustomField>
  );
}

function useForm(defaults: Record<string, string>) {
  const [form, setForm] = useState(defaults);
  const set = (key: string) => (v: string) => setForm((f) => ({ ...f, [key]: v }));
  return { form, set, setForm };
}

const empName = (employees: Row[], id: unknown): string =>
  s(employees.find((e) => s(e.id) === s(id))?.nama) || "Pegawai";

/* ---------- Absensi ---------- */
const ABSENSI_STATUS: [string, string][] = [
  ["hadir", "Hadir"], ["izin", "Izin"], ["sakit", "Sakit"],
  ["cuti", "Cuti"], ["alpa", "Alpa"],
];
export function AbsensiCard({ employees }: { employees: Row[] }) {
  const { rows, error, loaded, load, act, exampleRows, deleteExamples } = useModuleRows("employee_attendance");
  const { form, set } = useForm({
    employee_id: "", tanggal: today(), status: "hadir",
    jam_masuk: "", jam_pulang: "", catatan: "",
  });
  const [bulan, setBulan] = useState(thisMonth());
  const fields: FieldDef[] = [
    { key: "tanggal", label: "Tanggal", type: "date", required: true },
    { key: "status", label: "Status", type: "select", options: ABSENSI_STATUS },
    { key: "jam_masuk", label: "Jam masuk", type: "time" },
    { key: "jam_pulang", label: "Jam pulang", type: "time" },
    { key: "catatan", label: "Catatan", type: "text" },
  ];
  const rekap = useMemo(() => employees.map((e) => {
    const mine = rows.filter((r) => s(r.employee_id) === s(e.id)
      && s(r.tanggal).startsWith(bulan));
    const count = (st: string) => mine.filter((r) => s(r.status) === st).length;
    return {
      nama: s(e.nama), hadir: count("hadir"), izin: count("izin"),
      sakit: count("sakit"), cuti: count("cuti"), alpa: count("alpa"),
    };
  }), [employees, rows, bulan]);
  return (
    <ModulShell title={`Absensi (${rows.length})`}
      sub="Catat masuk, pulang, izin, sakit, cuti per tanggal. Rekap bulanan di bawah."
      error={error} loaded={loaded} onReload={() => void load()} exampleCount={exampleRows.length} onDeleteExamples={() => void deleteExamples()}
      emptyTitle="Belum ada catatan absensi"
      emptyText="Catatan absensi pegawai akan tampil di sini."
      isEmpty={rows.length === 0}
      form={(
        <div className="mesin-box" style={{ marginBottom: 12 }}>
          <div className="crud-form dense crud-grid">
            <EmployeePicker employees={props.employees} value={form.employee_id} onChange={set("employee_id")} />
            {fields.map((f) => renderField(f, form[f.key], set(f.key)))}
          </div>
          <button type="button" className="btn primary small"
            onClick={() => void act({
              action: "insert",
              row: { ...form, jam_masuk: form.jam_masuk || null, jam_pulang: form.jam_pulang || null },
            }, "Absensi tercatat.")}>
            Catat absensi
          </button>
        </div>
      )}>
      <div style={{ display: "flex", gap: 8, alignItems: "end", marginBottom: 10 }}>
        <CustomField label="Rekap bulan (YYYY-MM)">
          <CustomTextInput aria-label="Rekap bulan" value={bulan}
            onChange={(e) => setBulan(e.target.value)} />
        </CustomField>
      </div>
      {rekap.map((r) => (
        <div key={r.nama} className="row-item">
          <span className="row-main"><b>{r.nama}</b>
            <span>Hadir {r.hadir} · Izin {r.izin} · Sakit {r.sakit} · Cuti {r.cuti} · Alpa {r.alpa}</span>
          </span>
        </div>
      ))}
      {rows.slice(0, 50).map((r) => (
        <div key={s(r.id)} className="row-item">
          <span className="row-main">
            <b>{empName(employees, r.employee_id)} — {s(r.tanggal)}</b>
            <span>{ABSENSI_STATUS.find(([v]) => v === s(r.status))?.[1] ?? s(r.status)}
              {r.jam_masuk ? ` · masuk ${s(r.jam_masuk).slice(0, 5)}` : ""}
              {r.jam_pulang ? ` · pulang ${s(r.jam_pulang).slice(0, 5)}` : ""}
              {r.catatan ? ` · ${s(r.catatan)}` : ""}</span>
          </span>
          <button type="button" className="mini-btn"
            onClick={() => void act({ action: "delete", id: s(r.id) }, "Catatan absensi dihapus.")}>
            Hapus
          </button>
        </div>
      ))}
    </ModulShell>
  );
}

/* ---------- Cuti & Izin ---------- */
export function CutiCard({ employees }: { employees: Row[] }) {
  const { rows, error, loaded, load, act, exampleRows, deleteExamples } = useModuleRows("employee_leave_requests");
  const { form, set } = useForm({
    employee_id: "", jenis: "cuti", mulai: today(), selesai: today(),
    alasan: "", status: "diajukan", catatan_admin: "",
  });
  const fields: FieldDef[] = [
    { key: "jenis", label: "Jenis", type: "select",
      options: [["cuti", "Cuti"], ["izin", "Izin"], ["sakit", "Sakit"]] },
    { key: "mulai", label: "Mulai", type: "date", required: true },
    { key: "selesai", label: "Selesai", type: "date", required: true },
    { key: "alasan", label: "Alasan", type: "textarea" },
  ];
  return (
    <ModulShell title={`Cuti & Izin (${rows.length})`}
      sub="Pengajuan internal dicatat admin, lalu disetujui atau ditolak."
      error={error} loaded={loaded} onReload={() => void load()} exampleCount={exampleRows.length} onDeleteExamples={() => void deleteExamples()}
      emptyTitle="Belum ada pengajuan"
      emptyText="Pengajuan cuti dan izin pegawai akan tampil di sini."
      isEmpty={rows.length === 0}
      form={(
        <div className="mesin-box" style={{ marginBottom: 12 }}>
          <div className="crud-form dense crud-grid">
            <EmployeePicker employees={props.employees} value={form.employee_id} onChange={set("employee_id")} />
            {fields.map((f) => renderField(f, form[f.key], set(f.key)))}
          </div>
          <button type="button" className="btn primary small"
            onClick={() => void act({ action: "insert", row: form }, "Pengajuan tercatat.")}>
            Catat pengajuan
          </button>
        </div>
      )}>
      {rows.map((r) => (
        <div key={s(r.id)} className="row-item">
          <span className="row-main">
            <b>{empName(employees, r.employee_id)} — {s(r.jenis)}</b>
            <span>{s(r.mulai)} s.d. {s(r.selesai)} · {s(r.status)}
              {r.alasan ? ` · ${s(r.alasan)}` : ""}</span>
          </span>
          {(["disetujui", "ditolak"] as const).map((st) => (
            <button key={st} type="button" className="mini-btn"
              disabled={s(r.status) === st}
              onClick={() => void act(
                { action: "update", id: s(r.id), row: { status: st } },
                st === "disetujui" ? "Pengajuan disetujui." : "Pengajuan ditolak.")}>
              {st === "disetujui" ? "Setujui" : "Tolak"}
            </button>
          ))}
        </div>
      ))}
    </ModulShell>
  );
}

/* ---------- Gaji ---------- */
export function GajiCard({ employees }: { employees: Row[] }) {
  const komponen = useModuleRows("employee_salary_components");
  const slips = useModuleRows("employee_payroll_slips");
  const { form, set } = useForm({
    employee_id: "", nama: "", jenis: "pokok", jumlah: "", aktif: "true",
  });
  const [periode, setPeriode] = useState(thisMonth());
  const [slipEmployee, setSlipEmployee] = useState("");
  const fields: FieldDef[] = [
    { key: "nama", label: "Nama komponen", type: "text", required: true },
    { key: "jenis", label: "Jenis", type: "select",
      options: [["pokok", "Gaji pokok"], ["tunjangan", "Tunjangan"], ["potongan", "Potongan"]] },
    { key: "jumlah", label: "Jumlah (Rp)", type: "number", required: true },
    { key: "aktif", label: "Aktif", type: "switch" },
  ];
  const buatSlip = async () => {
    const mine = komponen.rows.filter((r) =>
      s(r.employee_id) === slipEmployee && r.aktif !== false);
    if (!slipEmployee || mine.length === 0) {
      pushToast("error", "Pilih pegawai yang punya komponen gaji aktif dulu.");
      return;
    }
    const total = (jenis: string) => mine
      .filter((r) => s(r.jenis) === jenis)
      .reduce((acc, r) => acc + num(r.jumlah), 0);
    const pokok = total("pokok"), tunjangan = total("tunjangan"), potongan = total("potongan");
    await slips.act({
      action: "insert",
      row: {
        employee_id: slipEmployee, periode,
        komponen: mine.map((r) => ({ nama: s(r.nama), jenis: s(r.jenis), jumlah: num(r.jumlah) })),
        total_pokok: pokok, total_tunjangan: tunjangan, total_potongan: potongan,
        total_bersih: pokok + tunjangan - potongan, catatan: "",
      },
    }, `Slip gaji ${periode} dibuat.`);
  };
  const cetak = (slip: Row) => {
    const items = Array.isArray(slip.komponen) ? slip.komponen as Row[] : [];
    const esc = (v: unknown) => s(v).replace(/[<>&"]/g, "");
    const win = window.open("", "_blank", "noopener");
    if (!win) return;
    win.document.write(`<html><head><title>Slip Gaji</title></head><body style="font-family:sans-serif">
      <h2>Slip Gaji — ${esc(empName(employees, slip.employee_id))}</h2>
      <p>Periode ${esc(slip.periode)}</p>
      <table>${items.map((i) => `<tr><td>${esc(i.nama)} (${esc(i.jenis)})</td><td style="text-align:right">${rp(i.jumlah)}</td></tr>`).join("")}</table>
      <p><b>Total bersih: ${rp(slip.total_bersih)}</b></p>
      <script>window.print()</script></body></html>`);
    win.document.close();
  };
  return (
    <ModulShell title={`Gaji (${komponen.rows.length} komponen · ${slips.rows.length} slip)`}
      sub="Komponen gaji pokok, tunjangan, potongan per pegawai. Slip bulanan dibuat dari komponen aktif dan bisa dicetak."
      error={komponen.error || slips.error} loaded={komponen.loaded}
      onReload={() => { void komponen.load(); void slips.load(); }} exampleCount={komponen.exampleRows.length + slips.exampleRows.length} onDeleteExamples={() => void (async () => { await komponen.deleteExamples(); await slips.deleteExamples(); })()}
      emptyTitle="Belum ada komponen gaji"
      emptyText="Tambahkan komponen gaji pegawai untuk mulai membuat slip."
      isEmpty={komponen.rows.length === 0 && slips.rows.length === 0}
      form={(
        <div className="mesin-box" style={{ marginBottom: 12 }}>
          <div className="crud-form dense crud-grid">
            <EmployeePicker employees={props.employees} value={form.employee_id} onChange={set("employee_id")} />
            {fields.map((f) => renderField(f, form[f.key], set(f.key)))}
          </div>
          <button type="button" className="btn primary small"
            onClick={() => void komponen.act({
              action: "insert",
              row: { ...form, jumlah: num(form.jumlah), aktif: form.aktif === "true" },
            }, "Komponen gaji ditambahkan.")}>
            Tambah komponen
          </button>
          <div className="crud-form dense crud-grid" style={{ marginTop: 14 }}>
            <EmployeePicker employees={props.employees} value={slipEmployee} onChange={setSlipEmployee} />
            <CustomField label="Periode (YYYY-MM)">
              <CustomTextInput aria-label="Periode slip" value={periode}
                onChange={(e) => setPeriode(e.target.value)} />
            </CustomField>
          </div>
          <button type="button" className="btn ghost small" onClick={() => void buatSlip()}>
            Buat slip bulan ini
          </button>
        </div>
      )}>
      {komponen.rows.map((r) => (
        <div key={s(r.id)} className="row-item">
          <span className="row-main">
            <b>{empName(employees, r.employee_id)} — {s(r.nama)}</b>
            <span>{s(r.jenis)} · {rp(r.jumlah)}{r.aktif === false ? " · nonaktif" : ""}</span>
          </span>
          <button type="button" className="mini-btn"
            onClick={() => void komponen.act({ action: "delete", id: s(r.id) }, "Komponen dihapus.")}>
            Hapus
          </button>
        </div>
      ))}
      {slips.rows.map((r) => (
        <div key={s(r.id)} className="row-item">
          <span className="row-main">
            <b>Slip {empName(employees, r.employee_id)} — {s(r.periode)}</b>
            <span>Pokok {rp(r.total_pokok)} · Tunjangan {rp(r.total_tunjangan)} ·
              Potongan {rp(r.total_potongan)} · Bersih {rp(r.total_bersih)}</span>
          </span>
          <button type="button" className="mini-btn" onClick={() => cetak(r)}>Cetak slip</button>
        </div>
      ))}
    </ModulShell>
  );
}

/* ---------- Dokumen & Kinerja (template sama) ---------- */
function SimpleModuleCard(props: {
  employees: Row[]; table: string; title: string; sub: string;
  emptyTitle: string; emptyText: string; fields: FieldDef[];
  defaults: Record<string, string>; addLabel: string;
  line: (r: Row, employees: Row[]) => { title: string; sub: string; href?: string };
}) {
  const { rows, error, loaded, load, act, exampleRows, deleteExamples } = useModuleRows(props.table);
  const { form, set } = useForm({ employee_id: "", ...props.defaults });
  return (
    <ModulShell title={`${props.title} (${rows.length})`} sub={props.sub}
      error={error} loaded={loaded} onReload={() => void load()} exampleCount={exampleRows.length} onDeleteExamples={() => void deleteExamples()}
      emptyTitle={props.emptyTitle} emptyText={props.emptyText}
      isEmpty={rows.length === 0}
      form={(
        <div className="mesin-box" style={{ marginBottom: 12 }}>
          <div className="crud-form dense crud-grid">
            <EmployeePicker employees={props.employees} value={form.employee_id} onChange={set("employee_id")} />
            {props.fields.map((f) => renderField(f, form[f.key] ?? "", set(f.key)))}
          </div>
          <button type="button" className="btn primary small"
            onClick={() => void act({
              action: "insert",
              row: {
                ...form,
                ...(form.skor !== undefined ? { skor: form.skor ? Number(form.skor) : null } : {}),
              },
            }, `${props.title} ditambahkan.`)}>
            {props.addLabel}
          </button>
        </div>
      )}>
      {rows.map((r) => {
        const line = props.line(r, props.employees);
        return (
          <div key={s(r.id)} className="row-item">
            <span className="row-main"><b>{line.title}</b><span>{line.sub}</span></span>
            {line.href && (
              <a className="mini-btn" href={line.href} target="_blank" rel="noopener noreferrer">Buka</a>
            )}
            <button type="button" className="mini-btn"
              onClick={() => void act({ action: "delete", id: s(r.id) }, "Dihapus.")}>
              Hapus
            </button>
          </div>
        );
      })}
    </ModulShell>
  );
}

export function DokumenCard({ employees }: { employees: Row[] }) {
  return (
    <SimpleModuleCard employees={props.employees} table="employee_documents"
      title="Dokumen Pegawai"
      sub="Tautan berkas pegawai: KTP, ijazah, kontrak, dan lainnya."
      emptyTitle="Belum ada dokumen"
      emptyText="Tautan dokumen pegawai akan tampil di sini."
      addLabel="Tambah dokumen"
      defaults={{ judul: "", jenis: "", url: "", catatan: "" }}
      fields={[
        { key: "judul", label: "Judul", type: "text", required: true },
        { key: "jenis", label: "Jenis", type: "text" },
        { key: "url", label: "Tautan berkas", type: "url", required: true },
        { key: "catatan", label: "Catatan", type: "text" },
      ]}
      line={(r, emps) => ({
        title: `${empName(emps, r.employee_id)} — ${s(r.judul)}`,
        sub: [s(r.jenis), s(r.catatan)].filter(Boolean).join(" · "),
        href: /^https?:\/\//.test(s(r.url)) ? s(r.url) : undefined,
      })} />
  );
}

export function KinerjaCard({ employees }: { employees: Row[] }) {
  return (
    <SimpleModuleCard employees={props.employees} table="employee_performance_notes"
      title="Catatan Kinerja"
      sub="Catatan penilaian dan perkembangan kinerja pegawai."
      emptyTitle="Belum ada catatan kinerja"
      emptyText="Catatan kinerja pegawai akan tampil di sini."
      addLabel="Tambah catatan"
      defaults={{ tanggal: today(), judul: "", isi: "", skor: "" }}
      fields={[
        { key: "tanggal", label: "Tanggal", type: "date", required: true },
        { key: "judul", label: "Judul", type: "text", required: true },
        { key: "skor", label: "Skor 1–5", type: "number" },
        { key: "isi", label: "Isi catatan", type: "textarea" },
      ]}
      line={(r, emps) => ({
        title: `${empName(emps, r.employee_id)} — ${s(r.judul)}`,
        sub: [s(r.tanggal), r.skor ? `skor ${s(r.skor)}/5` : "", s(r.isi)]
          .filter(Boolean).join(" · "),
      })} />
  );
}
