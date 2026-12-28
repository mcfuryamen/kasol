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
  const [busy, setBusy] = useState(false);
  const [cari, setCari] = useState("");
  const [filterTahap, setFilterTahap] = useState<"semua" | Tahap>("semua");
  /* Opsi filter + urutan (permintaan Amin 28 Des 2026): default
     urutan potensi/nilai peluang paling besar, berlaku semua
     pipeline. Filter lain: tindak lanjut, nilai, kota, kelengkapan
     WA/link. */
  const [urutan, setUrutan] = useState("potensi-besar");
  const [filterTindak, setFilterTindak] = useState("semua");
  const [filterNilai, setFilterNilai] = useState("semua");
  const [filterKota, setFilterKota] = useState("semua");
  const [filterLengkap, setFilterLengkap] = useState("semua");
  /* Form prospek tinggal di modal kartu sederhana: tombol Tambah
     membuka modal kosong, klik kartu membuka modal berisi data
     kartu itu. null = modal tertutup; id null = prospek baru. */
  const [modal, setModal] = useState<{ id: string | null } | null>(null);
  const [draft, setDraft] = useState<Draft>(draftKosong);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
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

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const overlayTekanRef = useRef(false);
  const bukaBaru = () => {
    if (modal || busyRef.current) return;
    setDraft(draftKosong());
    setKonfirmasiHapus(false);
    setModal({ id: null });
  };
  const bukaUbah = (p: Prospek) => {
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
    if (!draft.nama.trim() && !draft.usaha.trim()) {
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
      draft,
    );
    if (await save([item, ...list])) {
      setModal(null);
      pushToast("success", "Prospek baru ditambahkan ke pipeline.");
    }
  };

  const perbarui = async (id: string, ubah: (p: Prospek) => Prospek, pesan: string) => {
    const next = list.map((p) =>
      p.id === id ? { ...ubah(p), diubah: new Date().toISOString() } : p,
    );
    if (await save(next)) {
      pushToast("success", pesan);
      return true;
    }
    return false;
  };

  const pindahTahap = (p: Prospek, arah: 1 | -1) => {
    const idx = URUTAN.indexOf(p.status);
    const tujuan = idx >= 0 ? URUTAN[idx + arah] : undefined;
    if (!tujuan) return;
    void perbarui(p.id, (x) => ({ ...x, status: tujuan }),
      `${p.usaha || p.nama} pindah ke tahap ${labelTahap(tujuan)}.`).then((ok) => {
      /* Draft modal ikut tahap baru, supaya Simpan sesudahnya tidak
         mengembalikan tahap ke nilai lama. */
      if (ok) setDraft((d) => ({ ...d, status: tujuan }));
    });
  };

  const simpanUbah = async (p: Prospek) => {
    if (!draft.nama.trim() && !draft.usaha.trim()) {
      pushToast("error", "Isi nama pemilik atau nama usaha dulu.");
      return;
    }
    const next = list.map((x) => (x.id === p.id ? dariDraft(x, draft) : x));
    if (await save(next)) {
      setModal(null);
      pushToast("success", "Prospek diperbarui.");
    }
  };

  const hapus = async (p: Prospek) => {
    if (await save(list.filter((x) => x.id !== p.id))) {
      setModal(null);
      pushToast("success", "Prospek dihapus dari pipeline.");
    }
  };

  /* Prospek yang sedang dibuka di modal (null saat tambah baru). */
  const prospekModal = modal?.id ? list.find((p) => p.id === modal.id) ?? null : null;

  /* Id modal tidak ditemukan lagi (dihapus sesi lain / simpan hapus
     gagal di tengah): tutup modal, JANGAN jatuh jadi form tambah
     yang bisa menghidupkan/duplikat prospek itu. */
  useEffect(() => {
    if (modal?.id && !prospekModal && !busy) {
      setModal(null);
      pushToast("error", "Prospek ini sudah tidak ada di daftar, modal ditutup.");
    }
  }, [modal, prospekModal, busy]);

  const today = hariIni();
  const aktif = list.filter((p) => p.status !== "deal" && p.status !== "batal");
  const nilaiAktif = aktif.reduce((a, p) => a + p.nilaiPeluang, 0);
  const nilaiDeal = list
    .filter((p) => p.status === "deal")
    .reduce((a, p) => a + p.nilaiPeluang, 0);
  const perluTindak = aktif.filter((p) => p.tindakLanjut && p.tindakLanjut <= today);

  const kotaList = useMemo(
    () => Array.from(new Set(list.map((p) => p.kota.trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, "id-ID")),
    [list],
  );
  const adaTanpaKota = list.some((p) => !p.kota.trim());
  const filterAktif =
    cari.trim() !== "" || filterTahap !== "semua" || filterTindak !== "semua" ||
    filterNilai !== "semua" || filterKota !== "semua" || filterLengkap !== "semua" ||
    urutan !== "potensi-besar";
  const resetFilter = () => {
    setCari("");
    setFilterTahap("semua");
    setFilterTindak("semua");
    setFilterNilai("semua");
    setFilterKota("semua");
    setFilterLengkap("semua");
    setUrutan("potensi-besar");
  };

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const cocokTindak = (p: Prospek) => {
      const aktifP = p.status !== "deal" && p.status !== "batal";
      switch (filterTindak) {
        case "perlu": return aktifP && Boolean(p.tindakLanjut) && p.tindakLanjut <= today;
        case "terlambat": return aktifP && Boolean(p.tindakLanjut) && p.tindakLanjut < today;
        case "hari-ini": return aktifP && p.tindakLanjut === today;
        case "akan-datang": return aktifP && p.tindakLanjut > today;
        case "tanpa-tanggal": return !p.tindakLanjut;
        default: return true;
      }
    };
    const cocokNilai = (p: Prospek) => {
      switch (filterNilai) {
        case "ada": return p.nilaiPeluang > 0;
        case "belum": return p.nilaiPeluang <= 0;
        case "gte-25": return p.nilaiPeluang >= 25_000_000;
        case "gte-10": return p.nilaiPeluang >= 10_000_000;
        case "gte-5": return p.nilaiPeluang >= 5_000_000;
        case "lt-5": return p.nilaiPeluang > 0 && p.nilaiPeluang < 5_000_000;
        default: return true;
      }
    };
    const cocokLengkap = (p: Prospek) => {
      switch (filterLengkap) {
        case "wa-ada": return Boolean(waLink(p.wa));
        case "wa-belum": return !waLink(p.wa);
        case "link-ada": return Boolean(p.link.trim());
        case "link-belum": return !p.link.trim();
        default: return true;
      }
    };
    const namaDari = (p: Prospek) => (p.usaha || p.nama || "").toLocaleLowerCase("id-ID");
    const tanggalDari = (p: Prospek) => p.tindakLanjut || "9999-12-31";
    return list
      .filter((p) => filterTahap === "semua" || p.status === filterTahap)
      .filter(cocokTindak)
      .filter(cocokNilai)
      .filter((p) =>
        filterKota === "semua" ? true
        : filterKota === "__tanpa-kota" ? !p.kota.trim()
        : p.kota.trim() === filterKota)
      .filter(cocokLengkap)
      .filter((p) => !q || [
        p.nama, p.usaha, p.kota, p.wa, p.kebutuhan, p.status,
        p.catatan, p.link,
      ].join(" ").toLowerCase().includes(q))
      .sort((a, b) => {
        switch (urutan) {
          case "potensi-kecil":
            return a.nilaiPeluang - b.nilaiPeluang ||
              tanggalDari(a).localeCompare(tanggalDari(b)) ||
              namaDari(a).localeCompare(namaDari(b), "id-ID");
          case "tindak-terdekat": {
            const selesai = (p: Prospek) => (p.status === "deal" || p.status === "batal" ? 1 : 0);
            return selesai(a) - selesai(b) ||
              tanggalDari(a).localeCompare(tanggalDari(b)) ||
              b.nilaiPeluang - a.nilaiPeluang;
          }
          case "terbaru":
            return (b.dibuat || b.diubah).localeCompare(a.dibuat || a.diubah) ||
              b.nilaiPeluang - a.nilaiPeluang;
          case "nama-az":
            return namaDari(a).localeCompare(namaDari(b), "id-ID") ||
              b.nilaiPeluang - a.nilaiPeluang;
          case "tahap": {
            const idx = (p: Prospek) => {
              const i = URUTAN.indexOf(p.status);
              return i >= 0 ? i : p.status === "batal" ? URUTAN.length : URUTAN.length + 1;
            };
            return idx(a) - idx(b) || b.nilaiPeluang - a.nilaiPeluang;
          }
          /* Default: potensi paling besar dulu, semua pipeline. */
          default:
            return b.nilaiPeluang - a.nilaiPeluang ||
              tanggalDari(a).localeCompare(tanggalDari(b)) ||
              namaDari(a).localeCompare(namaDari(b), "id-ID");
        }
      });
  }, [list, cari, filterTahap, filterTindak, filterNilai, filterKota, filterLengkap, urutan, today]);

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
        {/* Tombol Tambah prospek di sebelah kanan kotak cari, satu
            baris yang sama (permintaan Amin 28 Des 2026) — membuka
            modal tambah, bukan form inline. */}
        <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "stretch" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <CustomTextInput
              className="form-input"
              aria-label="Cari prospek"
              value={cari}
              placeholder="Cari nama, usaha, kota, kebutuhan…"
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
            + Tambah prospek
          </button>
        </div>
        {/* Opsi filter + urutan: default potensi terbesar. */}
        <div style={{
          marginTop: 12, display: "grid", gap: 10,
          gridTemplateColumns: "repeat(auto-fit, minmax(min(170px, 100%), 1fr))",
        }}>
          <div className="crud-field">
            <label className="crud-label" htmlFor="prospek-urutan">Urutan</label>
            <CustomSelect
              id="prospek-urutan"
              ariaLabel="Urutan prospek"
              value={urutan}
              options={[
                { value: "potensi-besar", label: "Potensi terbesar" },
                { value: "potensi-kecil", label: "Potensi terkecil" },
                { value: "tindak-terdekat", label: "Tindak lanjut terdekat" },
                { value: "terbaru", label: "Terbaru ditambahkan" },
                { value: "nama-az", label: "Nama A–Z" },
                { value: "tahap", label: "Tahap pipeline" },
              ]}
              onChange={setUrutan}
            />
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="prospek-filter-tindak">Tindak lanjut</label>
            <CustomSelect
              id="prospek-filter-tindak"
              ariaLabel="Filter tindak lanjut prospek"
              value={filterTindak}
              options={[
                { value: "semua", label: "Semua tanggal" },
                { value: "perlu", label: "Perlu ditindaklanjuti" },
                { value: "terlambat", label: "Terlambat" },
                { value: "hari-ini", label: "Hari ini" },
                { value: "akan-datang", label: "Akan datang" },
                { value: "tanpa-tanggal", label: "Tanpa tanggal" },
              ]}
              onChange={setFilterTindak}
            />
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="prospek-filter-nilai">Nilai peluang</label>
            <CustomSelect
              id="prospek-filter-nilai"
              ariaLabel="Filter nilai peluang prospek"
              value={filterNilai}
              options={[
                { value: "semua", label: "Semua nilai" },
                { value: "gte-25", label: "Rp25 jt ke atas" },
                { value: "gte-10", label: "Rp10 jt ke atas" },
                { value: "gte-5", label: "Rp5 jt ke atas" },
                { value: "lt-5", label: "Di bawah Rp5 jt" },
                { value: "ada", label: "Ada nilai" },
                { value: "belum", label: "Belum ada nilai" },
              ]}
              onChange={setFilterNilai}
            />
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="prospek-filter-kota">Kota</label>
            <CustomSelect
              id="prospek-filter-kota"
              ariaLabel="Filter kota prospek"
              value={filterKota}
              options={[
                { value: "semua", label: "Semua kota" },
                ...kotaList.map((k) => ({ value: k, label: k })),
                ...(adaTanpaKota ? [{ value: "__tanpa-kota", label: "Tanpa kota" }] : []),
              ]}
              onChange={setFilterKota}
            />
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="prospek-filter-lengkap">WA / link</label>
            <CustomSelect
              id="prospek-filter-lengkap"
              ariaLabel="Filter kelengkapan WA dan link prospek"
              value={filterLengkap}
              options={[
                { value: "semua", label: "Semua" },
                { value: "wa-ada", label: "Ada WhatsApp" },
                { value: "wa-belum", label: "Belum ada WhatsApp" },
                { value: "link-ada", label: "Ada link prototipe" },
                { value: "link-belum", label: "Belum ada link" },
              ]}
              onChange={setFilterLengkap}
            />
          </div>
          {filterAktif && (
            <div className="crud-field" style={{ alignSelf: "end" }}>
              <button type="button" className="btn ghost" onClick={resetFilter}>
                Reset filter
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>Daftar prospek ({tampil.length})</h2>
            <div className="card-sub">
              {urutan === "potensi-besar"
                ? "Urutan potensi terbesar dulu. "
                : ""}
              Klik kartu untuk mengubah tahap, tanggal tindak lanjut, catatan, dan nilai peluangnya.
            </div>
          </div>
        </div>
        {tampil.length === 0 ? (
          <p className="crud-hint">
            {list.length === 0
              ? "Belum ada prospek. Tambah lewat tombol + Tambah prospek di sebelah kotak cari."
              : "Tidak ada prospek yang cocok dengan filter / pencarian ini."}
          </p>
        ) : (
          tampil.map((p) => {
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
                style={{ marginBottom: 12, boxShadow: "none", cursor: "pointer" }}
                onClick={() => bukaUbah(p)}
              >
                <div className="card-head" style={{ marginBottom: 8 }}>
                  <div>
                    <h2>
                      <button
                        type="button"
                        aria-label={`Buka prospek ${p.usaha || p.nama}`}
                        style={{
                          all: "unset", cursor: "pointer", font: "inherit",
                          color: "inherit",
                        }}
                        onClick={(e) => { e.stopPropagation(); bukaUbah(p); }}
                      >
                        {p.usaha || p.nama}
                      </button>
                    </h2>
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
                      <a className="btn ghost small" href={wa} target="_blank" rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}>
                        WhatsApp {p.wa}
                      </a>
                    )}
                    {p.link && (
                      <a className="btn ghost small" href={p.link} target="_blank" rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}>
                        Prototipe / proposal
                      </a>
                    )}
                  </div>
                )}
                {p.catatan && (
                  <p style={{
                    margin: 0, whiteSpace: "pre-wrap", display: "-webkit-box",
                    WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                  }}>{p.catatan}</p>
                )}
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
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={prospekModal ? `Prospek ${prospekModal.usaha || prospekModal.nama}` : "Tambah prospek baru"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-head">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2>{prospekModal ? prospekModal.usaha || prospekModal.nama : "Tambah prospek baru"}</h2>
                <div className="sub">
                  {prospekModal
                    ? [labelTahap(prospekModal.status), prospekModal.kota].filter(Boolean).join(" · ")
                    : "Prospek yang sudah dikerjakan maupun yang akan datang masuk pipeline yang sama."}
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
              {prospekModal && (
                <div className="row-actions" style={{ marginBottom: 14 }}>
                  <button type="button" className="btn ghost small"
                    disabled={busy || URUTAN.indexOf(prospekModal.status) <= 0}
                    aria-label={`Mundur tahap ${prospekModal.usaha || prospekModal.nama}`}
                    onClick={() => pindahTahap(prospekModal, -1)}>
                    ← Mundur tahap
                  </button>
                  <button type="button" className="btn ghost small"
                    disabled={busy || URUTAN.indexOf(prospekModal.status) < 0 ||
                      URUTAN.indexOf(prospekModal.status) >= URUTAN.length - 1}
                    aria-label={`Maju tahap ${prospekModal.usaha || prospekModal.nama}`}
                    onClick={() => pindahTahap(prospekModal, 1)}>
                    Maju tahap →
                  </button>
                  {waLink(draft.wa) && (
                    <a className="btn ghost small" href={waLink(draft.wa)}
                      target="_blank" rel="noreferrer">
                      WhatsApp {draft.wa}
                    </a>
                  )}
                  {draft.link.trim() && (
                    <a className="btn ghost small" href={draft.link.trim()}
                      target="_blank" rel="noreferrer">
                      Prototipe / proposal
                    </a>
                  )}
                </div>
              )}
              <FormProspek
                draft={draft}
                setDraft={setDraft}
                busy={busy}
                prefix={prospekModal ? `prospek-ubah-${prospekModal.id}` : "prospek-baru"}
              />
            </div>
            <div className="sheet-foot">
              {prospekModal && (konfirmasiHapus ? (
                <>
                  <span className="crud-delete-confirm">Hapus prospek ini?</span>
                  <button type="button" className="btn danger" disabled={busy}
                    aria-label={`Ya, hapus prospek ${prospekModal.usaha || prospekModal.nama}`}
                    onClick={() => void hapus(prospekModal)}>
                    Ya, hapus
                  </button>
                  <button type="button" className="btn ghost" disabled={busy}
                    onClick={() => setKonfirmasiHapus(false)}>
                    Tidak
                  </button>
                </>
              ) : (
                <button type="button" className="btn ghost" disabled={busy}
                  aria-label={`Hapus prospek ${prospekModal.usaha || prospekModal.nama}`}
                  onClick={() => setKonfirmasiHapus(true)}>
                  Hapus
                </button>
              ))}
              <span className="spacer" />
              <button type="button" className="btn" disabled={busy}
                onClick={() => void (prospekModal ? simpanUbah(prospekModal) : tambah())}>
                {prospekModal ? "Simpan perubahan" : "Tambah prospek"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
