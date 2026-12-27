import { Fragment, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, controlMenuUnits, ensureControlUnits, markAllControlDirty, refreshControlData, type ApiResponse } from "./api";
import { BlueprintCms } from "./KopiCms";
import {
CustomDatePicker,
CustomFileInput,
CustomNumberInput,
CustomPasswordInput,
CustomSearchBox,
CustomSelect,
CustomTimePicker,
CustomSwitch,
CustomTextArea,
CustomTextInput,
} from "./controls";
import { pushToast } from "./toast";
import { AbsensiCard, CutiCard, DokumenCard, GajiCard, KinerjaCard } from "./pegawai-modul";
import { LisensiPesananCard } from "./lisensi-pesanan";
import { LisensiPaketCard } from "./lisensi-paket";
import { PaketanJasaCard } from "./paketan-jasa";
import { KalkulatorLayananCard } from "./kalkulator-layanan";
import { BookingDemoSlotCard } from "./booking-demo-slot";
import { ProspekMenu } from "./prospek-modul";
import { DemoTab } from "./demo-modul";
import { SheetFooter, SheetFooterSlotContext } from "./sheet-footer";
import { LegalEditor } from "./legal";
import {
  AktivitasTerbaruCard, AplikasiKasolCard, IdentitasSitusCard, JasaLayananCard,
  PortalKlienCard, PortofolioCard, SlotPendiriCard, TentangCard, TestimoniCard,
} from "./konten-modul";
import { SeoPanel, SEO_TABS, type SeoTab } from "./seo-modul";
import { ASSISTANT_CONFIG_DEFS, type AssistantKind } from "./assistant-config";
import {
  ARTIKEL_EDITORIAL_FIELDS,
  artikelAuthor,
  artikelCategory,
  artikelContentText,
  artikelDate,
  artikelExcerpt,
  artikelId,
  artikelImage,
  artikelMatchesSearch,
  artikelPublished,
  artikelSlug,
  artikelTitle,
  newArtikelItem,
  parseArtikelContent,
  type ArtikelContent,
} from "./artikel-company";
import { ArtikelNotionEditor } from "./artikel-editor";
import { blocksToContentText, templateArtikelBlocks } from "./artikel-blocks";
import { GROW_UP_JOB_SEEKERS } from "./grow-up-job-seekers";
import { GROW_UP_REPLY_TEMPLATES } from "./grow-up-reply-templates";
import {
  activeCatalogDuplicateCount,
  BLUEPRINT_SYNC_ISSUE_LABEL,
  blueprintCategory,
  blueprintEstimate,
  blueprintFeatured,
  EMPTY_BLUEPRINT_ESTIMATE,
  type BlueprintEstimate,
  blueprintChapterCount,
  blueprintImageUrl,
  blueprintSeo,
  EMPTY_BLUEPRINT_SEO,
  type BlueprintSeo,
  blueprintStartTime,
  blueprintMaterialAccess,
  blueprintMaterialAccessLabel,
  blueprintMatchesSearch,
  BLUEPRINT_PACKAGE_LABELS,
  BLUEPRINT_PACKAGE_ORDER,
  BLUEPRINT_PACKAGE_TAXONOMY,
  BLUEPRINT_LEGACY_PACKAGE_KEY,
  BLUEPRINT_LEGACY_PACKAGE_LABEL,
  blueprintPackageIsFree,
  blueprintPackageLabel,
  isMisplacedTemplatePackage,
  normalizeBlueprintPackagesForSave,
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
  | "analitik" | "katalog" | "klien" | "laporan" | "pembagian" | "notifikasi" | "agent" | "pegawai"
  | "kontak" | "konten" | "seo" | "growup" | "pengaturan" | "sinkronisasi" | "bantuan";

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
/* Kontrak thumbnail produk satu sumber (kartu katalog Control &
   mitra): products.image_url + products.icon + products.color.
   Thumbnail utama kartu: gambar saja, tanpa ikon kecil/inisial;
   kosong atau gagal dimuat = placeholder tint warna tersimpan.
   Thumbnail kecil (pencarian/form) tetap ikon emoji tersimpan,
   ikon kosong = inisial nama produk. Gambar blueprint Ide Bisnis
   tetap terpisah (meta.image_url dokumen CMS). */
const productImageUrl = (p: Row): string => {
  const raw = s(p.image_url).trim();
  if (!raw) return "";
  try {
    const u = new URL(raw);
    return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password
      ? raw : "";
  } catch {
    return "";
  }
};
/* Logo aplikasi satu sumber: products.logo_url (pratinjau 1:1).
   Terpisah dari gambar/thumbnail katalog image_url. */
const productLogoUrl = (p: Row): string => productImageUrl({ image_url: p.logo_url });
const productColor = (p: Row): string => {
  const raw = s(p.color).trim();
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw) ? raw : "";
};
const productIcon = (p: Row): string => s(p.icon).trim().slice(0, 16);
function ProductThumb({
  product,
  variant,
}: {
  product: Row;
  variant: "card" | "small";
}) {
  const [failed, setFailed] = useState(false);
  const imageUrl = productImageUrl(product);
  const color = productColor(product);
  const icon = productIcon(product);
  useEffect(() => { setFailed(false); }, [imageUrl]);
  const placeholderStyle: React.CSSProperties = color
    ? { background: `${color}26`, color }
    : {};
  if (variant === "card") {
    return (
      <span className="prod-thumb" aria-hidden="true">
        {imageUrl && !failed
          ? <img src={imageUrl} alt="" loading="lazy" onError={() => setFailed(true)} />
          : <span className="prod-thumb-placeholder" style={placeholderStyle} />}
      </span>
    );
  }
  return (
    <span className="prod-thumb-small" aria-hidden="true">
      {imageUrl && !failed
        ? <img src={imageUrl} alt="" loading="lazy" onError={() => setFailed(true)} />
        : (
          <span className="prod-thumb-placeholder" style={placeholderStyle}>
            {icon || initials(s(product.name) || "Produk")}
          </span>
        )}
    </span>
  );
}
/** Kontrol field Gambar produk (URL saja, bukan upload): thumbnail
    kecil + alamat gambar; commit saat blur/Enter. Dipakai form
    Tambah Software/Ide Bisnis dan baris edit langsung modal detail. */
function ProductImageFieldControl({
  value,
  product,
  disabled,
  onCommit,
  label = "Gambar produk",
  placeholder = "https://…/gambar-produk.webp",
  emptyHint = "Belum ada gambar — kosongkan untuk placeholder ikon/warna.",
  square = false,
}: {
  value: string;
  product: Row;
  disabled?: boolean;
  onCommit: (next: string) => void | Promise<void>;
  label?: string;
  placeholder?: string;
  emptyHint?: string;
  square?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState("");
  useEffect(() => { setDraft(value); }, [value]);
  const commit = async () => {
    const next = draft.trim();
    if (next === value.trim()) { setError(""); return; }
    if (next) {
      try {
        const u = new URL(next);
        if ((u.protocol !== "https:" && u.protocol !== "http:") || u.username || u.password) {
          throw new Error("bad");
        }
      } catch {
        setError(`Alamat ${label.toLowerCase()} harus berupa URL http atau https yang lengkap.`);
        return;
      }
    }
    setError("");
    try {
      await onCommit(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : `${label} belum bisa disimpan.`);
    }
  };
  const fileName = useMemo(() => {
    if (!value) return undefined;
    try {
      const segment = new URL(value).pathname.split("/").filter(Boolean).pop();
      return segment ? decodeURIComponent(segment) : value;
    } catch {
      return value;
    }
  }, [value]);
  return (
    <span className="product-image-field">
      {square
        ? (value
          ? <img className="product-logo-preview" src={value} alt={`Pratinjau logo ${s(product.name) || "aplikasi"}`} />
          : <span className="product-logo-preview product-logo-empty" aria-hidden="true">{initials(s(product.name) || "Produk")}</span>)
        : <ProductThumb product={{ ...product, image_url: value }} variant="small" />}
      <span className="product-image-main">
        <CustomTextInput
          className="form-input"
          aria-label={label}
          value={draft}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); void commit(); }
            if (e.key === "Escape") { setDraft(value); setError(""); }
          }}
        />
        <span className="crud-hint">
          {value ? fileName : emptyHint}
        </span>
        {error && <span className="inline-edit-error" role="alert">{error}</span>}
      </span>
    </span>
  );
}
/** Kontrol Warna placeholder: swatch + kode hex tervalidasi,
    commit saat blur/Enter; kosong = warna bawaan tema. */
function ProductColorFieldControl({
  value,
  disabled,
  onCommit,
}: {
  value: string;
  disabled?: boolean;
  onCommit: (next: string) => void | Promise<void>;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState("");
  useEffect(() => { setDraft(value); }, [value]);
  const valid = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(draft.trim());
  const commit = async () => {
    const next = draft.trim();
    if (next === value.trim()) { setError(""); return; }
    if (next && !valid) {
      setError("Warna harus berupa kode hex, mis. #F5821F.");
      return;
    }
    setError("");
    try {
      await onCommit(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Warna placeholder belum bisa disimpan.");
    }
  };
  return (
    <span className="product-color-field">
      <span
        className="product-color-swatch"
        aria-hidden="true"
        style={valid ? { background: draft.trim() } : undefined}
      />
      <span className="product-image-main">
        <CustomTextInput
          className="form-input mono"
          aria-label="Warna placeholder"
          value={draft}
          placeholder="#F5821F"
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); void commit(); }
            if (e.key === "Escape") { setDraft(value); setError(""); }
          }}
        />
        {error && <span className="inline-edit-error" role="alert">{error}</span>}
      </span>
    </span>
  );
}
/** Avatar user: foto Akun Kasol dari Supabase (global_identities.
    avatar_url, ditempelkan ke kontak saat bootstrap) bila ada;
    belum ada foto / foto gagal dimuat = inisial seperti semula. */
function UserAvatar({
  text,
  url,
  className,
  style,
}: {
  text: string;
  url?: string;
  className: string;
  style?: React.CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  const foto = url && /^https:\/\/hhywrvedlwljawgxzpkq\.supabase\.co\//i.test(url) && !failed ? url : "";
  return (
    <span className={className} style={style} aria-hidden="true">
      {foto
        ? <img src={foto} alt="" loading="lazy" onError={() => setFailed(true)} />
        : text}
    </span>
  );
}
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
  baru: "Baru",
  ditinjau: "Ditinjau",
  ditolak: "Ditolak",
  spam: "Spam",
};

const statusLabel = (status: unknown): string => {
  const value = s(status);
  return value ? (STATUS_LABELS[value.toLowerCase()] ?? titleCase(value)) : "—";
};

function statusChip(status: string): ReactNode {
  const k = status.toLowerCase();
  const tone =
    ["live", "aktif", "active", "terverifikasi", "approved", "dipakai", "done", "tampil", "ready", "terkirim", "selesai"].includes(k)
      ? "green"
      : ["menunggu_pembayaran", "menunggu_verifikasi", "pending", "draft", "baru", "development", "belum", "ditinjau"].includes(k)
        ? "amber"
        : ["dihubungi"].includes(k)
          ? "blue"
          : ["error", "batal", "ditolak", "revoked", "spam"].includes(k)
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
  pembagian: <><circle cx="6" cy="12" r="3" /><circle cx="18" cy="5" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 10.6 6.8-4.2M8.6 13.4l6.8 4.2" /></>,
  growup: <><path d="M5 15c-1.5 1.2-2 5-2 5s3.8-.5 5-2M14 4c3-2 7-2 7-2s0 4-2 7l-8 8H7v-4Z" /><circle cx="15" cy="9" r="2" /></>,
  agent: <><rect x="4" y="8" width="16" height="11" rx="3" /><path d="M12 8V4M8.5 4h7" /><circle cx="9" cy="13.5" r="1" fill="currentColor" /><circle cx="15" cy="13.5" r="1" fill="currentColor" /></>,
  pegawai: <><rect x="3" y="7.5" width="18" height="12" rx="2.5" /><path d="M9 7.5V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v1.5M3 13h18" /></>,
  kontak: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3.5 7 8.5 6 8.5-6" /></>,
  seo: <><circle cx="11" cy="11" r="7" /><path d="m20.5 20.5-4.6-4.6M8 11h6M11 8v6" /></>,
  konten: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9Z" /></>,
  pengaturan: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></>,
  sinkron: <><path d="M20 12a8 8 0 1 1-2.3-5.6M20 3.5V8h-4.5" /></>,
  bantuan: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.4V14" /><circle cx="12" cy="17.2" r="1" fill="currentColor" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20.5 20.5-4.6-4.6" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" /></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.8-1.8 0-.8-.6-1.3-.6-2.1 0-.9.7-1.6 1.7-1.6H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5Z" /><circle cx="7.5" cy="10.5" r="1" fill="currentColor" /><circle cx="11" cy="7.5" r="1" fill="currentColor" /><circle cx="15.5" cy="9" r="1" fill="currentColor" /></>,
  bell: <><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15Z" /><path d="M10 21a2.2 2.2 0 0 0 4 0" /></>,
  notifikasi: <><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 3h-15Z" /><path d="M10 21a2.2 2.2 0 0 0 4 0" /></>,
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


/* Pasangan cari + tambah di halaman daftar: ikon 1:1 rata kanan
   sejajar tombol aksi (tab/filter). Ikon cari membuka akordeon
   kotak pencarian di bawah baris aksi; ikon tambah membuka modal
   form yang sudah ada. Dipakai Katalog, Klien & Mitra, Outreach. */
function SearchAddActions({
  searchLabel,
  placeholder,
  value,
  onChange,
  addLabel = "Tambah",
  onAdd,
  hideAdd = false,
  hideSearch = false,
  className = "",
  children,
}: {
  searchLabel: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  addLabel?: string;
  onAdd?: () => void;
  hideAdd?: boolean;
  /** Sembunyikan tombol + akordeon pencarian (isi tab punya pencarian
      sendiri, mis. tab Demo di Katalog); children/tab tetap tampil. */
  hideSearch?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(() => value.trim().length > 0);
  const accordionId = useId().replace(/:/g, "");
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const accordionRef = useRef<HTMLDivElement>(null);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (open) accordionRef.current?.querySelector("input")?.focus();
  }, [open]);

  return (
    <div className={`action-toolbar${className ? ` ${className}` : ""}`}>
      <div className="action-toolbar-main">{children}</div>
      <div className="search-add-actions">
        {!hideSearch && (
        <button
          ref={searchButtonRef}
          type="button"
          className={`icon-btn search-add-btn${open || value.trim() ? " on" : ""}`}
          aria-label={searchLabel}
          aria-expanded={open}
          aria-controls={accordionId}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name="search" size={19} />
          {!open && value.trim() && <span className="dot" aria-hidden="true" />}
        </button>
        )}
        {!hideAdd && (
          <button
            type="button"
            className="icon-btn search-add-btn add"
            aria-label={addLabel}
            onClick={onAdd}
          >
            <Icon name="plus" size={20} />
          </button>
        )}
      </div>
      {!hideSearch && (
      <div
        ref={accordionRef}
        id={accordionId}
        className={`search-accordion${open ? " open" : ""}`}
        aria-hidden={!open}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
            searchButtonRef.current?.focus();
          }
        }}
      >
        <div className="search-accordion-inner">
          <CustomSearchBox
            ariaLabel={searchLabel}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
            tabIndex={open ? undefined : -1}
          />
        </div>
      </div>
      )}
    </div>
  );
}

/** Tombol tambah ikon saja 1:1 (keputusan pemilik 13 Des 2026):
    dipakai di kepala bagian/kartu dan ujung kanan tabbar modal,
    menggantikan tombol teks "+ Tambah …". Label lengkap tetap
    terbaca pembaca layar dan tooltip. */
function AddIconButton({
  label,
  onClick,
  size = 42,
  ghost = false,
  disabled = false,
  style,
}: {
  label: string;
  onClick: () => void;
  size?: number;
  ghost?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      className={`icon-btn search-add-btn add-icon-btn${ghost ? "" : " add"}`}
      style={{ width: size, height: size, flexBasis: size, ...style }}
      aria-label={label}
      data-tip={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name="plus" size={20} />
    </button>
  );
}

const MENUS: { id: View; title: string; desc: string; group: "Utama" | "Pengelolaan" }[] = [
  { id: "analitik", title: "Analitik", desc: "Pantau pertumbuhan dan antrean tindakan KasirSolo.", group: "Utama" },
  { id: "katalog", title: "Katalog", desc: "Kelola software, hardware, jasa layanan, lisensi, konten blueprint, dan request katalog mitra.", group: "Utama" },
  { id: "klien", title: "Klien & Mitra", desc: "Kelola klien, mitra, outreach, referral, dan verifikasi pesanan.", group: "Utama" },
  { id: "laporan", title: "Laporan", desc: "Pantau pendapatan, pembayaran, pencairan, dan dompet mitra.", group: "Utama" },
  { id: "pembagian", title: "Pembagian", desc: "Pantau produk dan blueprint yang dibagikan, pembaginya, kanal, dan perangkatnya.", group: "Utama" },
  { id: "notifikasi", title: "Notifikasi", desc: "Notifikasi admin dan request katalog baru; dibuka langsung jadi sudah dibaca.", group: "Utama" },
  { id: "agent", title: "Agent AI", desc: "Tinjau draft, tugas, dan bank materi Agent AI sebelum digunakan.", group: "Pengelolaan" },
  { id: "pegawai", title: "Pegawai", desc: "Kelola tim internal, lowongan, kandidat, dan akses Control.", group: "Pengelolaan" },
  { id: "kontak", title: "Kontak", desc: "Tinjau pesan masuk dan riwayat komunikasi WhatsApp.", group: "Pengelolaan" },
  { id: "konten", title: "Konten Web", desc: "Kelola teks, harga, dan status tampil halaman publik.", group: "Pengelolaan" },
  { id: "seo", title: "SEO", desc: "Backlink, link rusak, pencarian kosong, audit meta/alt; antrean keyword menaut Mesin Artikel di Konten Web.", group: "Pengelolaan" },
  { id: "growup", title: "Grow Up", desc: "Antrian posting, bank materi, dan daftar pencari kerja sampingan hasil riset.", group: "Pengelolaan" },
  { id: "pengaturan", title: "Pengaturan", desc: "Atur profil usaha, pembayaran, Otak AI Global, referral, dan keamanan.", group: "Pengelolaan" },
  { id: "sinkronisasi", title: "Status Data", desc: "Periksa data terbaru dan muat ulang bila ada yang belum tampil.", group: "Pengelolaan" },
  { id: "bantuan", title: "Bantuan", desc: "Panduan singkat untuk bekerja di setiap menu Control.", group: "Pengelolaan" },
];

type SheetRender = {
  title: string; sub?: string; avatarText?: string; avatarTone?: string;
  /** Foto user Akun Kasol (avatar_url Supabase); kosong = inisial. */
  avatarUrl?: string; body: ReactNode;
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
  type?: "text" | "textarea" | "number" | "select" | "checkbox" | "checkboxes" | "date" | "password" | "image" | "apiKeys" | "modelPicker" | "modelSelect";
  format?: "lines" | "comma" | "json" | "tutorials";
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
  wide?: boolean;
  /** Lebar field di grid padat 6 kolom (form dense). */
  span?: 2 | 3 | 4 | 6;
  rows?: number;
  disabledOnEdit?: boolean;
  /* Tombol aksi di bawah field (mis. Ambil model / Test model AI);
     run menerima nilai form + setter, toast diurus run sendiri. */
  /** Kontrol khusus (picker model / daftar API key): menerima semua
      nilai form; inline=true saat edit langsung di modal detail. */
  render?: (args: {
    values: Record<string, unknown>;
    setValue: (key: string, value: unknown) => void;
    inline: boolean;
    disabled: boolean;
  }) => ReactNode;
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
  /** Form padat tapi cakep: grid 6 kolom, kontrol & jarak rapat. */
  dense?: boolean;
  /** Modal tambah layanan AI disamakan dengan modal edit/detail
      provider: chip ringkasan, kartu identitas dua kolom, lalu kartu
      API key dan Model. priority = urutan provider baru di daftar. */
  providerLayout?: { priority: number };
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
  if (field.type === "apiKeys" || field.type === "modelPicker") return arr(raw);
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

/* Logo lewat Cloudinary bila sudah diatur di server; env masih
   kosong memakai jalur lama (data URL hasil kompres di browser). */
async function uploadLogoValue(file: File): Promise<string> {
  const url = await api.uploadLogoImage(file);
  return url ?? readLogoFile(file);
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
            void uploadLogoValue(nextFile)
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
    refreshControlData(queryClient);

  const save = useMutation({
    mutationFn: async (): Promise<string> => {
      for (const field of config.fields) {
        if (field.type === "image" && !isValidLogoValue(s(values[field.key]).trim())) {
          throw new Error(`${field.label} harus berupa unggahan PNG, JPG, WebP, atau tautan gambar yang valid.`);
        }
        if (field.key === "image_url" && s(values[field.key]).trim()) {
          let ok = false;
          try {
            const u = new URL(s(values[field.key]).trim());
            ok = (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password;
          } catch { ok = false; }
          if (!ok) throw new Error("Alamat gambar produk harus berupa URL http atau https yang lengkap.");
        }
        if (field.key === "color" && s(values[field.key]).trim() &&
            !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(s(values[field.key]).trim())) {
          throw new Error("Warna placeholder harus berupa kode hex, mis. #F5821F.");
        }
        if (field.key === "icon" && s(values[field.key]).trim().length > 16) {
          throw new Error("Ikon placeholder cukup satu emoji.");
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
      className={`crud-form${config.dense === false ? "" : " dense"}`}
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      {(() => {
        const renderField = (field: CrudField, hideLabel = false) => {
          const value = values[field.key];
          const disabled = Boolean(isEdit && field.disabledOnEdit);
          return (
            <div key={field.key} className={`crud-field${field.wide || field.type === "textarea" ? " wide" : ""}${field.span ? ` span-${field.span}` : ["number", "date", "select", "checkbox"].includes(field.type ?? "") ? " span-2" : ""}`}>
              {!hideLabel && (
                <label className="crud-label" htmlFor={`crud-${config.entity}-${field.key}`}>
                  {field.label}{field.required ? " *" : ""}
                </label>
              )}
              {field.render ? (
                field.render({ values, setValue, inline: false, disabled })
              ) : field.type === "checkbox" ? (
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
        if (config.providerLayout) {
          /* Sama persis susunan modal edit provider (openProviderDetail):
             chip ringkasan, satu kartu identitas dua kolom (identitas
             layanan | prioritas & status), lalu kartu API key dan Model
             selebar modal. Bedanya hanya nilai masih draft form dan
             tersimpan sekali lewat tombol footer, bukan per field. */
          const byKey = new Map(config.fields.map((f) => [f.key, f]));
          const fieldRow = (fieldKey: string, label: string): [string, ReactNode] => {
            const field = byKey.get(fieldKey);
            return [label, field ? renderField(field, true) : "—"];
          };
          const priority = config.providerLayout.priority;
          const keyCount = (arr(values.apiKeys) as Row[])
            .filter((e) => s(e.key).trim() || s(e.apiKeyMasked)).length;
          const modelCount = arr(values.models).map(s).filter(Boolean).length;
          const identityRows = (rows: [string, ReactNode][]) => (
            <dl className="cd-rows">
              {rows.map(([label, value], i) => (
                <div className="cd-row" key={`${label}-${i}`}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          );
          return (
            <div className="cd">
              <DetailSummary
                chips={(
                  <>
                    <span className={`chip ${values.aktif === true ? "green" : "grey"}`}>
                      {values.aktif === true ? "Aktif" : "Nonaktif"}
                    </span>
                    <span className="chip blue">
                      Prioritas #{priority}{priority === 1 ? " (utama)" : " (cadangan)"}
                    </span>
                    <span className="chip grey">{num(keyCount)} API key</span>
                    <span className="chip grey">{num(modelCount)} model</span>
                  </>
                )}
              />
              <div className="cd-info-grid" style={{ marginBottom: 14 }}>
                <section className="cd-card cd-card-wide provider-identity-card">
                  <div className="provider-identity-grid">
                    <div className="provider-identity-col">
                      <h3>Identitas layanan</h3>
                      {identityRows([
                        fieldRow("nama", "Nama layanan AI"),
                        fieldRow("baseUrl", "Alamat layanan"),
                      ])}
                    </div>
                    <div className="provider-identity-col">
                      <h3>Prioritas &amp; status</h3>
                      {identityRows([
                        ["Prioritas", `#${priority}${priority === 1 ? " (utama)" : " (cadangan)"}`],
                        fieldRow("aktif", "Layanan AI aktif"),
                      ])}
                    </div>
                  </div>
                </section>
              </div>
              <div className="cd-info-grid">
                <CdInfoCard
                  className="cd-card-wide"
                  title="API key"
                  rows={[fieldRow("apiKeys", "API key")]}
                />
                <CdInfoCard
                  className="cd-card-wide"
                  title="Model"
                  rows={[fieldRow("models", "Model tersedia")]}
                />
              </div>
            </div>
          );
        }
        if (!config.sections || config.sections.length === 0) {
          return <div className="crud-grid">{config.fields.map((f) => renderField(f))}</div>;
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
                <div className="crud-grid">{rest.map((f) => renderField(f))}</div>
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
            <Icon name="trash" size={16} /> {deleteButtonLabel(config)}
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
            {config.providerLayout && (
              <button
                type="button"
                className="btn ghost"
                onClick={async (e) => {
                  const btn = e.currentTarget;
                  btn.disabled = true;
                  try {
                    const out = await api.testAiProvider({
                      providerId: "",
                      baseUrl: normalizeProviderBaseUrlInput(values.baseUrl),
                      model: arr(values.models).map(s)[0] || "",
                      apiKeys: (arr(values.apiKeys) as Row[])
                        .map((entry) => s(entry.key).trim()).filter(Boolean),
                    });
                    if (out.ok) {
                      pushToast("success", `Koneksi ${s(values.nama) || "layanan AI"} berhasil (${out.ms} ms${out.models.length ? ` · ${out.models.length} model` : ""}${out.attempts.length > 1 ? ` · rotasi ${out.attempts.length} key` : ""}).`);
                    } else {
                      pushToast("error", `Koneksi ${s(values.nama) || "layanan AI"} gagal${out.detail ? `: ${out.detail}` : ""}. Periksa alamat layanan, API key, dan modelnya.`);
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
            )}
            <button type="button" className="btn ghost" onClick={onCancel}>Batal</button>
            <button type="submit" form={formId} className="btn" disabled={save.isPending || remove.isPending}>
              {save.isPending ? "Menyimpan…" : isEdit ? "Simpan perubahan" : config.title.length <= 24 ? `Tambah ${config.title.toLowerCase()}` : "Tambah data"}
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
      await refreshControlData(queryClient);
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

/* ---------- edit langsung per field dari config CRUD ----------
   Keputusan pemilik 13 Des 2026: konten yang sudah ada langsung
   diedit di tempatnya di seluruh Control, tanpa tombol Ubah dan
   tanpa modal form perantara. Config CRUD yang sama dengan modal
   Tambah dipakai sebagai sumber field/label/pilihan, jadi jalur
   simpan dan validasinya tidak bercabang. */
function crudInitialValues(config: CrudConfig, row: Row | null): Record<string, unknown> {
  if (config.initialValues) return config.initialValues(row);
  const initial: Record<string, unknown> = {};
  for (const field of config.fields) {
    initial[field.key] = fieldInitialValue(field, row, config.defaults);
  }
  return initial;
}

function crudFieldDataValue(field: CrudField, value: unknown): unknown {
  if (field.type === "checkbox" || field.type === "checkboxes" || field.type === "apiKeys" || field.type === "modelPicker") return value;
  if (field.format === "tutorials") {
    return s(value).split("\n").map((line) => line.trim()).filter(Boolean)
      .map((line) => {
        if (!line.includes("|")) return { judul: "", url: line, durasi: "", deskripsi: "" };
        const part = line.split("|").map((x) => x.trim());
        return { judul: part[0] ?? "", url: part[1] ?? "", durasi: part[2] ?? "", deskripsi: part[3] ?? "" };
      }).filter((x) => x.url);
  }
  if (field.format === "lines") return s(value).split("\n").map((x) => x.trim()).filter(Boolean);
  if (field.format === "comma") return s(value).split(",").map((x) => x.trim()).filter(Boolean);
  if (field.format === "json") {
    const text = s(value).trim();
    if (!text) return null;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new Error(`${field.label} belum bisa dibaca. Periksa lagi isiannya.`);
    }
  }
  if (field.type === "number") {
    const parsed = s(value).trim() === "" ? null : Number(value);
    if (parsed !== null && !Number.isFinite(parsed)) {
      throw new Error(`${field.label} harus berupa angka.`);
    }
    return parsed;
  }
  return s(value).trim();
}

/** Simpan satu field langsung; field lain di baris yang sama tidak
    ditulis ulang kecuali config memang membangun data gabungan
    (buildData/remoteSave, mis. pengaturan dan outreach). */
async function saveCrudField(
  config: CrudConfig,
  row: Row,
  field: CrudField,
  value: unknown,
): Promise<string> {
  if (field.required && (value === "" || value === undefined || value === null ||
    (Array.isArray(value) && value.length === 0))) {
    throw new Error(`${field.label} wajib diisi.`);
  }
  const values = { ...crudInitialValues(config, row), [field.key]: value };
  if (config.remoteSave) return config.remoteSave(values, row);
  const data: Row = { ...(config.defaults ?? {}), ...row };
  delete data._crud_origin;
  delete data._crud_updated_at;
  if (config.buildData) {
    Object.assign(data, config.buildData(values, row));
  } else {
    data[field.key] = crudFieldDataValue(field, value);
  }
  const externalId = config.externalId
    ? config.externalId(values, row)
    : s(row[config.idField]);
  if (!externalId.trim()) throw new Error("Data ini belum lengkap. Periksa isian yang wajib diisi.");
  data[config.idField] = externalId;
  await api.saveCrudRecord({
    entity: config.entity,
    externalId,
    origin: crudOrigin(row),
    data,
  });
  return "";
}

/** Satu field config sebagai kontrol edit langsung: input selalu
    tampil, pilihan/tanggal/toggle langsung tersimpan saat dipilih. */
function CrudInlineField({
  config,
  row,
  fieldKey,
}: {
  config: CrudConfig;
  row: Row;
  fieldKey: string;
}) {
  const queryClient = useQueryClient();
  const field = config.fields.find((f) => f.key === fieldKey);
  const [busy, setBusy] = useState(false);
  if (!field) return <>—</>;
  const initial = crudInitialValues(config, row)[field.key];
  const save = async (value: unknown) => {
    setBusy(true);
    try {
      const message = await saveCrudField(config, row, field, value);
      await refreshControlData(queryClient);
      pushToast("success", message || `${field.label} tersimpan.`);
    } catch (e) {
      void refreshControlData(queryClient);
      throw e instanceof Error ? e : new Error(`${field.label} belum bisa disimpan.`);
    } finally {
      setBusy(false);
    }
  };
  const saveQuiet = (value: unknown) => {
    void save(value).catch((e: unknown) =>
      pushToast("error", e instanceof Error ? e.message : `${field.label} belum bisa disimpan.`));
  };
  if (field.disabledOnEdit) {
    return <span className="mono">{s(initial) || "—"}</span>;
  }
  if (field.render) {
    const values = crudInitialValues(config, row);
    return (
      <>
        {field.render({
          values,
          inline: true,
          disabled: busy,
          setValue: (key, value) => { if (key === field.key) saveQuiet(value); },
        })}
      </>
    );
  }
  if (field.type === "select") {
    const options = [...(field.options ?? [])];
    if (s(initial) && !options.some((o) => o.value === s(initial))) {
      options.unshift({ value: s(initial), label: statusLabel(initial) || s(initial) });
    }
    return (
      <CustomSelect
        ariaLabel={field.label}
        value={s(initial)}
        options={options}
        placeholder={`Pilih ${field.label.toLowerCase()}`}
        disabled={busy}
        onChange={(v) => saveQuiet(v)}
      />
    );
  }
  if (field.type === "checkbox") {
    return (
      <button
        type="button"
        className={`crud-toggle${initial === true ? " on" : ""}`}
        aria-pressed={initial === true}
        aria-label={field.label}
        disabled={busy}
        onClick={() => saveQuiet(initial !== true)}
      >
        <span>{initial === true ? "Aktif" : "Nonaktif"}</span>
        <span className="cms-check-box">{initial === true ? "✓" : ""}</span>
      </button>
    );
  }
  if (field.type === "checkboxes") {
    const selected = arr(initial).map(s);
    return (
      <div className="crud-checks" role="group" aria-label={field.label}>
        {(field.options ?? []).map((option) => {
          const on = selected.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              className={`crud-check${on ? " on" : ""}`}
              aria-pressed={on}
              disabled={busy}
              onClick={() => saveQuiet(on
                ? selected.filter((x) => x !== option.value)
                : [...selected, option.value])}
            >
              {on ? "✓ " : ""}{option.label}
            </button>
          );
        })}
      </div>
    );
  }
  if (field.type === "date") {
    return (
      <CustomDatePicker
        ariaLabel={field.label}
        value={s(initial)}
        disabled={busy}
        onChange={(v) => saveQuiet(v)}
      />
    );
  }
  const multiline = field.type === "textarea" || Boolean(field.format);
  return (
    <InlineEditText
      key={`${field.key}:${s(initial)}`}
      value={s(initial)}
      emptyLabel={field.placeholder ?? "Belum diisi"}
      placeholder={field.placeholder}
      ariaLabel={field.label}
      inputMode={field.type === "number" ? "numeric" : undefined}
      multiline={multiline}
      collapseSpaces={!multiline}
      disabled={busy}
      onSave={async (next) => { await save(next); }}
    />
  );
}

/** Tombol Hapus di footer modal detail yang isinya diedit langsung
    (tanpa tombol Ubah/form): selalu di footer (kiri), bukan di konten;
    diklik berubah jadi konfirmasi di footer yang sama. */
function FooterDelete({
  label,
  confirmText,
  onDelete,
}: {
  label: string;
  confirmText: string;
  onDelete: () => Promise<void>;
}) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!confirm) {
    return (
      <button
        type="button"
        className="btn ghost footer-delete-btn"
        aria-label={label}
        onClick={() => setConfirm(true)}
      >
        <Icon name="trash" size={16} /> {label}
      </button>
    );
  }
  return (
    <span className="footer-delete-confirm" role="alertdialog" aria-label={confirmText}>
      <span>{confirmText}</span>
      <button
        type="button"
        className="btn danger small"
        disabled={busy}
        aria-label={`Ya, ${label.toLowerCase()}`}
        onClick={() => {
          setBusy(true);
          setError("");
          onDelete().catch((e) => {
            setError(e instanceof Error ? e.message : "Belum bisa dihapus. Coba lagi.");
            setBusy(false);
          });
        }}
      >
        {busy ? "Menghapus…" : "Ya, hapus"}
      </button>
      <button
        type="button"
        className="btn ghost small"
        disabled={busy}
        onClick={() => setConfirm(false)}
      >
        Batal
      </button>
      {error && <span className="inline-edit-error" role="alert">{error}</span>}
    </span>
  );
}

/** Label tombol hapus footer mengikuti objeknya (Hapus pesanan,
    Hapus lisensi, dan seterusnya), bukan "Hapus" generik. */
const deleteButtonLabel = (config: CrudConfig): string => {
  const byEntity: Partial<Record<CrudEntity, string>> = {
    product: "Hapus produk dari katalog",
    hardware: "Hapus hardware dari katalog",
    service: "Hapus jasa layanan",
    license: "Hapus lisensi",
    promo: "Hapus kode",
    code: "Hapus kode",
    outreach: "Hapus kontak outreach",
    order: "Hapus pesanan",
    payout: "Hapus catatan pencairan",
    agentDraft: "Hapus draft",
    agentTask: "Hapus tugas",
    material: "Hapus materi",
    employee: "Hapus pegawai",
    jobOpening: "Hapus lowongan",
    candidate: "Hapus kandidat",
    inboxMessage: "Hapus pesan",
    contentSection: "Hapus bagian konten",
    socialPost: "Hapus posting",
  };
  return byEntity[config.entity]
    ?? (config.deleteLabel ? config.deleteLabel.replace(/\?$/, "") : "Hapus data");
};

function DetailDeleteButton({
  ctx,
  config,
  row,
  label,
  confirmText,
}: {
  ctx: Ctx;
  config: CrudConfig;
  row: Row;
  label?: string;
  confirmText?: string;
}) {
  const queryClient = useQueryClient();
  return (
    <FooterDelete
      label={label ?? deleteButtonLabel(config)}
      confirmText={confirmText ?? config.deleteLabel ?? "Hapus data ini?"}
      onDelete={async () => {
        const message = config.remoteDelete
          ? await config.remoteDelete(row)
          : await (async () => {
              const externalId = config.externalId
                ? config.externalId(crudInitialValues(config, row), row)
                : s(row[config.idField]);
              await api.deleteCrudRecord({
                entity: config.entity,
                externalId,
                origin: crudOrigin(row),
              });
              return "";
            })();
        await refreshControlData(queryClient);
        pushToast("success", message || `${config.title} sudah dihapus.`);
        ctx.close();
      }}
    />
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
  footerForTab,
  onActiveChange,
}: {
  tabs: {
    id: string; label: string; count?: number; content: ReactNode;
    /** Aksi tambah tab aktif: ikon 1:1 di ujung kanan tabbar
        (mis. Tambah lisensi di tab Lisensi modal produk). */
    action?: { label: string; onClick: () => void };
  }[];
  ariaLabel: string;
  className?: string;
  /** Tombol footer yang menyesuaikan tab aktif (mis. Hapus hanya di
      tab Ringkasan; tab daftar item menghapus dari detail itemnya).
      Dirender ke footer modal lewat portal, bukan di konten tab. */
  footerForTab?: (tabId: string) => ReactNode;
  onActiveChange?: (tabId: string) => void;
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
              onActiveChange?.(t.id);
              e.currentTarget.closest(".sheet-body")?.scrollTo({ top: 0 });
            }}
          >
            {t.label}
            {t.count !== undefined && <span className="cd-tab-count">{t.count}</span>}
          </button>
        ))}
        {current?.action && (
          <span className="cd-tabbar-action">
            <AddIconButton
              label={current.action.label}
              size={38}
              onClick={current.action.onClick}
            />
          </span>
        )}
      </div>
      <div role="tabpanel" className={className ? "cd-tabpanel" : undefined}>
        {current?.content}
      </div>
      {footerForTab && current && (
        <SheetFooter>{footerForTab(current.id)}</SheetFooter>
      )}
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

/* Sampel tema neon lembut dari preview: empat pilihan neon yang
   tidak mencolok plus gelap dan
   terang lama. Pilihan tersimpan di perangkat dan dipulihkan sebelum
   halaman digambar lewat skrip awal di index.html. */
type ThemeId =
  | "neon-cyan" | "neon-oranye" | "neon-ungu" | "neon-hijau"
  | "dark" | "light";
const THEME_OPTIONS: Array<{
  id: ThemeId; label: string; accent: string; accent2: string;
}> = [
  { id: "neon-cyan", label: "Neon Lembut Cyan–Magenta", accent: "#c65b9c", accent2: "#4fa8b8" },
  { id: "neon-oranye", label: "Neon Lembut Oranye Kasol", accent: "#d97a36", accent2: "#c9a24d" },
  { id: "neon-ungu", label: "Neon Lembut Ungu–Biru", accent: "#8b6fc7", accent2: "#5b93b8" },
  { id: "neon-hijau", label: "Neon Lembut Hijau–Cyan", accent: "#3f9e76", accent2: "#4fa8b8" },
  { id: "dark", label: "Gelap", accent: "#ff7a29", accent2: "#ffa25e" },
  { id: "light", label: "Terang", accent: "#f25c05", accent2: "#ff8a3d" },
];
const isThemeId = (value: string | null): value is ThemeId =>
  THEME_OPTIONS.some((option) => option.id === value);

function ThemePicker({
  theme, onTheme, className = "",
}: {
  theme: ThemeId;
  onTheme: (theme: ThemeId) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const active = THEME_OPTIONS.find((option) => option.id === theme);
  return (
    <div ref={rootRef} className={`theme-picker ${className}`.trim()}>
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn"
        aria-label={`Pilih tema, sekarang ${active?.label ?? "Neon Lembut Cyan–Magenta"}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="palette" size={19} />
      </button>
      {open && (
        <div className="theme-menu" role="menu" aria-label="Pilihan tema">
          <div className="theme-menu-title">Tema tampilan</div>
          {THEME_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              aria-checked={theme === option.id}
              className={`theme-option${theme === option.id ? " on" : ""}`}
              onClick={() => {
                onTheme(option.id);
                setOpen(false);
                buttonRef.current?.focus();
              }}
            >
              <span
                className="theme-swatch"
                style={{ background: `linear-gradient(135deg, ${option.accent} 0 52%, ${option.accent2} 52% 100%)` }}
                aria-hidden="true"
              />
              <span>{option.label}</span>
              {theme === option.id && <Icon name="check" size={17} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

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
  theme: ThemeId;
  onTheme: (theme: ThemeId) => void;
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
        <ThemePicker theme={theme} onTheme={onTheme} />
        <button className="icon-btn" aria-label="Perlu tindakan" onClick={onBell}>
          <Icon name="bell" size={19} />
          {pending > 0 && <span className="dot" />}
        </button>
      </div>
    </header>
  );
}

function LoginGate({
  onDone, theme, onTheme,
}: {
  onDone: () => void;
  theme: ThemeId;
  onTheme: (theme: ThemeId) => void;
}) {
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
    <div className="loading login-loading" style={{ minHeight: "100dvh" }}>
      <ThemePicker theme={theme} onTheme={onTheme} className="login-theme-picker" />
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
  /* Bawaan sampel Neon Lembut Cyan–Magenta; pilihan pemilik yang tersimpan
     tetap dihormati pada kunjungan berikutnya. */
  const [theme, setTheme] = useState<ThemeId>(() => {
    try {
      const saved = window.localStorage.getItem("kasol-control-theme");
      return isThemeId(saved) ? saved : "neon-cyan";
    } catch {
      return "neon-cyan";
    }
  });
  const [query, setQuery] = useState("");
  const [mobileSearch, setMobileSearch] = useState(false);
  const [showLainnya, setShowLainnya] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("kasol-control-theme", theme);
    } catch {
      /* Penyimpanan browser tidak tersedia: tema sesi ini saja. */
    }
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

  /* Bootstrap per menu: scope = menu aktif (atau pencarian global).
     QueryFn hanya menarik unit menu itu yang belum termuat/kotor;
     cache unit di api.ts dipakai bersama antar menu, jadi staleTime
     0 + refetchOnMount hanya menggabungkan ulang cache, bukan
     menarik ulang tabel yang sudah ada. */
  const scope = query.trim() ? "search" : view;
  const boot = useQuery({
    queryKey: ["control-bootstrap", scope],
    queryFn: () => api.controlBootstrap(scope),
    staleTime: 0,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: true,
    placeholderData: keepPreviousData,
  });
  const data = boot.data;
  /* refresh() sesudah simpan: hanya unit yang berubah. refresh("all")
     khusus tombol Muat ulang manual. */
  const refresh = (units?: string[] | "all") => {
    if (units === "all") markAllControlDirty();
    return refreshControlData(queryClient, Array.isArray(units) ? units : undefined);
  };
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
    const newRequests = rows(data, "product_requests")
      .filter((r) => s(r.status) === "baru").length;
    const unreadNotifications = rows(data, "admin_notifications")
      .filter((r) => r.is_read !== true).length;
    return { drafts, pendingOrders, newRequests, unreadNotifications };
  }, [data]);

  const badge = (id: View): number =>
    id === "klien" ? counts.pendingOrders
      : id === "agent" ? counts.drafts
        : id === "katalog" ? counts.newRequests
          : id === "notifikasi" ? counts.unreadNotifications + counts.newRequests : 0;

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
  if (!data) {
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
    return <LoginGate onDone={refresh} theme={theme} onTheme={setTheme} />;
  }

  /* Menu hanya dirender sesudah unit datanya termuat, supaya tidak
     tampil kosong/stale selagi menu itu pertama kali dibuka. */
  const unitLoaded = (unit: string): boolean =>
    data.loadedUnits.includes(unit) ||
    (unit.endsWith("@ringkas") && data.loadedUnits.includes(unit.slice(0, -8)));
  const scopeLoaded = controlMenuUnits(scope).every(unitLoaded);
  const menu = MENUS.find((m) => m.id === view) ?? MENUS[0]!;
  const totalRows = data.tables.reduce((sum, t) => sum + t.count, 0);
  const failedTables = data.tables.filter((t) => t.loaded && !t.ok);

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
                            <td>{!t.loaded ? <span className="chip grey">Belum dimuat</span> : t.ok ? <span className="chip green">Terbaru</span> : <span className="chip red">Belum termuat</span>}</td>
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
            <button className="btn" onClick={() => { void refresh("all"); closeSheet(); }}>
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
          onTheme={setTheme}
          pending={counts.unreadNotifications + counts.newRequests}
          onBell={() => go("notifikasi")}
          onMobileSearch={() => setMobileSearch((v) => !v)}
        />

        {mobileSearch && (
          <CustomSearchBox ariaLabel="Cari" placeholder="Cari klien, produk, mitra, outreach…"
            style={{ display: "flex", minWidth: 0, marginBottom: 14 }}
            value={query} onChange={setQuery} autoFocus />
        )}

        {!scopeLoaded ? (
          boot.isError && !boot.isFetching ? (
            <div className="loading" style={{ minHeight: 320 }}>
              <div className="empty" style={{ maxWidth: 480 }}>
                <b>Menu {menu.title} belum bisa dimuat</b>
                <p>{boot.error instanceof Error ? boot.error.message : "Periksa koneksi internet lalu coba lagi."}</p>
                <p style={{ marginTop: 14 }}>
                  <button className="btn" onClick={() => void refresh("all")}>Coba muat ulang</button>
                </p>
              </div>
            </div>
          ) : (
            <div className="loading" style={{ minHeight: 320 }}>
              <div>
                <div className="spinner" />
                <b style={{ color: "var(--ink)" }}>Memuat {query.trim() ? "pencarian" : menu.title}…</b>
                <p>Menyiapkan data menu ini saja.</p>
              </div>
            </div>
          )
        ) : query.trim() ? (
          <SearchResults ctx={ctx} query={query.trim()} />
        ) : (
          <>
            {boot.isError && (
              <div className="strip" role="alert">
                <div className="strip-ico"><Icon name="info" /></div>
                <div>
                  <b>Data terakhir gagal dimuat ulang.</b>{" "}
                  Layar tetap menampilkan data sebelumnya, tidak direset.{" "}
                  <button className="btn ghost" style={{ height: 34 }} onClick={() => void refresh("all")}>Muat ulang</button>
                </div>
              </div>
            )}
            {failedTables.length > 0 && (
              <div className="strip" role="alert">
                <div className="strip-ico"><Icon name="info" /></div>
                <div>
                  <b>Sebagian data belum termuat.</b>{" "}
                  Sebagian layar mungkin belum menampilkan informasi terbaru. Muat ulang untuk mencoba lagi.{" "}
                  <button className="btn ghost" style={{ height: 34 }} onClick={() => void refresh("all")}>Muat ulang</button>
                </div>
              </div>
            )}
            {view === "analitik" && <Analitik ctx={ctx} />}
            {view === "katalog" && <Katalog ctx={ctx} />}
            {view === "klien" && <Klien ctx={ctx} />}
            {view === "laporan" && <Laporan ctx={ctx} />}
            {view === "pembagian" && <Pembagian ctx={ctx} />}
            {view === "notifikasi" && <Notifikasi ctx={ctx} />}
            {view === "agent" && <AgentAI ctx={ctx} />}
            {view === "pegawai" && <Pegawai ctx={ctx} />}
            {view === "kontak" && <Kontak ctx={ctx} />}
            {view === "konten" && <Konten ctx={ctx} />}
            {view === "seo" && <Seo ctx={ctx} />}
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
            ? <UserAvatar
                text={view.avatarText}
                url={view.avatarUrl}
                className={`sheet-avatar${view.avatarTone ? ` ${view.avatarTone}` : ""}`}
              />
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
  refresh: (units?: string[] | "all") => Promise<void>;
  badge: (id: View) => number;
  crud: (config: CrudConfig, row?: Row | null) => void;
  close: () => void;
};

const opts = (...values: [string, string][]): { value: string; label: string }[] =>
  values.map(([value, label]) => ({ value, label }));

const isIdeProduct = (p?: Row | null): boolean =>
  s(p?.app_type).toLowerCase() === "idebisnis" ||
  s(p?.name).toLowerCase().includes("ide bisnis");

/* Status jual katalog ikut Supabase apa adanya (koreksi pemilik
   14 Des 2026): produk dijual/tayang hanya bila ketiga statusnya
   valid sekaligus — products.status Tayang (live), visible=true
   (Tampil di katalog), dan active=true (Produk aktif). Harga
   TIDAK menentukan status jual: price_label kosong/0 hanya berarti
   harga katalog belum ditetapkan, bukan otomatis pengembangan/
   belum dijual dan bukan gratis. Label harga non-kosong tampil apa
   adanya (termasuk "Gratis" bila memang ditulis begitu di
   Supabase). Ide Bisnis harganya per blueprint, dan aturan paket
   blueprint free:true membuka materi tidak berubah. */
const isEmptyPriceLabel = (v: unknown): boolean => {
  if (v === null || v === undefined) return true;
  if (typeof v === "number") return v === 0;
  const raw = s(v).trim();
  if (!raw) return true;
  const normalized = raw.toLowerCase().replace(/^rp\.?\s*/, "").replace(/[\s.,-]/g, "");
  return /^0+$/.test(normalized);
};
const productStatusTayang = (p?: Row | null): boolean =>
  ["live", "tayang", "published"].includes(s(p?.status).trim().toLowerCase());
/* Satu-satunya penentu dijual/tayang: ketiga status Supabase valid.
   Jangan menambah syarat harga, URL, nama, atau pengecualian produk. */
const productDijual = (p?: Row | null): boolean =>
  Boolean(p) && productStatusTayang(p) && p?.visible === true && p?.active === true;
/* Harga kosong: tampil status/label harga dari Control
   (products.price_status_label) apa adanya, mis. Ide Bisnis
   "Harga per blueprint" dari Supabase — bukan hardcode kode.
   Keduanya kosong = harga belum ditetapkan. */
const productPriceDisplay = (p: Row): string =>
  isEmptyPriceLabel(p.price_label)
    ? (s(p.price_status_label).trim() || "Harga belum ditetapkan")
    : s(p.price_label).trim();
/* Status tampil adalah status Supabase apa adanya; harga kosong
   tidak boleh menimpanya menjadi development. */
const productDisplayStatus = (p: Row): string => s(p.status);
/* Template kartu produk dari Supabase (products.card_template):
   standar adalah default database, etalase untuk kartu etalase.
   Nilai tak dikenal tetap ditampilkan apa adanya agar tidak
   tertutup label karangan; pilihan simpan hanya dua nilai ini. */
const PRODUCT_CARD_TEMPLATE_OPTIONS = opts(
  ["standar", "Standar"],
  ["etalase", "Etalase"],
);
const productCardTemplate = (p?: Row | null): string =>
  s(p?.card_template).trim().toLowerCase() || "standar";
const productCardTemplateLabel = (p?: Row | null): string => {
  const value = productCardTemplate(p);
  return PRODUCT_CARD_TEMPLATE_OPTIONS.find((o) => o.value === value)?.label ?? value;
};
/* Jenis produk dari Supabase (products.jenis_produk): katalog
   mitra mengelompokkan aplikasi, hardware, dan layanan/jasa dari
   tabel products yang sama. Nilai tak dikenal tampil apa adanya;
   pilihan simpan hanya tiga nilai ini. */
const PRODUCT_JENIS_OPTIONS = opts(
  ["aplikasi", "Aplikasi"],
  ["hardware", "Hardware"],
  ["layanan", "Layanan"],
);
const productJenis = (p?: Row | null): string =>
  s(p?.jenis_produk).trim().toLowerCase() || "aplikasi";
const productJenisLabel = (p?: Row | null): string => {
  const value = productJenis(p);
  return PRODUCT_JENIS_OPTIONS.find((o) => o.value === value)?.label ?? value;
};
const productJenisTone = (p?: Row | null): string =>
  productJenis(p) === "hardware" ? "amber" : productJenis(p) === "layanan" ? "green" : "blue";
const hardwarePriceDisplay = (h: Row): string =>
  n(h.price) > 0 ? rp(h.price) : "Harga belum ditetapkan";
/* Kategori hardware site_content.hardware: nilai persis yang
   dipakai filter halaman Mesin Kasir Company. */
const HARDWARE_CATEGORY_OPTIONS = opts(
  ["ANDROID", "POS Android"],
  ["PC", "Desktop PC"],
  ["PERIPHERALS", "Aksesoris"],
);
const hardwareCategoryLabel = (value: unknown): string =>
  HARDWARE_CATEGORY_OPTIONS.find((o) => o.value === s(value).trim().toUpperCase())?.label
  ?? s(value).trim();

const productConfig = (product?: Row | null): CrudConfig => {
  const ide = isIdeProduct(product);
  const jenis = productJenis(product);
  return {
  entity: "product",
  title: ide ? "Ide Bisnis" : jenis === "hardware" ? "Produk Hardware" : jenis === "layanan" ? "Produk Layanan" : "Produk Aplikasi",
  icon: "katalog", tone: "orange", idField: "id", dense: true,
  sections: ide
    ? [
        { title: "Identitas Ide Bisnis", keys: ["name", "app_type", "image_url", "icon", "color", "kode_produk", "tagline", "description", "features"] },
        { title: "Harga, status & tampilan", keys: ["price_label", "price_status_label", "status", "jenis_produk", "card_template", "order_index", "visible", "active"] },
        { title: "Video tutorial & tautan", keys: ["tutorials", "store_url", "vercel_url"] },
      ]
    : [
        { title: "Identitas produk", keys: ["name", "app_type", ...(jenis === "aplikasi" ? ["logo_url"] : []), "image_url", "icon", "color", "kode_produk", "tagline", "description", "features"] },
        { title: "Harga, status & tampilan", keys: ["price_label", "price_before_label", "price_status_label", "status", "jenis_produk", "card_template", "order_index", "visible", "active"] },
        { title: "Kapasitas", keys: ["tx_quota", "max_users"] },
        { title: "Video tutorial & tautan", keys: ["tutorials", "store_url", "vercel_url"] },
      ],
  defaults: { status: "development", visible: true, active: true, order_index: 99, card_template: "standar", jenis_produk: "aplikasi" },
  fields: [
    { key: "name", label: ide ? "Nama di katalog" : "Nama produk", required: true, span: 3, placeholder: ide ? "mis. Ide Bisnis" : "mis. Kasir Kaki Lima" },
    { key: "app_type", label: ide ? "Kode sistem" : jenis === "aplikasi" ? "Kode aplikasi" : "Kode katalog", required: true, span: 3, placeholder: jenis === "hardware" ? "mis. hardware-printer-thermal" : jenis === "layanan" ? "mis. layanan-web" : "mis. kaki5" },
    {
      key: "image_url", label: "Gambar produk", span: 6,
      hint: "URL gambar thumbnail katalog. Kosong = placeholder ikon/warna.",
      render: ({ values, setValue, disabled }) => (
        <ProductImageFieldControl
          value={s(values.image_url)}
          product={values as Row}
          disabled={disabled}
          onCommit={(next) => setValue("image_url", next)}
        />
      ),
    },
    ...(!ide && jenis === "aplikasi" ? [{
      key: "logo_url", label: "Logo", span: 6,
      hint: "URL logo aplikasi, pratinjau 1:1. Satu sumber di products.logo_url.",
      render: ({ values, setValue, disabled }: { values: Row; setValue: (k: string, v: unknown) => void; disabled?: boolean }) => (
        <ProductImageFieldControl
          value={s(values.logo_url)}
          product={values as Row}
          disabled={disabled}
          label="Logo"
          placeholder="https://…/logo-aplikasi.webp"
          emptyHint="Belum ada logo — tempel URL logo aplikasi."
          square
          onCommit={(next) => setValue("logo_url", next)}
        />
      ),
    } as CrudField] : []),
    { key: "icon", label: "Ikon placeholder", span: 2, placeholder: "mis. 🍜" },
    {
      key: "color", label: "Warna placeholder", span: 2,
      render: ({ values, setValue, disabled }) => (
        <ProductColorFieldControl
          value={s(values.color)}
          disabled={disabled}
          onCommit={(next) => setValue("color", next)}
        />
      ),
    },
    { key: "tagline", label: "Tagline", span: 6, placeholder: "Satu kalimat jualan singkat" },
    { key: "description", label: ide ? "Deskripsi katalog" : "Deskripsi", type: "textarea", rows: 3, placeholder: "Untuk siapa dan masalah apa yang diselesaikan" },
    {
      key: "features", label: "Fitur katalog", type: "textarea", format: "lines", rows: 5,
      hint: "Satu fitur per baris. Tampil di katalog mitra dan halaman produk Company.",
      placeholder: "Kasir jualan dine-in, take-away & ojol\nLaporan omzet & untung bersih",
    },
    { key: "price_label", label: "Harga tampil", span: 2, placeholder: "Kosong = ikut status harga", hint: "Harga kosong tidak mengubah status jual. Dijual ditentukan Status produk Tayang + Tampil di katalog + Produk aktif." } as CrudField,
    { key: "price_status_label", label: "Status harga", span: 2, placeholder: "mis. Harga per blueprint", hint: "Tampil saat harga kosong. Kosong = tanpa label." } as CrudField,
    ...(ide ? [] : [
      { key: "price_before_label", label: "Harga coret", span: 2, placeholder: "mis. Rp799.000" } as CrudField,
      { key: "tx_quota", label: "Kuota transaksi", type: "number", span: 2 } as CrudField,
      { key: "max_users", label: "Maks. pengguna", type: "number", span: 2 } as CrudField,
    ]),
    { key: "status", label: "Status produk", type: "select", span: ide ? 3 : 2, options: opts(["live", "Tayang"], ["ready", "Siap"], ["development", "Pengembangan"], ["draft", "Draf"]) },
    {
      key: "jenis_produk", label: "Jenis produk", type: "select", span: ide ? 3 : 2,
      options: PRODUCT_JENIS_OPTIONS,
      hint: "Pengelompokan katalog mitra: Aplikasi, Hardware, atau Layanan.",
    },
    {
      key: "card_template", label: "Template kartu", type: "select", span: ide ? 3 : 2,
      options: PRODUCT_CARD_TEMPLATE_OPTIONS,
      hint: "Standar untuk kartu katalog biasa, Etalase untuk kartu etalase.",
    },
    { key: "kode_produk", label: "Kode produk", span: 2, placeholder: "mis. KKS" },
    { key: "order_index", label: "Urutan tampil", type: "number", span: ide ? 3 : 2 },
    {
      key: "tutorials", label: "Video tutorial YouTube", type: "textarea", format: "tutorials",
      hint: "Satu video per baris: Judul | URL YouTube | Durasi | Deskripsi (URL saja juga boleh).",
      placeholder: "Cara mulai | https://youtube.com/watch?v=… | 3:12",
      rows: 3,
    },
    {
      key: "store_url", span: 3, label: "URL live proyek",
      hint: "Domain publik resmi. Kosong = belum live.",
      placeholder: "https://contoh.kasirsolo.com",
    },
    {
      key: "vercel_url", label: "URL beta proyek", span: 3,
      hint: "Versi uji coba, bukan alamat publik.",
      placeholder: "https://contohbeta.vercel.app",
    },
    { key: "visible", label: "Tampil di katalog", type: "checkbox", span: ide ? 3 : 2 },
    { key: "active", label: "Produk aktif", type: "checkbox", span: ide ? 3 : 2 },
  ],
  deleteLabel: ide ? "Hapus Ide Bisnis dari katalog?" : "Hapus produk ini dari katalog?",
  };
};

const hardwareConfig = (): CrudConfig => ({
  entity: "hardware", title: "Hardware", icon: "box", tone: "amber", idField: "id",
  sections: [
    { title: "Identitas hardware", keys: ["name", "category", "tag", "desc", "review"] },
    { title: "Foto & galeri", keys: ["image", "gallery"] },
    { title: "Harga & ukuran", keys: ["price", "weight", "dimensions"] },
    { title: "Spesifikasi & isi paket", keys: ["specs", "inBox"] },
  ],
  defaults: { category: "PERIPHERALS" },
  fields: [
    { key: "name", label: "Nama hardware", required: true },
    {
      key: "category", label: "Kategori", type: "select", required: true,
      options: HARDWARE_CATEGORY_OPTIONS,
      hint: "Filter halaman Mesin Kasir Company mengikuti kategori ini.",
    },
    { key: "desc", label: "Deskripsi", type: "textarea", rows: 4 },
    {
      key: "review", label: "Ulasan / cerita produk", type: "textarea", rows: 5,
      hint: "Tampil di detail hardware Company, di bawah harga.",
      placeholder: "Kenapa hardware ini layak dipilih, untuk usaha apa",
    },
    {
      key: "image", label: "Foto utama (tautan)", placeholder: "https://res.cloudinary.com/…",
      hint: "Alamat foto utama. Unggah foto dari modal detail hardware sesudah tersimpan.",
    },
    {
      key: "gallery", label: "Galeri foto (tautan)", type: "textarea", format: "lines", rows: 4,
      hint: "Satu tautan foto https per baris. Unggah foto dari modal detail hardware.",
      placeholder: "https://res.cloudinary.com/…",
    },
    { key: "price", label: "Harga (Rp)", type: "number", placeholder: "Kosong = harga belum ditetapkan", hint: "Kosong/0 = harga belum ditetapkan, bukan gratis." },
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
    { title: "Outlet & perangkat terpantau", keys: ["outlet_ref", "expires_at"] },
  ],
  defaults: { app_type: s(product?.app_type), product_id: s(product?.id), status: "active", plan: "standar" },
  fields: [
    { key: "app_type", label: "Kode aplikasi", required: true },
    { key: "plan", label: "Paket lisensi", required: true },
    { key: "outlet_ref", label: "Outlet / referensi" },
    { key: "status", label: "Status lisensi", type: "select", options: opts(["active", "Aktif"], ["pending", "Menunggu"], ["revoked", "Dicabut"], ["expired", "Kedaluwarsa"]) },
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
    { key: "isi", label: "Isi materi", type: "textarea", rows: 6, wide: true },
  ],
  deleteLabel: "Hapus materi ini dari bank materi?",
});

const socialPostConfig = (): CrudConfig => ({
  entity: "socialPost", title: "Posting Grow Up", icon: "growup", tone: "green", idField: "id",
  defaults: { status: "draft", platform: "facebook" },
  fields: [
    { key: "platform", label: "Platform", type: "select", options: opts(["facebook","Facebook"],["instagram","Instagram"],["threads","Threads"],["tiktok","TikTok"],["x","X"],["youtube","YouTube Shorts"]) },
    { key: "caption", label: "Caption", type: "textarea", rows: 6, required: true },
    { key: "status", label: "Status", type: "select", options: opts(["draft","Draf"],["scheduled","Terjadwal"],["posted","Terbit"],["failed","Gagal"]) },
  ],
  deleteLabel: "Hapus posting ini dari antrian Grow Up?",
});

/* Grow Up bertab (porting preview 14 Des 2026): Antrian posting,
   Bank materi, dan Pencari kerja sampingan (166 entri riset sosmed,
   termasuk 5 baru riset ketiga belas; saran balasan promosi mitra siap
   salin per entri + penanda sudah dibalas Supabase; klik langsung ke
   postingannya) + kartu Kata kunci riset yang membaca tabel
   Supabase grow_up_research_keywords apa adanya, berkelompok per
   kategori, dengan tombol muat ulang. */
const GROW_UP_KEYWORD_CATEGORY_LABELS: Record<string, string> = {
  riset_pertama: "Riset pertama",
  riset_kedua_persis: "Riset kedua — kata kunci persis",
  riset_kedua_variasi: "Riset kedua — variasi tambahan",
  riset_ketiga: "Riset ketiga",
  riset_keempat: "Riset keempat",
  riset_kelima: "Riset kelima",
  riset_keenam: "Riset keenam",
  riset_ketujuh: "Riset ketujuh",
  riset_kesebelas: "Riset kesebelas",
  riset_kedua_belas: "Riset kedua belas",
  riset_ketiga_belas: "Riset ketiga belas",
  pola_pencarian_web: "Pola pencarian web",
  promosi_mitra: "Promosi mitra",
};
const GROW_UP_KEYWORD_CATEGORY_ORDER = Object.keys(
  GROW_UP_KEYWORD_CATEGORY_LABELS,
);
const growUpKeywordCategoryLabel = (kategori: string): string =>
  GROW_UP_KEYWORD_CATEGORY_LABELS[kategori] ??
  (kategori ? kategori.replace(/_/g, " ") : "Tanpa kategori");

/* Saran balasan per entri: unik dan relevan dengan isi postingan
   (keputusan pemilik 2026-12-14). Sapaan memakai nama tampil,
   konteks spesifik kebutuhan/jam/kondisi entri disebut di baris
   pertama, gaya mengikuti kanal, lalu diarahkan ke promosi program
   mitra Kasir Solo. Tetap singkat 3 baris, link katalog mitra,
   tepat 3 hashtag. Fee mengikuti skema mitra yang berlaku
   (8–15% per item terverifikasi). */
function growUpDisplayName(nama: string): string {
  const clean = nama
    .replace(/\(nama tidak tampil\)/gi, "")
    .replace(/@[\w.]+/g, "")
    .replace(/[_▽!]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return nama.trim().startsWith("@") ? nama.trim() : "";
  return clean
    .split(" ")
    .map((word) => word.length <= 3 && word === word.toUpperCase()
      ? word
      : word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function growUpNeedContext(kebutuhan: string): string {
  let context = kebutuhan
    .replace(/,?\s*(minta|ajak)\s+(DM|japri)(\/komen)?/gi, "")
    .replace(/,?\s*#OpenToWork/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!]+$/, "");
  const replacements: [RegExp, string][] = [
    [/^Cari\b/, "lagi cari"],
    [/^Nyari\b/, "lagi nyari"],
    [/^Minta info\b/, "lagi cari info"],
    [/^Minta bantuan info\b/, "lagi cari info"],
    [/^Butuh\b/, "lagi butuh"],
    [/^Open\b/, "lagi open"],
    [/^Menawarkan\b/, "lagi menawarkan"],
    [/^Tawarkan\b/, "lagi menawarkan"],
    [/^Buka slot\b/, "lagi buka slot"],
    [/^Mau kerja\b/, "lagi mau kerja"],
    [/^Aktif mencari\b/, "lagi aktif mencari"],
    [/^Berbasis\b/, "berbasis"],
    [/^Domisili\b/, "berdomisili"],
    [/^Solo\//, "di Solo/"],
    [/^Di\b/, "di"],
    [/^Adezia\b/, "Adezia"],
  ];
  for (const [pattern, replacement] of replacements) {
    if (pattern.test(context)) return context.replace(pattern, replacement);
  }
  return context.charAt(0).toLowerCase() + context.slice(1);
}

function growUpReplySuggestion(r: (typeof GROW_UP_JOB_SEEKERS)[number]): string {
  const text = r.kebutuhan.toLowerCase();
  const name = growUpDisplayName(r.nama);
  const context = growUpNeedContext(r.kebutuhan);
  let segmen = "umum";
  if (/mahasiswa|pelajar|siswa|kuliah|semester/.test(text)) segmen = "mahasiswa";
  else if (/freelance|content|konten|design|desain|foto|video|editor|mua|jasa|sosmed|social media|virtual assistant/.test(text)) segmen = "freelance";
  else if (/dari rumah|wfh|ibu rumah|irt|di rumah|remote/.test(text)) segmen = "rumah";
  else if (/weekend|akhir pekan|sabtu|minggu/.test(text)) segmen = "weekend";
  else if (/sore|malam|maghrib|part[- ]?time|paruh/.test(text)) segmen = "parttime";
  else if (/harian|serabutan|kasar|kenek|laden|bantu/.test(text)) segmen = "harian";

  const penghubung = /^(lagi|siap|sedang|berbasis|berdomisili|di)\b/.test(context)
    ? "yang"
    : "soal";
  const sapaan = r.platform === "LinkedIn"
    ? `Halo ${name || "Kak"}, izin berbagi peluang terkait postingan Anda ${penghubung} ${context}.`
    : r.platform.startsWith("Facebook")
      ? `Izin berbagi info ya Kak${name ? ` ${name}` : ""} 🙏 Lihat postingan ${penghubung} ${context}.`
      : `Halo Kak${name ? ` ${name}` : ""}, lihat postinganmu ${penghubung} ${context}.`;
  const jembatan: Record<string, string> = {
    mahasiswa: "Sambil menunggu yang pas dengan jadwal kuliah/sekolah",
    freelance: "Di sela proyek freelance",
    rumah: "Karena bisa dijalankan dari rumah",
    weekend: "Buat tambahan di luar jadwal weekend",
    parttime: "Jamnya fleksibel, jadi bisa jalan di sela jadwalmu",
    harian: "Sambil menunggu kerjaan harian berikutnya",
    umum: "Sambil menunggu yang paling cocok",
  };
  const tag: Record<string, string> = {
    mahasiswa: "#kerjasampingan #mahasiswa #cuan",
    freelance: "#freelance #kerjasampingan #cuan",
    rumah: "#kerjadarirumah #kerjasampingan #cuan",
    weekend: "#parttime #kerjasampingan #cuan",
    parttime: "#parttime #kerjasampingan #cuan",
    harian: "#kerjaharian #kerjasampingan #cuan",
    umum: "#kerjasampingan #cuan #affiliate",
  };
  return [
    sapaan,
    `${jembatan[segmen]}, coba mitra Kasir Solo dari HP: daftar gratis, bagikan kode referral, fee 8–15%, pembeli diskon 5%, tanpa modal/stok.`,
    `👉 https://mitra.kasirsolo.com/katalog ${tag[segmen]}`,
  ].join("\n");
}

function GrowUp({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"antrian" | "materi" | "pencari">("antrian");
  const [platform, setPlatform] = useState("semua");
  const [q, setQ] = useState("");
  const [reloadingKeywords, setReloadingKeywords] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState("");
  const [statusFilter, setStatusFilter] = useState("belum");
  const [copiedSuggestion, setCopiedSuggestion] = useState("");
  const [statusOverrides, setStatusOverrides] = useState<Record<string, string>>({});
  const [marking, setMarking] = useState("");
  const posts = rows(ctx.data, "social_posts");
  const materials = rows(ctx.data, "content_materials");
  const keywords = rows(ctx.data, "grow_up_research_keywords")
    .filter((r) => r.aktif !== false);
  const keywordGroups = [...new Set(keywords.map((r) => s(r.kategori)))]
    .map((kategori) => ({
      kategori,
      frasa: keywords
        .filter((r) => s(r.kategori) === kategori)
        .map((r) => s(r.frasa))
        .filter(Boolean),
    }))
    .filter((g) => g.frasa.length > 0)
    .sort((a, b) => {
      const ai = GROW_UP_KEYWORD_CATEGORY_ORDER.indexOf(a.kategori);
      const bi = GROW_UP_KEYWORD_CATEGORY_ORDER.indexOf(b.kategori);
      return (ai === -1 ? Number.MAX_SAFE_INTEGER : ai) -
        (bi === -1 ? Number.MAX_SAFE_INTEGER : bi);
    });
  const seekerStatus = new Map<string, string>();
  for (const r of rows(ctx.data, "grow_up_job_seeker_status")) {
    if (s(r.link)) seekerStatus.set(s(r.link), s(r.status) || "belum");
  }
  for (const [link, status] of Object.entries(statusOverrides)) seekerStatus.set(link, status);
  const isReplied = (link: string) => seekerStatus.get(link) === "sudah_dibalas";
  const repliedCount = GROW_UP_JOB_SEEKERS.filter((r) => isReplied(r.link)).length;
  const inStatusFilter = (r: (typeof GROW_UP_JOB_SEEKERS)[number]) =>
    statusFilter === "semua" ||
    (statusFilter === "sudah" ? isReplied(r.link) : !isReplied(r.link));
  const platformCount = (match: (r: (typeof GROW_UP_JOB_SEEKERS)[number]) => boolean) =>
    GROW_UP_JOB_SEEKERS.filter((r) => match(r) && inStatusFilter(r)).length;
  const seekers = GROW_UP_JOB_SEEKERS.filter((r) => {
    if (platform === "threads" && r.platform !== "Threads") return false;
    if (platform === "facebook" && !r.platform.startsWith("Facebook")) return false;
    if (platform === "x" && r.platform !== "X") return false;
    if (platform === "linkedin" && r.platform !== "LinkedIn") return false;
    if (statusFilter === "belum" && isReplied(r.link)) return false;
    if (statusFilter === "sudah" && !isReplied(r.link)) return false;
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return [r.nama, r.platform, r.kebutuhan, r.tanggal]
      .join(" ").toLowerCase().includes(needle);
  });
  const copyTemplate = async (judul: string, isi: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(isi);
      } else {
        const area = document.createElement("textarea");
        area.value = isi;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const copied = document.execCommand("copy");
        area.remove();
        if (!copied) throw new Error("copy failed");
      }
      setCopiedTemplate(judul);
      pushToast("success", `Template “${judul}” tersalin.`);
      window.setTimeout(() => setCopiedTemplate((current) =>
        current === judul ? "" : current), 2500);
    } catch {
      pushToast("error", "Template belum bisa disalin. Coba lagi sebentar.");
    }
  };

  const copyText = async (isi: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(isi);
      } else {
        const area = document.createElement("textarea");
        area.value = isi;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const copied = document.execCommand("copy");
        area.remove();
        if (!copied) return false;
      }
      return true;
    } catch {
      return false;
    }
  };
  const markSeeker = async (
    link: string,
    status: "belum" | "sudah_dibalas",
    markedVia: "manual" | "otomatis_buka_link",
    silent = false,
  ) => {
    if (status === "sudah_dibalas" && isReplied(link)) return;
    setMarking(link);
    try {
      await api.setGrowUpSeekerStatus({ link, status, markedVia });
      setStatusOverrides((cur) => ({ ...cur, [link]: status }));
      if (!silent) {
        pushToast("success", status === "sudah_dibalas"
          ? "Entri ditandai sudah dibalas."
          : "Penanda dibatalkan, entri kembali belum dibalas.");
      }
    } catch {
      if (!silent) pushToast("error", "Penanda belum bisa disimpan. Coba lagi sebentar.");
    } finally {
      setMarking((cur) => (cur === link ? "" : cur));
    }
  };
  const copySuggestion = async (r: (typeof GROW_UP_JOB_SEEKERS)[number]) => {
    const ok = await copyText(growUpReplySuggestion(r));
    if (!ok) {
      pushToast("error", "Saran balasan belum bisa disalin. Coba lagi sebentar.");
      return;
    }
    setCopiedSuggestion(r.link);
    pushToast("success", "Saran balasan tersalin.");
    window.setTimeout(() => setCopiedSuggestion((cur) => (cur === r.link ? "" : cur)), 2500);
    /* Menyalin saran TIDAK menandai entri (keputusan pemilik
       2026-12-14): penanda otomatis hanya saat postingan dibuka. */
  };
  const reloadKeywords = async () => {
    setReloadingKeywords(true);
    try {
      await ctx.refresh(["grow_up_research_keywords"]);
      pushToast("success", "Kata kunci riset dimuat ulang.");
    } catch {
      pushToast("error", "Kata kunci riset belum bisa dimuat ulang. Coba lagi sebentar.");
    } finally {
      setReloadingKeywords(false);
    }
  };
  return (
    <div>
      <div className="tabs" role="tablist" aria-label="Tab Grow Up">
        <button type="button" role="tab" aria-selected={tab === "antrian"}
          className={tab === "antrian" ? "on" : ""} onClick={() => setTab("antrian")}>
          Antrian posting · {posts.length}
        </button>
        <button type="button" role="tab" aria-selected={tab === "materi"}
          className={tab === "materi" ? "on" : ""} onClick={() => setTab("materi")}>
          Bank materi · {materials.length}
        </button>
        <button type="button" role="tab" aria-selected={tab === "pencari"}
          className={tab === "pencari" ? "on" : ""} onClick={() => setTab("pencari")}>
          Pencari kerja sampingan · {GROW_UP_JOB_SEEKERS.length}
        </button>
        {tab !== "pencari" && (
          <AddIconButton
            label={tab === "antrian" ? "Tambah posting" : "Tambah materi"}
            style={{ marginLeft: "auto" }}
            onClick={() => ctx.crud(tab === "antrian" ? socialPostConfig() : materialConfig())}
          />
        )}
      </div>

      {tab === "antrian" && (
      <div className="card">
        <div className="card-head"><div><h3>Antrian posting</h3><div className="card-sub">{num(posts.length)} posting di antrian Grow Up.</div></div></div>
        {posts.length === 0 ? <Empty title="Antrian kosong" text="Belum ada posting terjadwal. Tambahkan posting pertama." /> :
          <Paged items={posts} label="posting">
            {(pageItems) => pageItems.map((r) => (
            <button key={s(r.id)} className="row-item" onClick={() => openDetail(ctx, {
              title: "Posting Grow Up",
              sub: `${titleCase(s(r.platform))} · ${fmtDateTime(r.scheduled_at ?? r.created_at)}`,
              icon: "growup", tone: "green", wide: true,
              chips: <>{statusChip(s(r.status))}</>,
              fields: [],
              editConfig: socialPostConfig(),
              editRow: r,
              extraRows: [["Dibuat", fmtDateTime(r.created_at)]],
              reopen: (fresh) => openDetail(fresh, {
                title: "Posting Grow Up", icon: "growup", tone: "green", wide: true,
                fields: [], editConfig: socialPostConfig(),
                editRow: freshRow(fresh, "social_posts", r),
              }),
            })}>
              <span className="qico green"><Icon name="growup" /></span>
              <span className="row-main"><b>{s(r.caption ?? r.title ?? r.judul) || "Posting tanpa caption"}</b>
              <span>{titleCase(s(r.platform))} · {fmtDateTime(r.scheduled_at ?? r.created_at)}</span></span>
              <span className="chip">{statusLabel(s(r.status))}</span>
            </button>))}
          </Paged>}
      </div>
      )}

      {tab === "materi" && (
      <div className="card">
        <div className="card-head"><div><h3>Bank materi</h3><div className="card-sub">{num(materials.length)} materi konten tersimpan.</div></div></div>
        {materials.length === 0 ? <Empty title="Bank materi kosong" text="Belum ada materi konten." /> :
          <Paged items={materials} label="materi">
            {(pageItems) => pageItems.map((r) => (
            <button key={s(r.id)} className="row-item" onClick={() => openMaterialDetail(ctx, r)}>
              <span className="qico blue"><Icon name="konten" /></span>
              <span className="row-main"><b>{s(r.judul) || "Materi"}</b><span>{s(r.kategori)} · {s(r.platform)}</span></span>
              <span className="chip">{r.dipakai === true ? "Dipakai" : "Siap"}</span>
            </button>))}
          </Paged>}
      </div>
      )}

      {tab === "pencari" && (
      <>
      <div className="card">
        <div className="card-head"><div><h3>Pencari kerja sampingan</h3>
          <div className="card-sub">{num(GROW_UP_JOB_SEEKERS.length)} entri hasil riset 14–16 Desember 2026, fokus Solo Raya. Yang sudah dibalas keluar dari daftar aktif ke arsip. Klik entri untuk langsung membuka postingannya.</div></div></div>
        <div className="seg request-filter" role="group" aria-label="Saring platform pencari kerja">
          <button type="button" className={platform === "semua" ? "on" : ""} onClick={() => setPlatform("semua")}>
            Semua · {platformCount(() => true)}
          </button>
          <button type="button" className={platform === "threads" ? "on" : ""} onClick={() => setPlatform("threads")}>
            Threads · {platformCount((r) => r.platform === "Threads")}
          </button>
          <button type="button" className={platform === "facebook" ? "on" : ""} onClick={() => setPlatform("facebook")}>
            Facebook · {platformCount((r) => r.platform.startsWith("Facebook"))}
          </button>
          <button type="button" className={platform === "x" ? "on" : ""} onClick={() => setPlatform("x")}>
            X · {platformCount((r) => r.platform === "X")}
          </button>
          <button type="button" className={platform === "linkedin" ? "on" : ""} onClick={() => setPlatform("linkedin")}>
            LinkedIn · {platformCount((r) => r.platform === "LinkedIn")}
          </button>
        </div>
        <div className="seg request-filter" role="group" aria-label="Saring status balasan pencari kerja">
          <button type="button" className={statusFilter === "belum" ? "on" : ""} onClick={() => setStatusFilter("belum")}>
            Aktif · {GROW_UP_JOB_SEEKERS.length - repliedCount}
          </button>
          <button type="button" className={statusFilter === "sudah" ? "on" : ""} onClick={() => setStatusFilter("sudah")}>
            Arsip sudah dibalas · {repliedCount}
          </button>
          <button type="button" className={statusFilter === "semua" ? "on" : ""} onClick={() => setStatusFilter("semua")}>
            Semua · {GROW_UP_JOB_SEEKERS.length}
          </button>
        </div>
        <div style={{ marginBottom: 12 }}>
          <CustomSearchBox ariaLabel="Cari pencari kerja sampingan"
            placeholder="Cari nama, kebutuhan, atau platform…" value={q} onChange={setQ} />
        </div>
        {seekers.length === 0
          ? <Empty title="Tidak ada entri yang cocok" text="Coba platform atau kata kunci lain, atau kosongkan pencarian untuk melihat semua entri." />
          : <Paged key={`${platform}-${statusFilter}-${q}`} items={seekers} label="pencari kerja sampingan">
              {(pageItems) => pageItems.map((r) => {
                const replied = isReplied(r.link);
                return (
              <div key={r.link} className={`growup-seeker${replied ? " replied" : ""}`}>
                <a className="row-item" href={r.link} target="_blank" rel="noreferrer"
                  aria-label={`Buka postingan ${r.nama} di ${r.platform}`}
                  onClick={() => void markSeeker(r.link, "sudah_dibalas", "otomatis_buka_link", true)}>
                  <span className="qico green"><Icon name="growup" /></span>
                  <span className="row-main"><b>{r.nama}</b>
                  <span>{r.kebutuhan}</span>
                  <span>{r.platform} · {fmtDate(r.tanggal)}</span></span>
                  <span className={`chip${replied ? " green" : ""}`}>{replied ? "Sudah dibalas" : "Belum dibalas"}</span>
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </a>
                <div className="growup-suggestion">
                  <div className="growup-template-head">
                    <b>Saran balasan</b>
                    <button type="button" className="btn ghost small"
                      aria-label={`Salin saran balasan untuk ${r.nama}`}
                      onClick={() => void copySuggestion(r)}>
                      {copiedSuggestion === r.link ? "Tersalin" : "Salin saran balasan"}
                    </button>
                    <button type="button" className="btn ghost small"
                      disabled={marking === r.link}
                      aria-label={replied ? `Batalkan penanda ${r.nama}` : `Tandai ${r.nama} sudah dibalas`}
                      onClick={() => void markSeeker(r.link, replied ? "belum" : "sudah_dibalas", "manual")}>
                      {marking === r.link ? "Menyimpan…" : replied ? "Batalkan tanda" : "Tandai sudah dibalas"}
                    </button>
                  </div>
                  <p>{growUpReplySuggestion(r)}</p>
                </div>
              </div>);
              })}
            </Paged>}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head"><div><h3>Template balasan mitra</h3>
          <div className="card-sub">{num(GROW_UP_REPLY_TEMPLATES.length)} caption siap salin untuk ditempel manual di postingan terkait.</div></div></div>
        <div className="growup-template-list">
          {GROW_UP_REPLY_TEMPLATES.map((template) => (
            <div key={template.judul} className="growup-template">
              <div className="growup-template-head">
                <b>{template.judul}</b>
                <button type="button" className="btn ghost small"
                  aria-label={`Salin template ${template.judul}`}
                  onClick={() => copyTemplate(template.judul, template.isi)}>
                  {copiedTemplate === template.judul ? "Tersalin" : "Salin"}
                </button>
              </div>
              <p>{template.isi}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head"><div><h3>Kata kunci riset</h3>
          <div className="card-sub">{num(keywords.length)} frasa tersimpan untuk riset berikutnya.</div></div>
          <button type="button" className="btn ghost" style={{ height: 34 }}
            disabled={reloadingKeywords} onClick={reloadKeywords}>
            <Icon name="sinkron" size={16} /> {reloadingKeywords ? "Memuat…" : "Muat ulang"}
          </button></div>
        {keywordGroups.length === 0
          ? <Empty title="Kata kunci riset belum tampil" text="Frasa riset yang tersimpan akan tampil di sini berkelompok per kategori. Coba muat ulang." />
          : keywordGroups.map((g) => (
            <div key={g.kategori} style={{ marginTop: 12 }}>
              <div className="card-sub" style={{ fontWeight: 800 }}>
                {growUpKeywordCategoryLabel(g.kategori)} · {g.frasa.length}
              </div>
              <div className="cd-chip-row" style={{ marginTop: 6 }}>
                {g.frasa.map((frasa) => <span key={frasa} className="chip">{frasa}</span>)}
              </div>
            </div>
          ))}
      </div>
      </>
      )}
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
  defaults: { status: "draf", tipe: "penuh_waktu" },
  fields: [
    { key: "judul", label: "Judul lowongan", required: true },
    { key: "posisi", label: "Posisi", required: true },
    { key: "departemen", label: "Departemen" },
    { key: "lokasi", label: "Lokasi kerja" },
    { key: "tipe", label: "Jenis pekerjaan", type: "select", options: opts(["penuh_waktu", "Penuh waktu"], ["paruh_waktu", "Paruh waktu"], ["kontrak", "Kontrak"], ["magang", "Magang"]) },
    { key: "gaji_label", label: "Gaji (bila ditampilkan)", placeholder: "cth. Rp3–4 juta/bulan" },
    { key: "batas_tanggal", label: "Batas lamaran", type: "date" },
    { key: "status", label: "Tayang di Company", type: "select", options: opts(["dibuka", "Tayang"], ["draf", "Draf"], ["ditutup", "Ditutup"]) },
    { key: "deskripsi", label: "Deskripsi pekerjaan", type: "textarea", rows: 5, wide: true },
    { key: "syarat", label: "Syarat pelamar", type: "textarea", rows: 5, wide: true },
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
    avatarUrl?: string;
    /** Chip status + statistik kartu ringkasan di atas kartu info. */
    chips?: ReactNode;
    stats?: DetailStat[];
    /** Kartu info dua kolom; bila kosong, `fields` jadi satu kartu.
        Kartu ber-`body` menampilkan isi bebas (mis. gambar bukti).
        Baris yang bisa diubah diisi kontrol edit langsung oleh
        pemanggil (CrudInlineField), bukan teks diam. */
    cards?: { title: string; rows: DetailField[]; wide?: boolean; body?: ReactNode }[];
    fields: DetailField[];
    /** Config + baris untuk edit langsung: tanpa `cards`, kartu
        dibangun dari bagian/field config sebagai input langsung;
        dengan `cards`, config dipakai untuk tombol Hapus footer.
        Tidak ada lagi tombol Ubah/modal form perantara. */
    editConfig?: CrudConfig;
    editRow?: Row;
    /** Baris hanya-baca (tanggal, hitungan sistem) di kartu
        tersendiri sesudah kartu edit langsung. */
    extraRows?: DetailField[];
    /** Sembunyikan Hapus footer (mis. config pengaturan gabungan
        yang menghapusnya berarti menghapus seluruh pengaturan). */
    noDelete?: boolean;
    note?: string;
    /** Tombol Hapus khusus (mis. hapus satu layanan AI dari daftar
        pengaturan gabungan): tinggal di footer kiri, bukan di konten. */
    deleteAction?: ReactNode;
    actions?: ReactNode;
    reopen?: (ctx: Ctx) => void;
  },
) {
  const editCards = detail.editConfig && detail.editRow && !detail.cards
    ? (() => {
        const config = detail.editConfig;
        const row = detail.editRow;
        const byKey = new Map(config.fields.map((f) => [f.key, f]));
        const sections = config.sections && config.sections.length > 0
          ? config.sections
          : [{ title: config.title, keys: config.fields.map((f) => f.key) }];
        const used = new Set(sections.flatMap((sec) => sec.keys));
        const rest = config.fields.filter((f) => !used.has(f.key));
        const all = rest.length > 0
          ? [...sections, { title: "Lainnya", keys: rest.map((f) => f.key) }]
          : sections;
        return all.map((sec) => ({
          title: sec.title,
          wide: all.length === 1,
          rows: sec.keys
            .map((key) => byKey.get(key))
            .filter((f): f is CrudField => Boolean(f))
            .map((f) => [
              f.label,
              <CrudInlineField key={f.key} config={config} row={row} fieldKey={f.key} />,
            ] as DetailField),
        }));
      })()
    : null;
  const cards: { title: string; rows: DetailField[]; wide?: boolean; body?: ReactNode }[] =
    detail.cards && detail.cards.length > 0
    ? detail.cards
    : editCards && editCards.length > 0
      ? [
          ...editCards,
          ...(detail.extraRows && detail.extraRows.length > 0
            ? [{ title: "Riwayat & keterangan", rows: detail.extraRows, wide: true }]
            : []),
        ]
      : [{ title: "Detail", rows: detail.fields, wide: true }];
  const canDelete = Boolean(detail.editConfig && detail.editRow && !detail.noDelete);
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
      avatarUrl: detail.avatarUrl,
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
      footer: (detail.actions || detail.deleteAction || canDelete) ? (
        <>
          {detail.deleteAction ?? (canDelete && detail.editConfig && detail.editRow ? (
            <DetailDeleteButton ctx={ctx} config={detail.editConfig} row={detail.editRow} />
          ) : null)}
          {(detail.deleteAction || canDelete) && detail.actions && <span className="spacer" />}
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
    editConfig: orderConfig(),
    editRow: o,
    cards: [
      {
        title: "Pembeli",
        rows: [
          ["Nama pembeli", <CrudInlineField key="buyer_name" config={orderConfig()} row={o} fieldKey="buyer_name" />],
          ["WhatsApp pembeli", <CrudInlineField key="buyer_wa" config={orderConfig()} row={o} fieldKey="buyer_wa" />],
          ["Kode referral", <CrudInlineField key="referral_code" config={orderConfig()} row={o} fieldKey="referral_code" />],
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
          ["Blueprint", <CrudInlineField key="blueprint_slug" config={orderConfig()} row={o} fieldKey="blueprint_slug" />],
          ["Paket", <CrudInlineField key="package_key" config={orderConfig()} row={o} fieldKey="package_key" />],
          ["Nominal (Rp)", <CrudInlineField key="amount" config={orderConfig()} row={o} fieldKey="amount" />],
          ["Metode pembayaran", <CrudInlineField key="payment_method" config={orderConfig()} row={o} fieldKey="payment_method" />],
          ["Status pesanan", <CrudInlineField key="status" config={orderConfig()} row={o} fieldKey="status" />],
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
      {
        title: "Catatan",
        wide: true,
        rows: [["Catatan", <CrudInlineField key="note" config={orderConfig()} row={o} fieldKey="note" />] as DetailField],
      },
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
      ["Perangkat terpantau", `${num(deviceCount)} perangkat`, "Tanpa batas perangkat"],
      ["Berakhir pada", fmtDate(l.expires_at), s(l.expires_at) ? undefined : "Tanpa tanggal berakhir"],
      ["Terdaftar sejak", fmtDate(l.created_at), titleCase(s(l.app_type))],
    ],
    editConfig: licenseConfig(product),
    editRow: l,
    cards: [
      {
        title: "Lisensi",
        rows: [
          ["Aplikasi", product ? s(product.name) : titleCase(s(l.app_type))],
          ["Kode aplikasi", <CrudInlineField key="app_type" config={licenseConfig(product)} row={l} fieldKey="app_type" />],
          ["Paket lisensi", <CrudInlineField key="plan" config={licenseConfig(product)} row={l} fieldKey="plan" />],
          ["Status lisensi", <CrudInlineField key="status" config={licenseConfig(product)} row={l} fieldKey="status" />],
          ["Serial tersamar", <CrudInlineField key="current_serial_masked" config={licenseConfig(product)} row={l} fieldKey="current_serial_masked" />],
        ],
      },
      {
        title: "Outlet & perangkat terpantau",
        rows: [
          ["Outlet / referensi", <CrudInlineField key="outlet_ref" config={licenseConfig(product)} row={l} fieldKey="outlet_ref" />],
          ["Perangkat terpantau", `${num(deviceCount)} perangkat`],
          ["Batas perangkat", "Tidak dibatasi"],
          ["Berakhir pada", <CrudInlineField key="expires_at" config={licenseConfig(product)} row={l} fieldKey="expires_at" />],
          ["Terdaftar sejak", fmtDate(l.created_at)],
        ],
      },
    ],
    fields: [],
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
    editConfig: universalCodeConfig(null, "promo"),
    editRow: promo,
    cards: [
      {
        title: "Identitas kode",
        rows: [
          ...(s(promo.name) ? [["Nama promo", s(promo.name)] as DetailField] : []),
          ["Kode", <CrudInlineField key="code" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="code" />],
          ["Status kode", <CrudInlineField key="status" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="status" />],
          ["Keterangan", <CrudInlineField key="description" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="description" />],
        ],
      },
      {
        title: "Diskon & batasan",
        rows: [
          ["Jenis diskon", <CrudInlineField key="discount_type" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="discount_type" />],
          ["Nilai diskon", <CrudInlineField key="discount_value" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="discount_value" />],
          ["Maksimum diskon (Rp)", <CrudInlineField key="max_discount" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="max_discount" />],
          ["Minimal belanja (Rp)", <CrudInlineField key="min_amount" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="min_amount" />],
          ["Kuota pemakaian", <CrudInlineField key="quota" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="quota" />],
          ["Maksimum per akun", <CrudInlineField key="per_account_limit" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="per_account_limit" />],
          ["Mulai", <CrudInlineField key="starts_at" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="starts_at" />],
          ["Berakhir pada", <CrudInlineField key="ends_at" config={universalCodeConfig(null, "promo")} row={promo} fieldKey="ends_at" />],
        ],
      },
    ],
    fields: [],
    reopen: (fresh) => openPromoDetail(fresh, freshRow(fresh, "ide_bisnis_promos", promo)),
  });
}

function openPayoutDetail(ctx: Ctx, p: Row) {
  openDetail(ctx, {
    title: `Pencairan ${rp(p.amount_rupiah)}`,
    sub: `${s(p.bank_name) || "Bank belum tercatat"} · ${fmtDate(p.created_at)}`,
    icon: "wallet",
    tone: "amber",
    fields: [],
    editConfig: payoutConfig(),
    editRow: p,
    extraRows: [
      ["Tanggal permintaan", fmtDateTime(p.created_at)],
      ["Tanggal verifikasi", verifiedText(p.processed_at)],
      ["Tanggal dibayar", s(p.paid_at) ? fmtDateTime(p.paid_at) : "Belum dibayar"],
    ],
    actions: s(p.status) !== "paid" ? (
      <QuickCrudButton entity="payout" row={p}
        data={{ status: "paid", paid_at: new Date().toISOString() }}
        label="Tandai dibayar" tone="green" onDone={ctx.close} />
    ) : undefined,
    reopen: (fresh) => openPayoutDetail(fresh, freshRow(fresh, "payout_requests", p)),
  });
}

function openCodeDetail(ctx: Ctx, c: Row) {
  openDetail(ctx, {
    title: `Kode ${s(c.code_masked) || "diskon & referral"}`,
    sub: `${titleCase(s(c.kind))} · ${titleCase(s(c.app_type) || "semua aplikasi")}`,
    icon: "key",
    tone: "orange",
    fields: [],
    editConfig: universalCodeConfig(null, "code"),
    editRow: c,
    extraRows: [
      ["Terpakai", `${num(n(c.discount_used_count) + n(c.redeem_used_count))}×`],
    ],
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
    fields: [],
    editConfig: agentTaskConfig(),
    editRow: t,
    extraRows: [
      ["Percobaan berjalan", num(n(t.attempts))],
      ["Dibuat", fmtDateTime(t.created_at)],
      ["Selesai", fmtDateTime(t.finished_at)],
    ],
    actions: s(t.status) !== "done" ? (
      <QuickCrudButton entity="agentTask" row={t}
        data={{ status: "done", finished_at: new Date().toISOString() }}
        label="Selesai" tone="green" onDone={ctx.close} />
    ) : undefined,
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
    fields: [],
    editConfig: materialConfig(),
    editRow: { ...m, isi: s(m.isi) || s(m.konten) || s(m.deskripsi) },
    extraRows: [["Dibuat", fmtDateTime(m.created_at)]],
    actions: (
      <QuickCrudButton entity="material" row={m} data={{ dipakai: m.dipakai !== true }}
        label={m.dipakai === true ? "Tandai belum dipakai" : "Tandai dipakai"}
        onDone={ctx.close} />
    ),
    reopen: (fresh) => openMaterialDetail(fresh, freshRow(fresh, "content_materials", m)),
  });
}

function openEmployeeDetail(ctx: Ctx, employee: Row) {
  openDetail(ctx, {
    title: s(employee.nama) || "Pegawai",
    sub: `${s(employee.jabatan) || "Jabatan belum tercatat"}${s(employee.departemen) ? ` · ${s(employee.departemen)}` : ""}`,
    icon: "pegawai",
    tone: "blue",
    fields: [],
    editConfig: employeeConfig(),
    editRow: employee,
    extraRows: [["Terdaftar sejak", fmtDate(employee.created_at)]],
    reopen: (fresh) => openEmployeeDetail(fresh, freshRow(fresh, "employees", employee)),
  });
}

function openJobDetail(ctx: Ctx, job: Row) {
  openDetail(ctx, {
    title: s(job.judul) || "Lowongan",
    sub: [s(job.departemen), s(job.lokasi), displayName(job.tipe)].filter(Boolean).join(" · "),
    icon: "pegawai",
    tone: "amber",
    fields: [],
    editConfig: jobOpeningConfig(),
    editRow: job,
    extraRows: [["Dibuat", fmtDateTime(job.created_at)]],
    reopen: (fresh) => openJobDetail(fresh, freshRow(fresh, "job_openings", job)),
  });
}

function openCandidateDetail(ctx: Ctx, candidate: Row) {
  openDetail(ctx, {
    title: s(candidate.nama) || "Kandidat",
    sub: s(candidate.posisi) || "Posisi belum tercatat",
    icon: "klien",
    tone: "green",
    fields: [],
    editConfig: candidateConfig(),
    editRow: candidate,
    extraRows: [["Masuk", fmtDateTime(candidate.created_at)]],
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
    fields: [],
    editConfig: inboxConfig(),
    editRow: message,
    extraRows: [["Masuk", fmtDateTime(message.created_at)]],
    actions: s(message.status) !== "selesai" ? (
      <QuickCrudButton entity="inboxMessage" row={message} data={{ status: "selesai" }}
        label="Selesai" tone="green" onDone={ctx.close} />
    ) : undefined,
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
      <div className="km-detail">
        <section className="cd-summary" aria-label="Ringkasan outreach">
          <div className="cd-chip-row">
            {statusChip(s(o.status))}
            <span className="chip amber">{s(o.kategori) || "Tanpa kategori"}</span>
            {msgs.length > 0 && <span className="chip green">{msgs.length} riwayat WA</span>}
          </div>
          <div className="cd-summary-grid">
            <div className="cd-summary-stat"><span>WhatsApp</span><b>{s(o.nomor_wa) || "—"}</b></div>
            <div className="cd-summary-stat"><span>Tindak lanjut</span><b>{num(n(o.sent_count))}×</b>
              <small>terakhir {fmtDateTime(o.last_contact_at)}</small></div>
            <div className="cd-summary-stat"><span>Sumber kontak</span><b>{s(o.source) || "—"}</b></div>
            <div className="cd-summary-stat"><span>Terdaftar sejak</span><b>{fmtDate(o.created_at)}</b></div>
          </div>
        </section>
        <div className="cd-info-grid" style={{ marginTop: 14 }}>
          <section className="cd-card">
            <h3>Kontak outreach</h3>
            <dl className="cd-rows">
              {([
                ["Nama usaha", "nama"],
                ["Nomor WhatsApp", "nomor_wa"],
                ["Kategori usaha", "kategori"],
                ["Status tindak lanjut", "status"],
              ] as [string, string][]).map(([label, key]) => (
                <div className="cd-row" key={key}>
                  <dt>{label}</dt>
                  <dd><CrudInlineField config={outreachConfig()} row={o} fieldKey={key} /></dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="cd-card">
            <h3>Alamat & catatan</h3>
            <dl className="cd-rows">
              {([
                ["Alamat", "alamat"],
                ["Catatan", "catatan"],
              ] as [string, string][]).map(([label, key]) => (
                <div className="cd-row" key={key}>
                  <dt>{label}</dt>
                  <dd><CrudInlineField config={outreachConfig()} row={o} fieldKey={key} /></dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <h3 className="cd-section-title" style={{ marginTop: 18 }}>
          Riwayat WhatsApp <span>{msgs.length}</span>
        </h3>
        {msgs.length === 0
          ? <CdEmpty icon="wa" title="Belum ada riwayat WhatsApp"
              text="Belum ada pesan tercatat untuk kontak ini." />
          : <Paged items={msgs} label="pesan WhatsApp">
              {(pageItems) => pageItems.map((m) => (
              <button key={s(m.id)} type="button" className="cd-item cd-item-btn cd-wa"
                aria-label="Lihat detail pesan WhatsApp"
                onClick={() => openWaDetail(ctx, m)}>
                <span className="qico green"><Icon name="wa" /></span>
                <span className="row-main"><b className="cd-wa-text">{s(m.message_text)}</b>
                  <span>{fmtDateTime(m.created_at)}{s(m.source) ? ` · ${s(m.source)}` : ""}</span></span>
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
              ))}
            </Paged>}
      </div>
    ),
    footer: (
      <>
        <DetailDeleteButton ctx={ctx} config={outreachConfig()} row={o} />
        <span className="spacer" />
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
function AnBars({ items, total, empty }: {
  items: [string, number][];
  total: number;
  empty: string;
}) {
  if (items.length === 0) return <p className="an-empty">{empty}</p>;
  const max = Math.max(1, ...items.map(([, c]) => c));
  return (
    <div className="an-bars">
      {items.slice(0, 8).map(([label, count]) => (
        <div className="bar-row" key={label}>
          <span className="an-bar-label" data-tip={label}>{label}</span>
          <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(count / max) * 100}%` }} /></span>
          <b>{num(count)}<small>{total > 0 ? ` · ${Math.round((count / total) * 100)}%` : ""}</small></b>
        </div>
      ))}
    </div>
  );
}

function Analitik({ ctx }: { ctx: Ctx }) {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const d = ctx.data;
  const products = rows(d, "products");
  const clients = rows(d, "clients");
  const licenses = rows(d, "licenses");
  const devices = rows(d, "license_devices");
  const orders = rows(d, "ide_bisnis_orders");
  const outreach = rows(d, "outreach_contacts");
  const partners = rows(d, "referral_partners");
  const payouts = rows(d, "payout_requests");
  const identities = rows(d, "global_identities");
  const drafts = rows(d, "agent_outputs").filter((r) => s(r.status) === "draft");
  const cms = rows(d, "ide_bisnis_cms_documents").filter((r) => !/-optimasi-\d+$/.test(s(r.slug)));
  const sum = (list: Row[], key: string) => list.reduce((a, r) => a + n(r[key]), 0);
  const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");
  const group = (list: Row[], key: (r: Row) => string) => {
    const map = new Map<string, number>();
    for (const r of list) map.set(key(r), (map.get(key(r)) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]) as [string, number][];
  };

  const verifiedOrders = orders.filter((r) => s(r.status) === "terverifikasi");
  const pendingOrders = orders.filter((r) =>
    ["menunggu_pembayaran", "menunggu_verifikasi"].includes(s(r.status)));
  const needVerify = orders.filter((r) => s(r.status) === "menunggu_verifikasi");
  const paidClients = clients.filter((r) => n(r.price_paid) > 0);
  const penjualan = sum(verifiedOrders, "amount") + sum(paidClients, "price_paid");
  const leadBelum = outreach.filter((r) => s(r.status) === "belum");
  const leadDihubungi = outreach.filter((r) => s(r.status) !== "belum");
  const klienAktif = clients.filter((r) => s(r.status) === "aktif" || s(r.license_status) === "aktif");
  const lisensiAktif = licenses.filter((r) => s(r.status) === "active" || s(r.status) === "aktif");
  const mitraAktif = partners.filter((r) => s(r.status) === "aktif" && r.is_mitra !== false);
  const produkTampil = products.filter((r) => productDijual(r));
  const payoutPending = payouts.filter((r) => !["paid", "dibayar", "selesai", "ditolak", "rejected"].includes(s(r.status)));
  const weekAgo = Date.now() - 7 * 864e5;
  const perangkatAktif = devices.filter((r) => {
    const t = new Date(s(r.last_seen)).getTime();
    return Number.isFinite(t) && t >= weekAgo;
  });
  const blueprintTayang = cms.filter((r) => s(r.status) === "published").length;
  const blueprintDraft = cms.filter((r) => s(r.status) !== "published").length;
  const feeReferral = sum(verifiedOrders, "referral_fee");
  const referralItems = rows(d, "referral_items").filter((r) => r.is_test !== true);

  const trend = useMemo(() => {
    const now = new Date();
    const inDay = (v: unknown, key: string) => {
      const t = new Date(s(v));
      return !Number.isNaN(t.getTime()) && t.toDateString() === key;
    };
    return Array.from({ length: range }, (_, i) => {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (range - 1 - i));
      const key = day.toDateString();
      return {
        label: day.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
        klien: clients.filter((r) => inDay(r.created_at, key)).length,
        lisensi: licenses.filter((r) => inDay(r.created_at, key)).length,
        pesanan: orders.filter((r) => inDay(r.created_at, key)).length,
        akun: identities.filter((r) => inDay(r.created_at, key)).length,
      };
    });
  }, [range, clients, licenses, orders, identities]);
  const series = [
    { key: "klien" as const, label: "Klien baru", color: "var(--accent)" },
    { key: "lisensi" as const, label: "Lisensi terbit", color: "var(--blue)" },
    { key: "pesanan" as const, label: "Pesanan masuk", color: "var(--green)" },
    { key: "akun" as const, label: "Akun Kasol baru", color: "var(--amber)" },
  ];
  const maxTrend = Math.max(1, ...trend.flatMap((t) => series.map((x) => t[x.key])));
  const line = (key: (typeof series)[number]["key"]) =>
    trend.map((t, i) => `${(i / Math.max(1, trend.length - 1)) * 560 + 20},${158 - (t[key] / maxTrend) * 132}`).join(" ");

  const statusPesanan = group(orders, (r) => statusLabel(s(r.status)) || "Lainnya");
  const donutColors = ["var(--green)", "var(--amber)", "var(--blue)", "var(--red)", "var(--muted)"];
  let donutOffset = 25;
  const donut = statusPesanan.map(([label, count], i) => {
    const frac = orders.length > 0 ? count / orders.length : 0;
    const seg = { label, count, color: donutColors[i % donutColors.length], dash: `${frac * 100} ${100 - frac * 100}`, offset: donutOffset };
    donutOffset -= frac * 100;
    return seg;
  });
  const perApp = group(clients, (r) => titleCase(s(r.app_type) || "lainnya"));
  const blueprintLaris = group(verifiedOrders, (r) => displayName(r.blueprint_slug) || "Blueprint");
  const metode = group(orders, (r) => displayName(r.payment_method) || "Belum dipilih");
  const paket = group(orders, (r) => displayName(r.package_key) || "Paket");
  const kategori = group(outreach, (r) => s(r.kategori) || "Tanpa kategori");
  const tierMitra = group(mitraAktif, (r) => titleCase(s(r.tier) || "bronze"));
  const feePerApp = group(referralItems, (r) => titleCase(s(r.app_type) || "lainnya"));

  const aktivitas = [
    ...orders.map((r) => ({ at: s(r.created_at), icon: "check", tone: "green", title: `Pesanan ${displayName(r.blueprint_slug)}`, sub: `${s(r.buyer_name) || "Pembeli"} · ${rp(r.amount)} · ${statusLabel(s(r.status))}`, view: "klien" as View })),
    ...clients.map((r) => ({ at: s(r.created_at), icon: "klien", tone: "orange", title: `Klien ${s(r.nama_pemilik) || s(r.nama_usaha) || "baru"}`, sub: `${titleCase(s(r.app_type) || "aplikasi")} · ${s(r.kabkota) || s(r.provinsi) || "—"}`, view: "klien" as View })),
    ...licenses.map((r) => ({ at: s(r.created_at), icon: "key", tone: "blue", title: `Lisensi ${titleCase(s(r.app_type) || "aplikasi")}`, sub: `${titleCase(s(r.plan) || "paket")} · ${statusLabel(s(r.status))}`, view: "katalog" as View })),
    ...payouts.map((r) => ({ at: s(r.created_at), icon: "wallet", tone: "amber", title: `Pencairan ${rp(r.amount_rupiah)}`, sub: statusLabel(s(r.status)), view: "laporan" as View })),
  ].filter((a) => a.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);

  const perhatian: { icon: string; tone: string; title: string; sub: string; chip: string; chipTone: string; view: View }[] = [];
  if (needVerify.length)
    perhatian.push({ icon: "check", tone: "red", title: `${needVerify.length} pembayaran perlu verifikasi`, sub: needVerify.map((o) => `${s(o.buyer_name) || "Pembeli"} · ${rp(o.amount)}`).join(" · "), chip: "Prioritas", chipTone: "red", view: "klien" });
  if (pendingOrders.length > needVerify.length)
    perhatian.push({ icon: "check", tone: "amber", title: `${pendingOrders.length - needVerify.length} pesanan menunggu pembayaran`, sub: `Nilai antrean ${rp(sum(pendingOrders, "amount"))}.`, chip: "Pantau", chipTone: "amber", view: "klien" });
  const newRequests = rows(d, "product_requests").filter((r) => s(r.status) === "baru");
  if (newRequests.length)
    perhatian.push({ icon: "kontak", tone: "amber", title: `${newRequests.length} request produk/layanan baru`, sub: newRequests.slice(0, 3).map((r) => `${s(r.nama_kebutuhan) || "Kebutuhan"} · ${s(r.nama) || "Peminta"}`).join(" · "), chip: "Tinjau", chipTone: "amber", view: "katalog" });
  if (payoutPending.length)
    perhatian.push({ icon: "wallet", tone: "amber", title: `${payoutPending.length} pencairan mitra menunggu`, sub: `Total ${rp(sum(payoutPending, "amount_rupiah"))}.`, chip: "Cairkan", chipTone: "amber", view: "laporan" });
  if (drafts.length)
    perhatian.push({ icon: "agent", tone: "blue", title: `${drafts.length} draft Agent AI menunggu tinjauan`, sub: "Setujui atau revisi sebelum draft digunakan.", chip: "Tinjau", chipTone: "blue", view: "agent" });
  if (leadBelum.length)
    perhatian.push({ icon: "send", tone: "amber", title: `${num(leadBelum.length)} calon klien belum dihubungi`, sub: `${pct(leadDihubungi.length, outreach.length)} outreach sudah ditindaklanjuti.`, chip: "Outreach", chipTone: "amber", view: "klien" });
  const aiProviders = settingValue(d, "ai_providers");
  const aiAktif = arr(aiProviders).some((p) => (p as Row).aktif === true && (p as Row).apiKeyConfigured === true);

  const kpis: { label: string; value: string; note: string; tone: string; color: string; view: View }[] = [
    { label: "Penjualan terverifikasi", value: rp(penjualan), note: `Ide Bisnis ${rp(sum(verifiedOrders, "amount"))} · klien ${rp(sum(paidClients, "price_paid"))}`, tone: "", color: "var(--green)", view: "laporan" },
    { label: "Pesanan menunggu", value: num(pendingOrders.length), note: pendingOrders.length ? `nilai antrean ${rp(sum(pendingOrders, "amount"))}` : "Antrean bersih", tone: pendingOrders.length ? "warn" : "", color: "var(--amber)", view: "klien" },
    { label: "Klien aktif", value: num(klienAktif.length), note: `dari ${num(clients.length)} tercatat`, tone: "", color: "var(--accent)", view: "klien" },
    { label: "Lisensi aktif", value: num(lisensiAktif.length), note: `${num(perangkatAktif.length)} perangkat aktif 7 hari`, tone: "info", color: "var(--blue)", view: "katalog" },
    { label: "Mitra aktif", value: num(mitraAktif.length), note: `fee tercatat ${rp(feeReferral)}`, tone: "info", color: "var(--green)", view: "klien" },
    { label: "Akun Kasol", value: num(identities.length), note: "identitas terdaftar", tone: "info", color: "var(--blue)", view: "klien" },
    { label: "Outreach belum dihubungi", value: num(leadBelum.length), note: `dari ${num(outreach.length)} kontak`, tone: leadBelum.length ? "warn" : "", color: "var(--red)", view: "klien" },
    { label: "Draft Agent AI", value: num(drafts.length), note: drafts.length ? "Menunggu tinjauan" : "Tidak ada antrean", tone: drafts.length ? "warn" : "", color: "var(--amber)", view: "agent" },
  ];
  const mini: [string, string][] = [
    ["Konversi pesanan", pct(verifiedOrders.length, orders.length)],
    ["Rata-rata pesanan", verifiedOrders.length ? rp(sum(verifiedOrders, "amount") / verifiedOrders.length) : "—"],
    ["Blueprint tayang / draf", `${num(blueprintTayang)} / ${num(blueprintDraft)}`],
    ["Produk dijual/tayang", `${num(produkTampil.length)} / ${num(products.length)}`],
    ["Item referral sah", num(referralItems.length)],
    ["Kode terpakai", `${num(rows(d, "code_redemptions").length)}×`],
  ];

  return (
    <div className="an">
      <div className="an-kpis">
        {kpis.map((k) => (
          <button key={k.label} className="kpi an-kpi" style={{ "--kpi-c": k.color } as React.CSSProperties} onClick={() => ctx.go(k.view)}>
            <span className="k-label"><span className="k-dot" />{k.label}</span>
            <div className="k-num">{k.value}</div>
            <span className={`k-note ${k.tone}`}>{k.note}</span>
          </button>
        ))}
      </div>
      <div className="an-mini">
        {mini.map(([label, value]) => (
          <div key={label} className="an-mini-item"><span>{label}</span><b>{value}</b></div>
        ))}
      </div>

      <div className="an-grid">
        <section className="card an-span8">
          <div className="card-head">
            <div><h2>Pertumbuhan {range} hari</h2><div className="card-sub">Klien, lisensi, pesanan, dan akun baru per hari.</div></div>
            <div className="spacer seg" role="group" aria-label="Rentang tren">
              {([7, 30, 90] as const).map((r) => (
                <button key={r} className={range === r ? "on" : ""} onClick={() => setRange(r)}>{r} hari</button>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 600 180" className="an-chart" role="img"
            aria-label={`Tren ${range} hari: ${series.map((x) => `${x.label} ${trend.reduce((a, t) => a + t[x.key], 0)}`).join(", ")}`}>
            {[26, 70, 114, 158].map((y) => (
              <line key={y} x1="20" x2="580" y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
            ))}
            {series.map((x) => (
              <polyline key={x.key} points={line(x.key)} fill="none" stroke={x.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            ))}
            <text x="20" y="176" fontSize="11" fill="var(--muted)">{trend[0]?.label}</text>
            <text x="580" y="176" fontSize="11" fill="var(--muted)" textAnchor="end">{trend[trend.length - 1]?.label}</text>
          </svg>
          <div className="an-legend">
            {series.map((x) => (
              <span key={x.key}><i style={{ background: x.color }} />{x.label} <b>{num(trend.reduce((a, t) => a + t[x.key], 0))}</b></span>
            ))}
          </div>
        </section>

        <section className="card an-span4">
          <div className="card-head"><div><h2>Perlu tindakan</h2><div className="card-sub">Prioritas kerja lebih dulu.</div></div></div>
          {perhatian.slice(0, 6).map((p, i) => (
            <button key={i} className="row-item an-row" onClick={() => ctx.go(p.view)}>
              <span className={`qico ${p.tone}`}><Icon name={p.icon} /></span>
              <span className="row-main"><b style={{ whiteSpace: "normal" }}>{p.title}</b>
                <span style={{ whiteSpace: "normal" }}>{p.sub}</span></span>
              <span className={`chip ${p.chipTone}`}>{p.chip}</span>
            </button>
          ))}
        </section>

        <section className="card an-span4">
          <div className="card-head"><div><h2>Status pesanan</h2><div className="card-sub">Komposisi pesanan Ide Bisnis.</div></div></div>
          {orders.length === 0 ? <p className="an-empty">Belum ada pesanan.</p> : (
            <div className="an-donut-wrap">
              <svg viewBox="0 0 42 42" className="an-donut" role="img" aria-label={donut.map((x) => `${x.label} ${x.count}`).join(", ")}>
                <circle cx="21" cy="21" r="15.9" fill="none" stroke="var(--surface2)" strokeWidth="6" />
                {donut.map((x) => (
                  <circle key={x.label} cx="21" cy="21" r="15.9" fill="none" stroke={x.color} strokeWidth="6"
                    strokeDasharray={x.dash} strokeDashoffset={x.offset} />
                ))}
                <text x="21" y="20" textAnchor="middle" fontSize="8" fontWeight="800" fill="var(--ink)">{num(orders.length)}</text>
                <text x="21" y="26" textAnchor="middle" fontSize="4.5" fill="var(--muted)">pesanan</text>
              </svg>
              <div className="an-donut-legend">
                {donut.map((x) => (
                  <span key={x.label}><i style={{ background: x.color }} />{x.label}<b>{num(x.count)} · {pct(x.count, orders.length)}</b></span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="card an-span4">
          <div className="card-head"><div><h2>Blueprint terlaris</h2><div className="card-sub">Penjualan terverifikasi.</div></div></div>
          <AnBars items={blueprintLaris} total={verifiedOrders.length} empty="Belum ada penjualan terverifikasi." />
        </section>

        <section className="card an-span4">
          <div className="card-head"><div><h2>Klien per aplikasi</h2><div className="card-sub">Distribusi aplikasi klien.</div></div></div>
          <AnBars items={perApp} total={clients.length} empty="Belum ada klien." />
        </section>

        <section className="card an-span4">
          <div className="card-head"><div><h2>Corong outreach</h2><div className="card-sub">Dari kontak sampai klien aktif.</div></div></div>
          <div className="an-funnel">
            {[
              ["Kontak terkumpul", outreach.length],
              ["Sudah dihubungi", leadDihubungi.length],
              ["Jadi klien tercatat", clients.length],
              ["Klien aktif", klienAktif.length],
            ].map(([label, count], i, all) => (
              <div key={label as string} className="an-funnel-row">
                <span>{label}</span>
                <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${all[0][1] ? (Number(count) / Number(all[0][1])) * 100 : 0}%` }} /></span>
                <b>{num(Number(count))}<small>{i > 0 ? ` · ${pct(Number(count), Number(all[i - 1][1]))}` : ""}</small></b>
              </div>
            ))}
          </div>
          <h3 className="an-subhead">Kategori terbanyak</h3>
          <AnBars items={kategori.slice(0, 4)} total={outreach.length} empty="Belum ada outreach." />
        </section>

        <section className="card an-span4">
          <div className="card-head"><div><h2>Pembayaran & paket</h2><div className="card-sub">Pilihan pembeli Ide Bisnis.</div></div></div>
          <h3 className="an-subhead">Metode pembayaran</h3>
          <AnBars items={metode} total={orders.length} empty="Belum ada pesanan." />
          <h3 className="an-subhead">Paket dipilih</h3>
          <AnBars items={paket} total={orders.length} empty="Belum ada pesanan." />
        </section>

        <section className="card an-span4">
          <div className="card-head"><div><h2>Mitra & referral</h2><div className="card-sub">Tier dan item referral sah.</div></div></div>
          <h3 className="an-subhead">Tier mitra</h3>
          <AnBars items={tierMitra} total={mitraAktif.length} empty="Belum ada mitra aktif." />
          <h3 className="an-subhead">Item referral per aplikasi</h3>
          <AnBars items={feePerApp} total={referralItems.length} empty="Belum ada item referral sah." />
        </section>

        <section className="card an-span8">
          <div className="card-head"><div><h2>Aktivitas terbaru</h2><div className="card-sub">Pesanan, klien, lisensi, dan pencairan terakhir.</div></div></div>
          {aktivitas.length === 0 ? <p className="an-empty">Belum ada aktivitas tercatat.</p> :
            aktivitas.map((a, i) => (
              <button key={i} className="row-item an-row" onClick={() => ctx.go(a.view)}>
                <span className={`qico ${a.tone}`}><Icon name={a.icon} /></span>
                <span className="row-main"><b>{a.title}</b><span>{a.sub}</span></span>
                <span className="an-time">{fmtDateTime(a.at)}</span>
              </button>
            ))}
        </section>

        <section className="card an-span4">
          <div className="card-head"><div><h2>Kesehatan sistem</h2><div className="card-sub">Keadaan layanan pendukung.</div></div></div>
          <dl className="kv an-kv">
            <dt>Data</dt><dd>{d.ok ? "Terbaru" : "Belum lengkap"}</dd>
            <dt>Otak AI Global</dt><dd>{aiAktif ? `Aktif · ${arr(aiProviders).length} layanan` : "Belum aktif"}</dd>
            <dt>Perangkat terdaftar</dt><dd>{num(devices.length)} perangkat</dd>
            <dt>Bank materi</dt><dd>{num(rows(d, "content_materials").length)} materi</dd>
            <dt>Antrian posting</dt><dd>{num(rows(d, "social_posts").length)} posting</dd>
            <dt>Pesan masuk</dt><dd>{num(rows(d, "contact_inbox_messages").length)} pesan</dd>
            <dt>Diperbarui</dt><dd>{fmtDateTime(d.fetchedAt)}</dd>
          </dl>
        </section>
      </div>
    </div>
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
  if ("price_label" in row && "app_type" in row) {
    return [
      s(row.tagline) || s(row.description),
      statusLabel(productDisplayStatus(row)),
      productPriceDisplay(row),
    ].filter(Boolean).join(" · ");
  }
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


/* ---------- Analitik per produk (tab Analitik kartu Katalog) ----------
   Metrik dihitung dari data Control yang sudah termuat (lisensi,
   klien, perangkat, pesanan, kode, referral) — kosong tampil jujur,
   tidak ada angka karangan. Hardware/jasa belum punya catatan
   penjualan di Control, jadi analitiknya posisi harga/kategori dan
   kelengkapan katalog, diberi catatan jujur. */
const paSum = (list: Row[], key: string) => list.reduce((a, r) => a + n(r[key]), 0);
const paPct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");
const paGroup = (list: Row[], label: (r: Row) => string): [string, number][] => {
  const map = new Map<string, number>();
  for (const r of list) map.set(label(r), (map.get(label(r)) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
};
const paGroupMoney = (
  list: Row[], label: (r: Row) => string, value: (r: Row) => number,
): [string, number][] => {
  const map = new Map<string, number>();
  for (const r of list) map.set(label(r), (map.get(label(r)) ?? 0) + value(r));
  return [...map.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
};
const paMedian = (values: number[]): number => {
  const sorted = values.filter((v) => v > 0).sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};
const paJakartaNow = () =>
  new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
const paMonthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
const paMonths = () => {
  const now = paJakartaNow();
  return {
    now,
    thisMonth: paMonthKey(now),
    lastMonth: paMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
  };
};
const paDeltaNote = (current: number, previous: number, unit: string) =>
  previous > 0
    ? `${current >= previous ? "▲" : "▼"} ${Math.abs(Math.round(((current - previous) / previous) * 100))}% vs bulan lalu`
    : current > 0
      ? `Bulan lalu belum ada ${unit}`
      : `Belum ada ${unit} bulan ini`;
/* Deret 14 hari terakhir (Asia/Jakarta) dari daftar baris bertanggal. */
const paTrend14 = (
  list: Row[],
  dateOf: (r: Row) => string,
  valueOf: (r: Row) => number = () => 1,
): { labels: string[]; points: number[] } => {
  const now = paJakartaNow();
  const days = Array.from({ length: 14 }, (_, i) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - (13 - i)));
  const keyOf = (day: Date) =>
    `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  return {
    labels: days.map((day) =>
      day.toLocaleDateString("id-ID", { day: "numeric", month: "short" })),
    points: days.map((day) => {
      const key = keyOf(day);
      return list
        .filter((r) => dateOf(r).slice(0, 10) === key)
        .reduce((a, r) => a + valueOf(r), 0);
    }),
  };
};

type PaKpi = { label: string; value: string; note: string; color: string; tone?: string };
function PaShell({ kpis, mini, note, children }: {
  kpis: PaKpi[];
  mini: [string, string][];
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="pa">
      <div className="an-kpis pa-kpis">
        {kpis.map((k) => (
          <div key={k.label} className="kpi an-kpi"
            style={{ "--kpi-c": k.color } as React.CSSProperties}>
            <span className="k-label"><span className="k-dot" />{k.label}</span>
            <div className="k-num" data-tip={k.value}>{k.value}</div>
            <span className={`k-note ${k.tone ?? ""}`} data-tip={k.note}>{k.note}</span>
          </div>
        ))}
      </div>
      <div className="an-mini pa-mini">
        {mini.map(([label, value]) => (
          <div key={label} className="an-mini-item">
            <span data-tip={label}>{label}</span><b data-tip={value}>{value}</b>
          </div>
        ))}
      </div>
      <div className="pa-grid">{children}</div>
      {note && <p className="cd-note">{note}</p>}
    </div>
  );
}
function PaCard({ title, sub, wide, children }: {
  title: string; sub?: string; wide?: boolean; children: ReactNode;
}) {
  return (
    <section className={`card pa-card${wide ? " pa-wide" : ""}`}>
      <div className="card-head">
        <div><h2>{title}</h2>{sub && <div className="card-sub">{sub}</div>}</div>
      </div>
      {children}
    </section>
  );
}
function PaTrend({ labels, series, money }: {
  labels: string[];
  series: { label: string; color: string; points: number[] }[];
  money?: boolean;
}) {
  const max = Math.max(1, ...series.flatMap((x) => x.points));
  const line = (points: number[]) =>
    points.map((v, i) =>
      `${(i / Math.max(1, points.length - 1)) * 560 + 20},${158 - (v / max) * 132}`).join(" ");
  const total = (points: number[]) => points.reduce((a, v) => a + v, 0);
  return (
    <>
      <svg viewBox="0 0 600 180" className="an-chart" role="img"
        aria-label={`Tren 14 hari: ${series.map((x) => `${x.label} ${money ? rp(total(x.points)) : num(total(x.points))}`).join(", ")}`}>
        {[26, 70, 114, 158].map((y) => (
          <line key={y} x1="20" x2="580" y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
        ))}
        {series.map((x) => (
          <polyline key={x.label} points={line(x.points)} fill="none" stroke={x.color}
            strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        ))}
        <text x="20" y="176" fontSize="11" fill="var(--muted)">{labels[0]}</text>
        <text x="580" y="176" fontSize="11" fill="var(--muted)" textAnchor="end">
          {labels[labels.length - 1]}
        </text>
      </svg>
      <div className="an-legend">
        {series.map((x) => (
          <span key={x.label}>
            <i style={{ background: x.color }} />{x.label}{" "}
            <b>{money ? rp(total(x.points)) : num(total(x.points))}</b>
          </span>
        ))}
      </div>
    </>
  );
}
function PaKv({ rows: kvRows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="kv an-kv">
      {kvRows.map(([label, value]) => (
        <div key={label} style={{ display: "contents" }}>
          <dt>{label}</dt><dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* Tab Analitik kartu software. Ide Bisnis dianalisa dari pesanan +
   katalog blueprint; aplikasi lain dari klien, lisensi, perangkat,
   kode, dan item referral aplikasinya. */
function SoftwareAnalyticsTab({ ctx, product }: { ctx: Ctx; product: Row }) {
  const [trackRange, setTrackRange] = useState<7 | 30 | 90 | 0>(30);
  /* Metrik perilaku Ide Bisnis dari RPC ringkasan analitik Astro
     (ide_bisnis_analytics_summary) lewat proxy admin; hanya kartu
     Ide Bisnis yang memanggilnya. Gagal baca tampil jujur, bukan 0. */
  const behavior = useQuery({
    queryKey: ["ide-bisnis-analytics", trackRange],
    queryFn: () => api.ideBisnisAnalyticsSummary({ days: trackRange }),
    enabled: isIdeProduct(product),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const d = ctx.data;
  const appType = s(product.app_type);
  const { thisMonth, lastMonth } = paMonths();
  const codes = rows(d, "license_codes").filter((c) =>
    (!s(c.app_type) || s(c.app_type) === appType) &&
    ["discount", "referral", ""].includes(s(c.kind).toLowerCase()));
  const redemptions = rows(d, "code_redemptions").filter((r) =>
    !s(r.app_type) || s(r.app_type) === appType);
  const referralItems = rows(d, "referral_items").filter((r) =>
    r.is_test !== true && s(r.app_type) === appType);

  if (isIdeProduct(product)) {
    const orders = rows(d, "ide_bisnis_orders");
    const verified = orders.filter((o) => s(o.status) === "terverifikasi");
    const pending = orders.filter((o) =>
      ["menunggu_pembayaran", "menunggu_verifikasi"].includes(s(o.status)));
    const needVerify = orders.filter((o) => s(o.status) === "menunggu_verifikasi");
    const orderMonth = (o: Row) => s(o.verified_at || o.created_at).slice(0, 7);
    const revenue = paSum(verified, "amount");
    const revenueThis = paSum(verified.filter((o) => orderMonth(o) === thisMonth), "amount");
    const revenueLast = paSum(verified.filter((o) => orderMonth(o) === lastMonth), "amount");
    const buyers = new Map<string, number>();
    for (const o of verified) {
      const key = s(o.buyer_wa) || s(o.buyer_name);
      if (key) buyers.set(key, (buyers.get(key) ?? 0) + 1);
    }
    const repeatBuyers = [...buyers.values()].filter((c) => c > 1).length;
    const items = buildBlueprintItems(d);
    const tayang = items.filter((x) => x.status === "tayang").length;
    const draf = items.filter((x) => x.status === "draf").length;
    const inCatalog = items.filter((x) => x.inCatalog).length;
    const gratis = items.filter((x) =>
      blueprintMaterialAccess(effectiveBlueprintPackages(x)) === "gratis").length;
    const syncIssues = items.filter((x) => x.syncIssues.length > 0).length;
    const soldSlugs = new Set(verified.map((o) => s(o.blueprint_slug)));
    const trend = paTrend14(verified, (o) => s(o.verified_at || o.created_at), (o) => n(o.amount));
    const recent = [...orders]
      .filter((o) => s(o.created_at))
      .sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)))
      .slice(0, 6);

    /* Tracking Ide Bisnis: perilaku pengunjung dari RPC
       ide_bisnis_analytics_summary (tracking Astro, event uji
       dikecualikan server), bagikan blueprint/produk dari
       product_share_events, pesanan + bukti + verifikasi,
       referral, promo, dan pemakaian kode dari data Control. */
    const trackSince = trackRange === 0 ? 0 : Date.now() - trackRange * 864e5;
    const inTrackRange = (r: Row, key = "created_at") => {
      if (trackSince === 0) return true;
      const at = new Date(s(r[key])).getTime();
      return Number.isFinite(at) && at >= trackSince;
    };
    const sharesAll = rows(d, "product_share_events").filter((r) =>
      s(r.item_type) === "blueprint" ||
      (s(r.item_type) === "product" && s(r.item_slug).toLowerCase() === "idebisnis"));
    const shares = sharesAll.filter((r) => inTrackRange(r));
    const trackOrders = orders.filter((o) => inTrackRange(o));
    const trackProof = trackOrders.filter((o) =>
      o.has_proof === true || Boolean(s(o.proof_uploaded_at)));
    const trackVerified = trackOrders.filter((o) => s(o.status) === "terverifikasi");
    const trackLost = trackOrders.filter((o) =>
      ["ditolak", "dibatalkan", "batal"].includes(s(o.status)));
    const trackReferralOrders = trackOrders.filter((o) => Boolean(s(o.referral_code)));
    const trackPromoOrders = trackOrders.filter((o) =>
      Boolean(s(o.promo_code)) || n(o.promo_discount) > 0);
    const trackRedemptions = redemptions.filter((r) => inTrackRange(r));
    const trackReferralItems = referralItems.filter((r) =>
      inTrackRange(r, "verified_at") || inTrackRange(r, "created_at"));
    const sharedBlueprints = new Set(
      shares.filter((r) => s(r.item_type) === "blueprint").map((r) => s(r.item_slug)),
    ).size;
    const registeredSharers = new Set(
      shares.map((r) => s(r.sharer_gid) || s(r.referral_code).toUpperCase()).filter(Boolean),
    ).size;
    const guestShares = shares.filter((r) =>
      !s(r.sharer_gid) && !s(r.referral_code)).length;
    const trackRangeLabel = trackRange === 0 ? "semua waktu" : `${trackRange} hari terakhir`;
    const channelLabel = (v: unknown): string => {
      switch (s(v).toLowerCase()) {
        case "whatsapp": return "WhatsApp";
        case "telegram": return "Telegram";
        case "facebook": return "Facebook";
        case "x": return "X";
        case "copy_link": return "Salin tautan";
        case "native_share": return "Bagikan lewat perangkat";
        default: return "Lainnya";
      }
    };
    const deviceLabel = (v: unknown): string => {
      switch (s(v).toLowerCase()) {
        case "hp": return "HP";
        case "tablet": return "Tablet";
        case "desktop": return "Desktop";
        default: return "Tidak diketahui";
      }
    };
    const shareTrend = paTrend14(sharesAll, (r) => s(r.created_at));
    const orderTrend = paTrend14(orders, (o) => s(o.created_at));
    const verifiedTrend = paTrend14(verified, (o) => s(o.verified_at || o.created_at));
    const beh = behavior.data;
    const behPageViews = beh?.byEvent.find((x) => x.event === "page_view")?.n ?? 0;
    const behValue = (v: number | undefined) =>
      behavior.isPending ? "…" : behavior.isError || v === undefined ? "—" : num(v);
    const eventLabel = (v: string): string => {
      switch (v) {
        case "page_view": return "Halaman dibuka";
        case "page_dwell": return "Lama di halaman";
        case "section_dwell": return "Lama di bagian";
        case "scroll_depth": return "Scroll halaman";
        case "catalog_search": return "Cari di katalog";
        case "catalog_filter": return "Filter katalog";
        case "catalog_sort": return "Urut katalog";
        case "catalog_page": return "Pindah halaman katalog";
        case "blueprint_card_click": return "Klik kartu blueprint";
        case "favorite_click": return "Klik favorit";
        case "compare_click": return "Klik bandingkan";
        case "share_click": return "Klik bagikan";
        case "detail_tab": return "Tab detail";
        case "preview_open": return "Buka preview gratis";
        case "package_select": return "Pilih paket";
        case "calculator_open": return "Buka kalkulator";
        case "checkout_cta_click": return "Klik tombol checkout";
        case "checkout_view": return "Lihat checkout";
        case "payment_method_select": return "Pilih metode bayar";
        case "promo_apply": return "Pakai promo";
        case "order_submit": return "Kirim pesanan";
        case "order_created": return "Pesanan tercatat";
        case "order_failed": return "Pesanan gagal";
        case "login_submit": return "Kirim login";
        case "login_success": return "Login berhasil";
        case "login_failed": return "Login gagal";
        case "register_submit": return "Kirim daftar";
        case "register_success": return "Daftar berhasil";
        case "register_failed": return "Daftar gagal";
        case "auth_gate_view": return "Gerbang login tampil";
        case "chapter_click": return "Klik bab";
        case "template_doc_click": return "Klik dokumen template";
        case "assistant_open": return "Buka asisten";
        case "cta_click": return "Klik tombol utama";
        default: return displayName(v) || v;
      }
    };
    const campaignLabel = (c: NonNullable<typeof beh>["byCampaign"][number]) =>
      [c.utmCampaign, c.utmSource, c.utmMedium].filter(Boolean).join(" · ")
      || "Tanpa kampanye (organik/langsung)";
    const dwellLabel = (v: string) =>
      v ? displayName(v) : "Tidak diketahui";
    const dwellTime = (ms: number) =>
      ms >= 60_000 ? `${num(Math.round(ms / 60_000))} mnt`
        : `${num(Math.round(ms / 1000))} dtk`;
    return (
      <PaShell
        kpis={[
          { label: "Pendapatan terverifikasi", value: rp(revenue), note: `${num(verified.length)} dari ${num(orders.length)} pesanan · konversi ${paPct(verified.length, orders.length)}`, color: "var(--green)" },
          { label: "Pendapatan bulan ini", value: rp(revenueThis), note: paDeltaNote(revenueThis, revenueLast, "penjualan"), color: "var(--accent)", tone: revenueThis >= revenueLast ? "" : "warn" },
          { label: "Antrean pesanan", value: rp(paSum(pending, "amount")), note: pending.length ? `${num(pending.length)} pesanan · ${num(needVerify.length)} bukti menunggu` : "Antrean bersih", color: "var(--amber)", tone: pending.length ? "warn" : "" },
          { label: "Blueprint tayang", value: `${num(tayang)} / ${num(items.length)}`, note: `${num(inCatalog)} di katalog jualan · ${num(draf)} draf`, color: "var(--blue)" },
        ]}
        mini={[
          ["Rata-rata pesanan", verified.length ? rp(revenue / verified.length) : "—"],
          ["Median pesanan", paMedian(verified.map((o) => n(o.amount))) ? rp(paMedian(verified.map((o) => n(o.amount)))) : "—"],
          ["Pembeli unik", num(buyers.size)],
          ["Pembeli ulang", `${num(repeatBuyers)} · ${paPct(repeatBuyers, buyers.size)}`],
          ["Fee referral tercatat", rp(paSum(verified, "referral_fee"))],
          ["Diskon diberikan", rp(paSum(verified, "promo_discount"))],
        ]}
        note="Angka dari pesanan Ide Bisnis, katalog blueprint, kejadian bagikan, dan tracking perilaku web Ide Bisnis. Pesanan belum terverifikasi tidak dihitung sebagai pendapatan; kunjungan uji dikecualikan dari metrik perilaku."
      >
        <section className="card pa-card pa-wide track-card">
          <div className="card-head track-head">
            <div>
              <h2>Tracking Ide Bisnis</h2>
              <div className="card-sub">
                Pengunjung, sesi, pageview, bagikan blueprint, pesanan, dan verifikasi — {trackRangeLabel}.
              </div>
            </div>
            <div className="seg" role="group" aria-label="Rentang tracking Ide Bisnis">
              {([7, 30, 90, 0] as const).map((days) => (
                <button key={days} type="button" className={trackRange === days ? "on" : ""}
                  onClick={() => setTrackRange(days)}>
                  {days === 0 ? "Semua" : `${days} hari`}
                </button>
              ))}
            </div>
          </div>
          <div className="track-kpis">
            {[
              ["Pengunjung unik", behValue(beh?.visitors),
                behavior.isError
                  ? "Metrik perilaku belum terbaca"
                  : beh ? `${num(beh.totalEvents)} kejadian tercatat` : "Memuat metrik perilaku…"],
              ["Sesi kunjungan", behValue(beh?.sessions),
                beh && beh.sessions
                  ? `${(behPageViews / beh.sessions).toLocaleString("id-ID", { maximumFractionDigits: 1 })} pageview per sesi`
                  : "Belum ada sesi tercatat"],
              ["Pageview", behValue(beh ? behPageViews : undefined),
                beh
                  ? `${paPct(beh.funnel.cardClickSessions, beh.funnel.pageViewSessions)} sesi klik kartu blueprint`
                  : "Belum ada pageview tercatat"],
              ["Dibagikan", `${num(shares.length)}×`,
                shares.length
                  ? `${num(sharedBlueprints)} blueprint · ${num(registeredSharers)} pembagi terdaftar`
                  : "Belum ada kejadian bagikan tercatat"],
            ].map(([label, value, note]) => (
              <div key={label} className="track-kpi">
                <span>{label}</span><b>{value}</b><small>{note}</small>
              </div>
            ))}
          </div>
          <div className="track-cols">
            <div>
              <h3 className="an-subhead">Corong perilaku (sesi)</h3>
              {behavior.isError ? (
                <p className="an-empty">
                  Metrik perilaku belum terbaca
                  {behavior.error instanceof Error ? `: ${behavior.error.message}` : ""}.
                  Angka pesanan di samping tetap dari data Control.
                </p>
              ) : (
              <div className="an-funnel">
                {([
                  ["Halaman dibuka", beh?.funnel.pageViewSessions ?? 0],
                  ["Klik kartu blueprint", beh?.funnel.cardClickSessions ?? 0],
                  ["Buka preview gratis", beh?.funnel.previewSessions ?? 0],
                  ["Lihat checkout", beh?.funnel.checkoutSessions ?? 0],
                  ["Pesanan tercatat", beh?.funnel.orderSessions ?? 0],
                ] as [string, number][]).map(([label, count], i, all) => (
                  <div key={label as string} className="an-funnel-row">
                    <span>{label}</span>
                    <span className="bar-track">
                      <span className="bar-fill" style={{
                        display: "block",
                        width: `${all[0][1] ? (Number(count) / Number(all[0][1])) * 100 : 0}%`,
                      }} />
                    </span>
                    <b>{num(Number(count))}
                      <small>{i > 0 ? ` · ${paPct(Number(count), Number(all[i - 1][1]))}` : ""}</small>
                    </b>
                  </div>
                ))}
              </div>
              )}
              <p className="track-note">
                Pesanan masuk {num(trackOrders.length)} · bukti bayar {num(trackProof.length)}
                {" "}({paPct(trackProof.length, trackOrders.length)}) · terverifikasi{" "}
                {num(trackVerified.length)} ({paPct(trackVerified.length, trackOrders.length)}
                {trackVerified.length ? ` · ${rp(paSum(trackVerified, "amount"))}` : ""}).
                {trackLost.length
                  ? ` ${num(trackLost.length)} pesanan ditolak/dibatalkan pada rentang ini.`
                  : " Tidak ada pesanan ditolak/dibatalkan pada rentang ini."}
              </p>
            </div>
            <div>
              <h3 className="an-subhead">Jejak referral & promo</h3>
              <PaKv rows={[
                ["Bagikan dari tamu", `${num(guestShares)}×`],
                ["Pesanan berkode referral", `${num(trackReferralOrders.length)} pesanan`],
                ["Item referral sah", `${num(trackReferralItems.length)} item`],
                ["Fee referral pesanan ini", rp(paSum(trackVerified, "referral_fee"))],
                ["Pesanan berpromo", `${num(trackPromoOrders.length)} pesanan`],
                ["Kode terpakai", `${num(trackRedemptions.length)}×`],
              ]} />
            </div>
          </div>
        </section>
        <PaCard title="Kampanye & sumber kunjungan"
          sub={`Sesi per UTM dari tracking web, ${trackRangeLabel}.`}>
          {behavior.isError
            ? <p className="an-empty">Metrik perilaku belum terbaca.</p>
            : !beh
              ? <p className="an-empty">Memuat metrik perilaku…</p>
              : <>
                  <AnBars
                    items={beh.byCampaign.slice(0, 8).map((c) =>
                      [campaignLabel(c), c.sessions] as [string, number])}
                    total={beh.sessions}
                    empty="Belum ada kunjungan tercatat pada rentang ini." />
                  {beh.byCampaign.length > 0 && (
                    <PaKv rows={beh.byCampaign.slice(0, 4).map((c) => [
                      campaignLabel(c),
                      `${num(c.pageViews)} pageview · ${num(c.orders)} pesanan`,
                    ] as [string, string])} />
                  )}
                </>}
        </PaCard>
        <PaCard title="Blueprint paling diklik & pencarian"
          sub={`Klik kartu dan kata cari katalog, ${trackRangeLabel}.`}>
          {behavior.isError
            ? <p className="an-empty">Metrik perilaku belum terbaca.</p>
            : !beh
              ? <p className="an-empty">Memuat metrik perilaku…</p>
              : <>
                  <h3 className="an-subhead">Klik kartu blueprint</h3>
                  <AnBars
                    items={beh.topBlueprints.slice(0, 8).map((x) =>
                      [displayName(x.slug) || x.slug, x.n] as [string, number])}
                    total={beh.topBlueprints.reduce((a, x) => a + x.n, 0)}
                    empty="Belum ada klik kartu blueprint tercatat." />
                  <h3 className="an-subhead">Kata cari teratas</h3>
                  <AnBars
                    items={beh.topSearches.slice(0, 8).map((x) =>
                      [x.term, x.n] as [string, number])}
                    total={beh.topSearches.reduce((a, x) => a + x.n, 0)}
                    empty="Belum ada pencarian katalog tercatat." />
                </>}
        </PaCard>
        <PaCard title="Kejadian, lama halaman & scroll"
          sub={`Perilaku tercatat di web Ide Bisnis, ${trackRangeLabel}.`} wide>
          {behavior.isError
            ? <p className="an-empty">Metrik perilaku belum terbaca.</p>
            : !beh
              ? <p className="an-empty">Memuat metrik perilaku…</p>
              : <div className="track-cols">
                  <div>
                    <h3 className="an-subhead">Kejadian teratas</h3>
                    <AnBars
                      items={beh.byEvent.slice(0, 8).map((x) =>
                        [eventLabel(x.event), x.n] as [string, number])}
                      total={beh.totalEvents}
                      empty="Belum ada kejadian tercatat." />
                  </div>
                  <div>
                    <h3 className="an-subhead">Lama aktif per jenis halaman</h3>
                    {beh.dwellByPageType.length === 0
                      ? <p className="an-empty">Belum ada data lama halaman.</p>
                      : <PaKv rows={beh.dwellByPageType.slice(0, 6).map((x) => [
                          dwellLabel(x.pageType),
                          `${dwellTime(x.avgActiveMs)} · scroll ${num(x.avgMaxScrollPct)}% · ${num(x.n)}×`,
                        ] as [string, string])} />}
                    <h3 className="an-subhead">Kedalaman scroll</h3>
                    <AnBars
                      items={beh.scrollDepth.map((x) =>
                        [`${num(x.depth)}% halaman`, x.n] as [string, number])}
                      total={beh.scrollDepth.reduce((a, x) => a + x.n, 0)}
                      empty="Belum ada data scroll." />
                  </div>
                </div>}
        </PaCard>
        <PaCard title="Tren tracking 14 hari"
          sub="Kejadian bagikan, pesanan masuk, dan penjualan terverifikasi per hari." wide>
          <PaTrend labels={shareTrend.labels} series={[
            { label: "Dibagikan", color: "var(--blue)", points: shareTrend.points },
            { label: "Pesanan masuk", color: "var(--amber)", points: orderTrend.points },
            { label: "Terverifikasi", color: "var(--green)", points: verifiedTrend.points },
          ]} />
        </PaCard>
        <PaCard title="Blueprint paling dibagikan"
          sub={`Kejadian bagikan tercatat, ${trackRangeLabel}.`}>
          <AnBars
            items={paGroup(shares, (r) =>
              s(r.item_name).trim() || displayName(r.item_slug) || "Blueprint")}
            total={shares.length}
            empty="Belum ada blueprint dibagikan tercatat pada rentang ini." />
        </PaCard>
        <PaCard title="Kanal, perangkat & sumber"
          sub={`Cara dan perangkat saat membagikan, ${trackRangeLabel}.`}>
          <h3 className="an-subhead">Kanal</h3>
          <AnBars items={paGroup(shares, (r) => channelLabel(r.channel))}
            total={shares.length} empty="Belum ada kanal tercatat." />
          <h3 className="an-subhead">Perangkat</h3>
          <AnBars items={paGroup(shares, (r) => deviceLabel(r.device_type))}
            total={shares.length} empty="Belum ada perangkat tercatat." />
          <h3 className="an-subhead">Aplikasi asal</h3>
          <AnBars items={paGroup(shares, (r) => displayName(r.source_app) || "Tidak diketahui")}
            total={shares.length} empty="Belum ada sumber tercatat." />
        </PaCard>
        <PaCard title="Pendapatan 14 hari" sub="Penjualan terverifikasi per hari." wide>
          <PaTrend labels={trend.labels} money
            series={[{ label: "Pendapatan", color: "var(--green)", points: trend.points }]} />
        </PaCard>
        <PaCard title="Status pesanan" sub="Jumlah dan nilai tiap status.">
          <AnBars items={paGroup(orders, (o) => statusLabel(s(o.status)) || "Lainnya")}
            total={orders.length} empty="Belum ada pesanan." />
          <h3 className="an-subhead">Nilai per status</h3>
          <LpBars items={paGroupMoney(orders, (o) => statusLabel(s(o.status)) || "Lainnya", (o) => n(o.amount))}
            empty="Belum ada nilai pesanan." />
        </PaCard>
        <PaCard title="Blueprint terlaris" sub="Pendapatan terverifikasi per blueprint.">
          <LpBars items={paGroupMoney(verified, (o) => displayName(o.blueprint_slug) || "Blueprint", (o) => n(o.amount))}
            empty="Belum ada penjualan terverifikasi." />
          <h3 className="an-subhead">Jumlah terjual</h3>
          <AnBars items={paGroup(verified, (o) => displayName(o.blueprint_slug) || "Blueprint")}
            total={verified.length} empty="Belum ada penjualan terverifikasi." />
        </PaCard>
        <PaCard title="Paket & metode" sub="Pilihan pembeli yang sudah terverifikasi.">
          <h3 className="an-subhead">Paket</h3>
          <LpBars items={paGroupMoney(verified, (o) => displayName(o.package_key) || "Paket", (o) => n(o.amount))}
            empty="Belum ada penjualan terverifikasi." />
          <h3 className="an-subhead">Metode pembayaran</h3>
          <AnBars items={paGroup(verified, (o) => displayName(o.payment_method) || "Belum dipilih")}
            total={verified.length} empty="Belum ada penjualan terverifikasi." />
        </PaCard>
        <PaCard title="Katalog blueprint" sub="Kelengkapan dan kesehatan katalog.">
          <PaKv rows={[
            ["Tayang", `${num(tayang)} blueprint`],
            ["Draf", `${num(draf)} blueprint`],
            ["Di katalog jualan", `${num(inCatalog)} blueprint`],
            ["Materi gratis", `${num(gratis)} blueprint`],
            ["Sudah pernah terjual", `${num(soldSlugs.size)} blueprint`],
            ["Perlu sinkron", syncIssues ? `${num(syncIssues)} blueprint` : "Tidak ada"],
            ["Promo tercatat", `${num(rows(d, "ide_bisnis_promos").length)} promo`],
            ["Kode terpakai", `${num(redemptions.length)}× dari ${num(codes.length)} kode`],
          ]} />
        </PaCard>
        <PaCard title="Pesanan terbaru" sub="Enam pesanan terakhir yang masuk." wide>
          {recent.length === 0
            ? <p className="an-empty">Belum ada pesanan.</p>
            : recent.map((o) => (
              <button key={s(o.id)} type="button" className="row-item an-row"
                aria-label={`Lihat detail pesanan ${s(o.buyer_name) || "pembeli"}`}
                onClick={() => openOrderDetail(ctx, o)}>
                <span className="qico green"><Icon name="receipt" /></span>
                <span className="row-main">
                  <b>{s(o.buyer_name) || "Pembeli"} · {rp(o.amount)}</b>
                  <span>{displayName(o.blueprint_slug)} · {displayName(o.package_key)} · {fmtDateTime(o.created_at)}</span>
                </span>
                {statusChip(s(o.status))}
              </button>
            ))}
        </PaCard>
      </PaShell>
    );
  }

  const licenses = rows(d, "licenses").filter((l) =>
    s(l.app_type) === appType || s(l.product_id) === s(product.id));
  const activeLicenses = licenses.filter((l) =>
    ["active", "aktif"].includes(s(l.status).toLowerCase()));
  const clients = rows(d, "clients").filter((c) => s(c.app_type) === appType);
  const activeClients = clients.filter((c) =>
    s(c.status) === "aktif" || s(c.license_status) === "aktif");
  const paidClients = clients.filter((c) => n(c.price_paid) > 0);
  const revenue = paSum(paidClients, "price_paid");
  const licenseIds = new Set(licenses.map((l) => s(l.id)));
  const devices = rows(d, "license_devices").filter((x) => licenseIds.has(s(x.license_id)));
  const weekAgo = Date.now() - 7 * 864e5;
  const monthAgo = Date.now() - 30 * 864e5;
  const devicesActive7 = devices.filter((x) => {
    const t = new Date(s(x.last_seen)).getTime();
    return Number.isFinite(t) && t >= weekAgo;
  });
  const devicesQuiet30 = devices.filter((x) => {
    const t = new Date(s(x.last_seen)).getTime();
    return !Number.isFinite(t) || t < monthAgo;
  });
  const expiring30 = activeLicenses.filter((l) => {
    const t = new Date(s(l.expires_at)).getTime();
    return Number.isFinite(t) && t >= Date.now() && t <= Date.now() + 30 * 864e5;
  });
  const expired = licenses.filter((l) => {
    const t = new Date(s(l.expires_at)).getTime();
    return Number.isFinite(t) && t < Date.now();
  });
  const clientsThis = clients.filter((c) => s(c.created_at).slice(0, 7) === thisMonth).length;
  const clientsLast = clients.filter((c) => s(c.created_at).slice(0, 7) === lastMonth).length;
  const licensesThis = licenses.filter((l) => s(l.created_at).slice(0, 7) === thisMonth).length;
  const trendClients = paTrend14(clients, (c) => s(c.created_at));
  const trendLicenses = paTrend14(licenses, (l) => s(l.created_at));
  const referralThis = referralItems.filter((r) =>
    s(r.period_month).slice(0, 7) === thisMonth);
  return (
    <PaShell
      kpis={[
        { label: "Pendapatan tercatat", value: rp(revenue), note: `${num(paidClients.length)} klien tercatat membayar`, color: "var(--green)" },
        { label: "Klien aktif", value: `${num(activeClients.length)} / ${num(clients.length)}`, note: `${paPct(activeClients.length, clients.length)} dari klien tercatat`, color: "var(--accent)" },
        { label: "Lisensi aktif", value: `${num(activeLicenses.length)} / ${num(licenses.length)}`, note: expiring30.length ? `${num(expiring30.length)} berakhir ≤30 hari` : "Tidak ada yang mau berakhir", color: "var(--blue)", tone: expiring30.length ? "warn" : "" },
        { label: "Perangkat aktif 7 hari", value: num(devicesActive7.length), note: `dari ${num(devices.length)} perangkat terdaftar`, color: "var(--amber)" },
      ]}
      mini={[
        ["Rata-rata bayar", paidClients.length ? rp(revenue / paidClients.length) : "—"],
        ["Klien membayar", `${num(paidClients.length)} · ${paPct(paidClients.length, clients.length)}`],
        ["Klien baru bulan ini", `${num(clientsThis)} · ${paDeltaNote(clientsThis, clientsLast, "klien baru")}`],
        ["Lisensi terbit bulan ini", num(licensesThis)],
        ["Perangkat / lisensi aktif", activeLicenses.length ? (devices.length / activeLicenses.length).toFixed(1).replace(".", ",") : "—"],
        ["Item referral sah", num(referralItems.length)],
      ]}
      note="Angka dari klien, lisensi, dan perangkat aplikasi ini di Control. Pembayaran yang belum tercatat pada data klien tidak ikut terhitung."
    >
      <PaCard title="Pertumbuhan 14 hari" sub="Klien baru dan lisensi terbit per hari." wide>
        <PaTrend labels={trendClients.labels} series={[
          { label: "Klien baru", color: "var(--accent)", points: trendClients.points },
          { label: "Lisensi terbit", color: "var(--blue)", points: trendLicenses.points },
        ]} />
      </PaCard>
      <PaCard title="Lisensi" sub="Status dan paket lisensi produk ini.">
        <h3 className="an-subhead">Status lisensi</h3>
        <AnBars items={paGroup(licenses, (l) => statusLabel(s(l.status)) || "Lainnya")}
          total={licenses.length} empty="Belum ada lisensi terbit." />
        <h3 className="an-subhead">Paket lisensi</h3>
        <AnBars items={paGroup(licenses, (l) => titleCase(s(l.plan) || "paket"))}
          total={licenses.length} empty="Belum ada lisensi terbit." />
      </PaCard>
      <PaCard title="Referral & kode" sub="Item TES tidak dihitung.">
        <PaKv rows={[
          ["Item referral sah", `${num(referralItems.length)} item`],
          ["Item bulan ini", `${num(referralThis.length)} item`],
          ["Nilai item referral", rp(paSum(referralItems, "item_price"))],
          ["Kode tersedia", `${num(codes.length)} kode`],
          ["Kode terpakai", `${num(redemptions.length)}×`],
          ["Diskon dari kode", rp(paSum(redemptions, "discount_value"))],
        ]} />
      </PaCard>
      <PaCard title="Perlu perhatian" sub="Yang sebaiknya ditindaklanjuti.">
        <PaKv rows={[
          ["Lisensi berakhir ≤30 hari", expiring30.length ? `${num(expiring30.length)} lisensi` : "Tidak ada"],
          ["Lisensi sudah berakhir", expired.length ? `${num(expired.length)} lisensi` : "Tidak ada"],
          ["Klien belum tercatat membayar", `${num(clients.length - paidClients.length)} klien`],
          ["Perangkat diam >30 hari", devicesQuiet30.length ? `${num(devicesQuiet30.length)} perangkat` : "Tidak ada"],
          ["Kuota transaksi", product.tx_quota === null || product.tx_quota === undefined ? "Belum tercatat" : num(n(product.tx_quota))],
          ["Perangkat terpantau", `${num(devices.length)} perangkat · tanpa batas`],
        ]} />
      </PaCard>
    </PaShell>
  );
}

/* Tab Analitik kartu hardware: posisi harga dan kelengkapan katalog.
   Penjualan hardware belum tercatat di Control, jadi tidak ada
   metrik penjualan yang dikarang. */
function HardwareAnalyticsTab({ ctx, hardware }: { ctx: Ctx; hardware: Row }) {
  const all = arr(siteValue(ctx.data, "hardware")) as Row[];
  const price = n(hardware.price);
  const priced = all.filter((h) => n(h.price) > 0);
  const sameCategory = all.filter((h) =>
    s(h.category) && s(h.category) === s(hardware.category));
  const rank = [...priced].sort((a, b) => n(b.price) - n(a.price))
    .findIndex((h) => (s(hardware.id) && s(h.id) === s(hardware.id)) || s(h.name) === s(hardware.name)) + 1;
  const avgPrice = priced.length ? paSum(priced, "price") / priced.length : 0;
  const avgCategory = sameCategory.filter((h) => n(h.price) > 0).length
    ? paSum(sameCategory, "price") / sameCategory.filter((h) => n(h.price) > 0).length
    : 0;
  const specs = arr(hardware.specs).map(s).filter(Boolean);
  const inBox = arr(hardware.inBox).map(s).filter(Boolean);
  const checks: [string, boolean][] = [
    ["Harga", price > 0],
    ["Kategori", Boolean(s(hardware.category))],
    ["Deskripsi", Boolean(s(hardware.desc))],
    ["Spesifikasi", specs.length > 0],
    ["Isi paket", inBox.length > 0],
    ["Berat", Boolean(s(hardware.weight))],
    ["Dimensi", Boolean(s(hardware.dimensions))],
    ["Label promosi", Boolean(s(hardware.tag))],
  ];
  const complete = checks.filter(([, ok]) => ok).length;
  const diffAvg = avgPrice > 0 && price > 0
    ? `${price >= avgPrice ? "▲" : "▼"} ${Math.abs(Math.round(((price - avgPrice) / avgPrice) * 100))}% dari rata-rata katalog`
    : "Harga belum bisa dibandingkan";
  return (
    <PaShell
      kpis={[
        { label: "Harga jual", value: price > 0 ? rp(price) : "Harga belum ditetapkan", note: diffAvg, color: "var(--green)" },
        { label: "Peringkat harga", value: rank > 0 ? `#${num(rank)} dari ${num(priced.length)}` : "—", note: "1 = termahal di katalog hardware", color: "var(--accent)" },
        { label: "Kelengkapan katalog", value: paPct(complete, checks.length), note: `${num(complete)} dari ${num(checks.length)} keterangan terisi`, color: "var(--blue)", tone: complete < checks.length ? "warn" : "" },
        { label: "Hardware sekategori", value: num(sameCategory.length), note: s(hardware.category) || "Kategori belum diisi", color: "var(--amber)" },
      ]}
      mini={[
        ["Rata-rata harga katalog", avgPrice ? rp(avgPrice) : "—"],
        ["Median harga katalog", paMedian(priced.map((h) => n(h.price))) ? rp(paMedian(priced.map((h) => n(h.price)))) : "—"],
        ["Rata-rata sekategori", avgCategory ? rp(avgCategory) : "—"],
        ["Poin spesifikasi", num(specs.length)],
        ["Isi paket", `${num(inBox.length)} item`],
        ["Label promosi", s(hardware.tag) || "Belum ada"],
      ]}
      note="Penjualan hardware belum tercatat di Control, jadi analitik ini membaca posisi harga, kategori, dan kelengkapan katalognya."
    >
      <PaCard title="Harga hardware sekategori" sub={s(hardware.category) || "Kategori belum diisi."}>
        <LpBars
          items={paGroupMoney(sameCategory, (h) => s(h.name) || "Hardware", (h) => n(h.price))}
          empty="Belum ada harga hardware sekategori." />
      </PaCard>
      <PaCard title="Kelengkapan katalog" sub="Keterangan yang membantu pembeli memutuskan.">
        <PaKv rows={checks.map(([label, ok]) =>
          [label, ok ? "Terisi" : "Belum diisi"] as [string, ReactNode])} />
      </PaCard>
      <PaCard title="Katalog hardware" sub="Jumlah dan rata-rata harga tiap kategori." wide>
        <h3 className="an-subhead">Jumlah per kategori</h3>
        <AnBars items={paGroup(all, (h) => s(h.category) || "Tanpa kategori")}
          total={all.length} empty="Belum ada hardware." />
        <h3 className="an-subhead">Rata-rata harga per kategori</h3>
        <LpBars
          items={paGroup(all.filter((h) => n(h.price) > 0), (h) => s(h.category) || "Tanpa kategori")
            .map(([label, count]) => {
              const list = all.filter((h) =>
                (s(h.category) || "Tanpa kategori") === label && n(h.price) > 0);
              return [label, list.length ? paSum(list, "price") / list.length : 0] as [string, number];
            })
            .filter(([, v]) => v > 0)
            .sort((a, b) => b[1] - a[1])}
          empty="Belum ada harga hardware." />
      </PaCard>
    </PaShell>
  );
}

/* Tab Analitik kartu jasa layanan: ruang lingkup, kategori, dan
   kelengkapan penawaran. Pesanan jasa belum tercatat di Control. */
function ServiceAnalyticsTab({ ctx, service }: { ctx: Ctx; service: Row }) {
  const all = arr(siteValue(ctx.data, "services")) as Row[];
  const scope = s(service.desc).split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const sameCategory = all.filter((x) =>
    s(x.subtitle) && s(x.subtitle) === s(service.subtitle));
  const scopeOf = (x: Row) =>
    s(x.desc).split(/\n+/).map((line) => line.trim()).filter(Boolean).length;
  const avgScope = all.length
    ? all.reduce((a, x) => a + scopeOf(x), 0) / all.length
    : 0;
  const checks: [string, boolean][] = [
    ["Nama layanan", Boolean(s(service.title))],
    ["Kategori", Boolean(s(service.subtitle))],
    ["Ruang lingkup", scope.length > 0],
    ["Ruang lingkup ≥3 poin", scope.length >= 3],
  ];
  const complete = checks.filter(([, ok]) => ok).length;
  return (
    <PaShell
      kpis={[
        { label: "Ruang lingkup", value: scope.length ? `${num(scope.length)} poin` : "Belum dicatat", note: `Rata-rata jasa ${avgScope.toFixed(1).replace(".", ",")} poin`, color: "var(--green)", tone: scope.length ? "" : "warn" },
        { label: "Kelengkapan penawaran", value: paPct(complete, checks.length), note: `${num(complete)} dari ${num(checks.length)} keterangan terisi`, color: "var(--blue)", tone: complete < checks.length ? "warn" : "" },
        { label: "Jasa sekategori", value: num(sameCategory.length), note: s(service.subtitle) || "Kategori belum diisi", color: "var(--accent)" },
        { label: "Total jasa layanan", value: num(all.length), note: "Di katalog jasa Control", color: "var(--amber)" },
      ]}
      mini={[
        ["Kategori", s(service.subtitle) || "Belum diisi"],
        ["Poin terpanjang", scope.length ? `${num(Math.max(...scope.map((line) => line.length)))} karakter` : "—"],
        ["Jasa beruang lingkup", `${num(all.filter((x) => scopeOf(x) > 0).length)} dari ${num(all.length)}`],
        ["Kategori terbanyak", paGroup(all, (x) => s(x.subtitle) || "Tanpa kategori")[0]?.[0] ?? "—"],
        ["Jadwal", "Disepakati bersama"],
        ["Harga", "Sesuai penawaran"],
      ]}
      note="Pesanan jasa layanan belum tercatat di Control, jadi analitik ini membaca ruang lingkup, kategori, dan kelengkapan penawarannya."
    >
      <PaCard title="Ruang lingkup per jasa" sub="Jumlah poin layanan tiap jasa.">
        <AnBars
          items={all.map((x) => [s(x.title) || "Jasa", scopeOf(x)] as [string, number])
            .sort((a, b) => b[1] - a[1])}
          total={all.reduce((a, x) => a + scopeOf(x), 0)}
          empty="Belum ada jasa layanan." />
      </PaCard>
      <PaCard title="Kelengkapan penawaran" sub="Keterangan yang membantu calon klien.">
        <PaKv rows={checks.map(([label, ok]) =>
          [label, ok ? "Terisi" : "Belum diisi"] as [string, ReactNode])} />
        <h3 className="an-subhead">Ruang lingkup jasa ini</h3>
        {scope.length === 0
          ? <p className="an-empty">Ruang lingkup belum dicatat.</p>
          : scope.slice(0, 8).map((line, i) => (
            <div key={i} className="row-item an-row">
              <span className="qico green"><Icon name="check" /></span>
              <span className="row-main"><b style={{ whiteSpace: "normal" }}>{line}</b></span>
            </div>
          ))}
      </PaCard>
      <PaCard title="Katalog jasa" sub="Jumlah jasa tiap kategori." wide>
        <AnBars items={paGroup(all, (x) => s(x.subtitle) || "Tanpa kategori")}
          total={all.length} empty="Belum ada jasa layanan." />
      </PaCard>
    </PaShell>
  );
}

/* Detail hardware & jasa: konsep modal detail klien (avatar inisial,
   kartu ringkasan chip + statistik, kartu info dua kolom), isi dihitung
   ulang dari data terbaru setiap render. Tanpa tombol Ubah di footer
   (keputusan pemilik 13 Des 2026): semua isi langsung diedit di
   barisnya dan tersimpan ke katalog Supabase yang sama. */
/* Foto & galeri hardware: field image + gallery (daftar URL) di
   site_content.hardware, bentuk persis yang dibaca Company.
   Unggahan masuk Cloudinary company/produk, alamatnya di database. */
function HardwareGalleryEditor({ hardware, saveField }: {
  hardware: Row;
  saveField: (key: string, value: unknown, label: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [linkDraft, setLinkDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [overlay, setOverlay] = useState<{ src: string; title: string } | null>(null);
  const name = s(hardware.name).trim() || "Hardware";
  const image = s(hardware.image).trim();
  const gallery = arr(hardware.gallery).map(s).map((x) => x.trim())
    .filter((x) => /^https?:\/\//.test(x));
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try { await action(); } catch (error) {
      pushToast("error", error instanceof Error ? error.message : "Foto hardware belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  const addPhoto = (url: string) => run(async () => {
    if (gallery.includes(url)) throw new Error("Foto itu sudah ada di galeri hardware ini.");
    const base = gallery.length === 0 && image && image !== url ? [image] : gallery;
    await saveField("gallery", [...base, url], "Foto galeri hardware");
    if (!image) await saveField("image", url, "Foto utama hardware");
  });
  const move = (index: number, dir: -1 | 1) => run(async () => {
    const next = [...gallery];
    [next[index + dir], next[index]] = [next[index]!, next[index + dir]!];
    await saveField("gallery", next, `Foto ${index + 1} hardware`);
  });
  return (
    <section className="cd-card cd-card-wide">
      <h3>Foto &amp; galeri</h3>
      {gallery.length === 0 && !image && (
        <p className="visi-misi-empty">
          Belum ada foto. Unggah foto pertama, otomatis jadi foto utama dan masuk galeri.
        </p>
      )}
      {gallery.length === 0 && image && (
        <p className="visi-misi-empty">
          Galeri masih kosong, Company menampilkan foto utama saja.
          Foto pertama yang ditambah membuat foto utama ikut masuk galeri.
        </p>
      )}
      <div className="project-gallery-grid">
        {(gallery.length ? gallery : image ? [image] : []).map((url, index) => {
          const isMain = image !== "" && image === url;
          return (
            <div className="project-gallery-item" key={`${url}-${index}`}>
              <button
                type="button" className="project-gallery-thumb" aria-haspopup="dialog"
                aria-label={`Lihat foto ${index + 1} ${name} ukuran asli`}
                onClick={() => setOverlay({ src: url, title: `${name} — foto ${index + 1}` })}
              >
                <img src={url} alt={`${name} — foto ${index + 1}`} loading="lazy" />
              </button>
              <div className="project-gallery-meta">
                <span className="chip grey">Foto {index + 1}</span>
                {isMain && <span className="chip green">Foto utama</span>}
              </div>
              {gallery.length > 0 && (
                <div className="project-gallery-actions">
                  <button type="button" className="mini-btn" disabled={busy || index === 0}
                    aria-label={`Naikkan foto ${index + 1}`} onClick={() => void move(index, -1)}>
                    Naik
                  </button>
                  <button type="button" className="mini-btn" disabled={busy || index === gallery.length - 1}
                    aria-label={`Turunkan foto ${index + 1}`} onClick={() => void move(index, 1)}>
                    Turun
                  </button>
                  {!isMain && (
                    <button type="button" className="mini-btn" disabled={busy}
                      onClick={() => void run(() => saveField("image", url, "Foto utama hardware"))}>
                      Jadikan utama
                    </button>
                  )}
                  {confirmDelete === index ? (
                    <span className="payment-confirm">
                      Hapus foto ini?
                      <button type="button" className="btn danger small" disabled={busy}
                        onClick={() => { setConfirmDelete(null); void run(async () => {
                          await saveField("gallery", gallery.filter((_, i) => i !== index), `Foto ${index + 1} hardware`);
                          if (isMain) {
                            const rest = gallery.filter((_, i) => i !== index);
                            await saveField("image", rest[0] ?? "", "Foto utama hardware");
                          }
                        }); }}>
                        Ya, hapus
                      </button>
                      <button type="button" className="btn ghost small" disabled={busy}
                        onClick={() => setConfirmDelete(null)}>
                        Batal
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="mini-btn danger" disabled={busy}
                      aria-label={`Hapus foto ${index + 1}`} onClick={() => setConfirmDelete(index)}>
                      Hapus
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="project-gallery-add">
        <CustomFileInput
          ariaLabel={`Unggah foto ${name}`}
          accept="image/png,image/jpeg,image/webp"
          file={file}
          disabled={busy}
          buttonLabel={busy ? "Mengunggah…" : "Unggah foto"}
          onChange={(nextFile) => {
            setFile(nextFile);
            if (!nextFile) return;
            void run(async () => {
              const uploaded = await api.uploadHardwarePhoto(nextFile, name, gallery.length + 1);
              await addPhoto(uploaded.url);
            }).finally(() => setFile(null));
          }}
        />
        <div className="project-gallery-link">
          <CustomTextInput
            className="form-input"
            aria-label={`Tautan foto ${name}`}
            value={linkDraft}
            placeholder="Atau tempel tautan foto Cloudinary https://…"
            inputMode="url"
            autoComplete="off"
            disabled={busy}
            onChange={(e) => setLinkDraft(e.target.value)}
          />
          <button
            type="button" className="mini-btn" disabled={busy || !linkDraft.trim()}
            onClick={() => {
              const url = linkDraft.trim();
              let valid = false;
              try { valid = new URL(url).protocol === "https:"; } catch { valid = false; }
              if (!valid) {
                pushToast("error", "Tautan foto harus alamat https yang valid.");
                return;
              }
              void addPhoto(url).then(() => setLinkDraft(""));
            }}
          >
            Tambah dari tautan
          </button>
        </div>
      </div>
      {overlay && (
        <ImageOriginalOverlay title={overlay.title} src={overlay.src} onClose={() => setOverlay(null)} />
      )}
    </section>
  );
}

function openHardwareDetail(ctx: Ctx, hardware: Row) {
  ctx.open({
    title: s(hardware.name), sub: hardwareCategoryLabel(hardware.category) || "Hardware",
    icon: "box", tone: "amber", wide: true, body: null,
    render: (fresh) => {
      const h = (arr(siteValue(fresh.data, "hardware")) as Row[])
        .find((x) => (s(hardware.id) && s(x.id) === s(hardware.id)) || s(x.name) === s(hardware.name))
        ?? hardware;
      const specs = arr(h.specs).map(s).filter(Boolean);
      const inBox = arr(h.inBox).map(s).filter(Boolean);
      const saveField = async (key: string, value: unknown, label: string) => {
        if (!s(h.id)) throw new Error("Hardware ini belum punya kode data, jadi belum bisa diubah dari sini.");
        await api.saveCrudRecord({
          entity: "hardware",
          externalId: s(h.id),
          origin: crudOrigin(h),
          data: { ...h, [key]: value },
        });
        await fresh.refresh();
        pushToast("success", `${label} tersimpan.`);
      };
      const editText = (
        key: string, label: string,
        opts: { emptyLabel?: string; placeholder?: string; multiline?: boolean } = {},
      ) => (
        <InlineEditText
          key={`${key}:${s(h[key])}`}
          value={s(h[key])}
          emptyLabel={opts.emptyLabel ?? "Belum tercatat"}
          placeholder={opts.placeholder}
          ariaLabel={label}
          multiline={opts.multiline}
          collapseSpaces={!opts.multiline}
          onSave={(next) => saveField(key, next || null, label)}
        />
      );
      const editLines = (key: "specs" | "inBox", label: string) => (
        <InlineEditText
          key={`${key}:${arr(h[key]).map(s).join("\n")}`}
          value={arr(h[key]).map(s).filter(Boolean).join("\n")}
          emptyLabel="Belum dicatat — klik untuk mengisi, satu poin per baris"
          placeholder={"Satu poin per baris"}
          ariaLabel={label}
          multiline
          collapseSpaces={false}
          onSave={(next) => saveField(
            key,
            next.split("\n").map((x) => x.trim()).filter(Boolean),
            label,
          )}
        />
      );
      return {
        title: s(h.name) || "Hardware",
        sub: hardwareCategoryLabel(h.category) || "Hardware",
        avatarText: initials(s(h.name) || "Hardware"),
        avatarTone: "amber",
        body: (
          <div className="cd">
            <DetailSummary
              chips={(
                <>
                  {s(h.tag) && <span className="chip amber">{s(h.tag)}</span>}
                  {s(h.category) && <span className="chip grey">{hardwareCategoryLabel(h.category)}</span>}
                  <span className="chip blue">Hardware</span>
                </>
              )}
              stats={[
                ["Harga", hardwarePriceDisplay(h), n(h.price) > 0 ? (s(h.tag) || undefined) : "Harga belum ditetapkan"],
                ["Kategori", hardwareCategoryLabel(h.category) || "—", undefined],
                ["Spesifikasi", `${specs.length} poin`, specs.length === 0 ? "Belum dicatat" : undefined],
                ["Isi paket", `${inBox.length} item`, inBox.length === 0 ? "Belum dicatat" : undefined],
              ]}
            />
            <SheetTabs
              className="cd-tabs"
              ariaLabel="Tab detail hardware"
              tabs={[
                {
                  id: "ringkasan", label: "Ringkasan",
                  content: (
                    <>
            <div className="cd-info-grid">
              <CdInfoCard
                title="Harga & ukuran"
                rows={[
                  ["Harga", (
                    <InlineEditText
                      key={`price:${s(h.price)}`}
                      value={h.price === null || h.price === undefined ? "" : s(h.price)}
                      display={n(h.price) > 0 ? rp(h.price) : undefined}
                      emptyLabel="Harga belum ditetapkan"
                      placeholder="Kosong = harga belum ditetapkan"
                      ariaLabel="Harga hardware"
                      inputMode="numeric"
                      onSave={async (next) => {
                        const value = next.replace(/[^\d]/g, "");
                        await saveField("price", value && Number(value) > 0 ? Number(value) : null, "Harga hardware");
                      }}
                    />
                  )],
                  ["Berat", editText("weight", "Berat hardware")],
                  ["Dimensi", editText("dimensions", "Dimensi hardware")],
                  ["Label promosi", editText("tag", "Label promosi hardware", { emptyLabel: "—" })],
                ]}
              />
              <CdInfoCard
                title="Identitas"
                rows={[
                  ["Nama hardware", (
                    <InlineEditText
                      key={`name:${s(h.name)}`}
                      value={s(h.name)}
                      emptyLabel="Nama belum diisi"
                      ariaLabel="Nama hardware"
                      onSave={async (next) => {
                        if (!next) throw new Error("Nama hardware wajib diisi.");
                        await saveField("name", next, "Nama hardware");
                      }}
                    />
                  )],
                  ["Kategori", (
                    <CustomSelect
                      ariaLabel="Kategori hardware"
                      value={s(h.category).trim().toUpperCase()}
                      options={HARDWARE_CATEGORY_OPTIONS}
                      placeholder="Pilih kategori"
                      onChange={(next) => {
                        void saveField("category", next, "Kategori hardware")
                          .catch((error: unknown) => pushToast("error",
                            error instanceof Error ? error.message : "Kategori belum bisa disimpan."));
                      }}
                    />
                  )],
                  ["Spesifikasi tercatat", `${specs.length} poin`],
                  ["Isi paket tercatat", `${inBox.length} item`],
                ]}
              />
              <section className="cd-card">
                <h3>Tentang hardware</h3>
                {editText("desc", "Deskripsi hardware", {
                  emptyLabel: "Deskripsi belum dicatat — klik untuk mengisi",
                  placeholder: "Untuk siapa dan kegunaannya",
                  multiline: true,
                })}
              </section>
              <section className="cd-card">
                <h3>Ulasan / cerita produk</h3>
                {editText("review", "Ulasan hardware", {
                  emptyLabel: "Ulasan belum dicatat — klik untuk mengisi",
                  placeholder: "Kenapa hardware ini layak dipilih, untuk usaha apa",
                  multiline: true,
                })}
              </section>
              <HardwareGalleryEditor hardware={h} saveField={saveField} />
              <section className="cd-card">
                <h3>Toko online</h3>
                <CustomSwitch label="Tayang di toko online" checked={h.tayangToko === true}
                  onChange={(v) => void saveField("tayangToko", v, "Tayang toko online")
                    .catch((error: unknown) => pushToast("error",
                      error instanceof Error ? error.message : "Belum bisa disimpan."))} />
                <div className="cd-info-rows">
                  <div><span>Garansi (bulan)</span>{editText("garansiBulan", "Garansi hardware", { emptyLabel: "Belum diatur" })}</div>
                  <div><span>Berat kirim (gram)</span>{editText("beratGram", "Berat kirim hardware", { emptyLabel: "Belum diatur" })}</div>
                  <div><span>Kompatibel aplikasi</span>{editText("kompatibelApp", "Kompatibilitas aplikasi hardware", { emptyLabel: "cth. Kaki Lima, SIBOS" })}</div>
                  <div><span>Driver terkait (ID Download Center)</span>{editText("driverDownloadId", "Driver terkait hardware", { emptyLabel: "Belum ditautkan" })}</div>
                  <div><span>Manual terkait (ID Download Center)</span>{editText("manualDownloadId", "Manual terkait hardware", { emptyLabel: "Belum ditautkan" })}</div>
                  <div><span>Stok gudang</span><span>Diatur di stok hardware; stok varian habis = tombol beli mati di toko</span></div>
                  <div><span>Unit &amp; garansi</span><span>Nomor seri dicatat per unit terjual, masa garansi mengikuti garansi produk ini</span></div>
                </div>
                <div className="cd-info-rows">
                  <div><span>Varian (label | harga | stok, satu per baris)</span>
                    <InlineEditText
                      key={`varian:${JSON.stringify(h.varian ?? [])}`}
                      value={arr(h.varian).map((v) => {
                        const row = (v && typeof v === "object" ? v : {}) as Row;
                        return `${s(row.label)} | ${row.harga == null ? "" : s(row.harga)} | ${row.stok == null ? "" : s(row.stok)}`;
                      }).join("\n")}
                      emptyLabel="Belum ada varian — klik untuk mengisi"
                      placeholder={"Standar |  | 10"}
                      ariaLabel="Varian hardware"
                      multiline
                      collapseSpaces={false}
                      onSave={(next) => saveField("varian",
                        next.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
                          const [label, harga, stok] = line.split("|").map((x) => x.trim());
                          return {
                            id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
                            label,
                            harga: harga ? n(harga) : null,
                            stok: stok ? n(stok) : null,
                          };
                        }), "Varian hardware")}
                    />
                  </div>
                </div>
                <p className="cd-note">Prinsipnya seperti Ide Bisnis: pilih varian, checkout QRIS/transfer dengan kode unik, unggah bukti bayar, admin verifikasi, baru dikirim. Harga varian hanya diubah atas perintah Amin.</p>
              </section>
              <section className="cd-card">
                <h3>Spesifikasi</h3>
                {editLines("specs", "Spesifikasi hardware")}
              </section>
              <section className="cd-card cd-card-wide">
                <h3>Isi paket</h3>
                {editLines("inBox", "Isi paket hardware")}
              </section>
            </div>
            <p className="cd-note">
              Foto, harga, ulasan, spesifikasi, dan isi paket mengikuti katalog hardware yang tayang di Company.
            </p>
                    </>
                  ),
                },
                {
                  id: "analitik", label: "Analitik",
                  content: <HardwareAnalyticsTab ctx={fresh} hardware={h} />,
                },
              ]}
              /* Hapus di footer menyesuaikan tab: hanya Ringkasan. */
              footerForTab={(tabId) => (tabId === "ringkasan" ? (
                <DetailDeleteButton
                  ctx={fresh}
                  config={hardwareConfig()}
                  row={h}
                  label="Hapus hardware dari katalog"
                  confirmText={`Hapus ${s(h.name) || "hardware ini"} dari katalog?`}
                />
              ) : null)}
            />
          </div>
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
      const saveField = async (key: string, value: unknown, label: string) => {
        if (!s(x.id)) throw new Error("Jasa layanan ini belum punya kode data, jadi belum bisa diubah dari sini.");
        await api.saveCrudRecord({
          entity: "service",
          externalId: s(x.id),
          origin: crudOrigin(x),
          data: { ...x, [key]: value },
        });
        await fresh.refresh();
        pushToast("success", `${label} tersimpan.`);
      };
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
            <SheetTabs
              className="cd-tabs"
              ariaLabel="Tab detail jasa layanan"
              tabs={[
                {
                  id: "ringkasan", label: "Ringkasan",
                  content: (
                    <>
            <div className="cd-info-grid">
              <CdInfoCard
                title="Identitas layanan"
                rows={[
                  ["Nama layanan", (
                    <InlineEditText
                      key={`title:${s(x.title)}`}
                      value={s(x.title)}
                      emptyLabel="Nama belum diisi"
                      ariaLabel="Nama layanan"
                      onSave={async (next) => {
                        if (!next) throw new Error("Nama layanan wajib diisi.");
                        await saveField("title", next, "Nama layanan");
                      }}
                    />
                  )],
                  ["Kategori layanan", (
                    <InlineEditText
                      key={`subtitle:${s(x.subtitle)}`}
                      value={s(x.subtitle)}
                      emptyLabel="—"
                      ariaLabel="Kategori layanan"
                      onSave={(next) => saveField("subtitle", next || null, "Kategori layanan")}
                    />
                  )],
                ]}
              />
              <CdInfoCard
                title="Jadwal"
                rows={[
                  ["Pelaksanaan", "Disepakati bersama klien"],
                  ["Ruang lingkup tercatat", scope.length > 0 ? `${scope.length} poin` : "Belum dicatat"],
                ]}
              />
              <section className="cd-card cd-card-wide">
                <h3>Ruang lingkup layanan</h3>
                <InlineEditText
                  key={`desc:${s(x.desc)}`}
                  value={s(x.desc)}
                  emptyLabel="Ruang lingkup belum dicatat — klik untuk mengisi"
                  placeholder="Satu poin layanan per baris"
                  ariaLabel="Ruang lingkup layanan"
                  multiline
                  collapseSpaces={false}
                  onSave={async (next) => {
                    if (!next) throw new Error("Ruang lingkup layanan wajib diisi.");
                    await saveField("desc", next, "Ruang lingkup layanan");
                  }}
                />
              </section>
            </div>
            <p className="cd-note">
              Ruang lingkup layanan mengikuti penawaran yang tayang. Jadwal
              pelaksanaan disepakati bersama klien.
            </p>
                    </>
                  ),
                },
                {
                  id: "analitik", label: "Analitik",
                  content: <ServiceAnalyticsTab ctx={fresh} service={x} />,
                },
              ]}
              /* Hapus di footer menyesuaikan tab: hanya Ringkasan. */
              footerForTab={(tabId) => (tabId === "ringkasan" ? (
                <DetailDeleteButton
                  ctx={fresh}
                  config={serviceConfig()}
                  row={x}
                  label="Hapus jasa layanan"
                  confirmText={`Hapus ${s(x.title) || "jasa layanan ini"}?`}
                />
              ) : null)}
            />
          </div>
        ),
      };
    },
  });
}

/* ---------- Request katalog mitra ----------
   Request produk/layanan/aplikasi yang belum ada di katalog,
   dikirim dari katalog mitra ke tabel Supabase product_requests
   yang sama (publik hanya INSERT lewat RLS; admin membaca dan
   mengubah status lewat proxy /api/rest). Tidak ada tabel/snapshot
   tandingan: daftar, badge, dan antrean Analitik membaca baris ini.
   Status persis check constraint database; "selesai" adalah status
   akhir disetujui/selesai. */
const PRODUCT_REQUEST_STATUSES: { value: string; label: string }[] = [
  { value: "baru", label: "Baru" },
  { value: "ditinjau", label: "Ditinjau" },
  { value: "dihubungi", label: "Dihubungi" },
  { value: "selesai", label: "Disetujui / Selesai" },
  { value: "ditolak", label: "Ditolak" },
  { value: "spam", label: "Spam" },
];
const requestJenisLabel = (r: Row): string => titleCase(s(r.jenis) || "produk");
const requestJenisTone = (r: Row): string =>
  s(r.jenis) === "layanan" ? "green" : s(r.jenis) === "aplikasi" ? "blue" : "orange";
const requestWaHref = (r: Row): string => {
  let digits = s(r.whatsapp).replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  if (digits.length < 9) return "";
  const text = `Halo ${s(r.nama) || "Kak"}, terima kasih sudah mengirim request ${requestJenisLabel(r).toLowerCase()} "${s(r.nama_kebutuhan)}" lewat katalog Kasir Solo. Kami tindak lanjuti ya.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

function ProductRequestDetail({ ctx, request: r }: { ctx: Ctx; request: Row }) {
  const [busy, setBusy] = useState("");
  const status = s(r.status) || "baru";
  const waHref = requestWaHref(r);
  const changeStatus = async (next: string, label: string) => {
    if (busy || next === status) return;
    setBusy(next);
    try {
      await api.setProductRequestStatus({ id: s(r.id), status: next });
      await ctx.refresh();
      pushToast("success", `Request ditandai ${label}.`);
    } catch (e) {
      pushToast("error", userErrorMessage(e, "Status request belum bisa diubah. Coba lagi sebentar lagi."));
    } finally {
      setBusy("");
    }
  };
  return (
    <div className="cd">
      <DetailSummary
        chips={(
          <>
            <span className={`chip ${requestJenisTone(r)}`}>{requestJenisLabel(r)}</span>
            {statusChip(status)}
            {s(r.kode_referral) && <span className="chip grey">Kode {s(r.kode_referral)}</span>}
          </>
        )}
        stats={[
          ["Jenis", requestJenisLabel(r), undefined],
          ["Anggaran", s(r.anggaran) || "Belum diisi", undefined],
          ["Masuk", fmtDate(r.created_at), fmtDateTime(r.created_at)],
          ["Status", statusLabel(status), s(r.updated_at) ? `Diperbarui ${fmtDateTime(r.updated_at)}` : undefined],
        ]}
      />
      <div className="cd-info-grid">
        <CdInfoCard
          title="Kebutuhan"
          rows={[
            ["Jenis", requestJenisLabel(r)],
            ["Nama kebutuhan", s(r.nama_kebutuhan) || "—"],
            ["Anggaran", s(r.anggaran) || "Belum diisi"],
            ["Kode referral", s(r.kode_referral) || "—"],
          ]}
        />
        <CdInfoCard
          title="Peminta"
          rows={[
            ["Nama", s(r.nama) || "—"],
            ["WhatsApp", s(r.whatsapp) || "—"],
            ["Masuk", fmtDateTime(r.created_at)],
            ["Diperbarui", fmtDateTime(r.updated_at)],
          ]}
        />
        <section className="cd-card cd-card-wide">
          <h3>Cerita kebutuhan</h3>
          <p style={{ margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.6, fontSize: 14 }}>
            {s(r.cerita) || "—"}
          </p>
        </section>
      </div>
      <p className="cd-note">
        Request ini masuk dari katalog mitra. Ubah statusnya lewat tombol
        di bawah sesudah ditinjau atau pemintanya dihubungi.
      </p>
      <SheetFooter>
        {waHref && (
          <a className="btn ghost" href={waHref} target="_blank" rel="noreferrer">
            <Icon name="wa" size={17} /> Chat WhatsApp
          </a>
        )}
        <span className="spacer" />
        {PRODUCT_REQUEST_STATUSES.filter((x) => x.value !== status).map((x) => (
          <button
            key={x.value}
            type="button"
            className={`btn ${x.value === "selesai" ? "" : x.value === "ditolak" || x.value === "spam" ? "danger" : "ghost"}`}
            disabled={Boolean(busy)}
            onClick={() => void changeStatus(x.value, x.label)}
          >
            {busy === x.value ? "Menyimpan…" : x.label}
          </button>
        ))}
      </SheetFooter>
    </div>
  );
}

function openProductRequest(ctx: Ctx, request: Row) {
  ctx.open({
    title: s(request.nama_kebutuhan) || "Request katalog",
    sub: `${requestJenisLabel(request)} · ${s(request.nama) || "Peminta"}`,
    icon: "kontak", tone: "amber", wide: true, footerSlot: true, body: null,
    render: (fresh) => {
      const r = freshRow(fresh, "product_requests", request);
      return {
        title: s(r.nama_kebutuhan) || "Request katalog",
        sub: `${requestJenisLabel(r)} · ${s(r.nama) || "Peminta"}`,
        avatarText: initials(s(r.nama) || "Request"),
        avatarTone: "amber",
        body: <ProductRequestDetail ctx={fresh} request={r} />,
      };
    },
  });
}

function ProductRequestsTab({ ctx, q }: { ctx: Ctx; q: string }) {
  const [filter, setFilter] = useState("semua");
  const requests = [...rows(ctx.data, "product_requests")]
    .sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)));
  const countOf = (status: string) =>
    requests.filter((r) => (s(r.status) || "baru") === status).length;
  const needle = q.trim().toLowerCase();
  const found = requests.filter((r) => {
    if (filter !== "semua" && (s(r.status) || "baru") !== filter) return false;
    if (!needle) return true;
    return [
      s(r.nama_kebutuhan), s(r.cerita), s(r.nama), s(r.whatsapp),
      requestJenisLabel(r), s(r.anggaran), s(r.kode_referral),
      statusLabel(s(r.status) || "baru"),
    ].join(" ").toLowerCase().includes(needle);
  });
  return (
    <>
      <div className="seg request-filter" role="group" aria-label="Saring status request">
        <button type="button" className={filter === "semua" ? "on" : ""} onClick={() => setFilter("semua")}>
          Semua · {requests.length}
        </button>
        {PRODUCT_REQUEST_STATUSES.map((x) => (
          <button
            key={x.value}
            type="button"
            className={filter === x.value ? "on" : ""}
            onClick={() => setFilter(x.value)}
          >
            {x.value === "selesai" ? "Selesai" : x.label} · {countOf(x.value)}
          </button>
        ))}
      </div>
      {requests.length === 0
        ? <Empty title="Belum ada request masuk" text="Request produk, layanan, atau aplikasi dari katalog mitra akan tampil di sini untuk ditinjau dan ditindaklanjuti." />
        : found.length === 0
          ? <Empty title="Tidak ada request yang cocok" text="Coba status atau kata kunci lain, atau kosongkan pencarian untuk melihat semua request." />
          : (
            <Paged key={`${filter}-${q}`} items={found} label="request katalog mitra">
              {(pageItems) => (
                <div className="prod-grid request-grid">
                  {pageItems.map((r) => (
                    <button key={s(r.id)} className="prod" onClick={() => openProductRequest(ctx, r)}>
                      <div className="request-chips">
                        <span className={`chip ${requestJenisTone(r)}`}>{requestJenisLabel(r)}</span>
                        {statusChip(s(r.status) || "baru")}
                      </div>
                      <h3>{s(r.nama_kebutuhan) || "Kebutuhan belum diberi nama"}</h3>
                      <p>{s(r.cerita) || "—"}</p>
                      <div className="request-meta">
                        {s(r.nama) || "Peminta"}{s(r.whatsapp) ? ` · ${s(r.whatsapp)}` : ""}
                      </div>
                      <div className="price">
                        {s(r.anggaran) || "Anggaran belum diisi"}
                        <s>{fmtDate(r.created_at)}</s>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Paged>
          )}
    </>
  );
}

/* ---------- Pembagian produk & blueprint ----------
   Pemantauan kejadian bagikan dari satu sumber Supabase
   product_share_events. Aplikasi pencatat menulis lewat RPC
   record_product_share; halaman ini hanya membaca. Nama item,
   pembagi, dan kode referral adalah snapshot server saat kejadian,
   dengan cadangan nama akun/mitra terbaru bila snapshot kosong. */
const shareChannelLabel = (v: unknown): string => {
  switch (s(v).toLowerCase()) {
    case "whatsapp": return "WhatsApp";
    case "telegram": return "Telegram";
    case "facebook": return "Facebook";
    case "x": return "X";
    case "copy_link": return "Salin tautan";
    case "native_share": return "Bagikan lewat perangkat";
    default: return "Lainnya";
  }
};
const shareDeviceLabel = (v: unknown): string => {
  switch (s(v).toLowerCase()) {
    case "hp": return "HP";
    case "tablet": return "Tablet";
    case "desktop": return "Desktop";
    default: return "Perangkat tidak diketahui";
  }
};

function Pembagian({ ctx }: { ctx: Ctx }) {
  const [type, setType] = useState<"semua" | "blueprint" | "product">("semua");
  const [range, setRange] = useState<7 | 30 | 90 | 0>(30);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const d = ctx.data;
  const events = [...rows(d, "product_share_events")]
    .sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)));
  const capped = events.length >= 5000;

  const identityName = new Map(
    rows(d, "global_identities").map((r) => [s(r.id), s(r.display_name).trim()]),
  );
  const partnerByGid = new Map<string, Row>();
  const partnerByCode = new Map<string, Row>();
  for (const p of rows(d, "referral_partners")) {
    if (s(p.global_identity_id)) partnerByGid.set(s(p.global_identity_id), p);
    if (s(p.code)) partnerByCode.set(s(p.code).toUpperCase(), p);
  }
  const sharerName = (r: Row): string => {
    const gid = s(r.sharer_gid);
    const code = s(r.referral_code).toUpperCase();
    return s(r.sharer_name).trim()
      || (gid ? identityName.get(gid) ?? "" : "")
      || s(partnerByGid.get(gid)?.nama).trim()
      || s(partnerByCode.get(code)?.nama).trim()
      || (gid || code ? "Pembagi terdaftar" : "Tamu");
  };
  const itemName = (r: Row): string =>
    s(r.item_name).trim() || displayName(r.item_slug) || "Tanpa nama";
  const itemKind = (r: Row): string =>
    s(r.item_type) === "blueprint" ? "Blueprint" : "Produk";

  const since = range === 0 ? 0 : Date.now() - range * 864e5;
  const needle = q.trim().toLowerCase();
  const found = events.filter((r) => {
    if (type !== "semua" && s(r.item_type) !== type) return false;
    const at = new Date(s(r.created_at)).getTime();
    if (since > 0 && (!Number.isFinite(at) || at < since)) return false;
    if (!needle) return true;
    return [
      itemName(r), s(r.item_slug), itemKind(r), sharerName(r),
      s(r.referral_code), shareChannelLabel(r.channel),
      shareDeviceLabel(r.device_type), s(r.os_name), s(r.browser_name),
      s(r.source_app),
    ].join(" ").toLowerCase().includes(needle);
  });

  const group = (
    list: Row[],
    key: (r: Row) => string,
    label: (r: Row) => string,
    sub?: (r: Row) => string,
  ) => {
    const map = new Map<string, { label: string; sub: string; count: number; latest: string }>();
    for (const r of list) {
      const k = key(r);
      const current = map.get(k);
      if (current) current.count += 1;
      else map.set(k, {
        label: label(r), sub: sub?.(r) ?? "", count: 1, latest: s(r.created_at),
      });
    }
    return [...map.values()].sort((a, b) =>
      b.count - a.count || b.latest.localeCompare(a.latest));
  };

  const topItems = group(
    found,
    (r) => `${s(r.item_type)}:${s(r.item_slug)}`,
    itemName,
    (r) => `${itemKind(r)} · ${s(r.item_slug)}`,
  );
  const topSharers = group(
    found,
    (r) => s(r.sharer_gid) || (s(r.referral_code)
      ? `kode:${s(r.referral_code).toUpperCase()}` : "tamu"),
    sharerName,
    (r) => s(r.referral_code) ? `Kode ${s(r.referral_code)}` : "Tanpa kode referral",
  );
  const byChannel = group(found, (r) => s(r.channel), (r) => shareChannelLabel(r.channel));
  const byDevice = group(found, (r) => s(r.device_type), (r) => shareDeviceLabel(r.device_type));
  const byOs = group(found, (r) => s(r.os_name) || "Tidak diketahui", (r) => s(r.os_name) || "Tidak diketahui");
  const byBrowser = group(found, (r) => s(r.browser_name) || "Tidak diketahui", (r) => s(r.browser_name) || "Tidak diketahui");
  const registeredSharers = new Set(
    found.map((r) => s(r.sharer_gid) || s(r.referral_code).toUpperCase()).filter(Boolean),
  ).size;
  const guestShares = found.filter((r) => !s(r.sharer_gid) && !s(r.referral_code)).length;
  const rangeLabel = range === 0 ? "semua waktu" : `${range} hari terakhir`;

  const reload = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await ctx.refresh(controlMenuUnits("pembagian"));
      pushToast("success", "Data pembagian sudah dimuat ulang.");
    } catch (e) {
      pushToast("error", userErrorMessage(e, "Data pembagian belum bisa dimuat ulang. Coba lagi sebentar lagi."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="an share-monitor">
      <SearchAddActions
        searchLabel="Cari pembagian"
        placeholder="Cari produk, blueprint, pembagi, kode, kanal, atau perangkat…"
        value={q}
        onChange={setQ}
        hideAdd
      >
        <div className="seg" role="group" aria-label="Saring jenis yang dibagikan">
          <button type="button" className={type === "semua" ? "on" : ""} onClick={() => setType("semua")}>Semua</button>
          <button type="button" className={type === "blueprint" ? "on" : ""} onClick={() => setType("blueprint")}>Blueprint</button>
          <button type="button" className={type === "product" ? "on" : ""} onClick={() => setType("product")}>Produk</button>
        </div>
        <div className="seg" role="group" aria-label="Saring rentang waktu pembagian">
          {([7, 30, 90, 0] as const).map((days) => (
            <button key={days} type="button" className={range === days ? "on" : ""}
              onClick={() => setRange(days)}>
              {days === 0 ? "Semua waktu" : `${days} hari`}
            </button>
          ))}
        </div>
        <button type="button" className="btn ghost" disabled={busy} onClick={() => void reload()}>
          <Icon name="restore" size={17} /> {busy ? "Memuat…" : "Muat ulang"}
        </button>
      </SearchAddActions>

      <div className="an-kpis">
        <div className="kpi an-kpi" style={{ "--kpi-c": "var(--accent)" } as React.CSSProperties}>
          <div className="k-label"><span className="k-dot" />Total dibagikan</div>
          <div className="k-num">{num(found.length)}×</div>
          <span className="k-note info">{rangeLabel}{capped ? " · 5.000 terbaru" : ""}</span>
        </div>
        <div className="kpi an-kpi" style={{ "--kpi-c": "var(--blue)" } as React.CSSProperties}>
          <div className="k-label"><span className="k-dot" />Produk & blueprint</div>
          <div className="k-num">{num(topItems.length)}</div>
          <span className="k-note info">{topItems[0] ? `Teratas: ${topItems[0].label}` : "Belum ada data"}</span>
        </div>
        <div className="kpi an-kpi" style={{ "--kpi-c": "var(--green)" } as React.CSSProperties}>
          <div className="k-label"><span className="k-dot" />Pembagi terdaftar</div>
          <div className="k-num">{num(registeredSharers)}</div>
          <span className="k-note info">{num(guestShares)}× dari tamu</span>
        </div>
        <div className="kpi an-kpi" style={{ "--kpi-c": "var(--amber)" } as React.CSSProperties}>
          <div className="k-label"><span className="k-dot" />Kanal teratas</div>
          <div className="k-num share-kpi-text">{byChannel[0]?.label ?? "—"}</div>
          <span className="k-note info">{byChannel[0] ? `${num(byChannel[0].count)}× dibagikan` : "Belum ada data"}</span>
        </div>
      </div>

      {events.length === 0 ? (
        <Empty
          title="Belum ada pembagian tercatat"
          text="Produk dan blueprint yang dibagikan dari aplikasi Kasir Solo akan tampil di sini lengkap dengan pembagi, waktu, kanal, dan perangkatnya."
        />
      ) : found.length === 0 ? (
        <Empty
          title="Tidak ada pembagian pada saringan ini"
          text="Coba rentang waktu, jenis, atau kata pencarian lain."
        />
      ) : (
        <>
          <div className="an-grid share-grid">
            <section className="card an-span4">
              <div className="card-head"><div>
                <h2>Paling sering dibagikan</h2>
                <div className="card-sub">Jumlah per produk dan blueprint, {rangeLabel}.</div>
              </div></div>
              <AnBars
                items={topItems.slice(0, 8).map((x) => [x.label, x.count])}
                total={found.length}
                empty="Belum ada pembagian pada saringan ini."
              />
            </section>

            <section className="card an-span4">
              <div className="card-head"><div>
                <h2>Pembagi teraktif</h2>
                <div className="card-sub">Nama akun dan kode referral pembagi.</div>
              </div></div>
              {topSharers.slice(0, 8).map((x, i) => (
                <div key={`${x.label}-${x.sub}-${i}`} className="row-item an-row">
                  <span className="qico green"><Icon name="klien" size={18} /></span>
                  <span className="row-main"><b>{x.label}</b><span>{x.sub}</span></span>
                  <span className="chip green">{num(x.count)}×</span>
                </div>
              ))}
            </section>

            <section className="card an-span4">
              <div className="card-head"><div>
                <h2>Kanal & perangkat</h2>
                <div className="card-sub">Cara membagikan dan perangkat yang dipakai.</div>
              </div></div>
              <h3 className="an-subhead">Kanal</h3>
              <AnBars items={byChannel.map((x) => [x.label, x.count])} total={found.length} empty="Belum ada kanal tercatat." />
              <h3 className="an-subhead">Perangkat</h3>
              <AnBars items={byDevice.map((x) => [x.label, x.count])} total={found.length} empty="Belum ada perangkat tercatat." />
              <h3 className="an-subhead">Sistem operasi</h3>
              <AnBars items={byOs.slice(0, 5).map((x) => [x.label, x.count])} total={found.length} empty="Belum ada sistem operasi tercatat." />
              <h3 className="an-subhead">Browser</h3>
              <AnBars items={byBrowser.slice(0, 5).map((x) => [x.label, x.count])} total={found.length} empty="Belum ada browser tercatat." />
            </section>
          </div>

          <section className="card share-history">
            <div className="card-head"><div>
              <h2>Riwayat pembagian</h2>
              <div className="card-sub">
                {num(found.length)} kejadian, {rangeLabel}
                {capped ? ", dari 5.000 kejadian terbaru yang dimuat" : ""}.
              </div>
            </div></div>
            <Paged key={`${type}-${range}-${needle}`} items={found} label="pembagian">
              {(pageItems) => pageItems.map((r) => (
                <div key={s(r.id) || s(r.event_id)} className="row-item share-row">
                  <span className={`qico ${s(r.item_type) === "blueprint" ? "blue" : "orange"}`}>
                    <Icon name="pembagian" size={18} />
                  </span>
                  <span className="row-main">
                    <b>{itemName(r)}</b>
                    <span>
                      {itemKind(r)} · {s(r.item_slug)} · oleh {sharerName(r)}
                      {s(r.referral_code) ? ` · kode ${s(r.referral_code)}` : ""}
                    </span>
                    <span>
                      {shareChannelLabel(r.channel)} · {shareDeviceLabel(r.device_type)}
                      {" · "}{s(r.os_name) || "Tidak diketahui"}
                      {" · "}{s(r.browser_name) || "Tidak diketahui"}
                      {s(r.source_app) ? ` · dari ${displayName(r.source_app)}` : ""}
                    </span>
                  </span>
                  <span className="share-time">{fmtDateTime(r.created_at)}</span>
                </div>
              ))}
            </Paged>
          </section>
        </>
      )}
    </div>
  );
}

/* ---------- Notifikasi ----------
   Modul notifikasi admin: daftar dari Supabase admin_notifications
   ditambah request katalog mitra yang masih baru. Membuka notifikasi
   langsung menyimpan is_read=true + read_at (badge berkurang sesudah
   tersimpan; gagal simpan badge tidak berubah dan bisa dicoba lagi
   dari detail). Membuka request baru mengubah statusnya jadi
   ditinjau. Tidak ada notifikasi karangan: tabel kosong tampil
   kosong jujur. */
const notifSeverityLabel = (r: Row): string =>
  s(r.severity) === "kritis" ? "Kritis"
    : s(r.severity) === "peringatan" ? "Peringatan" : "Info";
const notifSeverityTone = (r: Row): string =>
  s(r.severity) === "kritis" ? "red"
    : s(r.severity) === "peringatan" ? "amber" : "blue";

function NotificationDetail({ ctx, notification: r }: { ctx: Ctx; notification: Row }) {
  const [read, setRead] = useState(r.is_read === true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attemptedRef = useRef(false);
  const markRead = async () => {
    if (busy || read) return;
    setBusy(true);
    setError("");
    try {
      await api.markAdminNotificationsRead({ ids: [s(r.id)] });
      setRead(true);
      await ctx.refresh();
    } catch (e) {
      const message = userErrorMessage(e, "Notifikasi belum bisa ditandai sudah dibaca. Coba lagi sebentar lagi.");
      setError(message);
      pushToast("error", message);
    } finally {
      setBusy(false);
    }
  };
  /* Dibuka = sudah dibaca: tandai sekali saat detail pertama tampil. */
  useEffect(() => {
    if (attemptedRef.current || read) return;
    attemptedRef.current = true;
    void markRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const link = /^https?:\/\/\S+$/.test(s(r.link)) ? s(r.link) : "";
  return (
    <div className="cd">
      <DetailSummary
        chips={(
          <>
            <span className={`chip ${notifSeverityTone(r)}`}>{notifSeverityLabel(r)}</span>
            <span className={`chip ${read ? "grey" : "red"}`}>{read ? "Sudah dibaca" : "Belum dibaca"}</span>
            {s(r.kind) && s(r.kind) !== "info" && <span className="chip grey">{titleCase(s(r.kind))}</span>}
          </>
        )}
        stats={[
          ["Masuk", fmtDate(r.created_at), fmtDateTime(r.created_at)],
          ["Status", read ? "Sudah dibaca" : "Belum dibaca",
            s(r.read_at) ? `Dibaca ${fmtDateTime(r.read_at)}` : undefined],
        ]}
      />
      <div className="cd-info-grid">
        <section className="cd-card cd-card-wide">
          <h3>{s(r.title) || "Notifikasi"}</h3>
          <p style={{ margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.6, fontSize: 14 }}>
            {s(r.body) || "—"}
          </p>
          {error && (
            <p className="cd-note" role="alert" style={{ marginTop: 12 }}>
              {error} Statusnya tetap belum dibaca; coba tandai lagi lewat tombol di bawah.
            </p>
          )}
        </section>
      </div>
      <SheetFooter>
        {link && (
          <a className="btn ghost" href={link} target="_blank" rel="noreferrer">
            <Icon name="external" size={17} /> Buka tautan
          </a>
        )}
        <span className="spacer" />
        {!read && (
          <button type="button" className="btn" disabled={busy} onClick={() => void markRead()}>
            <Icon name="check" size={17} /> {busy ? "Menyimpan…" : "Tandai sudah dibaca"}
          </button>
        )}
      </SheetFooter>
    </div>
  );
}

function openNotification(ctx: Ctx, notification: Row) {
  ctx.open({
    title: s(notification.title) || "Notifikasi",
    sub: `${notifSeverityLabel(notification)} · ${fmtDateTime(notification.created_at)}`,
    icon: "notifikasi", tone: "amber", wide: true, footerSlot: true, body: null,
    render: (fresh) => {
      const r = freshRow(fresh, "admin_notifications", notification);
      return {
        title: s(r.title) || "Notifikasi",
        sub: `${notifSeverityLabel(r)} · ${fmtDateTime(r.created_at)}`,
        body: <NotificationDetail ctx={fresh} notification={r} />,
      };
    },
  });
}

function Notifikasi({ ctx }: { ctx: Ctx }) {
  const [filter, setFilter] = useState<"semua" | "belum" | "sudah">("semua");
  const [busyAll, setBusyAll] = useState(false);
  const notifications = [...rows(ctx.data, "admin_notifications")]
    .sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)));
  const newRequests = [...rows(ctx.data, "product_requests")]
    .filter((r) => s(r.status) === "baru")
    .sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)));
  type Item = { key: string; kind: "notif" | "request"; row: Row; read: boolean };
  const items: Item[] = [
    ...notifications.map((r): Item => ({
      key: `notif-${s(r.id)}`, kind: "notif", row: r, read: r.is_read === true,
    })),
    ...newRequests.map((r): Item => ({
      key: `request-${s(r.id)}`, kind: "request", row: r, read: false,
    })),
  ].sort((a, b) => s(b.row.created_at).localeCompare(s(a.row.created_at)));
  const unreadCount = items.filter((x) => !x.read).length;
  const readCount = items.filter((x) => x.read).length;
  const unreadNotifCount = notifications.filter((r) => r.is_read !== true).length;
  const found = items.filter((x) =>
    filter === "semua" ? true : filter === "belum" ? !x.read : x.read);

  const markAllRead = async () => {
    if (busyAll || unreadNotifCount === 0) return;
    setBusyAll(true);
    try {
      const out = await api.markAdminNotificationsRead({});
      await ctx.refresh();
      pushToast("success", `${num(out.count)} notifikasi ditandai sudah dibaca.`);
    } catch (e) {
      pushToast("error", userErrorMessage(e, "Notifikasi belum bisa ditandai sudah dibaca. Coba lagi sebentar lagi."));
    } finally {
      setBusyAll(false);
    }
  };

  const openItem = async (item: Item) => {
    if (item.kind === "notif") {
      openNotification(ctx, item.row);
      return;
    }
    /* Request baru dibuka = mulai ditinjau, lalu detailnya tampil. */
    try {
      await api.setProductRequestStatus({ id: s(item.row.id), status: "ditinjau" });
      await ctx.refresh();
    } catch (e) {
      pushToast("error", userErrorMessage(e, "Status request belum bisa diubah jadi ditinjau. Detailnya tetap dibuka."));
    }
    openProductRequest(ctx, item.row);
  };

  return (
    <>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
        <div className="seg" role="group" aria-label="Saring status notifikasi">
          <button type="button" className={filter === "semua" ? "on" : ""} onClick={() => setFilter("semua")}>
            Semua · {items.length}
          </button>
          <button type="button" className={filter === "belum" ? "on" : ""} onClick={() => setFilter("belum")}>
            Belum dibaca · {unreadCount}
          </button>
          <button type="button" className={filter === "sudah" ? "on" : ""} onClick={() => setFilter("sudah")}>
            Sudah dibaca · {readCount}
          </button>
        </div>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn ghost" disabled={busyAll || unreadNotifCount === 0}
          onClick={() => void markAllRead()}>
          <Icon name="check" size={17} /> {busyAll ? "Menyimpan…" : "Tandai semua dibaca"}
        </button>
      </div>
      {items.length === 0
        ? <Empty title="Belum ada notifikasi" text="Notifikasi admin dan request katalog mitra yang baru masuk akan tampil di sini. Yang dibuka langsung berubah jadi sudah dibaca." />
        : found.length === 0
          ? <Empty title="Tidak ada notifikasi pada saringan ini" text="Coba saringan lain untuk melihat notifikasi yang sudah atau belum dibaca." />
          : (
            <Paged key={filter} items={found} label="notifikasi">
              {(pageItems) => (
                <div className="prod-grid request-grid">
                  {pageItems.map((item) => {
                    const r = item.row;
                    const isRequest = item.kind === "request";
                    return (
                      <button key={item.key} className="prod" onClick={() => void openItem(item)}>
                        <div className="request-chips">
                          {isRequest
                            ? <span className={`chip ${requestJenisTone(r)}`}>Request {requestJenisLabel(r)}</span>
                            : <span className={`chip ${notifSeverityTone(r)}`}>{notifSeverityLabel(r)}</span>}
                          <span className={`chip ${item.read ? "grey" : "red"}`}>
                            {item.read ? "Sudah dibaca" : "Belum dibaca"}
                          </span>
                        </div>
                        <h3>{isRequest
                          ? s(r.nama_kebutuhan) || "Request katalog"
                          : s(r.title) || "Notifikasi"}</h3>
                        <p>{isRequest ? s(r.cerita) || "—" : s(r.body) || "—"}</p>
                        <div className="request-meta">
                          {isRequest
                            ? `${s(r.nama) || "Peminta"}${s(r.whatsapp) ? ` · ${s(r.whatsapp)}` : ""}`
                            : fmtDateTime(r.created_at)}
                        </div>
                        <div className="price">
                          {isRequest ? "Request baru dari katalog mitra" : notifSeverityLabel(r)}
                          <s>{fmtDate(r.created_at)}</s>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </Paged>
          )}
    </>
  );
}

/* ---------- Katalog ---------- */
function Katalog({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"software" | "hardware" | "jasa" | "demo" | "request">("software");
  /* Tab Demo: editor dimuat malas hanya saat tab pertama dibuka
     (tidak ikut bootstrap, hemat egress), lalu panel tetap terpasang
     tersembunyi saat pindah tab supaya draf editor tidak hilang dan
     daftar tidak diunduh ulang. */
  const [demoDibuka, setDemoDibuka] = useState(false);
  const [jumlahDemo, setJumlahDemo] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const d = ctx.data;
  const products = [...rows(d, "products")].sort((a, b) => n(a.order_index) - n(b.order_index));
  const hardware = arr(siteValue(d, "hardware")) as Row[];
  const services = arr(siteValue(d, "services")) as Row[];
  const requests = rows(d, "product_requests");
  const newRequests = requests.filter((r) => s(r.status) === "baru").length;
  const match = (text: string) => text.toLowerCase().includes(q.trim().toLowerCase());

  return (
    <>
      <SearchAddActions
        searchLabel="Cari di katalog"
        placeholder={tab === "request" ? "Cari request, peminta, atau WhatsApp…" : "Cari produk…"}
        value={q}
        onChange={setQ}
        addLabel={`Tambah ${tab === "software" ? "Produk" : tab === "hardware" ? "Hardware" : "Jasa"}`}
        hideAdd={tab === "request" || tab === "demo"}
        hideSearch={tab === "demo"}
        onAdd={() => ctx.crud(tab === "hardware" ? hardwareConfig() : tab === "jasa" ? serviceConfig() : productConfig())}
      >
        <div className="tabs" role="tablist" aria-label="Jenis katalog">
          <button className={tab === "software" ? "on" : ""} onClick={() => setTab("software")}>Produk · {products.length}</button>
          <button className={tab === "hardware" ? "on" : ""} onClick={() => setTab("hardware")}>Hardware · {hardware.length}</button>
          <button className={tab === "jasa" ? "on" : ""} onClick={() => setTab("jasa")}>Jasa Layanan · {services.length}</button>
          <button className={tab === "demo" ? "on" : ""} onClick={() => { setTab("demo"); setDemoDibuka(true); }}>
            Demo{jumlahDemo !== null ? ` · ${jumlahDemo}` : ""}
          </button>
          <button className={tab === "request" ? "on" : ""} onClick={() => setTab("request")}>
            Request · {requests.length}
            {newRequests > 0 && <span className="chip red" style={{ marginLeft: 7 }}>{newRequests} baru</span>}
          </button>
        </div>
      </SearchAddActions>

      {tab === "software" && (() => {
        const found = products.filter((p) => match([s(p.name), s(p.tagline), s(p.description), productJenisLabel(p), s(p.app_type)].join(" ")));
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
          const st = productDisplayStatus(p).toLowerCase();
          /* Grup Tayang hanya untuk yang benar-benar dijual: status
             Tayang + visible + active. Status Tayang yang sembunyi/
             nonaktif tidak ikut grup Tayang. */
          const g = productDijual(p) ? groups[0]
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
                  {p.visible !== true && <span className="chip grey prod-hidden-badge">Sembunyi</span>}
                  <ProductThumb key={productImageUrl(p)} product={p} variant="card" />
                  <h3>{s(p.name)}</h3>
                  <p>{s(p.tagline) || s(p.description) || "—"}</p>
                  <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                    <span className={`chip ${productJenisTone(p)}`}>{productJenisLabel(p)}</span>
                    {ide
                      ? <span className="chip orange">{num(blueprintTotal)} blueprint</span>
                      : productJenis(p) === "aplikasi"
                        ? <>
                            <span className="chip blue">{num(rows(d, "licenses").filter((l) => s(l.app_type) === s(p.app_type)).length)} lisensi</span>
                            <span className="chip grey">{num(rows(d, "clients").filter((c) => s(c.app_type) === s(p.app_type)).length)} klien</span>
                          </>
                        : null}
                  </div>
                  <div className="price">
                    {productPriceDisplay(p)}{!isEmptyPriceLabel(p.price_label) && s(p.price_before_label) && <s>{s(p.price_before_label)}</s>}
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
                  {s(h.image).trim() ? (
                    <span className="prod-thumb"><img src={s(h.image)} alt="" loading="lazy" /></span>
                  ) : (
                    <span className="qico amber" style={{ width: 38, height: 38 }}><Icon name="box" size={23} /></span>
                  )}
                  <h3>{s(h.name)}</h3>
                  <p>{s(h.desc)}</p>
                  <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
                    {s(h.tag) && <span className="chip amber">{s(h.tag)}</span>}
                    {s(h.category) && <span className="chip grey">{hardwareCategoryLabel(h.category)}</span>}
                  </div>
                  <div className="price">{hardwarePriceDisplay(h)}</div>
                </button>
              ))}
            </div>
              )}
            </Paged>
      )}

      {tab === "request" && <ProductRequestsTab ctx={ctx} q={q} />}

      {demoDibuka && (
        <div hidden={tab !== "demo"}>
          <DemoTab onJumlah={setJumlahDemo} paketanJasa={siteValue(d, "paketanJasa")} />
        </div>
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
  /* Tab Promo aplikasi hanya kode khusus aplikasi ini; kode
     universal mitra (app_type "*" / kosong) tempat utamanya di
     menu Klien & Mitra, bukan di sini. */
  const codes = rows(d, "license_codes").filter((c) =>
    s(c.app_type) === appType &&
    ["discount", "referral", ""].includes(s(c.kind).toLowerCase()),
  );
  const redemptions = rows(d, "code_redemptions").filter((r) =>
    s(r.app_type) === appType,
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
                text="Kode khusus aplikasi ini akan tampil di sini. Kode referral mitra yang berlaku semua aplikasi ada di menu Klien & Mitra." />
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

/* Kartu Klien katalog software: klik baris klien membuka akordeon
   lisensi milik klien itu di bawahnya (format baris aktivitas,
   paginasi bila banyak). Satu template semua produk aplikasi. */
function ProductClientsAccordion({ clients, allClients: everyClient, licenses, devices, outlets, identities, profiles, onOpenLicense }: {
  clients: Row[]; allClients: Row[]; licenses: Row[]; devices: Row[]; outlets: Row[]; identities: Row[]; profiles: Row[];
  onOpenLicense: (l: Row) => void;
}) {
  const [openId, setOpenId] = useState("");
  const direct = (c: Row, l: Row) =>
    (s(l.source_client_id) && s(l.source_client_id) === s(c.id)) ||
    (s(l.outlet_ref) && ((s(c.unit_id) && s(l.outlet_ref) === s(c.unit_id)) ||
      (s(c.device_code) && s(l.outlet_ref) === s(c.device_code))));
  /* source_client_id sering kosong: cocokkan identitas global lisensi
     ke global_identity_id ATAU user_id klien (akun Kasol yang sama). */
  const outletOf = (l: Row) => outlets.find((o) => s(o.id) === s(l.outlet_ref));
  const sameIdentity = (c: Row, l: Row) => {
    const gid = s(l.global_identity_id) || s(outletOf(l)?.owner_gid);
    return !!gid && (gid === s(c.global_identity_id) || gid === s(c.user_id));
  };
  const ownerName = (l: Row) => {
    const gid = s(l.global_identity_id) || s(outletOf(l)?.owner_gid);
    const g = identities.find((x) => s(x.id) === gid);
    return s(g?.display_name) || s(outletOf(l)?.nama);
  };
  const licensesOf = (c: Row) => licenses.filter((l) =>
    direct(c, l) ||
    (!clients.some((x) => direct(x, l)) && sameIdentity(c, l)));
  /* Semua pemilik lisensi tanpa baris klien tampil sebagai klien dari
     profilnya, kecuali pemilik platform berakhiran 3336. */
  const identityOf = (l: Row) => identities.find((x) =>
    s(x.id) === (s(l.global_identity_id) || s(outletOf(l)?.owner_gid)));
  /* Foto + alamat: identitas global dulu, lalu baris klien aplikasi
     lain akun yang sama (pemilik lisensi bisa tak punya baris di sini). */
  const enrich = (c: Row): Row => {
    const gid = s(c.global_identity_id) || s(c.user_id);
    const g = identities.find((x) => s(x.id) === gid);
    const sibling = everyClient.find((x) => s(x.id) !== s(c.id) &&
      ((gid && (s(x.global_identity_id) === gid || s(x.user_id) === gid)) ||
       (s(c.no_whatsapp) && s(x.no_whatsapp) === s(c.no_whatsapp))));
    const profile = profiles.find((x) => (gid && s(x.global_identity_id) === gid) ||
      (s(g?.phone_e164) && (s(x.phone_e164) === s(g?.phone_e164) || s(x.phone) === s(g?.phone_e164))) ||
      (s(c.no_whatsapp) && (s(x.phone_e164).endsWith(s(c.no_whatsapp).slice(-9)) || s(x.phone).endsWith(s(c.no_whatsapp).slice(-9)))));
    const pick = (k: string) => s(c[k]) || s(g?.[k]) || s(sibling?.[k]);
    return { ...c, avatar_url: s(c.avatar_url) || s(g?.avatar_url) || s(profile?.avatar_url),
      provinsi: pick("provinsi"), kabkota: pick("kabkota"),
      kecamatan: pick("kecamatan"), desa: pick("desa"),
      alamat_detail: pick("alamat_detail"),
      nama_usaha: s(c.nama_usaha) || s(sibling?.nama_usaha) };
  };
  const clientAccounts: Row[] = [];
  for (const l of licenses) {
    if (clients.some((c) => licensesOf(c).includes(l))) continue;
    const g = identityOf(l);
    if (!g || s(g.phone_e164).endsWith("3336")) continue;
    if (clientAccounts.some((c) => s(c.global_identity_id) === s(g.id))) continue;
    clientAccounts.push({
      id: `akun-${s(g.id)}`, nama_pemilik: s(g.display_name) || ownerName(l),
      nama_usaha: s(outletOf(l)?.nama), global_identity_id: s(g.id),
      license_status: s(l.status), status: s(l.status),
    });
  }
  const allClients = [...clients, ...clientAccounts].map(enrich);
  const orphans = licenses.filter((l) => !allClients.some((c) => licensesOf(c).includes(l)));
  const expiry = (l: Row) => s(l.expires_at) ? `berakhir ${fmtDate(l.expires_at)}` : "Seumur hidup";
  const serial = (l: Row) => s(l.current_serial_masked) ? ` · Serial …${s(l.current_serial_masked).slice(-8)}` : "";
  const licenseRows = (items: Row[]) => (
    <Paged items={items} label="lisensi klien">
      {(licItems) => licItems.map((l) => (
        <button key={s(l.id)} type="button" className="row-item an-row"
          aria-label={`Lihat detail lisensi ${titleCase(s(l.plan) || "lisensi")}`}
          onClick={() => onOpenLicense(l)}>
          <span className="qico blue"><Icon name="key" /></span>
          <span className="row-main">
            <b>Lisensi {titleCase(s(l.plan) || "paket")}</b>
            <span>{serial(l).replace(/^ · /, "")}{serial(l) ? " · " : ""}{devices.filter((x) => s(x.license_id) === s(l.id)).length} perangkat · {expiry(l)}</span>
          </span>
          {statusChip(s(l.status))}
          <span className="an-time">{fmtDateTime(l.created_at)}</span>
        </button>
      ))}
    </Paged>
  );
  return (
    <section className="card pa-card pa-clients">
      <div className="card-head"><div><h2>Klien</h2><div className="card-sub">Klik klien untuk melihat lisensinya.</div></div>
        <span className="chip grey">{allClients.length} klien</span></div>
      <div className="pa-clients-grid">
        <div><h3 className="an-subhead">Status klien</h3>
          <AnBars items={paGroup(allClients, (c) => statusLabel(s(c.license_status) || s(c.status)) || "Lainnya")}
            total={allClients.length} empty="Belum ada klien tercatat." /></div>
        <div><h3 className="an-subhead">Wilayah teratas</h3>
          <AnBars items={paGroup(allClients, (c) => s(c.kabkota) || s(c.provinsi) || "Belum tercatat")}
            total={allClients.length} empty="Belum ada klien tercatat." /></div>
      </div>
      <div className="pa-clients-sep" aria-hidden="true" />
      {allClients.length === 0
        ? <p className="an-empty">Belum ada klien tercatat.</p>
        : <Paged items={allClients} label="klien">
            {(pageItems) => pageItems.map((c) => {
              const mine = licensesOf(c);
              const open = openId === s(c.id);
              return (
                <div key={s(c.id)} className="pa-acc">
                  <button type="button" className="row-item an-row pa-acc-head"
                    aria-expanded={open}
                    aria-label={`${open ? "Tutup" : "Lihat"} lisensi klien ${s(c.nama_pemilik) || s(c.nama_usaha) || "klien"}`}
                    onClick={() => setOpenId(open ? "" : s(c.id))}>
                    <UserAvatar text={initials(s(c.nama_pemilik) || s(c.nama_usaha) || "Klien")} url={s(c.avatar_url)} className="qico orange" />
                    <span className="row-main">
                      <b>{s(c.nama_pemilik) || s(c.nama_usaha) || "Klien"}</b>
                      <span>{[s(c.nama_usaha), [s(c.alamat_detail), s(c.desa), s(c.kecamatan), s(c.kabkota), s(c.provinsi)].filter(Boolean).join(", ") || "Wilayah belum tercatat"].filter(Boolean).join(" · ")} · {mine.length} lisensi</span>
                    </span>
                    {statusChip(s(c.license_status) || s(c.status))}
                    <span className={`chev pa-acc-chev${open ? " open" : ""}`}><Icon name="chev" size={18} /></span>
                  </button>
                  {open && (
                    <div className="pa-acc-body">
                      {mine.length === 0
                        ? <p className="an-empty">Belum ada lisensi untuk klien ini.</p>
                        : licenseRows(mine)}
                    </div>
                  )}
                </div>
              );
            })}
          </Paged>}
      {orphans.length > 0 && (
        <div className="pa-acc">
          <button type="button" className="row-item an-row pa-acc-head"
            aria-expanded={openId === "__orphan"}
            aria-label={`${openId === "__orphan" ? "Tutup" : "Lihat"} lisensi tanpa klien tercatat`}
            onClick={() => setOpenId(openId === "__orphan" ? "" : "__orphan")}>
            <span className="qico grey"><Icon name="key" /></span>
            <span className="row-main">
              <b>{orphans.map(ownerName).find(Boolean) || "Tanpa klien tercatat"}</b>
              <span>{orphans.map(ownerName).find(Boolean) ? "Pemilik dikenal, belum ada baris klien" : "Lisensi yang belum terhubung ke klien"} · {orphans.length} lisensi</span>
            </span>
            <span className={`chev pa-acc-chev${openId === "__orphan" ? " open" : ""}`}><Icon name="chev" size={18} /></span>
          </button>
          {openId === "__orphan" && <div className="pa-acc-body">{licenseRows(orphans)}</div>}
        </div>
      )}
    </section>
  );
}

function openProduct(ctx: Ctx, product: Row) {
  const build = (ctx: Ctx): SheetRender => {
  const p = freshRow(ctx, "products", product);
  const d = ctx.data;
  const licenses = rows(d, "licenses").filter((l) => s(l.app_type) === s(p.app_type) || s(l.product_id) === s(p.id));
  const activeLicenses = licenses.filter((l) => s(l.status) === "active").length;
  const clients = rows(d, "clients").filter((c) => s(c.app_type) === s(p.app_type));
  const licenseIds = new Set(licenses.map((l) => s(l.id)));
  const devices = rows(d, "license_devices").filter((x) => licenseIds.has(s(x.license_id)));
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

  /* Tanpa tombol Ubah produk/Ide Bisnis di footer (keputusan
     pemilik 13 Des 2026): semua isi ringkasan langsung diedit di
     barisnya dan tersimpan ke baris products Supabase yang sama. */
  const saveField = async (key: string, value: unknown, label: string) => {
    await api.saveCrudRecord({
      entity: "product",
      externalId: s(p.id),
      origin: crudOrigin(p),
      data: { ...p, [key]: value },
    });
    await ctx.refresh();
    pushToast("success", `${label} tersimpan.`);
  };
  const editText = (
    key: string, label: string,
    opts: {
      emptyLabel?: string; placeholder?: string; multiline?: boolean;
      required?: boolean; mono?: boolean;
    } = {},
  ) => (
    <InlineEditText
      key={`${key}:${s(p[key])}`}
      value={s(p[key])}
      displayClassName={opts.mono ? "mono" : undefined}
      emptyLabel={opts.emptyLabel ?? "Belum diisi"}
      placeholder={opts.placeholder}
      ariaLabel={label}
      multiline={opts.multiline}
      collapseSpaces={!opts.multiline}
      onSave={async (next) => {
        if (opts.required && !next) throw new Error(`${label} wajib diisi.`);
        await saveField(key, next || null, label);
      }}
    />
  );
  const editNumber = (key: string, label: string, required = false) => (
    <InlineEditText
      key={`${key}:${s(p[key])}`}
      value={p[key] === null || p[key] === undefined ? "" : s(p[key])}
      emptyLabel="Belum tercatat"
      placeholder="mis. 100"
      ariaLabel={label}
      inputMode="numeric"
      onSave={async (next) => {
        if (!next) {
          if (required) throw new Error(`${label} wajib diisi angka.`);
          await saveField(key, null, label);
          return;
        }
        if (!/^\d+$/.test(next)) throw new Error(`${label} harus berupa angka.`);
        await saveField(key, Number(next), label);
      }}
    />
  );
  const editChoice = (
    key: string, label: string, value: string, display: string,
    options: { value: string; label: string }[],
    toStored: (next: string) => unknown,
  ) => (
    <InlineEditText
      key={`${key}:${value}`}
      value={display}
      ariaLabel={label}
      suggestions={options.map((o) => ({ value: o.label, label: o.label }))}
      onSave={async (next) => {
        const picked = options.find(
          (o) => o.label.toLowerCase() === next.trim().toLowerCase(),
        );
        if (!picked) {
          throw new Error(
            `${label} pilih salah satu: ${options.map((o) => o.label).join(", ")}.`,
          );
        }
        await saveField(key, toStored(picked.value), label);
      }}
    />
  );
  const statusEdit = editChoice(
    "status", "Status produk", s(p.status), statusLabel(p.status),
    opts(["live", "Tayang"], ["ready", "Siap"], ["development", "Pengembangan"], ["draft", "Draf"]),
    (next) => next,
  );
  const visibleEdit = editChoice(
    "visible", "Tampil di katalog",
    p.visible === false ? "sembunyi" : "tampil",
    p.visible === false ? "Sembunyi" : "Tampil",
    opts(["tampil", "Tampil"], ["sembunyi", "Sembunyi"]),
    (next) => next === "tampil",
  );
  const activeEdit = editChoice(
    "active", "Produk aktif",
    p.active === false ? "nonaktif" : "aktif",
    p.active === false ? "Nonaktif" : "Aktif",
    opts(["aktif", "Aktif"], ["nonaktif", "Nonaktif"]),
    (next) => next === "aktif",
  );
  const cardTemplateEdit = editChoice(
    "card_template", "Template kartu",
    productCardTemplate(p), productCardTemplateLabel(p),
    PRODUCT_CARD_TEMPLATE_OPTIONS,
    (next) => next,
  );
  const jenisEdit = editChoice(
    "jenis_produk", "Jenis produk",
    productJenis(p), productJenisLabel(p),
    PRODUCT_JENIS_OPTIONS,
    (next) => next,
  );
  const isAplikasi = productJenis(p) === "aplikasi";
  const editUrl = (key: "store_url" | "vercel_url", label: string, emptyLabel: string) => (
    <span className="product-url-inline">
      {editText(key, label, { emptyLabel, placeholder: "https://…" })}
      {s(p[key]) && (
        <a
          className="product-url-open"
          href={s(p[key])}
          target="_blank"
          rel="noreferrer"
          aria-label={`Buka ${label}`}
          data-tip={`Buka ${label}`}
        >
          <Icon name="external" size={15} />
        </a>
      )}
    </span>
  );

  const alamatProyek = (
    <CdInfoCard
      title="Alamat proyek"
      rows={[
        ["URL live proyek", editUrl("store_url", "URL live proyek", "Belum live")],
        ["URL beta proyek", editUrl("vercel_url", "URL beta proyek", "—")],
      ]}
    />
  );
  /* Tentang dan Alamat proyek sebaris dua kolom menyesuaikan kartu
     lain di grid ringkasan (bukan lagi kartu lebar + setengah). */
  const tentang = (
    <CdInfoCard
      title={isIde ? "Tentang Ide Bisnis" : "Tentang produk"}
      rows={[
        [isIde ? "Nama di katalog" : "Nama produk",
          editText("name", isIde ? "Nama di katalog" : "Nama produk", { required: true })],
        ["Tagline", editText("tagline", "Tagline", {
          emptyLabel: "Tagline belum diisi",
          placeholder: "Satu kalimat jualan singkat",
        })],
        ["Deskripsi", editText("description", "Deskripsi", {
          emptyLabel: "Deskripsi belum dicatat — klik untuk mengisi",
          placeholder: "Untuk siapa dan masalah apa yang diselesaikan",
          multiline: true,
        })],
        /* Logo aplikasi satu sumber products.logo_url, pratinjau
           1:1, template sama semua katalog software. */
        ...(isAplikasi ? [["Logo", (
          <ProductImageFieldControl
            key={`logo-aplikasi:${productLogoUrl(p)}`}
            value={productLogoUrl(p)}
            product={p}
            label="Logo"
            placeholder="https://…/logo-aplikasi.webp"
            emptyHint="Belum ada logo — tempel URL logo aplikasi."
            square
            onCommit={async (next) => {
              await saveField("logo_url", next || null, "Logo");
            }}
          />
        )] as [string, React.ReactNode]] : []),
        /* Thumbnail katalog satu sumber: image_url + icon + color.
           Edit langsung per field, tanpa tombol Ubah terpisah. */
        ["Gambar produk", (
          <ProductImageFieldControl
            key={`gambar-produk:${productImageUrl(p)}`}
            value={productImageUrl(p)}
            product={p}
            onCommit={async (next) => {
              await saveField("image_url", next || null, "Gambar produk");
            }}
          />
        )],
        ["Ikon placeholder", editText("icon", "Ikon placeholder", {
          emptyLabel: "Inisial nama produk",
          placeholder: "mis. 🍜",
        })],
        ["Warna placeholder", (
          <ProductColorFieldControl
            key={`warna-produk:${productColor(p)}`}
            value={productColor(p)}
            onCommit={async (next) => {
              await saveField("color", next || null, "Warna placeholder");
            }}
          />
        )],
      ]}
    />
  );
  const tutorialsText = tutorials
    .map((v) => [v.judul, v.url, v.durasi, v.deskripsi].filter(Boolean).join(" | "))
    .join("\n");
  /* Fitur katalog satu sumber products.features (array teks):
     tampil di katalog mitra + halaman produk Company, diedit
     langsung satu fitur per baris di modal detail ini. */
  const fiturList = arr(p.features).map((x) => s(x).trim()).filter(Boolean);
  const fiturText = fiturList.join("\n");
  const fiturKatalog = (
    <section className="cd-card">
      <h3>Fitur katalog ({fiturList.length})</h3>
      <InlineEditText
        key={`features:${fiturText}`}
        value={fiturText}
        emptyLabel="Belum ada fitur katalog — klik untuk mengisi, satu fitur per baris"
        placeholder={"Kasir jualan dine-in, take-away & ojol\nLaporan omzet & untung bersih"}
        ariaLabel="Fitur katalog"
        multiline
        collapseSpaces={false}
        onSave={(next) => saveField(
          "features",
          next.split("\n").map((line) => line.trim()).filter(Boolean),
          "Fitur katalog",
        )}
      />
    </section>
  );
  const videoTutorial = (
    <section className="cd-card">
      <h3>Video tutorial YouTube ({tutorials.length})</h3>
      <InlineEditText
        key={`tutorials:${tutorialsText}`}
        value={tutorialsText}
        emptyLabel="Belum ada video tutorial — klik untuk menambah, satu video per baris: Judul | URL YouTube | Durasi | Deskripsi"
        placeholder="Cara mulai | https://youtube.com/watch?v=… | 3:12"
        ariaLabel="Video tutorial YouTube"
        multiline
        collapseSpaces={false}
        onSave={(next) => saveField(
          "tutorials",
          next.split("\n").map((line) => line.trim()).filter(Boolean)
            .map((line) => {
              if (!line.includes("|")) return { judul: "", url: line, durasi: "", deskripsi: "" };
              const part = line.split("|").map((x) => x.trim());
              return { judul: part[0] ?? "", url: part[1] ?? "", durasi: part[2] ?? "", deskripsi: part[3] ?? "" };
            }).filter((x) => x.url),
          "Video tutorial",
        )}
      />
    </section>
  );

  const ringkasan = (
    <div className="cd-info-grid product-summary-grid">
      {tentang}
      {isIde ? (
        <>
          <CdInfoCard
            title="Identitas Ide Bisnis"
            rows={[
              ["Kode sistem", editText("app_type", "Kode sistem", { required: true, mono: true })],
              ["Kode produk", editText("kode_produk", "Kode produk", { emptyLabel: "—", mono: true })],
              ["Status produk", statusEdit],
              ["Tampil di katalog", visibleEdit],
              ["Produk aktif", activeEdit],
              ["Jenis produk", jenisEdit],
              ["Template kartu", cardTemplateEdit],
              ["Urutan tampil", editNumber("order_index", "Urutan tampil", true)],
            ]}
          />
          <CdInfoCard
            title="Blueprint & penjualan"
            rows={[
              ["Blueprint", `${num(blueprintItems.length)} blueprint (${num(draftBlueprints)} draf)`],
              ["Di katalog jualan", num(blueprintItems.filter((x) => x.inCatalog).length)],
              ["Promo", num(promos.length)],
              ["Pesanan", num(orders.length)],
              ["Harga", editText("price_label", "Harga tampil", {
                emptyLabel: productPriceDisplay(p), placeholder: "Kosong = ikut status harga",
              })],
              ["Status harga", editText("price_status_label", "Status harga", {
                emptyLabel: "—", placeholder: "Tampil saat harga kosong",
              })],
              ["Diperbarui", fmtDateTime(p.updated_at)],
            ]}
          />
        </>
      ) : (
        <>
          <CdInfoCard
            title="Harga & tampil"
            rows={[
              ["Harga", editText("price_label", "Harga tampil", {
                emptyLabel: "Harga belum ditetapkan", placeholder: "Kosong = harga belum ditetapkan",
              })],
              ["Harga coret", editText("price_before_label", "Harga coret", {
                emptyLabel: "—", placeholder: "mis. Rp500.000",
              })],
              ["Status harga", editText("price_status_label", "Status harga", {
                emptyLabel: "—", placeholder: "Tampil saat harga kosong",
              })],
              ["Status produk", statusEdit],
              ["Tampil di katalog", visibleEdit],
              ["Produk aktif", activeEdit],
              ["Jenis produk", jenisEdit],
              ["Template kartu", cardTemplateEdit],
              ["Urutan tampil", editNumber("order_index", "Urutan tampil", true)],
              ["Kode produk", editText("kode_produk", "Kode produk", { emptyLabel: "—", mono: true })],
              [isAplikasi ? "Kode aplikasi" : "Kode katalog", editText("app_type", isAplikasi ? "Kode aplikasi" : "Kode katalog", { required: true, mono: true })],
            ]}
          />
          {isAplikasi && <LisensiPaketCard product={p} onRefresh={ctx.refresh} />}
          {isAplikasi ? (
            <CdInfoCard
              title="Kapasitas"
              rows={[
                ["Klien tercatat", num(clients.length)],
                ["Lisensi terbit", `${num(licenses.length)} (${num(activeLicenses)} aktif)`],
                ["Kuota transaksi", editNumber("tx_quota", "Kuota transaksi")],
                ["Perangkat terpantau", `${num(devices.length)} perangkat · tanpa batas`],
                ["Maksimum pengguna", editNumber("max_users", "Maksimum pengguna")],
                ["Diperbarui", fmtDateTime(p.updated_at)],
              ]}
            />
          ) : (
            <CdInfoCard
              title="Katalog mitra"
              rows={[
                ["Jenis produk", productJenisLabel(p)],
                ["Template kartu", productCardTemplateLabel(p)],
                ["Urutan tampil", num(p.order_index)],
                ["Alamat katalog", s(p.store_url) || "Belum diisi"],
                ["Diperbarui", fmtDateTime(p.updated_at)],
              ]}
            />
          )}
        </>
      )}
      {alamatProyek}
      {fiturKatalog}
      {videoTutorial}
    </div>
  );

  const licenseOwnerName = (l: Row) => {
    const c = rows(d, "clients").find((x) => s(x.id) === s(l.source_client_id))
      ?? rows(d, "clients").find((x) => s(x.unit_id) && s(x.unit_id) === s(l.outlet_ref))
      ?? rows(d, "clients").find((x) => s(x.global_identity_id) && s(x.global_identity_id) === s(l.global_identity_id));
    const idn = rows(d, "global_identities").find((x) => s(x.id) === s(l.global_identity_id));
    return s(c?.nama_pemilik) || s(c?.nama_usaha) || s(idn?.display_name);
  };
  const expiryLabel = (l: Row) => s(l.expires_at) ? `berakhir ${fmtDate(l.expires_at)}` : "Seumur hidup";
  const serialShort = (l: Row) => {
    const raw = s(l.current_serial_masked);
    return raw ? raw.slice(-8) : "";
  };
  const recentActivity = [
    ...clients.map((c) => ({
      at: s(c.created_at), icon: "klien", tone: "orange",
      title: `Klien ${s(c.nama_pemilik) || s(c.nama_usaha) || "baru"}`,
      sub: `${s(c.kabkota) || s(c.provinsi) || "Wilayah belum tercatat"}${n(c.price_paid) > 0 ? ` · dibayar ${rp(c.price_paid)}` : ""}`,
      status: s(c.license_status) || s(c.status),
    })),
    ...licenses.map((l) => ({
      at: s(l.created_at), icon: "key", tone: "blue",
      title: `Lisensi ${titleCase(s(l.plan) || "paket")}`,
      sub: `${licenseOwnerName(l) || "Pemilik belum tercatat"}${serialShort(l) ? ` · Serial …${serialShort(l)}` : ""} · ${expiryLabel(l)}`,
      status: s(l.status),
    })),
  ].filter((a) => a.at).sort((a, b) => b.at.localeCompare(a.at));

  const aktivitas = (
    <div>
      <section className="card pa-card">
        <div className="card-head"><div><h2>Aktivitas terbaru</h2><div className="card-sub">Klien dan lisensi terakhir produk ini.</div></div>
          <span className="chip grey">{recentActivity.length} aktivitas</span></div>
        {recentActivity.length === 0
          ? <p className="an-empty">Belum ada aktivitas tercatat.</p>
          : <Paged items={recentActivity} label="aktivitas">
              {(pageItems, offset) => pageItems.map((a, i) => (
                <div key={offset + i} className="row-item an-row">
                  <span className={`qico ${a.tone}`}><Icon name={a.icon} /></span>
                  <span className="row-main"><b>{a.title}</b><span>{a.sub}</span></span>
                  {a.status && statusChip(a.status)}
                  <span className="an-time">{fmtDateTime(a.at)}</span>
                </div>
              ))}
            </Paged>}
      </section>
    </div>
  );

  const lisensi = (
    <div>
      {isAplikasi && (
        <ProductClientsAccordion clients={clients} allClients={rows(d, "clients")} licenses={licenses} devices={devices} outlets={rows(d, "app_outlets")} identities={rows(d, "global_identities")} profiles={rows(d, "profiles")}
          onOpenLicense={(l) => openLicenseDetail(ctx, l, p)} />
      )}
      {!isAplikasi && (
      <section className="card pa-card">
        <div className="card-head"><div><h2>Lisensi produk ini</h2><div className="card-sub">Lisensi yang diterbitkan untuk produk ini.</div></div>
          <span className="chip grey">{licenses.length} lisensi</span></div>
      {licenses.length === 0
        ? <p className="an-empty">Belum ada lisensi terbit. Tambah lewat ikon + di ujung tab.</p>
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
            <button key={s(l.id)} type="button" className="row-item an-row"
              aria-label={`Lihat detail lisensi ${titleCase(s(l.plan) || "lisensi")}`}
              onClick={() => openLicenseDetail(ctx, l, p)}>
              <span className="qico blue"><Icon name="key" /></span>
              <span className="row-main">
                <b>{titleCase(s(l.plan) || "Lisensi")}{ownerName ? ` · ${ownerName}` : ""}</b>
                <span>{ownerLabel}{serialShort(l) ? ` · Serial …${serialShort(l)}` : ""} · {devices.filter((x) => s(x.license_id) === s(l.id)).length} perangkat · {expiryLabel(l)}</span>
              </span>
              {statusChip(s(l.status))}
              <span className="an-time">{fmtDateTime(l.created_at)}</span>
            </button>
            );
            })}
          </Paged>}
      </section>
      )}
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
    ...(isIde || isAplikasi
      ? [{
          id: "analitik", label: "Analitik",
          content: <SoftwareAnalyticsTab ctx={ctx} product={p} />,
        }]
      : []),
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
            action: { label: "Tambah kode", onClick: () => ctx.crud(universalCodeConfig(p)) },
          },
          {
            id: "pesanan",
            label: "Pesanan",
            count: orders.length,
            content: (
              <IdeBisnisSection ctx={ctx} orders={orders} part="pesanan" />
            ),
            action: { label: "Tambah pesanan", onClick: () => ctx.crud(orderConfig()) },
          },
        ]
      : []),
    ...((isIde && licenses.length > 0) || (!isIde && isAplikasi)
      ? [{
          id: "lisensi", label: "Lisensi", count: licenses.length, content: lisensi,
          action: { label: "Tambah lisensi", onClick: () => ctx.crud(licenseConfig(p)) },
        }]
      : []),
    ...(!isIde && isAplikasi
      ? [{ id: "aktivitas", label: "Aktivitas", count: recentActivity.length, content: aktivitas }]
      : []),
    ...(!isIde && isAplikasi
      ? [{
          id: "promo-referral",
          label: "Promo & Referral",
          count: rows(d, "license_codes").filter((c) =>
            (!s(c.app_type) || s(c.app_type) === s(p.app_type)) &&
            ["discount", "referral", ""].includes(s(c.kind).toLowerCase())).length,
          content: <PromoReferralTab ctx={ctx} product={p} />,
          action: { label: "Tambah kode", onClick: () => ctx.crud(universalCodeConfig(p)) },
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
    avatarTone: isAplikasi && productLogoUrl(p) ? "product-logo-avatar" : "orange",
    avatarUrl: isAplikasi ? productLogoUrl(p) : undefined,
    body: (
      <div className="cd">
        <DetailSummary
          chips={(
            <>
              {statusChip(productDisplayStatus(p))}
              <span className={`chip ${p.visible === true ? "green" : "grey"}`}>
                {p.visible === true ? "Tampil di katalog" : "Sembunyi dari katalog"}
              </span>
              <span className={`chip ${p.active === true ? "green" : "grey"}`}>
                {p.active === true ? "Produk aktif" : "Produk nonaktif"}
              </span>
              {productDijual(p) && <span className="chip green">Dijual</span>}
              <span className={`chip ${productJenisTone(p)}`}>{productJenisLabel(p)}</span>
              {isIde
                ? <>
                    <span className="chip orange">{blueprintItems.length} blueprint</span>
                    {draftBlueprints > 0 && <span className="chip amber">{draftBlueprints} draf</span>}
                  </>
                : isAplikasi
                  ? <>
                      <span className="chip blue">{licenses.length} lisensi</span>
                      <span className="chip grey">{clients.length} klien</span>
                    </>
                  : null}
              {s(p.kode_produk) && <span className="chip orange mono">{s(p.kode_produk)}</span>}
            </>
          )}
          stats={isIde
            ? [
                ["Blueprint", `${num(blueprintItems.length)} blueprint`,
                  `${num(draftBlueprints)} draf`],
                ["Di katalog jualan",
                  num(blueprintItems.filter((x) => x.inCatalog).length),
                  productPriceDisplay(p)],
                ["Pesanan", num(orders.length), `${num(promos.length)} promo`],
                ["Diperbarui", fmtDate(p.updated_at), fmtDateTime(p.updated_at)],
              ]
            : isAplikasi
              ? [
                  ["Harga", productPriceDisplay(p),
                    s(p.price_before_label) && !isEmptyPriceLabel(p.price_label)
                      ? `Harga coret ${s(p.price_before_label)}`
                      : productDijual(p)
                        ? "Dijual"
                        : statusLabel(productDisplayStatus(p))],
                  ["Lisensi", `${num(licenses.length)} terbit`, `${num(activeLicenses)} aktif`],
                  ["Klien", num(clients.length), clients.length === 0 ? "Belum ada klien tercatat" : "Tercatat memakai produk ini"],
                  isMasjid
                    ? ["Situs Masjid", `${num(masjidSites.length)} situs`, "Terhubung ke Manajemen Masjid"]
                    : ["Diperbarui", fmtDate(p.updated_at), fmtDateTime(p.updated_at)],
                ]
              : [
                  ["Harga", productPriceDisplay(p), productDijual(p) ? "Dijual" : statusLabel(productDisplayStatus(p))],
                  ["Jenis produk", productJenisLabel(p), "Katalog mitra"],
                  ["Template kartu", productCardTemplateLabel(p), `Urutan ${num(p.order_index)}`],
                  ["Diperbarui", fmtDate(p.updated_at), fmtDateTime(p.updated_at)],
                ]}
        />
        <SheetTabs
          className="cd-tabs"
          ariaLabel={isIde ? "Tab detail Ide Bisnis" : "Tab detail produk"}
          tabs={tabs}
          /* Hapus di footer menyesuaikan tab: hanya Ringkasan yang
             menghapus produknya; tab Blueprint/Promo/Pesanan/Lisensi/
             Situs adalah daftar item, itemnya dihapus dari modal
             detail item itu sendiri. */
          footerForTab={(tabId) => (tabId === "ringkasan" ? (
            <DetailDeleteButton
              ctx={ctx}
              config={productConfig(p)}
              row={p}
              label={isIde ? "Hapus Ide Bisnis dari katalog" : "Hapus produk dari katalog"}
              confirmText={isIde
                ? "Hapus Ide Bisnis dari katalog?"
                : `Hapus ${s(p.name) || "produk ini"} dari katalog?`}
            />
          ) : null)}
        />
      </div>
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
  /* Waktu mulai dari Supabase: meta.waktuMulai dokumen CMS,
     fallback waktuMulai entri katalog. Kosong = belum diisi. */
  startTime: string;
  /* Estimasi usaha dari Supabase: meta.estimate dokumen CMS,
     fallback estimate entri katalog. */
  estimate: BlueprintEstimate;
  /* SEO per blueprint: meta.seo dokumen CMS, fallback seo entri
     katalog/terbitan publik (title/description/keywords/faq). */
  seo: BlueprintSeo;
  /* Kartu Pilihan dari Supabase: meta.featured/meta.featuredOrder
     dokumen CMS menang, fallback featured/featuredOrder katalog. */
  featured: boolean;
  featuredOrder: number | null;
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

/* Taksonomi paket tunggal dari blueprint-sync (kunci+label+urutan
   tiga opsi); editor merender baris dari daftar ini, tidak ada
   baris paket yang ditulis sendiri-sendiri. */
const PACKAGE_ORDER: readonly string[] = BLUEPRINT_PACKAGE_ORDER;
/* Paket baku bila harga blueprint kosong (draft / baru tayang di luar
   katalog): harga kosong = belum diatur, BUKAN gratis. Gratis hanya
   saklar free:true per paket — pemicu tunggal gembok di website. */
const DEFAULT_BLUEPRINT_PACKAGES: Record<string, Row> = Object.fromEntries(
  PACKAGE_ORDER.map((key) => [key, {
    label: BLUEPRINT_PACKAGE_LABELS[key],
    price: null, priceBefore: null, free: false,
  }]),
);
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
    startTime: "",
    estimate: { ...EMPTY_BLUEPRINT_ESTIMATE },
    seo: { ...EMPTY_BLUEPRINT_SEO, keywords: [], faq: [] },
    featured: false,
    featuredOrder: null,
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
    item.startTime = blueprintStartTime(primary);
    item.estimate = blueprintEstimate(primary);
    item.seo = blueprintSeo(primary);
    const primaryFeatured = blueprintFeatured(primary);
    item.featured = primaryFeatured.featured;
    item.featuredOrder = primaryFeatured.featuredOrder;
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
          /* Paket katalog yang sudah ada menang atas meta.pricing,
             termasuk saklar free-nya; jangan hidupkan lagi harga
             lama dari meta. Meta hanya mengisi paket yang belum
             ada di katalog. */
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
      existing.startTime = blueprintStartTime(meta, existing.catalog);
      existing.estimate = blueprintEstimate(meta, existing.catalog);
      existing.seo = blueprintSeo(meta, existing.catalog);
      const metaFeatured = blueprintFeatured(meta, existing.catalog);
      existing.featured = metaFeatured.featured;
      existing.featuredOrder = metaFeatured.featuredOrder;
      if (!existing.key) existing.key = s(meta.key);
    } else {
      const item = ensure(slug);
      item.name = s(doc.title) || titleCase(slug);
      item.key = s(meta.key);
      item.chapterCount = blueprintChapterCount(meta, doc);
      item.bundleApp = s(pricing.bundleApp ?? meta.bundleApp);
      item.imageUrl = blueprintImageUrl(meta);
      item.category = blueprintCategory(meta);
      item.startTime = blueprintStartTime(meta);
      item.estimate = blueprintEstimate(meta);
      item.seo = blueprintSeo(meta);
      const docFeatured = blueprintFeatured(meta);
      item.featured = docFeatured.featured;
      item.featuredOrder = docFeatured.featuredOrder;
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
    if (!item.seo.title && !item.seo.description && !item.seo.faq.length) {
      item.seo = blueprintSeo(publicValue ?? {});
    }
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

/** Nilai yang langsung bisa diedit di tempatnya (keputusan pemilik
    13 Des 2026): inputnya selalu tampil, tanpa tombol pensil/Ubah
    atau klik pemicu lebih dulu. Enter / klik luar menyimpan,
    Esc mengembalikan nilai semula, kosongkan lalu klik luar untuk
    menghapus nilai. Pilihan cepat tampil saat input difokuskan. */
function InlineEditText({
  value,
  display: _display,
  displayClassName,
  emptyLabel = "Belum diisi",
  placeholder,
  ariaLabel,
  maxLength,
  inputMode,
  suggestions,
  collapseSpaces = true,
  multiline = false,
  disabled = false,
  onSave,
}: {
  value: string;
  /** Keterangan nilai saat ini bila beda dari nilai mentahnya
      (mis. harga terformat); tampil sebagai petunjuk di bawah input. */
  display?: string;
  displayClassName?: string;
  emptyLabel?: string;
  placeholder?: string;
  ariaLabel: string;
  maxLength?: number;
  inputMode?: "text" | "numeric" | "decimal" | "url";
  /** Pilihan cepat saat input difokuskan; diklik langsung tersimpan. */
  suggestions?: { value: string; label: string }[];
  collapseSpaces?: boolean;
  /** Isian banyak baris (deskripsi, ruang lingkup, daftar per baris):
      Enter membuat baris baru, Ctrl+Enter / klik luar menyimpan. */
  multiline?: boolean;
  disabled?: boolean;
  onSave: (next: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const skipBlurRef = useRef(false);
  // Nilai segar dari server menggantikan draf hanya bila pengguna
  // tidak sedang mengetik di input ini.
  const valueRef = useRef(value);
  useEffect(() => {
    if (!focused && valueRef.current !== value) setDraft(value);
    valueRef.current = value;
  }, [value, focused]);

  const commit = async (raw: string) => {
    if (saving) return;
    const next = collapseSpaces ? raw.replace(/\s+/g, " ").trim() : raw.trim();
    if (next === value) {
      setDraft(value);
      setError("");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(next);
      setDraft(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Belum bisa disimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };
  const revert = () => {
    skipBlurRef.current = true;
    setDraft(value);
    setError("");
  };
  const blur = () => {
    setFocused(false);
    if (skipBlurRef.current) {
      skipBlurRef.current = false;
      return;
    }
    void commit(draft);
  };
  const keyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (!multiline || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void commit(draft);
      (e.currentTarget as HTMLElement).blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      revert();
      (e.currentTarget as HTMLElement).blur();
    }
  };

  return (
    <span className="inline-edit-box">
      <span className="inline-edit-line">
        {multiline ? (
          <CustomTextArea
            className={`inline-edit-input inline-edit-textarea${displayClassName ? ` ${displayClassName}` : ""}`}
            aria-label={ariaLabel}
            placeholder={placeholder ?? emptyLabel}
            maxLength={maxLength}
            value={draft}
            rows={3}
            disabled={disabled || saving}
            onFocus={() => setFocused(true)}
            onChange={(e) => { setDraft(e.target.value); setError(""); }}
            onKeyDown={keyDown}
            onBlur={blur}
          />
        ) : (
          <CustomTextInput
            className={`inline-edit-input${displayClassName ? ` ${displayClassName}` : ""}`}
            aria-label={ariaLabel}
            placeholder={placeholder ?? emptyLabel}
            maxLength={maxLength}
            inputMode={inputMode}
            value={draft}
            autoComplete="off"
            disabled={disabled || saving}
            onFocus={() => setFocused(true)}
            onChange={(e) => { setDraft(e.target.value); setError(""); }}
            onKeyDown={keyDown}
            onBlur={blur}
          />
        )}
      </span>
      {saving && <span className="inline-edit-saving" role="status">Menyimpan…</span>}
      {focused && suggestions && suggestions.length > 0 && !saving && (
        <span className="inline-edit-chips">
          {suggestions.map((option) => (
            <button
              key={option.value || "__kosong"}
              type="button"
              className={`inline-edit-chip${option.value === value ? " on" : ""}`}
              aria-label={`Pakai ${ariaLabel} ${option.label}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setDraft(option.value); void commit(option.value); }}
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
    Enter / klik luar menyimpan per nilai; gratis hanya lewat
    saklar Gratis per paket, harga kosong = belum diatur. Ikon hapus di ujung baris menghapus paketnya sekalian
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
    /* Kunci/label dobel ditolak di sini, label kanonis per kunci,
       free dipertahankan eksplisit semua kunci. */
    packages: normalizeBlueprintPackagesForSave(entries, item.bundleApp),
    deletedPackages,
  });
  await refreshControlData(queryClient)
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
  const label = isMisplacedTemplatePackage(
    packageKey, pkg, Object.fromEntries(entries), item.bundleApp,
  ) ? s(pkg.label) : blueprintPackageLabel(packageKey, pkg.label);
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
        ? `${fieldLabel} ${label} ${item.name} dikosongkan${field === "price" ? " — belum diatur, bukan gratis. Nyalakan saklar Gratis bila memang gratis" : ""}.`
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
      pushToast("success", `Paket ${label} ${item.name} sekarang tidak ditawarkan.`);
    } catch (e) {
      pushToast("error", e instanceof Error
        ? e.message
        : `Paket ${label} belum bisa diubah. Coba lagi.`);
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
        emptyLabel={pkg.free === true ? (packageKey === "blueprint" ? "Gratis · materi bisa dibuka" : "Gratis") : "Belum diatur"}
        placeholder="Isi harga rupiah"
        ariaLabel={`harga ${label} ${item.name}`}
        maxLength={20}
        inputMode="numeric"
        collapseSpaces={false}
        disabled={Boolean(savingField && savingField !== `${packageKey}:price`)}
        onSave={(next) => saveField("price", next)}
      />
      <CustomSwitch
        label="Gratis"
        checked={pkg.free === true}
        disabled={Boolean(savingField)}
        onChange={(checked) => {
          onSavingFieldChange(`${packageKey}:free`);
          void persistBlueprintPackages(
            queryClient,
            item,
            entries.map(([key, entry]) => [key, key === packageKey
              ? { ...entry, free: checked, price: checked ? null : entry.price }
              : entry] as [string, Row]),
            item.deletedPackages,
          ).then(() => pushToast("success", checked
            ? `${label} ${item.name} sekarang gratis${packageKey === "blueprint" ? " — materi bisa dibuka" : ""}.`
            : `Saklar gratis ${label} ${item.name} dimatikan — isi harganya.`))
            .catch((e) => pushToast("error", e instanceof Error ? e.message : "Saklar gratis belum bisa disimpan."))
            .finally(() => onSavingFieldChange(null));
        }}
      />
      {confirmingDelete ? (
        <span className="blueprint-package-delete-confirm" role="group"
          aria-label={`Konfirmasi paket ${label} ${item.name} tidak ditawarkan`}>
          <span>Jadikan tidak ditawarkan?</span>
          <button
            type="button"
            className="blueprint-package-delete-btn danger"
            disabled={Boolean(savingField)}
            onClick={() => void deletePackage()}
          >
            {savingField === `${packageKey}:delete` ? "Menyimpan…" : "Tidak ditawarkan"}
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
          aria-label={`Jadikan paket ${label} ${item.name} tidak ditawarkan`}
          data-tip="Jadikan tidak ditawarkan"
          disabled={Boolean(savingField)}
          onClick={() => setConfirmingDelete(true)}
        >
          <Icon name="trash" size={15} />
        </button>
      )}
    </span>
  );
}

/** Baris opsi paket yang belum ditawarkan: tetap tampil seragam
    di daftar tiga opsi, berstatus Tidak ditawarkan, dan bisa
    ditawarkan dari barisnya (harga awal belum diatur, bukan
    gratis; lalu isi harga/coret atau nyalakan saklar Gratis). */
function BlueprintMissingPackageInline({
  item,
  packageKey,
  label,
  entries,
  savingField,
  onSavingFieldChange,
}: {
  item: BlueprintItem;
  packageKey: string;
  label: string;
  entries: [string, Row][];
  savingField: string | null;
  onSavingFieldChange: (field: string | null) => void;
}) {
  const queryClient = useQueryClient();
  const addPackage = async () => {
    onSavingFieldChange(`${packageKey}:add`);
    try {
      await persistBlueprintPackages(
        queryClient,
        item,
        [...entries, [packageKey, { label, price: null, priceBefore: null, free: false }]],
        item.deletedPackages.filter((d) => d.key !== packageKey),
      );
      pushToast("success", `Paket ${label} ${item.name} ditawarkan. Atur harganya di barisnya.`);
    } catch (e) {
      pushToast("error", e instanceof Error
        ? e.message
        : `Paket ${label} belum bisa ditawarkan. Coba lagi.`);
    } finally {
      onSavingFieldChange(null);
    }
  };
  return (
    <span className="blueprint-price-inline">
      <span className="chip grey">Tidak ditawarkan</span>
      <button
        type="button"
        className="inline-edit-chip"
        aria-label={`Tawarkan paket ${label} ${item.name}`}
        disabled={Boolean(savingField)}
        onClick={() => void addPackage()}
      >
        {savingField === `${packageKey}:add` ? "Menyimpan…" : "+ Tawarkan"}
      </button>
    </span>
  );
}

/** SATU komponen template baris paket: dirender untuk ketiga
    opsi taksonomi (dan kunci asing lama) — ditawarkan tampil
    harga/harga coret/saklar Gratis, belum ditawarkan tampil
    status + tombol Tawarkan. Tidak ada baris per paket yang
    ditulis sendiri-sendiri. */
function BlueprintPackageRow({
  item,
  packageKey,
  label,
  pkg,
  entries,
  savingField,
  onSavingFieldChange,
}: {
  item: BlueprintItem;
  packageKey: string;
  label: string;
  pkg?: Row;
  entries: [string, Row][];
  savingField: string | null;
  onSavingFieldChange: (field: string | null) => void;
}): DetailField {
  const legacy = packageKey === BLUEPRINT_LEGACY_PACKAGE_KEY;
  return [legacy ? `${label} (paket lama)` : label, pkg ? (
    <>
    {legacy && (
      <span className="chip amber" style={{ marginRight: 6 }}>
        Paket lama, di luar tiga paket — perlu keputusan: pindah ke
        Blueprint + Aplikasi + SOP atau hapus
      </span>
    )}
    <BlueprintPackagePriceInline
      key={`harga:${packageKey}:${s(pkg.price)}:${s(pkg.priceBefore)}:${pkg.free === true}`}
      item={item}
      packageKey={packageKey}
      pkg={pkg}
      entries={entries}
      savingField={savingField}
      onSavingFieldChange={onSavingFieldChange}
    />
    </>
  ) : (
    <BlueprintMissingPackageInline
      key={`belum:${packageKey}`}
      item={item}
      packageKey={packageKey}
      label={label}
      entries={entries}
      savingField={savingField}
      onSavingFieldChange={onSavingFieldChange}
    />
  )];
}

/** Kartu Katalog & harga modal blueprint. Tiga opsi paket
    selalu tampil seragam untuk semua blueprint — Blueprint
    Saja, Blueprint + SOP, Blueprint + Aplikasi + SOP —
    masing-masing dengan harga, harga coret, saklar Gratis,
    atau status Tidak ditawarkan, satu template baris yang
    sama. Kunci lama blueprint_app (di luar taksonomi) tetap
    tampil sesudahnya sebagai baris paket lama yang perlu
    keputusan pemilik, tidak disembunyikan dan tidak hilang
    saat simpan. Slot template lama yang salah kunci
    ditampilkan di baris Blueprint + SOP (isi sebenarnya),
    baris Aplikasi + SOP berstatus tidak ditawarkan; simpan
    berikutnya menulisnya ke kunci yang benar. State simpan
    bersama mengunci baris lain selama satu nilai disimpan. */
function BlueprintCatalogCard({
  item,
  priceEntries,
}: {
  item: BlueprintItem;
  priceEntries: [string, Row][];
}) {
  const [savingField, setSavingField] = useState<string | null>(null);
  const effective = effectiveBlueprintPackages(item);
  const byKey = Object.fromEntries(priceEntries);
  const misplaced = isMisplacedTemplatePackage(
    "blueprint_app_template", byKey.blueprint_app_template, byKey, item.bundleApp,
  );
  const displayEntries: [string, Row][] = misplaced
    ? [
      ...priceEntries.filter(([k]) => k !== "blueprint_app_template" && k !== "blueprint_template"),
      ["blueprint_template", byKey.blueprint_app_template ?? {}],
    ]
    : priceEntries;
  const displayByKey = Object.fromEntries(displayEntries);
  const foreignKeys = [
    ...displayEntries.map(([k]) => k).filter((k) => !PACKAGE_ORDER.includes(k)),
    /* Kunci lama blueprint_app yang sudah dihapus tidak
       ditawarkan lagi — taksonomi hanya tiga paket. */
    ...item.deletedPackages
      .map((d) => d.key)
      .filter((k) => !PACKAGE_ORDER.includes(k)
        && k !== BLUEPRINT_LEGACY_PACKAGE_KEY && !displayByKey[k]),
  ];
  const optionRow = (key: string, label: string): DetailField =>
    BlueprintPackageRow({
      item, packageKey: key, label, pkg: displayByKey[key],
      entries: displayEntries, savingField,
      onSavingFieldChange: setSavingField,
    });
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
        ...BLUEPRINT_PACKAGE_TAXONOMY.map((option) => optionRow(option.key, option.label)),
        ...foreignKeys.map((key) => optionRow(
          key,
          key === BLUEPRINT_LEGACY_PACKAGE_KEY
            ? BLUEPRINT_LEGACY_PACKAGE_LABEL
            : s(displayByKey[key]?.label)
            || item.deletedPackages.find((d) => d.key === key)?.label
            || titleCase(key),
        )),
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
        void refreshControlData(queryClient);
        pushToast("success", category
          ? `Kategori ${item.name} tersimpan: ${category}.`
          : `Kategori ${item.name} dikosongkan.`);
      }}
    />
  );
}

/** Baris Mulai di kartu Blueprint: waktu mulai usaha yang tampil
    di kartu web ("Mulai 1–2 minggu"), edit langsung di barisnya.
    Nilai dari Supabase (meta.waktuMulai, fallback katalog); simpan
    menyamakan meta + katalog + terbitan web lewat
    api.saveBlueprintStartTime. Kosong tampil jujur belum diisi. */
function BlueprintStartTimeInline({ item }: { item: BlueprintItem }) {
  const queryClient = useQueryClient();
  return (
    <InlineEditText
      value={item.startTime}
      emptyLabel="Belum diisi"
      placeholder="cth. 1–2 minggu"
      ariaLabel={`waktu mulai ${item.name}`}
      maxLength={60}
      onSave={async (startTime) => {
        await api.saveBlueprintStartTime({ slug: item.slug, key: item.key, startTime });
        void refreshControlData(queryClient);
        pushToast("success", startTime
          ? `Mulai ${item.name} tersimpan: ${startTime}.`
          : `Mulai ${item.name} dikosongkan.`);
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
            void refreshControlData(queryClient);
            pushToast("success", next
              ? `${field.label} ${item.name} tersimpan: ${next}.`
              : `${field.label} ${item.name} dikosongkan.`);
          }}
        />,
      ] as DetailField)}
    />
  );
}

/** Kartu SEO per blueprint: title/description/keywords diedit
    langsung di barisnya, FAQ ditambah/dihapus per pasang tanya-jawab.
    Kosong = web memakai judul/deskripsi turunan. Simpan menyamakan
    meta.seo + katalog + terbitan publik lewat api.saveBlueprintSeo;
    harga/paket tidak disentuh. */
function BlueprintSeoCard({ item }: { item: BlueprintItem }) {
  const queryClient = useQueryClient();
  const [faq, setFaq] = useState(item.seo.faq);
  const [savingFaq, setSavingFaq] = useState(false);
  const save = async (seo: BlueprintSeo, pesan: string) => {
    await api.saveBlueprintSeo({ slug: item.slug, key: item.key, seo });
    void refreshControlData(queryClient);
    pushToast("success", pesan);
  };
  const faqDirty = JSON.stringify(faq) !== JSON.stringify(item.seo.faq);
  return (
    <CdInfoCard
      title="SEO blueprint"
      rows={[
        ["Judul SEO", (
          <InlineEditText
            key={`seo-title:${item.seo.title}`}
            value={item.seo.title}
            placeholder={`Blueprint ${item.name} — Modal, HPP & SOP`}
            ariaLabel={`Judul SEO ${item.name}`}
            maxLength={120}
            onSave={(title) => save({ ...item.seo, title },
              title ? `Judul SEO ${item.name} tersimpan.` : `Judul SEO ${item.name} dikosongkan.`)}
          />
        )],
        ["Deskripsi SEO", (
          <InlineEditText
            key={`seo-desc:${item.seo.description}`}
            value={item.seo.description}
            placeholder="Ringkasan blueprint untuk hasil pencarian Google"
            ariaLabel={`Deskripsi SEO ${item.name}`}
            maxLength={320}
            multiline
            onSave={(description) => save({ ...item.seo, description },
              description ? `Deskripsi SEO ${item.name} tersimpan.` : `Deskripsi SEO ${item.name} dikosongkan.`)}
          />
        )],
        ["Kata kunci", (
          <InlineEditText
            key={`seo-kw:${item.seo.keywords.join(",")}`}
            value={item.seo.keywords.join(", ")}
            placeholder="ide bisnis, modal usaha, SOP"
            ariaLabel={`Kata kunci SEO ${item.name}`}
            onSave={(text) => save(
              { ...item.seo, keywords: text.split(",").map((k) => k.trim()).filter(Boolean) },
              `Kata kunci SEO ${item.name} tersimpan.`)}
          />
        )],
        [`FAQ · ${faq.length}`, (
          <div key="seo-faq">
            {faq.map((entry, index) => (
              <div key={index}>
                <CustomTextInput
                  value={entry.q}
                  placeholder="Pertanyaan"
                  aria-label={`Pertanyaan FAQ ${index + 1} ${item.name}`}
                  onChange={(e) => setFaq(faq.map((f, i) =>
                    i === index ? { ...f, q: e.target.value } : f))}
                />
                <CustomTextArea
                  value={entry.a}
                  placeholder="Jawaban"
                  aria-label={`Jawaban FAQ ${index + 1} ${item.name}`}
                  onChange={(e) => setFaq(faq.map((f, i) =>
                    i === index ? { ...f, a: e.target.value } : f))}
                />
                <button
                  type="button" className="btn ghost"
                  onClick={() => setFaq(faq.filter((_, i) => i !== index))}
                >
                  Hapus FAQ
                </button>
              </div>
            ))}
            <button
              type="button" className="btn ghost"
              onClick={() => setFaq([...faq, { q: "", a: "" }])}
            >
              Tambah FAQ
            </button>
            {faqDirty && (
              <button
                type="button" className="btn" disabled={savingFaq}
                onClick={async () => {
                  setSavingFaq(true);
                  try {
                    await save({ ...item.seo, faq }, `FAQ SEO ${item.name} tersimpan.`);
                  } catch (error) {
                    pushToast("error", error instanceof Error
                      ? error.message : "FAQ SEO belum tersimpan.");
                  } finally {
                    setSavingFaq(false);
                  }
                }}
              >
                Simpan FAQ
              </button>
            )}
          </div>
        )],
      ]}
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
              void refreshControlData(queryClient);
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
      await refreshControlData(queryClient);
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
      data-tip={!item.cms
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
      await refreshControlData(queryClient);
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
        data-tip={noDoc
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
        data-tip={noDoc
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
                {item.featured && (
                  <span className="chip orange">Pilihan #{item.featuredOrder ?? "—"}</span>
                )}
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
                ["Mulai", (
                  <BlueprintStartTimeInline
                    key={`mulai:${item.startTime}`}
                    item={item}
                  />
                )],
                ["Alamat", <span className="mono" key="slug">{item.slug}</span>],
                ["Status", (
                  <span className={`chip ${blueprintStatusChip(item.status)}`} key="st">
                    {blueprintStatusLabel(item.status)}
                  </span>
                )],
                ["Kartu Pilihan", (
                  <BlueprintFeaturedInline
                    key={`pilihan:${item.featured}:${item.featuredOrder ?? ""}`}
                    item={item}
                    items={allItems}
                  />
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
            <BlueprintSeoCard
              key={`${item.slug}:seo:${JSON.stringify(item.seo)}`}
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

function BlueprintList({
  ctx,
  items,
  q,
  setQ,
}: {
  ctx: Ctx;
  items: BlueprintItem[];
  q: string;
  setQ: (value: string) => void;
}) {
  const [subTab, setSubTab] = useState<"blueprint" | "draft">("blueprint");
  const [page, setPage] = useState(1);
  /* Pencarian menyaring kedua sub-tab sekaligus (hitungan di tab
     ikut hasil saringan), dicari dari nama, slug, kategori, bundle,
     status, waktu mulai, estimasi, dan ringkasan harga yang tampil
     di kartu. Panel Kartu Pilihan di atas disembunyikan selama
     pencarian aktif supaya hasil pencarian langsung terlihat;
     panel muncul lagi begitu pencarian dikosongkan. */
  const found = items.filter((x) => blueprintMatchesSearch([
    x.name,
    x.slug,
    x.key,
    x.category,
    x.bundleApp ? `bundle ${x.bundleApp}` : "",
    blueprintStatusLabel(x.status),
    x.startTime ? `Mulai ${x.startTime}` : "",
    x.estimate.modal ? `Modal ${x.estimate.modal}` : "",
    x.estimate.balikModal ? `balik modal ${x.estimate.balikModal}` : "",
    blueprintPriceSummary(x),
    x.featured ? `Pilihan ${x.featuredOrder ?? ""}` : "",
    x.chapterCount ? `${x.chapterCount} bab` : "",
  ], q));
  /* Tab mengikuti status dokumen: Tayang di Blueprint, Draft
     (dan yang belum ada dokumennya) di Draft Blueprint. */
  const tayang = found.filter((x) => x.status === "tayang");
  const draft = found.filter((x) => x.status !== "tayang");
  const list = subTab === "blueprint" ? tayang : draft;
  const otherCount = subTab === "blueprint" ? draft.length : tayang.length;
  const searching = q.trim().length > 0;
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
      <SearchAddActions
        className="blueprint-search-toolbar"
        searchLabel="Cari blueprint"
        placeholder="Cari nama, kategori, atau bundle blueprint…"
        value={q}
        onChange={(value) => { setQ(value); setPage(1); }}
        hideAdd
      >
        <div className="tabs sub-tabs" role="tablist" aria-label="Daftar blueprint">
          <button className={subTab === "blueprint" ? "on" : ""} onClick={() => switchTab("blueprint")}>
            Blueprint · {tayang.length}
          </button>
          <button className={subTab === "draft" ? "on" : ""} onClick={() => switchTab("draft")}>
            Draft Blueprint · {draft.length}
          </button>
        </div>
      </SearchAddActions>
      {pageItems.length === 0
        ? searching
          ? <CdEmpty icon="laporan" title="Tidak ada blueprint yang cocok"
              text={otherCount > 0
                ? `Tidak ada hasil di tab ${subTab === "blueprint" ? "Blueprint" : "Draft Blueprint"}. Ada ${num(otherCount)} hasil di tab ${subTab === "blueprint" ? "Draft Blueprint" : "Blueprint"} — pindah tab untuk melihatnya, atau kosongkan pencarian.`
                : "Coba kata kunci lain, atau kosongkan pencarian untuk melihat semua blueprint."} />
          : <CdEmpty icon="laporan" title="Belum ada blueprint"
              text={subTab === "blueprint"
                ? "Belum ada blueprint tayang. Yang draft ada di tab Draft Blueprint."
                : "Belum ada blueprint draft."} />
        : (
          <div className="blueprint-grid">
            {pageItems.map((item) => {
              const gratis = blueprintMaterialAccess(effectiveBlueprintPackages(item)) === "gratis";
              const meta = [
                item.chapterCount ? `${num(item.chapterCount)} bab` : "",
                item.category,
                item.bundleApp ? `bundle ${item.bundleApp}` : "",
                item.startTime ? `Mulai ${item.startTime}` : "",
              ].filter(Boolean).join(" · ");
              return (
                <button
                  key={item.slug}
                  type="button"
                  className={`blueprint-card${item.status === "tayang" ? "" : " draft"}`}
                  aria-label={`Lihat detail blueprint ${item.name}`}
                  onClick={() => openBlueprintDetail(ctx, item.slug)}
                >
                  <BlueprintThumb key={item.imageUrl} item={item} />
                  <span className="blueprint-card-main">
                    <span className="blueprint-card-top">
                      <b>{item.name}</b>
                      <span className="chev"><Icon name="chev" size={18} /></span>
                    </span>
                    {meta && <span className="blueprint-card-meta">{meta}</span>}
                    {item.estimate.modal && (
                      <span className="blueprint-card-meta">
                        Modal {item.estimate.modal}
                        {item.estimate.balikModal ? ` · balik modal ${item.estimate.balikModal}` : ""}
                      </span>
                    )}
                    <span className="blueprint-card-foot">
                      <span className="blueprint-card-price">{blueprintPriceSummary(item)}</span>
                      <span className="blueprint-card-chips">
                        {item.featured && (
                          <span className="chip orange">Pilihan #{item.featuredOrder ?? "—"}</span>
                        )}
                        {gratis && <span className="chip green">Gratis</span>}
                        {item.syncIssues.length > 0 && (
                          <span className="chip amber">Perlu sinkron</span>
                        )}
                        {item.revisions.length > 0 && (
                          <span className="chip grey">{num(item.revisions.length)} revisi</span>
                        )}
                        <span className={`chip ${blueprintStatusChip(item.status)}`}>
                          {blueprintStatusLabel(item.status)}
                        </span>
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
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


/* ---------- Kartu Pilihan blueprint ----------
   Pilihan pemilik yang tampil di atas katalog web Ide Bisnis.
   Sumber kebenaran Supabase: meta.featured/meta.featuredOrder
   dokumen CMS + salinan featured/featuredOrder entri katalog.
   Hanya blueprint tayang yang tampil di katalog boleh dipilih;
   pilihan draft/tidak tampil tidak muncul di web. */
const blueprintFeaturedEligible = (item: BlueprintItem): boolean =>
  item.status === "tayang"
  && item.inCatalog
  && s(item.catalog?.status).toLowerCase() === "tampil"
  && item.catalog?.visible === true;

const featuredSlugsOf = (items: BlueprintItem[]): string[] =>
  items
    .filter((x) => x.featured)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99)
      || a.name.localeCompare(b.name, "id"))
    .map((x) => x.slug);

function useSaveBlueprintFeatured() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slugs: string[]) => api.saveBlueprintFeatured({ slugs }),
    onSuccess: async (_res, slugs) => {
      await refreshControlData(queryClient);
      pushToast("success", slugs.length > 0
        ? `Kartu Pilihan tersimpan: ${slugs.length} blueprint.`
        : "Kartu Pilihan dikosongkan.");
    },
    onError: (e) => {
      pushToast("error", e instanceof Error
        ? e.message
        : "Kartu Pilihan belum bisa disimpan. Coba lagi sebentar lagi.");
    },
  });
}

function BlueprintFeaturedPanel({ items }: { items: BlueprintItem[] }) {
  const save = useSaveBlueprintFeatured();
  const bySlug = new Map(items.map((x) => [x.slug, x]));
  const featured = featuredSlugsOf(items)
    .map((slug) => bySlug.get(slug))
    .filter((x): x is BlueprintItem => Boolean(x));
  const candidates = items.filter(
    (x) => blueprintFeaturedEligible(x) && !x.featured,
  );
  const slugs = featured.map((x) => x.slug);
  const move = (index: number, delta: number) => {
    const next = [...slugs];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    save.mutate(next);
  };
  return (
    <section className="card featured-panel" aria-label="Kartu Pilihan blueprint">
      <div className="card-head">
        <div>
          <h2>Kartu Pilihan <span className="chip orange">{featured.length} kartu</span></h2>
          <div className="card-sub">
            Blueprint pilihan yang tampil di atas katalog web Ide Bisnis,
            urut nomor. Hanya blueprint tayang yang tampil di katalog
            yang bisa dipilih.
          </div>
        </div>
      </div>
      {featured.length === 0 ? (
        <p className="featured-empty">
          Belum ada Kartu Pilihan. Tambahkan blueprint tayang di bawah ini.
        </p>
      ) : (
        <ol className="featured-list">
          {featured.map((item, index) => (
            <li key={item.slug} className="featured-row">
              <span className="featured-order" aria-label={`Urutan ${index + 1}`}>
                {index + 1}
              </span>
              <BlueprintThumb key={item.imageUrl} item={item} />
              <span className="featured-main">
                <b>{item.name}</b>
                <span>{item.slug}</span>
              </span>
              <span className="featured-actions">
                <button type="button" className="mini-btn"
                  aria-label={`Naikkan ${item.name}`}
                  disabled={save.isPending || index === 0}
                  onClick={() => move(index, -1)}>
                  Naik
                </button>
                <button type="button" className="mini-btn"
                  aria-label={`Turunkan ${item.name}`}
                  disabled={save.isPending || index === featured.length - 1}
                  onClick={() => move(index, 1)}>
                  Turun
                </button>
                <button type="button" className="mini-btn danger"
                  aria-label={`Lepas ${item.name} dari Kartu Pilihan`}
                  disabled={save.isPending}
                  onClick={() => save.mutate(slugs.filter((slug) => slug !== item.slug))}>
                  Lepas
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}
      {candidates.length > 0 && (
        <div className="featured-add">
          <CustomSelect
            ariaLabel="Tambah blueprint ke Kartu Pilihan"
            value=""
            placeholder="Tambah blueprint tayang…"
            disabled={save.isPending}
            options={candidates.map((x) => ({ value: x.slug, label: x.name }))}
            onChange={(slug) => { if (slug) save.mutate([...slugs, slug]); }}
          />
        </div>
      )}
    </section>
  );
}

/* Baris tandai/lepas Kartu Pilihan di modal detail blueprint. */
function BlueprintFeaturedInline({
  item,
  items,
}: {
  item: BlueprintItem;
  items: BlueprintItem[];
}) {
  const save = useSaveBlueprintFeatured();
  const slugs = featuredSlugsOf(items);
  if (item.featured) {
    return (
      <span className="featured-inline">
        <span className="chip orange">Pilihan #{item.featuredOrder ?? "—"}</span>
        <button type="button" className="mini-btn danger"
          aria-label={`Lepas ${item.name} dari Kartu Pilihan`}
          disabled={save.isPending}
          onClick={() => save.mutate(slugs.filter((slug) => slug !== item.slug))}>
          Lepas
        </button>
      </span>
    );
  }
  if (!blueprintFeaturedEligible(item)) {
    return <span>Belum bisa dipilih — blueprint harus tayang dan tampil di katalog.</span>;
  }
  return (
    <span className="featured-inline">
      <span>Bukan Kartu Pilihan</span>
      <button type="button" className="mini-btn"
        aria-label={`Jadikan ${item.name} Kartu Pilihan`}
        disabled={save.isPending}
        onClick={() => save.mutate([...slugs, item.slug])}>
        Jadikan Pilihan
      </button>
    </span>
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
  const [blueprintQuery, setBlueprintQuery] = useState("");
  if (part === "blueprint") {
    const items = buildBlueprintItems(ctx.data);
    const draftCount = items.filter((x) => x.status === "draf").length;
    const searching = blueprintQuery.trim().length > 0;
    return (
      <div>
        <h3 className="cd-section-title">
          Blueprint Ide Bisnis <span>{items.length}</span>
          {draftCount > 0 && <span className="chip amber">{draftCount} draft</span>}
        </h3>
        {!searching && <BlueprintFeaturedPanel items={items} />}
        <BlueprintList
          ctx={ctx}
          items={items}
          q={blueprintQuery}
          setQ={setBlueprintQuery}
        />
      </div>
    );
  }

  return (
    <div>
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
  return `${s(c.nama)} ${s(c.wa)} ${s(c.alamat)} ${s(c.kota)} ${s(c.provinsi)} ${s(c.kode_referral)} ${s(c.status_kontak_utama)} ${businesses} ${extras}`.toLowerCase();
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
    refreshControlData(queryClient);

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
      className="crud-form km-form"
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
          <button type="button" className="icon-btn km-add-icon"
            aria-label="Tambah kontak tambahan" data-tip="Tambah kontak tambahan"
            disabled={extras.length >= 10}
            onClick={() =>
              setExtras((prev) => [...prev, { nama: "", wa: "", status: "" }])}>
            <Icon name="plus" />
          </button>
        </div>
        {extras.length === 0 && (
          <p className="extra-contacts-empty">
            Belum ada kontak tambahan. Tekan ikon tambah untuk menambahkan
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
            {!inline && (
              <button type="button" className="btn ghost" onClick={onCancel}>Batal</button>
            )}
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
/* Kartu Kode diskon & referral. Tempat UTAMA di menu Klien &
   Mitra (kode itu milik mitra/klien, universal semua aplikasi);
   di Laporan kartu yang sama tampil sebagai mirror ringkasan
   data aslinya, tanpa tombol tambah. Satu komponen, satu sumber
   license_codes ber-pemilik. */
function KodeDiskonCard({ ctx, mirror = false }: { ctx: Ctx; mirror?: boolean }) {
  const d = ctx.data;
  const partners = rows(d, "referral_partners");
  const clients = rows(d, "clients");
  const ownerName = (c: Row) => {
    const partner = partners.find((x) => s(x.id) === s(c.owner_partner_id));
    if (partner) return s(partner.nama) || "Mitra";
    const client = clients.find((x) => s(x.id) === s(c.owner_client_id));
    if (client) return s(client.nama_pemilik) || s(client.nama_usaha) || "Klien";
    return "";
  };
  const codes = rows(d, "license_codes").filter((c) =>
    s(c.kind) !== "referral" || Boolean(s(c.owner_partner_id) || s(c.owner_client_id) || s(c.owner_unit_id) || s(c.global_identity_id)));
  const redemptions = rows(d, "code_redemptions");
  const diskonTerpakai = redemptions.reduce((a, r) => a + n(r.discount_value), 0);
  return (
    <section className="card">
      <div className="card-head">
        <div><h2>Kode diskon & referral</h2><div className="card-sub">{codes.length} kode · {redemptions.length}× terpakai · diskon terpakai {rp(diskonTerpakai)}{mirror ? " · cerminan dari Klien & Mitra" : ""}</div></div>
        {!mirror && <div className="spacer"><AddIconButton label="Tambah kode" onClick={() => ctx.crud(universalCodeConfig())} /></div>}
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
              <span>{ownerName(c) ? `${ownerName(c)} · ` : ""}{titleCase(s(c.kind))} · {s(c.app_type) && s(c.app_type) !== "*" ? titleCase(s(c.app_type)) : "semua aplikasi"} · terpakai {num(n(c.discount_used_count) + n(c.redeem_used_count))}×</span>
            </span>
            {statusChip(s(c.status))}
            <span className="chev"><Icon name="chev" size={18} /></span>
          </button>
          ))}
        </Paged>}
    </section>
  );
}

/* Kartu Pencairan mitra. Tempat UTAMA di menu Klien & Mitra
   (pencairan itu milik mitra); di Laporan kartu yang sama tampil
   sebagai mirror ringkasan, tanpa tombol tambah. */
function PencairanMitraCard({ ctx, mirror = false }: { ctx: Ctx; mirror?: boolean }) {
  const payouts = rows(ctx.data, "payout_requests");
  return (
    <section className="card">
      <div className="card-head">
        <div><h2>Pencairan mitra ({payouts.length})</h2><div className="card-sub">Permintaan pencairan saldo fee mitra, tunai atau beli lisensi. Mitra maks tanggal 7, user biasa maks tanggal 14 bulan berikutnya.{mirror ? " Cerminan dari Klien & Mitra." : ""}</div></div>
        {!mirror && <div className="spacer"><AddIconButton label="Tambah pencairan" onClick={() => ctx.crud(payoutConfig())} /></div>}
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
  );
}

function Klien({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"daftar" | "prospek" | "outreach">("daftar");
  const [filter, setFilter] = useState<"semua" | "klien" | "mitra" | "hybrid" | "arsip">("semua");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const d = ctx.data;
  const contacts = rows(d, "crm_contacts");
  const activeContacts = contacts.filter((c) => !isContactArchived(c));
  const archivedContacts = contacts.filter((c) => isContactArchived(c));
  const orders = rows(d, "ide_bisnis_orders");
  /* Daftar verifikasi urut terbaru, sama seperti preview. */
  const pending = orders
    .filter((o) => ["menunggu_pembayaran", "menunggu_verifikasi"].includes(s(o.status)))
    .sort((x, y) => s(y.created_at).localeCompare(s(x.created_at)));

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
        <button className={tab === "prospek" ? "on" : ""} onClick={() => setTab("prospek")}>
          Prospek · {num(arr(rows(d, "settings").find((r) => s(r.key) === "prospek")?.value).length)}
        </button>
        <button className={tab === "outreach" ? "on" : ""} onClick={() => { setTab("outreach"); setPage(0); }}>
          Outreach · {num(rows(d, "outreach_contacts").length)}
        </button>
      </div>

      {/* Daftar verifikasi selalu dari data live Supabase hasil
          bootstrap; tidak ada overlay CRUD/snapshot lokal yang bisa
          menghidupkan lagi pesanan TES yang sudah dibersihkan dari
          Supabase (akar masalah di preview). Tombol Muat ulang
          khusus daftar ini membaca antrean terbaru. */}
      {pending.length > 0 && tab === "daftar" && (
        <section className="card" style={{ borderColor: "var(--amber)" }}>
          <div className="card-head">
            <div><h2>Verifikasi pesanan ({pending.length})</h2>
              <div className="card-sub">Pesanan Ide Bisnis yang menunggu pembayaran atau verifikasi.</div></div>
            <button type="button" className="btn ghost small" onClick={() => void ctx.refresh(["ide_bisnis_orders"])}>
              <Icon name="sinkron" size={16} /> Muat ulang
            </button>
          </div>
          <Paged items={pending} label="pesanan menunggu">
            {(pageItems) => (
            <div className="km-grid">
              {pageItems.map((o) => (
              <button key={s(o.id)} type="button" className="km-card"
                aria-label={`Lihat detail pesanan ${s(o.buyer_name) || "pembeli"}`}
                onClick={() => openOrderDetail(ctx, o, { allowReject: true })}>
                <span className="km-card-top">
                  <span className="qico amber"><Icon name="wallet" /></span>
                  <span className="km-card-name">{s(o.buyer_name) || "Pembeli"}</span>
                  <span className="chev"><Icon name="chev" size={18} /></span>
                </span>
                <span className="km-card-meta">{displayName(o.blueprint_slug)} · Paket {displayName(o.package_key)}</span>
                <span className="km-card-meta">{displayName(o.payment_method)} · {fmtDateTime(o.created_at)}{verifiedSuffix(o.verified_at)}</span>
                <span className="km-card-foot">
                  <b>{rp(o.amount)}</b>
                  {statusChip(s(o.status))}
                  <span className={`chip ${orderHasProof(o) ? "green" : "grey"}`}>
                    {orderHasProof(o) ? "Bukti masuk" : "Belum ada bukti"}
                  </span>
                </span>
              </button>
              ))}
            </div>
            )}
          </Paged>
        </section>
      )}

      {tab === "daftar" && <LisensiPesananCard />}
      {tab === "daftar" && <KodeDiskonCard ctx={ctx} />}
      {tab === "daftar" && <PencairanMitraCard ctx={ctx} />}

      {tab === "prospek" ? (
        <ProspekMenu value={rows(d, "settings").find((r) => s(r.key) === "prospek")?.value} onRefresh={ctx.refresh} />
      ) : tab === "daftar" ? (
        <>
          <SearchAddActions
            searchLabel="Cari klien atau mitra"
            placeholder="Cari nama, WA, kota, kode referral…"
            value={q}
            onChange={setQ}
            addLabel="Tambah kontak"
            onAdd={() => openContactForm(ctx, null)}
          >
            <div className="seg" role="group" aria-label="Filter peran">
              {(["semua", "klien", "mitra", "hybrid", "arsip"] as const).map((f) => (
                <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
                  {f === "semua" ? "Semua" : f === "hybrid" ? "Klien+Mitra" : f === "arsip" ? `Arsip · ${archivedContacts.length}` : titleCase(f)}
                </button>
              ))}
            </div>
          </SearchAddActions>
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
                  {(pageItems, offset) => (
                  <div className="km-grid">
                    {pageItems.map((c, i) => (
                    <button key={s(c.identity_key) || offset + i} type="button" className="km-card"
                      aria-label={`Lihat detail kontak ${s(c.nama) || "tanpa nama"}`}
                      onClick={() => openContact(ctx, c)}>
                      <span className="km-card-top">
                        <UserAvatar text={initials(s(c.nama))} url={s(c.avatar_url)} className="avatar km-avatar" />
                        <span className="km-card-name">{s(c.nama) || "Tanpa nama"}</span>
                        <span className="chev"><Icon name="chev" size={18} /></span>
                      </span>
                      <span className="km-card-meta">{s(c.wa) || "WhatsApp belum tercatat"}</span>
                      <span className="km-card-meta">
                        {s(c.alamat) || [s(c.kota), s(c.provinsi)].filter(Boolean).join(", ") || "Alamat belum tercatat"}
                        {arr(c.app_types).length > 0 ? ` · ${arr(c.app_types).map(s).join(", ")}` : ""}
                      </span>
                      <span className="km-card-foot">
                        {kinds(c).includes("klien") && <span className="chip blue">Klien{s(c.status_klien) ? ` · ${statusLabel(c.status_klien)}` : ""}</span>}
                        {kinds(c).includes("mitra") && <span className="chip orange">Mitra{s(c.status_mitra) && s(c.status_mitra) !== "aktif" ? ` · ${statusLabel(c.status_mitra)}` : ""}</span>}
                        {extraContactsOf(c).length > 0 && (
                          <span className="chip blue">+{extraContactsOf(c).length} kontak</span>
                        )}
                        {isContactArchived(c) && <span className="chip grey">Arsip</span>}
                      </span>
                    </button>
                    ))}
                  </div>
                  )}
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
      await refreshControlData(queryClient);
      onDone?.();
    },
    onError: (e) => {
      void refreshControlData(queryClient);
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
      <SearchAddActions
        searchLabel="Cari outreach"
        placeholder="Cari nama usaha, WA, alamat…"
        value={q}
        onChange={(v) => { setQ(v); setPage(0); }}
        addLabel="Tambah outreach"
        onAdd={() => ctx.crud(outreachConfig())}
      >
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
      </SearchAddActions>
      <section className="card">
        <div className="card-head"><div>
          <h2>Daftar outreach ({num(filtered.length)})</h2>
          <div className="card-sub">Calon klien yang sedang ditindaklanjuti · {num(waMsgs.length)} riwayat tindak lanjut WhatsApp tercatat.</div>
        </div></div>
        {slice.length === 0
          ? <Empty title="Tidak ada kontak yang cocok" text="Coba ubah status, kategori, atau kata kunci pencarian." />
          : <div className="km-grid">
              {slice.map((o) => {
                const msgs = waMsgs.filter((m) => s(m.outreach_contact_id) === s(o.id));
                return (
                  <button key={s(o.id)} type="button" className="km-card"
                    aria-label={`Lihat detail outreach ${s(o.nama) || "kontak"}`}
                    onClick={() => openOutreachDetail(ctx, o, msgs)}>
                    <span className="km-card-top">
                      <span className="qico amber"><Icon name="send" /></span>
                      <span className="km-card-name">{s(o.nama) || "Tanpa nama"}</span>
                      <span className="chev"><Icon name="chev" size={18} /></span>
                    </span>
                    <span className="km-card-meta">{s(o.kategori) || "Tanpa kategori"} · {s(o.nomor_wa) || "WhatsApp belum tercatat"}</span>
                    <span className="km-card-meta km-card-addr">{s(o.alamat) || "Alamat belum tercatat"}</span>
                    <span className="km-card-foot">
                      {statusChip(s(o.status))}
                      {msgs.length > 0 && <span className="chip green">{msgs.length} WA</span>}
                      {n(o.sent_count) > 0 && <span className="chip grey">{num(n(o.sent_count))}× dihubungi</span>}
                    </span>
                  </button>
                );
              })}
            </div>}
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
                    <button key={s(l.id)} type="button" className="row-item an-row"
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
  const busy = confirmArchive || confirmDelete;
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
      await refreshControlData(queryClient);
      setConfirmArchive(false);
      const message =
        `${archived ? "Kontak dipulihkan" : "Kontak diarsipkan"}: ${contactSummary(res.contact)}.` +
        (res.notes.length > 0 ? ` ${res.notes.join(" ")}` : "");
      setSuccess(message);
      pushToast("success", message);
    },
    onError: (e) => {
      void refreshControlData(queryClient);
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
      await refreshControlData(queryClient);
      setConfirmDelete(false);
      setDeleted(true);
      setSuccess(
        "Kontak sudah dihapus permanen." +
          (res.notes.length > 0 ? ` ${res.notes.join("; ")}.` : ""),
      );
    },
    onError: (e) => {
      void refreshControlData(queryClient);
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

  const confirmRef = useRef<HTMLElement | null>(null);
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
  /* Data kontak langsung diedit di tab Ringkasan (tanpa tombol Ubah
     kontak): formnya selalu tampil, kartu identitas/kontak tambahan
     yang mengulang isi form dibuang. */
  const ringkasan = (
    <div>
      <section className="cd-edit" aria-label="Data kontak">
        <ContactForm
          key={`${s(c.client_id)}:${s(c.partner_id)}:${s(c.wa)}`}
          ctx={ctx}
          contact={c}
          inline
          onDone={(message) => {
            if (message) {
              setSuccess(message);
              pushToast("success", message);
            }
          }}
          onCancel={() => undefined}
        />
      </section>
      <div className="cd-info-grid" style={{ marginTop: 14 }}>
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
            ["Terakhir terlihat", fmtDateTime(c.last_seen)],
          ]}
        />
        {memberships.length > 0 && (
          <section className="cd-card">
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
      text="Tambahkan peran Mitra di tab Ringkasan untuk membuat kode referral dan dompetnya."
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
    <div className="cd km-detail">
      {(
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
        /* Hapus di footer menyesuaikan tab: hapus kontak hanya di
           Ringkasan; tab lain daftar item (outlet, pesanan, WA),
           itemnya dihapus dari detail item itu sendiri. */
        footerForTab={(tabId) => (tabId === "ringkasan" ? (
          <button className="btn cd-delete-btn" disabled={busy}
            onClick={() => {
              setSuccess("");
              setDeleteUnderstood(false);
              setForceUnderstood(false);
              setServerBlocked(false);
              setConfirmDelete(true);
            }}>
            <Icon name="trash" size={16} /> Hapus kontak
          </button>
        ) : null)}
        onActiveChange={() => {
          setConfirmDelete(false);
          setDeleteUnderstood(false);
          setForceUnderstood(false);
        }}
      />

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

      {(
        <SheetFooter>
          <button className={`btn ghost${archived ? " cd-restore-btn" : ""}`} disabled={busy}
            onClick={() => { setSuccess(""); setConfirmArchive(true); }}>
            <Icon name={archived ? "restore" : "archive"} size={16} />
            {archived ? "Pulihkan kontak" : "Arsipkan kontak"}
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
        avatarUrl: s(shown.avatar_url),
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
function LpBars({ items, empty }: { items: [string, number][]; empty: string }) {
  if (items.length === 0) return <p className="an-empty">{empty}</p>;
  const max = Math.max(1, ...items.map(([, value]) => value));
  const total = items.reduce((a, [, value]) => a + value, 0);
  return (
    <div className="an-bars lp-money-bars">
      {items.slice(0, 8).map(([label, value]) => (
        <div className="bar-row" key={label}>
          <span className="an-bar-label" data-tip={label}>{label}</span>
          <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(value / max) * 100}%` }} /></span>
          <b>{rp(value)}<small>{total > 0 ? ` · ${Math.round((value / total) * 100)}%` : ""}</small></b>
        </div>
      ))}
    </div>
  );
}

function Laporan({ ctx }: { ctx: Ctx }) {
  const d = ctx.data;
  const orders = rows(d, "ide_bisnis_orders");
  const verified = orders.filter((o) => s(o.status) === "terverifikasi");
  const pending = orders.filter((o) => ["menunggu_pembayaran", "menunggu_verifikasi"].includes(s(o.status)));
  const needVerify = orders.filter((o) => s(o.status) === "menunggu_verifikasi");
  const clients = rows(d, "clients");
  const paidClients = clients.filter((c) => n(c.price_paid) > 0);
  const payouts = rows(d, "payout_requests");
  const payoutPending = payouts.filter((p) => ["menunggu", "pending", "menunggu_verifikasi", "diproses"].includes(s(p.status)));
  const payoutPaid = payouts.filter((p) => ["dibayar", "selesai", "paid", "terverifikasi"].includes(s(p.status)));
  const wallets = rows(d, "referral_wallets");
  /* Hitungan "Kode tersedia" Laporan = mirror definisi kartu
     utama KodeDiskonCard: kode ber-pemilik saja, kode referral
     yatim tanpa pemilik tidak dihitung. */
  const codes = rows(d, "license_codes").filter((c) =>
    s(c.kind) !== "referral" || Boolean(s(c.owner_partner_id) || s(c.owner_client_id) || s(c.owner_unit_id) || s(c.global_identity_id)));
  const redemptions = rows(d, "code_redemptions");
  const referralItems = rows(d, "referral_items").filter((r) => r.is_test !== true && s(r.status) === "terverifikasi");
  const sum = (list: Row[], key: string) => list.reduce((a, r) => a + n(r[key]), 0);
  const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");
  const groupMoney = (list: Row[], label: (r: Row) => string, value: (r: Row) => number) => {
    const map = new Map<string, number>();
    for (const r of list) map.set(label(r), (map.get(label(r)) ?? 0) + value(r));
    return [...map.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]) as [string, number][];
  };
  const groupCount = (list: Row[], label: (r: Row) => string) => {
    const map = new Map<string, number>();
    for (const r of list) map.set(label(r), (map.get(label(r)) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]) as [string, number][];
  };
  const jakartaNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  const thisMonth = monthKey(jakartaNow);
  const lastMonth = monthKey(new Date(jakartaNow.getFullYear(), jakartaNow.getMonth() - 1, 1));
  const orderMonth = (o: Row) => s(o.verified_at || o.created_at).slice(0, 7);
  const verifiedThisMonth = verified.filter((o) => orderMonth(o) === thisMonth);
  const verifiedLastMonth = verified.filter((o) => orderMonth(o) === lastMonth);
  const revenueThisMonth = sum(verifiedThisMonth, "amount");
  const revenueLastMonth = sum(verifiedLastMonth, "amount");
  const revenueDelta = revenueLastMonth > 0
    ? `${revenueThisMonth >= revenueLastMonth ? "▲" : "▼"} ${Math.abs(Math.round(((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100))}% vs bulan lalu`
    : verifiedThisMonth.length ? "Bulan lalu belum ada penjualan" : "Belum ada penjualan bulan ini";
  const amounts = verified.map((o) => n(o.amount)).filter((v) => v > 0).sort((a, b) => a - b);
  const medianOrder = amounts.length
    ? amounts.length % 2
      ? amounts[Math.floor(amounts.length / 2)]!
      : (amounts[amounts.length / 2 - 1]! + amounts[amounts.length / 2]!) / 2
    : 0;
  const trend = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(jakartaNow.getFullYear(), jakartaNow.getMonth(), jakartaNow.getDate() - (13 - i));
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    return {
      label: day.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
      value: verified.filter((o) => s(o.verified_at || o.created_at).slice(0, 10) === key)
        .reduce((a, o) => a + n(o.amount), 0),
    };
  });
  const maxTrend = Math.max(1, ...trend.map((x) => x.value));
  const trendLine = trend.map((x, i) => `${(i / Math.max(1, trend.length - 1)) * 560 + 20},${158 - (x.value / maxTrend) * 132}`).join(" ");
  const referralThisMonth = referralItems.filter((r) => s(r.period_month).slice(0, 7) === thisMonth);
  const feeRecorded = sum(verified, "referral_fee");
  const discountGiven = sum(verified, "promo_discount") + sum(redemptions, "discount_value");
  const walletBalance = sum(wallets, "rupiah_balance");
  const walletWithdrawable = sum(wallets, "withdrawable");
  const kpis = [
    { label: "Pendapatan bulan ini", value: rp(revenueThisMonth), note: revenueDelta, color: "var(--green)", tone: revenueThisMonth >= revenueLastMonth ? "" : "warn" },
    { label: "Penjualan terverifikasi", value: rp(sum(verified, "amount")), note: `${verified.length} dari ${orders.length} pesanan · konversi ${pct(verified.length, orders.length)}`, color: "var(--accent)", tone: "" },
    { label: "Pembayaran klien", value: rp(sum(paidClients, "price_paid")), note: `${paidClients.length} klien tercatat membayar`, color: "var(--blue)", tone: "info" },
    { label: "Antrean verifikasi", value: rp(sum(needVerify, "amount")), note: needVerify.length ? `${needVerify.length} bukti menunggu dicek` : "Tidak ada bukti menunggu", color: "var(--amber)", tone: needVerify.length ? "warn" : "" },
    { label: "Nilai pesanan pending", value: rp(sum(pending, "amount")), note: `${pending.length} pesanan belum selesai`, color: "var(--amber)", tone: pending.length ? "warn" : "" },
    { label: "Pencairan menunggu", value: rp(sum(payoutPending, "amount_rupiah")), note: `${payoutPending.length} permintaan · terbayar ${rp(sum(payoutPaid, "amount_rupiah"))}`, color: "var(--accent)", tone: payoutPending.length ? "warn" : "info" },
    { label: "Saldo dompet mitra", value: rp(walletBalance), note: `Bisa dicairkan ${rp(walletWithdrawable)} · ${wallets.length} dompet`, color: "var(--blue)", tone: "info" },
    { label: "Fee referral tercatat", value: rp(feeRecorded), note: `${referralItems.length} item sah · ${referralThisMonth.length} bulan ini`, color: "var(--green)", tone: "" },
  ];
  const mini: [string, string][] = [
    ["Rata-rata pesanan", verified.length ? rp(sum(verified, "amount") / verified.length) : "—"],
    ["Median pesanan", medianOrder ? rp(medianOrder) : "—"],
    ["Diskon diberikan", rp(discountGiven)],
    ["Kode terpakai", `${num(redemptions.length)}×`],
    ["Saldo belum cair", rp(Math.max(0, walletBalance - walletWithdrawable))],
    ["Rata-rata pencairan", payouts.length ? rp(sum(payouts, "amount_rupiah") / payouts.length) : "—"],
  ];

  return (
    <div className="lp">
      <div className="an-kpis lp-kpis">
        {kpis.map((k) => (
          <div key={k.label} className="kpi an-kpi" style={{ "--kpi-c": k.color } as React.CSSProperties}>
            <span className="k-label"><span className="k-dot" />{k.label}</span>
            <div className="k-num">{k.value}</div>
            <span className={`k-note ${k.tone}`}>{k.note}</span>
          </div>
        ))}
      </div>
      <div className="an-mini">
        {mini.map(([label, value]) => (
          <div key={label} className="an-mini-item"><span>{label}</span><b>{value}</b></div>
        ))}
      </div>

      <div className="lp-grid">
        <section className="card lp-span8">
          <div className="card-head">
            <div><h2>Pendapatan 14 hari</h2><div className="card-sub">Penjualan Ide Bisnis terverifikasi per hari.</div></div>
            <span className="chip green">{rp(trend.reduce((a, x) => a + x.value, 0))}</span>
          </div>
          <svg viewBox="0 0 600 180" className="an-chart" role="img" aria-label={`Pendapatan 14 hari ${rp(trend.reduce((a, x) => a + x.value, 0))}`}>
            {[26, 70, 114, 158].map((y) => (
              <line key={y} x1="20" x2="580" y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
            ))}
            <polyline points={trendLine} fill="none" stroke="var(--green)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            <text x="20" y="176" fontSize="11" fill="var(--muted)">{trend[0]?.label}</text>
            <text x="580" y="176" fontSize="11" fill="var(--muted)" textAnchor="end">{trend[trend.length - 1]?.label}</text>
          </svg>
        </section>
        <section className="card lp-span4">
          <div className="card-head"><div><h2>Status pesanan</h2><div className="card-sub">Jumlah dan nilai tiap status.</div></div></div>
          <AnBars items={groupCount(orders, (o) => statusLabel(s(o.status)) || "Lainnya")} total={orders.length} empty="Belum ada pesanan." />
          <h3 className="an-subhead">Nilai per status</h3>
          <LpBars items={groupMoney(orders, (o) => statusLabel(s(o.status)) || "Lainnya", (o) => n(o.amount))} empty="Belum ada nilai pesanan." />
        </section>
        <section className="card lp-span4">
          <div className="card-head"><div><h2>Pendapatan per blueprint</h2><div className="card-sub">Hanya pesanan terverifikasi.</div></div></div>
          <LpBars items={groupMoney(verified, (o) => displayName(o.blueprint_slug) || "Blueprint", (o) => n(o.amount))} empty="Belum ada penjualan terverifikasi." />
        </section>
        <section className="card lp-span4">
          <div className="card-head"><div><h2>Pendapatan per paket & metode</h2><div className="card-sub">Pilihan pembeli yang sudah terverifikasi.</div></div></div>
          <h3 className="an-subhead">Paket</h3>
          <LpBars items={groupMoney(verified, (o) => displayName(o.package_key) || "Paket", (o) => n(o.amount))} empty="Belum ada penjualan terverifikasi." />
          <h3 className="an-subhead">Metode pembayaran</h3>
          <LpBars items={groupMoney(verified, (o) => displayName(o.payment_method) || "Belum dipilih", (o) => n(o.amount))} empty="Belum ada penjualan terverifikasi." />
        </section>
        <section className="card lp-span4">
          <div className="card-head"><div><h2>Pembayaran klien per aplikasi</h2><div className="card-sub">Nominal tercatat pada data klien.</div></div></div>
          <LpBars items={groupMoney(paidClients, (c) => titleCase(s(c.app_type) || "lainnya"), (c) => n(c.price_paid))} empty="Belum ada pembayaran klien tercatat." />
        </section>
        <section className="card lp-span4">
          <div className="card-head"><div><h2>Referral & diskon</h2><div className="card-sub">Item TES tidak dihitung.</div></div></div>
          <dl className="kv an-kv">
            <dt>Item sah</dt><dd>{num(referralItems.length)} item</dd>
            <dt>Item bulan ini</dt><dd>{num(referralThisMonth.length)} item</dd>
            <dt>Fee tercatat</dt><dd>{rp(feeRecorded)}</dd>
            <dt>Diskon diberikan</dt><dd>{rp(discountGiven)}</dd>
            <dt>Kode tersedia</dt><dd>{num(codes.length)} kode</dd>
            <dt>Kode terpakai</dt><dd>{num(redemptions.length)}×</dd>
          </dl>
          <h3 className="an-subhead">Nilai item per aplikasi</h3>
          <LpBars items={groupMoney(referralItems, (r) => titleCase(s(r.app_type) || "lainnya"), (r) => n(r.item_price))} empty="Belum ada item referral sah." />
        </section>
        <section className="card lp-span4">
          <div className="card-head"><div><h2>Dompet & pencairan</h2><div className="card-sub">Saldo fee dan permintaan cair.</div></div></div>
          <dl className="kv an-kv">
            <dt>Saldo dompet</dt><dd>{rp(walletBalance)}</dd>
            <dt>Bisa dicairkan</dt><dd>{rp(walletWithdrawable)}</dd>
            <dt>Belum bisa cair</dt><dd>{rp(Math.max(0, walletBalance - walletWithdrawable))}</dd>
            <dt>Menunggu cair</dt><dd>{rp(sum(payoutPending, "amount_rupiah"))} · {payoutPending.length} permintaan</dd>
            <dt>Sudah terbayar</dt><dd>{rp(sum(payoutPaid, "amount_rupiah"))} · {payoutPaid.length} permintaan</dd>
          </dl>
          <h3 className="an-subhead">Pencairan per status</h3>
          <LpBars items={groupMoney(payouts, (p) => statusLabel(s(p.status)) || "Lainnya", (p) => n(p.amount_rupiah))} empty="Belum ada pencairan." />
        </section>
        <section className="card lp-span4">
          <div className="card-head"><div><h2>Perlu ditindak</h2><div className="card-sub">Antrean uang yang belum selesai.</div></div></div>
          <dl className="kv an-kv">
            <dt>Bukti menunggu</dt><dd>{needVerify.length} pesanan · {rp(sum(needVerify, "amount"))}</dd>
            <dt>Menunggu bayar</dt><dd>{pending.length - needVerify.length} pesanan · {rp(sum(pending, "amount") - sum(needVerify, "amount"))}</dd>
            <dt>Pencairan menunggu</dt><dd>{payoutPending.length} permintaan · {rp(sum(payoutPending, "amount_rupiah"))}</dd>
            <dt>Konversi pesanan</dt><dd>{pct(verified.length, orders.length)}</dd>
          </dl>
        </section>
      </div>

      <section className="card lp-table-card">
        <div className="card-head">
          <div><h2>Pesanan Ide Bisnis</h2><div className="card-sub">Riwayat pesanan blueprint dan status pembayarannya · cerminan dari katalog Ide Bisnis</div></div>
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
        <PencairanMitraCard ctx={ctx} mirror />
        <KodeDiskonCard ctx={ctx} mirror />
      </div>
    </div>
  );
}

/* ---------- Agent AI ---------- */

function openAgentDraftDetail(ctx: Ctx, o: Row) {
  openDetail(ctx, {
    title: s(o.judul) || "Draft agent",
    sub: `${s(o.agent)} · ${s(o.jenis)} · model ${s(o.model) || "—"} · ${fmtDateTime(o.created_at)}`,
    icon: "agent", tone: "blue", wide: true,
    chips: <>{statusChip(s(o.status))}</>,
    fields: [],
    editConfig: agentDraftConfig(),
    editRow: o,
    extraRows: [
      ["Dibuat", fmtDateTime(o.created_at)],
      ["Catatan", "Draft hanya digunakan setelah disetujui admin."],
    ],
    actions: (
      <>
        {s(o.status) !== "approved" && (
          <QuickCrudButton entity="agentDraft" row={o} data={{ status: "approved", reviewed_at: new Date().toISOString() }} label="Setujui draft" tone="green" onDone={ctx.close} />
        )}
        {s(o.status) !== "ditolak" && (
          <QuickCrudButton entity="agentDraft" row={o} data={{ status: "ditolak", reviewed_at: new Date().toISOString() }} label="Tolak" tone="danger" onDone={ctx.close} />
        )}
      </>
    ),
    reopen: (fresh) => openAgentDraftDetail(fresh, freshRow(fresh, "agent_outputs", o)),
  });
}

/* ---------- Konfigurasi asisten (menu Agent AI) ----------
   Editor persona + pengetahuan tambahan per asisten, TERPISAH:
   Asisten Mitra -> settings.mitra_assistant_config, Asisten Ide
   Bisnis -> settings.ide_bisnis_assistant_config (definisi modul
   design-src/assistant-config.ts). Endpoint server membacanya
   server-side; katalog yang boleh disebut dimuat segar dari
   Supabase (Mitra: products tampil, Ide Bisnis: blueprint
   ide_bisnis_catalog tampil+visible). Fakta kanonis dan pagar tetap
   bawaan prompt dan tidak ditimpa editor ini. Uji chat memakai draf
   yang sedang diedit, jadi bisa dicoba sebelum disimpan. */
function AssistantConfigPanel({ ctx, kind, initialPersona, initialKnowledge }: {
  ctx: Ctx; kind: AssistantKind; initialPersona: string; initialKnowledge: string;
}) {
  const def = ASSISTANT_CONFIG_DEFS[kind];
  const [persona, setPersona] = useState(initialPersona);
  const [knowledge, setKnowledge] = useState(initialKnowledge);
  const [saved, setSaved] = useState({ persona: initialPersona, knowledge: initialKnowledge });
  const [saving, setSaving] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const dirty = persona !== saved.persona || knowledge !== saved.knowledge;

  const save = async () => {
    if (saving || !dirty) return;
    setSaving(true);
    try {
      const value = {
        persona: persona.trim(),
        knowledge: knowledge.trim(),
        updated_at: new Date().toISOString(),
      };
      await api.saveSettingValue(def.settingKey, value);
      setPersona(value.persona);
      setKnowledge(value.knowledge);
      setSaved({ persona: value.persona, knowledge: value.knowledge });
      await ctx.refresh();
      pushToast("success", `Persona dan pengetahuan ${def.title} tersimpan.`);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Belum bisa menyimpan. Coba lagi sebentar lagi.");
    } finally {
      setSaving(false);
    }
  };

  const ask = async () => {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setStatus(`${def.title} sedang menjawab…`);
    try {
      const out = await api.askAiAssistant({
        question: q, assistant: kind,
        persona: persona.trim(), knowledge: knowledge.trim(),
      });
      if (out.ok && out.answer) {
        setAnswer(out.answer);
        setStatus(`Terjawab dalam ${(out.ms / 1000).toFixed(1)} detik${dirty ? " · memakai draf yang belum disimpan" : ""}.`);
        pushToast("success", `${def.title} menjawab.`);
      } else {
        setAnswer("");
        setStatus(`${def.title} belum bisa menjawab${out.detail ? `: ${out.detail}` : ""}.`);
        pushToast("error", `${def.title} gagal${out.detail ? `: ${out.detail}` : ""}.`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : `${def.title} belum bisa dihubungi.`;
      setStatus(msg);
      pushToast("error", msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="card">
        <div className="card-head">
          <span className="qico blue"><Icon name="agent" /></span>
          <div>
            <h2>{def.title}</h2>
            <div className="card-sub assistant-explain">{def.subtitle}</div>
          </div>
          <span className="assistant-head-actions">
            <span className={`chip ${dirty ? "amber" : "green"}`}>{dirty ? "Belum disimpan" : "Tersimpan"}</span>
            {dirty && (
              <button className="btn ghost" disabled={saving}
                onClick={() => { setPersona(saved.persona); setKnowledge(saved.knowledge); }}>
                Batalkan
              </button>
            )}
            <button className="btn" disabled={saving || !dirty} onClick={() => void save()}>
              {saving ? "Menyimpan…" : "Simpan"}
            </button>
          </span>
        </div>

        <div className="mitra-assistant-grid">
          <label className="mitra-assistant-field">
            <span className="mitra-assistant-label">Persona <span className="card-sub">gaya bicara · {persona.length}/{def.personaMaxChars}</span></span>
            <CustomTextArea
              className="form-input"
              aria-label={`Persona ${def.title}`}
              placeholder={def.personaPlaceholder}
              maxLength={def.personaMaxChars}
              rows={4}
              value={persona}
              onChange={(e) => setPersona(e.target.value)}
            />
            <span className="assistant-explain">{def.personaHint}</span>
          </label>

          <label className="mitra-assistant-field">
            <span className="mitra-assistant-label">Pengetahuan tambahan <span className="card-sub">fakta pendukung · {knowledge.length}/{def.knowledgeMaxChars}</span></span>
            <CustomTextArea
              className="form-input"
              aria-label={`Pengetahuan tambahan ${def.title}`}
              placeholder={def.knowledgePlaceholder}
              maxLength={def.knowledgeMaxChars}
              rows={6}
              value={knowledge}
              onChange={(e) => setKnowledge(e.target.value)}
            />
            <span className="assistant-explain">{def.knowledgeHint}</span>
          </label>
        </div>

        <div className="assistant-test">
          <div className="assistant-test-head">
            <b>{def.testTitle}</b>
            <span className="assistant-explain">{def.testSubtitle}{dirty ? " · memakai draf di atas" : ""}</span>
          </div>
          <div className="ai-assistant-row">
            <CustomTextInput
              className="form-input"
              aria-label={`Pertanyaan uji untuk ${def.title}`}
              placeholder={def.questionPlaceholder}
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
            {def.chips.map((chip) => (
              <button key={chip} className="chip grey" disabled={busy}
                onClick={() => setQuestion(chip)}>{chip}</button>
            ))}
          </div>
          {answer && <p className="ai-assistant-answer">{answer}</p>}
          {status && <div className="card-sub" role="status">{status}</div>}
        </div>
      </section>
    </>
  );
}

function AgentAI({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<"draft" | "tugas" | "materi" | AssistantKind>("draft");
  const d = ctx.data;
  const outputs = [...rows(d, "agent_outputs")].sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)));
  const tasks = [...rows(d, "agent_tasks")].sort((a, b) => s(b.created_at).localeCompare(s(a.created_at)));
  const materials = rows(d, "content_materials");
  const config = (settingValue(d, "agent_config") ?? {}) as Row;
  const heartbeat = (settingValue(d, "runner_heartbeat") ?? {}) as Row;
  const mitraConfig = (settingValue(d, ASSISTANT_CONFIG_DEFS.mitra.settingKey) ?? {}) as Row;
  const mitraSettingRow = rows(d, "settings").find((r) => s(r.key) === ASSISTANT_CONFIG_DEFS.mitra.settingKey);
  const ideBisnisConfig = (settingValue(d, ASSISTANT_CONFIG_DEFS.ide_bisnis.settingKey) ?? {}) as Row;
  const ideBisnisSettingRow = rows(d, "settings").find((r) => s(r.key) === ASSISTANT_CONFIG_DEFS.ide_bisnis.settingKey);
  const agentSettingConfig = settingConfig(
    "agent_config", "Pengaturan Agent AI", "agent", "blue",
    [
      {
        key: "model", label: "Model Agent AI", type: "modelSelect", wide: true,
        hint: "Pilih dari model layanan AI yang sudah diambil, jangan diisi manual.",
        render: ({ values, setValue, disabled }) => (
          <ModelSelectField
            options={[...new Set((arr(settingValue(d, "ai_providers")) as Row[])
              .flatMap((provider) => arr(provider.models).map(s)).filter(Boolean))]}
            value={values.model}
            disabled={disabled}
            emptyLabel="Ikuti model utama layanan AI"
            onChange={(model) => setValue("model", model)}
          />
        ),
      },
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
      ...config,
      model: s(values.model),
      variasi: s(values.variasi) === "" ? null : Number(values.variasi),
      followupAuto: values.followupAuto === true,
      followupHari: s(values.followupHari) === "" ? null : Number(values.followupHari),
      arahanGlobal: s(values.arahanGlobal),
    }),
  );
  const agentSettingRow = rows(d, "settings").find((r) => s(r.key) === "agent_config") ?? { key: "agent_config", _crud_origin: "local" };

  const assistantTab = tab === "mitra" || tab === "ide_bisnis";
  return (
    <>
      {!assistantTab && <div className="kpi-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" }}>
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
      </div>}

      <div className="tabs" role="tablist" aria-label="Tab Agent AI">
        <button className={tab === "draft" ? "on" : ""} onClick={() => setTab("draft")}>Draft tinjauan · {outputs.length}</button>
        <button className={tab === "tugas" ? "on" : ""} onClick={() => setTab("tugas")}>Tugas · {tasks.length}</button>
        <button className={tab === "materi" ? "on" : ""} onClick={() => setTab("materi")}>Bank materi · {materials.length}</button>
        <button className={tab === "mitra" ? "on" : ""} onClick={() => setTab("mitra")}>Asisten Mitra</button>
        <button className={tab === "ide_bisnis" ? "on" : ""} onClick={() => setTab("ide_bisnis")}>Asisten Ide Bisnis</button>
        {tab !== "mitra" && tab !== "ide_bisnis" && <AddIconButton
          label={`Tambah ${tab === "draft" ? "draft" : tab === "tugas" ? "tugas" : "materi"}`}
          style={{ marginLeft: "auto" }}
          onClick={() => ctx.crud(tab === "draft" ? agentDraftConfig() : tab === "tugas" ? agentTaskConfig() : materialConfig())}
        />}
      </div>

      {tab === "mitra" ? (
        <AssistantConfigPanel
          key={s(mitraSettingRow?.updated_at) || "mitra-baru"}
          ctx={ctx}
          kind="mitra"
          initialPersona={s(mitraConfig.persona) || s(config.persona)}
          initialKnowledge={s(mitraConfig.knowledge)}
        />
      ) : tab === "ide_bisnis" ? (
        <AssistantConfigPanel
          key={s(ideBisnisSettingRow?.updated_at) || "ide-bisnis-baru"}
          ctx={ctx}
          kind="ide_bisnis"
          initialPersona={s(ideBisnisConfig.persona)}
          initialKnowledge={s(ideBisnisConfig.knowledge)}
        />
      ) : (<>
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
          {agentSettingConfig.fields.map((f) => (
            <div key={f.key} style={{ display: "contents" }}>
              <dt>{f.label}</dt>
              <dd><CrudInlineField config={agentSettingConfig} row={agentSettingRow} fieldKey={f.key} /></dd>
            </div>
          ))}
          <dt>Persona</dt><dd>{s(config.persona) || "—"}</dd>
        </dl>
        <p style={{ marginTop: 14 }}>
          <button className="btn ghost" onClick={() => ctx.go("pengaturan")}>Buka Otak AI Global</button>
        </p>
      </section>
      </>)}
    </>
  );
}


/* Penerimaan CV pelamar (form Company -> job_applications + bucket
   privat cv-pelamar). Skema docs/job-applications-schema.sql. */
const PELAMAR_STATUSES: [string, string][] = [
  ["baru", "Baru"], ["dilihat", "Dilihat"], ["wawancara", "Wawancara"],
  ["diterima", "Diterima"], ["ditolak", "Ditolak"],
];
function PelamarCvCard({ jobs }: { jobs: Row[] }) {
  const [apps, setApps] = useState<Row[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPosisi, setFilterPosisi] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [catatan, setCatatan] = useState("");
  const [jadwalTanggal, setJadwalTanggal] = useState("");
  const [jadwalJam, setJadwalJam] = useState("");
  const [lokasiWawancara, setLokasiWawancara] = useState("");
  const load = async () => {
    try {
      const out = await api.jobApplications({ action: "list" });
      setApps(arr(out.applications) as Row[]);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message
        : "Lamaran belum bisa dimuat. Tabelnya mungkin belum dibuat di Supabase.");
    } finally { setLoaded(true); }
  };
  useEffect(() => { void load(); }, []);
  const posisiOptions = [...new Set(apps.map((a) => s(a.posisi)).filter(Boolean))]
    .map((posisi) => ({ value: posisi, label: posisi }));
  const shown = apps.filter((a) =>
    (!filterStatus || s(a.status) === filterStatus)
    && (!filterPosisi || s(a.posisi) === filterPosisi));
  const selected = apps.find((a) => s(a.id) === selectedId);
  useEffect(() => {
    if (!selected) return;
    setCatatan(s(selected.catatan_admin));
    setJadwalTanggal(s(selected.interview_at).slice(0, 10));
    setJadwalJam(s(selected.interview_at).slice(11, 16));
    setLokasiWawancara(s(selected.interview_location));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);
  const act = async (body: Row, label: string) => {
    if (!selected) return;
    setBusy(s(selected.id)); setError("");
    try {
      await api.jobApplications({ ...body, id: s(selected.id) });
      pushToast("success", label);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Aksi belum bisa disimpan.");
    } finally { setBusy(""); }
  };
  const openCv = async () => {
    if (!selected) return;
    setBusy(s(selected.id)); setError("");
    try {
      const out = await api.jobApplications({ action: "cv-url", id: s(selected.id) });
      if (s(out.url)) window.open(s(out.url), "_blank", "noopener");
      else setError("Tautan CV tidak tersedia.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "CV belum bisa dibuka.");
    } finally { setBusy(""); }
  };
  const jobTitle = (a: Row) => {
    const job = jobs.find((j) => s(j.id) === s(a.job_opening_id));
    return job ? s(job.judul) || s(job.title) : "";
  };
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Pelamar / CV ({apps.length})</h2>
          <div className="card-sub">CV masuk dari halaman lowongan Company. Seleksi, jadwalkan wawancara, yang diterima jadi data pegawai.</div>
        </div>
        <div className="spacer">
          <button type="button" className="btn ghost small" onClick={() => void load()}>Muat ulang</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <CustomSelect ariaLabel="Filter status pelamar" value={filterStatus}
          placeholder="Semua status" onChange={setFilterStatus}
          options={PELAMAR_STATUSES.map(([value, label]) => ({ value, label }))} />
        <CustomSelect ariaLabel="Filter posisi pelamar" value={filterPosisi}
          placeholder="Semua posisi" onChange={setFilterPosisi} options={posisiOptions} />
      </div>
      {error && <div className="inline-edit-error" role="alert">{error}</div>}
      {loaded && shown.length === 0 && !error && (
        <Empty title="Belum ada lamaran" text="CV yang dikirim pelamar dari Company akan tampil di sini." />
      )}
      {shown.map((a) => (
        <button key={s(a.id)} type="button" className="row-item"
          aria-label={`Lihat lamaran ${s(a.nama)}`}
          onClick={() => setSelectedId(s(a.id) === selectedId ? "" : s(a.id))}>
          <span className="avatar" style={{ width: 42, height: 42 }}>{initials(s(a.nama))}</span>
          <span className="row-main">
            <b>{s(a.nama)}</b>
            <span>{s(a.posisi)}{jobTitle(a) ? ` · ${jobTitle(a)}` : ""} · {fmtDateTime(a.created_at)}</span>
            <span>{[s(a.kode_singkat) ? `Kode ${s(a.kode_singkat).slice(0, 4)}-${s(a.kode_singkat).slice(4)}` : "", s(a.wa), s(a.email)].filter(Boolean).join(" · ")}</span>
          </span>
          {statusChip(s(a.status) || "baru")}
          <span className="chev"><Icon name="chev" size={18} /></span>
        </button>
      ))}
      {selected && (
        <div className="mesin-box" style={{ marginTop: 12 }}>
          <h3 className="mesin-section-title">{s(selected.nama)} — {s(selected.posisi)}</h3>
          <span className="card-sub">
            {[s(selected.kode_singkat) ? `Kode lamaran ${s(selected.kode_singkat).slice(0, 4)}-${s(selected.kode_singkat).slice(4)}` : "", s(selected.wa), s(selected.email)].filter(Boolean).join(" · ")}
            {" · masuk "}{fmtDateTime(selected.created_at)}
            {selected.employee_id ? " · sudah jadi pegawai" : ""}
          </span>
          {s(selected.pesan) && <p style={{ whiteSpace: "pre-wrap" }}>{s(selected.pesan)}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
            <button type="button" className="btn primary small" disabled={busy === s(selected.id)}
              onClick={() => void openCv()}>Lihat / unduh CV</button>
            {PELAMAR_STATUSES.filter(([value]) => value !== "diterima").map(([value, label]) => (
              <button key={value} type="button" className="mini-btn"
                disabled={busy === s(selected.id) || s(selected.status) === value}
                onClick={() => void act({ action: "update", status: value }, `Status pelamar: ${label}.`)}>
                {label}
              </button>
            ))}
            <button type="button" className="btn primary small"
              disabled={busy === s(selected.id) || Boolean(selected.employee_id)}
              onClick={() => void act({ action: "hire" }, "Pelamar diterima dan jadi data pegawai.")}>
              Terima jadi pegawai
            </button>
          </div>
          <div className="crud-form dense mesin-grid">
            <div className="crud-field">
              <label className="crud-label" htmlFor="pelamar-jadwal">Jadwal wawancara</label>
              <div style={{ display: "flex", gap: 8 }}>
                <CustomDatePicker id="pelamar-jadwal" ariaLabel="Tanggal wawancara"
                  value={jadwalTanggal} disabled={busy === s(selected.id)}
                  onChange={setJadwalTanggal} />
                <CustomTimePicker ariaLabel="Jam wawancara"
                  value={jadwalJam} disabled={busy === s(selected.id)}
                  onChange={setJadwalJam} />
              </div>
            </div>
            <div className="crud-field">
              <label className="crud-label" htmlFor="pelamar-lokasi">Lokasi / tautan wawancara</label>
              <CustomTextInput id="pelamar-lokasi" className="form-input"
                value={lokasiWawancara} disabled={busy === s(selected.id)}
                placeholder="cth. Kantor Kartasura / tautan Meet"
                onChange={(e) => setLokasiWawancara(e.target.value)} />
            </div>
            <div className="crud-field">
              <label className="crud-label" htmlFor="pelamar-catatan">Catatan admin</label>
              <CustomTextArea id="pelamar-catatan" className="form-input" rows={3}
                value={catatan} disabled={busy === s(selected.id)}
                onChange={(e) => setCatatan(e.target.value)} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button type="button" className="btn primary small" disabled={busy === s(selected.id)}
              onClick={() => void act({
                action: "update", catatan_admin: catatan,
                interview_at: jadwalTanggal
                  ? new Date(`${jadwalTanggal}T${jadwalJam || "09:00"}:00+07:00`).toISOString() : "",
                interview_location: lokasiWawancara,
                ...(jadwalTanggal && s(selected.status) !== "diterima" ? { status: "wawancara" } : {}),
              }, "Jadwal dan catatan pelamar tersimpan.")}>
              Simpan jadwal & catatan
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- Pegawai & Kontak ---------- */
/* Baris lowongan dengan saklar Tayang/Ditutup: sekali ketuk langsung
   menulis status job_openings ke Supabase, website berubah tanpa
   deploy. Klik baris (di luar saklar) membuka detail. */
function JobOpeningRow({ ctx, job }: { ctx: Ctx; job: Row }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const tayang = s(job.status) === "dibuka" || s(job.status) === "tayang";
  return (
    <div className="row-item job-opening-row">
      <button type="button" className="job-opening-main"
        aria-label={`Lihat detail lowongan ${s(job.judul)}`}
        onClick={() => openJobDetail(ctx, job)}>
        <span className="qico amber"><Icon name="pegawai" /></span>
        <span className="row-main">
          <b>{s(job.judul)}</b>
          <span>{[s(job.departemen), s(job.lokasi), displayName(job.tipe)].filter(Boolean).join(" · ")}</span>
        </span>
        {statusChip(tayang ? "dibuka" : s(job.status) || "draf")}
      </button>
      <CustomSwitch
        label={tayang ? "Tayang" : "Ditutup"}
        checked={tayang}
        disabled={busy}
        onChange={(checked) => {
          setBusy(true);
          void api.setJobOpeningStatus({ id: s(job.id), status: checked ? "tayang" : "ditutup" })
            .then(() => {
              pushToast("success", checked
                ? `Lowongan ${s(job.judul)} sekarang tayang di Company.`
                : `Lowongan ${s(job.judul)} ditutup — hilang dari Company.`);
              return refreshControlData(queryClient);
            })
            .catch((e) => pushToast("error", e instanceof Error ? e.message : "Status lowongan belum bisa diubah."))
            .finally(() => setBusy(false));
        }}
      />
    </div>
  );
}

function Pegawai({ ctx }: { ctx: Ctx }) {
  const d = ctx.data;
  const employees = rows(d, "employees");
  const jobs = rows(d, "job_openings");
  const candidates = rows(d, "candidates");
  const [tab, setTab] = useState<"tim" | "pelamar" | "absensi" | "cuti" | "gaji" | "dokumen" | "kinerja">("tim");
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Tab Pegawai">
        <button type="button" role="tab" aria-selected={tab === "tim"}
          className={tab === "tim" ? "on" : ""} onClick={() => setTab("tim")}>
          Tim & Lowongan
        </button>
        <button type="button" role="tab" aria-selected={tab === "pelamar"}
          className={tab === "pelamar" ? "on" : ""} onClick={() => setTab("pelamar")}>
          Pelamar / CV
        </button>
        {([["absensi", "Absensi"], ["cuti", "Cuti & Izin"], ["gaji", "Gaji"],
          ["dokumen", "Dokumen"], ["kinerja", "Kinerja"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div hidden={tab !== "absensi"}><AbsensiCard employees={employees} /></div>
      <div hidden={tab !== "cuti"}><CutiCard employees={employees} /></div>
      <div hidden={tab !== "gaji"}><GajiCard employees={employees} /></div>
      <div hidden={tab !== "dokumen"}><DokumenCard employees={employees} /></div>
      <div hidden={tab !== "kinerja"}><KinerjaCard employees={employees} /></div>
      <div hidden={tab !== "pelamar"}>
        <PelamarCvCard jobs={jobs} />
      </div>
      <div hidden={tab !== "tim"}>
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Tim internal ({employees.length})</h2>
            <div className="card-sub">Pegawai, jabatan, dan peran akses Control.</div>
          </div>
          <div className="spacer">
            <AddIconButton label="Tambah pegawai" onClick={() => ctx.crud(employeeConfig())} />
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
            <div className="spacer"><AddIconButton label="Tambah lowongan" onClick={() => ctx.crud(jobOpeningConfig())} /></div>
          </div>
          {jobs.length === 0
            ? <Empty title="Belum ada lowongan" text="Lowongan pekerjaan yang dibuka akan tampil di sini." />
            : <Paged items={jobs} label="lowongan">
                {(pageItems) => pageItems.map((job) => (
                <JobOpeningRow key={s(job.id)} ctx={ctx} job={job} />
                ))}
              </Paged>}
        </section>

        <section className="card">
          <div className="card-head">
            <div><h2>Kandidat ({candidates.length})</h2><div className="card-sub">Pelamar dan tahap proses rekrutmennya.</div></div>
            <div className="spacer"><AddIconButton label="Tambah kandidat" onClick={() => ctx.crud(candidateConfig())} /></div>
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
            <AddIconButton label="Tambah pesan" onClick={() => ctx.crud(inboxConfig())} />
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

/* ---------- Artikel Wawasan Company (Konten Web) ---------- */
/* CRUD artikel halaman /artikel Company. Satu sumber Supabase
   site_content.artikel { items, ...editorial }; draft tidak
   ditayangkan Company, urutan tampil Company mengikuti tanggal
   terbaru. Sampul unggahan masuk Cloudinary company/artikel dan
   alamatnya disimpan di item artikel database. */

const artikelToday = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

const artikelReadMinutes = (item: Row): number => {
  const words = artikelContentText(item).split(/\s+/).filter(Boolean).length;
  return words ? Math.max(1, Math.round(words / 180)) : 0;
};

function ArtikelCompanyCard({
  ctx,
  rawValue,
  updatedAt,
  products,
  projects,
  blueprints = [],
  hardware = [],
}: {
  ctx: Ctx;
  rawValue: unknown;
  updatedAt: unknown;
  products: Row[];
  projects: Row[];
  blueprints?: Row[];
  hardware?: Row[];
}) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [editorialOpen, setEditorialOpen] = useState(false);
  const content = parseArtikelContent(rawValue);
  const publishedCount = content.items.filter(artikelPublished).length;
  const draftCount = content.items.length - publishedCount;
  const filtered = content.items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => artikelMatchesSearch(item, query))
    .sort((a, b) =>
      (artikelDate(b.item) || "").localeCompare(artikelDate(a.item) || "") ||
      artikelTitle(a.item).localeCompare(artikelTitle(b.item), "id"));

  const saveEditorial = (key: string, label: string) => async (next: string) => {
    await api.saveSiteContentValue("artikel", { ...content, [key]: next });
    await refreshControlData(queryClient)
      .catch(() => undefined);
    pushToast("success", next ? `${label} tersimpan.` : `${label} dikosongkan, teks bawaan Company dipakai.`);
  };

  const openDetail = (nextContent: ArtikelContent, index: number) => {
    const item = nextContent.items[index];
    if (!item) return;
    ctx.open({
      title: artikelTitle(item) || "Artikel Wawasan",
      sub: `Artikel Company · ${artikelPublished(item) ? "Tayang" : "Draft"} · /artikel/${artikelSlug(item)}`,
      icon: "konten",
      tone: "green",
      xl: true,
      footerSlot: true,
      body: <ArtikelNotionEditor initialContent={nextContent} initialIndex={index} onClose={ctx.close} products={products} projects={projects} blueprints={blueprints} hardware={hardware} />,
    });
  };

  const openAdd = () => {
    // Artikel baru langsung membuka editor terisi kerangka baku
    // template SOP (termasuk kartu otomatis di tengah) — tidak ada
    // pilihan template dan tidak ada langkah ekstra. Belum menulis
    // ke server sampai admin klik Simpan/Tayangkan di editor.
    const blocks = templateArtikelBlocks();
    const item = {
      ...newArtikelItem({ title: "", category: "", date: artikelToday(), status: "draft" }, content.items),
      author: "Editorial Mesin Kasir Solo",
      blocks,
      content: blocksToContentText(blocks),
    };
    const next: ArtikelContent = { ...content, items: [...content.items, item] };
    ctx.open({
      title: "Artikel baru",
      sub: "Kerangka template SOP · Artikel Wawasan Company",
      icon: "konten",
      tone: "green",
      xl: true,
      footerSlot: true,
      body: (
        <ArtikelNotionEditor
          initialContent={next} initialIndex={next.items.length - 1}
          onClose={ctx.close} products={products} projects={projects} blueprints={blueprints} hardware={hardware} isNew
        />
      ),
    });
  };

  return (
    <section className="card artikel-card">
      <div className="card-head">
        <div>
          <h2>Artikel Wawasan Company</h2>
          <div className="card-sub">
            Artikel halaman Wawasan perusahaan. Draft tidak tayang; artikel tayang
            tampil sesudah Company membaca ulang database.
            {s(updatedAt) ? ` Diperbarui ${fmtDateTime(updatedAt)}.` : ""}
          </div>
        </div>
      </div>
      <SearchAddActions
        searchLabel="Cari artikel"
        placeholder="Cari judul, kategori, penulis, tag, atau status…"
        value={query}
        onChange={setQuery}
        addLabel="Tambah artikel"
        onAdd={openAdd}
      >
        <span className="chip grey">{content.items.length} artikel</span>
        <span className="chip green">{publishedCount} tayang</span>
        <span className="chip amber">{draftCount} draft</span>
      </SearchAddActions>

      <div className="artikel-editorial">
        <button
          type="button"
          className="mini-btn"
          aria-expanded={editorialOpen}
          onClick={() => setEditorialOpen((value) => !value)}
        >
          Teks halaman Wawasan
          <span className={`chev artikel-editorial-chev${editorialOpen ? " open" : ""}`}>
            <Icon name="chev" size={15} />
          </span>
        </button>
        {editorialOpen && (
          <dl className="kv artikel-kv artikel-editorial-kv">
            {ARTIKEL_EDITORIAL_FIELDS.map((field) => (
              <Fragment key={field.key}>
                <dt>{field.label}</dt>
                <dd>
                  <InlineEditText
                    value={s(content[field.key])}
                    placeholder={field.placeholder}
                    ariaLabel={`${field.label.toLowerCase()} halaman wawasan`}
                    maxLength={field.maxLength}
                    multiline={"multiline" in field && field.multiline}
                    collapseSpaces={!("multiline" in field && field.multiline)}
                    onSave={saveEditorial(field.key, field.label)}
                  />
                </dd>
              </Fragment>
            ))}
          </dl>
        )}
      </div>

      {filtered.length === 0 ? (
        <Empty
          title={content.items.length === 0 ? "Belum ada artikel" : "Artikel tidak ditemukan"}
          text={content.items.length === 0
            ? "Tambah artikel pertama lewat tombol tambah di kanan atas. Simpan sebagai draft dulu bila isinya belum lengkap."
            : "Tidak ada artikel yang cocok dengan pencarian."}
        />
      ) : (
        <Paged items={filtered} label="artikel">
          {(pageItems) => pageItems.map(({ item, index }) => {
            const title = artikelTitle(item) || "Artikel tanpa judul";
            const image = artikelImage(item);
            const published = artikelPublished(item);
            const meta = [
              artikelCategory(item),
              artikelDate(item) ? fmtDate(artikelDate(item)) : "",
              artikelAuthor(item),
            ].filter(Boolean).join(" · ");
            return (
              <button
                key={artikelId(item, index)}
                type="button"
                className="row-item artikel-row"
                aria-label={`Buka artikel ${title}`}
                onClick={() => openDetail(content, index)}
              >
                {image ? (
                  <img className="artikel-row-cover" src={image} alt="" loading="lazy" />
                ) : (
                  <span className="artikel-row-cover empty" aria-hidden="true">
                    <Icon name="konten" size={20} />
                  </span>
                )}
                <span className="row-main">
                  <b>{title}</b>
                  <span>{meta || `/artikel/${artikelSlug(item)}`}</span>
                  {artikelExcerpt(item) && <span className="artikel-row-excerpt">{artikelExcerpt(item)}</span>}
                </span>
                <span className={`chip ${published ? "green" : "amber"}`}>
                  {published ? "Tayang" : "Draft"}
                </span>
                <span className="chev"><Icon name="chev" size={18} /></span>
              </button>
            );
          })}
        </Paged>
      )}
    </section>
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
  cityInfo: "Info Kota Layanan",
  apps: "Aplikasi KasirSolo",
  portal: "Portal Klien",
  about: "Tentang KasirSolo",
  visiMisi: "Visi & Misi",
  rekrutmen: "Rekrutmen",
  layananWebapp: "Layanan Webapp",
  layananJasaDigital: "Layanan Jasa Digital",
  artikel: "Artikel Wawasan",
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
    body: (
      <div>
        <ContentDetail ctx={ctx} value={row.value} />
        <section className="cd-card" style={{ marginTop: 14 }}>
          <h3>Isi bagian</h3>
          <CrudInlineField config={contentSectionConfig()} row={row} fieldKey="value" />
          <p className="cd-note">Isi mengikuti susunan bagian yang sudah ada. Klik luar untuk menyimpan.</p>
        </section>
      </div>
    ),
    footer: <DetailDeleteButton ctx={ctx} config={contentSectionConfig()} row={row} />,
    reopen: (fresh) => {
      const item = rows(fresh.data, "site_content")
        .find((x) => s(x.key) === s(row.key)) ?? row;
      openContentSectionDetail(fresh, item);
    },
  });
}

/* Pengelola Jangkauan/Kota Company: dua key site_content yang dibaca
   Company Astro apa adanya — cities: array {slug,name,type} dan
   cityInfo: objek per slug {intro,landmark}. Field opsional
   anti-thin-content (districts, businessTypes, faq, indexable) hanya
   ditulis bila diisi, supaya struktur lama tetap kompatibel dan
   Company yang belum membacanya tidak terganggu. Field tak dikenal
   pada baris kota/info dipertahankan saat simpan. */
type CityFaq = { q: string; a: string };
type CityDraft = {
  originalSlug: string | null;
  slug: string;
  name: string;
  type: string;
  intro: string;
  landmark: string;
  districts: string;
  businessTypes: string;
  faq: CityFaq[];
  indexable: string;
};
const CITY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const cityLines = (raw: unknown): string =>
  arr(raw).map((x) => s(x).trim()).filter(Boolean).join("\n");
const cityLineArray = (raw: string): string[] =>
  raw.split("\n").map((x) => x.trim()).filter(Boolean);
const emptyCityDraft = (): CityDraft => ({
  originalSlug: null, slug: "", name: "", type: "Ekspansi",
  intro: "", landmark: "", districts: "", businessTypes: "",
  faq: [], indexable: "",
});
function JangkauanKotaCard({ citiesRaw, cityInfoRaw }: { citiesRaw: unknown; cityInfoRaw: unknown }) {
  const queryClient = useQueryClient();
  const cities = arr(citiesRaw).map((item) =>
    (item && typeof item === "object" ? item : {}) as Row);
  const infoMap = (cityInfoRaw && typeof cityInfoRaw === "object" && !Array.isArray(cityInfoRaw)
    ? cityInfoRaw : {}) as Record<string, unknown>;
  const infoOf = (slug: string): Row => {
    const raw = infoMap[slug];
    return (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Row;
  };
  const draftOf = (city: Row): CityDraft => {
    const info = infoOf(s(city.slug));
    return {
      originalSlug: s(city.slug),
      slug: s(city.slug),
      name: s(city.name),
      type: s(city.type) || "Ekspansi",
      intro: s(info.intro),
      landmark: s(info.landmark),
      districts: cityLines(info.districts),
      businessTypes: cityLines(info.businessTypes),
      faq: arr(info.faq).map((item) => {
        const row = (item && typeof item === "object" ? item : {}) as Row;
        return { q: s(row.q), a: s(row.a) };
      }),
      indexable: info.indexable === true ? "true" : info.indexable === false ? "false" : "",
    };
  };
  const [draft, setDraft] = useState<CityDraft>(() =>
    cities.length ? draftOf(cities[0]) : emptyCityDraft());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"slug" | "delete" | null>(null);
  const patch = (next: Partial<CityDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    setError("");
    setConfirm(null);
  };
  const selectCity = (city: Row) => {
    setDraft(draftOf(city));
    setError("");
    setConfirm(null);
  };
  const orphanSlugs = Object.keys(infoMap)
    .filter((slug) => !cities.some((city) => s(city.slug) === slug));
  const validate = (): string => {
    if (!draft.name.trim()) return "Nama kota wajib diisi.";
    if (!CITY_SLUG_RE.test(draft.slug.trim())) {
      return "Slug hanya boleh huruf kecil, angka, dan tanda hubung di tengah (cth. solo atau kota-baru).";
    }
    const slug = draft.slug.trim();
    if (cities.some((city) => s(city.slug) === slug && slug !== draft.originalSlug)) {
      return `Slug "${slug}" sudah dipakai kota lain. Slug harus unik karena menjadi alamat /kota/${slug}.`;
    }
    if (!draft.type.trim()) return "Jenis kota wajib dipilih.";
    for (let i = 0; i < draft.faq.length; i += 1) {
      const item = draft.faq[i];
      if ((item.q.trim() && !item.a.trim()) || (!item.q.trim() && item.a.trim())) {
        return `FAQ ${i + 1} harus berisi pertanyaan dan jawaban, atau dikosongkan dua-duanya.`;
      }
    }
    return "";
  };
  const refresh = async () => {
    await refreshControlData(queryClient)
      .catch(() => undefined);
  };
  const save = async () => {
    const problem = validate();
    if (problem) { setError(problem); return; }
    const slug = draft.slug.trim();
    const slugChanged = draft.originalSlug !== null && slug !== draft.originalSlug;
    if (slugChanged && confirm !== "slug") { setConfirm("slug"); return; }
    setBusy(true);
    setError("");
    try {
      const cityRow: Row = {
        ...(draft.originalSlug
          ? cities.find((city) => s(city.slug) === draft.originalSlug) ?? {}
          : {}),
        slug,
        name: draft.name.trim(),
        type: draft.type.trim(),
      };
      const nextCities = draft.originalSlug
        ? cities.map((city) => (s(city.slug) === draft.originalSlug ? cityRow : city))
        : [...cities, cityRow];
      const info: Row = {
        ...(draft.originalSlug ? infoOf(draft.originalSlug) : {}),
        intro: draft.intro.trim(),
        landmark: draft.landmark.trim(),
      };
      const districts = cityLineArray(draft.districts);
      const businessTypes = cityLineArray(draft.businessTypes);
      const faq = draft.faq
        .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
        .filter((item) => item.q && item.a);
      if (districts.length) info.districts = districts; else delete info.districts;
      if (businessTypes.length) info.businessTypes = businessTypes; else delete info.businessTypes;
      if (faq.length) info.faq = faq; else delete info.faq;
      if (draft.indexable === "true") info.indexable = true;
      else if (draft.indexable === "false") info.indexable = false;
      else delete info.indexable;
      const nextInfo: Record<string, unknown> = { ...infoMap, [slug]: info };
      if (slugChanged && draft.originalSlug) delete nextInfo[draft.originalSlug];
      await api.saveSiteContentValue("cities", nextCities);
      try {
        await api.saveSiteContentValue("cityInfo", nextInfo);
      } catch (infoError) {
        throw new Error(
          `Daftar kota tersimpan, tetapi info kota belum: ${infoError instanceof Error ? infoError.message : "coba simpan lagi."}`,
        );
      }
      setDraft({ ...draft, originalSlug: slug, slug, name: draft.name.trim(), type: draft.type.trim() });
      setConfirm(null);
      await refresh();
      pushToast("success", slugChanged
        ? `Kota tersimpan dengan slug baru /kota/${slug}. Chip dan halaman Company mengikuti sesudah build/deploy berikutnya.`
        : `Kota ${draft.name.trim()} tersimpan.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Belum bisa disimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!draft.originalSlug) return;
    if (confirm !== "delete") { setConfirm("delete"); return; }
    setBusy(true);
    setError("");
    try {
      const slug = draft.originalSlug;
      const nextCities = cities.filter((city) => s(city.slug) !== slug);
      const nextInfo: Record<string, unknown> = { ...infoMap };
      delete nextInfo[slug];
      await api.saveSiteContentValue("cities", nextCities);
      try {
        await api.saveSiteContentValue("cityInfo", nextInfo);
      } catch (infoError) {
        throw new Error(
          `Kota terhapus dari daftar, tetapi info kotanya belum: ${infoError instanceof Error ? infoError.message : "coba lagi."}`,
        );
      }
      setDraft(nextCities.length ? draftOf(nextCities[0]) : emptyCityDraft());
      setConfirm(null);
      await refresh();
      pushToast("success", `Kota ${draft.name} dihapus. Chip dan halaman /kota/${slug} hilang sesudah build/deploy Company berikutnya.`);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Belum bisa dihapus. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };
  const typeOptions = ["Kandang", "Ekspansi"].includes(draft.type)
    ? opts(["Kandang", "Kandang"], ["Ekspansi", "Ekspansi"])
    : opts(["Kandang", "Kandang"], ["Ekspansi", "Ekspansi"], [draft.type, draft.type]);
  const completeness = (city: Row): string => {
    const info = infoOf(s(city.slug));
    const parts = [
      s(info.intro) ? "intro" : "",
      s(info.landmark) ? "landmark" : "",
      arr(info.districts).length ? `${arr(info.districts).length} kecamatan` : "",
      arr(info.businessTypes).length ? `${arr(info.businessTypes).length} jenis usaha` : "",
      arr(info.faq).length ? `${arr(info.faq).length} FAQ` : "",
    ].filter(Boolean);
    return parts.length ? parts.join(" · ") : "info belum diisi";
  };
  return (
    <section className="card jangkauan-card">
      <div className="card-head">
        <div>
          <h2>Jangkauan / Kota Layanan ({cities.length} kota)</h2>
          <div className="card-sub">
            Chip kota beranda dan halaman /kota/&lt;slug&gt; Company. Perubahan tampil di
            website sesudah build/deploy Company berikutnya.
          </div>
        </div>
        <div className="spacer">
          <button
            type="button" className="mini-btn" disabled={busy}
            onClick={() => { setDraft(emptyCityDraft()); setError(""); setConfirm(null); }}
          >
            + Tambah kota
          </button>
        </div>
      </div>
      {orphanSlugs.length > 0 && (
        <p className="crud-hint">
          Ada info kota tanpa kota di daftar ({orphanSlugs.join(", ")}). Info itu tidak
          diubah pengelola ini dan tidak tampil di Company.
        </p>
      )}
      {cities.length === 0
        ? <Empty title="Belum ada kota layanan" text="Tambahkan kota pertama untuk chip Jangkauan Company." />
        : cities.map((city) => {
          const slug = s(city.slug);
          const info = infoOf(slug);
          return (
            <button
              key={slug} type="button" className="row-item" disabled={busy}
              aria-current={draft.originalSlug === slug || undefined}
              onClick={() => selectCity(city)}
            >
              <span className="qico green"><Icon name="konten" /></span>
              <span className="row-main">
                <b>{s(city.name) || slug}</b>
                <span>/kota/{slug} · {completeness(city)}</span>
              </span>
              <span className={`chip ${s(city.type) === "Kandang" ? "green" : "amber"}`}>{s(city.type)}</span>
              {info.indexable === true && <span className="chip blue">Layak indeks</span>}
              {info.indexable === false && <span className="chip grey">Ditahan indeks</span>}
              <span className="chev"><Icon name="chev" size={18} /></span>
            </button>
          );
        })}
      <section className="jangkauan-form" aria-label="Form kota layanan">
        <h3>{draft.originalSlug ? `Ubah kota ${draft.name || draft.originalSlug}` : "Kota baru"}</h3>
        <dl className="kv jangkauan-kv">
          <dt>Nama kota</dt>
          <dd>
            <CustomTextInput
              className="form-input" aria-label="nama kota" maxLength={120}
              placeholder="cth. Solo (Surakarta)" value={draft.name} disabled={busy}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </dd>
          <dt>Slug alamat</dt>
          <dd>
            <CustomTextInput
              className="form-input" aria-label="slug kota" maxLength={80}
              placeholder="cth. solo" value={draft.slug} disabled={busy}
              autoComplete="off"
              onChange={(e) => patch({ slug: e.target.value.toLowerCase() })}
            />
            <span className="crud-hint">
              Alamat halaman: /kota/{draft.slug.trim() || "…"}. Mengganti slug mengubah
              alamat halaman dan tujuan chip beranda sesudah deploy berikutnya.
            </span>
          </dd>
          <dt>Jenis</dt>
          <dd>
            <CustomSelect
              ariaLabel="jenis kota" value={draft.type} options={typeOptions} disabled={busy}
              onChange={(type) => patch({ type })}
            />
          </dd>
          <dt>Intro</dt>
          <dd>
            <CustomTextArea
              className="form-input" aria-label="intro kota" maxLength={1200} rows={3}
              placeholder="Pembuka khusus kota ini" value={draft.intro} disabled={busy}
              onChange={(e) => patch({ intro: e.target.value })}
            />
          </dd>
          <dt>Landmark</dt>
          <dd>
            <CustomTextArea
              className="form-input" aria-label="landmark kota" maxLength={600} rows={2}
              placeholder="Penanda/area dikenal di kota ini" value={draft.landmark} disabled={busy}
              onChange={(e) => patch({ landmark: e.target.value })}
            />
          </dd>
          <dt>Kecamatan/area</dt>
          <dd>
            <CustomTextArea
              className="form-input" aria-label="kecamatan atau area kota" maxLength={2000} rows={4}
              placeholder={"Satu per baris\ncth. Laweyan\nSerengan"}
              value={draft.districts} disabled={busy}
              onChange={(e) => patch({ districts: e.target.value })}
            />
            <span className="crud-hint">Opsional, satu per baris. Kosong = tidak ditulis ke data.</span>
          </dd>
          <dt>Jenis usaha</dt>
          <dd>
            <CustomTextArea
              className="form-input" aria-label="jenis usaha kota" maxLength={2000} rows={3}
              placeholder={"Satu per baris\ncth. Warung makan\nToko kelontong"}
              value={draft.businessTypes} disabled={busy}
              onChange={(e) => patch({ businessTypes: e.target.value })}
            />
            <span className="crud-hint">Opsional, satu per baris. Kosong = tidak ditulis ke data.</span>
          </dd>
          <dt>Indeks Google</dt>
          <dd>
            <CustomSelect
              ariaLabel="status indeks kota" value={draft.indexable} disabled={busy}
              options={opts(
                ["", "Belum diatur"],
                ["true", "Layak indeks"],
                ["false", "Ditahan dari indeks"],
              )}
              onChange={(indexable) => patch({ indexable })}
            />
            <span className="crud-hint">
              Penanda tier kota untuk pengembangan halaman anti-thin-content.
              Belum diatur = field tidak ditulis ke data.
            </span>
          </dd>
        </dl>
        <section className="jangkauan-faq" aria-label="FAQ kota">
          <div className="jangkauan-faq-head">
            <h4>FAQ khusus kota · {draft.faq.length}</h4>
            <button
              type="button" className="mini-btn" disabled={busy}
              onClick={() => patch({ faq: [...draft.faq, { q: "", a: "" }] })}
            >
              + Tambah FAQ
            </button>
          </div>
          {draft.faq.length === 0 && (
            <p className="crud-hint">Belum ada FAQ khusus kota. Opsional.</p>
          )}
          {draft.faq.map((item, index) => (
            <div className="jangkauan-faq-item" key={`faq-${index}`}>
              <CustomTextInput
                className="form-input" aria-label={`pertanyaan faq ${index + 1}`}
                maxLength={300} placeholder="Pertanyaan" value={item.q} disabled={busy}
                onChange={(e) => patch({
                  faq: draft.faq.map((row, i) => (i === index ? { ...row, q: e.target.value } : row)),
                })}
              />
              <CustomTextArea
                className="form-input" aria-label={`jawaban faq ${index + 1}`}
                maxLength={1200} rows={2} placeholder="Jawaban" value={item.a} disabled={busy}
                onChange={(e) => patch({
                  faq: draft.faq.map((row, i) => (i === index ? { ...row, a: e.target.value } : row)),
                })}
              />
              <button
                type="button" className="mini-btn danger" disabled={busy}
                aria-label={`Hapus faq ${index + 1}`}
                onClick={() => patch({ faq: draft.faq.filter((_, i) => i !== index) })}
              >
                Hapus FAQ
              </button>
            </div>
          ))}
        </section>
        {error && <p className="inline-edit-error" role="alert">{error}</p>}
        {confirm === "slug" && (
          <section className="cd-confirm warn" role="alertdialog" aria-label="Konfirmasi ganti slug kota">
            <div className="cd-confirm-head">
              <div>
                <h3>Ganti alamat kota?</h3>
                <p>
                  Slug berubah dari /kota/{draft.originalSlug} menjadi /kota/{draft.slug.trim()}.
                  Sesudah build/deploy Company berikutnya, chip beranda menunjuk alamat baru
                  dan alamat lama tidak lagi dibuat. Tautan lama dari luar bisa putus.
                </p>
              </div>
            </div>
            <div className="cd-confirm-actions">
              <button type="button" className="btn ghost" disabled={busy} onClick={() => setConfirm(null)}>
                Batal
              </button>
              <button type="button" className="btn" disabled={busy} onClick={() => void save()}>
                Ya, simpan slug baru
              </button>
            </div>
          </section>
        )}
        {confirm === "delete" && (
          <section className="cd-confirm danger" role="alertdialog" aria-label="Konfirmasi hapus kota">
            <div className="cd-confirm-head">
              <div>
                <h3>Hapus kota {draft.name}?</h3>
                <p>
                  Kota dan info kotanya dihapus dari data. Sesudah build/deploy Company
                  berikutnya, chip beranda dan halaman /kota/{draft.originalSlug} hilang.
                </p>
              </div>
            </div>
            <div className="cd-confirm-actions">
              <button type="button" className="btn ghost" disabled={busy} onClick={() => setConfirm(null)}>
                Batal
              </button>
              <button type="button" className="btn danger" disabled={busy} onClick={() => void remove()}>
                Ya, hapus kota
              </button>
            </div>
          </section>
        )}
        <div className="jangkauan-actions">
          <button type="button" className="btn" disabled={busy} onClick={() => void save()}>
            {busy ? "Menyimpan…" : draft.originalSlug ? "Simpan kota" : "Tambah kota"}
          </button>
          {draft.originalSlug && (
            <button
              type="button" className="mini-btn danger" disabled={busy}
              onClick={() => void remove()}
            >
              Hapus kota
            </button>
          )}
        </div>
      </section>
    </section>
  );
}

/* Download Center: koleksi site_content.downloadCenter, dibaca
   Company /download (fallback katalog bila koleksi kosong).
   Skema item: id,kategori,judul,deskripsi,en{judul,deskripsi},
   url,versi,tanggal,urutan,tayang. */
type DownloadDraft = {
  originalId: string | null; id: string; kategori: string; judul: string;
  deskripsi: string; enJudul: string; enDeskripsi: string; url: string;
  versi: string; tanggal: string; urutan: string; tayang: boolean;
};
const emptyDownloadDraft = (): DownloadDraft => ({
  originalId: null, id: "", kategori: "aplikasi", judul: "", deskripsi: "",
  enJudul: "", enDeskripsi: "", url: "", versi: "", tanggal: "", urutan: "", tayang: true,
});
function DownloadCenterCard({ rawValue }: { rawValue: unknown }) {
  const queryClient = useQueryClient();
  const items = arr(rawValue)
    .map((item) => (item && typeof item === "object" ? item : {}) as Row)
    .sort((a, b) => (n(a.urutan) || 999) - (n(b.urutan) || 999));
  const draftOf = (item: Row): DownloadDraft => {
    const en = (item.en && typeof item.en === "object" ? item.en : {}) as Row;
    return {
      originalId: s(item.id) || null, id: s(item.id),
      kategori: s(item.kategori) || "aplikasi", judul: s(item.judul),
      deskripsi: s(item.deskripsi), enJudul: s(en.judul), enDeskripsi: s(en.deskripsi),
      url: s(item.url), versi: s(item.versi), tanggal: s(item.tanggal),
      urutan: item.urutan === null || item.urutan === undefined ? "" : s(item.urutan),
      tayang: item.tayang !== false,
    };
  };
  const [draft, setDraft] = useState<DownloadDraft>(() =>
    items.length ? draftOf(items[0]) : emptyDownloadDraft());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const patch = (next: Partial<DownloadDraft>) => {
    setDraft((prev) => ({ ...prev, ...next })); setError(""); setConfirmDelete(false);
  };
  const refresh = async () => {
    await refreshControlData(queryClient).catch(() => undefined);
  };
  const save = async () => {
    if (!draft.judul.trim()) { setError("Judul wajib diisi."); return; }
    if (draft.url.trim() && !/^https?:\/\//i.test(draft.url.trim())) {
      setError("Tautan file harus diawali http:// atau https://, atau dikosongkan bila file belum ada."); return;
    }
    const id = draft.id.trim() || draft.judul.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (items.some((item) => s(item.id) === id && id !== draft.originalId)) {
      setError(`ID "${id}" sudah dipakai item lain.`); return;
    }
    setBusy(true); setError("");
    try {
      const row: Row = {
        ...(draft.originalId ? items.find((item) => s(item.id) === draft.originalId) ?? {} : {}),
        id, kategori: draft.kategori, judul: draft.judul.trim(),
        deskripsi: draft.deskripsi.trim(),
        en: { judul: draft.enJudul.trim(), deskripsi: draft.enDeskripsi.trim() },
        url: draft.url.trim(), versi: draft.versi.trim(), tanggal: draft.tanggal.trim(),
        urutan: draft.urutan.trim() === "" ? null : n(draft.urutan),
        tayang: draft.tayang,
      };
      const next = draft.originalId
        ? items.map((item) => (s(item.id) === draft.originalId ? row : item))
        : [...items, row];
      await api.saveSiteContentValue("downloadCenter", next);
      await refresh();
      setDraft(draftOf(row));
      pushToast("success", `Item download "${draft.judul.trim()}" tersimpan.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Item download belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!draft.originalId) return;
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setBusy(true); setError("");
    try {
      await api.saveSiteContentValue("downloadCenter",
        items.filter((item) => s(item.id) !== draft.originalId));
      await refresh();
      setDraft(emptyDownloadDraft());
      pushToast("success", "Item download dihapus.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Item download belum bisa dihapus.");
    } finally { setBusy(false); setConfirmDelete(false); }
  };
  const field = (label: string, key: keyof DownloadDraft, placeholder = "") => (
    <div className="crud-field">
      <label className="crud-label" htmlFor={`download-${key}`}>{label}</label>
      <CustomTextInput id={`download-${key}`} className="form-input" value={s(draft[key])}
        placeholder={placeholder} disabled={busy}
        onChange={(e) => patch({ [key]: e.target.value } as Partial<DownloadDraft>)} />
    </div>
  );
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Download Center ({items.length} item)</h2>
          <div className="card-sub">Aplikasi, driver hardware, dan manual/panduan untuk halaman /download Company. File belum ada: kosongkan tautan, tombolnya mati di website.</div>
        </div>
        <div className="spacer">
          <button type="button" className="btn ghost small" disabled={busy}
            onClick={() => { setDraft(emptyDownloadDraft()); setError(""); }}>+ Item baru</button>
        </div>
      </div>
      <div className="chip-row" style={{ flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {items.map((item) => (
          <button key={s(item.id)} type="button"
            className={`chip ${draft.originalId === s(item.id) ? "green" : "grey"}`}
            onClick={() => { setDraft(draftOf(item)); setError(""); }}>
            {s(item.judul) || s(item.id)}{item.tayang === false ? " · draf" : ""}
          </button>
        ))}
        {items.length === 0 && <span className="card-sub">Belum ada item — website memakai fallback katalog.</span>}
      </div>
      <div className="crud-form dense mesin-grid">
        <section className="mesin-box">
          <h3 className="mesin-section-title">Item</h3>
          <div className="crud-field">
            <span className="crud-label">Kategori</span>
            <CustomSelect ariaLabel="Kategori download" value={draft.kategori} disabled={busy}
              options={opts(["aplikasi", "Aplikasi"], ["driver", "Driver hardware"], ["manual", "Manual/panduan"])}
              onChange={(v) => patch({ kategori: v })} />
          </div>
          {field("Judul", "judul", "cth. Aplikasi Kasir Kaki Lima")}
          {field("ID (kosong = dari judul)", "id")}
          <div className="crud-field">
            <label className="crud-label" htmlFor="download-deskripsi">Deskripsi</label>
            <CustomTextArea id="download-deskripsi" className="form-input" rows={3}
              value={draft.deskripsi} disabled={busy}
              onChange={(e) => patch({ deskripsi: e.target.value })} />
          </div>
          {field("Judul (English)", "enJudul")}
          <div className="crud-field">
            <label className="crud-label" htmlFor="download-enDeskripsi">Deskripsi (English)</label>
            <CustomTextArea id="download-enDeskripsi" className="form-input" rows={3}
              value={draft.enDeskripsi} disabled={busy}
              onChange={(e) => patch({ enDeskripsi: e.target.value })} />
          </div>
        </section>
        <section className="mesin-box">
          <h3 className="mesin-section-title">File &amp; tampil</h3>
          {field("Tautan file/URL", "url", "https://… (kosong = file belum ada)")}
          {field("Versi", "versi", "cth. 1.2.0")}
          {field("Tanggal", "tanggal", "cth. 2026-12-17")}
          {field("Urutan", "urutan", "angka kecil tampil duluan")}
          <CustomSwitch label="Tayang di /download" checked={draft.tayang} disabled={busy}
            onChange={(v) => patch({ tayang: v })} />
        </section>
      </div>
      {error && <div className="inline-edit-error" role="alert">{error}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>
          {busy ? "Menyimpan…" : "Simpan item"}
        </button>
        {draft.originalId && (
          <button type="button" className="btn ghost" disabled={busy} onClick={() => void remove()}>
            {confirmDelete ? "Yakin hapus item ini?" : "Hapus item"}
          </button>
        )}
      </div>
    </section>
  );
}

/* Toko online hardware: pengelolaan sisi Control. Produk dari
   site_content.hardware (harga TIDAK diubah di sini — harga hanya
   Amin), diperluas tayangToko/garansiBulan/beratGram/varian.
   Pesanan: tabel hardware_orders (rancangan docs/hardware-orders-
   schema.sql) pola Ide Bisnis QRIS/transfer verifikasi admin. */
function TokoHardwareCard({ hardwareRaw }: { hardwareRaw: unknown }) {
  const queryClient = useQueryClient();
  const items = arr(hardwareRaw)
    .map((item) => (item && typeof item === "object" ? item : {}) as Row);
  const [selectedId, setSelectedId] = useState(s(items[0]?.id));
  const selected = items.find((item) => s(item.id) === selectedId) ?? items[0];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tayangToko, setTayangToko] = useState(false);
  const [garansiBulan, setGaransiBulan] = useState("");
  const [beratGram, setBeratGram] = useState("");
  const [varianText, setVarianText] = useState("");
  useEffect(() => {
    if (!selected) return;
    setTayangToko(selected.tayangToko === true);
    setGaransiBulan(selected.garansiBulan == null ? "" : s(selected.garansiBulan));
    setBeratGram(selected.beratGram == null ? "" : s(selected.beratGram));
    setVarianText(arr(selected.varian).map((v) => {
      const row = (v && typeof v === "object" ? v : {}) as Row;
      return `${s(row.label)} | ${row.harga == null ? "" : s(row.harga)} | ${row.stok == null ? "" : s(row.stok)}`;
    }).join("\n"));
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);
  const save = async () => {
    if (!selected) return;
    const varian = varianText.split("\n").map((line) => line.trim()).filter(Boolean)
      .map((line) => {
        const [label, harga, stok] = line.split("|").map((x) => x.trim());
        return {
          id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          label,
          harga: harga === "" || harga === undefined ? null : n(harga),
          stok: stok === "" || stok === undefined ? null : n(stok),
        };
      });
    setBusy(true); setError("");
    try {
      const next = items.map((item) => s(item.id) === s(selected.id)
        ? {
          ...item, tayangToko,
          garansiBulan: garansiBulan.trim() === "" ? null : n(garansiBulan),
          beratGram: beratGram.trim() === "" ? null : n(beratGram),
          varian,
        }
        : item);
      await api.saveSiteContentValue("hardware", next);
      await refreshControlData(queryClient).catch(() => undefined);
      pushToast("success", `Pengaturan toko ${s(selected.name)} tersimpan.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pengaturan toko belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Toko Hardware ({items.length} produk)</h2>
          <div className="card-sub">Produk hardware untuk toko online: tayang, varian, garansi, berat untuk ongkir. Harga produk tidak diubah di sini. Pesanan masuk ke tabel pesanan hardware, pembayaran QRIS/transfer diverifikasi admin seperti Ide Bisnis.</div>
        </div>
      </div>
      <div className="chip-row" style={{ flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {items.map((item) => (
          <button key={s(item.id)} type="button"
            className={`chip ${s(selected?.id) === s(item.id) ? "green" : "grey"}`}
            onClick={() => setSelectedId(s(item.id))}>
            {s(item.name) || s(item.id)}{item.tayangToko === true ? " · tayang toko" : ""}
          </button>
        ))}
        {items.length === 0 && <span className="card-sub">Belum ada produk hardware di katalog.</span>}
      </div>
      {selected && (
        <>
          <div className="crud-form dense mesin-grid">
            <section className="mesin-box">
              <h3 className="mesin-section-title">{s(selected.name)}</h3>
              <span className="card-sub">Harga katalog: {s(selected.price) || "belum ditetapkan"} · kategori {s(selected.category) || "-"}</span>
              <CustomSwitch label="Tayang di toko online" checked={tayangToko} disabled={busy}
                onChange={setTayangToko} />
              <div className="crud-field">
                <label className="crud-label" htmlFor="toko-garansi">Garansi (bulan)</label>
                <CustomTextInput id="toko-garansi" className="form-input" inputMode="numeric"
                  value={garansiBulan} disabled={busy} placeholder="cth. 12"
                  onChange={(e) => setGaransiBulan(e.target.value)} />
              </div>
              <div className="crud-field">
                <label className="crud-label" htmlFor="toko-berat">Berat kirim (gram)</label>
                <CustomTextInput id="toko-berat" className="form-input" inputMode="numeric"
                  value={beratGram} disabled={busy} placeholder="cth. 1500"
                  onChange={(e) => setBeratGram(e.target.value)} />
              </div>
            </section>
            <section className="mesin-box">
              <h3 className="mesin-section-title">Varian</h3>
              <span className="card-sub">Satu baris per varian: label | harga | stok. Harga varian hanya diisi/diubah atas perintah Amin.</span>
              <CustomTextArea className="form-input" rows={5} value={varianText} disabled={busy}
                placeholder={"Standar |  | 10\nPro |  | 5"}
                onChange={(e) => setVarianText(e.target.value)} />
            </section>
          </div>
          {error && <div className="inline-edit-error" role="alert">{error}</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>
              {busy ? "Menyimpan…" : "Simpan pengaturan toko"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/* Panel verifikasi pesanan toko hardware (prinsip Ide Bisnis). */
function PesananHardwareCard() {
  const [orders, setOrders] = useState<Row[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [resi, setResi] = useState<Record<string, string>>({});
  const load = async () => {
    try {
      const out = await api.hardwareOrders({ action: "list" });
      setOrders(arr(out.orders) as Row[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pesanan belum bisa dimuat.");
    }
  };
  useEffect(() => { void load(); }, []);
  const act = async (id: string, body: Row, label: string) => {
    setBusy(id); setError("");
    try {
      await api.hardwareOrders({ ...body, id });
      pushToast("success", label);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Aksi belum bisa disimpan.");
    } finally { setBusy(""); }
  };
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Pesanan Hardware ({orders.length})</h2>
          <div className="card-sub">Verifikasi pembayaran QRIS/transfer, lalu kirim dengan resi. Prinsipnya seperti Ide Bisnis.</div>
        </div>
        <div className="spacer">
          <button type="button" className="btn ghost small" onClick={() => void load()}>Muat ulang</button>
        </div>
      </div>
      {error && <div className="inline-edit-error" role="alert">{error}</div>}
      {orders.length === 0 && <Empty title="Belum ada pesanan hardware" text="Pesanan toko online akan tampil di sini untuk diverifikasi." />}
      {orders.map((o) => (
        <div key={s(o.id)} className="row-item" style={{ alignItems: "flex-start" }}>
          <span className="row-main">
            <b>{s(o.buyer_name)} · {rp(o.payable_amount)}</b>
            <span>{s(o.buyer_wa)} · {s(o.status)} · {arr(o.items).map((i) => s((i as Row).label)).join(", ")}</span>
            {s(o.shipping_resi) && <span>Resi {s(o.shipping_courier)} {s(o.shipping_resi)}</span>}
          </span>
          <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(s(o.status) === "menunggu_bayar" || s(o.status) === "menunggu_verifikasi") && (
              <button type="button" className="mini-btn" disabled={busy === s(o.id)}
                onClick={() => void act(s(o.id), { action: "verify" }, "Pembayaran terverifikasi.")}>
                Verifikasi bayar
              </button>
            )}
            {s(o.status) === "terverifikasi" && (
              <>
                <CustomTextInput className="form-input" placeholder="Nomor resi"
                  value={resi[s(o.id)] ?? ""} disabled={busy === s(o.id)}
                  onChange={(e) => setResi((cur) => ({ ...cur, [s(o.id)]: e.target.value }))} />
                <button type="button" className="mini-btn" disabled={busy === s(o.id) || !resi[s(o.id)]?.trim()}
                  onClick={() => void act(s(o.id),
                    { action: "ship", shipping_resi: resi[s(o.id)] ?? "", shipping_courier: s(o.shipping_courier) },
                    "Pesanan ditandai dikirim.")}>
                  Kirim
                </button>
              </>
            )}
          </span>
        </div>
      ))}
    </section>
  );
}

/* Menu khusus SEO (Amin 20 Des 2026): Backlink, Antrean Keyword +
   Mesin Artikel, Link Rusak, Pencarian Kosong, Audit Meta/Alt —
   tidak disebar di Konten Web. */
function Seo({ ctx }: { ctx: Ctx }) {
  const [tab, setTab] = useState<SeoTab>("backlink");
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Tab SEO">
        {SEO_TABS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id}
            className={tab === item.id ? "on" : ""} onClick={() => setTab(item.id)}>
            {item.title}
          </button>
        ))}
      </div>
      <SeoPanel tab={tab} onMesin={() => ctx.go("konten")} />
    </>
  );
}

function Konten({ ctx }: { ctx: Ctx }) {
  const d = ctx.data;
  // Konten Web khusus konten perusahaan; dokumen legal dikelola dari
  // editor Pengaturan → Legal, bukan dicampur di sini. Materi Konten
  // Web akan terus bertambah, jadi area ini dibagi tab di atas:
  // Artikel, Jangkauan/Kota, Portofolio, dan seterusnya. Tab baru ditambah di
  // daftar KONTEN_TABS ini beserta panelnya di bawah.
  const [tab, setTab] = useState<"artikel" | "mesin" | "jangkauan" | "download" | "pesanan" | "portofolio" | "testimoni" | "jasa" | "tentang" | "lainnya">("artikel");
  const artikelRow = rows(d, "site_content").find((r) => s(r.key) === "artikel");
  const citiesRow = rows(d, "site_content").find((r) => s(r.key) === "cities");
  const cityInfoRow = rows(d, "site_content").find((r) => s(r.key) === "cityInfo");
  const downloadRow = rows(d, "site_content").find((r) => s(r.key) === "downloadCenter");
  const contentRow = (key: string) => rows(d, "site_content").find((r) => s(r.key) === key);
  const contentObj = (key: string) => (contentRow(key)?.value ?? {}) as Row;
  const artikelValue = (artikelRow?.value && typeof artikelRow.value === "object"
    ? artikelRow.value : {}) as Row;
  const KONTEN_TABS: { id: typeof tab; title: string; count: number }[] = [
    { id: "artikel", title: "Artikel", count: arr(artikelValue.items).length },
    { id: "mesin", title: "Mesin Artikel", count: 0 },
    { id: "jangkauan", title: "Jangkauan/Kota", count: arr(citiesRow?.value).length },
    { id: "download", title: "Download Center", count: arr(downloadRow?.value).length },
    { id: "pesanan", title: "Pesanan Hardware", count: 0 },
    { id: "portofolio", title: "Portofolio", count: arr(contentRow("projects")?.value).length },
    { id: "testimoni", title: "Testimoni", count: arr(contentRow("testimonials")?.value).length },
    { id: "jasa", title: "Jasa & Layanan", count: arr((contentRow("paketanJasa")?.value as Row)?.paket).length },
    { id: "tentang", title: "Tentang & Identitas", count: 0 },
    { id: "lainnya", title: "Lainnya", count: arr(contentRow("apps")?.value).length + arr(contentRow("portal")?.value).length + arr(contentRow("pulseEvents")?.value).length },
  ];
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Tab Konten Web">
        {KONTEN_TABS.map((item) => (
          <button
            key={item.id} type="button" role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? "on" : ""}
            onClick={() => setTab(item.id)}
          >
            {item.title} · {item.count}
          </button>
        ))}
      </div>
      {/* Panel yang tidak aktif tetap terpasang (hidden) supaya draf
          form yang belum disimpan tidak hilang saat pindah tab. */}
      <div hidden={tab !== "artikel"}>
        <ArtikelCompanyCard
          ctx={ctx} rawValue={artikelRow?.value} updatedAt={artikelRow?.updated_at}
          products={rows(d, "products")}
          blueprints={arr(rows(d, "site_content").find((r) => s(r.key) === "ide_bisnis_catalog")?.value)
            .filter((x) => x && typeof x === "object") as Row[]}
          hardware={arr(rows(d, "site_content").find((r) => s(r.key) === "hardware")?.value)
            .filter((x) => x && typeof x === "object") as Row[]}
          projects={arr(rows(d, "site_content").find((r) => s(r.key) === "projects")?.value)
            .filter((x) => x && typeof x === "object") as Row[]}
        />
      </div>
      <div hidden={tab !== "mesin"}>
        <MesinArtikelCard providers={arr(settingValue(d, "ai_providers")) as Row[]} />
      </div>
      <div hidden={tab !== "jangkauan"}>
        <JangkauanKotaCard citiesRaw={citiesRow?.value} cityInfoRaw={cityInfoRow?.value} />
      </div>
      <div hidden={tab !== "download"}>
        <DownloadCenterCard rawValue={downloadRow?.value} />
      </div>
      <div hidden={tab !== "pesanan"}>
        <PesananHardwareCard />
      </div>
      <div hidden={tab !== "portofolio"}>
        <PortofolioCard rawValue={contentRow("projects")?.value} />
      </div>
      <div hidden={tab !== "testimoni"}>
        <TestimoniCard rawValue={contentRow("testimonials")?.value} />
      </div>
      <div hidden={tab !== "jasa"}>
        <PaketanJasaCard rawValue={contentRow("paketanJasa")?.value} />
        <KalkulatorLayananCard rawValue={contentRow("kalkulatorLayanan")?.value}
          paketSlugs={arr((contentRow("paketanJasa")?.value as Row)?.paket).map((p) => s(p.slug)).filter(Boolean)} />
        <BookingDemoSlotCard rawValue={settingValue(d, "booking_demo")} />
        <JasaLayananCard rawValue={contentRow("services")?.value} />
        <LayananWebappCard raw={contentObj("layananWebapp")} />
        <LayananJasaDigitalCard raw={contentObj("layananJasaDigital")} />
      </div>
      <div hidden={tab !== "tentang"}>
        <IdentitasSitusCard rawValue={contentRow("site")?.value} />
        <TentangCard rawValue={contentRow("about")?.value} />
        <VisiMisiCard raw={contentObj("visiMisi")} />
        <RekrutmenCard raw={contentObj("rekrutmen")} />
      </div>
      <div hidden={tab !== "lainnya"}>
        <AplikasiKasolCard rawValue={contentRow("apps")?.value} />
        <PortalKlienCard rawValue={contentRow("portal")?.value} />
        <SlotPendiriCard rawValue={contentRow("founderSlots")?.value} />
        <AktivitasTerbaruCard rawValue={contentRow("pulseEvents")?.value} />
      </div>
    </>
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

/* ---------- multi API key + picker model provider ---------- */
type ProviderKeyEntry = Row & {
  id: string;
  label?: string;
  key?: string;
  aktif?: boolean;
  apiKeyMasked?: string;
  flaggedUntil?: string;
  flagReason?: string;
  clearFlag?: boolean;
};

const providerKeyEntries = (provider: Row | null | undefined): ProviderKeyEntry[] => {
  const raw = arr(provider?.apiKeys) as Row[];
  const entries = raw.map((entry, i) => ({
    ...entry,
    id: s(entry.id) || `key-${i + 1}`,
    label: s(entry.label),
    aktif: entry.aktif !== false,
    apiKeyMasked: s(entry.apiKeyMasked),
    flaggedUntil: s(entry.flaggedUntil),
    flagReason: s(entry.flagReason),
  }));
  if (entries.length === 0 && (provider?.apiKeyConfigured === true || s(provider?.apiKeyMasked))) {
    entries.push({
      id: "utama", label: "", aktif: true,
      apiKeyMasked: s(provider?.apiKeyMasked), flaggedUntil: "", flagReason: "",
    });
  }
  return entries;
};

const providerKeySummary = (provider: Row): string => {
  const entries = providerKeyEntries(provider);
  if (entries.length === 0) return "Belum diisi";
  const flagged = entries.filter((e) => Date.parse(s(e.flaggedUntil)) > Date.now()).length;
  const active = entries.filter((e) => e.aktif !== false).length;
  return `${entries.length} key · ${active} aktif${flagged ? ` · ${flagged} cooldown` : ""} · ${entries.map((e) => s(e.apiKeyMasked) || "tersimpan").join(", ")}`;
};

function ApiKeysField({
  value,
  inline,
  disabled,
  onChange,
}: {
  value: unknown;
  inline: boolean;
  disabled: boolean;
  onChange: (entries: ProviderKeyEntry[]) => void;
}) {
  const [entries, setEntries] = useState<ProviderKeyEntry[]>(() =>
    (arr(value) as Row[]).map((entry, i) => ({
      ...entry,
      id: s(entry.id) || `key-${i + 1}`,
      label: s(entry.label),
      key: s(entry.key),
      aktif: entry.aktif !== false,
    })));
  const commit = (next: ProviderKeyEntry[]) => {
    setEntries(next);
    onChange(next);
  };
  const patchLocal = (id: string, patch: Partial<ProviderKeyEntry>) =>
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const commitEntry = (id: string) => {
    if (!inline) {
      onChange(entries);
      return;
    }
    const entry = entries.find((e) => e.id === id);
    // Key baru kosong belum disimpan; key lama kosong = tetap memakai lama.
    if (entry && !s(entry.apiKeyMasked) && !s(entry.key).trim()) return;
    onChange(entries);
  };
  return (
    <div className="api-keys-field">
      {entries.length === 0 && (
        <p className="crud-hint">Belum ada API key. Tambahkan satu atau lebih; gateway merotasi key berikutnya bila provider memberi flag.</p>
      )}
      {entries.map((entry, index) => {
        const flagged = Date.parse(s(entry.flaggedUntil)) > Date.now() && entry.clearFlag !== true;
        return (
          <div className="api-key-row" key={entry.id}>
            <div className="api-key-head">
              <b>Key {index + 1}</b>
              {s(entry.apiKeyMasked) && <span className="mono">{s(entry.apiKeyMasked)}</span>}
              {flagged
                ? <span className="chip amber">Cooldown s.d. {fmtDateTime(entry.flaggedUntil)}</span>
                : entry.aktif !== false
                  ? <span className="chip green">Aktif</span>
                  : <span className="chip grey">Nonaktif</span>}
              <span className="spacer" />
              {flagged && (
                <button
                  type="button"
                  className="mini-btn"
                  disabled={disabled}
                  onClick={() => commit(entries.map((e) => e.id === entry.id ? { ...e, clearFlag: true, flaggedUntil: "", flagReason: "" } : e))}
                >
                  Aktifkan lagi
                </button>
              )}
              <button
                type="button"
                className={`crud-toggle api-key-toggle${entry.aktif !== false ? " on" : ""}`}
                aria-pressed={entry.aktif !== false}
                aria-label={`API key ${index + 1} aktif`}
                disabled={disabled}
                onClick={() => commit(entries.map((e) => e.id === entry.id ? { ...e, aktif: e.aktif === false } : e))}
              >
                <span>{entry.aktif !== false ? "Aktif" : "Nonaktif"}</span>
                <span className="cms-check-box">{entry.aktif !== false ? "✓" : ""}</span>
              </button>
              <button
                type="button"
                className="icon-btn api-key-delete"
                aria-label={`Hapus API key ${index + 1}`}
                disabled={disabled}
                onClick={() => {
                  const next = entries.filter((e) => e.id !== entry.id);
                  if (inline && !s(entry.apiKeyMasked) && !s(entry.key).trim()) setEntries(next);
                  else commit(next);
                }}
              >
                <Icon name="trash" size={17} />
              </button>
            </div>
            <div className="api-key-inputs">
              <CustomTextInput
                className="form-input"
                aria-label={`Label API key ${index + 1}`}
                placeholder={`Label, mis. akun ${index + 1}`}
                value={s(entry.label)}
                disabled={disabled}
                onChange={(e) => {
                  patchLocal(entry.id, { label: e.target.value });
                  if (!inline) onChange(entries.map((x) => x.id === entry.id ? { ...x, label: e.target.value } : x));
                }}
                onBlur={() => commitEntry(entry.id)}
              />
              <CustomPasswordInput
                className="form-input"
                aria-label={`API key ${index + 1}`}
                placeholder={s(entry.apiKeyMasked) ? "Ganti key (kosong = tetap)" : "Tempel API key"}
                value={s(entry.key)}
                disabled={disabled}
                autoComplete="new-password"
                onChange={(e) => {
                  patchLocal(entry.id, { key: e.target.value });
                  if (!inline) onChange(entries.map((x) => x.id === entry.id ? { ...x, key: e.target.value } : x));
                }}
                onBlur={() => commitEntry(entry.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitEntry(entry.id);
                    e.currentTarget.blur();
                  }
                }}
              />
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="btn ghost small api-key-add"
        disabled={disabled || entries.length >= 20}
        onClick={() => setEntries((prev) => [...prev, {
          id: newCrudId("setting"),
          label: "",
          key: "",
          aktif: true,
          apiKeyMasked: "",
        }])}
      >
        <Icon name="plus" size={16} /> Tambah API key
      </button>
      <span className="crud-hint">Rotasi otomatis: key kena flag (ditolak, kuota, atau rate limit) di-cooldown, lalu key aktif berikutnya dicoba sebelum pindah provider.</span>
    </div>
  );
}

/* Pemilih model: di kartu hanya tampil model terpilih + tombol
   "Pemilih model". Klik tombol membuka submodal berisi daftar model
   hasil fetch dari provider (pencarian, centang pilih semua, tes
   model, Simpan). Pilihan di submodal masih draft sampai Simpan;
   Batal/X/klik latar membuang draft. */
function ModelPickerField({
  providerId,
  baseUrl,
  typedKeys,
  value,
  disabled,
  onChange,
}: {
  providerId: string;
  baseUrl: string;
  typedKeys: string[];
  value: unknown;
  disabled: boolean;
  onChange: (models: string[]) => void;
}) {
  const selected = [...new Set(arr(value).map(s).filter(Boolean))];
  const [open, setOpen] = useState(false);
  const [fetched, setFetched] = useState<string[]>([]);
  const [draft, setDraft] = useState<string[]>(selected);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<"fetch" | "">("");
  const [testing, setTesting] = useState("");
  const [testingAll, setTestingAll] = useState(false);
  const [status, setStatus] = useState("");
  const [statusError, setStatusError] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; ms?: number; detail?: string }>>({});
  const options = [...new Set([...fetched, ...draft, ...selected])];
  const filtered = options.filter((model) =>
    model.toLowerCase().includes(query.trim().toLowerCase()));
  const allFilteredOn = filtered.length > 0 && filtered.every((m) => draft.includes(m));
  const someFilteredOn = filtered.some((m) => draft.includes(m));
  const selectedFilteredCount = filtered.filter((m) => draft.includes(m)).length;

  const callProvider = async (testModel = "") => {
    const url = normalizeProviderBaseUrlInput(baseUrl);
    if (!url) throw new Error("Isi alamat layanan dulu, baru ambil model.");
    return api.testAiProvider({
      providerId,
      baseUrl: url,
      model: testModel || undefined,
      apiKeys: typedKeys.length ? typedKeys : undefined,
    });
  };

  const fetchModels = async () => {
    setBusy("fetch");
    setStatus("");
    setStatusError(false);
    try {
      const out = await callProvider();
      if (out.models.length) setFetched(out.models);
      const rotated = out.attempts.length > 1 ? ` Rotasi ${out.attempts.length} key.` : "";
      if (out.ok && out.models.length) {
        setStatus(`${out.models.length} model diambil dari provider (${out.ms} ms).${rotated}`);
      } else if (out.ok) {
        setStatus("Layanan AI menjawab, tapi daftar modelnya kosong.");
        setStatusError(true);
      } else {
        setStatus(`Ambil model gagal${out.detail ? `: ${out.detail}` : ""}.${rotated}`);
        setStatusError(true);
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Ambil model belum bisa dijalankan.");
      setStatusError(true);
    } finally {
      setBusy("");
    }
  };

  const testModel = async (model: string) => {
    setTesting(model);
    setStatus("");
    setStatusError(false);
    try {
      const out = await callProvider(model);
      if (out.models.length) setFetched(out.models);
      const rotated = out.attempts.length > 1 ? ` Rotasi ${out.attempts.length} key.` : "";
      setTestResults((prev) => ({ ...prev, [model]: { ok: out.ok, ms: out.ms, detail: out.detail } }));
      if (out.ok) {
        setStatus(`✓ Model ${model} berhasil menjawab (${out.ms} ms${out.reply ? ` · "${out.reply}"` : ""}).${rotated}`);
      } else {
        setStatus(`✗ Tes model ${model} gagal${out.detail ? `: ${out.detail}` : ""}.${rotated}`);
        setStatusError(true);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Tes model belum bisa dijalankan.";
      setTestResults((prev) => ({ ...prev, [model]: { ok: false, detail: message } }));
      setStatus(`✗ Tes model ${model} gagal: ${message}`);
      setStatusError(true);
    } finally {
      setTesting("");
    }
  };

  const testAllModels = async () => {
    const models = [...filtered];
    if (models.length === 0 || testingAll) return;
    setTestingAll(true);
    setStatusError(false);
    const failed: string[] = [];
    let succeeded = 0;
    try {
      for (const [index, model] of models.entries()) {
        setTesting(model);
        setStatus(`Mengetes model ${index + 1}/${models.length}: ${model}…`);
        try {
          const out = await callProvider(model);
          if (out.models.length) setFetched(out.models);
          setTestResults((prev) => ({ ...prev, [model]: { ok: out.ok, ms: out.ms, detail: out.detail } }));
          if (out.ok) succeeded += 1;
          else failed.push(model);
        } catch (err) {
          setTestResults((prev) => ({ ...prev, [model]: { ok: false, detail: err instanceof Error ? err.message : "" } }));
          failed.push(model);
        }
      }
      const failedNames = failed.slice(0, 5).join(", ");
      const moreFailed = failed.length > 5 ? `, dan ${failed.length - 5} lainnya` : "";
      setStatus(failed.length === 0
        ? `Tes semua selesai: ${succeeded}/${models.length} model berhasil.`
        : `Tes semua selesai: ${succeeded} berhasil, ${failed.length} gagal (${failedNames}${moreFailed}).`);
      setStatusError(failed.length > 0);
    } finally {
      setTesting("");
      setTestingAll(false);
    }
  };

  const openPicker = () => {
    setDraft(selected);
    setQuery("");
    setStatus("");
    setStatusError(false);
    setOpen(true);
    void fetchModels();
  };
  const closePicker = () => {
    if (!testingAll) setOpen(false);
  };
  const savePicker = () => {
    if (testingAll) return;
    onChange(draft);
    setOpen(false);
  };
  const toggleDraft = (model: string) =>
    setDraft((prev) => prev.includes(model) ? prev.filter((m) => m !== model) : [...prev, model]);
  const toggleAllFiltered = () =>
    setDraft((prev) => allFilteredOn
      ? prev.filter((m) => !filtered.includes(m))
      : [...prev, ...filtered.filter((m) => !prev.includes(m))]);

  // Esc menutup submodal saja, bukan modal provider di bawahnya.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (!testingAll) setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, testingAll]);

  return (
    <div className="model-picker">
      {selected.length > 0 && (
        <div className="model-selected" aria-label="Model dipilih">
          {selected.map((model) => (
            <span key={model} className="model-chip">
              <span className="mono">{model}</span>
            </span>
          ))}
        </div>
      )}
      <div>
        <button
          type="button"
          className="btn ghost small"
          disabled={disabled}
          onClick={openPicker}
        >
          <Icon name="agent" size={15} /> Pemilih model
        </button>
      </div>
      {open && (
        <div
          className="overlay nested"
          onClick={(e) => { e.stopPropagation(); closePicker(); }}
        >
          <div
            className="sheet wide model-picker-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Pemilih model"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-head">
              <div className="qico blue"><Icon name="agent" /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2>Pemilih model</h2>
                <div className="sub">Centang model yang dipakai, lalu Simpan.</div>
              </div>
              <button className="icon-btn" aria-label="Tutup" disabled={testingAll} onClick={closePicker}>
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="sheet-body">
              <CustomSearchBox
                ariaLabel="Cari nama model"
                placeholder="Cari nama model…"
                value={query}
                onChange={setQuery}
                autoFocus
              />
              {status && (
                <p className={`model-picker-status${statusError ? " error" : ""}`} role="status">
                  {status}
                </p>
              )}
              <div className="model-list" role="group" aria-label="Daftar model dari provider">
                <div className={`model-row model-row-all${allFilteredOn ? " on" : ""}`}>
                  <button
                    type="button"
                    className="model-row-main model-row-all-main"
                    aria-pressed={allFilteredOn}
                    disabled={busy === "fetch" || testingAll || filtered.length === 0}
                    onClick={toggleAllFiltered}
                  >
                    <span className="cms-check-box">
                      {allFilteredOn ? "✓" : someFilteredOn ? "–" : ""}
                    </span>
                    <span className="model-row-name">Pilih semua</span>
                    <span
                      className="model-row-count"
                      aria-label={`${selectedFilteredCount} dari ${filtered.length} model dipilih`}
                    >
                      {selectedFilteredCount}/{filtered.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn ghost small model-row-test"
                    disabled={busy === "fetch" || testing !== "" || filtered.length === 0}
                    onClick={() => void testAllModels()}
                  >
                    {testingAll ? "Mengetes…" : "Tes semua"}
                  </button>
                </div>
                {busy === "fetch" && options.length === 0 ? (
                  <p className="model-list-empty">Mengambil daftar model dari provider…</p>
                ) : filtered.length === 0 ? (
                  <p className="model-list-empty">
                    {options.length === 0
                      ? "Belum ada daftar model dari provider."
                      : `Tidak ada model cocok dengan “${query}”.`}
                  </p>
                ) : (
                  filtered.map((model) => {
                    const on = draft.includes(model);
                    return (
                      <div key={model} className={`model-row${on ? " on" : ""}`}>
                        <button
                          type="button"
                          className="model-row-main"
                          aria-pressed={on}
                          onClick={() => toggleDraft(model)}
                        >
                          <span className="cms-check-box">{on ? "✓" : ""}</span>
                          <span className="model-row-name mono">{model}</span>
                        </button>
                        {testResults[model] && (
                          <span
                            className={`chip ${testResults[model].ok ? "green" : "red"}`}
                            data-tip={testResults[model].ok
                              ? `Berhasil menjawab${testResults[model].ms ? ` dalam ${testResults[model].ms} ms` : ""}`
                              : `Gagal${testResults[model].detail ? `: ${testResults[model].detail}` : ""}`}
                          >
                            {testResults[model].ok
                              ? `✓ Berhasil${testResults[model].ms ? ` · ${testResults[model].ms} ms` : ""}`
                              : "✗ Gagal"}
                          </span>
                        )}
                        <button
                          type="button"
                          className="btn ghost small model-row-test"
                          disabled={testing !== "" || testingAll || busy === "fetch"}
                          onClick={() => void testModel(model)}
                        >
                          {testing === model ? "Mengetes…" : testResults[model] ? "Tes ulang" : "Tes"}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
            <div className="sheet-foot">
              <button type="button" className="btn ghost" disabled={testingAll} onClick={closePicker}>
                Batal
              </button>
              <span className="spacer" />
              <button
                type="button"
                className="btn"
                disabled={busy === "fetch" || testingAll}
                onClick={savePicker}
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ModelSelectField({
  options,
  value,
  disabled,
  emptyLabel = "Tanpa model khusus",
  onChange,
}: {
  options: string[];
  value: unknown;
  disabled: boolean;
  emptyLabel?: string;
  onChange: (model: string) => void;
}) {
  const [query, setQuery] = useState("");
  const current = s(value);
  const allOptions = [...new Set([...options, ...(current ? [current] : [])])];
  const filtered = allOptions.filter((model) => model.toLowerCase().includes(query.trim().toLowerCase()));
  if (allOptions.length === 0) {
    return <p className="crud-hint">Pilih model tersedia dulu dari picker di atas.</p>;
  }
  return (
    <div className="model-picker model-select">
      <CustomSearchBox ariaLabel="Cari model" placeholder="Cari model…" value={query} onChange={setQuery} />
      <div className="model-options compact" role="radiogroup" aria-label="Pilih model">
        <button
          type="button"
          role="radio"
          aria-checked={!current}
          className={`model-option${!current ? " on" : ""}`}
          disabled={disabled}
          onClick={() => onChange("")}
        >
          <span className="cms-check-box">{!current ? "✓" : ""}</span>
          <span>{emptyLabel}</span>
        </button>
        {filtered.map((model) => (
          <button
            key={model}
            type="button"
            role="radio"
            aria-checked={current === model}
            className={`model-option${current === model ? " on" : ""}`}
            disabled={disabled}
            onClick={() => onChange(model)}
          >
            <span className="cms-check-box">{current === model ? "✓" : ""}</span>
            <span className="mono">{model}</span>
          </button>
        ))}
        {filtered.length === 0 && <p className="crud-hint">Tidak ada model cocok dengan “{query}”.</p>}
      </div>
    </div>
  );
}

function providerCrudConfig(providers: Row[], provider: Row | null, index: number | null): CrudConfig {
  const config = settingConfig(
    "ai_providers",
    "Layanan AI",
    "agent",
    "blue",
    [
      { key: "nama", label: "Nama layanan AI", required: true, placeholder: "mis. google" },
      { key: "baseUrl", label: "Alamat layanan", placeholder: "https://…" },
      {
        key: "apiKeys", label: "API key", type: "apiKeys", wide: true,
        hint: "Bisa lebih dari satu. Key hanya ditampilkan tersamar.",
        render: ({ values, setValue, inline, disabled }) => (
          <ApiKeysField
            key={(arr(values.apiKeys) as Row[]).map((e) => `${s(e.id)}:${s(e.apiKeyMasked)}:${s(e.flaggedUntil)}`).join("|")}
            value={values.apiKeys}
            inline={inline}
            disabled={disabled}
            onChange={(entries) => setValue("apiKeys", entries)}
          />
        ),
      },
      {
        key: "models", label: "Model tersedia", type: "modelPicker", wide: true,
        hint: "Klik Pemilih model untuk mengambil daftar dari provider dan memilihnya. Tidak diisi manual.",
        render: ({ values, setValue, disabled }) => (
          <ModelPickerField
            providerId={s(provider?.id)}
            baseUrl={s(values.baseUrl)}
            typedKeys={(arr(values.apiKeys) as Row[]).map((e) => s(e.key).trim()).filter(Boolean)}
            value={values.models}
            disabled={disabled}
            onChange={(models) => setValue("models", models)}
          />
        ),
      },
      { key: "aktif", label: "Layanan AI aktif", type: "checkbox" },
    ],
    {
      nama: s(provider?.nama),
      baseUrl: normalizeProviderBaseUrlInput(provider?.baseUrl),
      apiKeys: providerKeyEntries(provider),
      models: arr(provider?.models).map(s).filter(Boolean),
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
      const models = [...new Set(arr(values.models).map(s).map((x) => x.trim()).filter(Boolean))];
      if (values.aktif === true && models.length === 0) {
        throw new Error("Pilih minimal satu model dari picker, atau nonaktifkan layanan AI ini dulu.");
      }
      const apiKeys = (arr(values.apiKeys) as Row[])
        .map((entry, i) => ({
          id: s(entry.id) || `key-${i + 1}`,
          label: s(entry.label).trim(),
          aktif: entry.aktif !== false,
          ...(s(entry.key).trim() ? { key: s(entry.key).trim() } : {}),
          ...(entry.clearFlag === true ? { clearFlag: true } : {}),
          // Penanda key lama agar server mempertahankan secret tersimpan.
          ...(s(entry.apiKeyMasked) ? { apiKeyMasked: s(entry.apiKeyMasked) } : {}),
        }))
        .filter((entry) => entry.key || entry.apiKeyMasked)
        .slice(0, 20);
      const existingFallbackModel = s(provider?.fallbackModel);
      const nextProvider: Row = {
        id: s(provider?.id) || newCrudId("setting"),
        nama: s(values.nama),
        baseUrl,
        apiKeys,
        models,
        // Nilai fallback lama tetap dipertahankan agar perilaku gateway
        // tidak berubah diam-diam sesudah kartunya dihapus dari UI.
        ...(models.includes(existingFallbackModel)
          ? { fallbackModel: existingFallbackModel }
          : {}),
        aktif: values.aktif === true,
      };
      const next = [...providers];
      if (index === null) next.push(nextProvider);
      else next[index] = nextProvider;
      return next;
    },
    index !== null,
  );
  // Modal tambah memakai susunan yang sama dengan modal edit provider;
  // provider baru masuk urutan terakhir daftar (prioritas berikutnya).
  config.providerLayout = { priority: index === null ? providers.length + 1 : index + 1 };
  return config;
}

function openProviderDetail(ctx: Ctx, index: number) {
  const providers0 = arr(settingValue(ctx.data, "ai_providers")) as Row[];
  const p0 = providers0[index];
  if (!p0) return;
  ctx.open({
    title: s(p0.nama) || `Layanan AI ${index + 1}`,
    sub: normalizeProviderBaseUrlInput(p0.baseUrl) || "Alamat bawaan layanan AI",
    icon: "agent", tone: "blue", wide: true, body: null,
    reopen: (fresh) => openProviderDetail(fresh, index),
    render: (fresh) => {
      const providers = arr(settingValue(fresh.data, "ai_providers")) as Row[];
      const p = providers[index] ?? p0;
      const settingRow = rows(fresh.data, "settings")
        .find((r) => s(r.key) === "ai_providers") ?? null;
      const row = settingRow ?? { key: "ai_providers", _crud_origin: "local" };
      const config = providerCrudConfig(providers, p, index);
      const keyCount = providerKeyEntries(p).length;
      const modelCount = arr(p.models).map(s).filter(Boolean).length;
      const fieldRow = (fieldKey: string, label: string): DetailField => [
        label,
        <CrudInlineField key={fieldKey} config={config} row={row} fieldKey={fieldKey} />,
      ];
      return {
        title: s(p.nama) || `Layanan AI ${index + 1}`,
        sub: normalizeProviderBaseUrlInput(p.baseUrl) || "Alamat bawaan layanan AI",
        avatarText: initials(s(p.nama) || "AI"),
        avatarTone: "blue",
        body: (
          <div className="cd">
            <DetailSummary
              chips={(
                <>
                  <span className={`chip ${p.aktif === true ? "green" : "grey"}`}>
                    {p.aktif === true ? "Aktif" : "Nonaktif"}
                  </span>
                  <span className="chip blue">
                    Prioritas #{index + 1}{index === 0 ? " (utama)" : " (cadangan)"}
                  </span>
                  <span className="chip grey">{num(keyCount)} API key</span>
                  <span className="chip grey">{num(modelCount)} model</span>
                </>
              )}
            />
            {/* Satu kartu di atas API key dan Model, terbagi dua kolom:
                identitas layanan di kiri, prioritas & status di kanan.
                Jumlah key/model dan rotasi sudah tampil di chip ringkasan
                dan kartu API key/Model di bawahnya, tidak diulang. */}
            <div className="cd-info-grid" style={{ marginBottom: 14 }}>
              <section className="cd-card cd-card-wide provider-identity-card">
                <div className="provider-identity-grid">
                  <div className="provider-identity-col">
                    <h3>Identitas layanan</h3>
                    <dl className="cd-rows">
                      {[
                        fieldRow("nama", "Nama layanan AI"),
                        fieldRow("baseUrl", "Alamat layanan"),
                      ].map(([label, value], i) => (
                        <div className="cd-row" key={`${label}-${i}`}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className="provider-identity-col">
                    <h3>Prioritas &amp; status</h3>
                    <dl className="cd-rows">
                      {[
                        ["Prioritas", `#${index + 1}${index === 0 ? " (utama)" : " (cadangan)"}`] as DetailField,
                        fieldRow("aktif", "Layanan AI aktif"),
                      ].map(([label, value], i) => (
                        <div className="cd-row" key={`${label}-${i}`}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </section>
            </div>
            <div className="cd-info-grid">
              <CdInfoCard
                className="cd-card-wide"
                title="API key"
                rows={[fieldRow("apiKeys", "API key")]}
              />
              <CdInfoCard
                className="cd-card-wide"
                title="Model"
                rows={[
                  fieldRow("models", "Model tersedia"),
                ]}
              />
            </div>
          </div>
        ),
        footer: (
          <>
            <FooterDelete
              label="Hapus layanan AI"
              confirmText={`Hapus layanan AI ${s(p.nama) || `ke-${index + 1}`}?`}
              onDelete={async () => {
                await api.saveCrudRecord({
                  entity: "setting",
                  externalId: "ai_providers",
                  origin: crudOrigin(row),
                  data: {
                    ...row,
                    key: "ai_providers",
                    value: providers.filter((_, i) => i !== index),
                  },
                });
                await fresh.refresh();
                pushToast("success", `Layanan AI ${s(p.nama) || ""} sudah dihapus.`.replace("  ", " "));
                fresh.close();
              }}
            />
            <span className="spacer" />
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
                    pushToast("success", `Koneksi ${s(p.nama) || "layanan AI"} berhasil (${out.ms} ms${out.models.length ? ` · ${out.models.length} model` : ""}${out.attempts.length > 1 ? ` · rotasi ${out.attempts.length} key` : ""}).`);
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
              row={row}
              data={{
                key: "ai_providers",
                value: providers.map((provider, i) =>
                  i === index ? { ...provider, aktif: provider.aktif !== true } : provider),
              }}
              label={p.aktif === true ? "Nonaktifkan" : "Aktifkan"}
              onDone={fresh.close}
            />
          </>
        ),
      };
    },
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

type CompanyAddress = {
  label: string;
  street: string;
  city: string;
  maps_query: string;
};
type CompanyContact = {
  email: string;
  whatsapp: string;
  phone_display: string;
  socials: { instagram: string; threads: string; tiktok: string; x: string; facebook: string; youtube: string; linkedin: string };
  addresses: { legal: CompanyAddress; operational: CompanyAddress };
};

const normalizeWhatsapp = (value: unknown): string => {
  const digits = s(value).replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
};

const companyAddressFrom = (
  raw: unknown,
  fallback: unknown,
  label: string,
): CompanyAddress => {
  const value = (raw && typeof raw === "object" ? raw : {}) as Row;
  const old = (fallback && typeof fallback === "object" ? fallback : {}) as Row;
  return {
    label,
    street: s(value.street) || s(old.street),
    city: s(value.city) || s(old.city),
    maps_query: s(value.maps_query) || s(value.mapsQuery) || s(old.maps_query) || s(old.mapsQuery),
  };
};

/* Kontak publik Company satu sumber di settings.company_contact.
   biz_info/site_content hanya cadangan baca untuk data lama; sesudah
   disimpan dari kartu ini, Company membaca company_contact. */
const companyContactFrom = (raw: unknown, biz: Row, site: Row): CompanyContact => {
  const value = (raw && typeof raw === "object" ? raw : {}) as Row;
  const addresses = (value.addresses && typeof value.addresses === "object"
    ? value.addresses : {}) as Row;
  const siteAddresses = (site.address && typeof site.address === "object"
    ? site.address : {}) as Row;
  const whatsapp = normalizeWhatsapp(value.whatsapp || site.whatsapp || biz.bizWa);
  const socials = (value.socials && typeof value.socials === "object" ? value.socials : {}) as Row;
  const siteSosmed = (site.sosmed && typeof site.sosmed === "object" ? site.sosmed : {}) as Row;
  return {
    socials: {
      instagram: s(socials.instagram) || s(biz.bizIg) || s(siteSosmed.instagram),
      threads: s(socials.threads) || s(siteSosmed.threads),
      tiktok: s(socials.tiktok) || s(siteSosmed.tiktok),
      x: s(socials.x) || s(siteSosmed.x),
      facebook: s(socials.facebook) || s(siteSosmed.facebook),
      youtube: s(socials.youtube) || s(siteSosmed.youtube),
      linkedin: s(socials.linkedin) || s(siteSosmed.linkedin),
    },
    email: s(value.email) || s(biz.bizEmail),
    whatsapp,
    phone_display: s(value.phone_display) || s(site.phoneDisplay) || (whatsapp ? `+${whatsapp}` : ""),
    addresses: {
      legal: companyAddressFrom(addresses.legal, siteAddresses.legal, "Markas Legal"),
      operational: companyAddressFrom(
        addresses.operational, siteAddresses.operational, "Markas Operasional",
      ),
    },
  };
};

const fullCompanyAddress = (address: CompanyAddress): string =>
  [address.street, address.city].filter(Boolean).join(", ");

function CompanyContactCard({ contact, biz, site }: { contact: CompanyContact; biz: Row; site: Row }) {
  const queryClient = useQueryClient();
  const saveContact = async (next: CompanyContact, message: string) => {
    await api.saveSettingValue("company_contact", next);
    // Cermin lama tetap selaras untuk permukaan internal yang masih
    // membaca biz_info; sumber publik Company adalah company_contact.
    await api.saveSettingValue("biz_info", {
      ...biz,
      bizWa: next.whatsapp,
      bizIg: next.socials.instagram,
      bizEmail: next.email,
      bizAddr: fullCompanyAddress(next.addresses.legal),
    });
    // Footer Company membaca site_content.site.sosmed; cerminkan
    // sosmed dari editor ini ke sana agar satu isian tampil di website.
    const siteSosmed = (site.sosmed && typeof site.sosmed === "object" ? site.sosmed : {}) as Row;
    await api.saveSiteContentValue("site", {
      ...site,
      sosmed: { ...siteSosmed, whatsapp: next.whatsapp, ...next.socials },
    });
    await refreshControlData(queryClient)
      .catch(() => undefined);
    pushToast("success", message);
  };
  const saveEmail = async (next: string) => {
    if (next && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) {
      throw new Error("Email belum valid.");
    }
    await saveContact(
      { ...contact, email: next },
      next ? `Email tersimpan: ${next}.` : "Email dikosongkan.",
    );
  };
  const saveWhatsapp = async (next: string) => {
    const whatsapp = normalizeWhatsapp(next);
    if (next && (whatsapp.length < 9 || whatsapp.length > 15)) {
      throw new Error("Nomor WhatsApp belum valid.");
    }
    await saveContact(
      {
        ...contact,
        whatsapp,
        phone_display: whatsapp === contact.whatsapp
          ? contact.phone_display
          : (whatsapp ? `+${whatsapp}` : ""),
      },
      whatsapp ? `WhatsApp tersimpan: ${whatsapp}.` : "WhatsApp dikosongkan.",
    );
  };
  const saveSocial = (key: keyof CompanyContact["socials"], label: string) => async (next: string) => {
    await saveContact(
      { ...contact, socials: { ...contact.socials, [key]: next } },
      next ? `${label} tersimpan: ${next}.` : `${label} dikosongkan.`,
    );
  };
  const saveAddress = (
    kind: "legal" | "operational",
    key: keyof CompanyAddress,
    label: string,
  ) => async (next: string) => {
    if (key === "maps_query" && /^https?:\/\//i.test(next)) {
      try { new URL(next); } catch { throw new Error("Tautan Maps belum valid."); }
    }
    const address = { ...contact.addresses[kind], [key]: next };
    await saveContact(
      { ...contact, addresses: { ...contact.addresses, [kind]: address } },
      next ? `${label} tersimpan.` : `${label} dikosongkan.`,
    );
  };
  const addressFields = (kind: "legal" | "operational", title: string) => {
    const address = contact.addresses[kind];
    const fields: { key: keyof CompanyAddress; label: string; placeholder: string; maxLength: number }[] = [
      { key: "street", label: "Jalan", placeholder: "Jalan dan nomor", maxLength: 240 },
      { key: "city", label: "Kota / kode pos", placeholder: "Kota, provinsi, kode pos", maxLength: 160 },
      {
        key: "maps_query",
        label: "Kata kunci / tautan Maps",
        placeholder: "Kosong = pakai alamat di atas",
        maxLength: 500,
      },
    ];
    return (
      <section className="company-address-panel" aria-label={title}>
        <h3>{title}</h3>
        <dl className="kv">
          {fields.map((field) => (
            <Fragment key={field.key}>
              <dt>{field.label}</dt>
              <dd>
                <InlineEditText
                  value={address[field.key]}
                  placeholder={field.placeholder}
                  ariaLabel={`${field.label.toLowerCase()} ${title.toLowerCase()}`}
                  maxLength={field.maxLength}
                  collapseSpaces={field.key !== "maps_query"}
                  onSave={saveAddress(kind, field.key, `${field.label} ${title.toLowerCase()}`)}
                />
              </dd>
            </Fragment>
          ))}
        </dl>
      </section>
    );
  };
  return (
    <section className="card company-contact-card">
      <div className="card-head">
        <div>
          <h2>Kontak &amp; markas Company</h2>
          <div className="card-sub">Email, WhatsApp, media sosial, alamat, dan sumber peta website perusahaan.</div>
        </div>
      </div>
      <dl className="kv company-contact-kv">
        <dt>Email</dt>
        <dd>
          <InlineEditText
            value={contact.email}
            placeholder="cth. owner@kasirsolo.com"
            ariaLabel="email company"
            maxLength={160}
            onSave={saveEmail}
          />
        </dd>
        <dt>WhatsApp</dt>
        <dd>
          <InlineEditText
            value={contact.whatsapp}
            placeholder="cth. 62812…"
            ariaLabel="whatsapp company"
            maxLength={20}
            inputMode="numeric"
            onSave={saveWhatsapp}
          />
        </dd>
        {([
          ["instagram", "Instagram", "cth. @ptmesinkasirsolo"],
          ["threads", "Threads", "cth. @ptmesinkasirsolo"],
          ["tiktok", "TikTok", "cth. @ptmesinkasirsolo"],
          ["x", "X", "cth. @mesinkasirsolo"],
          ["facebook", "Facebook", "cth. facebook.com/mesinkasirsolo"],
          ["youtube", "YouTube", "cth. youtube.com/@PTMesinKasirSolo"],
          ["linkedin", "LinkedIn", "cth. linkedin.com/company/mesin-kasir-solo"],
        ] as const).map(([key, label, placeholder]) => (
          <Fragment key={key}>
            <dt>{label}</dt>
            <dd>
              <InlineEditText
                value={contact.socials[key]}
                placeholder={placeholder}
                ariaLabel={`${label.toLowerCase()} company`}
                maxLength={200}
                onSave={saveSocial(key, label)}
              />
            </dd>
          </Fragment>
        ))}
      </dl>
      <div className="company-address-grid">
        {addressFields("legal", "Markas Legal")}
        {addressFields("operational", "Markas Operasional")}
      </div>
    </section>
  );
}


/* Kartu Visi & Misi Company: satu sumber site_content.visiMisi,
   bentuk persis yang dibaca halaman /visi-misi Company. Field kosong
   berarti Company memakai teks cadangannya per field. */
type VisiMisiItem = { title: string; desc: string; icon?: string; [key: string]: unknown };
const VISI_MISI_ICONS = [
  { value: "shield", label: "Perisai" },
  { value: "trend", label: "Tren naik" },
  { value: "monitor", label: "Monitor" },
  { value: "users", label: "Pengguna" },
  { value: "zap", label: "Petir" },
  { value: "globe", label: "Globe" },
];
function VisiMisiCard({ raw }: { raw: Row }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const text = (key: string) => s(raw[key]);
  const items = (key: "misi" | "dna"): VisiMisiItem[] =>
    arr(raw[key]).map((item) => {
      const row = (item && typeof item === "object" ? item : {}) as Row;
      return key === "dna"
        ? { ...row, icon: s(row.icon) || "shield", title: s(row.title), desc: s(row.desc) }
        : { ...row, title: s(row.title), desc: s(row.desc) };
    });
  const save = async (patch: Row, message: string) => {
    await api.saveSiteContentValue("visiMisi", { ...raw, ...patch });
    await refreshControlData(queryClient)
      .catch(() => undefined);
    pushToast("success", message);
  };
  const saveText = (key: string, label: string) => async (next: string) => {
    await save({ [key]: next }, next ? `${label} tersimpan.` : `${label} dikosongkan, teks bawaan Company dipakai.`);
  };
  const saveItems = async (key: "misi" | "dna", next: VisiMisiItem[], message: string) => {
    setBusy(true);
    try { await save({ [key]: next }, message); }
    catch (error) {
      pushToast("error", error instanceof Error ? error.message : "Belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  const textField = (
    key: string, label: string, placeholder: string,
    opts: { multiline?: boolean; maxLength?: number } = {},
  ) => (
    <Fragment key={key}>
      <dt>{label}</dt>
      <dd>
        <InlineEditText
          value={text(key)}
          placeholder={placeholder}
          ariaLabel={label.toLowerCase()}
          maxLength={opts.maxLength ?? 600}
          multiline={opts.multiline}
          collapseSpaces={!opts.multiline}
          onSave={saveText(key, label)}
        />
      </dd>
    </Fragment>
  );
  const itemList = (key: "misi" | "dna", title: string, addLabel: string) => {
    const list = items(key);
    return (
      <section className="visi-misi-list" aria-label={title}>
        <div className="visi-misi-list-head">
          <h3>{title} · {list.length}</h3>
          <button
            type="button" className="mini-btn" disabled={busy}
            onClick={() => void saveItems(
              key,
              [...list, key === "dna" ? { icon: "shield", title: "", desc: "" } : { title: "", desc: "" }],
              `${addLabel} ditambah, isi judul dan penjelasannya.`,
            )}
          >
            + Tambah
          </button>
        </div>
        {list.length === 0 && (
          <p className="visi-misi-empty">Kosong, Company memakai daftar bawaannya.</p>
        )}
        {list.map((item, index) => (
          <div className="visi-misi-item" key={`${key}-${index}`}>
            <dl className="kv">
              {key === "dna" && (
                <>
                  <dt>Ikon</dt>
                  <dd>
                    <CustomSelect
                      ariaLabel={`ikon dna ${index + 1}`}
                      value={item.icon || "shield"}
                      options={VISI_MISI_ICONS}
                      disabled={busy}
                      onChange={(icon) => void saveItems(
                        key,
                        list.map((row, i) => (i === index ? { ...row, icon } : row)),
                        `Ikon DNA ${index + 1} tersimpan.`,
                      )}
                    />
                  </dd>
                </>
              )}
              <dt>Judul</dt>
              <dd>
                <InlineEditText
                  value={item.title}
                  placeholder="Judul item"
                  ariaLabel={`judul ${title.toLowerCase()} ${index + 1}`}
                  maxLength={160}
                  onSave={async (next) => {
                    await save({ [key]: list.map((row, i) => (i === index ? { ...row, title: next } : row)) },
                      `Judul ${title.toLowerCase()} ${index + 1} tersimpan.`);
                  }}
                />
              </dd>
              <dt>Penjelasan</dt>
              <dd>
                <InlineEditText
                  value={item.desc}
                  placeholder="Penjelasan item"
                  ariaLabel={`penjelasan ${title.toLowerCase()} ${index + 1}`}
                  maxLength={600}
                  multiline
                  collapseSpaces={false}
                  onSave={async (next) => {
                    await save({ [key]: list.map((row, i) => (i === index ? { ...row, desc: next } : row)) },
                      `Penjelasan ${title.toLowerCase()} ${index + 1} tersimpan.`);
                  }}
                />
              </dd>
            </dl>
            <button
              type="button" className="mini-btn danger" disabled={busy}
              aria-label={`Hapus ${title.toLowerCase()} ${index + 1}`}
              onClick={() => {
                const tag = `Hapus ${title.toLowerCase()} ${index + 1}`;
                if (confirmDelete !== tag) { setConfirmDelete(tag); return; }
                setConfirmDelete("");
                void saveItems(
                key,
                list.filter((_, i) => i !== index),
                `${title} ${index + 1} dihapus.`);
              }}
            >
              {confirmDelete === `Hapus ${title.toLowerCase()} ${index + 1}` ? "Yakin hapus?" : "Hapus"}
            </button>
          </div>
        ))}
      </section>
    );
  };
  return (
    <section className="card visi-misi-card">
      <div className="card-head">
        <div>
          <h2>Visi &amp; misi Company</h2>
          <div className="card-sub">
            Teks halaman Visi Misi website perusahaan. Kosong = teks bawaan Company dipakai.
          </div>
        </div>
      </div>
      <dl className="kv visi-misi-kv">
        {textField("heroBadge", "Lencana pembuka", "cth. Peta Perang Kita", { maxLength: 120 })}
        {textField("heroTitle", "Judul pembuka", "Judul besar halaman", { maxLength: 240 })}
        {textField("heroSub", "Subjudul pembuka", "Kalimat pembuka", { multiline: true })}
        {textField("visiLabel", "Label visi", "cth. VISI GUE (THE DREAM)", { maxLength: 120 })}
        {textField("visiQuote", "Isi visi", "Kutipan visi", { multiline: true })}
        {textField("misiKicker", "Label misi", "cth. Misi Harian (The Grind)", { maxLength: 120 })}
        {textField("misiTitle", "Judul misi", "Judul seksi misi", { maxLength: 240 })}
        {textField("misiSub", "Subjudul misi", "Kalimat pengantar misi", { maxLength: 300 })}
      </dl>
      {itemList("misi", "Misi harian", "Misi")}
      <dl className="kv visi-misi-kv">
        {textField("dnaKicker", "Label DNA", "cth. Premium Arsenal", { maxLength: 120 })}
        {textField("dnaTitle", "Judul DNA", "Judul seksi DNA", { maxLength: 240 })}
        {textField("dnaSub", "Subjudul DNA", "Kalimat pengantar DNA", { maxLength: 300 })}
      </dl>
      {itemList("dna", "DNA tim", "DNA")}
      <dl className="kv visi-misi-kv">
        {textField("quoteBig", "Kutipan besar penutup", "Kutipan besar", { multiline: true })}
        {textField("quoteCard", "Kartu kutipan penutup", "Isi kartu kutipan", { multiline: true })}
      </dl>
    </section>
  );
}

/* Kartu Rekrutmen Company: satu sumber site_content.rekrutmen,
   bentuk persis yang dibaca halaman /rekrutmen Company. Field kosong
   berarti Company memakai teks cadangannya per field. */
const REKRUTMEN_ICONS = [
  { value: "flame", label: "Api" },
  { value: "target", label: "Target" },
  { value: "heart", label: "Hati" },
];
function RekrutmenCard({ raw }: { raw: Row }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const text = (key: string) => s(raw[key]);
  const dna = arr(raw.dna).map((item) => {
    const row = (item && typeof item === "object" ? item : {}) as Row;
    return { ...row, icon: s(row.icon) || "flame", title: s(row.title), desc: s(row.desc) };
  });
  const larangan = arr(raw.larangan).map((item) => s(item));
  const save = async (patch: Row, message: string) => {
    await api.saveSiteContentValue("rekrutmen", { ...raw, ...patch });
    await refreshControlData(queryClient)
      .catch(() => undefined);
    pushToast("success", message);
  };
  const saveText = (key: string, label: string) => async (next: string) => {
    await save({ [key]: next }, next ? `${label} tersimpan.` : `${label} dikosongkan, teks bawaan Company dipakai.`);
  };
  const saveList = async (patch: Row, message: string) => {
    setBusy(true);
    try { await save(patch, message); }
    catch (error) {
      pushToast("error", error instanceof Error ? error.message : "Belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  const textField = (
    key: string, label: string, placeholder: string,
    opts: { multiline?: boolean; maxLength?: number } = {},
  ) => (
    <Fragment key={key}>
      <dt>{label}</dt>
      <dd>
        <InlineEditText
          value={text(key)}
          placeholder={placeholder}
          ariaLabel={label.toLowerCase()}
          maxLength={opts.maxLength ?? 600}
          multiline={opts.multiline}
          collapseSpaces={!opts.multiline}
          onSave={saveText(key, label)}
        />
      </dd>
    </Fragment>
  );
  return (
    <section className="card visi-misi-card">
      <div className="card-head">
        <div>
          <h2>Rekrutmen Company</h2>
          <div className="card-sub">
            Teks halaman Rekrutmen website perusahaan. Kosong = teks bawaan Company dipakai.
          </div>
        </div>
      </div>
      <dl className="kv visi-misi-kv">
        {textField("heroBadge", "Lencana pembuka", "cth. Join The Resistance", { maxLength: 120 })}
        {textField("heroTitle", "Judul pembuka", "Judul besar halaman", { maxLength: 240 })}
        {textField("heroSub", "Subjudul pembuka", "Kalimat pembuka", { multiline: true })}
        {textField("heroPrimary", "Tombol utama", "cth. Lihat DNA Tim", { maxLength: 80 })}
        {textField("heroSecondary", "Tombol kedua", "cth. Kirim CV Spontan", { maxLength: 80 })}
        {textField("panelLabel", "Label panel", "cth. DNA yang dicari", { maxLength: 120 })}
        {textField("panelTitle", "Judul panel", "Judul panel pembuka", { maxLength: 200 })}
        {textField("dnaKicker", "Label DNA", "cth. DNA Tim", { maxLength: 120 })}
        {textField("dnaTitle", "Judul DNA", "Judul seksi DNA", { maxLength: 240 })}
        {textField("dnaSub", "Subjudul DNA", "Kalimat pengantar DNA", { multiline: true })}
      </dl>
      <section className="visi-misi-list" aria-label="DNA yang dicari">
        <div className="visi-misi-list-head">
          <h3>DNA yang dicari · {dna.length}</h3>
          <button
            type="button" className="mini-btn" disabled={busy}
            onClick={() => void saveList(
              { dna: [...dna, { icon: "flame", title: "", desc: "" }] },
              "DNA ditambah, isi judul dan penjelasannya.",
            )}
          >
            + Tambah
          </button>
        </div>
        {dna.length === 0 && (
          <p className="visi-misi-empty">Kosong, Company memakai daftar bawaannya.</p>
        )}
        {dna.map((item, index) => (
          <div className="visi-misi-item" key={`rekrutmen-dna-${index}`}>
            <dl className="kv">
              <dt>Ikon</dt>
              <dd>
                <CustomSelect
                  ariaLabel={`ikon dna rekrutmen ${index + 1}`}
                  value={item.icon || "flame"}
                  options={REKRUTMEN_ICONS}
                  disabled={busy}
                  onChange={(icon) => void saveList(
                    { dna: dna.map((row, i) => (i === index ? { ...row, icon } : row)) },
                    `Ikon DNA ${index + 1} tersimpan.`,
                  )}
                />
              </dd>
              <dt>Judul</dt>
              <dd>
                <InlineEditText
                  value={item.title}
                  placeholder="Judul DNA"
                  ariaLabel={`judul dna rekrutmen ${index + 1}`}
                  maxLength={160}
                  onSave={async (next) => {
                    await save({ dna: dna.map((row, i) => (i === index ? { ...row, title: next } : row)) },
                      `Judul DNA ${index + 1} tersimpan.`);
                  }}
                />
              </dd>
              <dt>Penjelasan</dt>
              <dd>
                <InlineEditText
                  value={item.desc}
                  placeholder="Penjelasan DNA"
                  ariaLabel={`penjelasan dna rekrutmen ${index + 1}`}
                  maxLength={600}
                  multiline
                  collapseSpaces={false}
                  onSave={async (next) => {
                    await save({ dna: dna.map((row, i) => (i === index ? { ...row, desc: next } : row)) },
                      `Penjelasan DNA ${index + 1} tersimpan.`);
                  }}
                />
              </dd>
            </dl>
            <button
              type="button" className="mini-btn danger" disabled={busy}
              aria-label={`Hapus dna rekrutmen ${index + 1}`}
              onClick={() => {
                const tag = `Hapus dna rekrutmen ${index + 1}`;
                if (confirmDelete !== tag) { setConfirmDelete(tag); return; }
                setConfirmDelete("");
                void saveList(
                { dna: dna.filter((_, i) => i !== index) },
                `DNA ${index + 1} dihapus.`);
              }}
            >
              {confirmDelete === `Hapus dna rekrutmen ${index + 1}` ? "Yakin hapus?" : "Hapus"}
            </button>
          </div>
        ))}
      </section>
      <dl className="kv visi-misi-kv">
        {textField("warnKicker", "Label saringan", "cth. Saringan masuk", { maxLength: 120 })}
        {textField("warnTitle", "Judul saringan", "Judul larangan masuk", { maxLength: 200 })}
      </dl>
      <section className="visi-misi-list" aria-label="Larangan masuk">
        <div className="visi-misi-list-head">
          <h3>Larangan masuk · {larangan.length}</h3>
          <button
            type="button" className="mini-btn" disabled={busy}
            onClick={() => void saveList(
              { larangan: [...larangan, ""] },
              "Larangan ditambah, isi teksnya.",
            )}
          >
            + Tambah
          </button>
        </div>
        {larangan.length === 0 && (
          <p className="visi-misi-empty">Kosong, Company memakai daftar bawaannya.</p>
        )}
        {larangan.map((item, index) => (
          <div className="visi-misi-item" key={`rekrutmen-larangan-${index}`}>
            <dl className="kv">
              <dt>Larangan {index + 1}</dt>
              <dd>
                <InlineEditText
                  value={item}
                  placeholder="Teks larangan"
                  ariaLabel={`larangan masuk ${index + 1}`}
                  maxLength={160}
                  onSave={async (next) => {
                    await save({ larangan: larangan.map((row, i) => (i === index ? next : row)) },
                      `Larangan ${index + 1} tersimpan.`);
                  }}
                />
              </dd>
            </dl>
            <button
              type="button" className="mini-btn danger" disabled={busy}
              aria-label={`Hapus larangan masuk ${index + 1}`}
              onClick={() => {
                const tag = `Hapus larangan masuk ${index + 1}`;
                if (confirmDelete !== tag) { setConfirmDelete(tag); return; }
                setConfirmDelete("");
                void saveList(
                { larangan: larangan.filter((_, i) => i !== index) },
                `Larangan ${index + 1} dihapus.`);
              }}
            >
              {confirmDelete === `Hapus larangan masuk ${index + 1}` ? "Yakin hapus?" : "Hapus"}
            </button>
          </div>
        ))}
      </section>
      <dl className="kv visi-misi-kv">
        {textField("posisiKicker", "Label jalur masuk", "cth. Jalur masuk", { maxLength: 120 })}
        {textField("posisiTitle", "Judul jalur masuk", "Judul seksi posisi", { maxLength: 240 })}
        {textField("posisiSub", "Subjudul jalur masuk", "Kalimat pengantar posisi", { maxLength: 300 })}
        {textField("emptyTitle", "Judul belum ada lowongan", "Judul keadaan kosong", { maxLength: 200 })}
        {textField("emptyDesc", "Isi belum ada lowongan", "Penjelasan keadaan kosong", { multiline: true })}
        {textField("emptyButton", "Tombol CV WhatsApp", "cth. Kirim CV via WhatsApp", { maxLength: 80 })}
        {textField("emailButton", "Tombol CV email", "cth. Kirim CV via Email", { maxLength: 80 })}
        {textField("waMessage", "Pesan WhatsApp CV", "Pesan pembuka kirim CV", { multiline: true })}
        {textField("emailSubject", "Subjek email CV", "Subjek email kirim CV", { maxLength: 200 })}
      </dl>
    </section>
  );
}


/* Kartu Layanan Webapp Company: satu sumber
   site_content.layananWebapp.companyProfile, bentuk persis yang
   dibaca halaman /layanan/webapp/company-profile Company. Field
   saudara sub-layanan lain dan field tak dikenal dipertahankan.
   Field kosong berarti Company memakai teks cadangannya per field. */
type LayananWebappItem = { title: string; desc: string; [key: string]: unknown };
function LayananWebappCard({ raw }: { raw: Row }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const profile = (
    raw.companyProfile && typeof raw.companyProfile === "object" && !Array.isArray(raw.companyProfile)
      ? raw.companyProfile
      : {}
  ) as Row;
  const text = (key: string) => s(profile[key]);
  const panelItems = arr(profile.panelItems).map((item) => s(item));
  const items = (key: "dapat" | "cara" | "kenapa"): LayananWebappItem[] =>
    arr(profile[key]).map((item) => {
      const row = (item && typeof item === "object" ? item : {}) as Row;
      return { ...row, title: s(row.title), desc: s(row.desc) };
    });
  const save = async (patch: Row, message: string) => {
    await api.saveSiteContentValue("layananWebapp", {
      ...raw,
      companyProfile: { ...profile, ...patch },
    });
    await refreshControlData(queryClient)
      .catch(() => undefined);
    pushToast("success", message);
  };
  const saveText = (key: string, label: string) => async (next: string) => {
    await save({ [key]: next }, next ? `${label} tersimpan.` : `${label} dikosongkan, teks bawaan Company dipakai.`);
  };
  const saveList = async (patch: Row, message: string) => {
    setBusy(true);
    try { await save(patch, message); }
    catch (error) {
      pushToast("error", error instanceof Error ? error.message : "Belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  const textField = (
    key: string, label: string, placeholder: string,
    opts: { multiline?: boolean; maxLength?: number } = {},
  ) => (
    <Fragment key={key}>
      <dt>{label}</dt>
      <dd>
        <InlineEditText
          value={text(key)}
          placeholder={placeholder}
          ariaLabel={label.toLowerCase()}
          maxLength={opts.maxLength ?? 600}
          multiline={opts.multiline}
          collapseSpaces={!opts.multiline}
          onSave={saveText(key, label)}
        />
      </dd>
    </Fragment>
  );
  const panelList = (
    <section className="visi-misi-list" aria-label="Isi panel pembuka">
      <div className="visi-misi-list-head">
        <h3>Isi panel pembuka · {panelItems.length}</h3>
        <button
          type="button" className="mini-btn" disabled={busy}
          onClick={() => void saveList(
            { panelItems: [...panelItems, ""] },
            "Isi panel ditambah, isi teksnya.",
          )}
        >
          + Tambah
        </button>
      </div>
      {panelItems.length === 0 && (
        <p className="visi-misi-empty">Kosong, Company memakai daftar bawaannya.</p>
      )}
      {panelItems.map((item, index) => (
        <div className="visi-misi-item" key={`layanan-webapp-panel-${index}`}>
          <dl className="kv">
            <dt>Poin {index + 1}</dt>
            <dd>
              <InlineEditText
                value={item}
                placeholder="Teks poin panel"
                ariaLabel={`poin panel layanan webapp ${index + 1}`}
                maxLength={240}
                onSave={async (next) => {
                  await save(
                    { panelItems: panelItems.map((row, i) => (i === index ? next : row)) },
                    `Poin panel ${index + 1} tersimpan.`,
                  );
                }}
              />
            </dd>
          </dl>
          <button
            type="button" className="mini-btn danger" disabled={busy}
            aria-label={`Hapus poin panel layanan webapp ${index + 1}`}
            onClick={() => {
              const tag = `Hapus poin panel layanan webapp ${index + 1}`;
              if (confirmDelete !== tag) { setConfirmDelete(tag); return; }
              setConfirmDelete("");
              void saveList(
              { panelItems: panelItems.filter((_, i) => i !== index) },
              `Poin panel ${index + 1} dihapus.`);
            }}
          >
            {confirmDelete === `Hapus poin panel layanan webapp ${index + 1}` ? "Yakin hapus?" : "Hapus"}
          </button>
        </div>
      ))}
    </section>
  );
  const itemList = (key: "dapat" | "cara" | "kenapa", title: string, addLabel: string) => {
    const list = items(key);
    return (
      <section className="visi-misi-list" aria-label={title}>
        <div className="visi-misi-list-head">
          <h3>{title} · {list.length}</h3>
          <button
            type="button" className="mini-btn" disabled={busy}
            onClick={() => void saveList(
              { [key]: [...list, { title: "", desc: "" }] },
              `${addLabel} ditambah, isi judul dan penjelasannya.`,
            )}
          >
            + Tambah
          </button>
        </div>
        {list.length === 0 && (
          <p className="visi-misi-empty">Kosong, Company memakai daftar bawaannya.</p>
        )}
        {list.map((item, index) => (
          <div className="visi-misi-item" key={`layanan-webapp-${key}-${index}`}>
            <dl className="kv">
              <dt>Judul</dt>
              <dd>
                <InlineEditText
                  value={item.title}
                  placeholder={`Judul ${title.toLowerCase()}`}
                  ariaLabel={`judul ${title.toLowerCase()} layanan webapp ${index + 1}`}
                  maxLength={160}
                  onSave={async (next) => {
                    await save(
                      { [key]: list.map((row, i) => (i === index ? { ...row, title: next } : row)) },
                      `Judul ${title.toLowerCase()} ${index + 1} tersimpan.`,
                    );
                  }}
                />
              </dd>
              <dt>Penjelasan</dt>
              <dd>
                <InlineEditText
                  value={item.desc}
                  placeholder={`Penjelasan ${title.toLowerCase()}`}
                  ariaLabel={`penjelasan ${title.toLowerCase()} layanan webapp ${index + 1}`}
                  maxLength={600}
                  multiline
                  collapseSpaces={false}
                  onSave={async (next) => {
                    await save(
                      { [key]: list.map((row, i) => (i === index ? { ...row, desc: next } : row)) },
                      `Penjelasan ${title.toLowerCase()} ${index + 1} tersimpan.`,
                    );
                  }}
                />
              </dd>
            </dl>
            <button
              type="button" className="mini-btn danger" disabled={busy}
              aria-label={`Hapus ${title.toLowerCase()} layanan webapp ${index + 1}`}
              onClick={() => {
                const tag = `Hapus ${title.toLowerCase()} layanan webapp ${index + 1}`;
                if (confirmDelete !== tag) { setConfirmDelete(tag); return; }
                setConfirmDelete("");
                void saveList(
                { [key]: list.filter((_, i) => i !== index) },
                `${title} ${index + 1} dihapus.`);
              }}
            >
              {confirmDelete === `Hapus ${title.toLowerCase()} layanan webapp ${index + 1}` ? "Yakin hapus?" : "Hapus"}
            </button>
          </div>
        ))}
      </section>
    );
  };
  return (
    <section className="card visi-misi-card">
      <div className="card-head">
        <div>
          <h2>Layanan Webapp Company</h2>
          <div className="card-sub">
            Teks halaman contoh Company Profile website perusahaan. Kosong = teks bawaan Company dipakai.
          </div>
        </div>
      </div>
      <dl className="kv visi-misi-kv">
        {textField("heroBadge", "Lencana pembuka", "cth. Layanan Webapp", { maxLength: 120 })}
        {textField("heroTitle", "Judul pembuka", "Judul besar halaman", { maxLength: 240 })}
        {textField("heroSub", "Subjudul pembuka", "Kalimat pembuka", { multiline: true })}
        {textField("heroPrimary", "Tombol utama", "cth. Konsultasi WhatsApp", { maxLength: 80 })}
        {textField("heroSecondary", "Tombol kedua", "cth. Lihat Bukti", { maxLength: 80 })}
        {textField("panelLabel", "Label panel", "cth. Yang langsung beres", { maxLength: 120 })}
        {textField("panelTitle", "Judul panel", "Judul panel pembuka", { maxLength: 200 })}
      </dl>
      {panelList}
      <dl className="kv visi-misi-kv">
        {textField("dapatKicker", "Label yang didapat", "cth. Yang Didapat", { maxLength: 120 })}
        {textField("dapatTitle", "Judul yang didapat", "Judul seksi yang didapat", { maxLength: 240 })}
        {textField("dapatSub", "Subjudul yang didapat", "Kalimat pengantar yang didapat", { multiline: true })}
      </dl>
      {itemList("dapat", "Yang didapat", "Item yang didapat")}
      <dl className="kv visi-misi-kv">
        {textField("buktiKicker", "Label bukti", "cth. Bukti", { maxLength: 120 })}
        {textField("buktiTitle", "Judul bukti", "Judul seksi bukti", { maxLength: 240 })}
        {textField("buktiSub", "Subjudul bukti", "Kalimat pengantar bukti", { multiline: true })}
        {textField("caraKicker", "Label cara kerja", "cth. Cara Kerja", { maxLength: 120 })}
        {textField("caraTitle", "Judul cara kerja", "Judul seksi cara kerja", { maxLength: 240 })}
        {textField("caraSub", "Subjudul cara kerja", "Kalimat pengantar cara kerja", { multiline: true })}
      </dl>
      {itemList("cara", "Cara kerja", "Langkah cara kerja")}
      <dl className="kv visi-misi-kv">
        {textField("kenapaKicker", "Label kenapa di sini", "cth. Kenapa di Sini", { maxLength: 120 })}
        {textField("kenapaTitle", "Judul kenapa di sini", "Judul seksi kenapa di sini", { maxLength: 240 })}
      </dl>
      {itemList("kenapa", "Kenapa di sini", "Alasan kenapa di sini")}
      <dl className="kv visi-misi-kv">
        {textField("ctaTitle", "Judul penutup", "Judul ajakan penutup", { maxLength: 240 })}
        {textField("ctaSub", "Subjudul penutup", "Kalimat ajakan penutup", { multiline: true })}
        {textField("ctaButton", "Tombol penutup", "cth. Chat Founder", { maxLength: 80 })}
        {textField("waMessage", "Pesan WhatsApp", "Pesan pembuka konsultasi", { multiline: true })}
      </dl>
    </section>
  );
}

/* Kartu Layanan Jasa Digital Company: satu sumber
   site_content.layananJasaDigital.optimasiSeoWebsite, bentuk persis
   yang dibaca halaman /layanan/jasa-digital/optimasi-seo-website
   Company, termasuk panel Google Bisnis dijual terpisah. Field
   saudara sub-layanan lain dan field tak dikenal dipertahankan.
   Field kosong berarti Company memakai teks cadangannya per field. */
function LayananJasaDigitalCard({ raw }: { raw: Row }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const seo = (
    raw.optimasiSeoWebsite && typeof raw.optimasiSeoWebsite === "object" && !Array.isArray(raw.optimasiSeoWebsite)
      ? raw.optimasiSeoWebsite
      : {}
  ) as Row;
  const text = (key: string) => s(seo[key]);
  const strings = (key: string) => arr(seo[key]).map((item) => s(item));
  const items = (key: "dapat" | "cara" | "kenapa"): LayananWebappItem[] =>
    arr(seo[key]).map((item) => {
      const row = (item && typeof item === "object" ? item : {}) as Row;
      return { ...row, title: s(row.title), desc: s(row.desc) };
    });
  const save = async (patch: Row, message: string) => {
    await api.saveSiteContentValue("layananJasaDigital", {
      ...raw,
      optimasiSeoWebsite: { ...seo, ...patch },
    });
    await refreshControlData(queryClient)
      .catch(() => undefined);
    pushToast("success", message);
  };
  const saveText = (key: string, label: string) => async (next: string) => {
    await save({ [key]: next }, next ? `${label} tersimpan.` : `${label} dikosongkan, teks bawaan Company dipakai.`);
  };
  const saveList = async (patch: Row, message: string) => {
    setBusy(true);
    try { await save(patch, message); }
    catch (error) {
      pushToast("error", error instanceof Error ? error.message : "Belum bisa disimpan.");
    } finally { setBusy(false); }
  };
  const textField = (
    key: string, label: string, placeholder: string,
    opts: { multiline?: boolean; maxLength?: number } = {},
  ) => (
    <Fragment key={key}>
      <dt>{label}</dt>
      <dd>
        <InlineEditText
          value={text(key)}
          placeholder={placeholder}
          ariaLabel={label.toLowerCase()}
          maxLength={opts.maxLength ?? 600}
          multiline={opts.multiline}
          collapseSpaces={!opts.multiline}
          onSave={saveText(key, label)}
        />
      </dd>
    </Fragment>
  );
  const stringList = (key: string, title: string, addLabel: string) => {
    const list = strings(key);
    return (
      <section className="visi-misi-list" aria-label={title}>
        <div className="visi-misi-list-head">
          <h3>{title} · {list.length}</h3>
          <button
            type="button" className="mini-btn" disabled={busy}
            onClick={() => void saveList(
              { [key]: [...list, ""] },
              `${addLabel} ditambah, isi teksnya.`,
            )}
          >
            + Tambah
          </button>
        </div>
        {list.length === 0 && (
          <p className="visi-misi-empty">Kosong, Company memakai daftar bawaannya.</p>
        )}
        {list.map((item, index) => (
          <div className="visi-misi-item" key={`layanan-jasa-digital-${key}-${index}`}>
            <dl className="kv">
              <dt>Poin {index + 1}</dt>
              <dd>
                <InlineEditText
                  value={item}
                  placeholder={`Teks ${title.toLowerCase()}`}
                  ariaLabel={`${title.toLowerCase()} layanan jasa digital ${index + 1}`}
                  maxLength={240}
                  onSave={async (next) => {
                    await save(
                      { [key]: list.map((row, i) => (i === index ? next : row)) },
                      `${title} ${index + 1} tersimpan.`,
                    );
                  }}
                />
              </dd>
            </dl>
            <button
              type="button" className="mini-btn danger" disabled={busy}
              aria-label={`Hapus ${title.toLowerCase()} layanan jasa digital ${index + 1}`}
              onClick={() => {
                const tag = `Hapus ${title.toLowerCase()} layanan jasa digital ${index + 1}`;
                if (confirmDelete !== tag) { setConfirmDelete(tag); return; }
                setConfirmDelete("");
                void saveList(
                { [key]: list.filter((_, i) => i !== index) },
                `${title} ${index + 1} dihapus.`);
              }}
            >
              {confirmDelete === `Hapus ${title.toLowerCase()} layanan jasa digital ${index + 1}` ? "Yakin hapus?" : "Hapus"}
            </button>
          </div>
        ))}
      </section>
    );
  };
  const itemList = (key: "dapat" | "cara" | "kenapa", title: string, addLabel: string) => {
    const list = items(key);
    return (
      <section className="visi-misi-list" aria-label={title}>
        <div className="visi-misi-list-head">
          <h3>{title} · {list.length}</h3>
          <button
            type="button" className="mini-btn" disabled={busy}
            onClick={() => void saveList(
              { [key]: [...list, { title: "", desc: "" }] },
              `${addLabel} ditambah, isi judul dan penjelasannya.`,
            )}
          >
            + Tambah
          </button>
        </div>
        {list.length === 0 && (
          <p className="visi-misi-empty">Kosong, Company memakai daftar bawaannya.</p>
        )}
        {list.map((item, index) => (
          <div className="visi-misi-item" key={`layanan-jasa-digital-${key}-${index}`}>
            <dl className="kv">
              <dt>Judul</dt>
              <dd>
                <InlineEditText
                  value={item.title}
                  placeholder={`Judul ${title.toLowerCase()}`}
                  ariaLabel={`judul ${title.toLowerCase()} layanan jasa digital ${index + 1}`}
                  maxLength={160}
                  onSave={async (next) => {
                    await save(
                      { [key]: list.map((row, i) => (i === index ? { ...row, title: next } : row)) },
                      `Judul ${title.toLowerCase()} ${index + 1} tersimpan.`,
                    );
                  }}
                />
              </dd>
              <dt>Penjelasan</dt>
              <dd>
                <InlineEditText
                  value={item.desc}
                  placeholder={`Penjelasan ${title.toLowerCase()}`}
                  ariaLabel={`penjelasan ${title.toLowerCase()} layanan jasa digital ${index + 1}`}
                  maxLength={600}
                  multiline
                  collapseSpaces={false}
                  onSave={async (next) => {
                    await save(
                      { [key]: list.map((row, i) => (i === index ? { ...row, desc: next } : row)) },
                      `Penjelasan ${title.toLowerCase()} ${index + 1} tersimpan.`,
                    );
                  }}
                />
              </dd>
            </dl>
            <button
              type="button" className="mini-btn danger" disabled={busy}
              aria-label={`Hapus ${title.toLowerCase()} layanan jasa digital ${index + 1}`}
              onClick={() => {
                const tag = `Hapus ${title.toLowerCase()} layanan jasa digital ${index + 1}`;
                if (confirmDelete !== tag) { setConfirmDelete(tag); return; }
                setConfirmDelete("");
                void saveList(
                { [key]: list.filter((_, i) => i !== index) },
                `${title} ${index + 1} dihapus.`);
              }}
            >
              {confirmDelete === `Hapus ${title.toLowerCase()} layanan jasa digital ${index + 1}` ? "Yakin hapus?" : "Hapus"}
            </button>
          </div>
        ))}
      </section>
    );
  };
  return (
    <section className="card visi-misi-card">
      <div className="card-head">
        <div>
          <h2>Layanan Jasa Digital Company</h2>
          <div className="card-sub">
            Teks halaman Optimasi SEO Website, termasuk panel Google Bisnis dijual terpisah. Kosong = teks bawaan Company dipakai.
          </div>
        </div>
      </div>
      <dl className="kv visi-misi-kv">
        {textField("heroBadge", "Lencana pembuka", "cth. Jasa Digital", { maxLength: 120 })}
        {textField("heroTitle", "Judul pembuka", "Judul besar halaman", { maxLength: 240 })}
        {textField("heroSub", "Subjudul pembuka", "Kalimat pembuka", { multiline: true })}
        {textField("heroPrimary", "Tombol utama", "cth. Konsultasi WhatsApp", { maxLength: 80 })}
        {textField("heroSecondary", "Tombol kedua", "cth. Lihat Bukti", { maxLength: 80 })}
        {textField("slotChip", "Chip slot", "cth. Slot audit terbatas", { maxLength: 200 })}
        {textField("panelLabel", "Label panel", "cth. Yang langsung beres", { maxLength: 120 })}
        {textField("panelTitle", "Judul panel", "Judul panel pembuka", { maxLength: 200 })}
      </dl>
      {stringList("heroProof", "Bukti pembuka", "Bukti pembuka")}
      {stringList("panelItems", "Isi panel pembuka", "Isi panel")}
      <dl className="kv visi-misi-kv">
        {textField("bandingKicker", "Label perbandingan", "cth. Jangan Kalah Start", { maxLength: 120 })}
        {textField("bandingTitle", "Judul perbandingan", "Judul seksi perbandingan", { maxLength: 240 })}
        {textField("bandingSub", "Subjudul perbandingan", "Kalimat pengantar perbandingan", { multiline: true })}
        {textField("tanpaTitle", "Judul tanpa optimasi", "Judul kolom tanpa optimasi", { maxLength: 200 })}
      </dl>
      {stringList("tanpaItems", "Tanpa optimasi SEO", "Poin tanpa optimasi")}
      <dl className="kv visi-misi-kv">
        {textField("denganTitle", "Judul dengan optimasi", "Judul kolom dengan optimasi", { maxLength: 200 })}
      </dl>
      {stringList("denganItems", "Dengan optimasi SEO", "Poin dengan optimasi")}
      <dl className="kv visi-misi-kv">
        {textField("dapatKicker", "Label yang didapat", "cth. Yang Didapat", { maxLength: 120 })}
        {textField("dapatTitle", "Judul yang didapat", "Judul seksi yang didapat", { maxLength: 240 })}
        {textField("dapatSub", "Subjudul yang didapat", "Kalimat pengantar yang didapat", { multiline: true })}
      </dl>
      {itemList("dapat", "Yang didapat", "Item yang didapat")}
      <dl className="kv visi-misi-kv">
        {textField("terpisahLabel", "Label dijual terpisah", "cth. Dijual Terpisah", { maxLength: 120 })}
        {textField("terpisahTitle", "Judul Google Bisnis terpisah", "cth. Google Bisnis itu layanan sendiri", { maxLength: 200 })}
        {textField("terpisahDesc", "Penjelasan Google Bisnis terpisah", "Kenapa Google Bisnis dijual terpisah", { multiline: true })}
      </dl>
      {stringList("terpisahItems", "Isi Google Bisnis terpisah", "Poin Google Bisnis")}
      <dl className="kv visi-misi-kv">
        {textField("terpisahButton", "Tombol Google Bisnis", "cth. Tanya Google Bisnis", { maxLength: 80 })}
        {textField("terpisahWaMessage", "Pesan WhatsApp Google Bisnis", "Pesan pembuka tanya Google Bisnis", { multiline: true })}
        {textField("buktiKicker", "Label bukti", "cth. Bukti", { maxLength: 120 })}
        {textField("buktiTitle", "Judul bukti", "Judul seksi bukti", { maxLength: 240 })}
        {textField("buktiSub", "Subjudul bukti", "Kalimat pengantar bukti", { multiline: true })}
        {textField("caraKicker", "Label cara kerja", "cth. Cara Kerja", { maxLength: 120 })}
        {textField("caraTitle", "Judul cara kerja", "Judul seksi cara kerja", { maxLength: 240 })}
        {textField("caraSub", "Subjudul cara kerja", "Kalimat pengantar cara kerja", { multiline: true })}
      </dl>
      {itemList("cara", "Cara kerja", "Langkah cara kerja")}
      <dl className="kv visi-misi-kv">
        {textField("kenapaKicker", "Label kenapa di sini", "cth. Kenapa di Sini", { maxLength: 120 })}
        {textField("kenapaTitle", "Judul kenapa di sini", "Judul seksi kenapa di sini", { maxLength: 240 })}
      </dl>
      {itemList("kenapa", "Kenapa di sini", "Alasan kenapa di sini")}
      <dl className="kv visi-misi-kv">
        {textField("ctaTitle", "Judul penutup", "Judul ajakan penutup", { maxLength: 240 })}
        {textField("ctaSub", "Subjudul penutup", "Kalimat ajakan penutup", { multiline: true })}
        {textField("ctaButton", "Tombol penutup", "cth. Chat Founder", { maxLength: 80 })}
        {textField("ctaNote", "Catatan penutup", "Catatan slot di bawah tombol", { multiline: true })}
        {textField("waMessage", "Pesan WhatsApp", "Pesan pembuka konsultasi SEO", { multiline: true })}
      </dl>
    </section>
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
    await refreshControlData(queryClient)
      .catch(() => undefined);
    pushToast("success", message);
  };
  const saveField = (key: string, label: string) => async (next: string) => {
    if (key === "bizName" && !next) throw new Error("Nama usaha wajib diisi.");
    await saveBiz(
      { ...biz, bizLogo, [key]: next },
      next ? `${label} tersimpan: ${next}.` : `${label} dikosongkan.`,
    );
  };
  const fields: { key: string; label: string; placeholder: string; maxLength?: number }[] = [
    { key: "bizName", label: "Nama usaha", placeholder: "Nama usaha" },
    { key: "bizTag", label: "Tagline", placeholder: "Tagline usaha" },
    { key: "bizPhone", label: "Telepon", placeholder: "Nomor telepon usaha" },
    { key: "bizIg", label: "Instagram", placeholder: "cth. @ptmesinkasirsolo" },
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
              void uploadLogoValue(file)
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

function OwnerPhotoCard({ ownerPhoto, biz }: { ownerPhoto: Row; biz: Row }) {
  const queryClient = useQueryClient();
  const savedUrl = s(ownerPhoto.url).trim();
  const legacyUrl = s(biz.ownerPhotoUrl).trim();
  const url = savedUrl || legacyUrl;
  const alt = s(ownerPhoto.alt).trim() || `Foto owner ${COMPANY_NAME}`;
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [url]);
  const refresh = () => refreshControlData(queryClient)
    .catch(() => undefined);
  const remove = async () => {
    setBusy(true);
    try {
      await api.deleteOwnerPhoto();
      // Cadangan lama di biz_info ikut dikosongkan supaya foto benar-benar
      // hilang dari Company, bukan muncul lagi lewat fallback.
      if (legacyUrl) {
        await api.saveSettingValue("biz_info", { ...biz, ownerPhotoUrl: "" });
      }
      await refresh();
      setConfirmDelete(false);
      pushToast("success", "Foto owner dihapus.");
    } catch (error) {
      pushToast("error", error instanceof Error ? error.message : "Foto owner belum bisa dihapus.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card company-owner-photo-card">
      <div className="card-head">
        <div>
          <h2>Foto owner</h2>
          <div className="card-sub">Foto owner/founder untuk halaman Tentang, dicerminkan ke data pendiri. Terpisah dari foto hero beranda — mengganti foto ini tidak mengubah hero, begitu pula sebaliknya.</div>
        </div>
      </div>
      <div className="owner-photo-layout">
        {url && !broken ? (
          <button
            type="button"
            className="owner-photo-thumb"
            aria-haspopup="dialog"
            aria-label="Lihat foto owner ukuran asli"
            onClick={() => setOverlayOpen(true)}
          >
            <img src={url} alt={alt} onError={() => setBroken(true)} />
          </button>
        ) : (
          <span className="owner-photo-thumb empty" aria-hidden="true">
            <Icon name="klien" size={28} />
          </span>
        )}
        <div className="owner-photo-main">
          <dl className="kv">
            <dt>Foto</dt>
            <dd>{url ? (savedUrl ? "Sudah diatur" : "Foto lama dari profil usaha") : "Belum ada"}</dd>
            {s(ownerPhoto.public_id).trim() && (<>
              <dt>Berkas</dt>
              <dd style={{ overflowWrap: "anywhere" }}>{s(ownerPhoto.public_id).trim()}</dd>
            </>)}
          </dl>
          {broken && (
            <span className="inline-edit-error" role="alert">
              Foto tidak bisa dimuat.
            </span>
          )}
          <div className="owner-photo-actions">
            <CustomFileInput
              ariaLabel="Unggah foto owner"
              accept="image/png,image/jpeg,image/webp"
              file={file}
              disabled={busy}
              buttonLabel={busy ? "Mengunggah…" : url ? "Ganti foto" : "Unggah foto"}
              onChange={(nextFile) => {
                setFile(nextFile);
                if (!nextFile) return;
                setBusy(true);
                void api.uploadOwnerPhoto(nextFile, s(biz.bizName) || COMPANY_NAME)
                  .then(async () => {
                    await refresh();
                    pushToast("success", "Foto owner tersimpan.");
                  })
                  .catch((error: unknown) => {
                    pushToast("error", error instanceof Error ? error.message : "Foto owner belum bisa diunggah.");
                  })
                  .finally(() => {
                    setBusy(false);
                    setFile(null);
                  });
              }}
            />
            {url && (confirmDelete ? (
              <span className="payment-confirm">
                Hapus foto owner?
                <button
                  type="button"
                  className="btn danger small"
                  disabled={busy}
                  onClick={() => void remove()}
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
          title={alt}
          src={url}
          onClose={() => setOverlayOpen(false)}
        />
      )}
    </section>
  );
}

function HeroPhotoCard({ heroPhoto, biz }: { heroPhoto: Row; biz: Row }) {
  const queryClient = useQueryClient();
  const url = s(heroPhoto.url).trim();
  const alt = s(heroPhoto.alt).trim() || `Foto hero beranda ${COMPANY_NAME}`;
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [url]);
  const refresh = () => refreshControlData(queryClient)
    .catch(() => undefined);
  const remove = async () => {
    setBusy(true);
    try {
      await api.deleteHeroPhoto();
      await refresh();
      setConfirmDelete(false);
      pushToast("success", "Foto hero beranda dihapus. Foto owner tidak berubah.");
    } catch (error) {
      pushToast("error", error instanceof Error ? error.message : "Foto hero beranda belum bisa dihapus.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card company-hero-photo-card">
      <div className="card-head">
        <div>
          <h2>Foto hero beranda</h2>
          <div className="card-sub">Foto besar di beranda Company, pengaturan terpisah dari foto owner. Tersimpan di pengaturan; beranda menampilkannya sesudah Company membaca pengaturan ini. Mengganti atau menghapus foto ini tidak mengubah foto owner di halaman Tentang.</div>
        </div>
      </div>
      <div className="owner-photo-layout">
        {url && !broken ? (
          <button
            type="button"
            className="owner-photo-thumb hero-photo-thumb"
            aria-haspopup="dialog"
            aria-label="Lihat foto hero beranda ukuran asli"
            onClick={() => setOverlayOpen(true)}
          >
            <img src={url} alt={alt} onError={() => setBroken(true)} />
          </button>
        ) : (
          <span className="owner-photo-thumb hero-photo-thumb empty" aria-hidden="true">
            <Icon name="konten" size={28} />
          </span>
        )}
        <div className="owner-photo-main">
          <dl className="kv">
            <dt>Foto</dt>
            <dd>{url ? "Sudah diatur" : "Belum ada — beranda memakai tampilan bawaan"}</dd>
            {s(heroPhoto.public_id).trim() && (<>
              <dt>Berkas</dt>
              <dd style={{ overflowWrap: "anywhere" }}>{s(heroPhoto.public_id).trim()}</dd>
            </>)}
          </dl>
          {broken && (
            <span className="inline-edit-error" role="alert">
              Foto tidak bisa dimuat.
            </span>
          )}
          <div className="owner-photo-actions">
            <CustomFileInput
              ariaLabel="Unggah foto hero beranda"
              accept="image/png,image/jpeg,image/webp"
              file={file}
              disabled={busy}
              buttonLabel={busy ? "Mengunggah…" : url ? "Ganti foto" : "Unggah foto"}
              onChange={(nextFile) => {
                setFile(nextFile);
                if (!nextFile) return;
                setBusy(true);
                void api.uploadHeroPhoto(nextFile, s(biz.bizName) || COMPANY_NAME)
                  .then(async () => {
                    await refresh();
                    pushToast("success", "Foto hero beranda tersimpan. Foto owner tidak berubah.");
                  })
                  .catch((error: unknown) => {
                    pushToast("error", error instanceof Error ? error.message : "Foto hero beranda belum bisa diunggah.");
                  })
                  .finally(() => {
                    setBusy(false);
                    setFile(null);
                  });
              }}
            />
            {url && (confirmDelete ? (
              <span className="payment-confirm">
                Hapus foto hero beranda?
                <button
                  type="button"
                  className="btn danger small"
                  disabled={busy}
                  onClick={() => void remove()}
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
          title={alt}
          src={url}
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
      await refreshControlData(queryClient)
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
  const refresh = () => refreshControlData(queryClient)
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

/* Kartu Cloudinary di Pengaturan: status env dari server (nama env
   yang belum terisi disebut, nilainya tidak), tes unggah, cek lagi.
   Env kosong = QRIS/logo tetap jalur lama. */
function CloudinaryCard() {
  type Status = Awaited<ReturnType<typeof api.cloudinaryStatus>>;
  const [status, setStatus] = useState<Status | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [testUrl, setTestUrl] = useState("");
  const [testProject, setTestProject] = useState("control");
  const load = async () => {
    setBusy(true);
    try {
      setStatus(await api.cloudinaryStatus());
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Status Cloudinary belum bisa dibaca.");
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => { void load(); }, []);
  return (
    <section className="card company-cloudinary-card">
      <div className="card-head">
        <div>
          <h2>Cloudinary</h2>
          <div className="card-sub">
            Gambar publik (QRIS, logo, foto owner, foto produk/blueprint) diunggah ke Cloudinary;
            bukti pembayaran tetap di penyimpanan privat.
          </div>
        </div>
        <div className="spacer">
          {status && (
            <span className={status.ready ? "chip green" : "chip"}>
              {status.ready ? "Siap" : "Belum diatur"}
            </span>
          )}
        </div>
      </div>
      {loadError ? (
        <p className="card-sub" role="alert">{loadError}</p>
      ) : !status ? (
        <p className="card-sub">Membaca status…</p>
      ) : status.ready ? (
        <dl className="kv">
          <dt>Cloud name</dt><dd>{status.cloudName}</dd>
          <dt>Folder proyek</dt>
          <dd>
            {(status.projectFolders ?? [status.folderBase])
              .map((project) => `${project}/`)
              .join(" · ")}
          </dd>
          <dt>Jalur unggah</dt>
          <dd>
            {status.signedReady ? "Signed (tanda tangan server)" : ""}
            {status.signedReady && status.unsignedReady ? " · " : ""}
            {status.unsignedReady ? "Unsigned preset" : ""}
          </dd>
          {status.missing.length > 0 && (
            <>
              <dt>Env belum terisi</dt>
              <dd>{status.missing.join(", ")}</dd>
            </>
          )}
        </dl>
      ) : (
        <p className="card-sub">
          Belum diatur — isi env server berikut lalu cek lagi:{" "}
          <b>{status.missing.join(", ")}</b>. Selama belum diatur, unggah QRIS
          dan logo tetap memakai jalur lama; foto owner menunggu Cloudinary siap.
        </p>
      )}
      {testUrl && (
        <p className="card-sub">
          Tes unggah berhasil:{" "}
          <a href={testUrl} target="_blank" rel="noreferrer">{testUrl}</a>
        </p>
      )}
      <div className="qris-actions">
        {status?.ready && (
          <CustomSelect
            ariaLabel="Folder proyek tes unggah Cloudinary"
            value={testProject}
            disabled={busy}
            options={(status.projectFolders ?? ["control"]).map((project) => ({
              value: project,
              label: `${project}/tes`,
            }))}
            onChange={setTestProject}
          />
        )}
        {status?.ready && (
          <CustomFileInput
            ariaLabel="Tes unggah gambar ke Cloudinary"
            accept="image/png,image/jpeg,image/webp"
            file={file}
            disabled={busy}
            buttonLabel={busy ? "Mengunggah…" : "Tes unggah"}
            onChange={(nextFile) => {
              setFile(nextFile);
              if (!nextFile) return;
              setBusy(true);
              void api.testCloudinaryUpload(nextFile, testProject)
                .then((out) => {
                  setTestUrl(out.url);
                  pushToast("success", "Tes unggah Cloudinary berhasil.");
                })
                .catch((error: unknown) => {
                  pushToast("error", error instanceof Error ? error.message : "Tes unggah belum berhasil.");
                })
                .finally(() => {
                  setBusy(false);
                  setFile(null);
                });
            }}
          />
        )}
        <button
          type="button"
          className="btn ghost small"
          disabled={busy}
          onClick={() => void load()}
        >
          Cek lagi
        </button>
      </div>
    </section>
  );
}

/* Panel Mesin Artikel AI di Pengaturan → Otak AI Global. Config dan
   status tinggal di settings.mesin_artikel lewat endpoint server;
   generate/run memakai provider+model Otak AI Global di atas. */
function MesinArtikelCard({ providers }: { providers: Row[] }) {
  const queryClient = useQueryClient();
  const [config, setConfig] = useState<Row | null>(null);
  const [articles, setArticles] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmRun, setConfirmRun] = useState(false);
  const [categories, setCategories] = useState("");
  const [topics, setTopics] = useState("");
  const [newKeyword, setNewKeyword] = useState("");

  const applyConfig = (next: Row) => {
    setConfig(next);
    setCategories(arr(next.categories).map(s).join("\n"));
    setTopics(arr(next.topics).map(s).join("\n"));
  };

  useEffect(() => {
    let alive = true;
    void api.mesinArtikel({ action: "status" })
      .then((out) => {
        if (!alive) return;
        if (out.config) applyConfig(out.config as Row);
        if (Array.isArray(out.articles)) setArticles(out.articles as Row[]);
      })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : "Status Mesin Artikel belum bisa dibaca."); });
    return () => { alive = false; };
    // sekali saat panel dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!config) {
    return (
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Mesin Artikel AI</h2>
            <div className="card-sub">{error || "Membaca pengaturan mesin artikel…"}</div>
          </div>
        </div>
      </section>
    );
  }

  const enabled = config.enabled === true;
  const lastRun = (config.lastRun && typeof config.lastRun === "object" ? config.lastRun : null) as Row | null;
  const providerId = s(config.providerId);
  const selectedProvider = providers.find((p) => s(p.id) === providerId)
    ?? providers.find((p) => p.aktif === true) ?? providers[0];
  const models = selectedProvider ? arr(selectedProvider.models).map(s).filter(Boolean) : [];

  const patch = (next: Row) => setConfig({ ...config, ...next });

  const save = async () => {
    setBusy(true); setError("");
    try {
      const out = await api.mesinArtikel({
        action: "save-config",
        config: {
          ...config,
          categories: categories.split("\n").map((v) => v.trim()).filter(Boolean),
          topics: topics.split("\n").map((v) => v.trim()).filter(Boolean),
        },
      });
      if (out.config) applyConfig(out.config as Row);
      pushToast("success", "Pengaturan Mesin Artikel tersimpan.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pengaturan Mesin Artikel belum bisa disimpan.");
    } finally { setBusy(false); }
  };

  const addKeyword = async () => {
    if (!newKeyword.trim()) return;
    setBusy(true); setError("");
    try {
      const out = await api.mesinArtikel({ action: "add-keyword", keyword: newKeyword.trim() });
      if (out.config) applyConfig(out.config as Row);
      setNewKeyword("");
      pushToast("success", "Kata kunci masuk antrean Mesin Artikel.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kata kunci belum bisa ditambahkan.");
    } finally { setBusy(false); }
  };

  const removeKeyword = async (id: string) => {
    setBusy(true); setError("");
    try {
      const out = await api.mesinArtikel({ action: "remove-keyword", id });
      if (out.config) applyConfig(out.config as Row);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kata kunci belum bisa dihapus.");
    } finally { setBusy(false); }
  };

  const refreshStatus = async () => {
    const out = await api.mesinArtikel({ action: "status" });
    if (out.config) applyConfig(out.config as Row);
    if (Array.isArray(out.articles)) setArticles(out.articles as Row[]);
  };

  const auditSeo = async () => {
    setBusy(true); setError("");
    try {
      await api.mesinArtikel({ action: "audit-seo", limit: 5 });
      await refreshStatus();
      pushToast("success", "Audit SEO artikel tayang selesai.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Audit SEO gagal.");
    } finally { setBusy(false); }
  };

  const updateArticleNow = async (slug: string) => {
    setBusy(true); setError("");
    try {
      const out = await api.mesinArtikel({ action: "update-article", slug, source: "control" });
      await refreshStatus();
      await refreshControlData(queryClient).catch(() => undefined);
      pushToast("success",
        `Artikel diperbarui: /artikel/${slug} · SEO ${Number(out.seoBefore) || "-"} → ${out.seoAfter === null ? "-" : Number(out.seoAfter)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update artikel gagal; versi lama tetap tayang.");
      await refreshStatus().catch(() => undefined);
    } finally { setBusy(false); }
  };

  const runNow = async () => {
    setBusy(true); setError(""); setConfirmRun(false);
    try {
      const out = await api.mesinArtikel({ action: "run", force: true, source: "control" });
      if (out.config) applyConfig(out.config as Row);
      await refreshControlData(queryClient).catch(() => undefined);
      const article = (out.article ?? {}) as Row;
      pushToast("success", `Artikel tayang: ${s(article.title) || s(article.slug)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Mesin Artikel gagal jalan; tidak ada artikel yang tayang.");
      void api.mesinArtikel({ action: "status" })
        .then((out) => { if (out.config) applyConfig(out.config as Row); })
        .catch(() => undefined);
    } finally { setBusy(false); }
  };

  return (
    <section className="card mesin-artikel-card">
      <div className="card-head">
        <div>
          <h2>Mesin Artikel AI</h2>
          <div className="card-sub">
            Riset kata kunci → editorial dual bahasa → QA berskor → langsung tayang.
            Otak AI dari Pengaturan; gagal semua provider berarti tidak tayang.
          </div>
        </div>
        <span className={`chip ${enabled ? "green" : "grey"}`}>{enabled ? "Aktif" : "Nonaktif"}</span>
      </div>

      <div className="crud-form dense mesin-grid">
        <section className="mesin-box">
        <h3 className="mesin-section-title">Jadwal jalan</h3>
        <div className="crud-field">
          <span className="crud-label">Status mesin</span>
          <div className="crud-checks" role="group" aria-label="Status Mesin Artikel">
            {[
              { value: true, label: "Aktif — jalan sesuai jadwal" },
              { value: false, label: "Nonaktif" },
            ].map((option) => (
              <button key={String(option.value)} type="button"
                className={`crud-check${enabled === option.value ? " on" : ""}`}
                aria-pressed={enabled === option.value} disabled={busy}
                onClick={() => patch({ enabled: option.value })}>
                {enabled === option.value ? "✓ " : ""}{option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="crud-field">
          <span className="crud-label">Frekuensi</span>
          <CustomSelect
            ariaLabel="Frekuensi Mesin Artikel"
            value={s(config.frequency) || "harian"}
            options={[
              { value: "harian", label: "Harian" },
              { value: "mingguan", label: "Mingguan" },
            ]}
            disabled={busy}
            onChange={(v) => patch({ frequency: v })}
          />
        </div>
        {s(config.frequency) === "mingguan" && (
          <div className="crud-field">
            <span className="crud-label">Hari jalan</span>
            <CustomSelect
              ariaLabel="Hari Mesin Artikel jalan"
              value={String(Number(config.dayOfWeek ?? 1))}
              options={["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
                .map((label, value) => ({ value: String(value), label }))}
              disabled={busy}
              onChange={(v) => patch({ dayOfWeek: Number(v) })}
            />
          </div>
        )}
        <div className="crud-field">
          <label className="crud-label" htmlFor="mesin-artikel-jam">Jam jalan (WIB)</label>
          <CustomTextInput
            id="mesin-artikel-jam" className="form-input" aria-label="Jam Mesin Artikel jalan WIB"
            placeholder="07:00" value={s(config.timeWib)} maxLength={5}
            autoComplete="off" disabled={busy}
            onChange={(e) => patch({ timeWib: e.target.value })}
          />
          <span className="crud-hint">Format 24 jam, contoh 07:00.</span>
        </div>
        </section>
        <section className="mesin-box">
        <h3 className="mesin-section-title">Model AI per tupoksi</h3>
        <div className="crud-field">
          <span className="crud-label">Layanan AI (bawaan umum)</span>
          <CustomSelect
            ariaLabel="Layanan AI Mesin Artikel"
            value={providerId}
            placeholder="Otomatis — prioritas Otak AI Global"
            options={providers.map((p, i) => ({
              value: s(p.id),
              label: `#${i + 1} ${s(p.nama) || s(p.id)}${p.aktif === true ? "" : " (nonaktif)"}`,
            }))}
            disabled={busy}
            onChange={(v) => patch({ providerId: v, model: "" })}
          />
        </div>
        <div className="crud-field">
          <span className="crud-label">Model</span>
          <CustomSelect
            ariaLabel="Model Mesin Artikel"
            value={s(config.model)}
            placeholder="Otomatis — model utama layanan"
            options={models.map((m) => ({ value: m, label: m }))}
            disabled={busy || models.length === 0}
            onChange={(v) => patch({ model: v })}
          />
        </div>
        {([
          { role: "riset", label: "Model Riset Kata Kunci", hint: "Otomatis — cepat + analitis" },
          { role: "editorial", label: "Model Copywriting & Editorial", hint: "Otomatis — bahasa terbaik + terjemahan" },
          { role: "qa", label: "Model QA", hint: "Otomatis — penalaran ketat" },
          { role: "update", label: "Model Tim Update Artikel", hint: "Otomatis — seimbang" },
        ] as const).map(({ role, label, hint }) => {
          const roleModels = (config.roleModels ?? {}) as Row;
          const choice = (roleModels[role] ?? {}) as Row;
          const roleProvider = providers.find((p) => s(p.id) === s(choice.providerId));
          const roleModelOptions = roleProvider
            ? arr(roleProvider.models).map(s).filter(Boolean)
            : [...new Set(providers.flatMap((p) => arr(p.models).map(s).filter(Boolean)))];
          const setRole = (next: Row) => patch({
            roleModels: { ...roleModels, [role]: { ...choice, ...next } },
          });
          return (
            <div className="crud-field" key={role}>
              <span className="crud-label">{label}</span>
              <CustomSelect
                ariaLabel={`${label} layanan`}
                value={s(choice.providerId)}
                placeholder={hint}
                options={providers.map((p, i) => ({
                  value: s(p.id),
                  label: `#${i + 1} ${s(p.nama) || s(p.id)}${p.aktif === true ? "" : " (nonaktif)"}`,
                }))}
                disabled={busy}
                onChange={(v) => setRole({ providerId: v, model: "" })}
              />
              <CustomSelect
                ariaLabel={`${label} model`}
                value={s(choice.model)}
                placeholder="Model otomatis"
                options={roleModelOptions.map((m) => ({ value: m, label: m }))}
                disabled={busy || roleModelOptions.length === 0}
                onChange={(v) => setRole({ model: v })}
              />
            </div>
          );
        })}
        </section>
        <section className="mesin-box">
        <h3 className="mesin-section-title">Isi &amp; penulis</h3>
        <div className="crud-field">
          <label className="crud-label" htmlFor="mesin-artikel-penulis">Penulis artikel</label>
          <CustomTextInput
            id="mesin-artikel-penulis" className="form-input" aria-label="Penulis artikel mesin"
            placeholder="Editorial Mesin Kasir Solo (bawaan; ganti bebas, mis. nama Amin)" value={s(config.author)} maxLength={120}
            autoComplete="off" disabled={busy}
            onChange={(e) => patch({ author: e.target.value })}
          />
        </div>
        <div className="crud-field wide">
          <label className="crud-label" htmlFor="mesin-artikel-kategori">Kategori prioritas</label>
          <CustomTextArea
            id="mesin-artikel-kategori" className="form-input" aria-label="Kategori prioritas Mesin Artikel"
            placeholder={"Satu kategori per baris, dipakai bergiliran.\ncth. SOP\nPanduan"}
            rows={3} value={categories} disabled={busy}
            onChange={(e) => setCategories(e.target.value)}
          />
        </div>
        <div className="crud-field wide">
          <label className="crud-label" htmlFor="mesin-artikel-topik">Topik prioritas</label>
          <CustomTextArea
            id="mesin-artikel-topik" className="form-input" aria-label="Topik prioritas Mesin Artikel"
            placeholder={"Satu topik per baris, dipakai bergiliran. Kosong = mesin memilih topik yang belum dibahas.\ncth. SOP tutup kasir tanpa selisih"}
            rows={4} value={topics} disabled={busy}
            onChange={(e) => setTopics(e.target.value)}
          />
        </div>
        </section>
      </div>

      <div className="mesin-grid">
      <section className="mesin-box">
      <h3 className="mesin-section-title">Antrean kata kunci</h3>
      <div className="crud-field wide">
        <label className="crud-label" htmlFor="mesin-artikel-keyword">Kata kunci manual</label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <CustomTextInput
            id="mesin-artikel-keyword" className="form-input" aria-label="Kata kunci manual Mesin Artikel"
            placeholder="cth. cara tutup kasir tanpa selisih" value={newKeyword} maxLength={200}
            autoComplete="off" disabled={busy}
            onChange={(e) => setNewKeyword(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void addKeyword(); } }}
          />
          <button type="button" className="btn ghost" disabled={busy || !newKeyword.trim()}
            onClick={() => void addKeyword()}>
            Tambah ke antrean
          </button>
        </div>
        <span className="crud-hint">
          Antrean kosong saat mesin jalan: Agent Riset Kata Kunci mengusulkan sendiri.
          Editorial menentukan pilar/cluster, Agent QA memeriksa sebelum terbit.
        </span>
      </div>
      {arr(config.keywords).length > 0 && (
        <div style={{ marginTop: 10 }}>
          <span className="crud-label">Antrean kata kunci ({arr(config.keywords).length})</span>
          {(arr(config.keywords) as Row[]).map((kw) => {
            const rounds = arr(kw.qaRounds) as Row[];
            const lastQa = rounds[rounds.length - 1];
            const statusTone = s(kw.status) === "terbit" ? "green"
              : s(kw.status) === "gagal" ? "red"
              : s(kw.status) === "antre" ? "grey" : "amber";
            return (
              <div key={s(kw.id)} className="row-item" style={{ alignItems: "flex-start" }}>
                <span className="row-main">
                  <b>{s(kw.keyword)}</b>
                  <span className="card-sub">
                    {s(kw.source) === "manual" ? "Manual (prioritas depan)" : "Riset AI"}
                    {s(kw.action) === "refresh" ? ` · refresh /artikel/${s(kw.refreshSlug)}` : ""}
                    {kw.score && typeof kw.score === "object"
                      ? ` · skor ${Number((kw.score as Row).total) || 0} (volume ${Number((kw.score as Row).volume) || 0}, persaingan ${Number((kw.score as Row).persaingan) || 0}, tren ${Number((kw.score as Row).tren) || 0}, jembatan produk ${Number((kw.score as Row).jembatanProduk) || 0}${(kw.score as Row).estimasi !== false ? ", estimasi AI" : ""})`
                      : ""}
                    {s(kw.tone) ? ` · nada ${s(kw.tone)}${s(kw.toneReason) ? ` (${s(kw.toneReason)})` : ""}` : ""}
                    {s(kw.role) ? ` · ${s(kw.role)}` : ""}
                    {s(kw.parentSlug) ? ` · induk /artikel/${s(kw.parentSlug)}` : ""}
                    {s(kw.articleSlug) ? ` · terbit /artikel/${s(kw.articleSlug)}` : ""}
                  </span>
                  {lastQa && (
                    <span className="card-sub">
                      QA putaran {Number(lastQa.round)}: {lastQa.lolos === true ? "lolos" : "belum lolos"}
                      {` · total ${Number(lastQa.total) || 0}/100 — `}
                      {["visual", "tipografi", "narasi", "fakta", "seo", "duplikasi", "teknis"].map((aspect) => {
                        const a = ((lastQa.aspects ?? {}) as Row)[aspect] as Row | undefined;
                        if (a?.belumDiperiksa === true) return `${aspect} belum diperiksa`;
                        return `${aspect} ${Number(a?.skor) || 0}${a?.lolos === true ? "✓" : "✗"}`;
                      }).join(" · ")}
                      {arr(lastQa.catatan).length > 0 && <> · {arr(lastQa.catatan).map(s).join("; ")}</>}
                    </span>
                  )}
                  {s(kw.error) && <span className="card-sub">{s(kw.error)}</span>}
                </span>
                <span className={`chip ${statusTone}`}>{s(kw.status)}</span>
                {(s(kw.status) === "antre" || s(kw.status) === "gagal") && (
                  <button type="button" className="mini-btn" disabled={busy}
                    aria-label={`Hapus kata kunci ${s(kw.keyword)}`}
                    onClick={() => void removeKeyword(s(kw.id))}>
                    Hapus
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      </section>
      <section className="mesin-box">
        <h3 className="mesin-section-title">Tim Update Artikel</h3>
        <p className="card-sub">
          Menilai skor SEO artikel tayang, mengimprovisasi isinya, lalu menerbitkan ulang
          sebagai update di alamat yang sama — bukan artikel baru. Gagal QA berarti versi lama tetap tayang.
        </p>
        <div className="crud-form dense mesin-form">
          <div className="crud-field">
            <span className="crud-label">Jadwal update berkala</span>
            <div className="crud-checks" role="group" aria-label="Jadwal update artikel">
              {[
                { value: true, label: "Aktif" },
                { value: false, label: "Nonaktif" },
              ].map((option) => {
                const schedule = (config.updateSchedule ?? {}) as Row;
                const on = schedule.enabled === true;
                return (
                  <button key={String(option.value)} type="button"
                    className={`crud-check${on === option.value ? " on" : ""}`}
                    aria-pressed={on === option.value} disabled={busy}
                    onClick={() => patch({ updateSchedule: { ...schedule, enabled: option.value } })}>
                    {on === option.value ? "✓ " : ""}{option.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="crud-field">
            <span className="crud-label">Frekuensi update</span>
            <CustomSelect
              ariaLabel="Frekuensi update artikel"
              value={s((config.updateSchedule as Row | undefined)?.frequency) || "mingguan"}
              options={[
                { value: "mingguan", label: "Mingguan" },
                { value: "harian", label: "Harian" },
              ]}
              disabled={busy}
              onChange={(v) => patch({ updateSchedule: { ...((config.updateSchedule ?? {}) as Row), frequency: v } })}
            />
          </div>
          {s((config.updateSchedule as Row | undefined)?.frequency) !== "harian" && (
            <div className="crud-field">
              <span className="crud-label">Hari update</span>
              <CustomSelect
                ariaLabel="Hari update artikel"
                value={String(Number((config.updateSchedule as Row | undefined)?.dayOfWeek ?? 2))}
                options={["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
                  .map((label, value) => ({ value: String(value), label }))}
                disabled={busy}
                onChange={(v) => patch({ updateSchedule: { ...((config.updateSchedule ?? {}) as Row), dayOfWeek: Number(v) } })}
              />
            </div>
          )}
          <div className="crud-field">
            <label className="crud-label" htmlFor="mesin-update-jam">Jam update (WIB)</label>
            <CustomTextInput
              id="mesin-update-jam" className="form-input" aria-label="Jam update artikel WIB"
              placeholder="08:00" maxLength={5} autoComplete="off" disabled={busy}
              value={s((config.updateSchedule as Row | undefined)?.timeWib) || "08:00"}
              onChange={(e) => patch({ updateSchedule: { ...((config.updateSchedule ?? {}) as Row), timeWib: e.target.value } })}
            />
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
          <button type="button" className="btn ghost" disabled={busy} onClick={() => void auditSeo()}>
            Audit SEO artikel tayang
          </button>
        </div>
        {articles.length === 0
          ? <p className="card-sub">Belum ada artikel tayang yang terbaca.</p>
          : articles.map((article) => (
            <div key={s(article.slug)} className="row-item" style={{ alignItems: "flex-start" }}>
              <span className="row-main">
                <b>{s(article.title)}</b>
                <span className="card-sub">
                  /artikel/{s(article.slug)} · {s(article.role)} · EN {s(article.enStatus) || "belum ada"} · cover {s(article.coverSource) === "manual" ? "manual (foto asli)" : s(article.coverSource) === "ai" ? "AI" : "belum ada"}
                  {s(article.dateModified)
                    ? ` · terakhir diupdate ${s(article.dateModified)}`
                    : ` · tayang ${s(article.date) || "-"}`}
                  {s(article.assessedAt) ? ` · diaudit ${fmtDateTime(article.assessedAt)}` : ""}
                </span>
              </span>
              <span className={`chip ${article.seo === null || article.seo === undefined ? "grey" : Number(article.seo) >= 85 ? "green" : Number(article.seo) >= 70 ? "amber" : "red"}`}>
                SEO {article.seo === null || article.seo === undefined ? "belum diaudit" : Number(article.seo)}
              </span>
              <button type="button" className="mini-btn" disabled={busy}
                aria-label={`Update artikel ${s(article.title)} sekarang`}
                onClick={() => void updateArticleNow(s(article.slug))}>
                Update sekarang
              </button>
            </div>
          ))}
      </section>
      </div>

      <section className="mesin-box" style={{ marginTop: 14 }}>
      <h3 className="mesin-section-title">Ringkasan &amp; aksi</h3>
      {(() => {
        const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const history = (arr(config.history) as Row[])
          .filter((h) => Date.parse(s(h.publishedAt)) >= since);
        if (!history.length) return null;
        const rataQa = Math.round(history.reduce((sum, h) => sum + (Number(h.qaTotal) || 0), 0) / history.length);
        return (
          <dl className="kv ai-kv" style={{ marginTop: 12 }}>
            <dt>Ringkasan mingguan</dt>
            <dd>
              {history.length} terbit ({history.filter((h) => s(h.role) === "pilar").length} pilar,{" "}
              {history.filter((h) => s(h.role) === "cluster").length} cluster,{" "}
              {history.filter((h) => s(h.action) === "refresh").length} refresh) · rata-rata QA {rataQa}/100
            </dd>
            <dt>Artikel minggu ini</dt>
            <dd>{history.map((h) => `${s(h.title)} (QA ${Number(h.qaTotal) || 0})`).join(" · ")}</dd>
          </dl>
        );
      })()}

      <dl className="kv ai-kv" style={{ marginTop: 12 }}>
        <dt>Jalan terakhir</dt>
        <dd>{lastRun ? `${fmtDateTime(lastRun.at)} · ${s(lastRun.status) === "ok" ? "berhasil" : "gagal"}` : "Belum pernah jalan"}</dd>
        <dt>Artikel terakhir</dt>
        <dd>{lastRun && s(lastRun.articleTitle)
          ? `${s(lastRun.articleTitle)} (/artikel/${s(lastRun.articleSlug)})`
          : "—"}</dd>
        {lastRun && s(lastRun.error) && (<><dt>Error terakhir</dt><dd>{s(lastRun.error)}</dd></>)}
        {lastRun && s(lastRun.provider) && (
          <><dt>Provider/model</dt><dd className="mono">{s(lastRun.provider)}{s(lastRun.model) ? ` · ${s(lastRun.model)}` : ""}</dd></>
        )}
      </dl>

      {error && <div className="inline-edit-error" role="alert">{error}</div>}
      {confirmRun ? (
        <div className="notion-confirm" role="alertdialog" aria-label="Konfirmasi jalankan Mesin Artikel">
          <span>Jalankan Mesin Artikel sekarang? Artikel hasil AI <b>langsung tayang</b> di Wawasan Company.</span>
          <button type="button" className="btn primary small" disabled={busy} onClick={() => void runNow()}>
            {busy ? "Menulis artikel…" : "Ya, jalankan & tayangkan"}
          </button>
          <button type="button" className="btn ghost small" disabled={busy} onClick={() => setConfirmRun(false)}>
            Batal
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>
            {busy ? "Menyimpan…" : "Simpan pengaturan"}
          </button>
          <button type="button" className="btn ghost" disabled={busy} onClick={() => setConfirmRun(true)}>
            Jalankan sekarang
          </button>
        </div>
      )}
      </section>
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
  const ownerPhotoRaw = settingValue(d, "owner_photo");
  const ownerPhoto = (
    typeof ownerPhotoRaw === "string"
      ? { url: ownerPhotoRaw }
      : (ownerPhotoRaw ?? {})
  ) as Row;
  const heroPhotoRaw = settingValue(d, "hero_photo");
  const heroPhoto = (
    typeof heroPhotoRaw === "string"
      ? { url: heroPhotoRaw }
      : (heroPhotoRaw ?? {})
  ) as Row;
  const siteContent = (rows(d, "site_content").find((r) => s(r.key) === "site")?.value ?? {}) as Row;
  const companyContact = companyContactFrom(settingValue(d, "company_contact"), biz, siteContent);
  const providers = arr(settingValue(d, "ai_providers")) as Row[];
  const referral = (settingValue(d, "referral_config") ?? {}) as Row;
  const referralConfig = settingConfig(
    "referral_config", "Referral & Fee", "wallet", "orange",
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
  );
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
          <HeroPhotoCard heroPhoto={heroPhoto} biz={biz} />
          <OwnerPhotoCard ownerPhoto={ownerPhoto} biz={biz} />
          <CompanyContactCard contact={companyContact} biz={biz} site={siteContent} />
         </div>
         <div className="settings-profile-stack">
          <BankAccountsCard bank={bank} />
          <QrisCard qris={qris} />
          <CloudinaryCard />
         </div>
        </div>
      )}

      {tab === "ai" && (
        <>
          <div className="strip ai-strip">
            <div className="strip-ico"><Icon name="agent" /></div>
            <div>
              <b>Otak AI Global.</b> {providers.length === 0
                ? "Belum ada layanan AI yang terhubung."
                : `${providers.filter((p) => p.aktif === true).length} dari ${providers.length} layanan AI aktif. API key bisa lebih dari satu, ditampilkan tersamar, dan dirotasi otomatis saat kena flag.`}
            </div>
            <AddIconButton
              label="Tambah layanan AI"
              style={{ marginLeft: "auto" }}
              onClick={() => ctx.crud(providerConfig(null, null))}
            />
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
                    <dt>API key</dt><dd className="mono">{providerKeySummary(p)}</dd>
                    <dt>Model</dt><dd className="mono ai-models">{arr(p.models).map(s).join(", ") || "—"}</dd>
                    <dt>Prioritas</dt><dd>#{offset + i + 1}{offset + i === 0 ? " (utama)" : " (cadangan)"}</dd>
                  </dl>
                </section>
                ))}
                </div>
                )}
              </Paged>}
          <AiAssistantCard />
        </>
      )}

      {tab === "referral" && (
        <section className="card">
          <div className="card-head">
            <div><h2>Referral &amp; fee</h2><div className="card-sub">Tier bulanan per item terverifikasi, fee rupiah, dan pencairan. Berlaku untuk semua produk dan jasa Kasir Solo. Langsung diedit di barisnya.</div></div>
          </div>
          <dl className="kv">
            {referralConfig.fields.map((f) => (
              <div key={f.key} style={{ display: "contents" }}>
                <dt>{f.label}</dt>
                <dd>
                  <CrudInlineField
                    config={referralConfig}
                    row={settingRow("referral_config") ?? { key: "referral_config", _crud_origin: "local" }}
                    fieldKey={f.key}
                  />
                  {f.hint && <span className="crud-hint">{f.hint}</span>}
                </dd>
              </div>
            ))}
            <div style={{ display: "contents" }}>
              <dt>Status aturan</dt>
              <dd>{referral.basis === "item_bulanan"
                ? "Tersimpan di pengaturan referral."
                : "Skema baru belum tersimpan di pengaturan; ubah salah satu angka di atas untuk menyimpannya. Perhitungan fee server beralih sesudah migrasi bulanan diterapkan."}</dd>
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
// Koleksi site_content asing yang belum punya modul pengelola tinggal
// di Status Data, bukan Konten Web (Konten Web khusus konten Company).
function KoleksiTanpaModulCard({ ctx }: { ctx: Ctx }) {
  const content = rows(ctx.data, "site_content")
    .filter((r) => !["legal_documents", "artikel", "cities", "cityInfo", "downloadCenter",
      "hardware", "ide_bisnis_catalog", "services", "testimonials", "projects", "apps",
      "portal", "about", "visiMisi", "rekrutmen", "layananWebapp", "layananJasaDigital",
      "site", "founderSlots", "pulseEvents", "paketanJasa", "kalkulatorLayanan"].includes(s(r.key))
      && !s(r.key).startsWith("ide_bisnis_cms_"));
  const label = (key: string) => CONTENT_LABELS[key] ?? titleCase(key);
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Koleksi Tanpa Modul ({content.length})</h2>
          <div className="card-sub">Koleksi data baru yang belum punya modul pengelola. Yang sudah ada modulnya diatur dari menu masing-masing.</div>
        </div>
        <div className="spacer">
          <AddIconButton label="Tambah koleksi" onClick={() => ctx.crud(contentSectionConfig())} />
        </div>
      </div>
      {content.length === 0 ? <Empty title="Semua koleksi sudah ada modulnya" text="Koleksi baru yang belum punya pengelola akan tampil di sini." /> :
        <Paged items={content} label="koleksi tanpa modul">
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
            <button className="btn" onClick={() => void ctx.refresh("all")}><Icon name="sinkron" size={17} /> Muat ulang</button>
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
              <td>{!t.loaded ? <span className="chip grey">Belum dimuat</span> : t.ok ? <span className="chip green">Terbaru</span> : <span className="chip red">Belum termuat</span>}</td>
            </tr>))}
          </tbody></table></div>
          )}
        </Paged>
      </section>
      <KoleksiTanpaModulCard ctx={ctx} />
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
  /* Modal produk/kontak butuh unit menu pemiliknya; muat dulu unit
     itu (sekali, lalu hidup dari cache) sebelum modal dibuka supaya
     detail tidak tampil kosong. */
  const openWithMenuData = async (menuScope: string, open: (fresh: Ctx) => void) => {
    try {
      const fresh = await ensureControlUnits(controlMenuUnits(menuScope));
      open({ ...ctx, data: fresh });
    } catch {
      open(ctx);
    }
  };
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
        <button key={s(p.id)} className="row-item" onClick={() => void openWithMenuData("katalog", (fresh) => openProduct(fresh, p))}>
          <ProductThumb key={productImageUrl(p)} product={p} variant="small" />
          <span className="row-main"><b>{s(p.name)}</b><span>Produk · {productPriceDisplay(p)} · {statusLabel(productDisplayStatus(p))}</span></span>
          {statusChip(s(p.status))}
        </button>
      ))}
      {contacts.map((c, i) => (
        <button key={s(c.identity_key) || i} className="row-item" onClick={() => void openWithMenuData("klien", (fresh) => openContact(fresh, c))}>
          <UserAvatar text={initials(s(c.nama))} url={s(c.avatar_url)} className="avatar" style={{ width: 42, height: 42 }} />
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
