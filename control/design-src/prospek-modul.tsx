import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import {
  CustomDatePicker,
  CustomNumberInput,
  CustomSelect,
  CustomTextArea,
  CustomTextInput,
} from "./controls";
import { pushToast } from "./toast";

/* Tab Prospek di dalam menu Klien & Mitra — pipeline peluang jasa:
   kandidat → prototipe → penawaran terkirim → menunggu → follow-up
   → presentasi → deal / batal.
   Satu sumber data: settings.prospek (array) di Supabase, dibaca
   bootstrap yang sama dengan menu lain; Company/Promo membaca
   sumber yang sama. Field tak dikenal per item dipertahankan apa
   adanya saat menyimpan, supaya data dari permukaan lain tidak
   hilang. Status lama (baru/dihubungi/negosiasi) dipetakan ke
   tahap pipeline saat dibaca. */

export const TAHAP_PROSPEK = [
  { value: "kandidat", label: "Kandidat", tone: "grey" },
  { value: "prototipe", label: "Prototipe", tone: "blue" },
  { value: "penawaran", label: "Penawaran terkirim", tone: "orange" },
  { value: "menunggu", label: "Menunggu", tone: "amber" },
  { value: "follow-up", label: "Follow-up", tone: "amber" },
  { value: "presentasi", label: "Presentasi", tone: "blue" },
  { value: "deal", label: "Deal", tone: "green" },
  { value: "batal", label: "Batal", tone: "red" },
] as const;

/* Tahap pipeline yang dikenal; status lain dari sumber lama/other
   permukaan dipertahankan apa adanya (string bebas) supaya simpan
   tidak menghapusnya. */
type Tahap = (typeof TAHAP_PROSPEK)[number]["value"] | (string & {});

/* Urutan maju/mundur pipeline; batal di luar urutan (dipilih lewat
   daftar tahap atau tombol Batalkan). */
const URUTAN: Tahap[] = [
  "kandidat",
  "prototipe",
  "penawaran",
  "menunggu",
  "follow-up",
  "presentasi",
  "deal",
];

const TAHAP_LAMA: Record<string, Tahap> = {
  baru: "kandidat",
  dihubungi: "follow-up",
  negosiasi: "menunggu",
};

type Prospek = Record<string, unknown> & {
  id: string;
  nama: string;
  usaha: string;
  kota: string;
  wa: string;
  kebutuhan: string;
  status: Tahap;
  catatan: string;
  link: string;
  nilaiPeluang: number;
  tindakLanjut: string;
  dibuat: string;
  diubah: string;
};

