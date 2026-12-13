import { Fragment, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import { BlueprintCms } from "./KopiCms";
import {
CustomDatePicker,
CustomFileInput,
CustomNumberInput,
CustomPasswordInput,
CustomSearchBox,
CustomSelect,
CustomTextArea,
CustomTextInput,
} from "./controls";
import { pushToast } from "./toast";
import { SheetFooter, SheetFooterSlotContext } from "./sheet-footer";
import { LegalEditor } from "./legal";
import {
  activeCatalogDuplicateCount,
  BLUEPRINT_SYNC_ISSUE_LABEL,
  blueprintCategory,
  blueprintEstimate,
  EMPTY_BLUEPRINT_ESTIMATE,
  type BlueprintEstimate,
  blueprintChapterCount,
  blueprintImageUrl,
  blueprintMaterialAccess,
  blueprintMaterialAccessLabel,
  blueprintPackageIsFree,
  blueprintPackagePrice,
  blueprintPublicKey,
  normalizeDeletedBlueprintPackages,
  type DeletedBlueprintPackage,
  withoutDeletedBlueprintPackages,
  blueprintSyncIssues,
  publicChapterCount,
  revisionBaseSlug,
  type BlueprintSyncIssue,
} from "./blueprint-sync";

type Bootstrap = ApiResponse<typeof api, "controlBootstrap">;
type Row = Record<string, unknown>;
type View =
  | "analitik" | "katalog" | "klien" | "laporan" | "agent" | "pegawai"
  | "kontak" | "konten" | "growup" | "pengaturan" | "sinkronisasi" | "bantuan";

/* ---------- helper data ---------- */
const s = (v: unknown): string =>
  v === null || v === undefined ? "" : typeof v === "string" ? v : String(v);
const n = (v: unknown): number => {
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? x : 0;
};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
/**
 * Pesan error untuk pengguna: kalimat dari server diteruskan apa adanya;
 * pesan generik lapisan bawah (berbahasa Inggris / teknis) diganti kalimat
 * jelas berisi akibat + langkah berikutnya.
 */
const userErrorMessage = (e: unknown, fallback: string): string => {
  const message = e instanceof Error ? e.message.trim() : "";
  if (
    !message ||
    message.length > 400 ||
    message.includes("\n") ||
    /^(something went wrong|the app is busy|the app could not confirm|your session has been refreshed|this isn't available)/i.test(message) ||
    /^[A-Za-z]*(?:Error|Exception)\b/.test(message)
  ) {
    return fallback;
  }
  return message;
};
const rows = (d: Bootstrap | undefined, table: string): Row[] => d?.data[table] ?? [];
const rp = (v: unknown): string =>
  "Rp" + Math.round(n(v)).toLocaleString("id-ID");
const num = (v: number): string => v.toLocaleString("id-ID");
function fmtDate(v: unknown): string {
  const t = s(v);
  if (!t) return "—";
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return t;
  return d.toLocaleDateString("id-ID", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta",
  });
}
function fmtDateTime(v: unknown): string {
  const t = s(v);
  if (!t) return "—";
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return t;
  return (
    d.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }) +
    " · " +
    d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }) +
    " WIB"
  );
}
/* Jejak tanggal verifikasi: menentukan bulan tier item referral.
   Kosong = belum terverifikasi, tampil jujur, tidak dikarang. */
const verifiedText = (v: unknown): string =>
  s(v) ? fmtDateTime(v) : "Belum terverifikasi";
const verifiedSuffix = (v: unknown): string =>
  s(v) ? ` · terverifikasi ${fmtDateTime(v)}` : " · belum terverifikasi";
const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
const titleCase = (v: string): string =>
  v.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const displayName = (v: unknown): string => {
  const key = s(v).toLowerCase();
  if (key === "qris") return "QRIS";
  if (key === "kopi-gerobak") return "Kopi Gerobakan";
  return titleCase(s(v));
};

const STATUS_LABELS: Record<string, string> = {
  live: "Tayang",
  ready: "Siap",
  development: "Pengembangan",
  draft: "Draf",
  done: "Selesai",
  error: "Gagal",
  pending: "Menunggu",
  active: "Aktif",
  approved: "Disetujui",
  revoked: "Dicabut",
  belum: "Belum dihubungi",
  menunggu_pembayaran: "Menunggu pembayaran",
  menunggu_verifikasi: "Menunggu verifikasi",
  dibuka: "Dibuka",
  ditutup: "Ditutup",
  draf: "Draf",
  screening: "Seleksi awal",
  wawancara: "Wawancara",
  diterima: "Diterima",
  cuti: "Cuti",
  nonaktif: "Nonaktif",
  dibaca: "Dibaca",
  ditindaklanjuti: "Ditindaklanjuti",
  selesai: "Selesai",
  optout: "Jangan kontak",
  dibalas: "Dibalas",
  berminat: "Berminat",
  arsip: "Arsip",
  suspend: "Suspend",
  bales: "Membalas",
  minat: "Tertarik",
  beli: "Beli lisensi",
  mati: "Nomor mati",
  dihubungi: "Dihubungi",
  tertarik: "Tertarik",
};

const statusLabel = (status: unknown): string => {
  const value = s(status);
  return value ? (STATUS_LABELS[value.toLowerCase()] ?? titleCase(value)) : "—";
};

function statusChip(status: string): ReactNode {
  const k = status.toLowerCase();
  const tone =
    ["live", "aktif", "active", "terverifikasi", "approved", "dipakai", "done", "tampil", "ready", "terkirim"].includes(k)
      ? "green"
      : ["menunggu_pembayaran", "menunggu_verifikasi", "pending", "draft", "baru", "development", "belum"].includes(k)
        ? "amber"
        : ["error", "batal", "ditolak", "revoked"].includes(k)
          ? "red"
          : "grey";
  return <span className={`chip ${tone}`}>{status ? statusLabel(status) : "Tanpa status"}</span>;
}

/** Bukti pembayaran sudah masuk atau belum (semua status), untuk
    pesanan Ide Bisnis maupun pembayaran aplikasi klien. Path gambar
    privatnya tidak pernah ke klien; cukup penanda has_proof. */
const orderHasProof = (o: Row): boolean =>
  o.has_proof === true || Boolean(s(o.proof_uploaded_at));
const clientHasProof = (x: Row): boolean => x.has_proof === true;

const proofChip = (hasProof: boolean): ReactNode => (
  <span className={`chip ${hasProof ? "green" : "amber"}`}>
    {hasProof ? "Bukti pembayaran masuk" : "Bukti pembayaran belum ada"}
  </span>
);
const orderProofChip = (o: Row): ReactNode => proofChip(orderHasProof(o));

/* ---------- ikon garis sederhana ---------- */
const PATHS: Record<string, ReactNode> = {
  analitik: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  katalog: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  klien: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M17.8 15.3c2 .6 3.3 2.1 3.8 4.7" /></>,
  laporan: <><path d="M6 2.5h8L19 7v14.5H6z" /><path d="M14 2.5V7h5M9.5 16v-3M13 16V9.5M16.5 16v-5" /></>,
  growup: <><path d="M5 15c-1.5 1.2-2 5-2 5s3.8-.5 5-2M14 4c3-2 7-2 7-2s0 4-2 7l-8 8H7v-4Z" /><circle cx="15" cy="9" r="2" /></>,
  agent: <><rect x="4" y="8" width="16" height="11" rx="3" /><path d="M12 8V4M8.5 4h7" /><circle cx="9" cy="13.5" r="1" fill="currentColor" /><circle cx="15" cy="13.5" r="1" fill="currentColor" /></>,
  pegawai: <><rect x="3" y="7.5" width="18" height="12" rx="2.5" /><path d="M9 7.5V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v1.5M3 13h18" /></>,
  kontak: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3.5 7 8.5 6 8.5-6" /></>,
  konten: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9Z" /></>,
  pengaturan: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></>,
  sinkron: <><path d="M20 12a8 8 0 1 1-2.3-5.6M20 3.5V8h-4.5" /></>,
  bantuan: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.4V14" /><circle cx="12" cy="17.2" r="1" fill="currentColor" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20.5 20.5-4.6-4.6" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" /></>,
  bell: <><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15Z" /><path d="M10 21a2.2 2.2 0 0 0 4 0" /></>,
  chev: <path d="m9 5 7 7-7 7" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r="1" fill="currentColor" /></>,
  check: <><circle cx="12" cy="12" r="9" /><path d="m8.2 12.4 2.6 2.6 5-5.4" /></>,
  send: <><path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8Z" /></>,
  trophy: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0Z" /><path d="M7 5H4a3 3 0 0 0 3.2 4M17 5h3a3 3 0 0 1-3.2 4" /></>,
  box: <><path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9Z" /><path d="m3.5 7.5 8.5 4.5 8.5-4.5M12 12v9" /></>,
  key: <><circle cx="8" cy="15" r="4.5" /><path d="m11.2 11.8 8.3-8.3M16.5 6.5l3 3M13.8 9.2l2.4 2.4" /></>,
  wallet: <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18" /><circle cx="16.8" cy="15" r="1.1" fill="currentColor" /></>,
  receipt: <><path d="M6 3h12v18l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21Z" /><path d="M9 8h6M9 12h6" /></>,
  wa: <path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5Z" />,
  dots: <><circle cx="5" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="19" cy="12" r="1.6" fill="currentColor" /></>,
  x: <path d="M5 5l14 14M19 5L5 19" />,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" /><circle cx="12" cy="15.5" r="1.4" fill="currentColor" /></>,
  logout: <><path d="M14 4h-7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7" /><path d="m10 8.5 3.5 3.5L10 15.5M13.5 12H21" /></>,
  pencil: <><path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4Z" /><path d="m14.5 6.5 3 3" /></>,
  trash: <><path d="M4 6.5h16M9.5 6V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 6.5l1 13a1.5 1.5 0 0 0 1.5 1.4h6A1.5 1.5 0 0 0 16.5 19.5l1-13" /><path d="M10 10.5v6M14 10.5v6" /></>,
  archive: <><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11A1.5 1.5 0 0 0 19 18.5V9M10 13.5h4" /></>,
  restore: <><path d="M4.5 9a8 8 0 1 1-1 6" /><path d="M4 4v5h5" /></>,
  expand: <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  external: <><path d="M13 4h7v7M20 4l-9 9" /><path d="M19 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 19V6.5A1.5 1.5 0 0 1 5.5 5H11" /></>,
};
function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name] ?? PATHS.info}
    </svg>
  );
}

const MENUS: { id: View; title: string; desc: string; group: "Utama" | "Pengelolaan" }[] = [
  { id: "analitik", title: "Analitik", desc: "Pantau pertumbuhan dan antrean tindakan KasirSolo.", group: "Utama" },
  { id: "katalog", title: "Katalog", desc: "Kelola software, hardware, jasa layanan, lisensi, dan konten blueprint.", group: "Utama" },
  { id: "klien", title: "Klien & Mitra", desc: "Kelola klien, mitra, outreach, referral, dan verifikasi pesanan.", group: "Utama" },
  { id: "laporan", title: "Laporan", desc: "Pantau pendapatan, pembayaran, pencairan, dan dompet mitra.", group: "Utama" },
  { id: "agent", title: "Agent AI", desc: "Tinjau draft, tugas, dan bank materi Agent AI sebelum digunakan.", group: "Pengelolaan" },
  { id: "pegawai", title: "Pegawai", desc: "Kelola tim internal, lowongan, kandidat, dan akses Control.", group: "Pengelolaan" },
  { id: "kontak", title: "Kontak", desc: "Tinjau pesan masuk dan riwayat komunikasi WhatsApp.", group: "Pengelolaan" },
  { id: "konten", title: "Konten Web", desc: "Kelola teks, harga, dan status tampil halaman publik.", group: "Pengelolaan" },
  { id: "growup", title: "Grow Up", desc: "Antrian posting media sosial dan bank materi konten.", group: "Pengelolaan" },
  { id: "pengaturan", title: "Pengaturan", desc: "Atur profil usaha, pembayaran, Otak AI Global, referral, dan keamanan.", group: "Pengelolaan" },
  { id: "sinkronisasi", title: "Status Data", desc: "Periksa data terbaru dan muat ulang bila ada yang belum tampil.", group: "Pengelolaan" },
  { id: "bantuan", title: "Bantuan", desc: "Panduan singkat untuk bekerja di setiap menu Control.", group: "Pengelolaan" },
];

type SheetRender = {
  title: string; sub?: string; avatarText?: string; avatarTone?: string; body: ReactNode;
  /** Tombol aksi modal: tinggal di footer (dasar sheet), bukan di konten. */
  footer?: ReactNode;
  /** Aksi ringkas di header modal, di kiri tombol tutup
      (mis. tombol Sinkronkan detail blueprint). */
  headerActions?: ReactNode;
};

/* Aturan tetap modal Kasol Control:
   - Ukuran tetap, header sticky, hanya body yang scroll.
   - Footer adalah tempat tombol aksi (Ubah, Hapus, Batal, Simpan, dan
     sebagainya). Tidak ada badge dan tidak ada tombol Tutup di footer;
     menutup modal lewat tombol X di header, klik latar, atau Esc.
   - Modal bertumpuk: membuka modal baru menumpuk di atas modal
     sebelumnya, dan menutup modal kembali ke modal/objek sebelumnya. */
type Sheet = {
  title: string; sub?: string; icon: string; tone: string;
  wide?: boolean; xl?: boolean; body: ReactNode;
  className?: string;
  /** Tombol aksi statis di footer modal. */
  footer?: ReactNode;
  /** Isi modal memportalkan tombol aksinya sendiri ke footer
      (form CRUD, form kontak, detail kontak, editor CMS). */
  footerSlot?: boolean;
  /** Isi modal dihitung ulang dari data terbaru setiap render
      (detail kontak, detail produk, panel status data). */
  render?: (ctx: Ctx) => SheetRender;
  /** Bangun ulang modal ini dari data terbaru saat pengguna kembali
      kepadanya sesudah modal di atasnya ditutup (mis. sesudah Ubah
      disimpan), supaya detail tidak menampilkan data lama. */
  reopen?: (ctx: Ctx) => void;
};

/** Baris terbaru dari data bootstrap untuk modal yang dibuka kembali. */
const freshRow = (ctx: Ctx, table: string, row: Row): Row =>
  rows(ctx.data, table).find((x) => s(x.id) === s(row.id)) ?? row;

/* ---------- CRUD modul operasional ---------- */
type CrudEntity =
  | "product" | "hardware" | "service" | "license" | "promo"
  | "contact" | "outreach" | "order" | "code" | "payout"
  | "agentDraft" | "agentTask" | "material"
  | "employee" | "jobOpening" | "candidate" | "inboxMessage"
  | "contentSection" | "setting" | "socialPost";

type CrudField = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "select" | "checkbox" | "checkboxes" | "date" | "password" | "image";
  format?: "lines" | "comma" | "json" | "tutorials";
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
  wide?: boolean;
  rows?: number;
  disabledOnEdit?: boolean;
  /* Tombol aksi di bawah field (mis. Ambil model / Test model AI);
     run menerima nilai form + setter, toast diurus run sendiri. */
  actions?: {
    label: string;
    busyLabel: string;
    run: (
      values: Record<string, unknown>,
      setValue: (key: string, value: unknown) => void,
    ) => Promise<void>;
  }[];
};

type CrudConfig = {
  entity: CrudEntity;
  title: string;
  icon: string;
  tone: string;
  idField: string;
  fields: CrudField[];
  /** Pengelompokan field form per bagian (konsep modal detail klien:
      kartu bagian berjudul). Field yang tidak disebut tampil di akhir. */
  sections?: { title: string; keys: string[] }[];
  defaults?: Row;
  externalId?: (values: Record<string, unknown>, row: Row | null) => string;
  initialValues?: (row: Row | null) => Record<string, unknown>;
  buildData?: (values: Record<string, unknown>, row: Row | null) => Row;
  deleteLabel?: string;
  forceEditTitle?: boolean;
  /** Simpan langsung ke Supabase; mengembalikan pesan sukses hasil baca kembali. */
  remoteSave?: (values: Record<string, unknown>, row: Row | null) => Promise<string>;
  /** Hapus langsung dari Supabase; mengembalikan pesan sukses. */
  remoteDelete?: (row: Row) => Promise<string>;
};

const crudOrigin = (row: Row | null | undefined): "local" | "external" =>
  row?._crud_origin === "local" ? "local" : "external";

const newCrudId = (entity: CrudEntity): string =>
  `${entity}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function fieldInitialValue(field: CrudField, row: Row | null, defaults?: Row): unknown {
  const raw = row?.[field.key] ?? defaults?.[field.key];
  if (field.type === "checkbox") return raw === true;
  if (field.type === "checkboxes") return arr(raw).map(s);
  if (field.format === "tutorials")
    return arr(raw).map((x) => {
      if (typeof x === "string") return x;
      const r = (x ?? {}) as Row;
      return [s(r.judul), s(r.url), s(r.durasi), s(r.deskripsi)]
        .join(" | ").replace(/(\s\|\s)+$/, "");
    }).join("\n");
  if (field.format === "lines") return arr(raw).map(s).join("\n");
  if (field.format === "comma") return arr(raw).map(s).join(", ");
  if (field.format === "json") return raw === undefined ? "" : JSON.stringify(raw, null, 2);
  if (field.type === "date" && raw) return s(raw).slice(0, 10);
  return raw === null || raw === undefined ? "" : s(raw);
}

const COMPANY_NAME = "PT Mesin Kasir Solo";
const COMPANY_LOGO_FALLBACK = "assets/logo.png";

const isValidLogoValue = (value: string): boolean =>
  !value ||
  /^https?:\/\/\S+$/i.test(value) ||
  /^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=]+$/i.test(value);

async function readLogoFile(file: File): Promise<string> {
  if (!/^image\/(?:png|jpe?g|webp)$/i.test(file.type)) {
    throw new Error("Logo harus berupa gambar PNG, JPG, atau WebP.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Logo terlalu besar. Pilih gambar maksimal 5 MB.");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Gambar logo belum bisa dibaca."));
      img.src = objectUrl;
    });
    for (const maxSize of [512, 384, 256]) {
      const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Gambar logo belum bisa disiapkan.");
      context.drawImage(image, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/webp", 0.9);
      if (dataUrl.length <= 600_000 || maxSize === 256) return dataUrl;
    }
    throw new Error("Gambar logo belum bisa disiapkan.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function CrudImageField({
  field,
  value,
  disabled,
  onChange,
}: {
  field: CrudField;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const isUpload = value.startsWith("data:image/");
  return (
    <div className="crud-image-field">
      <div className="crud-image-preview">
        <img src={value || COMPANY_LOGO_FALLBACK} alt={`Logo ${COMPANY_NAME}`} />
        <span>{value ? (isUpload ? "Logo unggahan" : "Logo dari tautan") : "Logo bawaan"}</span>
      </div>
      <div className="crud-image-controls">
        <CustomFileInput
          ariaLabel={field.label}
          accept="image/png,image/jpeg,image/webp"
          file={file}
          disabled={disabled || busy}
          buttonLabel={busy ? "Menyiapkan…" : "Unggah logo"}
          onChange={(nextFile) => {
            setFile(nextFile);
            if (!nextFile) return;
            setBusy(true);
            void readLogoFile(nextFile)
              .then((dataUrl) => {
                onChange(dataUrl);
                pushToast("success", "Logo siap disimpan.");
              })
              .catch((error: unknown) => {
                setFile(null);
                pushToast("error", error instanceof Error ? error.message : "Logo belum bisa dibaca.");
              })
              .finally(() => setBusy(false));
          }}
        />
        <CustomTextInput
          id={`crud-setting-${field.key}`}
          className="form-input"
          aria-label={`Tautan ${field.label.toLowerCase()}`}
          value={isUpload ? "" : value}
          placeholder={isUpload ? "Logo unggahan tersimpan" : "Atau tempel tautan gambar logo"}
          disabled={disabled || busy}
          onChange={(e) => {
            setFile(null);
            onChange(e.target.value);
          }}
        />
        {value && (
          <button
            type="button"
            className="mini-btn"
            disabled={disabled || busy}
            onClick={() => {
              setFile(null);
              onChange("");
            }}
          >
            Pakai logo bawaan
          </button>
        )}
      </div>
    </div>
  );
}

function CrudForm({
  config,
  row,
  onDone,
  onCancel,
}: {
  config: CrudConfig;
  row: Row | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  // Tombol aksi tinggal di footer modal (portal), jadi tombol Simpan
  // dihubungkan ke form ini lewat atribut form.
  const formId = useId();
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    if (config.initialValues) return config.initialValues(row);
    const initial: Record<string, unknown> = {};
    for (const field of config.fields) {
      initial[field.key] = fieldInitialValue(field, row, config.defaults);
    }
    return initial;
  });
  const [success, setSuccess] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isEdit = row !== null || config.forceEditTitle === true;
  const canDelete = row !== null;

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });

  const save = useMutation({
    mutationFn: async (): Promise<string> => {
      for (const field of config.fields) {
        if (field.type === "image" && !isValidLogoValue(s(values[field.key]).trim())) {
          throw new Error(`${field.label} harus berupa unggahan PNG, JPG, WebP, atau tautan gambar yang valid.`);
        }
      }
      if (config.remoteSave) {
        for (const field of config.fields) {
          const value = values[field.key];
          if (field.required && (value === "" || value === undefined || value === null ||
            (Array.isArray(value) && value.length === 0))) {
            throw new Error(`${field.label} wajib diisi.`);
          }
        }
        return config.remoteSave(values, row);
      }
      const data: Row = { ...(row ?? {}), ...(config.defaults ?? {}) };
      delete data._crud_origin;
      delete data._crud_updated_at;
      if (config.buildData) {
        for (const field of config.fields) {
          const value = values[field.key];
          if (field.required && (value === "" || value === undefined || value === null ||
            (Array.isArray(value) && value.length === 0))) {
            throw new Error(`${field.label} wajib diisi.`);
          }
        }
        Object.assign(data, config.buildData(values, row));
      } else {
        for (const field of config.fields) {
          const value = values[field.key];
          if (field.required && (value === "" || value === undefined || value === null ||
            (Array.isArray(value) && value.length === 0))) {
            throw new Error(`${field.label} wajib diisi.`);
          }
          if (field.type === "checkbox" || field.type === "checkboxes") {
            data[field.key] = value;
          } else if (field.format === "tutorials") {
            data[field.key] = s(value).split("\n").map((line) => line.trim()).filter(Boolean)
              .map((line) => {
                if (!line.includes("|")) return { judul: "", url: line, durasi: "", deskripsi: "" };
                const part = line.split("|").map((x) => x.trim());
                return { judul: part[0] ?? "", url: part[1] ?? "", durasi: part[2] ?? "", deskripsi: part[3] ?? "" };
              }).filter((x) => x.url);
          } else if (field.format === "lines") {
            data[field.key] = s(value).split("\n").map((x) => x.trim()).filter(Boolean);
          } else if (field.format === "comma") {
            data[field.key] = s(value).split(",").map((x) => x.trim()).filter(Boolean);
          } else if (field.format === "json") {
            const text = s(value).trim();
            if (!text) data[field.key] = null;
            else {
              try {
                data[field.key] = JSON.parse(text) as unknown;
              } catch {
                throw new Error(`${field.label} belum bisa dibaca. Periksa lagi isiannya.`);
              }
            }
          } else if (field.type === "number") {
            data[field.key] = s(value).trim() === "" ? null : Number(value);
            if (data[field.key] !== null && !Number.isFinite(data[field.key] as number)) {
              throw new Error(`${field.label} harus berupa angka.`);
            }
          } else {
            data[field.key] = s(value).trim();
          }
        }
      }
      const externalId = config.externalId
        ? config.externalId(values, row)
        : row
          ? s(row[config.idField])
          : s(data[config.idField]) || newCrudId(config.entity);
      if (!externalId.trim()) throw new Error("Data ini belum lengkap. Periksa isian yang wajib diisi.");
      data[config.idField] = externalId;
      await api.saveCrudRecord({
        entity: config.entity,
        externalId,
        origin: isEdit ? crudOrigin(row) : "local",
        data,
      });
      return "";
    },
    onSuccess: async (message) => {
      await invalidate();
      if (message) {
        setSuccess(message);
        pushToast("success", message);
      } else onDone();
    },
    onError: (e) => {
      // Kegagalan sebagian bisa saja sudah menulis; segarkan daftar agar jujur.
      void invalidate();
      pushToast("error", e instanceof Error ? e.message : "Data belum bisa disimpan.");
    },
  });

  const remove = useMutation({
    mutationFn: async (): Promise<string> => {
      if (!row) return "";
      if (config.remoteDelete) return config.remoteDelete(row);
      const externalId = config.externalId
        ? config.externalId(values, row)
        : s(row[config.idField]);
      await api.deleteCrudRecord({
        entity: config.entity,
        externalId,
        origin: crudOrigin(row),
      });
      return "";
    },
    onSuccess: async (message) => {
      await invalidate();
      if (message) {
        setSuccess(message);
        pushToast("success", message);
      } else onDone();
    },
    onError: (e) => {
      void invalidate();
      pushToast("error", e instanceof Error ? e.message : "Data belum bisa dihapus.");
    },
  });

  const setValue = (key: string, value: unknown) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  return (
    <form noValidate
      id={formId}
      className="crud-form"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      {(() => {
        const renderField = (field: CrudField) => {
          const value = values[field.key];
          const disabled = Boolean(isEdit && field.disabledOnEdit);
          return (
            <div key={field.key} className={`crud-field${field.wide || field.type === "textarea" ? " wide" : ""}`}>
              <label className="crud-label" htmlFor={`crud-${config.entity}-${field.key}`}>
                {field.label}{field.required ? " *" : ""}
              </label>
              {field.type === "checkbox" ? (
                <button
                  type="button"
                  className={`crud-toggle${value === true ? " on" : ""}`}
                  aria-pressed={value === true}
                  aria-label={field.label}
                  onClick={() => setValue(field.key, value !== true)}
                >
                  <span>{value === true ? "Aktif" : "Nonaktif"}</span>
                  <span className="cms-check-box">{value === true ? "✓" : ""}</span>
                </button>
              ) : field.type === "checkboxes" ? (
                <div className="crud-checks" role="group" aria-label={field.label}>
                  {(field.options ?? []).map((option) => {
                    const selected = arr(value).map(s).includes(option.value);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        className={`crud-check${selected ? " on" : ""}`}
                        aria-pressed={selected}
                        onClick={() => {
                          const current = arr(value).map(s);
                          setValue(
                            field.key,
                            selected
                              ? current.filter((x) => x !== option.value)
                              : [...current, option.value],
                          );
                        }}
                      >
                        {selected ? "✓ " : ""}{option.label}
                      </button>
                    );
                  })}
                </div>
              ) : field.type === "select" ? (
                <CustomSelect
                  id={`crud-${config.entity}-${field.key}`}
                  ariaLabel={field.label}
                  value={s(value)}
                  options={field.options ?? []}
                  placeholder={`Pilih ${field.label.toLowerCase()}`}
                  disabled={disabled}
                  onChange={(v) => setValue(field.key, v)}
                />
              ) : field.type === "textarea" ? (
                <CustomTextArea
                  id={`crud-${config.entity}-${field.key}`}
                  className="form-input"
                  aria-label={field.label}
                  value={s(value)}
                  placeholder={field.placeholder}
                  rows={field.rows ?? 4}
                  disabled={disabled}
                  onChange={(e) => setValue(field.key, e.target.value)}
                />
              ) : field.type === "date" ? (
                <CustomDatePicker
                  id={`crud-${config.entity}-${field.key}`}
                  ariaLabel={field.label}
                  value={s(value)}
                  disabled={disabled}
                  onChange={(v) => setValue(field.key, v)}
                />
              ) : field.type === "number" ? (
                <CustomNumberInput
                  id={`crud-${config.entity}-${field.key}`}
                  ariaLabel={field.label}
                  value={s(value)}
                  placeholder={field.placeholder}
                  disabled={disabled}
                  onChange={(v) => setValue(field.key, v)}
                />
              ) : field.type === "image" ? (
                <CrudImageField
                  field={field}
                  value={s(value)}
                  disabled={disabled}
                  onChange={(v) => setValue(field.key, v)}
                />
              ) : field.type === "password" ? (
                <CustomPasswordInput
                  id={`crud-${config.entity}-${field.key}`}
                  className="form-input"
                  aria-label={field.label}
                  value={s(value)}
                  placeholder={field.placeholder}
                  disabled={disabled}
                  autoComplete="new-password"
                  onChange={(e) => setValue(field.key, e.target.value)}
                />
              ) : (
                <CustomTextInput
                  id={`crud-${config.entity}-${field.key}`}
                  className="form-input"
                  aria-label={field.label}
                  value={s(value)}
                  placeholder={field.placeholder}
                  disabled={disabled}
                  onChange={(e) => setValue(field.key, e.target.value)}
                />
              )}
              {field.hint && <span className="crud-hint">{field.hint}</span>}
              {field.actions && field.actions.length > 0 && (
                <span className="crud-field-actions">
                  {field.actions.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      className="btn ghost small"
                      onClick={async (e) => {
                        const btn = e.currentTarget;
                        const label = btn.textContent;
                        btn.disabled = true;
                        btn.textContent = action.busyLabel;
                        try {
                          await action.run(values, setValue);
                        } finally {
                          btn.disabled = false;
                          btn.textContent = label;
                        }
                      }}
                    >
                      {action.label}
                    </button>
                  ))}
                </span>
              )}
            </div>
          );
        };
        if (!config.sections || config.sections.length === 0) {
          return <div className="crud-grid">{config.fields.map(renderField)}</div>;
        }
        const byKey = new Map(config.fields.map((f) => [f.key, f]));
        const used = new Set(config.sections.flatMap((sec) => sec.keys));
        const rest = config.fields.filter((f) => !used.has(f.key));
        return (
          <div className="crud-sections">
            {config.sections.map((sec) => (
              <section className="crud-section" key={sec.title} aria-label={sec.title}>
                <h3>{sec.title}</h3>
                <div className="crud-grid">
                  {sec.keys.map((key) => byKey.get(key)).filter(Boolean).map((f) => renderField(f as CrudField))}
                </div>
              </section>
            ))}
            {rest.length > 0 && (
              <section className="crud-section" aria-label="Lainnya">
                <h3>Lainnya</h3>
                <div className="crud-grid">{rest.map(renderField)}</div>
              </section>
            )}
          </div>
        );
      })()}


      {/* Tombol aksi di footer modal, bukan di dalam konten form. */}
      <SheetFooter>
        {canDelete && !confirmDelete && (
          <button
            type="button"
            className="btn ghost"
            style={{ color: "var(--red)" }}
            onClick={() => setConfirmDelete(true)}
          >
            Hapus
          </button>
        )}
        {canDelete && confirmDelete && (
          <span className="crud-delete-confirm">
            {config.deleteLabel ?? "Hapus data ini?"}
            <button
              type="button"
              className="btn danger small"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              {remove.isPending ? "Menghapus…" : "Ya, hapus"}
            </button>
            <button type="button" className="btn ghost small" onClick={() => setConfirmDelete(false)}>
              Batal
            </button>
          </span>
        )}
        <span className="spacer" />
        {success ? (
          <button type="button" className="btn" onClick={onDone}>Selesai</button>
        ) : (
          <>
            <button type="button" className="btn ghost" onClick={onCancel}>Batal</button>
            <button type="submit" form={formId} className="btn" disabled={save.isPending || remove.isPending}>
              {save.isPending ? "Menyimpan…" : isEdit ? "Simpan perubahan" : "Tambah data"}
            </button>
          </>
        )}
      </SheetFooter>
    </form>
  );
}

function QuickCrudButton({
  entity,
  row,
  data,
  label,
  tone = "",
  onDone,
}: {
  entity: CrudEntity;
  row: Row;
  data: Row;
  label: string;
  tone?: string;
  onDone?: () => void;
}) {
  const queryClient = useQueryClient();
  const idField = entity === "contact" ? "identity_key" : entity === "contentSection" || entity === "setting" ? "key" : "id";
  const mutation = useMutation({
    mutationFn: () =>
      api.saveCrudRecord({
        entity,
        externalId: s(row[idField]),
        origin: crudOrigin(row),
        data: { ...row, ...data },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      onDone?.();
    },
    onError: (e) => pushToast("error", e instanceof Error ? e.message : "Perubahan belum bisa disimpan."),
  });
  return (
    <>
      <button
        type="button"
        className={`mini-btn ${tone}`}
        disabled={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? "Menyimpan…" : label}
      </button>
    </>
  );
}

/* ---------- paginasi daftar/tabel: maksimal 10 item per halaman ---------- */
const LIST_PAGE_SIZE = 10;

function Pager({
  page,
  pages,
  total,
  label,
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  label: string;
  onPage: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button
        type="button"
        className="btn ghost small"
        disabled={page <= 0}
        aria-label={`Halaman sebelumnya daftar ${label}`}
        onClick={() => onPage(page - 1)}
      >
        Sebelumnya
      </button>
      <span>
        Halaman {page + 1} dari {pages} · {num(total)} {label}
      </span>
      <button
        type="button"
        className="btn ghost small"
        disabled={page >= pages - 1}
        aria-label={`Halaman berikutnya daftar ${label}`}
        onClick={() => onPage(page + 1)}
      >
        Berikutnya
      </button>
    </div>
  );
}

/** Bungkus daftar/tabel apa pun: tampil maksimal 10 item, sisanya
    lewat tombol Sebelumnya/Berikutnya. `children` menerima item
    halaman ini + nomor urut awalnya. */
function Paged<T>({
  items,
  label,
  children,
}: {
  items: T[];
  label: string;
  children: (pageItems: T[], offset: number) => ReactNode;
}) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(items.length / LIST_PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const offset = safePage * LIST_PAGE_SIZE;
  return (
    <>
      {children(items.slice(offset, offset + LIST_PAGE_SIZE), offset)}
      <Pager
        page={safePage}
        pages={pages}
        total={items.length}
        label={label}
        onPage={setPage}
      />
    </>
  );
}

/* ---------- tab di dalam modal detail ---------- */
function SheetTabs({
  tabs,
  ariaLabel,
  className,
}: {
  tabs: { id: string; label: string; count?: number; content: ReactNode }[];
  ariaLabel: string;
  className?: string;
}) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const current = tabs.find((t) => t.id === active) ?? tabs[0];
  return (
    <div className={className}>
      <div className={className ? "cd-tabbar" : "tabs"} role="tablist" aria-label={ariaLabel}>
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={current?.id === t.id}
            className={current?.id === t.id ? "on" : ""}
            onClick={(e) => {
              setActive(t.id);
              e.currentTarget.closest(".sheet-body")?.scrollTo({ top: 0 });
            }}
          >
            {t.label}
            {t.count !== undefined && <span className="cd-tab-count">{t.count}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" className={className ? "cd-tabpanel" : undefined}>
        {current?.content}
      </div>
    </div>
  );
}

function ChipSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="crud-checks" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`crud-check${value === option.value ? " on" : ""}`}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {value === option.value ? "✓ " : ""}{option.label}
        </button>
      ))}
    </div>
  );
}

/** Kontak terarsip bila semua perannya terarsip: klien status arsip, mitra nonaktif/suspend/ditolak. */
function isContactArchived(c: Row): boolean {
  const kinds = arr(c.kinds).map(s);
  if (kinds.length === 0) return false;
  const klienArchived = !kinds.includes("klien") || s(c.status_klien) === "arsip";
  const mitraArchived =
    !kinds.includes("mitra") || ["nonaktif", "suspend", "ditolak"].includes(s(c.status_mitra));
  return klienArchived && mitraArchived;
}

/* ---------- gerbang login admin ---------- */

/* Header global semua halaman: satu komponen, geometri terkunci
   (tinggi, posisi pencarian/pill/tombol sama di mana pun),
   hanya judul halaman — tanpa deskripsi halaman. */
function PageHeader({
  title, query, onQuery, dataOk, totalRows, onStatus,
  theme, onTheme, pending, onBell, onMobileSearch,
}: {
  title: string;
  query: string;
  onQuery: (v: string) => void;
  dataOk: boolean;
  totalRows: number;
  onStatus: () => void;
  theme: string;
  onTheme: () => void;
  pending: number;
  onBell: () => void;
  onMobileSearch: () => void;
}) {
  return (
    <header className="topbar page-header">
      <div className="page-header-title">
        <h1>{title}</h1>
      </div>
      <div className="top-actions">
        <CustomSearchBox ariaLabel="Cari klien, pesanan, produk, lisensi, mitra"
          placeholder="Cari klien, produk, lisensi…"
          value={query} onChange={onQuery} />
        <button className={`supa-pill${dataOk ? "" : " bad"}`} onClick={onStatus}
          aria-label="Status data terbaru">
          <span className="pulse" />
          <span className="supa-label">
            {dataOk ? "Data terbaru" : "Data belum lengkap"} · {num(totalRows)} data
          </span>
        </button>
        <button className="icon-btn mobile-only" aria-label="Cari" onClick={onMobileSearch}>
          <Icon name="search" size={19} />
        </button>
        <button className="icon-btn" aria-label={theme === "dark" ? "Mode terang" : "Mode gelap"}
          onClick={onTheme}>
          <Icon name={theme === "dark" ? "sun" : "moon"} size={19} />
        </button>
        <button className="icon-btn" aria-label="Perlu tindakan" onClick={onBell}>
          <Icon name="bell" size={19} />
          {pending > 0 && <span className="dot" />}
        </button>
      </div>
    </header>
  );
}

function LoginGate({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const mutation = useMutation({
    mutationFn: () => api.controlLogin({ password }),
    onSuccess: () => {
      setPassword("");
      onDone();
    },
    onError: (e) =>
      pushToast("error", e instanceof Error ? e.message : "Login belum berhasil. Coba lagi."),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!password) {
      pushToast("error", "Isi kata sandi admin dulu.");
      return;
    }
    mutation.mutate();
  };
  return (
    <div className="loading" style={{ minHeight: "100dvh" }}>
      <form noValidate
        onSubmit={submit}
        className="card"
        style={{ width: "min(400px, 100%)", textAlign: "left", padding: 28 }}
      >
        <div className="brand" style={{ padding: 0, marginBottom: 18 }}>
          <img className="brand-mark" src="assets/logo.png" alt="Kasir Solo" />
          <div>
            <b style={{ color: "var(--ink)" }}>Kasol Control</b>
            <span>Pusat kendali KasirSolo</span>
          </div>
        </div>
        <h1 style={{ fontSize: 20, margin: "0 0 6px", color: "var(--ink)" }}>Masuk sebagai admin</h1>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.55 }}>
          Masukkan kata sandi admin untuk membuka Kasol Control.
        </p>
        <label className="crud-field" style={{ marginBottom: 14 }}>
          <span className="crud-label">Kata sandi admin</span>
          <CustomPasswordInput
            className="form-input"
            autoComplete="current-password"
            aria-label="Kata sandi admin"
            placeholder="Kata sandi admin"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
        </label>
        <button
          type="submit"
          className="btn"
          style={{ width: "100%", justifyContent: "center" }}
          disabled={mutation.isPending}
        >
          <Icon name="lock" size={17} /> {mutation.isPending ? "Memeriksa…" : "Masuk"}
        </button>
        <p style={{ margin: "14px 0 0", fontSize: 12.5, lineHeight: 1.55 }}>
          Sesudah masuk, sesi tersimpan sampai kamu klik Keluar.
          Refresh tidak perlu memasukkan kata sandi lagi.
        </p>
      </form>
    </div>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>("analitik");
  // Modal bertumpuk: membuka modal baru menumpuk di atas modal
  // sebelumnya; menutup modal teratas kembali ke modal/objek
  // sebelumnya, bukan langsung ke halaman.
  const [sheetStack, setSheetStack] = useState<Sheet[]>([]);
  const sheet = sheetStack[sheetStack.length - 1] ?? null;
  const sheetStackRef = useRef<Sheet[]>([]);
  sheetStackRef.current = sheetStack;
  const ctxRef = useRef<Ctx | null>(null);
  // Modal yang baru kembali tampil dan perlu dibangun ulang dari data
  // terbaru (reopen) sesudah modal di atasnya ditutup.
  const pendingReopenRef = useRef<Sheet | null>(null);
  const pushSheet = (next: Sheet) =>
    setSheetStack((prev) => [...prev, next]);
  const replaceSheet = (next: Sheet) =>
    setSheetStack((prev) =>
      prev.length > 0 ? [...prev.slice(0, -1), next] : [next]);
  const closeSheet = () => {
    const stack = sheetStackRef.current;
    if (stack.length === 0) return;
    const next = stack.slice(0, -1);
    const top = next[next.length - 1];
    pendingReopenRef.current = top?.reopen ? top : null;
    setSheetStack(next);
  };
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark" : "light");
  const [query, setQuery] = useState("");
  const [mobileSearch, setMobileSearch] = useState(false);
  const [showLainnya, setShowLainnya] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Modal terbuka: latar tidak ikut scroll, Esc menutup modal teratas
  // (kembali ke modal sebelumnya bila ada).
  // Popover custom & modal usaha bersarang menangani Esc-nya sendiri
  // lebih dulu (preventDefault), jadi tidak ikut tertutup di sini.
  useEffect(() => {
    if (!sheet && !showLainnya) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (sheetStackRef.current.length > 0) closeSheet();
      else setShowLainnya(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet, showLainnya]);

  const boot = useQuery({
    queryKey: ["control-bootstrap"],
    queryFn: () => api.controlBootstrap({}),
    staleTime: 60_000,
    retry: 1,
  });
  const data = boot.data;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
  const logout = useMutation({
    mutationFn: () => api.controlLogout({}),
    onSuccess: () => { setSheetStack([]); refresh(); },
    onError: () => { setSheetStack([]); refresh(); },
  });

  const counts = useMemo(() => {
    const orders = rows(data, "ide_bisnis_orders");
    const drafts = rows(data, "agent_outputs").filter((r) => s(r.status) === "draft").length;
    const pendingOrders = orders.filter((r) =>
      ["menunggu_pembayaran", "menunggu_verifikasi"].includes(s(r.status))).length;
    return { drafts, pendingOrders };
  }, [data]);

  const badge = (id: View): number =>
    id === "klien" ? counts.pendingOrders : id === "agent" ? counts.drafts : 0;

  const go = (v: View) => {
    setView(v);
    setShowLainnya(false);
    setSheetStack([]);
    setQuery("");
    window.scrollTo({ top: 0 });
  };

  // Kembali ke modal sebelumnya: bangun ulang modal itu dari data
  // terbaru (reopen) supaya detail mengikuti hasil simpan terakhir.
  // Harus sebelum early return di bawah (aturan hooks).
  useEffect(() => {
    const target = pendingReopenRef.current;
    if (!target || sheet !== target || !ctxRef.current) return;
    pendingReopenRef.current = null;
    target.reopen?.({ ...ctxRef.current, open: replaceSheet });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet, data]);

  if (boot.isPending) {
    return (
      <div className="loading">
        <div>
          <div className="spinner" />
          <b style={{ color: "var(--ink)" }}>Memuat Kasol Control…</b>
          <p>Menyiapkan katalog, klien, mitra, outreach, lisensi, laporan, dan Agent AI.</p>
        </div>
      </div>
    );
  }
  if (boot.isError || !data) {
    return (
      <div className="loading">
        <div className="empty" style={{ maxWidth: 480 }}>
          <b>Kasol Control belum bisa dimuat</b>
          <p>{boot.error instanceof Error ? boot.error.message : "Kasol Control belum bisa dimuat. Periksa koneksi internet lalu coba lagi."}</p>
          <p style={{ marginTop: 14 }}>
            <button className="btn" onClick={refresh}>Coba muat ulang</button>
          </p>
        </div>
      </div>
    );
  }
  if (data.authRequired) {
    return <LoginGate onDone={refresh} />;
  }

  const menu = MENUS.find((m) => m.id === view) ?? MENUS[0]!;
  const totalRows = data.tables.reduce((sum, t) => sum + t.count, 0);
  const failedTables = data.tables.filter((t) => !t.ok);

  const openSupabasePanel = () =>
    pushSheet({
      title: data.ok ? "Data terbaru" : "Data belum lengkap",
      sub: `Terakhir diperiksa ${fmtDateTime(data.fetchedAt)}`,
      icon: "sinkron",
      tone: data.ok ? "green" : "amber",
      wide: true,
      body: null,
      render: (freshCtx) => {
        const fresh = freshCtx.data;
        const freshTotal = fresh.tables.reduce((sum, t) => sum + t.count, 0);
        return {
          title: fresh.ok ? "Data terbaru" : "Data belum lengkap",
          sub: `Terakhir diperiksa ${fmtDateTime(fresh.fetchedAt)}`,
          body: (
            <div>
              <p style={{ marginTop: 0, color: "var(--muted)", fontSize: 13.5, lineHeight: 1.55 }}>
                {num(freshTotal)} data termuat dari {fresh.tables.filter((t) => t.ok).length} bagian.
                Angka dan antrean tindakan di Control mengikuti data ini.
              </p>
              <Paged items={fresh.tables} label="bagian data">
                {(pageItems) => (
                  <div className="table-wrap">
                    <table className="data">
                      <thead><tr><th>Bagian</th><th style={{ textAlign: "right" }}>Data</th><th>Status</th></tr></thead>
                      <tbody>
                        {pageItems.map((t) => (
                          <tr key={t.name}>
                            <td><b>{t.label}</b></td>
                            <td style={{ textAlign: "right", fontWeight: 800 }}>{num(t.count)}</td>
                            <td>{t.ok ? <span className="chip green">Terbaru</span> : <span className="chip red">Belum termuat</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Paged>
            </div>
          ),
          footer: (
            <button className="btn" onClick={() => { refresh(); closeSheet(); }}>
              <Icon name="sinkron" size={17} /> Muat ulang data
            </button>
          ),
        };
      },
    });

  const openCrud = (config: CrudConfig, row: Row | null = null) => {
    // Semua modal form: tombol Hapus/Batal/Simpan tinggal di footer
    // modal; selesai/batal kembali ke modal/objek sebelumnya.
    pushSheet({
      title: `${row || config.forceEditTitle ? "Ubah" : "Tambah"} ${config.title}`,
      sub: config.remoteSave
        ? "Isi data di bawah ini, lalu simpan."
        : row || config.forceEditTitle
          ? "Ubah data di bawah ini, lalu simpan."
          : "Isi data di bawah ini, lalu simpan.",
      icon: config.icon,
      tone: config.tone,
      wide: true,
      footerSlot: true,
      body: (
        <CrudForm
          config={config}
          row={row}
          onDone={closeSheet}
          onCancel={closeSheet}
        />
      ),
    });
  };

  const ctx: Ctx = { data, go, open: pushSheet, refresh, badge, crud: openCrud, close: closeSheet };
  ctxRef.current = ctx;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-mark" src="assets/logo.png" alt="Kasir Solo" />
          <div><b>Kasol Control</b><span>Pusat kendali KasirSolo</span></div>
        </div>
        {(["Utama", "Pengelolaan"] as const).map((group) => (
          <div key={group}>
            <div className="nav-group">{group.toUpperCase()}</div>
            {MENUS.filter((m) => m.group === group).map((m) => (
              <button key={m.id} className={`nav-item${view === m.id ? " on" : ""}`} onClick={() => go(m.id)}>
                <Icon name={m.id} size={20} /> {m.title}
                {badge(m.id) > 0 && <span className="nav-badge">{badge(m.id)}</span>}
              </button>
            ))}
          </div>
        ))}
        <div className="side-foot">
          <div className="side-user">
            <div className="avatar">AK</div>
            <div><b>Admin Kasol</b><span>Akun Kasol</span></div>
          </div>
          <button
            className="nav-item"
            style={{ width: "100%", marginTop: 6 }}
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          >
            <Icon name="logout" size={20} /> {logout.isPending ? "Keluar…" : "Keluar"}
          </button>
        </div>
      </aside>

      <main className="main">
        <PageHeader
          title={menu.title}
          query={query}
          onQuery={setQuery}
          dataOk={data.ok}
          totalRows={totalRows}
          onStatus={openSupabasePanel}
          theme={theme}
          onTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
          pending={counts.pendingOrders + counts.drafts}
          onBell={() => go("analitik")}
          onMobileSearch={() => setMobileSearch((v) => !v)}
        />

        {mobileSearch && (
          <CustomSearchBox ariaLabel="Cari" placeholder="Cari klien, produk, mitra, outreach…"
            style={{ display: "flex", minWidth: 0, marginBottom: 14 }}
            value={query} onChange={setQuery} autoFocus />
        )}

        {query.trim() ? (
          <SearchResults ctx={ctx} query={query.trim()} />
        ) : (
          <>
            {failedTables.length > 0 && (
              <div className="strip" role="alert">
                <div className="strip-ico"><Icon name="info" /></div>
                <div>
                  <b>Sebagian data belum termuat.</b>{" "}
                  Sebagian layar mungkin belum menampilkan informasi terbaru. Muat ulang untuk mencoba lagi.{" "}
                  <button className="btn ghost" style={{ height: 34 }} onClick={refresh}>Muat ulang</button>
                </div>
              </div>
            )}
            {view === "analitik" && <Analitik ctx={ctx} />}
            {view === "katalog" && <Katalog ctx={ctx} />}
            {view === "klien" && <Klien ctx={ctx} />}
            {view === "laporan" && <Laporan ctx={ctx} />}
            {view === "agent" && <AgentAI ctx={ctx} />}
            {view === "pegawai" && <Pegawai ctx={ctx} />}
            {view === "kontak" && <Kontak ctx={ctx} />}
            {view === "konten" && <Konten ctx={ctx} />}
            {view === "growup" && <GrowUp ctx={ctx} />}
            {view === "pengaturan" && <Pengaturan ctx={ctx} />}
            {view === "sinkronisasi" && <Sinkronisasi ctx={ctx} onPanel={openSupabasePanel} />}
            {view === "bantuan" && <Bantuan ctx={ctx} />}
          </>
        )}
        <footer className="app-foot">
          <span>© PT Mesin Kasir Solo · Kasol Control</span>
        </footer>
      </main>

      <nav className="bottom-nav" aria-label="Navigasi utama">
        {MENUS.slice(0, 4).map((m) => (
          <button key={m.id} className={view === m.id ? "on" : ""} onClick={() => go(m.id)}>
            <Icon name={m.id} size={21} /> {m.title}
            {badge(m.id) > 0 && <span className="nav-badge">{badge(m.id)}</span>}
          </button>
        ))}
        <button className={MENUS.slice(4).some((m) => m.id === view) ? "on" : ""}
          onClick={() => setShowLainnya(true)}>
          <Icon name="dots" size={21} /> Lainnya
          {counts.drafts > 0 && <span className="nav-badge">{counts.drafts}</span>}
        </button>
      </nav>

      {showLainnya && (
        <div className="overlay" onClick={() => setShowLainnya(false)}>
          <div className="sheet sheet-auto" role="dialog" aria-modal="true" aria-label="Menu pengelolaan" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <div className="qico blue"><Icon name="dots" /></div>
              <div style={{ flex: 1, minWidth: 0 }}><h2>Pengelolaan</h2><div className="sub">Menu Control lainnya</div></div>
              <button className="icon-btn" aria-label="Tutup" onClick={() => setShowLainnya(false)}>
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="sheet-body" style={{ paddingBottom: 18 }}>
              {MENUS.slice(4).map((m) => (
                <button key={m.id} className="row-item" onClick={() => go(m.id)}>
                  <span className="qico blue"><Icon name={m.id} /></span>
                  <span className="row-main"><b>{m.title}</b><span>{m.desc}</span></span>
                  {badge(m.id) > 0 && <span className="chip red">{badge(m.id)}</span>}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tumpukan modal: modal sebelumnya tetap terpasang di bawahnya
          (tab, posisi scroll, dan isi formnya utuh), jadi menutup modal
          teratas kembali persis ke modal/objek sebelumnya. */}
      {sheetStack.map((item, index) => (
        <SheetModal
          key={index}
          sheet={item}
          ctx={ctx}
          isTop={index === sheetStack.length - 1}
          onClose={closeSheet}
        />
      ))}
    </div>
  );
}

/** Satu modal dalam tumpukan: header sticky, body scroll, footer aksi
    nempel di dasar sheet. Tanpa badge dan tanpa tombol Tutup di footer. */
function SheetModal({
  sheet,
  ctx,
  isTop,
  onClose,
}: {
  sheet: Sheet;
  ctx: Ctx;
  isTop: boolean;
  onClose: () => void;
}) {
  const [footerEl, setFooterEl] = useState<HTMLElement | null>(null);
  const view: SheetRender = sheet.render?.(ctx) ?? {
    title: sheet.title,
    sub: sheet.sub,
    body: sheet.body,
    footer: sheet.footer,
  };
  return (
    <div
      className="overlay"
      style={isTop ? undefined : { visibility: "hidden", pointerEvents: "none" }}
      aria-hidden={!isTop}
      onClick={isTop ? onClose : undefined}
    >
      <div
        className={`sheet${sheet.xl ? " xl" : sheet.wide ? " wide" : ""}${sheet.className ? ` ${sheet.className}` : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={view.title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          {view.avatarText
            ? <div className={`sheet-avatar${view.avatarTone ? ` ${view.avatarTone}` : ""}`} aria-hidden="true">{view.avatarText}</div>
            : <div className={`qico ${sheet.tone}`}><Icon name={sheet.icon} /></div>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>{view.title}</h2>
            {view.sub && <div className="sub">{view.sub}</div>}
          </div>
          {view.headerActions}
          <button className="icon-btn" aria-label="Tutup" onClick={onClose}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <SheetFooterSlotContext.Provider value={footerEl}>
          <div className="sheet-body">{view.body}</div>
          {/* Footer selalu di dasar sheet; kosong = tidak tampil.
              Isinya tombol aksi statis atau portal dari isi modal. */}
          <div className="sheet-foot" ref={setFooterEl}>{view.footer}</div>
        </SheetFooterSlotContext.Provider>
      </div>
    </div>
  );
}

type Ctx = {
  data: Bootstrap;
  go: (v: View) => void;
  open: (sheet: Sheet) => void;
  refresh: () => Promise<void>;
  badge: (id: View) => number;
  crud: (config: CrudConfig, row?: Row | null) => void;
  close: () => void;
};

const opts = (...values: [string, string][]): { value: string; label: string }[] =>
  values.map(([value, label]) => ({ value, label }));

const isIdeProduct = (p?: Row | null): boolean =>
  s(p?.app_type).toLowerCase() === "idebisnis" ||
  s(p?.name).toLowerCase().includes("ide bisnis");

const productConfig = (product?: Row | null): CrudConfig => {
  const ide = isIdeProduct(product);
  return {
  entity: "product",
  title: ide ? "Ide Bisnis" : "Produk Software",
  icon: "katalog", tone: "orange", idField: "id",
  sections: ide
    ? [
        { title: "Identitas Ide Bisnis", keys: ["name", "app_type", "kode_produk", "tagline", "description"] },
        { title: "Status & urutan", keys: ["status", "order_index", "visible", "active"] },
        { title: "Video tutorial & tautan", keys: ["tutorials", "store_url", "vercel_url"] },
      ]
    : [
        { title: "Identitas produk", keys: ["name", "app_type", "kode_produk", "tagline", "description"] },
        { title: "Harga & status", keys: ["price_label", "price_before_label", "status", "order_index", "visible", "active"] },
        { title: "Kapasitas", keys: ["tx_quota", "max_devices", "max_users"] },
        { title: "Video tutorial & tautan", keys: ["tutorials", "store_url", "vercel_url"] },
      ],
  defaults: { status: "development", visible: true, active: true, order_index: 99 },
  fields: [
    { key: "name", label: ide ? "Nama di katalog" : "Nama produk", required: true },
    { key: "app_type", label: ide ? "Kode sistem" : "Kode aplikasi", required: true, placeholder: "mis. kaki5" },
    { key: "tagline", label: "Tagline", wide: true },
    { key: "description", label: ide ? "Deskripsi katalog" : "Deskripsi", type: "textarea", rows: 4 },
    ...(ide ? [] : [
      { key: "price_label", label: "Harga tampil", placeholder: "mis. Rp499.000" } as CrudField,
      { key: "price_before_label", label: "Harga coret", placeholder: "mis. Rp799.000" } as CrudField,
      { key: "tx_quota", label: "Kuota transaksi", type: "number" } as CrudField,
      { key: "max_devices", label: "Maksimum perangkat", type: "number" } as CrudField,
      { key: "max_users", label: "Maksimum pengguna", type: "number" } as CrudField,
    ]),
    { key: "status", label: "Status produk", type: "select", options: opts(["live", "Tayang"], ["ready", "Siap"], ["development", "Pengembangan"], ["draft", "Draf"]) },
    { key: "kode_produk", label: "Kode produk" },
    { key: "order_index", label: "Urutan tampil", type: "number" },
    {
      key: "tutorials", label: "Video tutorial YouTube", type: "textarea", format: "tutorials",
      hint: "Satu video per baris: Judul | URL YouTube | Durasi | Deskripsi. Boleh URL saja. Tampil di tab Video halaman Bantuan aplikasi.",
      placeholder: "Cara mulai | https://youtube.com/watch?v=… | 3:12",
      rows: 5,
    },
    {
      key: "store_url", label: "URL live proyek",
      hint: "Domain resmi yang tayang untuk publik. Kosong berarti belum live.",
      placeholder: "https://contoh.kasirsolo.com",
    },
    {
      key: "vercel_url", label: "URL beta proyek",
      hint: "Versi uji coba di Vercel, bukan alamat publik.",
      placeholder: "https://contohbeta.vercel.app",
    },
    { key: "visible", label: "Tampil di katalog", type: "checkbox" },
    { key: "active", label: "Produk aktif", type: "checkbox" },
  ],
  deleteLabel: ide ? "Hapus Ide Bisnis dari katalog?" : "Hapus produk ini dari katalog?",
  };
};

const hardwareConfig = (): CrudConfig => ({
  entity: "hardware", title: "Hardware", icon: "box", tone: "amber", idField: "id",
  sections: [
    { title: "Identitas hardware", keys: ["name", "category", "tag", "desc"] },
    { title: "Harga & ukuran", keys: ["price", "weight", "dimensions"] },
    { title: "Spesifikasi & isi paket", keys: ["specs", "inBox"] },
  ],
  fields: [
    { key: "name", label: "Nama hardware", required: true },
    { key: "category", label: "Kategori" },
    { key: "desc", label: "Deskripsi", type: "textarea", rows: 4 },
    { key: "price", label: "Harga (Rp)", type: "number", required: true },
    { key: "tag", label: "Label promosi" },
    { key: "weight", label: "Berat" },
    { key: "dimensions", label: "Dimensi" },
    { key: "specs", label: "Spesifikasi", type: "textarea", format: "lines", hint: "Satu spesifikasi per baris.", rows: 5 },
    { key: "inBox", label: "Isi paket", type: "textarea", format: "lines", hint: "Satu item per baris.", rows: 4 },
  ],
  deleteLabel: "Hapus hardware ini dari katalog?",
});

const serviceConfig = (): CrudConfig => ({
  entity: "service", title: "Jasa Layanan", icon: "pegawai", tone: "green", idField: "id",
  sections: [
    { title: "Identitas layanan", keys: ["title", "subtitle"] },
    { title: "Ruang lingkup", keys: ["desc"] },
  ],
  fields: [
    { key: "title", label: "Nama layanan", required: true },
    { key: "subtitle", label: "Kategori layanan" },
    { key: "desc", label: "Ruang lingkup layanan", type: "textarea", rows: 6, required: true },
  ],
  deleteLabel: "Hapus jasa layanan ini?",
});

const licenseConfig = (product?: Row): CrudConfig => ({
  entity: "license", title: "Lisensi", icon: "key", tone: "blue", idField: "id",
  sections: [
    { title: "Paket lisensi", keys: ["app_type", "plan", "status", "current_serial_masked"] },
    { title: "Outlet & perangkat", keys: ["outlet_ref", "max_devices", "expires_at"] },
  ],
  defaults: { app_type: s(product?.app_type), product_id: s(product?.id), status: "active", plan: "standar" },
  fields: [
    { key: "app_type", label: "Kode aplikasi", required: true },
    { key: "plan", label: "Paket lisensi", required: true },
    { key: "outlet_ref", label: "Outlet / referensi" },
    { key: "status", label: "Status lisensi", type: "select", options: opts(["active", "Aktif"], ["pending", "Menunggu"], ["revoked", "Dicabut"], ["expired", "Kedaluwarsa"]) },
    { key: "max_devices", label: "Maksimum perangkat", type: "number" },
    { key: "expires_at", label: "Berakhir pada", type: "date" },
    { key: "current_serial_masked", label: "Serial tersamar", placeholder: "••••1234" },
  ],
  deleteLabel: "Hapus lisensi ini?",
});

/* Form kode UNIVERSAL (keputusan nobi 13 Des 2026): satu-satunya form
   kode referral/promo/diskon di Control, dipakai katalog/produk,
   Ide Bisnis, dan Laporan. Tujuan tabel mengikuti konteks: produk
   Ide Bisnis -> ide_bisnis_promos, aplikasi lain -> license_codes.
   Form lama terpisah (promoConfig/codeConfig) sudah dihapus. */
const universalCodeConfig = (
  product?: Row | null,
  entityOverride?: "promo" | "code",
): CrudConfig => {
  const entity = entityOverride ?? (isIdeProduct(product) ? "promo" : "code");
  const ide = entity === "promo";
  const quotaKey = ide ? "quota" : "discount_max_uses";
  const minKey = ide ? "min_amount" : "min_purchase";
  const endKey = ide ? "ends_at" : "expires_at";
  const descKey = ide ? "description" : "notes";
  return {
    entity, title: "Kode Promo, Diskon & Referral", icon: "key", tone: "orange", idField: "id",
    sections: [
      { title: "Identitas kode", keys: ide ? ["code", descKey] : ["code_masked", "kind", "app_type", descKey] },
      { title: "Diskon & batasan", keys: ["discount_type", "discount_value", "max_discount", minKey, quotaKey, ...(ide ? ["per_account_limit"] : ["grant_plan"])] },
      { title: "Status & masa berlaku", keys: ["status", ...(ide ? ["starts_at"] : []), endKey] },
    ],
    defaults: ide
      ? { status: "aktif", discount_type: "percent", min_amount: 0, per_account_limit: 1 }
      : { kind: "discount", discount_type: "percent", status: "aktif", app_type: s(product?.app_type) },
    fields: [
      ide
        ? { key: "code", label: "Kode", required: true, hint: "Satu kolom untuk kode promo, diskon, atau referral. Kode referral: diskon 5% pembelian pertama pemakai kode." }
        : { key: "code_masked", label: "Kode", required: true, hint: "Satu kolom untuk kode promo, diskon, atau referral. Kode ditampilkan tersamar di daftar." },
      ...(ide ? [] : [
        { key: "kind", label: "Jenis kode", type: "select", options: opts(["discount", "Diskon / promo"], ["referral", "Referral"], ["license", "Lisensi"]) } as CrudField,
        { key: "app_type", label: "Kode aplikasi", placeholder: "Kosongkan untuk semua aplikasi" } as CrudField,
      ]),
      { key: descKey, label: "Keterangan", type: "textarea", rows: 3 },
      { key: "discount_type", label: "Jenis diskon", type: "select", options: opts(["percent", "Persen"], ["nominal", "Nominal rupiah"]) },
      { key: "discount_value", label: "Nilai diskon", type: "number", hint: "Referral + promo bertumpuk: diskon terbesar yang berlaku, tidak digabung." },
      { key: "max_discount", label: "Maksimum diskon (Rp)", type: "number", hint: "Khusus diskon persen. Kosongkan bila tanpa batas." },
      { key: minKey, label: "Minimal belanja (Rp)", type: "number" },
      { key: quotaKey, label: "Kuota pemakaian", type: "number", hint: "Kosongkan bila tanpa batas." },
      ...(ide
        ? [{ key: "per_account_limit", label: "Maksimum per akun", type: "number" } as CrudField]
        : [{ key: "grant_plan", label: "Paket yang diberikan" } as CrudField]),
      { key: "status", label: "Status kode", type: "select", options: opts(["aktif", "Aktif"], ["nonaktif", "Nonaktif"], ["kedaluwarsa", "Kedaluwarsa"]) },
      ...(ide ? [{ key: "starts_at", label: "Mulai", type: "date" } as CrudField] : []),
      { key: endKey, label: "Berakhir pada", type: "date" },
    ],
    deleteLabel: "Hapus kode ini?",
  };
};

const outreachConfig = (): CrudConfig => ({
  entity: "outreach", title: "Kontak Outreach", icon: "send", tone: "amber", idField: "id",
  defaults: { status: "belum" },
  fields: [
    { key: "nama", label: "Nama usaha", required: true },
    { key: "nomor_wa", label: "Nomor WhatsApp", required: true, placeholder: "08…", },
    { key: "kategori", label: "Kategori usaha" },
    { key: "status", label: "Status tindak lanjut", type: "select", options: opts(["belum", "Belum dihubungi"], ["terkirim", "Terkirim"], ["bales", "Membalas"], ["minat", "Tertarik"], ["beli", "Beli lisensi"], ["mati", "Nomor mati"], ["optout", "Jangan kontak"]) },
    { key: "alamat", label: "Alamat", type: "textarea", rows: 3 },
    { key: "catatan", label: "Catatan", type: "textarea", rows: 3 },
  ],
  deleteLabel: "Hapus kontak outreach ini?",
  remoteSave: async (values, row) => {
    const res = await api.saveOutreach({
      id: row ? s(row.id) : null,
      nama: s(values.nama),
      nomorWa: s(values.nomor_wa),
      kategori: s(values.kategori),
      alamat: s(values.alamat),
      catatan: s(values.catatan),
      status: s(values.status) || "belum",
      sentCount: null,
      lastContactAt: null,
    });
    return `Kontak outreach tersimpan: ${s(res.outreach.nama)} · ${s(res.outreach.nomor_wa)} · status ${statusLabel(res.outreach.status)}.`;
  },
  remoteDelete: async (row) => {
    await api.deleteOutreach({ id: s(row.id) });
    return "Kontak outreach sudah dihapus.";
  },
});

const orderConfig = (): CrudConfig => ({
  entity: "order", title: "Pesanan Ide Bisnis", icon: "wallet", tone: "green", idField: "id",
  sections: [
    { title: "Pembeli", keys: ["buyer_name", "buyer_wa", "referral_code"] },
    { title: "Pesanan & pembayaran", keys: ["blueprint_slug", "package_key", "amount", "payment_method", "status", "note"] },
  ],
  defaults: { status: "menunggu_pembayaran", payment_method: "qris" },
  fields: [
    { key: "buyer_name", label: "Nama pembeli", required: true },
    { key: "buyer_wa", label: "WhatsApp pembeli", required: true },
    { key: "blueprint_slug", label: "Blueprint", required: true, placeholder: "kopi-gerobak" },
    { key: "package_key", label: "Paket", required: true, placeholder: "blueprint / bundle / template" },
    { key: "amount", label: "Nominal (Rp)", type: "number", required: true },
    { key: "payment_method", label: "Metode pembayaran", type: "select", options: opts(["qris", "QRIS"], ["transfer", "Transfer bank"]) },
    { key: "status", label: "Status pesanan", type: "select", options: opts(["menunggu_pembayaran", "Menunggu pembayaran"], ["menunggu_verifikasi", "Menunggu verifikasi"], ["terverifikasi", "Terverifikasi"], ["ditolak", "Ditolak"], ["batal", "Batal"]) },
    { key: "referral_code", label: "Kode referral" },
    { key: "note", label: "Catatan", type: "textarea", rows: 3 },
  ],
  deleteLabel: "Hapus pesanan ini?",
});

const payoutConfig = (): CrudConfig => ({
  entity: "payout", title: "Pencairan Mitra", icon: "wallet", tone: "amber", idField: "id",
  defaults: { status: "pending", payout_type: "transfer" },
  fields: [
    { key: "amount_rupiah", label: "Nominal pencairan (Rp)", type: "number", required: true, hint: "Minimal Rp100.000. Saldo fee bisa dicairkan tunai atau dipakai membeli lisensi." },
    { key: "bank_name", label: "Bank tujuan" },
    { key: "payout_type", label: "Jenis pencairan", type: "select", options: opts(["transfer", "Transfer bank"], ["ewallet", "E-wallet"], ["tunai", "Tunai"], ["beli_lisensi", "Beli lisensi"]) },
    { key: "status", label: "Status pencairan", type: "select", options: opts(["pending", "Menunggu"], ["approved", "Disetujui"], ["paid", "Dibayar"], ["ditolak", "Ditolak"]) },
    { key: "admin_note", label: "Catatan admin", type: "textarea", rows: 3 },
  ],
  deleteLabel: "Hapus catatan pencairan ini?",
});

const agentDraftConfig = (): CrudConfig => ({
  entity: "agentDraft", title: "Draft Agent AI", icon: "agent", tone: "blue", idField: "id",
  defaults: { status: "draft", agent: "manual", jenis: "konten" },
  fields: [
    { key: "judul", label: "Judul draft", required: true, wide: true },
    { key: "agent", label: "Agent" },
    { key: "jenis", label: "Jenis draft" },
    { key: "model", label: "Model AI" },
    { key: "status", label: "Status draft", type: "select", options: opts(["draft", "Draf"], ["approved", "Disetujui"], ["dipakai", "Dipakai"], ["ditolak", "Ditolak"]) },
    { key: "isi", label: "Isi draft", type: "textarea", rows: 10, required: true },
    { key: "review_note", label: "Catatan tinjauan", type: "textarea", rows: 3 },
  ],
  deleteLabel: "Hapus draft Agent AI ini?",
});

const agentTaskConfig = (): CrudConfig => ({
  entity: "agentTask", title: "Tugas Agent AI", icon: "agent", tone: "blue", idField: "id",
  defaults: { status: "pending", priority: "normal", attempts: 0, max_attempts: 3 },
  fields: [
    { key: "agent", label: "Agent", required: true },
    { key: "tipe", label: "Jenis tugas", required: true },
    { key: "status", label: "Status tugas", type: "select", options: opts(["pending", "Menunggu"], ["running", "Berjalan"], ["done", "Selesai"], ["error", "Gagal"], ["batal", "Batal"]) },
    { key: "priority", label: "Prioritas", type: "select", options: opts(["rendah", "Rendah"], ["normal", "Normal"], ["tinggi", "Tinggi"]) },
    { key: "max_attempts", label: "Maksimum percobaan", type: "number" },
    { key: "last_error", label: "Catatan kendala", type: "textarea", rows: 3 },
  ],
  deleteLabel: "Hapus tugas Agent AI ini?",
});

const materialConfig = (): CrudConfig => ({
  entity: "material", title: "Bank Materi", icon: "konten", tone: "green", idField: "id",
  defaults: { dipakai: false },
  fields: [
    { key: "judul", label: "Judul materi", required: true, wide: true },
    { key: "kategori", label: "Kategori" },
    { key: "platform", label: "Platform" },
    { key: "dipakai", label: "Sudah dipakai", type: "checkbox" },
  ],
  deleteLabel: "Hapus materi ini dari bank materi?",
});

const socialPostConfig = (): CrudConfig => ({
  entity: "socialPost", title: "Posting Grow Up", icon: "growup", tone: "green", idField: "id",
  defaults: { status: "draft", platform: "facebook" },
  fields: [
    { key: "platform", label: "Platform", type: "select", options: opts(["facebook","Facebook"],["instagram","Instagram"],["threads","Threads"],["tiktok","TikTok"]) },
    { key: "caption", label: "Caption", type: "textarea", rows: 6, required: true },
    { key: "status", label: "Status", type: "select", options: opts(["draft","Draf"],["scheduled","Terjadwal"],["posted","Terbit"],["failed","Gagal"]) },
  ],
  deleteLabel: "Hapus posting ini dari antrian Grow Up?",
});

function GrowUp({ ctx }: { ctx: Ctx }) {
  const posts = rows(ctx.data, "social_posts");
  const materials = rows(ctx.data, "content_materials");
  return (
    <div>
      <div className="card">
        <div className="card-head"><div><h3>Antrian posting</h3><div className="card-sub">{num(posts.length)} posting di antrian Grow Up.</div></div>
          <button className="btn" onClick={() => ctx.crud(socialPostConfig())}>Tambah posting</button></div>
        {posts.length === 0 ? <Empty title="Antrian kosong" text="Belum ada posting terjadwal. Tambahkan posting pertama." /> :
          <Paged items={posts} label="posting">
            {(pageItems) => pageItems.map((r) => (
            <button key={s(r.id)} className="row-item" onClick={() => ctx.crud(socialPostConfig(), r)}>
              <span className="qico green"><Icon name="growup" /></span>
              <span className="row-main"><b>{s(r.caption ?? r.title ?? r.judul) || "Posting tanpa caption"}</b>
              <span>{titleCase(s(r.platform))} · {fmtDateTime(r.scheduled_at ?? r.created_at)}</span></span>
              <span className="chip">{statusLabel(s(r.status))}</span>
            </button>))}
          </Paged>}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head"><div><h3>Bank materi</h3><div className="card-sub">{num(materials.length)} materi konten tersimpan.</div></div>
          <button className="btn ghost" onClick={() => ctx.crud(materialConfig())}>Tambah materi</button></div>
        {materials.length === 0 ? <Empty title="Bank materi kosong" text="Belum ada materi konten." /> :
          <Paged items={materials} label="materi">
            {(pageItems) => pageItems.map((r) => (
            <button key={s(r.id)} className="row-item" onClick={() => ctx.crud(materialConfig(), r)}>
              <span className="qico blue"><Icon name="konten" /></span>
              <span className="row-main"><b>{s(r.judul) || "Materi"}</b><span>{s(r.kategori)} · {s(r.platform)}</span></span>
              <span className="chip">{r.dipakai === true ? "Dipakai" : "Siap"}</span>
            </button>))}
          </Paged>}
      </div>
    </div>
  );
}

const employeeConfig = (): CrudConfig => ({
  entity: "employee", title: "Pegawai", icon: "pegawai", tone: "blue", idField: "id",
  defaults: { status: "aktif", peran: "operator" },
  fields: [
    { key: "nama", label: "Nama pegawai", required: true },
    { key: "jabatan", label: "Jabatan", required: true },
    { key: "departemen", label: "Departemen" },
    { key: "peran", label: "Peran akses Control", type: "select", options: opts(["pemilik", "Pemilik"], ["admin", "Admin"], ["operator", "Operator"], ["viewer", "Pengamat"]) },
    { key: "no_whatsapp", label: "Nomor WhatsApp" },
    { key: "email", label: "Email" },
    { key: "status", label: "Status pegawai", type: "select", options: opts(["aktif", "Aktif"], ["cuti", "Cuti"], ["nonaktif", "Nonaktif"]) },
    { key: "tanggal_mulai", label: "Tanggal mulai", type: "date" },
    { key: "catatan", label: "Catatan", type: "textarea", rows: 3 },
  ],
  deleteLabel: "Hapus pegawai ini dari tim internal?",
});

const jobOpeningConfig = (): CrudConfig => ({
  entity: "jobOpening", title: "Lowongan", icon: "pegawai", tone: "amber", idField: "id",
  defaults: { status: "dibuka", tipe: "penuh_waktu" },
  fields: [
    { key: "judul", label: "Judul lowongan", required: true },
    { key: "departemen", label: "Departemen" },
    { key: "lokasi", label: "Lokasi kerja" },
    { key: "tipe", label: "Jenis pekerjaan", type: "select", options: opts(["penuh_waktu", "Penuh waktu"], ["paruh_waktu", "Paruh waktu"], ["kontrak", "Kontrak"], ["magang", "Magang"]) },
    { key: "status", label: "Status lowongan", type: "select", options: opts(["dibuka", "Dibuka"], ["draf", "Draf"], ["ditutup", "Ditutup"]) },
    { key: "deskripsi", label: "Deskripsi pekerjaan", type: "textarea", rows: 5 },
  ],
  deleteLabel: "Hapus lowongan ini?",
});

const candidateConfig = (): CrudConfig => ({
  entity: "candidate", title: "Kandidat", icon: "klien", tone: "green", idField: "id",
  defaults: { status: "baru" },
  fields: [
    { key: "nama", label: "Nama kandidat", required: true },
    { key: "posisi", label: "Posisi dilamar", required: true },
    { key: "no_whatsapp", label: "Nomor WhatsApp" },
    { key: "email", label: "Email" },
    { key: "status", label: "Tahap rekrutmen", type: "select", options: opts(["baru", "Baru"], ["screening", "Seleksi awal"], ["wawancara", "Wawancara"], ["diterima", "Diterima"], ["ditolak", "Ditolak"]) },
    { key: "catatan", label: "Catatan penilaian", type: "textarea", rows: 4 },
  ],
  deleteLabel: "Hapus kandidat ini?",
});

const inboxConfig = (): CrudConfig => ({
  entity: "inboxMessage", title: "Pesan Masuk", icon: "kontak", tone: "blue", idField: "id",
  defaults: { status: "baru", sumber: "formulir web" },
  fields: [
    { key: "nama", label: "Nama pengirim", required: true },
    { key: "no_whatsapp", label: "Nomor WhatsApp" },
    { key: "email", label: "Email" },
    { key: "subjek", label: "Subjek pesan", required: true, wide: true },
    { key: "pesan", label: "Isi pesan", type: "textarea", rows: 6, required: true },
    { key: "status", label: "Status tindak lanjut", type: "select", options: opts(["baru", "Baru"], ["dibaca", "Dibaca"], ["ditindaklanjuti", "Ditindaklanjuti"], ["selesai", "Selesai"]) },
    { key: "sumber", label: "Sumber pesan" },
  ],
  deleteLabel: "Hapus pesan masuk ini?",
});

const contentSectionConfig = (): CrudConfig => ({
  entity: "contentSection", title: "Bagian Konten Web", icon: "konten", tone: "green", idField: "key",
  fields: [
    { key: "key", label: "Kode bagian", required: true, disabledOnEdit: true, placeholder: "mis. testimonials", hint: "Kode bagian tidak diubah setelah dibuat." },
    { key: "value", label: "Isi bagian", type: "textarea", format: "json", rows: 14, required: true, hint: "Isi mengikuti susunan bagian yang sudah ada." },
  ],
  deleteLabel: "Hapus bagian konten web ini?",
});

function settingConfig(
  key: string,
  title: string,
  icon: string,
  tone: string,
  fields: CrudField[],
  initial: Record<string, unknown>,
  buildValue: (values: Record<string, unknown>) => unknown,
  forceEditTitle = true,
): CrudConfig {
  return {
    entity: "setting",
    title,
    icon,
    tone,
    idField: "key",
    fields,
    externalId: () => key,
    initialValues: () => initial,
    buildData: (values) => ({ key, value: buildValue(values) }),
    deleteLabel: `Hapus pengaturan ${title.toLowerCase()} ini?`,
    forceEditTitle,
  };
}

/* ---------- modal detail kartu ----------
   Aturan tetap: kartu/row daftar tidak memakai tombol Ubah/edit atau aksi
   lain di dalamnya. Kartu diklik membuka modal detailnya; aksi (Ubah,
   Verifikasi, Selesai, dan sebagainya) tinggal di footer modal detail,
   bukan di dalam konten dan bukan tombol Tutup. Menutup modal kembali
   ke modal/objek sebelumnya. */
type DetailField = [string, ReactNode];
type DetailStat = [string, ReactNode, string?];

/** Kartu ringkasan modal detail (konsep modal detail klien): baris chip
    status + grid statistik 4 kolom. Dipakai modal Katalog & sub-modalnya. */
function DetailSummary({ chips, stats }: { chips?: ReactNode; stats?: DetailStat[] }) {
  if (!chips && (!stats || stats.length === 0)) return null;
  return (
    <section className="cd-summary" aria-label="Ringkasan">
      {chips && <div className="cd-chip-row">{chips}</div>}
      {stats && stats.length > 0 && (
        <div className="cd-summary-grid">
          {stats.map(([label, value, note]) => (
            <div className="cd-summary-stat" key={label}>
              <span>{label}</span>
              <b>{value}</b>
              {note && <small>{note}</small>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function openDetail(
  ctx: Ctx,
  detail: {
    title: string;
    sub?: string;
    icon: string;
    tone: string;
    wide?: boolean;
    avatarText?: string;
    avatarTone?: string;
    /** Chip status + statistik kartu ringkasan di atas kartu info. */
    chips?: ReactNode;
    stats?: DetailStat[];
    /** Kartu info dua kolom; bila kosong, `fields` jadi satu kartu.
        Kartu ber-`body` menampilkan isi bebas (mis. gambar bukti). */
    cards?: { title: string; rows: DetailField[]; wide?: boolean; body?: ReactNode }[];
    fields: DetailField[];
    note?: string;
    actions?: ReactNode;
    editLabel?: string;
    onEdit?: () => void;
    reopen?: (ctx: Ctx) => void;
  },
) {
  const cards = detail.cards && detail.cards.length > 0
    ? detail.cards
    : [{ title: "Detail", rows: detail.fields, wide: true }];
  ctx.open({
    title: detail.title,
    sub: detail.sub,
    icon: detail.icon,
    tone: detail.tone,
    wide: detail.wide,
    reopen: detail.reopen,
    body: null,
    render: () => ({
      title: detail.title,
      sub: detail.sub,
      avatarText: detail.avatarText,
      avatarTone: detail.avatarTone,
      body: (
        <div className="cd">
          <DetailSummary chips={detail.chips} stats={detail.stats} />
          <div className="cd-info-grid">
            {cards.map((card) => (
              <section
                key={card.title}
                className={`cd-card${card.wide || cards.length === 1 ? " cd-card-wide" : ""}`}
              >
                <h3>{card.title}</h3>
                {card.rows.length > 0 && (
                  <dl className="cd-rows">
                    {card.rows.map(([label, value]) => (
                      <div className="cd-row" key={label}>
                        <dt>{label}</dt>
                        <dd>{value === "" || value === null || value === undefined ? "—" : value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {card.body}
              </section>
            ))}
          </div>
          {detail.note && <p className="cd-note">{detail.note}</p>}
        </div>
      ),
      footer: (detail.actions || detail.onEdit) ? (
        <>
          {detail.onEdit && (
            <button className="btn" onClick={detail.onEdit}>
              <Icon name="pencil" size={16} /> {detail.editLabel ?? "Ubah"}
            </button>
          )}
          {detail.actions}
        </>
      ) : undefined,
    }),
  });
}

type PaymentProofResult = {
  hasProof: boolean;
  uploadedAt: string | null;
  /** Signed URL gambar asli — hanya untuk preview overlay/ukuran penuh. */
  url: string | null;
  /** Versi terkompres untuk tampilan di kartu; null bila gagal dibuat. */
  thumbnailUrl: string | null;
};

/** Foto bukti pembayaran — dipakai pesanan Ide Bisnis (kartu Pembeli)
    dan pembayaran aplikasi klien (kartu Pembayaran & asal outlet).
    Selalu tampil di semua status. Yang tampil di kartu adalah gambar
    terkompres; klik gambar membuka overlay gambar aslinya (signed URL
    berumur pendek) yang bisa zoom in/out. Belum ada bukti tampil
    kosong jujur. */
function PaymentProofField({
  hasProof,
  loadKey,
  initialUploadedAt = "",
  alt,
  subtitle,
  emptyText,
  load,
}: {
  hasProof: boolean;
  loadKey: string;
  initialUploadedAt?: string;
  alt: string;
  subtitle: (uploadedAt: string) => string;
  emptyText: string;
  load: () => Promise<PaymentProofResult>;
}) {
  const [url, setUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [uploadedAt, setUploadedAt] = useState(initialUploadedAt);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error" | "none">(
    hasProof ? "loading" : "none",
  );
  const [error, setError] = useState("");
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const clampZoom = (v: number) => Math.min(4, Math.max(0.5, Math.round(v * 4) / 4));

  useEffect(() => {
    if (!overlayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlayOpen(false);
      if (e.key === "+" || e.key === "=") setZoom((v) => clampZoom(v + 0.25));
      if (e.key === "-") setZoom((v) => clampZoom(v - 0.25));
      if (e.key === "0") setZoom(1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [overlayOpen]);

  useEffect(() => {
    if (!hasProof || !loadKey) return;
    let alive = true;
    setState("loading");
    setError("");
    load()
      .then((res) => {
        if (!alive) return;
        if (res.uploadedAt) setUploadedAt(res.uploadedAt);
        if (res.hasProof && res.url) {
          setUrl(res.url);
          setThumbnailUrl(res.thumbnailUrl || "");
          setState("ready");
        } else {
          setState("none");
        }
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(
          userErrorMessage(
            e,
            "Bukti pembayaran belum bisa dibuka. Periksa koneksi lalu coba lagi.",
          ),
        );
        setState("error");
      });
    return () => {
      alive = false;
    };
    // load berganti identitas tiap render; pemicunya cukup kunci barisnya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasProof, loadKey, attempt]);

  if (state === "none") {
    return (
      <div className="proof-empty">
        <span className="qico amber"><Icon name="receipt" /></span>
        <div>
          <b>Bukti pembayaran belum ada</b>
          <p>{emptyText}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="proof-field">
      <div className="proof-meta">
        {proofChip(hasProof)}
        {uploadedAt && <span>Diunggah {fmtDateTime(uploadedAt)}</span>}
      </div>
      {state === "loading" && (
        <p className="proof-note" role="status">Memuat bukti pembayaran…</p>
      )}
      {state === "error" && (
        <div className="proof-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="mini-btn"
            aria-label="Coba lagi membuka bukti pembayaran"
            onClick={() => setAttempt((v) => v + 1)}
          >
            <Icon name="restore" size={15} /> Coba lagi
          </button>
        </div>
      )}
      {state === "ready" && url && (
        <button
          type="button"
          className="proof-image"
          aria-haspopup="dialog"
          aria-label="Lihat bukti pembayaran ukuran asli"
          onClick={() => { setZoom(1); setOverlayOpen(true); }}
        >
          {/* Tampilan kartu: versi terkompres. Gambar asli baru dimuat
              saat preview overlay dibuka (atau ukuran penuh). Thumbnail
              gagal dimuat jatuh ke gambar asli, bukan gambar rusak. */}
          <img
            src={thumbnailUrl || url}
            alt={alt}
            onError={() => { if (thumbnailUrl) setThumbnailUrl(""); }}
          />
          <span className="proof-image-hint">
            <Icon name="expand" size={14} /> Klik untuk gambar asli
          </span>
        </button>
      )}
      {overlayOpen && url && (
        <div
          className="proof-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Bukti pembayaran ukuran asli"
          onClick={(e) => { if (e.target === e.currentTarget) setOverlayOpen(false); }}
        >
          <div className="proof-overlay-head">
            <div className="proof-overlay-title">
              <b>Bukti pembayaran</b>
              <span>{subtitle(uploadedAt)}</span>
            </div>
            <div className="proof-overlay-tools">
              <span className="proof-zoom" role="group" aria-label="Zoom gambar bukti pembayaran">
                <button
                  type="button"
                  className="proof-tool-btn"
                  aria-label="Zoom out bukti pembayaran"
                  disabled={zoom <= 0.5}
                  onClick={() => setZoom((v) => clampZoom(v - 0.25))}
                >
                  <Icon name="minus" size={16} />
                </button>
                <button
                  type="button"
                  className="proof-tool-btn proof-zoom-level"
                  aria-label="Atur zoom bukti pembayaran ke pas layar"
                  onClick={() => setZoom(1)}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  className="proof-tool-btn"
                  aria-label="Zoom in bukti pembayaran"
                  disabled={zoom >= 4}
                  onClick={() => setZoom((v) => clampZoom(v + 0.25))}
                >
                  <Icon name="plus" size={16} />
                </button>
              </span>
              <a
                className="proof-tool-btn proof-tool-link"
                href={url}
                target="_blank"
                rel="noreferrer"
                aria-label="Buka bukti pembayaran ukuran penuh di tab baru"
              >
                <Icon name="external" size={15} /> Ukuran penuh
              </a>
              <button
                type="button"
                className="proof-tool-btn"
                aria-label="Tutup overlay bukti pembayaran"
                autoFocus
                onClick={() => setOverlayOpen(false)}
              >
                <Icon name="x" size={17} />
              </button>
            </div>
          </div>
          <div
            className="proof-overlay-stage"
            onClick={(e) => { if (e.target === e.currentTarget) setOverlayOpen(false); }}
          >
            <div
              className="proof-overlay-canvas"
              style={{ width: `${zoom * 100}%` }}
            >
              <img
                src={url}
                alt={alt}
                className={zoom > 1 ? "zoomed" : zoom < 1 ? "shrunk" : ""}
                onClick={() => setZoom((v) => (v === 1 ? 2 : 1))}
              />
            </div>
          </div>
          <p className="proof-overlay-note">
            Klik gambar untuk zoom in/out, atau pakai tombol − / + di atas.
          </p>
        </div>
      )}
    </div>
  );
}

function OrderProofField({ order }: { order: Row }) {
  return (
    <PaymentProofField
      hasProof={orderHasProof(order)}
      loadKey={s(order.id)}
      initialUploadedAt={s(order.proof_uploaded_at)}
      alt={`Bukti pembayaran pesanan ${displayName(order.blueprint_slug)} dari ${s(order.buyer_name) || "pembeli"}`}
      subtitle={(uploadedAt) =>
        `${s(order.buyer_name) || "Pembeli"}${uploadedAt ? ` · Diunggah ${fmtDateTime(uploadedAt)}` : ""}`}
      emptyText="Pembeli belum mengunggah bukti pembayaran untuk pesanan ini. Begitu diunggah, gambarnya tampil di sini untuk diperiksa."
      load={() => api.orderPaymentProof({ orderId: s(order.id) })}
    />
  );
}

/** Foto bukti pembayaran aplikasi klien (clients.bukti_url). */
function ClientProofField({ client }: { client: Row }) {
  const name = s(client.nama_usaha) || s(client.nama_pemilik) || "Klien";
  const app = titleCase(s(client.app_type));
  return (
    <PaymentProofField
      hasProof={clientHasProof(client)}
      loadKey={s(client.id)}
      alt={`Bukti pembayaran aplikasi ${app || "KasirSolo"} dari ${name}`}
      subtitle={() =>
        [name, app, s(client.nama_pembayar) ? `Pembayar ${s(client.nama_pembayar)}` : ""]
          .filter(Boolean).join(" · ")}
      emptyText="Klien belum mengirim foto bukti pembayaran aplikasi ini. Begitu dikirim dari aplikasi, gambarnya tampil di sini untuk diperiksa."
      load={() => api.clientPaymentProof({ clientId: s(client.id) })}
    />
  );
}

function openOrderDetail(ctx: Ctx, o: Row, opts?: { allowReject?: boolean }) {
  openDetail(ctx, {
    title: `Pesanan ${displayName(o.blueprint_slug)}`,
    sub: `${s(o.buyer_name) || "Pembeli"} · ${fmtDateTime(o.created_at)}`,
    icon: "wallet",
    tone: "green",
    wide: true,
    chips: (
      <>
        {statusChip(s(o.status))}
        <span className="chip grey">Paket {displayName(o.package_key)}</span>
        <span className="chip blue">{displayName(o.payment_method)}</span>
        {orderProofChip(o)}
      </>
    ),
    stats: [
      ["Nominal", rp(o.amount), displayName(o.payment_method)],
      ["Status", statusLabel(o.status), orderHasProof(o) ? "Bukti pembayaran masuk" : "Bukti pembayaran belum ada"],
      ["Paket", displayName(o.package_key), displayName(o.blueprint_slug)],
      ["Tanggal pesanan", fmtDate(o.created_at), fmtDateTime(o.created_at)],
    ],
    cards: [
      {
        title: "Pembeli",
        rows: [
          ["Nama pembeli", s(o.buyer_name)],
          ["WhatsApp pembeli", <span className="mono" key="wa">{s(o.buyer_wa) || "—"}</span>],
          ["Kode referral", s(o.referral_code)],
        ],
        /* Bukti pembayaran di area kosong bawah data pembeli (kolom
           kiri), bukan kartu lebar terpisah di bawah kedua kartu. */
        body: (
          <div className="proof-section">
            <h3>Bukti pembayaran</h3>
            <OrderProofField order={o} />
          </div>
        ),
      },
      {
        title: "Pesanan & pembayaran",
        rows: [
          ["Blueprint", displayName(o.blueprint_slug)],
          ["Paket", displayName(o.package_key)],
          ["Nominal", rp(o.amount)],
          ["Metode pembayaran", displayName(o.payment_method)],
          ["Status", statusChip(s(o.status))],
          ["Bukti pembayaran", orderHasProof(o)
            ? `Sudah masuk${s(o.proof_uploaded_at) ? ` · ${fmtDateTime(o.proof_uploaded_at)}` : ""}`
            : "Belum ada"],
          ["Tanggal pesanan", fmtDateTime(o.created_at)],
          ["Tanggal verifikasi", verifiedText(o.verified_at)],
          ...(s(o.verified_at)
            ? [["Bulan tier", new Date(s(o.verified_at)).toLocaleDateString("id-ID", {
                month: "long", year: "numeric", timeZone: "Asia/Jakarta",
              })] as DetailField]
            : []),
        ],
      },
      ...(s(o.note)
        ? [{ title: "Catatan", wide: true, rows: [["Catatan", s(o.note)] as DetailField] }]
        : []),
    ],
    fields: [],
    actions: (
      <>
        {s(o.status) !== "terverifikasi" && (
          <QuickCrudButton entity="order" row={o}
            data={{ status: "terverifikasi", verified_at: new Date().toISOString() }}
            label="Verifikasi" tone="green" onDone={ctx.close} />
        )}
        {opts?.allowReject && s(o.status) !== "ditolak" && (
          <QuickCrudButton entity="order" row={o} data={{ status: "ditolak" }}
            label="Tolak" tone="danger" onDone={ctx.close} />
        )}
      </>
    ),
    editLabel: "Ubah pesanan",
    onEdit: () => ctx.crud(orderConfig(), o),
    reopen: (fresh) => openOrderDetail(fresh, freshRow(fresh, "ide_bisnis_orders", o), opts),
  });
}

function openLicenseDetail(ctx: Ctx, l: Row, product?: Row) {
  const deviceCount = rows(ctx.data, "license_devices")
    .filter((x) => s(x.license_id) === s(l.id)).length;
  openDetail(ctx, {
    title: `Lisensi ${product ? s(product.name) : titleCase(s(l.app_type) || "aplikasi")}`,
    sub: `${titleCase(s(l.plan) || "Lisensi")} · ${statusLabel(l.status)}`,
    icon: "key",
    tone: "blue",
    wide: true,
    chips: (
      <>
        {statusChip(s(l.status))}
        <span className="chip blue">{titleCase(s(l.app_type))}</span>
        <span className="chip grey">Paket {titleCase(s(l.plan) || "—")}</span>
        {s(l.current_serial_masked) && (
          <span className="chip grey mono">Serial {s(l.current_serial_masked)}</span>
        )}
      </>
    ),
    stats: [
      ["Status", statusLabel(l.status), titleCase(s(l.plan) || "Lisensi")],
      ["Perangkat terhubung", `${num(deviceCount)} perangkat`,
        l.max_devices === null || l.max_devices === undefined
          ? undefined : `Maksimum ${num(n(l.max_devices))}`],
      ["Berakhir pada", fmtDate(l.expires_at), s(l.expires_at) ? undefined : "Tanpa tanggal berakhir"],
      ["Terdaftar sejak", fmtDate(l.created_at), titleCase(s(l.app_type))],
    ],
    cards: [
      {
        title: "Lisensi",
        rows: [
          ["Aplikasi", product ? s(product.name) : titleCase(s(l.app_type))],
          ["Kode aplikasi", <span className="mono" key="app">{s(l.app_type) || "—"}</span>],
          ["Paket lisensi", titleCase(s(l.plan))],
          ["Status", statusChip(s(l.status))],
          ["Serial tersamar", <span className="mono" key="serial">{s(l.current_serial_masked) || "—"}</span>],
        ],
      },
      {
        title: "Outlet & perangkat",
        rows: [
          ["Outlet / referensi", s(l.outlet_ref) || "Belum terhubung ke outlet"],
          ["Perangkat terhubung", `${num(deviceCount)} perangkat`],
          ["Maksimum perangkat", l.max_devices === null || l.max_devices === undefined ? "" : num(n(l.max_devices))],
          ["Berakhir pada", fmtDate(l.expires_at)],
          ["Terdaftar sejak", fmtDate(l.created_at)],
        ],
      },
    ],
    fields: [],
    editLabel: "Ubah lisensi",
    onEdit: () => ctx.crud(licenseConfig(product), l),
    reopen: (fresh) => openLicenseDetail(
      fresh,
      freshRow(fresh, "licenses", l),
      product ? freshRow(fresh, "products", product) : undefined,
    ),
  });
}

function openPromoDetail(ctx: Ctx, promo: Row) {
  const discount = promo.discount_value === null || promo.discount_value === undefined
    ? "—"
    : s(promo.discount_type) === "nominal"
      ? rp(promo.discount_value)
      : `${num(n(promo.discount_value))}%`;
  openDetail(ctx, {
    title: itemTitle(promo, "Promo Ide Bisnis"),
    sub: s(promo.code) ? `Kode ${s(promo.code)}` : "Promo Ide Bisnis",
    icon: "wallet",
    tone: "amber",
    wide: true,
    chips: (
      <>
        {s(promo.status) ? statusChip(s(promo.status)) : <span className="chip grey">Tanpa status</span>}
        <span className="chip amber">Diskon {discount}</span>
        {s(promo.code) && <span className="chip grey mono">{s(promo.code)}</span>}
      </>
    ),
    stats: [
      ["Nilai diskon", discount, titleCase(s(promo.discount_type) || "Diskon")],
      ["Status", statusLabel(promo.status), s(promo.code) ? `Kode ${s(promo.code)}` : undefined],
      ["Mulai", fmtDate(promo.starts_at), undefined],
      ["Berakhir", fmtDate(promo.ends_at), undefined],
    ],
    cards: [
      {
        title: "Promo",
        rows: [
          ["Nama promo", s(promo.name)],
          ["Kode promo", <span className="mono" key="kode">{s(promo.code) || "—"}</span>],
          ["Status", s(promo.status) ? statusChip(s(promo.status)) : ""],
        ],
      },
      {
        title: "Diskon & masa berlaku",
        rows: [
          ["Jenis diskon", titleCase(s(promo.discount_type))],
          ["Nilai diskon", discount],
          ["Mulai", fmtDate(promo.starts_at)],
          ["Berakhir", fmtDate(promo.ends_at)],
        ],
      },
      ...(s(promo.description)
        ? [{ title: "Keterangan", wide: true, rows: [["Keterangan", s(promo.description)] as DetailField] }]
        : []),
    ],
    fields: [],
    editLabel: "Ubah kode",
    onEdit: () => ctx.crud(universalCodeConfig(null, "promo"), promo),
    reopen: (fresh) => openPromoDetail(fresh, freshRow(fresh, "ide_bisnis_promos", promo)),
  });
}

function openPayoutDetail(ctx: Ctx, p: Row) {
  openDetail(ctx, {
    title: `Pencairan ${rp(p.amount_rupiah)}`,
    sub: `${s(p.bank_name) || "Bank belum tercatat"} · ${fmtDate(p.created_at)}`,
    icon: "wallet",
    tone: "amber",
    fields: [
      ["Nominal pencairan", rp(p.amount_rupiah)],
      ["Bank tujuan", s(p.bank_name)],
      ["Jenis pencairan", s(p.payout_type) === "beli_lisensi" ? "Beli lisensi" : titleCase(s(p.payout_type))],
      ["Status", statusChip(s(p.status))],
      ["Catatan admin", s(p.admin_note)],
      ["Tanggal permintaan", fmtDateTime(p.created_at)],
      ["Tanggal verifikasi", verifiedText(p.processed_at)],
      ["Tanggal dibayar", s(p.paid_at) ? fmtDateTime(p.paid_at) : "Belum dibayar"],
    ],
    actions: s(p.status) !== "paid" ? (
      <QuickCrudButton entity="payout" row={p}
        data={{ status: "paid", paid_at: new Date().toISOString() }}
        label="Tandai dibayar" tone="green" onDone={ctx.close} />
    ) : undefined,
    editLabel: "Ubah pencairan",
    onEdit: () => ctx.crud(payoutConfig(), p),
    reopen: (fresh) => openPayoutDetail(fresh, freshRow(fresh, "payout_requests", p)),
  });
}

function openCodeDetail(ctx: Ctx, c: Row) {
  openDetail(ctx, {
    title: `Kode ${s(c.code_masked) || "diskon & referral"}`,
    sub: `${titleCase(s(c.kind))} · ${titleCase(s(c.app_type) || "semua aplikasi")}`,
    icon: "key",
    tone: "orange",
    fields: [
      ["Kode", <span className="mono" key="kode">{s(c.code_masked) || "—"}</span>],
      ["Jenis kode", titleCase(s(c.kind))],
      ["Aplikasi", s(c.app_type) ? titleCase(s(c.app_type)) : "Semua aplikasi"],
      ["Jenis diskon", titleCase(s(c.discount_type))],
      ["Nilai diskon", c.discount_value === null || c.discount_value === undefined ? "" : num(n(c.discount_value))],
      ["Terpakai", `${num(n(c.discount_used_count) + n(c.redeem_used_count))}×`],
      ["Maksimum pemakaian", c.discount_max_uses === null || c.discount_max_uses === undefined ? "" : num(n(c.discount_max_uses))],
      ["Paket yang diberikan", s(c.grant_plan)],
      ["Status", statusChip(s(c.status))],
      ["Berakhir pada", fmtDate(c.expires_at)],
    ],
    editLabel: "Ubah kode",
    onEdit: () => ctx.crud(universalCodeConfig(null, "code"), c),
    reopen: (fresh) => openCodeDetail(fresh, freshRow(fresh, "license_codes", c)),
  });
}

function openAgentTaskDetail(ctx: Ctx, t: Row) {
  openDetail(ctx, {
    title: `${s(t.agent) || "Agent"} · ${s(t.tipe) || "Tugas"}`,
    sub: `Prioritas ${s(t.priority) || "normal"} · ${fmtDateTime(t.created_at)}`,
    icon: "agent",
    tone: "blue",
    wide: true,
    fields: [
      ["Agent", s(t.agent)],
      ["Jenis tugas", s(t.tipe)],
      ["Status", statusChip(s(t.status))],
      ["Prioritas", titleCase(s(t.priority))],
      ["Percobaan", `${num(n(t.attempts))} dari ${num(n(t.max_attempts))}`],
      ["Catatan kendala", s(t.last_error)],
      ["Dibuat", fmtDateTime(t.created_at)],
      ["Selesai", fmtDateTime(t.finished_at)],
    ],
    actions: s(t.status) !== "done" ? (
      <QuickCrudButton entity="agentTask" row={t}
        data={{ status: "done", finished_at: new Date().toISOString() }}
        label="Selesai" tone="green" onDone={ctx.close} />
    ) : undefined,
    editLabel: "Ubah tugas",
    onEdit: () => ctx.crud(agentTaskConfig(), t),
    reopen: (fresh) => openAgentTaskDetail(fresh, freshRow(fresh, "agent_tasks", t)),
  });
}

function openMaterialDetail(ctx: Ctx, m: Row) {
  openDetail(ctx, {
    title: s(m.judul) || "Bank materi",
    sub: `${s(m.kategori) || "Tanpa kategori"} · ${s(m.platform) || "Platform belum tercatat"}`,
    icon: "konten",
    tone: "green",
    wide: true,
    fields: [
      ["Judul materi", s(m.judul)],
      ["Kategori", s(m.kategori)],
      ["Platform", s(m.platform)],
      ["Status pakai", m.dipakai === true
        ? <span className="chip green" key="dipakai">Dipakai</span>
        : <span className="chip grey" key="dipakai">Belum dipakai</span>],
      ["Isi materi", s(m.isi) || s(m.konten) || s(m.deskripsi)],
      ["Dibuat", fmtDateTime(m.created_at)],
    ],
    actions: (
      <QuickCrudButton entity="material" row={m} data={{ dipakai: m.dipakai !== true }}
        label={m.dipakai === true ? "Tandai belum dipakai" : "Tandai dipakai"}
        onDone={ctx.close} />
    ),
    editLabel: "Ubah materi",
    onEdit: () => ctx.crud(materialConfig(), m),
    reopen: (fresh) => openMaterialDetail(fresh, freshRow(fresh, "content_materials", m)),
  });
}

function openEmployeeDetail(ctx: Ctx, employee: Row) {
  openDetail(ctx, {
    title: s(employee.nama) || "Pegawai",
    sub: `${s(employee.jabatan) || "Jabatan belum tercatat"}${s(employee.departemen) ? ` · ${s(employee.departemen)}` : ""}`,
    icon: "pegawai",
    tone: "blue",
    fields: [
      ["Nama pegawai", s(employee.nama)],
      ["Jabatan", s(employee.jabatan)],
      ["Departemen", s(employee.departemen)],
      ["Peran akses Control", titleCase(s(employee.peran) || "operator")],
      ["WhatsApp", <span className="mono" key="wa">{s(employee.no_whatsapp) || "—"}</span>],
      ["Email", s(employee.email)],
      ["Status", statusChip(s(employee.status) || "aktif")],
      ["Tanggal mulai", fmtDate(employee.tanggal_mulai)],
      ["Catatan", s(employee.catatan)],
    ],
    editLabel: "Ubah pegawai",
    onEdit: () => ctx.crud(employeeConfig(), employee),
    reopen: (fresh) => openEmployeeDetail(fresh, freshRow(fresh, "employees", employee)),
  });
}

function openJobDetail(ctx: Ctx, job: Row) {
  openDetail(ctx, {
    title: s(job.judul) || "Lowongan",
    sub: [s(job.departemen), s(job.lokasi), displayName(job.tipe)].filter(Boolean).join(" · "),
    icon: "pegawai",
    tone: "amber",
    fields: [
      ["Judul lowongan", s(job.judul)],
      ["Departemen", s(job.departemen)],
      ["Lokasi kerja", s(job.lokasi)],
      ["Jenis pekerjaan", displayName(job.tipe)],
      ["Status", statusChip(s(job.status))],
      ["Deskripsi pekerjaan", s(job.deskripsi)],
    ],
    editLabel: "Ubah lowongan",
    onEdit: () => ctx.crud(jobOpeningConfig(), job),
    reopen: (fresh) => openJobDetail(fresh, freshRow(fresh, "job_openings", job)),
  });
}

function openCandidateDetail(ctx: Ctx, candidate: Row) {
  openDetail(ctx, {
    title: s(candidate.nama) || "Kandidat",
    sub: s(candidate.posisi) || "Posisi belum tercatat",
    icon: "klien",
    tone: "green",
    fields: [
      ["Nama kandidat", s(candidate.nama)],
      ["Posisi dilamar", s(candidate.posisi)],
      ["WhatsApp", <span className="mono" key="wa">{s(candidate.no_whatsapp) || "—"}</span>],
      ["Email", s(candidate.email)],
      ["Tahap rekrutmen", statusChip(s(candidate.status))],
      ["Catatan penilaian", s(candidate.catatan)],
    ],
    editLabel: "Ubah kandidat",
    onEdit: () => ctx.crud(candidateConfig(), candidate),
    reopen: (fresh) => openCandidateDetail(fresh, freshRow(fresh, "candidates", candidate)),
  });
}

function openInboxDetail(ctx: Ctx, message: Row) {
  openDetail(ctx, {
    title: s(message.subjek) || "Pesan masuk",
    sub: `${s(message.nama) || "Pengirim"} · ${fmtDateTime(message.created_at)}`,
    icon: "kontak",
    tone: "blue",
    wide: true,
    fields: [
      ["Nama pengirim", s(message.nama)],
      ["WhatsApp", <span className="mono" key="wa">{s(message.no_whatsapp) || "—"}</span>],
      ["Email", s(message.email)],
      ["Subjek pesan", s(message.subjek)],
      ["Isi pesan", s(message.pesan)],
      ["Status tindak lanjut", statusChip(s(message.status) || "baru")],
      ["Sumber pesan", s(message.sumber)],
      ["Masuk", fmtDateTime(message.created_at)],
    ],
    actions: s(message.status) !== "selesai" ? (
      <QuickCrudButton entity="inboxMessage" row={message} data={{ status: "selesai" }}
        label="Selesai" tone="green" onDone={ctx.close} />
    ) : undefined,
    editLabel: "Ubah pesan",
    onEdit: () => ctx.crud(inboxConfig(), message),
    reopen: (fresh) => openInboxDetail(fresh, freshRow(fresh, "contact_messages", message)),
  });
}

function openWaDetail(ctx: Ctx, m: Row) {
  openDetail(ctx, {
    title: "Pesan WhatsApp",
    sub: fmtDateTime(m.created_at),
    icon: "wa",
    tone: "green",
    wide: true,
    fields: [
      ["Isi pesan", <span key="isi" style={{ whiteSpace: "pre-wrap" }}>{s(m.message_text) || "—"}</span>],
      ["Nomor tujuan", <span className="mono" key="nomor">{s(m.phone_e164) || s(m.nomor_wa) || "—"}</span>],
      ["Sumber", s(m.source)],
      ["Status", s(m.status) ? statusChip(s(m.status)) : ""],
      ["Terkirim", fmtDateTime(m.created_at)],
    ],
  });
}

function openOutreachDetail(ctx: Ctx, o: Row, msgs: Row[]) {
  ctx.open({
    title: s(o.nama) || "Kontak outreach",
    sub: `${s(o.kategori) || "Tanpa kategori"} · ${s(o.nomor_wa)}`,
    icon: "send", tone: "amber",
    body: (
      <div>
        <dl className="kv">
          <dt>Status</dt><dd>{statusLabel(o.status)}</dd>
          <dt>Alamat</dt><dd>{s(o.alamat) || "—"}</dd>
          <dt>Tindak lanjut</dt><dd>{num(n(o.sent_count))}× · terakhir {fmtDateTime(o.last_contact_at)}</dd>
          <dt>Sumber kontak</dt><dd>{s(o.source) || "—"}</dd>
          <dt>Catatan</dt><dd>{s(o.catatan) || "—"}</dd>
          <dt>Terdaftar sejak</dt><dd>{fmtDate(o.created_at)}</dd>
        </dl>
        <h3>Riwayat WhatsApp ({msgs.length})</h3>
        {msgs.length === 0
          ? <p style={{ color: "var(--muted)" }}>Belum ada pesan tercatat untuk kontak ini.</p>
          : <Paged items={msgs} label="pesan WhatsApp">
              {(pageItems) => pageItems.map((m) => (
              <button key={s(m.id)} type="button" className="row-item"
                aria-label="Lihat detail pesan WhatsApp"
                onClick={() => openWaDetail(ctx, m)}>
                <span className="qico green"><Icon name="wa" /></span>
                <span className="row-main"><b style={{ whiteSpace: "normal" }}>{s(m.message_text)}</b>
                  <span>{fmtDateTime(m.created_at)} · {s(m.source)}</span></span>
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>}
      </div>
    ),
    footer: (
      <>
        <button className="btn" onClick={() => ctx.crud(outreachConfig(), o)}>Ubah kontak</button>
        {s(o.status) !== "terkirim" && (
          <OutreachSentButton row={o} onDone={ctx.close} />
        )}
      </>
    ),
    reopen: (fresh) => {
      const row = freshRow(fresh, "outreach_contacts", o);
      openOutreachDetail(
        fresh,
        row,
        rows(fresh.data, "outreach_whatsapp_messages")
          .filter((m) => s(m.outreach_contact_id) === s(row.id)),
      );
    },
  });
}

/* ---------- Analitik ---------- */
function Analitik({ ctx }: { ctx: Ctx }) {
  const [range, setRange] = useState<7 | 30>(30);
  const d = ctx.data;
  const products = rows(d, "products");
  const clients = rows(d, "clients");
  const licenses = rows(d, "licenses");
  const orders = rows(d, "ide_bisnis_orders");
  const outreach = rows(d, "outreach_contacts");
  const drafts = rows(d, "agent_outputs").filter((r) => s(r.status) === "draft");
  const pendingOrders = orders.filter((r) =>
    ["menunggu_pembayaran", "menunggu_verifikasi"].includes(s(r.status)));
  const leadBelum = outreach.filter((r) => s(r.status) === "belum");
  const klienAktif = clients.filter((r) => s(r.status) === "aktif" || s(r.license_status) === "aktif");
  const produkTampil = products.filter((r) => r.visible !== false && r.active !== false);

  const trend = useMemo(() => {
    const days: { label: string; klien: number; lisensi: number }[] = [];
    const now = new Date();
    for (let i = range - 1; i >= 0; i--) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = day.toDateString();
      const inDay = (v: unknown) => {
        const t = new Date(s(v));
        return !Number.isNaN(t.getTime()) && t.toDateString() === key;
      };
      days.push({
        label: day.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
        klien: clients.filter((r) => inDay(r.created_at)).length,
        lisensi: licenses.filter((r) => inDay(r.created_at)).length,
      });
    }
    return days;
  }, [range, clients, licenses]);
  const maxTrend = Math.max(1, ...trend.map((t) => Math.max(t.klien, t.lisensi)));
  const line = (pick: (t: (typeof trend)[number]) => number) =>
    trend.map((t, i) => `${(i / Math.max(1, trend.length - 1)) * 560 + 20},${190 - (pick(t) / maxTrend) * 160}`).join(" ");

  const perApp = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of clients) map.set(s(c.app_type) || "lainnya", (map.get(s(c.app_type) || "lainnya") ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [clients]);
  const kategori = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of outreach) map.set(s(o.kategori) || "Tanpa kategori", (map.get(s(o.kategori) || "Tanpa kategori") ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [outreach]);

  const perhatian: { icon: string; tone: string; title: string; sub: string; chip: string; chipTone: string; view: View }[] = [];
  if (pendingOrders.length)
    perhatian.push({ icon: "check", tone: "red", title: `${pendingOrders.length} pesanan Ide Bisnis perlu ditindaklanjuti`, sub: pendingOrders.map((o) => `${s(o.buyer_name) || "Pembeli"} · ${displayName(o.blueprint_slug)} · ${rp(o.amount)}`).join(" · "), chip: "Prioritas", chipTone: "red", view: "klien" });
  if (drafts.length)
    perhatian.push({ icon: "agent", tone: "blue", title: `${drafts.length} draft Agent AI menunggu tinjauan`, sub: "Setujui atau revisi sebelum draft digunakan.", chip: "Tinjau", chipTone: "blue", view: "agent" });
  if (leadBelum.length)
    perhatian.push({ icon: "send", tone: "amber", title: `${num(leadBelum.length)} calon klien belum dihubungi`, sub: `${num(outreach.length - leadBelum.length)} dari ${num(outreach.length)} kontak outreach sudah ditindaklanjuti.`, chip: "Outreach", chipTone: "amber", view: "klien" });
  const aiProviders = settingValue(d, "ai_providers");
  const aiAktif = arr(aiProviders).some((p) => (p as Row).aktif === true && (p as Row).apiKeyConfigured === true);
  perhatian.push({
    icon: "agent", tone: aiAktif ? "green" : "amber",
    title: aiAktif ? "Otak AI Global aktif" : "Otak AI Global belum aktif",
    sub: aiAktif ? `${arr(aiProviders).length} layanan AI siap digunakan sebagai jalur utama dan cadangan.` : "Sambungkan layanan AI di Pengaturan agar Agent AI bisa bekerja.",
    chip: "Pengaturan", chipTone: aiAktif ? "green" : "amber", view: "pengaturan",
  });

  return (
    <>
      <div className="strip">
        <div className="strip-ico"><Icon name="info" /></div>
        <div>
          <b>Ringkasan terbaru.</b> {num(products.length)} produk · {num(clients.length)} klien ·{" "}
          {num(rows(d, "crm_contacts").length)} kontak klien &amp; mitra · {num(outreach.length)} outreach ·{" "}
          {num(licenses.length)} lisensi — diperbarui {fmtDateTime(d.fetchedAt)}.{" "}
          <span className={`chip ${d.ok ? "green" : "amber"}`}>{d.ok ? "Data terbaru" : "Data belum lengkap"}</span>
        </div>
      </div>

      <div className="kpi-grid">
        <button className="kpi" style={{ "--kpi-c": "var(--accent)" } as React.CSSProperties} onClick={() => ctx.go("katalog")}>
          <span className="k-label"><span className="k-dot" />Produk tampil</span>
          <div className="k-num">{num(produkTampil.length)}</div>
          <span className="k-note info">dari {num(products.length)} produk katalog</span>
        </button>
        <button className="kpi" style={{ "--kpi-c": "var(--green)" } as React.CSSProperties} onClick={() => ctx.go("klien")}>
          <span className="k-label"><span className="k-dot" />Klien aktif</span>
          <div className="k-num">{num(klienAktif.length)}</div>
          <span className="k-note">dari {num(clients.length)} klien tercatat</span>
        </button>
        <button className="kpi" style={{ "--kpi-c": "var(--blue)" } as React.CSSProperties} onClick={() => ctx.go("katalog")}>
          <span className="k-label"><span className="k-dot" />Lisensi aktif</span>
          <div className="k-num">{num(licenses.filter((r) => s(r.status) === "active").length)}</div>
          <span className="k-note info">{num(rows(d, "license_devices").length)} perangkat terdaftar</span>
        </button>
        <button className="kpi" style={{ "--kpi-c": "var(--amber)" } as React.CSSProperties} onClick={() => ctx.go("klien")}>
          <span className="k-label"><span className="k-dot" />Pesanan menunggu</span>
          <div className="k-num">{num(pendingOrders.length)}</div>
          <span className="k-note warn">{pendingOrders.length > 0 ? "Perlu verifikasi" : "Antrean bersih"}</span>
        </button>
        <button className="kpi" style={{ "--kpi-c": "var(--red)" } as React.CSSProperties} onClick={() => ctx.go("klien")}>
          <span className="k-label"><span className="k-dot" />Calon klien belum dihubungi</span>
          <div className="k-num">{num(leadBelum.length)}</div>
          <span className="k-note warn">dari {num(outreach.length)} kontak outreach</span>
        </button>
      </div>

      <div className="grid-2">
        <div>
          <section className="card">
            <div className="card-head">
              <div><h2>Pertumbuhan klien & lisensi</h2><div className="card-sub">Perbandingan klien baru dan lisensi yang diterbitkan.</div></div>
              <div className="spacer seg" role="group" aria-label="Rentang tren">
                <button className={range === 7 ? "on" : ""} onClick={() => setRange(7)}>7 hari</button>
                <button className={range === 30 ? "on" : ""} onClick={() => setRange(30)}>30 hari</button>
              </div>
            </div>
            <svg viewBox="0 0 600 215" style={{ width: "100%", height: "auto" }} role="img"
              aria-label={`Tren ${range} hari: ${trend.reduce((a, t) => a + t.klien, 0)} klien baru, ${trend.reduce((a, t) => a + t.lisensi, 0)} lisensi terbit`}>
              {[30, 80, 130, 190].map((y) => (
                <line key={y} x1="20" x2="580" y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
              ))}
              <polyline points={line((t) => t.klien)} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
              <polyline points={line((t) => t.lisensi)} fill="none" stroke="var(--blue)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
              <text x="20" y="212" fontSize="11" fill="var(--muted)">{trend[0]?.label}</text>
              <text x="580" y="212" fontSize="11" fill="var(--muted)" textAnchor="end">{trend[trend.length - 1]?.label}</text>
            </svg>
            <div style={{ display: "flex", gap: 16, fontSize: 12.5, color: "var(--muted)", fontWeight: 700 }}>
              <span><span className="chip orange">●</span> Klien baru ({trend.reduce((a, t) => a + t.klien, 0)})</span>
              <span><span className="chip blue">●</span> Lisensi terbit ({trend.reduce((a, t) => a + t.lisensi, 0)})</span>
            </div>
          </section>

          <section className="card">
            <div className="card-head"><div><h2>Klien per aplikasi</h2><div className="card-sub">{num(clients.length)} klien tercatat di seluruh aplikasi KasirSolo.</div></div></div>
            {perApp.length === 0 ? <Empty title="Belum ada klien" text="Klien yang terdaftar akan tampil di sini berdasarkan aplikasinya." /> :
              <Paged items={perApp} label="aplikasi">
                {(pageItems) => pageItems.map(([app, count]) => (
                <div className="bar-row" key={app}>
                  <span style={{ fontWeight: 700 }}>{titleCase(app)}</span>
                  <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(count / Math.max(1, clients.length)) * 100}%` }} /></span>
                  <b style={{ textAlign: "right" }}>{num(count)}</b>
                </div>
                ))}
              </Paged>}
          </section>

          <section className="card">
            <div className="card-head"><div><h2>Outreach per kategori</h2><div className="card-sub">{num(outreach.length)} kontak outreach · {num(leadBelum.length)} belum dihubungi.</div></div></div>
            <Paged items={kategori} label="kategori">
              {(pageItems) => pageItems.map(([kat, count]) => (
              <div className="bar-row" key={kat}>
                <span style={{ fontWeight: 700 }}>{kat}</span>
                <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(count / Math.max(1, outreach.length)) * 100}%` }} /></span>
                <b style={{ textAlign: "right" }}>{num(count)}</b>
              </div>
              ))}
            </Paged>
          </section>
        </div>

        <section className="card">
          <div className="card-head"><div><h2>Perlu tindakan</h2><div className="card-sub">Prioritas kerja yang perlu diselesaikan lebih dulu.</div></div></div>
          <Paged items={perhatian} label="prioritas">
            {(pageItems, offset) => pageItems.map((p, i) => (
            <button key={offset + i} className="row-item" onClick={() => ctx.go(p.view)}>
              <span className={`qico ${p.tone}`}><Icon name={p.icon} /></span>
              <span className="row-main"><b style={{ whiteSpace: "normal" }}>{p.title}</b>
                <span style={{ whiteSpace: "normal" }}>{p.sub}</span></span>
              <span className={`chip ${p.chipTone}`}>{p.chip}</span>
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
            ))}
          </Paged>
          <div style={{ borderTop: "1px solid var(--line)", paddingTop: 13, marginTop: 4, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
            Mitra aktif <b style={{ color: "var(--ink)" }}>{num(rows(d, "referral_partners").filter((r) => s(r.status) === "aktif").length)}</b> ·
            Akun Kasol <b style={{ color: "var(--ink)" }}>{num(rows(d, "global_identities").length)}</b> ·
            Kode diskon/lisensi <b style={{ color: "var(--ink)" }}>{num(rows(d, "license_codes").length)}</b> ·
            Bank materi <b style={{ color: "var(--ink)" }}>{num(rows(d, "content_materials").length)}</b>
          </div>
        </section>
      </div>
    </>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return <div className="empty"><b>{title}</b><p>{text}</p></div>;
}

function readableValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Ya" : "Tidak";
  if (Array.isArray(v)) return `${v.length} item`;
  if (typeof v === "object") return `${Object.keys(v).length} pengaturan`;
  return s(v);
}

function itemTitle(item: unknown, fallback: string): string {
  if (!item || typeof item !== "object") return readableValue(item);
  const row = item as Row;
  return s(row.name) || s(row.title) || s(row.label) || s(row.heading) || s(row.id) || s(row.key) || fallback;
}

function itemSummary(item: unknown): string {
  if (!item || typeof item !== "object") return "";
  const row = item as Row;
  const preferred = ["desc", "description", "subtitle", "tagline", "category", "status", "price_label", "price"]
    .map((key) => readableValue(row[key]))
    .filter((value) => value !== "—");
  if (preferred.length > 0) return preferred.slice(0, 3).join(" · ");
  return Object.entries(row)
    .filter(([key]) => !["id", "created_at", "updated_at"].includes(key))
    .slice(0, 3)
    .map(([key, value]) => `${titleCase(key)}: ${readableValue(value)}`)
    .join(" · ");
}

function ContentDetail({ ctx, value }: { ctx: Ctx; value: unknown }) {
  if (Array.isArray(value)) {
    if (value.length === 0) return <Empty title="Bagian ini masih kosong" text="Item yang ditambahkan akan tampil di sini." />;
    return (
      <div>
        <Paged items={value} label="item konten">
          {(pageItems, offset) => pageItems.map((item, i) => (
          <button key={offset + i} type="button" className="row-item"
            aria-label={`Lihat detail ${itemTitle(item, `Item ${offset + i + 1}`)}`}
            onClick={() => openDetail(ctx, {
              title: itemTitle(item, `Item ${offset + i + 1}`),
              sub: "Bagian konten publik",
              icon: "konten", tone: "green", wide: true,
              fields: item && typeof item === "object"
                ? Object.entries(item as Row).map(([key, entry]) =>
                    [titleCase(key), readableValue(entry)] as DetailField)
                : [["Isi", readableValue(item)]],
            })}>
            <span className="qico green"><Icon name="konten" /></span>
            <span className="row-main">
              <b style={{ whiteSpace: "normal" }}>{itemTitle(item, `Item ${offset + i + 1}`)}</b>
              {itemSummary(item) && <span style={{ whiteSpace: "normal" }}>{itemSummary(item)}</span>}
            </span>
            <span className="chev"><Icon name="chev" size={18} /></span>
          </button>
          ))}
        </Paged>
      </div>
    );
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Row);
    if (entries.length === 0) return <Empty title="Bagian ini masih kosong" text="Pengaturan yang ditambahkan akan tampil di sini." />;
    return (
      <Paged items={entries} label="pengaturan konten">
        {(pageItems) => (
      <dl className="kv">
        {pageItems.map(([key, item]) => (
          <div key={key} style={{ display: "contents" }}>
            <dt>{titleCase(key)}</dt>
            <dd>{Array.isArray(item) && item.length > 0
              ? item.slice(0, 4).map((entry, i) => itemTitle(entry, `Item ${i + 1}`)).join(" · ")
              : readableValue(item)}</dd>
          </div>
        ))}
      </dl>
        )}
      </Paged>
    );
  }
  return <p style={{ lineHeight: 1.65, margin: 0 }}>{readableValue(value)}</p>;
}

function settingValue(d: Bootstrap, key: string): unknown {
  return rows(d, "settings").find((r) => s(r.key) === key)?.value;
}
function siteValue(d: Bootstrap, key: string): unknown {
  return rows(d, "site_content").find((r) => s(r.key) === key)?.value;
}


/* Detail hardware & jasa: konsep modal detail klien (avatar inisial,
   kartu ringkasan chip + statistik, kartu info dua kolom), isi dihitung
   ulang dari data terbaru setiap render. */
function openHardwareDetail(ctx: Ctx, hardware: Row) {
  ctx.open({
    title: s(hardware.name), sub: s(hardware.category) || "Hardware",
    icon: "box", tone: "amber", wide: true, body: null,
    render: (fresh) => {
      const h = (arr(siteValue(fresh.data, "hardware")) as Row[])
        .find((x) => (s(hardware.id) && s(x.id) === s(hardware.id)) || s(x.name) === s(hardware.name))
        ?? hardware;
      const specs = arr(h.specs).map(s).filter(Boolean);
      const inBox = arr(h.inBox).map(s).filter(Boolean);
      return {
        title: s(h.name) || "Hardware",
        sub: s(h.category) || "Hardware",
        avatarText: initials(s(h.name) || "Hardware"),
        avatarTone: "amber",
        body: (
          <div className="cd">
            <DetailSummary
              chips={(
                <>
                  {s(h.tag) && <span className="chip amber">{s(h.tag)}</span>}
                  {s(h.category) && <span className="chip grey">{s(h.category)}</span>}
                  <span className="chip blue">Hardware</span>
                </>
              )}
              stats={[
                ["Harga", rp(h.price), s(h.tag) || undefined],
                ["Kategori", s(h.category) || "—", undefined],
                ["Spesifikasi", `${specs.length} poin`, specs.length === 0 ? "Belum dicatat" : undefined],
                ["Isi paket", `${inBox.length} item`, inBox.length === 0 ? "Belum dicatat" : undefined],
              ]}
            />
            {s(h.desc) && <p className="cd-lead">{s(h.desc)}</p>}
            <div className="cd-info-grid">
              <CdInfoCard
                title="Harga & ukuran"
                rows={[
                  ["Harga", rp(h.price)],
                  ["Berat", s(h.weight) || "Belum tercatat"],
                  ["Dimensi", s(h.dimensions) || "Belum tercatat"],
                  ["Label promosi", s(h.tag) || "—"],
                ]}
              />
              <CdInfoCard
                title="Identitas"
                rows={[
                  ["Nama hardware", s(h.name)],
                  ["Kategori", s(h.category) || "—"],
                  ["Spesifikasi tercatat", `${specs.length} poin`],
                  ["Isi paket tercatat", `${inBox.length} item`],
                ]}
              />
              {specs.length > 0 && (
                <section className="cd-card">
                  <h3>Spesifikasi</h3>
                  <Paged items={specs} label="poin spesifikasi">
                    {(pageItems, offset) => (
                  <ul className="cd-checklist">
                    {pageItems.map((x, j) => <li key={offset + j}>{x}</li>)}
                  </ul>
                    )}
                  </Paged>
                </section>
              )}
              {inBox.length > 0 && (
                <section className="cd-card">
                  <h3>Isi paket</h3>
                  <Paged items={inBox} label="item isi paket">
                    {(pageItems, offset) => (
                  <ul className="cd-checklist">
                    {pageItems.map((x, j) => <li key={offset + j}>{x}</li>)}
                  </ul>
                    )}
                  </Paged>
                </section>
              )}
            </div>
            <p className="cd-note">
              Harga, spesifikasi, dan isi paket mengikuti katalog hardware yang tayang.
            </p>
          </div>
        ),
        footer: (
          <button className="btn" onClick={() => fresh.crud(hardwareConfig(), h)}>
            <Icon name="pencil" size={16} /> Ubah hardware
          </button>
        ),
      };
    },
  });
}

function openServiceDetail(ctx: Ctx, service: Row) {
  ctx.open({
    title: s(service.title), sub: s(service.subtitle) || "Jasa Layanan",
    icon: "pegawai", tone: "green", wide: true, body: null,
    render: (fresh) => {
      const x = (arr(siteValue(fresh.data, "services")) as Row[])
        .find((y) => (s(service.id) && s(y.id) === s(service.id)) || s(y.title) === s(service.title))
        ?? service;
      const scope = s(x.desc).split(/\n+/).map((line) => line.trim()).filter(Boolean);
      return {
        title: s(x.title) || "Jasa Layanan",
        sub: s(x.subtitle) || "Jasa Layanan",
        avatarText: initials(s(x.title) || "Jasa"),
        avatarTone: "green",
        body: (
          <div className="cd">
            <DetailSummary
              chips={(
                <>
                  <span className="chip green">{s(x.subtitle) || "Jasa Layanan"}</span>
                  <span className="chip grey">Jasa</span>
                </>
              )}
              stats={[
                ["Layanan", s(x.title) || "—", s(x.subtitle) || undefined],
                ["Kategori", s(x.subtitle) || "—", undefined],
                ["Ruang lingkup", scope.length > 1 ? `${scope.length} poin` : "Tercatat",
                  scope.length === 0 ? "Belum dicatat" : undefined],
                ["Jadwal", "Disepakati bersama", "Bersama klien"],
              ]}
            />
            <div className="cd-info-grid">
              <section className="cd-card cd-card-wide">
                <h3>Ruang lingkup layanan</h3>
                {scope.length > 1 ? (
                  <Paged items={scope} label="poin ruang lingkup">
                    {(pageItems, offset) => (
                  <ul className="cd-checklist">
                    {pageItems.map((line, j) => <li key={offset + j}>{line}</li>)}
                  </ul>
                    )}
                  </Paged>
                ) : (
                  <p className="cd-lead" style={{ margin: 0 }}>
                    {s(x.desc) || "Ruang lingkup layanan belum dicatat."}
                  </p>
                )}
              </section>
            </div>
            <p className="cd-note">
              Ruang lingkup layanan mengikuti penawaran yang tayang. Jadwal
              pelaksanaan disepakati bersama klien.
            </p>
          </div>
        ),
        footer: (
          <button className="btn" onClick={() => fresh.crud(serviceConfig(), x)}>
            <Icon name="pencil" size={16} /> Ubah jasa layanan
          </button>
        ),
      };
    },
  });
}

/* ---------- Katalog ---------- */
function Katalog({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"software" | "hardware" | "jasa">("software");
  const [q, setQ] = useState("");
  const d = ctx.data;
  const products = [...rows(d, "products")].sort((a, b) => n(a.order_index) - n(b.order_index));
  const hardware = arr(siteValue(d, "hardware")) as Row[];
  const services = arr(siteValue(d, "services")) as Row[];
  const match = (text: string) => text.toLowerCase().includes(q.trim().toLowerCase());

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Jenis katalog">
        <button className={tab === "software" ? "on" : ""} onClick={() => setTab("software")}>Software · {products.length}</button>
        <button className={tab === "hardware" ? "on" : ""} onClick={() => setTab("hardware")}>Hardware · {hardware.length}</button>
        <button className={tab === "jasa" ? "on" : ""} onClick={() => setTab("jasa")}>Jasa Layanan · {services.length}</button>
      </div>
      <div className="toolbar">
        <CustomSearchBox ariaLabel="Cari di katalog" placeholder="Cari produk…"
          style={{ display: "flex" }} value={q} onChange={setQ} />
        <button
          className="btn"
          onClick={() => ctx.crud(tab === "software" ? productConfig() : tab === "hardware" ? hardwareConfig() : serviceConfig())}
        >
          + Tambah {tab === "software" ? "Software" : tab === "hardware" ? "Hardware" : "Jasa"}
        </button>
      </div>

      {tab === "software" && (() => {
        const found = products.filter((p) => match(s(p.name) + s(p.tagline)));
        if (found.length === 0)
          return <Empty title="Tidak ada produk yang cocok" text="Coba kata kunci lain atau kosongkan pencarian untuk melihat seluruh katalog." />;
        const groups: { id: string; label: string; items: Row[] }[] = [
          { id: "tayang", label: "Tayang", items: [] },
          { id: "tampil", label: "Tampil", items: [] },
          { id: "siap", label: "Siap", items: [] },
          { id: "pengembangan", label: "Pengembangan", items: [] },
          { id: "draf", label: "Draf", items: [] },
          { id: "lainnya", label: "Status lain", items: [] },
          { id: "tanpa", label: "Tanpa status", items: [] },
        ];
        for (const p of found) {
          const st = s(p.status).toLowerCase();
          const g = ["live", "tayang", "published"].includes(st) ? groups[0]
            : st === "tampil" ? groups[1]
            : ["ready", "siap"].includes(st) ? groups[2]
            : st === "development" || st === "pengembangan" ? groups[3]
            : st === "draft" || st === "draf" ? groups[4]
            : st ? groups[5] : groups[6];
          g?.items.push(p);
        }
        const blueprintTotal = buildBlueprintItems(d).length;
        return groups.filter((g) => g.items.length > 0).map((g) => (
          <section key={g.id} className="prod-group" aria-label={`Produk ${g.label}`}>
            <h3 className="prod-group-title">{g.label} <span>{g.items.length}</span></h3>
            <Paged key={`${g.id}-${q}`} items={g.items} label={`produk ${g.label.toLowerCase()}`}>
              {(pageItems) => (
            <div className="prod-grid">
              {pageItems.map((p) => {
                const ide = isIdeProduct(p);
                return (
                <button key={s(p.id)} className="prod" onClick={() => openProduct(ctx, p)}>
                  {p.visible === false && <span className="chip grey prod-hidden-badge">Sembunyi</span>}
                  <span className="qico orange" style={{ width: 36, height: 36, fontWeight: 800, fontSize: 14 }}>
                    {initials(s(p.name))}
                  </span>
                  <h3>{s(p.name)}</h3>
                  <p>{s(p.tagline) || s(p.description) || "—"}</p>
                  <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                    {ide
                      ? <span className="chip orange">{num(blueprintTotal)} blueprint</span>
                      : <>
                          <span className="chip blue">{num(rows(d, "licenses").filter((l) => s(l.app_type) === s(p.app_type)).length)} lisensi</span>
                          <span className="chip grey">{num(rows(d, "clients").filter((c) => s(c.app_type) === s(p.app_type)).length)} klien</span>
                        </>}
                  </div>
                  <div className="price">
                    {ide
                      ? "Harga per blueprint"
                      : <>{s(p.price_label) || "Harga belum ditetapkan"}{s(p.price_before_label) && <s>{s(p.price_before_label)}</s>}</>}
                  </div>
                </button>
                );
              })}
            </div>
              )}
            </Paged>
          </section>
        ));
      })()}

      {tab === "hardware" && (
        hardware.filter((h) => match(s(h.name) + s(h.category))).length === 0
          ? <Empty title="Belum ada hardware yang cocok" text="Hardware yang ditambahkan akan tampil di sini. Kosongkan pencarian untuk melihat seluruh katalog." />
          : <Paged key={q} items={hardware.filter((h) => match(s(h.name) + s(h.category)))} label="hardware">
              {(pageItems, offset) => (
            <div className="prod-grid">
              {pageItems.map((h, i) => (
                <button key={s(h.id) || offset + i} className="prod" onClick={() => openHardwareDetail(ctx, h)}>
                  <span className="qico amber" style={{ width: 38, height: 38 }}><Icon name="box" size={23} /></span>
                  <h3>{s(h.name)}</h3>
                  <p>{s(h.desc)}</p>
                  <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
                    {s(h.tag) && <span className="chip amber">{s(h.tag)}</span>}
                    {s(h.category) && <span className="chip grey">{s(h.category)}</span>}
                  </div>
                  <div className="price">{rp(h.price)}</div>
                </button>
              ))}
            </div>
              )}
            </Paged>
      )}

      {tab === "jasa" && (
        services.filter((x) => match(s(x.title) + s(x.subtitle))).length === 0
          ? <Empty title="Belum ada jasa yang cocok" text="Jasa layanan yang ditambahkan akan tampil di sini. Kosongkan pencarian untuk melihat seluruh layanan." />
          : <Paged key={q} items={services.filter((x) => match(s(x.title) + s(x.subtitle)))} label="jasa layanan">
              {(pageItems, offset) => (
            <div className="prod-grid">
              {pageItems.map((x, i) => (
                <button key={s(x.id) || offset + i} className="prod" onClick={() => openServiceDetail(ctx, x)}>
                  <span className="qico green" style={{ width: 38, height: 38 }}><Icon name="pegawai" size={23} /></span>
                  <h3>{s(x.title)}</h3>
                  <p>{s(x.desc)}</p>
                  <div style={{ marginTop: 12 }}><span className="chip green">{s(x.subtitle) || "Jasa"}</span></div>
                </button>
              ))}
            </div>
              )}
            </Paged>
      )}
    </>
  );
}

/* Skema referral BARU (keputusan nobi 13 Des 2026) — satu sumber
   narasi di Control: tier mitra dari jumlah ITEM terverifikasi
   sebulan kalender (Bronze 1-10 = 8%, Silver 11-50 = 10%,
   Gold 51+ = 15%), persen tier final berlaku ke semua item bulan
   itu, tier reset tiap bulan, fee per item cap Rp300.000/item,
   mitra cair maks tanggal 7 bulan berikutnya, user biasa Bronze
   tetap 8% cair maks tanggal 14, payout min Rp100.000, beli kode
   sendiri tanpa fee, saldo fee tunai atau beli lisensi, diskon
   pemakai kode 5% pembelian pertama. Tanpa poin, tanpa kumulatif
   selamanya, tanpa cap per pesanan, tanpa syarat masa refund.
   Perhitungan server beralih lewat draf
   docs/referral-tier-bulanan.migration.sql (belum diterapkan). */
const REFERRAL_SCHEME = {
  basis: "item_bulanan",
  bronze_max_items: 10, bronze_pct: 8,
  silver_max_items: 50, silver_pct: 10,
  gold_pct: 15, user_biasa_pct: 8,
  fee_cap_per_item: 300000, payout_min: 100000,
  payout_due_day_mitra: 7, payout_due_day_user_biasa: 14,
  diskon_pemakai_kode_pct: 5,
} as const;
type ReferralScheme = typeof REFERRAL_SCHEME;
/* Nilai tersimpan di settings.referral_config (Supabase) menimpa
   bawaan skema; kunci lama tidak dibaca. */
const referralSchemeFrom = (config: Row): ReferralScheme => ({
  ...REFERRAL_SCHEME,
  ...Object.fromEntries(Object.keys(REFERRAL_SCHEME)
    .filter((k) => k !== "basis" && Number.isFinite(Number(config[k])))
    .map((k) => [k, Number(config[k])])),
} as ReferralScheme);
const referralSchemeRows = (config: Row = {}): DetailField[] => {
  const r = referralSchemeFrom(config);
  return [
  ["Tier mitra (item terverifikasi/bulan)",
    `Bronze 1–${r.bronze_max_items} item ${r.bronze_pct}% · Silver ${r.bronze_max_items + 1}–${r.silver_max_items} item ${r.silver_pct}% · Gold ${r.silver_max_items + 1}+ item ${r.gold_pct}%`],
  ["Persen final", "Berlaku ke semua item bulan itu; tier reset tiap bulan"],
  ["Fee per item", `Maksimal ${rp(r.fee_cap_per_item)} per item`],
  ["User biasa", `Bronze tetap ${r.user_biasa_pct}%`],
  ["Pencairan", `Mitra maks tanggal ${r.payout_due_day_mitra}, user biasa maks tanggal ${r.payout_due_day_user_biasa} bulan berikutnya · minimal ${rp(r.payout_min)} · tunai atau beli lisensi`],
  ["Diskon pemakai kode", `${r.diskon_pemakai_kode_pct}% pembelian pertama; beli kode sendiri tanpa fee`],
  ];
};

/* Tab Promo & Referral semua kartu software. Isi dari tabel
   Supabase: ide_bisnis_promos + pesanan referral (Ide Bisnis),
   license_codes + code_redemptions per aplikasi, mitra referral,
   dan konfigurasi referral di settings. Kosong tampil jujur. */
function PromoReferralTab({ ctx, product }: { ctx: Ctx; product: Row }) {
  const d = ctx.data;
  const ide = isIdeProduct(product);
  const appType = s(product.app_type);
  const promos = ide ? rows(d, "ide_bisnis_promos") : [];
  const codes = rows(d, "license_codes").filter((c) =>
    (!s(c.app_type) || s(c.app_type) === appType) &&
    ["discount", "referral", ""].includes(s(c.kind).toLowerCase()),
  );
  const redemptions = rows(d, "code_redemptions").filter((r) =>
    !s(r.app_type) || s(r.app_type) === appType,
  );
  const partners = rows(d, "referral_partners").filter((r) =>
    !s(r.app_type) || s(r.app_type) === appType,
  );
  const referralOrders = ide
    ? rows(d, "ide_bisnis_orders").filter((o) => s(o.referral_code) || n(o.referral_fee) > 0)
    : [];
  const feeTotal = referralOrders.reduce((a, o) => a + n(o.referral_fee), 0);
  const feeUnpaid = referralOrders
    .filter((o) => !s(o.referral_paid_at))
    .reduce((a, o) => a + n(o.referral_fee), 0);
  // Aturan tampil dari skema baru, bukan config lama di settings
  // (kumulatif/cap pesanan/refund/poin sudah tidak berlaku).
  const configRows: DetailField[] = referralSchemeRows((settingValue(d, "referral_config") ?? {}) as Row);
  const discountLabel = (c: Row) =>
    c.discount_value === null || c.discount_value === undefined
      ? "—"
      : ["fixed", "nominal"].includes(s(c.discount_type).toLowerCase())
        ? rp(c.discount_value)
        : `${num(n(c.discount_value))}%`;

  return (
    <div>
      <div className="cd-section-head">
        <h3 className="cd-section-title">
          Promo &amp; Referral{" "}
          <span>{ide ? promos.length : codes.length}</span>
        </h3>
        <button className="btn small" onClick={() => ctx.crud(universalCodeConfig(product))}>+ Tambah kode</button>
      </div>

      <div className="cd-info-grid" style={{ marginBottom: 14 }}>
        <CdInfoCard
          title="Ringkasan"
          rows={ide
            ? [
                ["Promo", `${num(promos.length)} promo (${num(promos.filter((x) => x.active === true).length)} aktif)`],
                ["Pesanan referral", num(referralOrders.length)],
                ["Fee referral tercatat", rp(feeTotal)],
                ["Fee belum dicairkan", rp(feeUnpaid)],
                ["Mitra referral", num(partners.length)],
              ]
            : [
                ["Kode promo/referral", num(codes.length)],
                ["Kode aktif", num(codes.filter((c) => ["active", "aktif"].includes(s(c.status).toLowerCase())).length)],
                ["Pemakaian kode", `${num(redemptions.length)}×`],
                ["Mitra referral", num(partners.length)],
              ]}
        />
        <CdInfoCard title="Aturan referral" rows={configRows} />
      </div>

      {ide && (
        <>
          <h3 className="cd-section-title">Promo <span>{promos.length}</span></h3>
          {promos.length === 0
            ? <CdEmpty icon="wallet" title="Belum ada promo"
                text="Belum ada promo aktif. Harga coret mengikuti harga katalog yang berlaku." />
            : <Paged items={promos} label="promo">
                {(pageItems, offset) => pageItems.map((promo, i) => (
                <button key={s(promo.id) || offset + i} type="button" className="cd-item cd-item-btn"
                  aria-label={`Lihat detail promo ${itemTitle(promo, `Promo ${offset + i + 1}`)}`}
                  onClick={() => openPromoDetail(ctx, promo)}>
                  <span className="qico amber"><Icon name="wallet" /></span>
                  <span className="row-main">
                    <b>{itemTitle(promo, `Promo ${offset + i + 1}`)}</b>
                    <span>{itemSummary(promo) || "Promo Ide Bisnis"}</span>
                  </span>
                  {s(promo.status) && statusChip(s(promo.status))}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
                ))}
              </Paged>}
          <h3 className="cd-section-title" style={{ marginTop: 18 }}>
            Pesanan referral <span>{referralOrders.length}</span>
          </h3>
          {referralOrders.length === 0
            ? <CdEmpty icon="wallet" title="Belum ada pesanan referral"
                text="Pesanan yang memakai kode referral akan tampil di sini beserta fee-nya." />
            : <Paged items={referralOrders} label="pesanan referral">
                {(pageItems) => pageItems.map((o) => (
                <button key={s(o.id)} type="button" className="cd-item cd-item-btn"
                  aria-label={`Lihat detail pesanan referral ${s(o.buyer_name) || "pembeli"}`}
                  onClick={() => openOrderDetail(ctx, o)}>
                  <span className="qico green"><Icon name="wallet" /></span>
                  <span className="row-main">
                    <b>{s(o.buyer_name) || "Pembeli"} · fee {rp(o.referral_fee)}</b>
                    <span>
                      {displayName(o.blueprint_slug)} · kode {s(o.referral_code) || "—"}
                      {o.referral_tier_pct ? ` · tier tercatat ${num(n(o.referral_tier_pct))}%` : ""}
                      {" · "}{fmtDateTime(o.created_at)}
                      {verifiedSuffix(o.verified_at)}
                      {orderHasProof(o) ? " · bukti pembayaran masuk" : " · bukti pembayaran belum ada"}
                    </span>
                  </span>
                  {statusChip(s(o.status))}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
                ))}
              </Paged>}
        </>
      )}

      {!ide && (
        <>
          <h3 className="cd-section-title">Kode promo &amp; referral <span>{codes.length}</span></h3>
          {codes.length === 0
            ? <CdEmpty icon="key" title="Belum ada kode"
                text="Kode diskon dan referral untuk aplikasi ini akan tampil di sini." />
            : <Paged items={codes} label="kode">
                {(pageItems) => pageItems.map((c) => (
                <button key={s(c.id)} type="button" className="cd-item cd-item-btn"
                  aria-label="Lihat detail kode promo dan referral"
                  onClick={() => openCodeDetail(ctx, c)}>
                  <span className="qico orange"><Icon name="key" /></span>
                  <span className="row-main">
                    <b>{titleCase(s(c.kind) || "Kode")} · diskon {discountLabel(c)}</b>
                    <span>
                      {s(c.app_type) ? titleCase(s(c.app_type)) : "Semua aplikasi"} · terpakai{" "}
                      {num(n(c.discount_used_count) + n(c.redeem_used_count))}×
                      {s(c.expires_at) ? ` · berakhir ${fmtDate(c.expires_at)}` : ""}
                    </span>
                  </span>
                  {statusChip(s(c.status))}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
                ))}
              </Paged>}
          <h3 className="cd-section-title" style={{ marginTop: 18 }}>
            Pemakaian kode <span>{redemptions.length}</span>
          </h3>
          {redemptions.length === 0
            ? <CdEmpty icon="wallet" title="Belum ada pemakaian kode"
                text="Pemakaian kode promo dan referral aplikasi ini akan tampil di sini." />
            : <Paged items={redemptions} label="pemakaian kode">
                {(pageItems) => pageItems.map((r) => (
                <button key={s(r.id)} type="button" className="cd-item cd-item-btn"
                  aria-label="Lihat detail pemakaian kode"
                  onClick={() => openDetail(ctx, {
                    title: "Pemakaian kode",
                    sub: fmtDateTime(r.created_at),
                    icon: "wallet", tone: "green", wide: true,
                    avatarText: initials(s(r.referee_name) || "Kode"),
                    avatarTone: "green",
                    chips: <>{statusChip(s(r.status))}</>,
                    stats: [
                      ["Diskon", r.discount_value === null || r.discount_value === undefined ? "—" : rp(r.discount_value), undefined],
                      ["Kanal", titleCase(s(r.channel) || "—"), undefined],
                      ["Tanggal", fmtDate(r.created_at), fmtDateTime(r.created_at)],
                      ["Status", statusLabel(r.status), undefined],
                    ],
                    cards: [{
                      title: "Pemakaian",
                      rows: [
                        ["Nama", s(r.referee_name)],
                        ["Kota", s(r.referee_city)],
                        ["Aplikasi", s(r.app_type) ? titleCase(s(r.app_type)) : "Semua aplikasi"],
                        ["Kanal", titleCase(s(r.channel))],
                        ["Diskon", r.discount_value === null || r.discount_value === undefined ? "" : rp(r.discount_value)],
                        ["Status", statusChip(s(r.status))],
                      ],
                    }],
                    fields: [],
                  })}>
                  <span className="qico green"><Icon name="wallet" /></span>
                  <span className="row-main">
                    <b>{s(r.referee_name) || "Pemakaian kode"}</b>
                    <span>
                      {titleCase(s(r.channel) || "Kode")}
                      {r.discount_value !== null && r.discount_value !== undefined
                        ? ` · diskon ${rp(r.discount_value)}` : ""}
                      {" · "}{fmtDateTime(r.created_at)}
                    </span>
                  </span>
                  {statusChip(s(r.status))}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
                ))}
              </Paged>}
        </>
      )}
    </div>
  );
}

/* Modal detail produk Katalog: konsep modal detail klien — avatar
   inisial, kartu ringkasan (chip status + 4 statistik), tab bergaris
   bawah ber-badge hitungan, kartu info dua kolom, item berbingkai,
   keadaan kosong rapi, aksi di footer. Isi dihitung ulang dari data
   terbaru setiap render, jadi kembali dari sub-modal (lisensi, promo,
   pesanan, blueprint, CMS, situs masjid) langsung menampilkan data
   segar tanpa kehilangan tab yang sedang dibuka. */
function openProduct(ctx: Ctx, product: Row) {
  const build = (ctx: Ctx): SheetRender => {
  const p = freshRow(ctx, "products", product);
  const d = ctx.data;
  const licenses = rows(d, "licenses").filter((l) => s(l.app_type) === s(p.app_type) || s(l.product_id) === s(p.id));
  const activeLicenses = licenses.filter((l) => s(l.status) === "active").length;
  const clients = rows(d, "clients").filter((c) => s(c.app_type) === s(p.app_type));
  const devices = rows(d, "license_devices");
  const isIde = isIdeProduct(p);
  const isMasjid = s(p.name).toLowerCase().includes("manajemen masjid");
  const blueprintItems = isIde ? buildBlueprintItems(d) : [];
  const draftBlueprints = blueprintItems.filter((x) => x.status === "draf").length;
  const promos = rows(d, "ide_bisnis_promos");
  const orders = rows(d, "ide_bisnis_orders");
  const masjidSites = rows(d, "masjid_sites");
  const tutorials = arr(p.tutorials).map((x) => {
    if (typeof x === "string") return { judul: "", url: x, durasi: "", deskripsi: "" };
    const r = (x ?? {}) as Row;
    return { judul: s(r.judul), url: s(r.url), durasi: s(r.durasi), deskripsi: s(r.deskripsi) };
  }).filter((x) => x.url);
  const blank = "Belum tercatat";
  const quota = (v: unknown) => (v === null || v === undefined || s(v) === "" ? blank : num(n(v)));

  const alamatProyek = (
    <CdInfoCard
      title="Alamat proyek"
      rows={[
        ["URL live proyek", s(p.store_url)
          ? <a key="live" href={s(p.store_url)} target="_blank" rel="noreferrer">{s(p.store_url)}</a>
          : "Belum live"],
        ["URL beta proyek", s(p.vercel_url)
          ? <a key="beta" href={s(p.vercel_url)} target="_blank" rel="noreferrer">{s(p.vercel_url)}</a>
          : "—"],
      ]}
    />
  );
  const tentang = (s(p.description) || s(p.tagline)) && (
    <section className="cd-card cd-card-wide">
      <h3>{isIde ? "Tentang Ide Bisnis" : "Tentang produk"}</h3>
      {s(p.tagline) && <p className="cd-lead" style={{ margin: "0 0 6px", fontWeight: 700 }}>{s(p.tagline)}</p>}
      {s(p.description) && <p className="cd-lead" style={{ margin: 0 }}>{s(p.description)}</p>}
    </section>
  );
  const videoTutorial = tutorials.length > 0 && (
    <section className="cd-card cd-card-wide">
      <h3>Video tutorial YouTube ({tutorials.length})</h3>
      <Paged items={tutorials} label="video tutorial">
        {(pageItems, offset) => (
      <ul className="cd-checklist cd-checklist-2col">
        {pageItems.map((v, i) => (
          <li key={offset + i}>
            <a href={v.url} target="_blank" rel="noreferrer">
              {v.judul || v.url}{v.durasi ? ` · ${v.durasi}` : ""}
            </a>
            {v.deskripsi ? ` — ${v.deskripsi}` : ""}
          </li>
        ))}
      </ul>
        )}
      </Paged>
    </section>
  );

  const ringkasan = (
    <div className="cd-info-grid">
      {isIde ? (
        <>
          <CdInfoCard
            title="Identitas Ide Bisnis"
            rows={[
              ["Nama di katalog", s(p.name)],
              ["Kode sistem", <span className="mono" key="app">{s(p.app_type) || "—"}</span>],
              ["Kode produk", s(p.kode_produk)
                ? <span className="mono" key="kode">{s(p.kode_produk)}</span> : "—"],
              ["Status produk", statusChip(s(p.status))],
              ["Tampil di katalog", p.visible === false ? "Sembunyi" : "Tampil"],
            ]}
          />
          <CdInfoCard
            title="Blueprint & penjualan"
            rows={[
              ["Blueprint", `${num(blueprintItems.length)} blueprint (${num(draftBlueprints)} draf)`],
              ["Di katalog jualan", num(blueprintItems.filter((x) => x.inCatalog).length)],
              ["Promo", num(promos.length)],
              ["Pesanan", num(orders.length)],
              ["Harga", "Di konten tiap blueprint"],
              ["Diperbarui", fmtDateTime(p.updated_at)],
            ]}
          />
        </>
      ) : (
        <>
          <CdInfoCard
            title="Harga & tampil"
            rows={[
              ["Harga", s(p.price_label) || "Harga belum ditetapkan"],
              ["Harga coret", s(p.price_before_label) || "—"],
              ["Status produk", statusChip(s(p.status))],
              ["Tampil di katalog", p.visible === false ? "Sembunyi" : "Tampil"],
              ["Kode produk", s(p.kode_produk)
                ? <span className="mono" key="kode">{s(p.kode_produk)}</span> : "—"],
              ["Kode aplikasi", <span className="mono" key="app">{s(p.app_type) || "—"}</span>],
            ]}
          />
          <CdInfoCard
            title="Kapasitas"
            rows={[
              ["Klien tercatat", num(clients.length)],
              ["Lisensi terbit", `${num(licenses.length)} (${num(activeLicenses)} aktif)`],
              ["Kuota transaksi", quota(p.tx_quota)],
              ["Maksimum perangkat", quota(p.max_devices)],
              ["Maksimum pengguna", quota(p.max_users)],
              ["Diperbarui", fmtDateTime(p.updated_at)],
            ]}
          />
        </>
      )}
      {tentang}
      {videoTutorial}
      {alamatProyek}
    </div>
  );

  const lisensi = (
    <div>
      <h3 className="cd-section-title">Lisensi produk ini <span>{licenses.length}</span></h3>
      {licenses.length === 0
        ? <CdEmpty icon="key" title="Belum ada lisensi terbit"
            text="Lisensi yang diterbitkan untuk produk ini akan tampil di sini."
            action={<button className="btn" onClick={() => ctx.crud(licenseConfig(p))}>
              + Tambah lisensi
            </button>} />
        : <Paged items={licenses} label="lisensi">
            {(pageItems) => pageItems.map((l) => {
            const ownerClient =
              clients.find((c) => s(c.id) === s(l.source_client_id)) ??
              rows(d, "clients").find((c) => s(c.id) === s(l.source_client_id)) ??
              rows(d, "clients").find((c) => s(c.unit_id) && s(c.unit_id) === s(l.outlet_ref)) ??
              rows(d, "clients").find((c) =>
                s(c.global_identity_id) && s(c.global_identity_id) === s(l.global_identity_id));
            const ownerIdentity = rows(d, "global_identities")
              .find((x) => s(x.id) === s(l.global_identity_id));
            const ownerName = s(ownerClient?.nama_pemilik) || s(ownerIdentity?.display_name);
            const ownerLabel = ownerName
              ? `Pemilik: ${ownerName}`
              : "Pemilik belum tercatat";
            return (
            <button key={s(l.id)} type="button" className="cd-item cd-item-btn"
              aria-label={`Lihat detail lisensi ${titleCase(s(l.plan) || "lisensi")}`}
              onClick={() => openLicenseDetail(ctx, l, p)}>
              <span className="qico blue"><Icon name="key" /></span>
              <span className="row-main">
                <b>{titleCase(s(l.plan) || "Lisensi")} · {s(l.outlet_ref) || "tanpa outlet"}</b>
                <span>{ownerLabel} · Serial {s(l.current_serial_masked) || "—"} · {devices.filter((x) => s(x.license_id) === s(l.id)).length} perangkat · berakhir {fmtDate(l.expires_at)}</span>
              </span>
              {statusChip(s(l.status))}
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
            );
            })}
          </Paged>}
    </div>
  );

  const situsMasjid = (
    <div>
      <h3 className="cd-section-title">Situs Masjid <span>{masjidSites.length}</span></h3>
      {masjidSites.length === 0
        ? <CdEmpty icon="konten" title="Belum ada situs masjid"
            text="Situs masjid yang terhubung dengan Manajemen Masjid akan tampil di sini." />
        : <Paged items={masjidSites} label="situs masjid">
            {(pageItems) => pageItems.map((m) => (
            <button key={s(m.id)} type="button" className="cd-item cd-item-btn"
              aria-label={`Lihat detail situs masjid ${s(m.nama)}`}
              onClick={() => openDetail(ctx, {
                title: s(m.nama) || "Situs masjid",
                sub: s(m.slug) || "Situs Masjid",
                icon: "konten", tone: "green", wide: true,
                avatarText: initials(s(m.nama) || "Masjid"),
                avatarTone: "green",
                chips: (
                  <>
                    {statusChip(s(m.status))}
                    <span className="chip green">Manajemen Masjid</span>
                    {s(m.slug) && <span className="chip grey mono">{s(m.slug)}</span>}
                  </>
                ),
                stats: [
                  ["Status", statusLabel(m.status), "Manajemen Masjid"],
                  ["Alamat situs", s(m.slug) || "—", undefined],
                  ["Terdaftar sejak", fmtDate(m.created_at), undefined],
                  ["Diperbarui", fmtDateTime(m.updated_at), undefined],
                ],
                cards: [
                  {
                    title: "Situs",
                    rows: [
                      ["Nama situs", s(m.nama)],
                      ["Alamat situs", <span className="mono" key="slug">{s(m.slug) || "—"}</span>],
                      ["Status", statusChip(s(m.status))],
                    ],
                  },
                  {
                    title: "Riwayat",
                    rows: [
                      ["Terdaftar sejak", fmtDate(m.created_at)],
                      ["Diperbarui", fmtDateTime(m.updated_at)],
                      ["Produk terhubung", "Manajemen Masjid"],
                    ],
                  },
                ],
                fields: [],
                note: "Situs ini terhubung dengan Manajemen Masjid. Masjid Neon dikelola sebagai produk terpisah.",
              })}>
              <span className="qico green"><Icon name="konten" /></span>
              <span className="row-main"><b>{s(m.nama)}</b><span className="mono">{s(m.slug)}</span></span>
              {statusChip(s(m.status))}
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
            ))}
          </Paged>}
      <p className="cd-note">
        Daftar situs yang terhubung dengan Manajemen Masjid. Masjid Neon
        dikelola sebagai produk terpisah.
      </p>
    </div>
  );

  const tabs = [
    { id: "ringkasan", label: "Ringkasan", content: ringkasan },
    ...(isIde
      ? [
          {
            id: "blueprint",
            label: "Blueprint & Konten",
            count: blueprintItems.length,
            content: (
              <IdeBisnisSection ctx={ctx} orders={orders} part="blueprint" />
            ),
          },
          {
            id: "promo-referral",
            label: "Promo & Referral",
            count: promos.length,
            content: <PromoReferralTab ctx={ctx} product={p} />,
          },
          {
            id: "pesanan",
            label: "Pesanan",
            count: orders.length,
            content: (
              <IdeBisnisSection ctx={ctx} orders={orders} part="pesanan" />
            ),
          },
        ]
      : []),
    ...(!isIde || licenses.length > 0
      ? [{ id: "lisensi", label: "Lisensi", count: licenses.length, content: lisensi }]
      : []),
    ...(!isIde
      ? [{
          id: "promo-referral",
          label: "Promo & Referral",
          count: rows(d, "license_codes").filter((c) =>
            (!s(c.app_type) || s(c.app_type) === s(p.app_type)) &&
            ["discount", "referral", ""].includes(s(c.kind).toLowerCase())).length,
          content: <PromoReferralTab ctx={ctx} product={p} />,
        }]
      : []),
    ...(isMasjid
      ? [{ id: "situs", label: "Situs Masjid", count: masjidSites.length, content: situsMasjid }]
      : []),
  ];

  return {
    title: s(p.name),
    sub: s(p.tagline) || titleCase(s(p.app_type)) || "Produk Software",
    avatarText: initials(s(p.name) || "Produk"),
    avatarTone: "orange",
    body: (
      <div className="cd">
        <DetailSummary
          chips={(
            <>
              {statusChip(s(p.status))}
              <span className={`chip ${p.visible === false ? "grey" : "green"}`}>
                {p.visible === false ? "Sembunyi dari katalog" : "Tampil di katalog"}
              </span>
              {isIde
                ? <>
                    <span className="chip orange">{blueprintItems.length} blueprint</span>
                    {draftBlueprints > 0 && <span className="chip amber">{draftBlueprints} draf</span>}
                  </>
                : <>
                    <span className="chip blue">{licenses.length} lisensi</span>
                    <span className="chip grey">{clients.length} klien</span>
                  </>}
              {s(p.kode_produk) && <span className="chip orange mono">{s(p.kode_produk)}</span>}
            </>
          )}
          stats={isIde
            ? [
                ["Blueprint", `${num(blueprintItems.length)} blueprint`,
                  `${num(draftBlueprints)} draf`],
                ["Di katalog jualan",
                  num(blueprintItems.filter((x) => x.inCatalog).length),
                  "Harga per blueprint"],
                ["Pesanan", num(orders.length), `${num(promos.length)} promo`],
                ["Diperbarui", fmtDate(p.updated_at), fmtDateTime(p.updated_at)],
              ]
            : [
                ["Harga", s(p.price_label) || "Belum ditetapkan",
                  s(p.price_before_label) ? `Harga coret ${s(p.price_before_label)}` : statusLabel(p.status)],
                ["Lisensi", `${num(licenses.length)} terbit`, `${num(activeLicenses)} aktif`],
                ["Klien", num(clients.length), clients.length === 0 ? "Belum ada klien tercatat" : "Tercatat memakai produk ini"],
                isMasjid
                  ? ["Situs Masjid", `${num(masjidSites.length)} situs`, "Terhubung ke Manajemen Masjid"]
                  : ["Diperbarui", fmtDate(p.updated_at), fmtDateTime(p.updated_at)],
              ]}
        />
        <SheetTabs
          className="cd-tabs"
          ariaLabel={isIde ? "Tab detail Ide Bisnis" : "Tab detail produk"}
          tabs={tabs}
        />
      </div>
    ),
    footer: (
      <>
        <button className="btn" onClick={() => ctx.crud(productConfig(p), p)}>
          <Icon name="pencil" size={16} /> {isIde ? "Ubah Ide Bisnis" : "Ubah produk"}
        </button>
        {!isIde && (
          <button className="btn ghost" onClick={() => ctx.crud(licenseConfig(p))}>
            + Tambah lisensi
          </button>
        )}
      </>
    ),
  };
  };

  const isIde = isIdeProduct(product);
  ctx.open({
    title: s(product.name),
    icon: "katalog", tone: "orange", wide: true, xl: isIde,
    body: null,
    render: build,
  });
}

/* ---------- Ide Bisnis: blueprint, promo, pesanan, editor CMS ----------
   Daftar blueprint menggabungkan katalog jualan
   (site_content.ide_bisnis_catalog) dan dokumen CMS
   (ide_bisnis_cms_documents), jadi draf di luar katalog — Es Teh,
   Seblak, Cuci Sepatu, revisi Geprek — tetap tampil dan bisa
   diedit. Status kartu diambil dari status editor; harga tinggal
   di konten blueprint (paket per blueprint), bukan kartu utama. */
type BlueprintItem = {
  slug: string;
  name: string;
  key: string;
  chapterCount: number;
  bundleApp: string;
  /* Gambar blueprint dari Supabase: meta.image_url dokumen CMS,
     fallback image_url/imageUrl entri katalog. Kosong = belum ada. */
  imageUrl: string;
  /* Kategori blueprint dari Supabase: category entri katalog
     jualan, fallback meta.category dokumen CMS. Kosong = belum
     diatur, filter kategori web tidak mengenalnya. */
  category: string;
  /* Estimasi usaha dari Supabase: meta.estimate dokumen CMS,
     fallback estimate entri katalog. */
  estimate: BlueprintEstimate;
  packages: Record<string, Row>;
  /* Paket harga yang sengaja dihapus (penanda katalog/meta);
     tidak ditampilkan dan tidak dihidupkan lagi saat sinkron. */
  deletedPackages: DeletedBlueprintPackage[];
  catalog: Row | null;
  cms: Row | null;
  /* Status HANYA dari baris ide_bisnis_cms_documents
     (published=tayang, draft=draf). Tanpa baris dokumen:
     "belum", tidak ada fallback draf dari katalog/terbitan. */
  status: "tayang" | "draf" | "belum";
  inCatalog: boolean;
  /* Revisi `-optimasi-N` digabung ke blueprint utama, bukan kartu
     terpisah; datanya tetap ada dan ditampilkan di detail. */
  revisions: Row[];
  duplicateCatalog: Row[];
  publicStatus: string;
  publicChapters: number;
  syncIssues: BlueprintSyncIssue[];
};

const PACKAGE_ORDER = ["blueprint", "blueprint_app", "blueprint_app_template"];
/* Paket baku bila harga blueprint kosong (draft / baru tayang di luar
   katalog): harga kosong berarti gratis, editor tetap menyediakan
   tiga paket ini untuk diisi bila ingin berbayar. */
const DEFAULT_BLUEPRINT_PACKAGES: Record<string, Row> = {
  blueprint: { label: "Blueprint Saja", price: null, priceBefore: null },
  blueprint_app: { label: "Blueprint + Aplikasi", price: null, priceBefore: null },
  blueprint_app_template: {
    label: "Blueprint + Aplikasi + Template Siap Pakai",
    price: null, priceBefore: null,
  },
};
const packageEntries = (packages: Record<string, Row>): [string, Row][] => {
  const keys = [
    ...PACKAGE_ORDER.filter((k) => packages[k]),
    ...Object.keys(packages).filter((k) => !PACKAGE_ORDER.includes(k)),
  ];
  return keys.map((k) => [k, packages[k] ?? {}]);
};
/* Paket yang benar-benar ditawarkan: paket tersimpan, atau tiga
   paket baku untuk blueprint yang belum pernah diatur harganya.
   Bila semua paket sengaja dihapus, daftarnya kosong jujur — paket
   baku tidak dimunculkan lagi. */
const effectiveBlueprintPackages = (item: BlueprintItem): Record<string, Row> =>
  Object.keys(item.packages).length > 0
    ? item.packages
    : item.deletedPackages.length > 0
      ? {}
      : withoutDeletedBlueprintPackages(DEFAULT_BLUEPRINT_PACKAGES, item.deletedPackages);
const blueprintPriceSummary = (item: BlueprintItem): string => {
  const entries = packageEntries(effectiveBlueprintPackages(item));
  if (entries.length === 0) return "Belum ada paket";
  const prices = entries.map(([, pkg]) => blueprintPackageIsFree(pkg) ? 0 : blueprintPackagePrice(pkg)!);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const label = (v: number) => v === 0 ? "Gratis" : rp(v);
  return lo === hi ? label(lo) : `${label(lo)} – ${label(hi)}`;
};

function buildBlueprintItems(d: Bootstrap): BlueprintItem[] {
  const catalog = arr(siteValue(d, "ide_bisnis_catalog")) as Row[];
  const cmsDocs = rows(d, "ide_bisnis_cms_documents");
  const publicByKey = new Map(
    rows(d, "site_content").map((r) => [s(r.key), (r.value ?? {}) as Row]),
  );
  const catalogSlug = (b: Row) => (s(b.slug) || s(b.key).toLowerCase()).toLowerCase();
  const cmsSlugs = new Set(cmsDocs.map((doc) => s(doc.slug).toLowerCase()).filter(Boolean));
  const catalogSlugs = new Set(catalog.map(catalogSlug).filter(Boolean));
  const hasBase = (slug: string) => {
    const base = revisionBaseSlug(slug);
    return base && (cmsSlugs.has(base) || catalogSlugs.has(base)) ? base : null;
  };
  const blank = (slug: string): BlueprintItem => ({
    slug,
    name: titleCase(slug),
    key: "",
    chapterCount: 0,
    bundleApp: "",
    imageUrl: "",
    category: "",
    estimate: { ...EMPTY_BLUEPRINT_ESTIMATE },
    packages: {},
    deletedPackages: [],
    catalog: null,
    cms: null,
    status: "belum",
    inCatalog: false,
    revisions: [],
    duplicateCatalog: [],
    publicStatus: "",
    publicChapters: 0,
    syncIssues: [],
  });
  const bySlug = new Map<string, BlueprintItem>();
  const ensure = (slug: string) => {
    let item = bySlug.get(slug);
    if (!item) {
      item = blank(slug);
      bySlug.set(slug, item);
    }
    return item;
  };

  /* Katalog: satu entri utama per slug. Entri dobel dan entri revisi
     optimasi tidak jadi kartu sendiri dan tidak dihapus — menempel
     sebagai catatan dobel di blueprint utamanya. */
  const catalogScore = (b: Row) => {
    const packages = (b.packages ?? {}) as Record<string, Row>;
    const priced = Object.values(packages).some(
      (pkg) => pkg.price !== null && pkg.price !== undefined && s(pkg.price) !== "",
    );
    return (b.status === "tampil" || b.visible === true ? 2 : 0) + (priced ? 1 : 0);
  };
  const catalogGroups = new Map<string, Row[]>();
  for (const b of catalog) {
    const slug = catalogSlug(b);
    if (!slug) continue;
    catalogGroups.set(slug, [...(catalogGroups.get(slug) ?? []), b]);
  }
  for (const [slug, entries] of catalogGroups) {
    const sorted = [...entries].sort((a, b) =>
      catalogScore(b) - catalogScore(a) ||
      s(b.updatedAt).localeCompare(s(a.updatedAt)),
    );
    const primary = sorted[0]!;
    const base = hasBase(slug);
    if (base && base !== slug) {
      ensure(base).duplicateCatalog.push(...entries);
      continue;
    }
    const item = ensure(slug);
    item.name = s(primary.name) || titleCase(slug);
    item.key = s(primary.key);
    item.chapterCount = blueprintChapterCount(primary);
    item.bundleApp = s(primary.bundleApp);
    item.imageUrl = blueprintImageUrl(primary);
    item.category = blueprintCategory(primary);
    item.estimate = blueprintEstimate(primary);
    item.deletedPackages = normalizeDeletedBlueprintPackages(primary);
    item.packages = withoutDeletedBlueprintPackages(
      (primary.packages ?? {}) as Record<string, Row>, item.deletedPackages,
    );
    item.catalog = primary;
    item.inCatalog = true;
    item.duplicateCatalog.push(...sorted.slice(1));
  }

  /* CMS: dokumen revisi digabung ke blueprint utama. Status kartu
     tetap murni dokumen utama; revisi draft/published tampil di detail. */
  const docStatusOf = (doc: Row): BlueprintItem["status"] => {
    const docStatus = s(doc.status).toLowerCase();
    return docStatus === "published" || docStatus === "tayang" ? "tayang"
      : docStatus === "draft" || docStatus === "draf" ? "draf" : "belum";
  };
  const sortedDocs = [...cmsDocs].sort((a, b) =>
    s(b.updated_at).localeCompare(s(a.updated_at)),
  );
  const seenDocSlugs = new Set<string>();
  for (const doc of sortedDocs) {
    const slug = s(doc.slug).toLowerCase();
    if (!slug || seenDocSlugs.has(slug)) continue;
    seenDocSlugs.add(slug);
    const base = hasBase(slug);
    if (base && base !== slug) {
      ensure(base).revisions.push(doc);
      continue;
    }
    const status = docStatusOf(doc);
    /* Harga draft tinggal di meta.pricing dokumen CMS sampai blueprint
       masuk katalog jualan. Harga katalog terisi tetap menang; yang
       kosong diisi meta.pricing per paket. */
    const meta = (doc.meta ?? {}) as Row;
    const pricing = (meta.pricing ?? {}) as Row;
    const pricingPackages = (pricing.packages ?? {}) as Record<string, Row>;
    const existing = bySlug.get(slug);
    if (existing) {
      existing.cms = doc;
      existing.status = status;
      if (s(doc.title)) existing.name = s(doc.title);
      existing.deletedPackages = normalizeDeletedBlueprintPackages(
        { deletedPackages: existing.deletedPackages }, meta,
      );
      if (Object.keys(pricingPackages).length > 0) {
        const merged: Record<string, Row> = { ...pricingPackages };
        for (const [pkgKey, catalogPkg] of Object.entries(existing.packages)) {
          const metaPkg = (pricingPackages[pkgKey] ?? {}) as Row;
          const catalogPrice = (catalogPkg as Row)?.price;
          /* Paket katalog yang sudah ada dengan harga kosong adalah
             pilihan gratis yang disengaja; jangan hidupkan lagi harga
             lama dari meta.pricing. Meta hanya mengisi paket yang
             belum ada di katalog. */
          merged[pkgKey] = {
            ...metaPkg,
            ...(catalogPkg as Row),
            price: Object.prototype.hasOwnProperty.call(catalogPkg as Row, "price")
              ? catalogPrice ?? null
              : metaPkg.price ?? null,
          };
        }
        existing.packages = withoutDeletedBlueprintPackages(merged, existing.deletedPackages);
      } else {
        existing.packages = withoutDeletedBlueprintPackages(
          existing.packages, existing.deletedPackages,
        );
      }
      if (!existing.bundleApp) existing.bundleApp = s(pricing.bundleApp ?? meta.bundleApp);
      /* Jumlah bab kanonis dari dokumen CMS (meta.counts.chapters);
         katalog hanya fallback, 0 di katalog tidak menutupi CMS. */
      existing.chapterCount = blueprintChapterCount(meta, doc, existing.catalog);
      existing.imageUrl = blueprintImageUrl(meta, existing.catalog);
      existing.category = blueprintCategory(meta, existing.catalog);
      existing.estimate = blueprintEstimate(meta, existing.catalog);
      if (!existing.key) existing.key = s(meta.key);
    } else {
      const item = ensure(slug);
      item.name = s(doc.title) || titleCase(slug);
      item.key = s(meta.key);
      item.chapterCount = blueprintChapterCount(meta, doc);
      item.bundleApp = s(pricing.bundleApp ?? meta.bundleApp);
      item.imageUrl = blueprintImageUrl(meta);
      item.category = blueprintCategory(meta);
      item.estimate = blueprintEstimate(meta);
      item.deletedPackages = normalizeDeletedBlueprintPackages(meta);
      item.packages = withoutDeletedBlueprintPackages(pricingPackages, item.deletedPackages);
      item.cms = doc;
      item.status = status;
    }
  }

  for (const item of bySlug.values()) {
    const publicValue = publicByKey.get(blueprintPublicKey(item.slug));
    item.publicStatus = s(publicValue?.status).toLowerCase();
    item.publicChapters = publicChapterCount(publicValue);
    /* Terbitan publik fallback terakhir jumlah bab (mis. blueprint
       published belum masuk katalog dan meta tidak terbawa preview). */
    if (!item.chapterCount) item.chapterCount = item.publicChapters;
    item.syncIssues = blueprintSyncIssues({
      status: item.status,
      inCatalog: item.inCatalog,
      catalogStatus: s(item.catalog?.status).toLowerCase(),
      catalogVisible: item.catalog?.visible === true,
      catalogDuplicates: activeCatalogDuplicateCount(item.duplicateCatalog),
      publicStatus: item.publicStatus,
      publicChapters: item.publicChapters,
      publishedRevisions: item.revisions.filter((r) => docStatusOf(r) === "tayang").length,
    });
  }
  const rank = (x: BlueprintItem) => x.status === "tayang" ? 0 : x.status === "draf" ? 1 : 2;
  return [...bySlug.values()].sort((a, b) =>
    rank(a) - rank(b) ||
    n(a.catalog?.orderIndex ?? 99) - n(b.catalog?.orderIndex ?? 99) ||
    a.name.localeCompare(b.name, "id"),
  );
}

const blueprintStatusLabel = (status: BlueprintItem["status"]): string =>
  status === "tayang" ? "Tayang" : status === "draf" ? "Draft" : "Belum ada dokumen";
const blueprintStatusChip = (status: BlueprintItem["status"]): string =>
  status === "tayang" ? "green" : status === "draf" ? "amber" : "grey";

function openBlueprintEditor(ctx: Ctx, item: BlueprintItem) {
  ctx.open({
    title: "Ide Bisnis",
    sub: `Konten blueprint — ${item.name}`,
    icon: "laporan",
    tone: "orange",
    xl: true,
    footerSlot: true,
    body: (
      <BlueprintCms
        slug={item.slug}
        title={item.name}
        chapterCount={item.chapterCount}
        onBack={ctx.close}
      />
    ),
  });
}

/** Nilai baris info yang bisa diedit langsung di tempatnya:
    tampilan diamnya persis baris info biasa (teks tebal + pensil
    samar), diklik berubah jadi input segaris tanpa kotak form.
    Enter / klik luar / tombol centang menyimpan, Esc / tombol ×
    membatalkan, kosongkan lalu simpan untuk menghapus nilai. */
function InlineEditText({
  value,
  display,
  displayClassName,
  emptyLabel = "Belum diisi",
  placeholder,
  ariaLabel,
  maxLength,
  inputMode,
  suggestions,
  collapseSpaces = true,
  disabled = false,
  onSave,
}: {
  value: string;
  /** Teks diam bila beda dari nilai aslinya (mis. nama file gambar). */
  display?: string;
  displayClassName?: string;
  emptyLabel?: string;
  placeholder?: string;
  ariaLabel: string;
  maxLength?: number;
  inputMode?: "text" | "numeric" | "decimal" | "url";
  /** Pilihan cepat saat mengedit; diklik langsung tersimpan. */
  suggestions?: { value: string; label: string }[];
  collapseSpaces?: boolean;
  disabled?: boolean;
  onSave: (next: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const skipBlurRef = useRef(false);

  const commit = async (raw: string) => {
    if (saving) return;
    const next = collapseSpaces ? raw.replace(/\s+/g, " ").trim() : raw.trim();
    if (next === value) {
      setEditing(false);
      setError("");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(next);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Belum bisa disimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };
  const cancel = () => {
    skipBlurRef.current = true;
    setEditing(false);
    setError("");
  };

  if (!editing) {
    return (
      <button
        type="button"
        className="inline-edit-value"
        aria-label={`Ubah ${ariaLabel}: ${value || emptyLabel}`}
        title="Klik untuk mengubah"
        disabled={disabled}
        onClick={() => {
          setDraft(value);
          setError("");
          skipBlurRef.current = false;
          setEditing(true);
        }}
      >
        <span className={value ? displayClassName : "inline-edit-empty"}>
          {value ? (display ?? value) : emptyLabel}
        </span>
        <Icon name="pencil" size={12} />
      </button>
    );
  }
  return (
    <span className="inline-edit-box">
      <span className="inline-edit-line">
        <CustomTextInput
          className="inline-edit-input"
          aria-label={ariaLabel}
          placeholder={placeholder}
          maxLength={maxLength}
          inputMode={inputMode}
          value={draft}
          autoFocus
          autoComplete="off"
          disabled={saving}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            setDraft(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void commit(draft);
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              cancel();
            }
          }}
          onBlur={() => {
            if (skipBlurRef.current) {
              skipBlurRef.current = false;
              return;
            }
            void commit(draft);
          }}
        />
        <button
          type="button"
          className="inline-edit-btn save"
          aria-label={`Simpan ${ariaLabel}`}
          disabled={saving}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => void commit(draft)}
        >
          <Icon name="check" size={15} />
        </button>
        <button
          type="button"
          className="inline-edit-btn"
          aria-label={`Batal mengubah ${ariaLabel}`}
          disabled={saving}
          onMouseDown={(e) => e.preventDefault()}
          onClick={cancel}
        >
          <Icon name="x" size={14} />
        </button>
      </span>
      {saving && <span className="inline-edit-saving" role="status">Menyimpan…</span>}
      {suggestions && suggestions.length > 0 && !saving && (
        <span className="inline-edit-chips">
          {suggestions.map((option) => (
            <button
              key={option.value || "__kosong"}
              type="button"
              className={`inline-edit-chip${option.value === value ? " on" : ""}`}
              aria-label={`Pakai ${ariaLabel} ${option.label}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void commit(option.value)}
            >
              {option.label}
            </button>
          ))}
        </span>
      )}
      {error && <span className="inline-edit-error" role="alert">{error}</span>}
    </span>
  );
}

/** Harga paket sebagai baris info senyap di kartu Katalog & harga:
    harga coret (bila ada, atau label samar untuk menambahnya) dan
    harga jual sama-sama diklik lalu diedit langsung di baris itu,
    tanpa sub-modal form dan tanpa tombol Ubah harga di footer.
    Enter / klik luar menyimpan per nilai; kosongkan harga untuk
    gratis. Ikon hapus di ujung baris menghapus paketnya sekalian
    (bukan cuma harganya), dengan konfirmasi sebaris. Simpan tetap
    lewat api.saveBlueprintPrices dengan daftar paket akhir supaya
    paket lain tidak hilang, termasuk blueprint draft yang belum
    masuk katalog. */
const parseBlueprintPrice = (raw: string): number | null => {
  const text = raw.trim().replace(/^rp\s*/i, "").replace(/\s+/g, "");
  if (!text) return null;
  if (!/^\d+$/.test(text) && !/^\d{1,3}(\.\d{3})+$/.test(text)) {
    throw new Error("Harga harus angka rupiah, contohnya 79000 atau 79.000.");
  }
  const value = Number(text.replace(/\./g, ""));
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("Harga harus angka rupiah, contohnya 79000 atau 79.000.");
  }
  return value;
};
const storedBlueprintPrice = (value: unknown): number | null =>
  value === null || value === undefined || s(value).trim() === "" ? null : n(value);

/** Simpan daftar paket akhir (edit harga, hapus paket, tambah
    kembali) lalu tunggu data segar sebelum baris lain dibuka lagi,
    supaya edit berikutnya tidak menimpa nilai yang baru. */
async function persistBlueprintPackages(
  queryClient: ReturnType<typeof useQueryClient>,
  item: BlueprintItem,
  entries: [string, Row][],
  deletedPackages: DeletedBlueprintPackage[],
) {
  await api.saveBlueprintPrices({
    slug: item.slug,
    name: item.name,
    key: item.key,
    chapterCount: item.chapterCount,
    bundleApp: item.bundleApp,
    tayang: item.status === "tayang",
    packages: Object.fromEntries(entries.map(([key, entry]) => [key, {
      label: s(entry.label) || key,
      price: storedBlueprintPrice(entry.price),
      priceBefore: storedBlueprintPrice(entry.priceBefore),
    }])),
    deletedPackages,
  });
  await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] })
    .catch(() => undefined);
}

function BlueprintPackagePriceInline({
  item,
  packageKey,
  pkg,
  entries,
  savingField,
  onSavingFieldChange,
}: {
  item: BlueprintItem;
  packageKey: string;
  pkg: Row;
  entries: [string, Row][];
  savingField: string | null;
  onSavingFieldChange: (field: string | null) => void;
}) {
  const queryClient = useQueryClient();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const label = s(pkg.label) || titleCase(packageKey);
  const saveField = async (field: "price" | "priceBefore", raw: string) => {
    const nextValue = parseBlueprintPrice(raw);
    onSavingFieldChange(`${packageKey}:${field}`);
    try {
      await persistBlueprintPackages(
        queryClient,
        item,
        entries.map(([key, entry]) => [key, key === packageKey
          ? { ...entry, [field]: nextValue }
          : entry] as [string, Row]),
        item.deletedPackages,
      );
      const fieldLabel = field === "price" ? "Harga" : "Harga coret";
      pushToast("success", nextValue === null || nextValue === 0
        ? field === "price"
          ? `${label} ${item.name} sekarang gratis${packageKey === "blueprint" ? " — materi bisa dibuka" : ""}.`
          : `${fieldLabel} ${label} ${item.name} dikosongkan.`
        : `${fieldLabel} ${label} ${item.name} tersimpan: ${rp(nextValue)}.`);
    } finally {
      onSavingFieldChange(null);
    }
  };
  const deletePackage = async () => {
    onSavingFieldChange(`${packageKey}:delete`);
    try {
      await persistBlueprintPackages(
        queryClient,
        item,
        entries.filter(([key]) => key !== packageKey),
        normalizeDeletedBlueprintPackages(
          { deletedPackages: item.deletedPackages },
          { deletedPackages: [{ key: packageKey, label }] },
        ),
      );
      setConfirmingDelete(false);
      pushToast("success", `Paket ${label} ${item.name} dihapus.`);
    } catch (e) {
      pushToast("error", e instanceof Error
        ? e.message
        : `Paket ${label} belum bisa dihapus. Coba lagi.`);
    } finally {
      onSavingFieldChange(null);
    }
  };
  const price = storedBlueprintPrice(pkg.price);
  const priceBefore = storedBlueprintPrice(pkg.priceBefore);
  return (
    <span className="blueprint-price-inline">
      <InlineEditText
        value={priceBefore === null ? "" : s(priceBefore)}
        display={priceBefore === null ? undefined : rp(priceBefore)}
        displayClassName="blueprint-price-before"
        emptyLabel="Harga coret"
        placeholder="cth. 99.000"
        ariaLabel={`harga coret ${label} ${item.name}`}
        maxLength={20}
        inputMode="numeric"
        collapseSpaces={false}
        disabled={Boolean(savingField && savingField !== `${packageKey}:priceBefore`)}
        onSave={(next) => saveField("priceBefore", next)}
      />
      {priceBefore !== null && <span aria-hidden="true">→</span>}
      <InlineEditText
        value={price === null || price === 0 ? "" : s(price)}
        display={price === null || price === 0 ? undefined : rp(price)}
        emptyLabel={packageKey === "blueprint" ? "Gratis · materi bisa dibuka" : "Gratis"}
        placeholder="Kosong = gratis"
        ariaLabel={`harga ${label} ${item.name}`}
        maxLength={20}
        inputMode="numeric"
        collapseSpaces={false}
        disabled={Boolean(savingField && savingField !== `${packageKey}:price`)}
        onSave={(next) => saveField("price", next)}
      />
      {confirmingDelete ? (
        <span className="blueprint-package-delete-confirm" role="group"
          aria-label={`Konfirmasi hapus paket ${label} ${item.name}`}>
          <span>Hapus paket ini?</span>
          <button
            type="button"
            className="blueprint-package-delete-btn danger"
            disabled={Boolean(savingField)}
            onClick={() => void deletePackage()}
          >
            {savingField === `${packageKey}:delete` ? "Menghapus…" : "Hapus"}
          </button>
          <button
            type="button"
            className="blueprint-package-delete-btn"
            disabled={Boolean(savingField)}
            onClick={() => setConfirmingDelete(false)}
          >
            Batal
          </button>
        </span>
      ) : (
        <button
          type="button"
          className="blueprint-package-delete"
          aria-label={`Hapus paket ${label} ${item.name}`}
          title="Hapus paket harga ini"
          disabled={Boolean(savingField)}
          onClick={() => setConfirmingDelete(true)}
        >
          <Icon name="trash" size={15} />
        </button>
      )}
    </span>
  );
}

/** Paket yang belum ditawarkan (terhapus atau memang belum ada)
    bisa ditambah kembali dari baris senyap di bawah daftar harga;
    harga awalnya kosong = gratis, lalu diedit langsung di barisnya. */
function BlueprintAddPackageInline({
  item,
  entries,
  savingField,
  onSavingFieldChange,
}: {
  item: BlueprintItem;
  entries: [string, Row][];
  savingField: string | null;
  onSavingFieldChange: (field: string | null) => void;
}) {
  const queryClient = useQueryClient();
  const offered = new Set(entries.map(([key]) => key));
  const missing = [
    ...PACKAGE_ORDER
      .filter((key) => !offered.has(key))
      .map((key) => ({
        key,
        label: item.deletedPackages.find((d) => d.key === key)?.label
          || s(DEFAULT_BLUEPRINT_PACKAGES[key]?.label)
          || titleCase(key),
      })),
    ...item.deletedPackages
      .filter((d) => !offered.has(d.key) && !PACKAGE_ORDER.includes(d.key))
      .map((d) => ({ key: d.key, label: d.label || titleCase(d.key) })),
  ];
  if (missing.length === 0) return null;
  const addPackage = async (key: string, label: string) => {
    onSavingFieldChange(`${key}:add`);
    try {
      await persistBlueprintPackages(
        queryClient,
        item,
        [...entries, [key, { label, price: null, priceBefore: null }]],
        item.deletedPackages.filter((d) => d.key !== key),
      );
      pushToast("success", `Paket ${label} ${item.name} ditambah. Atur harganya di barisnya.`);
    } catch (e) {
      pushToast("error", e instanceof Error
        ? e.message
        : `Paket ${label} belum bisa ditambah. Coba lagi.`);
    } finally {
      onSavingFieldChange(null);
    }
  };
  return (
    <span className="blueprint-package-add">
      {missing.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          className="inline-edit-chip"
          aria-label={`Tambah paket ${label} ${item.name}`}
          disabled={Boolean(savingField)}
          onClick={() => void addPackage(key, label)}
        >
          {savingField === `${key}:add` ? "Menambah…" : `+ ${label}`}
        </button>
      ))}
    </span>
  );
}

/** Kartu Katalog & harga modal blueprint. State simpan harga
    bersama mengunci baris harga lain selama satu nilai disimpan,
    supaya edit berurutan tidak saling menimpa data lama. */
function BlueprintCatalogCard({
  item,
  priceEntries,
}: {
  item: BlueprintItem;
  priceEntries: [string, Row][];
}) {
  const [savingField, setSavingField] = useState<string | null>(null);
  const effective = effectiveBlueprintPackages(item);
  const offeredKeys = new Set(priceEntries.map(([key]) => key));
  const hasMissingPackage = PACKAGE_ORDER.some((key) => !offeredKeys.has(key))
    || item.deletedPackages.some((d) => !offeredKeys.has(d.key));
  return (
    <CdInfoCard
      title="Katalog & harga"
      rows={[
        ["Katalog", item.inCatalog ? "Masuk katalog" : "Belum masuk katalog"],
        ["Akses materi", (
          <span
            key="akses-materi"
            className={`chip ${blueprintMaterialAccess(effective) === "gratis" && priceEntries.length > 0 ? "green" : "grey"}`}
          >
            {blueprintMaterialAccessLabel(effective)}
          </span>
        )],
        ...(priceEntries.length === 0
          ? [["Paket harga", "Belum ada paket harga"] as DetailField]
          : priceEntries.map(([k, pkg]) => [
            s(pkg.label) || titleCase(k),
            <BlueprintPackagePriceInline
              key={`harga:${k}:${s(pkg.price)}:${s(pkg.priceBefore)}`}
              item={item}
              packageKey={k}
              pkg={pkg}
              entries={priceEntries}
              savingField={savingField}
              onSavingFieldChange={setSavingField}
            />,
          ] as DetailField)),
        ...(hasMissingPackage
          ? [["Tambah paket", (
            <BlueprintAddPackageInline
              key={`tambah-paket:${priceEntries.map(([k]) => k).join(",")}`}
              item={item}
              entries={priceEntries}
              savingField={savingField}
              onSavingFieldChange={setSavingField}
            />
          )] as DetailField]
          : []),
        ["Terbitan web", item.publicStatus
          ? `${item.publicStatus} · ${num(item.publicChapters)} bab`
          : "Belum ada"],
        ["Sinkronisasi", item.syncIssues.length > 0
          ? item.syncIssues.map((issue) => BLUEPRINT_SYNC_ISSUE_LABEL[issue]).join(" ")
          : "Katalog dan terbitan web sudah sama"],
        ...item.revisions.map((revision) => [
          "Revisi",
          `${s(revision.slug)} · ${s(revision.status) === "published" ? "Tayang" : "Draft"} · ${fmtDateTime(revision.updated_at)}`,
        ] as DetailField),
        ...(item.duplicateCatalog.length > 0
          ? [["Entri dobel", `${num(item.duplicateCatalog.length)} entri disembunyikan dari daftar, datanya tidak dihapus`] as DetailField]
          : []),
      ]}
    />
  );
}

/* Kategori baku filter katalog Ide Bisnis; kategori blueprint
   lain dan kategori baru bebas ikut jadi pilihan cepat. */
const BLUEPRINT_CATEGORY_OPTIONS = [
  "Kuliner", "Toko & Retail", "Jasa", "Petshop",
  "Kesehatan & Kecantikan", "Pendidikan & Kursus", "Daur Ulang", "Lainnya",
];

/** Baris Kategori di kartu Blueprint: edit langsung di barisnya,
    tanpa kartu form terpisah. Pilihan cepat = kategori baku +
    kategori blueprint lain; kategori baru ditulis bebas lalu Enter.
    Simpan menyamakan meta + katalog + terbitan web di Supabase
    lewat api.saveBlueprintCategory. */
function BlueprintCategoryInline({
  item,
  knownCategories,
}: {
  item: BlueprintItem;
  knownCategories: string[];
}) {
  const queryClient = useQueryClient();
  const suggestions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const value of [...BLUEPRINT_CATEGORY_OPTIONS, ...knownCategories, item.category]) {
      const category = value.trim();
      if (!category || seen.has(category.toLowerCase())) continue;
      seen.add(category.toLowerCase());
      list.push(category);
    }
    return [
      ...list.map((category) => ({ value: category, label: category })),
      ...(item.category ? [{ value: "", label: "Tanpa kategori" }] : []),
    ];
  }, [knownCategories, item.category]);
  return (
    <InlineEditText
      value={item.category}
      emptyLabel="Belum ada kategori"
      placeholder="Tulis kategori, lalu Enter"
      ariaLabel={`kategori ${item.name}`}
      maxLength={60}
      suggestions={suggestions}
      onSave={async (category) => {
        await api.saveBlueprintCategory({ slug: item.slug, key: item.key, category });
        void queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
        pushToast("success", category
          ? `Kategori ${item.name} tersimpan: ${category}.`
          : `Kategori ${item.name} dikosongkan.`);
      }}
    />
  );
}

/** Estimasi usaha sebagai baris info senyap: modal, margin, BEP,
    balik modal. Nilai dari Supabase (meta dokumen CMS, fallback
    katalog/terbitan web); teks bebas supaya bisa rentang + satuan
    usaha masing-masing, contohnya jadi placeholder saat diedit.
    Simpan menyamakan meta + katalog + terbitan web lewat
    api.saveBlueprintEstimate. */
const BLUEPRINT_ESTIMATE_FIELDS: {
  key: keyof BlueprintEstimate;
  label: string;
  placeholder: string;
}[] = [
  { key: "modal", label: "Estimasi modal", placeholder: "cth. Rp3–6 juta" },
  { key: "margin", label: "Margin", placeholder: "cth. 35–50%" },
  { key: "bep", label: "BEP", placeholder: "cth. 18 box/hari" },
  { key: "balikModal", label: "Balik modal", placeholder: "cth. 2–4 bulan" },
];

function BlueprintEstimateCard({ item }: { item: BlueprintItem }) {
  const queryClient = useQueryClient();
  return (
    <CdInfoCard
      title="Estimasi usaha"
      rows={BLUEPRINT_ESTIMATE_FIELDS.map((field) => [
        field.label,
        <InlineEditText
          key={field.key}
          value={item.estimate[field.key] ?? ""}
          placeholder={field.placeholder}
          ariaLabel={`${field.label.toLowerCase()} ${item.name}`}
          maxLength={60}
          onSave={async (next) => {
            await api.saveBlueprintEstimate({
              slug: item.slug,
              key: item.key,
              estimate: { ...item.estimate, [field.key]: next || null },
            });
            void queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
            pushToast("success", next
              ? `${field.label} ${item.name} tersimpan: ${next}.`
              : `${field.label} ${item.name} dikosongkan.`);
          }}
        />,
      ] as DetailField)}
    />
  );
}

/** Baris Gambar di kartu Blueprint: thumbnail kecil + nama file,
    keduanya senyap seperti baris info lain. Thumbnail diklik baru
    gambar ukuran asli tampil di overlay (pola bukti pembayaran);
    nama file diklik untuk mengedit URL-nya langsung di baris itu.
    Nilai dari Supabase (meta.image_url dokumen CMS, fallback
    katalog); simpan menyamakan meta + katalog + terbitan web
    lewat api.saveBlueprintImage. */
function BlueprintImageInline({ item }: { item: BlueprintItem }) {
  const queryClient = useQueryClient();
  const [broken, setBroken] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const clampZoom = (v: number) => Math.min(4, Math.max(0.5, Math.round(v * 4) / 4));
  const fileName = useMemo(() => {
    if (!item.imageUrl) return undefined;
    try {
      const segment = new URL(item.imageUrl).pathname.split("/").filter(Boolean).pop();
      return segment ? decodeURIComponent(segment) : item.imageUrl;
    } catch {
      return item.imageUrl;
    }
  }, [item.imageUrl]);

  useEffect(() => {
    setBroken(false);
  }, [item.imageUrl]);

  useEffect(() => {
    if (!overlayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlayOpen(false);
      if (e.key === "+" || e.key === "=") setZoom((v) => clampZoom(v + 0.25));
      if (e.key === "-") setZoom((v) => clampZoom(v - 0.25));
      if (e.key === "0") setZoom(1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [overlayOpen]);

  return (
    <>
      <span className="blueprint-image-inline">
        {item.imageUrl && !broken ? (
          <button
            type="button"
            className="blueprint-image-thumb"
            aria-haspopup="dialog"
            aria-label={`Lihat gambar ${item.name} ukuran asli`}
            onClick={() => { setZoom(1); setOverlayOpen(true); }}
          >
            <img
              src={item.imageUrl}
              alt=""
              loading="lazy"
              onError={() => setBroken(true)}
            />
            <span className="blueprint-image-thumb-hint">
              <Icon name="expand" size={11} />
            </span>
          </button>
        ) : (
          <span className="blueprint-image-thumb empty" aria-hidden="true">
            <Icon name="laporan" size={18} />
          </span>
        )}
        <span className="blueprint-image-main">
          <InlineEditText
            value={item.imageUrl}
            display={fileName}
            emptyLabel="Belum ada gambar"
            placeholder="https://…/gambar-blueprint.webp"
            ariaLabel={`URL gambar ${item.name}`}
            collapseSpaces={false}
            onSave={async (imageUrl) => {
              await api.saveBlueprintImage({ slug: item.slug, key: item.key, imageUrl });
              void queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
              pushToast("success", imageUrl
                ? `Gambar ${item.name} tersimpan.`
                : `Gambar ${item.name} dikosongkan.`);
            }}
          />
          {broken && (
            <span className="inline-edit-error" role="alert">
              Gambar tidak bisa dimuat. Periksa alamat gambarnya.
            </span>
          )}
        </span>
      </span>
      {overlayOpen && item.imageUrl && !broken && (
        <div
          className="proof-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Gambar ${item.name} ukuran asli`}
          onClick={(e) => { if (e.target === e.currentTarget) setOverlayOpen(false); }}
        >
          <div className="proof-overlay-head">
            <div className="proof-overlay-title">
              <b>Gambar {item.name}</b>
              <span>{item.slug}</span>
            </div>
            <div className="proof-overlay-tools">
              <span className="proof-zoom" role="group" aria-label="Zoom gambar blueprint">
                <button
                  type="button"
                  className="proof-tool-btn"
                  aria-label="Zoom out gambar blueprint"
                  disabled={zoom <= 0.5}
                  onClick={() => setZoom((v) => clampZoom(v - 0.25))}
                >
                  <Icon name="minus" size={16} />
                </button>
                <button
                  type="button"
                  className="proof-tool-btn proof-zoom-level"
                  aria-label="Atur zoom gambar blueprint ke pas layar"
                  onClick={() => setZoom(1)}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  className="proof-tool-btn"
                  aria-label="Zoom in gambar blueprint"
                  disabled={zoom >= 4}
                  onClick={() => setZoom((v) => clampZoom(v + 0.25))}
                >
                  <Icon name="plus" size={16} />
                </button>
              </span>
              <a
                className="proof-tool-btn proof-tool-link"
                href={item.imageUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Buka gambar ${item.name} ukuran penuh di tab baru`}
              >
                <Icon name="external" size={15} /> Ukuran penuh
              </a>
              <button
                type="button"
                className="proof-tool-btn"
                aria-label="Tutup gambar ukuran asli"
                autoFocus
                onClick={() => setOverlayOpen(false)}
              >
                <Icon name="x" size={17} />
              </button>
            </div>
          </div>
          <div
            className="proof-overlay-stage"
            onClick={(e) => { if (e.target === e.currentTarget) setOverlayOpen(false); }}
          >
            <div
              className="proof-overlay-canvas"
              style={{ width: `${zoom * 100}%` }}
            >
              <img
                src={item.imageUrl}
                alt={`Gambar ${item.name}`}
                className={zoom > 1 ? "zoomed" : zoom < 1 ? "shrunk" : ""}
                onClick={() => setZoom((v) => (v === 1 ? 2 : 1))}
              />
            </div>
          </div>
          <p className="proof-overlay-note">
            Klik gambar untuk zoom in/out, atau pakai tombol − / + di atas.
          </p>
        </div>
      )}
    </>
  );
}

/* Tombol sinkron di header modal detail blueprint: selalu tampil
   apa pun statusnya, labelnya menunjukkan proses dan hasil
   terakhir (berhasil/gagal menetap, bukan cuma toast), titik
   kuning menandai masih perlu sinkron. Detail statusnya tetap
   tampil sebagai baris info di kartu Katalog & harga. Hasilnya
   dari verifikasi baca ulang di api.syncBlueprintPublication. */
function BlueprintSyncButton({ item }: { item: BlueprintItem }) {
  const queryClient = useQueryClient();
  const [result, setResult] = useState<"success" | "error" | null>(null);
  const sync = useMutation({
    mutationFn: () => api.syncBlueprintPublication({ slug: item.slug }),
    onMutate: () => setResult(null),
    onSuccess: async (res) => {
      /* Muat ulang data dulu supaya chip "Perlu sinkron" ikut
         hilang sebelum hasil berhasil ditampilkan. */
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      if (res.remainingIssues.length === 0) {
        setResult("success");
        pushToast("success",
          `Sinkron berhasil — katalog dan terbitan web ${item.name} sudah sama. ` +
          `Chip "Perlu sinkron" sudah hilang.`);
      } else {
        setResult("error");
        pushToast("error",
          `Sinkron jalan, tapi masih ada yang belum beres: ${res.remainingIssues.join("; ")}. ` +
          `Chip "Perlu sinkron" tetap tampil sampai ini beres.`);
      }
    },
    onError: (e) => {
      setResult("error");
      pushToast("error", `Sinkron gagal: ${
        e instanceof Error ? e.message : "sinkronisasi belum bisa dijalankan."
      } Chip "Perlu sinkron" tetap tampil.`);
    },
  });
  const needsSync = item.syncIssues.length > 0;
  const label = sync.isPending
    ? "Menyinkronkan…"
    : result === "success"
      ? "✓ Tersinkron"
      : result === "error"
        ? "✕ Gagal, coba lagi"
        : "Sinkronkan";
  return (
    <button
      type="button"
      className={`blueprint-sync-btn${result ? ` ${result}` : ""}`}
      aria-label={`Sinkronkan katalog & web ${item.name}${needsSync ? " (perlu sinkron)" : ""}`}
      title={!item.cms
        ? "Buat dokumennya dulu di editor konten, baru bisa disinkronkan."
        : "Sinkronkan katalog & terbitan web"}
      disabled={!item.cms || sync.isPending}
      onClick={() => sync.mutate()}
    >
      <Icon name="sinkron" size={15} />
      <span>{label}</span>
      {needsSync && !sync.isPending && result !== "success" && (
        <span className="blueprint-sync-dot" aria-hidden="true" />
      )}
    </button>
  );
}

/* Tombol Draft + Tayangkan di footer modal detail blueprint:
   ganti status langsung tanpa membuka editor. Status yang sedang
   aktif nonaktif; tanpa dokumen editor keduanya nonaktif (buat
   dulu di editor). Hasilnya toast berhasil/gagal, data dimuat
   ulang supaya chip status, tab, dan katalog ikut berubah. */
function BlueprintStatusButtons({ item }: { item: BlueprintItem }) {
  const queryClient = useQueryClient();
  const change = useMutation({
    mutationFn: (status: "draf" | "tayang") =>
      api.setBlueprintStatus({ slug: item.slug, status }),
    onSuccess: async (_res, status) => {
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      void queryClient.invalidateQueries({ queryKey: ["blueprint-cms", item.slug] });
      pushToast("success", status === "tayang"
        ? blueprintMaterialAccess(effectiveBlueprintPackages(item)) === "gratis"
          ? `${item.name} sudah tayang — gratis, materi bisa dibuka di web Ide Bisnis.`
          : `${item.name} sudah tayang dan bisa dibeli di web Ide Bisnis.`
        : `${item.name} kembali jadi draft — hanya tampil di Control.`);
    },
    onError: (e, status) => {
      pushToast("error", `${status === "tayang" ? "Tayangkan" : "Jadikan draft"} gagal: ${
        e instanceof Error ? e.message : "status belum bisa diganti. Coba lagi sebentar lagi."
      }`);
    },
  });
  const pending = change.isPending ? change.variables : null;
  const noDoc = !item.cms;
  return (
    <>
      <button
        type="button"
        className="btn ghost"
        disabled={noDoc || item.status === "draf" || change.isPending}
        title={noDoc
          ? "Buat dokumennya dulu di editor konten."
          : item.status === "draf"
            ? "Blueprint ini sudah draft."
            : "Turunkan jadi draft, hanya tampil di Control"}
        onClick={() => change.mutate("draf")}
      >
        {pending === "draf" ? "Menjadikan draft…" : "Draft"}
      </button>
      <button
        type="button"
        className="btn"
        disabled={noDoc || item.status === "tayang" || change.isPending}
        title={noDoc
          ? "Buat dokumennya dulu di editor konten."
          : item.status === "tayang"
            ? "Blueprint ini sudah tayang."
            : "Tayangkan di web Ide Bisnis"}
        onClick={() => change.mutate("tayang")}
      >
        <Icon name="check" size={16} />
        {pending === "tayang" ? "Menayangkan…" : "Tayangkan"}
      </button>
    </>
  );
}

function openBlueprintDetail(ctx: Ctx, slug: string) {
  const build = (fresh: Ctx): SheetRender => {
    const allItems = buildBlueprintItems(fresh.data);
    const item = allItems.find((x) => x.slug === slug);
    const knownCategories = allItems.map((x) => x.category).filter(Boolean);
    if (!item) {
      return {
        title: "Blueprint",
        body: <CdEmpty icon="laporan" title="Blueprint tidak ditemukan" text="Muat ulang data lalu coba lagi." />,
      };
    }
    const tayang = item.status === "tayang";
    /* Paket baku tetap tampil sebagai baris harga yang bisa diedit
       langsung walau blueprint draft belum punya harga/katalog. */
    const priceEntries = packageEntries(effectiveBlueprintPackages(item));
    return {
      title: item.name,
      sub: item.slug,
      avatarText: initials(item.name),
      avatarTone: "orange",
      headerActions: (
        <BlueprintSyncButton key={`${item.slug}:sinkron`} item={item} />
      ),
      body: (
        <div className="cd">
          <DetailSummary
            chips={(
              <>
                <span className={`chip ${blueprintStatusChip(item.status)}`}>
                  {blueprintStatusLabel(item.status)}
                </span>
                {item.bundleApp && <span className="chip blue">Bundle {item.bundleApp}</span>}
                {item.category && <span className="chip grey">{item.category}</span>}
                {blueprintMaterialAccess(effectiveBlueprintPackages(item)) === "gratis" && (
                  <span className="chip green">Gratis · materi terbuka</span>
                )}
                {item.syncIssues.length > 0 && <span className="chip amber">Perlu sinkron</span>}
              </>
            )}
            stats={[
              ["Status", blueprintStatusLabel(item.status),
                tayang ? "Dibaca pembeli" : item.status === "draf" ? "Hanya di Control" : "Buat di editor"],
              ["Jumlah bab", item.chapterCount ? `${num(item.chapterCount)} bab` : "—", undefined],
              ["Harga paket", blueprintPriceSummary(item), undefined],
              ["Diperbarui", fmtDate(item.cms?.updated_at ?? item.catalog?.updatedAt),
                fmtDateTime(item.cms?.updated_at ?? item.catalog?.updatedAt)],
            ]}
          />
          <div className="cd-info-grid">
            <CdInfoCard
              title="Blueprint"
              rows={[
                ["Nama blueprint", item.name],
                ["Kategori", (
                  <BlueprintCategoryInline
                    key={`kategori:${item.category}`}
                    item={item}
                    knownCategories={knownCategories}
                  />
                )],
                ["Gambar", (
                  <BlueprintImageInline key={`gambar:${item.imageUrl}`} item={item} />
                )],
                ["Alamat", <span className="mono" key="slug">{item.slug}</span>],
                ["Status", (
                  <span className={`chip ${blueprintStatusChip(item.status)}`} key="st">
                    {blueprintStatusLabel(item.status)}
                  </span>
                )],
                ["Diperbarui", fmtDateTime(item.cms?.updated_at)],
              ]}
            />
            <BlueprintCatalogCard item={item} priceEntries={priceEntries} />
            {/* Estimasi juga baris info senyap yang diedit langsung;
                gambar + kategori sudah jadi baris di kartu Blueprint. */}
            <BlueprintEstimateCard
              key={`${item.slug}:estimasi:${JSON.stringify(item.estimate)}`}
              item={item}
            />
          </div>
          {!item.inCatalog && item.status !== "tayang" && (
            <p className="cd-note">
              Blueprint draft ini hanya tampil di Control dan belum tampil di web.
              Ia tampil di sini supaya tidak hilang dari pengelolaan.
            </p>
          )}
        </div>
      ),
      footer: (
        <>
          <button className="btn ghost" onClick={() => openBlueprintEditor(fresh, item)}>
            <Icon name="pencil" size={16} /> Buka editor konten
          </button>
          <BlueprintStatusButtons key={`${item.slug}:status:${item.status}`} item={item} />
        </>
      ),
    };
  };
  ctx.open({
    title: "Blueprint Ide Bisnis",
    icon: "laporan", tone: "orange", wide: true,
    body: null,
    render: build,
  });
}

/* Maks 10 per halaman (aturan daftar/tabel): semua draft CMS
   tampil satu halaman, tidak ada yang tersembunyi di halaman 2. */
const BLUEPRINT_PAGE_SIZE = 10;

/* Thumbnail kartu blueprint: gambar yang sama dengan field Gambar
   blueprint di modal detail (meta.image_url Supabase, fallback
   katalog). Belum ada gambar / gagal dimuat = ikon generik. */
function BlueprintThumb({ item }: { item: BlueprintItem }) {
  const [failed, setFailed] = useState(false);
  if (!item.imageUrl || failed) {
    return <span className="qico orange"><Icon name="laporan" /></span>;
  }
  return (
    <img
      className="blueprint-thumb"
      src={item.imageUrl}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function BlueprintList({ ctx, items }: { ctx: Ctx; items: BlueprintItem[] }) {
  const [subTab, setSubTab] = useState<"blueprint" | "draft">("blueprint");
  const [page, setPage] = useState(1);
  /* Tab mengikuti status dokumen: Tayang di Blueprint, Draft
     (dan yang belum ada dokumennya) di Draft Blueprint. */
  const tayang = items.filter((x) => x.status === "tayang");
  const draft = items.filter((x) => x.status !== "tayang");
  const list = subTab === "blueprint" ? tayang : draft;
  const pageCount = Math.max(1, Math.ceil(list.length / BLUEPRINT_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = list.slice(
    (safePage - 1) * BLUEPRINT_PAGE_SIZE,
    safePage * BLUEPRINT_PAGE_SIZE,
  );
  const switchTab = (next: "blueprint" | "draft") => {
    setSubTab(next);
    setPage(1);
  };
  return (
    <div>
      <div className="tabs" role="tablist" aria-label="Daftar blueprint">
        <button className={subTab === "blueprint" ? "on" : ""} onClick={() => switchTab("blueprint")}>
          Blueprint · {tayang.length}
        </button>
        <button className={subTab === "draft" ? "on" : ""} onClick={() => switchTab("draft")}>
          Draft Blueprint · {draft.length}
        </button>
      </div>
      {pageItems.length === 0
        ? <CdEmpty icon="laporan" title="Belum ada blueprint"
            text={subTab === "blueprint"
              ? "Belum ada blueprint tayang. Yang draft ada di tab Draft Blueprint."
              : "Belum ada blueprint draft."} />
        : pageItems.map((item) => (
            <button
              key={item.slug}
              type="button"
              className="cd-item cd-item-btn"
              aria-label={`Lihat detail blueprint ${item.name}`}
              onClick={() => openBlueprintDetail(ctx, item.slug)}
            >
              <BlueprintThumb key={item.imageUrl} item={item} />
              <span className="row-main">
                <b>{item.name}</b>
                <span>
                  {item.chapterCount ? `${num(item.chapterCount)} bab · ` : ""}
                  {item.category ? `${item.category} · ` : ""}
                  {item.bundleApp ? `bundle ${item.bundleApp} · ` : ""}
                  {blueprintPriceSummary(item)}
                </span>
              </span>
              {blueprintMaterialAccess(effectiveBlueprintPackages(item)) === "gratis" && (
                <span className="chip green">Gratis</span>
              )}
              {item.syncIssues.length > 0 && (
                <span className="chip amber">Perlu sinkron</span>
              )}
              {item.revisions.length > 0 && (
                <span className="chip grey">
                  {num(item.revisions.length)} revisi
                </span>
              )}
              <span className={`chip ${blueprintStatusChip(item.status)}`}>
                {blueprintStatusLabel(item.status)}
              </span>
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          ))}
      {pageCount > 1 && (
        <div className="pager">
          <button className="btn ghost small" disabled={safePage <= 1}
            onClick={() => setPage(safePage - 1)}>
            Sebelumnya
          </button>
          <span>Halaman {safePage} dari {pageCount}</span>
          <button className="btn ghost small" disabled={safePage >= pageCount}
            onClick={() => setPage(safePage + 1)}>
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}

function IdeBisnisSection({
  ctx,
  orders,
  part,
}: {
  ctx: Ctx;
  orders: Row[];
  part: "blueprint" | "pesanan";
}) {
  if (part === "blueprint") {
    const items = buildBlueprintItems(ctx.data);
    const draftCount = items.filter((x) => x.status === "draf").length;
    return (
      <div>
        <h3 className="cd-section-title">
          Blueprint Ide Bisnis <span>{items.length}</span>
          {draftCount > 0 && <span className="chip amber">{draftCount} draft</span>}
        </h3>
        <p className="cd-lead">
          Klik blueprint untuk membuka detail dan editor kontennya: nama, bab,
          checklist, worksheet, dokumen SOP, dan pratinjau pembeli. Status
          Draft/Tayang di editor menentukan status blueprint.
        </p>
        <BlueprintList ctx={ctx} items={items} />
      </div>
    );
  }

  return (
    <div>
      <div className="cd-section-head">
        <h3 className="cd-section-title">Pesanan <span>{orders.length}</span></h3>
        <button className="btn small" onClick={() => ctx.crud(orderConfig())}>+ Tambah pesanan</button>
      </div>
      {orders.length === 0 ? (
        <CdEmpty icon="wallet" title="Belum ada pesanan"
          text="Belum ada pesanan Ide Bisnis yang masuk." />
      ) : (
        <Paged items={orders} label="pesanan">
          {(pageItems) => pageItems.map((o) => (
          <button key={s(o.id)} type="button" className="cd-item cd-item-btn"
            aria-label={`Lihat detail pesanan ${s(o.buyer_name) || "pembeli"}`}
            onClick={() => openOrderDetail(ctx, o)}>
            <span className="qico green"><Icon name="wallet" /></span>
            <span className="row-main">
              <b>{s(o.buyer_name) || "Pembeli"} · {rp(o.amount)}</b>
              <span>{displayName(o.blueprint_slug)} · Paket {displayName(o.package_key)} · {fmtDateTime(o.created_at)}{verifiedSuffix(o.verified_at)}{orderHasProof(o) ? " · bukti pembayaran masuk" : " · bukti pembayaran belum ada"}</span>
            </span>
            {statusChip(s(o.status))}
            <span className="chev"><Icon name="chev" size={18} /></span>
          </button>
          ))}
        </Paged>
      )}
    </div>
  );
}

/* ---------- Form kontak Klien/Mitra (tulis Supabase) ---------- */
const CLIENT_STATUS_OPTS = [
  { value: "baru", label: "Baru" },
  { value: "dihubungi", label: "Dihubungi" },
  { value: "tertarik", label: "Tertarik" },
  { value: "menunggu_verifikasi", label: "Menunggu verifikasi" },
  { value: "aktif", label: "Aktif" },
  { value: "batal", label: "Batal" },
  { value: "arsip", label: "Arsip" },
];
const PARTNER_STATUS_OPTS = [
  { value: "pending", label: "Menunggu" },
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
  { value: "suspend", label: "Suspend" },
  { value: "ditolak", label: "Ditolak" },
];
/* Tier mitra tidak dipilih manual: dihitung dari item terverifikasi
   sebulan kalender dan reset tiap bulan (lihat REFERRAL_SCHEME). */

/* Multi kontak: satu kontak bisa punya beberapa orang (nama + WA),
   masing-masing dengan status/jabatannya. */
const CONTACT_STATUS_OPTS = [
  "Pemilik",
  "Manajer",
  "Penanggung Jawab",
  "Kasir",
  "Admin",
  "Keluarga",
].map((value) => ({ value, label: value }));

type ExtraContact = { nama: string; wa: string; status: string };

function extraContactsOf(c: Row | null | undefined): ExtraContact[] {
  return arr(c?.kontak_tambahan)
    .map((item) => {
      const row = (item ?? {}) as Row;
      return { nama: s(row.nama), wa: s(row.wa), status: s(row.status) };
    })
    .filter((item) => item.nama || item.wa);
}

/** Pilihan status orang kontak; "Lainnya" membuka isian bebas. */
function StatusKontakField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const known = CONTACT_STATUS_OPTS.some((option) => option.value === value);
  const [custom, setCustom] = useState(Boolean(value) && !known);
  const showCustom = custom || (Boolean(value) && !known);
  return (
    <>
      <div className="crud-checks" role="group" aria-label={label}>
        {CONTACT_STATUS_OPTS.map((option) => {
          const selected = !showCustom && value === option.value;
          return (
            <button key={option.value} type="button"
              className={`crud-check${selected ? " on" : ""}`}
              aria-pressed={selected}
              onClick={() => { setCustom(false); onChange(option.value); }}>
              {selected ? "✓ " : ""}{option.label}
            </button>
          );
        })}
        <button type="button"
          className={`crud-check${showCustom ? " on" : ""}`}
          aria-pressed={showCustom}
          onClick={() => { setCustom(true); if (known) onChange(""); }}>
          {showCustom ? "✓ " : ""}Lainnya
        </button>
      </div>
      {showCustom && (
        <CustomTextInput className="form-input" style={{ marginTop: 9 }}
          aria-label={`${label} lainnya`}
          value={known ? "" : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tulis statusnya, mis. Kepala Toko"
          maxLength={60} />
      )}
    </>
  );
}

/**
 * Teks pencarian kontak: nama pemilik yang tampil, plus nama usaha dan
 * nama pemilik mentah dari baris kliennya supaya kontak tetap ketemu
 * dicari lewat nama usahanya — yang ditampilkan tetap nama pemilik.
 */
function contactSearchText(d: Bootstrap, c: Row): string {
  const businesses = rows(d, "clients")
    .filter(
      (x) =>
        (s(c.client_id) && s(x.id) === s(c.client_id)) ||
        (s(c.global_identity_id) && s(x.global_identity_id) === s(c.global_identity_id)),
    )
    .map((x) => `${s(x.nama_usaha)} ${s(x.nama_pemilik)}`)
    .join(" ");
  const extras = extraContactsOf(c)
    .map((x) => `${x.nama} ${x.wa} ${x.status}`)
    .join(" ");
  return `${s(c.nama)} ${s(c.wa)} ${s(c.kota)} ${s(c.provinsi)} ${s(c.kode_referral)} ${s(c.status_kontak_utama)} ${businesses} ${extras}`.toLowerCase();
}

function contactSummary(c: Row): string {
  const kinds = arr(c.kinds).map(s);
  const parts = [
    s(c.nama) || "Tanpa nama",
    s(c.wa),
    kinds.map((k) => (k === "klien" ? "Klien" : "Mitra")).join(" + "),
  ].filter(Boolean);
  if (kinds.includes("klien") && s(c.status_klien)) {
    parts.push(`status klien ${statusLabel(c.status_klien)}`);
  }
  if (kinds.includes("mitra") && s(c.status_mitra)) {
    parts.push(`status mitra ${statusLabel(c.status_mitra)}`);
  }
  if (s(c.kode_referral)) parts.push(`kode ${s(c.kode_referral)}`);
  if (s(c.status_kontak_utama)) parts.push(`sebagai ${s(c.status_kontak_utama)}`);
  const extras = extraContactsOf(c);
  if (extras.length > 0) {
    parts.push(
      `${extras.length} kontak tambahan (${extras
        .map((x) => `${x.nama}${x.status ? ` · ${x.status}` : ""}`)
        .join(", ")})`,
    );
  }
  return parts.join(" · ");
}

function ContactForm({
  ctx,
  contact,
  onDone,
  onCancel,
  inline = false,
}: {
  ctx: Ctx;
  contact: Row | null;
  onDone: (message?: string) => void;
  onCancel: () => void;
  /** Edit langsung di modal detail: tanpa tombol arsip, sukses langsung kembali ke detail. */
  inline?: boolean;
}) {
  const queryClient = useQueryClient();
  const formId = useId();
  const d = ctx.data;
  const clientRow = contact
    ? rows(d, "clients").find((x) => s(x.id) === s(contact.client_id))
    : undefined;
  const partnerRow = contact
    ? rows(d, "referral_partners").find((x) => s(x.id) === s(contact.partner_id))
    : undefined;
  const clientId = contact && s(contact.client_id) ? s(contact.client_id) : null;
  const partnerId = contact && s(contact.partner_id) ? s(contact.partner_id) : null;
  const archivedNow = contact ? isContactArchived(contact) : false;

  // Nama kontak = nama pemilik; nama usaha hanya di tab Usaha / Outlet.
  // contact.nama sudah dinormalisasi server dari nama pemilik (nama akun
  // lama bisa berisi nama usaha), jadi itu sumber utama form ini.
  const [nama, setNama] = useState(
    s(contact?.nama) || s(clientRow?.nama_pemilik) || s(partnerRow?.nama),
  );
  const [wa, setWa] = useState(s(contact?.wa));
  // Status kontak utama; kontak baru umumnya pemiliknya.
  const [statusKontak, setStatusKontak] = useState(
    s(contact?.status_kontak_utama) || (contact ? "" : "Pemilik"),
  );
  const [extras, setExtras] = useState<ExtraContact[]>(() => extraContactsOf(contact));
  const [kota, setKota] = useState(s(contact?.kota));
  const [provinsi, setProvinsi] = useState(s(contact?.provinsi));
  const [kinds, setKinds] = useState<string[]>(
    contact ? arr(contact.kinds).map(s) : ["klien"],
  );
  const [statusKlien, setStatusKlien] = useState(s(contact?.status_klien) || "baru");
  const [statusMitra, setStatusMitra] = useState(s(contact?.status_mitra) || "aktif");
  const [kodeReferral, setKodeReferral] = useState("");
  const appOptions = [
    ...new Set([
      ...rows(d, "products").map((p) => s(p.app_type)).filter(Boolean),
      s(contact?.app_type),
      "kaki5",
    ].filter(Boolean)),
  ].map((value) => ({ value, label: titleCase(value) }));
  const [appType, setAppType] = useState(s(contact?.app_type) || "kaki5");
  const [success, setSuccess] = useState("");
  const [confirmArchive, setConfirmArchive] = useState(false);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });

  const save = useMutation({
    mutationFn: async () => {
      if (!nama.trim()) throw new Error("Nama kontak wajib diisi.");
      if (!wa.trim()) throw new Error("Nomor WhatsApp wajib diisi.");
      for (const [index, extra] of extras.entries()) {
        if (!extra.nama.trim()) {
          throw new Error(`Kontak tambahan ${index + 1}: nama wajib diisi, atau hapus barisnya.`);
        }
        if (!extra.wa.trim()) {
          throw new Error(`Kontak tambahan ${index + 1} (${extra.nama.trim()}): nomor WhatsApp wajib diisi.`);
        }
        if (!extra.status.trim()) {
          throw new Error(`Kontak tambahan ${index + 1} (${extra.nama.trim()}): status wajib dipilih, misalnya Pemilik, Manajer, atau Penanggung Jawab.`);
        }
      }
      if (kinds.length === 0) throw new Error("Pilih minimal satu peran: Klien atau Mitra.");
      return api.saveContact({
        clientId,
        partnerId,
        nama: nama.trim(),
        wa: wa.trim(),
        kota: kota.trim(),
        provinsi: provinsi.trim(),
        kinds: kinds.filter((k): k is "klien" | "mitra" => k === "klien" || k === "mitra"),
        statusKlien: kinds.includes("klien") ? statusKlien : "",
        statusMitra: kinds.includes("mitra") ? statusMitra : "",
        tierMitra: "", // tier dihitung bulanan, bukan isian manual
        kodeReferral: kodeReferral.trim(),
        appType,
        statusKontak: statusKontak.trim(),
        kontakTambahan: extras.map((extra) => ({
          nama: extra.nama.trim(),
          wa: extra.wa.trim(),
          status: extra.status.trim(),
        })),
      });
    },
    onSuccess: async (res) => {
      await invalidate();
      const message =
        `Kontak tersimpan: ${contactSummary(res.contact)}.` +
        (res.notes.length > 0 ? ` ${res.notes.join(" ")}` : "");
      if (inline) onDone(message);
      else {
        setSuccess(message);
        pushToast("success", message);
      }
    },
    onError: (e) => {
      void invalidate();
      pushToast("error", e instanceof Error ? e.message : "Kontak belum bisa disimpan.");
    },
  });

  const archive = useMutation({
    mutationFn: () =>
      api.setContactArchived({ clientId, partnerId, archived: !archivedNow }),
    onSuccess: async (res) => {
      await invalidate();
      setConfirmArchive(false);
      const message =
        `${archivedNow ? "Kontak dipulihkan" : "Kontak diarsipkan"}: ${contactSummary(res.contact)}.` +
        (res.notes.length > 0 ? ` ${res.notes.join(" ")}` : "");
      setSuccess(message);
      pushToast("success", message);
    },
    onError: (e) => {
      void invalidate();
      pushToast("error", e instanceof Error ? e.message : "Perubahan arsip belum bisa disimpan.");
    },
  });

  const toggleKind = (kind: string) =>
    setKinds((prev) =>
      prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind],
    );

  return (
    <form noValidate
      id={formId}
      className="crud-form"
      onSubmit={(e) => {
        e.preventDefault();
        setSuccess("");
        save.mutate();
      }}
    >
      <div className="crud-grid">
        {kinds.includes("mitra") && !partnerId && (
          <div className="crud-field wide">
            <label className="crud-label" htmlFor="contact-kode">Kode referral</label>
            <CustomTextInput id="contact-kode" className="form-input" aria-label="Kode referral"
              value={kodeReferral} onChange={(e) => setKodeReferral(e.target.value)}
              placeholder="Kosongkan untuk kode otomatis MKS-…" />
            <span className="crud-hint">Bila dikosongkan, kode dibuat otomatis.</span>
          </div>
        )}
        <div className="crud-field">
          <label className="crud-label" htmlFor="contact-nama">Nama kontak *</label>
          <CustomTextInput id="contact-nama" className="form-input" aria-label="Nama kontak"
            value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama pemilik / mitra" />
        </div>
        <div className="crud-field">
          <label className="crud-label" htmlFor="contact-wa">Nomor WhatsApp *</label>
          <CustomTextInput id="contact-wa" className="form-input" aria-label="Nomor WhatsApp"
            value={wa} onChange={(e) => setWa(e.target.value)} placeholder="08…"
            inputMode="tel" autoComplete="tel" />
        </div>
        <div className="crud-field wide">
          <span className="crud-label">Status kontak utama</span>
          <StatusKontakField label="Status kontak utama" value={statusKontak}
            onChange={setStatusKontak} />
          <span className="crud-hint">
            Jabatan orang di atas, misalnya pemilik, manajer, atau penanggung jawab.
          </span>
        </div>
        <div className="crud-field">
          <label className="crud-label" htmlFor="contact-kota">Kota / kabupaten</label>
          <CustomTextInput id="contact-kota" className="form-input" aria-label="Kota atau kabupaten"
            value={kota} onChange={(e) => setKota(e.target.value)} />
        </div>
        <div className="crud-field">
          <label className="crud-label" htmlFor="contact-provinsi">Provinsi</label>
          <CustomTextInput id="contact-provinsi" className="form-input" aria-label="Provinsi"
            value={provinsi} onChange={(e) => setProvinsi(e.target.value)} />
        </div>
        <div className={`crud-field${kinds.includes("mitra") ? "" : " wide"}`}>
          <span className="crud-label">Peran kontak *</span>
          <div className="crud-checks" role="group" aria-label="Peran kontak">
            {[{ value: "klien", label: "Klien" }, { value: "mitra", label: "Mitra" }].map((option) => {
              const selected = kinds.includes(option.value);
              return (
                <button key={option.value} type="button"
                  className={`crud-check${selected ? " on" : ""}`}
                  aria-pressed={selected}
                  onClick={() => toggleKind(option.value)}>
                  {selected ? "✓ " : ""}{option.label}
                </button>
              );
            })}
          </div>
        </div>
        {kinds.includes("mitra") && (
          <div className="crud-field">
            <span className="crud-label">Tier mitra</span>
            <span className="crud-hint">
              Otomatis dari item terverifikasi bulan ini: Bronze 1–10 item 8%,
              Silver 11–50 item 10%, Gold 51+ item 15%. Reset tiap bulan.
            </span>
          </div>
        )}
        {kinds.includes("klien") && (
          <>
            <div className="crud-field wide">
              <span className="crud-label">Status klien</span>
              <ChipSelect label="Status klien" value={statusKlien}
                options={CLIENT_STATUS_OPTS} onChange={setStatusKlien} />
            </div>
            <div className="crud-field wide">
              <span className="crud-label">Aplikasi klien</span>
              <ChipSelect label="Aplikasi klien" value={appType}
                options={appOptions} onChange={setAppType} />
            </div>
          </>
        )}
        {kinds.includes("mitra") && (
          <>
            <div className="crud-field wide">
              <span className="crud-label">Status mitra</span>
              <ChipSelect label="Status mitra" value={statusMitra}
                options={PARTNER_STATUS_OPTS} onChange={setStatusMitra} />
              <span className="crud-hint">
                Status Aktif membuat dompet mitra dan mengaktifkan kode referral;
                Nonaktif/Suspend membatalkan kode referralnya.
              </span>
            </div>
          </>
        )}
      </div>

      <section className="extra-contacts" aria-label="Kontak tambahan">
        <div className="extra-contacts-head">
          <div>
            <h3>Kontak tambahan{extras.length > 0 ? ` (${extras.length})` : ""}</h3>
            <p>
              Orang lain yang bisa dihubungi untuk kontak ini, lengkap dengan
              statusnya — misalnya manajer atau penanggung jawab toko.
            </p>
          </div>
          <button type="button" className="btn ghost small"
            disabled={extras.length >= 10}
            onClick={() =>
              setExtras((prev) => [...prev, { nama: "", wa: "", status: "" }])}>
            + Tambah kontak
          </button>
        </div>
        {extras.length === 0 && (
          <p className="extra-contacts-empty">
            Belum ada kontak tambahan. Tekan “+ Tambah kontak” untuk menambahkan
            nama, nomor WhatsApp, dan statusnya.
          </p>
        )}
        {extras.map((extra, index) => {
          const patch = (field: keyof ExtraContact, value: string) =>
            setExtras((prev) =>
              prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
          return (
            <div className="extra-contact" key={index}>
              <div className="extra-contact-head">
                <b>Kontak tambahan {index + 1}</b>
                <button type="button" className="mini-btn danger"
                  aria-label={`Hapus kontak tambahan ${index + 1}${extra.nama.trim() ? ` (${extra.nama.trim()})` : ""}`}
                  onClick={() =>
                    setExtras((prev) => prev.filter((_, i) => i !== index))}>
                  Hapus
                </button>
              </div>
              <div className="crud-grid">
                <div className="crud-field">
                  <label className="crud-label" htmlFor={`extra-nama-${index}`}>
                    Nama kontak tambahan {index + 1} *
                  </label>
                  <CustomTextInput id={`extra-nama-${index}`} className="form-input"
                    aria-label={`Nama kontak tambahan ${index + 1}`}
                    value={extra.nama}
                    onChange={(e) => patch("nama", e.target.value)}
                    placeholder="Nama orangnya" />
                </div>
                <div className="crud-field">
                  <label className="crud-label" htmlFor={`extra-wa-${index}`}>
                    Nomor WhatsApp tambahan {index + 1} *
                  </label>
                  <CustomTextInput id={`extra-wa-${index}`} className="form-input"
                    aria-label={`Nomor WhatsApp kontak tambahan ${index + 1}`}
                    value={extra.wa}
                    onChange={(e) => patch("wa", e.target.value)}
                    placeholder="08…" inputMode="tel" autoComplete="tel" />
                </div>
                <div className="crud-field wide">
                  <span className="crud-label">Status kontak tambahan {index + 1} *</span>
                  <StatusKontakField
                    label={`Status kontak tambahan ${index + 1}`}
                    value={extra.status}
                    onChange={(value) => patch("status", value)} />
                </div>
              </div>
            </div>
          );
        })}
        {extras.length >= 10 && (
          <p className="extra-contacts-empty">Kontak tambahan maksimal 10 orang per kontak.</p>
        )}
      </section>


      {/* Tombol aksi di footer modal, bukan di dalam konten form. */}
      <SheetFooter>
        {contact && !inline && !success && !confirmArchive && (
          <button type="button" className="btn ghost"
            style={{ color: archivedNow ? "var(--green)" : "var(--red)" }}
            onClick={() => setConfirmArchive(true)}>
            {archivedNow ? "Pulihkan kontak" : "Arsipkan kontak"}
          </button>
        )}
        {contact && confirmArchive && (
          <span className="crud-delete-confirm">
            {archivedNow
              ? "Pulihkan kontak ini? Klien kembali ke status Baru, mitra diaktifkan lagi."
              : "Arsipkan kontak ini? Klien keluar dari daftar aktif, mitra dinonaktifkan dan kode referralnya dibatalkan. Data tidak dihapus."}
            <button type="button" className="btn danger small"
              disabled={archive.isPending}
              onClick={() => archive.mutate()}>
              {archive.isPending ? "Menyimpan…" : archivedNow ? "Ya, pulihkan" : "Ya, arsipkan"}
            </button>
            <button type="button" className="btn ghost small" onClick={() => setConfirmArchive(false)}>
              Batal
            </button>
          </span>
        )}
        <span className="spacer" />
        {success ? (
          <button type="button" className="btn" onClick={() => onDone()}>Selesai</button>
        ) : (
          <>
            <button type="button" className="btn ghost" onClick={onCancel}>Batal</button>
            <button type="submit" form={formId} className="btn" disabled={save.isPending || archive.isPending}>
              {save.isPending ? "Menyimpan…" : contact ? "Simpan perubahan" : "Tambah kontak"}
            </button>
          </>
        )}
      </SheetFooter>
    </form>
  );
}

function openContactForm(ctx: Ctx, contact: Row | null) {
  ctx.open({
    title: contact ? "Ubah Kontak Klien & Mitra" : "Tambah Kontak Klien & Mitra",
    sub: contact ? "Ubah data kontak di bawah ini, lalu simpan." : "Isi data kontak di bawah ini, lalu simpan.",
    icon: "klien",
    tone: "blue",
    wide: true,
    footerSlot: true,
    body: (
      <ContactForm
        ctx={ctx}
        contact={contact}
        onDone={ctx.close}
        onCancel={ctx.close}
      />
    ),
  });
}

/* ---------- Klien & Mitra + Outreach ---------- */
function Klien({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"daftar" | "outreach">("daftar");
  const [filter, setFilter] = useState<"semua" | "klien" | "mitra" | "hybrid" | "arsip">("semua");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const d = ctx.data;
  const contacts = rows(d, "crm_contacts");
  const activeContacts = contacts.filter((c) => !isContactArchived(c));
  const archivedContacts = contacts.filter((c) => isContactArchived(c));
  const orders = rows(d, "ide_bisnis_orders");
  const pending = orders.filter((o) => ["menunggu_pembayaran", "menunggu_verifikasi"].includes(s(o.status)));

  const kinds = (c: Row) => arr(c.kinds).map(s);
  const filtered = contacts.filter((c) => {
    const k = kinds(c);
    const archived = isContactArchived(c);
    if (filter === "arsip" ? !archived : archived) return false;
    if (filter === "klien" && !k.includes("klien")) return false;
    if (filter === "mitra" && !k.includes("mitra")) return false;
    if (filter === "hybrid" && !(k.includes("klien") && k.includes("mitra"))) return false;
    return contactSearchText(d, c).includes(q.trim().toLowerCase());
  });

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Tab klien dan mitra">
        <button className={tab === "daftar" ? "on" : ""} onClick={() => setTab("daftar")}>Daftar · {activeContacts.length}</button>
        <button className={tab === "outreach" ? "on" : ""} onClick={() => { setTab("outreach"); setPage(0); }}>
          Outreach · {num(rows(d, "outreach_contacts").length)}
        </button>
      </div>

      {pending.length > 0 && tab === "daftar" && (
        <section className="card" style={{ borderColor: "var(--amber)" }}>
          <div className="card-head">
            <div><h2>Verifikasi pesanan ({pending.length})</h2>
              <div className="card-sub">Pesanan Ide Bisnis yang menunggu pembayaran atau verifikasi.</div></div>
          </div>
          <Paged items={pending} label="pesanan menunggu">
            {(pageItems) => pageItems.map((o) => (
            <button key={s(o.id)} type="button" className="row-item"
              aria-label={`Lihat detail pesanan ${s(o.buyer_name) || "pembeli"}`}
              onClick={() => openOrderDetail(ctx, o, { allowReject: true })}>
              <span className="qico amber"><Icon name="wallet" /></span>
              <span className="row-main">
                <b>{s(o.buyer_name) || "Pembeli"} · {rp(o.amount)}</b>
                <span>{displayName(o.blueprint_slug)} · Paket {displayName(o.package_key)} · {displayName(o.payment_method)} · {fmtDateTime(o.created_at)}{verifiedSuffix(o.verified_at)}
                  {orderHasProof(o) ? " · bukti pembayaran sudah masuk" : " · belum ada bukti pembayaran"}</span>
              </span>
              {statusChip(s(o.status))}
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
            ))}
          </Paged>
        </section>
      )}

      {tab === "daftar" ? (
        <>
          <div className="toolbar">
            <CustomSearchBox ariaLabel="Cari klien atau mitra" placeholder="Cari nama, WA, kota, kode referral…"
              style={{ display: "flex" }} value={q} onChange={setQ} />
            <div className="seg" role="group" aria-label="Filter peran">
              {(["semua", "klien", "mitra", "hybrid", "arsip"] as const).map((f) => (
                <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
                  {f === "semua" ? "Semua" : f === "hybrid" ? "Klien+Mitra" : f === "arsip" ? `Arsip · ${archivedContacts.length}` : titleCase(f)}
                </button>
              ))}
            </div>
            <button className="btn" onClick={() => openContactForm(ctx, null)}>+ Tambah kontak</button>
          </div>
          <section className="card">
            <div className="card-head"><div>
              <h2>{filter === "arsip" ? "Arsip klien & mitra" : "Daftar klien & mitra"} ({filtered.length})</h2>
              <div className="card-sub">
                {filter === "arsip"
                  ? "Kontak terarsip tidak tampil di daftar aktif. Buka kontaknya untuk memulihkan."
                  : <>
                      {activeContacts.filter((c) => kinds(c).includes("klien") && !kinds(c).includes("mitra")).length} klien saja ·{" "}
                      {activeContacts.filter((c) => kinds(c).includes("klien") && kinds(c).includes("mitra")).length} klien+mitra ·{" "}
                      {activeContacts.filter((c) => !kinds(c).includes("klien") && kinds(c).includes("mitra")).length} mitra saja
                      {archivedContacts.length > 0 ? ` · ${archivedContacts.length} di arsip` : ""}
                    </>}
              </div>
            </div></div>
            {filtered.length === 0
              ? <Empty
                  title={filter === "arsip" ? "Arsip kosong" : "Tidak ada kontak yang cocok"}
                  text={filter === "arsip"
                    ? "Kontak yang diarsipkan akan tampil di sini dan bisa dipulihkan kapan saja."
                    : "Coba ubah filter peran atau kata kunci pencarian."}
                />
              : <Paged key={`${filter}-${q}`} items={filtered} label="kontak">
                  {(pageItems, offset) => pageItems.map((c, i) => (
                  <button key={s(c.identity_key) || offset + i} className="row-item" onClick={() => openContact(ctx, c)}>
                    <span className="avatar" style={{ width: 42, height: 42 }}>{initials(s(c.nama))}</span>
                    <span className="row-main">
                      <b>{s(c.nama) || "Tanpa nama"}</b>
                      <span>{s(c.wa)} · {[s(c.kota), s(c.provinsi)].filter(Boolean).join(", ") || "Kota belum tercatat"}
                        {arr(c.app_types).length > 0 ? ` · ${arr(c.app_types).map(s).join(", ")}` : ""}</span>
                    </span>
                    {kinds(c).includes("klien") && <span className="chip blue">Klien{s(c.status_klien) ? ` · ${statusLabel(c.status_klien)}` : ""}</span>}
                    {kinds(c).includes("mitra") && <span className="chip orange">Mitra{s(c.status_mitra) && s(c.status_mitra) !== "aktif" ? ` · ${statusLabel(c.status_mitra)}` : ""}</span>}
                    {extraContactsOf(c).length > 0 && (
                      <span className="chip blue">+{extraContactsOf(c).length} kontak</span>
                    )}
                    {isContactArchived(c) && <span className="chip grey">Arsip</span>}
                    <span className="chev"><Icon name="chev" size={18} /></span>
                  </button>
                  ))}
                </Paged>}
          </section>
        </>
      ) : (
        <Outreach ctx={ctx} page={page} setPage={setPage} />
      )}
    </>
  );
}

function OutreachSentButton({ row, onDone }: { row: Row; onDone?: () => void }) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () =>
      api.saveOutreach({
        id: s(row.id),
        nama: s(row.nama),
        nomorWa: s(row.nomor_wa),
        kategori: s(row.kategori),
        alamat: s(row.alamat),
        catatan: s(row.catatan),
        status: "terkirim",
        sentCount: n(row.sent_count) + 1,
        lastContactAt: new Date().toISOString(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      onDone?.();
    },
    onError: (e) => {
      void queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      pushToast("error", e instanceof Error ? e.message : "Perubahan belum bisa disimpan.");
    },
  });
  return (
    <>
      <button
        type="button"
        className="mini-btn green"
        disabled={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? "Menyimpan…" : "Tandai terkirim"}
      </button>
    </>
  );
}

function Outreach({ ctx, page, setPage }: { ctx: Ctx; page: number; setPage: (p: number) => void }) {
  const [status, setStatus] = useState("semua");
  const [kategori, setKategori] = useState("semua");
  const [q, setQ] = useState("");
  const d = ctx.data;
  const all = rows(d, "outreach_contacts");
  const kategoris = [...new Set(all.map((o) => s(o.kategori) || "Tanpa kategori"))].sort();
  const filtered = all.filter((o) => {
    if (status !== "semua" && s(o.status) !== status) return false;
    if (kategori !== "semua" && (s(o.kategori) || "Tanpa kategori") !== kategori) return false;
    return `${s(o.nama)} ${s(o.nomor_wa)} ${s(o.alamat)}`.toLowerCase().includes(q.trim().toLowerCase());
  });
  const pageSize = LIST_PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const slice = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);
  const waMsgs = rows(d, "outreach_whatsapp_messages");

  return (
    <>
      <div className="toolbar">
        <CustomSearchBox ariaLabel="Cari outreach" placeholder="Cari nama usaha, WA, alamat…"
          style={{ display: "flex" }} value={q}
          onChange={(v) => { setQ(v); setPage(0); }} />
        <div className="seg" role="group" aria-label="Filter status outreach">
          {["semua", "belum", "terkirim"].map((st) => (
            <button key={st} className={status === st ? "on" : ""} onClick={() => { setStatus(st); setPage(0); }}>
              {st === "semua" ? `Semua ${num(all.length)}` : `${statusLabel(st)} ${num(all.filter((o) => s(o.status) === st).length)}`}
            </button>
          ))}
        </div>
        <CustomSelect ariaLabel="Filter kategori outreach" value={kategori}
          className="toolbar-select"
          options={[
            { value: "semua", label: "Semua kategori" },
            ...kategoris.map((k) => ({ value: k, label: k })),
          ]}
          onChange={(v) => { setKategori(v); setPage(0); }} />
        <button className="btn" onClick={() => ctx.crud(outreachConfig())}>+ Tambah outreach</button>
      </div>
      <section className="card">
        <div className="card-head"><div>
          <h2>Daftar outreach ({num(filtered.length)})</h2>
          <div className="card-sub">Calon klien yang sedang ditindaklanjuti · {num(waMsgs.length)} riwayat tindak lanjut WhatsApp tercatat.</div>
        </div></div>
        {slice.length === 0
          ? <Empty title="Tidak ada kontak yang cocok" text="Coba ubah status, kategori, atau kata kunci pencarian." />
          : slice.map((o) => {
              const msgs = waMsgs.filter((m) => s(m.outreach_contact_id) === s(o.id));
              return (
                <button key={s(o.id)} type="button" className="row-item"
                  aria-label={`Lihat detail outreach ${s(o.nama) || "kontak"}`}
                  onClick={() => openOutreachDetail(ctx, o, msgs)}>
                  <span className="qico amber"><Icon name="send" /></span>
                  <span className="row-main">
                    <b>{s(o.nama) || "Tanpa nama"}</b>
                    <span>{s(o.kategori) || "Tanpa kategori"} · {s(o.nomor_wa)} · {s(o.alamat)}</span>
                  </span>
                  {msgs.length > 0 && <span className="chip green">{msgs.length} WA</span>}
                  {statusChip(s(o.status))}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
              );
            })}
        <Pager page={safePage} pages={pages} total={filtered.length}
          label="kontak outreach" onPage={setPage} />
      </section>
    </>
  );
}

/* ---------- detail kontak: kartu ringkasan + tab + edit inline ---------- */

function CdInfoCard({
  title,
  rows: infoRows,
  className = "",
  children,
}: {
  title: string;
  rows: [string, ReactNode][];
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={`cd-card ${className}`.trim()}>
      <h3>{title}</h3>
      <dl className="cd-rows">
        {infoRows.map(([label, value], index) => (
          <div className="cd-row" key={`${label}-${index}`}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  );
}

function CdEmpty({ icon, title, text, action }: {
  icon: string; title: string; text: string; action?: ReactNode;
}) {
  return (
    <div className="cd-empty">
      <span className="qico grey"><Icon name={icon} /></span>
      <b>{title}</b>
      <p>{text}</p>
      {action}
    </div>
  );
}

/**
 * Modal detail usaha/outlet, menumpuk di atas modal kontak: menutupnya
 * kembali ke tab Usaha / Outlet, bukan keluar dari kontak. Semua isi dari
 * baris `clients` yang sudah termuat + lisensi terkait akun kontak ini.
 */
function OutletDetailModal({ ctx, outlet: x, contactName, licenses, devices, onClose }: {
  ctx: Ctx;
  outlet: Row;
  contactName: string;
  licenses: Row[];
  devices: Row[];
  onClose: () => void;
}) {
  useEffect(() => {
    // Esc hanya menutup modal usaha ini, bukan modal kontak di bawahnya.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const name = s(x.nama_usaha) || s(x.nama_pemilik) || "Outlet";
  const wilayah = [s(x.kecamatan), s(x.kabkota), s(x.provinsi)].filter(Boolean).join(", ");
  const alamat = [s(x.alamat_detail), s(x.desa), s(x.kecamatan), s(x.kabkota), s(x.provinsi)]
    .filter(Boolean).join(", ");
  const blank = "Belum tercatat";
  const txText = n(x.tx_month) > 0
    ? `${num(n(x.tx_used))} dari ${num(n(x.tx_month))}`
    : n(x.tx_used) > 0 ? num(n(x.tx_used)) : blank;

  return (
    <div className="overlay nested" onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <div className="sheet contact outlet" role="dialog" aria-modal="true"
        aria-label={`Detail usaha ${name}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <div className="sheet-avatar" aria-hidden="true">{initials(name)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>{name}</h2>
            <div className="sub">
              {[titleCase(s(x.app_type)), wilayah].filter(Boolean).join(" · ") || "Usaha / outlet"}
            </div>
          </div>
          <button className="icon-btn" aria-label="Tutup detail usaha" autoFocus onClick={onClose}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="sheet-body">
          <div className="cd">
            <section className="cd-summary" aria-label="Ringkasan usaha">
              <div className="cd-chip-row">
                {statusChip(s(x.status))}
                {s(x.license_status) && (
                  <span className="chip blue">Lisensi {statusLabel(x.license_status)}</span>
                )}
                {contactName && <span className="chip grey">Kontak: {contactName}</span>}
              </div>
              <div className="cd-summary-grid">
                <div className="cd-summary-stat">
                  <span>Aplikasi</span>
                  <b>{titleCase(s(x.app_type)) || "—"}</b>
                  <small>{statusLabel(x.status)}</small>
                </div>
                <div className="cd-summary-stat">
                  <span>Dibayar</span>
                  <b>{n(x.price_paid) > 0 ? rp(x.price_paid) : "—"}</b>
                  <small>{n(x.price_paid) > 0
                    ? (n(x.purchase_discount) > 0 ? `Diskon ${rp(x.purchase_discount)}` : "Pembayaran tercatat")
                    : "Belum ada pembayaran tercatat"}</small>
                </div>
                <div className="cd-summary-stat">
                  <span>Transaksi</span>
                  <b>{txText === blank ? "—" : txText}</b>
                  <small>Terpakai bulan ini</small>
                </div>
                <div className="cd-summary-stat">
                  <span>Terakhir terlihat</span>
                  <b>{fmtDateTime(x.last_seen)}</b>
                  <small>Terdaftar {fmtDate(x.created_at)}</small>
                </div>
              </div>
            </section>

            {/* Dua kolom mandiri, bukan grid baris: kartu Pembayaran yang
                tinggi (foto bukti) tidak lagi mendorong Aktivitas ke
                bawah meninggalkan celah kosong di kolom kiri — Aktivitas
                naik tepat di bawah Lisensi & perangkat. Di HP urutan
                kartu kembali seperti semula (cd-morder-*). */}
            <div className="cd-info-columns">
              <div className="cd-info-col">
                <CdInfoCard
                  className="cd-morder-1"
                  title="Identitas usaha"
                  rows={[
                    ["Nama usaha", s(x.nama_usaha) || blank],
                    ["Nama pemilik", s(x.nama_pemilik) || blank],
                    ["WhatsApp", <span className="mono" key="wa">{s(x.no_whatsapp) || blank}</span>],
                    ["Email", s(x.email) || blank],
                    ["Aplikasi", titleCase(s(x.app_type)) || blank],
                  ]}
                />
                <CdInfoCard
                  className="cd-morder-3"
                  title="Lisensi & perangkat"
                  rows={[
                    ["Status lisensi", statusLabel(x.license_status)],
                    ["Serial lisensi", <span className="mono" key="serial">{s(x.license_serial_masked) || blank}</span>],
                    ["Lisensi berakhir", fmtDate(x.license_expires_at)],
                    ["Kode perangkat", <span className="mono" key="device">{s(x.device_code) || blank}</span>],
                    ["Perangkat", [s(x.device_type), s(x.os)].filter(Boolean).join(" · ") || blank],
                  ]}
                />
                <CdInfoCard
                  className="cd-morder-5"
                  title="Aktivitas"
                  rows={[
                    ["Terdaftar", fmtDate(x.created_at)],
                    ["Pertama terlihat", fmtDateTime(x.first_seen)],
                    ["Terakhir terlihat", fmtDateTime(x.last_seen)],
                    ["Terverifikasi", fmtDate(x.verified_at)],
                    ["Diaktifkan", fmtDate(x.activated_at)],
                  ]}
                />
                {s(x.notes) && (
                  <CdInfoCard className="cd-morder-6" title="Catatan" rows={[["Catatan", s(x.notes)]]} />
                )}
              </div>
              <div className="cd-info-col">
                <CdInfoCard
                  className="cd-morder-2"
                  title="Alamat"
                  rows={[
                    ["Alamat lengkap", alamat || blank],
                    ["Desa / kelurahan", s(x.desa) || blank],
                    ["Kecamatan", s(x.kecamatan) || blank],
                    ["Kota / kabupaten", s(x.kabkota) || blank],
                    ["Provinsi", s(x.provinsi) || blank],
                  ]}
                />
                <CdInfoCard
                  className="cd-morder-4"
                  title="Pembayaran & asal"
                  rows={[
                    ["Dibayar", n(x.price_paid) > 0 ? rp(x.price_paid) : "Belum ada pembayaran tercatat"],
                    ["Diskon pembelian", n(x.purchase_discount) > 0 ? rp(x.purchase_discount) : "—"],
                    ["Bukti pembayaran", clientHasProof(x) ? "Foto bukti sudah masuk" : "Belum ada foto bukti"],
                    ["Kode referral", <span className="mono" key="ref">{s(x.referred_by_code) || "—"}</span>],
                    ["Sumber", [s(x.lead_source), s(x.source)].filter(Boolean).map(titleCase).join(" · ") || blank],
                    ["Status usaha", statusLabel(x.status)],
                  ]}
                >
                  <div className="proof-section">
                    <h3>Foto bukti pembayaran</h3>
                    <ClientProofField client={x} />
                  </div>
                </CdInfoCard>
              </div>
            </div>

            <div>
              <h3 className="cd-section-title">Lisensi terkait <span>{licenses.length}</span></h3>
              {licenses.length === 0
                ? <CdEmpty icon="key" title="Belum ada lisensi terkait"
                    text="Belum ada lisensi aplikasi ini yang terhubung ke akun kontak pemilik usaha." />
                : <Paged items={licenses} label="lisensi">
                    {(pageItems) => pageItems.map((l) => (
                    <button key={s(l.id)} type="button" className="cd-item cd-item-btn"
                      aria-label={`Lihat detail lisensi ${titleCase(s(l.app_type))}`}
                      onClick={() => { onClose(); openLicenseDetail(ctx, l); }}>
                      <span className="qico blue"><Icon name="key" /></span>
                      <span className="row-main">
                        <b>{titleCase(s(l.app_type))} · {titleCase(s(l.plan))}</b>
                        <span>
                          Serial {s(l.current_serial_masked) || "—"} ·{" "}
                          {devices.filter((dv) => s(dv.license_id) === s(l.id)).length} perangkat ·{" "}
                          berakhir {fmtDate(l.expires_at)}
                        </span>
                      </span>
                      {statusChip(s(l.status))}
                      <span className="chev"><Icon name="chev" size={18} /></span>
                    </button>
                    ))}
                  </Paged>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ContactDetail({ ctx, c, gone = false }: { ctx: Ctx; c: Row; gone?: boolean }) {
  const queryClient = useQueryClient();
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteUnderstood, setDeleteUnderstood] = useState(false);
  const [forceUnderstood, setForceUnderstood] = useState(false);
  // Server menemukan penghalang yang belum terlihat dari data layar
  // (mis. baris mitra lain seidentitas): dialog tetap dibuka dan
  // persetujuan tambahan ditawarkan, bukan berhenti di pesan error.
  const [serverBlocked, setServerBlocked] = useState(false);
  const [deleted, setDeleted] = useState(false);
  // Usaha/outlet yang modal detailnya sedang dibuka (id baris clients);
  // barisnya dicari ulang dari data terbaru tiap render.
  const [outletId, setOutletId] = useState<string | null>(null);
  const d = ctx.data;
  const identity = rows(d, "global_identities").find((g) => s(g.id) === s(c.global_identity_id));
  const clientRows = rows(d, "clients").filter(
    (x) => s(x.id) === s(c.client_id) || (c.global_identity_id && s(x.global_identity_id) === s(c.global_identity_id)));
  const partner = rows(d, "referral_partners").find(
    (x) => s(x.id) === s(c.partner_id) ||
      (c.global_identity_id && s(x.global_identity_id) === s(c.global_identity_id)) ||
      (s(c.kode_referral) && s(x.code) === s(c.kode_referral)));
  const wallet = partner
    ? rows(d, "referral_wallets").find((w) => s(w.partner_id) === s(partner.id))
    : undefined;
  const payouts = partner
    ? rows(d, "payout_requests").filter((p) => s(p.partner_id) === s(partner.id))
    : [];
  const licenses = rows(d, "licenses").filter(
    (l) => c.global_identity_id && s(l.global_identity_id) === s(c.global_identity_id));
  const devices = rows(d, "license_devices");
  const memberships = rows(d, "app_memberships").filter(
    (m) => c.global_identity_id && s(m.global_identity_id) === s(c.global_identity_id));
  const waMsgs = rows(d, "crm_whatsapp_messages").filter(
    (m) => (c.client_id && s(m.client_id) === s(c.client_id)) ||
           (c.partner_id && s(m.partner_id) === s(c.partner_id)) ||
           s(m.phone_e164).replace(/\D/g, "").endsWith(s(c.wa).replace(/\D/g, "").slice(-9)));
  const orders = rows(d, "ide_bisnis_orders").filter(
    (o) => (c.global_identity_id && s(o.global_identity_id) === s(c.global_identity_id)) ||
           s(o.buyer_wa).replace(/\D/g, "").endsWith(s(c.wa).replace(/\D/g, "").slice(-9)));
  const redemptions = rows(d, "code_redemptions").filter(
    (r) => partner && s(r.referrer_partner_id) === s(partner.id));
  /* Ringkasan referral bulan ini — rumus sama persis RPC
     referral_monthly_summary yang dibaca dashboard mitra
     (account_my_ide_referral): item terverifikasi bulan berjalan,
     tier mitra bulanan/user biasa Bronze 8%, fee per item cap
     Rp300rb, fee TES dipisah dan tidak bisa dicairkan. */
  const refGid = s(partner?.global_identity_id) || s(c.global_identity_id);
  const refIsMitra = partner?.is_mitra === true;
  const refPeriod = (() => {
    const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  })();
  const refCode = s(partner?.code) || s(c.kode_referral);
  const refItemsAll = rows(d, "referral_items").filter((i) =>
    ((refGid && s(i.owner_gid) === refGid) ||
      (refCode && s(i.referral_code) === refCode)) &&
    s(i.status) === "terverifikasi" &&
    !(refGid && s(i.buyer_gid) === refGid));
  const refItems = refItemsAll.filter((i) => s(i.period_month).slice(0, 10) === refPeriod);
  const refTier = !refIsMitra
    ? { name: "Bronze", pct: 8 }
    : refItems.length >= 51 ? { name: "Gold", pct: 15 }
    : refItems.length >= 11 ? { name: "Silver", pct: 10 }
    : { name: "Bronze", pct: 8 };
  const refFeeOf = (i: Row) => Math.min(300000, Math.floor(n(i.item_price) * refTier.pct / 100));
  const refFee = refItems.reduce((a, i) => a + refFeeOf(i), 0);
  const refFeeTest = refItems.filter((i) => i.is_test === true)
    .reduce((a, i) => a + refFeeOf(i), 0);
  /* Fee per item mengikuti tier bulan verifikasinya sendiri
     (period_month), bukan tier bulan berjalan. */
  const refFeeOfItem = (i: Row) => {
    const period = s(i.period_month).slice(0, 10);
    const count = refItemsAll.filter((x) => s(x.period_month).slice(0, 10) === period).length;
    const pct = !refIsMitra ? 8 : count >= 51 ? 15 : count >= 11 ? 10 : 8;
    return Math.min(300000, Math.floor(n(i.item_price) * pct / 100));
  };
  const refItemsSorted = [...refItemsAll].sort((a, b) =>
    s(b.verified_at).localeCompare(s(a.verified_at)));
  const refPayoutDue = (() => {
    const [y = 0, m = 0] = refPeriod.split("-").map(Number);
    const due = new Date(y, m, refIsMitra ? 7 : 14);
    return fmtDate(due.toISOString());
  })();
  const kinds = arr(c.kinds).map(s);
  // Penghalang hapus permanen dari data yang sudah termuat, supaya dialog
  // konfirmasi menyebut penyebabnya di depan — kontak berriwayat keuangan
  // (mis. data demo bersaldo + pencairan) tidak lagi gagal dengan pesan
  // generik sesudah tombol ditekan. Server tetap memeriksa ulang.
  const deleteBlockers: string[] = [];
  if (clientRows.some((x) => n(x.price_paid) > 0)) {
    deleteBlockers.push("pembayaran klien yang tercatat");
  }
  if (
    wallet &&
    (n(wallet.points_balance) > 0 ||
      n(wallet.points_pending) > 0 ||
      n(wallet.rupiah_balance) > 0 ||
      n(wallet.withdrawable) > 0)
  ) {
    deleteBlockers.push(
      `saldo dompet mitra${n(wallet.rupiah_balance) > 0 ? ` (${rp(wallet.rupiah_balance)})` : ""}`,
    );
  }
  if (payouts.length > 0) {
    deleteBlockers.push(`${payouts.length} riwayat pencairan mitra`);
  }
  if (redemptions.length > 0) {
    deleteBlockers.push(`kode referral sudah dipakai ${redemptions.length} kali`);
  }
  const needsForceDelete = deleteBlockers.length > 0 || serverBlocked;
  const archived = isContactArchived(c);
  const busy = editing || confirmArchive || confirmDelete;
  // Nama pemilik (dinormalisasi server), bukan nama usaha atau nama akun
  // lama yang bisa berisi nama usaha; usaha ada di tab Usaha / Outlet.
  const contactName = s(c.nama);

  const archive = useMutation({
    mutationFn: () =>
      api.setContactArchived({
        clientId: s(c.client_id) || null,
        partnerId: s(c.partner_id) || null,
        archived: !archived,
      }),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      setConfirmArchive(false);
      const message =
        `${archived ? "Kontak dipulihkan" : "Kontak diarsipkan"}: ${contactSummary(res.contact)}.` +
        (res.notes.length > 0 ? ` ${res.notes.join(" ")}` : "");
      setSuccess(message);
      pushToast("success", message);
    },
    onError: (e) => {
      void queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      setConfirmArchive(false);
      pushToast("error", userErrorMessage(e, "Perubahan arsip belum bisa disimpan. Periksa koneksi lalu coba lagi."));
    },
  });

  const remove = useMutation({
    mutationFn: () =>
      api.deleteContact({
        clientId: s(c.client_id) || null,
        partnerId: s(c.partner_id) || null,
        identityId: s(c.global_identity_id) || null,
        // Hanya true sesudah pemilik mencentang persetujuan tambahan di
        // dialog (tombol nonaktif sebelum itu).
        force: needsForceDelete,
      }),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      setConfirmDelete(false);
      setDeleted(true);
      setSuccess(
        "Kontak sudah dihapus permanen." +
          (res.notes.length > 0 ? ` ${res.notes.join("; ")}.` : ""),
      );
    },
    onError: (e) => {
      void queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
      const message = userErrorMessage(
        e,
        "Kontak belum bisa dihapus permanen dan datanya belum terhapus. Periksa koneksi lalu coba lagi, atau pakai Arsipkan kontak.",
      );
      if (/tidak bisa dihapus permanen karena/.test(message)) {
        // Pengaman keuangan server yang menahan, bukan kegagalan koneksi:
        // dialog tetap terbuka, penyebabnya ditampilkan, dan persetujuan
        // tambahan ditawarkan supaya pemilik bisa memutuskan.
        setServerBlocked(true);
        setForceUnderstood(false);
        pushToast("error", message);
        return;
      }
      setConfirmDelete(false);
      setDeleteUnderstood(false);
      setForceUnderstood(false);
      pushToast("error", message);
    },
  });

  const editRef = useRef<HTMLElement | null>(null);
  const confirmRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!editing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    editRef.current?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }, [editing]);
  useEffect(() => {
    if (!confirmArchive && !confirmDelete) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    confirmRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [confirmArchive, confirmDelete]);

  if (deleted || gone) {
    return (
      <div className="cd-deleted">
        <span className="qico green cd-deleted-ico"><Icon name="check" size={26} /></span>
        <h3>Kontak sudah terhapus</h3>
        <p>{success || "Kontak ini sudah tidak ada di daftar Klien & Mitra."}</p>
        <SheetFooter>
          <button className="btn" onClick={ctx.close}>Kembali</button>
        </SheetFooter>
      </div>
    );
  }

  const roleText = [
    kinds.includes("klien") ? "Klien" : "",
    kinds.includes("mitra") ? "Mitra" : "",
  ].filter(Boolean).join(" + ") || "—";
  const stats: [string, string, string?][] = [
    ["Peran", roleText, archived ? "Sedang diarsipkan" : "Aktif di daftar"],
    kinds.includes("klien")
      ? ["Status klien", statusLabel(c.status_klien), arr(c.app_types).map(s).filter(Boolean).join(", ") || undefined]
      : ["Pesanan", `${orders.length} pesanan`, orders.length > 0 ? rp(orders.reduce((a, o) => a + n(o.amount), 0)) : undefined],
    kinds.includes("mitra")
      ? ["Mitra", statusLabel(c.status_mitra), s(c.kode_referral) || undefined]
      : ["Riwayat WA", `${waMsgs.length} pesan`, undefined],
    partner
      ? ["Fee terkumpul", `${rp(refFee)}${refFeeTest > 0 && refFeeTest === refFee ? " TES" : ""}`,
         `Siap dicairkan ${wallet ? rp(wallet.withdrawable) : "—"}${refFeeTest > 0 ? " · fee TES tidak bisa dicairkan" : ""}`]
      : ["Nilai klien", n(c.nilai_klien) > 0 ? rp(c.nilai_klien) : "—", `Terakhir terlihat ${fmtDateTime(c.last_seen)}`],
  ];

  const extraContacts = extraContactsOf(c);
  const ringkasan = (
    <div className="cd-info-grid">
      <CdInfoCard
        title="Identitas"
        rows={[
          ["Nama", contactName || "—"],
          ["Status", s(c.status_kontak_utama) || "Belum diisi"],
          ["WhatsApp", <span className="mono" key="wa">{s(c.wa) || "—"}</span>],
          ["Kota", [s(c.kota), s(c.provinsi)].filter(Boolean).join(", ") || "Belum tercatat"],
          ["Terakhir terlihat", fmtDateTime(c.last_seen)],
        ]}
      />
      <CdInfoCard
        title="Peran & akun"
        rows={[
          ["Peran", `${roleText}${archived ? " · Arsip" : ""}`],
          ["Aplikasi", arr(c.app_types).map(s).filter(Boolean).join(", ") || "—"],
          ["Kode referral", <span className="mono" key="kode">{s(c.kode_referral) || "—"}</span>],
          ["Akun Kasol", identity
            ? `Terhubung${contactName ? ` · ${contactName}` : ""}`
            : "Belum terhubung"],
          ["Nilai klien", n(c.nilai_klien) > 0 ? rp(c.nilai_klien) : "—"],
        ]}
      />
      <section className="cd-card cd-card-wide">
        <h3>Kontak tambahan{extraContacts.length > 0 ? ` (${extraContacts.length})` : ""}</h3>
        {extraContacts.length === 0 ? (
          <p style={{ margin: 0, color: "var(--muted)", fontSize: 13.5, lineHeight: 1.55 }}>
            Belum ada kontak tambahan. Tambahkan lewat Ubah kontak — nama, nomor
            WhatsApp, dan statusnya, misalnya manajer atau penanggung jawab.
          </p>
        ) : (
          extraContacts.map((extra, index) => (
            <button type="button" className="cd-item cd-item-btn" key={`${extra.wa}-${index}`}
              style={{ marginBottom: index === extraContacts.length - 1 ? 0 : undefined }}
              aria-label={`Lihat detail kontak tambahan ${extra.nama}`}
              onClick={() => openDetail(ctx, {
                title: extra.nama || "Kontak tambahan",
                sub: extra.status || "Kontak tambahan",
                icon: "klien", tone: "blue",
                fields: [
                  ["Nama", extra.nama],
                  ["WhatsApp", <span className="mono" key="wa">{extra.wa || "—"}</span>],
                  ["Status", extra.status],
                  ["Kontak utama", contactName],
                ],
                note: "Kontak tambahan diubah lewat Ubah kontak pada kontak utamanya.",
              })}>
              <span className="avatar" style={{ width: 40, height: 40 }}>{initials(extra.nama)}</span>
              <span className="row-main">
                <b>{extra.nama}</b>
                <span className="mono">{extra.wa}</span>
              </span>
              {extra.status && <span className="chip blue">{extra.status}</span>}
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          ))
        )}
      </section>
      {memberships.length > 0 && (
        <section className="cd-card cd-card-wide">
          <h3>Peran per aplikasi</h3>
          <Paged items={memberships} label="peran aplikasi">
            {(pageItems) => (
          <div className="cd-chip-row">
            {pageItems.map((m) => (
              <span key={s(m.id)} className="chip grey">
                {titleCase(s(m.app_key))} · {titleCase(s(m.role))}
                {s(m.status) && s(m.status) !== "active" ? ` · ${statusLabel(m.status)}` : ""}
              </span>
            ))}
          </div>
            )}
          </Paged>
        </section>
      )}
    </div>
  );

  const selectedOutlet = outletId
    ? clientRows.find((x) => s(x.id) === outletId)
    : undefined;
  // Lisensi terkait outlet: yang outlet_ref-nya menunjuk outlet ini; kalau
  // tidak ada dan outlet ini satu-satunya usaha aplikasi itu di kontak ini,
  // lisensi aplikasi itu di akun kontaknya.
  const outletLicenses = selectedOutlet
    ? (() => {
        const exact = licenses.filter(
          (l) => s(l.outlet_ref) &&
            (s(l.outlet_ref) === s(selectedOutlet.id) ||
              s(l.outlet_ref) === s(selectedOutlet.device_code)),
        );
        if (exact.length > 0) return exact;
        const sameApp = clientRows.filter(
          (o) => s(o.app_type) === s(selectedOutlet.app_type),
        );
        return sameApp.length <= 1
          ? licenses.filter((l) => s(l.app_type) === s(selectedOutlet.app_type))
          : [];
      })()
    : [];

  const usahaOutlet = (
    <div>
      <h3 className="cd-section-title">Usaha / outlet <span>{clientRows.length}</span></h3>
      {clientRows.length === 0
        ? <CdEmpty icon="katalog" title="Belum ada data usaha"
            text="Kontak ini belum punya data usaha/outlet sebagai klien." />
        : <Paged items={clientRows} label="usaha/outlet">
            {(pageItems) => pageItems.map((x) => (
            <button key={s(x.id)} type="button" className="cd-item cd-item-btn"
              aria-label={`Lihat detail usaha ${s(x.nama_usaha) || s(x.nama_pemilik) || "outlet"}`}
              onClick={() => setOutletId(s(x.id))}>
              <span className="qico blue"><Icon name="katalog" /></span>
              <span className="row-main">
                <b>{s(x.nama_usaha) || s(x.nama_pemilik) || "Outlet"}</b>
                <span>{titleCase(s(x.app_type))} · {[s(x.kecamatan), s(x.kabkota), s(x.provinsi)].filter(Boolean).join(", ") || "Wilayah belum tercatat"}</span>
                <span>
                  {n(x.price_paid) > 0 ? `Dibayar ${rp(x.price_paid)}` : "Belum ada pembayaran tercatat"}
                  {clientHasProof(x) ? " · bukti pembayaran masuk" : " · bukti pembayaran belum ada"}
                  {n(x.purchase_discount) > 0 ? ` · diskon ${rp(x.purchase_discount)}` : ""}
                  {s(x.referred_by_code) ? ` · referral ${s(x.referred_by_code)}` : ""}
                  {` · terakhir terlihat ${fmtDateTime(x.last_seen)}`}
                </span>
              </span>
              {statusChip(s(x.license_status) || s(x.status))}
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
            ))}
          </Paged>}
    </div>
  );

  const mitraDompet = partner ? (
    <div>
      <div className="cd-stat-row">
        <div className="cd-stat">
          <span>Fee terkumpul bulan ini</span>
          <b>{rp(refFee)}{refFeeTest > 0 && refFeeTest === refFee ? " TES" : ""}</b>
          <small>
            {refTier.name} {refTier.pct}% · {refItems.length} item terverifikasi
            {refFeeTest > 0 ? ` · termasuk TES ${rp(refFeeTest)}` : ""}
            {` · fee sungguhan ${rp(refFee - refFeeTest)}`}
          </small>
        </div>
        <div className="cd-stat">
          <span>Siap dicairkan</span>
          <b>{wallet ? rp(wallet.withdrawable) : "—"}</b>
          <small>
            {!wallet ? "Dompet belum dibuat"
              : refFeeTest > 0 && refFee - refFeeTest === 0
                ? `Fee TES tidak bisa dicairkan · saldo fee ${rp(wallet.rupiah_balance)} · minimal Rp100.000, cair maksimal ${refPayoutDue}`
                : `Saldo fee ${rp(wallet.rupiah_balance)} · minimal Rp100.000, cair maksimal ${refPayoutDue}`}
          </small>
        </div>
        <div className="cd-stat">
          <span>Referral terpakai</span>
          <b>{refItemsAll.length}×</b>
          <small>{refItems.length} item bulan ini · rincian + tanggal verifikasi di bawah</small>
        </div>
      </div>
      <CdInfoCard
        title="Data mitra"
        rows={[
          ["Kode referral", <span className="mono" key="kode">{s(partner.code) || s(c.kode_referral) || "—"}</span>],
          ["Status", `${statusLabel(partner.status)} · ${refIsMitra ? "Mitra terdaftar" : "User biasa"}`],
          ["Tier bulan ini", `${refTier.name} ${refTier.pct}% · ${refItems.length} item terverifikasi bulan ini, reset tiap bulan`],
          ["Jadwal cair", `Maksimal ${refPayoutDue} · minimal Rp100.000 · tunai atau beli lisensi`],
          ["Pencairan", payouts.length === 0
            ? "Belum ada pencairan"
            : payouts.slice(0, LIST_PAGE_SIZE)
                .map((p) => `${rp(p.amount_rupiah)} (${statusLabel(p.status)}, verifikasi ${verifiedText(p.processed_at)})`).join(" · ") +
              (payouts.length > LIST_PAGE_SIZE
                ? ` · +${payouts.length - LIST_PAGE_SIZE} pencairan lagi`
                : "")],
          ["Terdaftar sejak", `${fmtDate(partner.created_at)}${s(partner.registered_via) ? ` · via ${s(partner.registered_via)}` : ""}`],
        ]}
      />
      <h3 className="cd-section-title" style={{ marginTop: 18 }}>
        Item referral terverifikasi <span>{refItemsSorted.length}</span>
      </h3>
      {refItemsSorted.length === 0
        ? <CdEmpty icon="trophy" title="Belum ada item terverifikasi"
            text="Item dari penjualan terverifikasi akan tampil di sini beserta tanggal verifikasinya, yang menentukan bulan tier." />
        : <Paged items={refItemsSorted} label="item referral">
            {(pageItems) => pageItems.map((i) => (
            <div key={s(i.id)} className="cd-item">
              <span className="qico green"><Icon name="trophy" /></span>
              <span className="row-main">
                <b>{titleCase(s(i.app_type))} · {rp(i.item_price)} · fee {rp(refFeeOfItem(i))}{i.is_test === true ? " (TES)" : ""}</b>
                <span>
                  Tanggal verifikasi {verifiedText(i.verified_at)}
                  {" · bulan tier "}
                  {s(i.period_month)
                    ? new Date(s(i.period_month)).toLocaleDateString("id-ID", {
                        month: "long", year: "numeric", timeZone: "Asia/Jakarta",
                      })
                    : "—"}
                  {s(i.item_ref) ? ` · ${s(i.item_ref)}` : ""}
                </span>
              </span>
              {i.is_test === true
                ? <span className="chip amber">TES</span>
                : statusChip(s(i.status))}
            </div>
            ))}
          </Paged>}
    </div>
  ) : (
    <CdEmpty
      icon="trophy"
      title="Belum menjadi mitra"
      text="Tambahkan peran Mitra lewat Ubah kontak untuk membuat kode referral dan dompetnya."
      action={<button className="btn" onClick={() => { setSuccess(""); setEditing(true); }}>
        <Icon name="pencil" size={16} /> Ubah kontak
      </button>}
    />
  );

  const pesanan = orders.length === 0 ? (
    <CdEmpty icon="wallet" title="Belum ada pesanan"
      text="Belum ada pesanan Ide Bisnis dari kontak ini." />
  ) : (
    <div>
      <Paged items={orders} label="pesanan">
        {(pageItems) => pageItems.map((o) => (
        <button key={s(o.id)} type="button" className="cd-item cd-item-btn"
          aria-label={`Lihat detail pesanan ${displayName(o.blueprint_slug)}`}
          onClick={() => openOrderDetail(ctx, o)}>
          <span className="qico amber"><Icon name="wallet" /></span>
          <span className="row-main">
            <b>{displayName(o.blueprint_slug)} · {rp(o.amount)}</b>
            <span>Paket {displayName(o.package_key)} · {fmtDateTime(o.created_at)}{verifiedSuffix(o.verified_at)}{orderHasProof(o) ? " · bukti pembayaran masuk" : " · bukti pembayaran belum ada"}</span>
          </span>
          {statusChip(s(o.status))}
          <span className="chev"><Icon name="chev" size={18} /></span>
        </button>
        ))}
      </Paged>
    </div>
  );

  const riwayatWa = waMsgs.length === 0 ? (
    <CdEmpty icon="wa" title="Belum ada riwayat WhatsApp"
      text="Belum ada pesan WhatsApp yang tercatat untuk kontak ini." />
  ) : (
    <div>
      <Paged items={waMsgs} label="pesan WhatsApp">
        {(pageItems) => pageItems.map((m) => (
        <button key={s(m.id)} type="button" className="cd-item cd-item-btn cd-wa"
          aria-label="Lihat detail pesan WhatsApp"
          onClick={() => openWaDetail(ctx, m)}>
          <span className="qico green"><Icon name="wa" /></span>
          <span className="row-main">
            <b className="cd-wa-text">{s(m.message_text)}</b>
            <span>{fmtDateTime(m.created_at)}{s(m.source) ? ` · ${s(m.source)}` : ""}</span>
          </span>
          <span className="chev"><Icon name="chev" size={18} /></span>
        </button>
        ))}
      </Paged>
    </div>
  );

  return (
    <div className="cd">
      {!editing && (
        <section className="cd-summary" aria-label="Ringkasan kontak">
          <div className="cd-chip-row">
            {kinds.includes("klien") && <span className="chip blue">Klien · {statusLabel(c.status_klien)}</span>}
            {kinds.includes("mitra") && <span className="chip orange">Mitra · {statusLabel(c.status_mitra)}</span>}
            {archived && <span className="chip grey">Arsip</span>}
            {identity
              ? <span className="chip green">Akun Kasol terhubung</span>
              : <span className="chip amber">Akun Kasol belum terhubung</span>}
            {s(c.kode_referral) && <span className="chip grey mono">{s(c.kode_referral)}</span>}
            {s(c.status_kontak_utama) && <span className="chip blue">Sebagai {s(c.status_kontak_utama)}</span>}
            {extraContacts.length > 0 && (
              <span className="chip grey">+{extraContacts.length} kontak tambahan</span>
            )}
          </div>
          <div className="cd-summary-grid">
            {stats.map(([label, value, note]) => (
              <div className="cd-summary-stat" key={label}>
                <span>{label}</span>
                <b>{value}</b>
                {note && <small>{note}</small>}
              </div>
            ))}
          </div>
        </section>
      )}

      {editing ? (
        <section ref={editRef} className="cd-edit" aria-label="Ubah kontak">
          <div className="cd-edit-head">
            <div>
              <h3>Ubah kontak</h3>
              <p>Ubah data kontak di bawah ini, lalu simpan.</p>
            </div>
          </div>
          <ContactForm
            ctx={ctx}
            contact={c}
            inline
            onDone={(message) => {
              setEditing(false);
              if (message) {
                setSuccess(message);
                pushToast("success", message);
              }
            }}
            onCancel={() => setEditing(false)}
          />
        </section>
      ) : (
        <SheetTabs
          className="cd-tabs"
          ariaLabel="Tab detail kontak"
          tabs={[
            { id: "ringkasan", label: "Ringkasan", content: ringkasan },
            { id: "usaha", label: "Usaha / Outlet", count: clientRows.length, content: usahaOutlet },
            { id: "mitra", label: "Mitra & Dompet", content: mitraDompet },
            { id: "pesanan", label: "Pesanan", count: orders.length, content: pesanan },
            { id: "wa", label: "Riwayat WA", count: waMsgs.length, content: riwayatWa },
          ]}
        />
      )}


      {confirmArchive && (
        <section ref={confirmRef} className={`cd-confirm${archived ? " ok" : " warn"}`} role="alertdialog"
          aria-label={archived ? "Konfirmasi pulihkan kontak" : "Konfirmasi arsipkan kontak"}>
          <div className="cd-confirm-head">
            <span className={`qico ${archived ? "green" : "amber"}`}>
              <Icon name={archived ? "restore" : "archive"} />
            </span>
            <div>
              <h3>{archived ? "Pulihkan kontak ini?" : "Arsipkan kontak ini?"}</h3>
              <p>
                {archived
                  ? "Klien kembali ke status Baru dan mitra diaktifkan lagi, kode referralnya berlaku kembali."
                  : "Klien keluar dari daftar aktif, mitra dinonaktifkan, dan kode referralnya dibatalkan. Data tidak dihapus dan bisa dipulihkan kapan saja."}
              </p>
            </div>
          </div>
          <div className="cd-confirm-actions">
            <button type="button" className="btn ghost" disabled={archive.isPending}
              onClick={() => setConfirmArchive(false)}>
              Batal
            </button>
            <button type="button" className={`btn${archived ? " green" : ""}`}
              disabled={archive.isPending}
              onClick={() => archive.mutate()}>
              {archive.isPending ? "Menyimpan…" : archived ? "Ya, pulihkan" : "Ya, arsipkan"}
            </button>
          </div>
        </section>
      )}

      {confirmDelete && (
        <section ref={confirmRef} className="cd-confirm danger" role="alertdialog" aria-label="Konfirmasi hapus kontak">
          <div className="cd-confirm-head">
            <span className="qico red"><Icon name="trash" /></span>
            <div>
              <h3>Hapus kontak ini permanen?</h3>
              <p>
                <b>{contactName || "Kontak ini"}</b> ({s(c.wa)}) akan dihapus permanen
                {kinds.length > 1 ? ", sisi klien dan mitranya sekaligus" : kinds.includes("mitra") ? " sebagai mitra" : " sebagai klien"}.
                Tindakan ini tidak bisa dibatalkan.
              </p>
            </div>
          </div>
          <ul className="cd-confirm-list">
            <li>Kontak hilang dari daftar Klien &amp; Mitra dan tidak bisa dipulihkan.</li>
            <li>Akun Kasol, lisensi, dan pesanan yang sudah ada tidak ikut terhapus.</li>
            {needsForceDelete ? (
              <li>
                Kontak ini masih punya{" "}
                <b>{deleteBlockers.length > 0 ? deleteBlockers.join(", ") : "saldo atau riwayat keuangan"}</b>.
                Menghapus permanen akan ikut menghapus saldo dan riwayat itu.
                Kalau riwayatnya masih perlu disimpan, pakai Arsipkan saja.
              </li>
            ) : (
              <li>Kontak ini tidak punya saldo mitra, pencairan, referral terpakai, atau pembayaran tercatat.</li>
            )}
          </ul>
          <button type="button" className={`cd-understood${deleteUnderstood ? " on" : ""}`}
            aria-pressed={deleteUnderstood}
            onClick={() => setDeleteUnderstood((v) => !v)}>
            <span className="cms-check-box">{deleteUnderstood ? "✓" : ""}</span>
            Saya paham kontak ini terhapus permanen
          </button>
          {needsForceDelete && (
            <button type="button" className={`cd-understood${forceUnderstood ? " on" : ""}`}
              aria-pressed={forceUnderstood}
              onClick={() => setForceUnderstood((v) => !v)}>
              <span className="cms-check-box">{forceUnderstood ? "✓" : ""}</span>
              Saya paham saldo dan riwayat keuangan kontak ini ikut terhapus permanen
            </button>
          )}
          <div className="cd-confirm-actions">
            <button type="button" className="btn ghost" disabled={remove.isPending}
              onClick={() => {
                setConfirmDelete(false);
                setDeleteUnderstood(false);
                setForceUnderstood(false);
                setServerBlocked(false);
              }}>
              Batal
            </button>
            <button type="button" className="btn danger"
              disabled={!deleteUnderstood || (needsForceDelete && !forceUnderstood) || remove.isPending}
              onClick={() => remove.mutate()}>
              <Icon name="trash" size={16} />
              {remove.isPending ? "Menghapus…" : needsForceDelete ? "Tetap hapus permanen" : "Ya, hapus permanen"}
            </button>
          </div>
        </section>
      )}

      {!editing && (
        <SheetFooter>
          <button className="btn" disabled={busy}
            onClick={() => { setSuccess(""); setEditing(true); }}>
            <Icon name="pencil" size={16} /> Ubah kontak
          </button>
          <button className={`btn ghost${archived ? " cd-restore-btn" : ""}`} disabled={busy}
            onClick={() => { setSuccess(""); setConfirmArchive(true); }}>
            <Icon name={archived ? "restore" : "archive"} size={16} />
            {archived ? "Pulihkan kontak" : "Arsipkan kontak"}
          </button>
          <button className="btn cd-delete-btn" disabled={busy}
            onClick={() => {
              setSuccess("");
              setDeleteUnderstood(false);
              setForceUnderstood(false);
              setServerBlocked(false);
              setConfirmDelete(true);
            }}>
            <Icon name="trash" size={16} /> Hapus
          </button>
        </SheetFooter>
      )}

      {selectedOutlet && (
        <OutletDetailModal
          ctx={ctx}
          outlet={selectedOutlet}
          contactName={contactName}
          licenses={outletLicenses}
          devices={devices}
          onClose={() => setOutletId(null)}
        />
      )}
    </div>
  );
}

function contactHeaderSub(c: Row): string {
  const kode = s(c.kode_referral);
  return kode ? `Kode referral ${kode}` : "Belum ada kode referral";
}

function openContact(ctx: Ctx, c: Row) {
  const clientId = s(c.client_id);
  const partnerId = s(c.partner_id);
  const identityKey = s(c.identity_key);
  ctx.open({
    // Header = nama pemilik (c.nama ternormalisasi), bukan nama usaha/akun.
    title: s(c.nama) || "Kontak",
    sub: contactHeaderSub(c),
    icon: "klien", tone: "blue", wide: true, className: "contact",
    footerSlot: true,
    body: <ContactDetail ctx={ctx} c={c} />,
    render: (freshCtx) => {
      const fresh = rows(freshCtx.data, "crm_contacts").find(
        (x) =>
          (clientId && s(x.client_id) === clientId) ||
          (partnerId && s(x.partner_id) === partnerId) ||
          (identityKey && s(x.identity_key) === identityKey),
      );
      const shown = fresh ?? c;
      const name = s(shown.nama) || "Kontak";
      return {
        title: name,
        sub: fresh ? contactHeaderSub(shown) : "Kontak sudah terhapus",
        avatarText: initials(name),
        body: (
          <ContactDetail
            key={`${clientId}|${partnerId}|${identityKey}`}
            ctx={freshCtx}
            c={shown}
            gone={!fresh}
          />
        ),
      };
    },
  });
}

/* ---------- Laporan ---------- */
function Laporan({ ctx }: { ctx: Ctx }) {
  const d = ctx.data;
  const orders = rows(d, "ide_bisnis_orders");
  const verified = orders.filter((o) => s(o.status) === "terverifikasi");
  const clients = rows(d, "clients");
  const paidClients = clients.filter((c) => n(c.price_paid) > 0);
  const payouts = rows(d, "payout_requests");
  const wallets = rows(d, "referral_wallets");
  const codes = rows(d, "license_codes");
  const redemptions = rows(d, "code_redemptions");
  const sum = (list: Row[], key: string) => list.reduce((a, r) => a + n(r[key]), 0);

  return (
    <>
      <div className="strip">
        <div className="strip-ico"><Icon name="info" /></div>
        <div><b>Ringkasan keuangan.</b> Pantau penjualan Ide Bisnis, pembayaran klien, pencairan mitra, dan saldo dompet dalam satu laporan.</div>
      </div>
      <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))" }}>
        <div className="kpi" style={{ "--kpi-c": "var(--green)" } as React.CSSProperties}>
          <span className="k-label"><span className="k-dot" />Penjualan Ide Bisnis terverifikasi</span>
          <div className="k-num" style={{ fontSize: 26 }}>{rp(sum(verified, "amount"))}</div>
          <span className="k-note">{verified.length} dari {orders.length} pesanan</span>
        </div>
        <div className="kpi" style={{ "--kpi-c": "var(--accent)" } as React.CSSProperties}>
          <span className="k-label"><span className="k-dot" />Pembayaran klien tercatat</span>
          <div className="k-num" style={{ fontSize: 26 }}>{rp(sum(paidClients, "price_paid"))}</div>
          <span className="k-note info">{paidClients.length} klien tercatat membayar</span>
        </div>
        <div className="kpi" style={{ "--kpi-c": "var(--amber)" } as React.CSSProperties}>
          <span className="k-label"><span className="k-dot" />Pencairan mitra</span>
          <div className="k-num" style={{ fontSize: 26 }}>{rp(sum(payouts, "amount_rupiah"))}</div>
          <span className="k-note warn">{payouts.length} permintaan</span>
        </div>
        <div className="kpi" style={{ "--kpi-c": "var(--blue)" } as React.CSSProperties}>
          <span className="k-label"><span className="k-dot" />Saldo dompet mitra</span>
          <div className="k-num" style={{ fontSize: 26 }}>{rp(sum(wallets, "rupiah_balance"))}</div>
          <span className="k-note info">Bisa dicairkan {rp(sum(wallets, "withdrawable"))} · {wallets.length} dompet</span>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <div><h2>Pesanan Ide Bisnis</h2><div className="card-sub">Riwayat pesanan blueprint dan status pembayarannya.</div></div>
          <div className="spacer"><button className="btn small" onClick={() => ctx.crud(orderConfig())}>+ Tambah pesanan</button></div>
        </div>
        {orders.length === 0 ? <Empty title="Belum ada pesanan" text="Pesanan Ide Bisnis yang masuk akan tampil di sini." /> : (
          <Paged items={orders} label="pesanan">
            {(pageItems) => (
          <div className="table-wrap"><table className="data">
            <thead><tr><th>Pembeli</th><th>Blueprint</th><th>Paket</th><th style={{ textAlign: "right" }}>Nominal</th><th>Tanggal pesanan</th><th>Tanggal verifikasi</th><th>Bukti pembayaran</th><th>Status</th><th aria-label="Detail" /></tr></thead>
            <tbody>{pageItems.map((o) => (
              <tr key={s(o.id)} className="clickable-row" tabIndex={0}
                aria-label={`Lihat detail pesanan ${s(o.buyer_name) || "pembeli"}`}
                onClick={() => openOrderDetail(ctx, o)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openOrderDetail(ctx, o);
                  }
                }}>
                <td><b>{s(o.buyer_name) || "—"}</b><br /><span style={{ color: "var(--muted)" }}>{s(o.buyer_wa)}</span></td>
                <td>{displayName(o.blueprint_slug)}</td><td>{displayName(o.package_key)}</td>
                <td style={{ textAlign: "right", fontWeight: 800 }}>{rp(o.amount)}</td>
                <td>{fmtDate(o.created_at)}</td><td>{verifiedText(o.verified_at)}</td><td>{orderProofChip(o)}</td><td>{statusChip(s(o.status))}</td>
                <td><span className="chev"><Icon name="chev" size={18} /></span></td>
              </tr>))}
            </tbody></table></div>
            )}
          </Paged>
        )}
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <div><h2>Pencairan mitra ({payouts.length})</h2><div className="card-sub">Permintaan pencairan saldo fee mitra, tunai atau beli lisensi. Mitra maks tanggal 7, user biasa maks tanggal 14 bulan berikutnya.</div></div>
            <div className="spacer"><button className="btn small" onClick={() => ctx.crud(payoutConfig())}>+ Tambah</button></div>
          </div>
          {payouts.length === 0 ? <Empty title="Belum ada pencairan" text="Permintaan pencairan mitra akan tampil di sini." /> :
            <Paged items={payouts} label="pencairan">
              {(pageItems) => pageItems.map((p) => (
              <button key={s(p.id)} type="button" className="row-item"
                aria-label={`Lihat detail pencairan ${rp(p.amount_rupiah)}`}
                onClick={() => openPayoutDetail(ctx, p)}>
                <span className="qico amber"><Icon name="wallet" /></span>
                <span className="row-main"><b>{rp(p.amount_rupiah)}</b>
                  <span>{s(p.bank_name) || (s(p.payout_type) === "beli_lisensi" ? "Beli lisensi" : titleCase(s(p.payout_type)))} · {fmtDate(p.created_at)}{verifiedSuffix(p.processed_at)}</span></span>
                {statusChip(s(p.status))}
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>}
        </section>
        <section className="card">
          <div className="card-head">
            <div><h2>Kode diskon & referral</h2><div className="card-sub">{codes.length} kode · {redemptions.length}× terpakai · diskon terpakai {rp(sum(redemptions, "discount_value"))}</div></div>
            <div className="spacer"><button className="btn small" onClick={() => ctx.crud(universalCodeConfig())}>+ Tambah kode</button></div>
          </div>
          {codes.length === 0 ? <Empty title="Belum ada kode" text="Kode diskon dan referral yang dibuat akan tampil di sini." /> :
            <Paged items={codes} label="kode">
              {(pageItems) => pageItems.map((c) => (
              <button key={s(c.id)} type="button" className="row-item"
                aria-label={`Lihat detail kode ${s(c.code_masked)}`}
                onClick={() => openCodeDetail(ctx, c)}>
                <span className="qico orange"><Icon name="key" /></span>
                <span className="row-main">
                  <b className="mono">{s(c.code_masked)}</b>
                  <span>{titleCase(s(c.kind))} · {titleCase(s(c.app_type) || "semua")} · terpakai {num(n(c.discount_used_count) + n(c.redeem_used_count))}×</span>
                </span>
                {statusChip(s(c.status))}
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>}
        </section>
      </div>
    </>
  );
}

/* ---------- Agent AI ---------- */

function openAgentDraftDetail(ctx: Ctx, o: Row) {
  ctx.open({
    title: s(o.judul) || "Draft agent",
    sub: `${s(o.agent)} · ${s(o.jenis)} · model ${s(o.model) || "—"} · ${fmtDateTime(o.created_at)}`,
    icon: "agent", tone: "blue", wide: true,
    body: (
      <div>
        <div style={{ marginBottom: 12 }}>{statusChip(s(o.status))}</div>
        <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.65, margin: 0 }}>{s(o.isi) || "Isi kosong."}</p>
        {s(o.review_note) && <p style={{ color: "var(--muted)" }}>Catatan tinjauan: {s(o.review_note)}</p>}
        <p style={{ color: "var(--muted)", fontSize: 12.5 }}>Draft hanya digunakan setelah disetujui admin.</p>
      </div>
    ),
    footer: (
      <>
        {s(o.status) !== "approved" && (
          <QuickCrudButton entity="agentDraft" row={o} data={{ status: "approved", reviewed_at: new Date().toISOString() }} label="Setujui draft" tone="green" onDone={ctx.close} />
        )}
        {s(o.status) !== "ditolak" && (
          <QuickCrudButton entity="agentDraft" row={o} data={{ status: "ditolak", reviewed_at: new Date().toISOString() }} label="Tolak" tone="danger" onDone={ctx.close} />
        )}
        <button className="btn ghost" onClick={() => ctx.crud(agentDraftConfig(), o)}>Ubah draft</button>
      </>
    ),
    reopen: (fresh) => openAgentDraftDetail(fresh, freshRow(fresh, "agent_outputs", o)),
  });
}

function AgentAI({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"draft" | "tugas" | "materi">("draft");
  const d = ctx.data;
  const outputs = [...rows(d, "agent_outputs")].sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)));
  const tasks = [...rows(d, "agent_tasks")].sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)));
  const materials = rows(d, "content_materials");
  const config = (settingValue(d, "agent_config") ?? {}) as Row;
  const heartbeat = (settingValue(d, "runner_heartbeat") ?? {}) as Row;

  return (
    <>
      <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" }}>
        <div className="kpi" style={{ "--kpi-c": "var(--amber)" } as React.CSSProperties}>
          <span className="k-label"><span className="k-dot" />Draft menunggu tinjauan</span>
          <div className="k-num">{outputs.filter((o) => s(o.status) === "draft").length}</div>
          <span className="k-note warn">dari {outputs.length} hasil Agent AI</span>
        </div>
        <div className="kpi" style={{ "--kpi-c": "var(--blue)" } as React.CSSProperties}>
          <span className="k-label"><span className="k-dot" />Tugas agent</span>
          <div className="k-num">{tasks.length}</div>
          <span className="k-note info">{tasks.filter((t) => s(t.status) === "done").length} selesai · {tasks.filter((t) => s(t.status) === "error").length} gagal</span>
        </div>
        <div className="kpi" style={{ "--kpi-c": "var(--green)" } as React.CSSProperties}>
          <span className="k-label"><span className="k-dot" />Bank materi</span>
          <div className="k-num">{materials.length}</div>
          <span className="k-note">{materials.filter((m) => m.dipakai === true).length} sudah dipakai</span>
        </div>
        <div className="kpi" style={{ "--kpi-c": "var(--accent)" } as React.CSSProperties}>
          <span className="k-label"><span className="k-dot" />Agent AI</span>
          <div className="k-num" style={{ fontSize: 20, paddingTop: 8 }}>{s(heartbeat.runner) || "Belum aktif"}</div>
          <span className="k-note info">Aktif terakhir {fmtDateTime(heartbeat.at)}</span>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Tab Agent AI">
        <button className={tab === "draft" ? "on" : ""} onClick={() => setTab("draft")}>Draft tinjauan · {outputs.length}</button>
        <button className={tab === "tugas" ? "on" : ""} onClick={() => setTab("tugas")}>Tugas · {tasks.length}</button>
        <button className={tab === "materi" ? "on" : ""} onClick={() => setTab("materi")}>Bank materi · {materials.length}</button>
        <button
          className="btn"
          style={{ marginLeft: "auto" }}
          onClick={() => ctx.crud(tab === "draft" ? agentDraftConfig() : tab === "tugas" ? agentTaskConfig() : materialConfig())}
        >
          + Tambah {tab === "draft" ? "draft" : tab === "tugas" ? "tugas" : "materi"}
        </button>
      </div>

      <section className="card">
        {tab === "draft" && (outputs.length === 0
          ? <Empty title="Belum ada draft" text="Hasil kerja Agent AI yang menunggu tinjauan akan tampil di sini." />
          : <Paged items={outputs} label="draft">
              {(pageItems) => pageItems.map((o) => (
              <button key={s(o.id)} className="row-item" onClick={() => openAgentDraftDetail(ctx, o)}>
                <span className="qico blue"><Icon name="agent" /></span>
                <span className="row-main"><b>{s(o.judul) || "Tanpa judul"}</b>
                  <span>{s(o.agent)} · {s(o.jenis)} · {fmtDate(o.created_at)}</span></span>
                {statusChip(s(o.status))}
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>)}
        {tab === "tugas" && (tasks.length === 0
          ? <Empty title="Belum ada tugas" text="Tugas Agent AI yang dijadwalkan dan dijalankan akan tampil di sini." />
          : <Paged items={tasks} label="tugas">
              {(pageItems) => pageItems.map((t) => (
              <button key={s(t.id)} type="button" className="row-item"
                aria-label={`Lihat detail tugas ${s(t.agent)} ${s(t.tipe)}`}
                onClick={() => openAgentTaskDetail(ctx, t)}>
                <span className="qico blue"><Icon name="agent" /></span>
                <span className="row-main"><b>{s(t.agent)} · {s(t.tipe)}</b>
                  <span>Prioritas {s(t.priority)} · percobaan {num(n(t.attempts))}/{num(n(t.max_attempts))} · {fmtDateTime(t.created_at)}
                    {s(t.last_error) ? ` · kendala: ${s(t.last_error).slice(0, 90)}` : ""}</span></span>
                {statusChip(s(t.status))}
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>)}
        {tab === "materi" && (materials.length === 0
          ? <Empty title="Bank materi masih kosong" text="Materi konten yang disiapkan untuk Agent AI akan tampil di sini." />
          : <Paged items={materials} label="materi">
              {(pageItems) => pageItems.map((m) => (
              <button key={s(m.id)} type="button" className="row-item"
                aria-label={`Lihat detail materi ${s(m.judul) || "tanpa judul"}`}
                onClick={() => openMaterialDetail(ctx, m)}>
                <span className="qico green"><Icon name="konten" /></span>
                <span className="row-main"><b>{s(m.judul) || "Tanpa judul"}</b>
                  <span>{s(m.kategori)} · {s(m.platform)} · {fmtDate(m.created_at)}</span></span>
                {m.dipakai === true ? <span className="chip green">Dipakai</span> : <span className="chip grey">Belum dipakai</span>}
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>)}
      </section>

      <section className="card">
        <div className="card-head"><div><h2>Pengaturan Agent AI</h2><div className="card-sub">Aturan kerja Agent AI. Layanan AI-nya diatur di menu Pengaturan.</div></div></div>
        <dl className="kv">
          <dt>Model</dt><dd className="mono">{s(config.model) || "—"}</dd>
          <dt>Variasi</dt><dd>{config.variasi === null || config.variasi === undefined ? "—" : s(config.variasi)}</dd>
          <dt>Follow-up otomatis</dt><dd>{config.followupAuto === true ? `Ya · ${s(config.followupHari)} hari` : "Tidak"}</dd>
          <dt>Persona</dt><dd>{s(config.persona) || "—"}</dd>
          <dt>Arahan global</dt><dd>{s(config.arahanGlobal) || "—"}</dd>
        </dl>
        <p style={{ marginTop: 14, display: "flex", gap: 9, flexWrap: "wrap" }}>
          <button
            className="btn"
            onClick={() => ctx.crud(
              settingConfig(
                "agent_config",
                "Pengaturan Agent AI",
                "agent",
                "blue",
                [
                  { key: "model", label: "Model Agent AI" },
                  { key: "variasi", label: "Variasi hasil", type: "number" },
                  { key: "followupAuto", label: "Follow-up otomatis", type: "checkbox" },
                  { key: "followupHari", label: "Jeda follow-up (hari)", type: "number" },
                  { key: "arahanGlobal", label: "Arahan global", type: "textarea", rows: 5 },
                ],
                {
                  model: s(config.model),
                  variasi: config.variasi ?? "",
                  followupAuto: config.followupAuto === true,
                  followupHari: config.followupHari ?? "",
                  arahanGlobal: s(config.arahanGlobal),
                },
                (values) => ({
                  // Sebar config lama dulu: persona/arahan milik runner
                  // tidak boleh hilang hanya karena form ini tidak
                  // menampilkannya.
                  ...config,
                  model: s(values.model),
                  variasi: s(values.variasi) === "" ? null : Number(values.variasi),
                  followupAuto: values.followupAuto === true,
                  followupHari: s(values.followupHari) === "" ? null : Number(values.followupHari),
                  arahanGlobal: s(values.arahanGlobal),
                }),
              ),
              rows(d, "settings").find((r) => s(r.key) === "agent_config") ?? null,
            )}
          >
            Ubah pengaturan
          </button>
          <button className="btn ghost" onClick={() => ctx.go("pengaturan")}>Buka Otak AI Global</button>
        </p>
      </section>
    </>
  );
}

/* ---------- Pegawai & Kontak ---------- */
function Pegawai({ ctx }: { ctx: Ctx }) {
  const d = ctx.data;
  const employees = rows(d, "employees");
  const jobs = rows(d, "job_openings");
  const candidates = rows(d, "candidates");
  return (
    <>
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Tim internal ({employees.length})</h2>
            <div className="card-sub">Pegawai, jabatan, dan peran akses Control.</div>
          </div>
          <div className="spacer">
            <button className="btn small" onClick={() => ctx.crud(employeeConfig())}>+ Tambah pegawai</button>
          </div>
        </div>
        {employees.length === 0
          ? <Empty title="Belum ada pegawai tercatat" text="Tambahkan anggota tim pertama untuk mulai mengelola peran dan akses Control." />
          : <Paged items={employees} label="pegawai">
              {(pageItems) => pageItems.map((employee) => (
              <button key={s(employee.id)} type="button" className="row-item"
                aria-label={`Lihat detail pegawai ${s(employee.nama)}`}
                onClick={() => openEmployeeDetail(ctx, employee)}>
                <span className="avatar" style={{ width: 42, height: 42 }}>{initials(s(employee.nama))}</span>
                <span className="row-main">
                  <b>{s(employee.nama)}</b>
                  <span>{s(employee.jabatan)}{s(employee.departemen) ? ` · ${s(employee.departemen)}` : ""} · {titleCase(s(employee.peran) || "operator")}</span>
                  <span>{[s(employee.no_whatsapp), s(employee.email)].filter(Boolean).join(" · ") || "Kontak belum tercatat"}</span>
                </span>
                {statusChip(s(employee.status) || "aktif")}
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>}
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <div><h2>Lowongan ({jobs.length})</h2><div className="card-sub">Posisi yang sedang dibuka untuk rekrutmen.</div></div>
            <div className="spacer"><button className="btn small" onClick={() => ctx.crud(jobOpeningConfig())}>+ Tambah</button></div>
          </div>
          {jobs.length === 0
            ? <Empty title="Belum ada lowongan" text="Lowongan pekerjaan yang dibuka akan tampil di sini." />
            : <Paged items={jobs} label="lowongan">
                {(pageItems) => pageItems.map((job) => (
                <button key={s(job.id)} type="button" className="row-item"
                  aria-label={`Lihat detail lowongan ${s(job.judul)}`}
                  onClick={() => openJobDetail(ctx, job)}>
                  <span className="qico amber"><Icon name="pegawai" /></span>
                  <span className="row-main">
                    <b>{s(job.judul)}</b>
                    <span>{[s(job.departemen), s(job.lokasi), displayName(job.tipe)].filter(Boolean).join(" · ")}</span>
                  </span>
                  {statusChip(s(job.status))}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
                ))}
              </Paged>}
        </section>

        <section className="card">
          <div className="card-head">
            <div><h2>Kandidat ({candidates.length})</h2><div className="card-sub">Pelamar dan tahap proses rekrutmennya.</div></div>
            <div className="spacer"><button className="btn small" onClick={() => ctx.crud(candidateConfig())}>+ Tambah</button></div>
          </div>
          {candidates.length === 0
            ? <Empty title="Belum ada kandidat" text="Kandidat yang melamar akan tampil di sini untuk ditindaklanjuti." />
            : <Paged items={candidates} label="kandidat">
                {(pageItems) => pageItems.map((candidate) => (
                <button key={s(candidate.id)} type="button" className="row-item"
                  aria-label={`Lihat detail kandidat ${s(candidate.nama)}`}
                  onClick={() => openCandidateDetail(ctx, candidate)}>
                  <span className="avatar" style={{ width: 42, height: 42 }}>{initials(s(candidate.nama))}</span>
                  <span className="row-main">
                    <b>{s(candidate.nama)}</b>
                    <span>{s(candidate.posisi)} · {[s(candidate.no_whatsapp), s(candidate.email)].filter(Boolean).join(" · ")}</span>
                  </span>
                  {statusChip(s(candidate.status))}
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
                ))}
              </Paged>}
        </section>
      </div>
    </>
  );
}

function Kontak({ ctx }: { ctx: Ctx }) {
  const d = ctx.data;
  const inbox = [...rows(d, "contact_messages")].sort((a, b) =>
    s(b.created_at).localeCompare(s(a.created_at)));
  const crmWa = rows(d, "crm_whatsapp_messages");
  const outreachWa = rows(d, "outreach_whatsapp_messages");
  return (
    <>
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Kotak masuk ({inbox.length})</h2>
            <div className="card-sub">Pesan dari formulir web dan kanal kontak KasirSolo.</div>
          </div>
          <div className="spacer">
            <button className="btn small" onClick={() => ctx.crud(inboxConfig())}>+ Tambah pesan</button>
          </div>
        </div>
        {inbox.length === 0
          ? <Empty title="Kotak masuk masih kosong" text="Pesan yang masuk akan tampil di sini untuk ditindaklanjuti." />
          : <Paged items={inbox} label="pesan masuk">
              {(pageItems) => pageItems.map((message) => (
              <button key={s(message.id)} type="button" className="row-item"
                aria-label={`Lihat detail pesan ${s(message.subjek) || "masuk"}`}
                onClick={() => openInboxDetail(ctx, message)}>
                <span className="qico blue"><Icon name="kontak" /></span>
                <span className="row-main">
                  <b>{s(message.subjek) || "Pesan masuk"}</b>
                  <span>{s(message.nama)} · {[s(message.no_whatsapp), s(message.email)].filter(Boolean).join(" · ")}</span>
                  <span style={{ whiteSpace: "normal" }}>{s(message.pesan)}</span>
                </span>
                {statusChip(s(message.status) || "baru")}
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>}
      </section>
      <section className="card">
        <div className="card-head"><div><h2>Riwayat WhatsApp</h2>
          <div className="card-sub">{crmWa.length} pesan ke klien &amp; mitra · {outreachWa.length} pesan outreach.</div></div>
          <div className="spacer"><button className="btn ghost" onClick={() => ctx.go("klien")}>Buka Klien & Mitra</button></div>
        </div>
        {crmWa.length + outreachWa.length === 0
          ? <Empty title="Belum ada riwayat WhatsApp" text="Pesan WhatsApp yang dikirim dari Control akan tercatat di sini." />
          : <Paged
              items={[...crmWa, ...outreachWa]
                .sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)))}
              label="pesan WhatsApp"
            >
              {(pageItems) => pageItems.map((m) => (
                <button key={s(m.id)} type="button" className="row-item"
                  aria-label="Lihat detail pesan WhatsApp"
                  onClick={() => openWaDetail(ctx, m)}>
                  <span className="qico green"><Icon name="wa" /></span>
                  <span className="row-main"><b style={{ whiteSpace: "normal" }}>{s(m.message_text)}</b>
                    <span>{s(m.phone_e164)} · {fmtDateTime(m.created_at)}</span></span>
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </button>
              ))}
            </Paged>}
      </section>
    </>
  );
}

/* ---------- Konten Web ---------- */
const CONTENT_LABELS: Record<string, string> = {
  hardware: "Katalog Hardware",
  services: "Jasa Layanan",
  ide_bisnis_catalog: "Katalog Ide Bisnis",
  testimonials: "Testimoni Klien",
  projects: "Portofolio Proyek",
  cities: "Kota Layanan",
  apps: "Aplikasi KasirSolo",
  portal: "Portal Klien",
  about: "Tentang KasirSolo",
  site: "Identitas Situs",
  founderSlots: "Slot Pendiri",
  pulseEvents: "Aktivitas Terbaru",
};


function openContentSectionDetail(ctx: Ctx, row: Row) {
  const label = CONTENT_LABELS[s(row.key)] ?? titleCase(s(row.key));
  ctx.open({
    title: label,
    sub: `Bagian konten publik · diperbarui ${fmtDateTime(row.updated_at)}`,
    icon: "konten", tone: "green", wide: true,
    body: <ContentDetail ctx={ctx} value={row.value} />,
    footer: (
      <button className="btn" onClick={() => ctx.crud(contentSectionConfig(), row)}>Ubah bagian konten</button>
    ),
    reopen: (fresh) => {
      const item = rows(fresh.data, "site_content")
        .find((x) => s(x.key) === s(row.key)) ?? row;
      openContentSectionDetail(fresh, item);
    },
  });
}

function Konten({ ctx }: { ctx: Ctx }) {
  const d = ctx.data;
  // Konten Web khusus konten perusahaan; dokumen legal dikelola dari
  // editor Pengaturan → Legal, bukan dicampur di sini.
  const content = rows(d, "site_content").filter((r) => s(r.key) !== "legal_documents");
  const label = (key: string) => CONTENT_LABELS[key] ?? titleCase(key);
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Konten Web ({content.length} bagian)</h2>
          <div className="card-sub">Kelola teks, harga, dan status tampil halaman publik KasirSolo.</div>
        </div>
        <div className="spacer">
          <button className="btn small" onClick={() => ctx.crud(contentSectionConfig())}>+ Tambah bagian</button>
        </div>
      </div>
      {content.length === 0 ? <Empty title="Belum ada konten web" text="Konten halaman publik yang ditambahkan akan tampil di sini." /> :
        <Paged items={content} label="bagian konten">
          {(pageItems) => pageItems.map((row) => (
          <button key={s(row.key)} className="row-item" onClick={() => openContentSectionDetail(ctx, row)}>
            <span className="qico green"><Icon name="konten" /></span>
            <span className="row-main"><b>{label(s(row.key))}</b>
              <span>{readableValue(row.value)} · diperbarui {fmtDate(row.updated_at)}</span></span>
            <span className="chev"><Icon name="chev" size={18} /></span>
          </button>
          ))}
        </Paged>}
    </section>
  );
}

/* Gemini native (/v1beta) menolak API key Bearer dan meminta OAuth;
   jalur OpenAI-compatible Control adalah /v1beta/openai. Lengkapi
   /openai yang tertinggal supaya form, Ambil/Test model, dan simpan
   memakai alamat yang sama dengan normalisasi server. */
function normalizeProviderBaseUrlInput(raw: unknown): string {
  const value = s(raw).trim();
  if (!value) return "";
  try {
    const parsed = new URL(value);
    parsed.pathname = parsed.pathname
      .replace(/\/(?:models|chat\/completions)\/?$/i, "")
      .replace(/\/$/, "");
    if (parsed.hostname.toLowerCase() === "generativelanguage.googleapis.com"
        && /^\/?(?:v1beta(?:\/openai)?|v1)?$/i.test(parsed.pathname)) {
      parsed.pathname = "/v1beta/openai";
      return parsed.toString().replace(/\/$/, "");
    }
  } catch { /* validasi alamat ditangani form/server */ }
  return value;
}

function providerCrudConfig(providers: Row[], provider: Row | null, index: number | null): CrudConfig {
  return settingConfig(
    "ai_providers",
    "Layanan AI",
    "agent",
    "blue",
    [
      { key: "nama", label: "Nama layanan AI", required: true },
      { key: "baseUrl", label: "Alamat layanan", placeholder: "https://…" },
      { key: "apiKey", label: "API key", type: "password", hint: "Kosongkan bila API key tidak diganti. Key hanya ditampilkan tersamar." },
      {
        key: "models", label: "Model tersedia", format: "comma", wide: true,
        placeholder: "model-a, model-b",
        hint: "Pisahkan dengan koma, atau ambil daftar model langsung dari layanan AI.",
        actions: [
          {
            label: "Ambil model",
            busyLabel: "Mengambil model…",
            run: async (values, setValue) => {
              const baseUrl = normalizeProviderBaseUrlInput(values.baseUrl);
              if (!baseUrl) {
                pushToast("error", "Isi alamat layanan dulu, baru ambil model.");
                return;
              }
              try {
                const out = await api.testAiProvider({
                  providerId: s(provider?.id),
                  baseUrl,
                  apiKey: s(values.apiKey).trim() || undefined,
                });
                if (out.ok && out.models.length > 0) {
                  setValue("models", out.models.join(", "));
                  pushToast("success", `${out.models.length} model diambil dari ${s(values.nama) || "layanan AI"} (${out.ms} ms). Periksa lalu simpan.`);
                } else if (out.ok) {
                  pushToast("error", "Layanan AI menjawab, tapi daftar modelnya kosong.");
                } else {
                  pushToast("error", `Ambil model gagal${out.detail ? `: ${out.detail}` : ""}. Periksa alamat layanan dan API key.`);
                }
              } catch (err) {
                pushToast("error", err instanceof Error ? err.message : "Ambil model belum bisa dijalankan.");
              }
            },
          },
          {
            label: "Test model",
            busyLabel: "Mengetes model…",
            run: async (values) => {
              const baseUrl = normalizeProviderBaseUrlInput(values.baseUrl);
              const model = s(values.models).split(",").map((x) => x.trim()).filter(Boolean)[0] ?? "";
              if (!baseUrl) {
                pushToast("error", "Isi alamat layanan dulu, baru test model.");
                return;
              }
              if (!model) {
                pushToast("error", "Isi atau ambil model dulu, baru test model.");
                return;
              }
              try {
                const out = await api.testAiProvider({
                  providerId: s(provider?.id),
                  baseUrl,
                  model,
                  apiKey: s(values.apiKey).trim() || undefined,
                });
                if (out.ok) {
                  pushToast("success", `Model ${model} menjawab (${out.ms} ms${out.reply ? ` · "${out.reply}"` : ""}).`);
                } else {
                  pushToast("error", `Test model ${model} gagal${out.detail ? `: ${out.detail}` : ""}.`);
                }
              } catch (err) {
                pushToast("error", err instanceof Error ? err.message : "Test model belum bisa dijalankan.");
              }
            },
          },
        ],
      },
      { key: "fallbackModel", label: "Model cadangan" },
      { key: "aktif", label: "Layanan AI aktif", type: "checkbox" },
    ],
    {
      nama: s(provider?.nama),
      baseUrl: normalizeProviderBaseUrlInput(provider?.baseUrl),
      apiKey: "",
      models: arr(provider?.models).map(s).join(", "),
      fallbackModel: s(provider?.fallbackModel),
      aktif: provider ? provider.aktif === true : true,
    },
    (values) => {
      const baseUrl = normalizeProviderBaseUrlInput(values.baseUrl);
      if (baseUrl) {
        let parsed: URL;
        try { parsed = new URL(baseUrl); } catch { throw new Error("Alamat layanan AI belum valid. Contoh: https://openrouter.ai/api/v1"); }
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          throw new Error("Alamat layanan AI harus diawali https:// atau http://.");
        }
        if (parsed.username || parsed.password) {
          throw new Error("Alamat layanan AI tidak boleh berisi nama pengguna/kata sandi. API key diisi di kolom API key.");
        }
      }
      const models = [...new Set(s(values.models).split(",").map((x) => x.trim()).filter(Boolean))];
      if (values.aktif === true && models.length === 0) {
        throw new Error("Isi minimal satu model, atau nonaktifkan layanan AI ini dulu.");
      }
      const nextProvider: Row = {
        id: s(provider?.id) || newCrudId("setting"),
        nama: s(values.nama),
        baseUrl,
        models,
        fallbackModel: models.includes(s(values.fallbackModel)) ? s(values.fallbackModel) : "",
        aktif: values.aktif === true,
      };
      if (s(values.apiKey)) nextProvider.apiKey = s(values.apiKey);
      const next = [...providers];
      if (index === null) next.push(nextProvider);
      else next[index] = nextProvider;
      return next;
    },
    index !== null,
  );
}


function openProviderDetail(ctx: Ctx, index: number) {
  const providers = arr(settingValue(ctx.data, "ai_providers")) as Row[];
  const p = providers[index];
  if (!p) return;
  const settingRow = rows(ctx.data, "settings").find((r) => s(r.key) === "ai_providers") ?? null;
  openDetail(ctx, {
    title: s(p.nama) || `Layanan AI ${index + 1}`,
    sub: normalizeProviderBaseUrlInput(p.baseUrl) || "Alamat bawaan layanan AI",
    icon: "agent", tone: "blue", wide: true,
    fields: [
      ["Nama layanan AI", s(p.nama)],
      ["Alamat layanan", normalizeProviderBaseUrlInput(p.baseUrl) || "Alamat bawaan layanan AI"],
      ["API key", <span className="mono" key="key">{p.apiKeyConfigured === true ? s(p.apiKeyMasked) : "Belum diisi"}</span>],
      ["Model", <span className="mono" key="model">{arr(p.models).map(s).join(", ") || "—"}</span>],
      ["Model cadangan", <span className="mono" key="fallback">{s(p.fallbackModel) || "—"}</span>],
      ["Prioritas", `#${index + 1}${index === 0 ? " (utama)" : " (cadangan)"}`],
      ["Status", p.aktif === true
        ? <span className="chip green" key="status">Aktif</span>
        : <span className="chip grey" key="status">Nonaktif</span>],
    ],
    actions: (
      <>
        <button
          type="button"
          className="btn ghost"
          onClick={async (e) => {
            const btn = e.currentTarget;
            btn.disabled = true;
            try {
              const out = await api.testAiProvider({
                providerId: s(p.id),
                baseUrl: normalizeProviderBaseUrlInput(p.baseUrl),
                model: arr(p.models).map(s)[0] || s(p.fallbackModel),
              });
              if (out.ok) {
                pushToast("success", `Koneksi ${s(p.nama) || "layanan AI"} berhasil (${out.ms} ms${out.models.length ? ` · ${out.models.length} model` : ""}).`);
              } else {
                pushToast("error", `Koneksi ${s(p.nama) || "layanan AI"} gagal${out.detail ? `: ${out.detail}` : ""}. Periksa alamat layanan, API key, dan modelnya.`);
              }
            } catch (err) {
              pushToast("error", err instanceof Error ? err.message : "Uji koneksi belum bisa dijalankan.");
            } finally {
              btn.disabled = false;
            }
          }}
        >
          Uji koneksi
        </button>
        <QuickCrudButton
          entity="setting"
          row={settingRow ?? { key: "ai_providers", _crud_origin: "local" }}
          data={{
            key: "ai_providers",
            value: providers.map((provider, i) =>
              i === index ? { ...provider, aktif: provider.aktif !== true } : provider),
          }}
          label={p.aktif === true ? "Nonaktifkan" : "Aktifkan"}
          onDone={ctx.close}
        />
        <QuickCrudButton
          entity="setting"
          row={settingRow ?? { key: "ai_providers", _crud_origin: "local" }}
          data={{
            key: "ai_providers",
            value: providers.filter((_, i) => i !== index),
          }}
          label="Hapus layanan AI"
          tone="danger"
          onDone={ctx.close}
        />
      </>
    ),
    editLabel: "Ubah layanan AI",
    onEdit: () => ctx.crud(providerCrudConfig(providers, p, index)),
    reopen: (fresh) => openProviderDetail(fresh, index),
  });
}

/* Dokumen legal hasil editor (site_content.legal_documents), bila ada. */
function legalDocsFromData(d: Bootstrap | undefined): { docs: Record<string, string> | null; updatedAt: string | null } {
  const row = rows(d, "site_content").find((r) => s(r.key) === "legal_documents");
  const value = (row?.value ?? null) as Row | null;
  const docs = (value?.docs ?? null) as Record<string, string> | null;
  return { docs, updatedAt: value ? s(value.updated_at) || null : null };
}

/* ---------- Asisten AI (Otak AI Global) ----------
   Pertanyaan dijawab server lewat gateway provider aktif; panel ini
   membuktikan asisten benar-benar berfungsi, bukan jawaban cadangan. */
function AiAssistantCard() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = async () => {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setStatus("Asisten sedang menjawab…");
    try {
      const out = await api.askAiAssistant({ question: q });
      if (out.ok && out.answer) {
        setAnswer(out.answer);
        setStatus(`Terjawab dalam ${(out.ms / 1000).toFixed(1)} detik.`);
        pushToast("success", "Asisten AI menjawab.");
      } else {
        setAnswer("");
        setStatus(`Asisten belum bisa menjawab${out.detail ? `: ${out.detail}` : ""}.`);
        pushToast("error", `Asisten AI gagal${out.detail ? `: ${out.detail}` : ""}.`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Asisten AI belum bisa dihubungi.";
      setStatus(msg);
      pushToast("error", msg);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card ai-usage-card ai-assistant-card">
      <div className="card-head">
        <span className="qico blue"><Icon name="agent" /></span>
        <div><h2>Asisten AI</h2><div className="card-sub">Tanya soal mitra, tier &amp; fee, pencairan, kode referral, atau aplikasi Kasir Solo.</div></div>
      </div>
      <div className="ai-assistant-row">
        <CustomTextInput
          className="form-input"
          aria-label="Pertanyaan untuk Asisten AI"
          placeholder="Tulis pertanyaanmu…"
          maxLength={1000}
          value={question}
          disabled={busy}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); void ask(); }
          }}
        />
        <button className="btn" disabled={busy || !question.trim()} onClick={() => void ask()}>
          {busy ? "Menjawab…" : "Tanya"}
        </button>
      </div>
      <div className="ai-assistant-chips">
        {["Cara jadi mitra", "Tier & fee", "Kapan bisa cair?", "Aplikasi apa saja?"].map((chip) => (
          <button key={chip} className="chip grey" disabled={busy}
            onClick={() => setQuestion(chip)}>{chip}</button>
        ))}
      </div>
      {answer && <p className="ai-assistant-answer">{answer}</p>}
      {status && <div className="card-sub" role="status">{status}</div>}
    </section>
  );
}

/* ---------- Pengaturan: profil & pembayaran edit langsung ----------
   Baris info diklik lalu diedit di tempatnya (konsep senyap yang sama
   dengan modal blueprint), tanpa tombol Ubah profil/rekening dan
   tanpa form modal. Rekening bank dan QRIS kartu terpisah; rekening
   bisa banyak (tambah/hapus), nomor hanya tampil tersamar dan nomor
   lama dipertahankan server bila tidak diketik ulang. */
type BankAccountView = {
  id: string;
  bank: string;
  account_name: string;
  account_number_masked: string;
  account_number_set: boolean;
  account_number?: string;
};

const bankAccountsFromSetting = (bank: Row): BankAccountView[] => {
  const raw = Array.isArray(bank.accounts) ? bank.accounts : null;
  const list = raw ?? (
    s(bank.bank) || s(bank.account_name) || s(bank.account_number_masked)
      ? [{
          id: "utama",
          bank: bank.bank,
          account_name: bank.account_name,
          account_number_masked: bank.account_number_masked,
          account_number_set: bank.account_number_set,
        }]
      : []
  );
  return list.map((item, i) => {
    const account = (item ?? {}) as Row;
    return {
      id: s(account.id) || `rekening-${i + 1}`,
      bank: s(account.bank),
      account_name: s(account.account_name),
      account_number_masked: s(account.account_number_masked),
      account_number_set:
        account.account_number_set === true || Boolean(s(account.account_number_masked)),
    };
  });
};

const newBankAccountId = (): string =>
  `rek-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function ImageOriginalOverlay({
  title,
  src,
  onClose,
}: {
  title: string;
  src: string;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <div
      className="proof-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} ukuran asli`}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="proof-overlay-head">
        <div className="proof-overlay-title"><b>{title}</b></div>
        <div className="proof-overlay-tools">
          <a
            className="proof-tool-btn proof-tool-link"
            href={src}
            target="_blank"
            rel="noreferrer"
            aria-label={`Buka ${title} ukuran penuh di tab baru`}
          >
            <Icon name="external" size={15} /> Ukuran penuh
          </a>
          <button
            type="button"
            className="proof-tool-btn"
            aria-label={`Tutup ${title} ukuran asli`}
            autoFocus
            onClick={onClose}
          >
            <Icon name="x" size={17} />
          </button>
        </div>
      </div>
      <div
        className="proof-overlay-stage"
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      >
        <div className="proof-overlay-canvas" style={{ width: `${zoom * 100}%` }}>
          <img
            src={src}
            alt={title}
            className={zoom > 1 ? "zoomed" : ""}
            onClick={() => setZoom((v) => (v === 1 ? 2 : 1))}
          />
        </div>
      </div>
      <p className="proof-overlay-note">Klik gambar untuk zoom in/out.</p>
    </div>
  );
}

function CompanyProfileCard({ biz, bizLogo }: { biz: Row; bizLogo: string }) {
  const queryClient = useQueryClient();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);

  const saveBiz = async (next: Row, message: string) => {
    const clean: Row = { ...next };
    delete clean.logoUrl;
    delete clean.logo_url;
    delete clean.companyLogo;
    await api.saveSettingValue("biz_info", clean);
    await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] })
      .catch(() => undefined);
    pushToast("success", message);
  };
  const saveField = (key: string, label: string) => async (next: string) => {
    if (key === "bizName" && !next) throw new Error("Nama usaha wajib diisi.");
    if (key === "bizEmail" && next && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) {
      throw new Error("Email usaha belum valid.");
    }
    await saveBiz(
      { ...biz, bizLogo, [key]: next },
      next ? `${label} tersimpan: ${next}.` : `${label} dikosongkan.`,
    );
  };
  const fields: { key: string; label: string; placeholder: string; maxLength?: number }[] = [
    { key: "bizName", label: "Nama usaha", placeholder: "Nama usaha" },
    { key: "bizTag", label: "Tagline", placeholder: "Tagline usaha" },
    { key: "bizWa", label: "WhatsApp", placeholder: "cth. 62812…" },
    { key: "bizEmail", label: "Email", placeholder: "cth. halo@kasirsolo.com" },
    { key: "bizPhone", label: "Telepon", placeholder: "Nomor telepon usaha" },
    { key: "bizIg", label: "Instagram", placeholder: "cth. @ptmesinkasirsolo" },
    { key: "bizAddr", label: "Alamat", placeholder: "Alamat usaha", maxLength: 240 },
  ];
  return (
    <section className="card company-profile-card">
      <div className="card-head">
        <div>
          <h2>Profil usaha</h2>
        </div>
      </div>
      <div className="company-profile-layout">
        <div className="company-logo-panel">
          <button
            type="button"
            className="company-logo-button"
            aria-haspopup="dialog"
            aria-label={`Lihat logo ${COMPANY_NAME} ukuran asli`}
            onClick={() => setOverlayOpen(true)}
          >
            <img
              className="company-logo"
              src={bizLogo || COMPANY_LOGO_FALLBACK}
              alt={`Logo ${COMPANY_NAME}`}
            />
          </button>
          <CustomFileInput
            ariaLabel="Unggah logo perusahaan"
            accept="image/png,image/jpeg,image/webp"
            file={logoFile}
            disabled={logoBusy}
            buttonLabel={logoBusy ? "Menyimpan…" : bizLogo ? "Ganti logo" : "Unggah logo"}
            onChange={(file) => {
              setLogoFile(file);
              if (!file) return;
              setLogoBusy(true);
              void readLogoFile(file)
                .then((dataUrl) => saveBiz(
                  { ...biz, bizLogo: dataUrl },
                  "Logo tersimpan.",
                ))
                .catch((error: unknown) => {
                  pushToast("error", error instanceof Error ? error.message : "Logo belum bisa disimpan.");
                })
                .finally(() => {
                  setLogoBusy(false);
                  setLogoFile(null);
                });
            }}
          />
          {bizLogo && (
            <button
              type="button"
              className="mini-btn"
              disabled={logoBusy}
              onClick={() => {
                setLogoBusy(true);
                void saveBiz({ ...biz, bizLogo: "" }, "Logo bawaan dipakai.")
                  .catch((error: unknown) => {
                    pushToast("error", error instanceof Error ? error.message : "Logo belum bisa diubah.");
                  })
                  .finally(() => setLogoBusy(false));
              }}
            >
              Pakai bawaan
            </button>
          )}
        </div>
        <dl className="kv company-profile-kv">
          <dt>Perusahaan</dt><dd>{COMPANY_NAME}</dd>
          {fields.map((field) => (
            <Fragment key={field.key}>
              <dt>{field.label}</dt>
              <dd>
                <InlineEditText
                  value={s(biz[field.key])}
                  placeholder={field.placeholder}
                  ariaLabel={field.label.toLowerCase()}
                  maxLength={field.maxLength ?? 120}
                  onSave={saveField(field.key, field.label)}
                />
              </dd>
            </Fragment>
          ))}
        </dl>
      </div>
      {overlayOpen && (
        <ImageOriginalOverlay
          title={`Logo ${COMPANY_NAME}`}
          src={bizLogo || COMPANY_LOGO_FALLBACK}
          onClose={() => setOverlayOpen(false)}
        />
      )}
    </section>
  );
}

function BankAccountsCard({ bank }: { bank: Row }) {
  const queryClient = useQueryClient();
  const accounts = bankAccountsFromSetting(bank);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ bank: string; account_name: string; account_number: string } | null>(null);

  const saveAccounts = async (next: BankAccountView[], message: string) => {
    setBusy(true);
    try {
      await api.saveSettingValue("bank_info", {
        accounts: next.map((account) => ({
          id: account.id,
          bank: account.bank,
          account_name: account.account_name,
          account_number: account.account_number ?? "",
        })),
      });
      await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] })
        .catch(() => undefined);
      pushToast("success", message);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      throw new Error(msg.includes("invalid_bank_info")
        ? "Rekening belum lengkap. Lengkapi bank, atas nama, dan nomor rekeningnya."
        : msg || "Rekening belum bisa disimpan.");
    } finally {
      setBusy(false);
    }
  };
  const updateAccount = (
    account: BankAccountView,
    patch: Partial<BankAccountView>,
    message: string,
  ) => saveAccounts(
    accounts.map((item) => (item.id === account.id ? { ...item, ...patch } : item)),
    message,
  );

  return (
    <section className="card company-payment-card">
      <div className="card-head">
        <div>
          <h2>Rekening bank</h2>
          <div className="card-sub">
            Rekening tujuan transfer. Klik nilainya untuk mengubah; nomor hanya tampil tersamar.
          </div>
        </div>
        <div className="spacer">
          <button
            type="button"
            className="btn small"
            disabled={busy || draft !== null}
            onClick={() => setDraft({ bank: "", account_name: "", account_number: "" })}
          >
            + Tambah rekening
          </button>
        </div>
      </div>
      {accounts.length === 0 && draft === null && (
        <p className="card-sub">Belum ada rekening bank. Tambahkan rekening pertama untuk menerima transfer.</p>
      )}
      <div className="payment-account-list">
        {accounts.map((account, index) => (
          <div className="payment-account" key={account.id}>
            <div className="payment-account-head">
              <b>Rekening {index + 1}</b>
              {index === 0 && <span className="chip green">Utama</span>}
              <span className="spacer" />
              {confirmDeleteId === account.id ? (
                <span className="payment-confirm">
                  Hapus rekening ini?
                  <button
                    type="button"
                    className="btn danger small"
                    disabled={busy}
                    onClick={() => {
                      void saveAccounts(
                        accounts.filter((item) => item.id !== account.id),
                        `Rekening ${account.bank} dihapus.`,
                      ).then(() => setConfirmDeleteId(null))
                        .catch((error: unknown) => {
                          pushToast("error", error instanceof Error ? error.message : "Rekening belum bisa dihapus.");
                        });
                    }}
                  >
                    Ya, hapus
                  </button>
                  <button
                    type="button"
                    className="btn ghost small"
                    disabled={busy}
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    Batal
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="mini-btn payment-delete"
                  disabled={busy}
                  aria-label={`Hapus rekening ${account.bank} ${account.account_number_masked}`}
                  onClick={() => setConfirmDeleteId(account.id)}
                >
                  Hapus
                </button>
              )}
            </div>
            <dl className="kv">
              <dt>Bank</dt>
              <dd>
                <InlineEditText
                  value={account.bank}
                  placeholder="cth. BCA"
                  ariaLabel={`nama bank rekening ${index + 1}`}
                  maxLength={60}
                  disabled={busy}
                  onSave={async (next) => {
                    if (!next) throw new Error("Nama bank wajib diisi.");
                    await updateAccount(account, { bank: next }, `Bank rekening ${index + 1} tersimpan: ${next}.`);
                  }}
                />
              </dd>
              <dt>Atas nama</dt>
              <dd>
                <InlineEditText
                  value={account.account_name}
                  placeholder="Nama pemilik rekening"
                  ariaLabel={`atas nama rekening ${index + 1}`}
                  maxLength={120}
                  disabled={busy}
                  onSave={async (next) => {
                    if (!next) throw new Error("Atas nama wajib diisi.");
                    await updateAccount(account, { account_name: next }, `Atas nama rekening ${index + 1} tersimpan: ${next}.`);
                  }}
                />
              </dd>
              <dt>Nomor rekening</dt>
              <dd className="mono">
                <InlineEditText
                  value=""
                  emptyLabel={account.account_number_masked || "Belum diatur"}
                  placeholder="Ketik nomor rekening baru"
                  ariaLabel={`nomor rekening ${index + 1}`}
                  maxLength={64}
                  collapseSpaces={false}
                  disabled={busy}
                  onSave={async (next) => {
                    if (!/^[0-9][0-9 .-]*$/.test(next)) {
                      throw new Error("Nomor rekening hanya boleh angka, spasi, titik, atau tanda hubung.");
                    }
                    await updateAccount(
                      account,
                      { account_number: next },
                      `Nomor rekening ${account.bank} tersimpan.`,
                    );
                  }}
                />
              </dd>
            </dl>
          </div>
        ))}
        {draft !== null && (
          <div className="payment-account payment-account-draft">
            <div className="payment-account-head"><b>Rekening baru</b></div>
            <div className="payment-draft-grid">
              <label>
                <span>Bank</span>
                <CustomTextInput
                  className="form-input"
                  aria-label="Nama bank rekening baru"
                  placeholder="cth. BCA"
                  maxLength={60}
                  value={draft.bank}
                  disabled={busy}
                  onChange={(e) => setDraft({ ...draft, bank: e.target.value })}
                />
              </label>
              <label>
                <span>Atas nama</span>
                <CustomTextInput
                  className="form-input"
                  aria-label="Atas nama rekening baru"
                  placeholder="Nama pemilik rekening"
                  maxLength={120}
                  value={draft.account_name}
                  disabled={busy}
                  onChange={(e) => setDraft({ ...draft, account_name: e.target.value })}
                />
              </label>
              <label>
                <span>Nomor rekening</span>
                <CustomTextInput
                  className="form-input mono"
                  aria-label="Nomor rekening baru"
                  placeholder="Nomor rekening"
                  maxLength={64}
                  value={draft.account_number}
                  disabled={busy}
                  onChange={(e) => setDraft({ ...draft, account_number: e.target.value })}
                />
              </label>
            </div>
            <div className="section-actions">
              <button
                type="button"
                className="btn small"
                disabled={busy}
                onClick={() => {
                  const bankName = draft.bank.trim();
                  const accountName = draft.account_name.trim();
                  const accountNumber = draft.account_number.trim();
                  if (!bankName || !accountName || !accountNumber) {
                    pushToast("error", "Lengkapi bank, atas nama, dan nomor rekening dulu.");
                    return;
                  }
                  if (!/^[0-9][0-9 .-]*$/.test(accountNumber)) {
                    pushToast("error", "Nomor rekening hanya boleh angka, spasi, titik, atau tanda hubung.");
                    return;
                  }
                  void saveAccounts(
                    [...accounts, {
                      id: newBankAccountId(),
                      bank: bankName,
                      account_name: accountName,
                      account_number: accountNumber,
                      account_number_masked: "",
                      account_number_set: true,
                    }],
                    `Rekening ${bankName} ditambahkan.`,
                  ).then(() => setDraft(null))
                    .catch((error: unknown) => {
                      pushToast("error", error instanceof Error ? error.message : "Rekening belum bisa ditambahkan.");
                    });
                }}
              >
                {busy ? "Menyimpan…" : "Simpan rekening"}
              </button>
              <button
                type="button"
                className="btn ghost small"
                disabled={busy}
                onClick={() => setDraft(null)}
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function QrisCard({ qris }: { qris: Row }) {
  const queryClient = useQueryClient();
  const url = s(qris.url);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [url]);
  const fileName = useMemo(() => {
    if (!url) return undefined;
    try {
      const segment = new URL(url).pathname.split("/").filter(Boolean).pop();
      return segment ? decodeURIComponent(segment) : url;
    } catch {
      return url;
    }
  }, [url]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] })
    .catch(() => undefined);
  const saveUrl = async (next: string, message: string) => {
    if (next && !/^https?:\/\/\S+$/i.test(next)) {
      throw new Error("Alamat gambar QRIS harus diawali http:// atau https://.");
    }
    setBusy(true);
    try {
      await api.saveSettingValue("qris_url", { url: next });
      await refresh();
      pushToast("success", message);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      throw new Error(msg.includes("invalid_qris_url")
        ? "Alamat gambar QRIS belum valid."
        : msg || "QRIS belum bisa disimpan.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card company-qris-card">
      <div className="card-head">
        <div>
          <h2>QRIS</h2>
        </div>
      </div>
      <div className="qris-layout">
        {url && !broken ? (
          <button
            type="button"
            className="qris-thumb"
            aria-haspopup="dialog"
            aria-label="Lihat gambar QRIS ukuran asli"
            onClick={() => setOverlayOpen(true)}
          >
            <img src={url} alt="Gambar QRIS merchant" onError={() => setBroken(true)} />
          </button>
        ) : (
          <span className="qris-thumb empty" aria-hidden="true">
            <Icon name="wallet" size={26} />
          </span>
        )}
        <div className="qris-main">
          <dl className="kv">
            <dt>Berkas</dt>
            <dd>
              <InlineEditText
                value={url}
                display={fileName}
                emptyLabel="Belum ada"
                placeholder="https://…/merchant-qris.png"
                ariaLabel="alamat gambar QRIS"
                collapseSpaces={false}
                disabled={busy}
                onSave={(next) => saveUrl(
                  next,
                  next ? "QRIS tersimpan." : "QRIS dikosongkan.",
                )}
              />
            </dd>
          </dl>
          {broken && (
            <span className="inline-edit-error" role="alert">
              Gambar tidak bisa dimuat.
            </span>
          )}
          <div className="qris-actions">
            <CustomFileInput
              ariaLabel="Unggah gambar QRIS"
              accept="image/png,image/jpeg,image/webp"
              file={file}
              disabled={busy}
              buttonLabel={busy ? "Mengunggah…" : url ? "Ganti gambar" : "Unggah gambar"}
              onChange={(nextFile) => {
                setFile(nextFile);
                if (!nextFile) return;
                setBusy(true);
                void api.uploadQrisImage(nextFile)
                  .then(async () => {
                    await refresh();
                    pushToast("success", "QRIS terunggah.");
                  })
                  .catch((error: unknown) => {
                    pushToast("error", error instanceof Error ? error.message : "QRIS belum bisa diunggah.");
                  })
                  .finally(() => {
                    setBusy(false);
                    setFile(null);
                  });
              }}
            />
            {url && (confirmDelete ? (
              <span className="payment-confirm">
                Hapus QRIS?
                <button
                  type="button"
                  className="btn danger small"
                  disabled={busy}
                  onClick={() => {
                    void saveUrl("", "QRIS dihapus.")
                      .then(() => setConfirmDelete(false))
                      .catch((error: unknown) => {
                        pushToast("error", error instanceof Error ? error.message : "QRIS belum bisa dihapus.");
                      });
                  }}
                >
                  Ya, hapus
                </button>
                <button
                  type="button"
                  className="btn ghost small"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                >
                  Batal
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="mini-btn payment-delete"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
              >
                Hapus
              </button>
            ))}
          </div>
        </div>
      </div>
      {overlayOpen && url && !broken && (
        <ImageOriginalOverlay
          title="Gambar QRIS merchant"
          src={url}
          onClose={() => setOverlayOpen(false)}
        />
      )}
    </section>
  );
}

/* ---------- Pengaturan + Otak AI Global ---------- */
function Pengaturan({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"usaha" | "ai" | "referral" | "legal">("usaha");
  const d = ctx.data;
  const biz = (settingValue(d, "biz_info") ?? {}) as Row;
  const bizLogo = s(biz.bizLogo) || s(biz.logoUrl) || s(biz.logo_url) || s(biz.companyLogo);
  const bank = (settingValue(d, "bank_info") ?? {}) as Row;
  const qris = (settingValue(d, "qris_url") ?? {}) as Row;
  const links = (settingValue(d, "app_links") ?? {}) as Row;
  const providers = arr(settingValue(d, "ai_providers")) as Row[];
  const referral = (settingValue(d, "referral_config") ?? {}) as Row;
  const config = (settingValue(d, "agent_config") ?? {}) as Row;
  const settingRow = (key: string): Row | null =>
    rows(d, "settings").find((r) => s(r.key) === key) ?? null;

  const providerConfig = (provider: Row | null, index: number | null): CrudConfig =>
    providerCrudConfig(providers, provider, index);

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Tab pengaturan">
        <button className={tab === "usaha" ? "on" : ""} onClick={() => setTab("usaha")}>Profil usaha & pembayaran</button>
        <button className={tab === "ai" ? "on" : ""} onClick={() => setTab("ai")}>Otak AI Global · {providers.length} layanan AI</button>
        <button className={tab === "referral" ? "on" : ""} onClick={() => setTab("referral")}>Referral & fee</button>
        <button className={tab === "legal" ? "on" : ""} onClick={() => setTab("legal")}>Legal</button>
      </div>

      {tab === "usaha" && (
        <div className="grid-2 settings-profile-grid">
         <div className="settings-profile-stack">
          <CompanyProfileCard biz={biz} bizLogo={bizLogo} />
          <BankAccountsCard bank={bank} />
          <QrisCard qris={qris} />
         </div>
         <section className="card company-links-card">
            <div className="card-head">
              <div><h2>Tautan aplikasi</h2><div className="card-sub">Alamat aplikasi KasirSolo yang tampil ke klien dan mitra.</div></div>
              <div className="spacer">
              <button
                className="mini-btn"
                onClick={() => ctx.crud(
                  settingConfig(
                    "app_links",
                    "Tautan Aplikasi",
                    "konten",
                    "blue",
                    [{ key: "value", label: "Daftar tautan aplikasi", type: "textarea", format: "json", rows: 10, hint: "Satu nama aplikasi untuk setiap tautan." }],
                    { value: JSON.stringify(links, null, 2) },
                    (values) => {
                      try {
                        return JSON.parse(s(values.value) || "{}") as unknown;
                      } catch {
                        throw new Error("Daftar tautan aplikasi belum valid.");
                      }
                    },
                  ),
                  settingRow("app_links"),
                )}
              >
                Ubah tautan
              </button>
              </div>
            </div>
            {Object.keys(links).length === 0
              ? <p style={{ color: "var(--muted)" }}>Belum ada tautan aplikasi.</p>
              : <Paged items={Object.entries(links)} label="tautan aplikasi">
                  {(pageItems) => pageItems.map(([app, url]) => (
                  <button key={app} type="button" className="row-item"
                    aria-label={`Lihat detail tautan ${titleCase(app)}`}
                    onClick={() => openDetail(ctx, {
                      title: `Tautan ${titleCase(app)}`,
                      sub: "Tautan aplikasi KasirSolo",
                      icon: "konten", tone: "blue", wide: true,
                      fields: [
                        ["Aplikasi", titleCase(app)],
                        ["Tautan", s(url)],
                      ],
                      note: "Daftar tautan aplikasi diubah lewat Ubah tautan di Pengaturan.",
                    })}>
                    <span className="qico blue"><Icon name="konten" /></span>
                    <span className="row-main"><b>{titleCase(app)}</b><span>{s(url)}</span></span>
                    <span className="chev"><Icon name="chev" size={18} /></span>
                  </button>
                  ))}
                </Paged>}
          </section>
        </div>
      )}

      {tab === "ai" && (
        <>
          <div className="strip ai-strip">
            <div className="strip-ico"><Icon name="agent" /></div>
            <div>
              <b>Otak AI Global.</b> {providers.length === 0
                ? "Belum ada layanan AI yang terhubung."
                : `${providers.filter((p) => p.aktif === true).length} dari ${providers.length} layanan AI aktif. API key ditampilkan tersamar untuk keamanan.`}
            </div>
            <button className="btn" style={{ marginLeft: "auto" }} onClick={() => ctx.crud(providerConfig(null, null))}>
              + Tambah layanan AI
            </button>
          </div>
          {providers.length === 0
            ? <section className="card"><Empty title="Otak AI Global belum aktif" text="Sambungkan layanan AI dan isi API key-nya agar Agent AI bisa membuat draft dan menjalankan tugas." /></section>
            : <Paged items={providers} label="layanan AI">
                {(pageItems, offset) => (
                <div className="ai-provider-grid">
                {pageItems.map((p, i) => (
                <section className="card clickable-card ai-provider-card" key={s(p.id) || offset + i}
                  role="button" tabIndex={0}
                  aria-label={`Lihat detail layanan AI ${s(p.nama) || `Layanan AI ${offset + i + 1}`}`}
                  onClick={() => openProviderDetail(ctx, offset + i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.currentTarget.click();
                    }
                  }}>
                  <div className="card-head">
                    <span className="qico blue"><Icon name="agent" /></span>
                    <div><h2>{s(p.nama) || `Layanan AI ${offset + i + 1}`}</h2>
                      <div className="card-sub mono">{normalizeProviderBaseUrlInput(p.baseUrl) || "Alamat bawaan layanan AI"}</div></div>
                    <div className="spacer" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {p.aktif === true ? <span className="chip green">Aktif</span> : <span className="chip grey">Nonaktif</span>}
                      <span className="chev"><Icon name="chev" size={18} /></span>
                    </div>
                  </div>
                  <dl className="kv ai-kv">
                    <dt>API key</dt><dd className="mono">{p.apiKeyConfigured === true ? s(p.apiKeyMasked) : "Belum diisi"}</dd>
                    <dt>Model</dt><dd className="mono ai-models">{arr(p.models).map(s).join(", ") || "—"}</dd>
                    <dt>Cadangan</dt><dd className="mono">{s(p.fallbackModel) || "—"}</dd>
                    <dt>Prioritas</dt><dd>#{offset + i + 1}{offset + i === 0 ? " (utama)" : " (cadangan)"}</dd>
                  </dl>
                </section>
                ))}
                </div>
                )}
              </Paged>}
          <section className="card ai-usage-card">
            <div className="card-head"><div><h2>Pemakaian Agent AI</h2><div className="card-sub">Aktivitas tugas, draft, dan penggunaan layanan AI.</div></div></div>
            <dl className="kv ai-kv">
              <dt>Model agent</dt><dd className="mono">{s(config.model) || "—"}</dd>
              <dt>Tugas tercatat</dt><dd>{rows(d, "agent_tasks").length} ({rows(d, "agent_tasks").filter((t) => s(t.status) === "done").length} selesai, {rows(d, "agent_tasks").filter((t) => s(t.status) === "error").length} gagal)</dd>
              <dt>Draft dihasilkan</dt><dd>{rows(d, "agent_outputs").length}</dd>
              <dt>Kuota layanan AI</dt><dd>Belum ada catatan kuota.</dd>
            </dl>
          </section>
          <AiAssistantCard />
        </>
      )}

      {tab === "referral" && (
        <section className="card">
          <div className="card-head">
            <div><h2>Referral &amp; fee</h2><div className="card-sub">Tier bulanan per item terverifikasi, fee rupiah, dan pencairan. Berlaku untuk semua produk dan jasa Kasir Solo.</div></div>
            <div className="spacer">
              <button
                className="btn small"
                onClick={() => ctx.crud(
                  settingConfig(
                    "referral_config",
                    "Referral & Fee",
                    "wallet",
                    "orange",
                    [
                      { key: "bronze_max_items", label: "Bronze maks. item/bulan", type: "number", required: true },
                      { key: "bronze_pct", label: "Fee Bronze (%)", type: "number", required: true },
                      { key: "silver_max_items", label: "Silver maks. item/bulan", type: "number", required: true },
                      { key: "silver_pct", label: "Fee Silver (%)", type: "number", required: true },
                      { key: "gold_pct", label: "Fee Gold (%)", type: "number", required: true, hint: "Gold untuk item di atas batas Silver. Persen tier final berlaku ke semua item bulan itu; tier reset tiap bulan." },
                      { key: "user_biasa_pct", label: "Fee user biasa (%)", type: "number", required: true, hint: "User biasa tetap Bronze." },
                      { key: "fee_cap_per_item", label: "Cap fee per item (Rp)", type: "number", required: true },
                      { key: "payout_min", label: "Minimal pencairan (Rp)", type: "number", required: true },
                      { key: "payout_due_day_mitra", label: "Mitra cair maks. tanggal", type: "number", required: true, hint: "Bulan berikutnya. Saldo bisa dicairkan tunai atau dipakai membeli lisensi." },
                      { key: "payout_due_day_user_biasa", label: "User biasa cair maks. tanggal", type: "number", required: true, hint: "Bulan berikutnya." },
                      { key: "diskon_pemakai_kode_pct", label: "Diskon pemakai kode (%)", type: "number", required: true, hint: "Pembelian pertama pemakai kode. Beli kode sendiri tidak menghasilkan fee." },
                    ],
                    referralSchemeFrom(referral),
                    (values) => {
                      const num = (k: string) => {
                        const v = Number(values[k]);
                        if (!Number.isFinite(v) || v < 0) throw new Error("Aturan referral harus berupa angka nol atau lebih.");
                        return v;
                      };
                      const pct = (k: string) => {
                        const v = num(k);
                        if (v > 100) throw new Error("Persen referral tidak boleh lebih dari 100%.");
                        return v;
                      };
                      const day = (k: string) => {
                        const v = num(k);
                        if (!Number.isInteger(v) || v < 1 || v > 28) throw new Error("Tanggal pencairan harus bilangan bulat 1–28.");
                        return v;
                      };
                      const bronzeMax = num("bronze_max_items");
                      const silverMax = num("silver_max_items");
                      if (!Number.isInteger(bronzeMax) || !Number.isInteger(silverMax) || bronzeMax < 1 || silverMax <= bronzeMax) {
                        throw new Error("Batas item harus bilangan bulat dan Silver lebih besar dari Bronze.");
                      }
                      // Hanya kunci skema baru yang ditulis; seluruh
                      // field lama (poin, diskon tetap, siklus cair,
                      // masa refund, cap per pesanan) tidak dibawa.
                      return {
                        basis: "item_bulanan",
                        bronze_max_items: bronzeMax, bronze_pct: pct("bronze_pct"),
                        silver_max_items: silverMax, silver_pct: pct("silver_pct"),
                        gold_pct: pct("gold_pct"), user_biasa_pct: pct("user_biasa_pct"),
                        fee_cap_per_item: num("fee_cap_per_item"),
                        payout_min: num("payout_min"),
                        payout_due_day_mitra: day("payout_due_day_mitra"),
                        payout_due_day_user_biasa: day("payout_due_day_user_biasa"),
                        diskon_pemakai_kode_pct: pct("diskon_pemakai_kode_pct"),
                        tiers: [
                          { max_items: bronzeMax, pct: pct("bronze_pct") },
                          { max_items: silverMax, pct: pct("silver_pct") },
                          { max_items: null, pct: pct("gold_pct") },
                        ],
                      };
                    },
                  ),
                  settingRow("referral_config"),
                )}
              >
                Ubah aturan
              </button>
            </div>
          </div>
          <dl className="kv">
            {referralSchemeRows(referral).map(([k, v]) => (
              <div key={k} style={{ display: "contents" }}>
                <dt>{k}</dt><dd>{v}</dd>
              </div>
            ))}
            <div style={{ display: "contents" }}>
              <dt>Status aturan</dt>
              <dd>{referral.basis === "item_bulanan"
                ? "Tersimpan di pengaturan referral."
                : "Skema baru belum tersimpan di pengaturan; simpan lewat Ubah aturan. Perhitungan fee server beralih sesudah migrasi bulanan diterapkan."}</dd>
            </div>
          </dl>
        </section>
      )}

      {tab === "legal" && (
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Editor dokumen legal</h2>
              <div className="card-sub">
                Syarat &amp; Ketentuan, Kebijakan Privasi, Kebijakan Refund, dan
                klausul khusus per aplikasi. Berlaku mulai 13 Desember 2026.
              </div>
            </div>
          </div>
          <LegalEditor
            initialDocs={legalDocsFromData(d).docs}
            updatedAt={legalDocsFromData(d).updatedAt ? fmtDateTime(legalDocsFromData(d).updatedAt) : null}
            onSave={async (docs) => {
              try {
                await api.saveLegalDocuments({ docs });
                pushToast("success", "Dokumen legal tersimpan dan tayang di halaman legal.");
                ctx.refresh();
              } catch (e) {
                pushToast("error", userErrorMessage(e, "Dokumen legal belum tersimpan. Periksa koneksi lalu coba lagi."));
                throw e;
              }
            }}
          />
        </section>
      )}
    </>
  );
}

/* ---------- Sinkronisasi ---------- */
function Sinkronisasi({ ctx, onPanel }: { ctx: Ctx; onPanel: () => void }) {
  const d = ctx.data;
  const total = d.tables.reduce((a, t) => a + t.count, 0);
  return (
    <>
      <section className="card">
        <div className="card-head">
          <span className={`qico ${d.ok ? "green" : "amber"}`}><Icon name="sinkron" /></span>
          <div>
            <h2>{d.ok ? "Data terbaru" : "Data belum lengkap"}</h2>
            <div className="card-sub">Terakhir diperbarui {fmtDateTime(d.fetchedAt)} · {num(total)} data.</div>
          </div>
          <div className="spacer" style={{ display: "flex", gap: 8 }}>
            <button className="btn ghost" onClick={onPanel}>Rincian data</button>
            <button className="btn" onClick={ctx.refresh}><Icon name="sinkron" size={17} /> Muat ulang</button>
          </div>
        </div>
        <p style={{ color: "var(--muted)", fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>
          Data terbaru dimuat setiap kali Control dibuka atau dimuat ulang.
          Bila ada layar yang belum menampilkan data terbaru, periksa daftar di bawah lalu muat ulang.
        </p>
      </section>
      <section className="card">
        <div className="card-head"><div><h2>Rincian data</h2><div className="card-sub">Jumlah data pada pembaruan terakhir.</div></div></div>
        <Paged items={d.tables} label="bagian data">
          {(pageItems) => (
        <div className="table-wrap"><table className="data">
          <thead><tr><th>Bagian</th><th style={{ textAlign: "right" }}>Data</th><th>Status</th></tr></thead>
          <tbody>{pageItems.map((t) => (
            <tr key={t.name}>
              <td><b>{t.label}</b></td>
              <td style={{ textAlign: "right", fontWeight: 800 }}>{num(t.count)}</td>
              <td>{t.ok ? <span className="chip green">Terbaru</span> : <span className="chip red">Belum termuat</span>}</td>
            </tr>))}
          </tbody></table></div>
          )}
        </Paged>
      </section>
    </>
  );
}

/* ---------- Bantuan ---------- */
function Bantuan({ ctx }: { ctx: Ctx }) {
  return (
    <section className="card">
      <div className="card-head"><div>
        <h2>Panduan Control</h2>
        <div className="card-sub">Pilih menu untuk membuka area kerja dan melihat data yang perlu ditindaklanjuti.</div>
      </div></div>
      <Paged items={MENUS.filter((m) => m.id !== "bantuan")} label="menu panduan">
        {(pageItems) => pageItems.map((m) => (
        <button key={m.id} className="row-item" onClick={() => ctx.go(m.id)}>
          <span className="qico blue"><Icon name={m.id} /></span>
          <span className="row-main"><b>{m.title}</b><span>{m.desc}</span></span>
          {ctx.badge(m.id) > 0 && <span className="chip red">{ctx.badge(m.id)}</span>}
          <span className="chev"><Icon name="chev" size={18} /></span>
        </button>
        ))}
      </Paged>
    </section>
  );
}

/* ---------- Pencarian global ---------- */
function SearchResults({ ctx, query }: { ctx: Ctx; query: string }) {
  const d = ctx.data;
  const q = query.toLowerCase();
  const products = rows(d, "products").filter((p) => s(p.name).toLowerCase().includes(q)).slice(0, 6);
  const contacts = rows(d, "crm_contacts").filter((c) =>
    contactSearchText(d, c).includes(q)).slice(0, 8);
  const outreach = rows(d, "outreach_contacts").filter((o) =>
    `${s(o.nama)} ${s(o.nomor_wa)}`.toLowerCase().includes(q)).slice(0, 8);
  const orders = rows(d, "ide_bisnis_orders").filter((o) =>
    `${s(o.buyer_name)} ${s(o.blueprint_slug)}`.toLowerCase().includes(q)).slice(0, 6);
  const total = products.length + contacts.length + outreach.length + orders.length;

  return (
    <section className="card">
      <div className="card-head"><div>
        <h2>Hasil pencarian “{query}”</h2>
        <div className="card-sub">{total} hasil ditemukan di Kasol Control.</div>
      </div></div>
      {total === 0 && <Empty title="Tidak ada hasil" text="Tidak ada produk, klien, mitra, outreach, atau pesanan yang cocok dengan pencarian ini." />}
      {products.map((p) => (
        <button key={s(p.id)} className="row-item" onClick={() => openProduct(ctx, p)}>
          <span className="qico orange"><Icon name="katalog" /></span>
          <span className="row-main"><b>{s(p.name)}</b><span>Produk · {isIdeProduct(p) ? "Harga per blueprint" : s(p.price_label) || "Harga belum ditetapkan"}</span></span>
          {statusChip(s(p.status))}
        </button>
      ))}
      {contacts.map((c, i) => (
        <button key={s(c.identity_key) || i} className="row-item" onClick={() => openContact(ctx, c)}>
          <span className="avatar" style={{ width: 42, height: 42 }}>{initials(s(c.nama))}</span>
          <span className="row-main"><b>{s(c.nama) || "Tanpa nama"}</b><span>{s(c.wa)} · {s(c.kota)}</span></span>
          <span className="chip blue">{arr(c.kinds).map((kind) => titleCase(s(kind))).join(" + ")}</span>
        </button>
      ))}
      {outreach.map((o) => (
        <button key={s(o.id)} type="button" className="row-item"
          aria-label={`Lihat detail outreach ${s(o.nama)}`}
          onClick={() => openOutreachDetail(ctx, o,
            rows(d, "outreach_whatsapp_messages").filter((m) => s(m.outreach_contact_id) === s(o.id)))}>
          <span className="qico amber"><Icon name="send" /></span>
          <span className="row-main"><b>{s(o.nama)}</b><span>Outreach · {s(o.kategori)} · {s(o.nomor_wa)}</span></span>
          {statusChip(s(o.status))}
        </button>
      ))}
      {orders.map((o) => (
        <button key={s(o.id)} type="button" className="row-item"
          aria-label={`Lihat detail pesanan ${s(o.buyer_name)}`}
          onClick={() => openOrderDetail(ctx, o)}>
          <span className="qico green"><Icon name="wallet" /></span>
          <span className="row-main"><b>{s(o.buyer_name)} · {rp(o.amount)}</b><span>Pesanan {displayName(o.blueprint_slug)}{orderHasProof(o) ? " · bukti pembayaran masuk" : " · bukti pembayaran belum ada"}</span></span>
          {statusChip(s(o.status))}
        </button>
      ))}
    </section>
  );
}
