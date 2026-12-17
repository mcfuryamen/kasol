/* Island interaktif Ide Bisnis (migrasi Astro) — logika & markup
   dipindah verbatim dari App.tsx beta (commit sumber di
   idebisnis-beta-deploy-20261212) supaya paritas auth/checkout/
   belajar/template tidak ditulis ulang. Navigasi hash lama diganti
   URL bersih lewat go() di shared.tsx. */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type FormEvent,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  api,
  BLUEPRINTS,
  PACKAGES,
  worksheetFor,
  templateCountFor,
  rupiah,
  chapterCountFor,
  chaptersFor,
  type ApiResponse,
  type Blueprint,
} from "./deps";

/* Batas kolom form, sama persis dengan skema server website
   (nama 2–80, WA maks 20, PIN daftar 6 / masuk 6–12 digit, kode
   promo maks 32, referral maks 40, catatan maks 300, dokumen
   template judul/bagian maks 200, Tujuan/Kapan maks 1.000, poin
   maks 2.000 huruf). */
export const FIELDS = {
  registerAccount: {
    name: { maxLength: 80, required: true },
    pin: { maxLength: 6, required: true },
  },
  loginAccount: {
    whatsapp: { maxLength: 20, required: true },
    pin: { maxLength: 12, required: true },
  },
  validatePromo: { promoCode: { maxLength: 32 } },
  createOrder: {
    referralCode: { maxLength: 40 },
    note: { maxLength: 300 },
  },
  saveTemplateEdit: {
    content: {
      title: { maxLength: 200, required: true },
      purpose: { maxLength: 1000 },
      useWhen: { maxLength: 1000 },
      sections: {
        heading: { maxLength: 200, required: true },
        items: { maxLength: 2000 },
      },
    },
  },
};

export type State = ApiResponse<typeof api, "getState">;
export type Order = State["orders"][number];
export type Account = NonNullable<State["account"]>;

export const SESSION_KEY = "idebisnis-kasol-session";
export type PackageId = (typeof PACKAGES)[number]["id"];
export type LegalPageId = "syarat" | "refund" | "privasi";
export type View =
  | { name: "home"; anchor?: string }
  | { name: "catalog"; modal?: number; q?: string }
  | { name: "detail"; slug: string; pkg?: PackageId; tab?: "materi" | "template" }
  | { name: "learn"; slug: string; chapter?: number }
  | { name: "templates"; slug: string; doc?: string }
  | { name: "checkout"; slug: string; pkg: PackageId }
  | { name: "mine" }
  | { name: "legal"; page: LegalPageId };

/* Blueprint di luar 6 bawaan (katalog live 37 tampil) didaftarkan
   dari entri Katalog Control saat island memuat katalog, supaya
   checkout/Blueprint Saya memakai judul/foto/aplikasi yang benar —
   bukan jatuh ke blueprint pertama. Isi bab/template blueprint baru
   tidak dibundel (gerbang server), jadi objek ini hanya identitas. */
const dynamicBlueprints = new Map<string, Blueprint>();
export function registerCatalogBlueprints(
  entries: {
    websiteSlug: string;
    name: string;
    category: string;
    imageUrl: string | null;
    bundleApp: string;
    featured: boolean;
  }[],
): void {
  for (const e of entries) {
    if (BLUEPRINTS.some((b) => b.slug === e.websiteSlug)) continue;
    dynamicBlueprints.set(e.websiteSlug, {
      slug: e.websiteSlug as Blueprint["slug"],
      title: e.name,
      category: e.category,
      tagline: "",
      desc: "",
      img: e.imageUrl ?? "",
      imgAlt: e.name,
      modalMin: 0,
      modalMax: 0,
      margin: "-",
      bep: "-",
      balikModal: "-",
      tempat: "Dari rumah",
      waktuMulai: "-",
      appName: e.bundleApp,
      appDesc: "",
      featured: e.featured,
      mono: e.name.slice(0, 2).toUpperCase(),
      tile: "t1",
      pelanggan: "",
      produkInti: "",
      kanal: "",
      risiko: "",
      alat: [],
      bahan: [],
      calc: { bahan: 0, kemasan: 0, lain: 0, harga: 0, targetHari: 0, tetapBulan: 0, modal: 0, satuan: "pcs" },
    });
  }
}
export const isBundledBlueprint = (slug: string): boolean =>
  BLUEPRINTS.some((b) => b.slug === slug);
