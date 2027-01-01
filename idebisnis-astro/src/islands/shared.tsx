/* Island interaktif Ide Bisnis (migrasi Astro) — logika & markup
   dipindah verbatim dari App.tsx beta (commit sumber di
   idebisnis-beta-deploy-20261212) supaya paritas auth/checkout/
   belajar/template tidak ditulis ulang. Navigasi hash lama diganti
   URL bersih lewat go() di shared.tsx. */
import {
  useEffect,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
} from "react";
import {
  useQuery,
} from "@tanstack/react-query";
import {
  api,
  PACKAGES,
  worksheetFor,
  templateCountFor,
  rupiah,
  chapterCountFor,
  chaptersFor,
  isShown,
  recommendCatalogEntry,
  resolvePackage,
  packageOptionLabels,
  type ApiResponse,
  type Blueprint,
} from "./deps";
import {
  checklistPrerequisite,
  isChecklistItemLocked,
  type ChecklistPoint,
} from "../lib/checklist-gate";

export { isShown, recommendCatalogEntry };
export type { ChecklistPoint };

/* Batas kolom form, sama persis dengan skema server website
   (nama 2–80, WA maks 20, PIN tepat 6 digit untuk masuk, daftar, dan ganti PIN, kode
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
    pin: { maxLength: 6, required: true },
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

/* Identitas blueprint HANYA dari entri katalog live yang
   didaftarkan saat island memuat katalog (PrivateApp), ditambah
   identitas judul halaman belajar/template itu sendiri supaya
   mode belajar benar seketika. Tidak ada salinan bundel dan
   tidak ada jatuh ke blueprint pertama: slug tak dikenal =
   null, pemanggil menampilkan "tidak ditemukan/belum terbaca"
   jujur (checkout/dashboard/belajar/template). */
const catalogBlueprints = new Map<string, Blueprint>();
export interface CatalogBlueprintEntry {
  websiteSlug: string;
  name: string;
  category: string;
  imageUrl: string | null;
  bundleApp: string;
  featured: boolean;
  status?: string;
  visible?: boolean;
  active?: boolean;
  tagline?: string;
  margin?: string;
}
export function registerCatalogBlueprints(
  entries: CatalogBlueprintEntry[],
): void {
  for (const e of entries) {
    if (!e.websiteSlug || !e.name) continue;
    const prev = catalogBlueprints.get(e.websiteSlug);
    catalogBlueprints.set(e.websiteSlug, {
      slug: e.websiteSlug,
      title: e.name,
      category: e.category || prev?.category || "",
      tagline: e.tagline ?? prev?.tagline ?? "",
      img: e.imageUrl ?? prev?.img ?? "",
      imgAlt: e.name,
      margin: e.margin ?? prev?.margin ?? "",
      /* bundleApp string bebas katalog; kosong = tanpa aplikasi. */
      appName: e.bundleApp?.trim() ?? prev?.appName ?? "",
      featured: e.featured,
    });
  }
}
export const bySlug = (slug: string): Blueprint | null =>
  catalogBlueprints.get(slug) ?? null;

/* Label paket dari data katalog packages.<id>.label bila ada;
   label generik PACKAGES hanya cadangan aturan tampilan. */
export function packageName(
  id: PackageId,
  entry?: CatalogEntry | null | undefined,
): string {
  /* Label slot sumber resolusi (mis. blueprint_template yang
     labelnya ada di slot app_template berlabel template). */
  const resolved = entry ? resolvePackage(entry, id) : null;
  /* Label taksonomi seragam dari kunci (checkout/dashboard
     tidak ambigu, label bebas data tidak dipakai). Paket
     pesanan lama yang kini teresolusi menyatu tetap label
     taksonomi kuncinya sendiri. */
  if (entry && resolved?.available && resolved.key === id) {
    const taksonomi = packageOptionLabels(entry).get(id);
    if (taksonomi) return taksonomi;
  }
  return PACKAGES.find((p) => p.id === id)?.name ?? id;
}

