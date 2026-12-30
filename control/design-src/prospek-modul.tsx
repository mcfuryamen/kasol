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

/* Penilaian situs resmi prospek sekarang (permintaan Amin
   28 Des 2026): kualitas keseluruhan, kecepatan, tampilan HP,
   SEO, dan isi/konten. "" = belum dinilai. Situs buruk/kurang
   = peluang perbaikan. */
type NilaiWebsite = "buruk" | "kurang" | "cukup" | "baik" | "";
type PenilaianWebsite = {
  kualitas: NilaiWebsite;
  kecepatan: NilaiWebsite;
  hp: NilaiWebsite;
  seo: NilaiWebsite;
  isi: NilaiWebsite;
};
const PENILAIAN_KOSONG = (): PenilaianWebsite => ({
  kualitas: "", kecepatan: "", hp: "", seo: "", isi: "",
});
const ASPEK_WEBSITE: { key: keyof PenilaianWebsite; label: string }[] = [
  { key: "kualitas", label: "Kualitas website" },
  { key: "kecepatan", label: "Kecepatan" },
  { key: "hp", label: "Tampilan HP" },
  { key: "seo", label: "SEO" },
  { key: "isi", label: "Isi / konten" },
];
const LABEL_NILAI: Record<string, string> = {
  buruk: "Buruk", kurang: "Kurang", cukup: "Cukup", baik: "Baik",
};

type Prospek = Record<string, unknown> & {
  id: string;
  nama: string;
  usaha: string;
  /* Jenis bisnis prospek (mis. Klinik kecantikan, Mebel / furniture,
     Properti) — filter di halaman Prospek membaca nilai ini dari
     data, bukan daftar tetap di kode. Kosong = belum diisi. */
  jenisBisnis: string;
  kota: string;
  wa: string;
  kebutuhan: string;
  status: Tahap;
  catatan: string;
  link: string;
  /* Website resmi milik prospek sendiri (bukan prototipe yang
     kita buat — itu field link). true = punya, false = belum
     punya, null = belum diketahui. urlWebsite = URL situs
     resminya bila ada. Dua field ini tinggal di objek prospek
     yang sama di settings.prospek (Supabase), satu sumber. */
  punyaWebsite: boolean | null;
  urlWebsite: string;
  penilaianWebsite: PenilaianWebsite;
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
/* Status website dari berbagai bentuk lama: boolean
   punyaWebsite, atau teks statusWebsite (punya/belum/dll).
   URL situs terisi selalu berarti punya. linkWebsite TIDAK
   dipakai sebagai alias: di data lama field itu berisi link
   prototipe buatan kita, bukan situs resmi prospek. */
const statusWebsiteDari = (x: Record<string, unknown>, url: string): boolean | null => {
  if (url.trim()) return true;
  if (typeof x.punyaWebsite === "boolean") return x.punyaWebsite;
  const raw = teks(x.statusWebsite ?? x.punyaWebsite).trim().toLowerCase();
  if (["punya", "ada", "ya", "true", "1"].includes(raw)) return true;
  if (["belum", "tidak", "belum-punya", "false", "0"].includes(raw)) return false;
  return null;
};
const urlWebsiteDari = (x: Record<string, unknown>): string =>
  teks(x.urlWebsite ?? x.urlSitus ?? x.websiteUrl ?? x.situsUrl).trim();
/* Normalisasi URL situs: tanpa skema ditambah https://.
   Kosong -> "". Format rusak -> null (ditolak saat simpan). */
const normalisasiUrl = (raw: string): string | null => {
  const t = raw.trim();
  if (!t) return "";
  if (/\s/.test(t)) return null;
  const denganSkema = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(denganSkema);
    if (!u.hostname.includes(".")) return null;
    return denganSkema;
  } catch {
    return null;
  }
};
const urlWebsiteSah = (raw: string): boolean => normalisasiUrl(raw) !== null;
const nilaiWebsiteDari = (v: unknown): NilaiWebsite => {
  const raw = teks(v).trim().toLowerCase();
  return raw === "buruk" || raw === "kurang" || raw === "cukup" || raw === "baik"
    ? raw
    : "";
};
const penilaianWebsiteDari = (x: Record<string, unknown>): PenilaianWebsite => {
  const obj = x.penilaianWebsite && typeof x.penilaianWebsite === "object"
    ? x.penilaianWebsite as Record<string, unknown>
    : {};
  return {
    kualitas: nilaiWebsiteDari(obj.kualitas ?? x.kualitasWebsite),
    kecepatan: nilaiWebsiteDari(obj.kecepatan ?? x.kecepatanWebsite),
    hp: nilaiWebsiteDari(obj.hp ?? obj.tampilanHp ?? x.hpWebsite),
    seo: nilaiWebsiteDari(obj.seo ?? x.seoWebsite),
    isi: nilaiWebsiteDari(obj.isi ?? obj.konten ?? x.isiWebsite),
  };
};
const adaPenilaian = (p: PenilaianWebsite): boolean =>
  ASPEK_WEBSITE.some((a) => p[a.key] !== "");
