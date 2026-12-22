import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
AlertTriangle, Archive, Armchair, ArrowLeft, Banknote, BarChart3, Bath, BedDouble, Bell, BellRing,
Bike, Building2, CalendarClock, Car, Cctv, Check, ChevronDown, ChevronRight, ClipboardCopy, Clock,
CookingPot, DoorClosed, Download, Droplets, Eye, Fan, FileJson, Flame, Gauge, GlassWater, Home,
KeyRound, LampDesk, Landmark, Lock, LogOut, Maximize2, MessageCircle, Pencil, Percent, Phone, Plus, QrCode,
Receipt, Refrigerator, RefreshCw, Search, Settings, ShieldCheck, ShowerHead, Snowflake, Sparkles,
SquareParking, Sun, Trash2, Tv, Upload, UserRound, Wallet, WashingMachine, Wifi, Wrench, X, Zap,
type LucideIcon
} from "lucide-react";
import { aktifkanModeContoh, api, bytesToBase64, modeContohAktif, nonaktifkanModeContoh, type ApiResponse } from "./api";
import {
activeTenant, billOf, BILL_STATUS_LABEL, cukupHari, daftarPeriode, daysBetween, hitungKamar, isTelat, linkPenghuniText, tunggakanLama,
nextPeriod, paidOf, periodLabel, periodShort, PILIHAN_ISI_SALDO, potonganHarian, prorataSewa, sewaBelumTerpakaiKeluar,
recomputeBill, roomOf, roomStatus, ROOM_STATUS_LABEL, rp, rpPlain,
saldoMenipis, sisaOf, summarize, TARIF_HARIAN_PER_KAMAR, tenantOf, tgl, uid, waDraft, withActivity,
type Bill, type KosInfo, type KosState, type Payment, type Role, type Room, type Tenant, type Ticket,
} from "./model";
import { Badge, Chip, EmptyNote, Field, GhostBtn, inputCls, PhotoButton, Picker, PrimaryBtn, Segmented, Sheet, SheetActions, statusTone } from "./ui";
// Patch P1 uang (src/p1.ts): terbit tagihan, pindah kamar, koreksi kredit,
// kode unik, nominal WA — logika sama dengan server/p1.mjs.
import {
  koreksiTotalTagihan, pilihKodeUnik,
  pindahKamar as pindahKamarP1, terbitkanTagihan as terbitkanTagihanP1,
} from "./p1";
import { LegalLinks, LegalRows } from "./legal";
import {
akunUjiTes, kasolAddMember, kasolCekPengajuanSaldo, kasolKirimBuktiIsiSaldo, kasolKirimPengajuanTes, kasolLicenseInfo, kasolListMembers, kasolLogin, kasolLogout, kasolPaymentSettings, kasolPushProfile, kasolReadProfile,
kasolBacaAtribusiServer, kasolHapusAtribusiServer, kasolIkatAtribusi, kasolRefreshSession, kasolRegister, kasolRemoveMember, kasolRestoreAccess, kasolSaldoTes, kasolSetMemberRole, kasolValidateKode, kasolVerifikasiTes, newUnitId, normalizeWa, validasiBuktiSaldo, validPin, validWa,
type HasilValidasiKode, type KasolAccess, type KasolLicenseInfo, type KasolMember, type KasolPaymentSettings, type PengajuanTes, type PushProfileResult
} from "./akunKasol";
import {
kasolSyncDeleteWorkspace, kasolSyncMarkReplace, kasolSyncNow, kasolSyncStatus,
kasolVerifikasiRecordsTertulis,
type HasilVerifikasiRecords, type SyncOutcome,
} from "./syncKasol";
import {
  googlePerluTaut, lanjutTautSesudahWa, mulaiGoogle, tanganiCallbackGoogle,
  PESAN_GOOGLE_BELUM_TERTAUT,
} from "./googleKasol";
import { BarisGooglePengaturan, PemisahAtau, TombolGoogle } from "./googleUi";
import {
atribusiKedaluwarsa, bersihkanRefDariUrl, hapusAtribusi, kodeRefDariUrl, muatAtribusi,
normalisasiKodePengundang, simpanAtribusi, sisaHariAtribusi,
type AtribusiReferral,
} from "./atribusi";

// Atribut input pengganti makro actionFields SDK Ruang (validasi asli di server).
const FIELDS = {
  setApiKey: { key: { autoComplete: "off", spellCheck: false } },
  checkoutTenant: { tanggal: {}, alasan: { maxLength: 300 } },
  recordPayment: { catatan: { maxLength: 300 } },
  recordMeter: { awal: {}, akhir: {} },
  upsertTenant: { tenant: { nama: { maxLength: 120 } } },
} as const;

type Tab = "beranda" | "kamar" | "laporan" | "pengaturan";
type KamarTab = "kamar" | "tagihan" | "komplain";
// Tujuan lama Tagihan/Komplain sekarang tab di dalam halaman Kamar.
type Tujuan = Tab | "tagihan" | "komplain";
type DetailPengaturan = "profil" | "pembayaran" | "ai" | "backup" | "tentang" | "aktivitas" | "hapus";

type SheetState =
  | { kind: "room"; roomId: string }
  | { kind: "roomForm"; roomId: string | null }
  | { kind: "tenantForm"; roomId: string; tenantId: string | null }
  | { kind: "move"; tenantId: string }
  | { kind: "checkout"; tenantId: string }
  | { kind: "bill"; billId: string }
  | { kind: "cash"; billId: string }
  | { kind: "ticket"; ticketId: string }
  | { kind: "ticketForm"; roomId: string | null; asTenantId?: string }
  | { kind: "meterForm"; roomId: string; jenis: "listrik" | "air" }
  | { kind: "expenseForm" }
  | { kind: "issueBills" }
  | { kind: "cashPick" }
  | { kind: "waPreview"; billId: string }
  | { kind: "propInfo" }
  | { kind: "akunKasol" }
  | { kind: "saldo" }
  | { kind: "confirm"; title: string; body: string; label: string; fn: () => void };

type WorkspaceResponse = ApiResponse<typeof api, "getState">;

interface C {
  state: KosState;
  role: Role;
  actor: string;
  fotoUrls: Record<string, string>;
  apiKeyMasked: string | null;
  counts: WorkspaceResponse["counts"];
  pending: boolean;
  akun: KasolAccess | null;
  akunLoaded: boolean;
  onAkunChange: (access: KasolAccess | null) => void;
  /** Atribusi referral 30 hari klik terakhir; null bila tidak ada/kedaluwarsa. */
  atribusi: AtribusiReferral | null;
  onAtribusiChange: (a: AtribusiReferral | null) => void;
  syncInfo: SyncOutcome | null;
  syncNow: (state?: KosState) => Promise<SyncOutcome | null>;
  /** Baca ulang records server + cocokkan himpunan/hash dengan state. */
  cekRecordsServer: (state: KosState) => Promise<HasilVerifikasiRecords>;
  save: (next: KosState, op: string, opts?: { role?: Role; msg?: string }) => Promise<boolean>;
  serverOp: (fn: () => Promise<WorkspaceResponse>, msg?: string) => Promise<boolean>;
  exportBackup: () => Promise<void>;
  importBackup: (json: string) => Promise<boolean>;
  deleteAllData: () => Promise<boolean>;
  startNewKos: () => void;
  upload: (file: File) => Promise<{ key: string; url: string }>;
  /** Unggah gambar apa adanya tanpa kompresi (gambar QRIS kos). */
  uploadAsli: (file: File) => Promise<{ key: string; url: string }>;
  toast: (msg: string) => void;
  /** Periode yang sedang ditampilkan (pemilih periode QA-11). */
  periodeTampil: string;
  setPeriodeTampil: (p: string) => void;
  setSheet: (s: SheetState | null) => void;
  goTab: (t: Tujuan) => void;
  openTenantView: (tenantId?: string) => void;
  confirm: (title: string, body: string, label: string, fn: () => void) => void;
}

const parseNum = (v: string): number => Number(v.replace(/[^\d]/g, "")) || 0;

/** Nomor WA tersimpan baku 62… ditampilkan rapi 0812 3456 7890. */
const formatWaTampil = (raw: string): string => {
  const baku = normalizeWa(raw);
  if (!baku) return "";
  const lokal = baku.startsWith("62") ? `0${baku.slice(2)}` : baku;
  return lokal.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
};

/* Angka meteran boleh desimal koma ("123,5" = 123.5, bukan 1235).
   Titik sebelum koma = pemisah ribuan ("1.234,5" = 1234.5). */
const fmtMeter = (n: number): string => String(n).replace(".", ",");
const parseMeter = (v: string): number => {
  const bersih = v.replace(/[^\d.,]/g, "");
  if (!bersih.includes(",")) return Number(bersih.replace(/\./g, "")) || 0;
  const [utuh = "", desimal = ""] = bersih.split(",");
  return Number(`${utuh.replace(/\./g, "") || "0"}.${desimal.replace(/[^\d]/g, "") || "0"}`) || 0;
};

/* Avatar inisial berwarna seperti desain referensi. */
const AVA_COLORS = ["#0e7c66", "#c2703d", "#4a6fb5", "#8a5fb0", "#b54a6e", "#5d8577", "#a67c2e", "#3d7e96", "#7a5c3e", "#5b7cb8"];
function initials(name: string): string {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
}
/** Avatar Akun Kasol dari global_identities.avatar_url; inisial bila kosong. */
function AkunAvatar({ akun, size = 42 }: { akun: KasolAccess | null; size?: number }) {
  if (akun?.avatarUrl) {
    return (
      <img
        src={akun.avatarUrl}
        alt=""
        className="ava"
        style={{ width: size, height: size, objectFit: "cover" }}
      />
    );
  }
  return (
    <span className="ava" style={{ background: "rgba(255,255,255,.08)", width: size, height: size }}>
      {akun ? initials(akun.nama || "Akun Kasol") : <KeyRound size={20} />}
    </span>
  );
}
function avaColor(seed: string): string {
  let n = 0;
  for (const ch of seed) n += ch.charCodeAt(0);
  return AVA_COLORS[n % AVA_COLORS.length] ?? "#0e7c66";
}
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
function hariTanggal(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${HARI[d.getUTCDay()] ?? ""}, ${tgl(iso)}`;
}
function ageLabel(state: KosState, dibuat: string): string {
  const age = daysBetween(dibuat, state.today);
  if (age <= 0) return "Hari ini";
  if (age === 1) return "Kemarin";
  return `${age} hari lalu`;
}
function dueText(state: KosState, bill: Bill): string {
  if (bill.status === "lunas") return "Sudah lunas";
  if (isTelat(state, bill)) return `Jatuh tempo ${tgl(bill.jatuhTempo)} · telat ${daysBetween(bill.jatuhTempo, state.today)} hari`;
  if (bill.status === "menunggu") return "Bukti bayar masuk · tinggal konfirmasi";
  if (bill.status === "perluDicek") return "Bukti masuk, nominal tidak cocok persis";
  if (bill.status === "sebagian") return `Bayar sebagian · sisa ${rp(sisaOf(state, bill))}`;
  return `Jatuh tempo ${tgl(bill.jatuhTempo)}`;
}

function validDateInput(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y = 0, m = 0, d = 0] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const LABEL_TAHAP_KATALOG: Record<string, string> = {
  session: "membuat sesi katalog kos",
  claim: "mengklaim baris katalog kos",
  select: "membaca katalog kos di server",
  write: "menulis profil ke katalog kos",
  insert: "menulis profil baru ke katalog kos",
  readback: "memeriksa profil terbaca balik dari katalog server",
  bind: "mengikat katalog kos ke Akun Kasol",
};

/** Pesan gagal tahap katalog/bind — spesifik, tanpa kata sukses. */
function pesanGagalKatalog(res: PushProfileResult): string {
  const tahap = LABEL_TAHAP_KATALOG[res.stage ?? ""] ?? "menyimpan profil ke katalog kos";
  const sebab = res.error ?? "Profil belum tersimpan ke katalog KamarKos.";
  return `Gagal pada tahap ${tahap}: ${sebab}`;
}


// Kontainer scroll aplikasi adalah root SDK (bukan window), jadi
// pindah halaman/tab menggulir root itu ke atas.
function scrollKeAtas() {
  
  document.scrollingElement?.scrollTo({ top: 0 });
  window.scrollTo({ top: 0 });
}

const AKUN_CONTOH: KasolAccess = {
  gid: "contoh-lokal", nama: "Bu Ratna [CONTOH]", wa: "", avatarUrl: null,
  akunStatus: "active", role: "owner", kosRole: "pemilik", hasAccess: true,
  memberId: null, membershipStatus: "active", membershipExpiresAt: null, licenseCount: null,
};

export function App() {
  const queryClient = useQueryClient();
  const [role, setRole] = useState<Role>("pemilik");
  const [tab, setTab] = useState<Tab>("beranda");
  const [kamarTab, setKamarTab] = useState<KamarTab>("kamar");
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [toastMsg, setToastMsg] = useState("");
  const [tenantViewId, setTenantViewId] = useState<string | null>(null);
  const [onboarding, setOnboarding] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [akun, setAkun] = useState<KasolAccess | null>(null);
  const [akunLoaded, setAkunLoaded] = useState(false);
  const [akunPesan, setAkunPesan] = useState("");
  const [contoh, setContoh] = useState<boolean>(() => modeContohAktif());
  const [periodePilihan, setPeriodePilihan] = useState<string | null>(null);
  const masukContoh = () => {
    aktifkanModeContoh();
    setContoh(true);
    applyAkun(AKUN_CONTOH);
  };
  // Data kos TIDAK di-fetch sebelum gerbang login lolos, kecuali mode
  // contoh eksplisit (?contoh=1) yang datanya terpisah di server.
  const query = useQuery({
    queryKey: ["kos", role, contoh ? "contoh" : akun?.gid ?? ""],
    queryFn: () => api.getState({ role }),
    enabled: contoh || (akunLoaded && !!akun),
  });
  const [syncInfo, setSyncInfo] = useState<SyncOutcome | null>(null);
  const [atribusi, setAtribusi] = useState<AtribusiReferral | null>(null);
  const [atribusiLoaded, setAtribusiLoaded] = useState(false);
  const atribusiIkatRef = useRef("");

  const applyAkun = (access: KasolAccess | null) => {
    setAkun(access);
    setAkunLoaded(true);
    // Peran di KamarKos dibaca dari Akun Kasol (app_my_access):
    // owner=pemilik, manajer/kasir=penjaga. Semua Akun Kasol bisa login;
    // yang belum punya peran di KamarKos tetap diterima masuk dan
    // diarahkan ke Pengaturan untuk melengkapi profil kos — Simpan
    // menjadikannya Pemilik.
    if (access?.kosRole === "pemilik" || access?.kosRole === "penjaga" || access?.kosRole === "penghuni") setRole(access.kosRole);
    if (access && access.kosRole !== "penghuni" && !access.hasAccess && access.akunStatus !== "suspended") {
      setRole("pemilik");
      setTab("pengaturan");
    }
    if (!access) {
      setRole("pemilik");
      setTab("beranda");
      setKamarTab("kamar");
      setSheet(null);
      setTenantViewId(null);
    }
  };

  useEffect(() => {
    let alive = true;
    // Balik OAuth Google (/?google=callback) ditangani paling dulu:
    // tertaut = masuk Akun Kasol sama, belum tertaut = gerbang
    // WA+PIN dengan pesan jelas. Bukan callback = restore biasa.
    void tanganiCallbackGoogle()
      .then((hasil) => {
        if (!alive) return;
        if (hasil.jenis === "masuk") {
          nonaktifkanModeContoh();
          setContoh(false);
          applyAkun(hasil.access);
          toast(hasil.pesan);
          return;
        }
        if (hasil.jenis === "gerbang") {
          nonaktifkanModeContoh();
          setContoh(false);
          setAkunPesan(hasil.pesan);
          applyAkun(null);
          return;
        }
        if (contoh) { applyAkun(AKUN_CONTOH); return; }
        return kasolRestoreAccess().then((access) => { if (alive) applyAkun(access); });
      })
      .catch((err: unknown) => {
        if (!alive) return;
        // Sesi tersimpan tidak terverifikasi (jaringan): gerbang tetap
        // tertutup — cache lokal bukan bukti login — dengan pesan jujur.
        setAkunPesan(err instanceof Error ? err.message : "Sesi Akun Kasol belum terverifikasi. Masuk lagi.");
        setAkunLoaded(true);
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Atribusi referral otomatis (keputusan pemilik 2026-12-14): link
  // ?ref=KODE ditangkap saat aplikasi dibuka — sebelum gerbang
  // login/daftar — disimpan 30 hari di database ruang ini, klik
  // terakhir menang (link baru menimpa yang lama). Tanpa parameter
  // ref, atribusi tersimpan dimuat apa adanya; yang sudah lewat 30
  // hari dibersihkan server dan tidak tampil lagi. Atribusi tidak
  // disentuh login/daftar/keluar, jadi nempel melewati semuanya.
  useEffect(() => {
    let alive = true;
    const kodeLink = kodeRefDariUrl();
    if (kodeLink) {
      bersihkanRefDariUrl();
      simpanAtribusi(kodeLink, "link")
        .then((a) => { if (alive) { setAtribusi(a); setAtribusiLoaded(true); } })
        .catch(() => {
          // Server sesaat tidak terjangkau: tampilkan tangkapan link ini
          // di sesi ini, penyimpanan menyusul saat chip diganti/dibuka lagi.
          if (!alive) return;
          const now = Date.now();
          setAtribusi({
            code: kodeLink,
            source: "link",
            capturedAt: new Date(now).toISOString(),
            expiresAt: new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString(),
          });
          setAtribusiLoaded(true);
        });
    } else {
      muatAtribusi()
        .then((a) => { if (alive) { setAtribusi(a); setAtribusiLoaded(true); } })
        .catch(() => { if (alive) setAtribusiLoaded(true); });
    }
    return () => { alive = false; };
  }, []);

  // Kedaluwarsa saat aplikasi sedang terbuka: chip hilang sendiri
  // begitu masa 30 hari lewat, tanpa menunggu muat ulang.
  useEffect(() => {
    if (!atribusi) return;
    const timer = window.setInterval(() => {
      if (atribusiKedaluwarsa(atribusi)) {
        setAtribusi(null);
        void hapusAtribusi().catch(() => undefined);
      }
    }, 60 * 1000);
    return () => window.clearInterval(timer);
  }, [atribusi]);

  // Login mengikat atribusi ke gid pembeli di server Control
  // (dokumen kanonis 15): atribusi lokal diikat dengan waktu klik
  // aslinya, atribusi server yang kliknya lebih baru (perangkat
  // lain) menang dan diadopsi chip ini. Belum ada atribusi lokal =
  // baca atribusi server akun ini. Gagal jaringan diabaikan: atribusi
  // lokal tetap nempel dan pengikatan dicoba lagi pembukaan berikut.
  const akunGidUntukAtribusi = akun?.gid ?? "";
  useEffect(() => {
    if (contoh || !akunGidUntukAtribusi || !atribusiLoaded) return;
    const kunci = atribusi
      ? `${akunGidUntukAtribusi}|${atribusi.code}|${Date.parse(atribusi.capturedAt)}`
      : `${akunGidUntukAtribusi}|kosong`;
    if (atribusiIkatRef.current === kunci) return;
    atribusiIkatRef.current = kunci;
    let alive = true;
    const adopsi = async (server: {
      code: string; source: "link" | "manual"; capturedAt: string; expiresAt: string;
    } | null) => {
      if (!alive || !server) return;
      if (atribusi && server.code === atribusi.code &&
          Date.parse(server.capturedAt) === Date.parse(atribusi.capturedAt)) return;
      const a = await simpanAtribusi(
        server.code, server.source, Date.parse(server.capturedAt),
      ).catch(() => null);
      if (alive && a) setAtribusi(a);
    };
    if (atribusi) {
      kasolIkatAtribusi(atribusi).then(adopsi).catch(() => undefined);
    } else {
      kasolBacaAtribusiServer().then(adopsi).catch(() => undefined);
    }
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [akunGidUntukAtribusi, atribusiLoaded, atribusi?.code, atribusi?.capturedAt]);

  // Selama aplikasi terbuka, segarkan sesi Akun Kasol berkala sebelum
  // access token kedaluwarsa (token hasil rotasi tersimpan di server
  // ruang ini). Hanya sesi yang benar-benar dicabut server yang
  // mengembalikan pengguna ke gerbang; gangguan sesaat diabaikan.
  const akunGidAktif = akun?.gid ?? "";
  useEffect(() => {
    if (contoh || !akunGidAktif) return;
    const timer = window.setInterval(() => {
      void kasolRefreshSession()
        .then((masihMasuk) => { if (!masihMasuk) applyAkun(null); })
        .catch(() => undefined);
    }, 4 * 60 * 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [akunGidAktif]);
  const toastTimer = useRef<number | undefined>(undefined);
  const revisionRef = useRef(0);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const stateRef = useRef<KosState | null>(null);
  const akunRef = useRef<KasolAccess | null>(null);
  const fotoUrlsRef = useRef<Record<string, string>>({});
  const modeRef = useRef<string>("empty");
  const syncRunningRef = useRef(false);
  const syncPromiseRef = useRef<Promise<SyncOutcome | null> | null>(null);
  const syncSnapshotRef = useRef("");
  const syncRetryTimerRef = useRef<number | undefined>(undefined);
  const syncRetryCountRef = useRef(0);
  const syncRetryOptsRef = useRef<{ state?: KosState | null; terapkanLokal?: boolean } | null>(null);
  const syncToastTerakhirRef = useRef("");
  const profilServerRef = useRef("");

  const toast = (msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    // Pesan gagal bertahap itu panjang: beri waktu baca sebanding
    // panjangnya (kotak error persisten tetap tampil sesudahnya).
    toastTimer.current = window.setTimeout(() => setToastMsg(""), Math.min(9000, 3400 + msg.length * 25));
  };

  const state = useMemo<KosState | null>(() => {
    if (!query.data?.stateJson) return null;
    try {
      return JSON.parse(query.data.stateJson) as KosState;
    } catch {
      return null;
    }
  }, [query.data]);

  if (query.data && pendingCount === 0) revisionRef.current = query.data.revision;
  stateRef.current = state;
  akunRef.current = akun;
  fotoUrlsRef.current = query.data?.fotoUrls ?? {};
  modeRef.current = query.data?.mode ?? "empty";

  const enqueue = <T,>(job: () => Promise<T>): Promise<T> => {
    setPendingCount((n) => n + 1);
    const run = queueRef.current.then(job, job);
    queueRef.current = run.catch(() => undefined);
    return run.finally(() => setPendingCount((n) => Math.max(0, n - 1)));
  };

  const applyResponse = (res: WorkspaceResponse, forRole: Role) => {
    revisionRef.current = res.revision;
    queryClient.setQueryData(["kos", forRole], res);
    void queryClient.invalidateQueries({ queryKey: ["kos"] });
  };

  const save = (next: KosState, op: string, opts?: { role?: Role; msg?: string }) => {
    const forRole = role;
    queryClient.setQueryData(["kos", forRole], (old: WorkspaceResponse | undefined) =>
      old ? { ...old, stateJson: JSON.stringify(next) } : old,
    );
    return enqueue(async () => {
      try {
        const res = await api.saveState({
          stateJson: JSON.stringify(next),
          role: opts?.role ?? forRole,
          op,
          expectedRevision: revisionRef.current,
        });
        applyResponse(res, forRole);
        if (opts?.msg) toast(opts.msg);
        return true;
      } catch (err) {
        toast(err instanceof Error ? err.message : "Gagal menyimpan. Data dimuat ulang.");
        void queryClient.invalidateQueries({ queryKey: ["kos"] });
        return false;
      }
    });
  };

  const serverOp = (fn: () => Promise<WorkspaceResponse>, msg?: string): Promise<boolean> => {
    const forRole = role;
    return enqueue(async () => {
      try {
        const res = await fn();
        applyResponse(res, forRole);
        if (msg) toast(msg);
        return true;
      } catch (err) {
        toast(err instanceof Error ? err.message : "Gagal menyimpan. Coba lagi.");
        void queryClient.invalidateQueries({ queryKey: ["kos"] });
        return false;
      }
    });
  };

  // ---------------------------------------------------------- sinkron cloud
  // Database lokal <-> Supabase atas nama pemilik Akun Kasol. Otomatis saat
  // masuk dan saat data berubah; gagal jaringan mengantre dan dicoba lagi.
  const applySyncState = (next: KosState | null): Promise<boolean> =>
    enqueue(async () => {
      try {
        let res: WorkspaceResponse;
        if (!next) {
          res = await api.deleteAllData({ role: "pemilik" });
        } else if (!stateRef.current) {
          res = await api.createWorkspace({ stateJson: JSON.stringify(next) });
        } else if (
          modeRef.current === "contoh" || modeRef.current === "legacy_contoh" ||
          (next.kos.unitId && stateRef.current.kos.unitId && next.kos.unitId !== stateRef.current.kos.unitId)
        ) {
          res = await api.importData({
            json: JSON.stringify({ app: "KamarKos", schemaVersion: 2, mode: "active", data: next }),
            role: "pemilik",
            expectedRevision: revisionRef.current,
          });
        } else {
          res = await api.saveState({
            stateJson: JSON.stringify(next),
            role: "pemilik",
            op: "sinkron",
            expectedRevision: revisionRef.current,
          });
        }
        applyResponse(res, "pemilik");
        return true;
      } catch {
        void queryClient.invalidateQueries({ queryKey: ["kos"] });
        return false;
      }
    });

  type OpsiSinkron = {
    /** State eksplisit (wizard/pengaturan) — bukan menunggu render. */
    state?: KosState | null;
    /** false = jangan buat/timpa workspace lokal dulu (wizard: buktikan cloud dulu). */
    terapkanLokal?: boolean;
    /** Pemanggil menampilkan pesan gagalnya sendiri. */
    diam?: boolean;
  };
  const jadwalkanRetrySinkron = (gid: string, opts?: OpsiSinkron) => {
    // Backoff: 5 dtk, 15 dtk, 45 dtk, lalu 2 menit. Phase tetap
    // "pending" selama menunggu — tidak pernah ditandai selesai.
    const jeda = [5000, 15000, 45000, 120000];
    const ke = Math.min(syncRetryCountRef.current, jeda.length - 1);
    syncRetryCountRef.current += 1;
    syncRetryOptsRef.current = opts?.state !== undefined
      ? { state: opts.state, terapkanLokal: opts.terapkanLokal }
      : null;
    window.clearTimeout(syncRetryTimerRef.current);
    syncRetryTimerRef.current = window.setTimeout(() => {
      if (akunRef.current?.gid !== gid) return;
      void runSync(false, syncRetryOptsRef.current ?? undefined);
    }, jeda[ke]);
  };

  const runSync = (manual = false, opts?: OpsiSinkron): Promise<SyncOutcome | null> => {
    if (syncRunningRef.current && syncPromiseRef.current) {
      // Tunggu sinkron yang sedang jalan, lalu jalan lagi dengan
      // state pemanggil ini — pemanggil eksplisit (wizard) tidak
      // boleh menerima hasil sinkron lain sebagai buktinya.
      return syncPromiseRef.current.then(() => runSync(manual, opts));
    }
    const janji = (async (): Promise<SyncOutcome | null> => {
      const access = akunRef.current;
      if (!access) {
        const outcome: SyncOutcome = {
          ok: false, phase: "belum-masuk", at: null, total: 0, pushed: 0, pulled: 0,
          state: stateRef.current, tahapGagal: "memeriksa Akun Kasol",
          message: "Masuk Akun Kasol dulu supaya data kos tersinkron ke akunmu.",
        };
        setSyncInfo(outcome);
        return outcome;
      }
      if (access.kosRole === "penjaga" || access.kosRole === "penghuni") {
        const status = kasolSyncStatus(access.gid);
        const outcome: SyncOutcome = {
          ok: false, phase: access.kosRole, at: status.at, total: status.total, pushed: 0, pulled: 0,
          state: stateRef.current,
          message: access.kosRole === "penghuni"
            ? "Data kamarmu dibaca langsung dari catatan pemilik, tidak disinkronkan dari akun penghuni."
            : "Sinkron cloud berjalan dari akun pemilik. Data yang kamu catat tersimpan di perangkat ini; pemilik yang menyinkronkannya ke akunnya.",
        };
        setSyncInfo(outcome);
        return outcome;
      }
      syncRunningRef.current = true;
      const stateDipakai = opts?.state !== undefined ? opts.state : stateRef.current;
      setSyncInfo((prev) => ({
        ok: false, phase: "syncing",
        at: prev?.at ?? kasolSyncStatus(access.gid).at,
        total: prev?.total ?? kasolSyncStatus(access.gid).total,
        pushed: 0, pulled: 0, state: stateDipakai,
        message: "Menyinkronkan data kos ke Akun Kasol…",
      }));
      try {
        const outcome = await kasolSyncNow({
          state: stateDipakai,
          fotoUrls: fotoUrlsRef.current,
          uploadFoto: async (dataUrl) => {
            const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl);
            if (!match) throw new Error("Foto dari akunmu tidak terbaca.");
            const uploaded = await api.uploadPhoto({
              dataBase64: match[2] ?? "",
              contentType: (match[1] ?? "image/jpeg") as "image/jpeg" | "image/png" | "image/webp",
            });
            fotoUrlsRef.current = { ...fotoUrlsRef.current, [uploaded.key]: uploaded.url };
            return uploaded.key;
          },
          applyState: opts?.terapkanLokal === false
            ? async () => true
            : applySyncState,
        });
        setSyncInfo(outcome);
        if (outcome.ok) {
          // Snapshot HANYA ditandai selesai sesudah sinkron terbukti
          // ok. Gagal = snapshot lama tetap, retry terjadwal.
          syncSnapshotRef.current = `${access.gid}:${JSON.stringify(outcome.state ?? stateDipakai)}`;
          syncRetryCountRef.current = 0;
          syncRetryOptsRef.current = null;
          syncToastTerakhirRef.current = "";
          window.clearTimeout(syncRetryTimerRef.current);
          if (manual && !opts?.diam) toast(outcome.message);
        } else if (outcome.phase === "pending" || outcome.phase === "error") {
          jadwalkanRetrySinkron(access.gid, opts);
          // Kegagalan sinkron otomatis TIDAK diam: toast sekali per
          // pesan yang sama + banner persisten bertombol di layar.
          if (!opts?.diam && (manual || syncToastTerakhirRef.current !== outcome.message)) {
            syncToastTerakhirRef.current = outcome.message;
            toast(outcome.message);
          }
        } else if (manual && !opts?.diam) {
          toast(outcome.message);
        }
        return outcome;
      } finally {
        syncRunningRef.current = false;
        syncPromiseRef.current = null;
      }
    })();
    syncPromiseRef.current = janji;
    return janji;
  };

  // Sinkron otomatis: saat masuk, dan debounce sesudah data berubah.
  const akunGid = akun?.gid ?? "";
  const akunKosRole = akun?.kosRole ?? "";
  useEffect(() => {
    if (contoh || !akunLoaded || !akunGid) return;
    if (akunKosRole === "penjaga" || akunKosRole === "penghuni") {
      void runSync();
      return;
    }
    const snapshot = `${akunGid}:${JSON.stringify(state)}`;
    if (snapshot === syncSnapshotRef.current) return;
    const timer = window.setTimeout(() => void runSync(), state ? 1800 : 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [akunLoaded, akunGid, akunKosRole, state]);

  // Profil kos dibaca balik dari katalog clients kamarkos di server saat
  // aplikasi dibuka (pola kaki5 license.sync.js) — bukan hanya simpanan
  // lokal. Field server yang terisi menang; field server yang kosong
  // tidak mengosongkan data lokal (baris lama belum punya wilayah).
  // Penjaga/rekening/QRIS mengalir lewat sinkron kamarkos_records.
  const stateUnitId = state?.kos.unitId ?? "";
  useEffect(() => {
    if (contoh || !akunLoaded || !akunGid || !stateUnitId || !state || akunKosRole !== "pemilik") return;
    const kunci = `${akunGid}:${stateUnitId}`;
    if (profilServerRef.current === kunci) return;
    profilServerRef.current = kunci;
    let alive = true;
    void kasolReadProfile(stateUnitId)
      .then((server) => {
        if (!alive || !server) return;
        const lokal = stateRef.current;
        if (!lokal || lokal.kos.unitId !== stateUnitId) return;
        const gabung = { ...lokal.kos };
        const ambil = <K extends keyof typeof gabung>(key: K, nilai: string) => {
          if (nilai) gabung[key] = nilai as (typeof gabung)[K];
        };
        ambil("nama", server.nama);
        ambil("alamat", server.alamat);
        ambil("pemilik", server.pemilik);
        ambil("waPemilik", server.waPemilik);
        ambil("provinsi", server.provinsi);
        ambil("kabkota", server.kabkota);
        ambil("kecamatan", server.kecamatan);
        ambil("desa", server.desa);
        ambil("provinsiId", server.provinsiId);
        ambil("kabkotaId", server.kabkotaId);
        ambil("kecamatanId", server.kecamatanId);
        ambil("desaId", server.desaId);
        if (JSON.stringify(gabung) !== JSON.stringify(lokal.kos)) {
          void save({ ...lokal, kos: gabung }, "profil-server");
        }
      })
      .catch(() => {
        // Gagal baca server: data lokal tampil apa adanya, coba lagi
        // pada pembukaan berikutnya.
        profilServerRef.current = "";
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [akunLoaded, akunGid, stateUnitId]);

  // Koneksi kembali: coba lagi antrean sinkron.
  useEffect(() => {
    const onOnline = () => {
      if (akunRef.current && akunRef.current.kosRole === "pemilik") void runSync();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exportBackup = async () => {
    try {
      const res = await api.exportData({ role: "pemilik" });
      const envelope = JSON.parse(res.json) as Record<string, unknown>;
      // Foto (bukti, meteran, komplain) ikut berkas backup sebagai data URL,
      // supaya backup bisa dipulihkan utuh di tempat lain.
      const fotos: Record<string, string> = {};
      const urls = query.data?.fotoUrls ?? {};
      for (const [key, url] of Object.entries(urls)) {
        try {
          const blob = await (await fetch(url)).blob();
          fotos[key] = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("foto gagal dibaca"));
            reader.readAsDataURL(blob);
          });
        } catch { /* foto yang hilang dilewati, data lain tetap ter-backup */ }
      }
      if (Object.keys(fotos).length) envelope.fotos = fotos;
      downloadFile(
        `backup-kamarkos-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(envelope, null, 2),
        "application/json",
      );
      toast("Backup tersimpan, foto ikut di dalamnya. Simpan berkasnya di tempat aman.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Backup gagal dibuat.");
    }
  };

  const importBackup = async (json: string): Promise<boolean> => {
    try {
      const parsed = JSON.parse(json) as {
        fotos?: Record<string, string>;
        data?: KosState;
      } & Partial<KosState>;
      const fotos = parsed.fotos;
      if (fotos && Object.keys(fotos).length) {
        // Unggah ulang foto ke penyimpanan aplikasi, lalu petakan kunci lamanya
        // ke kunci baru sebelum data diimpor.
        const keyMap = new Map<string, string>();
        for (const [oldKey, dataUrl] of Object.entries(fotos)) {
          const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl);
          if (!match) continue;
          const uploaded = await api.uploadPhoto({
            dataBase64: match[2] ?? "",
            contentType: (match[1] ?? "image/jpeg") as "image/jpeg" | "image/png" | "image/webp",
          });
          keyMap.set(oldKey, uploaded.key);
        }
        const data = (parsed.data ?? parsed) as KosState;
        const remap = (key: string | null) => (key ? keyMap.get(key) ?? key : key);
        if (Array.isArray(data.tickets)) data.tickets = data.tickets.map((t) => ({ ...t, fotoKey: remap(t.fotoKey) }));
        if (Array.isArray(data.payments)) data.payments = data.payments.map((pay) => ({ ...pay, buktiKey: remap(pay.buktiKey) }));
        if (Array.isArray(data.meters)) data.meters = data.meters.map((m) => ({ ...m, fotoKey: remap(m.fotoKey) }));
        if (data.kos) data.kos = { ...data.kos, qrisImageKey: remap(data.kos.qrisImageKey ?? null) };
        delete parsed.fotos;
        json = JSON.stringify(parsed);
      }
    } catch {
      toast("Berkas backup tidak bisa dibaca.");
      return false;
    }
    const ok = await serverOp(
      () => api.importData({ json, role: "pemilik", expectedRevision: revisionRef.current }),
      "Data berhasil diimpor, foto ikut terpulihkan.",
    );
    // Impor menggantikan kos cloud lama pada sinkron berikutnya.
    if (ok) kasolSyncMarkReplace(akunRef.current?.gid);
    return ok;
  };

  const deleteAllData = async (): Promise<boolean> => {
    // QA-38: di mode contoh data contoh tidak dihapus permanen —
    // dikembalikan ke contoh awal dan dikatakan apa adanya.
    if (contoh) {
      const ok = await serverOp(() => api.loadExample({}), "Mode contoh: data contoh dikembalikan seperti semula, tidak dihapus permanen.");
      return ok;
    }
    // Kos ikut dihapus dari Akun Kasol supaya tidak hidup lagi saat sinkron
    // atau di perangkat lain. Gagal jaringan tidak menghalangi hapus lokal:
    // penanda ganti membuat sinkron berikutnya membersihkan cloud.
    kasolSyncMarkReplace(akunRef.current?.gid);
    await Promise.race([
      kasolSyncDeleteWorkspace(stateRef.current?.kos.unitId ?? "").catch(() => false),
      new Promise((resolve) => window.setTimeout(resolve, 4000)),
    ]);
    return serverOp(() => api.deleteAllData({ role: "pemilik" }), "Semua data sudah dihapus.");
  };

  /**
   * Selesai wizard: TIDAK ada toast "siap dipakai" sebelum terbukti.
   * Urutan wajib: (1) push profil katalog + bind bound + readback
   * unit/app_type, (2) sinkron records eksplisit, (3) verifikasi
   * tertulis records (himpunan + hash vs state), (4) baru workspace
   * lokal dibuat/ditimpa dan toast siap tampil. Gagal tahap mana pun
   * mengembalikan pesan spesifik bertahap; wizard tetap terbuka dan
   * isiannya utuh (workspace lokal lama tidak disentuh), tombol
   * Sinkronkan sekarang di wizard mengulang dari tahap katalog.
   */
  const createKos = async (next: KosState): Promise<{ ok: boolean; pesan: string }> => {
    if (contoh) {
      const ok = await serverOp(() => api.createWorkspace({ stateJson: JSON.stringify(next) }));
      if (!ok) return { ok: false, pesan: "Kos contoh belum bisa dibuat di perangkat ini. Coba lagi." };
      const pesan = `[CONTOH] ${next.kos.nama} siap dipakai di mode contoh. Data contoh tidak dikirim ke server.`;
      toast(pesan);
      return { ok: true, pesan };
    }
    kasolSyncMarkReplace(akunRef.current?.gid);
    const gagal = (pesan: string) => {
      toast(pesan);
      return { ok: false, pesan };
    };
    // (1) Katalog + bind.
    const res = await kasolPushProfile(next.kos, next.kos.unitId).catch(
      (err: unknown): PushProfileResult => ({
        ok: false, stage: "write", bind: "failed", access: null,
        error: err instanceof Error ? err.message : "Profil belum tersimpan ke katalog.",
      }),
    );
    if (res.access) {
      akunRef.current = res.access;
      applyAkun(res.access);
    }
    if (!res.ok || res.bind !== "bound" || res.unitId !== next.kos.unitId || res.appType !== "kamarkos" || !res.profilServer) {
      const pesan = `${pesanGagalKatalog(res)} Kos belum dinyatakan siap dan isianmu tidak hilang — tekan Sinkronkan sekarang untuk mencoba lagi.`;
      setSyncInfo({
        ok: false, phase: "pending", at: null, total: 0, pushed: 0, pulled: 0,
        state: next, tahapGagal: LABEL_TAHAP_KATALOG[res.stage ?? ""] ?? "menyimpan profil ke katalog kos",
        message: pesan,
      });
      return gagal(pesan);
    }
    // (2) Sinkron records eksplisit, workspace lokal belum disentuh.
    const outcome = await runSync(false, { state: next, terapkanLokal: false, diam: true });
    if (!outcome?.ok) {
      const pesan = `${outcome?.message ?? "Gagal pada tahap mengirim data kos ke server: sinkron belum berjalan."} Kos belum dinyatakan siap dan isianmu tidak hilang — tekan Sinkronkan sekarang untuk mencoba lagi.`;
      return gagal(pesan);
    }
    const stateTerbukti = outcome.state;
    if (!stateTerbukti || stateTerbukti.kos.unitId !== next.kos.unitId) {
      const pesan = "Gagal pada tahap memeriksa data kos di server: data yang terbaca bukan kos yang baru kamu buat. Kos belum dinyatakan siap dan isianmu tidak hilang — tekan Sinkronkan sekarang untuk mencoba lagi.";
      setSyncInfo({ ...outcome, ok: false, phase: "pending", tahapGagal: "memeriksa data kos di server", message: pesan });
      return gagal(pesan);
    }
    // (3) Verifikasi tertulis records: himpunan + hash.
    let verifikasi: HasilVerifikasiRecords;
    try {
      verifikasi = await kasolVerifikasiRecordsTertulis(stateTerbukti);
    } catch (err) {
      const sebab = err instanceof Error ? err.message : "Catatan di server belum bisa dibaca ulang.";
      const pesan = `Gagal pada tahap memeriksa catatan tertulis di server: ${sebab} Kos belum dinyatakan siap dan isianmu tidak hilang — tekan Sinkronkan sekarang untuk mencoba lagi.`;
      setSyncInfo({ ...outcome, ok: false, phase: "pending", tahapGagal: "memeriksa catatan tertulis di server", message: pesan });
      jadwalkanRetrySinkron(akunRef.current?.gid ?? "", { state: next, terapkanLokal: false });
      return gagal(pesan);
    }
    if (!verifikasi.ok) {
      const pesan = `Gagal pada tahap memeriksa catatan tertulis di server: ${verifikasi.pesan} Kos belum dinyatakan siap dan isianmu tidak hilang — tekan Sinkronkan sekarang untuk mencoba lagi.`;
      setSyncInfo({ ...outcome, ok: false, phase: "pending", tahapGagal: "memeriksa catatan tertulis di server", message: pesan });
      jadwalkanRetrySinkron(akunRef.current?.gid ?? "", { state: next, terapkanLokal: false });
      return gagal(pesan);
    }
    // (4) Terbukti: baru workspace lokal dibuat/ditimpa.
    const okLokal = await serverOp(
      () => api.createWorkspace({ stateJson: JSON.stringify(stateTerbukti) }),
    );
    if (!okLokal) {
      return gagal("Gagal pada tahap menyimpan kos di perangkat ini: data sudah terbukti di server, tapi belum tersimpan lokal. Isianmu tidak hilang — tekan Sinkronkan sekarang untuk mencoba lagi.");
    }
    stateRef.current = stateTerbukti;
    const pesan = `${next.kos.nama} siap dipakai. Profil terbaca balik dari katalog, terikat ke Akun Kasol, dan ${verifikasi.diharapkan} catatan terbaca balik dari server dengan isi yang sama.`;
    toast(pesan);
    return { ok: true, pesan };
  };

  if (!akunLoaded) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-6 text-center">
        <div>
          <Building2 size={40} className="mx-auto text-[var(--accent)]" />
          <p className="mt-3 font-semibold">Memuat KamarKos…</p>
        </div>
      </div>
    );
  }
  if (!akun) {
    return (
      <>
        <LoginGate onAkun={applyAkun} onContoh={masukContoh} toast={toast} pesanAwal={akunPesan} atribusi={atribusi} onAtribusiChange={setAtribusi} />
        {toastMsg ? (
          <div role="status" className="fixed inset-x-4 bottom-safe-offset-6 z-[60] mx-auto max-w-[560px] rounded-2xl bg-[#14201b] px-4 py-3 text-center text-sm font-semibold text-white shadow-xl">
            {toastMsg}
          </div>
        ) : null}
      </>
    );
  }
  if (query.isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-6 text-center">
        <div>
          <Building2 size={40} className="mx-auto text-[var(--accent)]" />
          <p className="mt-3 font-semibold">Memuat KamarKos…</p>
        </div>
      </div>
    );
  }
  if (query.error || !query.data || (query.data.mode !== "empty" && !state)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-6 text-center">
        <div>
          <AlertTriangle size={40} className="mx-auto text-[var(--red)]" />
          <p className="mt-3 font-semibold">Data kos gagal dimuat.</p>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {query.error instanceof Error
              ? query.error.message
              : "Data kos untuk akun ini kosong atau tidak terbaca. Coba muat ulang."}
          </p>
          <div className="mt-4 flex flex-col items-center gap-2">
            <GhostBtn onClick={() => void query.refetch()}>Muat ulang</GhostBtn>
            <GhostBtn onClick={masukContoh}>Lihat contoh “Kos Melati” [CONTOH]</GhostBtn>
          </div>
        </div>
      </div>
    );
  }

  if (!state) {
    if (!akun) {
      return (
        <>
          <LoginGate onAkun={applyAkun} onContoh={masukContoh} toast={toast} pesanAwal={akunPesan} atribusi={atribusi} onAtribusiChange={setAtribusi} />
          {toastMsg ? (
            <div role="status" className="fixed inset-x-4 bottom-safe-offset-6 z-[60] mx-auto max-w-[560px] rounded-2xl bg-[#14201b] px-4 py-3 text-center text-sm font-semibold text-white shadow-xl">
              {toastMsg}
            </div>
          ) : null}
        </>
      );
    }
    return (
      <>
        <Welcome
          onStart={() => setOnboarding(true)}
          syncInfo={syncInfo}
          akun={akun}
          onPeriksaUlang={() => void runSync(true)}
          onKeluar={() => {
            void kasolLogout().catch(() => undefined).then(() => applyAkun(null));
          }}
          atribusi={atribusi}
          onAtribusiChange={setAtribusi}
        />
        {onboarding ? (
          <Onboarding
            pemilikAkun={akun && akun.kosRole !== "penjaga"
              ? { nama: akun.nama.trim(), wa: akun.wa, contoh: false }
              : null}
            onClose={() => setOnboarding(false)}
            onCreate={async (next) => {
              const hasil = await createKos(next);
              if (hasil.ok) {
                setOnboarding(false);
                setTab("beranda");
                setKamarTab("kamar");
              }
              return hasil;
            }}
          />
        ) : null}
        {toastMsg ? (
          <div role="status" className="fixed inset-x-4 bottom-safe-offset-6 z-[60] mx-auto max-w-[560px] rounded-2xl bg-[#14201b] px-4 py-3 text-center text-sm font-semibold text-white shadow-xl">
            {toastMsg}
          </div>
        ) : null}
      </>
    );
  }

  // Identitas pelaku hanya dari Akun Kasol yang sedang masuk; peran dari
  // peran dari server, tidak ada saklar peran manual.
  const actor = `${akun?.nama || "Akun Kasol"} (${role})`;

  const c: C = {
    state,
    role,
    actor,
    fotoUrls: query.data.fotoUrls,
    apiKeyMasked: query.data.apiKeyMasked,
    counts: query.data.counts,
    pending: pendingCount > 0,
    akun,
    akunLoaded,
    onAkunChange: applyAkun,
    atribusi,
    onAtribusiChange: setAtribusi,
    syncInfo,
    syncNow: (state) => state ? runSync(false, { state, diam: true }) : runSync(true),
    cekRecordsServer: (state) => kasolVerifikasiRecordsTertulis(state),
    save,
    serverOp,
    exportBackup,
    importBackup,
    deleteAllData,
    startNewKos: () => setOnboarding(true),
    upload: async (file) => {
      const { dataBase64, contentType } = await compressImage(file);
      const res = await api.uploadPhoto({ dataBase64, contentType });
      queryClient.setQueryData(["kos", role], (old: WorkspaceResponse | undefined) =>
        old ? { ...old, fotoUrls: { ...old.fotoUrls, [res.key]: res.url } } : old,
      );
      return res;
    },
    uploadAsli: async (file) => {
      // QA-22: QRIS dikompres maks 1000px seperti foto bukti supaya tidak
      // memacetkan sinkron; 1000px cukup tajam untuk dipindai penghuni.
      const tipe = file.type;
      if (tipe !== "image/jpeg" && tipe !== "image/png" && tipe !== "image/webp") {
        throw new Error("Gambar QRIS harus berupa JPG, PNG, atau WebP maksimal 5 MB.");
      }
      if (file.size === 0 || file.size > 5 * 1024 * 1024) {
        throw new Error("Gambar QRIS harus berupa JPG, PNG, atau WebP maksimal 5 MB.");
      }
      const { dataBase64, contentType } = await compressImage(file);
      const res = await api.uploadPhoto({ dataBase64, contentType });
      queryClient.setQueryData(["kos", role], (old: WorkspaceResponse | undefined) =>
        old ? { ...old, fotoUrls: { ...old.fotoUrls, [res.key]: res.url } } : old,
      );
      return res;
    },
    toast,
    periodeTampil: periodePilihan && daftarPeriode(state).includes(periodePilihan) ? periodePilihan : state.period,
    setPeriodeTampil: setPeriodePilihan,
    setSheet,
    goTab: (t) => {
      if (t === "tagihan" || t === "komplain") { setKamarTab(t); setTab("kamar"); }
      else setTab(t);
      scrollKeAtas();
    },
    openTenantView: (tenantId) => {
      const first = state.tenants.find((t) => t.aktif);
      if (!tenantId && !first) {
        toast("Belum ada penghuni aktif. Isi kamar dulu, lalu link penghuni bisa dibuka.");
        return;
      }
      setSheet(null);
      setTenantViewId(tenantId ?? first?.id ?? null);
    },
    confirm: (title, body, label, fn) => setSheet({ kind: "confirm", title, body, label, fn }),
  };

  const notifCount =
    state.payments.filter((pay) => pay.status === "menunggu" || pay.status === "perluDicek").length +
    state.tickets.filter((t) => t.status !== "selesai" && daysBetween(t.dibuat, state.today) > 2).length;
  const navItems: { tab: Tab; label: string; icon: ReactNode; badge?: number }[] = [
    { tab: "beranda", label: "Beranda", icon: <Home size={24} /> },
    { tab: "kamar", label: "Kamar", icon: <DoorClosed size={24} /> },
    { tab: "laporan", label: "Laporan", icon: <BarChart3 size={24} /> },
    { tab: "pengaturan", label: "Pengaturan", icon: <Settings size={24} /> },
  ];

  // Gerbang hanya tertutup untuk yang belum masuk, atau akun yang
  // ditangguhkan server. Belum punya peran di KamarKos — termasuk akun
  // yang nomornya tercatat sebagai penghuni di kos mana pun — bukan
  // alasan menolak login: sesudah masuk ia melengkapi profil kos dan
  // menjadi Pemilik.
  const akunDitangguhkan = Boolean(akun && akun.akunStatus === "suspended");
  if (!akun || akunDitangguhkan) {
    return (
      <>
        <LoginGate
          onAkun={applyAkun}
          onContoh={masukContoh}
          toast={toast}
          atribusi={atribusi}
          onAtribusiChange={setAtribusi}
          pesanAwal={akunPesan || (akunDitangguhkan
            ? "Akun Kasol ini sedang ditangguhkan. Hubungi tim Kasol untuk mengaktifkannya lagi."
            : "")}
        />
        {toastMsg ? (
          <div role="status" className="kk-toast fixed inset-x-[18px] bottom-safe-offset-6 z-[60] mx-auto max-w-[484px]">
            <span className="tic">{/gagal|tidak bisa|belum bisa|error/i.test(toastMsg) ? <AlertTriangle size={17} /> : <Check size={17} />}</span>
            <span>{toastMsg}</span>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[520px] bg-[var(--bg)]">
      <header className="sticky top-0 z-40 bg-[var(--bg)]/95 pt-safe backdrop-blur">
        <div className="appbar">
          <button
            type="button"
            className="prop"
            aria-label={`${state.kos.nama}, info properti`}
            onClick={() => setSheet({ kind: "propInfo" })}
          >
            <span className="avatar"><Home size={22} /></span>
            <span className="min-w-0">
              <b className="truncate">{state.kos.nama} <ChevronDown size={15} /></b>
              <span>{state.kos.alamat || periodLabel(state.period)}{pendingCount > 0 ? " · Menyimpan…" : ""}</span>
            </span>
          </button>
          <div className="sp" />
          <button
            type="button"
            className="iconbtn"
            aria-label={notifCount ? `Pemberitahuan, ${notifCount} perlu tindakan` : "Pemberitahuan"}
            onClick={() => c.goTab("tagihan")}
          >
            <Bell size={22} />
            {notifCount ? <span className="bdg">{notifCount}</span> : null}
          </button>
          <button
            type="button"
            className="iconbtn"
            aria-label="Pengaturan"
            onClick={() => c.goTab("pengaturan")}
          >
            <Settings size={22} />
          </button>
        </div>
      </header>

      <main className="screen">
        {syncInfo && (syncInfo.phase === "pending" || syncInfo.phase === "error") ? (
          <div className="warnbox" role="alert">
            <AlertTriangle size={19} />
            <span className="min-w-0 flex-1">
              {syncInfo.message}
              <button
                type="button"
                className="mt-2 flex min-h-11 items-center gap-2 rounded-xl bg-[var(--surface)] px-4 font-bold text-[var(--accent)]"
                onClick={() => void runSync(true)}
              >
                <RefreshCw size={17} /> Sinkronkan sekarang
              </button>
            </span>
          </div>
        ) : syncInfo?.phase === "syncing" ? (
          <div className="warnbox" role="status">
            <RefreshCw size={19} className="animate-spin" />
            <span>Menyinkronkan data kos ke Akun Kasol…</span>
          </div>
        ) : null}
        {tab === "pengaturan" ? (
          <Pengaturan c={c} />
        ) : tab === "beranda" ? (
          <Beranda c={c} />
        ) : tab === "kamar" ? (
          <KamarPage c={c} kamarTab={kamarTab} setKamarTab={setKamarTab} />
        ) : (
          <Laporan c={c} />
        )}
      </main>

      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-40 pb-safe">
        <div className="bottomnav mx-auto max-w-[520px]">
          {navItems.map((item) => {
            const active = tab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                onClick={() => c.goTab(item.tab)}
                className={active ? "on" : ""}
              >
                {item.icon}
                {item.label}
                {item.badge ? <span className="bdg">{item.badge}</span> : null}
              </button>
            );
          })}
        </div>
      </nav>

      {sheet ? <SheetHost c={c} sheet={sheet} /> : null}
      {role === "penghuni" && state.tenants[0] ? (
        <TenantView c={c} tenantId={state.tenants[0].id} onClose={() => confirmKeluarAkunKasol(c)} />
      ) : tenantViewId ? (
        <TenantView c={c} tenantId={tenantViewId} onClose={() => setTenantViewId(null)} />
      ) : null}
      {onboarding ? (
        <Onboarding
          pemilikAkun={contoh
            ? { nama: "Bu Ratna [CONTOH]", wa: state.kos.waPemilik, contoh: true }
            : akun && akun.kosRole !== "penjaga"
              ? { nama: akun.nama.trim(), wa: akun.wa, contoh: false }
              : null}
          replacing={state.kos.nama}
          onClose={() => setOnboarding(false)}
          onCreate={async (next) => {
            // Kos lama TIDAK dihapus dulu: createKos membuktikan kos
            // baru di server, baru menimpa workspace lokal. Gagal di
            // tengah = kos lama + isian wizard sama-sama utuh.
            const hasil = await createKos(next);
            if (hasil.ok) {
              setOnboarding(false);
              setTab("beranda");
              setKamarTab("kamar");
            }
            return hasil;
          }}
        />
      ) : null}

      {toastMsg ? (
        <div role="status" className="kk-toast fixed inset-x-[18px] bottom-safe-offset-24 z-[60] mx-auto max-w-[484px]">
          <span className="tic">{/gagal|tidak bisa|belum bisa|error/i.test(toastMsg) ? <AlertTriangle size={17} /> : <Check size={17} />}</span>
          <span>{toastMsg}</span>
        </div>
      ) : null}
    </div>
  );
}


/**
 * Chip atribusi referral: kode pengundang yang sedang nempel (dari
 * link ?ref= atau ganti manual), berlaku 30 hari klik terakhir.
 * Terlihat di gerbang masuk/daftar dan modal isi saldo (satu tempat
 * pengelolaan kode; kartu pintasannya di Pengaturan dihapus 21 Des 2026
 * atas perintah Amin karena sudah ada di modal saldo);
 * bisa diganti manual (masa 30 hari mulai lagi) dan dihapus. Semua
 * kontrol custom, tanpa dialog bawaan browser.
 */
function AtribusiChip({
  atribusi,
  onChange,
  toast,
  tampilKosong = false,
}: {
  atribusi: AtribusiReferral | null;
  onChange: (a: AtribusiReferral | null) => void;
  toast?: (msg: string) => void;
  /** Tampilkan juga jalan menambah kode manual saat belum ada atribusi. */
  tampilKosong?: boolean;
}) {
  const [mode, setMode] = useState<"tampil" | "ganti" | "hapus">("tampil");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!atribusi && !tampilKosong && mode === "tampil") return null;

  const simpan = async () => {
    const code = normalisasiKodePengundang(draft);
    if (!code) {
      setError("Kode pengundang tidak terbaca. Periksa lagi tulisannya, mis. MKS-ABC123.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const a = await simpanAtribusi(code, "manual");
      // Sedang masuk: ikat juga ke akun di server (klik terakhir
      // menang); belum masuk, pengikatan menyusul sesudah login.
      void kasolIkatAtribusi(a).catch(() => undefined);
      onChange(a);
      setMode("tampil");
      setDraft("");
      toast?.(`Kode pengundang ${a.code} tersimpan, berlaku 30 hari.`);
    } catch {
      setError("Kode pengundang belum bisa disimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  };
  const hapus = async () => {
    setBusy(true);
    setError("");
    try {
      await hapusAtribusi();
      // Penghapusan manual dihormati juga di server terikat akun.
      void kasolHapusAtribusiServer().catch(() => undefined);
      onChange(null);
      setMode("tampil");
      toast?.("Kode pengundang dihapus.");
    } catch {
      setError("Kode pengundang belum bisa dihapus. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  if (mode === "ganti" || (!atribusi && tampilKosong && mode !== "tampil")) {
    return (
      <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-3">
        <label htmlFor="kode-pengundang-chip" className="flex items-center gap-2 text-[13px] font-bold">
          <Percent size={16} className="shrink-0 text-[var(--brand-d)]" />
          {atribusi ? "Ganti kode pengundang" : "Kode pengundang"}
        </label>
        <div className="flex gap-2.5 pt-2.5">
          <input
            id="kode-pengundang-chip"
            aria-label="Kode pengundang baru"
            className={`${inputCls} min-w-0 flex-1 uppercase`}
            placeholder="Mis. MKS-ABC123"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={64}
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") void simpan(); }}
          />
          <button
            type="button"
            className="btn soft h-[52px] shrink-0 px-4"
            aria-label="Simpan kode pengundang"
            disabled={busy}
            onClick={() => void simpan()}
          >
            {busy ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
        {error ? <p className="pt-2 text-sm font-semibold text-[var(--red)]" role="alert">{error}</p> : null}
        <button
          type="button"
          className="min-h-[48px] px-1 text-[13px] font-bold text-[var(--dim)]"
          aria-label="Batal ganti kode pengundang"
          disabled={busy}
          onClick={() => { setMode("tampil"); setDraft(""); setError(""); }}
        >
          Batal
        </button>
      </div>
    );
  }

  if (!atribusi) {
    return (
      <button
        type="button"
        className="flex w-full items-center gap-2.5 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-left"
        aria-label="Tambah kode pengundang"
        onClick={() => { setDraft(""); setError(""); setMode("ganti"); }}
      >
        <Percent size={18} className="shrink-0 text-[var(--brand-d)]" />
        <span className="min-w-0 flex-1">
          <b className="block text-sm">Punya kode pengundang?</b>
          <span className="block text-xs font-medium text-[var(--dim)]">
            Tambahkan di sini, atau buka link undangan berkode — kodenya nempel 30 hari.
          </span>
        </span>
        <ChevronRight size={19} className="shrink-0 text-[var(--dim)]" />
      </button>
    );
  }

  const sisa = sisaHariAtribusi(atribusi);
  return (
    <div
      className="rounded-2xl px-4 py-3"
      style={{ background: "var(--green-bg)" }}
      role="status"
      aria-label={`Kode pengundang ${atribusi.code} berlaku sampai ${tgl(atribusi.expiresAt.slice(0, 10))}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[var(--card)] text-[var(--green)]">
          <Percent size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-sm">Kode pengundang: {atribusi.code}</b>
          <span className="block text-xs font-medium leading-relaxed text-[var(--dim)]">
            Nempel otomatis untuk isi saldo · berlaku s.d. {tgl(atribusi.expiresAt.slice(0, 10))}
            {sisa > 0 ? ` (${sisa} hari lagi)` : ""}
          </span>
        </span>
      </div>
      {mode === "hapus" ? (
        <div className="pt-3">
          <p className="text-[13px] font-semibold leading-relaxed">
            Hapus kode pengundang {atribusi.code}? Kode ini tidak dipakai lagi untuk isi saldo berikutnya.
          </p>
          {error ? <p className="pt-2 text-sm font-semibold text-[var(--red)]" role="alert">{error}</p> : null}
          <div className="flex gap-2.5 pt-2.5">
            <button
              type="button"
              className="btn soft h-[48px] flex-1"
              style={{ outline: "2px solid var(--red)", color: "var(--red)" }}
              aria-label="Ya, hapus kode pengundang"
              disabled={busy}
              onClick={() => void hapus()}
            >
              {busy ? "Menghapus…" : "Ya, hapus"}
            </button>
            <button
              type="button"
              className="btn soft h-[48px] flex-1"
              aria-label="Batal hapus kode pengundang"
              disabled={busy}
              onClick={() => { setMode("tampil"); setError(""); }}
            >
              Batal
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2.5 pt-3">
          <button
            type="button"
            className="btn soft h-[48px] flex-1"
            aria-label="Ganti kode pengundang"
            onClick={() => { setDraft(atribusi.code); setError(""); setMode("ganti"); }}
          >
            <Pencil size={16} /> Ganti
          </button>
          <button
            type="button"
            className="btn soft h-[48px] flex-1"
            style={{ outline: "2px solid var(--red)", color: "var(--red)" }}
            aria-label="Hapus kode pengundang"
            onClick={() => { setError(""); setMode("hapus"); }}
          >
            <Trash2 size={16} /> Hapus
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Gerbang pertama KamarKos: dua jalur jelas — sudah punya Akun Kasol
 * masuk, belum punya daftar (nama, WA, PIN) lalu langsung masuk.
 * Semua Akun Kasol bisa login di semua aplikasi kasol; peran di
 * KamarKos diperiksa sesudah masuk, dan yang belum punya peran
 * diarahkan melengkapi profil kos untuk menjadi Pemilik. Tanpa sesi,
 * aplikasi di belakangnya tidak dirender sama sekali.
 */
function LoginGate({
  onAkun,
  onContoh,
  toast,
  pesanAwal = "",
  atribusi,
  onAtribusiChange,
}: {
  onAkun: (access: KasolAccess | null) => void;
  onContoh: () => void;
  toast: (msg: string) => void;
  pesanAwal?: string;
  atribusi: AtribusiReferral | null;
  onAtribusiChange: (a: AtribusiReferral | null) => void;
}) {
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState(pesanAwal);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const perluTaut = googlePerluTaut();

  const masukGoogle = async () => {
    setError("");
    setGoogleBusy(true);
    try {
      await mulaiGoogle("masuk");
      // Sukses = browser pindah ke Google; tombol tetap nonaktif.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Masuk dengan Google belum bisa dimulai. Coba lagi sebentar.");
      setGoogleBusy(false);
    }
  };

  const submit = async () => {
    setError("");
    if (mode === "daftar" && !nama.trim()) { setError("Isi nama dulu."); return; }
    if (!validWa(wa)) { setError("Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890."); return; }
    if (!validPin(pin)) { setError("PIN harus 6 digit angka."); return; }
    setBusy(true);
    try {
      if (mode === "daftar") await kasolRegister(wa, pin, nama);
      const access = await kasolLogin(wa, pin);
      // Google menunggu ditautkan: buat token dari sesi WA ini lalu
      // OAuth Google untuk menebusnya (bukti dua sisi).
      const taut = await lanjutTautSesudahWa();
      if (taut.redirect) {
        toast("Sudah masuk. Mengalihkan ke Google untuk menautkan akun…");
        return;
      }
      if (taut.pesan) toast(taut.pesan);
      onAkun(access);
      toast(access.kosRole === "penghuni"
        ? "Kamu masuk sebagai penghuni. Tagihan dan deposit kamarmu tampil di sini."
        : access.hasAccess
          ? `Kamu masuk sebagai ${access.kosRole ?? "pemilik"}.`
          : "Kamu sudah masuk. Lengkapi profil kos di bawah lalu tekan Simpan pengaturan — sesudah itu kamu jadi Pemilik KamarKos.");
    } catch (err) {
      const e = err as Error & { status?: number; code?: string };
      if (mode === "daftar" && (e.status === 409 || e.code === "already_registered")) {
        setMode("masuk");
        setError("Nomor ini sudah punya Akun Kasol. Masuk saja dengan PIN kamu.");
      } else {
        setError(e.message || "Gagal. Coba lagi.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col bg-[var(--bg)]">
      <div
        className="px-[18px] pb-12 pt-safe"
        style={{ background: "linear-gradient(160deg,#0e7c66,#0a5c4c)", borderRadius: "0 0 28px 28px" }}
      >
        <div className="flex items-center gap-3 pt-4">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-white">
            <Home size={26} />
          </span>
          <span className="text-white">
            <b className="block text-[19px] leading-tight">KamarKos</b>
            <span className="text-[13px] font-semibold text-white/80">by Kasol</span>
          </span>
        </div>
        <h1 className="mt-4 text-[27px] font-extrabold leading-tight text-white">
          Masuk dulu, kosmu menunggu
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-white/85">
          Satu Akun Kasol untuk semua aplikasi Kasol. Pemilik dan penjaga masuk dengan nomor WhatsApp dan PIN 6 digit.
        </p>
      </div>

      <div className="flex-1 px-[18px] pb-safe-offset-8">
        <div className="card -mt-10 space-y-3" style={{ padding: 20 }}>
          <Segmented
            ariaLabel="Masuk atau daftar Akun Kasol"
            value={mode}
            onChange={(m) => { setMode(m); setError(""); }}
            options={[
              { value: "masuk", label: "Masuk" },
              { value: "daftar", label: "Daftar" },
            ]}
          />
          {mode === "daftar" ? (
            <Field label="Nama">
              <input className={inputCls} value={nama} maxLength={80} autoComplete="name"
                aria-label="Nama" placeholder="Nama pemilik kos" onChange={(e) => setNama(e.target.value)} />
            </Field>
          ) : null}
          <Field label="Nomor WhatsApp">
            <input className={inputCls} value={wa} inputMode="tel" autoComplete="tel" maxLength={20}
              aria-label="Nomor WhatsApp" placeholder="0812 3456 7890" onChange={(e) => setWa(e.target.value)} />
          </Field>
          <Field label="PIN 6 digit" hint="PIN yang sama dipakai di aplikasi Kasol lain. Jangan bagikan ke siapa pun.">
            <input className={inputCls} value={pin} inputMode="numeric" type="password" maxLength={6}
              autoComplete={mode === "daftar" ? "new-password" : "current-password"}
              aria-label="PIN 6 digit" placeholder="••••••"
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => { if (e.key === "Enter") void submit(); }} />
          </Field>
          {error ? (
            <div className="warnbox" role="alert"><AlertTriangle size={19} /><span>{error}</span></div>
          ) : null}
          <PrimaryBtn onClick={() => void submit()} disabled={busy}>
            {busy ? "Memproses…" : mode === "daftar" ? "Daftar Akun Kasol" : "Masuk"}
          </PrimaryBtn>
          <p className="text-center text-[13px] leading-relaxed text-[var(--dim)]">
            {mode === "masuk"
              ? "Belum punya Akun Kasol? Ketuk Daftar di atas, cukup nama, nomor WhatsApp, dan PIN."
              : "Sudah punya Akun Kasol dari aplikasi Kasol lain? Ketuk Masuk, tidak perlu daftar lagi."}
          </p>
          <PemisahAtau />
          <TombolGoogle onClick={() => void masukGoogle()} disabled={googleBusy || busy} />
          <p className="text-center text-[13px] leading-relaxed text-[var(--dim)]">
            {perluTaut
              ? PESAN_GOOGLE_BELUM_TERTAUT
              : mode === "daftar"
                ? "Baru pertama kali? Google saja belum cukup — sesudah memilih akun Google kamu tetap melengkapi nomor WhatsApp + PIN supaya akunmu satu."
                : "Google hanya cara masuk tambahan ke Akun Kasol yang sama. Belum tertaut? Masuk WhatsApp + PIN dulu, Google ditautkan otomatis."}
          </p>
          {atribusi ? (
            <AtribusiChip atribusi={atribusi} onChange={onAtribusiChange} toast={toast} />
          ) : null}
          {mode === "daftar" ? <LegalLinks lead="Dengan mendaftar, kamu menyetujui" /> : null}
          <button type="button" className="btn soft block" aria-label="Lihat contoh Kos Melati"
            onClick={onContoh}>
            Lihat contoh “Kos Melati” [CONTOH] tanpa masuk
          </button>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-[var(--dim)]">
          <ShieldCheck size={15} /> Sesi tersimpan di perangkat ini. Keluar kapan pun dari Pengaturan.
        </p>
      </div>
    </div>
  );
}

function Welcome({ onStart, syncInfo, akun, onPeriksaUlang, onKeluar, atribusi, onAtribusiChange }: {
  onStart: () => void;
  syncInfo: SyncOutcome | null;
  akun: KasolAccess | null;
  onPeriksaUlang: () => void;
  onKeluar: () => void;
  atribusi: AtribusiReferral | null;
  onAtribusiChange: (a: AtribusiReferral | null) => void;
}) {
  const [yakinBuatBaru, setYakinBuatBaru] = useState(false);
  const memeriksa = !syncInfo || syncInfo.phase === "syncing";
  const gagalPeriksa = syncInfo?.phase === "pending" || syncInfo?.phase === "error";
  const jenisKosong = syncInfo?.phase === "kosong" ? syncInfo.kosongInfo?.jenis : undefined;
  const peranLain = akun?.kosRole === "penjaga" || akun?.kosRole === "penghuni";
  // Buat baru hanya langsung untuk yang terbukti belum membership.
  // Keadaan lain (owner tapi kosong, records tanpa properti, katalog
  // tak terbaca, pemeriksaan gagal) wajib periksa ulang / konfirmasi
  // yakin dulu — membuat baru bisa menimpa kos dari perangkat lain.
  const bolehBuatLangsung = jenisKosong === "belum-membership";
  const perluPeringatan = !memeriksa && !peranLain && !bolehBuatLangsung;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col bg-[var(--bg)] px-4 pb-safe-offset-8 pt-safe">
      <div className="flex flex-1 flex-col justify-center py-10">
        <p className="text-sm font-extrabold text-[var(--accent)]">KamarKos <span className="font-semibold text-[var(--dim)]">by Kasol</span></p>
        <h1 className="mt-3 text-[32px] font-extrabold leading-tight">Kelola kos tanpa jadi detektif transfer.</h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--dim)]">
          Catat kamar dan penghuni, terbitkan tagihan, terima bukti bayar, dan pantau komplain dari satu tempat.
        </p>
        {peranLain ? (
          <div className="warnbox mt-6" role="alert">
            <AlertTriangle size={19} />
            <span>
              {akun?.kosRole === "penghuni"
                ? "Akun ini tercatat sebagai penghuni, tapi data kamarmu belum terbaca di perangkat ini. Periksa ulang, atau keluar dan masuk dengan akun yang benar."
                : "Akun ini tercatat sebagai penjaga, tapi data kos pemilik belum terbaca di perangkat ini. Periksa ulang, atau keluar dan masuk dengan akun yang benar."}
            </span>
          </div>
        ) : perluPeringatan ? (
          <div className="warnbox mt-6" role="alert">
            <AlertTriangle size={19} />
            <span>{syncInfo?.message}</span>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {[
              ["Tagihan jelas dari kamar mana", "Setiap penghuni transfer nominal yang berbeda tipis, jadi pembayaran langsung ketahuan."],
              ["Pengingat WhatsApp siap kirim", "Pesan sopan sudah terisi, kamu tinggal ketuk kirim."],
              ["Komplain tidak tenggelam", "Setiap laporan jadi tiket dengan status dan penanggung jawab."],
            ].map(([title, body]) => (
              <div key={title} className="flex gap-3 rounded-2xl bg-[var(--surface)] p-4 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Check size={20} />
                </span>
                <div>
                  <p className="font-bold">{title}</p>
                  <p className="mt-0.5 text-sm text-[var(--dim)]">{body}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {atribusi ? (
        <div className="mb-4">
          <AtribusiChip atribusi={atribusi} onChange={onAtribusiChange} />
        </div>
      ) : null}
      {memeriksa ? (
        <>
          <PrimaryBtn onClick={onPeriksaUlang} disabled>
            Memeriksa data di Akun Kasol…
          </PrimaryBtn>
          <p className="mt-3 text-center text-xs text-[var(--dim)]">
            Kalau akunmu sudah punya data kos, datanya akan muncul di sini.
          </p>
        </>
      ) : peranLain ? (
        <>
          <PrimaryBtn onClick={onPeriksaUlang}>
            <RefreshCw size={18} /> Periksa ulang
          </PrimaryBtn>
          <div className="mt-3">
            <GhostBtn onClick={onKeluar}>Keluar akun</GhostBtn>
          </div>
        </>
      ) : bolehBuatLangsung ? (
        <>
          <PrimaryBtn onClick={onStart}>Buat kos saya</PrimaryBtn>
          <p className="mt-3 text-center text-xs text-[var(--dim)]">
            Sekitar 3 menit. Kamar dan penghuni bisa dilengkapi menyusul.
          </p>
        </>
      ) : (
        <>
          <PrimaryBtn onClick={onPeriksaUlang}>
            <RefreshCw size={18} /> {gagalPeriksa ? "Sinkronkan sekarang" : "Periksa ulang"}
          </PrimaryBtn>
          {yakinBuatBaru ? (
            <div className="mt-3 space-y-3">
              <p className="text-center text-sm font-semibold text-[var(--red)]" role="alert">
                Membuat kos baru bisa menimpa data kos lama akun ini. Lanjutkan hanya kalau kamu yakin belum pernah membuat kos dengan akun ini.
              </p>
              <GhostBtn onClick={onStart}>Saya yakin — buat kos baru</GhostBtn>
              <GhostBtn onClick={() => setYakinBuatBaru(false)}>Batal</GhostBtn>
            </div>
          ) : (
            <div className="mt-3">
              <GhostBtn onClick={() => setYakinBuatBaru(true)}>
                Saya yakin belum pernah membuat kos — buat baru
              </GhostBtn>
            </div>
          )}
        </>
      )}
    </div>
  );
}

async function compressImage(file: File): Promise<{ dataBase64: string; contentType: "image/jpeg" }> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("Foto tidak bisa dibaca. Pakai foto JPG/PNG yang jelas, minimal sekitar 300×300 piksel.");
  if (bitmap.width < 200 || bitmap.height < 200) throw new Error(`Foto terlalu kecil (${bitmap.width}×${bitmap.height} piksel). Pakai foto minimal sekitar 300×300 piksel supaya terbaca.`);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx2d = canvas.getContext("2d");
  if (!ctx2d) throw new Error("Foto tidak bisa diproses.");
  ctx2d.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  return { dataBase64: dataUrl.split(",")[1] ?? "", contentType: "image/jpeg" };
}

/** Konfirmasi bukti satu ketuk lewat operasi server atomik. */
function confirmPayment(c: C, payment: Payment): Promise<boolean> {
  return c.serverOp(
    () => api.confirmPayment({ paymentId: payment.id, role: c.role, viewRole: c.role }),
    `Pembayaran ${roomOf(c.state, payment.roomId)?.nama ?? ""} terkonfirmasi.`,
  );
}

function rejectPayment(c: C, payment: Payment): Promise<boolean> {
  return c.serverOp(
    () => api.rejectPayment({ paymentId: payment.id, role: c.role, viewRole: c.role }),
    "Bukti ditolak. Tagihan kembali belum lunas.",
  );
}

function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="secttl">
      <h3>{children}</h3>
      {action}
    </div>
  );
}

function SearchInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative mb-3">
      <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--faint)]" />
      <input
        aria-label={label}
        className={`${inputCls} !bg-[var(--card)] shadow-[var(--shadow)]`}
        style={{ paddingLeft: 44 }}
        value={value}
        placeholder={label}
        onChange={(e) => onChange(e.target.value)}
      />
      {value ? (
        <button
          type="button"
          aria-label="Hapus pencarian"
          onClick={() => onChange("")}
          className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--mut)]"
        >
          <X size={18} />
        </button>
      ) : null}
    </div>
  );
}

function EmptyState({
  title, body, actionLabel, onAction,
}: {
  title: string; body: string; actionLabel?: string; onAction?: () => void;
}) {
  return (
    <div className="card">
      <div className="empty">
        <div className="eic"><Home size={28} /></div>
        <b>{title}</b>
        <p>{body}</p>
        {actionLabel && onAction ? (
          <button type="button" onClick={onAction} className="btn primary mt-4">
            <Plus size={19} /> {actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function BillRow({ c, bill }: { c: C; bill: Bill; showAction?: boolean }) {
  const room = roomOf(c.state, bill.roomId);
  const tenant = tenantOf(c.state, bill.tenantId);
  const telat = isTelat(c.state, bill);
  const status = telat ? "telat" : bill.status;
  return (
    <button
      type="button"
      onClick={() => c.setSheet({ kind: "bill", billId: bill.id })}
      className="rowitem"
      aria-label={`Tagihan kamar ${room?.nama ?? ""} ${tenant?.nama ?? ""} ${telat ? "telat" : BILL_STATUS_LABEL[bill.status]}`}
    >
      <span className="ava" style={{ background: avaColor(room?.nama ?? "") }}>{initials(tenant?.nama ?? "?")}</span>
      <span className="tx">
        <b>{tenant?.nama ?? "-"} · {room?.nama ?? ""}</b>
        <span>{bill.period !== c.state.period ? `${periodLabel(bill.period)} · ` : ""}{dueText(c.state, bill)}</span>
      </span>
      <span className="rt">
        <b>{rp(bill.total)}</b>
        <Badge tone={statusTone(status)}>{telat ? `Telat ${daysBetween(bill.jatuhTempo, c.state.today)} hari` : BILL_STATUS_LABEL[bill.status]}</Badge>
      </span>
    </button>
  );
}

function PaymentQueueCard({ c, payment }: { c: C; payment: Payment }) {
  const [busy, setBusy] = useState(false);
  const room = roomOf(c.state, payment.roomId);
  const tenant = tenantOf(c.state, payment.tenantId);
  const bill = c.state.bills.find((b) => b.id === payment.billId);
  const foto = payment.buktiKey ? c.fotoUrls[payment.buktiKey] : null;
  const isCheck = payment.status === "perluDicek";
  const sisa = bill ? sisaOf(c.state, bill) : 0;
  const metodeLabel = payment.metode === "qris" ? "QRIS" : payment.metode === "tunai" ? "Tunai" : "Transfer";
  return (
    <article className={`proof-card ${isCheck ? "cek" : ""}`}>
      <div className="proof-head">
        <span className="ava" style={{ background: avaColor(room?.nama ?? "") }}>{initials(tenant?.nama ?? "?")}</span>
        <span className="tx">
          <b>{tenant?.nama ?? "-"} · Kamar {room?.nama ?? ""}</b>
          <span>Tagihan {bill ? `${periodLabel(bill.period)} · ${rp(bill.total)}` : "-"} · jatuh tempo {bill ? tgl(bill.jatuhTempo) : "-"}</span>
        </span>
        <Badge tone={isCheck ? "violet" : "blue"}>{isCheck ? "Perlu dicek" : "Bukti masuk"}</Badge>
      </div>
      {foto ? (
        <img src={foto} alt={`Bukti pembayaran kamar ${room?.nama ?? ""}`} className="mb-3 max-h-56 w-full rounded-[14px] object-cover" />
      ) : (
        <div className="receipt">
          <div className="rbank">Bukti {metodeLabel.toLowerCase()}</div>
          <div className="ramt">{rp(payment.jumlah)}</div>
          <div className="rmeta">
            Dari {tenant?.nama ?? "-"}<br />
            {tgl(payment.tanggal)} · {payment.dicatatOleh}
            {payment.catatan ? <><br />{payment.catatan}</> : null}
          </div>
        </div>
      )}
      <div className={`ai-note ${isCheck ? "violet" : ""}`}>
        {isCheck ? <Eye size={18} /> : <Sparkles size={18} />}
        <span>
          {isCheck
            ? <>Nominal <b>{rp(payment.jumlah)}</b> tidak sama dengan sisa tagihan{bill ? <> <b>{rp(sisa)}</b></> : null}. Cocokkan dulu dengan mutasi rekening sebelum diterima.</>
            : <>Nominal unik cocok dengan sisa tagihan{bill ? <> <b>{rp(sisa)}</b></> : null}. Tinggal ketuk Benar setelah uangnya masuk.</>}
        </span>
      </div>
      {c.role !== "pemilik" ? (
        <p className="text-sm text-[var(--dim)]">Bukti ini menunggu pemilik memeriksa mutasi rekening. Penjaga tidak bisa mengonfirmasi bukti transfer/QRIS.</p>
      ) : (
      <div className="btnrow">
        <button
          type="button"
          disabled={busy}
          onClick={() => c.confirm("Tolak bukti ini?", "Tagihan penghuni kembali belum lunas dan penghuni perlu mengirim bukti yang benar.", "Ya, tolak", () => { setBusy(true); void rejectPayment(c, payment).finally(() => setBusy(false)); })}
          className="btn ghost sm"
          aria-label={`Tolak bukti ${tenant?.nama ?? ""}`}
        >
          {isCheck ? "Bukan pembayaran ini" : "Tolak"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => { setBusy(true); void confirmPayment(c, payment).finally(() => setBusy(false)); }}
          className="btn primary sm"
          aria-label={`Benar, konfirmasi pembayaran ${tenant?.nama ?? ""} kamar ${room?.nama ?? ""}`}
        >
          <Check size={18} /> {busy ? "Menyimpan…" : payment.jumlah >= sisa ? (isCheck ? "Terima, tandai lunas" : "Benar, lunas") : "Terima pembayaran"}
        </button>
      </div>
      )}
    </article>
  );
}

// Pemilih periode (QA-11): tagihan bulan depan yang sudah terbit tidak
// menyembunyikan tunggakan bulan berjalan — semua periode bisa dibuka.
function PeriodePicker({ c }: { c: C }) {
  const daftar = daftarPeriode(c.state);
  if (daftar.length < 2) return null;
  return (
    <div className="chiprow" role="group" aria-label="Pilih periode tagihan" style={{ marginBottom: 10 }}>
      {daftar.map((p) => (
        <Chip key={p} active={c.periodeTampil === p} onClick={() => c.setPeriodeTampil(p)}>
          {periodLabel(p)}{p === c.state.period ? " · berjalan" : ""}
        </Chip>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Beranda
function Beranda({ c }: { c: C }) {
  const periode = c.periodeTampil;
  const s = summarize(c.state, periode);
  const lama = tunggakanLama(c.state, periode);
  const activeRooms = c.state.rooms.filter((r) => !r.archived);
  const activeTenants = c.state.tenants.filter((t) => t.aktif);
  const billsThisPeriod = c.state.bills.filter((b) => b.period === periode);
  const totalTagihan = billsThisPeriod.reduce((sum, b) => sum + b.total, 0);
  const lunasCount = billsThisPeriod.filter((b) => b.status === "lunas").length;
  const pct = totalTagihan ? Math.min(100, Math.round((s.pemasukan / totalTagihan) * 100)) : 0;
  const bulan = periodLabel(periode).split(" ")[0] ?? "";
  const namaSapa = c.akun?.nama || "Akun Kasol";
  const rank: Record<string, number> = { telat: 0, perluDicek: 1, menunggu: 2, sebagian: 3, belum: 4, lunas: 5 };
  const belumBayar = [...s.belumBayar].sort(
    (a, b) => (rank[isTelat(c.state, a) ? "telat" : a.status] ?? 9) - (rank[isTelat(c.state, b) ? "telat" : b.status] ?? 9),
  );
  const openTickets = c.state.tickets.filter((t) => t.status !== "selesai");
  const adaVerifikasi = s.menunggu.length + s.perluDicek.length > 0;
  return (
    <div>
      <div className="greet">
        <h2>Halo, {namaSapa}</h2>
        <p>{hariTanggal(c.state.today)} · ini ringkasan kos hari ini</p>
      </div>
      <PeriodePicker c={c} />
      <section aria-label="Ringkasan bulan ini" className="hero">
        <div className="lbl">PEMASUKAN {bulan.toUpperCase()} SAMPAI HARI INI</div>
        <div className="big">{rp(s.pemasukan)}</div>
        <div className="of">
          dari total tagihan {rp(totalTagihan)} · {lunasCount} dari {s.terisi} kamar terisi sudah lunas
        </div>
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <div className="hrow"><span>{pct}% terkumpul</span><span>Belum masuk {rp(s.tunggakan)}{lama > 0 ? ` (termasuk tunggakan lama ${rp(lama)})` : ""}</span></div>
        <div className="stats">
          <div className="stat">
            <b>{s.terisi}/{s.totalKamar} kamar</b>
            <span>Terisi · okupansi {s.totalKamar ? Math.round((s.terisi / s.totalKamar) * 100) : 0}%</span>
          </div>
          <div className="stat">
            <b>{c.role === "penjaga" ? "Terkunci" : rp(s.laba)}</b>
            <span>Laba bersih sementara</span>
          </div>
        </div>
      </section>

      {activeRooms.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Mulai dari kamar pertama"
            body="Tambahkan kamar-kamarmu, lalu isi penghuninya. Tagihan bisa diterbitkan setelah itu."
            actionLabel="Tambah kamar"
            onAction={() => c.setSheet({ kind: "roomForm", roomId: null })}
          />
        </div>
      ) : activeTenants.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="Kamar siap, penghuni belum ada"
            body="Pilih kamar kosong di papan kamar, lalu ketuk Isi penghuni."
            actionLabel="Lihat papan kamar"
            onAction={() => c.goTab("kamar")}
          />
        </div>
      ) : billsThisPeriod.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={`Tagihan ${periodLabel(periode)} belum terbit`}
            body="Terbitkan tagihan untuk penghuni aktif. Setiap tagihan langsung punya nominal uniknya sendiri."
            actionLabel="Terbitkan tagihan"
            onAction={() => c.setSheet({ kind: "issueBills" })}
          />
        </div>
      ) : null}

      <SectionTitle>Verifikasi pembayaran</SectionTitle>
      {!adaVerifikasi ? (
        <div className="card">
          <div className="empty">
            <div className="eic"><Check size={28} /></div>
            <b>Semua beres</b>
            <p>Tidak ada bukti pembayaran yang menunggu verifikasi.</p>
          </div>
        </div>
      ) : (
        <div>
          {s.menunggu.map((pay) => {
            const room = roomOf(c.state, pay.roomId);
            const tenant = tenantOf(c.state, pay.tenantId);
            const bill = c.state.bills.find((b) => b.id === pay.billId);
            return (
              <button key={pay.id} type="button" className="action-card" onClick={() => c.goTab("tagihan")}
                aria-label={`Bukti transfer ${tenant?.nama ?? ""} cocok, buka antrean bukti`}>
                <span className="aic blue"><Sparkles size={24} /></span>
                <span className="tx">
                  <b>Bukti transfer {tenant?.nama ?? ""} cocok</b>
                  <span>Kamar {room?.nama ?? ""} · {bill ? rp(bill.total) : rp(pay.jumlah)} · nominal unik cocok, tinggal ketuk Benar</span>
                </span>
                <span className="chev"><ChevronRight size={20} /></span>
              </button>
            );
          })}
          {s.perluDicek.map((pay) => {
            const room = roomOf(c.state, pay.roomId);
            const tenant = tenantOf(c.state, pay.tenantId);
            return (
              <button key={pay.id} type="button" className="action-card" onClick={() => c.goTab("tagihan")}
                aria-label={`Bukti ${tenant?.nama ?? ""} perlu dicek, buka antrean bukti`}>
                <span className="aic violet"><Eye size={24} /></span>
                <span className="tx">
                  <b>Bukti {tenant?.nama ?? ""} perlu dicek</b>
                  <span>Kamar {room?.nama ?? ""} · nominal tidak cocok persis</span>
                </span>
                <span className="chev"><ChevronRight size={20} /></span>
              </button>
            );
          })}
        </div>
      )}

      <SectionTitle
        action={
          <button type="button" className="link" onClick={() => c.goTab("tagihan")}>
            Semua tagihan
          </button>
        }
      >
        Siapa belum bayar
      </SectionTitle>
      {billsThisPeriod.length === 0 && belumBayar.length === 0 ? (
        <EmptyNote>Belum ada tagihan bulan ini.</EmptyNote>
      ) : belumBayar.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="eic"><Check size={28} /></div>
            <b>Semua sudah bayar</b>
            <p>Tagihan {bulan} lunas semua.</p>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: "4px 16px" }}>
          {belumBayar.map((b) => (
            <BillRow key={b.id} c={c} bill={b} />
          ))}
        </div>
      )}

      {openTickets.length > 0 ? (
        <>
          <SectionTitle
            action={
              <button type="button" className="link" onClick={() => c.goTab("komplain")}>
                Semua tiket
              </button>
            }
          >
            Komplain yang menggantung
          </SectionTitle>
          <div className="card" style={{ padding: "4px 16px" }}>
            {openTickets.slice(0, 3).map((t) => (
              <TicketRow key={t.id} c={c} ticket={t} variant="desain" />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function TicketRow({ c, ticket, variant }: { c: C; ticket: Ticket; variant?: "baru" | "desain" }) {
  const room = roomOf(c.state, ticket.roomId);
  const tenant = ticket.tenantId ? tenantOf(c.state, ticket.tenantId) : undefined;
  const foto = ticket.fotoKey ? c.fotoUrls[ticket.fotoKey] : null;
  if (variant === "desain") {
    return (
      <button
        type="button"
        onClick={() => c.setSheet({ kind: "ticket", ticketId: ticket.id })}
        className="rowitem"
        aria-label={`Tiket ${ticket.judul} kamar ${room?.nama ?? ""} status ${ticket.status}`}
      >
        {foto ? (
          <img src={foto} alt={`Foto komplain ${ticket.judul}`} className="ava object-cover" />
        ) : (
          <span className="ava" style={{ background: "var(--amber-bg)", color: "var(--amber)" }}><Wrench size={22} /></span>
        )}
        <span className="tx">
          <b>{ticket.judul}</b>
          <span>Kamar {room?.nama ?? ""}{tenant ? ` · ${tenant.nama}` : ""} · {ageLabel(c.state, ticket.dibuat)}</span>
        </span>
        <Badge tone={statusTone(ticket.status)}>
          {ticket.status === "baru" ? "Baru" : ticket.status === "dikerjakan" ? "Dikerjakan" : "Selesai"}
        </Badge>
      </button>
    );
  }
  const age = daysBetween(ticket.dibuat, c.state.today);
  return (
    <button
      type="button"
      onClick={() => c.setSheet({ kind: "ticket", ticketId: ticket.id })}
      className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-[var(--surface)] px-4 py-3 text-left shadow-sm"
      aria-label={`Tiket ${ticket.judul} kamar ${room?.nama ?? ""} status ${ticket.status}`}
    >
      {foto ? (
        <img src={foto} alt={`Foto komplain ${ticket.judul}`} className="h-11 w-11 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] font-extrabold text-[var(--accent)]">
          {room?.nama ?? "?"}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{ticket.judul}</span>
        <span className="block text-xs text-[var(--dim)]">
          {ticket.kategori} · {tgl(ticket.dibuat)} ({age} hari) · {ticket.penanggungJawab}
        </span>
      </span>
      <Badge tone={statusTone(ticket.status)}>
        {ticket.status === "baru" ? "Baru" : ticket.status === "dikerjakan" ? "Dikerjakan" : "Selesai"}
      </Badge>
    </button>
  );
}

// ---------------------------------------------------------------- Kamar
// Halaman Kamar memakai versi aplikasi sekarang (pengecualian dari pemilik),
// bukan papan kamar desain referensi.
const ROOM_CARD_STYLE: Record<string, string> = {
  kosong: "bg-[var(--surface)] border-2 border-dashed border-[var(--border)]",
  lunas: "bg-[var(--green-soft)]",
  menunggu: "bg-[var(--yellow-soft)]",
  perluDicek: "bg-[var(--yellow-soft)]",
  sebagian: "bg-[var(--blue-soft)]",
  belum: "bg-[var(--red-soft)]",
  telat: "bg-[var(--red-soft)]",
  akanKeluar: "bg-[var(--accent-soft)]",
};

// Fasilitas kamar disimpan sebagai teks bebas dipisah koma (mis. "Kamar
// mandi dalam, AC"). Kata kuncinya dipetakan ke ikon untuk kartu kamar dan
// keterangan tipe kamar; fasilitas yang tidak dikenal tetap tampil dengan
// ikon centang dan nama aslinya.
type FasilitasKamar = { key: string; label: string; Icon: LucideIcon };

const FASILITAS_RULES: { key: string; label: string; Icon: LucideIcon; test: RegExp }[] = [
  { key: "km-dalam", label: "Kamar mandi dalam", Icon: ShowerHead, test: /(kamar mandi|km|toilet|wc)\s*(dalam|di dalam)/ },
  { key: "km-luar", label: "Kamar mandi luar", Icon: Bath, test: /(kamar mandi|km|toilet|wc)\s*(luar|bersama|umum)/ },
  { key: "km", label: "Kamar mandi", Icon: ShowerHead, test: /kamar mandi|\bkm\b|toilet|\bwc\b/ },
  { key: "ac", label: "AC", Icon: Snowflake, test: /\bac\b|air ?condition/ },
  { key: "kipas", label: "Kipas angin", Icon: Fan, test: /kipas/ },
  { key: "wifi", label: "WiFi", Icon: Wifi, test: /wi-?fi|internet/ },
  { key: "kasur", label: "Kasur", Icon: BedDouble, test: /kasur|tempat tidur|spring ?bed|\bbed\b/ },
  { key: "lemari", label: "Lemari", Icon: Archive, test: /lemari/ },
  { key: "meja", label: "Meja", Icon: LampDesk, test: /meja/ },
  { key: "kursi", label: "Kursi", Icon: Armchair, test: /kursi|sofa/ },
  { key: "tv", label: "TV", Icon: Tv, test: /\btv\b|televisi/ },
  { key: "kulkas", label: "Kulkas", Icon: Refrigerator, test: /kulkas/ },
  { key: "air-panas", label: "Air panas", Icon: Flame, test: /air panas|water heater|pemanas air/ },
  { key: "dapur", label: "Dapur", Icon: CookingPot, test: /dapur|kompor|pantry/ },
  { key: "parkir-motor", label: "Parkir motor", Icon: Bike, test: /parkir.*motor|motor.*parkir/ },
  { key: "parkir-mobil", label: "Parkir mobil", Icon: Car, test: /parkir.*mobil|mobil.*parkir|garasi/ },
  { key: "parkir", label: "Parkir", Icon: SquareParking, test: /parkir/ },
  { key: "laundry", label: "Laundry", Icon: WashingMachine, test: /laundry|mesin cuci|\bcuci\b/ },
  { key: "dispenser", label: "Dispenser", Icon: GlassWater, test: /dispenser|air minum|galon/ },
  { key: "cctv", label: "CCTV", Icon: Cctv, test: /cctv/ },
  { key: "keamanan", label: "Keamanan", Icon: ShieldCheck, test: /keamanan|satpam|security/ },
  { key: "akses", label: "Akses 24 jam", Icon: Clock, test: /24 ?jam|akses bebas|bebas jam/ },
  { key: "balkon", label: "Balkon", Icon: Sun, test: /balkon|teras|jendela/ },
  { key: "listrik", label: "Listrik", Icon: Zap, test: /listrik|token/ },
  { key: "air", label: "Air", Icon: Droplets, test: /\bair\b|pdam|sumur/ },
];

// Aturan umum yang tidak boleh dobel dengan varian spesifiknya.
const FASILITAS_INDUK: Record<string, string[]> = {
  km: ["km-dalam", "km-luar"],
  parkir: ["parkir-motor", "parkir-mobil"],
  air: ["air-panas", "dispenser"],
};

function fasilitasKamar(room: Room): FasilitasKamar[] {
  const out: FasilitasKamar[] = [];
  const seen = new Set<string>();
  const tambah = (key: string, label: string, Icon: LucideIcon) => {
    if (seen.has(key)) return;
    if ((FASILITAS_INDUK[key] ?? []).some((anak) => seen.has(anak))) return;
    seen.add(key);
    out.push({ key, label, Icon });
  };
  const items = room.fasilitas.split(/[,;/]|\s+dan\s+/i).map((s) => s.trim()).filter(Boolean);
  for (const item of items) {
    const rule = FASILITAS_RULES.find((r) => r.test.test(item.toLowerCase()));
    if (rule) tambah(rule.key, rule.label, rule.Icon);
    else tambah(`lain:${item.toLowerCase()}`, item, Check);
  }
  // Fasilitas yang ditulis tanpa koma tetap dapat ikonnya.
  const penuh = room.fasilitas.toLowerCase();
  for (const rule of FASILITAS_RULES) {
    if (rule.test.test(penuh)) tambah(rule.key, rule.label, rule.Icon);
  }
  return out;
}

// Tipe kamar = kombinasi fasilitas yang sama. Kamar dengan fasilitas sama
// masuk satu tipe, diurutkan dari kamar pertama yang muncul.
type TipeKamar = {
  nama: string;
  fasilitas: FasilitasKamar[];
  kamar: Room[];
  hargaMin: number;
  hargaMaks: number;
};

function tipeKamar(rooms: Room[]): TipeKamar[] {
  const groups = new Map<string, TipeKamar>();
  for (const room of rooms) {
    const fasilitas = fasilitasKamar(room);
    const key = fasilitas.map((f) => f.key).sort().join("|") || "tanpa-fasilitas";
    let group = groups.get(key);
    if (!group) {
      group = {
        nama: `Tipe ${groups.size + 1}`,
        fasilitas,
        kamar: [],
        hargaMin: room.harga,
        hargaMaks: room.harga,
      };
      groups.set(key, group);
    }
    group.kamar.push(room);
    group.hargaMin = Math.min(group.hargaMin, room.harga);
    group.hargaMaks = Math.max(group.hargaMaks, room.harga);
  }
  return [...groups.values()];
}

// Halaman Kamar menampung tiga tab: Kamar, Tagihan, Komplain.
// Badge jumlah sama seperti badge navigasi bawah sebelumnya.
function KamarPage({
  c, kamarTab, setKamarTab,
}: {
  c: C;
  kamarTab: KamarTab;
  setKamarTab: (t: KamarTab) => void;
}) {
  const tabs: { value: KamarTab; label: string; badge: number }[] = [
    { value: "kamar", label: "Kamar", badge: 0 },
    {
      value: "tagihan", label: "Tagihan",
      badge: c.state.payments.filter((pay) => pay.status === "menunggu" || pay.status === "perluDicek").length,
    },
    {
      value: "komplain", label: "Komplain",
      badge: c.state.tickets.filter((t) => t.status === "baru").length,
    },
  ];
  return (
    <div>
      <div
        role="tablist"
        aria-label="Tab halaman Kamar"
        className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-[var(--surface-2)] p-1"
      >
        {tabs.map((t) => {
          const active = kamarTab === t.value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={t.badge ? `Tab ${t.label}, ${t.badge} perlu tindakan` : `Tab ${t.label}`}
              onClick={() => { setKamarTab(t.value); scrollKeAtas(); }}
              style={active ? { background: "var(--brand)", color: "#fff" } : { color: "var(--dim)" }}
              className="relative flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-bold shadow-sm transition-colors"
            >
              {t.label}
              {t.badge ? (
                <span
                  className={`grid min-h-[20px] min-w-[20px] place-items-center rounded-full px-1 text-[11px] font-extrabold leading-none ${
                    active ? "bg-white text-[var(--brand-d)]" : "bg-[#d92d20] text-white"
                  }`}
                >
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {kamarTab === "kamar" ? <Kamar c={c} /> : kamarTab === "tagihan" ? <Tagihan c={c} /> : <Komplain c={c} />}
    </div>
  );
}

function Kamar({ c }: { c: C }) {
  const [filter, setFilter] = useState<string>("semua");
  const [search, setSearch] = useState("");
  const activeRooms = c.state.rooms.filter((r) => !r.archived);
  const q = search.trim().toLowerCase();
  const rooms = activeRooms.filter((r) => {
    const status = roomStatus(c.state, r);
    const matchFilter =
      filter === "semua" ? true
      : filter === "belum" ? status === "belum" || status === "telat"
      : filter === "menunggu" ? status === "menunggu" || status === "perluDicek"
      : status === filter;
    const tenant = activeTenant(c.state, r.id);
    const matchSearch = !q || r.nama.toLowerCase().includes(q) || (tenant?.nama.toLowerCase().includes(q) ?? false);
    return matchFilter && matchSearch;
  });
  const counts = (status: string) => activeRooms.filter((r) => roomStatus(c.state, r) === status).length;
  // Angka total/kosong dari hitungan yang sama dengan kartu member dan
  // modal saldo (hitungKamar), supaya tidak pernah beda.
  const jumlahKamar = hitungKamar(c.state);
  return (
    <div>
      <SectionTitle
        action={
          c.role === "pemilik" ? (
            <button
              type="button"
              onClick={() => c.setSheet({ kind: "roomForm", roomId: null })}
              className="flex min-h-[44px] items-center gap-1 rounded-full bg-[var(--accent)] px-4 text-sm font-bold text-white"
            >
              <Plus size={18} /> Tambah kamar
            </button>
          ) : undefined
        }
      >
        Papan kamar
      </SectionTitle>
      <SearchInput label="Cari kamar atau penghuni" value={search} onChange={setSearch} />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Saring status kamar">
        <Chip active={filter === "semua"} onClick={() => setFilter("semua")}>Semua ({jumlahKamar.total})</Chip>
        <Chip active={filter === "lunas"} onClick={() => setFilter("lunas")}>Lunas ({counts("lunas")})</Chip>
        <Chip active={filter === "belum"} onClick={() => setFilter("belum")}>Belum bayar ({counts("belum") + counts("telat")})</Chip>
        <Chip active={filter === "menunggu"} onClick={() => setFilter("menunggu")}>Menunggu ({counts("menunggu") + counts("perluDicek")})</Chip>
        <Chip active={filter === "kosong"} onClick={() => setFilter("kosong")}>Kosong ({jumlahKamar.kosong})</Chip>
      </div>
      {activeRooms.length === 0 ? (
        <EmptyState
          title="Belum ada kamar"
          body="Tambahkan kamar pertamamu. Harga dan fasilitasnya bisa diubah kapan saja."
          actionLabel={c.role === "pemilik" ? "Tambah kamar" : undefined}
          onAction={c.role === "pemilik" ? () => c.setSheet({ kind: "roomForm", roomId: null }) : undefined}
        />
      ) : rooms.length === 0 ? (
        <EmptyState
          title="Tidak ketemu"
          body="Tidak ada kamar atau penghuni yang cocok dengan pencarian dan saringan ini."
          actionLabel="Tampilkan semua"
          onAction={() => { setSearch(""); setFilter("semua"); }}
        />
      ) : (
        <div className="grid grid-cols-3 gap-2.5">
          {rooms.map((room) => {
            const status = roomStatus(c.state, room);
            const tenant = activeTenant(c.state, room.id);
            const fasilitas = fasilitasKamar(room);
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => c.setSheet({ kind: "room", roomId: room.id })}
                aria-label={`Kamar ${room.nama} ${ROOM_STATUS_LABEL[status]}${tenant ? ` penghuni ${tenant.nama}` : ""}${fasilitas.length ? `, fasilitas ${fasilitas.map((f) => f.label).join(", ")}` : ""}`}
                className={`flex min-h-[118px] flex-col items-start justify-between gap-1.5 rounded-2xl p-3 text-left shadow-sm ${ROOM_CARD_STYLE[status]}`}
              >
                <span className="text-lg font-extrabold">{room.nama}</span>
                {fasilitas.length ? (
                  <span className="flex flex-wrap items-center gap-1.5 text-[var(--dim)]" aria-hidden="true">
                    {fasilitas.slice(0, 6).map((f) => (
                      <span key={f.key} title={f.label} className="inline-flex">
                        <f.Icon size={16} />
                      </span>
                    ))}
                    {fasilitas.length > 6 ? (
                      <span className="text-[11px] font-bold">+{fasilitas.length - 6}</span>
                    ) : null}
                  </span>
                ) : null}
                <span className="w-full">
                  <span className="block truncate text-xs font-semibold">{tenant?.nama ?? "Siap diisi"}</span>
                  <span className="mt-1 block">
                    <Badge tone={statusTone(status)}>{ROOM_STATUS_LABEL[status]}</Badge>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      {activeRooms.length > 0 ? (
        <div className="mt-5 rounded-2xl bg-[var(--surface)] p-4 text-sm shadow-sm">
          <p className="font-bold">Tipe kamar</p>
          <p className="mt-0.5 text-xs font-medium text-[var(--dim)]">
            Dikelompokkan dari fasilitas tiap kamar.
          </p>
          <div className="mt-3 space-y-4">
            {tipeKamar(activeRooms).map((tipe) => {
              const namaKamar = tipe.kamar.slice(0, 10).map((r) => r.nama).join(", ");
              const sisa = tipe.kamar.length - 10;
              return (
                <div key={tipe.nama}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p className="font-bold">
                      {tipe.nama}{" "}
                      <span className="font-semibold text-[var(--dim)]">
                        · {namaKamar}
                        {sisa > 0 ? `, +${sisa} kamar lain` : ""}
                      </span>
                    </p>
                    <p className="text-xs font-bold">
                      {tipe.hargaMin === tipe.hargaMaks
                        ? `${rp(tipe.hargaMin)}/bln`
                        : `${rp(tipe.hargaMin)}–${rp(tipe.hargaMaks)}/bln`}
                    </p>
                  </div>
                  {tipe.fasilitas.length ? (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {tipe.fasilitas.map((f) => (
                        <span
                          key={f.key}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold"
                        >
                          <f.Icon size={14} aria-hidden="true" />
                          {f.label}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs font-medium text-[var(--dim)]">
                      Fasilitas belum diisi.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- Tagihan
function Tagihan({ c }: { c: C }) {
  const [filter, setFilter] = useState<string>("semua");
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const periode = c.periodeTampil;
  // QA-11: tagihan periode terpilih + tunggakan lama yang belum lunas.
  const allBills = c.state.bills.filter(
    (b) => b.period === periode || (b.period < periode && b.status !== "lunas"),
  );
  const rank: Record<string, number> = { menunggu: 0, perluDicek: 1, telat: 2, sebagian: 3, belum: 4, lunas: 5 };
  const bills = allBills
    .filter((b) => {
      if (filter === "semua") return true;
      if (filter === "lunas") return b.status === "lunas";
      if (filter === "telat") return isTelat(c.state, b);
      if (filter === "belum") return b.status !== "lunas" && !isTelat(c.state, b);
      return b.status === filter;
    })
    .filter((b) => !q
      || (roomOf(c.state, b.roomId)?.nama.toLowerCase().includes(q) ?? false)
      || (tenantOf(c.state, b.tenantId)?.nama.toLowerCase().includes(q) ?? false))
    .sort((a, b) => (rank[isTelat(c.state, a) ? "telat" : a.status] ?? 9) - (rank[isTelat(c.state, b) ? "telat" : b.status] ?? 9));
  const queueCocok = c.state.payments.filter((pay) => pay.status === "menunggu");
  const queueCek = c.state.payments.filter((pay) => pay.status === "perluDicek");
  const waQueue = c.state.bills.filter((b) => b.period <= periode && b.status !== "lunas");
  const waLeft = waQueue.filter((b) => !b.waSentAt).length;
  const bulan = periodLabel(periode).split(" ")[0] ?? "";
  return (
    <div>
      <h2 className="scr">Tagihan {bulan}</h2>
      <PeriodePicker c={c} />
      <p className="sub">
        Setiap tagihan punya nominal unik, jadi transfer masuk langsung ketahuan dari kamar mana. Uang tetap masuk ke rekeningmu, aplikasi tidak memegang uang.
      </p>

      {queueCocok.length > 0 ? (
        <>
          <SectionTitle action={<span className="cnt">{queueCocok.length}</span>}>Bukti masuk — nominal cocok</SectionTitle>
          {queueCocok.map((pay) => (
            <PaymentQueueCard key={pay.id} c={c} payment={pay} />
          ))}
        </>
      ) : null}
      {queueCek.length > 0 ? (
        <>
          <SectionTitle action={<span className="cnt">{queueCek.length}</span>}>Perlu dicek</SectionTitle>
          {queueCek.map((pay) => (
            <PaymentQueueCard key={pay.id} c={c} payment={pay} />
          ))}
        </>
      ) : null}

      <SectionTitle action={waLeft ? <span className="cnt">{waLeft} siap kirim</span> : undefined}>
        Antrean pengingat WhatsApp
      </SectionTitle>
      <div className="card wa-queue" style={{ padding: "4px 16px" }}>
        {waQueue.length === 0 ? (
          <div className="empty">
            <div className="eic"><Check size={28} /></div>
            <b>Antrean kosong</b>
            <p>Semua pengingat sudah terkirim atau penghuninya sudah lunas.</p>
          </div>
        ) : (
          waQueue.map((bill) => <WaQueueRow key={bill.id} c={c} bill={bill} />)
        )}
      </div>
      <p className="sub" style={{ marginTop: -4 }}>
        Semi-otomatis: pesan sudah disiapkan dengan nada sopan, kamu ketuk Kirim satu-satu, WhatsApp terbuka dengan pesan terisi. Aman dari blokir, tanpa biaya per pesan.
      </p>

      <SectionTitle>Semua tagihan</SectionTitle>
      <SearchInput label="Cari kamar atau penghuni" value={search} onChange={setSearch} />
      <div className="chiprow" role="group" aria-label="Saring status tagihan">
        {[
          ["semua", "Semua"], ["belum", "Belum bayar"], ["telat", "Telat"], ["lunas", "Lunas"],
        ].map(([value, label]) => (
          <Chip key={value} active={filter === value} onClick={() => setFilter(value ?? "semua")}>{label}</Chip>
        ))}
      </div>
      {allBills.length === 0 ? (
        <EmptyState
          title="Belum ada tagihan bulan ini"
          body={c.state.tenants.some((t) => t.aktif)
            ? "Terbitkan tagihan untuk penghuni aktifmu. Nominal uniknya dibuat otomatis."
            : "Isi kamar dengan penghuni dulu, setelah itu tagihan bisa diterbitkan."}
          actionLabel={c.state.tenants.some((t) => t.aktif) ? "Terbitkan tagihan" : "Lihat papan kamar"}
          onAction={() => (c.state.tenants.some((t) => t.aktif) ? c.setSheet({ kind: "issueBills" }) : c.goTab("kamar"))}
        />
      ) : bills.length === 0 ? (
        <EmptyState
          title="Tidak ketemu"
          body="Tidak ada tagihan yang cocok dengan pencarian dan saringan ini."
          actionLabel="Tampilkan semua"
          onAction={() => { setSearch(""); setFilter("semua"); }}
        />
      ) : (
        <>
          {bills.some((b) => b.period === periode) ? (
            <>
              <SectionTitle>Tagihan {periodLabel(periode)}</SectionTitle>
              <div className="card" style={{ padding: "4px 16px" }}>
                {bills.filter((b) => b.period === periode).map((b) => (
                  <BillRow key={b.id} c={c} bill={b} />
                ))}
              </div>
            </>
          ) : null}
          {bills.some((b) => b.period < periode) ? (
            <>
              <SectionTitle>Tunggakan lama</SectionTitle>
              <div className="card" style={{ padding: "4px 16px" }}>
                {bills.filter((b) => b.period < periode).map((b) => (
                  <BillRow key={b.id} c={c} bill={b} />
                ))}
              </div>
            </>
          ) : null}
        </>
      )}
      {c.role === "pemilik" && allBills.length > 0 && c.state.tenants.some((t) => t.aktif) ? (
        <button type="button" className="btn soft block" onClick={() => c.setSheet({ kind: "issueBills" })}>
          <CalendarClock size={19} /> Terbitkan tagihan
        </button>
      ) : null}
    </div>
  );
}

function WaQueueRow({ c, bill }: { c: C; bill: Bill }) {
  const tenant = tenantOf(c.state, bill.tenantId);
  const room = roomOf(c.state, bill.roomId);
  const kind = isTelat(c.state, bill) ? "Pengingat telat" : "Pengingat jatuh tempo";
  return (
    <div className="rowitem">
      <span className="ava" style={{ background: avaColor(room?.nama ?? "") }}>{initials(tenant?.nama ?? "?")}</span>
      <span className="tx">
        <b>{tenant?.nama ?? "-"} · {room?.nama ?? ""}</b>
        <span>{kind} · {periodLabel(bill.period)} · {rp(bill.total)}{tenant?.wa ? "" : " · nomor WA belum dicatat"}</span>
      </span>
      {bill.waSentAt ? (
        <span className="rt"><span className="sent"><Check size={16} /> Terkirim</span></span>
      ) : tenant?.wa ? (
        <button
          type="button"
          className="btn wa sm"
          aria-label={`Kirim pengingat WA ke ${tenant.nama}`}
          onClick={() => c.setSheet({ kind: "waPreview", billId: bill.id })}
        >
          <MessageCircle size={18} /> Kirim
        </button>
      ) : (
        <button type="button" className="btn soft sm" onClick={() => c.goTab("kamar")} aria-label={`Lengkapi nomor WhatsApp ${tenant?.nama ?? ""}`}>
          Lengkapi WA
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Komplain
// Halaman Komplain memakai versi aplikasi sekarang (keputusan pemilik),
// ditambah foto komplain pada tiket.
function Komplain({ c }: { c: C }) {
  const [filter, setFilter] = useState<string>("terbuka");
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const tickets = c.state.tickets
    .filter((t) => (filter === "semua" ? true : filter === "terbuka" ? t.status !== "selesai" : t.status === filter))
    .filter((t) => !q
      || t.judul.toLowerCase().includes(q)
      || (roomOf(c.state, t.roomId)?.nama.toLowerCase().includes(q) ?? false)
      || (t.tenantId ? (tenantOf(c.state, t.tenantId)?.nama.toLowerCase().includes(q) ?? false) : false))
    .sort((a, b) => a.dibuat.localeCompare(b.dibuat));
  return (
    <div>
      <SectionTitle
        action={
          <button
            type="button"
            onClick={() => c.setSheet({ kind: "ticketForm", roomId: null })}
            className="flex min-h-[44px] items-center gap-1 rounded-full bg-[var(--accent)] px-4 text-sm font-bold text-white"
          >
            <Plus size={18} /> Catat komplain
          </button>
        }
      >
        Tiket komplain
      </SectionTitle>
      <p className="mb-4 text-sm text-[var(--dim)]">
        Setiap laporan jadi tiket dengan status dan penanggung jawab, bisa dilampiri foto kerusakan. Yang belum beres lebih dari 2 hari muncul di Beranda.
      </p>
      <SearchInput label="Cari komplain, kamar, atau penghuni" value={search} onChange={setSearch} />
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Saring tiket">
        <Chip active={filter === "terbuka"} onClick={() => setFilter("terbuka")}>Belum selesai</Chip>
        <Chip active={filter === "baru"} onClick={() => setFilter("baru")}>Baru</Chip>
        <Chip active={filter === "dikerjakan"} onClick={() => setFilter("dikerjakan")}>Dikerjakan</Chip>
        <Chip active={filter === "selesai"} onClick={() => setFilter("selesai")}>Selesai</Chip>
        <Chip active={filter === "semua"} onClick={() => setFilter("semua")}>Semua</Chip>
      </div>
      {c.state.tickets.length === 0 ? (
        <EmptyState
          title="Belum ada komplain"
          body="Kalau ada yang rusak, catat di sini atau minta penghuni melapor dari link tagihannya. Foto kerusakan bisa dilampirkan supaya penjaga siap membawa alat."
          actionLabel="Catat komplain"
          onAction={() => c.setSheet({ kind: "ticketForm", roomId: null })}
        />
      ) : tickets.length === 0 ? (
        <EmptyState
          title="Tidak ketemu"
          body="Tidak ada tiket yang cocok dengan pencarian dan saringan ini."
          actionLabel="Tampilkan semua"
          onAction={() => { setSearch(""); setFilter("semua"); }}
        />
      ) : (
        <div className="space-y-2.5">
          {tickets.map((t) => (
            <TicketRow key={t.id} c={c} ticket={t} />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Laporan
function Laporan({ c }: { c: C }) {
  const importRef = useRef<HTMLInputElement>(null);
  const periode = c.periodeTampil;
  const bulan = periodLabel(periode).split(" ")[0] ?? "";
  if (c.role === "penjaga") {
    return (
      <div>
        <h2 className="scr">Laporan {bulan}</h2>
        <p className="sub">Angka sampai hari ini, {tgl(c.state.today)}.</p>
        <div className="card">
          <div className="empty">
            <div className="eic"><Lock size={28} /></div>
            <b>Laporan keuangan khusus pemilik</b>
            <p>Laporan keuangan hanya bisa dibuka pemilik. Kamu tetap bisa mencatat pembayaran tunai, mengerjakan tiket, dan mencatat meteran.</p>
          </div>
        </div>
      </div>
    );
  }
  const s = summarize(c.state, periode);
  const lama = tunggakanLama(c.state, periode);
  // Grafik dari data nyata per periode (bukan history beku): pemasukan
  // mengikuti periode tagihan (QA-12).
  const months = daftarPeriode(c.state).slice(-6).map((p) => {
    const sp = summarize(c.state, p);
    return { label: periodShort(p), pemasukan: sp.pemasukan, pengeluaran: sp.pengeluaran };
  });
  const maxVal = Math.max(...months.map((m) => m.pemasukan), 1);
  const arrears = s.belumBayar
    .map((b) => ({ bill: b, sisa: sisaOf(c.state, b) }))
    .sort((a, b) => b.sisa - a.sisa);
  const expenses = c.state.expenses
    .filter((e) => e.tanggal.startsWith(periode))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const lunasCount = c.state.bills.filter((b) => b.period === periode && b.status === "lunas").length;

  const exportCsv = () => {
    const lines = [
      `Laporan ${c.state.kos.nama} ${periodLabel(periode)}`,
      "Kamar;Penghuni;Tagihan;Sudah dibayar;Sisa;Status;Jatuh tempo",
      ...c.state.bills
        .filter((b) => b.period === periode || (b.period < periode && b.status !== "lunas"))
        .map((b) =>
          [
            roomOf(c.state, b.roomId)?.nama ?? "",
            tenantOf(c.state, b.tenantId)?.nama ?? "",
            b.total, paidOf(c.state, b.id), sisaOf(c.state, b),
            isTelat(c.state, b) ? "Telat" : BILL_STATUS_LABEL[b.status], b.jatuhTempo,
          ].join(";"),
        ),
      "",
      "Pengeluaran",
      "Tanggal;Kategori;Keterangan;Jumlah",
      ...expenses.map((e) => [e.tanggal, e.kategori, e.keterangan, e.jumlah].join(";")),
      "",
      `Pemasukan;${s.pemasukan}`,
      `Pengeluaran;${s.pengeluaran}`,
      `Laba bersih;${s.laba}`,
    ];
    downloadFile(`laporan-kamarkos-${periode}.csv`, lines.join("\n"), "text/csv");
    c.toast("CSV laporan diunduh.");
  };

  const copyRecap = async () => {
    const text = [
      `Rekap ${c.state.kos.nama} — ${periodLabel(periode)}`,
      `Pemasukan: ${rp(s.pemasukan)}`,
      `Pengeluaran: ${rp(s.pengeluaran)}`,
      `Laba bersih: ${rp(s.laba)}`,
      `Kamar terisi: ${s.terisi} dari ${s.totalKamar}`,
      `Belum tertagih: ${rp(s.tunggakan)} (${arrears.length} kamar)`,
      ...arrears.map(({ bill, sisa }) => `- ${roomOf(c.state, bill.roomId)?.nama} ${tenantOf(c.state, bill.tenantId)?.nama}: sisa ${rp(sisa)}`),
    ].join("\n");
    c.toast((await copyText(text)) ? "Rekap tersalin, siap ditempel ke WA." : "Gagal menyalin rekap.");
  };

  const importJson = async (file: File) => {
    let parsed: { app?: string; data?: { kos?: { nama?: string }; rooms?: unknown[] }; kos?: { nama?: string }; rooms?: unknown[] };
    let text: string;
    try {
      text = await file.text();
      parsed = JSON.parse(text) as typeof parsed;
    } catch {
      c.toast("Berkas tidak bisa dibaca. Pastikan berkas backup JSON dari KamarKos.");
      return;
    }
    const data = parsed.app === "KamarKos" && parsed.data ? parsed.data : parsed;
    if (!data.kos?.nama || !Array.isArray(data.rooms)) {
      c.toast("Berkas ini bukan backup KamarKos.");
      return;
    }
    c.confirm(
      "Impor data ini?",
      `Data ${data.kos.nama} (${data.rooms.length} kamar) akan menggantikan data yang sekarang. Backup dulu kalau data sekarang masih mau disimpan.`,
      "Ya, impor",
      () => { void c.importBackup(text); },
    );
  };

  return (
    <div>
      <h2 className="scr">Laporan {bulan}</h2>
      <p className="sub">Angka sampai hari ini, {tgl(c.state.today)}. Berubah sendiri setiap ada pembayaran terkonfirmasi.</p>
      <PeriodePicker c={c} />
      <div className="kpi-grid">
        <div className="kpi wide">
          <b>{rp(s.laba)}</b>
          <span>Laba bersih sementara · pemasukan {rp(s.pemasukan)} dikurangi pengeluaran {rp(s.pengeluaran)}</span>
        </div>
        <div className="kpi">
          <span className="kic" style={{ background: "var(--green-bg)", color: "var(--green)" }}><Wallet size={20} /></span>
          <b>{rp(s.pemasukan)}</b>
          <span>Pemasukan · {lunasCount} kamar lunas</span>
        </div>
        <div className="kpi">
          <span className="kic" style={{ background: "var(--red-bg)", color: "var(--red)" }}><Clock size={20} /></span>
          <b>{rp(s.tunggakan)}</b>
          <span>Belum masuk · {arrears.length} tagihan{lama > 0 ? ` · termasuk tunggakan lama ${rp(lama)}` : ""}</span>
        </div>
        <div className="kpi">
          <span className="kic" style={{ background: "var(--amber-bg)", color: "var(--amber)" }}><Banknote size={20} /></span>
          <b>{rp(s.pengeluaran)}</b>
          <span>Pengeluaran bulan ini</span>
        </div>
        <div className="kpi">
          <span className="kic" style={{ background: "var(--blue-bg)", color: "var(--blue)" }}><DoorClosed size={20} /></span>
          <b>{s.totalKamar ? Math.round((s.terisi / s.totalKamar) * 100) : 0}%</b>
          <span>Okupansi · {s.terisi} dari {s.totalKamar} kamar terisi</span>
        </div>
      </div>

      <SectionTitle>Pemasukan {months.length} bulan terakhir</SectionTitle>
      <div className="card">
        <div className="bars" role="img" aria-label={`Grafik pemasukan: ${months.map((m) => `${m.label} ${rp(m.pemasukan)}`).join(", ")}`}>
          {months.map((m, i) => (
            <div key={`${m.label}-${i}`} className={`col ${i === months.length - 1 ? "now" : ""}`}>
              <em>{(m.pemasukan / 1000000).toFixed(1).replace(".", ",")} jt</em>
              <i style={{ height: `${Math.max(8, Math.round((m.pemasukan / maxVal) * 78))}px` }} />
              <span>{m.label}</span>
            </div>
          ))}
        </div>
        <p className="sub" style={{ margin: "12px 0 0" }}>{bulan} masih berjalan — batang terakhir naik setiap tagihan lunas.</p>
      </div>

      <SectionTitle>Tunggakan per kamar</SectionTitle>
      {arrears.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="eic"><Check size={28} /></div>
            <b>Tidak ada tunggakan</b>
            <p>Semua tagihan bulan ini sudah masuk.</p>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: "4px 16px" }}>
          {arrears.map(({ bill }) => (
            <BillRow key={bill.id} c={c} bill={bill} />
          ))}
        </div>
      )}

      <SectionTitle
        action={
          <button type="button" className="link" onClick={() => c.setSheet({ kind: "expenseForm" })}>
            + Catat
          </button>
        }
      >
        Pengeluaran
      </SectionTitle>
      {expenses.length === 0 ? (
        <EmptyNote>Belum ada pengeluaran tercatat bulan ini.</EmptyNote>
      ) : (
        <div className="card" style={{ padding: "4px 16px" }}>
          {expenses.map((e) => (
            <div key={e.id} className="rowitem">
              <span className="tx">
                <b style={{ whiteSpace: "normal" }}>{e.keterangan}</b>
                <span>{e.kategori} · {tgl(e.tanggal)}</span>
              </span>
              <span className="rt"><b>{rp(e.jumlah)}</b></span>
            </div>
          ))}
        </div>
      )}

      <SectionTitle>Ekspor &amp; bagikan</SectionTitle>
      <div className="btnrow" style={{ marginBottom: 10 }}>
        <button type="button" className="btn soft sm" onClick={exportCsv}><Download size={18} /> Ekspor CSV</button>
        <button type="button" className="btn soft sm" onClick={() => void c.exportBackup()}><FileJson size={18} /> Backup JSON</button>
      </div>
      <button type="button" className="btn wa block" onClick={() => void copyRecap()}>
        <ClipboardCopy size={19} /> Salin rekap siap kirim ke WhatsApp
      </button>
      <div style={{ height: 10 }} />
      <button type="button" className="btn ghost block" onClick={() => importRef.current?.click()}>
        <Upload size={18} /> Impor backup JSON
      </button>
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        aria-label="Pilih berkas backup JSON"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void importJson(file);
          e.target.value = "";
        }}
      />
      <p className="sub" style={{ marginTop: 10 }}>Simpan backup berkala supaya data kosmu aman. Foto bukti, meteran, dan komplain ikut tersimpan di berkas backup.</p>
    </div>
  );
}

// ------------------------------------------------------- kartu member
/**
 * Isi saldo yang sedang berjalan di perangkat: tahap "bayar" = nominal
 * sudah dipilih, cara bayar QRIS/rekening sedang ditampilkan, pengguna
 * belum menyatakan sudah membayar; tahap "menunggu" = bukti pembayaran
 * sudah terkirim dan pengajuan menunggu verifikasi admin (nominal
 * terkunci, tidak ada ganti nominal). Pilihan ini TIDAK menambah saldo —
 * saldo hanya bertambah setelah pembayaran terverifikasi dan server
 * memperbarui angka saldo akun.
 */
const SALDO_PENDING_KEY = "kamarkos-langganan-menunggu";

interface SaldoPending {
  /** Nominal top-up = saldo yang masuk sesudah terverifikasi (rupiah). */
  nominal: number;
  /** Nominal BAYAR final sesudah diskon kode; sama dengan nominal bila tanpa diskon. */
  nominalBayar: number;
  /** Diskon kode dari validator Control (0 bila tanpa kode/diskon). */
  discountAmount: number;
  referralCode?: string | null;
  promoCode?: string | null;
  discountSource?: string | null;
  /** Atribusi referral yang terkunci pada top-up ini (kode pengundang
   * dari link ?ref=/chip beserta kedaluwarsa 30 harinya). */
  atribusiCode?: string | null;
  atribusiExpiresAt?: string | null;
  /** Id top-up stabil (order_ref pencatatan item terverifikasi). */
  topupId: string;
  /** Pengajuan jalur TES akun uji (tanpa uang asli, saldo TES terpisah). */
  tes?: boolean;
  dipilihPada: string;
  /**
   * "bayar" belum dinyatakan dibayar; "bukti" sudah dinyatakan dibayar,
   * nominal terkunci, bukti belum terkirim; "menunggu" bukti terkirim,
   * menunggu verifikasi admin.
   */
  tahap: "bayar" | "bukti" | "menunggu";
  dibayarPada?: string;
  /** Path bukti di bucket privat server; kosong = bukti belum terkirim. */
  buktiPath?: string;
  /** Waktu bukti terkirim (ISO), untuk mencocokkan verifikasi server. */
  dikirimPada?: string;
  /** Akun yang memilih isi saldo; kartu akun lain tidak ikut menampilkannya. */
  gid?: string;
}

function bacaSaldoPending(): SaldoPending | null {
  try {
    const raw = localStorage.getItem(SALDO_PENDING_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SaldoPending> & { total?: number };
    // Format lama apa pun: nominal yang menunggu dibayar ada di total, dan
    // pilihan lama langsung berstatus menunggu verifikasi.
    const nominal = typeof v?.nominal === "number" ? v.nominal : v?.total;
    if (typeof nominal !== "number" || nominal <= 0) return null;
    const discountAmount = typeof v.discountAmount === "number" && v.discountAmount > 0
      ? Math.min(v.discountAmount, nominal) : 0;
    return {
      nominal,
      nominalBayar: typeof v.nominalBayar === "number" && v.nominalBayar > 0
        ? v.nominalBayar : nominal - discountAmount,
      discountAmount,
      referralCode: typeof v.referralCode === "string" && v.referralCode ? v.referralCode : null,
      promoCode: typeof v.promoCode === "string" && v.promoCode ? v.promoCode : null,
      discountSource: typeof v.discountSource === "string" && v.discountSource ? v.discountSource : null,
      atribusiCode: typeof v.atribusiCode === "string" && v.atribusiCode ? v.atribusiCode : null,
      atribusiExpiresAt: typeof v.atribusiExpiresAt === "string" && v.atribusiExpiresAt ? v.atribusiExpiresAt : null,
      topupId: typeof v.topupId === "string" && v.topupId ? v.topupId : `topup-lama-${nominal}`,
      tes: v.tes === true,
      dipilihPada: v.dipilihPada ?? "",
      tahap: v.tahap === "bayar" ? "bayar" : v.tahap === "bukti" ? "bukti" : "menunggu",
      dibayarPada: v.dibayarPada,
      buktiPath: typeof v.buktiPath === "string" && v.buktiPath ? v.buktiPath : undefined,
      dikirimPada: typeof v.dikirimPada === "string" && v.dikirimPada ? v.dikirimPada : undefined,
      gid: v.gid,
    };
  } catch {
    return null;
  }
}

function simpanSaldoPending(data: SaldoPending | null) {
  try {
    if (data) localStorage.setItem(SALDO_PENDING_KEY, JSON.stringify(data));
    else localStorage.removeItem(SALDO_PENDING_KEY);
  } catch { /* pilihan tetap tampil di sesi ini */ }
}

type StatusSaldoKind =
  | "aktif" | "menipis" | "menunggu" | "habis"
  | "belum" | "memuat" | "gagal" | "belumMasuk";

interface StatusSaldo {
  status: StatusSaldoKind;
  /** Sisa saldo rupiah dari server; null = belum terbaca dari server. */
  saldo: number | null;
  /** Waktu angka saldo terakhir diperbarui server (ISO), bila terbaca. */
  saldoDiperbaruiPada: string | null;
  /** Lisensi server aktif walau angka saldo belum terbaca. */
  lisensiAktif: boolean;
  pending: SaldoPending | null;
  kamarTerisi: number;
  totalKamar: number;
  /** Potongan per hari: kamar terisi x Rp300. */
  potonganPerHari: number;
  /** Perkiraan cukup berapa hari; null = tidak terpotong (kamar kosong). */
  cukup: number | null;
}

/**
 * Satu-satunya pembacaan status saldo, dipakai kartu member dan modal isi
 * saldo supaya tidak pernah beda. Saldo nyata hanya dari server (licenses);
 * pilihan menunggu verifikasi di perangkat tidak menambah saldo. Kamar
 * terisi persis hitungan halaman Kamar (hitungKamar).
 */
function bacaStatusSaldo(
  state: KosState,
  akunGid: string,
  lisensi: KasolLicenseInfo | null,
  lisensiGagal = false,
  pendingOverride?: SaldoPending | null,
): StatusSaldo {
  const { terisi: kamarTerisi, total: totalKamar } = hitungKamar(state);
  // Hanya pilihan milik akun yang sedang masuk yang tampil.
  const pendingRaw = pendingOverride === undefined ? bacaSaldoPending() : pendingOverride;
  // Pengajuan TES akun uji tidak mengubah status saldo asli: status
  // kartu/modal hanya dari pengajuan isi saldo sungguhan.
  const pending = pendingRaw && akunGid && pendingRaw.gid === akunGid && !pendingRaw.tes
    ? pendingRaw : null;

  const rows = lisensi?.licenses ?? [];
  const rowSaldo = rows
    .filter((l) => l.saldoRupiah !== null)
    .sort((a, b) =>
      (b.saldoDiperbaruiPada ?? "").localeCompare(a.saldoDiperbaruiPada ?? "") ||
      (b.expiresAt ?? "").localeCompare(a.expiresAt ?? ""))[0];
  const saldo = rowSaldo?.saldoRupiah ?? null;
  const lisensiAktif = lisensi?.licensed === true || rows.some(
    (l) => l.status === "active" && (!l.expiresAt || new Date(l.expiresAt).getTime() > Date.now()),
  );

  // QA-01: mode contoh menampilkan saldo CONTOH berlabel [CONTOH] supaya
  // kartu + modal A bisa dibuka dan diuji; bukan saldo asli, bukan gagal muat.
  if (state.contoh) {
    const saldoContoh = 450000;
    return {
      status: "aktif", saldo: saldoContoh, saldoDiperbaruiPada: null,
      lisensiAktif: true, pending: null, kamarTerisi, totalKamar,
      potonganPerHari: potonganHarian(kamarTerisi),
      cukup: cukupHari(saldoContoh, kamarTerisi),
    };
  }
  let status: StatusSaldoKind;
  if (!akunGid) status = "belumMasuk";
  else if (saldo !== null && saldo > 0) status = saldoMenipis(saldo, kamarTerisi) ? "menipis" : "aktif";
  else if (pending?.tahap === "menunggu" && !lisensiAktif) status = "menunggu";
  else if (saldo !== null && saldo <= 0) status = "habis";
  else if (lisensiAktif) status = "aktif"; // aktif di server, angka saldo belum terbaca
  else if (lisensiGagal) status = "gagal";
  else if (!lisensi) status = "memuat";
  else status = "belum";

  return {
    status,
    saldo,
    saldoDiperbaruiPada: rowSaldo?.saldoDiperbaruiPada ?? null,
    lisensiAktif,
    pending,
    kamarTerisi,
    totalKamar,
    potonganPerHari: potonganHarian(kamarTerisi),
    cukup: saldo !== null ? cukupHari(saldo, kamarTerisi) : null,
  };
}

/**
 * Kelengkapan profil kos (aturan pemilik 2026-12-11): kalau profil kos
 * belum lengkap, isi saldo tidak diizinkan. Lengkap artinya semua field
 * form Profil kos terisi di data tersimpan — nama kos, alamat, wilayah
 * (provinsi, kabupaten/kota, kecamatan, desa/kelurahan), nama pemilik,
 * WhatsApp pemilik yang valid; nama penjaga boleh kosong. Yang dinilai
 * data profil tersimpan (termasuk hasil baca balik dari server), bukan
 * peran/membership akun. Mengetik di form saja belum cukup: harus
 * menekan Simpan pengaturan dulu.
 */
function kurangProfilKos(kos: KosInfo): string[] {
  const kurang: string[] = [];
  if (!kos.nama.trim()) kurang.push("nama kos");
  if (!kos.alamat.trim()) kurang.push("alamat");
  // Wilayah dinilai dari nama tersimpan (profil server bisa punya nama
  // wilayah tanpa id emsifa pasangan); id bukan syarat kelengkapan.
  if (!kos.provinsi.trim()) kurang.push("provinsi");
  if (!kos.kabkota.trim()) kurang.push("kabupaten/kota");
  if (!kos.kecamatan.trim()) kurang.push("kecamatan");
  if (!kos.desa.trim()) kurang.push("desa/kelurahan");
  if (!kos.pemilik.trim()) kurang.push("nama pemilik");
  if (!validWa(kos.waPemilik)) kurang.push("WhatsApp pemilik");
  return kurang;
}

interface StatusProfilKos {
  lengkap: boolean;
  /** Field form Profil kos yang masih kosong di data tersimpan. */
  kurang: string[];
  /** Profil belum tersimpan ke katalog / belum terikat ke akun ini. */
  belumTersimpan: boolean;
}

function statusProfilKos(c: C): StatusProfilKos {
  const kurang = kurangProfilKos(c.state.kos);
  const belumTersimpan = !c.state.kos.unitId.trim();
  return {
    // Lengkap dinilai murni dari data profil kos tersimpan. state.kos
    // sudah digabung dengan profil yang dibaca balik dari server
    // (kasolReadProfile) saat aplikasi dibuka, jadi profil lengkap di
    // server langsung terbaca lengkap di sini. Peran/membership Akun
    // Kasol dan id wilayah bukan syarat — itu di luar profil kos, dan
    // mensyaratkannya membuat badge "belum lengkap" nyangkut padahal
    // profil server sudah lengkap dan terikat akun.
    lengkap: Boolean(c.akun) && kurang.length === 0,
    kurang,
    belumTersimpan,
  };
}

/** Pesan jujur kenapa isi saldo terkunci, menyebut yang masih kurang. */
function pesanProfilBelumLengkap(c: C, profil: StatusProfilKos): string {
  if (c.role === "penjaga")
    return "Profil kos belum lengkap, jadi isi saldo terkunci. Pemilik perlu melengkapi profil kos dan menyimpannya dulu.";
  const bagian: string[] = [];
  if (profil.kurang.length) bagian.push(`yang masih kosong: ${profil.kurang.join(", ")}`);
  if (profil.belumTersimpan) bagian.push("profil belum tersimpan ke katalog");
  return `Profil kos belum lengkap (${bagian.join("; ")}). Lengkapi form profil ini lalu tekan Simpan pengaturan — sesudah itu isi saldo bisa dibuka.`;
}

/** Minta Pengaturan membuka modal Profil kos (form tidak lagi memanjang
 * di halaman; baris ringkas Profil kos yang membukanya). */
let bukaProfilBerikutnya = false;
function bukaFormProfil(c: C) {
  c.setSheet(null);
  bukaProfilBerikutnya = true;
  c.goTab("pengaturan");
  window.dispatchEvent(new CustomEvent("kamarkos-buka-profil"));
}

/**
 * Kartu Akun aktif konsep A "hijau elegan" (pilihan Amin 21 Des 2026):
 * SATU kartu gradasi hijau untuk identitas + peran + saldo, kaki kartu
 * dua tombol sejajar — ajakan emas (isi saldo / Coba lagi memuat ulang
 * saldo / lengkapi profil / masuk) dan Keluar akun putih. Setiap data
 * tampil sekali saja: nama sekali, badge peran, label SALDO, nilai
 * saldo sekali, rincian potongan. Berlaku semua keadaan (contoh, saldo
 * termuat, gagal termuat, penjaga, profil belum lengkap, belum masuk)
 * dan sheet Akun aktif memakai kartu yang sama.
 */
function KartuAkunAktif({
  c, lisensi, lisensiGagal = false, lisensiError = "", onRetrySaldo,
}: {
  c: C;
  lisensi: KasolLicenseInfo | null;
  lisensiGagal?: boolean;
  lisensiError?: string;
  onRetrySaldo?: () => void | Promise<void>;
}) {
  const akun = c.akun;
  const s = bacaStatusSaldo(c.state, akun?.gid ?? "", lisensi, lisensiGagal);
  const profil = statusProfilKos(c);
  const profilBelumLengkap = Boolean(akun) && !profil.lengkap;
  const [mencobaLagi, setMencobaLagi] = useState(false);

  const peran = !c.akunLoaded ? "Memuat…"
    : !akun ? "Belum masuk"
    : akun.kosRole === "penjaga" ? "Penjaga"
    : akun.hasAccess || profil.lengkap ? "Pemilik"
    : "Calon pemilik";

  // Satu status saldo, satu baris rincian — tidak ada yang diulang.
  const cukupLabel = s.cukup === null ? "tidak terpotong" : `cukup ±${s.cukup} hari`;
  const rincianPotongan = `−${rp(s.potonganPerHari)}/hari · ${s.kamarTerisi} kamar terisi`;
  let nilaiSaldo = "";
  let rincian = "";
  let ajakan = "Isi saldo";
  if (profilBelumLengkap) {
    nilaiSaldo = "Profil belum lengkap";
    rincian = "Lengkapi profil kos dulu untuk isi saldo";
    ajakan = "Lengkapi profil";
  } else if (s.status === "aktif" || s.status === "menipis") {
    nilaiSaldo = s.saldo !== null ? `${rp(s.saldo)}${c.state.contoh ? " [CONTOH]" : ""}` : "Aktif";
    rincian = s.saldo !== null
      ? `${rincianPotongan} · ${cukupLabel}${s.pending?.tahap === "menunggu" ? " · isi ulang menunggu" : ""}`
      : rincianPotongan;
    ajakan = "Isi ulang";
  } else if (s.status === "menunggu") {
    nilaiSaldo = s.pending ? rp(s.pending.nominal) : "Menunggu verifikasi";
    rincian = "Menunggu verifikasi admin";
    ajakan = "Lihat detail";
  } else if (s.status === "habis" || s.status === "belum") {
    nilaiSaldo = "Rp0";
    rincian = rincianPotongan;
    ajakan = "Isi saldo";
  } else if (s.status === "memuat") {
    nilaiSaldo = "Memeriksa saldo…";
    rincian = rincianPotongan;
    ajakan = "Lihat saldo";
  } else if (s.status === "gagal") {
    nilaiSaldo = "Saldo belum termuat";
    // Contoh: rincian potongan persis sampel konsep A. Akun asli:
    // sebab gagal berbahasa manusia + rincian potongan.
    rincian = c.state.contoh
      ? rincianPotongan
      : `${lisensiError || "Saldo belum bisa dibaca. Periksa koneksi internetmu lalu coba lagi."} · ${rincianPotongan}`;
    ajakan = mencobaLagi ? "Memuat…" : "Coba lagi";
  } else {
    nilaiSaldo = "Saldo belum tampil";
    rincian = "Masuk Akun Kasol untuk melihat saldo asli kosmu";
    ajakan = "Masuk Akun Kasol";
  }

  const ketukAjakan = () => {
    if (!akun) {
      c.setSheet({ kind: "akunKasol" });
      return;
    }
    if (profilBelumLengkap) {
      c.toast(pesanProfilBelumLengkap(c, profil));
      bukaFormProfil(c);
      return;
    }
    if (s.status === "gagal" && onRetrySaldo) {
      // Muat ulang saldo sungguhan; label "Memuat…" ditahan tampil
      // sebentar supaya ketukan terlihat bekerja walau jawaban server
      // (atau penolakan mode contoh) datang sangat cepat.
      setMencobaLagi(true);
      void Promise.all([
        Promise.resolve(onRetrySaldo()).catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, 450)),
      ]).finally(() => setMencobaLagi(false));
      return;
    }
    c.setSheet({ kind: "saldo" });
  };

  const ikonAjakan = s.status === "gagal"
    ? <RefreshCw size={18} className={mencobaLagi ? "animate-spin" : undefined} />
    : !akun ? <KeyRound size={18} />
    : profilBelumLengkap ? <UserRound size={18} />
    : <Wallet size={18} />;

  return (
    <div className={`akun-card is-${s.status}${profilBelumLengkap ? " profil-belum" : ""}`}>
      <div className="ak-head">
        <AkunAvatar akun={akun} size={46} />
        <span className="ak-identitas">
          <b>{akun ? akun.nama || "Akun Kasol" : "Akun Kasol"}</b>
        </span>
        <span className="ak-peran"><i />{peran}</span>
      </div>
      <div className="ak-garis" />
      <div className="ak-saldo-label">Saldo</div>
      <b className="ak-saldo-nilai">{nilaiSaldo}</b>
      <span className="ak-saldo-rincian">{rincian}</span>
      <div className="ak-kaki">
        <button
          type="button"
          className="ak-btn ak-cta"
          onClick={ketukAjakan}
          disabled={mencobaLagi}
          aria-label={`${ajakan}: ${nilaiSaldo}. ${rincian}`}
        >
          {ikonAjakan}{ajakan}
        </button>
        {akun ? (
          <button
            type="button"
            className="ak-btn ak-keluar"
            aria-label="Keluar dari Akun Kasol"
            onClick={() => confirmKeluarAkunKasol(c)}
          >
            <LogOut size={18} /> Keluar akun
          </button>
        ) : null}
      </div>
    </div>
  );
}

// ------------------------------------------------------- wilayah emsifa
/**
 * Pilihan wilayah berjenjang dari API emsifa (api-wilayah-indonesia),
 * pola kaki5 region.js: provinsi -> kabupaten/kota -> kecamatan ->
 * desa/kelurahan. Fetch lewat proxy server ruang ini (action
 * wilayahEmsifa, multi-BASE + timeout 12 detik + cache persisten
 * server); hasil juga di-cache persisten di perangkat supaya tetap
 * jalan offline sesudah sekali online. API gagal dan cache kosong:
 * pesan jujur + tombol coba lagi, daftar tidak pernah dikarang.
 * Komponen pilihan custom (bukan select bawaan browser) dengan pencarian.
 */
type WilayahLevel = "provinsi" | "kabkota" | "kecamatan" | "desa";
interface WilayahItem { id: string; name: string }

const WILAYAH_CACHE_PREFIX = "kamarkos-wilayah-emsifa-";

/** Nama emsifa huruf besar semua; tampilkan dan simpan rapi. */
function namaWilayah(raw: string): string {
  return raw.toLowerCase().split(" ").map((w) =>
    w === "dki" ? "DKI" : w === "di" ? "DI" : w.charAt(0).toUpperCase() + w.slice(1),
  ).join(" ");
}

function bacaCacheWilayah(path: string): WilayahItem[] | null {
  try {
    const raw = localStorage.getItem(WILAYAH_CACHE_PREFIX + path);
    if (!raw) return null;
    const items = JSON.parse(raw) as WilayahItem[];
    return Array.isArray(items) && items.length ? items : null;
  } catch {
    return null;
  }
}

async function muatWilayah(
  level: WilayahLevel,
  parentId: string,
  paksaSegar = false,
): Promise<WilayahItem[]> {
  const path = level === "provinsi" ? "/provinces.json"
    : level === "kabkota" ? `/regencies/${parentId}.json`
    : level === "kecamatan" ? `/districts/${parentId}.json`
    : `/villages/${parentId}.json`;
  const cache = bacaCacheWilayah(path);
  const segar = async (): Promise<WilayahItem[] | null> => {
    try {
      const res = await api.wilayahEmsifa({ level, parentId });
      if (!res.ok || !res.items.length) return null;
      const items = res.items.map((i) => ({ id: i.id, name: namaWilayah(i.name) }));
      try { localStorage.setItem(WILAYAH_CACHE_PREFIX + path, JSON.stringify(items)); } catch { /* cache perangkat opsional, cache server tetap ada */ }
      return items;
    } catch {
      return null;
    }
  };
  if (cache && !paksaSegar) {
    // Tampil dari cache persisten; segarkan diam-diam untuk berikutnya.
    void segar();
    return cache;
  }
  const items = await segar();
  if (items) return items;
  if (cache) return cache;
  throw new Error("Daftar wilayah belum bisa dimuat.");
}

function WilayahPicker({
  label, level, parentId, parentLabel, valueName, valueId, disabled, onPick,
}: {
  label: string;
  level: WilayahLevel;
  parentId: string;
  parentLabel?: string;
  valueName: string;
  valueId: string;
  disabled?: boolean;
  onPick: (item: WilayahItem) => void;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<WilayahItem[]>([]);
  const [status, setStatus] = useState<"memuat" | "ok" | "gagal">("memuat");
  const [query, setQuery] = useState("");
  const seqRef = useRef(0);

  const muat = async (paksaSegar = false) => {
    const seq = ++seqRef.current;
    setStatus("memuat");
    try {
      const data = await muatWilayah(level, parentId, paksaSegar);
      if (seqRef.current !== seq) return;
      setItems(data);
      setStatus("ok");
    } catch {
      if (seqRef.current !== seq) return;
      setStatus("gagal");
    }
  };

  const buka = () => {
    setQuery("");
    setOpen(true);
    void muat();
  };

  const tersaring = items.filter((i) =>
    i.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Field label={label}>
      <button
        type="button"
        disabled={disabled}
        onClick={buka}
        aria-label={valueName ? `${label}: ${valueName}. Ketuk untuk mengganti` : `Pilih ${label.toLowerCase()}`}
        className={`${inputCls} flex items-center gap-2 text-left disabled:opacity-55`}
      >
        <span className={`min-w-0 flex-1 truncate ${valueName ? "" : "text-[var(--faint)]"}`}>
          {valueName || (disabled && parentLabel ? `Pilih ${parentLabel.toLowerCase()} dulu` : `Pilih ${label.toLowerCase()}`)}
        </span>
        <ChevronDown size={19} className="shrink-0 text-[var(--faint)]" />
      </button>
      {open ? (
        <Sheet title={`Pilih ${label}`} onClose={() => setOpen(false)}>
          {status === "memuat" ? (
            <div className="flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-5 text-sm font-semibold text-[var(--dim)]">
              <RefreshCw size={18} className="animate-spin" />
              Memuat daftar {label.toLowerCase()}…
            </div>
          ) : status === "gagal" ? (
            <div>
              <div className="warnbox">
                <AlertTriangle size={19} />
                <span>Daftar {label.toLowerCase()} belum bisa dimuat dari API wilayah. Periksa koneksi lalu coba lagi.</span>
              </div>
              <SheetActions>
                <GhostBtn ariaLabel={`Coba lagi memuat daftar ${label.toLowerCase()}`} onClick={() => void muat(true)}>
                  <RefreshCw size={17} /> Coba lagi
                </GhostBtn>
              </SheetActions>
            </div>
          ) : (
            <div>
              <SearchInput label={`Cari ${label.toLowerCase()}`} value={query} onChange={setQuery} />
              <div className="max-h-[52dvh] overflow-y-auto">
                {tersaring.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="rowitem"
                    aria-label={`${label} ${item.name}`}
                    aria-pressed={item.id === valueId}
                    onClick={() => { onPick(item); setOpen(false); }}
                  >
                    <span className="tx"><b>{item.name}</b></span>
                    {item.id === valueId ? (
                      <span className="chev" style={{ color: "var(--brand-d)" }}><Check size={20} /></span>
                    ) : null}
                  </button>
                ))}
                {tersaring.length === 0 ? (
                  <p className="py-4 text-center text-sm font-medium text-[var(--dim)]">
                    Tidak ada {label.toLowerCase()} yang cocok dengan “{query}”.
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </Sheet>
      ) : null}
    </Field>
  );
}

// ---------------------------------------------------------------- Pengaturan
function Pengaturan({ c }: { c: C }) {
  const kos = c.state.kos;
  const [form, setForm] = useState({ ...kos, waPenjaga: kos.waPenjaga ?? "" });
  // Form mengikuti data tersimpan: hasil baca-balik profil dari server
  // saat aplikasi dibuka (dan hasil Simpan) langsung tampil di form.
  // Mengetik tidak mengubah data tersimpan, jadi isian tidak tertimpa.
  const kosJson = JSON.stringify(kos);
  useEffect(() => {
    setForm({ ...kos, waPenjaga: kos.waPenjaga ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kosJson]);
  const [apiKey, setApiKey] = useState("");
  const [apiKeyMasked, setApiKeyMasked] = useState<string | null>(c.apiKeyMasked);
  const [busy, setBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; provider: string | null; message: string } | null>(null);
  const [deleteText, setDeleteText] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const isOwner = c.role === "pemilik";
  // Nama dan WhatsApp pemilik otomatis dari Akun Kasol yang sedang masuk
  // dan terkunci, tidak bisa diedit di form. Sesi penjaga bukan pemilik,
  // jadi untuk penjaga yang tampil tetap data pemilik yang tersimpan.
  const pemilikDariAkun = c.akun && c.akun.kosRole !== "penjaga" ? c.akun.nama.trim() : "";
  const waPemilikDariAkun = c.akun && c.akun.kosRole !== "penjaga" ? normalizeWa(c.akun.wa) : "";
  const pemilikTampil = pemilikDariAkun || form.pemilik;
  const waPemilikTampil = waPemilikDariAkun || form.waPemilik;
  // Status saldo dari tabel licenses server, bukan lokal.
  const [lisensi, setLisensi] = useState<KasolLicenseInfo | null>(null);
  const [lisensiGagal, setLisensiGagal] = useState(false);
  const [lisensiError, setLisensiError] = useState("");
  const akunGid = c.akun?.gid ?? "";
  const muatLisensi = () => {
    if (!akunGid) return;
    return kasolLicenseInfo()
      .then((info) => { setLisensi(info); setLisensiGagal(false); setLisensiError(""); })
      .catch((err: unknown) => {
        setLisensiGagal(true);
        setLisensiError(err instanceof Error && err.message
          ? err.message
          : "Saldo belum bisa dibaca. Periksa koneksi internetmu lalu coba lagi.");
      });
  };
  useEffect(() => { muatLisensi(); }, [akunGid]); // eslint-disable-line react-hooks/exhaustive-deps
  const [savingProfile, setSavingProfile] = useState(false);
  const [detail, setDetail] = useState<DetailPengaturan | null>(null);
  const [qrisBusy, setQrisBusy] = useState(false);
  const [qrisError, setQrisError] = useState("");
  const [qrisPreviewUrl, setQrisPreviewUrl] = useState<string | null>(null);
  const qrisInputRef = useRef<HTMLInputElement>(null);
  const saveProfile = async () => {
    if (!isOwner) return c.toast("Pengaturan hanya bisa diubah pemilik.");
    if (!form.nama.trim()) return c.toast("Nama kos wajib diisi.");
    if (!pemilikTampil.trim())
      return c.toast(c.akun
        ? "Nama pemilik diambil dari Akun Kasol, tapi nama akunmu masih kosong."
        : "Masuk Akun Kasol dulu — nama pemilik diambil otomatis dari akunmu.");
    const waDigits = waPemilikTampil.replace(/\D/g, "");
    if (waDigits && waDigits.length < 9) return c.toast("Nomor WhatsApp pemilik belum benar.");
    if (form.waPenjaga.trim() && !validWa(form.waPenjaga))
      return c.toast("Nomor WhatsApp penjaga belum benar. Tulis format 0812….");
    if ((form.bank.trim() && !form.rekening.trim()) || (!form.bank.trim() && form.rekening.trim()))
      return c.toast("Bank dan nomor rekening harus diisi berpasangan, atau dikosongkan dua-duanya.");
    // unit_id stabil properti di katalog KamarKos: dibuat sekali pada simpan
    // pertama, sesudah itu selalu baris katalog yang sama yang diperbarui.
    const unitId = form.unitId || newUnitId();
    const nextKos = {
      ...form,
      unitId,
      nama: form.nama.trim(), pemilik: pemilikTampil.trim(), waPemilik: normalizeWa(waPemilikTampil),
      penjaga: form.penjaga.trim(), waPenjaga: normalizeWa(form.waPenjaga),
      tarifListrik: Number(form.tarifListrik) || 0, tarifAir: Number(form.tarifAir) || 0,
      waMode: "semi" as const,
    };
    setForm({ ...form, unitId, pemilik: nextKos.pemilik, waPemilik: nextKos.waPemilik });
    setSavingProfile(true);
    try {
      const nextState = { ...c.state, kos: nextKos };
      const ok = await c.save(nextState, "pengaturan");
      if (!ok) return;
      if (c.state.contoh) {
        setDetail(null);
        c.toast("[CONTOH] Pengaturan contoh tersimpan di perangkat ini. Data contoh tidak dikirim ke server.");
        return;
      }
      // Toast sukses HANYA sesudah terbukti: (1) katalog+bind+readback,
      // (2) sinkron records, (3) verifikasi tertulis records. Gagal
      // tahap mana pun: pesan spesifik bertahap, form tetap terbuka
      // dengan isian utuh, tidak ada toast "tersimpan" palsu.
      const res = await kasolPushProfile(nextKos, unitId).catch(
        (err: unknown): PushProfileResult => ({
          ok: false, stage: "write", bind: "failed", access: null,
          error: err instanceof Error ? err.message : "Profil belum tersimpan ke katalog.",
        }),
      );
      if (res.access) c.onAkunChange(res.access);
      if (!res.ok || res.bind !== "bound" || res.unitId !== unitId || res.appType !== "kamarkos" || !res.profilServer) {
        c.toast(`${pesanGagalKatalog(res)} Pengaturan belum dinyatakan tersimpan di server — isianmu tetap di form ini, tekan Simpan lagi atau Sinkronkan sekarang.`);
        return;
      }
      const outcome = await c.syncNow(nextState);
      if (!outcome?.ok) {
        c.toast(`${outcome?.message ?? "Gagal pada tahap mengirim data kos ke server: sinkron belum berjalan."} Pengaturan belum dinyatakan tersimpan di server — isianmu tetap di form ini.`);
        return;
      }
      const stateTerbukti = outcome.state ?? nextState;
      let verifikasi: HasilVerifikasiRecords;
      try {
        verifikasi = await c.cekRecordsServer(stateTerbukti);
      } catch (err) {
        const sebab = err instanceof Error ? err.message : "Catatan di server belum bisa dibaca ulang.";
        c.toast(`Gagal pada tahap memeriksa catatan tertulis di server: ${sebab} Pengaturan belum dinyatakan tersimpan di server — isianmu tetap di form ini, tekan Simpan lagi.`);
        return;
      }
      if (!verifikasi.ok) {
        c.toast(`Gagal pada tahap memeriksa catatan tertulis di server: ${verifikasi.pesan} Pengaturan belum dinyatakan tersimpan di server — isianmu tetap di form ini, tekan Simpan lagi.`);
        return;
      }
      setDetail(null);
      c.toast(`Pengaturan tersimpan. Profil terbaca balik dari katalog dan ${verifikasi.diharapkan} catatan terbaca balik dari server dengan isi yang sama.`);
    } finally {
      setSavingProfile(false);
    }
  };

  // Gambar QRIS kos: diunggah apa adanya, pratinjau langsung tampil,
  // tersimpan ke data kos saat Simpan ditekan (sama seperti field lain
  // di modal Akun pembayaran), lalu tampil di tagihan penghuni.
  const uploadQris = async (file: File) => {
    setQrisError("");
    setQrisBusy(true);
    try {
      const res = await c.uploadAsli(file);
      setForm((prev) => ({ ...prev, qrisImageKey: res.key }));
      setQrisPreviewUrl(res.url);
    } catch (err) {
      setQrisError(err instanceof Error ? err.message : "Gambar QRIS gagal diunggah. Coba lagi.");
    } finally {
      setQrisBusy(false);
    }
  };
  const hapusQris = () => {
    setQrisError("");
    setQrisPreviewUrl(null);
    setForm((prev) => ({ ...prev, qrisImageKey: null }));
  };

  const saveKey = async () => {
    if (apiKey.trim().length < 8) return c.toast("API key terlalu pendek, periksa lagi.");
    setBusy(true);
    try {
      const res = await api.setApiKey({ key: apiKey.trim(), role: c.role });
      setApiKeyMasked(res.apiKeyMasked);
      setApiKey("");
      setTestResult(null);
      void queryClient.invalidateQueries({ queryKey: ["kos"] });
      c.toast("API key tersimpan.");
    } catch (err) {
      c.toast(err instanceof Error ? err.message : "Gagal menyimpan API key.");
    } finally {
      setBusy(false);
    }
  };

  const testKey = async () => {
    const candidate = apiKey.trim();
    if (candidate.length > 0 && candidate.length < 8) {
      setTestResult({ ok: false, provider: null, message: "API key terlalu pendek, periksa lagi sebelum dites." });
      return;
    }
    setTestBusy(true);
    setTestResult(null);
    try {
      const res = await api.testApiKey({
        role: c.role,
        key: candidate.length >= 8 ? candidate : null,
      });
      setTestResult(res);
    } catch (err) {
      setTestResult({
        ok: false, provider: null,
        message: err instanceof Error ? err.message : "Tes koneksi gagal dijalankan. Coba lagi.",
      });
    } finally {
      setTestBusy(false);
    }
  };

  const deleteKey = async () => {
    setBusy(true);
    try {
      await api.deleteApiKey({ role: c.role });
      setApiKeyMasked(null);
      setTestResult(null);
      void queryClient.invalidateQueries({ queryKey: ["kos"] });
      c.toast("API key dihapus.");
    } catch (err) {
      c.toast(err instanceof Error ? err.message : "Gagal menghapus API key.");
    } finally {
      setBusy(false);
    }
  };

  const importFile = async (file: File) => {
    let text: string;
    let parsed: { app?: string; data?: { kos?: { nama?: string }; rooms?: unknown[] }; kos?: { nama?: string }; rooms?: unknown[] };
    try {
      text = await file.text();
      parsed = JSON.parse(text) as typeof parsed;
    } catch {
      c.toast("Berkas tidak bisa dibaca. Pastikan berkas backup JSON dari KamarKos.");
      return;
    }
    const data = parsed.app === "KamarKos" && parsed.data ? parsed.data : parsed;
    if (!data.kos?.nama || !Array.isArray(data.rooms)) {
      c.toast("Berkas ini bukan backup KamarKos.");
      return;
    }
    c.confirm(
      "Impor data ini?",
      `Data ${data.kos.nama} (${data.rooms.length} kamar) akan menggantikan data yang sekarang. Backup dulu kalau data sekarang masih mau disimpan.`,
      "Ya, impor",
      () => { void c.importBackup(text); },
    );
  };

  const text = (label: string, key: keyof typeof form, hint?: string) => (
    <Field label={label} hint={hint}>
      <input
        aria-label={label}
        className={inputCls}
        value={String(form[key])}
        disabled={!isOwner}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </Field>
  );
  // Field terkunci dari Akun Kasol: tampil jelas, tidak bisa diedit.
  const terkunci = (label: string, value: string) => (
    <Field label={label}>
      <span className="relative block">
        <input
          aria-label={`${label} (dari Akun Kasol, tidak bisa diedit)`}
          className={`${inputCls} font-semibold`}
          style={{ background: "var(--surface-2)", paddingRight: 44 }}
          value={value}
          readOnly
          placeholder="Otomatis dari Akun Kasol"
        />
        <Lock size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[var(--faint)]" />
      </span>
    </Field>
  );

  // Kelengkapan profil untuk gerbang isi saldo: yang dinilai data
  // tersimpan; daftar kurang di form mengikuti isian saat ini supaya
  // pengguna melihat kemajuannya sebelum menekan Simpan.
  const profil = statusProfilKos(c);
  const kurangForm = kurangProfilKos({ ...form, pemilik: pemilikTampil, waPemilik: waPemilikTampil });

  // Pengaturan di bawah Akun aktif = daftar baris ringkas; tiap baris
  // membuka modal detail berisi form kartu itu.
  useEffect(() => {
    if (bukaProfilBerikutnya) {
      bukaProfilBerikutnya = false;
      setDetail("profil");
    }
    const buka = () => { bukaProfilBerikutnya = false; setDetail("profil"); };
    window.addEventListener("kamarkos-buka-profil", buka);
    return () => window.removeEventListener("kamarkos-buka-profil", buka);
  }, []);
  const barisPengaturan = (
    key: DetailPengaturan, icon: ReactNode, bg: string, warna: string,
    judul: string, ringkasan: string,
  ) => (
    <button
      type="button"
      className="setrow"
      onClick={() => setDetail(key)}
      aria-label={`${judul}. ${ringkasan}. Ketuk untuk membuka detail`}
    >
      <span className="sic" style={{ background: bg, color: warna }}>{icon}</span>
      <span className="tx">
        <b>{judul}</b>
        <span>{ringkasan}</span>
      </span>
      <span className="chev"><ChevronRight size={20} /></span>
    </button>
  );

  return (
    <div>
      <h2 className="scr">Pengaturan</h2>
      {!isOwner ? (
        <div className="warnbox">
          <Lock size={19} />
          <span>Kamu masuk sebagai penjaga. Pengaturan bisa kamu lihat, tapi hanya pemilik yang bisa mengubahnya.</span>
        </div>
      ) : null}

      {/* Kartu akun aktif: khusus kelola Akun Kasol yang sedang masuk —
          identitas, peran, penjaga, saldo, keluar. Profil kos
          tempatnya sendiri di bawah, bukan di kartu ini. */}
      <SectionTitle>Akun aktif</SectionTitle>
      <KartuAkunAktif
        c={c}
        lisensi={lisensi}
        lisensiGagal={lisensiGagal}
        lisensiError={lisensiError}
        onRetrySaldo={muatLisensi}
      />
      <BarisGooglePengaturan
        contoh={c.state.contoh}
        gid={c.akun?.gid ?? null}
        toast={c.toast}
        confirm={c.confirm}
        onSesiBerakhir={() => c.onAkunChange(null)}
      />
      {/* Belum masuk: tombol Masuk Akun Kasol ada di kaki kartu di atas,
          tidak diulang di bawah kartu. Kartu kode pengundang TIDAK ada
          lagi di Pengaturan (perintah Amin 21 Des 2026): pengelolaan
          kode cukup satu tempat di modal isi saldo; atribusi 30 hari
          dari link undangan tetap jalan di belakang layar. */}

      {/* Daftar pengaturan ringkas: tiap baris membuka modal detailnya.
          Kartu Akun aktif di atas tetap seperti semula. */}
      <div className="card" style={{ padding: "6px 16px" }} id="profil-kos">
        {barisPengaturan("profil", <Building2 size={21} />, "var(--brand-soft)", "var(--brand-d)",
          "Profil kos",
          `${kos.nama || "Nama kos belum diisi"}${kos.kabkota ? ` · ${kos.kabkota}` : kos.provinsi ? ` · ${kos.provinsi}` : ""}${profil.lengkap ? "" : " · belum lengkap"}`)}
        {barisPengaturan("pembayaran", <Landmark size={21} />, "var(--green-bg)", "var(--green)",
          "Akun pembayaran",
          form.bank.trim() && form.rekening.trim()
            ? `${form.bank.trim()} ${form.rekening.trim()}${form.qrisImageKey || form.qrisNote.trim() ? " · QRIS" : ""}`
            : form.qrisImageKey
              ? "QRIS terpasang · rekening belum diatur"
              : "Rekening & QRIS belum diatur")}
        {barisPengaturan("ai", <Sparkles size={21} />, "var(--violet-bg)", "var(--violet)",
          "Asisten AI",
          apiKeyMasked ? `API key tersimpan (${apiKeyMasked})` : "API key belum dipasang")}
        {barisPengaturan("backup", <FileJson size={21} />, "var(--blue-bg)", "var(--blue)",
          "Backup & data",
          `${c.counts.kamar} kamar · ${c.counts.penghuniAktif} penghuni aktif · ${c.counts.tagihan} tagihan`)}
        {barisPengaturan("tentang", <ShieldCheck size={21} />, "var(--gray-bg)", "var(--gray-ink)",
          "Tentang & bantuan", "Versi 1.0 · Syarat, Privasi & Refund")}
        {barisPengaturan("aktivitas", <Clock size={21} />, "var(--gray-bg)", "var(--gray-ink)",
          "Aktivitas terakhir",
          c.state.activity[0]?.teks ?? "Belum ada aktivitas")}
        {isOwner ? barisPengaturan("hapus", <Trash2 size={21} />, "var(--red-bg)", "var(--red)",
          "Hapus semua data", "Mulai lagi dari layar buat kos") : null}
      </div>

      {detail === "profil" ? (
        <Sheet title="Profil kos" onClose={() => setDetail(null)}>
          <div className="space-y-3">

        {c.akun && !profil.lengkap ? (
          <div className="warnbox !mb-0">
            <KeyRound size={19} />
            <span>
              {!c.akun.hasAccess ? (
                <>
                  Satu langkah lagi, {c.akun.nama || "pemilik kos"}: lengkapi profil kos ini lalu tekan
                  <b> Simpan</b>. Profilmu otomatis terkirim ke katalog KamarKos dan kamu
                  tercatat sebagai pemiliknya — sesudah itu aplikasi terbuka penuh.{" "}
                </>
              ) : null}
              {kurangForm.length ? (
                <>Yang masih kosong: <b>{kurangForm.join(", ")}</b>. </>
              ) : (
                <>Semua field sudah terisi, tinggal tekan <b>Simpan</b> supaya tersimpan. </>
              )}
              Isi saldo terkunci sampai profil lengkap dan tersimpan.
            </span>
          </div>
        ) : null}
        {text("Nama kos", "nama")}
        {text("Alamat", "alamat")}
        <div className="grid grid-cols-2 gap-3">
          <WilayahPicker
            label="Provinsi"
            level="provinsi"
            parentId=""
            valueName={form.provinsi}
            valueId={form.provinsiId}
            disabled={!isOwner}
            onPick={(item) => setForm({
              ...form, provinsi: item.name, provinsiId: item.id,
              kabkota: "", kabkotaId: "", kecamatan: "", kecamatanId: "", desa: "", desaId: "",
            })}
          />
          <WilayahPicker
            label="Kabupaten/Kota"
            level="kabkota"
            parentId={form.provinsiId}
            parentLabel="Provinsi"
            valueName={form.kabkota}
            valueId={form.kabkotaId}
            disabled={!isOwner || !form.provinsiId}
            onPick={(item) => setForm({
              ...form, kabkota: item.name, kabkotaId: item.id,
              kecamatan: "", kecamatanId: "", desa: "", desaId: "",
            })}
          />
          <WilayahPicker
            label="Kecamatan"
            level="kecamatan"
            parentId={form.kabkotaId}
            parentLabel="Kabupaten/Kota"
            valueName={form.kecamatan}
            valueId={form.kecamatanId}
            disabled={!isOwner || !form.kabkotaId}
            onPick={(item) => setForm({
              ...form, kecamatan: item.name, kecamatanId: item.id, desa: "", desaId: "",
            })}
          />
          <WilayahPicker
            label="Desa/Kelurahan"
            level="desa"
            parentId={form.kecamatanId}
            parentLabel="Kecamatan"
            valueName={form.desa}
            valueId={form.desaId}
            disabled={!isOwner || !form.kecamatanId}
            onPick={(item) => setForm({ ...form, desa: item.name, desaId: item.id })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {terkunci("Nama pemilik", pemilikTampil)}
          {terkunci("WhatsApp pemilik", formatWaTampil(waPemilikTampil))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {text("Nama penjaga", "penjaga")}
          {text("WhatsApp penjaga", "waPenjaga")}
        </div>
        <SheetActions>
          <PrimaryBtn onClick={() => void saveProfile()} disabled={!isOwner || savingProfile}>
            {savingProfile ? "Menyimpan…" : "Simpan"}
          </PrimaryBtn>
        </SheetActions>
          </div>
        </Sheet>
      ) : null}
      {detail === "pembayaran" ? (
        <Sheet title="Akun pembayaran" onClose={() => setDetail(null)}>
          <div className="space-y-3">
        <p className="text-sm text-[var(--dim)]">Rekening dan gambar QRIS ini tampil di tagihan dan link penghuni. Uang langsung masuk ke rekeningmu.</p>
        <div className="grid grid-cols-2 gap-3">
          {text("Bank", "bank")}
          {text("Nomor rekening", "rekening")}
        </div>
        {text("Atas nama rekening", "atasNama")}
        <div>
          <span className="mb-[7px] block text-[13px] font-bold">Gambar QRIS kos</span>
          {form.qrisImageKey ? (
            <>
              {(c.fotoUrls[form.qrisImageKey] ?? qrisPreviewUrl) ? (
                <img
                  src={c.fotoUrls[form.qrisImageKey] ?? qrisPreviewUrl ?? undefined}
                  alt="Gambar QRIS kos"
                  className="max-h-[320px] w-full rounded-2xl bg-[var(--surface-2)] object-contain"
                />
              ) : null}
              <div className="btnrow mt-2.5">
                <button
                  type="button"
                  className="btn danger-outline"
                  disabled={!isOwner || qrisBusy}
                  onClick={hapusQris}
                >
                  <Trash2 size={18} /> Hapus QRIS
                </button>
                <button
                  type="button"
                  className="btn primary"
                  disabled={!isOwner || qrisBusy}
                  onClick={() => qrisInputRef.current?.click()}
                >
                  <Upload size={18} /> {qrisBusy ? "Mengunggah…" : "Ganti QRIS"}
                </button>
              </div>
              <input
                ref={qrisInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Ganti gambar QRIS"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadQris(file);
                  e.target.value = "";
                }}
              />
            </>
          ) : (
            <PhotoButton
              label="Upload gambar QRIS"
              hint="JPG, PNG, atau WebP · maksimal 5 MB"
              accept="image/jpeg,image/png,image/webp"
              previewContain
              busy={qrisBusy}
              disabled={!isOwner}
              previewUrl={null}
              onFile={(file) => void uploadQris(file)}
            />
          )}
          {qrisError ? (
            <p className="pt-2 text-sm font-semibold text-[var(--red)]" role="alert">{qrisError}</p>
          ) : null}
          <p className="pt-2 text-xs leading-relaxed text-[var(--dim)]">
            Penghuni memindai gambar ini untuk membayar tagihannya. Tekan Simpan supaya gambar QRIS tersimpan dan tampil ke penghuni.
          </p>
        </div>
        {text("Catatan QRIS", "qrisNote", "Mis. QRIS atas nama Kos Melati. Kosongkan kalau tidak ada catatan.")}
        <SheetActions>
          <PrimaryBtn onClick={() => void saveProfile()} disabled={!isOwner || savingProfile}>
            {savingProfile ? "Menyimpan…" : "Simpan"}
          </PrimaryBtn>
        </SheetActions>
          </div>
        </Sheet>
      ) : null}
      {detail === "ai" ? (
        <Sheet title="Asisten AI" onClose={() => setDetail(null)}>
          <div className="space-y-3">

        
        <div className="keybox !mb-0">
          <KeyRound size={20} />
          <code>{apiKeyMasked ?? "Belum dipasang"}</code>
          <Badge tone={apiKeyMasked ? "green" : "gray"}>{apiKeyMasked ? "Tersimpan" : "Belum tersambung"}</Badge>
        </div>
        <div className="warnbox" style={{ margin: 0 }}>
          <AlertTriangle size={19} />
          <span>Asisten AI <b>belum aktif</b> — membaca bukti/meteran otomatis belum berjalan. API key yang disimpan belum dipakai untuk apa pun.</span>
        </div>
        <p className="text-sm text-[var(--dim)]">
          Nanti, API key AI milikmu membantu membaca bukti pembayaran dan foto meteran. Biaya pemakaian mengikuti akun API key kamu.
        </p>
        <Field label="API key" hint="Hanya 4 karakter terakhir yang ditampilkan setelah tersimpan.">
          <input
            {...FIELDS.setApiKey.key}
            aria-label="API key AI"
            className={inputCls}
            type="password"
            autoComplete="off"
            placeholder="Tempel API key di sini"
            value={apiKey}
            disabled={!isOwner}
            onChange={(e) => { setApiKey(e.target.value); setTestResult(null); }}
          />
        </Field>
        {testResult ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-sm font-semibold leading-snug"
            style={{
              background: testResult.ok ? "var(--green-bg)" : "var(--red-bg)",
              color: testResult.ok ? "var(--brand-d)" : "var(--red)",
            }}
          >
            {testResult.ok ? <Check size={18} className="mt-0.5 flex-none" /> : <AlertTriangle size={18} className="mt-0.5 flex-none" />}
            <span>{testResult.message}</span>
          </div>
        ) : null}
        <SheetActions>
          <PrimaryBtn onClick={() => void saveKey()} disabled={!isOwner || busy || testBusy || apiKey.trim().length < 8}>
            {busy ? "Menyimpan…" : apiKeyMasked ? "Ganti API key" : "Sambungkan"}
          </PrimaryBtn>
          <button
            type="button"
            className="btn brand-outline block"
            disabled={!isOwner || busy || testBusy}
            onClick={() => void testKey()}
          >
            <RefreshCw size={18} /> {testBusy ? "Menguji koneksi…" : "Tes koneksi"}
          </button>
          {apiKeyMasked ? (
            <GhostBtn onClick={() => void deleteKey()} disabled={!isOwner || busy || testBusy}>
              <Trash2 size={18} /> Hapus API key
            </GhostBtn>
          ) : null}
        </SheetActions>
          </div>
        </Sheet>
      ) : null}
      {detail === "backup" ? (
        <Sheet title="Backup & data" onClose={() => setDetail(null)}>
          <div className="space-y-3">

        
        <p className="text-sm text-[var(--dim)]">
          {c.counts.kamar} kamar · {c.counts.penghuniAktif} penghuni aktif · {c.counts.tagihan} tagihan · {c.counts.pembayaran} pembayaran tercatat.
        </p>
        <SheetActions>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              className="btn primary block"
              disabled={!isOwner}
              onClick={() => void c.exportBackup()}
            >
              <Download size={18} /> Backup data
            </button>
            <button
              type="button"
              className="btn brand-outline block"
              disabled={!isOwner}
              onClick={() => importRef.current?.click()}
            >
              <Upload size={18} /> Impor backup
            </button>
          </div>
        </SheetActions>
        <input
          ref={importRef}
          type="file"
          accept="application/json,.json"
          aria-label="Pilih berkas backup JSON"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
            e.target.value = "";
          }}
        />
        <p className="text-xs text-[var(--dim)]">Foto bukti, meteran, komplain, dan gambar QRIS ikut tersimpan di berkas backup.</p>
          </div>
        </Sheet>
      ) : null}
      {detail === "tentang" ? (
        <Sheet title="Tentang & bantuan" onClose={() => setDetail(null)}>
          <div className="space-y-3">

        
        <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-2">
          <InfoRow label="Aplikasi" value="KamarKos by Kasol" />
          <InfoRow label="Versi" value="1.0" />
        </div>
        <p className="text-sm leading-relaxed text-[var(--dim)]">
          Butuh bantuan? Siapkan nama kos dan ceritakan kendalanya, lalu hubungi tim Kasol melalui kanal dukungan resmi.
        </p>
        <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-1">
          <LegalRows />
        </div>
          </div>
        </Sheet>
      ) : null}
      {detail === "aktivitas" ? (
        <Sheet title="Aktivitas terakhir" onClose={() => setDetail(null)}>
          <div className="">

        {c.state.activity.slice(0, 5).map((a) => (
          <div key={a.id} className="rowitem">
            <span className="tx">
              <b style={{ whiteSpace: "normal", fontWeight: 600 }}>{a.teks}</b>
              <span>{tgl(a.tanggal)}</span>
            </span>
          </div>
        ))}
        {c.state.activity.length === 0 ? (
          <div className="empty"><p>Belum ada aktivitas.</p></div>
        ) : null}
          </div>
        </Sheet>
      ) : null}
      {detail === "hapus" ? (
        <Sheet title="Hapus semua data" onClose={() => setDetail(null)}>
          <div className="space-y-3">

          <p className="font-extrabold text-[var(--red)]">Hapus semua data</p>
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            Semua kamar, penghuni, tagihan, pembayaran, tiket, meteran, dan API key dihapus permanen. Backup dulu kalau masih ada yang mau disimpan.
          </p>
          <Field label="Ketik HAPUS untuk melanjutkan">
            <input
              aria-label="Ketik HAPUS untuk menghapus semua data"
              className={inputCls}
              value={deleteText}
              placeholder="HAPUS"
              autoCapitalize="characters"
              onChange={(e) => setDeleteText(e.target.value)}
            />
          </Field>
          <SheetActions>
          <PrimaryBtn
            danger
            disabled={deleteText.trim() !== "HAPUS" || c.pending}
            onClick={() => c.confirm(
              "Hapus semua data?",
              "Tindakan ini tidak bisa dibatalkan. Kamu akan mulai lagi dari layar buat kos.",
              "Ya, hapus semua",
              () => { void c.deleteAllData(); },
            )}
          >
            <Trash2 size={19} /> Hapus semua data
          </PrimaryBtn>
          </SheetActions>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- Sheets
function SheetHost({ c, sheet }: { c: C; sheet: SheetState }) {
  const close = () => c.setSheet(null);
  switch (sheet.kind) {
    case "confirm":
      return (
        <Sheet title={sheet.title} onClose={close}>
          <p className="text-sm text-[var(--dim)]">{sheet.body}</p>
          <SheetActions>
            <PrimaryBtn onClick={() => { close(); sheet.fn(); }}>{sheet.label}</PrimaryBtn>
            <GhostBtn onClick={close}>Batal</GhostBtn>
          </SheetActions>
        </Sheet>
      );
    case "room":
      return <RoomSheet c={c} roomId={sheet.roomId} />;
    case "roomForm":
      return <RoomForm c={c} roomId={sheet.roomId} />;
    case "tenantForm":
      return <TenantForm c={c} roomId={sheet.roomId} tenantId={sheet.tenantId} />;
    case "move":
      return <MoveSheet c={c} tenantId={sheet.tenantId} />;
    case "checkout":
      return <CheckoutSheet c={c} tenantId={sheet.tenantId} />;
    case "bill":
      return <BillSheet c={c} billId={sheet.billId} />;
    case "cash":
      return <CashForm c={c} billId={sheet.billId} />;
    case "ticket":
      return <TicketSheet c={c} ticketId={sheet.ticketId} />;
    case "ticketForm":
      return <TicketForm c={c} roomId={sheet.roomId} asTenantId={sheet.asTenantId} />;
    case "meterForm":
      return <MeterForm c={c} roomId={sheet.roomId} jenis={sheet.jenis} />;
    case "expenseForm":
      return <ExpenseForm c={c} />;
    case "issueBills":
      return <IssueBillsSheet c={c} />;
    case "cashPick":
      return <CashPickSheet c={c} />;
    case "waPreview":
      return <WaPreviewSheet c={c} billId={sheet.billId} />;
    case "propInfo":
      return <PropInfoSheet c={c} />;
    case "akunKasol":
      return <AkunKasolSheet c={c} />;
    case "saldo":
      return <SaldoSheet c={c} />;
  }
}

/**
 * Keluar Akun Kasol dengan konfirmasi custom. signOut scope local (hanya
 * perangkat ini, pola ekosistem kasol), sesi tersimpan dibersihkan, lalu
 * kembali ke layar Masuk/Daftar. Data kos lokal tidak ikut terhapus.
 */
function confirmKeluarAkunKasol(c: C) {
  const akun = c.akun;
  c.confirm(
    "Keluar dari Akun Kasol?",
    `${akun?.nama || "Akun Kasol"}${akun?.wa ? ` (${akun.wa})` : ""} akan keluar di perangkat ini saja. Data kos tetap tersimpan dan tidak ikut terhapus. Masuk lagi kapan pun dengan nomor WhatsApp dan PIN kamu.`,
    "Ya, keluar",
    () => {
      void kasolLogout().then(() => {
        c.onAkunChange(null);
        c.toast("Kamu sudah keluar dari Akun Kasol di perangkat ini. Data kos tetap tersimpan.");
      });
    },
  );
}

/**
 * Modal isi saldo KamarKos konsep A "saldo raksasa" (pilihan Amin
 * 21 Des 2026): kartu hijau saldo terbesar + status bahasa manusia,
 * panel putih chip nominal 3 kolom + total + Lanjut bayar, kode
 * referral/promo, riwayat potong ringkas paling bawah. Isi Rp100.000,
 * Rp500.000, atau nominal custom;
 * saldo otomatis terpotong per hari: kamar terisi x Rp300. Alur bayar:
 * pilih nominal -> tampil dua cara bayar (gambar QRIS yang bisa
 * diperbesar/diunduh dan rekening bank dengan tombol salin nomor, keduanya
 * dibaca segar dari pengaturan Control di tabel settings server setiap
 * modal dibuka) -> pengguna menekan "Saya sudah bayar" -> upload bukti
 * pembayaran (JPG/PNG/WebP maks 5 MB, pratinjau, bisa ganti sebelum
 * kirim) -> bukti terkirim ke server untuk verifikasi admin -> status
 * menunggu verifikasi dengan nominal terkunci (tidak ada ganti nominal;
 * yang tersisa Selesai dan Periksa status saldo). Saldo hanya bertambah
 * setelah pembayaran terverifikasi dan server memperbarui angka saldo.
 * Gerbang profil (aturan pemilik 2026-12-11): profil kos belum lengkap
 * dan tersimpan, modal ini tidak membuka pilihan nominal sama sekali —
 * isinya arahan melengkapi form profil dulu.
 * Kode referral/promo/diskon (skema pemilik 2026-12-13): satu-satunya
 * jalur beli Kasol di aplikasi ini modal isi saldo ini, jadi form kode
 * universalnya satu kolom + tombol Pakai di langkah pilih nominal,
 * sebelum pembayaran. Pakai memvalidasi kode ke validator bersama
 * Control (RPC referral_validate_code lewat server ruang ini, JWT sesi
 * pembeli server-side): kode valid pembelian pertama memberi diskon 5%
 * yang memotong nominal BAYAR, saldo yang masuk tetap nominal top-up
 * penuh (isi Rp100.000 berkode: bayar Rp95.000, saldo masuk Rp100.000).
 * Kode gagal/bukan pembelian pertama/kode sendiri menampilkan sebab
 * jujur bahasa awam dan total tidak berubah. Atribusi referral
 * otomatis (2026-12-14): kode pengundang dari link ?ref=/chip
 * (30 hari, klik terakhir) terisi otomatis di form ini dan divalidasi
 * otomatis; chip-nya terlihat di modal ini, gerbang, dan Pengaturan,
 * bisa diganti/dihapus. Bila promo isian form dan referral pengundang
 * keduanya bisa dipakai, pengguna memilih sendiri lewat kartu
 * pilihan visual (promo saja, referral saja, atau keduanya bertumpuk; bukan diambil terbesar
 * diam-diam). Top-up mengunci kode yang dipakai + kode pengundang:
 * pengajuan menyimpan referral_code, promo_code, discount_amount,
 * amount_before_discount, nominal bayar final, dan atribusi terkunci,
 * sesudah validasi ulang saat bukti dikirim — termasuk top-up
 * berikutnya dalam masa atribusi yang diskonnya sudah tidak berlaku
 * tapi kode pengundangnya tetap tercatat. Angka
 * fee/tier/pencairan mitra urusan portal mitra dan tidak ditampilkan
 * ke pengguna KamarKos.
 * Jalur TES (akun uji bertanda "UJI KAMARKOS" saja): pembayaran tanpa
 * uang asli dengan bukti TES bertanda TES, verifikasi admin jalur TES
 * menerbitkan saldo TES terpisah bertanda TES — tidak masuk antrean
 * verifikasi produksi dan tidak mencemari saldo pelanggan asli.
 */
function SaldoSheet({ c }: { c: C }) {
  const profil = statusProfilKos(c);
  const profilBelumLengkap = Boolean(c.akun) && !profil.lengkap;
  const [lisensi, setLisensi] = useState<KasolLicenseInfo | null>(null);
  const [lisensiGagal, setLisensiGagal] = useState(false);
  const [lisensiError, setLisensiError] = useState("");
  const [memeriksa, setMemeriksa] = useState(false);
  const akunGid = c.akun?.gid ?? "";
  const [pending, setPending] = useState<SaldoPending | null>(() => {
    const p = bacaSaldoPending();
    return p && akunGid && p.gid === akunGid ? p : null;
  });
  const [pilihan, setPilihan] = useState<number | "custom">(() =>
    pending && (PILIHAN_ISI_SALDO as readonly number[]).includes(pending.nominal)
      ? pending.nominal
      : pending
        ? "custom"
        : 100000,
  );
  // Nominal custom disimpan apa adanya (teks ketikan) supaya validasi
  // bisa membedakan kosong / nol / negatif / bukan angka secara spesifik.
  const [customRaw, setCustomRaw] = useState(() =>
    pending && !(PILIHAN_ISI_SALDO as readonly number[]).includes(pending.nominal)
      ? String(pending.nominal)
      : "",
  );
  const [customDicoba, setCustomDicoba] = useState(false);
  // Form kode universal (referral/promo/diskon satu kolom), divalidasi
  // ke validator bersama Control. Form terisi otomatis dari atribusi
  // referral (link ?ref=/chip) dan divalidasi otomatis; pengguna bisa
  // mengganti isinya dengan kode lain (mis. promo). Bila kode
  // pengundang dan kode isian form keduanya bisa dipakai, pengguna
  // memilih sendiri mana yang dipakai lewat kartu pilihan visual —
  // tidak diam-diam diambil yang terbesar. Hasil validasi hanya
  // berlaku untuk nominal + kode persis saat dicek.
  const [kodePromo, setKodePromo] = useState(() => c.atribusi?.code ?? "");
  const [kodeHasil, setKodeHasil] = useState<{
    kunci: string;
    kandidat: { kode: string; sumber: "atribusi" | "form"; hasil: HasilValidasiKode }[];
  } | null>(null);
  const [pilihanKode, setPilihanKode] = useState<string | null>(null);
  const [kodePesan, setKodePesan] = useState("");
  const [kodeMemeriksa, setKodeMemeriksa] = useState(false);
  const kodeSeq = useRef(0);
  const [langkah, setLangkah] = useState<"opsi" | "bayar" | "bukti" | "menunggu" | "tesSelesai">(
    pending ? pending.tahap : "opsi",
  );
  // Jalur TES hanya akun uji bertanda jelas; saldo TES dibaca dari
  // record TES akun itu sendiri, terpisah dari saldo asli server.
  const akunUji = akunUjiTes(c.akun?.nama);
  const [saldoTes, setSaldoTes] = useState<number | null>(null);
  const [tesBusy, setTesBusy] = useState(false);
  const [tesError, setTesError] = useState("");
  const [tesHasil, setTesHasil] = useState<PengajuanTes | null>(null);
  const [buktiFile, setBuktiFile] = useState<File | null>(null);
  const [buktiPreview, setBuktiPreview] = useState<string | null>(null);
  const [buktiError, setBuktiError] = useState("");
  const [mengirimBukti, setMengirimBukti] = useState(false);
  const [caraBayar, setCaraBayar] = useState<{
    status: "memuat" | "ok" | "gagal";
    data: KasolPaymentSettings | null;
  }>({ status: "memuat", data: null });
  const [qrisBesar, setQrisBesar] = useState(false);
  const [qrisGagal, setQrisGagal] = useState(false);
  const [unduhBusy, setUnduhBusy] = useState(false);
  const atasRef = useRef<HTMLDivElement>(null);
  const caraBayarSeq = useRef(0);

  const langkahAwalRef = useRef(true);
  useEffect(() => {
    if (langkahAwalRef.current) { langkahAwalRef.current = false; return; }
    const el = atasRef.current;
    const scroller = el?.closest<HTMLElement>("[data-sheet-scroll]");
    if (scroller) scroller.scrollTo({ top: 0 });
  }, [langkah]);

  /**
   * QRIS + rekening dari pengaturan Control (tabel settings server),
   * dibaca segar lewat proxy setiap modal dibuka dan setiap lanjut ke
   * langkah bayar — tidak di-hardcode, tidak di-cache.
   */
  const muatCaraBayar = async () => {
    const seq = ++caraBayarSeq.current;
    setCaraBayar((prev) => ({ status: "memuat", data: prev.data }));
    try {
      const data = await kasolPaymentSettings();
      if (caraBayarSeq.current !== seq) return;
      setQrisGagal(false);
      setCaraBayar({ status: "ok", data });
    } catch {
      if (caraBayarSeq.current !== seq) return;
      setCaraBayar({ status: "gagal", data: null });
    }
  };

  useEffect(() => {
    // Profil belum lengkap: cara bayar tidak dimuat, nominal tidak dibuka.
    if (!profilBelumLengkap && !c.state.contoh) void muatCaraBayar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const muatLisensi = async (umumkan = false) => {
    if (!akunGid) return;
    setMemeriksa(true);
    try {
      const info = await kasolLicenseInfo();
      setLisensi(info);
      setLisensiGagal(false);
      setLisensiError("");
      if (umumkan) c.toast("Status saldo diperbarui dari server.");
    } catch (err) {
      setLisensiGagal(true);
      setLisensiError(err instanceof Error && err.message ? err.message : "");
      if (umumkan) c.toast("Status saldo belum bisa dimuat. Coba lagi sebentar lagi.");
    } finally {
      setMemeriksa(false);
    }
  };

  useEffect(() => {
    if (!akunGid || c.state.contoh) return;
    let alive = true;
    kasolLicenseInfo()
      .then((info) => { if (alive) { setLisensi(info); setLisensiGagal(false); setLisensiError(""); } })
      .catch((err: unknown) => {
        if (!alive) return;
        setLisensiGagal(true);
        setLisensiError(err instanceof Error && err.message ? err.message : "");
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [akunGid]);

  useEffect(() => {
    if (!akunUji || !akunGid) return;
    let alive = true;
    kasolSaldoTes()
      .then((r) => { if (alive) setSaldoTes(r.saldoTes); })
      .catch(() => { if (alive) setSaldoTes(null); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [akunUji, akunGid]);

  const s = bacaStatusSaldo(c.state, akunGid, lisensi, lisensiGagal, pending);
  const customBersih = customRaw.trim().replace(/[\.\s]/g, "");
  const custom = /^\d+$/.test(customBersih) ? Number(customBersih) : 0;
  const customSalah = pilihan !== "custom" ? ""
    : !customRaw.trim() ? "Isi nominalnya dulu, mis. 250.000."
    : /^-/.test(customRaw.trim()) ? "Nominal tidak boleh negatif. Isi angka di atas nol, mis. 250.000."
    : !/^\d+$/.test(customBersih) ? "Nominal harus angka saja, mis. 250.000."
    : custom <= 0 ? "Nominal harus di atas nol, mis. 250.000."
    : "";
  const nominal = pilihan === "custom" ? (customSalah ? 0 : custom) : pilihan;
  const kodeForm = kodePromo.trim().toUpperCase();
  const kodeAtribusi = c.atribusi?.code ?? "";
  // Kandidat kode: kode pengundang dari atribusi dan/atau kode isian
  // form bila berbeda. Form dikosongkan = tidak pakai kode untuk
  // top-up ini (atribusi tetap tersimpan untuk berikutnya).
  const kunciKode = `${nominal}|${kodeAtribusi}|${kodeForm}`;
  const kandidatKode = kodeHasil?.kunci === kunciKode ? kodeHasil.kandidat : [];
  const kandidatValid = kandidatKode.filter((k) => k.hasil.valid);
  const perluPilihanKode = kandidatValid.length > 1;
  const kandidatTerpilih = perluPilihanKode
    ? kandidatValid.find((k) => k.kode === pilihanKode) ?? null
    : kandidatValid[0] ?? null;
  // Keputusan nobi 14 Des 2026 (dokumen kanonis atribusi): promo
  // bertumpuk dengan referral — pengguna memilih promo saja,
  // referral saja, atau keduanya bertumpuk. Tidak ada pilihan
  // bawaan dan tidak diam-diam diambil yang terbesar.
  const bisaTumpuk = perluPilihanKode &&
    kandidatValid.every((k) => k.hasil.discountAmount > 0);
  const tumpukDipilih = bisaTumpuk && pilihanKode === "__keduanya__";
  const diskonTumpuk = Math.min(
    nominal,
    kandidatValid.reduce((sum, k) => sum + k.hasil.discountAmount, 0),
  );
  const diskonKode = tumpukDipilih
    ? diskonTumpuk
    : kandidatTerpilih?.hasil.discountAmount ?? 0;
  const totalBayar = nominal > 0 ? nominal - diskonKode : 0;
  const labelJenisKode = (hasil: HasilValidasiKode) => (hasil.kind === "promo" ? "Promo" : "Referral");
  // Kode pengundang hanya terkunci bila validator menyatakan valid
  // dan berhak tercatat; kode sendiri/tidak aktif tidak terkunci.
  const atribusiTerkunci = kodeForm && kandidatKode.some(
    (k) => k.sumber === "atribusi" && k.hasil.valid && k.hasil.feeEligible,
  ) ? c.atribusi : null;
  const cukupLabel = (saldo: number) => {
    const hari = cukupHari(saldo, s.kamarTerisi);
    return hari === null ? "Tidak terpotong selama kamar kosong" : `Cukup ±${hari} hari`;
  };
  // Riwayat potong CONTOH (hanya mode contoh): gambaran bentuk riwayat
  // ledger saldo asli nanti — Rp300 x kamar terisi per hari, 3 hari
  // terakhir dari tanggal data contoh. Bukan potongan sungguhan.
  const riwayatPotongContoh = c.state.contoh
    ? [2, 1, 0].map((mundur) => {
        const d = new Date(`${c.state.today}T00:00:00`);
        d.setDate(d.getDate() - mundur);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return { iso, kamar: s.kamarTerisi, jumlah: s.potonganPerHari };
      })
    : [];

  // Sebab kode tidak memberi diskon, bahasa awam apa adanya dari
  // validator Control. Total tidak berubah pada semua sebab ini.
  const pesanKodeGagal = (k: { kode: string; sumber: "atribusi" | "form"; hasil: HasilValidasiKode }): string => {
    const hasil = k.hasil;
    switch (hasil.reason) {
      case "own_code":
        return k.sumber === "atribusi"
          ? `Kode pengundang ${k.kode} adalah kode kamu sendiri, jadi tidak bisa dipakai untuk pembelianmu dan tidak tercatat sebagai pengundang. Total bayar tidak berubah.`
          : "Ini kode kamu sendiri, jadi tidak bisa dipakai untuk pembelianmu. Total bayar tidak berubah.";
      case "not_first_purchase":
        return `Kode ${k.kode} valid dan tetap tercatat sebagai kode pengundang untuk isi saldo ini, tapi diskon 5% hanya untuk pembelian pertama di Kasol. Total bayar tidak berubah — kamu tetap bisa lanjut bayar seperti biasa.`;
      case "code_inactive":
        return "Kode ini sudah tidak aktif. Total bayar tidak berubah.";
      case "not_signed_in":
        return "Masuk Akun Kasol dulu supaya kode bisa dicek. Total bayar tidak berubah.";
      case "network":
        return "Pemeriksaan kode belum bisa menghubungi server. Periksa koneksi lalu tekan Pakai lagi. Total bayar belum berubah.";
      case "invalid_amount":
        return "Nominal isi saldo belum benar, jadi kode belum bisa dicek. Total bayar tidak berubah.";
      default:
        return `Kode ${k.kode} tidak ditemukan atau tidak berlaku untuk isi saldo ini. Periksa lagi tulisannya. Total bayar tidak berubah.`;
    }
  };
  // Pakai kode: validasi kandidat kode (pengundang dari atribusi
  // dan/atau isian form) ke validator bersama Control lewat server
  // ruang ini. Diskon hanya diterapkan dari jawaban server itu —
  // tidak pernah dihitung/dikarang di klien.
  type KandidatKode = { kode: string; sumber: "atribusi" | "form"; hasil: HasilValidasiKode };
  const pakaiKode = async (): Promise<KandidatKode[] | null> => {
    if (!kodeForm) {
      setKodePesan("Isi kodenya dulu, lalu tekan Pakai.");
      return null;
    }
    if (nominal <= 0) {
      setKodePesan("Pilih nominal isi saldo dulu, lalu tekan Pakai.");
      return null;
    }
    if (!c.akun) {
      setKodePesan("Masuk Akun Kasol dulu supaya kode bisa dicek.");
      return null;
    }
    const daftar: { kode: string; sumber: "atribusi" | "form" }[] = [];
    if (kodeAtribusi && kodeForm !== kodeAtribusi) {
      daftar.push({ kode: kodeAtribusi, sumber: "atribusi" });
    }
    daftar.push({ kode: kodeForm, sumber: kodeForm === kodeAtribusi ? "atribusi" : "form" });
    const seq = ++kodeSeq.current;
    setKodeMemeriksa(true);
    setKodePesan("");
    try {
      const kandidat = await Promise.all(daftar.map(async (d) => ({
        ...d,
        hasil: await kasolValidateKode(d.kode, nominal),
      })));
      if (kodeSeq.current === seq) {
        setKodeHasil({ kunci: kunciKode, kandidat });
        setPilihanKode(null);
        const pesan = kandidat
          .filter((k) => !k.hasil.valid || k.hasil.discountAmount <= 0)
          .map((k) => pesanKodeGagal(k));
        setKodePesan(pesan.join(" "));
      }
      return kandidat;
    } catch {
      if (kodeSeq.current === seq) {
        setKodeHasil(null);
        setKodePesan("Pemeriksaan kode belum bisa menghubungi server. Periksa koneksi lalu tekan Pakai lagi. Total bayar belum berubah.");
      }
      return null;
    } finally {
      if (kodeSeq.current === seq) setKodeMemeriksa(false);
    }
  };

  // Validasi otomatis: form terisi atribusi saat modal dibuka, dan
  // setiap nominal/kode berubah hasil lama gugur lalu dicek ulang
  // sendiri (jeda singkat supaya ketikan nominal custom tidak
  // membanjiri validator). Tombol Pakai tetap ada untuk cek manual.
  useEffect(() => {
    if (langkah !== "opsi" || !akunGid || nominal <= 0 || !kodeForm) return;
    if (kodeHasil?.kunci === kunciKode) return;
    const timer = window.setTimeout(() => { void pakaiKode(); }, 700);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [langkah, akunGid, nominal, kodeForm, kodeAtribusi]);

  // Chip atribusi di dalam modal diganti/dihapus: form mengikuti kode
  // pengundang terbaru dan hasil cek lama dibuang.
  const gantiAtribusiDiModal = (a: AtribusiReferral | null) => {
    const lama = c.atribusi?.code ?? "";
    c.onAtribusiChange(a);
    if (a) setKodePromo(a.code);
    else if (kodeForm === lama) setKodePromo("");
    setKodeHasil(null);
    setPilihanKode(null);
    setKodePesan("");
  };

  const lanjut = async () => {
    if (!c.akun || profilBelumLengkap) return;
    if (nominal <= 0) {
      setCustomDicoba(true);
      return;
    }
    // Kode terisi tapi belum dicek untuk nominal ini: cek dulu ke
    // validator supaya total di langkah bayar sudah final.
    let kandidat = kandidatKode;
    if (kodeForm && kandidat.length === 0) {
      const hasil = await pakaiKode();
      if (!hasil) return;
      kandidat = hasil;
    }
    // Server tidak terjangkau saat memeriksa: jangan lanjut tanpa
    // kode yang terkunci — total dan kode pengundang harus pasti.
    if (kandidat.some((k) => k.hasil.reason === "network" || k.hasil.reason === "not_signed_in")) {
      setKodePesan("Pemeriksaan kode belum bisa menghubungi server. Periksa koneksi lalu tekan Pakai lagi sebelum lanjut bayar.");
      return;
    }
    const valid = kandidat.filter((k) => k.hasil.valid);
    let terpilih: KandidatKode | null = null;
    let tumpuk = false;
    if (valid.length > 1) {
      // Promo dan referral keduanya bisa dipakai: pengguna memilih
      // sendiri lewat kartu pilihan (salah satu atau keduanya
      // bertumpuk), tidak diambil terbesar diam-diam.
      tumpuk = pilihanKode === "__keduanya__" &&
        valid.every((k) => k.hasil.discountAmount > 0);
      terpilih = tumpuk ? null : valid.find((k) => k.kode === pilihanKode) ?? null;
      if (!tumpuk && !terpilih) {
        setKodePesan("Ada dua kode yang bisa dipakai. Pilih dulu mana yang dipakai pada kartu pilihan di atas, lalu tekan Lanjut bayar.");
        return;
      }
    } else {
      terpilih = valid[0] ?? null;
    }
    // Kode referral yang terkunci pada top-up ini: kode referral
    // terpilih, atau kode pengundang atribusi yang valid bila diskon
    // promo yang dipilih — pengundang tetap tercatat pada top-up ini
    // dan top-up berikutnya selama masa atribusi 30 hari, walau
    // diskon 5% hanya pembelian pertama.
    const referralKandidat = tumpuk
      ? valid.find((k) => k.hasil.kind !== "promo") ?? null
      : terpilih && terpilih.hasil.kind !== "promo"
        ? terpilih
        : kandidat.find((k) => k.sumber === "atribusi" && k.hasil.valid &&
            k.hasil.feeEligible && k.hasil.kind !== "promo") ?? null;
    const promoKandidat = tumpuk
      ? valid.find((k) => k.hasil.kind === "promo") ?? null
      : terpilih?.hasil.kind === "promo" ? terpilih : null;
    const diskon = tumpuk
      ? Math.min(nominal, valid.reduce((sum, k) => sum + k.hasil.discountAmount, 0))
      : terpilih?.hasil.discountAmount ?? 0;
    const data: SaldoPending = {
      nominal,
      nominalBayar: nominal - diskon,
      discountAmount: diskon,
      referralCode: referralKandidat
        ? referralKandidat.hasil.referralCode ?? referralKandidat.kode
        : null,
      promoCode: promoKandidat
        ? promoKandidat.hasil.promoCode ?? promoKandidat.kode
        : null,
      discountSource: tumpuk
        ? "referral+promo"
        : terpilih
          ? terpilih.hasil.discountSource ??
            (terpilih.hasil.kind === "promo" ? "promo" : "referral")
          : null,
      atribusiCode: kandidat.some(
        (k) => k.sumber === "atribusi" && k.hasil.valid && k.hasil.feeEligible,
      ) ? c.atribusi?.code ?? null : null,
      atribusiExpiresAt: kandidat.some(
        (k) => k.sumber === "atribusi" && k.hasil.valid && k.hasil.feeEligible,
      ) ? c.atribusi?.expiresAt ?? null : null,
      topupId: `topup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      dipilihPada: c.state.today, tahap: "bayar", gid: c.akun.gid,
    };
    simpanSaldoPending(data);
    setPending(data);
    setTesError("");
    setLangkah("bayar");
    void muatCaraBayar();
  };

  // Validasi ulang kode terkunci tepat sebelum pengajuan dibuat
  // (kontrak validator): referral dan promo dicek masing-masing,
  // diskon mengikuti sumber yang dipilih pengguna, kode pengundang
  // tetap terkunci selama valid dan berhak tercatat — termasuk
  // top-up berikutnya dalam masa atribusi yang diskonnya sudah tidak
  // berlaku. Server tidak terjangkau = berhenti, kode tidak dibuang.
  const validasiUlangKode = async (
    p: SaldoPending,
  ): Promise<{ pengajuan: SaldoPending; berubah: boolean }> => {
    if (!p.referralCode && !p.promoCode) return { pengajuan: p, berubah: false };
    const [hasilReferral, hasilPromo] = await Promise.all([
      p.referralCode ? kasolValidateKode(p.referralCode, p.nominal) : Promise.resolve(null),
      p.promoCode ? kasolValidateKode(p.promoCode, p.nominal) : Promise.resolve(null),
    ]);
    if ([hasilReferral, hasilPromo].some((h) =>
      h && (h.reason === "network" || h.reason === "not_signed_in"))) {
      throw new Error("Pemeriksaan kode belum bisa menghubungi server. Periksa koneksi lalu kirim lagi — kode yang terkunci tidak berubah.");
    }
    const referralCode = hasilReferral?.valid && hasilReferral.feeEligible
      ? hasilReferral.referralCode ?? p.referralCode
      : null;
    const promoCode = hasilPromo?.valid ? hasilPromo.promoCode ?? p.promoCode : null;
    const discountAmount = p.discountSource === "referral+promo"
      ? Math.min(p.nominal,
          (hasilReferral?.valid ? hasilReferral.discountAmount : 0) +
          (hasilPromo?.valid ? hasilPromo.discountAmount : 0))
      : p.discountSource === "promo"
        ? (hasilPromo?.valid ? hasilPromo.discountAmount : 0)
        : p.discountSource === "referral"
          ? (hasilReferral?.valid ? hasilReferral.discountAmount : 0)
          : 0;
    const pengajuan: SaldoPending = {
      ...p,
      nominalBayar: p.nominal - discountAmount,
      discountAmount,
      referralCode,
      promoCode,
    };
    return {
      pengajuan,
      berubah: pengajuan.nominalBayar !== p.nominalBayar ||
        discountAmount !== p.discountAmount ||
        referralCode !== (p.referralCode ?? null) ||
        promoCode !== (p.promoCode ?? null),
    };
  };
  // "Saya sudah bayar" mengunci nominal dan membuka upload bukti: tahap
  // "bukti" tersimpan, jadi modal ditutup/dibuka lagi pun kembali ke
  // upload bukti — tidak ada jalur kembali ke ganti nominal. Status
  // menunggu verifikasi baru berlaku sesudah bukti terkirim ke server.
  const sudahBayar = () => {
    if (!pending) return;
    if (pending.tahap !== "menunggu") {
      const data: SaldoPending = {
        ...pending, tahap: "bukti", dibayarPada: pending.dibayarPada ?? c.state.today,
      };
      simpanSaldoPending(data);
      setPending(data);
    }
    setBuktiError("");
    setLangkah("bukti");
  };
  const batalkan = () => {
    simpanSaldoPending(null);
    setPending(null);
    setBuktiFile(null);
    setBuktiError("");
    setKodePromo(c.atribusi?.code ?? "");
    setKodeHasil(null);
    setPilihanKode(null);
    setKodePesan("");
    setLangkah("opsi");
  };
  const pilihBukti = (file: File) => {
    const salah = validasiBuktiSaldo(file);
    if (salah) {
      setBuktiError(salah);
      return;
    }
    setBuktiError("");
    setBuktiFile(file);
  };
  useEffect(() => {
    if (!buktiFile) {
      setBuktiPreview(null);
      return;
    }
    const url = URL.createObjectURL(buktiFile);
    setBuktiPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [buktiFile]);
  const kirimBukti = async () => {
    if (!pending || !c.akun || mengirimBukti) return;
    if (!buktiFile) {
      setBuktiError("Upload bukti pembayaran dulu, lalu tekan Kirim bukti pembayaran.");
      return;
    }
    const salah = validasiBuktiSaldo(buktiFile);
    if (salah) {
      setBuktiError(salah);
      return;
    }
    setMengirimBukti(true);
    setBuktiError("");
    try {
      // Validasi ulang kode terkunci tepat sebelum pengajuan dibuat:
      // berubah dari yang ditampilkan = berhenti dan tampilkan total
      // barunya, jangan kirim pengajuan dengan angka basi.
      const { pengajuan, berubah } = await validasiUlangKode(pending);
      if (berubah) {
        simpanSaldoPending(pengajuan);
        setPending(pengajuan);
        setBuktiError(
          `Total bayar berubah sesudah kode dicek ulang: sekarang ${rp(pengajuan.nominalBayar)} untuk saldo masuk ${rp(pending.nominal)}. Periksa rincian di langkah bayar, lalu kirim bukti lagi.`,
        );
        setLangkah("bayar");
        return;
      }
      const res = await kasolKirimBuktiIsiSaldo({
        unitId: c.state.kos.unitId,
        nominal: pengajuan.nominal,
        nominalBayar: pengajuan.nominalBayar,
        discountAmount: pengajuan.discountAmount,
        referralCode: pengajuan.referralCode ?? null,
        promoCode: pengajuan.promoCode ?? null,
        discountSource: pengajuan.discountSource ?? null,
        attributionCode: pengajuan.atribusiCode ?? null,
        attributionExpiresAt: pengajuan.atribusiExpiresAt ?? null,
        topupId: pengajuan.topupId,
        namaPembayar: c.akun.nama || c.state.kos.pemilik,
        waPembayar: c.akun.wa,
        file: buktiFile,
      });
      const data: SaldoPending = {
        ...pending,
        tahap: "menunggu",
        dibayarPada: c.state.today,
        buktiPath: res.buktiPath,
        dikirimPada: res.dikirimPada,
      };
      simpanSaldoPending(data);
      setPending(data);
      setBuktiFile(null);
      setLangkah("menunggu");
      c.toast("Bukti pembayaran terkirim. Menunggu verifikasi admin.");
    } catch (err) {
      setBuktiError(
        err instanceof Error && err.message
          ? err.message
          : "Bukti belum bisa dikirim. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setMengirimBukti(false);
    }
  };

  // ---- jalur TES (akun uji saja): bayar tanpa uang asli ----
  // Bukti TES dibuat aplikasi dan bertanda TES; pengajuan TES tidak
  // masuk antrean verifikasi produksi dan saldo TES terpisah.
  const bayarTes = () => {
    if (!pending || !akunUji) return;
    const data: SaldoPending = {
      ...pending,
      tes: true,
      topupId: pending.topupId.startsWith("TES-") ? pending.topupId : `TES-${pending.topupId}`,
      tahap: "bukti",
      dibayarPada: c.state.today,
    };
    simpanSaldoPending(data);
    setPending(data);
    setTesError("");
    setLangkah("bukti");
  };
  const kirimPengajuanTes = async () => {
    if (!pending?.tes || !c.akun || tesBusy) return;
    setTesBusy(true);
    setTesError("");
    try {
      // Validasi ulang kode terkunci sebelum pengajuan TES dibuat,
      // sama seperti pengajuan asli: angka tersimpan harus angka
      // final validator, kode pengundang tetap terkunci.
      const { pengajuan, berubah } = await validasiUlangKode(pending);
      if (berubah) {
        simpanSaldoPending(pengajuan);
        setPending(pengajuan);
        setTesError(
          `Total bayar TES berubah sesudah kode dicek ulang: sekarang ${rp(pengajuan.nominalBayar)} untuk saldo TES masuk ${rp(pending.nominal)}. Periksa rincian ini, lalu kirim pengajuan TES lagi.`,
        );
        return;
      }
      const res = await kasolKirimPengajuanTes({
        topupId: pengajuan.topupId,
        nominalSaldo: pengajuan.nominal,
        nominalBayar: pengajuan.nominalBayar,
        discountAmount: pengajuan.discountAmount,
        referralCode: pengajuan.referralCode ?? null,
        promoCode: pengajuan.promoCode ?? null,
        discountSource: pengajuan.discountSource ?? null,
        attributionCode: pengajuan.atribusiCode ?? null,
        attributionExpiresAt: pengajuan.atribusiExpiresAt ?? null,
        namaPembayar: c.akun.nama || c.state.kos.pemilik,
        waPembayar: c.akun.wa,
      });
      const data: SaldoPending = {
        ...pengajuan, tahap: "menunggu", dikirimPada: res.dikirimPada,
      };
      simpanSaldoPending(data);
      setPending(data);
      setLangkah("menunggu");
      c.toast("Pengajuan TES terkirim. Menunggu verifikasi admin jalur TES.");
    } catch (err) {
      setTesError(err instanceof Error && err.message
        ? err.message
        : "Pengajuan TES belum bisa dikirim. Periksa koneksi lalu coba lagi.");
    } finally {
      setTesBusy(false);
    }
  };
  const verifikasiTes = async () => {
    if (!pending?.tes || tesBusy) return;
    setTesBusy(true);
    setTesError("");
    try {
      const hasil = await kasolVerifikasiTes(pending.topupId);
      const saldo = await kasolSaldoTes().catch(() => null);
      if (saldo) setSaldoTes(saldo.saldoTes);
      setTesHasil(hasil);
      simpanSaldoPending(null);
      setPending(null);
      setLangkah("tesSelesai");
      c.toast("Verifikasi TES selesai. Saldo TES sudah masuk ke akun uji.");
    } catch (err) {
      setTesError(err instanceof Error && err.message
        ? err.message
        : "Verifikasi TES belum bisa dilakukan. Coba lagi sebentar lagi.");
    } finally {
      setTesBusy(false);
    }
  };

  // Pengajuan selesai di server: angka saldo diperbarui sesudah bukti
  // terkirim (terverifikasi) — pilihan menunggu dibersihkan supaya bisa
  // isi saldo lagi, bukan terkunci selamanya tanpa ganti nominal.
  const selesaiDiServer = Boolean(
    pending?.tahap === "menunggu" && pending.buktiPath && pending.dikirimPada &&
    s.saldo !== null && s.saldoDiperbaruiPada &&
    s.saldoDiperbaruiPada > pending.dikirimPada,
  );
  useEffect(() => {
    if (!selesaiDiServer) return;
    simpanSaldoPending(null);
    setPending(null);
    setLangkah("opsi");
    c.toast("Pembayaran terverifikasi. Saldo sudah masuk ke akunmu.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selesaiDiServer]);

  // Admin memajukan status baris katalog (aktif = terverifikasi,
  // batal/ditolak = belum terverifikasi) untuk bukti yang sama:
  // pengajuan lokal ikut ditutup dengan pesan apa adanya.
  const cekPengajuanRef = useRef("");
  useEffect(() => {
    const buktiPath = pending?.tahap === "menunggu" ? pending.buktiPath : undefined;
    const unitId = c.state.kos.unitId;
    if (!buktiPath || !unitId || cekPengajuanRef.current === buktiPath) return;
    cekPengajuanRef.current = buktiPath;
    let alive = true;
    kasolCekPengajuanSaldo(unitId)
      .then((row) => {
        if (!alive || !row || row.buktiUrl !== buktiPath) return;
        if (row.status === "aktif") {
          simpanSaldoPending(null);
          setPending(null);
          setLangkah("opsi");
          void muatLisensi();
          c.toast("Pembayaran terverifikasi. Saldo sudah masuk ke akunmu.");
        } else if (row.status === "batal" || row.status === "ditolak") {
          simpanSaldoPending(null);
          setPending(null);
          setLangkah("opsi");
          c.toast("Pembayaran sebelumnya belum terverifikasi admin. Kamu bisa isi saldo lagi.");
        }
      })
      .catch(() => { /* status lokal tampil apa adanya bila server belum terbaca */ });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending?.buktiPath, pending?.tahap, c.state.kos.unitId]);

  const qrisUrl = caraBayar.data?.qrisUrl ?? null;
  // Byte gambar dari server ruang ini lebih dulu (pasti tampil di iframe);
  // URL langsung dari Control jadi cadangan.
  const qrisSrc = caraBayar.data?.qrisImageDataUrl ?? qrisUrl;
  const bank = caraBayar.data?.bank ?? null;
  const adaCaraBayar = caraBayar.status === "ok" && Boolean((qrisUrl && !qrisGagal) || bank);

  const unduhQris = async () => {
    if (!qrisUrl || unduhBusy) return;
    setUnduhBusy(true);
    try {
      const res = await fetch(qrisSrc ?? qrisUrl);
      if (!res.ok) throw new Error("unduh gagal");
      const blob = await res.blob();
      const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `qris-kamarkos.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      c.toast("Gambar QRIS diunduh.");
    } catch {
      window.open(qrisUrl, "_blank", "noopener");
      c.toast("Gambar QRIS dibuka di tab baru, simpan dari sana.");
    } finally {
      setUnduhBusy(false);
    }
  };

  // Rincian isi saldo: diskon kode memotong nominal BAYAR, saldo yang
  // masuk tetap nominal top-up penuh. Dipakai di semua langkah supaya
  // angka tidak pernah beda antar layar.
  const rincianBayar = (r: {
    nominal: number; nominalBayar: number; discountAmount: number;
    referralCode?: string | null; promoCode?: string | null;
    discountSource?: string | null; atribusiCode?: string | null;
  }, tes = false) => (
    <div>
      <div className="kv">
        <span>{tes ? "Saldo TES masuk" : "Saldo masuk"}</span>
        <b>{rp(r.nominal)}</b>
      </div>
      {r.discountAmount > 0 ? (
        <div className="kv">
          <span>
            {r.discountSource === "referral+promo"
              ? `Diskon referral ${r.referralCode || ""} + promo ${r.promoCode || ""} (bertumpuk)`
              : r.discountSource === "promo"
                ? `Diskon promo ${r.promoCode || ""}`
                : `Diskon referral ${r.referralCode || ""} (5% pembelian pertama)`}
          </span>
          <b>−{rp(r.discountAmount)}</b>
        </div>
      ) : null}
      {r.atribusiCode ? (
        <div className="kv">
          <span>Kode pengundang terkunci</span>
          <b>{r.atribusiCode}</b>
        </div>
      ) : null}
      <div className="kv total">
        <span>{tes ? "Total bayar TES" : "Total bayar"}</span>
        <b>{rp(r.nominalBayar)}</b>
      </div>
    </div>
  );

  const statusLabel: Record<StatusSaldoKind, string> = {
    aktif: "Aktif",
    menipis: "Saldo menipis",
    menunggu: "Menunggu verifikasi",
    habis: "Saldo habis",
    belum: "Belum aktif",
    memuat: "Memeriksa saldo…",
    gagal: "Saldo belum termuat",
    belumMasuk: "Belum masuk",
  };

  // ---- Hero saldo konsep A "saldo raksasa" (pilihan Amin 21 Des 2026):
  // angka saldo terbaca pertama, lalu status bahasa manusia, lalu
  // potongan harian. Satu data tampil sekali; semua keadaan jujur —
  // saldo belum termuat tidak pernah diganti angka karangan, tenggang
  // disebut sebagai aturan (7 hari, bukan utang, data tidak dikunci)
  // tanpa mengarang tanggal, kamar terisi 0 tidak dibagi nol.
  const contoh = c.state.contoh;
  const heroPeringatan = s.status === "menipis" || s.status === "habis" || s.status === "belum";
  const heroRedup = s.status === "gagal" || s.status === "memuat" || s.status === "belumMasuk";
  let heroNilai = "";
  let heroPill = "";
  let heroCukup = "";
  if (s.status === "aktif" || s.status === "menipis") {
    heroNilai = s.saldo !== null ? rp(s.saldo) : "Aktif";
    heroPill = s.saldo === null
      ? "Aktif di server"
      : s.cukup === null
        ? `${statusLabel[s.status]} · tidak terpotong`
        : `${statusLabel[s.status]} · cukup ±${s.cukup} hari`;
    heroCukup = s.saldo === null
      ? "Saldo aktif di server, tapi angkanya belum terbaca"
      : s.cukup === null
        ? "Belum ada potongan harian — semua kamar kosong"
        : s.status === "menipis"
          ? "Segera isi ulang — pemotongan otomatis sedang disiapkan, belum aktif"
          : "Aman — pemotongan otomatis sedang disiapkan, belum aktif";
  } else if (s.status === "menunggu") {
    heroNilai = s.saldo !== null ? rp(s.saldo) : "Menunggu verifikasi";
    heroPill = "Menunggu verifikasi admin";
    heroCukup = s.pending
      ? `Isi saldo ${rp(s.pending.nominal)} sedang dicek admin`
      : "Isi saldo kamu sedang dicek admin";
  } else if (s.status === "habis" || s.status === "belum") {
    heroNilai = "Rp0";
    heroPill = s.status === "habis" ? "Saldo habis · perlu isi saldo" : "Belum aktif · perlu isi saldo";
    heroCukup = "Isi saldo dicatat sebagai pengajuan; verifikasi + pemotongan otomatis sedang disiapkan, belum aktif";
  } else if (s.status === "memuat") {
    heroNilai = "Memeriksa saldo…";
    heroPill = "Memuat dari server";
    heroCukup = "Sebentar, saldo sedang dibaca dari server";
  } else if (s.status === "gagal") {
    heroNilai = "Saldo belum termuat";
    heroPill = "Belum termuat";
    heroCukup = contoh
      ? "Mode contoh tidak menampilkan saldo asli. Ketuk Coba lagi untuk memuat ulang."
      : lisensiError || "Saldo belum bisa dibaca. Periksa koneksi internetmu lalu coba lagi.";
  } else {
    heroNilai = "Belum masuk";
    heroPill = "Belum masuk";
    heroCukup = "Masuk Akun Kasol untuk melihat saldo asli kosmu";
  }
  // Refresh gagal sesudah saldo pernah terbaca: angka terakhir tetap
  // tampil tapi ditandai belum diperbarui + jalan Coba lagi, tidak
  // mengaku segar.
  const heroBelumDiperbarui = lisensiGagal && s.saldo !== null;
  if (heroBelumDiperbarui) {
    heroPill = `${heroPill} · belum diperbarui`;
    heroCukup = "Ini saldo terakhir yang terbaca. Ketuk Coba lagi untuk memperbaruinya.";
  }
  const heroTenggang = heroPeringatan && s.status !== "menipis"
    ? "Ada masa tenggang 7 hari dengan fitur penuh. Data kosmu tidak pernah dikunci, dan kekurangan saldo bukan utang."
    : s.status === "menipis"
      ? "Kalau saldo habis, ada masa tenggang 7 hari fitur penuh — data tidak dikunci dan kekurangan bukan utang."
      : "";
  const heroPotongan = s.kamarTerisi > 0
    ? `Terpotong ${rp(s.potonganPerHari)}/hari · ${s.kamarTerisi} kamar terisi`
    : "Belum ada kamar terisi, jadi belum ada potongan";
  const heroNilaiPanjang = heroNilai.length > 11;
  const heroNilaiTeks = !/^Rp[\d.]+$/.test(heroNilai);

  // Sebab tombol Lanjut bayar nonaktif, disebut terang di bawah tombol.
  const sebabLanjut = contoh
    ? "Mode contoh: ini tampilan contoh, isi saldo asli hanya sesudah masuk Akun Kasol."
    : !c.akun
    ? "Masuk Akun Kasol dulu supaya saldo masuk ke akunmu."
    : kodeMemeriksa
      ? "Kode sedang diperiksa ke server…"
      : pilihan === "custom" && customSalah
        ? customSalah
        : perluPilihanKode && !pilihanKode
          ? "Ada dua kode yang bisa dipakai — pilih dulu mana yang dipakai di atas."
          : "";
  const lanjutNonaktif = contoh || !c.akun || kodeMemeriksa || nominal <= 0 ||
    (perluPilihanKode && !pilihanKode);

  // Gerbang profil: belum lengkap dan tersimpan, pilihan nominal tidak
  // dibuka. Pengajuan lama yang sudah dinyatakan dibayar tetap tercatat
  // dan bisa dilanjutkan sesudah profil lengkap.
  if (profilBelumLengkap) {
    return (
      <Sheet title="Isi saldo KamarKos" onClose={() => c.setSheet(null)}>
        <div className="warnbox">
          <Lock size={19} />
          <span>{pesanProfilBelumLengkap(c, profil)}</span>
        </div>
        {pending && pending.tahap !== "bayar" ? (
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            Pengajuan isi saldo {rp(pending.nominal)} yang sudah kamu nyatakan
            dibayar tetap tercatat. Lengkapi profil dulu, sesudah itu kamu bisa
            melanjutkan upload bukti dan memeriksa statusnya di sini.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            Sesudah profil lengkap dan tersimpan, ketuk kartu member lagi untuk
            memilih nominal isi saldo.
          </p>
        )}
        <div className="pt-3">
          <LegalLinks lead="Isi saldo mengikuti" />
        </div>
        <SheetActions>
          <PrimaryBtn onClick={() => bukaFormProfil(c)}>
            <Settings size={18} /> Lengkapi profil kos
          </PrimaryBtn>
          <GhostBtn onClick={() => c.setSheet(null)}>Nanti saja</GhostBtn>
        </SheetActions>
      </Sheet>
    );
  }

  return (
    <>
      <Sheet title="Isi saldo KamarKos" onClose={() => c.setSheet(null)}>
        <div ref={atasRef} className="saldo-a">
          <div
            className={`saldo-hero${heroPeringatan ? " is-peringatan" : ""}${heroRedup ? " is-redup" : ""}`}
            role="status"
            aria-label={`Saldo: ${heroNilai}. ${heroPill}. ${heroCukup}. ${heroPotongan}.`}
          >
            <div className="saldo-hero-lab">Saldo kamu{contoh ? " [CONTOH]" : ""}</div>
            <div className={`saldo-hero-nilai${heroNilaiTeks ? " is-teks" : ""}${heroNilaiPanjang && !heroNilaiTeks ? " is-panjang" : ""}`}>
              {heroNilai}
            </div>
            <span className="saldo-hero-pill"><i />{heroPill}</span>
            <div className="saldo-hero-cukup">{heroCukup}</div>
            {heroTenggang ? <div className="saldo-hero-tenggang">{heroTenggang}</div> : null}
            <div className="saldo-hero-pot">
              {heroPotongan}
              <br />
              {rp(TARIF_HARIAN_PER_KAMAR)} per kamar terisi, kamar kosong tidak dipotong
            </div>
            {akunUji ? (
              <div className="saldo-hero-tes">
                Saldo TES (akun uji): {saldoTes !== null ? rp(saldoTes) : "—"} · TES
              </div>
            ) : null}
            {s.status === "gagal" || heroBelumDiperbarui ? (
              <button
                type="button"
                className="saldo-hero-aksi"
                aria-label="Coba lagi memuat saldo"
                disabled={memeriksa}
                onClick={() => void muatLisensi(true)}
              >
                <RefreshCw size={18} className={memeriksa ? "animate-spin" : undefined} />
                {memeriksa ? "Memuat…" : "Coba lagi"}
              </button>
            ) : s.status === "belumMasuk" ? (
              <button
                type="button"
                className="saldo-hero-aksi"
                aria-label="Masuk Akun Kasol untuk melihat saldo"
                onClick={() => c.setSheet({ kind: "akunKasol" })}
              >
                <KeyRound size={18} /> Masuk Akun Kasol
              </button>
            ) : null}
          </div>

        {langkah === "tesSelesai" && tesHasil ? (
          <div className="saldo-panel">
            <div className="setrow">
              <span className="sic" style={{ background: "var(--green-bg)", color: "var(--green)" }}><ShieldCheck size={21} /></span>
              <span className="tx">
                <b>Saldo TES masuk — terverifikasi admin jalur TES</b>
                <span>TES · tanpa uang asli · saldo asli tidak berubah</span>
              </span>
              <Badge tone="green">TES</Badge>
            </div>
            {rincianBayar({
              nominal: tesHasil.nominalSaldo,
              nominalBayar: tesHasil.nominalBayar,
              discountAmount: tesHasil.discountAmount,
              referralCode: tesHasil.referralCode,
              promoCode: tesHasil.promoCode,
              discountSource: tesHasil.discountSource,
              atribusiCode: tesHasil.attributionCode,
            }, true)}
            <div className="kv">
              <span>Saldo TES sekarang</span>
              <b>{saldoTes !== null ? rp(saldoTes) : "—"} · TES</b>
            </div>
            <div className="kv">
              <span>Order TES</span>
              <b className="break-all text-right text-[13px]">{tesHasil.topupId}</b>
            </div>
            {akunGid ? (
              <div className="kv">
                <span>Akun uji (gid)</span>
                <b className="break-all text-right text-[13px]">{akunGid}</b>
              </div>
            ) : null}
            <p className="pt-2 text-sm leading-relaxed text-[var(--dim)]">
              Saldo TES ini hanya untuk pengujian akun uji. Saldo asli KamarKos
              tetap {s.saldo !== null ? rp(s.saldo) : "seperti sebelumnya"} dan
              tidak tercampur saldo TES.
            </p>
            <SheetActions>
              <PrimaryBtn onClick={() => c.setSheet(null)}>Selesai</PrimaryBtn>
              <GhostBtn onClick={() => {
                setTesHasil(null);
                setKodePromo(c.atribusi?.code ?? "");
                setKodeHasil(null);
                setPilihanKode(null);
                setKodePesan("");
                setLangkah("opsi");
              }}>
                Isi saldo lagi
              </GhostBtn>
            </SheetActions>
          </div>
        ) : langkah === "menunggu" && pending ? (
          <div className="saldo-panel">
            <div className="setrow">
              <span className="sic" style={{ background: "var(--amber-bg)", color: "var(--amber)" }}><Clock size={21} /></span>
              <span className="tx">
                <b>{pending.tes ? "Menunggu verifikasi admin jalur TES" : "Menunggu verifikasi"}</b>
                <span>
                  {pending.tes ? "TES · " : ""}Isi saldo {rp(pending.nominal)}
                  {pending.dibayarPada ? ` · dinyatakan dibayar ${tgl(pending.dibayarPada)}` : ` · dipilih ${tgl(pending.dipilihPada)}`}
                </span>
              </span>
              <Badge tone="yellow">{pending.tes ? "TES" : "Menunggu"}</Badge>
            </div>
            {rincianBayar(pending, pending.tes)}
            {pending.tes ? (
              <div className="ai-note" style={{ background: "var(--green-bg)", color: "var(--green)", marginTop: 12, marginBottom: 0 }}>
                <Check size={18} />
                <span>
                  Bukti TES bertanda TES sudah terkirim sebagai pengajuan TES akun
                  uji{pending.dikirimPada ? ` ${tgl(pending.dikirimPada.slice(0, 10))}` : ""}.
                  Pengajuan ini tidak masuk antrean verifikasi pelanggan asli.
                  Order TES: {pending.topupId}
                </span>
              </div>
            ) : pending.buktiPath ? (
              <div className="ai-note" style={{ background: "var(--green-bg)", color: "var(--green)", marginTop: 12, marginBottom: 0 }}>
                <Check size={18} />
                <span>
                  Bukti pembayaran sudah terkirim
                  {pending.dikirimPada ? ` ${tgl(pending.dikirimPada.slice(0, 10))}` : ""} dan menempel
                  pada pengajuan isi saldo akunmu.
                </span>
              </div>
            ) : (
              <div className="warnbox" style={{ marginTop: 12 }}>
                <AlertTriangle size={19} />
                <span>
                  Bukti pembayaran belum terkirim, jadi pengajuan ini belum bisa
                  diverifikasi admin. Upload buktinya sekarang.
                </span>
              </div>
            )}
            <p className="pt-2 text-sm leading-relaxed text-[var(--dim)]">
              {pending.tes
                ? "Pengajuan TES menunggu verifikasi admin jalur TES. Sesudah terverifikasi, saldo TES bertambah di akun uji ini — saldo asli tidak berubah."
                : "Pembayaranmu sedang menunggu verifikasi. Nominal terkunci selama menunggu. Saldo hanya bertambah setelah pembayaran terverifikasi di server."}
            </p>
            {pending.tes && tesError ? (
              <p className="pt-2 text-sm font-semibold text-[var(--red)]" role="alert">{tesError}</p>
            ) : null}
            <SheetActions>
              {pending.tes ? (
                <PrimaryBtn onClick={() => void verifikasiTes()} disabled={tesBusy}>
                  <ShieldCheck size={18} /> {tesBusy ? "Memverifikasi TES…" : "Verifikasi admin TES"}
                </PrimaryBtn>
              ) : !pending.buktiPath ? (
                <PrimaryBtn onClick={sudahBayar}>
                  <Upload size={18} /> Upload bukti pembayaran
                </PrimaryBtn>
              ) : null}
              <PrimaryBtn onClick={() => c.setSheet(null)}>Selesai</PrimaryBtn>
              {!pending.tes ? (
                <GhostBtn onClick={() => void muatLisensi(true)} disabled={memeriksa}>
                  <RefreshCw size={17} /> {memeriksa ? "Memeriksa…" : "Periksa status saldo"}
                </GhostBtn>
              ) : null}
            </SheetActions>
          </div>
        ) : langkah === "bukti" && pending?.tes ? (
          <div className="saldo-panel">
            {rincianBayar(pending, true)}
            <div className="mt-4 rounded-[20px] border-2 border-dashed border-[var(--amber)] bg-[var(--amber-bg)] p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[var(--card)] text-[var(--amber)]">
                  <Receipt size={20} />
                </span>
                <span className="min-w-0">
                  <b className="block text-[15px]">BUKTI TES — TANPA UANG ASLI</b>
                  <span className="block text-xs font-medium leading-relaxed text-[var(--dim)]">
                    Bukti pembayaran TES akun uji, dibuat aplikasi untuk pengujian.
                    Bukan bukti pembayaran sungguhan.
                  </span>
                </span>
                <Badge tone="yellow">TES</Badge>
              </div>
              <div className="mt-3 rounded-2xl bg-[var(--card)] px-4 py-1">
                <div className="kv"><span>Bayar TES</span><b>{rp(pending.nominalBayar)}</b></div>
                <div className="kv"><span>Saldo TES masuk</span><b>{rp(pending.nominal)}</b></div>
                {pending.discountAmount > 0 ? (
                  <div className="kv">
                    <span>Diskon kode {pending.referralCode || pending.promoCode || ""}</span>
                    <b>−{rp(pending.discountAmount)}</b>
                  </div>
                ) : null}
                <div className="kv">
                  <span>Order TES</span>
                  <b className="break-all text-right text-[13px]">{pending.topupId}</b>
                </div>
              </div>
            </div>
            <p className="pt-3 text-sm leading-relaxed text-[var(--dim)]">
              Kirim pengajuan TES ini untuk verifikasi admin jalur TES. Pengajuan
              TES tidak masuk antrean verifikasi pelanggan asli dan saldo TES
              terpisah dari saldo asli.
            </p>
            {tesError ? (
              <p className="pt-2 text-sm font-semibold text-[var(--red)]" role="alert">{tesError}</p>
            ) : null}
            <SheetActions>
              <PrimaryBtn onClick={() => void kirimPengajuanTes()} disabled={tesBusy}>
                <Upload size={18} /> {tesBusy ? "Mengirim pengajuan TES…" : "Kirim pengajuan TES"}
              </PrimaryBtn>
              <GhostBtn onClick={batalkan} disabled={tesBusy}>Batalkan TES</GhostBtn>
            </SheetActions>
          </div>
        ) : langkah === "bukti" && pending ? (
          <div className="saldo-panel">
            {rincianBayar(pending)}
            <p className="pt-1 text-sm leading-relaxed text-[var(--dim)]">
              Upload bukti pembayaran {rp(pending.nominalBayar)} — foto atau tangkapan
              layar JPG, PNG, atau WebP maksimal 5 MB. Nominal terkunci; sesudah
              bukti terkirim, pembayaranmu menunggu verifikasi admin dan saldo
              masuk {rp(pending.nominal)} setelah terverifikasi.
            </p>
            {!c.state.kos.unitId ? (
              <div className="mt-4">
                <div className="warnbox">
                  <AlertTriangle size={19} />
                  <span>
                    Profil kos belum tersimpan ke katalog, jadi bukti belum bisa
                    menempel pada pengajuan akunmu. Lengkapi profil kos di
                    Pengaturan lalu tekan Simpan pengaturan, sesudah itu kembali
                    ke sini untuk upload bukti.
                  </span>
                </div>
                <GhostBtn
                  ariaLabel="Lengkapi profil kos di Pengaturan"
                  onClick={() => { c.setSheet(null); c.goTab("pengaturan"); }}
                >
                  <Settings size={17} /> Lengkapi profil kos
                </GhostBtn>
              </div>
            ) : null}
            <div className="mt-4">
              <PhotoButton
                label="Upload bukti pembayaran"
                hint="JPG, PNG, atau WebP · maksimal 5 MB"
                accept="image/jpeg,image/png,image/webp"
                previewUrl={buktiPreview}
                previewContain
                busy={mengirimBukti}
                onFile={pilihBukti}
              />
              {buktiFile ? (
                <p className="pt-2 text-xs font-medium text-[var(--dim)]">
                  {buktiFile.name} · {(buktiFile.size / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 2 })} MB ·
                  siap dikirim, ketuk Ganti foto kalau mau menggantinya.
                </p>
              ) : null}
              {buktiError ? (
                <p className="pt-2 text-sm font-semibold text-[var(--red)]" role="alert">{buktiError}</p>
              ) : null}
            </div>
            <SheetActions>
              <PrimaryBtn onClick={() => void kirimBukti()} disabled={!buktiFile || mengirimBukti || !c.state.kos.unitId}>
                <Upload size={18} /> {mengirimBukti ? "Mengirim bukti…" : "Kirim bukti pembayaran"}
              </PrimaryBtn>
              {pending.tahap === "menunggu" ? (
                <GhostBtn onClick={() => setLangkah("menunggu")} disabled={mengirimBukti}>
                  Kembali
                </GhostBtn>
              ) : null}
            </SheetActions>
          </div>
        ) : langkah === "bayar" && pending ? (
          <div className="saldo-panel">
            {rincianBayar(pending)}
            <p className="pt-1 text-sm leading-relaxed text-[var(--dim)]">
              Bayar persis {rp(pending.nominalBayar)} lewat QRIS atau transfer bank
              di bawah ini, lalu tekan <b>Saya sudah bayar</b> dan upload bukti
              pembayaranmu. Saldo masuk {rp(pending.nominal)} setelah pembayaran terverifikasi.
            </p>

            {caraBayar.status === "memuat" ? (
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-5 text-sm font-semibold text-[var(--dim)]">
                <RefreshCw size={18} className="animate-spin" />
                Memuat cara bayar…
              </div>
            ) : caraBayar.status === "gagal" ? (
              <div className="mt-4">
                <div className="warnbox">
                  <AlertTriangle size={19} />
                  <span>Cara bayar belum bisa dimuat. Periksa koneksi lalu coba lagi.</span>
                </div>
                <GhostBtn ariaLabel="Coba lagi memuat cara bayar" onClick={() => void muatCaraBayar()}>
                  <RefreshCw size={17} /> Coba lagi
                </GhostBtn>
              </div>
            ) : !qrisUrl && !bank ? (
              <div className="mt-4">
                <div className="warnbox">
                  <AlertTriangle size={19} />
                  <span>Cara bayar belum diatur admin. Coba lagi sebentar lagi.</span>
                </div>
                <GhostBtn ariaLabel="Coba lagi memuat cara bayar" onClick={() => void muatCaraBayar()}>
                  <RefreshCw size={17} /> Coba lagi
                </GhostBtn>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {qrisUrl && !qrisGagal ? (
                  <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-[var(--shadow)]">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[var(--brand-soft)] text-[var(--brand-d)]">
                        <QrCode size={20} />
                      </span>
                      <span className="min-w-0">
                        <b className="block text-[15px]">QRIS</b>
                        <span className="block text-xs font-medium leading-relaxed text-[var(--dim)]">
                          Pindai dengan aplikasi pembayaran apa pun, isi nominal persis {rp(pending.nominalBayar)}.
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label="Perbesar gambar QRIS"
                      onClick={() => setQrisBesar(true)}
                      className="mt-3 block w-full rounded-2xl bg-white p-3"
                    >
                      <img
                        src={qrisSrc ?? qrisUrl}
                        alt="QRIS pembayaran isi saldo KamarKos"
                        className="mx-auto max-h-[320px] w-full object-contain"
                        onError={() => setQrisGagal(true)}
                      />
                    </button>
                    <div className="mt-3 flex gap-2.5">
                      <button
                        type="button"
                        className="btn soft sm flex-1"
                        aria-label="Perbesar QRIS"
                        onClick={() => setQrisBesar(true)}
                      >
                        <Maximize2 size={17} /> Perbesar
                      </button>
                      <button
                        type="button"
                        className="btn soft sm flex-1"
                        aria-label="Unduh QRIS"
                        disabled={unduhBusy}
                        onClick={() => void unduhQris()}
                      >
                        <Download size={17} /> {unduhBusy ? "Mengunduh…" : "Unduh QRIS"}
                      </button>
                    </div>
                  </div>
                ) : null}
                {qrisUrl && qrisGagal ? (
                  <div>
                    <div className="warnbox">
                      <AlertTriangle size={19} />
                      <span>Gambar QRIS belum bisa dimuat{bank ? ", pakai transfer bank di bawah ini" : ""}.</span>
                    </div>
                    <GhostBtn ariaLabel="Coba lagi memuat gambar QRIS" onClick={() => void muatCaraBayar()}>
                      <RefreshCw size={17} /> Coba lagi
                    </GhostBtn>
                  </div>
                ) : null}
                {bank ? (
                  <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-[var(--shadow)]">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[var(--brand-soft)] text-[var(--brand-d)]">
                        <Landmark size={20} />
                      </span>
                      <span className="min-w-0">
                        <b className="block text-[15px]">Transfer bank</b>
                        <span className="block text-xs font-medium leading-relaxed text-[var(--dim)]">
                          Transfer persis {rp(pending.nominalBayar)} ke rekening ini.
                        </span>
                      </span>
                    </div>
                    <div className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-1">
                      <div className="kv"><span>Bank</span><b>{bank.bank}</b></div>
                      <div className="kv">
                        <span>Nomor rekening</span>
                        <b className="text-[17px] tracking-wide">{bank.accountNumber}</b>
                      </div>
                      {bank.accountName ? (
                        <div className="kv"><span>Atas nama</span><b>{bank.accountName}</b></div>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="btn soft sm mt-3 w-full"
                      aria-label={`Salin nomor rekening ${bank.bank}`}
                      onClick={() =>
                        void copyText(bank.accountNumber).then((ok) =>
                          c.toast(ok ? "Nomor rekening tersalin." : "Gagal menyalin nomor rekening."),
                        )
                      }
                    >
                      <ClipboardCopy size={17} /> Salin nomor rekening
                    </button>
                  </div>
                ) : null}
              </div>
            )}

            {akunUji ? (
              <div className="mt-4 rounded-[20px] border-2 border-dashed border-[var(--amber)] bg-[var(--amber-bg)] p-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[var(--card)] text-[var(--amber)]">
                    <ShieldCheck size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[15px]">Pembayaran TES — tanpa uang asli</b>
                    <span className="block text-xs font-medium leading-relaxed text-[var(--dim)]">
                      Khusus akun uji. Bayar TES {rp(pending.nominalBayar)}, saldo TES
                      masuk {rp(pending.nominal)} sesudah verifikasi admin jalur TES.
                      Tidak masuk antrean pelanggan asli.
                    </span>
                  </span>
                  <Badge tone="yellow">TES</Badge>
                </div>
                <button
                  type="button"
                  className="btn soft mt-3 w-full"
                  aria-label="Bayar TES tanpa uang asli dan buat bukti TES"
                  onClick={bayarTes}
                >
                  <Receipt size={17} /> Bayar TES &amp; buat bukti TES
                </button>
              </div>
            ) : null}

            <SheetActions>
              <PrimaryBtn onClick={sudahBayar} disabled={!adaCaraBayar}>
                <Check size={18} /> Saya sudah bayar
              </PrimaryBtn>
              <GhostBtn onClick={batalkan}>Ganti nominal</GhostBtn>
            </SheetActions>
          </div>
        ) : (
          <div className="saldo-panel">
            <h3 className="saldo-panel-judul">Isi saldo</h3>
            <p className="saldo-panel-sub">Pilih nominal yang mau diisi. Pengajuan tercatat menunggu verifikasi — verifikasi pembayaran dan pemotongan otomatis sedang disiapkan dan belum aktif, jadi saldo belum bertambah sampai dinyatakan aktif di aplikasi.</p>
            <div className="saldo-nom" role="group" aria-label="Pilih nominal isi saldo">
              {PILIHAN_ISI_SALDO.map((n) => {
                const hari = cukupHari(n, s.kamarTerisi);
                return (
                  <button
                    key={n}
                    type="button"
                    className={`saldo-chip ${pilihan === n ? "on" : ""}`}
                    aria-pressed={pilihan === n}
                    aria-label={`Isi saldo ${rp(n)}, ${cukupLabel(n).toLowerCase()}`}
                    onClick={() => { setPilihan(n); setCustomDicoba(false); setKodePesan(""); }}
                  >
                    <b>{n === 100000 ? "Rp100rb" : n === 500000 ? "Rp500rb" : rp(n)}</b>
                    <span>{hari === null ? "kamar kosong" : `cukup ±${hari} hari`}</span>
                  </button>
                );
              })}
              <button
                type="button"
                className={`saldo-chip ${pilihan === "custom" ? "on" : ""}`}
                aria-pressed={pilihan === "custom"}
                aria-label="Isi saldo nominal custom"
                onClick={() => setPilihan("custom")}
              >
                <b>Custom</b>
                <span>
                  {custom > 0 && !customSalah
                    ? (cukupHari(custom, s.kamarTerisi) === null
                      ? "kamar kosong"
                      : `cukup ±${cukupHari(custom, s.kamarTerisi)} hari`)
                    : "nominal bebas"}
                </span>
              </button>
            </div>
            {pilihan === "custom" ? (
              <div className="saldo-custom">
                <Field
                  label="Nominal isi saldo (Rp)"
                  hint={(customDicoba || customRaw) && customSalah ? customSalah : undefined}
                >
                  <input
                    aria-label="Nominal isi saldo custom"
                    aria-invalid={Boolean(customSalah && (customDicoba || customRaw))}
                    className={inputCls}
                    inputMode="numeric"
                    placeholder="Mis. 250.000"
                    maxLength={15}
                    value={/^\d+$/.test(customBersih) && custom > 0 ? rpPlain(custom) : customRaw}
                    onChange={(e) => { setCustomRaw(e.target.value); setKodePesan(""); }}
                  />
                </Field>
              </div>
            ) : null}

            {c.atribusi ? (
              <div className="mt-4">
                <AtribusiChip
                  atribusi={c.atribusi}
                  onChange={gantiAtribusiDiModal}
                  toast={c.toast}
                />
              </div>
            ) : null}

            <div className="saldo-kode">
              <label htmlFor="kode-promo-isi-saldo" className="flex items-center gap-2 text-[14px] font-extrabold">
                <Percent size={17} className="shrink-0 text-[var(--brand-d)]" />
                Punya kode referral/promo?
              </label>
              <p className="pt-1 text-[13px] leading-relaxed text-[var(--dim)]">
                {c.atribusi
                  ? "Kode pengundangmu sudah terisi otomatis dan dicek otomatis. Punya kode promo lain? Ganti isinya — kalau keduanya bisa dipakai, kamu pilih mana yang dipakai."
                  : "Kode yang valid memberi diskon 5% untuk pembelian isi saldo pertama."}
              </p>
              <div className="flex gap-2.5 pt-3">
                <input
                  id="kode-promo-isi-saldo"
                  aria-label="Kode referral/promo/diskon"
                  className={`${inputCls} min-w-0 flex-1 uppercase`}
                  placeholder="Masukkan kode"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={64}
                  value={kodePromo}
                  onChange={(e) => { setKodePromo(e.target.value); setKodePesan(""); setPilihanKode(null); }}
                  onKeyDown={(e) => { if (e.key === "Enter") void pakaiKode(); }}
                />
                <button
                  type="button"
                  className="btn soft h-[52px] shrink-0 px-5"
                  aria-label="Pakai kode referral/promo/diskon"
                  disabled={kodeMemeriksa}
                  onClick={() => void pakaiKode()}
                >
                  {kodeMemeriksa ? "Memeriksa…" : "Pakai"}
                </button>
              </div>
              {kodeMemeriksa ? (
                <p className="flex items-center gap-2 pt-3 text-[13px] font-semibold text-[var(--dim)]" role="status">
                  <RefreshCw size={15} className="animate-spin" /> Memeriksa kode…
                </p>
              ) : null}
              {perluPilihanKode ? (
                <div className="pt-3" role="group" aria-label="Pilih kode yang dipakai">
                  <p className="text-[13px] font-bold">
                    Ada dua kode yang bisa dipakai — pilih yang dipakai:
                  </p>
                  <div className="pt-2">
                    {kandidatValid.map((k) => (
                      <button
                        key={k.kode}
                        type="button"
                        className={`radio-card ${pilihanKode === k.kode ? "on" : ""}`}
                        aria-pressed={pilihanKode === k.kode}
                        aria-label={`Pakai ${labelJenisKode(k.hasil).toLowerCase()} ${k.kode}${k.hasil.discountAmount > 0 ? `, diskon ${rp(k.hasil.discountAmount)}, bayar ${rp(nominal - k.hasil.discountAmount)}` : `, tanpa diskon, bayar ${rp(nominal)}`}`}
                        onClick={() => { setPilihanKode(k.kode); setKodePesan(""); }}
                      >
                        <span className="radio-dot" />
                        <span className="min-w-0 flex-1">
                          <b>{labelJenisKode(k.hasil)} {k.kode}</b>
                          <p>
                            {k.hasil.discountAmount > 0
                              ? `Diskon −${rp(k.hasil.discountAmount)} · bayar ${rp(nominal - k.hasil.discountAmount)}, saldo masuk tetap ${rp(nominal)}`
                              : `Tanpa diskon · bayar ${rp(nominal)}, saldo masuk ${rp(nominal)}`}
                          </p>
                        </span>
                      </button>
                    ))}
                  </div>
                  {bisaTumpuk ? (
                    <button
                      type="button"
                      className={`radio-card ${tumpukDipilih ? "on" : ""}`}
                      aria-pressed={tumpukDipilih}
                      aria-label={`Pakai keduanya bertumpuk, diskon ${rp(diskonTumpuk)}, bayar ${rp(nominal - diskonTumpuk)}`}
                      onClick={() => { setPilihanKode("__keduanya__"); setKodePesan(""); }}
                    >
                      <span className="radio-dot" />
                      <span className="min-w-0 flex-1">
                        <b>Keduanya bertumpuk</b>
                        <p>
                          Diskon −{rp(diskonTumpuk)} · bayar {rp(nominal - diskonTumpuk)}, saldo masuk tetap {rp(nominal)}
                        </p>
                      </span>
                    </button>
                  ) : null}
                  <p className="pt-1 text-[13px] leading-relaxed text-[var(--dim)]">
                    Kamu yang memilih: promo saja, referral saja{bisaTumpuk ? ", atau keduanya bertumpuk" : ""}. Kode pengundang tetap tercatat pada isi saldo ini, apa pun pilihanmu.
                  </p>
                </div>
              ) : null}
              {kandidatTerpilih && kandidatTerpilih.hasil.discountAmount > 0 ? (
                <div className="ai-note" style={{ background: "var(--green-bg)", color: "var(--green)", marginTop: 12, marginBottom: 0 }} role="status">
                  <Check size={18} />
                  <span>
                    Kode {kandidatTerpilih.kode} diterima.
                    Diskon {labelJenisKode(kandidatTerpilih.hasil).toLowerCase()} memotong {rp(kandidatTerpilih.hasil.discountAmount)}:
                    bayar {rp(nominal - kandidatTerpilih.hasil.discountAmount)}, saldo masuk tetap {rp(nominal)}.
                  </span>
                </div>
              ) : null}
              {kodePesan ? (
                <div className="warnbox" style={{ marginTop: 12, marginBottom: 0 }} role="status">
                  <AlertTriangle size={19} />
                  <span>{kodePesan}</span>
                </div>
              ) : null}
            </div>

            {nominal > 0 && diskonKode <= 0 && !atribusiTerkunci ? (
              <div className="saldo-total">
                <span>Total bayar · saldo masuk {rp(nominal)}</span>
                <b>{rp(totalBayar)}</b>
              </div>
            ) : nominal > 0 ? rincianBayar({
              nominal,
              nominalBayar: totalBayar,
              discountAmount: diskonKode,
              referralCode: kandidatTerpilih?.hasil.kind !== "promo"
                ? kandidatTerpilih?.kode ?? atribusiTerkunci?.code ?? null
                : atribusiTerkunci?.code ?? null,
              promoCode: tumpukDipilih
                ? kandidatValid.find((k) => k.hasil.kind === "promo")?.kode ?? null
                : kandidatTerpilih?.hasil.kind === "promo" ? kandidatTerpilih.kode : null,
              discountSource: tumpukDipilih
                ? "referral+promo"
                : kandidatTerpilih
                  ? kandidatTerpilih.hasil.discountSource ??
                    (kandidatTerpilih.hasil.kind === "promo" ? "promo" : "referral")
                  : null,
              atribusiCode: atribusiTerkunci?.code ?? null,
            }) : (
              <div className="saldo-total">
                <span>Total bayar</span>
                <b>—</b>
              </div>
            )}
            {akunUji ? (
              <p className="pt-2 text-sm font-semibold text-[var(--amber)]">
                Akun uji terdeteksi — jalur pembayaran TES tanpa uang asli tersedia
                di langkah bayar. Saldo TES terpisah dari saldo asli.
              </p>
            ) : null}
            <p className="saldo-cara">
              Bayar lewat <b>QRIS / transfer bank</b>, lalu <b>unggah bukti pembayaran</b>.
              Saldo masuk sesudah terverifikasi admin.
            </p>
            <button
              type="button"
              className="saldo-cta"
              aria-label={nominal > 0 ? `Lanjut bayar ${rp(totalBayar)}` : "Lanjut bayar"}
              disabled={lanjutNonaktif}
              onClick={() => void lanjut()}
            >
              <Wallet size={19} />
              {kodeMemeriksa
                ? "Memeriksa kode…"
                : nominal > 0
                  ? `Lanjut bayar ${rp(totalBayar)}`
                  : "Lanjut bayar"}
            </button>
            {sebabLanjut ? (
              <p className="saldo-sebab" role="status">{sebabLanjut}</p>
            ) : null}
            {c.akun && !c.state.contoh && s.status !== "gagal" && !heroBelumDiperbarui ? (
              <button
                type="button"
                className="saldo-ghost"
                aria-label="Periksa status saldo"
                disabled={memeriksa}
                onClick={() => void muatLisensi(true)}
              >
                <RefreshCw size={17} className={memeriksa ? "animate-spin" : undefined} />
                {memeriksa ? "Memeriksa…" : "Periksa status saldo"}
              </button>
            ) : null}
          </div>
        )}

        {riwayatPotongContoh.length > 0 ? (
          <div className="saldo-panel saldo-riwayat">
            <h4>Riwayat potong saldo [CONTOH]</h4>
            {riwayatPotongContoh.map((r) => (
              <div className="saldo-riwayat-row" key={r.iso}>
                <span>{tgl(r.iso)} · {r.kamar} kamar terisi</span>
                <b>−{rp(r.jumlah)}</b>
              </div>
            ))}
            <p className="saldo-riwayat-note">
              Contoh tampilan dari data contoh. Riwayat aslinya tampil di sini
              sesudah mesin saldo produksi jalan.
            </p>
          </div>
        ) : null}
        <div className="saldo-legal">
          <LegalLinks lead="Dengan isi saldo, kamu menyetujui" />
        </div>
        </div>
      </Sheet>

      {qrisBesar && qrisUrl ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="QRIS pembayaran isi saldo KamarKos ukuran besar"
        >
          <button
            type="button"
            aria-label="Tutup QRIS besar"
            className="absolute inset-0 bg-[rgba(8,22,17,.72)]"
            onClick={() => setQrisBesar(false)}
          />
          <div className="relative w-full max-w-[520px] rounded-[24px] bg-[var(--card)] p-4 pb-safe-offset-4 shadow-[0_24px_48px_rgba(8,22,17,.35)]">
            <div className="mb-3 flex items-start gap-3">
              <span className="min-w-0 flex-1">
                <b className="block text-base">QRIS isi saldo</b>
                <span className="block text-sm font-medium text-[var(--dim)]">
                  {pending ? `Nominal persis ${rp(pending.nominalBayar)}` : "Pindai untuk membayar"}
                </span>
              </span>
              <button
                type="button"
                aria-label="Tutup tampilan besar QRIS"
                onClick={() => setQrisBesar(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--gray-bg)]"
              >
                <X size={20} />
              </button>
            </div>
            <div className="rounded-2xl bg-white p-3">
              <img
                src={qrisSrc ?? qrisUrl}
                alt="QRIS pembayaran isi saldo KamarKos ukuran besar"
                className="mx-auto max-h-[68dvh] w-full object-contain"
                onError={() => { setQrisGagal(true); setQrisBesar(false); }}
              />
            </div>
            <button
              type="button"
              className="btn soft mt-3 w-full"
              aria-label="Unduh QRIS dari tampilan besar"
              disabled={unduhBusy}
              onClick={() => void unduhQris()}
            >
              <Download size={18} /> {unduhBusy ? "Mengunduh…" : "Unduh QRIS"}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function AkunKasolSheet({ c }: { c: C }) {
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const akun = c.akun;
  const [lisensi, setLisensi] = useState<KasolLicenseInfo | null>(null);
  const [lisensiGagal, setLisensiGagal] = useState(false);
  const [lisensiError, setLisensiError] = useState("");
  const akunGid = akun?.gid ?? "";
  const muatLisensi = () => {
    if (!akunGid) return;
    return kasolLicenseInfo()
      .then((info) => { setLisensi(info); setLisensiGagal(false); setLisensiError(""); })
      .catch((err: unknown) => {
        setLisensiGagal(true);
        setLisensiError(err instanceof Error && err.message
          ? err.message
          : "Saldo belum bisa dibaca. Periksa koneksi internetmu lalu coba lagi.");
      });
  };
  useEffect(() => { muatLisensi(); }, [akunGid]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async () => {
    setError("");
    if (mode === "daftar" && !nama.trim()) { setError("Isi nama dulu."); return; }
    if (!validWa(wa)) { setError("Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890."); return; }
    if (!validPin(pin)) { setError("PIN harus 6 digit angka."); return; }
    setBusy(true);
    try {
      if (mode === "daftar") await kasolRegister(wa, pin, nama);
      const access = await kasolLogin(wa, pin);
      const taut = await lanjutTautSesudahWa();
      if (taut.redirect) {
        c.toast("Sudah masuk. Mengalihkan ke Google untuk menautkan akun…");
        return;
      }
      if (taut.pesan) c.toast(taut.pesan);
      c.onAkunChange(access);
      c.toast(access.hasAccess
        ? `Kamu masuk sebagai ${access.kosRole ?? "pemilik"}.`
        : "Kamu sudah masuk. Lengkapi profil kos di Pengaturan lalu tekan Simpan pengaturan — sesudah itu kamu jadi Pemilik KamarKos.");
      c.setSheet(null);
    } catch (err) {
      const e = err as Error & { status?: number; code?: string };
      if (mode === "daftar" && (e.status === 409 || e.code === "already_registered")) {
        setMode("masuk");
        setError("Nomor ini sudah punya Akun Kasol. Masuk saja dengan PIN kamu.");
      } else {
        setError(e.message || "Gagal. Coba lagi.");
      }
    } finally {
      setBusy(false);
    }
  };

  if (akun) {
    return (
      <Sheet title="Akun aktif" onClose={() => c.setSheet(null)}>
        <KartuAkunAktif
          c={c}
          lisensi={lisensi}
          lisensiGagal={lisensiGagal}
          lisensiError={lisensiError}
          onRetrySaldo={muatLisensi}
        />
        {!akun.hasAccess ? (
          <div className="warnbox">
            <KeyRound size={19} />
            <span>
              Lengkapi profil kos di Pengaturan lalu tekan <b>Simpan pengaturan</b> — sesudah itu kamu jadi Pemilik KamarKos, tanpa menunggu isi saldo.
            </span>
          </div>
        ) : null}
        {akun.hasAccess && akun.kosRole === "pemilik" ? <PenjagaMembers c={c} /> : null}
        {akun.hasAccess && akun.kosRole === "penjaga" ? (
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            Kamu penjaga di kos ini. Pemilik yang mengelola siapa saja yang bisa masuk sebagai penjaga.
          </p>
        ) : null}
      </Sheet>
    );
  }

  return (
    <Sheet title="Akun Kasol" onClose={() => c.setSheet(null)}>
      <p className="ssub">
        Satu akun untuk semua aplikasi Kasol. Masuk dengan nomor WhatsApp dan PIN 6 digit. Sesudah masuk, lengkapi profil kos di Pengaturan dan simpan — kamu jadi Pemilik KamarKos.
      </p>
      <div className="pb-3">
        <Segmented
          ariaLabel="Masuk atau daftar Akun Kasol"
          value={mode}
          onChange={(m) => { setMode(m); setError(""); }}
          options={[
            { value: "masuk", label: "Masuk" },
            { value: "daftar", label: "Daftar" },
          ]}
        />
      </div>
      {mode === "daftar" ? (
        <Field label="Nama">
          <input className={inputCls} value={nama} maxLength={80} autoComplete="name"
            aria-label="Nama" placeholder="Nama pemilik kos" onChange={(e) => setNama(e.target.value)} />
        </Field>
      ) : null}
      <Field label="Nomor WhatsApp">
        <input className={inputCls} value={wa} inputMode="tel" autoComplete="tel" maxLength={20}
          aria-label="Nomor WhatsApp" placeholder="0812 3456 7890" onChange={(e) => setWa(e.target.value)} />
      </Field>
      <Field label="PIN 6 digit" hint="PIN yang sama dipakai di aplikasi Kasol lain. Jangan bagikan ke siapa pun.">
        <input className={inputCls} value={pin} inputMode="numeric" type="password" maxLength={6}
          autoComplete={mode === "daftar" ? "new-password" : "current-password"}
          aria-label="PIN 6 digit" placeholder="••••••" onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
      </Field>
      {error ? (
        <div className="warnbox" role="alert"><AlertTriangle size={19} /><span>{error}</span></div>
      ) : null}
      <SheetActions>
        <PrimaryBtn onClick={() => void submit()} disabled={busy}>
          {busy ? "Memproses…" : mode === "daftar" ? "Daftar Akun Kasol" : "Masuk"}
        </PrimaryBtn>
      </SheetActions>
      <div className="space-y-3 pt-3">
        <PemisahAtau />
        <TombolGoogle
          disabled={googleBusy || busy}
          onClick={() => {
            setError("");
            setGoogleBusy(true);
            void mulaiGoogle("masuk").catch((err: unknown) => {
              setError(err instanceof Error ? err.message : "Masuk dengan Google belum bisa dimulai. Coba lagi sebentar.");
              setGoogleBusy(false);
            });
          }}
        />
        <p className="text-center text-[13px] leading-relaxed text-[var(--dim)]">
          Google hanya cara masuk tambahan ke Akun Kasol yang sama. Belum tertaut? Masuk WhatsApp + PIN dulu, Google ditautkan otomatis.
        </p>
      </div>
      <p className="hint" style={{ marginTop: 12, fontSize: 12.5, color: "var(--mut)", lineHeight: 1.55 }}>
        {mode === "masuk"
          ? "Belum punya Akun Kasol? Ketuk Daftar di atas, cukup nama, nomor WhatsApp, dan PIN."
          : "Sudah punya Akun Kasol dari aplikasi Kasol lain? Ketuk Masuk, tidak perlu daftar lagi."}
      </p>
      {mode === "daftar" ? (
        <div className="pt-2">
          <LegalLinks lead="Dengan mendaftar, kamu menyetujui" />
        </div>
      ) : null}
    </Sheet>
  );
}

/** Kelola penjaga lewat Akun Kasol (owner-only ditegakkan server). */
function PenjagaMembers({ c, dalamKartu = false }: { c: C; dalamKartu?: boolean }) {
  const [members, setMembers] = useState<KasolMember[] | null>(null);
  const [quota, setQuota] = useState("");
  const [error, setError] = useState("");
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confirmRoleId, setConfirmRoleId] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await kasolListMembers();
      setMembers(res.members);
      setQuota(res.users !== null
        ? res.maxUsers !== null
          ? `Pengguna KamarKos: ${res.users} dari ${res.maxUsers}.`
          : `Pengguna KamarKos: ${res.users} · tanpa batas.`
        : "");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Daftar penjaga belum bisa dimuat.");
    }
  };

  useEffect(() => { void load(); }, []);

  const tambah = async () => {
    setError("");
    if (!nama.trim()) { setError("Isi nama penjaga dulu."); return; }
    if (!validWa(wa)) { setError("Nomor WhatsApp penjaga tidak valid. Contoh: 0812 3456 7890."); return; }
    setBusy(true);
    try {
      await kasolAddMember(wa, nama);
      setNama("");
      setWa("");
      c.toast(`${nama.trim()} ditambahkan sebagai penjaga. Dia masuk memakai Akun Kasol nomor WhatsApp-nya.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Penjaga belum bisa ditambahkan.");
    } finally {
      setBusy(false);
    }
  };

  const hapus = async (member: KasolMember) => {
    setBusy(true);
    try {
      await kasolRemoveMember(member.memberId);
      setConfirmRemoveId(null);
      c.toast(`${member.nama || member.wa} dihapus dari penjaga.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Penjaga belum bisa dihapus.");
    } finally {
      setBusy(false);
    }
  };

  const ubahPeran = async (member: KasolMember) => {
    const jadiPemilik = member.kosRole !== "pemilik";
    setBusy(true);
    try {
      await kasolSetMemberRole(member.memberId, jadiPemilik ? "owner" : "manajer");
      setConfirmRoleId(null);
      c.toast(`${member.nama || member.wa} sekarang ${jadiPemilik ? "pemilik" : "penjaga"} di KamarKos ini.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Peran belum bisa diubah.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {dalamKartu ? (
        <p className="pt-3 text-sm font-bold">Kelola penjaga</p>
      ) : (
        <SectionTitle>Kelola penjaga</SectionTitle>
      )}
      {members === null && !error ? (
        <p className="text-sm text-[var(--dim)]">Memuat daftar penjaga…</p>
      ) : null}
      {members ? (
        <div className={dalamKartu ? "" : "card"} style={dalamKartu ? undefined : { padding: "6px 16px" }}>
          {members.map((m) => (
            <div key={m.memberId} className="setrow">
              <span className="ava" style={{ background: avaColor(m.nama || m.wa) }}>{initials(m.nama || "?")}</span>
              <span className="tx">
                <b>{m.nama || m.wa}{m.isSelf ? " (kamu)" : ""}</b>
                <span>{m.wa} · {m.kosRole === "pemilik" ? "Pemilik" : "Penjaga"}</span>
              </span>
              {!m.isSelf ? (
                confirmRemoveId === m.memberId ? (
                  <span className="flex flex-none gap-1.5">
                    <button type="button" className="btn ghost sm" disabled={busy} onClick={() => setConfirmRemoveId(null)}>
                      Batal
                    </button>
                    <button
                      type="button" className="btn primary sm" disabled={busy}
                      aria-label={`Ya, hapus penjaga ${m.nama || m.wa}`}
                      onClick={() => void hapus(m)}
                    >
                      Hapus
                    </button>
                  </span>
                ) : confirmRoleId === m.memberId ? (
                  <span className="flex flex-none gap-1.5">
                    <button type="button" className="btn ghost sm" disabled={busy} onClick={() => setConfirmRoleId(null)}>
                      Batal
                    </button>
                    <button
                      type="button" className="btn primary sm" disabled={busy}
                      aria-label={`Ya, jadikan ${m.nama || m.wa} ${m.kosRole === "pemilik" ? "penjaga" : "pemilik"}`}
                      onClick={() => void ubahPeran(m)}
                    >
                      Ya, ubah
                    </button>
                  </span>
                ) : (
                  <span className="flex flex-none items-center gap-1.5">
                    <button
                      type="button" className="btn ghost sm" disabled={busy}
                      aria-label={`Jadikan ${m.nama || m.wa} ${m.kosRole === "pemilik" ? "penjaga" : "pemilik"}`}
                      onClick={() => setConfirmRoleId(m.memberId)}
                    >
                      {m.kosRole === "pemilik" ? "Jadikan penjaga" : "Jadikan pemilik"}
                    </button>
                    {m.kosRole !== "pemilik" ? (
                      <button
                        type="button" className="iconbtn" disabled={busy}
                        aria-label={`Hapus penjaga ${m.nama || m.wa}`}
                        onClick={() => setConfirmRemoveId(m.memberId)}
                      >
                        <Trash2 size={19} />
                      </button>
                    ) : null}
                  </span>
                )
              ) : null}
            </div>
          ))}
          {members.length === 0 ? <p className="py-3 text-sm text-[var(--dim)]">Belum ada pengguna tercatat.</p> : null}
        </div>
      ) : null}
      {quota ? <p className="mt-2 text-xs text-[var(--dim)]">{quota}</p> : null}
      <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
        Penjaga masuk dengan Akun Kasol-nya sendiri, PIN-nya tidak dibagikan. Penjaga tidak bisa melihat laporan keuangan, mengubah harga, menghapus pembayaran, atau membuka foto KTP penghuni.
      </p>
      <div className="mt-4 space-y-3">
        <p className="text-sm font-bold">Tambah penjaga</p>
        <Field label="Nama penjaga">
          <input className={inputCls} value={nama} maxLength={80} autoComplete="name"
            aria-label="Nama penjaga" placeholder="Mis. Pak Slamet" onChange={(e) => setNama(e.target.value)} />
        </Field>
        <Field label="Nomor WhatsApp penjaga" hint="Penjaga masuk memakai Akun Kasol nomor ini. Kalau belum punya akun, dia daftar dulu dengan nomor yang sama.">
          <input className={inputCls} value={wa} inputMode="tel" autoComplete="tel" maxLength={20}
            aria-label="Nomor WhatsApp penjaga" placeholder="0812 3456 7890" onChange={(e) => setWa(e.target.value)} />
        </Field>
        {error ? (
          <div className="warnbox" role="alert"><AlertTriangle size={19} /><span>{error}</span></div>
        ) : null}
        <SheetActions>
          <PrimaryBtn onClick={() => void tambah()} disabled={busy}>
            {busy ? "Memproses…" : "Tambah penjaga"}
          </PrimaryBtn>
        </SheetActions>
      </div>
    </div>
  );
}

function PropInfoSheet({ c }: { c: C }) {
  const { terisi, total } = hitungKamar(c.state);
  return (
    <Sheet title={c.state.kos.nama} onClose={() => c.setSheet(null)}>
      <p className="ssub">
        {c.state.kos.alamat ? `${c.state.kos.alamat} · ` : ""}{total} kamar · {terisi} terisi.
        Pemilik {c.state.kos.pemilik}{c.state.kos.penjaga ? `, penjaga ${c.state.kos.penjaga}` : ""}.
      </p>
      <SheetActions>
        <button
          type="button"
          className="btn soft block"
          onClick={() => { c.setSheet(null); c.goTab("pengaturan"); }}
        >
          Ubah data kos
        </button>
      </SheetActions>
    </Sheet>
  );
}

function CashPickSheet({ c }: { c: C }) {
  const unpaid = c.state.bills.filter((b) => b.period === c.state.period && b.status !== "lunas");
  return (
    <Sheet title="Siapa yang bayar tunai?" onClose={() => c.setSheet(null)}>
      <p className="ssub">Pilih kamar, lalu konfirmasi uangnya diterima.</p>
      {unpaid.length === 0 ? (
        <div className="empty">
          <div className="eic"><Check size={28} /></div>
          <b>Semua tagihan sudah lunas</b>
          <p>Tidak ada pembayaran tunai yang perlu dicatat.</p>
        </div>
      ) : (
        <div>
          {unpaid.map((bill) => {
            const room = roomOf(c.state, bill.roomId);
            const tenant = tenantOf(c.state, bill.tenantId);
            return (
              <button
                key={bill.id}
                type="button"
                className="rowitem"
                onClick={() => c.setSheet({ kind: "cash", billId: bill.id })}
                aria-label={`Catat bayar tunai ${tenant?.nama ?? ""} kamar ${room?.nama ?? ""}`}
              >
                <span className="ava" style={{ background: avaColor(room?.nama ?? "") }}>{initials(tenant?.nama ?? "?")}</span>
                <span className="tx">
                  <b>{tenant?.nama ?? "-"} · {room?.nama ?? ""}</b>
                  <span>{dueText(c.state, bill)}</span>
                </span>
                <span className="rt"><b>{rp(sisaOf(c.state, bill))}</b></span>
              </button>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}

function WaPreviewSheet({ c, billId }: { c: C; billId: string }) {
  const bill = c.state.bills.find((b) => b.id === billId);
  if (!bill) return null;
  const tenant = tenantOf(c.state, bill.tenantId);
  const room = roomOf(c.state, bill.roomId);
  const draft = waDraft(c.state, bill);
  const markSent = () => {
    const next: KosState = {
      ...c.state,
      bills: c.state.bills.map((b) => (b.id === bill.id ? { ...b, waSentAt: c.state.today } : b)),
    };
    c.save(
      withActivity(next, `Pengingat WA ditandai terkirim ke ${tenant?.nama ?? ""} (${room?.nama ?? ""}).`, c.actor),
      "waTerkirim",
      { msg: `Pengingat ${room?.nama ?? ""} ditandai terkirim.` },
    );
    c.setSheet(null);
  };
  return (
    <Sheet title={`Kirim pengingat ke ${tenant?.nama ?? ""}`} onClose={() => c.setSheet(null)}>
      <p className="ssub">
        Kamar {room?.nama ?? ""} · WhatsApp {tenant?.wa ?? "-"}. Pesan sudah disiapkan sopan, kamu yang menekan kirim di WhatsApp.
      </p>
      <div className="wa-preview">{draft}</div>
      <SheetActions>
        {tenant?.wa ? (
          <a
            href={`https://wa.me/${tenant.wa}?text=${encodeURIComponent(draft)}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Buka WhatsApp dan kirim pengingat ke ${tenant.nama}`}
            className="btn wa block"
            onClick={markSent}
          >
            <MessageCircle size={19} /> Buka WhatsApp &amp; kirim
          </a>
        ) : null}
        <button type="button" className="btn ghost block" onClick={() => c.setSheet(null)}>Nanti saja</button>
      </SheetActions>
    </Sheet>
  );
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="kv">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function RoomSheet({ c, roomId }: { c: C; roomId: string }) {
  const room = roomOf(c.state, roomId);
  if (!room) return null;
  const tenant = activeTenant(c.state, roomId);
  const bill = billOf(c.state, roomId);
  const status = roomStatus(c.state, room);
  const tickets = c.state.tickets.filter((t) => t.roomId === roomId && t.status !== "selesai");
  const isOwner = c.role === "pemilik";
  const bulan = periodLabel(c.state.period).split(" ")[0] ?? "";
  const history = tenant
    ? c.state.payments.filter((pay) => pay.tenantId === tenant.id && pay.status === "diterima")
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 5)
    : [];
  const shareRoom = async () => {
    const text = `Ada kamar kosong di ${c.state.kos.nama}${c.state.kos.alamat ? ` (${c.state.kos.alamat})` : ""}: Kamar ${room.nama}, ${rp(room.harga)}/bulan${room.fasilitas ? `, ${room.fasilitas}` : ""}. Minat? Hubungi ${c.state.kos.pemilik}.`;
    c.toast((await copyText(text)) ? "Info kamar kosong tersalin, siap ditempel ke WhatsApp." : "Gagal menyalin info kamar.");
  };
  // Link penghuni per kamar: undangan khusus penghuni kamar ini. Penghuni
  // masuk Akun Kasol di HP-nya sendiri dengan nomor WhatsApp tertaut di
  // data kamar ini, lalu pemilik/penjaga memastikan nomor itu terikat ke kamar tersebut sebelum akses penghuni aktif.
  const undanganPenghuni = tenant?.wa
    ? [
        `Halo ${tenant.nama}, ini undangan penghuni kamar ${room.nama} di ${c.state.kos.nama}.`,
        linkPenghuniText(c.state, tenant, room),
        `— ${c.state.kos.pemilik || c.state.kos.nama}`,
      ].join("\n\n")
    : "";
  if (!tenant) {
    return (
      <Sheet title={`Kamar ${room.nama}`} onClose={() => c.setSheet(null)}>
        <div className="card">
          <div className="empty">
            <div className="eic"><DoorClosed size={28} /></div>
            <b>Kamar {room.nama} kosong</b>
            <p>
              Siap diisi · {rp(room.harga)}/bulan{room.fasilitas ? ` · ${room.fasilitas}` : ""}.
              <br />Kamar kosong tidak mengurangi saldo.
            </p>
          </div>
        </div>
        <SheetActions>
          {isOwner ? (
            <button type="button" className="btn primary block" onClick={() => c.setSheet({ kind: "tenantForm", roomId, tenantId: null })}>
              <Plus size={20} /> Masukkan penghuni baru
            </button>
          ) : null}
          <button type="button" className="btn soft block" onClick={() => void shareRoom()}>
            <MessageCircle size={19} /> Bagikan info kamar kosong
          </button>
          {isOwner ? (
            <button type="button" className="btn ghost block" onClick={() => c.setSheet({ kind: "roomForm", roomId })}>
              <Pencil size={18} /> Ubah kamar &amp; harga
            </button>
          ) : null}
        </SheetActions>
      </Sheet>
    );
  }
  return (
    <Sheet title={`Kamar ${room.nama}`} onClose={() => c.setSheet(null)}>
      <div className="card">
        <div style={{ display: "flex", gap: 13, alignItems: "center" }}>
          <span className="ava" style={{ background: avaColor(room.nama), width: 56, height: 56, borderRadius: 18, fontSize: 18 }}>
            {initials(tenant.nama)}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <b style={{ fontSize: 17, letterSpacing: "-.01em" }}>{tenant.nama}</b>
            <span style={{ display: "block", fontSize: 12.5, color: "var(--mut)", fontWeight: 500, marginTop: 2 }}>
              Masuk sejak {tgl(tenant.masuk)} · deposit {rp(tenant.deposit)}
              {tenant.orang > 1 ? ` · ${tenant.orang} orang sekamar` : ""}
            </span>
          </span>
          <Badge tone={statusTone(status)}>{ROOM_STATUS_LABEL[status]}</Badge>
        </div>
        {tenant.keluarPada ? (
          <div className="warnbox" style={{ margin: "13px 0 0" }}>
            <AlertTriangle size={19} />
            <span>Rencana keluar <b>{tgl(tenant.keluarPada)}</b>. Deposit {rp(tenant.deposit)} kembali setelah kamar dicek dan tidak ada tunggakan.</span>
          </div>
        ) : null}
        <div className="btnrow" style={{ marginTop: 15 }}>
          {tenant.wa ? (
            <a
              href={`https://wa.me/${tenant.wa}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp ${tenant.nama}`}
              className="btn wa sm"
            >
              <MessageCircle size={18} /> WhatsApp
            </a>
          ) : null}
          {tenant.wa ? (
            <a href={`tel:+${tenant.wa}`} aria-label={`Telepon ${tenant.nama}`} className="btn ghost sm">
              <Phone size={18} /> {tenant.wa}
            </a>
          ) : null}
        </div>
      </div>

      <SectionTitle>Link penghuni</SectionTitle>
      <div className="card">
        {tenant.wa ? (
          <>
            <p className="text-sm leading-relaxed text-[var(--dim)]" style={{ margin: 0 }}>
              {tenant.nama} masuk Akun Kasol dengan nomor WhatsApp <b>{tenant.wa}</b> dan
              PIN 6 digit. Nomor itu terikat ke kamar {room.nama}: sesudah masuk, ia hanya
              melihat tagihan, bukti, dan komplain kamarnya sendiri — bukan penghuni lain.
              {tenant.akunGid ? " Akunnya sudah terikat." : " Ikatan tersimpan saat pertama kali ia masuk dengan nomor ini."}
            </p>
            <div className="wa-preview" style={{ marginTop: 12 }}>{undanganPenghuni}</div>
            <div className="btnrow">
              <button
                type="button"
                className="btn soft"
                aria-label={`Salin undangan penghuni kamar ${room.nama} untuk ${tenant.nama}`}
                onClick={() => void copyText(undanganPenghuni).then((ok) =>
                  c.toast(ok ? `Undangan penghuni kamar ${room.nama} tersalin.` : "Gagal menyalin undangan."),
                )}
              >
                <ClipboardCopy size={18} /> Salin undangan
              </button>
              <a
                href={`https://wa.me/${tenant.wa}?text=${encodeURIComponent(undanganPenghuni)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Kirim undangan penghuni kamar ${room.nama} ke WhatsApp ${tenant.nama}`}
                className="btn wa"
              >
                <MessageCircle size={18} /> Kirim via WhatsApp
              </a>
            </div>
          </>
        ) : (
          <>
            <div className="warnbox" style={{ margin: 0 }}>
              <AlertTriangle size={19} />
              <span>
                Nomor WhatsApp {tenant.nama} belum diisi, jadi penghuni kamar {room.nama} belum
                bisa dikenali saat masuk Akun Kasol. Isi nomornya dulu, sesudah itu undangan
                penghuni kamar ini bisa disalin atau dikirim ke WhatsApp-nya.
              </span>
            </div>
            {isOwner ? (
              <button
                type="button"
                className="btn primary block"
                style={{ marginTop: 12 }}
                onClick={() => c.setSheet({ kind: "tenantForm", roomId, tenantId: tenant.id })}
              >
                <Phone size={18} /> Isi nomor WhatsApp penghuni
              </button>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-1">
        <InfoRow label="Harga sewa" value={isOwner ? `${rp(room.harga)}/bulan` : "Terkunci untuk penjaga"} />
        <InfoRow label="Jatuh tempo" value={`Tanggal ${tenant.jatuhTempoHari} tiap bulan`} />
        <InfoRow label="KTP" value={isOwner ? tenant.ktp || "Belum dicatat" : "Terkunci untuk penjaga"} />
        {room.fasilitas ? <InfoRow label="Fasilitas" value={room.fasilitas} /> : null}
        {tenant.catatanKeluar ? <InfoRow label="Catatan" value={tenant.catatanKeluar} /> : null}
      </div>

      {bill ? (
        <>
          <SectionTitle>Tagihan {bulan}</SectionTitle>
          <div className="card">
            <InfoRow label={`Sewa kamar ${room.nama}${tenant.orang > 1 ? ` (${tenant.orang} orang)` : ""}`} value={rp(bill.komponen.sewa)} />
            <InfoRow label="Listrik" value={rp(bill.komponen.listrik)} />
            <InfoRow label="Air" value={rp(bill.komponen.air)} />
            {bill.komponen.lain > 0 ? <InfoRow label={bill.lainLabel || "Biaya lain"} value={rp(bill.komponen.lain)} /> : null}
            {bill.komponen.kredit < 0 ? <InfoRow label="Kredit kode unik bulan lalu" value={`− ${rp(-bill.komponen.kredit)}`} /> : null}
            <InfoRow label="Kode unik (jadi potongan bulan depan)" value={`+ ${rp(bill.kodeUnik)}`} />
            <div className="kv total"><span>Total tagihan</span><b>{rp(bill.total)}</b></div>
            <p className="sub" style={{ margin: "11px 0 0" }}>
              {dueText(c.state, bill)}{bill.status !== "lunas" ? ` · transfer persis sisa ${rp(sisaOf(c.state, bill))} supaya langsung ketahuan dari kamar ini.` : ""}
            </p>
          </div>
          <SheetActions>
            {bill.status !== "lunas" ? (
              <div className="btnrow">
                <button type="button" className="btn wa" onClick={() => c.setSheet({ kind: "waPreview", billId: bill.id })}>
                  <MessageCircle size={19} /> Kirim pengingat
                </button>
                <button type="button" className="btn primary" onClick={() => c.setSheet({ kind: "cash", billId: bill.id })}>
                  <Banknote size={19} /> Catat bayar tunai
                </button>
              </div>
            ) : (
              <button type="button" className="btn soft block" onClick={() => c.setSheet({ kind: "bill", billId: bill.id })}>
                <Receipt size={19} /> Lihat tagihan &amp; kuitansi
              </button>
            )}
          </SheetActions>
        </>
      ) : null}

      {c.state.bills.some((b) => b.tenantId === tenant.id && b.period < c.state.period && b.status !== "lunas") ? (
        <>
          <SectionTitle>Tunggakan periode sebelumnya</SectionTitle>
          <div className="card" style={{ padding: "4px 16px" }}>
            {c.state.bills
              .filter((b) => b.tenantId === tenant.id && b.period < c.state.period && b.status !== "lunas")
              .map((b) => <BillRow key={b.id} c={c} bill={b} />)}
          </div>
        </>
      ) : null}

      {tickets.length > 0 ? (
        <>
          <SectionTitle>Komplain kamar ini</SectionTitle>
          <div className="card" style={{ padding: "4px 16px" }}>
            {tickets.map((t) => (
              <TicketRow key={t.id} c={c} ticket={t} />
            ))}
          </div>
        </>
      ) : null}

      {history.length > 0 ? (
        <>
          <SectionTitle>Riwayat bayar</SectionTitle>
          <div className="card" style={{ padding: "4px 16px" }}>
            {history.map((pay) => (
              <div key={pay.id} className="rowitem">
                <span className="ava" style={{ background: "var(--green-bg)", color: "var(--green)" }}><Check size={20} /></span>
                <span className="tx">
                  <b>{pay.metode === "tunai" ? "Tunai" : pay.metode === "qris" ? "QRIS" : "Transfer"}</b>
                  <span>{c.state.bills.find((b) => b.id === pay.billId)?.status === "lunas" ? "Pembayaran diterima" : "Cicilan diterima"} {tgl(pay.tanggal)} · {pay.dicatatOleh}</span>
                </span>
                <span className="rt"><b>{rp(pay.jumlah)}</b></span>
              </div>
            ))}
          </div>
        </>
      ) : null}

      <SectionTitle>Tindakan lain</SectionTitle>
      <div className="grid grid-cols-2 gap-2.5">
        <GhostBtn onClick={() => c.openTenantView(tenant.id)}>
          <Eye size={18} /> Tampilan penghuni
        </GhostBtn>
        <GhostBtn onClick={() => c.setSheet({ kind: "ticketForm", roomId })}>
          <Wrench size={18} /> Catat komplain
        </GhostBtn>
        <GhostBtn onClick={() => c.setSheet({ kind: "meterForm", roomId, jenis: "listrik" })}>
          <Gauge size={18} /> Meteran listrik
        </GhostBtn>
        <GhostBtn onClick={() => c.setSheet({ kind: "meterForm", roomId, jenis: "air" })}>
          <Gauge size={18} /> Meteran air
        </GhostBtn>
        {bill ? (
          <GhostBtn onClick={() => c.setSheet({ kind: "bill", billId: bill.id })}>
            <Receipt size={18} /> Lihat tagihan
          </GhostBtn>
        ) : null}
        {isOwner ? (
          <>
            <GhostBtn onClick={() => c.setSheet({ kind: "tenantForm", roomId, tenantId: tenant.id })}>
              <Pencil size={18} /> Ubah penghuni
            </GhostBtn>
            <GhostBtn onClick={() => c.setSheet({ kind: "move", tenantId: tenant.id })}>
              <BedDouble size={18} /> Pindah kamar
            </GhostBtn>
            <GhostBtn onClick={() => c.setSheet({ kind: "checkout", tenantId: tenant.id })}>
              <LogOut size={18} /> Keluar / refund
            </GhostBtn>
            <GhostBtn onClick={() => c.setSheet({ kind: "roomForm", roomId })}>
              <Pencil size={18} /> Ubah kamar &amp; harga
            </GhostBtn>
          </>
        ) : null}
      </div>
      {!isOwner ? (
        <p className="mt-3 flex items-start gap-2 text-xs text-[var(--mut)]">
          <Lock size={14} className="mt-0.5 shrink-0" />
          Sebagai penjaga kamu bisa catat tunai, kerjakan tiket, dan foto meteran. Ubah harga, data KTP, dan laporan khusus pemilik.
        </p>
      ) : null}
    </Sheet>
  );
}

function RoomForm({ c, roomId }: { c: C; roomId: string | null }) {
  const existing = roomId ? roomOf(c.state, roomId) : undefined;
  const [nama, setNama] = useState(existing?.nama ?? "");
  const [harga, setHarga] = useState(existing?.harga ?? 750000);
  const [tarifTambahan, setTarifTambahan] = useState(existing?.tarifTambahan ?? 150000);
  const [fasilitas, setFasilitas] = useState(existing?.fasilitas ?? "");
  const [error, setError] = useState("");
  const tenant = roomId ? activeTenant(c.state, roomId) : undefined;

  const save = () => {
    if (!nama.trim()) return setError("Nama kamar wajib diisi, misalnya A7.");
    if (harga <= 0) return setError("Harga sewa harus lebih dari Rp0.");
    if (c.state.rooms.some((r) => !r.archived && r.nama.toLowerCase() === nama.trim().toLowerCase() && r.id !== roomId))
      return setError(`Kamar ${nama.trim()} sudah ada.`);
    const room: Room = {
      id: existing?.id ?? uid("kamar"),
      nama: nama.trim(),
      harga,
      tarifTambahan,
      fasilitas: fasilitas.trim(),
    };
    const next: KosState = {
      ...c.state,
      rooms: existing ? c.state.rooms.map((r) => (r.id === room.id ? room : r)) : [...c.state.rooms, room],
    };
    c.save(withActivity(next, `${c.actor} ${existing ? "mengubah" : "menambah"} kamar ${room.nama}.`, c.actor), "kamar", {
      msg: `Kamar ${room.nama} tersimpan.`,
    });
    c.setSheet(null);
  };

  const remove = () => {
    if (!existing || tenant) return;
    c.confirm(
      `Arsipkan kamar ${existing.nama}?`,
      "Kamar ini hilang dari papan. Riwayat tagihan dan pembayarannya tetap tersimpan.",
      "Ya, arsipkan",
      () => {
        c.save(
          { ...c.state, rooms: c.state.rooms.map((r) => (r.id === existing.id ? { ...r, archived: true } : r)) },
          "kamar",
          { msg: `Kamar ${existing.nama} diarsipkan.` },
        );
        c.setSheet(null);
      },
    );
  };

  return (
    <Sheet title={existing ? `Ubah kamar ${existing.nama}` : "Tambah kamar"} onClose={() => c.setSheet(null)}>
      <div className="space-y-3">
        <Field label="Nama kamar">
          <input aria-label="Nama kamar" className={inputCls} value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Mis. A7" />
        </Field>
        <Field label="Harga sewa per bulan (Rp)">
          <input aria-label="Harga sewa per bulan" className={inputCls} inputMode="numeric" value={rpPlain(harga)} onChange={(e) => setHarga(parseNum(e.target.value))} />
        </Field>
        <Field label="Tarif tambahan per orang (Rp)" hint="Untuk sekamar berdua: orang kedua dan seterusnya kena tarif ini.">
          <input aria-label="Tarif tambahan per orang" className={inputCls} inputMode="numeric" value={rpPlain(tarifTambahan)} onChange={(e) => setTarifTambahan(parseNum(e.target.value))} />
        </Field>
        <Field label="Fasilitas">
          <input aria-label="Fasilitas kamar" className={inputCls} value={fasilitas} onChange={(e) => setFasilitas(e.target.value)} placeholder="Mis. Kamar mandi dalam, AC, WiFi, kasur, lemari" />
        </Field>
        {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
        <SheetActions>
          <PrimaryBtn onClick={save}>Simpan kamar</PrimaryBtn>
          {existing && !tenant ? (
            <GhostBtn onClick={remove}><Trash2 size={18} /> Arsipkan kamar ini</GhostBtn>
          ) : null}
        </SheetActions>
        {existing && tenant ? <p className="text-xs text-[var(--dim)]">Kamar terisi tidak bisa diarsipkan. Keluarkan penghuninya dulu lewat menu Keluar / refund.</p> : null}
      </div>
    </Sheet>
  );
}

function TenantForm({ c, roomId, tenantId }: { c: C; roomId: string; tenantId: string | null }) {
  const room = roomOf(c.state, roomId);
  const existing = tenantId ? tenantOf(c.state, tenantId) : undefined;
  const [nama, setNama] = useState(existing?.nama ?? "");
  const [wa, setWa] = useState(existing?.wa ?? "");
  const [masuk, setMasuk] = useState(existing?.masuk ?? c.state.today);
  const [jatuhTempoHari, setJatuhTempoHari] = useState(existing?.jatuhTempoHari ?? 5);
  const [deposit, setDeposit] = useState(existing?.deposit ?? 500000);
  const [orang, setOrang] = useState(existing?.orang ?? 1);
  const [ktp, setKtp] = useState(existing?.ktp ?? "");
  const [terbitkanTagihan, setTerbitkanTagihan] = useState(!existing);
  const [error, setError] = useState("");

  const save = () => {
    if (!room) return;
    if (!nama.trim()) return setError("Nama penghuni wajib diisi.");
    let waNorm = wa.replace(/\D/g, "");
    if (waNorm.startsWith("0")) waNorm = `62${waNorm.slice(1)}`;
    else if (waNorm.startsWith("8")) waNorm = `62${waNorm}`;
    if (!/^62\d{8,13}$/.test(waNorm)) return setError("Nomor WhatsApp penghuni belum benar. Tulis format 62812….");
    if (!validDateInput(masuk)) return setError("Tanggal masuk belum benar. Tulis seperti 2026-12-11.");
    if (jatuhTempoHari < 1 || jatuhTempoHari > 28) return setError("Jatuh tempo harus tanggal 1–28.");
    const tenant: Tenant = {
      id: existing?.id ?? uid("penghuni"),
      roomId,
      nama: nama.trim(),
      wa: waNorm,
      masuk,
      jatuhTempoHari: Math.min(28, Math.max(1, jatuhTempoHari)),
      deposit,
      orang: Math.min(4, Math.max(1, orang)),
      aktif: existing?.aktif ?? true,
      keluarPada: existing?.keluarPada ?? null,
      ktp: ktp.trim(),
      kredit: existing?.kredit ?? 0,
      catatanKeluar: existing?.catatanKeluar ?? "",
      // QA-41: ikatan akun + rincian refund tidak hilang saat edit.
      akunGid: existing?.akunGid,
      refundDeposit: existing?.refundDeposit,
    };
    let next: KosState = {
      ...c.state,
      tenants: existing
        ? c.state.tenants.map((t) => (t.id === tenant.id ? tenant : t))
        : [...c.state.tenants, tenant],
    };
    // Sekamar berdua: sewa tagihan berjalan mengikuti jumlah orang.
    // P1-5: koreksi simetris (koreksiTotalTagihan) — kredit ditarik
    // kembali saat jumlah orang dikembalikan, bukan hanya ditambah.
    const bill = billOf(next, roomId);
    if (bill && bill.tenantId === tenant.id && bill.status !== "lunas") {
      const sewa = room.harga + (tenant.orang - 1) * room.tarifTambahan;
      try {
        next = koreksiTotalTagihan(next, bill.id, { ...bill.komponen, sewa });
      } catch (err) {
        return setError(err instanceof Error ? err.message : "Koreksi sewa tagihan gagal disimpan.");
      }
    }
    // Penghuni baru: tagihan bulan ini bisa langsung diterbitkan.
    if (!existing && terbitkanTagihan && !billOf(next, roomId)) {
      const usedCodes = new Set(next.bills.filter((b) => b.period === next.period).map((b) => b.kodeUnik));
      let kode: number;
      try {
        kode = pilihKodeUnik(usedCodes);
      } catch (err) {
        return setError(err instanceof Error ? err.message : "Kode unik tagihan gagal dibuat.");
      }
      const sewaPenuh = room.harga + (tenant.orang - 1) * room.tarifTambahan;
      // Prorata sebanding hari tinggal (keputusan Amin): masuk tengah
      // bulan hanya membayar hari tinggal bulan itu.
      const pro = prorataSewa(sewaPenuh, tenant.masuk, next.period, "masuk");
      const sewa = pro.jumlah;
      next = {
        ...next,
        bills: [...next.bills, {
          id: uid("tagihan"), roomId, tenantId: tenant.id, period: next.period,
          komponen: { sewa, listrik: 0, air: 0, lain: 0, kredit: 0 },
          lainLabel: pro.hariTinggal < pro.hariBulan ? `Prorata ${pro.hariTinggal}/${pro.hariBulan} hari` : "",
          kodeUnik: kode, total: sewa + kode, status: "belum" as const,
          jatuhTempo: pro.hariTinggal < pro.hariBulan
            ? tenant.masuk
            : `${next.period}-${String(tenant.jatuhTempoHari).padStart(2, "0")}`,
          waSentAt: null,
        }],
      };
    }
    c.save(
      withActivity(next, `${c.actor} ${existing ? "mengubah data" : "mendaftarkan"} penghuni ${tenant.nama} di kamar ${room.nama}.`, c.actor),
      "penghuni",
      { msg: `Penghuni ${tenant.nama} tersimpan di kamar ${room.nama}.` },
    );
    c.setSheet(null);
  };

  return (
    <Sheet title={existing ? `Ubah penghuni ${room?.nama ?? ""}` : `Isi kamar ${room?.nama ?? ""}`} onClose={() => c.setSheet(null)}>
      <div className="space-y-3">
        <Field label="Nama penghuni (penanggung jawab bayar)">
          <input aria-label="Nama penghuni" className={inputCls} value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama lengkap" />
        </Field>
        <Field label="WhatsApp penghuni" hint="Nomor ini yang dipakai penghuni masuk Akun Kasol dari link penghuni di HP-nya, sekaligus untuk pengingat tagihan. Boleh tulis 0812….">
          <input aria-label="WhatsApp penghuni" className={inputCls} inputMode="tel" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="081234567890" />
        </Field>
        <div>
          <span className="mb-1.5 block text-sm font-semibold">Berapa orang sekamar?</span>
          <div className="flex gap-2" role="group" aria-label="Jumlah orang sekamar">
            {[1, 2, 3].map((n) => (
              <Chip key={n} active={orang === n} onClick={() => setOrang(n)}>
                {n} orang{n > 1 && room ? ` (+${rp((n - 1) * room.tarifTambahan)})` : ""}
              </Chip>
            ))}
          </div>
          {orang > 1 && room ? (
            <p className="mt-1.5 text-xs text-[var(--dim)]">
              Sewa jadi {rp(room.harga + (orang - 1) * room.tarifTambahan)}/bulan, satu penanggung jawab bayar.
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal masuk" hint="Tulis 2026-12-11">
            <input aria-label="Tanggal masuk" className={inputCls} value={masuk} onChange={(e) => setMasuk(e.target.value)} />
          </Field>
          <Field label="Jatuh tempo tanggal">
            <input aria-label="Jatuh tempo tanggal" className={inputCls} inputMode="numeric" value={jatuhTempoHari} onChange={(e) => setJatuhTempoHari(parseNum(e.target.value))} />
          </Field>
        </div>
        <Field label="Deposit (Rp)">
          <input aria-label="Deposit" className={inputCls} inputMode="numeric" value={rpPlain(deposit)} onChange={(e) => setDeposit(parseNum(e.target.value))} />
        </Field>
        <Field label="KTP (opsional, hanya pemilik)" hint="Penjaga tidak bisa melihat data ini.">
          <input aria-label="Nomor KTP penghuni" className={inputCls} value={ktp} onChange={(e) => setKtp(e.target.value)} placeholder="Boleh dikosongkan" />
        </Field>
        {!existing && terbitkanTagihan ? (
          <div className="warnbox" style={{ margin: 0 }}>
            <AlertTriangle size={19} />
            <span>
              {(() => {
                const sewaPenuh = (room?.harga ?? 0) + (orang - 1) * (room?.tarifTambahan ?? 0);
                const pro = prorataSewa(sewaPenuh, masuk, c.state.period, "masuk");
                return pro.hariTinggal < pro.hariBulan
                  ? <>Prorata sebanding hari tinggal: masuk {tgl(masuk)}, tinggal {pro.hariTinggal} dari {pro.hariBulan} hari bulan ini, jadi sewa tagihan pertama {rp(pro.jumlah)} dari sewa penuh {rp(sewaPenuh)} (belum termasuk kode unik). Jatuh tempo tagihan pertama = tanggal masuk; bulan berikutnya tanggal {jatuhTempoHari}.</>
                  : <>Masuk awal bulan: sewa tagihan pertama sebulan penuh {rp(sewaPenuh)} (belum termasuk kode unik), jatuh tempo tanggal {jatuhTempoHari}.</>;
              })()}
            </span>
          </div>
        ) : null}
        {!existing ? (
          <button
            type="button"
            aria-pressed={terbitkanTagihan}
            onClick={() => setTerbitkanTagihan(!terbitkanTagihan)}
            className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-left"
          >
            <span className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${terbitkanTagihan ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`}>
              <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${terbitkanTagihan ? "translate-x-5" : ""}`} />
            </span>
            <span>
              <span className="block text-sm font-bold">Terbitkan tagihan bulan ini</span>
              <span className="block text-xs text-[var(--dim)]">Nominal uniknya dibuat otomatis, siap dikirim ke penghuni.</span>
            </span>
          </button>
        ) : null}
        {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
        <SheetActions>
          <PrimaryBtn onClick={save}>{existing ? "Simpan penghuni" : terbitkanTagihan ? "Simpan & terbitkan tagihan" : "Simpan penghuni"}</PrimaryBtn>
        </SheetActions>
      </div>
    </Sheet>
  );
}

function MoveSheet({ c, tenantId }: { c: C; tenantId: string }) {
  const tenant = tenantOf(c.state, tenantId);
  const emptyRooms = c.state.rooms.filter((r) => !r.archived && !activeTenant(c.state, r.id));
  const [target, setTarget] = useState(emptyRooms[0]?.id ?? "");
  if (!tenant) return null;
  const from = roomOf(c.state, tenant.roomId);
  const move = () => {
    const to = roomOf(c.state, target);
    if (!to) return c.toast("Pilih kamar tujuan dulu.");
    // P1-3: pembayaran + tiket terbuka ikut pindah, sewa tagihan belum
    // lunas menyesuaikan kamar tujuan (kredit koreksi simetris).
    let next: KosState;
    try {
      next = pindahKamarP1(c.state, { tenantId: tenant.id, targetRoomId: to.id, actor: c.actor });
    } catch (err) {
      return c.toast(err instanceof Error ? err.message : "Pindah kamar gagal disimpan.");
    }
    c.save(next, "pindahKamar", { msg: `${tenant.nama} sekarang di kamar ${to.nama}.` });
    c.setSheet(null);
  };
  const billBerjalan = c.state.bills.find(
    (b) => b.tenantId === tenant.id && b.period === c.state.period,
  );
  const kamarTujuan = roomOf(c.state, target);
  const sewaTujuan = kamarTujuan
    ? kamarTujuan.harga + (tenant.orang - 1) * kamarTujuan.tarifTambahan
    : null;
  return (
    <Sheet title={`Pindah kamar — ${tenant.nama}`} onClose={() => c.setSheet(null)}>
      <p className="text-sm text-[var(--dim)]">
        Dari kamar {from?.nama} ke kamar kosong. Data penghuni dan riwayat tagihan ikut, tidak perlu input ulang.
      </p>
      <div className="mt-4 space-y-3">
        {emptyRooms.length === 0 ? (
          <EmptyNote>Semua kamar terisi, tidak ada kamar tujuan.</EmptyNote>
        ) : (
          <>
            <Picker
              label="Kamar tujuan"
              valueLabel={roomOf(c.state, target)?.nama ?? "Pilih kamar"}
              options={emptyRooms.map((r) => ({ value: r.id, label: r.nama, sub: `${rp(r.harga)}/bulan · ${r.fasilitas}` }))}
              onPick={setTarget}
            />
            {billBerjalan && kamarTujuan && sewaTujuan !== null ? (
              <p className="text-xs text-[var(--dim)]">
                {billBerjalan.status === "lunas"
                  ? `Tagihan berjalan sudah lunas, harga kamar ${kamarTujuan.nama} (${rp(sewaTujuan)}/bulan) berlaku mulai tagihan berikutnya.`
                  : sewaTujuan !== billBerjalan.komponen.sewa
                    ? `Sewa tagihan berjalan menyesuaikan kamar tujuan: ${rp(billBerjalan.komponen.sewa)} menjadi ${rp(sewaTujuan)}. Pembayaran yang sudah masuk ikut pindah.`
                    : "Sewa tagihan berjalan tidak berubah. Pembayaran yang sudah masuk ikut pindah."}
              </p>
            ) : null}
            <SheetActions>
              <PrimaryBtn onClick={move}>Pindahkan ke kamar {roomOf(c.state, target)?.nama ?? ""}</PrimaryBtn>
            </SheetActions>
          </>
        )}
      </div>
    </Sheet>
  );
}

function CheckoutSheet({ c, tenantId }: { c: C; tenantId: string }) {
  const tenant = tenantOf(c.state, tenantId);
  const [tanggal, setTanggal] = useState(c.state.today);
  const [potongan, setPotongan] = useState(0);
  const [alasan, setAlasan] = useState("");
  const [fotoKey, setFotoKey] = useState<string | null>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [fotoBusy, setFotoBusy] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!tenant) return null;
  const room = roomOf(c.state, tenant.roomId);
  // QA-15: rumus sama persis server — deposit − potongan − tunggakan
  // SEMUA periode + kredit penghuni; kelebihan tidak hilang diam-diam.
  const tunggakan = c.state.bills
    .filter((b) => b.tenantId === tenant.id && b.status !== "lunas")
    .reduce((s, b) => s + sisaOf(c.state, b), 0);
  const kredit = Math.max(0, tenant.kredit);
  // Prorata keluar tengah bulan: sewa belum terpakai sesudah tanggal
  // keluar mengurangi tunggakan / kembali ke penghuni bila sudah dibayar.
  const billBerjalan = c.state.bills.find(
    (b) => b.tenantId === tenant.id && b.period === tanggal.slice(0, 7),
  );
  const sewaPenuhKeluar = room
    ? room.harga + Math.max(0, tenant.orang - 1) * room.tarifTambahan
    : billBerjalan?.komponen.sewa ?? 0;
  const proKeluar = billBerjalan
    ? sewaBelumTerpakaiKeluar(billBerjalan.komponen.sewa, sewaPenuhKeluar, tenant.masuk, tanggal, billBerjalan.period)
    : null;
  const sewaBelumTerpakai = proKeluar ? proKeluar.belumTerpakai : 0;
  const refundMentah = tenant.deposit - potongan - tunggakan + kredit + sewaBelumTerpakai;
  const refund = Math.max(0, refundMentah);
  const kelebihan = Math.max(0, -refundMentah);
  const save = async () => {
    if (!validDateInput(tanggal)) return setError("Tanggal keluar belum benar. Tulis seperti 2026-12-31.");
    // Deposit transparan (keputusan Amin): potongan wajib alasan + foto.
    if (potongan > 0 && !alasan.trim())
      return setError("Potongan deposit wajib disertai alasan tertulis yang bisa dibaca penghuni.");
    if (potongan > 0 && !fotoKey)
      return setError("Potongan deposit wajib disertai foto bukti (kerusakan/kondisi kamar saat keluar).");
    setBusy(true);
    const ok = await c.serverOp(
      () => api.checkoutTenant({ tenantId: tenant.id, tanggal, potongan, alasan: alasan.trim(), fotoKey, role: c.role, viewRole: c.role }),
      `Kamar ${room?.nama ?? ""} sekarang kosong. Refund ${rp(refund)} tercatat.`,
    );
    setBusy(false);
    if (ok) c.setSheet(null);
  };
  return (
    <Sheet title={`Keluar — ${tenant.nama}`} onClose={() => c.setSheet(null)}>
      <div className="space-y-3">
        <Field label="Tanggal keluar" hint="Tulis 2026-12-31">
          <input {...FIELDS.checkoutTenant.tanggal} aria-label="Tanggal keluar" className={inputCls} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <Field label="Potongan deposit (Rp)" hint="Kerusakan atau biaya batal, dihitung terbuka di depan penghuni.">
          <input aria-label="Potongan deposit" className={inputCls} inputMode="numeric" value={rpPlain(potongan)} onChange={(e) => setPotongan(parseNum(e.target.value))} />
        </Field>
        <Field label="Alasan potongan (wajib bila ada potongan, terbaca penghuni)">
          <input {...FIELDS.checkoutTenant.alasan} aria-label="Alasan potongan deposit" className={inputCls} value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Mis. kunci hilang, cat dinding" />
        </Field>
        <PhotoButton
          label={potongan > 0 ? "Foto bukti potongan deposit (wajib)" : "Foto kondisi kamar saat keluar"}
          previewUrl={fotoUrl}
          busy={fotoBusy}
          onFile={(file) => {
            setFotoBusy(true);
            c.upload(file)
              .then((res) => { setFotoKey(res.key); setFotoUrl(res.url); })
              .catch((err: unknown) => setError(err instanceof Error ? err.message : "Foto gagal diunggah."))
              .finally(() => setFotoBusy(false));
          }}
        />
        <p className="text-xs text-[var(--dim)]">
          Deposit tercatat transparan: penghuni melihat deposit, potongan beserta alasan
          dan fotonya, prorata sisa hari terbayar, dan sisa yang kembali di akunnya.
        </p>
        <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-2">
          <InfoRow label="Deposit" value={rp(tenant.deposit)} />
          <InfoRow label="Potongan" value={`− ${rp(potongan)}`} />
          <InfoRow label="Tunggakan semua periode" value={`− ${rp(tunggakan)}`} />
          {kredit > 0 ? <InfoRow label="Kredit penghuni" value={`+ ${rp(kredit)}`} /> : null}
          {sewaBelumTerpakai > 0 && proKeluar ? <InfoRow label={`Sewa belum terpakai (keluar tgl ${Number(tanggal.slice(8, 10))}, tinggal ${proKeluar.hariTinggal}/${proKeluar.hariBulan} hari)`} value={`+ ${rp(sewaBelumTerpakai)}`} /> : null}
          {kelebihan > 0 ? <InfoRow label="Kelebihan potongan (tercatat, bukan refund)" value={rp(kelebihan)} /> : null}
          <InfoRow label="Refund ke penghuni" value={rp(refund)} />
        </div>
        {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
        <SheetActions>
          <PrimaryBtn onClick={() => void save()} disabled={busy}>{busy ? "Menyimpan…" : "Catat keluar & refund"}</PrimaryBtn>
        </SheetActions>
      </div>
    </Sheet>
  );
}

function BillSheet({ c, billId }: { c: C; billId: string }) {
  const bill = c.state.bills.find((b) => b.id === billId);
  if (!bill) return null;
  const room = roomOf(c.state, bill.roomId);
  const tenant = tenantOf(c.state, bill.tenantId);
  const payments = c.state.payments.filter((p) => p.billId === bill.id);
  const telat = isTelat(c.state, bill);
  const meterListrik = c.state.meters.find((m) => m.roomId === bill.roomId && m.period === bill.period && m.jenis === "listrik");
  const meterAir = c.state.meters.find((m) => m.roomId === bill.roomId && m.period === bill.period && m.jenis === "air");
  const deletePayment = (payment: Payment) => {
    c.confirm(
      "Hapus catatan pembayaran?",
      `Pembayaran ${rp(payment.jumlah)} (${payment.dicatatOleh}) dihapus dan status tagihan dihitung ulang.`,
      "Ya, hapus",
      () => {
        void c.serverOp(
          () => api.archivePayment({ paymentId: payment.id, role: c.role, viewRole: c.role }),
          "Catatan pembayaran dihapus.",
        );
      },
    );
  };
  const receiptText = bill.status === "lunas"
    ? [
        `Kuitansi ${c.state.kos.nama}`,
        `Kamar ${room?.nama ?? ""} — ${tenant?.nama ?? ""}`,
        `Periode ${periodLabel(bill.period)}`,
        `Nominal tagihan: ${rp(bill.total)}`,
        `Sudah dibayar: ${rp(paidOf(c.state, bill.id))}`,
        `Status: LUNAS`,
        `Terima kasih sudah membayar tepat waktu.`,
        `— ${c.state.kos.nama}`,
      ].join("\n")
    : "";
  return (
    <Sheet title={`Tagihan ${room?.nama ?? ""} — ${tenant?.nama ?? ""}`} onClose={() => c.setSheet(null)}>
      <div className="flex items-center gap-2">
        <Badge tone={statusTone(telat ? "telat" : bill.status)}>{telat ? "Telat" : BILL_STATUS_LABEL[bill.status]}</Badge>
        <span className="text-sm text-[var(--dim)]">{periodLabel(bill.period)} · jatuh tempo {tgl(bill.jatuhTempo)}</span>
      </div>
      <div className="card mt-3">
        <InfoRow label={`Sewa${tenant && tenant.orang > 1 ? ` (${tenant.orang} orang)` : ""}`} value={rp(bill.komponen.sewa)} />
        <InfoRow
          label={`Listrik${meterListrik ? ` (${fmtMeter(meterListrik.akhir - meterListrik.awal)} kWh × ${rp(meterListrik.tarif)})` : ""}`}
          value={rp(bill.komponen.listrik)}
        />
        <InfoRow
          label={`Air${meterAir ? ` (${fmtMeter(meterAir.akhir - meterAir.awal)} m³ × ${rp(meterAir.tarif)})` : ""}`}
          value={rp(bill.komponen.air)}
        />
        {bill.komponen.lain > 0 ? <InfoRow label={bill.lainLabel || "Biaya lain"} value={rp(bill.komponen.lain)} /> : null}
        {bill.komponen.kredit < 0 ? (
          <InfoRow label="Kredit kode unik bulan lalu" value={`− ${rp(-bill.komponen.kredit)}`} />
        ) : null}
        <InfoRow label={`Kode unik bulan ini`} value={`+ ${rpPlain(bill.kodeUnik)}`} />
        <InfoRow label="Nominal persis yang ditransfer" value={<span className="mono text-base">{rp(bill.total)}</span>} />
        <InfoRow label="Sudah dibayar" value={rp(paidOf(c.state, bill.id))} />
        <InfoRow label="Sisa" value={rp(sisaOf(c.state, bill))} />
      </div>
      <button
        type="button"
        onClick={() => void copyText(String(bill.total)).then((ok) => c.toast(ok ? `Nominal ${rp(bill.total)} tersalin persis.` : "Gagal menyalin nominal."))}
        className="btn ghost block mt-1"
        aria-label="Salin nominal persis"
      >
        <ClipboardCopy size={18} /> Salin nominal persis
      </button>

      <p className="mb-2 mt-5 font-extrabold">Pembayaran tercatat</p>
      {payments.length === 0 ? (
        <EmptyNote>Belum ada pembayaran untuk tagihan ini.</EmptyNote>
      ) : (
        <div className="space-y-2.5">
          {payments.map((p) =>
            p.status === "menunggu" || p.status === "perluDicek" ? (
              <PaymentQueueCard key={p.id} c={c} payment={p} />
            ) : (
              <div key={p.id} className="card flex items-center gap-3 !p-4">
                <div className="min-w-0 flex-1">
                  <p className="mono font-extrabold">{rp(p.jumlah)}</p>
                  <p className="text-xs text-[var(--dim)]">
                    {p.metode === "tunai" ? "Tunai" : p.metode === "qris" ? "QRIS" : "Transfer"} · {tgl(p.tanggal)} · dicatat {p.dicatatOleh}
                    {p.status === "ditolak" ? " · ditolak" : ""}
                  </p>
                  {p.catatan ? <p className="text-xs text-[var(--dim)]">{p.catatan}</p> : null}
                </div>
                <Badge tone={p.status === "diterima" ? "green" : "gray"}>{p.status === "diterima" ? "Diterima" : "Ditolak"}</Badge>
                {c.role === "pemilik" ? (
                  <button
                    type="button"
                    aria-label={`Hapus pembayaran ${rp(p.jumlah)}`}
                    onClick={() => deletePayment(p)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--red)]"
                  >
                    <Trash2 size={18} />
                  </button>
                ) : null}
              </div>
            ),
          )}
        </div>
      )}

      {bill.status === "lunas" ? (
        <div className="card mt-5" style={{ background: "var(--green-bg)" }}>
          <p className="flex items-center gap-2 font-extrabold text-[#0d6e36]"><Check size={19} /> Lunas</p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{receiptText}</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <GhostBtn onClick={() => void copyText(receiptText).then((ok) => c.toast(ok ? "Kuitansi tersalin." : "Gagal menyalin kuitansi."))}>
              <ClipboardCopy size={18} /> Salin kuitansi
            </GhostBtn>
            {tenant?.wa ? (
              <a
                href={`https://wa.me/${tenant.wa}?text=${encodeURIComponent(receiptText)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Kirim kuitansi via WA ke ${tenant.nama}`}
                className="btn wa sm flex-1"
              >
                <MessageCircle size={18} /> Kirim kuitansi
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
      <SheetActions>
        <div className="grid grid-cols-2 gap-2.5">
          {bill.status !== "lunas" ? (
            <GhostBtn onClick={() => c.setSheet({ kind: "cash", billId: bill.id })}>
              <Banknote size={18} /> Catat pembayaran
            </GhostBtn>
          ) : null}
          {tenant ? (
            <GhostBtn onClick={() => c.openTenantView(tenant.id)}>
              <UserRound size={18} /> Tampilan penghuni
            </GhostBtn>
          ) : null}
        </div>
        {bill.status !== "lunas" && tenant?.wa ? (
          <a
            href={`https://wa.me/${tenant.wa}?text=${encodeURIComponent(waDraft(c.state, bill))}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Kirim tagihan via WA ke ${tenant.nama}`}
            className="btn wa block"
          >
            <MessageCircle size={20} /> Kirim tagihan via WA
          </a>
        ) : null}
      </SheetActions>
    </Sheet>
  );
}

function CashForm({ c, billId }: { c: C; billId: string }) {
  const bill = c.state.bills.find((b) => b.id === billId);
  const [jumlahRaw, setJumlahRaw] = useState(bill ? String(sisaOf(c.state, bill)) : "");
  const jumlah = parseNum(jumlahRaw);
  const [metode, setMetode] = useState<"tunai" | "transfer" | "qris">("tunai");
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!bill) return null;
  const room = roomOf(c.state, bill.roomId);
  const tenant = tenantOf(c.state, bill.tenantId);
  const sisa = sisaOf(c.state, bill);
  const save = async () => {
    if (jumlahRaw.trim().startsWith("-")) return setError("Jumlah pembayaran tidak boleh negatif. Isi nominal yang benar-benar diterima, di atas Rp0.");
    if (jumlah <= 0) return setError("Jumlah pembayaran harus lebih dari Rp0.");
    if (c.role === "penjaga" && metode !== "tunai")
      return setError("Penjaga hanya mencatat pembayaran tunai. Transfer dan QRIS dikonfirmasi dari bukti penghuni.");
    setBusy(true);
    const ok = await c.serverOp(
      () => api.recordPayment({ billId: bill.id, jumlah, metode, catatan, role: c.role, viewRole: c.role }),
      jumlah < sisa
        ? `Cicilan tercatat. Sisa ${rp(sisa - jumlah)} tetap terlihat.`
        : jumlah > sisa
          ? `Tagihan ${room?.nama ?? ""} lunas. Kelebihan ${rp(jumlah - sisa)} jadi kredit bulan depan.`
          : `Tagihan ${room?.nama ?? ""} lunas.`,
    );
    setBusy(false);
    if (ok) c.setSheet(null);
  };
  return (
    <Sheet title={`Catat pembayaran ${room?.nama ?? ""}`} onClose={() => c.setSheet(null)}>
      <p className="text-sm text-[var(--dim)]">
        {tenant?.nama} · sisa tagihan <span className="mono font-bold text-[var(--text)]">{rp(sisa)}</span>. Tercatat atas nama {c.actor}, jadi uang tunai selalu ada jejaknya.
      </p>
      <div className="mt-4 space-y-3">
        <div>
          <span className="mb-1.5 block text-sm font-semibold">Cara bayar</span>
          <div className="flex gap-2" role="group" aria-label="Cara bayar">
            <Chip active={metode === "tunai"} onClick={() => setMetode("tunai")}>Tunai</Chip>
            <Chip active={metode === "transfer"} onClick={() => setMetode("transfer")}>Transfer</Chip>
            <Chip active={metode === "qris"} onClick={() => setMetode("qris")}>QRIS</Chip>
          </div>
          {c.role === "penjaga" && metode !== "tunai" ? (
            <p className="mt-1.5 text-xs font-semibold text-[#8a5a00]">Penjaga hanya mencatat tunai; transfer/QRIS masuk lewat bukti penghuni lalu dikonfirmasi.</p>
          ) : null}
        </div>
        <Field label="Jumlah diterima (Rp)" hint="Boleh sebagian atau cicilan. Kelebihan bayar otomatis jadi kredit bulan depan.">
          <input aria-label="Jumlah pembayaran diterima" className={inputCls} inputMode="numeric" value={jumlahRaw.trim().startsWith("-") ? jumlahRaw : rpPlain(jumlah)} onChange={(e) => setJumlahRaw(e.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Chip onClick={() => setJumlahRaw(String(sisa))}>Lunas {rp(sisa)}</Chip>
          <Chip onClick={() => setJumlahRaw(String(Math.round(sisa / 2)))}>Setengah</Chip>
        </div>
        <Field label="Catatan">
          <input {...FIELDS.recordPayment.catatan} aria-label="Catatan pembayaran" className={inputCls} value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Mis. sisanya minggu depan" />
        </Field>
        {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
        <SheetActions>
          <PrimaryBtn onClick={() => void save()} disabled={busy}>{busy ? "Menyimpan…" : "Simpan pembayaran"}</PrimaryBtn>
        </SheetActions>
      </div>
    </Sheet>
  );
}

function TicketSheet({ c, ticketId }: { c: C; ticketId: string }) {
  const ticket = c.state.tickets.find((t) => t.id === ticketId);
  const [status, setStatus] = useState(ticket?.status ?? "baru");
  const [pj, setPj] = useState(ticket?.penanggungJawab ?? "Belum ditentukan");
  const [biaya, setBiaya] = useState(ticket?.biaya ?? 0);
  const [busy, setBusy] = useState(false);
  const [fotoBusy, setFotoBusy] = useState(false);
  if (!ticket) return null;
  const room = roomOf(c.state, ticket.roomId);
  const tenant = ticket.tenantId ? tenantOf(c.state, ticket.tenantId) : undefined;
  const foto = ticket.fotoKey ? c.fotoUrls[ticket.fotoKey] : null;
  const setFoto = async (fotoKey: string | null) => {
    setFotoBusy(true);
    await c.serverOp(
      () => api.setTicketPhoto({ ticketId: ticket.id, fotoKey, role: c.role, viewRole: c.role }),
      fotoKey ? "Foto komplain tersimpan." : "Foto komplain dihapus.",
    );
    setFotoBusy(false);
  };
  const pjOptions = ["Belum ditentukan", `${c.state.kos.penjaga} (penjaga)`, `${c.state.kos.pemilik} (pemilik)`, "Teknisi luar"];
  const save = async () => {
    setBusy(true);
    const ok = await c.serverOp(
      () => api.updateTicket({ ticketId: ticket.id, status, penanggungJawab: pj, biaya, role: c.role, viewRole: c.role }),
      "Tiket diperbarui.",
    );
    setBusy(false);
    if (ok) c.setSheet(null);
  };
  return (
    <Sheet title={ticket.judul} onClose={() => c.setSheet(null)}>
      <div className="card">
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
          <span className="cat" style={{ fontSize: 11.5, fontWeight: 800, color: "var(--brand-d)", background: "var(--brand-soft)", borderRadius: 999, padding: "4px 10px" }}>{ticket.kategori}</span>
          <Badge tone={statusTone(ticket.status)}>
            {ticket.status === "baru" ? "Baru" : ticket.status === "dikerjakan" ? "Dikerjakan" : "Selesai"}
          </Badge>
          <span style={{ marginLeft: "auto", fontSize: 12, fontWeight: 700, color: daysBetween(ticket.dibuat, c.state.today) > 2 && ticket.status !== "selesai" ? "var(--red)" : "var(--mut)" }}>
            {ageLabel(c.state, ticket.dibuat)}
          </span>
        </div>
        <b style={{ fontSize: 17, letterSpacing: "-.01em" }}>{ticket.judul}</b>
        <p className="sub" style={{ margin: "6px 0 0" }}>
          Kamar {room?.nama}{tenant ? ` · ${tenant.nama}` : ""} · dilaporkan {tgl(ticket.dibuat)}
          {ticket.keterangan ? ` — ${ticket.keterangan}` : ""}
        </p>
      </div>
      {foto ? (
        <div className="mt-1">
          <img src={foto} alt={`Foto komplain ${ticket.judul}`} className="max-h-64 w-full rounded-[18px] object-cover" />
          <div className="mt-2.5 space-y-2.5">
            <div>
              <PhotoButton
                label="Ganti foto"
                busy={fotoBusy}
                onFile={(file) => {
                  setFotoBusy(true);
                  c.upload(file)
                    .then((res) => setFoto(res.key))
                    .catch((err: unknown) => c.toast(err instanceof Error ? err.message : "Foto gagal diunggah."))
                    .finally(() => setFotoBusy(false));
                }}
              />
            </div>
            <button
              type="button"
              disabled={fotoBusy}
              className="btn danger block"
              aria-label="Hapus foto komplain"
              onClick={() => c.confirm(
                "Hapus foto komplain?",
                "Foto ini dihapus dari tiket dan penyimpanan aplikasi. Tiketnya tetap ada.",
                "Ya, hapus foto",
                () => void setFoto(null),
              )}
            >
              <Trash2 size={18} /> Hapus foto
            </button>
          </div>
        </div>
      ) : (
        <PhotoButton
          label="Tambah foto kerusakan"
          busy={fotoBusy}
          onFile={(file) => {
            setFotoBusy(true);
            c.upload(file)
              .then((res) => setFoto(res.key))
              .catch((err: unknown) => c.toast(err instanceof Error ? err.message : "Foto gagal diunggah."))
              .finally(() => setFotoBusy(false));
          }}
        />
      )}
      <div className="mt-5 space-y-3">
        <div>
          <span className="mb-1.5 block text-sm font-semibold">Status</span>
          <Segmented
            ariaLabel="Status tiket"
            value={status}
            onChange={setStatus}
            options={[
              { value: "baru", label: "Baru" },
              { value: "dikerjakan", label: "Dikerjakan" },
              { value: "selesai", label: "Selesai" },
            ]}
          />
        </div>
        <Picker
          label="Penanggung jawab"
          valueLabel={pj}
          options={pjOptions.map((p) => ({ value: p, label: p }))}
          onPick={setPj}
        />
        <Field label="Biaya perbaikan (Rp)" hint={c.role === "pemilik" ? "Kalau diisi, otomatis masuk pengeluaran laporan." : "Biaya perbaikan dicatat pemilik karena menjadi pengeluaran kos."}>
          <input aria-label="Biaya perbaikan" className={inputCls} inputMode="numeric" value={rpPlain(biaya)} readOnly={c.role !== "pemilik"} onChange={(e) => setBiaya(parseNum(e.target.value))} />
        </Field>
        <SheetActions>
          <PrimaryBtn onClick={() => void save()} disabled={busy}>{busy ? "Menyimpan…" : "Simpan tiket"}</PrimaryBtn>
        {tenant && status === "selesai" ? (
          <a
            href={`https://wa.me/${tenant.wa}?text=${encodeURIComponent(`Halo ${tenant.nama}, laporan "${ticket.judul}" di kamar ${room?.nama ?? ""} sudah selesai ditangani. Terima kasih sudah melapor.\n— ${c.state.kos.nama}`)}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Kabari ${tenant.nama} via WA bahwa tiket selesai`}
            className="btn wa block"
          >
            <MessageCircle size={20} /> Kabari penghuni via WA
          </a>
        ) : null}
        </SheetActions>
      </div>
    </Sheet>
  );
}

const TICKET_CATEGORIES = ["Air", "Listrik", "AC", "Kunci", "Kebersihan", "Lainnya"];

function TicketForm({ c, roomId, asTenantId }: { c: C; roomId: string | null; asTenantId?: string }) {
  const tenantRooms = c.state.rooms.filter((r) => !r.archived && activeTenant(c.state, r.id));
  const initialRoom = roomId ?? (asTenantId ? tenantOf(c.state, asTenantId)?.roomId ?? "" : "");
  const [room, setRoom] = useState(initialRoom);
  const [kategori, setKategori] = useState("Air");
  const [judul, setJudul] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [fotoKey, setFotoKey] = useState<string | null>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = () => {
    if (!room) return setError("Pilih kamar dulu — tiket tidak dibuat ke kamar tebakan.");
    if (!judul.trim()) return setError("Judul komplain wajib diisi, misalnya Keran bocor.");
    const tenant = asTenantId ? tenantOf(c.state, asTenantId) : activeTenant(c.state, room);
    const dupe = c.state.tickets.find(
      (t) => t.roomId === room && t.status !== "selesai" && t.judul.toLowerCase() === judul.trim().toLowerCase(),
    );
    if (dupe) {
      c.toast("Laporan yang sama sudah ada sebagai tiket terbuka, tidak dibuat dobel.");
      c.setSheet(asTenantId ? null : { kind: "ticket", ticketId: dupe.id });
      return;
    }
    const ticket: Ticket = {
      id: uid("tiket"),
      roomId: room,
      tenantId: tenant?.id ?? null,
      kategori,
      judul: judul.trim(),
      keterangan: keterangan.trim(),
      status: "baru",
      penanggungJawab: "Belum ditentukan",
      dibuat: c.state.today,
      selesaiPada: null,
      biaya: 0,
      fotoKey,
    };
    const next = withActivity(
      { ...c.state, tickets: [ticket, ...c.state.tickets] },
      `Komplain baru kamar ${roomOf(c.state, room)?.nama ?? ""}: ${ticket.judul}.`,
      asTenantId ? `${tenant?.nama ?? "Penghuni"} (penghuni)` : c.actor,
    );
    c.save(next, "tiket", {
      role: asTenantId ? "penghuni" : undefined,
      msg: asTenantId ? "Laporan terkirim. Pemilik dan penjaga langsung melihatnya sebagai tiket." : "Tiket komplain tercatat.",
    });
    c.setSheet(null);
  };
  return (
    <Sheet title={asTenantId ? "Lapor kerusakan" : "Catat komplain"} onClose={() => c.setSheet(null)}>
      <div className="space-y-3">
        {!asTenantId ? (
          <Picker
            label="Kamar"
            valueLabel={roomOf(c.state, room)?.nama ?? "Pilih kamar"}
            options={c.state.rooms.filter((r) => !r.archived).map((r) => ({
              value: r.id,
              label: r.nama,
              sub: activeTenant(c.state, r.id)?.nama ?? "Kosong",
            }))}
            onPick={setRoom}
          />
        ) : null}
        <div>
          <span className="mb-1.5 block text-sm font-semibold">Kategori</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Kategori komplain">
            {TICKET_CATEGORIES.map((k) => (
              <Chip key={k} active={kategori === k} onClick={() => setKategori(k)}>{k}</Chip>
            ))}
          </div>
        </div>
        <Field label="Judul singkat">
          <input aria-label="Judul komplain" className={inputCls} value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Mis. Keran kamar mandi bocor" />
        </Field>
        <Field label="Keterangan">
          <textarea aria-label="Keterangan komplain" className={inputCls} rows={3} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Ceritakan singkat masalahnya" />
        </Field>
        <PhotoButton
          label="Tambah foto kerusakan"
          previewUrl={fotoUrl}
          busy={busy}
          onFile={(file) => {
            setBusy(true);
            c.upload(file)
              .then((res) => { setFotoKey(res.key); setFotoUrl(res.url); })
              .catch((err: unknown) => c.toast(err instanceof Error ? err.message : "Foto gagal diunggah."))
              .finally(() => setBusy(false));
          }}
        />
        {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
        <SheetActions>
          <PrimaryBtn onClick={save}>{asTenantId ? "Kirim laporan" : "Simpan tiket"}</PrimaryBtn>
        </SheetActions>
      </div>
    </Sheet>
  );
}

function MeterForm({ c, roomId, jenis }: { c: C; roomId: string; jenis: "listrik" | "air" }) {
  const room = roomOf(c.state, roomId);
  const existing = c.state.meters.find((m) => m.roomId === roomId && m.period === c.state.period && m.jenis === jenis);
  const tarif = jenis === "listrik" ? c.state.kos.tarifListrik : c.state.kos.tarifAir;
  const satuan = jenis === "listrik" ? "kWh" : "m³";
  // QA-10: isian disimpan sebagai TEKS supaya koma desimal tidak
  // hilang di tengah ketikan ("1506,5" jangan jadi "15065").
  const [awalTxt, setAwalTxt] = useState(fmtMeter(existing?.awal ?? 0));
  const [akhirTxt, setAkhirTxt] = useState(fmtMeter(existing?.akhir ?? 0));
  const awal = parseMeter(awalTxt);
  const akhir = parseMeter(akhirTxt);
  const [fotoKey, setFotoKey] = useState<string | null>(existing?.fotoKey ?? null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(existing?.fotoKey ? (c.fotoUrls[existing.fotoKey] ?? null) : null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pakai = Math.max(0, akhir - awal);
  const save = async () => {
    if (akhir < awal) return setError("Angka akhir tidak boleh lebih kecil dari angka awal.");
    setSaving(true);
    const ok = await c.serverOp(
      () => api.recordMeter({ roomId, jenis, awal, akhir, fotoKey, role: c.role, viewRole: c.role }),
      `Meteran ${jenis} ${room?.nama ?? ""} tersimpan, tagihan diperbarui.`,
    );
    setSaving(false);
    if (ok) c.setSheet(null);
  };
  return (
    <Sheet title={`Meteran ${jenis} kamar ${room?.nama ?? ""}`} onClose={() => c.setSheet(null)}>
      <p className="text-sm text-[var(--dim)]">
        Tarif {rp(tarif)} per {satuan}. Penghuni bisa melihat foto dan hitungan ini di tampilannya.
      </p>
      <div className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Angka awal (${satuan})`}>
            <input {...FIELDS.recordMeter.awal} aria-label="Angka meteran awal" className={inputCls} inputMode="decimal" value={awalTxt} onChange={(e) => setAwalTxt(e.target.value.replace(/[^\d.,]/g, ""))} />
          </Field>
          <Field label={`Angka akhir (${satuan})`}>
            <input {...FIELDS.recordMeter.akhir} aria-label="Angka meteran akhir" className={inputCls} inputMode="decimal" value={akhirTxt} onChange={(e) => setAkhirTxt(e.target.value.replace(/[^\d.,]/g, ""))} />
          </Field>
        </div>
        <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm">
          Pemakaian <strong>{fmtMeter(pakai)} {satuan}</strong> × {rp(tarif)} = <strong className="mono">{rp(pakai * tarif)}</strong> masuk tagihan {periodLabel(c.state.period)}.
        </div>
        {existing && c.role !== "pemilik" ? (
          <p className="text-sm text-[var(--dim)]">Meteran periode ini sudah tercatat ({fmtMeter(existing.awal)} → {fmtMeter(existing.akhir)} {satuan}). Koreksi angka yang mengubah total tagihan hanya bisa dilakukan pemilik.</p>
        ) : null}
        <PhotoButton
          label="Foto angka meteran"
          previewUrl={fotoUrl}
          busy={busy}
          onFile={(file) => {
            setBusy(true);
            c.upload(file)
              .then((res) => { setFotoKey(res.key); setFotoUrl(res.url); })
              .catch((err: unknown) => c.toast(err instanceof Error ? err.message : "Foto gagal diunggah."))
              .finally(() => setBusy(false));
          }}
        />
        {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
        <SheetActions>
          <PrimaryBtn onClick={() => void save()} disabled={saving}>{saving ? "Menyimpan…" : "Simpan meteran"}</PrimaryBtn>
        </SheetActions>
      </div>
    </Sheet>
  );
}

function ExpenseForm({ c }: { c: C }) {
  const [kategori, setKategori] = useState("Perbaikan");
  const [keterangan, setKeterangan] = useState("");
  const [jumlah, setJumlah] = useState(0);
  const [tanggal, setTanggal] = useState(c.state.today);
  const [error, setError] = useState("");
  const save = () => {
    if (!keterangan.trim()) return setError("Keterangan pengeluaran wajib diisi.");
    if (jumlah <= 0) return setError("Jumlah pengeluaran harus lebih dari Rp0.");
    if (!validDateInput(tanggal)) return setError("Tanggal belum benar. Tulis seperti 2026-12-11.");
    const next: KosState = {
      ...c.state,
      expenses: [
        { id: uid("keluar"), tanggal, kategori, keterangan: keterangan.trim(), jumlah, ticketId: null },
        ...c.state.expenses,
      ],
    };
    c.save(withActivity(next, `${c.actor} mencatat pengeluaran ${rp(jumlah)}: ${keterangan.trim()}.`, c.actor), "pengeluaran", {
      msg: "Pengeluaran tercatat di laporan.",
    });
    c.setSheet(null);
  };
  return (
    <Sheet title="Catat pengeluaran" onClose={() => c.setSheet(null)}>
      <div className="space-y-3">
        <div>
          <span className="mb-1.5 block text-sm font-semibold">Kategori</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Kategori pengeluaran">
            {["Perbaikan", "Listrik umum", "Air", "Kebersihan", "Gaji penjaga", "Lainnya"].map((k) => (
              <Chip key={k} active={kategori === k} onClick={() => setKategori(k)}>{k}</Chip>
            ))}
          </div>
        </div>
        <Field label="Keterangan">
          <input aria-label="Keterangan pengeluaran" className={inputCls} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Mis. Token listrik area bersama" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jumlah (Rp)">
            <input aria-label="Jumlah pengeluaran" className={inputCls} inputMode="numeric" value={rpPlain(jumlah)} onChange={(e) => setJumlah(parseNum(e.target.value))} />
          </Field>
          <Field label="Tanggal" hint="2026-12-11">
            <input aria-label="Tanggal pengeluaran" className={inputCls} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </Field>
        </div>
        {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
        <SheetActions>
          <PrimaryBtn onClick={save}>Simpan pengeluaran</PrimaryBtn>
        </SheetActions>
      </div>
    </Sheet>
  );
}

function IssueBillsSheet({ c }: { c: C }) {
  const activeTenants = c.state.tenants.filter((t) => t.aktif && !t.keluarPada);
  // QA-11: target = periode pertama mulai periode berjalan yang belum
  // lengkap tagihannya; menerbitkan bulan depan TIDAK menggeser periode
  // berjalan, jadi tunggakan bulan ini tetap tampil di semua permukaan.
  let target = c.state.period;
  for (let i = 0; i < 24 && activeTenants.length > 0; i++) {
    const kurang = activeTenants.some(
      (t) => !c.state.bills.some((b) => b.tenantId === t.id && b.period === target),
    );
    if (kurang) break;
    target = nextPeriod(target);
  }
  const tenants = activeTenants.filter(
    (t) => !c.state.bills.some((b) => b.tenantId === t.id && b.period === target),
  );
  const issue = () => {
    // P1-4/P1-5: kode unik di-seed dari tagihan periode target (tidak
    // tabrak), kredit dibatasi total minimal Rp0 dan sisanya tidak
    // hangus, potongan kode unik hanya bila tagihan lalu lunas.
    let hasil: KosState;
    try {
      hasil = terbitkanTagihanP1(c.state, { tenants, target });
    } catch (err) {
      return c.toast(err instanceof Error ? err.message : "Tagihan gagal diterbitkan.");
    }
    const jumlahTerbit = hasil.bills.length - c.state.bills.length;
    // Periode berjalan tetap; tagihan bulan depan dibuka lewat pemilih
    // periode, tunggakan bulan berjalan tidak hilang (QA-11).
    const next: KosState = { ...hasil, period: c.state.period };
    c.save(
      withActivity(next, `${c.actor} menerbitkan ${jumlahTerbit} tagihan ${periodLabel(target)} dengan nominal unik baru.`, c.actor),
      "terbitkanTagihan",
      { msg: `${jumlahTerbit} tagihan ${periodLabel(target)} terbit.${target !== c.state.period ? ` Periode berjalan tetap ${periodLabel(c.state.period)} — tagihan ${periodLabel(target)} dibuka lewat pemilih periode.` : ""}` },
    );
    c.setSheet(null);
  };
  return (
    <Sheet title={tenants.length === 0 ? "Terbitkan tagihan" : `Terbitkan tagihan ${periodLabel(target)}`} onClose={() => c.setSheet(null)}>
      <p className="text-sm text-[var(--dim)]">
        {tenants.length === 0
          ? "Belum ada penghuni aktif yang bisa ditagih. Isi kamar dulu dari papan kamar."
          : `Tagihan dibuat untuk ${tenants.length} penghuni: sewa dan biaya lain seperti periode sebelumnya, dikurangi kredit yang tersisa, ditambah kode unik baru. Listrik dan air terisi setelah meteran ${periodLabel(target)} dicatat.`}
      </p>
      <div className="mt-4 rounded-2xl bg-[var(--surface-2)] px-4 py-2">
        {tenants.map((t) => (
          <InfoRow key={t.id} label={`${roomOf(c.state, t.roomId)?.nama ?? ""} · ${t.nama}`} value={`jatuh tempo tgl ${t.jatuhTempoHari}`} />
        ))}
      </div>
      <SheetActions>
        {tenants.length > 0 ? (
          <PrimaryBtn onClick={issue}>Terbitkan {tenants.length} tagihan</PrimaryBtn>
        ) : (
          <PrimaryBtn onClick={() => { c.setSheet(null); c.goTab("kamar"); }}>Lihat papan kamar</PrimaryBtn>
        )}
      </SheetActions>
    </Sheet>
  );
}

// ---------------------------------------------------------------- Tampilan penghuni
function TenantView({
  c,
  tenantId,
  onClose,
}: {
  c: C;
  tenantId: string;
  onClose: () => void;
}) {
  const tenant = tenantOf(c.state, tenantId);
  const [nominal, setNominal] = useState(0);
  const [metode, setMetode] = useState<"transfer" | "qris">("transfer");
  const [fotoKey, setFotoKey] = useState<string | null>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [confirmKeluar, setConfirmKeluar] = useState(false);
  if (!tenant) return null;
  const room = roomOf(c.state, tenant.roomId);
  const bill = billOf(c.state, tenant.roomId);
  const payments = c.state.payments
    .filter((pay) => pay.tenantId === tenant.id)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const myTickets = c.state.tickets.filter((t) => t.tenantId === tenant.id);
  const meters = c.state.meters.filter((m) => m.roomId === tenant.roomId && m.period === c.state.period);
  const meterListrik = meters.find((m) => m.jenis === "listrik");
  const bulan = periodLabel(c.state.period).split(" ")[0] ?? "";
  const firstName = tenant.nama.split(" ")[0] ?? tenant.nama;

  const submitProof = async () => {
    if (!bill) return;
    if (nominal <= 0) return c.toast("Isi nominal yang kamu transfer dulu.");
    // P1-1: foto bukti wajib (server menolak tanpa foto); pesan spesifik
    // di sini supaya penghuni tidak kena error generik.
    if (!fotoKey) return c.toast("Foto bukti pembayaran wajib diunggah dulu sebelum bukti bayar dikirim.");
    const cocok = nominal === sisaOf(c.state, bill);
    setSending(true);
    const ok = await c.serverOp(
      () => api.submitPaymentProof({ tenantId: tenant.id, billId: bill.id, jumlah: nominal, metode, buktiKey: fotoKey, viewRole: c.role }),
      cocok
        ? "Bukti terkirim dan nominalnya cocok. Tinggal menunggu konfirmasi pemilik."
        : "Bukti terkirim, tapi nominalnya beda dari sisa tagihan. Pemilik akan mengeceknya.",
    );
    setSending(false);
    if (ok) {
      setSent(true);
      setNominal(0);
      setFotoKey(null);
      setFotoUrl(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)]" role="dialog" aria-modal="true" aria-label="Tagihan penghuni">
      <div className="mx-auto w-full max-w-[520px] px-[18px] pb-safe-offset-10 pt-safe">
        <div className="pushbar">
          <button type="button" onClick={onClose} aria-label="Kembali ke tampilan pemilik" className="backbtn">
            <ArrowLeft size={22} />
          </button>
          <h3>Tagihan saya</h3>
          <span className="pill menunggu">Akun Kasol penghuni</span>
        </div>

        <div className="greet">
          <h2>Halo, {firstName}</h2>
          <p>{c.state.kos.nama} · Kamar {room?.nama ?? ""} · masuk dengan Akun Kasol nomor WhatsApp kamu</p>
        </div>

        {bill ? (
          <section aria-label="Tagihan saya" className="tenant-hero">
            <div className="lbl">TAGIHAN {bulan.toUpperCase()} · KAMAR {room?.nama ?? ""}</div>
            {bill.status === "lunas" ? (
              <>
                <div className="amt">Lunas</div>
                <div className="due">
                  Terima kasih, {firstName}. Pembayaran {rp(bill.total)} sudah diterima.
                </div>
              </>
            ) : (
              <>
                <div className="amt">{rp(sisaOf(c.state, bill))}</div>
                <div className="due">
                  {bill.status === "menunggu" || bill.status === "perluDicek"
                    ? "Bukti bayar kamu sudah masuk dan sedang dicek pemilik. Kamu akan dikabari lewat WhatsApp."
                    : bill.status === "sebagian"
                      ? <>Jatuh tempo {tgl(bill.jatuhTempo)}. Ini sisa tagihanmu sesudah pembayaran sebagian (total awal {rp(bill.total)}). Transfer <b>persis</b> nominal sisa ini ya.</>
                      : <>Jatuh tempo {tgl(bill.jatuhTempo)}. Transfer <b>persis</b> nominal ini ya — 3 angka terakhir adalah kode kamarmu, jadi pembayaranmu langsung dikenali. Kode uniknya jadi potongan bulan depan sesudah tagihan lunas.</>}
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(String(sisaOf(c.state, bill))).then((ok) => c.toast(ok ? `Nominal ${rp(sisaOf(c.state, bill))} tersalin persis.` : "Gagal menyalin nominal."))}
                  aria-label="Salin nominal persis"
                  className="copybtn"
                >
                  <ClipboardCopy size={19} /> Salin nominal persis
                </button>
              </>
            )}
            <div className="due" style={{ marginTop: 12 }}>
              {c.state.kos.bank && c.state.kos.rekening
                ? <>Transfer ke {c.state.kos.bank} <b>{c.state.kos.rekening}</b> a.n. {c.state.kos.atasNama}.{c.state.kos.qrisNote ? ` Bisa juga bayar lewat ${c.state.kos.qrisNote}.` : c.state.kos.qrisImageKey ? " Bisa juga bayar lewat QRIS di bawah ini." : ""}</>
                : c.state.kos.qrisNote
                  ? `Bayar lewat ${c.state.kos.qrisNote}.`
                  : c.state.kos.qrisImageKey
                    ? "Bayar lewat QRIS di bawah ini."
                    : "Tujuan pembayaran belum diisi pemilik. Hubungi pemilik kos untuk cara bayarnya."}
            </div>
            {bill.status !== "lunas" && c.state.kos.qrisImageKey && c.fotoUrls[c.state.kos.qrisImageKey] ? (
              <div className="mt-3 rounded-2xl bg-white p-3">
                <p className="pb-2 text-center text-sm font-extrabold text-[#14201b]">
                  QRIS {c.state.kos.nama}
                </p>
                <img
                  src={c.fotoUrls[c.state.kos.qrisImageKey]}
                  alt={`Gambar QRIS ${c.state.kos.nama} untuk membayar tagihan`}
                  className="mx-auto max-h-[320px] w-full object-contain"
                />
                <p className="pt-2 text-center text-xs font-semibold text-[#637a73]">
                  Pindai lalu isi nominal persis {rp(sisaOf(c.state, bill))}.
                </p>
              </div>
            ) : null}
          </section>
        ) : (
          <EmptyNote>Belum ada tagihan bulan ini untuk kamar ini.</EmptyNote>
        )}

        {bill ? (
          <>
            <SectionTitle>Rincian tagihan</SectionTitle>
            <section aria-label="Rincian tagihan" className="card">
              <InfoRow label={`Sewa kamar ${room?.nama ?? ""}${tenant.orang > 1 ? ` (${tenant.orang} orang)` : ""}`} value={rp(bill.komponen.sewa)} />
              <InfoRow label="Listrik" value={rp(bill.komponen.listrik)} />
              <InfoRow label="Air" value={rp(bill.komponen.air)} />
              {bill.komponen.lain > 0 ? <InfoRow label={bill.lainLabel || "Biaya lain"} value={rp(bill.komponen.lain)} /> : null}
              {bill.komponen.kredit < 0 ? <InfoRow label="Kredit kode unik bulan lalu" value={`− ${rp(-bill.komponen.kredit)}`} /> : null}
              <InfoRow label="Kode unik (jadi potongan bulan depan)" value={`+ ${rp(bill.kodeUnik)}`} />
              <div className="kv total"><span>Total tagihan</span><b>{rp(bill.total)}</b></div>
            </section>
          </>
        ) : null}

        <SectionTitle>Deposit saya</SectionTitle>
        <section aria-label="Deposit saya" className="card">
          <InfoRow label="Deposit tercatat" value={rp(tenant.deposit)} />
          {tenant.refundDeposit ? (
            <>
              <InfoRow label="Potongan saat keluar" value={`− ${rp(tenant.refundDeposit.potongan)}`} />
              {tenant.refundDeposit.alasan ? (
                <p className="text-sm text-[var(--dim)]">Alasan potongan: {tenant.refundDeposit.alasan}</p>
              ) : null}
              {tenant.refundDeposit.fotoKey && c.fotoUrls[tenant.refundDeposit.fotoKey] ? (
                <img src={c.fotoUrls[tenant.refundDeposit.fotoKey]} alt="Foto bukti potongan deposit" className="mt-2 max-h-44 w-full rounded-xl object-cover" />
              ) : null}
              <InfoRow label="Tunggakan saat keluar" value={`− ${rp(tenant.refundDeposit.tunggakan)}`} />
              {tenant.refundDeposit.sewaBelumTerpakai > 0 ? (
                <InfoRow label="Sewa belum terpakai (prorata)" value={`+ ${rp(tenant.refundDeposit.sewaBelumTerpakai)}`} />
              ) : null}
              <div className="kv total"><span>Sisa deposit kembali</span><b>{rp(tenant.refundDeposit.refund)}</b></div>
              <p className="text-xs text-[var(--dim)]">Tercatat {tgl(tenant.refundDeposit.tanggal)} oleh {tenant.refundDeposit.oleh}.</p>
            </>
          ) : (
            <p className="text-sm text-[var(--dim)]">
              Deposit kembali saat kamu keluar, sesudah kamar dicek. Potongan apa pun wajib
              disertai alasan tertulis dan foto yang bisa kamu lihat di sini; sisa hari
              terbayar dihitung prorata masuk pengembalian.
            </p>
          )}
        </section>

        {meterListrik ? (
          <>
            <SectionTitle>Meteran listrik kamarmu</SectionTitle>
            <div className="meter-mock">
              <div className="mlbl">Foto meteran · {tgl(meterListrik.tanggal)}</div>
              <div className="mnum">
                {String(Math.floor(meterListrik.akhir)).split("").map((d, i) => (
                  <i key={i}>{d}</i>
                ))}
              </div>
              <div className="mmeta">
                Bulan lalu {meterListrik.awal.toLocaleString("id-ID")} → sekarang {meterListrik.akhir.toLocaleString("id-ID")}
                {" = "}{meterListrik.akhir - meterListrik.awal} kWh × {rp(meterListrik.tarif)} = <b>{rp((meterListrik.akhir - meterListrik.awal) * meterListrik.tarif)}</b>.
                Angka ini yang masuk tagihanmu — bisa kamu cocokkan sendiri.
              </div>
              {meterListrik.fotoKey && c.fotoUrls[meterListrik.fotoKey] ? (
                <img src={c.fotoUrls[meterListrik.fotoKey]} alt={`Foto meteran listrik kamar ${room?.nama ?? ""}`} className="mt-3 max-h-44 w-full rounded-xl object-cover" />
              ) : null}
            </div>
          </>
        ) : null}
        {meters.filter((m) => m.jenis === "air").map((m) => (
          <div key={m.id} className="card">
            <p className="text-sm font-bold">Air: {m.awal} → {m.akhir} m³</p>
            <p className="text-xs text-[var(--mut)]">
              Pakai {m.akhir - m.awal} × {rp(m.tarif)} = {rp((m.akhir - m.awal) * m.tarif)} · dicatat {m.dicatatOleh} {tgl(m.tanggal)}
            </p>
            {m.fotoKey && c.fotoUrls[m.fotoKey] ? (
              <img src={c.fotoUrls[m.fotoKey]} alt={`Foto meteran air kamar ${room?.nama ?? ""}`} className="mt-2 max-h-44 w-full rounded-xl object-cover" />
            ) : null}
          </div>
        ))}

        {bill && bill.status !== "lunas" ? (
          <>
            <SectionTitle>Sudah transfer?</SectionTitle>
            <section aria-label="Upload bukti bayar" className="card space-y-3">
              {sent ? (
                <div className="ai-note" style={{ background: "var(--green-bg)", color: "var(--green)", marginBottom: 0 }}>
                  <Check size={18} />
                  <span>Bukti sudah masuk antrean pemilik. Status tagihan berubah setelah pemilik mengonfirmasi.</span>
                </div>
              ) : null}
              <div className="chips" role="group" aria-label="Cara bayar penghuni">
                <Chip active={metode === "transfer"} onClick={() => setMetode("transfer")}>Transfer bank</Chip>
                <Chip active={metode === "qris"} onClick={() => setMetode("qris")}>QRIS</Chip>
              </div>
              <Field label="Nominal yang kamu transfer (Rp)" hint={`Samakan persis dengan sisa ${rp(sisaOf(c.state, bill))} supaya langsung cocok. Foto bukti wajib diunggah.`}>
                <input aria-label="Nominal yang ditransfer" className={inputCls} inputMode="numeric" value={nominal ? rpPlain(nominal) : ""} placeholder={rpPlain(sisaOf(c.state, bill))} onChange={(e) => setNominal(parseNum(e.target.value))} />
              </Field>
              <PhotoButton
                label="Upload foto bukti bayar"
                previewUrl={fotoUrl}
                busy={busy}
                onFile={(file) => {
                  setBusy(true);
                  c.upload(file)
                    .then((res) => { setFotoKey(res.key); setFotoUrl(res.url); })
                    .catch((err: unknown) => c.toast(err instanceof Error ? err.message : "Foto gagal diunggah."))
                    .finally(() => setBusy(false));
                }}
              />
              <PrimaryBtn onClick={() => void submitProof()} disabled={sending || !fotoKey}>{sending ? "Mengirim…" : fotoKey ? "Kirim bukti bayar" : "Upload foto bukti dulu"}</PrimaryBtn>
              <p className="text-xs text-[var(--mut)]">
                Status berubah jadi lunas setelah pemilik mengonfirmasi pembayaranmu.
              </p>
            </section>
          </>
        ) : null}

        <SectionTitle>Ada yang rusak?</SectionTitle>
        <section aria-label="Lapor kerusakan" className="card">
          <p className="sub" style={{ marginBottom: 12 }}>Lapor di sini, pemilik dan penjaga langsung bisa memantau status perbaikannya.</p>
          <button
            type="button"
            className="btn primary block"
            onClick={() => c.setSheet({ kind: "ticketForm", roomId: tenant.roomId, asTenantId: tenant.id })}
          >
            <Wrench size={19} /> Lapor kerusakan
          </button>
          {myTickets.length > 0 ? (
            <div style={{ padding: "4px 0 0" }}>
              {myTickets.map((t) => (
                <div key={t.id} className="rowitem">
                  <span className="ava" style={{ background: "var(--amber-bg)", color: "var(--amber)" }}><Wrench size={22} /></span>
                  <span className="tx">
                    <b>{t.judul}</b>
                    <span>{tgl(t.dibuat)} · {t.penanggungJawab}</span>
                  </span>
                  <Badge tone={statusTone(t.status)}>
                    {t.status === "baru" ? "Baru" : t.status === "dikerjakan" ? "Dikerjakan" : "Selesai"}
                  </Badge>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        <SectionTitle>Riwayat bayar</SectionTitle>
        <section aria-label="Riwayat pembayaran" className="card" style={{ padding: "4px 16px" }}>
          {payments.length === 0 ? (
            <div className="empty"><p>Belum ada pembayaran tercatat.</p></div>
          ) : (
            payments.map((pay) => (
              <div key={pay.id} className="rowitem">
                <span className="ava" style={{ background: "var(--green-bg)", color: "var(--green)" }}><Check size={20} /></span>
                <span className="tx">
                  <b>{rp(pay.jumlah)}</b>
                  <span>{pay.metode === "tunai" ? "Tunai" : pay.metode === "qris" ? "QRIS" : "Transfer"} · {tgl(pay.tanggal)}</span>
                </span>
                <Badge tone={pay.status === "diterima" ? "green" : pay.status === "ditolak" ? "gray" : pay.status === "perluDicek" ? "violet" : "blue"}>
                  {pay.status === "diterima" ? "Diterima" : pay.status === "menunggu" ? "Menunggu konfirmasi" : pay.status === "perluDicek" ? "Perlu dicek" : "Ditolak"}
                </Badge>
              </div>
            ))
          )}
        </section>
        <SectionTitle>Akun</SectionTitle>
        <section aria-label="Akun penghuni" className="card" style={{ padding: "6px 16px" }}>
          <div className="setrow">
            <span className="ava" style={{ background: avaColor(tenant.nama) }}>{initials(tenant.nama)}</span>
            <span className="tx">
              <b>{tenant.nama} · Penghuni</b>
              <span>Kamar {room?.nama ?? ""}{tenant.wa ? ` · WhatsApp ${tenant.wa}` : ""}</span>
            </span>
            <Badge tone="blue">Penghuni</Badge>
          </div>
          {confirmKeluar ? (
            <div className="pb-3 pt-1">
              <p className="mb-2.5 text-center text-sm font-semibold">Keluar dari tampilan penghuni?</p>
              <div className="btnrow">
                <button type="button" className="btn ghost" onClick={() => setConfirmKeluar(false)}>
                  Batal
                </button>
                <button
                  type="button"
                  className="btn danger"
                  aria-label="Ya, keluar dari tampilan penghuni"
                  onClick={() => {
                    onClose();
                    c.toast("Kamu sudah keluar dari tampilan penghuni. Data kos tetap tersimpan.");
                  }}
                >
                  <LogOut size={18} /> Ya, keluar
                </button>
              </div>
            </div>
          ) : (
            <div className="pb-3 pt-1">
              <button
                type="button"
                className="btn danger block"
                aria-label="Keluar dari tampilan penghuni"
                onClick={() => setConfirmKeluar(true)}
              >
                <LogOut size={19} /> Keluar
              </button>
            </div>
          )}
        </section>
        <SectionTitle>Dokumen legal</SectionTitle>
        <section aria-label="Dokumen legal" className="card" style={{ padding: "6px 16px" }}>
          <LegalRows />
        </section>
        <p className="sub" style={{ textAlign: "center", marginTop: 16 }}>
          Ada pertanyaan? Hubungi {c.state.kos.pemilik}{c.state.kos.penjaga ? ` atau ${c.state.kos.penjaga}` : ""} lewat WhatsApp.
        </p>
        <p className="flex items-start justify-center gap-2 text-center text-xs text-[var(--mut)]">
          <BellRing size={14} className="mt-0.5 shrink-0" />
          Halaman ini hanya menampilkan tagihan dan riwayat kamarmu sendiri.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Buat kos
function Onboarding({
  onClose,
  onCreate,
  replacing,
  pemilikAkun,
}: {
  onClose: () => void;
  onCreate: (state: KosState) => Promise<{ ok: boolean; pesan: string }>;
  replacing?: string;
  /** Pemilik dari profil Akun Kasol terverifikasi (atau contoh): baca saja. */
  pemilikAkun?: { nama: string; wa: string; contoh: boolean } | null;
}) {
  const [step, setStep] = useState(1);
  const [namaKos, setNamaKos] = useState("");
  const [alamat, setAlamat] = useState("");
  const [pemilik, setPemilik] = useState(pemilikAkun?.nama ?? "");
  const [penjaga, setPenjaga] = useState("");
  const [waPemilik, setWaPemilik] = useState(pemilikAkun ? formatWaTampil(pemilikAkun.wa) : "");
  const [waPenjaga, setWaPenjaga] = useState("");
  const pemilikTerkunci = !!pemilikAkun;
  const [jumlahKamar, setJumlahKamar] = useState(10);
  const [harga, setHarga] = useState(750000);
  const [bank, setBank] = useState("");
  const [rekening, setRekening] = useState("");
  const [atasNama, setAtasNama] = useState("");
  const [qrisNote, setQrisNote] = useState("");
  const [tarifListrik, setTarifListrik] = useState(1500);
  const [tarifAir, setTarifAir] = useState(6000);
  const [penghuni, setPenghuni] = useState<{ nama: string; wa: string; kamar: number }[]>([{ nama: "", wa: "", kamar: 1 }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const totalSteps = 4;
  // State hasil isian yang sama dipakai ulang persis saat retry
  // (unit/kamar/penghuni id stabil): percobaan yang gagal sebagian
  // di server tidak menggandakan record pada percobaan berikutnya.
  const nextCacheRef = useRef<{ kunci: string; next: KosState } | null>(null);

  const normalizeWaInput = (raw: string): string => {
    let digits = raw.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
    else if (digits.startsWith("8")) digits = `62${digits}`;
    return digits;
  };

  const finish = async () => {
    const kunciIsian = JSON.stringify([
      namaKos, alamat, pemilik, penjaga, waPemilik, waPenjaga,
      jumlahKamar, harga, bank, rekening, atasNama, qrisNote,
      tarifListrik, tarifAir, penghuni,
    ]);
    if (nextCacheRef.current?.kunci === kunciIsian) {
      setBusy(true);
      setError("");
      const hasil = await onCreate(nextCacheRef.current.next);
      setBusy(false);
      if (!hasil.ok) setError(hasil.pesan);
      return;
    }
    const today = localToday();
    const period = today.slice(0, 7);
    const rooms: Room[] = Array.from({ length: jumlahKamar }, (_, i) => ({
      id: uid("kamar"),
      nama: String(i + 1).padStart(2, "0"),
      harga,
      tarifTambahan: 150000,
      fasilitas: "",
    }));
    const usedCodes = new Set<number>();
    const tenants: Tenant[] = [];
    const bills: Bill[] = [];
    for (const p of penghuni.filter((x) => x.nama.trim())) {
      const room = rooms[p.kamar - 1];
      if (!room || tenants.some((t) => t.roomId === room.id)) continue;
      const tenant: Tenant = {
        id: uid("penghuni"),
        roomId: room.id,
        nama: p.nama.trim(),
        wa: normalizeWaInput(p.wa),
        masuk: today,
        jatuhTempoHari: 5,
        deposit: 0,
        orang: 1,
        aktif: true,
        keluarPada: null,
        ktp: "",
        kredit: 0,
        catatanKeluar: "",
      };
      tenants.push(tenant);
      // QA-46: penghuni awal onboarding prorata sebanding hari
      // tinggal, jatuh tempo = tanggal masuk, tidak langsung telat.
      const proAwal = prorataSewa(harga, today, period, "masuk");
      let kode: number;
      try {
        kode = pilihKodeUnik(usedCodes);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Kode unik tagihan gagal dibuat.");
        return;
      }
      usedCodes.add(kode);
      bills.push({
        id: uid("tagihan"),
        roomId: room.id,
        tenantId: tenant.id,
        period,
        komponen: { sewa: proAwal.jumlah, listrik: 0, air: 0, lain: 0, kredit: 0 },
        lainLabel: proAwal.hariTinggal < proAwal.hariBulan ? `Prorata ${proAwal.hariTinggal}/${proAwal.hariBulan} hari` : "",
        kodeUnik: kode,
        total: proAwal.jumlah + kode,
        status: "belum",
        jatuhTempo: proAwal.hariTinggal < proAwal.hariBulan ? today : `${period}-05`,
        waSentAt: null,
      });
    }
    const next: KosState = {
      version: 2,
      today,
      period,
      contoh: false,
      kos: {
        unitId: newUnitId(),
        nama: namaKos.trim(),
        alamat: alamat.trim(),
        provinsi: "",
        kabkota: "",
        kecamatan: "",
        desa: "",
        provinsiId: "",
        kabkotaId: "",
        kecamatanId: "",
        desaId: "",
        pemilik: pemilik.replace(/\s*\[CONTOH\]\s*$/, "").trim(),
        penjaga: penjaga.trim(),
        waPemilik: normalizeWaInput(waPemilik),
        waPenjaga: normalizeWaInput(waPenjaga),
        bank: bank.trim(),
        rekening: rekening.trim(),
        atasNama: atasNama.trim(),
        qrisNote: qrisNote.trim(),
        qrisImageKey: null,
        tarifListrik,
        tarifAir,
        waMode: "semi",
      },
      rooms,
      tenants,
      bills,
      payments: [],
      tickets: [],
      meters: [],
      expenses: [],
      history: [],
      activity: [
        {
          id: uid("akt"), tanggal: today,
          teks: `${namaKos.trim()} dibuat: ${rooms.length} kamar, ${tenants.length} penghuni, ${bills.length} tagihan terbit.`,
          oleh: `${pemilik.replace(/\s*\[CONTOH\]\s*$/, "").trim()} (pemilik)`,
        },
      ],
    };
    nextCacheRef.current = { kunci: kunciIsian, next };
    setBusy(true);
    setError("");
    const hasil = await onCreate(next);
    setBusy(false);
    // Gagal tahap server: pesan spesifik bertahap dari createKos,
    // wizard + isian tetap utuh, tombol Sinkronkan sekarang tampil.
    if (!hasil.ok) setError(hasil.pesan);
  };

  const validateStep = (): boolean => {
    if (step === 1) {
      if (!namaKos.trim()) { setError("Nama kos wajib diisi."); return false; }
      if (!pemilik.replace(/\s*\[CONTOH\]\s*$/, "").trim()) {
        setError(pemilikAkun && !pemilikAkun.contoh
          ? "Nama pemilik diambil dari Akun Kasol, tapi nama profil akunmu masih kosong. Lengkapi nama profil Akun Kasol dulu, lalu buka lagi formulir ini."
          : "Nama pemilik wajib diisi.");
        return false;
      }
      const wa = normalizeWaInput(waPemilik);
      if (wa && !/^62\d{8,13}$/.test(wa)) { setError("Nomor WhatsApp pemilik belum benar. Tulis format 0812…."); return false; }
      const waPj = normalizeWaInput(waPenjaga);
      if (waPj && !/^62\d{8,13}$/.test(waPj)) { setError("Nomor WhatsApp penjaga belum benar. Tulis format 0812…, atau kosongkan."); return false; }
    }
    if (step === 2) {
      if (jumlahKamar < 1 || jumlahKamar > 200) { setError("Jumlah kamar harus 1–200."); return false; }
      if (harga <= 0) { setError("Harga sewa harus lebih dari Rp0."); return false; }
    }
    if (step === 3) {
      if ((bank.trim() && !rekening.trim()) || (!bank.trim() && rekening.trim())) {
        setError("Bank dan nomor rekening harus diisi berpasangan, atau dikosongkan dua-duanya.");
        return false;
      }
      if (tarifListrik < 0 || tarifAir < 0) { setError("Tarif meteran tidak boleh minus."); return false; }
    }
    if (step === 4) {
      for (const p of penghuni.filter((x) => x.nama.trim())) {
        const wa = normalizeWaInput(p.wa);
        if (wa && !/^62\d{8,13}$/.test(wa)) {
          setError(`Nomor WhatsApp ${p.nama.trim()} belum benar. Tulis format 0812….`);
          return false;
        }
      }
      const kamarDipakai = penghuni.filter((x) => x.nama.trim()).map((x) => x.kamar);
      if (new Set(kamarDipakai).size !== kamarDipakai.length) {
        setError("Ada dua penghuni di kamar yang sama. Satu kamar untuk satu penanggung jawab bayar.");
        return false;
      }
    }
    setError("");
    return true;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)]" role="dialog" aria-modal="true" aria-label="Buat kos baru">
      <div className="mx-auto w-full max-w-[640px] px-4 pb-safe-offset-10 pt-safe">
        <div className="flex items-center gap-3 py-4">
          <button type="button" onClick={onClose} aria-label="Batal buat kos" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] shadow-sm">
            <X size={20} />
          </button>
          <div>
            <p className="text-lg font-extrabold">Buat kos baru</p>
            <p className="text-xs text-[var(--dim)]">Langkah {step} dari {totalSteps} · onboarding gratis untuk pemilik pertama</p>
          </div>
        </div>
        <div className="mb-5 flex gap-2" aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className={`h-2 flex-1 rounded-full ${n <= step ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`} />
          ))}
        </div>

        {replacing ? (
          <p className="mb-4 flex items-start gap-2 rounded-2xl bg-[var(--yellow-soft)] p-4 text-sm">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            Kos baru ini menggantikan data {replacing}. Backup dulu dari Pengaturan kalau data sekarang masih mau disimpan.
          </p>
        ) : null}

        {step === 1 ? (
          <div className="space-y-3 rounded-[24px] bg-[var(--surface)] p-4 shadow-sm">
            <p className="font-extrabold">Kosmu namanya apa?</p>
            <Field label="Nama kos">
              <input {...FIELDS.upsertTenant.tenant.nama} aria-label="Nama kos baru" className={inputCls} value={namaKos} onChange={(e) => setNamaKos(e.target.value)} placeholder="Mis. Kos Anggrek" />
            </Field>
            <Field label="Alamat">
              <input aria-label="Alamat kos" className={inputCls} value={alamat} onChange={(e) => setAlamat(e.target.value)} placeholder="Mis. Jl. Anggrek No. 8" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nama pemilik">
                <span className="relative block">
                  <input aria-label={pemilikTerkunci ? "Nama pemilik (dari Akun Kasol, tidak bisa diedit)" : "Nama pemilik"} className={`${inputCls} min-w-0 ${pemilikTerkunci ? "font-semibold" : ""}`} style={pemilikTerkunci ? { background: "var(--surface-2)", paddingLeft: 12, paddingRight: 32, fontSize: 13.5 } : undefined} value={pemilik} readOnly={pemilikTerkunci} onChange={(e) => setPemilik(e.target.value)} placeholder={pemilikTerkunci ? "Otomatis dari Akun Kasol" : "Namamu"} />
                  {pemilikTerkunci ? <Lock size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--faint)]" /> : null}
                </span>
              </Field>
              <Field label="WhatsApp pemilik">
                <span className="relative block">
                  <input aria-label={pemilikTerkunci ? "WhatsApp pemilik (dari Akun Kasol, tidak bisa diedit)" : "WhatsApp pemilik"} className={`${inputCls} min-w-0 ${pemilikTerkunci ? "font-semibold" : ""}`} style={pemilikTerkunci ? { background: "var(--surface-2)", paddingLeft: 10, paddingRight: 30, fontSize: 12.5, letterSpacing: -0.2 } : undefined} inputMode="tel" value={waPemilik} readOnly={pemilikTerkunci} onChange={(e) => setWaPemilik(e.target.value)} placeholder={pemilikTerkunci ? "Otomatis dari Akun Kasol" : "081234567890"} />
                  {pemilikTerkunci ? <Lock size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--faint)]" /> : null}
                </span>
              </Field>
            </div>
            {pemilikAkun ? (
              <p className="-mt-1 text-xs text-[var(--dim)]">
                {pemilikAkun.contoh
                  ? "Pemilik contoh [CONTOH], baca saja."
                  : pemilikAkun.nama.trim()
                    ? "Nama dan WhatsApp pemilik otomatis dari Akun Kasol, baca saja."
                    : "Nama profil Akun Kasol-mu masih kosong — lengkapi nama profil akun dulu, lalu buka lagi formulir ini."}
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nama penjaga">
                <input aria-label="Nama penjaga" className={`${inputCls} min-w-0`} value={penjaga} onChange={(e) => setPenjaga(e.target.value)} placeholder="Opsional" />
              </Field>
              <Field label="WhatsApp penjaga">
                <input aria-label="WhatsApp penjaga" className={`${inputCls} min-w-0`} inputMode="tel" value={waPenjaga} onChange={(e) => setWaPenjaga(e.target.value)} placeholder="Opsional" />
              </Field>
            </div>
            <p className="-mt-1 text-xs text-[var(--dim)]">WhatsApp pemilik untuk menerima kabar dari penghuni. Penjaga boleh dikosongkan dulu.</p>
            {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
            <PrimaryBtn onClick={() => { if (validateStep()) setStep(2); }}>Lanjut: kamar</PrimaryBtn>
          </div>
        ) : step === 2 ? (
          <div className="space-y-3 rounded-[24px] bg-[var(--surface)] p-4 shadow-sm">
            <p className="font-extrabold">Ada berapa kamar?</p>
            <p className="text-sm text-[var(--dim)]">Kamar dibuat bernomor 01, 02, dan seterusnya dengan harga yang sama dulu. Nama dan harga tiap kamar bisa diubah nanti.</p>
            <Field label="Jumlah kamar">
              <input aria-label="Jumlah kamar" className={inputCls} inputMode="numeric" value={jumlahKamar} onChange={(e) => setJumlahKamar(Math.min(200, Math.max(0, parseNum(e.target.value))))} />
            </Field>
            <Field label="Harga sewa per bulan (Rp)">
              <input aria-label="Harga sewa seragam" className={inputCls} inputMode="numeric" value={rpPlain(harga)} onChange={(e) => setHarga(parseNum(e.target.value))} />
            </Field>
            {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
            <PrimaryBtn onClick={() => { if (validateStep()) setStep(3); }}>Lanjut: pembayaran</PrimaryBtn>
            <GhostBtn onClick={() => setStep(1)}>Kembali</GhostBtn>
          </div>
        ) : step === 3 ? (
          <div className="space-y-3 rounded-[24px] bg-[var(--surface)] p-4 shadow-sm">
            <p className="font-extrabold">Penghuni bayar ke mana?</p>
            <p className="text-sm text-[var(--dim)]">Tujuan ini tampil di tagihan penghuni. Boleh dikosongkan dan dilengkapi nanti di Pengaturan.</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Bank">
                <input aria-label="Bank tujuan transfer" className={inputCls} value={bank} onChange={(e) => setBank(e.target.value)} placeholder="Mis. BCA" />
              </Field>
              <Field label="Nomor rekening">
                <input aria-label="Nomor rekening" className={inputCls} inputMode="numeric" value={rekening} onChange={(e) => setRekening(e.target.value)} placeholder="1234567890" />
              </Field>
            </div>
            <Field label="Atas nama rekening">
              <input aria-label="Atas nama rekening" className={inputCls} value={atasNama} onChange={(e) => setAtasNama(e.target.value)} placeholder="Nama pemilik rekening" />
            </Field>
            <Field label="QRIS">
              <input aria-label="QRIS" className={inputCls} value={qrisNote} onChange={(e) => setQrisNote(e.target.value)} placeholder="Mis. QRIS atas nama Kos Anggrek" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tarif listrik/kWh (Rp)">
                <input aria-label="Tarif listrik per kWh" className={inputCls} inputMode="numeric" value={rpPlain(tarifListrik)} onChange={(e) => setTarifListrik(parseNum(e.target.value))} />
              </Field>
              <Field label="Tarif air/m³ (Rp)">
                <input aria-label="Tarif air per meter kubik" className={inputCls} inputMode="numeric" value={rpPlain(tarifAir)} onChange={(e) => setTarifAir(parseNum(e.target.value))} />
              </Field>
            </div>
            <p className="text-xs text-[var(--dim)]">Isi 0 kalau listrik atau air sudah termasuk harga sewa.</p>
            {error ? <p role="alert" className="text-sm font-semibold text-[var(--red)]">{error}</p> : null}
            <PrimaryBtn onClick={() => { if (validateStep()) setStep(4); }}>Lanjut: penghuni</PrimaryBtn>
            <GhostBtn onClick={() => setStep(2)}>Kembali</GhostBtn>
          </div>
        ) : (
          <div className="space-y-3 rounded-[24px] bg-[var(--surface)] p-4 shadow-sm">
            <p className="font-extrabold">Siapa saja penghuninya?</p>
            <p className="text-sm text-[var(--dim)]">
              Boleh diisi sebagian dulu, sisanya menyusul dari papan kamar. Penghuni yang kamu isi langsung dapat tagihan bulan ini prorata sebanding hari tinggal — masuk tengah bulan hanya membayar sisa hari bulan ini, jatuh tempo hari ini, tidak langsung telat.
            </p>
            {penghuni.map((p, i) => (
              <div key={i} className="space-y-2 rounded-2xl bg-[var(--surface-2)] p-3">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Field label={`Penghuni ${i + 1}`}>
                      <input
                        aria-label={`Nama penghuni ${i + 1}`}
                        className={inputCls}
                        value={p.nama}
                        placeholder="Nama penghuni"
                        onChange={(e) => setPenghuni(penghuni.map((x, j) => (j === i ? { ...x, nama: e.target.value } : x)))}
                      />
                    </Field>
                  </div>
                  <div className="w-24">
                    <Field label="Kamar">
                      <input
                        aria-label={`Nomor kamar penghuni ${i + 1}`}
                        className={inputCls}
                        inputMode="numeric"
                        value={p.kamar}
                        onChange={(e) => setPenghuni(penghuni.map((x, j) => (j === i ? { ...x, kamar: Math.min(jumlahKamar, Math.max(1, parseNum(e.target.value))) } : x)))}
                      />
                    </Field>
                  </div>
                  <button
                    type="button"
                    aria-label={`Hapus baris penghuni ${i + 1}`}
                    onClick={() => setPenghuni(penghuni.filter((_, j) => j !== i))}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--red)]"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <Field label="WhatsApp penghuni">
                  <input
                    aria-label={`WhatsApp penghuni ${i + 1}`}
                    className={inputCls}
                    inputMode="tel"
                    value={p.wa}
                    placeholder="081234567890"
                    onChange={(e) => setPenghuni(penghuni.map((x, j) => (j === i ? { ...x, wa: e.target.value } : x)))}
                  />
                </Field>
              </div>
            ))}
            <GhostBtn onClick={() => setPenghuni([...penghuni, { nama: "", wa: "", kamar: Math.min(jumlahKamar, penghuni.length + 1) }])}>
              <Plus size={18} /> Tambah penghuni
            </GhostBtn>
            <div className="rounded-2xl bg-[var(--surface-2)] px-4 py-2">
              <InfoRow label="Nama kos" value={namaKos.trim() || "-"} />
              <InfoRow label="Kamar" value={`${jumlahKamar} kamar × ${rp(harga)}`} />
              <InfoRow label="Penghuni terdaftar" value={`${penghuni.filter((p) => p.nama.trim()).length} orang`} />
              <InfoRow label="Tagihan pertama" value={penghuni.some((p) => p.nama.trim()) ? (() => { const pro = prorataSewa(harga, localToday(), localToday().slice(0, 7), "masuk"); return pro.hariTinggal < pro.hariBulan ? `Prorata ${pro.hariTinggal}/${pro.hariBulan} hari = ${rp(pro.jumlah)} + kode unik, jatuh tempo hari ini` : `Sebulan penuh ${rp(harga)} + kode unik`; })() : "Belum, isi penghuni dulu"} />
            </div>
            {error ? (
              <div className="warnbox" role="alert">
                <AlertTriangle size={19} />
                <span>{error}</span>
              </div>
            ) : null}
            <PrimaryBtn onClick={() => { if (validateStep()) void finish(); }} disabled={busy}>
              {busy ? "Menyinkronkan & memeriksa server…" : error ? "Sinkronkan sekarang" : "Buat kos saya"}
            </PrimaryBtn>
            <GhostBtn onClick={() => setStep(3)}>Kembali</GhostBtn>
          </div>
        )}
      </div>
    </div>
  );
}