export function statusLabel(s: Order["status"]): string {
  if (s === "terverifikasi") return "Terverifikasi";
  if (s === "ditolak") return "Ditolak";
  if (s === "dibatalkan") return "Dibatalkan";
  if (s === "menunggu_pembayaran") return "Menunggu pembayaran";
  return "Menunggu verifikasi";
}

/* Kunci progress kompatibilitas data lama: blueprint pertama
   memakai kunci bab<n>-<m> tanpa awalan, blueprint lain awalan
   v2- supaya tanda selesai template generik lama tidak ikut
   menandai checklist baru. Harus sama dengan progressItemKey
   server; mengubahnya membatalkan progress tersimpan. */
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
   satu poin checklist hanya sesudah SEMUA poin sebelumnya
   terverifikasi — poin bab sebelumnya DAN poin lebih awal dalam
   bab yang sama (poin dalam bab berurutan terkunci) — dan
   verifikasi hanya dari tombol di akhir modal detail checklist
   itu. Bab gratis (1–2 / paket gratis) materinya tetap terbuka
   dibaca — yang terkunci step checklist-nya dan bab berbayar
   berikutnya. Poin yang sudah terverifikasi tidak terkunci
   (tetap bisa dibuka/diedit/dibatalkan). Item worksheet Snack
   Box terhitung terverifikasi hanya bila ditandai selesai DAN kolom
   inti (*) tersimpan penuh — tanda selesai lama dengan data inti
   bolong tidak membuka step/bab berikutnya. Logika murni di
   lib/checklist-gate.ts, cerminan server verify_checklist. */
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
  const checklistCounts = chapters.map((c) => c.checklist.length);
  /* Poin prasyarat yang mengunci satu poin: poin belum
     terverifikasi paling awal sebelumnya (bab sebelumnya atau
     poin lebih awal bab yang sama); undefined = gerbang terbuka.
     Bab tanpa checklist tidak mengunci (sama dengan server). */
  const itemPrerequisite = (
    chapterIdx: number,
    itemIdx: number,
  ): ChecklistPoint | undefined =>
    checklistPrerequisite(checklistCounts, itemVerified, chapterIdx, itemIdx);
  const itemLocked = (chapterIdx: number, itemIdx: number): boolean =>
    isChecklistItemLocked(checklistCounts, itemVerified, chapterIdx, itemIdx);
  /* Bab prasyarat yang mengunci bab i: bab berisi poin belum
     terverifikasi paling awal sebelum i; undefined berarti
     gerbang checklist bab i terbuka. */
  const prerequisiteFor = (i: number): number | undefined =>
    itemPrerequisite(i, 0)?.chapter;
  const firstIncomplete = chapters.findIndex((c, i) =>
    c.checklist.some((_, j) => !itemVerified(i, j)),
  );
  return {
    doneSet,
    entries,
    itemVerified,
    itemPrerequisite,
    itemLocked,
    verifiedCounts,
    chapterFull,
    prerequisiteFor,
    firstIncomplete,
  };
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
  /* Resolusi paket yang boleh ditawarkan/dikirim: blueprint
     dimatikan (isShown) dan paket +Aplikasi bundleApp kosong
     tidak tersedia; paket template sebenarnya teresolusi ke
     blueprint_template (lib/package.ts). */
  const resolvedFor = (pkg: PackageId) =>
    isShown(entry) && entry
      ? resolvePackage(entry, pkg)
      : {
          requested: pkg,
          key: null,
          sourceKey: null,
          available: false,
          reason: "not_offered" as const,
        };
  const priceFor = (pkg: PackageId): number | null => {
    const resolved = resolvedFor(pkg);
    return resolved.available && resolved.sourceKey && entry
      ? entry.packages[resolved.sourceKey].price
      : null;
  };
  /* Saklar Gratis per paket: free=true + harga kosong. */
  const freeFor = (pkg: PackageId): boolean => {
    const resolved = resolvedFor(pkg);
    if (!resolved.available || !resolved.sourceKey || !entry) return false;
    const slot = entry.packages[resolved.sourceKey];
    return slot.free === true && !(slot.price ?? 0);
  };
  return { catalog, entry, priceFor, freeFor, resolvedFor };
}