const penilaianBurukKurang = (p: PenilaianWebsite): boolean =>
  ASPEK_WEBSITE.some((a) => p[a.key] === "buruk" || p[a.key] === "kurang");
/* Alias lama jenis bisnis dihapus dari SEMUA item di setiap
   simpan, supaya array yang ditulis ulang tidak membawa dua
   kunci untuk fakta yang sama. */
const ALIAS_JENIS_LAMA = ["jenis_bisnis", "kategoriBisnis", "tipeBisnis", "bidangUsaha"];
const bersihkanAliasJenis = (item: Prospek): Prospek => {
  const bersih: Prospek = { ...item };
  for (const alias of ALIAS_JENIS_LAMA) delete bersih[alias];
  return bersih;
};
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
      jenisBisnis: teks(
        x.jenisBisnis ?? x.jenis_bisnis ?? x.kategoriBisnis ?? x.tipeBisnis ?? x.bidangUsaha,
      ).trim(),
      kota: teks(x.kota),
      wa: teks(x.wa),
      kebutuhan: teks(x.kebutuhan),
      status: tahapDari(x.status),
      catatan: teks(x.catatan),
      link: teks(x.link ?? x.linkPrototipe ?? x.proposal),
      urlWebsite: urlWebsiteDari(x),
      punyaWebsite: statusWebsiteDari(x, urlWebsiteDari(x)),
      penilaianWebsite: penilaianWebsiteDari(x),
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
  jenisBisnis: string;
  kota: string;
  wa: string;
  kebutuhan: string;
  status: Tahap;
  link: string;
  statusWebsite: "punya" | "belum" | "belum-diketahui";
  urlWebsite: string;
  penilaianWebsite: PenilaianWebsite;
  nilaiPeluang: string;
  tindakLanjut: string;
  catatan: string;
};

const draftKosong = (): Draft => ({
  nama: "",
  usaha: "",
  jenisBisnis: "",
  kota: "",
  wa: "",
  kebutuhan: "",
  status: "kandidat",
  link: "",
  statusWebsite: "belum-diketahui",
  urlWebsite: "",
  penilaianWebsite: PENILAIAN_KOSONG(),
  nilaiPeluang: "",
  tindakLanjut: "",
  catatan: "",
});