export const bySlug = (slug: string): Blueprint =>
  BLUEPRINTS.find((b) => b.slug === slug) ??
  dynamicBlueprints.get(slug) ??
  (BLUEPRINTS[0] as Blueprint);

export function packageName(id: PackageId): string {
  return PACKAGES.find((p) => p.id === id)?.name ?? id;
}

export function statusLabel(s: Order["status"]): string {
  if (s === "terverifikasi") return "Terverifikasi";
  if (s === "ditolak") return "Ditolak";
  if (s === "dibatalkan") return "Dibatalkan";
  if (s === "menunggu_pembayaran") return "Menunggu pembayaran";
  return "Menunggu verifikasi";
}

/* Kunci progress outline bab khusus per blueprint memakai awalan v2-
   supaya tanda selesai dari template generik 10 bab lama tidak ikut
   menandai checklist baru yang isinya berbeda. Snack Box tidak
   berubah strukturnya, kuncinya tetap bab<n>-<m>. Harus sama dengan
   progressItemKey di server/src/actions.ts. */
export function progressItemKey(
  b: Blueprint,
  chapterIdx: number,
  itemIdx: number,
): string {
  const prefix = b.slug === "snack-box-rumahan" ? "" : "v2-";
  return `${prefix}bab${chapterIdx + 1}-${itemIdx + 1}`;
}

export function progressPct(
  b: Blueprint,
  progress: State["progress"],
  worksheet: State["worksheet"],
): number {
  const chapters = chaptersFor(b);
  const total = chapters.reduce((n, c) => n + c.checklist.length, 0);
  const verified = checklistGate(b, progress, worksheet).verifiedCounts.reduce(
    (n, c) => n + c,
    0,
  );
  return total ? Math.round((verified / total) * 100) : 0;
}

/* Bab yang sedang dikerjakan = bab belum-penuh paling awal menurut
   gerbang checklist; kalau semua penuh, bab terakhir blueprint itu
   (jumlahnya dinamis per blueprint). */
export function currentChapterNumber(
  b: Blueprint,
  progress: State["progress"],
  worksheet: State["worksheet"],
): number {
  const chapters = chaptersFor(b);
  const gate = checklistGate(b, progress, worksheet);
  return gate.firstIncomplete >= 0 ? gate.firstIncomplete + 1 : chapters.length;
}

/* Gerbang berurutan step checklist & bab berbayar: verifikasi
   checklist bab berikutnya hanya sesudah SEMUA item checklist bab
   sebelumnya terverifikasi, dan verifikasi hanya dari tombol di akhir
   modal detail checklist itu. Bab gratis (1–2) materinya tetap
   terbuka dibaca sebagai preview gratis — yang terkunci step
   checklist-nya dan bab berbayar berikutnya. Item worksheet Snack
   Box terhitung terverifikasi hanya bila ditandai selesai DAN kolom
   inti (*) tersimpan penuh — tanda selesai lama dengan data inti
   bolong tidak membuka step/bab berikutnya. */
export function checklistGate(
  b: Blueprint,
  progress: State["progress"],
  worksheet: State["worksheet"],
) {
  const chapters = chaptersFor(b);
  const doneSet = new Set(
    progress.filter((p) => p.blueprintSlug === b.slug && p.done).map((p) => p.itemKey),
  );
  const entries: Record<string, string> = {};
  for (const row of worksheet) {
    if (row.blueprintSlug === b.slug) entries[row.fieldKey] = row.value;
  }
  const itemVerified = (chapterIdx: number, itemIdx: number): boolean => {
    if (!doneSet.has(progressItemKey(b, chapterIdx, itemIdx))) return false;
    const group = (worksheetFor(b.slug)[chapterIdx] ?? []).find(
      (g) => g.checklistIndex === itemIdx,
    );
    return (group?.fields ?? [])
      .filter((field) => field.required)
      .every((field) => (entries[field.key] ?? "").trim());
  };
  const verifiedCounts = chapters.map(
    (c, i) => c.checklist.filter((_, j) => itemVerified(i, j)).length,
  );
  const chapterFull = chapters.map(
    (c, i) => c.checklist.length > 0 && verifiedCounts[i] === c.checklist.length,
  );
  /* Bab prasyarat yang mengunci bab i: bab belum-penuh paling awal
     sebelum i; undefined berarti gerbang checklist terbuka. */
  const prerequisiteFor = (i: number): number | undefined => {
    for (let p = 0; p < i; p++) if (!chapterFull[p]) return p;
    return undefined;
  };
  const firstIncomplete = chapterFull.findIndex((full) => !full);
  return { doneSet, entries, itemVerified, verifiedCounts, chapterFull, prerequisiteFor, firstIncomplete };
}