const teks = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));
const angka = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(teks(v).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const tahapDari = (v: unknown): Tahap => {
  const raw = teks(v).trim().toLowerCase();
  if (!raw) return "kandidat";
  if ((URUTAN as string[]).includes(raw) || raw === "batal") return raw;
  return TAHAP_LAMA[raw] ?? raw;
};
const opsiTahap = (current: Tahap) =>
  TAHAP_PROSPEK.some((x) => x.value === current)
    ? TAHAP_PROSPEK.map((x) => ({ value: x.value as string, label: x.label }))
    : [
        ...TAHAP_PROSPEK.map((x) => ({ value: x.value as string, label: x.label })),
        { value: current, label: current || "Tanpa status" },
      ];
const labelTahap = (t: Tahap): string =>
  TAHAP_PROSPEK.find((x) => x.value === t)?.label ?? t;
const toneTahap = (t: Tahap): string =>
  TAHAP_PROSPEK.find((x) => x.value === t)?.tone ?? "grey";
const rp = (n: number): string => `Rp${Math.round(n).toLocaleString("id-ID")}`;

function parseProspek(value: unknown): Prospek[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object")
    .map((x) => ({
      ...x,
      id: teks(x.id) || crypto.randomUUID(),
      nama: teks(x.nama),
      usaha: teks(x.usaha),
      kota: teks(x.kota),
      wa: teks(x.wa),
      kebutuhan: teks(x.kebutuhan),
      status: tahapDari(x.status),
      catatan: teks(x.catatan),
      link: teks(x.link ?? x.linkPrototipe ?? x.proposal),
      nilaiPeluang: angka(x.nilaiPeluang ?? x.nilai ?? x.harga),
      tindakLanjut: teks(x.tindakLanjut ?? x.followUp ?? x.tanggalFollowUp).slice(0, 10),
      dibuat: teks(x.dibuat),
      diubah: teks(x.diubah),
    }));
}

function waLink(wa: string): string {
  const digits = wa.replace(/\D/g, "");
  if (!digits) return "";
  const intl = digits.startsWith("62")
    ? digits
    : digits.startsWith("0")
      ? `62${digits.slice(1)}`
      : digits;
  return `https://wa.me/${intl}`;
}

function hariIni(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function labelTanggal(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

type Draft = {
  nama: string;
  usaha: string;
  kota: string;
  wa: string;
  kebutuhan: string;
  status: Tahap;
  link: string;
  nilaiPeluang: string;
  tindakLanjut: string;
  catatan: string;
};

const draftKosong = (): Draft => ({
  nama: "",
  usaha: "",
  kota: "",
  wa: "",
  kebutuhan: "",
  status: "kandidat",
  link: "",
  nilaiPeluang: "",
  tindakLanjut: "",
  catatan: "",
});

const draftDari = (p: Prospek): Draft => ({
  nama: p.nama,
  usaha: p.usaha,
  kota: p.kota,
  wa: p.wa,
  kebutuhan: p.kebutuhan,
  status: p.status,
  link: p.link,
  nilaiPeluang: p.nilaiPeluang > 0 ? String(p.nilaiPeluang) : "",
  tindakLanjut: p.tindakLanjut,
  catatan: p.catatan,
});

function FormProspek({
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
  const field = (
    label: string,
    key: keyof Draft,
    placeholder: string,
  ) => (
    <div className="crud-field">
      <label className="crud-label" htmlFor={`${prefix}-${key}`}>{label}</label>
      <CustomTextInput
        id={`${prefix}-${key}`}
        className="form-input"
        aria-label={label}
        value={draft[key]}
        placeholder={placeholder}
        disabled={busy}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
      />
    </div>
  );
  return (
    <>
      <div className="crud-grid">
        {field("Nama pemilik", "nama", "Nama pemilik")}
        {field("Nama usaha", "usaha", "Nama usaha")}
        {field("Kota", "kota", "Kota")}
        {field("WhatsApp", "wa", "08…")}
        {field("Kebutuhan", "kebutuhan", "Website / sistem / lainnya")}
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-status`}>Tahap pipeline</label>
          <CustomSelect
            id={`${prefix}-status`}
            ariaLabel="Tahap pipeline"
            value={draft.status}
            options={opsiTahap(draft.status)}
            disabled={busy}
            onChange={(v) => setDraft({ ...draft, status: tahapDari(v) })}
          />
        </div>
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-nilaiPeluang`}>Nilai peluang (Rp)</label>
          <CustomNumberInput
            id={`${prefix}-nilaiPeluang`}
            ariaLabel="Nilai peluang (Rp)"
            value={draft.nilaiPeluang}
            placeholder="mis. 15000000"
            disabled={busy}
            onChange={(v) => setDraft({ ...draft, nilaiPeluang: v })}
          />
        </div>
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-tindakLanjut`}>Tanggal tindak lanjut</label>
          <CustomDatePicker
            id={`${prefix}-tindakLanjut`}
            ariaLabel="Tanggal tindak lanjut"
            value={draft.tindakLanjut}
            placeholder="Pilih tanggal follow-up"
            disabled={busy}
            onChange={(v) => setDraft({ ...draft, tindakLanjut: v })}
          />
        </div>
        <div className="crud-field wide">
          <label className="crud-label" htmlFor={`${prefix}-link`}>Link prototipe / proposal</label>
          <CustomTextInput
            id={`${prefix}-link`}
            className="form-input"
            aria-label="Link prototipe / proposal"
            value={draft.link}
            placeholder="https://…"
            disabled={busy}
            onChange={(e) => setDraft({ ...draft, link: e.target.value })}
          />
        </div>
        <div className="crud-field wide">
          <label className="crud-label" htmlFor={`${prefix}-catatan`}>Catatan</label>
          <CustomTextArea
            id={`${prefix}-catatan`}
            className="form-input"
            aria-label="Catatan"
            rows={3}
            value={draft.catatan}
            placeholder="Catatan prospek, hasil follow-up, langkah berikutnya…"
            disabled={busy}
            onChange={(e) => setDraft({ ...draft, catatan: e.target.value })}
          />
        </div>
      </div>
    </>
  );
}

export function ProspekMenu({
  value,
  onRefresh,
}: {
  value: unknown;
  onRefresh: () => Promise<void> | void;
}) {
  const [list, setList] = useState<Prospek[]>(() => parseProspek(value));
  const [form, setForm] = useState<Draft>(draftKosong);
  const [busy, setBusy] = useState(false);
  const [cari, setCari] = useState("");
  const [filterTahap, setFilterTahap] = useState<"semua" | Tahap>("semua");
  const [ubahId, setUbahId] = useState<string | null>(null);
  const [draftUbah, setDraftUbah] = useState<Draft>(draftKosong);
  const [hapusId, setHapusId] = useState<string | null>(null);
  const busyRef = useRef(false);
  const lastValueRef = useRef(JSON.stringify(value ?? null));

  /* Sinkronkan daftar bila data sumber berubah (refresh bootstrap /
     sesi lain), kecuali sedang menyimpan — mencegah simpan dari
     daftar basi menimpa data yang lebih baru. Draft form tambah dan
     form ubah tidak ikut terhapus. */
  useEffect(() => {
    const key = JSON.stringify(value ?? null);
    if (key === lastValueRef.current) return;
    lastValueRef.current = key;
    if (!busyRef.current) setList(parseProspek(value));
  }, [value]);

  const save = async (next: Prospek[]): Promise<boolean> => {
    if (busyRef.current) {
      pushToast("error", "Simpan sebelumnya masih berjalan, tunggu sebentar.");
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      await api.saveSettingValue("prospek", next);
      setList(next);
      lastValueRef.current = JSON.stringify(next);
      await onRefresh();
      return true;
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Prospek belum bisa disimpan.");
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const dariDraft = (base: Prospek, draft: Draft): Prospek => ({
    ...base,
    nama: draft.nama.trim(),
    usaha: draft.usaha.trim(),
    kota: draft.kota.trim(),
    wa: draft.wa.trim(),
    kebutuhan: draft.kebutuhan.trim(),
    status: draft.status,
    link: draft.link.trim(),
    nilaiPeluang: angka(draft.nilaiPeluang),
    tindakLanjut: draft.tindakLanjut,
    catatan: draft.catatan.trim(),
    diubah: new Date().toISOString(),
  });

  const tambah = async () => {
    if (!form.nama.trim() && !form.usaha.trim()) {
      pushToast("error", "Isi nama pemilik atau nama usaha dulu.");
      return;
    }
    const item = dariDraft(
      {
        id: crypto.randomUUID(),
        nama: "", usaha: "", kota: "", wa: "", kebutuhan: "",
        status: "kandidat", catatan: "", link: "", nilaiPeluang: 0,
        tindakLanjut: "", dibuat: new Date().toISOString(), diubah: "",
      },
      form,
    );
    if (await save([item, ...list])) {
      setForm(draftKosong());
      pushToast("success", "Prospek baru ditambahkan ke pipeline.");
    }
  };

  const perbarui = async (id: string, ubah: (p: Prospek) => Prospek, pesan: string) => {
    const next = list.map((p) =>
      p.id === id ? { ...ubah(p), diubah: new Date().toISOString() } : p,
    );
    if (await save(next)) pushToast("success", pesan);
  };

  const pindahTahap = (p: Prospek, arah: 1 | -1) => {
    const idx = URUTAN.indexOf(p.status);
    const tujuan = idx >= 0 ? URUTAN[idx + arah] : undefined;
    if (!tujuan) return;
    void perbarui(p.id, (x) => ({ ...x, status: tujuan }),
      `${p.usaha || p.nama} pindah ke tahap ${labelTahap(tujuan)}.`);
  };

  const simpanUbah = async (p: Prospek) => {
    if (!draftUbah.nama.trim() && !draftUbah.usaha.trim()) {
      pushToast("error", "Isi nama pemilik atau nama usaha dulu.");
      return;
    }
    const next = list.map((x) => (x.id === p.id ? dariDraft(x, draftUbah) : x));
    if (await save(next)) {
      setUbahId(null);
      pushToast("success", "Prospek diperbarui.");
    }
  };

  const hapus = async (p: Prospek) => {
    if (await save(list.filter((x) => x.id !== p.id))) {
      setHapusId(null);
      pushToast("success", "Prospek dihapus dari pipeline.");
    }
  };

  const today = hariIni();
  const aktif = list.filter((p) => p.status !== "deal" && p.status !== "batal");
  const nilaiAktif = aktif.reduce((a, p) => a + p.nilaiPeluang, 0);
  const nilaiDeal = list
    .filter((p) => p.status === "deal")
    .reduce((a, p) => a + p.nilaiPeluang, 0);
  const perluTindak = aktif.filter((p) => p.tindakLanjut && p.tindakLanjut <= today);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return list
      .filter((p) => filterTahap === "semua" || p.status === filterTahap)
      .filter((p) => !q || JSON.stringify(p).toLowerCase().includes(q))
      .sort((a, b) => {
        /* Tindak lanjut terdekat (terlambat dulu) di atas; tanpa
           tanggal di bawah; deal/batal paling bawah. */
        const selesai = (p: Prospek) => (p.status === "deal" || p.status === "batal" ? 1 : 0);
        if (selesai(a) !== selesai(b)) return selesai(a) - selesai(b);
        const ta = a.tindakLanjut || "9999-12-31";
        const tb = b.tindakLanjut || "9999-12-31";
        if (ta !== tb) return ta.localeCompare(tb);
        return b.dibuat.localeCompare(a.dibuat);
      });
  }, [list, cari, filterTahap]);

  return (
    <>
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Pipeline prospek</h2>
            <div className="card-sub">
              {aktif.length} prospek aktif · nilai peluang {rp(nilaiAktif)}
              {nilaiDeal > 0 ? ` · deal ${rp(nilaiDeal)}` : ""}
              {perluTindak.length > 0
                ? ` · ${perluTindak.length} perlu ditindaklanjuti hari ini / terlambat`
                : ""}
            </div>
          </div>
        </div>
        <div className="seg" role="group" aria-label="Filter tahap prospek" style={{ flexWrap: "wrap" }}>
          <button
            type="button"
            className={filterTahap === "semua" ? "on" : ""}
            onClick={() => setFilterTahap("semua")}
          >
            Semua · {list.length}
          </button>
          {TAHAP_PROSPEK.map((t) => (
            <button
              key={t.value}
              type="button"
              className={filterTahap === t.value ? "on" : ""}
              onClick={() => setFilterTahap(t.value)}
            >
              {t.label} · {list.filter((p) => p.status === t.value).length}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 12 }}>
          <CustomTextInput
            className="form-input"
            aria-label="Cari prospek"
            value={cari}
            placeholder="Cari nama, usaha, kota, kebutuhan…"
            onChange={(e) => setCari(e.target.value)}
          />
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>Tambah prospek baru</h2>
            <div className="card-sub">Prospek yang sudah dikerjakan maupun yang akan datang masuk pipeline yang sama.</div>
          </div>
        </div>
        <FormProspek draft={form} setDraft={setForm} busy={busy} prefix="prospek-baru" />
        <div className="section-actions">
          <button type="button" className="btn" disabled={busy} onClick={() => void tambah()}>
            Tambah prospek
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>Daftar prospek ({tampil.length})</h2>
            <div className="card-sub">Urut tindak lanjut terdekat. Pindah tahap, ubah tanggal, catatan, dan nilai peluang langsung dari kartunya.</div>
          </div>
        </div>
        {tampil.length === 0 ? (
          <p className="crud-hint">
            {list.length === 0
              ? "Belum ada prospek. Tambah dari form di atas."
              : "Tidak ada prospek yang cocok dengan filter / pencarian ini."}
          </p>
        ) : (
          tampil.map((p) => {
            const idx = URUTAN.indexOf(p.status);
            const terlambat =
              p.tindakLanjut && p.tindakLanjut < today &&
              p.status !== "deal" && p.status !== "batal";
            const hariIniJuga = p.tindakLanjut === today &&
              p.status !== "deal" && p.status !== "batal";
            const wa = waLink(p.wa);
            return (
              <article
                key={p.id}
                className="card"
                style={{ marginBottom: 12, boxShadow: "none" }}
                aria-label={`Prospek ${p.usaha || p.nama}`}
              >
                <div className="card-head" style={{ marginBottom: 8 }}>
                  <div>
                    <h2>{p.usaha || p.nama}</h2>
                    <div className="card-sub">
                      {[p.nama && p.usaha ? p.nama : "", p.kota, p.kebutuhan]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </div>
                  </div>
                  <div className="spacer row-actions">
                    <span className={`chip ${toneTahap(p.status)}`}>{labelTahap(p.status)}</span>
                    {p.nilaiPeluang > 0 && <span className="chip blue">{rp(p.nilaiPeluang)}</span>}
                    {p.tindakLanjut && (
                      <span className={`chip ${terlambat ? "red" : hariIniJuga ? "amber" : "grey"}`}>
                        {terlambat
                          ? `Terlambat · ${labelTanggal(p.tindakLanjut)}`
                          : hariIniJuga
                            ? "Tindak lanjut hari ini"
                            : `Tindak lanjut ${labelTanggal(p.tindakLanjut)}`}
                      </span>
                    )}
                  </div>
                </div>

                {(wa || p.link) && (
                  <div className="row-actions" style={{ marginBottom: 8 }}>
                    {wa && (
                      <a className="btn ghost small" href={wa} target="_blank" rel="noreferrer">
                        WhatsApp {p.wa}
                      </a>
                    )}
                    {p.link && (
                      <a className="btn ghost small" href={p.link} target="_blank" rel="noreferrer">
                        Prototipe / proposal
                      </a>
                    )}
                  </div>
                )}
                {p.catatan && <p style={{ margin: "0 0 10px", whiteSpace: "pre-wrap" }}>{p.catatan}</p>}

                {ubahId === p.id ? (
                  <>
                    <FormProspek
                      draft={draftUbah}
                      setDraft={setDraftUbah}
                      busy={busy}
                      prefix={`prospek-ubah-${p.id}`}
                    />
                    <div className="section-actions">
                      <button type="button" className="btn" disabled={busy}
                        onClick={() => void simpanUbah(p)}>
                        Simpan perubahan
                      </button>
                      <button type="button" className="btn ghost" disabled={busy}
                        onClick={() => setUbahId(null)}>
                        Batal ubah
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="crud-grid">
                      <div className="crud-field">
                        <label className="crud-label" htmlFor={`prospek-tahap-${p.id}`}>
                          Tahap pipeline
                        </label>
                        <CustomSelect
                          id={`prospek-tahap-${p.id}`}
                          ariaLabel={`Tahap pipeline ${p.usaha || p.nama}`}
                          value={p.status}
                          options={opsiTahap(p.status)}
                          disabled={busy}
                          onChange={(v) =>
                            void perbarui(p.id, (x) => ({ ...x, status: tahapDari(v) }),
                              `${p.usaha || p.nama} pindah ke tahap ${labelTahap(tahapDari(v))}.`)
                          }
                        />
                      </div>
                      <div className="crud-field">
                        <label className="crud-label" htmlFor={`prospek-tindak-${p.id}`}>
                          Tanggal tindak lanjut
                        </label>
                        <CustomDatePicker
                          id={`prospek-tindak-${p.id}`}
                          ariaLabel={`Tanggal tindak lanjut ${p.usaha || p.nama}`}
                          value={p.tindakLanjut}
                          placeholder="Pilih tanggal follow-up"
                          disabled={busy}
                          onChange={(v) =>
                            void perbarui(p.id, (x) => ({ ...x, tindakLanjut: v }),
                              v
                                ? `Tindak lanjut ${p.usaha || p.nama}: ${labelTanggal(v)}.`
                                : `Tanggal tindak lanjut ${p.usaha || p.nama} dikosongkan.`)
                          }
                        />
                      </div>
                    </div>
                    <div className="section-actions">
                      <button type="button" className="btn ghost small" disabled={busy || idx <= 0}
                        aria-label={`Mundur tahap ${p.usaha || p.nama}`}
                        onClick={() => pindahTahap(p, -1)}>
                        ← Mundur tahap
                      </button>
                      <button type="button" className="btn ghost small"
                        disabled={busy || idx < 0 || idx >= URUTAN.length - 1}
                        aria-label={`Maju tahap ${p.usaha || p.nama}`}
                        onClick={() => pindahTahap(p, 1)}>
                        Maju tahap →
                      </button>
                      <button type="button" className="btn ghost small" disabled={busy}
                        aria-label={`Ubah prospek ${p.usaha || p.nama}`}
                        onClick={() => { setUbahId(p.id); setDraftUbah(draftDari(p)); setHapusId(null); }}>
                        Ubah
                      </button>
                      {hapusId === p.id ? (
                        <>
                          <span className="crud-delete-confirm">Hapus prospek ini?</span>
                          <button type="button" className="btn danger small" disabled={busy}
                            aria-label={`Ya, hapus prospek ${p.usaha || p.nama}`}
                            onClick={() => void hapus(p)}>
                            Ya, hapus
                          </button>
                          <button type="button" className="btn ghost small" disabled={busy}
                            onClick={() => setHapusId(null)}>
                            Tidak
                          </button>
                        </>
                      ) : (
                        <button type="button" className="btn ghost small" disabled={busy}
                          aria-label={`Hapus prospek ${p.usaha || p.nama}`}
                          onClick={() => setHapusId(p.id)}>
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