const draftDari = (p: Prospek): Draft => ({
  nama: p.nama,
  usaha: p.usaha,
  jenisBisnis: p.jenisBisnis,
  kota: p.kota,
  wa: p.wa,
  kebutuhan: p.kebutuhan,
  status: p.status,
  link: p.link,
  statusWebsite: p.punyaWebsite === true ? "punya" : p.punyaWebsite === false ? "belum" : "belum-diketahui",
  urlWebsite: p.urlWebsite,
  penilaianWebsite: { ...p.penilaianWebsite },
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
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-jenisBisnis`}>Jenis bisnis</label>
          <CustomTextInput
            id={`${prefix}-jenisBisnis`}
            className="form-input"
            aria-label="Jenis bisnis"
            value={draft.jenisBisnis}
            placeholder="mis. Klinik kecantikan"
            disabled={busy}
            onChange={(e) => setDraft({ ...draft, jenisBisnis: e.target.value })}
          />
          <span className="crud-hint">
            Tulis nama yang sama persis untuk jenis yang sama, supaya jadi satu filter.
          </span>
        </div>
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
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-statusWebsite`}>Punya website resmi?</label>
          <CustomSelect
            id={`${prefix}-statusWebsite`}
            ariaLabel="Punya website resmi"
            value={draft.statusWebsite}
            options={[
              { value: "belum-diketahui", label: "Belum diketahui" },
              { value: "punya", label: "Punya website" },
              { value: "belum", label: "Belum punya website" },
            ]}
            disabled={busy}
            onChange={(v) => setDraft({
              ...draft,
              statusWebsite: v as Draft["statusWebsite"],
              urlWebsite: v === "belum" ? "" : draft.urlWebsite,
              penilaianWebsite: v === "belum" ? PENILAIAN_KOSONG() : draft.penilaianWebsite,
            })}
          />
        </div>
        <div className="crud-field">
          <label className="crud-label" htmlFor={`${prefix}-urlWebsite`}>URL situs resmi</label>
          <CustomTextInput
            id={`${prefix}-urlWebsite`}
            className="form-input"
            aria-label="URL situs resmi"
            value={draft.urlWebsite}
            placeholder="https://situsresmi…"
            disabled={busy}
            onChange={(e) => setDraft({
              ...draft,
              urlWebsite: e.target.value,
              statusWebsite: e.target.value.trim() ? "punya" : draft.statusWebsite,
            })}
          />
          <span className="crud-hint">
            Situs milik prospek sendiri, bukan prototipe kita. Mengisi URL otomatis menandai punya website.
          </span>
        </div>
        {ASPEK_WEBSITE.map((aspek) => (
          <div className="crud-field" key={aspek.key}>
            <label className="crud-label" htmlFor={`${prefix}-penilaian-${aspek.key}`}>
              {aspek.label}
            </label>
            <CustomSelect
              id={`${prefix}-penilaian-${aspek.key}`}
              ariaLabel={aspek.label}
              value={draft.penilaianWebsite[aspek.key]}
              options={[
                { value: "", label: "Belum dinilai" },
                { value: "buruk", label: "Buruk" },
                { value: "kurang", label: "Kurang" },
                { value: "cukup", label: "Cukup" },
                { value: "baik", label: "Baik" },
              ]}
              disabled={busy || draft.statusWebsite === "belum"}
              onChange={(v) => setDraft({
                ...draft,
                statusWebsite: v ? "punya" : draft.statusWebsite,
                penilaianWebsite: {
                  ...draft.penilaianWebsite,
                  [aspek.key]: v as NilaiWebsite,
                },
              })}
            />
          </div>
        ))}
        <div className="crud-field wide">
          <span className="crud-hint">
            Penilaian situs resmi prospek sekarang: kualitas, kecepatan, tampilan HP, SEO, isi.
            Buruk/kurang berarti peluang perbaikan. Kosongkan yang belum dicek.
          </span>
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
     pipeline. Filter lain: tindak lanjut, nilai, kota, jenis
     bisnis, website. */
  const [urutan, setUrutan] = useState("potensi-besar");
  const [filterTindak, setFilterTindak] = useState("semua");
  const [filterNilai, setFilterNilai] = useState("semua");
  const [filterKota, setFilterKota] = useState("semua");
  const [filterJenis, setFilterJenis] = useState("semua");
  const [filterWebsite, setFilterWebsite] = useState("semua");
  const [filterKualitas, setFilterKualitas] = useState("semua");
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

  const save = async (mentah: Prospek[]): Promise<boolean> => {
    /* Alias jenis bisnis lama dihapus di setiap simpan
       (tambah/ubah/pindah tahap/hapus) dari semua item —
       jenisBisnis satu-satunya sumber sesudahnya. */
    const next = mentah.map((item) => bersihkanAliasJenis(item));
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

  const dariDraft = (base: Prospek, draft: Draft): Prospek => {
    const url = normalisasiUrl(draft.urlWebsite) ?? "";
    const punya = url || adaPenilaian(draft.penilaianWebsite)
      ? true
      : draft.statusWebsite === "punya"
        ? true
        : draft.statusWebsite === "belum"
          ? false
          : null;
    const hasil: Prospek = {
      ...base,
      nama: draft.nama.trim(),
      usaha: draft.usaha.trim(),
      jenisBisnis: draft.jenisBisnis.trim(),
      kota: draft.kota.trim(),
      wa: draft.wa.trim(),
      kebutuhan: draft.kebutuhan.trim(),
      status: draft.status,
      link: draft.link.trim(),
      punyaWebsite: punya,
      urlWebsite: punya === false ? "" : url,
      penilaianWebsite: punya === false ? PENILAIAN_KOSONG() : { ...draft.penilaianWebsite },
      nilaiPeluang: angka(draft.nilaiPeluang),
      tindakLanjut: draft.tindakLanjut,
      catatan: draft.catatan.trim(),
      diubah: new Date().toISOString(),
    };
    /* Alias lama jenis bisnis + website dihapus agar tidak ada dua sumber. */
    delete hasil.jenis_bisnis;
    delete hasil.kategoriBisnis;
    delete hasil.tipeBisnis;
    delete hasil.bidangUsaha;
    delete hasil.statusWebsite;
    delete hasil.urlSitus;
    delete hasil.websiteUrl;
    delete hasil.situsUrl;
    delete hasil.kualitasWebsite;
    delete hasil.kecepatanWebsite;
    delete hasil.hpWebsite;
    delete hasil.seoWebsite;
    delete hasil.isiWebsite;
    return hasil;
  };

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
    if (!urlWebsiteSah(draft.urlWebsite)) {
      pushToast("error", "URL situs resmi belum terbaca — tulis mis. https://situsresmi.co.id. Belum disimpan.");
      return;
    }
    const item = dariDraft(
      {
        id: crypto.randomUUID(),
        nama: "", usaha: "", jenisBisnis: "", kota: "", wa: "", kebutuhan: "",
        status: "kandidat", catatan: "", link: "", punyaWebsite: null, urlWebsite: "",
        penilaianWebsite: PENILAIAN_KOSONG(), nilaiPeluang: 0,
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
    if (!urlWebsiteSah(draft.urlWebsite)) {
      pushToast("error", "URL situs resmi belum terbaca — tulis mis. https://situsresmi.co.id. Belum disimpan.");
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
  const jumlahPunyaWebsite = list.filter((p) => p.punyaWebsite === true).length;
  const jumlahBelumWebsite = list.filter((p) => p.punyaWebsite === false).length;
  const jumlahWebsiteTakDiketahui = list.filter((p) => p.punyaWebsite === null).length;
  const jumlahPeluangPerbaikan = list.filter((p) => penilaianBurukKurang(p.penilaianWebsite)).length;
  const jumlahKualitasCukupBaik = list.filter((p) =>
    adaPenilaian(p.penilaianWebsite) && !penilaianBurukKurang(p.penilaianWebsite)).length;
  const jumlahBelumDinilai = list.filter((p) => !adaPenilaian(p.penilaianWebsite)).length;

  const kotaList = useMemo(
    () => Array.from(new Set(list.map((p) => p.kota.trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, "id-ID")),
    [list],
  );
  const adaTanpaKota = list.some((p) => !p.kota.trim());
  /* Opsi filter jenis bisnis dinamis dari data: jenis terbanyak
     dulu, lalu nama A-Z, label berhitungan. */
  const jenisList = useMemo(() => {
    const hitung = new Map<string, number>();
    for (const p of list) {
      const j = p.jenisBisnis.trim();
      if (j) hitung.set(j, (hitung.get(j) ?? 0) + 1);
    }
    return Array.from(hitung, ([jenis, jumlah]) => ({ jenis, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah || a.jenis.localeCompare(b.jenis, "id-ID"));
  }, [list]);
  const jumlahTanpaJenis = list.filter((p) => !p.jenisBisnis.trim()).length;
  const filterAktif =
    cari.trim() !== "" || filterTahap !== "semua" || filterTindak !== "semua" ||
    filterNilai !== "semua" || filterKota !== "semua" || filterJenis !== "semua" ||
    filterWebsite !== "semua" || filterKualitas !== "semua" ||
    urutan !== "potensi-besar";
  const resetFilter = () => {
    setCari("");
    setFilterTahap("semua");
    setFilterTindak("semua");
    setFilterNilai("semua");
    setFilterKota("semua");
    setFilterJenis("semua");
    setFilterWebsite("semua");
    setFilterKualitas("semua");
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
    const cocokJenis = (p: Prospek) =>
      filterJenis === "semua" ? true
      : filterJenis === "__tanpa-jenis" ? !p.jenisBisnis.trim()
      : p.jenisBisnis.trim() === filterJenis;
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
      .filter(cocokJenis)
      .filter((p) =>
        filterWebsite === "punya" ? p.punyaWebsite === true
        : filterWebsite === "belum" ? p.punyaWebsite === false
        : filterWebsite === "belum-diketahui" ? p.punyaWebsite === null
        : true)
      .filter((p) =>
        filterKualitas === "peluang-perbaikan" ? penilaianBurukKurang(p.penilaianWebsite)
        : filterKualitas === "cukup-baik"
          ? adaPenilaian(p.penilaianWebsite) && !penilaianBurukKurang(p.penilaianWebsite)
        : filterKualitas === "belum-dinilai" ? !adaPenilaian(p.penilaianWebsite)
        : true)
      .filter((p) => !q || [
        p.nama, p.usaha, p.jenisBisnis, p.kota, p.wa, p.kebutuhan, p.status,
        p.catatan, p.link, p.urlWebsite,
        p.punyaWebsite === true ? "punya website" : p.punyaWebsite === false ? "belum punya website" : "website belum diketahui",
        ...ASPEK_WEBSITE.flatMap((a) =>
          p.penilaianWebsite[a.key]
            ? [
                `${a.label} ${LABEL_NILAI[p.penilaianWebsite[a.key]]}`,
                `${a.key} ${LABEL_NILAI[p.penilaianWebsite[a.key]]}`,
              ]
            : []),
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
  }, [list, cari, filterTahap, filterTindak, filterNilai, filterKota, filterJenis, filterWebsite, filterKualitas, urutan, today]);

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
              {jumlahBelumWebsite > 0
                ? ` · ${jumlahBelumWebsite} belum punya website`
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
              placeholder="Cari nama, usaha, jenis bisnis, kota, kebutuhan…"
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
            <label className="crud-label" htmlFor="prospek-filter-jenis">Jenis bisnis</label>
            <CustomSelect
              id="prospek-filter-jenis"
              ariaLabel="Filter jenis bisnis prospek"
              value={filterJenis}
              options={[
                { value: "semua", label: `Semua jenis · ${list.length}` },
                ...jenisList.map(({ jenis, jumlah }) => ({
                  value: jenis,
                  label: `${jenis} · ${jumlah}`,
                })),
                ...(jumlahTanpaJenis > 0
                  ? [{ value: "__tanpa-jenis", label: `Belum diisi · ${jumlahTanpaJenis}` }]
                  : []),
              ]}
              onChange={setFilterJenis}
            />
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="prospek-filter-website">Website</label>
            <CustomSelect
              id="prospek-filter-website"
              ariaLabel="Filter punya website prospek"
              value={filterWebsite}
              options={[
                { value: "semua", label: `Semua · ${list.length}` },
                { value: "punya", label: `Punya website · ${jumlahPunyaWebsite}` },
                { value: "belum", label: `Belum punya website · ${jumlahBelumWebsite}` },
                { value: "belum-diketahui", label: `Belum diketahui · ${jumlahWebsiteTakDiketahui}` },
              ]}
              onChange={setFilterWebsite}
            />
          </div>
          <div className="crud-field">
            <label className="crud-label" htmlFor="prospek-filter-kualitas">Kualitas website</label>
            <CustomSelect
              id="prospek-filter-kualitas"
              ariaLabel="Filter kualitas website prospek"
              value={filterKualitas}
              options={[
                { value: "semua", label: `Semua · ${list.length}` },
                { value: "peluang-perbaikan", label: `Buruk/kurang, peluang perbaikan · ${jumlahPeluangPerbaikan}` },
                { value: "cukup-baik", label: `Cukup/baik · ${jumlahKualitasCukupBaik}` },
                { value: "belum-dinilai", label: `Belum dinilai · ${jumlahBelumDinilai}` },
              ]}
              onChange={setFilterKualitas}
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
                      {[p.nama && p.usaha ? p.nama : "", p.jenisBisnis, p.kota, p.kebutuhan]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </div>
                  </div>
                  <div className="spacer row-actions">
                    <span className={`chip ${toneTahap(p.status)}`}>{labelTahap(p.status)}</span>
                    {p.punyaWebsite === true && <span className="chip green">Punya website</span>}
                    {p.punyaWebsite === false && <span className="chip grey">Belum punya website</span>}
                    {adaPenilaian(p.penilaianWebsite) && (
                      <span
                        className={`chip ${penilaianBurukKurang(p.penilaianWebsite) ? "amber" : "green"}`}
                        style={{ overflowWrap: "anywhere", whiteSpace: "normal" }}
                      >
                        {ASPEK_WEBSITE
                          .filter((a) => p.penilaianWebsite[a.key])
                          .map((a) => `${a.label.replace(" website", "")} ${LABEL_NILAI[p.penilaianWebsite[a.key]]}`)
                          .join(" · ")}
                      </span>
                    )}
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
                {(wa || p.link || p.urlWebsite) && (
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
                    {p.urlWebsite && (
                      <a className="btn ghost small" href={p.urlWebsite} target="_blank" rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}>
                        Situs resmi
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
                  {normalisasiUrl(draft.urlWebsite) && (
                    <a className="btn ghost small" href={normalisasiUrl(draft.urlWebsite) ?? undefined}
                      target="_blank" rel="noreferrer">
                      Situs resmi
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