/* Hash routing, same screen names as the wireframe, so a refresh or a
   shared link stays on the current page instead of bouncing to Beranda. */

export type CatalogEntry = ApiResponse<typeof api, "getCatalog">["entries"][number];

export function useCatalogEntry(websiteSlug: string) {
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 60_000,
  });
  const entry: CatalogEntry | null =
    catalog.data?.entries.find((e) => e.websiteSlug === websiteSlug) ?? null;
  const priceFor = (pkg: PackageId): number | null =>
    entry && entry.status === "tampil" ? entry.packages[pkg].price : null;
  /* Saklar Gratis per paket: free=true + harga kosong. */
  const freeFor = (pkg: PackageId): boolean =>
    Boolean(
      entry &&
        entry.status === "tampil" &&
        entry.packages[pkg].free === true &&
        !(entry.packages[pkg].price ?? 0),
    );
  return { catalog, entry, priceFor, freeFor };
}

export function catalogPriceLabel(
  catalog: ReturnType<typeof useCatalogEntry>["catalog"],
  entry: CatalogEntry | null,
  price: number | null,
  pkg?: PackageId,
): string {
  if (catalog.isPending) return "Memuat harga…";
  if (!catalog.data?.reachable) return "Harga belum terbaca";
  if (!entry || entry.status !== "tampil") return "Belum ditampilkan untuk dijual";
  if (
    pkg &&
    entry.packages[pkg].free === true &&
    !(entry.packages[pkg].price ?? 0)
  )
    return "Gratis";
  if (price === null) return "Harga belum diisi admin";
  return rupiah(price);
}

/* Tray perbandingan melayang di bawah (keputusan pemilik
   2026-12-11): muncul saat ada blueprint dipilih dari kartu, chip
   nama bisa dihapus satu-satu, Hapus semua mengosongkan pilihan,
   tombol Bandingkan (n) hanya aktif bila n>=2 — bila baru satu,
   petunjuknya tampil di tray yang sama. Di HP tray duduk di atas
   bottom nav; ruang scroll aman ditambah lewat .has-compare-tray
   supaya konten bawah tidak tertutup permanen. */

function packageDesc(id: PackageId, b: Blueprint): string {
  if (id === "blueprint")
    return b.slug === "snack-box-rumahan"
      ? `${chapterCountFor(b)} bab lengkap + checklist di web.`
      : `${chapterCountFor(b)} bab + checklist di web.`;
  if (id === "blueprint_app")
    /* Narasi kartu paket sengaja ringkas (keputusan pemilik
       2026-12-11): ketentuan lisensi aplikasi bundle tidak
       dijelaskan di kartu ini. */
    return `Semua isi Blueprint Saja, ditambah aplikasi ${b.appName} untuk operasional usaha ini.`;
  /* Konsep template yang disetujui pemilik 2026-12-11: template SOP
     & dokumen operasional khusus konteks blueprint ini, dibuka di
     web — bukan template umum dan bukan data produk/menu yang
     terisi otomatis di aplikasi bundle. Fitur edit/sesuaikan isi
     dokumen termasuk paket ini (keputusan pemilik 2026-12-11,
     harga paket naik di Katalog Control), bukan add-on terpisah. */
  return `Isi Blueprint + Aplikasi + ${templateCountFor(b.slug)} template SOP khas ${b.title}, bisa disesuaikan & diunduh PDF.`;
}

/* Label paket terpilih yang sama dipakai kartu kiri detail, panel
   Pilih Paket, kartu kiri checkout, dan ringkasan pesanan — semuanya
   membaca state pkg yang sama, jadi tidak ada yang tertinggal statis. */