export function catalogPriceLabel(
  catalog: ReturnType<typeof useCatalogEntry>["catalog"],
  entry: CatalogEntry | null,
  price: number | null,
  pkg?: PackageId,
): string {
  if (catalog.isPending) return "Memuat harga…";
  if (!catalog.data?.reachable) return "Harga belum terbaca";
  if (!isShown(entry) || !entry) return "Belum ditampilkan untuk dijual";
  if (pkg) {
    const resolved = resolvePackage(entry, pkg);
    if (!resolved.available) {
      return resolved.reason === "bundle_app_empty"
        ? "Paket aplikasi tidak tersedia"
        : "Harga belum diisi admin";
    }
    const slot = resolved.sourceKey
      ? entry.packages[resolved.sourceKey]
      : undefined;
    if (slot?.free === true && !(slot.price ?? 0)) return "Gratis";
  }
  if (price === null) return "Harga belum diisi admin";
  return rupiah(price);
}

/* Label paket terpilih yang sama dipakai kartu kiri detail, panel
   Pilih Paket, kartu kiri checkout, dan ringkasan pesanan — semuanya
   membaca state pkg yang sama, jadi tidak ada yang tertinggal statis. */
export function selectedPackageLabel(
  id: PackageId,
  b: Blueprint,
  entry?: CatalogEntry | null | undefined,
): string {
  const base = packageName(id, entry);
  const app = b.appName?.trim();
  /* Nama aplikasi kosong tidak bocor jadi "Aplikasi null";
     label data yang sudah menyebut aplikasi itu tidak digandakan. */
  return app && base.includes("Aplikasi") && !base.includes(app)
    ? base.replace("Aplikasi", `Aplikasi ${app}`)
    : base;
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
   set-nya berbeda mengikuti konteks tiap usaha dan datang dari
   CMS blueprint itu. Set lengkap terbuka sesudah
   pesanan paket blueprint_app_template terverifikasi di Control;
   dokumen pertama selalu terbuka sebagai contoh. Personalisasi nama
   usaha/WA/alamat/jam menggantikan placeholder di dokumen dan
   tersimpan di perangkat ini.

   Sesuaikan isi dokumen (permintaan pemilik 2026-12-11): yang
   diedit adalah SALINAN milik pengguna per akun+blueprint+dokumen
   (salinan akun tersimpan di server mengikuti Akun Kasol lewat
   api.saveTemplateEdit/resetTemplateEdit ke Edge Function
   ide-bisnis-learning, gerbang paket +SOP terverifikasi
   ditegakkan server dari pesanan Control; salinan lokal lama
   dimigrasikan sekali saat login bila server kosong) —
   dokumen master tidak pernah berubah untuk pengguna lain dan
   selalu bisa dikembalikan ke asli. Fitur edit ini DIKUTKAN paket
   +SOP (keputusan pemilik 2026-12-11, harga paket naik di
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

/* PIN kotak per digit (keputusan pemilik 2026-12-19 20:11 WIB,
   seragam se-ekosistem): masuk, daftar, dan ganti PIN tepat
   6 digit = selalu 6 kotak, tidak memanjang. PIN lama >6 digit
   tidak bisa dipakai masuk lagi dan harus reset PIN; percobaan
   digit ke-7 dilaporkan lewat onOverflow supaya form bisa
   menampilkan arahan reset yang spesifik. */
export function PinField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  onOverflow,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  onOverflow?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const boxesRef = useRef<Array<HTMLInputElement | null>>([]);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const pendingFocus = useRef<number | null>(null);
  /* Penanda tap celah terakhir (lihat listener dokumen di
     bawah): klik lanjutan hasil snap target ditelan sekali. */
  const gapTapRef = useRef<{ at: number; index: number } | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const boxCount = 6;
  /* Tap di celah antar kotak PIN tetap memfokuskan kotak digit
     berikutnya; tap kotak/tombol mata sendiri dibiarkan apa
     adanya. Listener-nya di dokumen (capture) dan keputusannya
     dari KOORDINAT pointerdown, bukan target/pembungkus:
     penyesuaian sentuh Chromium menggeser target tap celah 6px
     ke kotak terdekat — bahkan bisa ke elemen lain di belakang
     field/modal (temuan QA 2027-01-01) — jadi handler yang
     menempel di pembungkus tidak pernah jalan di HP dan digit
     berikutnya menimpa kotak yang salah diam-diam. Koordinat
     pointerdown tetap persis titik tap walau targetnya
     tersnap. elementFromPoint tidak bisa jadi penentu
     tunggal: ::after perluasan sentuh tombol kartu mewarisi
     z-index 90 aturan tooltip, jadi titik celah bisa terbaca
     elemen di belakang field/modal walau field yang terlihat
     teratas (terverifikasi Chromium 2027-01-01). Yang
     diperiksa tumpukan elementsFromPoint: isi pembungkus
     harus ada di tumpukan titik itu dan tidak ada penutup
     sungguhan di atasnya — elemen se-form di luar pembungkus
     atau overlay fixed/sticky (kepala halaman, toast, modal
     lain). Elemen halaman biasa di belakang yang bocor ke
     atas tumpukan lewat ::after itu diabaikan. Field hidden
     tidak bereaksi. preventDefault menahan event mouse
     lanjutan; klik lanjutannya ditelan penanda di listener
     klik capture sebelum mencapai target hasil snap. Tap
     bukan celah membersihkan penanda, jadi klik tap asli
     berikutnya tidak ikut tertelan. Dua PinField di satu form
     (PIN + Ulangi) masing-masing hanya bereaksi untuk celah
     pembungkusnya sendiri. */
  useEffect(() => {
    const focusGapBox = (index: number) => {
      const el =
        boxesRef.current[Math.max(0, Math.min(index, boxCount - 1))];
      el?.focus();
      try {
        el?.setSelectionRange(el.value.length, el.value.length);
      } catch {
        /* tipe input tanpa seleksi: abaikan */
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      if (e.pointerType === "mouse" && e.button !== 0) {
        gapTapRef.current = null;
        return;
      }
      const wrap = wrapRef.current;
      const boxes = boxesRef.current.filter(
        (el): el is HTMLInputElement => Boolean(el),
      );
      if (
        !wrap ||
        !boxes.length ||
        wrap.closest("[hidden]") ||
        (typeof wrap.checkVisibility === "function" &&
          !wrap.checkVisibility())
      ) {
        gapTapRef.current = null;
        return;
      }
      const stack = document.elementsFromPoint(e.clientX, e.clientY);
      const wrapIndex = stack.findIndex((el) => wrap.contains(el));
      const form = wrap.closest("form");
      const covered =
        wrapIndex < 0 ||
        stack.slice(0, wrapIndex).some((el) => {
          if (form && form.contains(el)) return true;
          const position = getComputedStyle(el).position;
          return position === "fixed" || position === "sticky";
        });
      if (covered) {
        gapTapRef.current = null;
        return;
      }
      const rects = boxes.map((el) => el.getBoundingClientRect());
      const row = rects[0];
      if (row.width <= 0 || row.height <= 0) {
        gapTapRef.current = null;
        return;
      }
      const inRowY = e.clientY >= row.top && e.clientY <= row.bottom;
      const inBox = rects.some(
        (r) => e.clientX >= r.left && e.clientX <= r.right,
      );
      /* Area mata termasuk perluasan sentuh ::after inset
         -3px: tap di situ tetap milik tombol mata. */
      const eye = wrap
        .querySelector(".pin-boxes-toggle")
        ?.getBoundingClientRect();
      const inEye = Boolean(
        eye &&
          e.clientX >= eye.left - 3 &&
          e.clientX <= eye.right + 3 &&
          e.clientY >= eye.top - 3 &&
          e.clientY <= eye.bottom + 3,
      );
      const wrapRect = wrap.getBoundingClientRect();
      const inWrapX =
        e.clientX >= wrapRect.left && e.clientX <= wrapRect.right;
      if (!inRowY || inBox || inEye || !inWrapX) {
        gapTapRef.current = null;
        return;
      }
      e.preventDefault();
      const index = Math.min(valueRef.current.length, boxCount - 1);
      gapTapRef.current = { at: Date.now(), index };
      focusGapBox(index);
    };
    const onClick = (e: MouseEvent) => {
      /* Klik lanjutan dari tap celah (targetnya tersnap ke
         kotak/mata/elemen di belakang) tidak boleh menggeser
         fokus, menoggle mata, atau menjalankan elemen hasil
         snap. Penanda hanya hidup bila tidak ada pointerdown
         lain di antaranya, jadi klik pointer pertama
         sesudahnya adalah klik lanjutannya; klik keyboard
         (detail 0) dibiarkan jalan. */
      const gap = gapTapRef.current;
      if (!gap) return;
      gapTapRef.current = null;
      if (e.detail <= 0 || Date.now() - gap.at > 700) return;
      e.preventDefault();
      e.stopPropagation();
      if (document.activeElement !== boxesRef.current[gap.index]) {
        focusGapBox(gap.index);
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("click", onClick, true);
    };
    // boxCount tetap 6; nilai terbaru dibaca lewat valueRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (pendingFocus.current === null) return;
    const i = pendingFocus.current;
    pendingFocus.current = null;
    focusBox(i);
  });
  const focusBox = (i: number) => {
    const el = boxesRef.current[Math.max(0, Math.min(i, boxCount - 1))];
    el?.focus();
    // Kursor di akhir kotak (bukan seleksi), supaya ketikan
    // berikutnya terbaca sebagai digit baru di kotak ini.
    try {
      el?.setSelectionRange(el.value.length, el.value.length);
    } catch {
      /* tipe input tanpa seleksi: abaikan */
    }
  };
  const setFrom = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return;
    if (index + digits.length > 6) onOverflow?.();
    const chars = value.split("");
    for (let k = 0; k < digits.length && index + k < 6; k += 1) {
      chars[index + k] = digits[k];
    }
    const next = chars.join("").slice(0, 6);
    pendingFocus.current = Math.min(
      index + digits.length,
      5,
      Math.max(5, next.length - 1),
    );
    onChange(next);
  };
  return (
    <>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div ref={wrapRef} className="custom-password pin-boxes-wrap">
        <div className="pin-boxes" role="group" aria-label={label}>
          {Array.from({ length: boxCount }, (_, i) => (
            <input
              key={i}
              ref={(el) => {
                boxesRef.current[i] = el;
              }}
              id={i === 0 ? id : `${id}-${i + 1}`}
              className="input pin-box"
              type={visible ? "text" : "password"}
              inputMode="numeric"
              autoComplete={i === 0 ? autoComplete : "off"}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-label={`${label} digit ${i + 1}`}
              value={value[i] ?? ""}
              onChange={(e) => setFrom(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Backspace") {
                  e.preventDefault();
                  if (value[i]) {
                    pendingFocus.current = i;
                    onChange(value.slice(0, i) + value.slice(i + 1));
                  } else if (i > 0) {
                    pendingFocus.current = i - 1;
                    onChange(value.slice(0, i - 1) + value.slice(i));
                  }
                } else if (e.key === "ArrowLeft" && i > 0) {
                  e.preventDefault();
                  focusBox(i - 1);
                } else if (e.key === "ArrowRight" && i < boxCount - 1) {
                  e.preventDefault();
                  focusBox(i + 1);
                }
              }}
              onPaste={(e) => {
                e.preventDefault();
                setFrom(i, e.clipboardData.getData("text"));
              }}
              onFocus={(e) => {
                try {
                  e.target.setSelectionRange(
                    e.target.value.length,
                    e.target.value.length,
                  );
                } catch {
                  /* abaikan */
                }
              }}
            />
          ))}
        </div>
        <button
          type="button"
          className="custom-password-toggle pin-boxes-toggle"
          aria-label={visible ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
          aria-pressed={visible}
          data-tooltip={visible ? "Sembunyikan" : "Tampilkan"}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 3l18 18" />
              <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 8.7 4.2 10 7a13.6 13.6 0 0 1-3.1 3.7M6.6 6.9A13.3 13.3 0 0 0 2 12c1.3 2.8 5 7 10 7 1.5 0 2.9-.4 4.1-1" />
              <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            </svg>
          ) : (
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