export function selectedPackageLabel(id: PackageId, b: Blueprint): string {
  return packageName(id).replace("Aplikasi", `Aplikasi ${b.appName}`);
}

/* Status kartu bab tab Materi tampil IKON SAJA agak besar (keputusan
   pemilik 2026-12-11), tanpa teks status yang terlihat. Makna status
   tetap utuh di aria-label kartu + tooltip custom (data-tooltip,
   bukan title bawaan browser): preview = mata cyan, terkunci
   (berurutan maupun sesudah beli) = gembok tertutup magenta redup,
   checklist penuh = centang dalam lingkaran. Sesudah pembayaran
   terverifikasi dan bab/dokumen terbuka penuh, ikon gembok
   dihilangkan sama sekali — bukan diganti gembok terbuka
   (keputusan pemilik 2026-12-12); status "Terbuka" tetap tertulis
   di aria-label kartu, dan judul memakai ruang bekas ikon.
   Perlakuan yang sama diterapkan ke kartu dokumen template:
   contoh terbuka = mata cyan, paket Template SOP = gembok tertutup
   magenta redup, menunggu verifikasi = jam, terbuka sesudah
   terverifikasi = tanpa ikon, dan penanda dokumen yang sudah
   disesuaikan = ikon pensil kecil. */
export type ChapterStatusKind = "preview" | "done" | "locked" | "open" | "pending";

export function ChapterStatusIcon({ kind }: { kind: ChapterStatusKind }) {
  if (kind === "open") return null;
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {kind === "preview" ? (
        <>
          <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
          <circle cx="12" cy="12" r="3.2" />
        </>
      ) : kind === "done" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.3 12.4 2.6 2.6 4.8-5.2" />
        </>
      ) : kind === "pending" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.4 2" />
        </>
      ) : (
        <>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2.2" />
          <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
          <circle cx="12" cy="15.5" r="1.15" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

/* Lencana status di kanan kartu bab/dokumen. Status "open"
   (pembayaran sudah terverifikasi, akses terbuka penuh) tidak
   menampilkan ikon apa pun — elemennya tidak dirender sama sekali
   supaya judul memakai ruangnya dan kartu tidak menyisakan celah
   kosong; label "Terbuka" tetap ada di aria-label kartu. Keadaan
   lain tetap berikon + tooltip seperti sebelumnya. */
export function ChapterStatusBadge({
  status,
}: {
  status: { kind: ChapterStatusKind; label: string };
}) {
  if (status.kind === "open") return null;
  return (
    <span
      className={`chapter-status-icon is-${status.kind}`}
      data-tooltip={status.label}
      aria-hidden="true"
    >
      <ChapterStatusIcon kind={status.kind} />
    </span>
  );
}

/* Status kartu dokumen template (tab Template detail, rujukan bab
   di halaman belajar, daftar perpustakaan): ikon saja 30px sama
   seperti kartu bab, label lama utuh di aria-label + tooltip.
   Urutan penentuannya sama persis dengan teks status sebelumnya —
   perilaku klik dan hak akses tidak berubah. */
export function templateCardStatus(
  templateActive: boolean,
  index: number,
  pendingTemplate: boolean,
): { kind: ChapterStatusKind; label: string } {
  return templateActive
    ? { kind: "open", label: "Terbuka" }
    : index === 0
      ? { kind: "preview", label: "Contoh terbuka" }
      : pendingTemplate
        ? { kind: "pending", label: "Menunggu verifikasi" }
        : { kind: "locked", label: "Paket Template SOP" };
}

/* Penanda dokumen yang sudah disesuaikan pengguna: ikon pensil
   kecil dengan tooltip, tanpa teks chip yang terlihat. Maknanya
   juga tertulis di aria-label kartu, jadi ikon ini aria-hidden. */
export function TemplateEditedMark() {
  return (
    <span
      className="template-edited-mark"
      data-tooltip="Disesuaikan — versi kamu"
      aria-hidden="true"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M16.9 4.1a2.1 2.1 0 0 1 3 3L8.5 18.5 4 20l1.5-4.5Z" />
        <path d="m14.5 6.5 3 3" />
      </svg>
    </span>
  );
}


function proofSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

const PROOF_MAX_BYTES = 5 * 1024 * 1024;
const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ProofUpload({
  id,
  file,
  onChange,
  existing,
  compact = false,
}: {
  id: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /* Bukti yang sudah tersimpan di server (Blueprint Saya). */
  existing?: Order["proof"];
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const pick = (candidate: File | undefined) => {
    if (!candidate) return;
    if (!PROOF_TYPES.includes(candidate.type)) {
      setError("Bukti bayar harus gambar JPG, PNG, atau WebP — screenshot struknya ya.");
      return;
    }
    if (candidate.size > PROOF_MAX_BYTES) {
      setError(
        `File-nya ${proofSizeLabel(candidate.size)}, maks 5 MB. Kecilkan dulu gambarnya ya.`,
      );
      return;
    }
    setError("");
    onChange(candidate);
  };
  const onDrop = (e: ReactDragEvent) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files?.[0]);
  };
  const shown = file
    ? { name: file.name, meta: `${proofSizeLabel(file.size)} · siap diupload`, url: preview, saved: false }
    : existing
      ? {
          name: existing.fileName,
          meta: `sudah terupload ✓ · ${new Date(existing.uploadedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`,
          url: existing.url,
          saved: true,
        }
      : null;
  return (
    <div className={`proof-upload${compact ? " compact" : ""}`}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="proof-input"
        aria-label="Pilih file bukti bayar"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {shown ? (
        <div className="proof-file">
          {shown.url ? (
            <img
              className="proof-thumb"
              src={shown.url}
              alt="Preview bukti bayar"
              draggable={false}
            />
          ) : null}
          <span className="proof-meta">
            <b>{shown.name}</b>
            <span>{shown.meta}</span>
          </span>
          <span className="proof-actions">
            <button
              type="button"
              className="pay-copy"
              onClick={() => inputRef.current?.click()}
            >
              Ganti
            </button>
            {file && (
              <button
                type="button"
                className="pay-copy"
                onClick={() => {
                  setError("");
                  onChange(null);
                }}
              >
                Hapus
              </button>
            )}
          </span>
        </div>
      ) : (
        <button
          type="button"
          className={`proof-drop${dragging ? " dragging" : ""}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          aria-describedby={`${id}-hint`}
        >
          <span className="proof-drop-icon" aria-hidden="true">
            ↑
          </span>
          <b>Upload bukti bayar</b>
          <span id={`${id}-hint`}>
            Ketuk untuk pilih screenshot struk, atau seret gambarnya ke sini · JPG/PNG/WebP
            maks 5 MB
          </span>
        </button>
      )}
      {error && (
        <p className="alert" role="alert" style={{ marginTop: 10 }}>
          {error}
        </p>
      )}
    </div>
  );
}

/* File -> base64 tanpa awalan data URI (bukti bayar ke Edge
   Function ide-bisnis-orders). */
function fileToBase64(
  file: File,
): Promise<{ dataBase64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("File gagal dibaca."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve({
        dataBase64: comma >= 0 ? result.slice(comma + 1) : "",
        mimeType: file.type,
      });
    };
    reader.readAsDataURL(file);
  });
}

export async function proofPayload(file: File) {
  const { dataBase64, mimeType } = await fileToBase64(file);
  return {
    fileName: file.name,
    contentType: mimeType as "image/jpeg" | "image/png" | "image/webp",
    dataBase64,
  };
}

/* Perpustakaan Template SOP per blueprint (konsep disetujui pemilik
   2026-12-11): dokumen SOP & operasional di luar aplikasi bundle,
   set-nya berbeda mengikuti konteks tiap usaha
   (client/src/blueprint-templates.ts). Set lengkap terbuka sesudah
   pesanan paket blueprint_app_template terverifikasi di Control;
   dokumen pertama selalu terbuka sebagai contoh. Personalisasi nama
   usaha/WA/alamat/jam menggantikan placeholder di dokumen dan
   tersimpan di perangkat ini.

   Sesuaikan isi dokumen (permintaan pemilik 2026-12-11): yang
   diedit adalah SALINAN milik pengguna per akun+blueprint+dokumen
   (salinan akun tersimpan di server mengikuti Akun Kasol lewat
   api.saveTemplateEdit/resetTemplateEdit ke Edge Function
   ide-bisnis-learning, gerbang paket +Template terverifikasi
   ditegakkan server dari pesanan Control; salinan lokal lama
   dimigrasikan sekali saat login bila server kosong) —
   dokumen master tidak pernah berubah untuk pengguna lain dan
   selalu bisa dikembalikan ke asli. Fitur edit ini DIKUTKAN paket
   +Template (keputusan pemilik 2026-12-11, harga paket naik di
   Katalog Control — bukan add-on/kunci terpisah): tombol
   "Sesuaikan dokumen" di pembaca hanya aktif untuk pemilik paket
   blueprint_app_template terverifikasi blueprint ini
   (templateActive, termasuk pembeli lama sebelum harga naik);
   pengguna lain — termasuk yang membuka dokumen contoh — melihat
   tombol edit terkunci + keterangan di dalam preview dokumen,
   dokumen contohnya tetap bisa dibaca/dipersonalisasi/disalin/
   diunduh. Kartu template di tab Template tidak berubah:
   terkunci/terbuka tetap ikut paketan, tanpa label editor. Server
   menegakkan hak yang sama di save/reset. Salinan edit lama di
   perangkat (localStorage, dari masa dokumen contoh boleh dicoba
   edit) tidak dihapus diam-diam: tetap bisa dilihat/disalin/
   diunduh dan dikembalikan ke asli, edit lanjutannya terkunci
   sampai punya paketnya. Versi pengguna yang sama tampil di
   pembaca, daftar tab Template detail, rujukan dokumen bab
   materi, salin teks, dan PDF. */

export function PinField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  inputProps,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="custom-password">
        <input
          {...inputProps}
          id={id}
          className="input custom-password-input"
          type={visible ? "text" : "password"}
          inputMode="numeric"
          autoComplete={autoComplete}
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="••••••"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="custom-password-toggle"
          aria-label={visible ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
          aria-pressed={visible}
          data-tooltip={visible ? "Sembunyikan" : "Tampilkan"}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 3l18 18" />
              <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 8.7 4.2 10 7a13.6 13.6 0 0 1-3.1 3.7M6.6 6.9A13.3 13.3 0 0 0 2 12c1.3 2.8 5 7 10 7 1.5 0 2.9-.4 4.1-1" />
              <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            </svg>
          ) : (
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12c1.3-2.8 5-7 10-7s8.7 4.2 10 7c-1.3 2.8-5 7-10 7S3.3 14.8 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    </>
  );
}


/* Navigasi URL bersih Astro pengganti hash routing lama. Rute publik
   (tim C): / /katalog /blueprint/[slug] /syarat /refund /privasi.
   Rute privat wilayah ini: /checkout?slug=&paket= /saya
   /belajar/[slug] /template/[slug][/doc]. */
export function viewToPath(v: View): string {
  switch (v.name) {
    case "home":
      return v.anchor ? `/#${v.anchor}` : "/";
    case "catalog":
      return v.q ? `/katalog/?q=${encodeURIComponent(v.q)}` : "/katalog/";
    case "detail":
      return `/blueprint/${v.slug}/?${[v.pkg ? `paket=${v.pkg}` : "", v.tab ? `tab=${v.tab}` : ""].filter(Boolean).join("&")}`.replace("/?&","/?").replace(/\?$/,"");
    case "learn":
      return `/belajar/${v.slug}/${v.chapter !== undefined ? `?bab=${v.chapter + 1}` : ""}`;
    case "templates":
      return v.doc ? `/template/${v.slug}/${v.doc}/` : `/template/${v.slug}/`;
    case "checkout":
      return `/checkout/?slug=${encodeURIComponent(v.slug)}&paket=${v.pkg}`;
    case "mine":
      return "/saya/";
    case "legal":
      return `/${v.page}/`;
  }
}

export function go(v: View): void {
  window.location.assign(viewToPath(v));
}

export function isPackageId(v: string | null | undefined): v is PackageId {
  return PACKAGES.some((p) => p.id === v);
}

export function scrollPageTop() {
  window.scrollTo({ top: 0 });
}
