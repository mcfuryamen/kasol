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
  catalogBlueprintIsFree,
  captureReferralAttribution,
  catalogEntryIsSellable,
  clearPaidContent,
  resolveReferralAttribution,
  type ApiResponse,
} from "./api";
import { TurnstileBox, useTurnstile } from "./turnstile";
import { LEGAL_PAGES, LegalPage, type LegalPageId } from "./legal";
import { ALL_FAQS, FAQ_CATEGORIES, HOME_FAQS } from "./faq";
import {
BLUEPRINTS,
allBlueprints,
blueprintBySlug,
blueprintImg,
cleanBlueprintImageUrl,
descriptionFor,
registerCatalogDescriptions,
registerCatalogEstimates,
registerCatalogImages,
registerDynamicBlueprints,
PACKAGES,
SELLABLE_PACKAGES,
applyCmsContent,
chapterCountFor,
checklistCountFor,
chapterRationaleFor,
estimateFor,
calcFor,
seoFor,
chaptersFor,
modalLabel,
worksheetFor,
rupiah,
type Blueprint,
type Chapter,
} from "./data";
import {
buildRecommendation,
parseNum,
type WsField,
} from "./snack-box-worksheet";
import { buildDimsumRecommendation } from "./dimsum-worksheet";
import { buildKopiRecommendation } from "./kopi-worksheet";
import {
chapterTemplateDocuments,
templateCountFor,
templatesFor,
type TemplateDocument,
} from "./blueprint-templates";
import { buildTemplatePdf } from "./template-pdf";
import {
  cleanDocTitle,
  cleanPlaceholderText,
  fillTemplateText,
  type TemplateProfile,
} from "./placeholder-text";
/* Logo PT Mesin Kasir Solo (file dari pemilik 2026-12-12): lingkaran
   oranye gradasi, sudut luar lingkaran transparan dari file aslinya,
   dipakai apa adanya sebagai branding header — warna tidak diubah
   mengikuti tema cyan-magenta. Turunan favicon/PWA di folder assets
   yang sama, dipasang lewat index.html + branding.ts. */
import kasirsoloLogo from "./assets/kasirsolo-logo";
/* Ilustrasi 3D kartu Blueprint Saya di beranda (permintaan +
   klarifikasi pemilik 2026-12-12): tiga isi paket dalam render clay
   3D — buku materi blueprint, HP aplikasi kasir KasirSolo (generik,
   tidak terpaku satu aplikasi bundle), dan dokumen SOP/template —
   latar indigo + glow cyan-magenta selaras tema N2, dibuat dengan
   media.generate_image dan disimpan sebagai aset milik artifact
   (blueprint-package-3d.webp). Sama untuk semua blueprint karena
   yang digambarkan isi paketnya, bukan jenis usahanya. */
import blueprintPackage3d from "./assets/blueprint-package-3d";
/* Avatar 3D Mentor AI halaman belajar (konsep disetujui pemilik
   2026-12-12): maskot clay oranye khas Kasol ber-headset magenta,
   mata cyan neon, memegang buku — dibuat media.generate_image,
   disimpan aset milik artifact (mentor-avatar.webp 512px). */
import mentorAvatar from "./assets/mentor-avatar";
/* Ilustrasi mitra kepala katalog, aset sama persis dengan preview
   artifact (ekspor builder 2026-12-14): anak laki-laki memegang
   HP, rantai tautan, buku blueprint terbuka. */
import catalogMitraArt from "./assets/catalog-mitra-art";

/* Batas kolom form (padanan skema aksi server preview; di beta
   ditegakkan ulang api.ts + Edge Function Control). */
const FIELDS = {
  registerAccount: { name: { maxLength: 80, required: true }, pin: { maxLength: 6, required: true } },
  loginAccount: { whatsapp: { maxLength: 20, required: true }, pin: { maxLength: 12, required: true } },
  kodeUniversal: { code: { maxLength: 40 } },
  createOrder: { note: { maxLength: 300 } },
  saveTemplateEdit: { content: { title: { maxLength: 200, required: true }, purpose: { maxLength: 1000 }, useWhen: { maxLength: 1000 }, sections: { heading: { maxLength: 200, required: true }, items: { maxLength: 2000 } } } },
  mentorAsk: { question: { maxLength: 800, required: true } },
};
async function fileToBase64(file: File): Promise<{ dataBase64: string; mimeType: string }> {
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { dataBase64: btoa(bin), mimeType: file.type };
}

type State = ApiResponse<typeof api, "getState">;
type Order = State["orders"][number];

/* Kode unik pembayaran 3 digit (keputusan pemilik 2026-12-13):
   nominal persis yang dibayar = harga paket sesudah diskon +
   kode unik dari server; nilai kode unik kembali ke saldo akun
   sesudah pembayaran terverifikasi. Pesanan lama tanpa kode:
   nominal bayarnya harga paket seperti sebelumnya. */
function payableOf(order: Order): number | null {
  return order.amount !== null && order.uniqueCode !== null
    ? order.amount + order.uniqueCode
    : (order.payableAmount ?? order.amount);
}
function uniqueCodeLabel(code: number): string {
  return String(code).padStart(3, "0");
}

type Account = NonNullable<State["account"]>;

const SESSION_KEY = "idebisnis-kasol-session";
/* Simpan sesi (perbaikan 2026-12-12): token sesi perangkat disimpan
   di DUA tempat — localStorage + cookie pihak pertama 7 hari —
   dan dibaca dari mana pun yang masih ada, lalu ditulis balik ke
   keduanya (saling menyembuhkan). Sebabnya: sesi terasa "tidak
   tersimpan" bila salah satu penyimpanan dibersihkan browser /
   tidak tersedia di konteks sematan, padahal sesi servernya masih
   hidup 7 hari. Cookie-nya bukan HttpOnly (ditulis klien, paparan
   sama seperti localStorage); tokennya buram dan hanya membuka
   sesi perangkat ini. Bentuk token server 64 heksa — nilai simpanan
   di luar bentuk itu diabaikan, bukan dikirim ke server. */
const SESSION_COOKIE = "idebisnis_kasol_session";
const SESSION_MAX_AGE_DAYS = 7;
/* Di beta sesi sebenarnya adalah sesi Supabase Auth browser
   (supabase.ts, tersimpan localStorage + cermin cookie); yang
   disimpan di sini hanya penanda "sudah masuk" dari api.ts
   (SESSION_MARKER) untuk query key + polling, bukan token.
   Penanda yang sama disimpan di localStorage + cookie 7 hari
   dan saling menyembuhkan seperti token preview. */
const isSessionToken = (value: string | null | undefined): value is string =>
  value === "akun-kasol";

function readSessionCookie(): string {
  try {
    for (const part of document.cookie.split(";")) {
      const [name, ...rest] = part.trim().split("=");
      if (name === SESSION_COOKIE) {
        const value = decodeURIComponent(rest.join("="));
        return isSessionToken(value) ? value : "";
      }
    }
  } catch {
    /* cookie tidak tersedia di konteks ini */
  }
  return "";
}

function writeSessionCookie(token: string) {
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = token
      ? `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${SESSION_MAX_AGE_DAYS * 24 * 60 * 60}; SameSite=Lax${secure}`
      : `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  } catch {
    /* cookie tidak tersedia di konteks ini */
  }
}

/** Token tersimpan dari penyimpanan mana pun yang masih memegangnya. */
function readStoredSessionToken(): string {
  let fromStorage = "";
  try {
    const value = window.localStorage.getItem(SESSION_KEY);
    if (isSessionToken(value)) fromStorage = value;
  } catch {
    /* localStorage tidak tersedia di konteks ini */
  }
  const token = fromStorage || readSessionCookie();
  /* Sembuhkan penyimpanan yang kosong/berbeda supaya kunjungan
     berikutnya tetap masuk walau salah satunya dibersihkan. */
  if (token) persistSessionToken(token);
  return token;
}

/** Tulis token ke kedua penyimpanan; kosong = hapus dari keduanya. */
function persistSessionToken(token: string) {
  try {
    if (token) window.localStorage.setItem(SESSION_KEY, token);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* localStorage tidak tersedia; cookie di bawah jadi sandaran */
  }
  writeSessionCookie(token);
}
type PackageId = (typeof PACKAGES)[number]["id"];
type View =
  | { name: "home"; anchor?: string }
  | { name: "catalog"; modal?: number; q?: string }
  | { name: "detail"; slug: string; pkg?: PackageId; tab?: "ringkasan" | "materi" | "template" }
  | { name: "learn"; slug: string; chapter?: number }
  | { name: "templates"; slug: string; doc?: string }
  | { name: "checkout"; slug: string; pkg: PackageId }
  | { name: "mine" }
  | { name: "faq" }
  | { name: "legal"; page: LegalPageId };

const bySlug = (slug: string): Blueprint =>
  blueprintBySlug(slug) ?? (BLUEPRINTS[0] as Blueprint);

/* Blueprint dinamis dari katalog Control (konsep artikel): entri
   berstatus tampil yang belum ada di BLUEPRINTS bawaan jadi kartu
   dari metadata katalog apa adanya. Angka yang tidak ada di
   katalog tampil "—" (tidak dikarang); materi/worksheet/SOP dari
   konten CMS tayang slug yang sama. */
function dynamicBlueprintFromCatalog(
  entry: ApiResponse<typeof api, "getCatalog">["entries"][number],
): Blueprint {
  const cleanName = cleanDocTitle(entry.name);
  const cleanDesc = entry.description ? cleanPlaceholderText(entry.description) : "";
  const mono = cleanName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "IB";
  const place =
    entry.place === "Dari rumah" || entry.place === "Keliling"
      ? entry.place
      : "Perlu tempat";
  return {
    slug: entry.websiteSlug,
    mono,
    tile: "t2",
    title: cleanName,
    category: cleanPlaceholderText(entry.category || "Lainnya"),
    tagline: cleanDesc || cleanName,
    desc: cleanDesc || cleanName,
    img: cleanBlueprintImageUrl(entry.imageUrl) ?? blueprintPackage3d,
    imgAlt: cleanName,
    modalMin: entry.estimate?.modalMin ?? 0,
    modalMax: entry.estimate?.modalMax ?? 0,
    margin: entry.estimate?.margin ? cleanPlaceholderText(entry.estimate.margin) : "—",
    bep: entry.estimate?.bep ? cleanPlaceholderText(entry.estimate.bep) : "—",
    bepLabel: entry.estimate?.bepLabel ? cleanPlaceholderText(entry.estimate.bepLabel) : "Estimasi di materi",
    balikModal: entry.estimate?.balikModal ? cleanPlaceholderText(entry.estimate.balikModal) : "—",
    tempat: place,
    waktuMulai: entry.estimate?.waktuMulai ? cleanPlaceholderText(entry.estimate.waktuMulai) : "—",
    appName: entry.bundleApp || "kaki5",
    appDesc: `Aplikasi bundle ${entry.bundleApp || "Kasol"} pendukung usaha ini.`,
    pelanggan: "—",
    produkInti: cleanName,
    kanal: "—",
    risiko: "—",
    alat: [],
    bahan: [],
    calc: { bahan: 0, kemasan: 0, lain: 0, harga: 0, targetHari: 0, tetapBulan: 0, modal: 0, satuan: "unit" },
  };
}

function packageName(id: PackageId): string {
  return PACKAGES.find((p) => p.id === id)?.name ?? id;
}

/* Blueprint tanpa aplikasi (keputusan pemilik 2026-12-13): harga
   paket aplikasi yang kosong (null/0) di katalog Control adalah
   penanda blueprint itu tidak dijual dengan aplikasi bundle —
   opsi paket aplikasinya tidak tampil di detail, checkout, kartu
   katalog, perbandingan, dan konteks Asisten; paket template tetap
   dijual berlabel "Blueprint + Template SOP" tanpa lisensi bundle.
   Harga template yang juga kosong menyisakan Blueprint Saja.
   Penandanya harga kosong itu sendiri, bukan daftar slug. Entri
   katalog yang belum terbaca/belum tampil bukan penanda: paket
   tetap tampil dengan label harga apa adanya seperti sebelumnya. */
type PackageCatalogEntry = {
  status: string;
  visible?: boolean | null;
  active?: boolean | null;
  packages: Record<
    PackageId,
    { price: number | null; free?: boolean | null }
  >;
} | null;

function isPackageHidden(
  entry: PackageCatalogEntry,
  id: PackageId,
): boolean {
  if (id === "blueprint") return false;
  if (!entry) return false;
  /* Entri ada tapi tidak lolos tiga status: paket aplikasi/
     template tidak ditawarkan. Entri belum terbaca bukan
     penanda (paket tetap tampil dengan label harga apa adanya). */
  if (!catalogEntryIsSellable(entry)) return true;
  const price = entry.packages[id].price;
  return price === null || price <= 0;
}

/* Paket template yang dijual blueprint ini: blueprint_template
   (tanpa aplikasi) bila harganya ada, selain itu
   blueprint_app_template. Kontrak package key kanonis. */
function templatePackageFor(entry: PackageCatalogEntry): PackageId {
  return entry && !isPackageHidden(entry, "blueprint_template")
    ? "blueprint_template"
    : "blueprint_app_template";
}
const isTemplatePkg = (id: string) =>
  id === "blueprint_template" || id === "blueprint_app_template";

function availablePackages(entry: PackageCatalogEntry) {
  return SELLABLE_PACKAGES.filter((pkg) => !isPackageHidden(entry, pkg.id));
}

/* Gratis = penanda eksplisit packages.blueprint.free=true +
   harga kosong + tiga status valid (catalogBlueprintIsFree di
   api.ts; fallback transisi dicabut sesudah backfill
   2026-12-14). Semua bab materi terbuka seperti pesanan
   terverifikasi, tanpa checkout. Harga kosong tanpa free=true
   = harga belum diatur, bukan gratis. */
function isFreeBlueprint(entry: PackageCatalogEntry): boolean {
  return catalogBlueprintIsFree(entry);
}

/* Harga termurah untuk urutan katalog default (gratis dulu, lalu
   termurah): gratis = 0, selain itu harga positif terkecil dari
   paket yang dijual; belum ada harga = paling belakang. */
function cheapestPrice(entry: PackageCatalogEntry): number {
  if (isFreeBlueprint(entry)) return 0;
  if (!catalogEntryIsSellable(entry)) return Number.POSITIVE_INFINITY;
  const prices = SELLABLE_PACKAGES.map((pkg) => entry.packages[pkg.id].price)
    .filter((price): price is number => price !== null && price > 0);
  return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
}

/* Paket terpilih yang ternyata tidak dijual untuk blueprint ini
   (mis. tautan checkout paket aplikasi untuk blueprint tanpa
   aplikasi) turun ke paket tersedia di bawahnya — tidak pernah
   naik ke paket yang lebih mahal diam-diam. */
function effectivePackage(
  entry: PackageCatalogEntry,
  requested: PackageId,
): PackageId {
  if (!isPackageHidden(entry, requested)) return requested;
  if (requested === "blueprint_app_template") {
    if (!isPackageHidden(entry, "blueprint_template"))
      return "blueprint_template";
    if (!isPackageHidden(entry, "blueprint_app")) return "blueprint_app";
  }
  if (
    requested === "blueprint_template" &&
    !isPackageHidden(entry, templatePackageFor(entry))
  )
    return "blueprint_app_template";
  return "blueprint";
}

function packageNameFor(
  entry: PackageCatalogEntry,
  id: PackageId,
): string {
  if (
    id === "blueprint_app_template" &&
    isPackageHidden(entry, "blueprint_app")
  )
    return "Blueprint + Template SOP";
  return packageName(id);
}

function statusLabel(
  s: Order["status"],
  cancelReason?: string | null,
): string {
  if (s === "terverifikasi") return "Terverifikasi";
  if (s === "ditolak") return "Ditolak";
  if (s === "dibatalkan")
    return cancelReason === "kedaluwarsa_otomatis"
      ? "Kedaluwarsa — buat pesanan baru"
      : "Dibatalkan";
  if (s === "menunggu_pembayaran") return "Menunggu pembayaran";
  return "Menunggu verifikasi";
}

/* "Bayar sebelum <tanggal jam>" dari expires_at server (48 jam);
   null untuk pesanan lama tanpa kolom itu. */
function payBeforeLabel(expiresAt: string | null): string | null {
  if (!expiresAt) return null;
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return null;
  return `Bayar sebelum ${date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

/* Kunci progress outline bab khusus per blueprint memakai awalan v2-
   supaya tanda selesai dari template generik 10 bab lama tidak ikut
   menandai checklist baru yang isinya berbeda. Snack Box tidak
   berubah strukturnya, kuncinya tetap bab<n>-<m>. Harus sama dengan
   progressItemKey di server/src/actions.ts. */
function progressItemKey(
  b: Blueprint,
  chapterIdx: number,
  itemIdx: number,
): string {
  const prefix = b.slug === "snack-box-rumahan" ? "" : "v2-";
  return `${prefix}bab${chapterIdx + 1}-${itemIdx + 1}`;
}

function progressPct(
  b: Blueprint,
  progress: State["progress"],
  worksheet: State["worksheet"],
): number {
  const chapters = chaptersFor(b);
  const total = chapters.reduce((n, c) => n + checklistCountFor(c), 0);
  const verified = checklistGate(b, progress, worksheet).verifiedCounts.reduce(
    (n, c) => n + c,
    0,
  );
  return total ? Math.round((verified / total) * 100) : 0;
}

/* Bab yang sedang dikerjakan = bab belum-penuh paling awal menurut
   gerbang checklist; kalau semua penuh, bab terakhir blueprint itu
   (jumlahnya dinamis per blueprint). */
function currentChapterNumber(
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
function checklistGate(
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
    const group = (worksheetFor(b)[chapterIdx] ?? []).find(
      (g) => g.checklistIndex === itemIdx,
    );
    return (group?.fields ?? [])
      .filter((field) => field.required)
      .every((field) => (entries[field.key] ?? "").trim());
  };
  /* Bab terkunci checklist-nya kosong di klien (lockdown isi
     berbayar), jumlahnya hanya metadata checklistCount. Hitung
     progress dari jumlah itu, bukan dari array checklist yang
     sedang kosong — kalau tidak, bab terkunci tidak pernah
     terhitung penuh dan progress pembeli hilang dari tampilan. */
  const verifiedCounts = chapters.map((c, i) => {
    const count = checklistCountFor(c);
    return Array.from({ length: count }, (_, j) => j).filter((j) =>
      itemVerified(i, j),
    ).length;
  });
  const chapterFull = chapters.map(
    (c, i) => checklistCountFor(c) > 0 && verifiedCounts[i] === checklistCountFor(c),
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

/* Persen kolom worksheet terisi (semua blueprint), dari draft isian
   yang sedang dibuka — kolom kosong tidak dihitung. */
function worksheetFilledPct(
  b: Blueprint,
  entries: Record<string, string>,
): number {
  const fields = Object.values(worksheetFor(b)).flatMap((groups) =>
    groups.flatMap((group) => group.fields),
  );
  if (fields.length === 0) return 0;
  const filled = fields.filter((field) => (entries[field.key] ?? "").trim()).length;
  return Math.round((filled / fields.length) * 100);
}

/* Hash routing, same screen names as the wireframe, so a refresh or a
   shared link stays on the current page instead of bouncing to Beranda. */
function viewToHash(v: View): string {
  switch (v.name) {
    case "home":
      return "#beranda";
    case "catalog":
      return "#katalog";
    case "detail":
      return v.tab && v.tab !== "ringkasan"
        ? v.pkg
          ? `#detail/${v.slug}/${v.pkg}/${v.tab}`
          : `#detail/${v.slug}/${v.tab}`
        : v.pkg
          ? `#detail/${v.slug}/${v.pkg}`
          : `#detail/${v.slug}`;
    case "learn":
      return `#belajar/${v.slug}`;
    case "templates":
      return v.doc ? `#template/${v.slug}/${v.doc}` : `#template/${v.slug}`;
    case "checkout":
      return `#checkout/${v.slug}/${v.pkg}`;
    case "mine":
      return "#blueprint-saya";
    case "faq":
      return "#faq";
    case "legal":
      return `#${v.page}`;
  }
}

/* Berbagi blueprint (keputusan pemilik 2026-12-12): tombol Bagikan
   ikon 1:1 di kanan tombol hati pada kartu katalog dan foto halaman
   detail membuka lembar berbagi custom. Tautan selalu menunjuk
   domain publik idebisnis.kasirsolo.com dengan rute hash detail
   blueprint itu — bukan alamat pratinjau yang sedang dibuka.
   Bagikan wajib Akun Kasol seperti favorit (keputusan pemilik
   2026-12-14): yang belum masuk diarahkan daftar dulu di lembar
   berbagi, sesudah masuk tautannya otomatis membawa kode
   referralnya (?ref=MKS-… sebelum hash). Kode dari tautan
   berbagi yang dibuka pengunjung ditangkap sekali saat aplikasi
   dimuat, disimpan di perangkat pengunjung, dan menjadi isi awal
   kolom kode referral checkout supaya pembelian dari tautan itu
   tercatat dengan kode pemilik tautan. */
const PUBLIC_SITE_URL = "https://idebisnis.kasirsolo.com";
const REFERRAL_STORAGE_KEY = "idebisnis-ref";
/* Atribusi referral otomatis (keputusan nobi 2026-12-14): pengunjung
   yang datang lewat tautan undangan (?ref=MKS-…) otomatis membawa
   kode pengundangnya sampai checkout — tanpa ketik manual. Atribusi
   berlaku 30 hari sejak klik terakhir; tautan undangan lain yang
   dibuka sesudahnya menggantikan yang lama (klik terakhir menang).
   Diskon 5% tetap hanya pembelian pertama, tetapi kode tetap
   tercatat pada pembelian berikutnya dalam masa atribusi supaya fee
   pemilik kode tetap jalan (ditegakkan server). Promo boleh ditumpuk
   dengan referral; pembeli diberi pilihan visual di checkout. */
const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface ReferralAttribution {
  code: string;
  capturedAt: number;
  expiresAt: number;
}

function shareUrlFor(slug: string, referralCode: string | null): string {
  const route = `#detail/${slug}`;
  return referralCode
    ? `${PUBLIC_SITE_URL}/?ref=${encodeURIComponent(referralCode)}${route}`
    : `${PUBLIC_SITE_URL}/${route}`;
}

function normalizeReferralCode(raw: string | null | undefined): string {
  const code = (raw ?? "").trim().toUpperCase();
  return /^[A-Z0-9-]{3,40}$/.test(code) ? code : "";
}

function parseReferralAttribution(
  raw: string | null,
  now: number,
): ReferralAttribution | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ReferralAttribution>;
    const code = normalizeReferralCode(parsed.code);
    const capturedAt = Number(parsed.capturedAt);
    const expiresAt = Number(parsed.expiresAt);
    if (!code || !Number.isFinite(capturedAt) || !Number.isFinite(expiresAt)) {
      return null;
    }
    if (expiresAt <= now || expiresAt - capturedAt > REFERRAL_TTL_MS) {
      return null;
    }
    return { code, capturedAt, expiresAt };
  } catch {
    /* Format lama: kode polos tanpa tanggal. Anggap baru tertangkap
       sekarang supaya masa 30 harinya mulai terhitung jujur dari
       migrasi ini, bukan berlaku selamanya seperti sebelumnya. */
    const code = normalizeReferralCode(raw);
    return code
      ? { code, capturedAt: now, expiresAt: now + REFERRAL_TTL_MS }
      : null;
  }
}

function readReferralCookie(): string | null {
  try {
    const hit = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${REFERRAL_STORAGE_KEY}=`));
    return hit ? decodeURIComponent(hit.slice(REFERRAL_STORAGE_KEY.length + 1)) : null;
  } catch {
    return null;
  }
}

function writeReferralAttribution(attr: ReferralAttribution | null): void {
  try {
    if (attr) {
      window.localStorage.setItem(REFERRAL_STORAGE_KEY, JSON.stringify(attr));
    } else {
      window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
    }
  } catch {
    /* penyimpanan atribusi best-effort */
  }
  try {
    /* Cookie pihak pertama 30 hari sebagai cermin localStorage,
       HOST-ONLY (tanpa Domain): atribusi tidak bocor terbaca
       subdomain lain; kode tetap terbawa lewat URL referral.
       Cookie lama ber-domain .kasirsolo.com dihapus sekali
       tulis supaya tidak tertinggal. */
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${REFERRAL_STORAGE_KEY}=; Max-Age=0; Path=/; Domain=.kasirsolo.com; SameSite=Lax${secure}`;
    document.cookie = attr
      ? `${REFERRAL_STORAGE_KEY}=${encodeURIComponent(JSON.stringify(attr))}; Max-Age=${Math.floor(REFERRAL_TTL_MS / 1000)}; Path=/; SameSite=Lax${secure}`
      : `${REFERRAL_STORAGE_KEY}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
  } catch {
    /* cookie atribusi best-effort */
  }
}

function readReferralAttribution(): ReferralAttribution | null {
  const now = Date.now();
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(REFERRAL_STORAGE_KEY);
  } catch {
    stored = null;
  }
  const candidates = [
    parseReferralAttribution(stored, now),
    parseReferralAttribution(readReferralCookie(), now),
  ].filter((a): a is ReferralAttribution => a !== null);
  if (candidates.length === 0) {
    if (stored) writeReferralAttribution(null);
    return null;
  }
  /* Klik terakhir menang: kandidat tertangkap paling baru dipakai,
     lalu kedua penyimpanan disamakan ke nilai itu. */
  const latest = candidates.sort((a, b) => b.capturedAt - a.capturedAt)[0] ?? null;
  writeReferralAttribution(latest);
  return latest;
}

function referralCodeFromUrl(): string {
  try {
    const fromSearch = new URLSearchParams(window.location.search).get("ref");
    if (fromSearch) return normalizeReferralCode(fromSearch);
    const hash = window.location.hash;
    const q = hash.indexOf("?");
    if (q >= 0) {
      return normalizeReferralCode(
        new URLSearchParams(hash.slice(q + 1)).get("ref"),
      );
    }
  } catch {
    /* abaikan URL yang tidak terbaca */
  }
  return "";
}

function captureReferralFromUrl(): ReferralAttribution | null {
  const code = referralCodeFromUrl();
  if (!code) return readReferralAttribution();
  const now = Date.now();
  const attr = { code, capturedAt: now, expiresAt: now + REFERRAL_TTL_MS };
  writeReferralAttribution(attr);
  /* Server ikut mencatat (klik terakhir menang, 30 hari) supaya
     atribusi selamat lintas perangkat sesudah daftar/login. */
  void captureReferralAttribution(code);
  return attr;
}

function isPackageId(v: string | undefined): v is PackageId {
  return PACKAGES.some((p) => p.id === v);
}

function hashToView(hash: string): View {
  const [head, arg, arg2, arg3] = hash.replace(/^#/, "").split("/");
  switch (head) {
    case "katalog":
      return { name: "catalog" };
    case "detail":
      /* Segmen "template" (dengan/tanpa paket di depannya) membuka
         tab Template di detail — pengganti anchor blok template
         lama yang sekarang hidup di panel tab itu. */
      return {
        name: "detail",
        slug: arg && /^[a-z0-9][a-z0-9-]{0,79}$/.test(arg) ? arg : "",
        pkg: isPackageId(arg2) ? arg2 : undefined,
        tab:
          arg2 === "template" || arg3 === "template"
            ? "template"
            : arg2 === "materi" || arg3 === "materi"
              ? "materi"
              : arg2 === "ringkasan" || arg3 === "ringkasan"
                ? "ringkasan"
                : undefined,
      };
    case "belajar":
      return { name: "learn", slug: arg && /^[a-z0-9][a-z0-9-]{0,79}$/.test(arg) ? arg : (BLUEPRINTS[0] as Blueprint).slug };
    case "template":
      return {
        name: "templates",
        slug: arg && /^[a-z0-9][a-z0-9-]{0,79}$/.test(arg) ? arg : "",
        doc: arg2 || undefined,
      };
    case "checkout":
      return {
        name: "checkout",
        slug: arg && /^[a-z0-9][a-z0-9-]{0,79}$/.test(arg) ? arg : "",
        pkg: isPackageId(arg2) ? arg2 : "blueprint_app",
      };
    case "faq":
      return { name: "faq" };
    case "syarat":
    case "refund":
    case "privasi":
      return { name: "legal", page: head };
    case "blueprint-saya":
    case "verifikasi":
      // Verifikasi pembayaran sekarang di Control; hash lama mendarat
      // di Blueprint Saya tempat status pesanan tampil.
      return { name: "mine" };
    default:
      return { name: "home" };
  }
}

/* Kalkulator HPP bukan halaman lagi: hash lama #kalkulator[/slug]
   dialihkan membuka modal kalkulator yang sama di atas halaman
   yang sedang dibuka, tanpa berpindah halaman. */
function calcHash(hash: string): { slug?: string } | null {
  const [head, arg] = hash.replace(/^#/, "").split("/");
  if (head !== "kalkulator") return null;
  return { slug: arg && /^[a-z0-9][a-z0-9-]{0,79}$/.test(arg) ? arg : undefined };
}

/* Scroll ke atas halaman. Yang benar-benar scroll di shell Muse bukan
   window, melainkan wadah root [data-generated-space-root]
   (position:fixed; overflow:auto di styles SDK) — window.scrollTo saja
   tidak menggerakkan apa pun, jadi wadahnya yang di-scroll, window
   tetap dipanggil sebagai cadangan. */
function scrollPageTop() {
  document
    .querySelector("[data-generated-space-root]")
    ?.scrollTo({ top: 0 });
  window.scrollTo({ top: 0 });
}

/* Posisi scroll halaman saat ini dari wadah yang benar-benar
   scroll (root shell Muse bila ada, selain itu window), dan
   pemulihannya — dipakai tumpukan riwayat internal supaya tombol
   kembali mendarat di posisi persis halaman sebelumnya dibuka,
   bukan selalu di atas/beranda (keputusan pemilik 2026-12-13). */
function pageScrollY(): number {
  const root = document.querySelector("[data-generated-space-root]");
  if (root && root.scrollTop > 0) return root.scrollTop;
  return window.scrollY || document.documentElement.scrollTop || 0;
}
function restorePageScroll(top: number) {
  document
    .querySelector("[data-generated-space-root]")
    ?.scrollTo({ top });
  window.scrollTo({ top });
}

/* State halaman yang bertahan selama sesi aplikasi (filter katalog,
   tab detail/Blueprint Saya, bab belajar, dokumen template, FAQ):
   komponen halaman lepas saat pindah halaman, jadi tanpa cache ini
   tombol kembali mendarat di halaman yang sama tetapi filter/tabnya
   reset. Cache modul (bukan localStorage) — segar lagi sesudah muat
   ulang penuh, dan isian form/PIN tidak ikut disimpan. Penanda
   "from*" mencatat nilai eksplisit yang membuka halaman itu
   (pencarian hero, tab/dokumen/bab dari tautan) supaya kembali ke
   halaman yang sama memakai state terakhir pengguna, sedangkan
   membuka dengan nilai eksplisit yang berbeda memulai dari nilai
   baru itu. */
const pageStateCache: {
  catalog: {
    q: string;
    modal: number;
    cat: string;
    home: boolean;
    freeOnly: boolean;
    page: number;
    fromQ?: string;
    fromModal?: number;
  } | null;
  detailTab: Record<string, { tab: "ringkasan" | "materi" | "template"; fromTab?: string }>;
  learnChapter: Record<string, { chapter: number; fromChapter?: number }>;
  templateDoc: Record<string, { docId: string; fromDoc?: string }>;
  mineTab: "milikku" | "favorit" | "referral";
  homeFaq: string | null;
  faq: { q: string; openFaq: string | null | undefined };
} = {
  catalog: null,
  detailTab: {},
  learnChapter: {},
  templateDoc: {},
  mineTab: "milikku",
  homeFaq: "faq-pdf",
  faq: { q: "", openFaq: undefined },
};

/* Akordeon (filter katalog + FAQ) menutup saat klik/sentuh di luar
   areanya (keputusan pemilik 2026-12-13): pointerdown di dokumen,
   klik di dalam area terbuka (opsi/jawaban/tombolnya sendiri)
   tidak menutup, pindah ke akordeon lain tetap jalan lewat klik
   tombolnya. */
function useCloseOnOutsidePointer(
  active: boolean,
  isInside: (target: EventTarget | null) => boolean,
  onClose: () => void,
) {
  const insideRef = useRef(isInside);
  insideRef.current = isInside;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!active) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!insideRef.current(event.target)) closeRef.current();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [active]);
}

type Theme = "light" | "dark";

export function App() {
  const [view, setView] = useState<View>(() =>
    typeof window === "undefined" ? { name: "home" } : hashToView(window.location.hash),
  );
  /* Modal Kalkulator HPP: bisa dipanggil dari halaman mana pun
     (nav/header, tombol Hitung HPP Sendiri di detail, CTA beranda,
     footer) tanpa berpindah halaman. Komponennya tetap terpasang
     supaya state/angka yang sudah diubah user tidak reset saat
     modal ditutup lalu dibuka lagi. */
  const [calcOpen, setCalcOpen] = useState<boolean>(
    () => typeof window !== "undefined" && calcHash(window.location.hash) !== null,
  );
  const [calcPreset, setCalcPreset] = useState<string | undefined>(() =>
    typeof window === "undefined" ? undefined : calcHash(window.location.hash)?.slug,
  );
  const openCalc = (slug?: string) => {
    setCalcPreset(slug);
    setCalcOpen(true);
  };
  const closeCalc = () => {
    setCalcOpen(false);
    // Hash lama #kalkulator dibersihkan supaya refresh tidak membuka
    // modal lagi; halaman di bawahnya tetap halaman yang sama.
    try {
      if (calcHash(window.location.hash)) {
        window.history.replaceState(null, "", viewToHash(view));
      }
    } catch {
      /* hash persistence is best-effort */
    }
  };
  /* Tema N2 neon cyan-magenta: terang adalah default saat buka web
     (keputusan pemilik 2026-12-14); pilihan toggle yang tersimpan
     di perangkat tetap dihormati. */
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return window.localStorage.getItem("idebisnis-theme") === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("idebisnis-theme", theme);
    } catch {
      /* theme persistence is best-effort */
    }
  }, [theme]);
  const [token, setTokenState] = useState<string>(() => readStoredSessionToken());
  const setToken = (next: string) => {
    /* Keluar: isi berbayar di memori dibuang seketika, tidak
       menunggu polling berikutnya. */
    if (!next) clearPaidContent();
    setTokenState(next);
    persistSessionToken(next);
  };
  /* Masuk/keluar di tab lain ikut berlaku di tab ini (peristiwa
     storage hanya datang dari tab lain, bukan tab sendiri). */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SESSION_KEY && e.key !== null) return;
      const next = isSessionToken(e.newValue) ? e.newValue : "";
      if (!next) clearPaidContent();
      setTokenState((current) => (current === next ? current : next));
      writeSessionCookie(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const state = useQuery({
    queryKey: ["state", token],
    queryFn: () => api.getState({ sessionToken: token }),
    /* Status pesanan diubah admin di Control; polling berkala supaya
       akses belajar terbuka sendiri sesudah terverifikasi tanpa
       pembeli harus memuat ulang halaman. */
    refetchInterval: token ? 30_000 : false,
  });
  /* Konten tayang Supabase CMS (aksi getCmsContent): di-polling
     berkala supaya pembaruan materi di CMS langsung tampil tanpa
     deploy dan tanpa memuat ulang halaman. Salinan terakhir yang
     berhasil dimuat disimpan di perangkat dan diterapkan sejak
     render pertama; bila CMS gagal dihubungi, versi tersimpan itu
     (atau konten bawaan) tetap tampil dengan pemberitahuan jujur
     di bawah header, bukan halaman kosong. Draft CMS tidak pernah
     dikirim server ke klien. */
  const cmsSignatureRef = useRef<string>("");
  const [, setCmsRenderTick] = useState(0);
  const applyCmsEntries = (
    entries: Parameters<typeof applyCmsContent>[0],
  ) => {
    try {
      const signature = applyCmsContent(entries);
      if (signature !== cmsSignatureRef.current) {
        cmsSignatureRef.current = signature;
        setCmsRenderTick((tick) => tick + 1);
      }
    } catch {
      /* Salinan perangkat rusak: abaikan, konten bawaan tampil. */
      try {
        window.localStorage.removeItem("idebisnis-cms-cache");
      } catch {
        /* cache cleanup is best-effort */
      }
    }
  };
  useState(() => {
    try {
      const raw = window.localStorage.getItem("idebisnis-cms-cache");
      const cached: unknown = raw ? JSON.parse(raw) : null;
      if (Array.isArray(cached)) {
        cmsSignatureRef.current = applyCmsContent(
          cached as Parameters<typeof applyCmsContent>[0],
        );
      }
    } catch {
      /* cache perangkat tidak terbaca: konten bawaan tampil */
    }
    return null;
  });
  const cms = useQuery({
    queryKey: ["cms-content"],
    queryFn: () => api.getCmsContent({}),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  useEffect(() => {
    if (!cms.data) return;
    if (cms.data.reachable) {
      applyCmsEntries(cms.data.entries);
      try {
        window.localStorage.setItem(
          "idebisnis-cms-cache",
          JSON.stringify(cms.data.entries),
        );
      } catch {
        /* cache perangkat best-effort (kuota/privat) */
      }
    } else if (cms.data.entries.length > 0) {
      /* Server menyajikan salinan cache terakhirnya. */
      applyCmsEntries(cms.data.entries);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cms.data]);
  const cmsUnavailable =
    cms.isError || (cms.data !== undefined && !cms.data.reachable);
  /* Katalog dinamis: entri Control tampil yang belum dikenal jadi
     blueprint tampil tanpa deploy (konsep artikel). */
  const catalogRoot = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const dynamicSignatureRef = useRef<string>("");
  useEffect(() => {
    if (!catalogRoot.data?.reachable) return;
    const dynamic = catalogRoot.data.entries
      .filter(
        (entry) =>
          catalogEntryIsSellable(entry) &&
          !BLUEPRINTS.some((b) => b.slug === entry.websiteSlug),
      )
      .map(dynamicBlueprintFromCatalog);
    /* Poster Supabase image_url katalog untuk semua blueprint
       (bawaan maupun dinamis) menang atas gambar lokal. */
    const imageSignature = registerCatalogImages(
      catalogRoot.data.entries
        .filter((entry) => catalogEntryIsSellable(entry))
        .map((entry) => ({
          slug: entry.websiteSlug,
          imageUrl: entry.imageUrl,
        })),
    );
    const descriptionSignature = registerCatalogDescriptions(
      catalogRoot.data.entries
        .filter((entry) => catalogEntryIsSellable(entry))
        .map((entry) => ({
          slug: entry.websiteSlug,
          description: entry.description,
        })),
    );
    const estimateSignature = registerCatalogEstimates(
      catalogRoot.data.entries
        .filter((entry) => catalogEntryIsSellable(entry))
        .map((entry) => ({ slug: entry.websiteSlug, estimate: entry.estimate })),
    );
    const signature = `${registerDynamicBlueprints(dynamic)}|${imageSignature}|${estimateSignature}|${descriptionSignature}`;
    if (signature !== dynamicSignatureRef.current) {
      dynamicSignatureRef.current = signature;
      setCmsRenderTick((tick) => tick + 1);
    }
  }, [catalogRoot.data]);
  /* Mode preview draft CMS hanya aktif di deployment preview yang
     menyetel IDE_BISNIS_CMS_DRAFT_PREVIEW; publik tidak pernah
     menerima entri draft dari server. */
  const cmsDraftPreview =
    cms.data?.previewDrafts === true &&
    cms.data.entries.some(
      (entry) => entry.status !== "tayang" && entry.status !== "tampil",
    );
  const account = state.data?.account ?? null;
  const orders = state.data?.orders ?? [];
  const progress = state.data?.progress ?? [];
  const worksheet = state.data?.worksheet ?? [];
  /* Salinan dokumen Template SOP yang disesuaikan akun ini
     (server, per akun+blueprint+dokumen; menyimpan hanya untuk
     pemilik paket +Template terverifikasi); salinan lama di
     localStorage perangkat tetap ditampilkan apa adanya. */
  const templateEdits = state.data?.templateEdits ?? [];
  /* Favorit blueprint milik akun yang sedang masuk (server, lewat
     getState.favorites); tanpa login daftar ini kosong. */
  const favoriteSlugs = state.data?.favorites ?? [];
  /* Ringkasan referral akun (server, lewat getState.referral):
     kode + tier fee bulanan per item (keputusan 2026-12-13) +
     angka penjualan/fee bila Control sudah mengembalikan
     datanya; tanpa login null. */
  const referralSummary = state.data?.referral ?? null;

  // Token tersimpan tapi sesi sudah tidak sah (kedaluwarsa/dicabut):
  // bersihkan supaya UI kembali ke keadaan belum masuk. Hanya dari
  // hasil ambil data yang sudah selesai untuk token ini — kegagalan
  // jaringan sesaat tidak menghapus sesi yang tersimpan.
  useEffect(() => {
    if (token && state.isSuccess && !state.isFetching && !state.data.account) {
      setToken("");
    }
    /* Sesi Supabase Auth masih hidup (mis. penanda perangkat
       terhapus tapi sesi tersimpan sembuh dari cookie): pulihkan
       penanda supaya polling + query key kembali normal. */
    if (!token && state.isSuccess && state.data.account) {
      setToken("akun-kasol");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, state.isSuccess, state.isFetching, state.data]);
  const activeSlugs = useMemo(() => {
    const slugs = new Set(
      orders.filter((o) => o.status === "terverifikasi").map((o) => o.blueprintSlug),
    );
    /* Blueprint gratis (harga Blueprint Saja kosong di katalog
       tampil) materinya terbuka semua seperti terverifikasi. */
    for (const entry of catalogRoot.data?.entries ?? []) {
      if (isFreeBlueprint(entry)) slugs.add(entry.websiteSlug);
    }
    return slugs;
  }, [orders, catalogRoot.data]);
  /* Isi lengkap dari server (lockdown isi berbayar): sesudah
     activeSlugs terbentuk dan akun ada, ambil getPaidContent
     tiap slug aktif SEKALI per akun, lalu render ulang supaya
     chaptersFor/templatesFor menampilkan isi lengkap. Logout /
     ganti akun membuang registri berbayar + daftar ambilnya.
     Penolakan entitlement (403/404) dibiarkan: preview publik
     tetap tampil. Gagal jaringan boleh dicoba lagi polling
     berikutnya. */
  const paidAccountRef = useRef<string>("");
  /* slug -> {sig, at, ok}: sig memuat level entitlement
     (materi saja vs +Template penuh + pesanan terverifikasi),
     jadi upgrade gratis->+Template mengambil ulang isi lengkap
     tanpa logout; penolakan/gagal boleh dicoba lagi sesudah
     jeda, bukan terkunci selamanya per akun. */
  const paidFetchedRef = useRef<
    Map<string, { sig: string; at: number; ok: boolean }>
  >(new Map());
  const accountKey = account
    ? `${account.referralCode}|${account.whatsappMasked}`
    : "";
  useEffect(() => {
    if (paidAccountRef.current !== accountKey) {
      paidAccountRef.current = accountKey;
      paidFetchedRef.current = new Map();
      clearPaidContent();
      setCmsRenderTick((tick) => tick + 1);
    }
    if (!account) return;
    for (const slug of activeSlugs) {
      const verified = orders.filter(
        (o) => o.blueprintSlug === slug && o.status === "terverifikasi",
      );
      const sig = [
        verified.some((o) => isTemplatePkg(o.package)) ? "template" : "materi",
        verified.map((o) => o.id).sort().join(","),
      ].join("|");
      const prev = paidFetchedRef.current.get(slug);
      if (prev && prev.sig === sig && (prev.ok || Date.now() - prev.at < 30_000)) {
        continue;
      }
      paidFetchedRef.current.set(slug, { sig, at: Date.now(), ok: false });
      api
        .getPaidContent({ sessionToken: token, blueprintSlug: slug })
        .then((result) => {
          if (paidAccountRef.current !== accountKey) return;
          paidFetchedRef.current.set(slug, {
            sig,
            at: Date.now(),
            ok: result.entitled,
          });
          if (result.entitled) setCmsRenderTick((tick) => tick + 1);
        })
        .catch(() => {
          /* Gagal sesaat: catat waktu gagal, polling berikutnya
             sesudah jeda mencoba lagi; preview publik tetap tampil. */
          if (paidAccountRef.current === accountKey) {
            paidFetchedRef.current.set(slug, { sig, at: Date.now(), ok: false });
          }
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountKey, activeSlugs, orders]);
  /* Atribusi referral server: sesudah login, resolve mengikat
     klik ?ref= perangkat ini ke akun dan mengembalikan kode
     aktifnya. Klik terakhir menang: salinan server yang lebih
     baru menggantikan cache lokal; yang lebih lama tidak. */
  const resolvedAccountRef = useRef<string>("");
  useEffect(() => {
    if (!account || resolvedAccountRef.current === accountKey) return;
    resolvedAccountRef.current = accountKey;
    void resolveReferralAttribution().then((server) => {
      if (!server || resolvedAccountRef.current !== accountKey) return;
      const local = readReferralAttribution();
      if (!local || server.capturedAt >= local.capturedAt) {
        writeReferralAttribution(server);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountKey]);
  /* Ajakan ganti PIN lemah (sinyal account-login disimpan
     KasolLogin di sessionStorage): banner sekali tampil per
     sesi tab, bisa ditutup. Alur ganti PIN sendiri belum ada —
     pesannya jujur mengarahkan hubungi admin. */
  const [weakPinNotice, setWeakPinNotice] = useState(false);
  useEffect(() => {
    try {
      if (account && window.sessionStorage.getItem("idebisnis-weak-pin")) {
        setWeakPinNotice(true);
      }
      if (!account) setWeakPinNotice(false);
    } catch {
      /* sessionStorage best-effort */
    }
  }, [accountKey]);
  const pendingSlugs = useMemo(
    () =>
      new Set(
        orders
          .filter(
            (o) =>
              o.status === "menunggu_pembayaran" ||
              o.status === "menunggu_verifikasi",
          )
          .map((o) => o.blueprintSlug),
      ),
    [orders],
  );
  /* Perpustakaan Template SOP terbuka penuh hanya untuk blueprint
     yang pesanan paket blueprint_app_template-nya terverifikasi di
     Control; sebelum itu dokumen pertama tiap blueprint terbuka
     sebagai contoh. */
  const templateSlugs = useMemo(
    () =>
      new Set(
        orders
          .filter(
            (o) =>
              o.status === "terverifikasi" &&
              isTemplatePkg(o.package),
          )
          .map((o) => o.blueprintSlug),
      ),
    [orders],
  );
  const pendingTemplateSlugs = useMemo(
    () =>
      new Set(
        orders
          .filter(
            (o) =>
              (o.status === "menunggu_pembayaran" ||
                o.status === "menunggu_verifikasi") &&
              isTemplatePkg(o.package),
          )
          .map((o) => o.blueprintSlug),
      ),
    [orders],
  );

  /* Riwayat halaman internal (keputusan pemilik 2026-12-13):
     tombol kembali di semua halaman kembali ke halaman sebelumnya
     yang benar-benar dibuka pengguna — Beranda→detail→Beranda,
     Katalog→detail→Katalog, detail→checkout→detail,
     form daftar→Syarat→form masuk/daftar — bukan tujuan tetap.
     Setiap go() ke halaman lain menumpuk halaman asal; goBack()
     mengambil tumpukan teratas, dan mendarat langsung dari tautan
     luar (tumpukan kosong) jatuh aman ke halaman induknya.
     Tombol back/forward browser (hashchange) menjaga tumpukan
     yang sama tetap sinkron. */
  const viewStackRef = useRef<{ view: View; scrollY: number }[]>([]);
  const viewRef = useRef<View>(view);
  /* Scroll yang harus dipulihkan sesudah halaman tujuan ter-render
     (tombol kembali / back browser); null = halaman baru, ke atas. */
  const pendingScrollRef = useRef<number | null>(null);
  const navigate = (v: View, push: boolean, restoreScrollY?: number) => {
    const cur = viewRef.current;
    if (push && viewToHash(v) !== viewToHash(cur)) {
      viewStackRef.current = [
        ...viewStackRef.current.slice(-49),
        { view: cur, scrollY: pageScrollY() },
      ];
    }
    pendingScrollRef.current = restoreScrollY ?? null;
    viewRef.current = v;
    setView(v);
    const hash = viewToHash(v);
    if (window.location.hash !== hash) {
      try {
        window.location.hash = hash;
      } catch {
        /* hash is best-effort */
      }
    }
    if (v.name === "home" && v.anchor && restoreScrollY === undefined) {
      window.setTimeout(() => {
        document.getElementById(v.anchor as string)?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    }
    /* Selain lompat anchor yang memang dituju, scroll ke atas diatur
       effect di bawah setiap view berganti. */
  };
  const go = (v: View) => navigate(v, true);
  const goBack = (fallback: View) => {
    const stack = viewStackRef.current;
    const prev = stack[stack.length - 1];
    if (prev) {
      viewStackRef.current = stack.slice(0, -1);
      navigate(prev.view, false, prev.scrollY);
    } else {
      /* Mendarat langsung dari tautan luar: tumpukan kosong, jatuh
         aman ke halaman induknya. */
      navigate(fallback, false);
    }
  };

  /* Setiap berpindah halaman otomatis scroll ke atas — termasuk lewat
     tombol back/forward browser (hashchange) yang tidak melewati go().
     scrollRestoration manual supaya browser tidak mengembalikan posisi
     scroll lama sesudahnya. Satu-satunya pengecualian: lompat anchor
     di beranda (mis. FAQ), yang memang menuju bagian itu. */
  useEffect(() => {
    try {
      window.history.scrollRestoration = "manual";
    } catch {
      /* scroll restoration is best-effort */
    }
    if (view.name === "home" && view.anchor && pendingScrollRef.current === null)
      return;
    const restore = pendingScrollRef.current;
    pendingScrollRef.current = null;
    if (restore !== null && restore > 0) {
      /* Kembali ke halaman sebelumnya: posisi scroll persis saat
         halaman itu ditinggalkan. Diulang sesudah frame berikutnya
         + jeda singkat karena konten (gambar/kartu katalog) bisa
         baru selesai layout sesudah render pertama. */
      restorePageScroll(restore);
      window.requestAnimationFrame(() => restorePageScroll(restore));
      const timer = window.setTimeout(() => restorePageScroll(restore), 90);
      return () => window.clearTimeout(timer);
    }
    scrollPageTop();
    window.requestAnimationFrame(scrollPageTop);
  }, [view]);

  useEffect(() => {
    const onHash = () => {
      const calc = calcHash(window.location.hash);
      if (calc) {
        setCalcPreset(calc.slug);
        setCalcOpen(true);
        return;
      }
      setCalcOpen(false);
      const cur = viewRef.current;
      const next = hashToView(window.location.hash);
      if (viewToHash(next) === viewToHash(cur)) return;
      const stack = viewStackRef.current;
      const top = stack[stack.length - 1];
      if (top && viewToHash(top.view) === viewToHash(next)) {
        /* Back browser ke halaman asal: tumpukan ikut mundur dan
           scroll halaman asal dipulihkan seperti tombol kembali. */
        viewStackRef.current = stack.slice(0, -1);
        pendingScrollRef.current = top.scrollY;
      } else {
        /* Forward browser / hash diubah manual: halaman asal
           ditumpuk supaya tombol kembali tetap ke sana. */
        viewStackRef.current = [
          ...stack.slice(-49),
          { view: cur, scrollY: pageScrollY() },
        ];
        pendingScrollRef.current = null;
      }
      viewRef.current = next;
      setView(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  /* Pilihan paket dinamis per blueprint: klik user di detail langsung
     jadi paket terpilih, dan pilihan yang sama terbawa ke preview,
     checkout, dan balik lagi ke detail (tidak reset ke default). */
  const [pkgBySlug, setPkgBySlug] = useState<Record<string, PackageId>>({});
  const pkgFor = (slug: string, fromView?: PackageId): PackageId =>
    effectivePackage(
      catalogRoot.data?.entries.find((e) => e.websiteSlug === slug) ?? null,
      pkgBySlug[slug] ?? fromView ?? "blueprint_app",
    );
  /* Modul perbandingan blueprint (keputusan pemilik 2026-12-11):
     maks 3 blueprint dipilih dari tombol Bandingkan di kartu katalog
     (dan kartu unggulan beranda, komponen kartu yang sama); pilihan
     disimpan di perangkat supaya bertahan saat pindah
     katalog/detail dan kembali, tray melayang + tabel perbandingan
     membaca state yang sama. Memilih blueprint ke-4 ditolak dengan
     toast custom, bukan diam-diam mengganti pilihan lama. */
  const [compareSlugs, setCompareSlugs] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem("idebisnis-compare");
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (s): s is string =>
            typeof s === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(s),
        )
        .filter((s, i, arr) => arr.indexOf(s) === i)
        .slice(0, 3);
    } catch {
      return [];
    }
  });
  const [compareOpen, setCompareOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    try {
      window.localStorage.setItem("idebisnis-compare", JSON.stringify(compareSlugs));
    } catch {
      /* compare persistence is best-effort */
    }
  }, [compareSlugs]);
  const showNotice = (message: string) => {
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4500);
  };
  const toggleCompare = (slug: string) => {
    if (compareSlugs.includes(slug)) {
      setCompareSlugs(compareSlugs.filter((s) => s !== slug));
      return;
    }
    if (compareSlugs.length >= 3) {
      showNotice(
        "Maksimal 3 blueprint untuk dibandingkan. Hapus salah satu pilihan dulu, baru pilih blueprint lain.",
      );
      return;
    }
    setCompareSlugs([...compareSlugs, slug]);
  };
  const removeCompare = (slug: string) =>
    setCompareSlugs(compareSlugs.filter((s) => s !== slug));
  const clearCompare = () => {
    setCompareSlugs([]);
    setCompareOpen(false);
  };
  /* Favorit blueprint (keputusan pemilik 2026-12-12): tombol hati
     1:1 di kartu katalog (termasuk kartu unggulan beranda, komponen
     yang sama) WAJIB login Akun Kasol dulu — klik saat belum masuk
     membuka modal masuk, dan sesudah masuk blueprint itu otomatis
     ditambahkan. Favorit tersimpan per akun di server (tabel
     favorites lewat toggleFavorite/getState) dan tampil di
     dashboard Blueprint Saya, bukan lagi di localStorage perangkat;
     favorit perangkat lama tidak dimigrasikan ke akun mana pun dan
     kuncinya dibersihkan supaya tidak membingungkan. */
  const queryClient = useQueryClient();
  useEffect(() => {
    try {
      window.localStorage.removeItem("idebisnis-favorites");
    } catch {
      /* legacy favorite cleanup is best-effort */
    }
  }, []);
  type FavoriteTarget = { slug: string; favorite: boolean };
  /* Target modal masuk karena klik favorit saat belum login. */
  const [favoriteLoginTarget, setFavoriteLoginTarget] =
    useState<FavoriteTarget | null>(null);
  /* Favorit yang menunggu akun terbaca sesudah masuk dari modal,
     lalu diterapkan otomatis oleh effect di bawah. */
  const [pendingFavorite, setPendingFavorite] =
    useState<FavoriteTarget | null>(null);
  const favoriteMutation = useMutation({
    mutationFn: (target: FavoriteTarget) =>
      api.toggleFavorite({
        sessionToken: token,
        blueprintSlug: target.slug,
        favorite: target.favorite,
      }),
    onMutate: async (target) => {
      await queryClient.cancelQueries({ queryKey: ["state", token] });
      const previous = queryClient.getQueryData<State>(["state", token]);
      if (previous) {
        queryClient.setQueryData<State>(["state", token], {
          ...previous,
          favorites: target.favorite
            ? [target.slug, ...previous.favorites.filter((s) => s !== target.slug)]
            : previous.favorites.filter((s) => s !== target.slug),
        });
      }
      return { previous };
    },
    onSuccess: (res, target) => {
      const current = queryClient.getQueryData<State>(["state", token]);
      if (current) {
        queryClient.setQueryData<State>(["state", token], {
          ...current,
          favorites: res.favorites,
        });
      }
      showNotice(
        target.favorite
          ? `${bySlug(target.slug).title} ditambahkan ke favorit — tersimpan di Blueprint Saya.`
          : `${bySlug(target.slug).title} dihapus dari favorit.`,
      );
    },
    onError: (e, target, context) => {
      if (context?.previous) {
        queryClient.setQueryData<State>(["state", token], context.previous);
      }
      const message =
        e instanceof Error
          ? e.message
          : "Favorit gagal disimpan. Coba lagi sebentar ya.";
      if (message.includes("Sesi habis")) {
        /* Sesi kedaluwarsa di tengah klik: minta masuk lagi, target
           favoritnya diterapkan sesudah masuk seperti klik awal. */
        setFavoriteLoginTarget(target);
      } else {
        showNotice(message);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
  });
  const toggleFavorite = (slug: string) => {
    const target: FavoriteTarget = {
      slug,
      favorite: !favoriteSlugs.includes(slug),
    };
    if (!account) {
      setFavoriteLoginTarget(target);
      return;
    }
    /* Klik beruntun pada hati yang sama saat simpan berjalan diabaikan
       supaya urutan simpan ke server tidak saling menimpa. */
    if (
      favoriteMutation.isPending &&
      favoriteMutation.variables?.slug === slug
    ) {
      return;
    }
    favoriteMutation.mutate(target);
  };
  useEffect(() => {
    if (!account || !pendingFavorite) return;
    const target = pendingFavorite;
    setPendingFavorite(null);
    favoriteMutation.mutate(target);
    // favoriteMutation berubah tiap render; effect ini hanya jalan
    // saat akun terbaca / target pending berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, pendingFavorite]);
  /* Berbagi blueprint: slug yang sedang dibuka lembar baginya
     (ShareModal di akar aplikasi, sama seperti modal masuk
     favorit). Kode referral dibaca dari akun yang sedang masuk
     saat modal dirender — belum masuk diarahkan daftar dulu di
     lembar itu, sesudah masuk tautan berkode langsung tampil. */
  const [shareTarget, setShareTarget] = useState<string | null>(null);
  const openShare = (slug: string) => setShareTarget(slug);
  /* Keadaan aktif Bagikan seperti favorit aktif (keputusan pemilik
     2026-12-14): sesudah tautan blueprint dibagikan/disalin,
     tombol Bagikan kartu katalog + foto detail tampil terisi
     berwarna. Ini keadaan sesi tampilan saja (state aplikasi,
     bukan server/localStorage) karena belum ada data server untuk
     riwayat berbagi — muat ulang penuh kembali netral, dan tidak
     ada data/endpoint baru yang dikarang untuk itu. */
  const [sharedSlugs, setSharedSlugs] = useState<string[]>([]);
  const markShared = (slug: string) =>
    setSharedSlugs((prev) => (prev.includes(slug) ? prev : [...prev, slug]));
  /* Tangkap kode referral dari tautan berbagi yang dibuka
     pengunjung (?ref=…): bentuknya divalidasi longgar mengikuti
     pola kode MKS-…, lalu disimpan di perangkat supaya tetap
     terbawa sampai checkout walau pengunjung berpindah halaman
     dulu. Tautan tanpa kode tidak menghapus kode yang sudah
     tertangkap sebelumnya. */
  useEffect(() => {
    /* Klik terakhir menang: setiap tautan undangan yang dibuka
       menggantikan atribusi lama dan mengulang masa 30 harinya.
       Tautan tanpa kode tidak menghapus atribusi yang masih hidup. */
    captureReferralFromUrl();
    const onNavigate = () => captureReferralFromUrl();
    window.addEventListener("hashchange", onNavigate);
    window.addEventListener("popstate", onNavigate);
    return () => {
      window.removeEventListener("hashchange", onNavigate);
      window.removeEventListener("popstate", onNavigate);
    };
  }, []);

  const choosePkg = (slug: string, pkg: PackageId) => {
    setPkgBySlug((cur) => (cur[slug] === pkg ? cur : { ...cur, [slug]: pkg }));
    /* Riwayat internal ikut paket terakhir supaya tombol kembali
       mendarat di detail/checkout dengan paket yang sama. */
    if (
      (viewRef.current.name === "detail" ||
        viewRef.current.name === "checkout") &&
      viewRef.current.slug === slug
    ) {
      viewRef.current = { ...viewRef.current, pkg };
    }
    // Hash ikut pilihan terakhir (replaceState, tanpa hashchange) supaya
    // refresh di detail/checkout mempertahankan paket terpilih user.
    try {
      if (view.name === "detail" || view.name === "checkout") {
        window.history.replaceState(null, "", `#${view.name}/${slug}/${pkg}`);
      }
    } catch {
      /* hash persistence is best-effort */
    }
  };

  /* Halaman login (keputusan pemilik 2026-12-13): belum masuk di
     Blueprint Saya hanya menampilkan kartu Masuk/Daftar terpusat
     di tengah layar — header, footer, banner, baki banding, dan
     tombol Asisten disembunyikan. Sesudah masuk dashboard tampil
     seperti biasa. */
  const isLoginPage =
    view.name === "mine" && !account && !state.isPending && !state.error;
  /* FAB Kalkulator hanya di halaman blueprint yang sedang dibuka
     (detail/belajar/template/checkout): kliknya membuka kalkulator
     HPP blueprint itu. Halaman tanpa blueprint tidak menampilkan
     FAB kalkulator kosong yang menyesatkan. */
  const calcFabSlug =
    view.name === "detail" ||
    view.name === "learn" ||
    view.name === "templates" ||
    view.name === "checkout"
      ? view.slug
      : null;
  /* Slug tak dikenal TIDAK jatuh ke Snack Box (audit 2026-12-15):
     detail/belajar/template/checkout hanya untuk blueprint
     bawaan, entri katalog tayang, konten CMS tayang, atau
     pesanan akun ini. Selain itu halaman tidak ditemukan;
     katalog yang belum termuat = memuat, bukan blueprint salah. */
  const slugView =
    view.name === "detail" || view.name === "learn" ||
    view.name === "templates" || view.name === "checkout"
      ? view.slug
      : null;
  const slugKnown = slugView !== null && slugView !== "" && Boolean(
    BLUEPRINTS.some((b) => b.slug === slugView) ||
    catalogRoot.data?.entries.some(
      (e) => e.websiteSlug === slugView && catalogEntryIsSellable(e),
    ) ||
    cms.data?.entries.some(
      (e) => e.slug === slugView &&
        (e.status === "tayang" || e.status === "tampil"),
    ) ||
    orders.some((o) => o.blueprintSlug === slugView),
  );
  const slugResolving = slugView !== null && !slugKnown &&
    (catalogRoot.isPending || cms.isPending);

  return (
    <div className={`min-h-screen${compareSlugs.length > 0 && !isLoginPage ? " has-compare-tray" : ""}${view.name === "detail" ? " has-detail-cta" : ""}${calcFabSlug && !isLoginPage ? " has-calc-fab" : ""}${isLoginPage ? " is-login-page" : ""}`}>
      <div className="wrap">
        <div className="site-frame">
          {!isLoginPage && (
          <Header
            view={view}
            go={go}
            account={account}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          />
          )}
          {!isLoginPage && cmsDraftPreview && (
            <div className="cms-stale-banner" role="status">
              <span>
                Mode preview CMS: draft yang belum tayang ikut tampil
                di preview ini. Publik hanya melihat yang tayang.
              </span>
            </div>
          )}
          {!isLoginPage && cmsUnavailable && (
            <div className="cms-stale-banner" role="status">
              <span>
                Konten terbaru belum bisa dimuat. Yang tampil versi
                tersimpan terakhir.
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => cms.refetch()}
                aria-label="Coba muat ulang konten terbaru"
              >
                Coba lagi
              </button>
            </div>
          )}
          {weakPinNotice && account && (
            <div className="cms-stale-banner" role="alert">
              <span>
                PIN Akun Kasolmu terlalu mudah ditebak. Demi keamanan,
                ganti PIN-mu ya — hubungi admin KasirSolo untuk
                dibantu menggantinya.
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setWeakPinNotice(false);
                  try {
                    window.sessionStorage.removeItem("idebisnis-weak-pin");
                  } catch {
                    /* best-effort */
                  }
                }}
              >
                Mengerti
              </button>
            </div>
          )}
          <main key={`${view.name}-${"slug" in view ? view.slug : ""}`} className="screen-anim">
            {state.isPending ? (
              <PageSkeleton />
            ) : state.error ? (
              <div className="section" style={{ textAlign: "center" }}>
                <p style={{ color: "var(--muted)" }}>Data gagal dimuat.</p>
                <button
                  type="button"
                  onClick={() => state.refetch()}
                  className="btn btn-deep"
                  style={{ marginTop: 12 }}
                >
                  Coba lagi
                </button>
              </div>
            ) : slugView !== null && !slugKnown ? (
              slugResolving ? (
                <PageSkeleton />
              ) : (
                <div className="section" style={{ textAlign: "center" }}>
                  <h3 className="sec">Blueprint tidak ditemukan</h3>
                  <p style={{ color: "var(--muted)" }}>
                    Tautan ini tidak menunjuk blueprint yang tayang.
                    Periksa lagi tautannya, atau pilih blueprint dari katalog.
                  </p>
                  <button
                    type="button"
                    onClick={() => go({ name: "catalog" })}
                    className="btn btn-deep"
                    style={{ marginTop: 12 }}
                  >
                    Lihat Katalog
                  </button>
                </div>
              )
            ) : view.name === "home" ? (
              <Home go={go} onOpenCalc={() => openCalc()} account={account} orders={orders} activeSlugs={activeSlugs} compareSlugs={compareSlugs} onToggleCompare={toggleCompare} favoriteSlugs={favoriteSlugs} onToggleFavorite={toggleFavorite} sharedSlugs={sharedSlugs} onShare={openShare} />
            ) : view.name === "catalog" ? (
              <Catalog
                go={go}
                account={account}
                activeSlugs={activeSlugs}
                pendingSlugs={pendingSlugs}
                initialModal={view.modal}
                initialQ={view.q}
                compareSlugs={compareSlugs}
                onToggleCompare={toggleCompare}
                favoriteSlugs={favoriteSlugs}
                onToggleFavorite={toggleFavorite}
                sharedSlugs={sharedSlugs}
                onShare={openShare}
              />
            ) : view.name === "detail" ? (
              <Detail
                key={view.slug}
                b={bySlug(view.slug)}
                initialTab={view.tab}
                pkg={pkgFor(view.slug, view.pkg)}
                onPkgChange={(pkg) => choosePkg(view.slug, pkg)}
                go={go}
                goBack={goBack}
                onOpenCalc={openCalc}
                active={activeSlugs.has(view.slug)}
                pending={pendingSlugs.has(view.slug)}
                templateActive={templateSlugs.has(view.slug)}
                pendingTemplate={pendingTemplateSlugs.has(view.slug)}
                progress={progress}
                worksheet={worksheet}
                templateEdits={templateEdits}
                favorite={favoriteSlugs.includes(view.slug)}
                favoriteNeedsLogin={!account}
                onToggleFavorite={toggleFavorite}
                shared={sharedSlugs.includes(view.slug)}
                shareNeedsLogin={!account}
                onShare={openShare}
              />
            ) : view.name === "learn" ? (
              <Learn
                b={bySlug(view.slug)}
                go={go}
                goBack={goBack}
                account={account}
                token={token}
                active={activeSlugs.has(view.slug)}
                pending={pendingSlugs.has(view.slug)}
                progress={progress}
                worksheet={worksheet}
                templateActive={templateSlugs.has(view.slug)}
                pkg={pkgFor(view.slug)}
                initialChapter={view.chapter}
              />
            ) : view.name === "templates" ? (
              <TemplateLibrary
                b={bySlug(view.slug)}
                go={go}
                goBack={goBack}
                account={account}
                token={token}
                templateActive={templateSlugs.has(view.slug)}
                pendingTemplate={pendingTemplateSlugs.has(view.slug)}
                initialDocId={view.doc}
                templateEdits={templateEdits}
              />
            ) : view.name === "checkout" ? (
              <Checkout
                b={bySlug(view.slug)}
                pkg={pkgFor(view.slug, view.pkg)}
                go={go}
                goBack={goBack}
                account={account}
                token={token}
                onAuth={setToken}
              />
            ) : view.name === "faq" ? (
              <FaqPage go={go} goBack={goBack} />
            ) : view.name === "legal" ? (
              <LegalPage
                page={view.page}
                onBack={() => goBack({ name: "home" })}
                onNavigate={(page) => go({ name: "legal", page })}
              />
            ) : view.name === "mine" ? (
              <Mine
                go={go}
                account={account}
                token={token}
                onAuth={setToken}
                orders={orders}
                ordersError={state.data?.ordersError ?? null}
                ordersErrorKind={state.data?.ordersErrorKind ?? null}
                onRetryOrders={() => state.refetch()}
                progress={progress}
                worksheet={worksheet}
                favoriteSlugs={favoriteSlugs}
                onToggleFavorite={toggleFavorite}
                referral={referralSummary}
                accountBalance={state.data?.accountBalance ?? null}
              />
            ) : null}
          </main>
          {!isLoginPage && (
          <footer className="foot">
            {/* Footer mengalir biasa di akhir halaman (tidak
                fixed/sticky): identitas penjual kembali ke footer
                bersama FAQ + legal, tanpa CTA WhatsApp. */}
            <span className="foot-identity">IdeBisnis by KasirSolo, PT Mesin Kasir Solo, Solo–Sukoharjo</span>
            <span className="foot-sep" aria-hidden="true">·</span>
            <span className="foot-legal">
              <button type="button" onClick={() => go({ name: "faq" })}>FAQ</button>
              {LEGAL_PAGES.map((item) => (
                <span key={item.id}>
                  {" · "}
                  <button
                    type="button"
                    onClick={() => go({ name: "legal", page: item.id })}
                  >
                    {item.label}
                  </button>
                </span>
              ))}
            </span>
          </footer>
          )}
          <CalculatorModal open={calcOpen} presetSlug={calcPreset} onClose={closeCalc} go={go} />
          {favoriteLoginTarget && (
            <FavoriteLoginModal
              target={favoriteLoginTarget}
              onClose={() => setFavoriteLoginTarget(null)}
              onAuth={(nextToken) => {
                setToken(nextToken);
                setPendingFavorite(favoriteLoginTarget);
                setFavoriteLoginTarget(null);
              }}
              go={(v) => {
                setFavoriteLoginTarget(null);
                go(v);
              }}
            />
          )}
          {shareTarget && (
            <ShareModal
              b={bySlug(shareTarget)}
              account={account}
              referralCode={
                account?.referralCode?.trim() ||
                referralSummary?.code?.trim() ||
                null
              }
              onAuth={setToken}
              go={(v) => {
                setShareTarget(null);
                go(v);
              }}
              onClose={() => setShareTarget(null)}
              onShared={() => {
                if (shareTarget) markShared(shareTarget);
              }}
              onCopied={() => showNotice("Tautan blueprint disalin.")}
            />
          )}
          {notice && (
            <div className="compare-toast" role="alert">
              <span>{notice}</span>
              <button
                type="button"
                aria-label="Tutup pemberitahuan"
                onClick={() => setNotice("")}
              >
                ×
              </button>
            </div>
          )}
          {!isLoginPage && compareSlugs.length > 0 && !compareOpen && (
            <CompareTray
              slugs={compareSlugs}
              onRemove={removeCompare}
              onClear={clearCompare}
              onOpen={() => setCompareOpen(true)}
            />
          )}
          <CompareModal
            open={compareOpen}
            slugs={compareSlugs}
            onClose={() => setCompareOpen(false)}
            go={go}
          />
          {!isLoginPage && calcFabSlug && (
            <button
              type="button"
              className="calc-fab"
              aria-haspopup="dialog"
              aria-expanded={calcOpen}
              aria-label={`Buka Kalkulator HPP ${bySlug(calcFabSlug).title}`}
              onClick={() => openCalc(calcFabSlug)}
            >
              <span className="calc-fab-icon" aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="5" y="2.5" width="14" height="19" rx="2.5" />
                  <path d="M8.5 6.5h7" />
                  <path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01" />
                </svg>
              </span>
              <span className="calc-fab-label">Kalkulator</span>
            </button>
          )}
          {!isLoginPage && view.name !== "learn" && (
            <AssistantAI
              view={view}
              account={account}
              token={token}
              orders={orders}
              catalogEntries={catalogRoot.data?.entries ?? []}
              catalogReachable={catalogRoot.data?.reachable ?? false}
              catalogReady={catalogRoot.data !== undefined}
              go={go}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Header({
  view,
  go,
  account,
  theme,
  onToggleTheme,
}: {
  view: View;
  go: (v: View) => void;
  account: Account | null;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  /* Kalkulator Untung sengaja tidak ada di navigasi header (keputusan
     pemilik 2026-12-11); modalnya tetap bisa dipanggil dari CTA
     beranda, detail blueprint, dan footer. */
  /* Ikon per menu untuk navigasi bawah mobile (keputusan pemilik
     2026-12-12): rumah = Beranda, grid = Katalog Ide, checklist
     langkah = Cara Kerja, orang = Blueprint Saya. Di desktop ikon
     disembunyikan CSS, navigasi header tetap teks seperti semula. */
  const navIcon = (paths: ReactNode) => (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths}
    </svg>
  );
  const items: { label: string; short: string; icon: ReactNode; view: View; match: string[] }[] = [
    {
      label: "Beranda", short: "Awal", view: { name: "home" }, match: ["home"],
      icon: navIcon(<><path d="m3 10.5 9-7.5 9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9.5 21v-6h5v6" /></>),
    },
    {
      label: "Katalog Ide", short: "Katalog", view: { name: "catalog" }, match: ["catalog", "detail"],
      icon: navIcon(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
    },
    {
      label: "Cara Kerja", short: "Cara", view: { name: "home", anchor: "cara-kerja" }, match: [],
      icon: navIcon(<><path d="m3 6 2 2 4-4" /><path d="M13 6h8" /><path d="m3 12 2 2 4-4" /><path d="M13 12h8" /><path d="m3 18 2 2 4-4" /><path d="M13 18h8" /></>),
    },
    {
      label: "Blueprint Saya", short: "Saya", view: { name: "mine" }, match: ["mine", "learn", "templates", "checkout"],
      icon: navIcon(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3.2" /><path d="M6 18.5c1.2-2 3.4-3 6-3s4.8 1 6 3" /></>),
    },
  ];
  return (
    <header className="nav">
      <button type="button" className="logo" onClick={() => go({ name: "home" })} aria-label="IdeBisnis — ke Beranda">
        <img className="logo-img" src={kasirsoloLogo} alt="Logo PT Mesin Kasir Solo" width={40} height={40} />
        <span className="logo-text">IdeBisnis<small>by KasirSolo</small></span>
      </button>
      <nav aria-label="Navigasi utama" className="pb-safe">
        {items.map((it) => (
          <button
            key={it.label}
            type="button"
            onClick={() => go(it.view)}
            aria-label={it.label}
            aria-current={it.match.includes(view.name) ? "page" : undefined}
            className={it.match.includes(view.name) ? "on" : undefined}
          >
            <span className="nav-icon" aria-hidden="true">{it.icon}</span>
            <span className="nav-label-full" aria-hidden="true">{it.label}</span>
            <span className="nav-label-short" aria-hidden="true">{it.short}</span>
          </button>
        ))}
      </nav>
      <button
        type="button"
        className="theme-toggle tooltip-below"
        onClick={onToggleTheme}
        aria-pressed={theme === "dark"}
        aria-label={theme === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
        data-tooltip={theme === "dark" ? "Tema terang" : "Tema gelap"}
      >
        {theme === "dark" ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
          </svg>
        )}
      </button>
      <button
        type="button"
        className="btn btn-lime btn-sm"
        onClick={() => go({ name: "mine" })}
        aria-label={
          account
            ? `Akun Kasol ${account.name} — ke Blueprint Saya`
            : "Daftar atau masuk dengan Akun Kasol"
        }
      >
        <span className="nav-cta-full" aria-hidden="true">
          {account ? `Halo, ${account.name.split(/\s+/)[0]}` : "Daftar/Masuk"}
        </span>
        <span className="nav-cta-short" aria-hidden="true">
          {account ? account.name.split(/\s+/)[0] : "Daftar/Masuk"}
        </span>
      </button>
    </header>
  );
}

/* Objek interaktif custom (keputusan pemilik 2026-12-11): jangan pakai
   objek bawaan browser apa adanya — select, checkbox, radio, date/time,
   file upload, range, search, number, details/summary, dialog, alert/
   confirm/prompt, dan tooltip title. Fitur baru wajib memakai komponen
   custom di bawah ini atau membuat komponen setara dengan tampilan,
   keyboard, dan aria yang sama-sama custom. Input teks/textarea tetap
   memakai elemen dasar untuk editing, tetapi tampilannya, fokus,
   autofill, placeholder, dan tombol pendampingnya custom. */

function SearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <span className="custom-search">
      <svg
        className="custom-search-icon"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        ref={inputRef}
        type="text"
        role="searchbox"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      {value && (
        <button
          type="button"
          className="custom-search-clear"
          aria-label="Hapus pencarian"
          data-tooltip="Hapus"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </span>
  );
}

function PinField({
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

/* Akordeon FAQ auto-close: state terbuka dipegang induk (satu id atau
   null), jadi membuka item lain otomatis menutup item sebelumnya dan
   klik item yang terbuka menutupnya. Jawaban selalu ter-render di
   pembungkus grid 0fr→1fr supaya buka/tutup beranimasi halus; saat
   tertutup disembunyikan dari teknologi bantu via aria-hidden. */
function FaqItem({
  id,
  question,
  open,
  onToggle,
  headingLevel = 4,
  children,
}: {
  id: string;
  question: string;
  open: boolean;
  onToggle: () => void;
  /* Pertanyaan sebagai heading sungguhan (struktur dokumen/SEO):
     h4 di bawah judul FAQ beranda, h3 di bawah kategori halaman FAQ. */
  headingLevel?: 3 | 4;
  children: ReactNode;
}) {
  const Heading = headingLevel === 3 ? "h3" : "h4";
  return (
    <div className={`faq-item${open ? " open" : ""}`} data-faq-item={id}>
      <Heading className="faq-heading">
        <button
          type="button"
          className="faq-question"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
        >
          <span>{question}</span>
          <span className="faq-icon" aria-hidden="true">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
      </Heading>
      <div className="faq-answer-wrap" aria-hidden={!open}>
        <div className="faq-answer-inner">
          <div id={id} className="faq-answer" role="region" aria-label={question}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

type CustomSelectOption = { value: string; label: string };

function CustomSelect({
  id,
  labelId,
  value,
  options,
  onChange,
}: {
  id: string;
  labelId: string;
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const openMenu = (focusIndex = selectedIndex) => {
    setOpen(true);
    window.requestAnimationFrame(() => optionRefs.current[focusIndex]?.focus());
  };
  const choose = (option: CustomSelectOption) => {
    onChange(option.value);
    setOpen(false);
    buttonRef.current?.focus();
  };
  const onButtonKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu(
        event.key === "ArrowDown"
          ? Math.min(options.length - 1, selectedIndex + 1)
          : Math.max(0, selectedIndex - 1),
      );
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      openMenu(event.key === "Home" ? 0 : options.length - 1);
    }
  };
  const onOptionKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowDown") nextIndex = Math.min(options.length - 1, index + 1);
    else if (event.key === "ArrowUp") nextIndex = Math.max(0, index - 1);
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = options.length - 1;
    else if (event.key === "Tab") setOpen(false);
    if (nextIndex !== null) {
      event.preventDefault();
      optionRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div ref={rootRef} className="custom-select">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        className="custom-select-button"
        aria-labelledby={`${labelId} ${id}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onButtonKeyDown}
      >
        <span>{selected?.label ?? "Pilih"}</span>
        <svg
          className="custom-select-chevron"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div
          id={`${id}-listbox`}
          className="custom-select-menu"
          role="listbox"
          aria-labelledby={labelId}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`custom-select-option${isSelected ? " on" : ""}`}
                onClick={() => choose(option)}
                onKeyDown={(event) => onOptionKeyDown(event, index)}
              >
                <span>{option.label}</span>
                {isSelected && (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CustomNumberField({
  id,
  label,
  value,
  step = 1,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? value.toLocaleString("id-ID");
  const stepBy = (direction: 1 | -1) => {
    setDraft(null);
    onChange(Math.max(0, value + direction * step));
  };
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="custom-number">
        <button
          type="button"
          className="custom-number-step"
          aria-label={`Kurangi ${label}`}
          data-tooltip="Kurangi"
          onClick={() => stepBy(-1)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
          </svg>
        </button>
        <input
          id={id}
          className="custom-number-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={display}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={() => setDraft(null)}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 12);
            setDraft(digits ? Number(digits).toLocaleString("id-ID") : "");
            onChange(digits ? Number(digits) : 0);
          }}
        />
        <button
          type="button"
          className="custom-number-step"
          aria-label={`Tambah ${label}`}
          data-tooltip="Tambah"
          onClick={() => stepBy(1)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/* Gerbang Akun Kasol: satu akun WA + PIN 6 digit untuk idebisnis dan
   aplikasi Kasol lain (pola mitra). Dipakai di Blueprint Saya & Checkout. */
function KasolLogin({
  onAuth,
  go,
  narasiTertukar = false,
  ringkasCheckout = false,
  initialTab,
}: {
  onAuth: (token: string) => void;
  go: (v: View) => void;
  /* Checkout (keputusan nobi 2026-12-15): judul "Masuk dengan
     Akun Kasol" + teksnya digabung ringkas ke deskripsi atas
     halaman checkout, form langsung tab + kolom. */
  ringkasCheckout?: boolean;
  /* Tab awal dipaksa pemanggil (mis. Bagikan membuka tab Daftar
     dulu); tanpa ini tab terakhir sesi yang dipakai. */
  initialTab?: "masuk" | "daftar";
  /* Halaman Blueprint Saya (keputusan pemilik 2026-12-13): narasi
     form ditukar dengan kartu info pertama di kolom kiri — form
     memakai subjudul singkat WA + PIN tanpa judul, kartu kiri
     memakai narasi masuk yang semula di form. Pemakaian lain
     (checkout, modal favorit) tetap narasi bawaan. */
  narasiTertukar?: boolean;
}) {
  const queryClient = useQueryClient();
  /* Tab terakhir bertahan selama sesi tab browser ini, supaya
     membuka Syarat/Refund/Privasi dari form Daftar lalu kembali
     mendarat lagi di form Daftar, bukan reset ke Masuk. Isian
     form (terutama PIN) tidak ikut disimpan. */
  const [tab, setTabState] = useState<"masuk" | "daftar">(() => {
    if (initialTab) return initialTab;
    try {
      return window.sessionStorage.getItem("idebisnis-auth-tab") === "daftar"
        ? "daftar"
        : "masuk";
    } catch {
      return "masuk";
    }
  });
  const setTab = (next: "masuk" | "daftar") => {
    setTabState(next);
    try {
      window.sessionStorage.setItem("idebisnis-auth-tab", next);
    } catch {
      /* penyimpanan sesi best-effort */
    }
  };
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [error, setError] = useState("");
  /* Verifikasi keamanan Turnstile: token sekali pakai untuk masuk
     (dan masuk otomatis sesudah daftar). Widget gagal dimuat
     tidak mengunci form selama CAPTCHA belum aktif di server. */
  const turnstile = useTurnstile();
  const auth = useMutation({
    mutationFn: async () =>
      tab === "daftar"
        ? await api.registerAccount({
            name: name.trim(),
            whatsapp: whatsapp.trim(),
            pin,
            captchaToken: turnstile.token || undefined,
          })
        : await api.loginAccount({
            whatsapp: whatsapp.trim(),
            pin,
            captchaToken: turnstile.token || undefined,
          }),
    /* Token terpakai percobaan ini (berhasil atau gagal): ambil
       token segar untuk percobaan berikutnya. */
    onSettled: () => turnstile.reset(),
    onSuccess: (res) => {
      setError("");
      try {
        if (res.weakPin) {
          window.sessionStorage.setItem("idebisnis-weak-pin", "1");
        } else {
          window.sessionStorage.removeItem("idebisnis-weak-pin");
        }
      } catch {
        /* penyimpanan sesi best-effort */
      }
      try {
        window.sessionStorage.removeItem("idebisnis-auth-tab");
      } catch {
        /* penyimpanan sesi best-effort */
      }
      onAuth(res.token);
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (e) => {
      /* Pesan teknis/Inggris mentah (mis. "Something went wrong")
         tidak pernah ditampilkan ke pengguna: ganti bahasa
         pengguna yang jujur sesuai tab yang sedang dibuka. */
      const raw = e instanceof Error ? e.message : "";
      const message =
        !raw ||
        /something went wrong|failed to fetch|network|unexpected|internal server|boot_error/i.test(
          raw,
        )
          ? tab === "daftar"
            ? "Pendaftaran lagi gagal, akunmu belum dibuat. Coba lagi beberapa menit ya."
            : "Masuk lagi gagal. Coba lagi beberapa menit ya."
          : raw;
      setError(message);
      if (
        message.includes("sudah punya Akun Kasol") ||
        message.includes("tidak bisa dilanjutkan")
      )
        setTab("masuk");
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    /* Enter berulang tidak menjalankan percobaan kedua dengan
       token yang sama selagi percobaan pertama berjalan. */
    if (auth.isPending) return;
    if (tab === "daftar" && name.trim().length < 2) return setError("Isi nama lengkapmu dulu.");
    if (whatsapp.replace(/\D/g, "").length < 9)
      return setError("Nomor WhatsApp minimal 9 digit.");
    if (tab === "daftar" && !/^\d{6}$/.test(pin))
      return setError("PIN Akun Kasol 6 digit angka.");
    if (tab === "masuk" && !/^\d{6,12}$/.test(pin))
      return setError("PIN Akun Kasol minimal 6 digit angka.");
    if (tab === "daftar" && pin !== pin2) return setError("Ulangi PIN-nya belum sama.");
    /* Widget masih menyiapkan token: tunggu sebentar daripada
       mengirim masuk tanpa token. Widget gagal dimuat tetap
       boleh mencoba (server yang memutuskan, pesannya spesifik). */
    if (turnstile.status === "memuat")
      return setError(
        "Verifikasi keamanan lagi disiapkan. Tunggu kotak verifikasi selesai, lalu tekan tombolnya lagi ya.",
      );
    setError("");
    auth.mutate();
  };
  const digits = (v: string, max = 6) => v.replace(/\D/g, "").slice(0, max);
  /* Tinggi kartu diterbitkan sebagai --auth-panel-h supaya CSS
     sticky bisa menaruh kartu persis di tengah vertikal layar
     (keputusan pemilik 2026-12-13), termasuk saat tab Daftar
     membuat kartu lebih tinggi. */
  const panelRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const publish = () =>
      el.style.setProperty("--auth-panel-h", `${el.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <form ref={panelRef} className="panel auth-panel" onSubmit={submit} noValidate>
      <div className="auth-tabs" role="tablist" aria-label="Masuk atau daftar Akun Kasol">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "masuk"}
          className={tab === "masuk" ? "on" : undefined}
          onClick={() => {
            setTab("masuk");
            setError("");
          }}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "daftar"}
          className={tab === "daftar" ? "on" : undefined}
          onClick={() => {
            setTab("daftar");
            setError("");
          }}
        >
          Daftar
        </button>
      </div>
      {tab === "masuk" && !narasiTertukar && !ringkasCheckout && (
        <h4>Masuk dengan Akun Kasol</h4>
      )}
      {!ringkasCheckout && (
      <p className="sub">
        {narasiTertukar ? (
          <>
            WA + PIN 6 digit membuka Blueprint Saya, favorit, checkout, dan
            progress belajarmu.
          </>
        ) : (
          <>
            Masuk dengan nomor WA + PIN Akun Kasolmu. Blueprint, favorit, dan
            progress belajarmu nempel ke akun ini. Sesimu tersimpan di
            perangkat ini, jadi kamu tidak perlu masuk lagi setiap membuka
            halaman ini.
          </>
        )}
      </p>
      )}
      {tab === "daftar" && (
        <>
          <label className="field-label" htmlFor="kasol-nama">
            Nama lengkap
          </label>
          <input
            id="kasol-nama"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            {...FIELDS.registerAccount.name}
            autoComplete="name"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            placeholder="Nama kamu"
          />
        </>
      )}
      <label className="field-label" htmlFor="kasol-wa">
        Nomor WhatsApp
      </label>
      <input
        id="kasol-wa"
        className="input"
        value={whatsapp}
        onChange={(e) => setWhatsapp(e.target.value)}
        {...FIELDS.loginAccount.whatsapp}
        inputMode="tel"
        autoComplete="tel"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="08xxxxxxxxxx"
      />
      {tab === "daftar" ? (
        /* PIN + Ulangi PIN satu baris sejajar grid 2 kolom
           (keputusan pemilik 2026-12-13). */
        <div className="pin-grid">
          <div>
            <PinField
              id="kasol-pin"
              label="PIN 6 digit"
              value={pin}
              onChange={(value) => setPin(digits(value, 6))}
              autoComplete="new-password"
              inputProps={FIELDS.registerAccount.pin}
            />
          </div>
          <div>
            <PinField
              id="kasol-pin2"
              label="Ulangi PIN"
              value={pin2}
              onChange={(value) => setPin2(digits(value))}
              autoComplete="new-password"
            />
          </div>
        </div>
      ) : (
        <PinField
          id="kasol-pin"
          label="PIN 6 digit"
          value={pin}
          onChange={(value) => setPin(digits(value, 12))}
          autoComplete="current-password"
          inputProps={FIELDS.loginAccount.pin}
        />
      )}
      <TurnstileBox boxRef={turnstile.boxRef} status={turnstile.status} />
      {error && (
        <p className="alert" role="alert" style={{ marginBottom: 12 }}>
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-lime" style={{ width: "100%" }} disabled={auth.isPending}>
        {auth.isPending ? "Memproses…" : tab === "masuk" ? "Masuk →" : "Daftar Akun Kasol"}
      </button>
      <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.65, margin: 0 }}>
        {tab === "masuk"
          ? "Belum punya akun? Pindah ke tab Daftar."
          : "Sudah pernah daftar di aplikasi Kasol lain, atau sudah jadi mitra KasirSolo? Akunmu sama — langsung pindah ke tab Masuk saja."}
      </p>
      {tab === "daftar" && (
        <p className="checkout-legal">
          Dengan mendaftar, kamu menyetujui{" "}
          <button type="button" onClick={() => go({ name: "legal", page: "syarat" })}>
            Syarat &amp; Ketentuan
          </button>{" "}
          dan{" "}
          <button type="button" onClick={() => go({ name: "legal", page: "refund" })}>
            Kebijakan Refund
          </button>
          , serta memahami{" "}
          <button type="button" onClick={() => go({ name: "legal", page: "privasi" })}>
            Kebijakan Privasi
          </button>
          .
        </p>
      )}
    </form>
  );
}

/* Modal masuk karena klik favorit saat belum login (keputusan
   pemilik 2026-12-12): favorit wajib Akun Kasol dan tersimpan di
   dashboard Blueprint Saya. Form masuk/daftarnya komponen KasolLogin
   yang sama dengan Blueprint Saya & checkout; sesudah masuk, target
   favoritnya diterapkan otomatis oleh App. Menutup modal (×, ketuk
   latar, Esc) membatalkan penambahan favorit itu. */
function FavoriteLoginModal({
  target,
  onClose,
  onAuth,
  go,
}: {
  target: { slug: string; favorite: boolean };
  onClose: () => void;
  onAuth: (token: string) => void;
  go: (v: View) => void;
}) {
  const b = bySlug(target.slug);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);
  return (
    <div className="ws-modal-backdrop pb-safe" onClick={onClose}>
      <div
        className="ws-modal favorite-login-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Masuk Akun Kasol untuk menyimpan favorit"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ws-modal-head">
          <span className="eyebrow">Favorit blueprint</span>
          <button
            type="button"
            className="ws-modal-close tooltip-below"
            aria-label="Tutup masuk Akun Kasol"
            data-tooltip="Tutup"
            autoFocus
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <h4>Masuk dulu untuk menyimpan favorit</h4>
        <p className="ws-modal-status">
          {target.favorite ? (
            <>
              <b>{b.title}</b> akan ditambahkan ke favoritmu dan tersimpan di
              halaman Blueprint Saya sesudah kamu masuk.
            </>
          ) : (
            <>
              Masuk lagi untuk menghapus <b>{b.title}</b> dari favoritmu di
              halaman Blueprint Saya.
            </>
          )}
        </p>
        <KasolLogin onAuth={onAuth} go={go} />
      </div>
    </div>
  );
}

/* Definisi angka estimasi, HANYA di detail blueprint (keputusan
   pemilik 2026-12-12: beranda, katalog, perbandingan, dan Kalkulator
   Untung tidak menampilkannya lagi — cukup di detail). Isinya: margin kotor
   sebelum biaya tetap & gaji pemilik; BEP detail termasuk
   target penghasilan pemilik; BEP kalkulator dipisah biaya tetap
   saja vs termasuk target penghasilan yang diisi sendiri; balik
   modal detail rentang termasuk masa rintisan, kalkulator mengandaikan
   target tercapai tiap hari. Angka sumber tidak diubah, definisinya
   yang dibuat transparan. */
function EstimateDefinitions({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`estimate-defs${compact ? " compact" : ""}`}>
      <p>
        <b>Cara membaca angka estimasi:</b> <b>Margin kotor</b> = (harga jual −
        HPP) ÷ harga jual, sebelum biaya tetap dan penghasilan pemilik.{" "}
        Angka volume di detail selalu berlabel definisinya:{" "}
        <b>BEP biaya tetap saja</b> berarti impas operasional belum termasuk
        penghasilan pemilik, sedangkan <b>BEP + gaji pemilik</b> dan{" "}
        <b>target sehat</b> adalah target volume per hari estimasi agar biaya
        tetap tertutup <em>dan</em> usaha mulai memberi penghasilan pemilik.
        Di Kalkulator Untung kedua label itu dipisah, target penghasilan
        pemilik kamu isi sendiri. <b>Balik modal</b> di detail adalah rentang estimasi
        termasuk masa volume naik bertahap; kalkulator menghitung modal ÷ laba
        bulanan bila target jual tercapai tiap hari, jadi bisa terlihat lebih
        cepat. Semua angka estimasi awal, bukan janji hasil — sesuaikan dengan
        harga bahan dan kondisi di daerahmu.
      </p>
    </div>
  );
}

/* Skeleton shell saat data awal dimuat: bentuk halaman (hero + kartu)
   tampil lebih dulu daripada teks "Memuat…" kosong; shell statis yang
   sama disiapkan di index.html untuk paint pertama sebelum JS jalan. */
function PageSkeleton() {
  return (
    <div className="page-skeleton" role="status" aria-label="Memuat halaman">
      <span className="sr-only">Memuat…</span>
      <div className="skeleton-hero" aria-hidden="true">
        <span className="skeleton-line w40" />
        <span className="skeleton-line w85 tall" />
        <span className="skeleton-line w70 tall" />
        <span className="skeleton-line w60" />
        <span className="skeleton-pill" />
      </div>
      <div className="skeleton-grid" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton-card">
            <span className="skeleton-media" />
            <span className="skeleton-line w70" />
            <span className="skeleton-line w90" />
            <span className="skeleton-line w55" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* Ikon berbagi (tiga titik terhubung): dipakai tombol Bagikan di
   kartu katalog dan foto halaman detail, serta pilihan bagikan
   lewat perangkat di lembar berbagi. Titiknya outline saat belum
   dibagikan, terisi penuh sesudah tautan dibagikan/disalin —
   pasangan HeartIcon filled pada tombol favorit. */
function ShareIcon({ filled }: { filled?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" fill={filled ? "currentColor" : "none"} />
      <circle cx="6" cy="12" r="3" fill={filled ? "currentColor" : "none"} />
      <circle cx="18" cy="19" r="3" fill={filled ? "currentColor" : "none"} />
      <path d="m8.59 13.51 6.83 3.98" />
      <path d="m15.41 6.51-6.82 3.98" />
    </svg>
  );
}

/* Lembar berbagi custom (keputusan pemilik 2026-12-12): terbuka
   dari tombol Bagikan di kanan hati pada kartu katalog dan foto
   detail. Bagikan wajib Akun Kasol seperti favorit: yang belum
   masuk diarahkan daftar dulu di lembar ini, sesudah masuk tautan
   berkode referral miliknya tampil apa adanya (disebut
   terang-terangan di lembar ini) dan langsung bisa dibagikan. Kanalnya
   WhatsApp, Telegram, Facebook, dan X lewat tautan berbagi resmi
   tiap kanal, Salin Tautan lewat clipboard, plus berbagi lewat
   perangkat bila Web Share API tersedia — semua komponen custom,
   tanpa dialog bawaan browser. */
function ShareModal({
  b,
  account,
  referralCode,
  onAuth,
  go,
  onClose,
  onShared,
  onCopied,
}: {
  b: Blueprint;
  account: Account | null;
  referralCode: string | null;
  onAuth: (token: string) => void;
  go: (v: View) => void;
  onClose: () => void;
  /* Tautan benar-benar dibagikan/disalin: tombol Bagikan blueprint
     ini jadi keadaan aktif terisi seperti favorit aktif (keadaan
     sesi tampilan di akar aplikasi). */
  onShared: () => void;
  onCopied: () => void;
}) {
  const [copied, setCopied] = useState(false);
  /* Kode akun login untuk tautan ini. Awalnya dari akun/ringkasan
     referral yang sudah termuat; bila login tapi kode belum ada,
     diambil dari server (agregat dashboard mitra lewat
     api.getMyReferralCode) sebelum tautan bisa dibagikan/disalin.
     Gagal = keadaan gagal + coba lagi. Tautan polos tidak pernah
     ditawarkan ke pengguna login, dan kode atribusi undangan orang
     lain di perangkat tidak pernah dipakai di sini. */
  const [ownCode, setOwnCode] = useState<string | null>(
    referralCode?.trim() ? referralCode.trim() : null,
  );
  const [codeState, setCodeState] = useState<"ready" | "loading" | "error">(
    referralCode?.trim() ? "ready" : "loading",
  );
  const [codeAttempt, setCodeAttempt] = useState(0);
  useEffect(() => {
    if (referralCode?.trim()) {
      setOwnCode(referralCode.trim());
      setCodeState("ready");
    }
  }, [referralCode]);
  const loggedIn = !!account;
  useEffect(() => {
    if (!loggedIn || ownCode) return;
    let cancelled = false;
    setCodeState("loading");
    api
      .getMyReferralCode()
      .then((code) => {
        if (cancelled) return;
        setOwnCode(code);
        setCodeState("ready");
      })
      .catch(() => {
        if (!cancelled) setCodeState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [loggedIn, ownCode, codeAttempt]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);
  const url = ownCode ? shareUrlFor(b.slug, ownCode) : null;
  const text = `${b.title} — ${b.tagline} Lihat blueprint usahanya di Ide Bisnis KasirSolo:`;
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const copyLink = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onShared();
      onCopied();
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };
  const nativeShare = async () => {
    if (!url) return;
    try {
      await navigator.share({ title: b.title, text, url });
      onShared();
      onClose();
    } catch {
      /* Pengguna membatalkan lembar perangkat — lembar custom
         tetap terbuka supaya bisa memilih kanal lain. */
    }
  };
  const channels: {
    key: string;
    badge: string;
    badgeClass: string;
    label: string;
    hint: string;
    href?: string;
    onClick?: () => void;
  }[] = !url
    ? []
    : [
    ...(canNativeShare
      ? [
          {
            key: "native",
            badge: "",
            badgeClass: "native",
            label: "Bagikan lewat perangkat",
            hint: "Buka pilihan berbagi dari perangkatmu",
            onClick: nativeShare,
          },
        ]
      : []),
    {
      key: "wa",
      badge: "WA",
      badgeClass: "wa",
      label: "WhatsApp",
      hint: "Kirim ke chat atau grup WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    },
    {
      key: "tg",
      badge: "TG",
      badgeClass: "tg",
      label: "Telegram",
      hint: "Kirim ke chat atau channel Telegram",
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    },
    {
      key: "fb",
      badge: "FB",
      badgeClass: "fb",
      label: "Facebook",
      hint: "Bagikan ke linimasa Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      key: "x",
      badge: "X",
      badgeClass: "x",
      label: "X (Twitter)",
      hint: "Bagikan sebagai cuitan",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    },
  ];
  return (
    <div className="ws-modal-backdrop pb-safe" onClick={onClose}>
      <div
        className={`ws-modal share-modal${account ? "" : " favorite-login-modal"}`}
        role="dialog"
        aria-modal="true"
        aria-label={`Bagikan blueprint ${b.title}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ws-modal-head">
          <span className="eyebrow">Bagikan blueprint</span>
          <button
            type="button"
            className="ws-modal-close tooltip-below"
            aria-label="Tutup bagikan blueprint"
            data-tooltip="Tutup"
            autoFocus
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <h4>{b.title}</h4>
        {!account ? (
          <>
            {/* Belum masuk/daftar diarahkan daftar Akun Kasol dulu
                (keputusan pemilik 2026-12-14) supaya tautan
                berbaginya membawa kode referral miliknya; sesudah
                daftar/masuk lembar ini langsung berubah jadi
                tautan berkode akun itu, tanpa pindah halaman. */}
            <p className="ws-modal-status">
              <b>Daftar Akun Kasol dulu supaya tautanmu membawa kodemu.</b>{" "}
              Yang membuka tautan berkodemu dapat diskon 5% untuk
              pembelian pertamanya, dan kamu dapat fee referral dari
              item terverifikasi yang memakai kodemu — fee mitra
              bertingkat 8%, 10%, sampai 15% mengikuti item
              terverifikasi bulan berjalan, pengguna biasa 8% tetap.
              Sudah punya akun? Pindah ke tab Masuk saja.
            </p>
            <KasolLogin onAuth={onAuth} go={go} initialTab="daftar" />
          </>
        ) : (
          <>
        {ownCode && url ? (
          <>
            <p className="ws-modal-status">
              Kamu sedang masuk Akun Kasol, jadi tautan ini otomatis membawa
              kode referralmu <b>{ownCode}</b> — pembelian lewat tautan
              ini tercatat dengan kodemu, dan pembeli dapat diskon 5%
              untuk pembelian pertamanya. Fee referral mitra bertingkat
              8%, 10%, sampai 15% mengikuti item terverifikasi bulan
              berjalan — pantau tier dan feemu di Blueprint Saya.
            </p>
            <span className="share-link-box">{url}</span>
        <div className="share-channels">
          {channels.map((c) =>
            c.href ? (
              <a
                key={c.key}
                className="share-channel"
                href={c.href}
                target="_blank"
                rel="noreferrer"
                onClick={onShared}
              >
                <span className={`share-channel-badge ${c.badgeClass}`} aria-hidden="true">
                  {c.badge}
                </span>
                <span>
                  {c.label}
                  <small>{c.hint}</small>
                </span>
              </a>
            ) : (
              <button
                key={c.key}
                type="button"
                className="share-channel"
                onClick={c.onClick}
              >
                <span className={`share-channel-badge ${c.badgeClass}`} aria-hidden="true">
                  {c.key === "native" ? <ShareIcon /> : c.badge}
                </span>
                <span>
                  {c.label}
                  <small>{c.hint}</small>
                </span>
              </button>
            ),
          )}
          <button type="button" className="share-channel" onClick={copyLink}>
            <span className="share-channel-badge copy" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="9" y="9" width="12" height="12" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </span>
            <span>
              {copied ? "Tautan tersalin ✓" : "Salin Tautan"}
              <small>
                {copied
                  ? "Tempel di mana saja untuk membagikan"
                  : "Salin tautan blueprint ini"}
              </small>
            </span>
          </button>
        </div>
          </>
        ) : codeState === "error" ? (
          <>
            <p className="ws-modal-status" role="alert">
              <b>Kode referral akunmu lagi gagal dimuat.</b> Tautan
              bagikanmu harus membawa kodemu sendiri, jadi belum bisa
              dibagikan atau disalin sekarang — kami tidak membagikan
              tautan tanpa kode untuk akun yang sudah masuk.
            </p>
            <button
              type="button"
              className="btn btn-deep"
              onClick={() => setCodeAttempt((n) => n + 1)}
            >
              Coba lagi
            </button>
          </>
        ) : (
          <p className="ws-modal-status" role="status">
            Mengambil kode referral akunmu dari server supaya tautan
            bagikanmu membawa kodemu…
          </p>
        )}
          </>
        )}
      </div>
    </div>
  );
}

/* Ikon hati favorit: outline saat belum favorit, terisi penuh saat
   favorit — dipakai tombol hati kartu katalog dan kartu favorit di
   dashboard Blueprint Saya. */
function HeartIcon({ filled }: { filled?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

/* CTA "Tanya dulu via WhatsApp" berkode IDEBISNIS untuk pengunjung
   yang ragu (usulan perbaikan halaman 2026-12-14): nomor admin
   dibaca dari sumber kontak yang sama dengan konfirmasi pembayaran
   (api.getPaymentMethods), tidak hardcode; tombol disembunyikan
   selama nomornya belum tersedia. Ditempatkan di checkout dan
   dashboard mitra (bukan footer, keputusan pemilik 2026-12-14),
   tidak melayang menabrak tombol Asisten Ide Bisnis. */
function AskAdminWhatsapp() {
  const paymentMethods = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.getPaymentMethods({}),
    staleTime: 60_000,
  });
  const adminWhatsapp = paymentMethods.data?.adminWhatsapp ?? null;
  if (!adminWhatsapp) return null;
  return (
    <a
      className="btn btn-wa ask-wa-btn"
      href={`https://wa.me/${adminWhatsapp}?text=${encodeURIComponent(
        "Halo admin, saya mau tanya dulu soal blueprint Ide Bisnis sebelum beli. [IDEBISNIS]",
      )}`}
      target="_blank"
      rel="noreferrer"
    >
      Tanya dulu via WhatsApp
    </a>
  );
}

function BlueprintCard({
  b,
  go,
  active,
  pending,
  compareSelected,
  onToggleCompare,
  favorite,
  favoriteNeedsLogin,
  onToggleFavorite,
  shared,
  shareNeedsLogin,
  onShare,
}: {
  b: Blueprint;
  go: (v: View) => void;
  active?: boolean;
  pending?: boolean;
  compareSelected?: boolean;
  onToggleCompare?: (slug: string) => void;
  favorite?: boolean;
  /* Belum masuk Akun Kasol: klik hati membuka modal masuk dulu,
     favoritnya baru tersimpan sesudah login. */
  favoriteNeedsLogin?: boolean;
  onToggleFavorite?: (slug: string) => void;
  /* Bagikan sama seperti favorit (keputusan pemilik 2026-12-14):
     ikon 1:1 seukuran hati di kanan hati membuka lembar berbagi
     custom; wajib Akun Kasol — belum masuk diarahkan daftar dulu,
     sudah masuk langsung berbagi tautan berkode referralnya.
     Sesudah tautan dibagikan/disalin tombolnya aktif terisi
     seperti favorit aktif (keadaan sesi tampilan). */
  shared?: boolean;
  shareNeedsLogin?: boolean;
  onShare?: (slug: string) => void;
}) {
  /* Kartu katalog dikelompokkan per konteks (keputusan pemilik
     2026-12-11; blok estimasi usaha dan harga dihapus dari kartu
     2026-12-12 supaya kartu tidak terlalu panjang — angka
     modal/margin/BEP dan harga paket tetap tampil di detail
     blueprint, angka estimasi juga di perbandingan): identitas
     usaha, isi blueprint & pilihan paket, status akun. Seluruh kartu
     jadi pemicu membuka detail (keputusan pemilik 2026-12-12:
     tombol Lihat Detail dan garis kaki kartu dihapus); judul kartu
     tombol sungguhan untuk keyboard/teknologi bantu, sedangkan hati
     favorit, ikon Bandingkan, dan ikon Bagikan 1:1 di pojok kanan
     bawah foto menghentikan kliknya sendiri supaya tidak ikut
     membuka detail.
     Kategori hanya tampil sekali (badge foto); status kepemilikan
     terpisah dari isi produk; template & aplikasi bundle disebut
     sebagai pilihan paket, bukan seolah sudah termasuk di semua
     paket. Label ringkas kartu dipangkas ("bab materi", "dokumen
     Template", "paket + Template") tanpa mengganti nama paket resmi
     / istilah Template SOP di detail, checkout, dan perpustakaan
     dokumen. */
  const { entry } = useCatalogEntry(b.slug);
  /* Tabel isi paket kartu (ilustrasi disetujui pemilik
     2026-12-14): selalu tepat 4 baris Materi/Aplikasi/Template/Estimasi modal.
     Jumlah bab dari katalog Control bila ada, selain itu materi
     CMS/bawaan blueprint ini; jumlah dokumen dari dokumen CMS/
     bawaan; nama aplikasi dari bundle katalog (blueprint bawaan
     memakai nama bundle datanya). Paket yang tidak dijual
     (harga kosong di katalog tampil) atau data yang tidak
     diketahui tampil strip (-), tidak dikarang — blueprint
     dinamis tanpa bundleApp tidak lagi dianggap kaki5. */
  const chapterCount = entry?.chapterCount ?? chapterCountFor(b);
  const templateCount = templateCountFor(b.slug);
  const appPackageHidden = isPackageHidden(entry, "blueprint_app");
  const templatePackageHidden = isPackageHidden(
    entry,
    templatePackageFor(entry),
  );
  const isBuiltinBlueprint = BLUEPRINTS.some((x) => x.slug === b.slug);
  const appName = appPackageHidden
    ? "-"
    : entry?.bundleApp.trim() ||
      (isBuiltinBlueprint ? b.appName.trim() : "") ||
      "-";
  const modalValue =
    entry?.estimate?.modal?.trim() ||
    entry?.modalLabel?.trim() ||
    modalLabel(b);
  const packageRows: [string, string][] = [
    ["Materi", chapterCount > 0 ? `${chapterCount} bab` : "-"],
    ["Aplikasi", appName],
    [
      "Template",
      !templatePackageHidden && templateCount > 0
        ? `${templateCount} dokumen`
        : "-",
    ],
    [
      "Estimasi modal",
      modalValue && modalValue !== "—" ? modalValue : "-",
    ],
  ];
  const openDetail = () => go({ name: "detail", slug: b.slug });
  return (
    <article className="card card-clickable" onClick={openDetail}>
      <div className="card-media">
        <img className="card-img" src={blueprintImg(b)} alt={b.imgAlt} loading="lazy" draggable={false} />
        {/* Tulisan Lihat Detail di tengah gambar saat kartu di-hover
            (keputusan pemilik 2026-12-12): murni penanda visual,
            pointer-events mati supaya klik tetap membuka detail dan
            tombol hati/Bandingkan di atasnya tidak terganggu. */}
        <span className="card-detail-overlay" aria-hidden="true">
          <span className="card-detail-pill">
            <svg
              width="18"
              height="18"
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
            Lihat Detail
          </span>
        </span>
        <span className="card-badge">{b.category}</span>
        {isFreeBlueprint(entry) ? (
          <span className="card-status-badge free">Gratis</span>
        ) : active ? (
          <span className="card-status-badge ok">Terverifikasi</span>
        ) : pending ? (
          <span className="card-status-badge">Menunggu pembayaran/verifikasi</span>
        ) : null}
        {onToggleCompare && (
          <button
            type="button"
            className={`card-compare${compareSelected ? " on" : ""}`}
            aria-pressed={!!compareSelected}
            aria-label={
              compareSelected
                ? `Hapus ${b.title} dari perbandingan`
                : `Bandingkan blueprint ${b.title}`
            }
            data-tooltip={compareSelected ? "Dipilih untuk dibandingkan" : "Bandingkan"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(b.slug);
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 3 4 7l4 4" />
              <path d="M4 7h16" />
              <path d="m16 21 4-4-4-4" />
              <path d="M20 17H4" />
            </svg>
          </button>
        )}
        {onToggleFavorite && (
          <button
            type="button"
            className={`card-favorite${favorite ? " on" : ""}`}
            aria-pressed={!!favorite}
            aria-label={
              favorite
                ? `Hapus ${b.title} dari favorit`
                : favoriteNeedsLogin
                  ? `Tambahkan ${b.title} ke favorit — masuk Akun Kasol dulu`
                  : `Tambahkan ${b.title} ke favorit`
            }
            aria-haspopup={favoriteNeedsLogin ? "dialog" : undefined}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(b.slug);
            }}
          >
            <HeartIcon filled={favorite} />
          </button>
        )}
        {onShare && (
          <button
            type="button"
            className={`card-share${shared ? " on" : ""}`}
            aria-pressed={!!shared}
            aria-label={
              shared
                ? `Bagikan lagi blueprint ${b.title} — tautan sudah dibagikan`
                : shareNeedsLogin
                  ? `Bagikan blueprint ${b.title} — daftar Akun Kasol dulu`
                  : `Bagikan blueprint ${b.title}`
            }
            aria-haspopup="dialog"
            data-tooltip={
              shared
                ? "Sudah dibagikan — bagikan lagi"
                : shareNeedsLogin
                  ? "Bagikan — daftar dulu"
                  : "Bagikan"
            }
            onClick={(e) => {
              e.stopPropagation();
              onShare(b.slug);
            }}
          >
            <ShareIcon filled={shared} />
          </button>
        )}
      </div>
      {/* Di bawah foto hanya judul maks 2 baris (slot seragam)
          + tabel isi paket 4 baris, persis ilustrasi disetujui
          pemilik 2026-12-14. Deskripsi, meta kategori/Mulai,
          kotak gratis, heading isi paket, dan tombol preview
          kartu dihapus; seluruh kartu tetap membuka detail. */}
      <h4 className="card-title">
        <button
          type="button"
          className="card-title-btn"
          aria-label={`Lihat detail blueprint ${b.title}`}
          onClick={(e) => {
            e.stopPropagation();
            openDetail();
          }}
        >
          {b.title}
        </button>
      </h4>
      <ul
        className="card-package-rows"
        aria-label={`Isi paket blueprint ${b.title}`}
      >
        {packageRows.map(([label, value]) => (
          <li key={label}>
            <span>{label}</span>
            <strong className={value === "-" ? "is-empty" : undefined}>
              {value}
            </strong>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* Tiga blueprint Hampers Natal pilihan pemilik (2026-12-14):
   tampil sebagai unggulan beranda dan kartu pilihan tetap di
   atas katalog. Urutan tetap rumahan, korporat, self-care. */
const HAMPERS_NATAL_SLUGS = [
  "hampers-natal-rumahan-modal-kecil",
  "hampers-natal-korporat-kantor",
  "hampers-natal-self-care",
] as const;

/* Sumber kartu pilihan tunggal beranda + katalog (koordinasi
   Control 2026-12-14): penanda featured + featuredOrder dari
   katalog Supabase menang bila Control sudah menyiapkannya
   (maksimal 3, urut featuredOrder lalu orderIndex katalog).
   Belum ada penanda sama sekali = fallback awal tiga Hampers
   Natal. Hanya entri tampil yang terbaca yang jadi kartu;
   tidak ada kartu pengganti seolah-olah pilihan. */
function pinnedBlueprintsFromCatalog(
  catalog: ApiResponse<typeof api, "getCatalog"> | undefined,
): { items: Blueprint[]; slugs: string[] } {
  if (!catalog?.reachable) return { items: [], slugs: [...HAMPERS_NATAL_SLUGS] };
  const marked = catalog.entries
    .map((entry, i) => ({ entry, i }))
    .filter(({ entry }) => catalogEntryIsSellable(entry) && entry.featured)
    .sort(
      (a, z) =>
        (a.entry.featuredOrder ?? a.entry.orderIndex ?? 999) -
          (z.entry.featuredOrder ?? z.entry.orderIndex ?? 999) ||
        a.i - z.i,
    )
    .slice(0, 3)
    .map(({ entry }) => entry.websiteSlug);
  const slugs = marked.length > 0 ? marked : [...HAMPERS_NATAL_SLUGS];
  const items = slugs.flatMap((slug) => {
    const entry = catalog.entries.find((e) => e.websiteSlug === slug);
    if (!catalogEntryIsSellable(entry)) return [];
    return [
      allBlueprints().find((b) => b.slug === slug) ??
        dynamicBlueprintFromCatalog(entry),
    ];
  });
  return { items, slugs };
}

function Home({
  go,
  onOpenCalc,
  account,
  orders,
  activeSlugs,
  compareSlugs,
  onToggleCompare,
  favoriteSlugs,
  onToggleFavorite,
  sharedSlugs,
  onShare,
}: {
  go: (v: View) => void;
  onOpenCalc: () => void;
  account: Account | null;
  orders: Order[];
  activeSlugs: Set<string>;
  compareSlugs: string[];
  onToggleCompare: (slug: string) => void;
  favoriteSlugs: string[];
  onToggleFavorite: (slug: string) => void;
  sharedSlugs: string[];
  onShare: (slug: string) => void;
}) {
  const [q, setQ] = useState("");
  /* FAQ auto-close: hanya satu item terbuka; null = semua tertutup.
     State bertahan di cache halaman supaya kembali ke beranda
     mendarat seperti ditinggalkan. */
  const [openFaq, setOpenFaqState] = useState<string | null>(
    pageStateCache.homeFaq,
  );
  const setOpenFaq = (next: string | null) => {
    pageStateCache.homeFaq = next;
    setOpenFaqState(next);
  };
  const toggleFaq = (id: string) =>
    setOpenFaq(openFaq === id ? null : id);
  /* Klik/sentuh di luar item FAQ yang terbuka menutupnya; klik
     jawaban di dalamnya tidak. */
  useCloseOnOutsidePointer(
    openFaq !== null,
    (target) =>
      target instanceof Element &&
      target.closest(`[data-faq-item="${openFaq}"]`) !== null,
    () => setOpenFaq(null),
  );
  /* Unggulan beranda: kartu pilihan dari sumber yang sama
     dengan katalog (featured Supabase, fallback Hampers Natal). */
  const homeCatalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const featured = pinnedBlueprintsFromCatalog(homeCatalog.data).items;
  const myOrder = orders.find((o) => o.status === "terverifikasi") ?? orders[0];
  const mockB = myOrder ? bySlug(myOrder.blueprintSlug) : (BLUEPRINTS[0] as Blueprint);

  const heroSearch = (e: FormEvent) => {
    e.preventDefault();
    go({ name: "catalog", q: q.trim() || undefined });
  };

  return (
    <div>
      <div className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Blueprint bisnis siap jalan</span>
          {/* Hero dikembalikan persis ke versi sebelum batch
              usulan sosmed/iklan (keputusan pemilik 2026-12-14):
              judul + lead lama, pencarian saja. */}
          <h1 className="big">
            Bingung mulai usaha apa? <span className="hl">Ini jalannya.</span>
          </h1>
          <p className="lead">
            Bukan sekadar ide. Setiap blueprint berisi riset, hitungan modal, SOP, sampai
            checklist eksekusi — jumlah babnya mengikuti konteks usahanya, dipelajari
            langsung di web, nempel ke Akun Kasol kamu.
          </p>
          <form className="searchbar hero-search" onSubmit={heroSearch} noValidate>
            <SearchField
              value={q}
              onChange={setQ}
              placeholder="Cari ide: snack box, laundry, kopi…"
              ariaLabel="Cari ide bisnis"
            />
            <button type="submit" className="btn btn-lime">
              Cari Ide
            </button>
          </form>
        </div>
        <button
          type="button"
          className="mock"
          onClick={() => go(myOrder ? { name: "learn", slug: mockB.slug } : { name: "mine" })}
          aria-label={
            myOrder
              ? `Lanjut belajar ${mockB.title}`
              : account
                ? "Ke Blueprint Saya"
                : "Masuk dengan Akun Kasol untuk membuka Blueprint Saya"
          }
        >
          <span className="mock-head">
            <b>Blueprint Saya</b>
            <span>
              {myOrder
                ? "Akun Kasol terhubung"
                : account
                  ? "Sudah masuk · belum ada blueprint"
                  : "Masuk Akun Kasol dulu"}
            </span>
          </span>
          <span className="mock-art" aria-hidden="true">
            <img src={blueprintPackage3d} alt="" loading="eager" decoding="async" />
          </span>
          {/* Tiga isi paket sejajar nilainya (keputusan pemilik
              2026-12-12): Kasirsolo App selebar kartu supaya judulnya
              muat satu baris, lalu Materi Belajar dan Template SOP berdampingan
              dengan narasi sama panjang — tidak ada yang jomplang,
              dan Template tampil sebagai nilai plus paket. */}
          <span className="mock-grid">
            <span className="mock-card mock-card--wide">
              <b className="num">Kasirsolo App</b>
              <span>Aplikasi pendukung usaha dari KasirSolo di paket bundle · akses belajar {myOrder?.status === "terverifikasi" ? "terbuka" : "sesudah terverifikasi"}</span>
            </span>
            <span className="mock-card">
              <b className="num">Materi Belajar</b>
              <span>{chapterCountFor(mockB)} bab: riset, hitungan, sampai eksekusi usaha</span>
            </span>
            <span className="mock-card">
              <b className="num">Template SOP</b>
              <span>{templateCountFor(mockB.slug)} dokumen siap pakai, bisa diedit &amp; unduh PDF</span>
            </span>
          </span>
        </button>
      </div>

      <div className="section">
        <span className="eyebrow">Unggulan</span>
        <h3 className="sec">Blueprint pilihan minggu ini</h3>
        <p className="lead">
          Kartu menampilkan isi blueprint; angka estimasi modal, margin
          kotor, BEP, dan harga paket ada di detail blueprint.
        </p>
        {featured.length === 0 && (
          <p className="lead" role="status">
            {homeCatalog.isLoading
              ? "Memuat blueprint hampers Natal…"
              : "Blueprint hampers Natal belum bisa dimuat. Lihat katalog untuk blueprint lainnya."}
          </p>
        )}
        <div className="grid3">
          {featured.map((b) => (
            <BlueprintCard key={b.slug} b={b} go={go} active={activeSlugs.has(b.slug)} compareSelected={compareSlugs.includes(b.slug)} onToggleCompare={onToggleCompare} favorite={favoriteSlugs.includes(b.slug)} favoriteNeedsLogin={!account} onToggleFavorite={onToggleFavorite} shared={sharedSlugs.includes(b.slug)} shareNeedsLogin={!account} onShare={onShare} />
          ))}
        </div>
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button type="button" className="btn btn-lime" onClick={() => go({ name: "catalog" })}>
            Lihat semua katalog →
          </button>
        </div>
      </div>

      <div className="section" id="cara-kerja">
        <span className="eyebrow">Cara kerja</span>
        <h3 className="sec">Dari bingung jadi jualan, 3 langkah</h3>
        <div className="steps">
          <div className="step">
            <div className="no">01</div>
            <h4>Pilih ide sesuai modal</h4>
            <p>
              Mulai dari yang kamu punya, bukan ikut-ikutan orang. Saring katalog
              berdasarkan modal dan kondisimu — bisa dari rumah atau yang perlu tempat
              usaha. Sebelum memutuskan, coba kalkulator untungnya dulu,{" "}
              <span className="free-text">gratis</span>:
              pilihanmu berdasarkan angka, bukan tebakan atau ikut tren.
            </p>
          </div>
          <div className="step">
            <div className="no">02</div>
            <h4>Belajar bab sesuai usaha</h4>
            <p>
              Nggak ada materi generik yang asal tempel. Jumlah dan isi bab mengikuti
              jenis usahamu — riset, modal, SOP, marketing, manajemen SDM, sampai
              target jalan. Tiap bab merujuk dokumen panduan menjalankannya, ada
              checklist interaktif dan progress tersimpan per akun.
            </p>
          </div>
          <div className="step">
            <div className="no">03</div>
            <h4>Jualan pakai app Kasol</h4>
            <p>
              Belajar saja nggak cukup, langsung jualan. Ambil paket bundle: blueprint
              plus aplikasi Kasol pendukungnya. Template SOP menambah dokumen
              operasional dan SDM khas usaha yang dirujuk bab materinya dan bisa
              diedit jadi versimu. Lisensi dan aktivasi mengikuti ketentuan tiap
              aplikasi.
            </p>
          </div>
        </div>
      </div>

      <div className="section split">
        <div>
          <span className="eyebrow">Kenapa bukan ide mentah</span>
          <h3 className="sec">Yang kamu beli itu sistemnya, bukan judulnya</h3>
          <ul className="check-list">
            <li>
              <span className="tick">✓</span>
              <span>
                <b>Hitungan nyata</b> — HPP, margin, dan BEP dihitung dari harga bahan, bukan
                janji manis.
              </span>
            </li>
            <li>
              <span className="tick">✓</span>
              <span>
                <b>Sistem panduan per blueprint</b> — bab materi merujuk dokumen
                SOP dan SDM yang dipakai menjalankannya, disesuaikan konteks
                usahanya, bukan satu template umum untuk semua bisnis.
              </span>
            </li>
            <li>
              <span className="tick">✓</span>
              <span>
                <b>Nempel ke akunmu</b> — blueprint, progress, dan referral tersimpan satu
                akun, bundle aplikasinya mengikuti jenis ide.
              </span>
            </li>
            <li>
              <span className="tick">✓</span>
              <span>
                <b>Belajar di web</b> — tidak ada PDF yang bisa di-forward; akses terikat akunmu.
              </span>
            </li>
          </ul>
          <button
            type="button"
            className="btn btn-lime btn-free"
            style={{ marginTop: 18 }}
            aria-haspopup="dialog"
            onClick={onOpenCalc}
          >
            Coba Kalkulator Untung — Gratis
          </button>
        </div>
        <div id="faq" className="faq">
          <span className="eyebrow">FAQ</span>
          <h3 className="sec" style={{ marginBottom: 10 }}>
            Sering ditanyakan
          </h3>
          {/* Beranda maksimal 5 FAQ terpenting (keputusan pemilik
              2026-12-12); daftar lengkapnya di halaman khusus FAQ. */}
          {HOME_FAQS.map((item) => (
            <FaqItem
              key={item.id}
              id={item.id}
              question={item.question}
              open={openFaq === item.id}
              onToggle={() => toggleFaq(item.id)}
            >
              <p>{item.short ?? item.answer[0]}</p>
            </FaqItem>
          ))}
          <button
            type="button"
            className="btn btn-lime faq-more-btn"
            onClick={() => go({ name: "faq" })}
          >
            Lihat FAQ lengkap →
          </button>
        </div>
      </div>
    </div>
  );
}

/* Halaman khusus FAQ (#faq, keputusan pemilik 2026-12-12): daftar
   lengkap berkategori + pencarian, beranda hanya 5 terpenting.
   Struktur disiapkan untuk SEO — satu h1, kategori h2, pertanyaan
   h3, jawaban selalu ter-render di DOM, judul/deskripsi halaman
   diganti selama halaman ini dibuka, dan data terstruktur FAQPage
   (JSON-LD) dari data yang sama persis dengan yang tampil. Di
   preview hash-routing ini fondasinya; URL publik /faq mengikuti
   rilis web-nya. Kontak WhatsApp admin dibaca dari pengaturan yang
   sama dengan konfirmasi pembayaran, tidak hardcode. */
function FaqPage({
  go,
  goBack,
}: {
  go: (v: View) => void;
  goBack: (fallback: View) => void;
}) {
  const [q, setQState] = useState(pageStateCache.faq.q);
  const setQ = (next: string) => {
    pageStateCache.faq.q = next;
    setQState(next);
  };
  const [openFaq, setOpenFaqState] = useState<string | null>(
    pageStateCache.faq.openFaq ?? FAQ_CATEGORIES[0]?.items[0]?.id ?? null,
  );
  const setOpenFaq = (next: string | null) => {
    pageStateCache.faq.openFaq = next;
    setOpenFaqState(next);
  };
  const toggleFaq = (id: string) =>
    setOpenFaq(openFaq === id ? null : id);
  /* Klik/sentuh di luar item FAQ yang terbuka menutupnya; klik
     jawaban di dalamnya tidak. */
  useCloseOnOutsidePointer(
    openFaq !== null,
    (target) =>
      target instanceof Element &&
      target.closest(`[data-faq-item="${openFaq}"]`) !== null,
    () => setOpenFaq(null),
  );
  const paymentMethods = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.getPaymentMethods({}),
    staleTime: 60_000,
  });
  const adminWhatsapp = paymentMethods.data?.adminWhatsapp ?? null;

  useEffect(() => {
    const prevTitle = document.title;
    document.title =
      "FAQ Ide Bisnis by KasirSolo — Pertanyaan yang Sering Diajukan";
    const meta = document.querySelector('meta[name="description"]');
    const prevDescription = meta?.getAttribute("content") ?? null;
    meta?.setAttribute(
      "content",
      "Jawaban lengkap soal blueprint Ide Bisnis by KasirSolo: pilihan paket, Akun Kasol, cara bayar QRIS/transfer, verifikasi, refund, dan angka estimasi modal, margin, serta BEP.",
    );
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset.faqJsonLd = "true";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: ALL_FAQS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer.join("\n\n"),
        },
      })),
    });
    document.head.appendChild(script);
    return () => {
      document.title = prevTitle;
      if (meta && prevDescription !== null)
        meta.setAttribute("content", prevDescription);
      script.remove();
    };
  }, []);

  const needle = q.trim().toLowerCase();
  const categories = FAQ_CATEGORIES.map((category) => ({
    ...category,
    items: needle
      ? category.items.filter((item) =>
          `${item.question} ${item.answer.join(" ")}`
            .toLowerCase()
            .includes(needle),
        )
      : category.items,
  })).filter((category) => category.items.length > 0);
  const resultCount = categories.reduce(
    (n, category) => n + category.items.length,
    0,
  );

  return (
    <div className="section faq-page">
      <button
        type="button"
        className="back-link"
        onClick={() => goBack({ name: "home" })}
      >
        ← Kembali
      </button>
      <span className="eyebrow" style={{ marginTop: 12 }}>
        FAQ
      </span>
      <h1 className="sec" style={{ fontSize: "clamp(21px,3vw,28px)" }}>
        Pertanyaan yang sering diajukan
      </h1>
      <p className="lead">
        Semua yang perlu kamu tahu sebelum memilih blueprint: isi paket,
        Akun Kasol, cara bayar dan verifikasi, sampai cara membaca angka
        estimasi modal, margin, dan BEP.
      </p>
      <div className="searchbar faq-search">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder="Cari pertanyaan: refund, PIN, template…"
          ariaLabel="Cari pertanyaan FAQ"
        />
      </div>
      {!needle && (
        <div className="chips" role="group" aria-label="Kategori FAQ">
          {FAQ_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              className="chip"
              aria-label={`Lompat ke kategori ${category.title}`}
              onClick={() =>
                document
                  .getElementById(`faq-kategori-${category.id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              {category.title}
            </button>
          ))}
        </div>
      )}
      {needle && (
        <p className="faq-result-count" role="status">
          {resultCount} pertanyaan cocok dengan “{q.trim()}”
        </p>
      )}
      {categories.length === 0 ? (
        <div className="faq-empty">
          <p>
            Tidak ada pertanyaan yang cocok dengan “{q.trim()}”. Coba kata
            lain, atau tanyakan langsung ke admin.
          </p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setQ("")}
          >
            Tampilkan semua FAQ
          </button>
        </div>
      ) : (
        categories.map((category) => (
          <section
            key={category.id}
            id={`faq-kategori-${category.id}`}
            className="faq-category"
            aria-label={category.title}
          >
            <div className="faq-category-head">
              <h2>{category.title}</h2>
              <span>{category.items.length} pertanyaan</span>
            </div>
            <div className="faq">
              {category.items.map((item) => (
                <FaqItem
                  key={item.id}
                  id={item.id}
                  question={item.question}
                  headingLevel={3}
                  open={openFaq === item.id}
                  onToggle={() => toggleFaq(item.id)}
                >
                  {item.answer.map((paragraph) => (
                    <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                  ))}
                </FaqItem>
              ))}
            </div>
          </section>
        ))
      )}
      <section className="faq-cta" aria-label="Masih ada pertanyaan">
        <h2>Masih ada pertanyaan?</h2>
        <p>
          Lihat katalog blueprint dan baca preview{" "}
          <span className="free-text">gratis</span> bab awalnya, atau
          tanyakan langsung ke admin KasirSolo.
        </p>
        <div className="faq-cta-btns">
          <button
            type="button"
            className="btn btn-lime"
            onClick={() => go({ name: "catalog" })}
          >
            Lihat Katalog Ide
          </button>
          {adminWhatsapp ? (
            <a
              className="btn btn-ghost"
              href={`https://wa.me/${adminWhatsapp}?text=${encodeURIComponent(
                "Halo admin KasirSolo, saya mau bertanya soal Ide Bisnis.",
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              Tanya Admin via WhatsApp
            </a>
          ) : (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => go({ name: "mine" })}
            >
              Ke Blueprint Saya
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

/* Paginasi katalog (keputusan pemilik 2026-12-14): maksimal 12
   kartu per halaman, kontrol custom Sebelumnya/Berikutnya + nomor
   halaman. Nomor yang ditampilkan diringkas dengan elipsis bila
   halamannya banyak supaya kontrol tetap muat di HP. */
const CATALOG_PAGE_SIZE = 12;
function catalogPageNumbers(
  page: number,
  pageCount: number,
): (number | null)[] {
  if (pageCount <= 7)
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  const wanted = [1, page - 1, page, page + 1, pageCount].filter(
    (n, i, all) => n >= 1 && n <= pageCount && all.indexOf(n) === i,
  );
  const out: (number | null)[] = [];
  for (const n of wanted.sort((a, z) => a - z)) {
    const prev = out[out.length - 1];
    if (typeof prev === "number" && n - prev > 1) out.push(null);
    out.push(n);
  }
  return out;
}

function Catalog({
  go,
  account,
  activeSlugs,
  pendingSlugs,
  initialModal,
  initialQ,
  compareSlugs,
  onToggleCompare,
  favoriteSlugs,
  onToggleFavorite,
  sharedSlugs,
  onShare,
}: {
  go: (v: View) => void;
  account: Account | null;
  activeSlugs: Set<string>;
  pendingSlugs: Set<string>;
  initialModal?: number;
  initialQ?: string;
  compareSlugs: string[];
  onToggleCompare: (slug: string) => void;
  favoriteSlugs: string[];
  onToggleFavorite: (slug: string) => void;
  sharedSlugs: string[];
  onShare: (slug: string) => void;
}) {
  /* Filter bertahan di cache halaman: kembali dari detail ke
     katalog mendarat dengan pencarian + filter persis seperti
     ditinggalkan. Pencarian eksplisit baru dari beranda (kata
     berbeda dari yang membuka katalog terakhir) memulai segar. */
  const [initialFilter] = useState(() => {
    const cached = pageStateCache.catalog;
    const explicitNew =
      (initialQ !== undefined && cached?.fromQ !== initialQ) ||
      (initialModal !== undefined && cached?.fromModal !== initialModal);
    const start =
      cached && !explicitNew
        ? cached
        : {
            q: initialQ ?? "",
            modal: initialModal ?? 99,
            cat: "Semua",
            home: false,
            freeOnly: false,
            page: 1,
            fromQ: initialQ,
            fromModal: initialModal,
          };
    pageStateCache.catalog = { ...start };
    return start;
  });
  const [q, setQState] = useState(initialFilter.q);
  const [modal, setModalState] = useState(initialFilter.modal);
  const [cat, setCatState] = useState(initialFilter.cat);
  const [home, setHomeState] = useState(initialFilter.home);
  const [freeOnly, setFreeOnlyState] = useState(initialFilter.freeOnly);
  const [page, setPageState] = useState(initialFilter.page ?? 1);
  const cacheFilter = (patch: Partial<typeof initialFilter>) => {
    if (pageStateCache.catalog)
      pageStateCache.catalog = { ...pageStateCache.catalog, ...patch };
  };
  /* Pencarian/filter/urutan berubah -> kembali halaman 1. */
  const setQ = (next: string) => { if (next !== q) { cacheFilter({ page: 1 }); setPageState(1); } cacheFilter({ q: next }); setQState(next); };
  const setModal = (next: number) => { if (next !== modal) { cacheFilter({ page: 1 }); setPageState(1); } cacheFilter({ modal: next }); setModalState(next); };
  const setCat = (next: string) => { if (next !== cat) { cacheFilter({ page: 1 }); setPageState(1); } cacheFilter({ cat: next }); setCatState(next); };
  const setHome = (next: boolean) => { if (next !== home) { cacheFilter({ page: 1 }); setPageState(1); } cacheFilter({ home: next }); setHomeState(next); };
  const setFreeOnly = (next: boolean) => { if (next !== freeOnly) { cacheFilter({ page: 1 }); setPageState(1); } cacheFilter({ freeOnly: next }); setFreeOnlyState(next); };
  const setPage = (next: number) => { cacheFilter({ page: next }); setPageState(next); };
  const catalogQuery = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const entryFor = (slug: string) =>
    catalogQuery.data?.entries.find((e) => e.websiteSlug === slug) ?? null;
  const freeCount = allBlueprints().filter((b) => isFreeBlueprint(entryFor(b.slug))).length;
  /* Kartu pilihan katalog: sumber sama dengan beranda,
     tetap tampil semua halaman/filter; lainnya tanpa duplikat. */
  const pinnedSelection = pinnedBlueprintsFromCatalog(catalogQuery.data);
  const pinnedHampers = pinnedSelection.items;
  /* Mobile: kartu pilihan swipe horisontal snap + indikator titik;
     desktop tetap grid 3 kolom (CSS). */
  const pinnedTrackRef = useRef<HTMLDivElement | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState(0);
  const onPinnedScroll = () => {
    const el = pinnedTrackRef.current;
    if (!el || el.clientWidth === 0) return;
    const card = el.children[0] as HTMLElement | undefined;
    const step = card ? card.offsetWidth + 12 : el.clientWidth;
    setPinnedIndex(Math.max(0, Math.min(pinnedHampers.length - 1, Math.round(el.scrollLeft / step))));
  };
  const goPinned = (i: number) => {
    const el = pinnedTrackRef.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };
  /* Filter Modal/Kategori/Tempat jadi tombol akordeon sejajar kotak
     pencarian (keputusan pemilik 2026-12-11): satu panel terbuka pada
     satu waktu, opsi-opsinya berbaris horizontal di bawah tombol. */
  const [openFilter, setOpenFilter] = useState<"modal" | "kategori" | "tempat" | "materi" | null>(null);
  /* Klik/sentuh di luar area akordeon filter (tombol + panel opsi)
     menutup panelnya; klik opsi di dalam tidak menutup, dan pindah
     ke filter lain tetap jalan. */
  useCloseOnOutsidePointer(
    openFilter !== null,
    (target) =>
      target instanceof Element &&
      target.closest(".catalog-filter-btns, .filter-accordion-panel") !== null,
    () => setOpenFilter(null),
  );
  /* Kartu hanya blueprint berentri katalog tiga-status valid
     (fetchCatalog sudah menyaring entri; di sini kartu bawaan
     tanpa entri nyata ikut disaring — tidak ada lagi kartu
     sintetis Ayam/Es Teh berharga fallback). Katalog tidak
     terjangkau: kartu bawaan tetap tampil dengan label harga
     jujur "belum bisa ditampilkan", bukan katalog kosong. */
  const catalogBlueprints = catalogQuery.data?.reachable
    ? allBlueprints().filter((b) => catalogEntryIsSellable(entryFor(b.slug)))
    : allBlueprints();
  const categories = ["Semua", ...new Set(catalogBlueprints.map((b) => b.category))];
  /* Urutan default katalog: gratis dulu, lalu harga paket
     termurah (keputusan pemilik 2026-12-13); seri = urutan asal. */
  const sortedBlueprints = catalogBlueprints
    .map((b, i) => ({ b, i, price: cheapestPrice(entryFor(b.slug)) }))
    .sort((a, z) => a.price - z.price || a.i - z.i)
    .map(({ b }) => b);
  const filtered = sortedBlueprints.filter((b) => {
    if (pinnedSelection.slugs.includes(b.slug))
      return false;
    if (q && !`${b.title} ${b.category} ${b.appName}`.toLowerCase().includes(q.toLowerCase()))
      return false;
    if (estimateFor(b).modalMin > modal * 1000000) return false;
    if (cat !== "Semua" && b.category !== cat) return false;
    if (home && b.tempat !== "Dari rumah") return false;
    if (freeOnly && !isFreeBlueprint(entryFor(b.slug))) return false;
    return true;
  });
  /* Hasil katalog satu grid rata mengikuti urutan default gratis
     dulu lalu termurah (keputusan pemilik 2026-12-13) — TIDAK
     dikelompokkan per kategori, karena grup kategori mengacak
     urutan harga itu (gratis/termurah harus benar-benar di atas).
     Kategori tetap jadi filter + badge foto kartu. */
  /* Tombol besar Reset pencarian & filter dihapus (keputusan
     pemilik 2026-12-13): tiap filter aktif punya X kecil sendiri
     dan pencarian punya X sendiri. resetFilters hanya tersisa di
     keadaan hasil kosong. */
  /* Paginasi: halaman aktif di-clamp ke jumlah halaman hasil
     filter saat ini (data katalog bisa menyusut/bertambah saat
     polling). Baris jumlah hasil tidak ditampilkan (revisi
     pemilik 2026-12-14); kontrol paginasinya tetap. */
  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / CATALOG_PAGE_SIZE),
  );
  const safePage = Math.min(Math.max(1, page), pageCount);
  const pageItems = filtered.slice(
    (safePage - 1) * CATALOG_PAGE_SIZE,
    safePage * CATALOG_PAGE_SIZE,
  );
  const catalogResultsRef = useRef<HTMLDivElement | null>(null);
  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), pageCount);
    if (target === safePage) return;
    setPage(target);
    /* Pindah halaman mendarat di awal hasil katalog (awal grid),
       bukan atas hero/section. */
    window.requestAnimationFrame(() => {
      catalogResultsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };
  const renderCatalogCard = (b: Blueprint) => (
    <BlueprintCard
      key={b.slug}
      b={b}
      go={go}
      active={activeSlugs.has(b.slug)}
      pending={pendingSlugs.has(b.slug)}
      compareSelected={compareSlugs.includes(b.slug)}
      onToggleCompare={onToggleCompare}
      favorite={favoriteSlugs.includes(b.slug)}
      favoriteNeedsLogin={!account}
      onToggleFavorite={onToggleFavorite}
      shared={sharedSlugs.includes(b.slug)}
      shareNeedsLogin={!account}
      onShare={onShare}
    />
  );
  const resetFilters = () => {
    setQ("");
    setModal(99);
    setCat("Semua");
    setHome(false);
    setFreeOnly(false);
    setOpenFilter(null);
  };
  return (
    <div className="section">
      {/* Kepala katalog satu grid tanpa panel (revisi pemilik
          2026-12-14): teks kiri — judul tunggal, deskripsi gabungan
          katalog + mitra yang mengarahkan ke tombol Daftar/Masuk
          di header — dan ilustrasi mitra yang
          sama persis dengan preview di kanan. Tanpa label/judul
          katalog terpisah, tanpa label mitra, dan tanpa baris
          jumlah hasil; kontrol paginasi tetap. HP menumpuk teks
          lalu ilustrasi ringkas. */}
      <div className="catalog-head">
        <div className="catalog-head-copy">
          <h1 className="sec catalog-head-title">
            Bagikan blueprint, dapat fee
          </h1>
          {/* Deskripsi ringkas sama desktop+mobile (revisi pemilik
              2026-12-14 malam): satu paragraf pendek, Daftar/Masuk
              pink tautan, fee jelas. */}
          <p className="catalog-head-lead">
            Panduan usaha siap jalan: bab materi, SOP &amp; SDM, dan
            pilihan paket. Bab 1–2 <span className="free-text">gratis</span>{" "}
            sebelum membeli.{" "}
            <button
              type="button"
              className="catalog-head-auth-link"
              onClick={() => go({ name: "mine" })}
              aria-label="Daftar atau masuk dengan Akun Kasol"
            >
              Daftar/Masuk
            </button>{" "}
            dapat kode referral, fee <b>8–15%</b> per item terverifikasi.
          </p>
        </div>
        <img
          className="catalog-mitra-art"
          src={catalogMitraArt}
          alt="Ilustrasi membagikan tautan berkode referral, Fee 8-15% per item"
          loading="lazy"
          decoding="async"
        />
      </div>
      {/* Kartu pilihan di bawah kepala katalog mitra, di atas
          cari+filter (keputusan pemilik 2026-12-14); pindah
          halaman/filter kartu lainnya tidak memindahkannya. */}
      {pinnedHampers.length > 0 && (
        <div className="catalog-pinned" aria-label="Kartu pilihan">
          <div
            className="grid3 catalog-pinned-track"
            ref={pinnedTrackRef}
            onScroll={onPinnedScroll}
          >
            {pinnedHampers.map(renderCatalogCard)}
          </div>
          {pinnedHampers.length > 1 && (
            <div className="catalog-pinned-dots" aria-label="Indikator kartu pilihan">
              {pinnedHampers.map((b, i) => (
                <button
                  key={b.slug}
                  type="button"
                  className={i === pinnedIndex ? "on" : ""}
                  aria-label={`Kartu pilihan ${i + 1}: ${b.title}`}
                  aria-current={i === pinnedIndex || undefined}
                  onClick={() => goPinned(i)}
                />
              ))}
            </div>
          )}
        </div>
      )}
      <div className="catalog-toolbar">
        <div className="searchbar catalog-search">
          <SearchField
            value={q}
            onChange={setQ}
            placeholder="Cari ide: snack box, laundry, kopi…"
            ariaLabel="Cari blueprint"
          />
        </div>
        <div className="catalog-filter-btns" role="group" aria-label="Filter katalog">
          {(
            [
              {
                key: "modal",
                label: "Modal",
                value: modal === 99 ? "" : `< Rp${modal} jt`,
                ariaValue: modal === 99 ? "Semua" : `< Rp${modal} jt`,
                active: modal !== 99,
                reset: () => setModal(99),
              },
              {
                key: "kategori",
                label: "Kategori",
                value: cat === "Semua" ? "" : cat,
                ariaValue: cat,
                active: cat !== "Semua",
                reset: () => setCat("Semua"),
              },
              {
                key: "tempat",
                label: "Tempat",
                value: home ? "Dari rumah" : "",
                ariaValue: home ? "Bisa dari rumah" : "Semua",
                active: home,
                reset: () => setHome(false),
              },
              {
                key: "materi",
                label: "Materi",
                value: freeOnly ? "Gratis" : "",
                ariaValue: freeOnly ? "Materi gratis" : "Semua materi",
                active: freeOnly,
                reset: () => setFreeOnly(false),
              },
            ] as const
          ).map((f) => (
            /* Label "Semua" disembunyikan dari tombol (keputusan
               pemilik 2026-12-13): tombol hanya Modal/Kategori/
               Tempat/Materi, nilainya tampil hanya saat filter
               aktif. X kecil di pojok kanan atas mereset filter
               itu saja, tanpa membuka/menutup akordeonnya. */
            <span key={f.key} className="filter-accordion-wrap">
              <button
                type="button"
                id={`filter-btn-${f.key}`}
                className={`filter-accordion-btn${openFilter === f.key ? " open" : ""}${f.active ? " active" : ""}${f.key === "materi" && f.active ? " is-free" : ""}`}
                aria-expanded={openFilter === f.key}
                aria-controls={`filter-panel-${f.key}`}
                aria-label={`Filter ${f.label}: ${f.ariaValue}`}
                onClick={() => setOpenFilter((cur) => (cur === f.key ? null : f.key))}
              >
                <span className="filter-accordion-name">{f.label}</span>
                {f.active && (
                  <span
                    className={`filter-accordion-value${f.key === "materi" ? " free-text" : ""}`}
                  >
                    {f.value}
                  </span>
                )}
                <svg
                  className="filter-accordion-chev"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {f.active && (
                <button
                  type="button"
                  className="filter-reset-x"
                  aria-label={`Reset filter ${f.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    f.reset();
                  }}
                >
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </span>
          ))}
        </div>
        {openFilter && (
          <div
            id={`filter-panel-${openFilter}`}
            className="filter-accordion-panel"
            role="region"
            aria-labelledby={`filter-btn-${openFilter}`}
          >
            {openFilter === "modal" &&
              (
                [
                  [2, "< Rp2 jt"],
                  [5, "< Rp5 jt"],
                  [10, "< Rp10 jt"],
                  [99, "Semua"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  className={`chip${modal === value ? " on" : ""}`}
                  aria-pressed={modal === value}
                  onClick={() => setModal(value)}
                >
                  {label}
                </button>
              ))}
            {openFilter === "kategori" &&
              categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`chip${cat === c ? " on" : ""}`}
                  aria-pressed={cat === c}
                  onClick={() => setCat(c)}
                >
                  {c}
                </button>
              ))}
            {openFilter === "materi" && (
              <>
                <button
                  type="button"
                  className={`chip${!freeOnly ? " on" : ""}`}
                  aria-pressed={!freeOnly}
                  onClick={() => setFreeOnly(false)}
                >
                  Semua materi
                </button>
                <button
                  type="button"
                  className={`chip chip-free${freeOnly ? " on" : ""}`}
                  aria-pressed={freeOnly}
                  onClick={() => setFreeOnly(true)}
                >
                  Materi <span className="free-text">gratis</span> · {freeCount}
                </button>
              </>
            )}
            {openFilter === "tempat" && (
              <>
                <button
                  type="button"
                  className={`chip${!home ? " on" : ""}`}
                  aria-pressed={!home}
                  onClick={() => setHome(false)}
                >
                  Semua
                </button>
                <button
                  type="button"
                  className={`chip${home ? " on" : ""}`}
                  aria-pressed={home}
                  onClick={() => setHome(true)}
                >
                  Bisa dari rumah
                </button>
              </>
            )}
          </div>
        )}
      </div>
      <div className="catalog-results" ref={catalogResultsRef}>
      {filtered.length === 0 ? (
        <div className="empty">
          <b>Tidak ada blueprint yang cocok.</b>
          <br />
          Coba longgarkan filter modal atau kategori.
          <div style={{ marginTop: 16 }}>
            <button type="button" className="btn btn-deep btn-sm" onClick={resetFilters}>
              Reset filter
            </button>
          </div>
        </div>
      ) : (
        <>
        <div className="grid3">
              {pageItems.map(renderCatalogCard)}
        </div>
        {pageCount > 1 && (
          <nav className="catalog-pagination" aria-label="Paginasi katalog">
            <button
              type="button"
              className="catalog-page-btn catalog-page-nav"
              disabled={safePage <= 1}
              aria-label="Halaman sebelumnya"
              onClick={() => goToPage(safePage - 1)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
              Sebelumnya
            </button>
            {catalogPageNumbers(safePage, pageCount).map((n, i) =>
              n === null ? (
                <span key={`ellipsis-${i}`} className="catalog-page-ellipsis" aria-hidden="true">…</span>
              ) : (
                <button
                  key={n}
                  type="button"
                  className={`catalog-page-btn${n === safePage ? " is-active" : ""}`}
                  aria-current={n === safePage ? "page" : undefined}
                  aria-label={`Halaman ${n}`}
                  onClick={() => goToPage(n)}
                >
                  {n}
                </button>
              ),
            )}
            <button
              type="button"
              className="catalog-page-btn catalog-page-nav"
              disabled={safePage >= pageCount}
              aria-label="Halaman berikutnya"
              onClick={() => goToPage(safePage + 1)}
            >
              Berikutnya
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </nav>
        )}
        </>
      )}
      </div>
    </div>
  );
}

/* Harga paket dibaca dari Katalog Control (site_content.
   ide_bisnis_catalog lewat aksi getCatalog), bukan hardcode website.
   Entri belum ada / belum tampil / harga kosong = paket belum bisa
   dibeli; server menegakkan aturan yang sama saat checkout dan
   menyimpan snapshot amount-nya ke pesanan. */
type CatalogEntry = ApiResponse<typeof api, "getCatalog">["entries"][number];

function useCatalogEntry(websiteSlug: string) {
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 30_000,
    /* Status tampil + harga katalog Control ikut segar berkala
       tanpa deploy/memuat ulang, pola sama konten CMS. */
    refetchInterval: 60_000,
  });
  const entry: CatalogEntry | null =
    catalog.data?.entries.find((e) => e.websiteSlug === websiteSlug) ?? null;
  const priceFor = (pkg: PackageId): number | null => {
    if (!catalogEntryIsSellable(entry)) return null;
    const price = entry.packages[pkg].price;
    return price !== null && price > 0 ? price : null;
  };
  return { catalog, entry, priceFor };
}

function catalogPriceLabel(
  catalog: ReturnType<typeof useCatalogEntry>["catalog"],
  entry: CatalogEntry | null,
  price: number | null,
  pkg?: PackageId,
): string {
  if (catalog.isPending) return "Memuat harga…";
  if (!catalog.data?.reachable) return "Harga belum bisa ditampilkan";
  if (!catalogEntryIsSellable(entry)) return "Belum ditampilkan untuk dijual";
  if (price === null || price <= 0)
    return pkg === "blueprint" && isFreeBlueprint(entry) ? "Gratis" : "Harga menyusul";
  return rupiah(price);
}

/* Tray perbandingan melayang di bawah (keputusan pemilik
   2026-12-11): muncul saat ada blueprint dipilih dari kartu, chip
   nama bisa dihapus satu-satu, Hapus semua mengosongkan pilihan,
   tombol Bandingkan (n) hanya aktif bila n>=2 — bila baru satu,
   petunjuknya tampil di tray yang sama. Di HP tray duduk di atas
   bottom nav; ruang scroll aman ditambah lewat .has-compare-tray
   supaya konten bawah tidak tertutup permanen. */
function CompareTray({
  slugs,
  onRemove,
  onClear,
  onOpen,
}: {
  slugs: string[];
  onRemove: (slug: string) => void;
  onClear: () => void;
  onOpen: () => void;
}) {
  return (
    <div
      className="compare-tray bottom-safe-offset-5"
      role="region"
      aria-label="Blueprint dipilih untuk dibandingkan"
    >
      <div className="compare-tray-chips">
        {slugs.map((slug) => {
          const b = bySlug(slug);
          return (
            <span key={slug} className="compare-chip">
              <span>{b.title}</span>
              <button
                type="button"
                aria-label={`Hapus ${b.title} dari perbandingan`}
                onClick={() => onRemove(slug)}
              >
                ×
              </button>
            </span>
          );
        })}
      </div>
      <div className="compare-tray-actions">
        {slugs.length < 2 && (
          <span className="compare-tray-hint">Pilih 1 blueprint lagi</span>
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
          Hapus semua
        </button>
        <button
          type="button"
          className="btn btn-lime btn-sm compare-tray-open"
          disabled={slugs.length < 2}
          aria-label={
            slugs.length < 2
              ? "Bandingkan — pilih 1 blueprint lagi dulu"
              : `Bandingkan ${slugs.length} blueprint terpilih`
          }
          onClick={onOpen}
        >
          Bandingkan ({slugs.length})
        </button>
      </div>
    </div>
  );
}

/* Tabel perbandingan blueprint (keputusan pemilik 2026-12-11):
   kolom per blueprint terpilih, baris dari field nyata data katalog
   yang sama dengan detail (modal, margin, BEP, balik modal,
   bab, dokumen Template, aplikasi bundle, kategori, tempat, waktu
   mulai) dan harga ketiga paket dari Katalog Control — harga
   kosong/belum tampil jujur "—" + catatan pola yang sama dengan
   detail, tidak ada harga karangan. Di HP tabel digeser horizontal
   dengan kolom label baris tetap terlihat (sticky).
   Sorot perbedaan (keputusan pemilik 2026-12-11): baris yang nilai
   tampilnya tidak sama persis di semua kolom terpilih disorot
   (latar cyan, nilai tebal cyan, chip teks "Beda" di label);
   baris yang sama di semua kolom tampil redup. Hanya berbeda vs
   sama — tidak ada penanda mana yang terbaik/termenang. */
function CompareModal({
  open,
  slugs,
  onClose,
  go,
}: {
  open: boolean;
  slugs: string[];
  onClose: () => void;
  go: (v: View) => void;
}) {
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 30_000,
    /* Status tampil + harga katalog Control ikut segar berkala
       tanpa deploy/memuat ulang, pola sama konten CMS. */
    refetchInterval: 60_000,
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);
  if (!open) return null;
  const items = slugs.map(bySlug);
  const entryFor = (b: Blueprint): CatalogEntry | null =>
    catalog.data?.entries.find((e) => e.websiteSlug === b.slug) ?? null;
  const priceCell = (b: Blueprint, pkg: PackageId) => {
    const entry = entryFor(b);
    if (isPackageHidden(entry, pkg)) {
      return (
        <span className="compare-price-empty">
          <b aria-hidden="true">—</b>
        </span>
      );
    }
    const rawPrice = catalogEntryIsSellable(entry) && entry ? entry.packages[pkg].price : null;
    const price = rawPrice !== null && rawPrice > 0 ? rawPrice : null;
    if (price === null) {
      return (
        <span className="compare-price-empty">
          <b aria-hidden="true">—</b>
          <small
            className={
              catalogPriceLabel(catalog, entry, null, pkg) === "Gratis"
                ? "is-free"
                : undefined
            }
          >
            {catalogPriceLabel(catalog, entry, null, pkg)}
          </small>
        </span>
      );
    }
    const before = entry?.packages[pkg].priceBefore ?? null;
    const discounted = before !== null && before > price;
    return (
      <span className={`compare-price${discounted ? " has-discount" : ""}`}>
        <span className="price-after">{rupiah(price)}</span>
        {discounted && before !== null && (
          <small>
            <s>{rupiah(before)}</s>
          </small>
        )}
      </span>
    );
  };
  /* Kunci ternormalisasi dari nilai yang sama dengan yang
     ditampilkan, untuk menentukan baris berbeda vs sama: harga
     kosong ("—" + catatan) vs terisi = berbeda, harga sama tapi
     harga coret beda juga berbeda karena tampilannya beda. */
  const normKey = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  const priceKey = (b: Blueprint, pkg: PackageId) => {
    const entry = entryFor(b);
    if (isPackageHidden(entry, pkg)) return "tidak-dijual";
    const rawPrice = catalogEntryIsSellable(entry) && entry ? entry.packages[pkg].price : null;
    const price = rawPrice !== null && rawPrice > 0 ? rawPrice : null;
    if (price === null) return `kosong:${normKey(catalogPriceLabel(catalog, entry, null, pkg))}`;
    const before = entry?.packages[pkg].priceBefore ?? null;
    return `harga:${price}:${before !== null && before > price ? before : ""}`;
  };
  const rows: {
    label: string;
    key: (b: Blueprint) => string;
    value: (b: Blueprint) => ReactNode;
  }[] = [
    { label: "Kategori", key: (b) => normKey(b.category), value: (b) => b.category },
    { label: "Tempat usaha", key: (b) => normKey(b.tempat), value: (b) => b.tempat },
    { label: "Waktu mulai", key: (b) => normKey(estimateFor(b).waktuMulai), value: (b) => estimateFor(b).waktuMulai },
    { label: "Modal (estimasi)", key: (b) => normKey(modalLabel(b)), value: (b) => modalLabel(b) },
    { label: "Margin kotor (estimasi)", key: (b) => normKey(estimateFor(b).margin), value: (b) => estimateFor(b).margin },
    {
      label: "BEP / target sehat (estimasi)",
      key: (b) => normKey(estimateFor(b).bep.replace("±", "")),
      value: (b) => `${estimateFor(b).bep.replace("±", "")} · ${estimateFor(b).bepLabel}`,
    },
    {
      label: "Balik modal (estimasi)",
      key: (b) => normKey(estimateFor(b).balikModal),
      value: (b) => estimateFor(b).balikModal,
    },
    {
      label: "Bab materi",
      key: (b) => `${chapterCountFor(b)} bab`,
      value: (b) => `${chapterCountFor(b)} bab`,
    },
    {
      label: "Dokumen Template",
      key: (b) => `${templateCountFor(b.slug)} dokumen`,
      value: (b) => `${templateCountFor(b.slug)} dokumen`,
    },
    /* Blueprint tanpa aplikasi (harga paket aplikasi kosong):
       baris aplikasi + harga paket aplikasi hilang bila semua
       yang dibandingkan begitu; campuran tampil "—" di kolom
       yang tidak menjualnya. Label harga template mengikuti
       nama paketnya (tanpa aplikasi = Blueprint + Template SOP). */
    ...(items.every((b) => isPackageHidden(entryFor(b), "blueprint_app"))
      ? []
      : [
          {
            label: "Aplikasi bundle",
            key: (b: Blueprint) =>
              isPackageHidden(entryFor(b), "blueprint_app")
                ? "tidak-dijual"
                : normKey(b.appName),
            value: (b: Blueprint) =>
              isPackageHidden(entryFor(b), "blueprint_app") ? "—" : b.appName,
          },
        ]),
    {
      label: "Harga Blueprint Saja",
      key: (b) => priceKey(b, "blueprint"),
      value: (b) => priceCell(b, "blueprint"),
    },
    ...(items.every((b) => isPackageHidden(entryFor(b), "blueprint_app"))
      ? []
      : [
          {
            label: "Harga Blueprint + Aplikasi",
            key: (b: Blueprint) => priceKey(b, "blueprint_app"),
            value: (b: Blueprint) => priceCell(b, "blueprint_app"),
          },
        ]),
    ...(items.every((b) =>
      isPackageHidden(entryFor(b), templatePackageFor(entryFor(b))),
    )
      ? []
      : [
          {
            label: items.every((b) =>
              isPackageHidden(entryFor(b), "blueprint_app"),
            )
              ? "Harga Blueprint + Template SOP"
              : "Harga paket + Template (paling lengkap)",
            key: (b: Blueprint) => priceKey(b, templatePackageFor(entryFor(b))),
            value: (b: Blueprint) => priceCell(b, templatePackageFor(entryFor(b))),
          },
        ]),
  ];
  /* Berbeda bila tidak semua kolom bernilai sama (2 sama + 1 beda
     tetap berbeda). */
  const rowDiff = rows.map((row) => new Set(items.map((b) => row.key(b))).size > 1);
  const diffCount = rowDiff.filter(Boolean).length;
  return (
    <div className="ws-modal-backdrop pb-safe" onClick={onClose}>
      <div
        className="ws-modal compare-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Perbandingan blueprint"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ws-modal-head">
          <span className="eyebrow">Perbandingan blueprint</span>
          <button
            type="button"
            className="ws-modal-close tooltip-below"
            aria-label="Tutup perbandingan"
            data-tooltip="Tutup"
            autoFocus
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <h4>Bandingkan {items.length} blueprint</h4>
        <div className="ws-modal-status">
          <p style={{ margin: 0 }}>
            Harga paket yang tampil adalah harga resmi dan tercatat
            sebagai harga pesananmu saat checkout.
          </p>
        </div>
        <div className="compare-legend">
          <span className="compare-diff-chip">Beda</span>
          <span>
            <b>
              {diffCount} dari {rows.length} poin berbeda
            </b>{" "}
            — baris bertanda Beda disorot, baris tanpa tanda sama di semua blueprint
            terpilih.
          </span>
        </div>
        <div className="compare-scroll">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col" className="compare-label-cell">
                  <span className="compare-sr-only">Aspek perbandingan</span>
                </th>
                {items.map((b) => (
                  <th key={b.slug} scope="col">
                    <img src={blueprintImg(b)} alt={b.imgAlt} loading="lazy" draggable={false} />
                    <span className="compare-col-title">{b.title}</span>
                    <span className="compare-col-cat">{b.category}</span>
                    <button
                      type="button"
                      className="btn btn-deep btn-sm"
                      aria-label={`Lihat detail blueprint ${b.title}`}
                      onClick={() => {
                        onClose();
                        go({ name: "detail", slug: b.slug });
                      }}
                    >
                      Lihat Detail
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={row.label}
                  className={rowDiff[i] ? "compare-row-diff" : "compare-row-same"}
                >
                  <th scope="row" className="compare-label-cell">
                    <span className="compare-label-text">{row.label}</span>
                    {rowDiff[i] && <span className="compare-diff-chip">Beda</span>}
                  </th>
                  {items.map((b) => (
                    <td key={b.slug}>{row.value(b)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ws-modal-foot">
          <button type="button" className="btn btn-back" onClick={onClose}>
            ← Kembali
          </button>
        </div>
      </div>
    </div>
  );
}

function packageDesc(
  id: PackageId,
  b: Blueprint,
  entry?: PackageCatalogEntry,
): string {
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
  if (isPackageHidden(entry ?? null, "blueprint_app"))
    return `Isi Blueprint Saja + ${templateCountFor(b.slug)} template SOP khas ${b.title}, bisa disesuaikan & diunduh PDF.`;
  return `Isi Blueprint + Aplikasi + ${templateCountFor(b.slug)} template SOP khas ${b.title}, bisa disesuaikan & diunduh PDF.`;
}

/* Label paket terpilih yang sama dipakai kartu kiri detail, panel
   Pilih Paket, kartu kiri checkout, dan ringkasan pesanan — semuanya
   membaca state pkg yang sama, jadi tidak ada yang tertinggal statis. */
function selectedPackageLabel(
  id: PackageId,
  b: Blueprint,
  entry?: PackageCatalogEntry,
): string {
  return packageNameFor(entry ?? null, id).replace(
    "Aplikasi",
    `Aplikasi ${b.appName}`,
  );
}

/* Status kartu bab tab Materi tampil IKON SAJA agak besar (keputusan
   pemilik 2026-12-11), tanpa teks status yang terlihat. Makna status
   tetap utuh di aria-label kartu + tooltip custom (data-tooltip,
   bukan title bawaan browser). Ikonnya (keputusan pemilik
   2026-12-13): materi gratis/terverifikasi/preview gratis/contoh
   template yang terbuka = gembok TERBUKA hijau, terkunci
   (berurutan maupun sesudah beli) = gembok tertutup magenta,
   menunggu verifikasi = jam, checklist penuh = centang dalam
   lingkaran. Perlakuan yang sama di kartu dokumen template dan
   daftar bab halaman belajar; penanda dokumen yang sudah
   disesuaikan = ikon pensil kecil. */
type ChapterStatusKind = "preview" | "done" | "locked" | "open" | "pending";

function ChapterStatusIcon({
  kind,
  size = 30,
}: {
  kind: ChapterStatusKind;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {kind === "preview" || kind === "open" ? (
        /* Gembok terbuka: belenggu terangkat miring ke kanan atas,
           jelas beda dari gembok tertutup yang belenggunya rapat. */
        <>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2.2" />
          <path d="M8 10.5V7.2a4 4 0 0 1 7.7-1.5" />
          <circle cx="12" cy="15.5" r="1.15" fill="currentColor" stroke="none" />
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

/* Lencana status di kanan kartu bab/dokumen: semua keadaan
   berikon + tooltip, termasuk terbuka (gembok terbuka hijau). */
function ChapterStatusBadge({
  status,
  size,
}: {
  status: { kind: ChapterStatusKind; label: string };
  size?: number;
}) {
  return (
    <span
      className={`chapter-status-icon is-${status.kind}`}
      data-tooltip={status.label}
      aria-hidden="true"
    >
      <ChapterStatusIcon kind={status.kind} size={size} />
    </span>
  );
}

/* Status kartu dokumen template (tab Template detail, rujukan bab
   di halaman belajar, daftar perpustakaan): ikon saja 30px sama
   seperti kartu bab, label lama utuh di aria-label + tooltip.
   Urutan penentuannya sama persis dengan teks status sebelumnya —
   perilaku klik dan hak akses tidak berubah. */
function templateCardStatus(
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
function TemplateEditedMark() {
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

/* SEO halaman detail blueprint: meta.seo CMS Supabase adalah
   sumber utama, seo entri katalog mengisi field yang kosong, lalu
   fallback dari data blueprint nyata (judul, tagline, estimasi,
   jumlah bab/dokumen, poster, harga paket katalog). Head diganti
   selama detail dibuka dan dipulihkan persis saat pindah halaman,
   jadi title/description/canonical/OG/Twitter/JSON-LD tidak bocor
   ke beranda/katalog/FAQ. URL kanonis memakai domain publik +
   rute hash detail yang sama dengan tautan Bagikan (rute bersih
   Astro belum cutover, tidak menunjuk URL yang belum hidup). */
function absoluteSeoUrl(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  if (/^https:\/\//i.test(value)) return value;
  if (/^\/(?!\/)/.test(value)) return `${PUBLIC_SITE_URL}${value}`;
  return fallback;
}

function truncateSeoText(value: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function useDetailSeo(b: Blueprint, entry: CatalogEntry | null) {
  const cmsSeo = seoFor(b);
  const catalogSeo = entry?.seo ?? null;
  const canonical = absoluteSeoUrl(
    cmsSeo?.canonicalUrl ?? catalogSeo?.canonicalUrl,
    shareUrlFor(b.slug, null),
  );
  const rawTitle =
    cmsSeo?.title ??
    catalogSeo?.title ??
    `Blueprint ${b.title} | Ide Bisnis by KasirSolo`;
  const title = /kasirsolo|ide bisnis/i.test(rawTitle)
    ? rawTitle
    : `${rawTitle} | Ide Bisnis by KasirSolo`;
  const estimate = estimateFor(b);
  const modal = modalLabel(b);
  const chapterCount = chaptersFor(b).length;
  const templateCount = templateCountFor(b.slug);
  const fallbackDescription = [
    b.tagline || b.desc,
    `Blueprint ${b.title} berisi ${chapterCount} bab materi, checklist, worksheet, dan ${templateCount} dokumen Template SOP.`,
    modal !== "—"
      ? `Estimasi modal ${modal}, margin ${estimate.margin}, BEP ${estimate.bep}.`
      : `Estimasi margin ${estimate.margin}, BEP ${estimate.bep}.`,
  ].join(" ");
  const description = truncateSeoText(
    cmsSeo?.description ?? catalogSeo?.description ?? fallbackDescription,
    170,
  );
  const keywords = [
    ...(cmsSeo?.keywords ?? []),
    ...(catalogSeo?.keywords ?? []),
    b.title,
    `blueprint ${b.title}`,
    `ide usaha ${b.category}`,
    "blueprint bisnis",
    "modal usaha",
    "SOP usaha",
    "checklist bisnis",
  ].filter(
    (keyword, index, all) =>
      all.findIndex((item) => item.toLowerCase() === keyword.toLowerCase()) === index,
  );
  const fallbackImage = `${PUBLIC_SITE_URL}/icon-512.svg`;
  /* OG/share: foto bersih katalog/CMS lebih dulu; URL poster lama
     berteks dari seo/katalog mana pun dilewati (sanitasi yang sama
     dengan kartu), fallback terakhir logo — bukan poster lama. */
  const image = absoluteSeoUrl(
    cleanBlueprintImageUrl(cmsSeo?.imageUrl) ??
      cleanBlueprintImageUrl(catalogSeo?.imageUrl) ??
      cleanBlueprintImageUrl(entry?.imageUrl) ??
      cleanBlueprintImageUrl(blueprintImg(b)),
    fallbackImage,
  );
  const isFallbackImage = image === fallbackImage;
  const unavailable = entry !== null && !catalogEntryIsSellable(entry);
  const robots = unavailable
    ? "noindex, nofollow"
    : (cmsSeo?.robots ??
      catalogSeo?.robots ??
      "index, follow, max-image-preview:large, max-snippet:-1");
  const offers =
    catalogEntryIsSellable(entry) && entry
      ? availablePackages(entry).flatMap((pkg) => {
          const price = entry.packages[pkg.id].price;
          const effectivePrice =
            pkg.id === "blueprint" && isFreeBlueprint(entry)
              ? 0
              : price !== null && price > 0
                ? price
                : null;
          return effectivePrice === null
            ? []
            : [
                {
                  "@type": "Offer",
                  name: packageNameFor(entry, pkg.id),
                  price: effectivePrice,
                  priceCurrency: "IDR",
                  availability: "https://schema.org/InStock",
                  url: canonical,
                },
              ];
        })
      : [];
  const seoFaq = cmsSeo?.faq.length ? cmsSeo.faq : (catalogSeo?.faq ?? []);
  const cheapestOffer = offers.length
    ? Math.min(...offers.map((offer) => offer.price))
    : null;
  const payload = {
    title,
    description,
    keywords: keywords.join(", "),
    canonical,
    image,
    imageAlt: b.imgAlt || b.title,
    isFallbackImage,
    robots,
    type: cmsSeo?.type ?? catalogSeo?.type ?? "product",
    cheapestOffer,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Product",
          "@id": `${canonical}#product`,
          name: b.title,
          description,
          category: b.category,
          image,
          url: canonical,
          ...(entry ? { sku: entry.key } : {}),
          brand: { "@type": "Organization", name: "KasirSolo" },
          ...(offers.length === 1
            ? { offers: offers[0] }
            : offers.length > 1
              ? {
                  offers: {
                    "@type": "AggregateOffer",
                    priceCurrency: "IDR",
                    lowPrice: Math.min(...offers.map((offer) => offer.price)),
                    highPrice: Math.max(...offers.map((offer) => offer.price)),
                    offerCount: offers.length,
                    offers,
                  },
                }
              : {}),
        },
        ...(seoFaq.length
          ? [
              {
                "@type": "FAQPage",
                mainEntity: seoFaq.map((item) => ({
                  "@type": "Question",
                  name: item.question,
                  acceptedAnswer: { "@type": "Answer", text: item.answer },
                })),
              },
            ]
          : []),
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Beranda",
              item: `${PUBLIC_SITE_URL}/#beranda`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Katalog Ide",
              item: `${PUBLIC_SITE_URL}/#katalog`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: b.title,
              item: canonical,
            },
          ],
        },
      ],
    },
  };
  const serialized = JSON.stringify(payload);

  useEffect(() => {
    const seo = JSON.parse(serialized) as typeof payload;
    const previousTitle = document.title;
    document.title = seo.title;
    const touched: {
      element: Element;
      attribute: string;
      previous: string | null;
      created: boolean;
    }[] = [];
    const setHeadAttribute = (
      selector: string,
      create: () => Element,
      attribute: string,
      value: string | null,
    ) => {
      let element = document.head.querySelector(selector);
      const created = !element;
      if (!element) {
        if (value === null) return;
        element = create();
        document.head.appendChild(element);
      }
      touched.push({
        element,
        attribute,
        previous: element.getAttribute(attribute),
        created,
      });
      if (value === null) element.removeAttribute(attribute);
      else element.setAttribute(attribute, value);
    };
    const setMeta = (
      attributeName: "name" | "property",
      attributeValue: string,
      content: string | null,
    ) =>
      setHeadAttribute(
        `meta[${attributeName}="${attributeValue}"]`,
        () => {
          const meta = document.createElement("meta");
          meta.setAttribute(attributeName, attributeValue);
          return meta;
        },
        "content",
        content,
      );

    setMeta("name", "description", seo.description);
    setMeta("name", "keywords", seo.keywords);
    setMeta("name", "robots", seo.robots);
    setHeadAttribute(
      'link[rel="canonical"]',
      () => {
        const link = document.createElement("link");
        link.setAttribute("rel", "canonical");
        return link;
      },
      "href",
      seo.canonical,
    );
    setMeta("property", "og:type", seo.type);
    setMeta("property", "og:title", seo.title);
    setMeta("property", "og:description", seo.description);
    setMeta("property", "og:url", seo.canonical);
    setMeta("property", "og:image", seo.image);
    setMeta("property", "og:image:alt", seo.imageAlt);
    setMeta(
      "property",
      "og:image:type",
      seo.isFallbackImage ? "image/svg+xml" : null,
    );
    setMeta("property", "og:image:width", seo.isFallbackImage ? "512" : null);
    setMeta("property", "og:image:height", seo.isFallbackImage ? "512" : null);
    setMeta(
      "property",
      "product:price:amount",
      seo.cheapestOffer === null ? null : String(seo.cheapestOffer),
    );
    setMeta(
      "property",
      "product:price:currency",
      seo.cheapestOffer === null ? null : "IDR",
    );
    setMeta(
      "name",
      "twitter:card",
      seo.isFallbackImage ? "summary" : "summary_large_image",
    );
    setMeta("name", "twitter:title", seo.title);
    setMeta("name", "twitter:description", seo.description);
    setMeta("name", "twitter:image", seo.image);
    setMeta("name", "twitter:image:alt", seo.imageAlt);

    let script = document.head.querySelector<HTMLScriptElement>(
      'script[data-idebisnis-detail-json-ld="true"]',
    );
    const createdScript = !script;
    const previousScript = script?.textContent ?? null;
    if (!script) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.dataset.idebisnisDetailJsonLd = "true";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(seo.jsonLd).replace(/</g, "\\u003c");

    return () => {
      document.title = previousTitle;
      for (const item of [...touched].reverse()) {
        if (item.created) item.element.remove();
        else if (item.previous === null) item.element.removeAttribute(item.attribute);
        else item.element.setAttribute(item.attribute, item.previous);
      }
      if (createdScript) script.remove();
      else script.textContent = previousScript;
    };
  }, [serialized]);
}

/* FAQ dari objek seo Supabase tampil terlihat di detail dengan
   isi yang sama persis FAQPage JSON-LD-nya; blueprint tanpa faq
   seo tidak menampilkan bagian ini (tidak dikarang). */
function DetailSeoFaq({ b, entry }: { b: Blueprint; entry: CatalogEntry | null }) {
  const cmsSeo = seoFor(b);
  const items = cmsSeo?.faq.length ? cmsSeo.faq : (entry?.seo?.faq ?? []);
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  useCloseOnOutsidePointer(
    openIndex !== null,
    (target) =>
      target instanceof Element &&
      target.closest(".detail-seo-faq .faq-item") !== null,
    () => setOpenIndex(null),
  );
  if (items.length === 0) return null;
  return (
    <section className="detail-seo-faq" aria-label={`Tanya jawab ${b.title}`}>
      <span className="eyebrow">Tanya jawab</span>
      <h2 className="sec" style={{ marginTop: 10 }}>
        Sering ditanyakan soal {b.title}
      </h2>
      <div className="detail-seo-faq-list">
        {items.map((item, index) => (
          <FaqItem
            key={item.question}
            id={`detail-seo-faq-${b.slug}-${index}`}
            question={item.question}
            open={openIndex === index}
            headingLevel={3}
            onToggle={() => setOpenIndex(openIndex === index ? null : index)}
          >
            <p>{item.answer}</p>
          </FaqItem>
        ))}
      </div>
    </section>
  );
}

function Detail({
  b,
  initialTab,
  pkg: requestedPkg,
  onPkgChange,
  go,
  goBack,
  onOpenCalc,
  active,
  pending,
  templateActive,
  pendingTemplate,
  progress,
  worksheet,
  templateEdits,
  favorite,
  favoriteNeedsLogin,
  onToggleFavorite,
  shared,
  shareNeedsLogin,
  onShare,
}: {
  b: Blueprint;
  initialTab?: "ringkasan" | "materi" | "template";
  pkg: PackageId;
  onPkgChange: (pkg: PackageId) => void;
  go: (v: View) => void;
  goBack: (fallback: View) => void;
  onOpenCalc: (slug?: string) => void;
  active: boolean;
  pending: boolean;
  templateActive: boolean;
  pendingTemplate: boolean;
  progress: State["progress"];
  worksheet: State["worksheet"];
  templateEdits: State["templateEdits"];
  /* Favorit per Akun Kasol sama seperti kartu katalog (keputusan
     pemilik 2026-12-12): klik hati wajib login dulu, tersimpan
     per akun dan tampil di dashboard Blueprint Saya. */
  favorite?: boolean;
  favoriteNeedsLogin?: boolean;
  onToggleFavorite?: (slug: string) => void;
  /* Bagikan sama seperti kartu katalog + favorit (keputusan
     pemilik 2026-12-14): ikon 1:1 seukuran hati di kanan hati pada
     foto detail membuka lembar berbagi yang sama; wajib Akun
     Kasol (belum masuk daftar dulu), aktif terisi sesudah tautan
     dibagikan/disalin. */
  shared?: boolean;
  shareNeedsLogin?: boolean;
  onShare?: (slug: string) => void;
}) {
  /* Tab Isi Blueprint (keputusan pemilik 2026-12-11): "Materi"
     (daftar bab) default aktif, "Template" menampung blok dokumen
     Template SOP yang dulu tampil di bawah daftar bab. Berganti
     tab murni state lokal — tanpa reload, tanpa mengubah data.
     initialTab dari hash (#detail/<slug>/template) membuka tab
     Template langsung; perubahan hash saat halaman sudah terbuka
     ikut disinkronkan. */
  /* Tab bertahan di cache halaman per blueprint: kembali dari
     belajar/template/checkout ke detail mendarat di tab yang sama.
     Tab eksplisit baru dari tautan (#detail/<slug>/template yang
     berbeda dari pembuka terakhir) tetap menang. */
  const [tab, setTabState] = useState<"ringkasan" | "materi" | "template">(() => {
    const cached = pageStateCache.detailTab[b.slug];
    const start =
      cached && (initialTab === undefined || cached.fromTab === initialTab)
        ? cached.tab
        : (initialTab ?? "ringkasan");
    pageStateCache.detailTab[b.slug] = { tab: start, fromTab: initialTab };
    return start;
  });
  const setTab = (next: "ringkasan" | "materi" | "template") => {
    const cached = pageStateCache.detailTab[b.slug];
    pageStateCache.detailTab[b.slug] = { tab: next, fromTab: cached?.fromTab };
    setTabState(next);
  };
  const chapters = chaptersFor(b);
  const templateSet = templatesFor(b.slug);
  /* Salinan dokumen yang sudah disesuaikan pengguna ini (akun
     dan/atau perangkat): kartu tab Template menampilkan judul +
     tujuan versi pengguna dengan penanda "Disesuaikan", sama
     seperti yang dibuka di perpustakaan template. */
  const docEdits = useMemo(
    () => mergedTemplateEdits(b.slug, templateEdits),
    [b.slug, templateEdits],
  );
  /* Narasi deskripsi Isi Blueprint (keputusan pemilik 2026-12-11):
     narasi template digabung ke deskripsi di atas baris tab, jadi
     satu narasi utuh yang sama di tab Materi maupun Template —
     tab Template tidak lagi punya blok narasi sendiri. Inti
     kekhasan set dokumen + dokumen SDM diambil dari narasi set
     blueprint ini (blueprint-templates.ts), hanya awalan
     "Set dokumen … / Set ini dilengkapi …" disesuaikan supaya
     mengalir sesudah kalimat pembuka sistem panduan. */
  const templateCoreNarrative = templateSet.coreIntro.replace(
    /^Set dokumen .+? mengikuti /,
    "Dokumen-dokumennya mengikuti ",
  );
  const templateSdmNarrative = templateSet.sdmIntro.replace(
    /^Set ini dilengkapi /,
    "Di dalamnya termasuk ",
  );
  const gate = checklistGate(b, progress, worksheet);
  const { catalog, entry, priceFor } = useCatalogEntry(b.slug);
  const pkg = effectivePackage(entry, requestedPkg);
  const selectedPrice = priceFor(pkg);
  const canCheckout = selectedPrice !== null;
  const freeBlueprint = isFreeBlueprint(entry);
  useDetailSeo(b, entry);
  return (
    <div className="detail-layout">
        <div className="detail-main">
        <div className="detail-tabs-row detail-main-tabs">
          <button
            type="button"
            className="detail-back-btn"
            aria-label="Kembali ke halaman sebelumnya"
            onClick={() => goBack({ name: "catalog" })}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
          </button>
          <div className="detail-tabs" role="tablist" aria-label="Konten blueprint">
            {(
              [
                { id: "ringkasan", label: "Ringkasan" },
                { id: "materi", label: "Materi" },
                { id: "template", label: "Template" },
              ] as const
            ).map((t, idx, arr) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`detail-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`detail-panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                className={`detail-tab${tab === t.id ? " on" : ""}`}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
                  e.preventDefault();
                  const nextIdx =
                    e.key === "Home" ? 0 : e.key === "End" ? arr.length - 1 : (idx + (e.key === "ArrowRight" ? 1 : -1) + arr.length) % arr.length;
                  const next = arr[nextIdx]!.id;
                  setTab(next);
                  document.getElementById(`detail-tab-${next}`)?.focus();
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {tab === "ringkasan" ? (
          <div role="tabpanel" id="detail-panel-ringkasan" aria-labelledby="detail-tab-ringkasan">
        <div className="detail-intro">
          <h1 className="big" style={{ fontSize: "clamp(22px,3vw,31px)" }}>
            {b.title}
          </h1>
          {/* Deskripsi narasi Supabase tampil penuh di detail (di
              kartu katalog dipotong line-clamp, keputusan pemilik
              2026-12-14), sekali saja tanpa mengulang tagline. */}
          <p className="lead">
            {descriptionFor(b)} {chapterRationaleFor(b)}
          </p>
          <div className="stat-grid">
            <div className="stat">
              <b>{modalLabel(b)}</b>
              <span>Modal awal (estimasi)</span>
            </div>
            <div className="stat">
              <b>{estimateFor(b).margin}</b>
              <span>Margin kotor (estimasi)</span>
            </div>
            <div className="stat">
              <b>{estimateFor(b).bep.replace("±", "")}</b>
              <span>{estimateFor(b).bepLabel} (estimasi)</span>
            </div>
            <div className="stat">
              <b>{estimateFor(b).balikModal}</b>
              <span>Balik modal (estimasi)</span>
            </div>
          </div>
          {/* Tombol kalkulator tepat di bawah kartu-kartu angka
              estimasi, biru neon (keputusan pemilik 2026-12-12):
              dulu di baris tab Isi Blueprint jauh di bawah, sekarang
              menempel ke angka yang mau dihitung ulang sendiri. */}
          <button
            type="button"
            className="btn detail-calc-btn"
            aria-haspopup="dialog"
            onClick={() => onOpenCalc(b.slug)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="5" y="2.5" width="14" height="19" rx="2.5" />
              <path d="M8.5 6.5h7" />
              <path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01" />
            </svg>
            Hitung HPP Sendiri
          </button>
          <EstimateDefinitions compact />
          <div className="detail-media">
            <img className="detail-img" src={blueprintImg(b, 1600)} alt={b.imgAlt} draggable={false} />
            <span className="detail-photo-meta">
              <span>{b.category}</span>
              <span>{b.tempat === "Dari rumah" ? "Bisa dari rumah" : b.tempat}</span>
            </span>
            {onToggleFavorite && (
              <button
                type="button"
                className={`card-favorite${favorite ? " on" : ""}`}
                aria-pressed={!!favorite}
                aria-label={
                  favorite
                    ? `Hapus ${b.title} dari favorit`
                    : favoriteNeedsLogin
                      ? `Tambahkan ${b.title} ke favorit — masuk Akun Kasol dulu`
                      : `Tambahkan ${b.title} ke favorit`
                }
                aria-haspopup={favoriteNeedsLogin ? "dialog" : undefined}
                onClick={() => onToggleFavorite(b.slug)}
              >
                <HeartIcon filled={favorite} />
              </button>
            )}
            {onShare && (
              <button
                type="button"
                className={`card-share${shared ? " on" : ""}`}
                aria-pressed={!!shared}
                aria-label={
                  shared
                    ? `Bagikan lagi blueprint ${b.title} — tautan sudah dibagikan`
                    : shareNeedsLogin
                      ? `Bagikan blueprint ${b.title} — daftar Akun Kasol dulu`
                      : `Bagikan blueprint ${b.title}`
                }
                aria-haspopup="dialog"
                data-tooltip={
                  shared
                    ? "Sudah dibagikan — bagikan lagi"
                    : shareNeedsLogin
                      ? "Bagikan — daftar dulu"
                      : "Bagikan"
                }
                onClick={() => onShare(b.slug)}
              >
                <ShareIcon filled={shared} />
              </button>
            )}
          </div>
        </div>
          <section className="detail-summary-block" aria-label="Cocok buat siapa">
            <h3 className="sec">Cocok buat siapa</h3>
            <ul className="detail-fit-list">
              <li><span>Tempat jalan</span><b>{b.tempat === "Dari rumah" ? "Bisa dari rumah" : b.tempat}</b></li>
              {b.waktuMulai && b.waktuMulai !== "—" ? (<li><span>Waktu mulai</span><b>{b.waktuMulai}</b></li>) : null}
              {b.pelanggan && b.pelanggan !== "—" ? (<li><span>Pelanggan</span><b>{b.pelanggan}</b></li>) : null}
              {b.kanal && b.kanal !== "—" ? (<li><span>Kanal jualan</span><b>{b.kanal}</b></li>) : null}
            </ul>
          </section>
          <section className="detail-summary-block" aria-label="Isi paket">
            <h3 className="sec">Isi paket</h3>
            <ul className="detail-fit-list">
              <li><span>Materi</span><b>{chapters.length} bab</b></li>
              <li><span>Aplikasi</span><b>{isPackageHidden(entry, "blueprint_app") ? "-" : b.appName}</b></li>
              <li><span>Template</span><b>{isPackageHidden(entry, templatePackageFor(entry)) ? "-" : `${templateSet.documents.length} dokumen`}</b></li>
              <li><span>Estimasi modal</span><b>{modalLabel(b)}</b></li>
            </ul>
            <p className="lead" style={{ marginTop: 10 }}>
              {chapters.length} bab materi menjelaskan urutan dan alasannya, lalu merujuk dokumen Template SOP khusus {b.title} yang dipakai untuk menjalankannya. {templateCoreNarrative} {templateSdmNarrative}
            </p>
          </section>
      <DetailSeoFaq b={b} entry={entry} />
          </div>
        ) : tab === "materi" ? (
          <div className="section detail-chapters" role="tabpanel" id="detail-panel-materi" aria-labelledby="detail-tab-materi">
        <h3 className="sec">{chapters.length} bab, disusun mengikuti cara usaha ini berjalan</h3>
        <p className="lead">
          Ini sistem panduan menjalankan usaha, bukan sekadar bacaan:{" "}
          {chapters.length} bab materi menjelaskan urutan dan alasannya, lalu
          merujuk {templateSet.documents.length} dokumen Template SOP khusus{" "}
          {b.title} yang dipakai untuk menjalankannya. {templateCoreNarrative}
        </p>
        <p className="lead" style={{ marginTop: 10 }}>
          {templateSdmNarrative} Rujukan dokumen tiap bab tertulis di bawah
          judul bab pada tab Materi.
        </p>
          {(active || progressPct(b, progress, worksheet) > 0) && (
            <div className="detail-progress">
              <div className="detail-progress-row">
                <span>Progress belajar</span>
                <b>{progressPct(b, progress, worksheet)}%</b>
              </div>
              <div className="detail-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPct(b, progress, worksheet)} aria-label="Progress belajar blueprint ini">
                <span style={{ width: `${progressPct(b, progress, worksheet)}%` }} />
              </div>
              <button type="button" className="btn btn-deep btn-sm" onClick={() => go({ name: "learn", slug: b.slug })}>
                {freeBlueprint && pkg === "blueprint" ? "Buka Materi Gratis →" : "Lanjut Belajar →"}
              </button>
            </div>
          )}

        <div className="chapter-list">
          {chapters.map((c, i) => {
            const prerequisite = gate.prerequisiteFor(i);
            const guideDocs = chapterTemplateDocuments(b.slug, c.documents);
            /* SATU gembok per kartu bab, menyesuaikan paket
               terpilih, tidak dipukul rata (keputusan pemilik
               2026-12-13): status tunggalnya gabungan hak materi
               bab dan — khusus paket +Template — hak dokumen
               panduan bab itu. Materi gratis tetapi SOP belum
               terverifikasi pada paket +Template tampil terkunci
               magenta; paket Blueprint Saja gratis yang sama
               tampil terbuka hijau. Tanpa label Materi/SOP. */
            const open = i < 2 || active;
            /* Hak paket menang atas progress: checklist yang pernah
               penuh tidak boleh tampil centang pada bab berbayar
               yang paketnya belum/tidak lagi terverifikasi — bab
               itu tetap gembok tertutup (atau jam bila menunggu
               verifikasi). Centang hanya untuk bab yang materinya
               memang terbuka (preview Bab 1-2, gratis, atau paket
               terverifikasi) dan checklist-nya penuh berurutan. */
            const materialStatus: { kind: ChapterStatusKind; label: string } =
              !open
                ? pending
                  ? {
                      kind: "pending",
                      label: "Materi menunggu verifikasi paket",
                    }
                  : prerequisite !== undefined
                    ? {
                        kind: "locked",
                        label: `Materi terkunci · selesaikan Bab ${prerequisite + 1}`,
                      }
                    : { kind: "locked", label: "Materi terkunci · sesudah beli paket" }
                : gate.chapterFull[i] && prerequisite === undefined
                  ? { kind: "done", label: "Materi terbuka · checklist penuh" }
                  : i < 2 && !active
                    ? { kind: "preview", label: "Materi preview gratis terbuka" }
                    : {
                        kind: "open",
                        label: freeBlueprint
                          ? "Materi gratis terbuka"
                          : "Materi terbuka · paket terverifikasi",
                      };
            const guideStatus: { kind: ChapterStatusKind; label: string } | null =
              !isTemplatePkg(pkg) || guideDocs.length === 0
                ? null
                : templateActive
                  ? {
                      kind: "open",
                      label: "Dokumen panduan terbuka · paket +Template terverifikasi",
                    }
                  : guideDocs.every(({ index }) => index === 0)
                    ? { kind: "preview", label: "Dokumen panduan contoh terbuka" }
                    : pendingTemplate
                      ? {
                          kind: "pending",
                          label: "Dokumen panduan menunggu verifikasi paket +Template",
                        }
                      : {
                          kind: "locked",
                          label: "Dokumen panduan terkunci · paket +Template",
                        };
            const status: { kind: ChapterStatusKind; label: string } =
              !guideStatus
                ? materialStatus
                : materialStatus.kind === "locked" || guideStatus.kind === "locked"
                  ? {
                      kind: "locked",
                      label:
                        materialStatus.kind === "locked" &&
                        guideStatus.kind === "locked"
                          ? "Terkunci · sesudah beli paket +Template"
                          : guideStatus.kind === "locked"
                            ? guideStatus.label
                            : materialStatus.label,
                    }
                  : materialStatus.kind === "pending" ||
                      guideStatus.kind === "pending"
                    ? {
                        kind: "pending",
                        label:
                          guideStatus.kind === "pending"
                            ? guideStatus.label
                            : materialStatus.label,
                      }
                    : materialStatus;
            return (
              <button
                key={c.title}
                type="button"
                className="chapter"
                onClick={() => go({ name: "learn", slug: b.slug, chapter: i })}
                aria-label={`${open ? "Buka bab" : "Bab"} ${i + 1}: ${c.title} — ${materialStatus.label}${guideStatus ? `; ${guideStatus.label}` : ""}`}
              >
                <span className="no">{i + 1}</span>
                <span className="grow">
                  <b>{c.title}</b>
                  <span className="sub">{cleanPlaceholderText(c.subtitle)}</span>
                  {guideDocs.length > 0 && (
                    <span className="chapter-docs">
                      Dokumen panduan:{" "}
                      {guideDocs.map(({ doc }) => cleanDocTitle(doc.title)).join(" · ")}
                    </span>
                  )}
                </span>
                <ChapterStatusBadge status={status} />
              </button>
            );
          })}
        </div>
          </div>
        ) : (
          <div className="section detail-chapters" role="tabpanel" id="detail-panel-template" aria-labelledby="detail-tab-template">
            <h3 className="sec detail-template-title">{templateSet.documents.length} dokumen SOP khas {b.title}</h3>
            <p className="lead">
              Dokumen contoh terbuka untuk dibaca. Set lengkap terbuka sesudah paket Template SOP terverifikasi; pemiliknya bisa menyesuaikan dokumen dan mengunduh PDF dari perpustakaan template.
            </p>
        <div>
          {/* Daftar dokumen 1 kolom memakai pola kartu bab materi
              persis (chapter-list/chapter): nomor lingkaran, judul +
              tujuan dokumen, kategori, status di kanan. Klik kartu
              membuka dokumen itu di perpustakaan template; hak
              akses tidak berubah — dokumen pertama contoh terbuka,
              set lengkap sesudah paket template terverifikasi. */}
          <div className="chapter-list">
            {templateSet.documents.map((master, i) => {
              const edit = docEdits[master.id];
              const doc = effectiveTemplateDoc(master, edit);
              const status = templateCardStatus(templateActive, i, pendingTemplate);
              return (
              <button
                key={doc.id}
                type="button"
                className="chapter"
                onClick={() => go({ name: "templates", slug: b.slug, doc: doc.id })}
                aria-label={`Lihat template ${cleanDocTitle(doc.title)} — ${status.label}${edit ? " (versi kamu, sudah disesuaikan)" : ""}`}
              >
                <span className="no">{i + 1}</span>
                <span className="grow">
                  <b>{cleanDocTitle(doc.title)}</b>
                  {/* Judul + tujuan kartu dibersihkan dari
                      placeholder personalisasi mentah; tokennya
                      hanya hidup di pembaca dokumen/editor. */}
                  <span className="sub">
                    {cleanPlaceholderText(doc.purpose)}
                  </span>
                  <span className="chapter-docs">
                    {cleanPlaceholderText(doc.category)}
                    {edit && <TemplateEditedMark />}
                  </span>
                </span>
                <ChapterStatusBadge status={status} />
              </button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
            <button
              type="button"
              className="btn btn-lime"
              onClick={() => go({ name: "templates", slug: b.slug })}
            >
              {templateActive ? "Buka Perpustakaan Template" : "Lihat Contoh Template"}
            </button>
            {!templateActive && !isPackageHidden(entry, templatePackageFor(entry)) && (
              <button
                type="button"
                className="btn btn-ghost"
                aria-pressed={isTemplatePkg(pkg)}
                onClick={() => onPkgChange(templatePackageFor(entry))}
              >
                {isTemplatePkg(pkg)
                  ? "Paket Template SOP terpilih ✓"
                  : "Pilih Paket Template SOP"}
              </button>
            )}
          </div>
        </div>
          </div>
        )}
        </div>
        <div className="detail-package-panel">
          <span className="eyebrow">Pilih paket</span>
          {/* Isi paket konkret 3 baris (usulan 2026-12-14): angka
              bab/Template SOP dari data blueprint ini sendiri;
              baris Template/aplikasi hanya tampil bila paketnya
              memang dijual untuk blueprint ini. */}
          <ul className="package-contents">
            <li>
              <span className="tick" aria-hidden="true">✓</span>
              <span>{chapters.length} bab materi langkah demi langkah</span>
            </li>
            {!isPackageHidden(entry, templatePackageFor(entry)) ? (
              <li>
                <span className="tick" aria-hidden="true">✓</span>
                <span>
                  {templateSet.documents.length} Template SOP siap pakai dan
                  bisa diedit <small>(di paket +Template SOP)</small>
                </span>
              </li>
            ) : !isPackageHidden(entry, "blueprint_app") ? (
              <li>
                <span className="tick" aria-hidden="true">✓</span>
                <span>
                  Aplikasi {b.appName} untuk operasional usaha{" "}
                  <small>(di paket bundle)</small>
                </span>
              </li>
            ) : null}
            <li>
              <span className="tick" aria-hidden="true">✓</span>
              <span>Kalkulator modal, HPP, dan balik modal</span>
            </li>
          </ul>
          <div style={{ display: "grid", gap: 8, marginTop: 10 }} role="radiogroup" aria-label="Pilihan paket">
            {availablePackages(entry).map((p) => {
              const price = priceFor(p.id);
              const before =
                catalogEntryIsSellable(entry) && entry ? entry.packages[p.id].priceBefore : null;
              const discounted = before !== null && price !== null && before > price;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={pkg === p.id}
                  className={`pkg${pkg === p.id ? " on" : ""}`}
                  onClick={() => onPkgChange(p.id)}
                >
                  <h4>
                    <span className="pkg-title">
                      <span className="pkg-dot" aria-hidden="true" />
                      {packageNameFor(entry, p.id)}
                    </span>
                    <span className="pkg-badges">
                      {pkg === p.id && <em>✓ Terpilih</em>}
                    </span>
                  </h4>
                  <p>{packageDesc(p.id, b, entry)}</p>
                  <div
                    className={`${price !== null ? "price" : "price price-note"}${discounted ? " has-discount" : ""}`}
                  >
                    <span className="pkg-price-main">
                      <span
                        className={`price-after${catalogPriceLabel(catalog, entry, price, p.id) === "Gratis" ? " is-free" : ""}`}
                      >
                        {catalogPriceLabel(catalog, entry, price, p.id)}
                      </span>
                      {discounted && before !== null ? (
                        <small>
                          {" "}
                          <s>{rupiah(before)}</s>
                        </small>
                      ) : null}
                    </span>
                    {isTemplatePkg(p.id) && (
                      <em className="pkg-complete">Paling lengkap</em>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {/* Preview Bab 1–2 aksi pertama sebelum beli (usulan
              2026-12-14); pemilik paket aktif tetap Lanjut Belajar,
              blueprint gratis tetap Buka Materi Gratis. */}
          {templateActive && isTemplatePkg(pkg) ? (
            <button
              type="button"
              className="btn btn-deep"
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => go({ name: "templates", slug: b.slug })}
            >
              Buka Template SOP →
            </button>
          ) : active && !isTemplatePkg(pkg) ? (
            <button
              type="button"
              className={`btn btn-deep${freeBlueprint && pkg === "blueprint" ? " btn-free" : ""}`}
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => go({ name: "learn", slug: b.slug })}
            >
              {freeBlueprint && pkg === "blueprint" ? "Buka Materi Gratis →" : "Lanjut Belajar →"}
            </button>
          ) : pending && !active ? (
            <button
              type="button"
              className="btn btn-deep"
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => go({ name: "mine" })}
            >
              Lihat Status Pesanan →
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-deep"
              style={{ width: "100%", marginTop: 10 }}
              disabled={!canCheckout}
              onClick={() => go({ name: "checkout", slug: b.slug, pkg })}
            >
              {catalog.isPending
                ? "Memuat harga…"
                : canCheckout
                  ? "Lanjut ke Checkout →"
                  : "Belum bisa dibeli"}
            </button>
          )}
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.65, margin: "10px 2px 0" }}>
            {freeBlueprint && pkg === "blueprint" ? (
              <>
                Materi blueprint ini <span className="free-text">gratis</span>:
                semua bab terbuka tanpa checkout dan tanpa pembayaran. Paket
                lain yang harganya terisi tetap bisa dibeli.
              </>
            )
              : "Harga resmi ini tercatat sebagai harga pesananmu saat checkout. Bayar manual QRIS/transfer lalu upload bukti bayarnya — admin yang memverifikasi, dan akses terbuka begitu terverifikasi. Kami belum menjanjikan batas waktu verifikasi tertentu; status pesananmu bisa dipantau kapan pun di Blueprint Saya."}
          </p>
        </div>
      {/* Bilah CTA lengket khusus HP (batch optimasi 2026-12-12):
          paket terpilih + harga + aksi yang sama dengan panel Pilih
          Paket, selalu terjangkau jempol di atas navigasi bawah
          sambil membaca bab/template. Di desktop disembunyikan CSS
          karena panel paketnya sudah sticky. */}
      <div className="detail-sticky-cta" role="region" aria-label="Paket terpilih dan lanjut">
        <div className="detail-sticky-price">
          <span>{selectedPackageLabel(pkg, b, entry)}</span>
          <b
            className={
              catalogPriceLabel(catalog, entry, selectedPrice, pkg) === "Gratis"
                ? "is-free"
                : undefined
            }
          >
            {catalogPriceLabel(catalog, entry, selectedPrice, pkg)}
          </b>
        </div>
        {templateActive && isTemplatePkg(pkg) ? (
          <button
            type="button"
            className="btn btn-lime"
            aria-label="Buka Template SOP dari bilah bawah"
            onClick={() => go({ name: "templates", slug: b.slug })}
          >
            Buka Template SOP →
          </button>
        ) : active && !isTemplatePkg(pkg) ? (
          <button
            type="button"
            className={`btn btn-lime${freeBlueprint && pkg === "blueprint" ? " btn-free" : ""}`}
            aria-label="Lanjut belajar dari bilah bawah"
            onClick={() => go({ name: "learn", slug: b.slug })}
          >
            {freeBlueprint && pkg === "blueprint" ? "Buka Materi Gratis →" : "Lanjut Belajar →"}
          </button>
        ) : pending && !active ? (
          <button
            type="button"
            className="btn btn-lime"
            aria-label="Lihat status pesanan dari bilah bawah"
            onClick={() => go({ name: "mine" })}
          >
            Lihat Status →
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-lime"
            aria-label="Lanjut ke checkout dari bilah bawah"
            disabled={!canCheckout}
            onClick={() => go({ name: "checkout", slug: b.slug, pkg })}
          >
            {catalog.isPending
              ? "Memuat harga…"
              : canCheckout
                ? "Checkout →"
                : "Belum bisa dibeli"}
          </button>
        )}
      </div>
    </div>
  );
}

function Learn({
  b,
  go,
  goBack,
  account,
  token,
  active,
  pending,
  progress,
  worksheet,
  templateActive,
  pkg,
  initialChapter,
}: {
  b: Blueprint;
  go: (v: View) => void;
  goBack: (fallback: View) => void;
  account: Account | null;
  token: string;
  active: boolean;
  pending: boolean;
  progress: State["progress"];
  worksheet: State["worksheet"];
  templateActive: boolean;
  pkg: PackageId;
  initialChapter?: number;
}) {
  const queryClient = useQueryClient();
  const chapters = chaptersFor(b);
  const total = chapters.reduce((n, c) => n + checklistCountFor(c), 0);
  const gate = checklistGate(b, progress, worksheet);
  const doneSet = gate.doneSet;
  const verifiedTotal = gate.verifiedCounts.reduce((n, c) => n + c, 0);
  const pct = total ? Math.round((verifiedTotal / total) * 100) : 0;
  const chapterDone = (i: number) => gate.chapterFull[i] ?? false;
  /* Centang daftar bab hanya bila babnya memang terbuka untuk
     akun/paket ini dan checklist penuh berurutan. Progress lama
     pada bab berbayar yang belum terverifikasi tetap tampil
     nomor + gembok/jam, bukan centang semua. */
  const chapterDoneVisible = (i: number) =>
    (i < 2 || active) &&
    gate.prerequisiteFor(i) === undefined &&
    chapterDone(i);
  /* Bab bertahan di cache halaman per blueprint: kembali dari
     template/detail ke belajar mendarat di bab yang sama. Bab
     eksplisit baru dari kartu bab detail tetap menang. */
  const [chapter, setChapterState] = useState(() => {
    const cached = pageStateCache.learnChapter[b.slug];
    const start =
      cached &&
      (initialChapter === undefined || cached.fromChapter === initialChapter)
        ? cached.chapter
        : (initialChapter ??
          (gate.firstIncomplete >= 0 ? gate.firstIncomplete : chapters.length - 1));
    const clamped = Math.min(chapters.length - 1, Math.max(0, start));
    pageStateCache.learnChapter[b.slug] = {
      chapter: clamped,
      fromChapter: initialChapter,
    };
    return clamped;
  });
  const setChapter = (next: number) => {
    const cached = pageStateCache.learnChapter[b.slug];
    pageStateCache.learnChapter[b.slug] = {
      chapter: next,
      fromChapter: cached?.fromChapter,
    };
    setChapterState(next);
  };
  const cur = chapters[chapter] ?? chapters[0] ?? {
    title: "Materi belum tersedia",
    subtitle: "Materi blueprint ini belum tersedia.",
    summary: "Coba lagi sebentar ya, atau kembali ke katalog.",
    sections: [],
    documents: [],
    checklist: [],
  };
  /* Bab gratis (1–2) materinya tetap terbuka dibaca sebagai preview
     gratis, tidak dikunci gerbang berurutan. Yang terkunci: step
     checklist bab ini sampai checklist bab sebelumnya penuh
     (checklistLocked), dan materi bab berbayar berikutnya sampai
     checklist bab-bab sebelumnya penuh + sudah beli. */
  const entitled = chapter < 2 || active;
  const prerequisite = gate.prerequisiteFor(chapter);
  const unlocked = chapter < 2 || active;
  const checklistLocked = prerequisite !== undefined;
  const curVerified = gate.verifiedCounts[chapter] ?? 0;
  const curFull = chapterDone(chapter);
  /* Lanjut ke bab gratis berikutnya selalu bisa (materinya terbuka);
     ke bab berbayar hanya sesudah checklist bab ini penuh. */
  const nextChapterOpen = chapter + 1 < 2 || active || curFull;
  const rec = BLUEPRINTS.find((x) => x.slug !== b.slug && x.appName === b.appName) ??
    BLUEPRINTS.find((x) => x.slug !== b.slug);

  /* Worksheet interaktif semua blueprint: draft isian checklist,
     disimpan per Akun Kasol lewat saveWorksheet. Draft diinisialisasi
     dari data server saat halaman dibuka; perubahan server hanya
     datang dari simpanan sendiri, jadi draft tidak ditimpa. */
  const isSnack = b.slug === "snack-box-rumahan";
  const ws = worksheetFor(b);
  const serverEntries = useMemo(() => {
    const map: Record<string, string> = {};
    for (const row of worksheet) {
      if (row.blueprintSlug === b.slug) map[row.fieldKey] = row.value;
    }
    return map;
  }, [worksheet, b.slug]);
  const [draft, setDraft] = useState<Record<string, string>>(() => ({ ...serverEntries }));
  /* Daftar checklist tetap ringkas tertutup; klik satu item membuka
     detailnya dalam modal wizard langkah demi langkah untuk mengisi
     data item itu, tombol tandai selesai di langkah akhir wizard. */
  const [openItem, setOpenItem] = useState<number | null>(null);
  const [chapterMenuOpen, setChapterMenuOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [modalError, setModalError] = useState("");
  const [itemMsg, setItemMsg] = useState("");
  const reco = useMemo(() => buildRecommendation(draft), [draft]);

  /* Tombol di akhir wizard modal detail: menyimpan isian item itu (worksheet
     Snack Box) sekaligus menandai checklist selesai — trigger eksplisit
     dari user. done=null berarti simpan perubahan saja, status selesai
     tidak berubah. */
  const saveItem = useMutation({
    mutationFn: async ({ j, done }: { j: number; done: boolean | null }) => {
      const group = (ws[chapter] ?? []).find((g) => g.checklistIndex === j);
      if (group && group.fields.length > 0) {
        await api.saveWorksheet({
          sessionToken: token,
          blueprintSlug: b.slug,
          entries: group.fields.map((field) => ({
            fieldKey: field.key,
            value: (draft[field.key] ?? "").slice(0, 500),
          })),
        });
      }
      if (done !== null) {
        await api.toggleProgress({
          sessionToken: token,
          blueprintSlug: b.slug,
          itemKey: progressItemKey(b, chapter, j),
          done,
        });
      }
    },
    onSuccess: (_data, vars) => {
      setModalError("");
      setOpenItem(null);
      setItemMsg(
        vars.done === true
          ? "✓ Checklist terverifikasi selesai dan datanya tersimpan di Akun Kasolmu."
          : vars.done === false
            ? "Tanda selesai dibatalkan. Isianmu tetap tersimpan."
            : "Perubahan tersimpan di Akun Kasolmu.",
      );
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (error) => {
      setModalError(
        error instanceof Error ? error.message : "Data gagal disimpan. Coba lagi ya.",
      );
    },
  });

  const openGroup =
    openItem !== null
      ? (ws[chapter] ?? []).find((g) => g.checklistIndex === openItem)
      : undefined;
  const openDone =
    openItem !== null && doneSet.has(progressItemKey(b, chapter, openItem));
  const openRequired = openGroup?.fields.filter((field) => field.required) ?? [];
  const openFilled = openRequired.filter(
    (field) => (draft[field.key] ?? "").trim(),
  ).length;
  const openRequiredFull = openFilled === openRequired.length;
  const openVerified =
    openItem !== null && gate.itemVerified(chapter, openItem);

  /* Langkah wizard per checklist: satu langkah per kolom isian (tabel
     pesaing Bab 1: satu langkah per pesaing), lalu langkah terakhir
     review + tombol tandai selesai. Item tanpa worksheet langsung
     satu langkah akhir. */
  const wizardSteps: { title: string; fields: WsField[] }[] = !openGroup
    ? []
    : openGroup.competitors
      ? [0, 1, 2, 3, 4].map((i) => ({
          title: `Pesaing ${i + 1}`,
          fields: openGroup.fields.slice(i * 5, i * 5 + 5),
        }))
      : openGroup.fields.map((field) => ({ title: field.label, fields: [field] }));
  const wizardTotal = wizardSteps.length + 1;
  const wizardStepClamped = Math.min(wizardStep, wizardTotal - 1);
  const wizardFinal = wizardStepClamped >= wizardSteps.length;
  const currentWizardStep = wizardSteps[wizardStepClamped];

  /* Gerbang per langkah wizard: langkah berikutnya (termasuk lompat
     lewat titik langkah) hanya terbuka sesudah kolom inti (*) semua
     langkah sebelumnya terisi. Mundur selalu boleh; langkah berisi
     kolom opsional saja boleh dilewati kosong. */
  const missingRequiredForStep = (stepIdx: number): WsField[] =>
    (wizardSteps[stepIdx]?.fields ?? []).filter(
      (field) => field.required && !(draft[field.key] ?? "").trim(),
    );
  const currentMissingRequired = wizardFinal
    ? []
    : missingRequiredForStep(wizardStepClamped);
  const firstIncompleteWizardStep = wizardSteps.findIndex(
    (_, i) => missingRequiredForStep(i).length > 0,
  );
  const canJumpToWizardStep = (target: number): boolean =>
    target <= wizardStepClamped ||
    firstIncompleteWizardStep === -1 ||
    target <= firstIncompleteWizardStep;

  /* Review langkah akhir dikelompokkan per awalan label ("Pesaing 1",
     "Paket Hemat") supaya awalan tidak diulang di tiap baris dan
     isian mudah dipindai; grup yang seluruhnya kosong diringkas
     jadi satu baris "Belum diisi". */
  const reviewGroups: {
    title: string;
    step: number;
    rows: { field: WsField; label: string }[];
    hideLabels: boolean;
    empty: boolean;
  }[] = [];
  if (openGroup) {
    for (const field of openGroup.fields) {
      const sep = field.label.indexOf(" — ");
      const prefix = sep > 0 ? field.label.slice(0, sep) : null;
      const short = sep > 0 ? field.label.slice(sep + 3) : field.label;
      const label = short.charAt(0).toUpperCase() + short.slice(1);
      const last = reviewGroups[reviewGroups.length - 1];
      if (last && ((prefix !== null && last.title === prefix) || (prefix === null && last.title === ""))) {
        last.rows.push({ field, label });
      } else {
        reviewGroups.push({
          title: prefix ?? "",
          step: Math.max(
            0,
            wizardSteps.findIndex((s) => s.fields.some((f) => f.key === field.key)),
          ),
          rows: [{ field, label }],
          hideLabels: false,
          empty: false,
        });
      }
    }
    for (const group of reviewGroups) {
      group.empty = group.rows.every(
        (row) => !(draft[row.field.key] ?? "").trim(),
      );
      if (!group.title) {
        group.title =
          group.rows.length === 1
            ? (group.rows[0]?.label ?? "Isianmu")
            : "Ringkasan isian";
        group.hideLabels = group.rows.length === 1;
      }
      if (openGroup.competitors) {
        const nameRow = group.rows[0];
        const nameValue = nameRow ? (draft[nameRow.field.key] ?? "").trim() : "";
        if (nameRow && nameRow.field.key.endsWith("_nama") && nameValue) {
          group.title = `${group.title} · ${nameValue}`;
          group.rows = group.rows.slice(1);
        }
      }
    }
  }

  /* Pindah bab menutup modal dan otomatis scroll ke atas (bab adalah
     halaman sendiri); Escape menutup modal dan scroll halaman
     dikunci selama modal terbuka. */
  const chapterMountedRef = useRef(false);
  useEffect(() => {
    setOpenItem(null);
    setWizardStep(0);
    setItemMsg("");
    /* Render pertama bukan pindah bab: scroll diatur tumpukan
       riwayat (halaman baru ke atas, kembali ke posisi semula). */
    if (!chapterMountedRef.current) {
      chapterMountedRef.current = true;
      return;
    }
    scrollPageTop();
    window.requestAnimationFrame(scrollPageTop);
  }, [chapter]);
  useEffect(() => {
    if (openItem === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenItem(null);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [openItem]);

  /* Lanjut bab TIDAK menandai apa pun. Ke bab gratis berikutnya selalu
     bisa (materinya preview gratis terbuka); ke bab berbayar tombol
     ini hanya aktif sesudah semua checklist bab ini terverifikasi
     satu-satu dari tombol di akhir detail checklist masing-masing. */
  useEffect(() => {
    if (!chapterMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChapterMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [chapterMenuOpen]);

  const goNextChapter = () => {
    if (!unlocked || !nextChapterOpen || chapter >= chapters.length - 1) return;
    setChapter(chapter + 1);
  };

  return (
    <div className="learn">
      {/* Mobile: daftar bab jadi menu FAB atas kanan di bawah
          header, supaya daftar tidak memenuhi atas materi.
          Desktop daftar bab tetap di sidebar kiri (.side-nav). */}
      <button
        type="button"
        className="learn-chapter-fab"
        aria-haspopup="dialog"
        aria-expanded={chapterMenuOpen}
        aria-label={`Buka daftar bab, sekarang Bab ${chapter + 1} dari ${chapters.length}`}
        onClick={() => setChapterMenuOpen((open) => !open)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8 6h13M8 12h13M8 18h13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="3.6" cy="6" r="1.7" fill="currentColor" />
          <circle cx="3.6" cy="12" r="1.7" fill="currentColor" />
          <circle cx="3.6" cy="18" r="1.7" fill="currentColor" />
        </svg>
        <span>Bab {chapter + 1}/{chapters.length}</span>
      </button>
      {chapterMenuOpen && (
        <>
          <button
            type="button"
            className="learn-chapter-backdrop"
            aria-label="Tutup daftar bab"
            onClick={() => setChapterMenuOpen(false)}
          />
          <div className="learn-chapter-panel" role="dialog" aria-modal="true" aria-label="Daftar bab">
            <div className="learn-chapter-panel-head">
              <b>Daftar bab</b>
              <button
                type="button"
                className="learn-chapter-close"
                aria-label="Tutup daftar bab"
                onClick={() => setChapterMenuOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="learn-chapter-list">
              {chapters.map((c, i) => {
                const locked = i >= 2 && !active;
                return (
                  <button
                    key={c.title}
                    type="button"
                    className={`${i === chapter ? "on" : ""}${chapterDoneVisible(i) ? " done" : ""}${locked ? " locked" : ""}`}
                    aria-current={i === chapter ? "page" : undefined}
                    aria-label={`Bab ${i + 1}: ${c.title}${locked ? " (terkunci)" : ""}`}
                    onClick={() => {
                      setChapter(i);
                      setChapterMenuOpen(false);
                    }}
                  >
                    <span className="st">{chapterDoneVisible(i) ? "✓" : i + 1}</span>
                    <span className="learn-chapter-title">{c.title}</span>
                    {locked ? (
                      <ChapterStatusBadge status={pending ? { kind: "pending", label: "Menunggu verifikasi" } : { kind: "locked", label: "Terkunci" }} size={20} />
                    ) : chapterDoneVisible(i) ? null : (
                      <ChapterStatusBadge
                        status={
                          i < 2 && !active
                            ? { kind: "preview", label: "Preview gratis" }
                            : { kind: "open", label: "Terbuka" }
                        }
                        size={20}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="btn btn-lime btn-sm learn-chapter-docs"
              onClick={() => {
                setChapterMenuOpen(false);
                go({ name: "templates", slug: b.slug });
              }}
            >
              Lihat dokumen Template SOP
            </button>
          </div>
        </>
      )}
      <aside className="side">
        <button type="button" className="back-link" onClick={() => goBack({ name: "detail", slug: b.slug })}>
          ← Kembali
        </button>
        <h4 style={{ marginTop: 10 }}>{b.title}</h4>
        <p className="sub">
          Mode belajar · {chapters.length} bab ·{" "}
          {active ? (
            "sesudah beli"
          ) : (
            <>
              preview <span className="free-text">gratis</span> bab 1–2
            </>
          )}
        </p>
        <div
          className="bar"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progress belajar ${pct} persen`}
        >
          <i style={{ width: `${pct}%` }} />
        </div>
        <div className="mock-row" style={{ color: "var(--muted)" }}>
          <span>Progress</span>
          <span>{pct}%</span>
        </div>
        <div className="mock-row" style={{ color: "var(--muted)" }}>
          <span>Data worksheet terisi</span>
          <span>{worksheetFilledPct(b, draft)}%</span>
        </div>
        <div className="side-nav">
          {chapters.map((c, i) => {
            /* Bab gratis tidak pernah terkunci materinya; hanya bab
               berbayar yang terkunci gerbang berurutan / belum beli. */
            const locked = i >= 2 && !active;
            return (
              <button
                key={c.title}
                type="button"
                className={`${i === chapter ? "on" : ""}${chapterDoneVisible(i) ? " done" : ""}${locked ? " locked" : ""}`}
                aria-current={i === chapter ? "page" : undefined}
                aria-label={`Bab ${i + 1}: ${c.title}${locked ? " (terkunci)" : ""}`}
                onClick={() => setChapter(i)}
              >
                <span className="st">{chapterDoneVisible(i) ? "✓" : i + 1}</span>
                {c.title}
                {/* Status di daftar bab: ikon saja, tanpa teks
                    (maknanya tetap di aria-label tombol + tooltip
                    ikon). Terkunci = gembok tertutup magenta;
                    terbuka/preview gratis = gembok terbuka hijau;
                    checklist penuh sudah centang di lingkaran nomor. */}
                {locked ? (
                  <ChapterStatusBadge
                    status={
                      pending
                        ? { kind: "pending", label: "Menunggu verifikasi" }
                        : { kind: "locked", label: "Terkunci" }
                    }
                    size={20}
                  />
                ) : chapterDoneVisible(i) ? null : (
                  <ChapterStatusBadge
                    status={
                      i < 2 && !active
                        ? { kind: "preview", label: "Preview gratis" }
                        : { kind: "open", label: "Terbuka" }
                    }
                    size={20}
                  />
                )}
              </button>
            );
          })}
        </div>
        {/* Kartu Template SOP di sidebar (pindahan dari bawah navigasi
            bab, menggantikan kartu Bundle): narasi ringkas khusus
            kartu ini; di HP sidebar menumpuk di atas materi jadi
            kartu ini tetap tampil sesudah daftar bab, tidak dobel. */}
        <div className="upsell side-template" style={{ marginTop: 20 }}>
          <div className="grow">
            <span>Set dokumen lengkap blueprint {b.title}</span>
          </div>
          <button
            type="button"
            className="btn btn-lime btn-sm"
            onClick={() => go({ name: "templates", slug: b.slug })}
          >
            Lihat dokumen
          </button>
        </div>
      </aside>
      <article className="lesson">
        <div className="watermark" aria-hidden="true">
          {account ? `${account.name} · idebisnis` : "akun-kasol-kamu · idebisnis"}
        </div>
        <span className="eyebrow" style={{ position: "relative" }}>
          Bab {chapter + 1} · {cur.title}
        </span>
        {chapter < 2 && !active && (
          <span
            className="pill free"
            style={{ marginLeft: 10, position: "relative", fontSize: 13 }}
          >
            Preview <span className="free-text">gratis</span>
          </span>
        )}
        <h3>{cleanPlaceholderText(cur.subtitle)}</h3>
        {!account && (
          <div className="upsell" style={{ marginTop: 0, marginBottom: 22 }}>
            <div className="grow">
              <b>Progress nempel ke Akun Kasol</b>
              <span>Masuk dulu supaya checklist dan progress belajarmu tersimpan di akunmu.</span>
            </div>
            <button type="button" className="btn btn-lime btn-sm" onClick={() => go({ name: "mine" })}>
              Masuk · Akun Kasol
            </button>
          </div>
        )}
        {unlocked ? (
          <>
            <p>{cleanPlaceholderText(cur.summary)}</p>
            {cur.sections?.map((section) => (
              <section key={section.heading} className="lesson-section">
                <h4>{cleanPlaceholderText(section.heading)}</h4>
                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph}>{cleanPlaceholderText(paragraph)}</p>
                ))}
                {section.bullets && (
                  <ul>
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{cleanPlaceholderText(bullet)}</li>
                    ))}
                  </ul>
                )}
                {section.note && (
                  <p className="lesson-note">{cleanPlaceholderText(section.note)}</p>
                )}
              </section>
            ))}
            <div className="sop">
              <h5>
                Checklist &amp; worksheet bab ini — klik item untuk membuka wizard detail
              </h5>
              <p className="ws-intro">
                {checklistLocked && prerequisite !== undefined ? (
                  <>
                    Materi bab ini tetap terbuka dibaca
                    {!active && (
                      <>
                        {" "}
                        sebagai preview{" "}
                        <span className="free-text">gratis</span>
                      </>
                    )}
                    . Step
                    checklist-nya terkunci sampai semua checklist Bab{" "}
                    {prerequisite + 1} penuh terverifikasi (
                    {gate.verifiedCounts[prerequisite] ?? 0}/
                    {chapters[prerequisite] ? checklistCountFor(chapters[prerequisite]) : 0}) —
                    progresi checklist tetap berurutan.
                  </>
                ) : (
                  <>
                    {chapter === 0 ? (
                      <>
                        Step checklist Bab 2 terkunci sampai semua checklist
                        bab ini penuh terverifikasi ({curVerified}/
                        {checklistCountFor(cur)}); materi Bab 2 tetap terbuka
                        dibaca
                        {!active && (
                          <>
                            {" "}
                            sebagai preview{" "}
                            <span className="free-text">gratis</span>
                          </>
                        )}
                        .
                      </>
                    ) : (
                      <>
                        {active
                          ? "Semua materi bab sudah terbuka karena pembayaranmu terverifikasi; checklist-nya saja yang tetap berurutan."
                          : `Bab berbayar berikutnya terkunci sampai pembayaran terverifikasi dan semua checklist bab ini penuh (${curVerified}/${checklistCountFor(cur)}).`}
                      </>
                    )}{" "}
                    Klik satu item untuk membuka detailnya dalam modal wizard
                    {": isi datamu langkah demi langkah, "}
                    lalu tekan tombol Simpan ceklis di akhir wizard — hanya
                    dari situ checklist terhitung selesai.
                  </>
                )}
                {!checklistLocked &&
                  " Isianmu tersimpan nempel ke Akun Kasol dan dipakai lagi antar bab, lalu dirangkum jadi rekomendasi final personal di bab terakhir."}
              </p>
              {cur.checklist.map((item, j) => {
                const key = progressItemKey(b, chapter, j);
                const done = gate.itemVerified(chapter, j);
                const marked = doneSet.has(key);
                const group = (ws[chapter] ?? []).find(
                  (g) => g.checklistIndex === j,
                );
                const required = group?.fields.filter((field) => field.required) ?? [];
                const filled = required.filter(
                  (field) => (draft[field.key] ?? "").trim(),
                ).length;
                const dirty = (group?.fields ?? []).some(
                  (field) => (draft[field.key] ?? "") !== (serverEntries[field.key] ?? ""),
                );
                return (
                  <button
                    key={key}
                    type="button"
                    className={`task${done ? " done" : ""}`}
                    aria-haspopup="dialog"
                    aria-label={
                      checklistLocked && prerequisite !== undefined
                        ? `Checklist terkunci: ${cleanPlaceholderText(item)} — selesaikan dulu semua checklist Bab ${prerequisite + 1}`
                        : `Buka wizard detail checklist: ${cleanPlaceholderText(item)}`
                    }
                    disabled={checklistLocked}
                    onClick={() => {
                      setModalError("");
                      setItemMsg("");
                      /* Checklist yang sudah terverifikasi dibuka langsung
                         ke halaman ringkasan isian (langkah akhir wizard);
                         dari situ user bisa Ubah per kelompok isian. */
                      const steps = !group
                        ? 0
                        : group.competitors
                          ? 5
                          : group.fields.length;
                      setWizardStep(done ? steps : 0);
                      setOpenItem(j);
                    }}
                  >
                    <span className="box" aria-hidden="true">✓</span>
                    <span className="task-main">
                      <span className="task-text">{cleanPlaceholderText(item)}</span>
                      {group && required.length > 0 && (
                        <span className="task-meta">
                          Data inti {filled}/{required.length} terisi
                          {dirty ? " · ada isian belum tersimpan" : ""}
                        </span>
                      )}
                    </span>
                    <span className={`task-chip${done ? " ok" : ""}`}>
                      {done
                        ? "Terverifikasi"
                        : checklistLocked
                          ? "Terkunci"
                          : marked
                            ? "Belum terverifikasi"
                            : "Belum"}
                    </span>
                    <span className="task-chev" aria-hidden="true">›</span>
                  </button>
                );
              })}
              {itemMsg && (
                <p className="ws-status ok" role="status">{itemMsg}</p>
              )}
              {isSnack && chapter === 0 && reco.competitors.length > 0 && (
                <p className="lesson-note ws-insight">
                  Dari {reco.competitors.length} pesaing yang kamu isi
                  {reco.competitorMedian > 0 && (
                    <>
                      : harga tengah pasar <b>{rupiah(reco.competitorMedian)}/box</b>
                      {reco.competitorMin > 0 &&
                        ` (rentang ${rupiah(reco.competitorMin)}–${rupiah(reco.competitorMax)})`}
                      . Angka ini jadi pembanding harga paketmu di Bab 2.
                    </>
                  )}
                </p>
              )}
              {isSnack && chapter === 1 && reco.priceVsMedianPct !== null && (
                <p className="lesson-note ws-insight">
                  Paket Standarmu {rupiah(reco.standarHarga)}/box —{" "}
                  {reco.priceVsMedianPct === 0
                    ? "persis di harga tengah pesaing Bab 1"
                    : reco.priceVsMedianPct > 0
                      ? `${reco.priceVsMedianPct}% di atas harga tengah pesaing Bab 1 (${rupiah(reco.competitorMedian)})`
                      : `${Math.abs(reco.priceVsMedianPct)}% di bawah harga tengah pesaing Bab 1 (${rupiah(reco.competitorMedian)})`}
                  .{" "}
                  {reco.priceVsMedianPct > 15
                    ? "Di atas pasar: siapkan alasan jelas (isi lebih, antar lebih pagi, min. order lebih kecil) atau dorong Paket Hemat sebagai pintu masuk."
                    : reco.priceVsMedianPct < -15
                      ? "Jauh di bawah pasar: cek HPP Bab 3 dulu — kalau margin tetap sehat, ini keunggulan penetrasi; kalau tipis, kamu sedang membakar margin."
                      : "Posisi ini masuk akal untuk bersaing — penentunya tinggal HPP dan margin di Bab 3."}
                </p>
              )}
              {isSnack && chapter === 2 && reco.hpp > 0 && (
                <p className="lesson-note ws-insight">
                  HPP Paket Standarmu <b>{rupiah(reco.hpp)}/box</b>
                  {reco.standarHarga > 0 && reco.marginPct !== null ? (
                    <>
                      {" "}vs harga jual Bab 2 {rupiah(reco.standarHarga)} → sisa{" "}
                      <b>{rupiah(reco.marginPerBox)}/box (margin {reco.marginPct}%)</b>.
                      {reco.marginPct < 25
                        ? " Margin di bawah 25% itu tipis: naikkan harga, ubah isi paket, atau tekan HPP sebelum jualan."
                        : reco.marginPct >= 35
                          ? " Margin sehat untuk snack box rumahan."
                          : " Margin cukup, tapi jaga harga bahan supaya tidak tergerus."}
                      {reco.boxesPerDayNeeded !== null &&
                        ` Untuk menutup biaya tetap + target penghasilanmu perlu ±${reco.boxesPerDayNeeded} box/hari produksi.`}
                    </>
                  ) : (
                    <>. Isi harga Paket Standar di Bab 2 supaya marginnya terhitung.</>
                  )}
                </p>
              )}
            </div>
            {chapter === chapters.length - 1 && (
              <FinalRecommendation
                b={b}
                entries={draft}
                onJumpChapter={(target) => {
                  if (target >= 2 && !active && gate.prerequisiteFor(target) !== undefined) return;
                  setChapter(target);
                }}
              />
            )}
          </>
        ) : (
          <>
            {prerequisite !== undefined ? (
              <p>
                Bab berbayar ini terkunci. Selesaikan dulu semua checklist
                Bab {prerequisite + 1} (
                {gate.verifiedCounts[prerequisite] ?? 0}/
                {chapters[prerequisite] ? checklistCountFor(chapters[prerequisite]) : 0} terverifikasi) —
                tiap item diverifikasi lewat tombol di akhir detail
                checklist-nya. Bab ini terbuka sesudah checklist semua bab
                sebelumnya penuh terverifikasi.
                {!entitled &&
                  (pending
                    ? " Bab ini juga menunggu pembayaranmu terverifikasi admin."
                    : " Bab ini juga bagian dari paket blueprint penuh sesudah beli.")}
              </p>
            ) : (
              <p>
                {pending
                  ? "Pesananmu sedang menunggu pembayaran/verifikasi admin. Bab ini terbuka begitu pembayaran terverifikasi admin dan checklist bab sebelumnya penuh."
                  : (
                      <>
                        Bab ini bagian dari paket blueprint penuh. Bab 1–2
                        bisa kamu baca <span className="free-text">gratis</span>{" "}
                        sebagai preview{" "}
                        <span className="free-text">gratis</span>; step
                        checklist-nya saja yang tetap berurutan.
                      </>
                    )}
              </p>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative", marginTop: 18 }}>
              {prerequisite !== undefined && (
                <button
                  type="button"
                  className="btn btn-lime"
                  onClick={() => setChapter(prerequisite)}
                >
                  Ke Bab {prerequisite + 1} — selesaikan checklist
                </button>
              )}
              {!entitled && (
                <button
                  type="button"
                  className={prerequisite !== undefined ? "btn btn-ghost" : "btn btn-lime"}
                  onClick={() =>
                    go(pending ? { name: "mine" } : { name: "checkout", slug: b.slug, pkg })
                  }
                >
                  {pending ? "Lihat Status Pesanan" : "Ajukan Pembelian"}
                </button>
              )}
              {prerequisite === undefined && entitled && (
                <button type="button" className="btn btn-ghost" onClick={() => setChapter(0)}>
                  Baca Preview Bab 1
                </button>
              )}
            </div>
          </>
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative", marginTop: 20 }}>
          <button
            type="button"
            className="btn btn-back"
            disabled={chapter === 0}
            onClick={() => setChapter(Math.max(0, chapter - 1))}
          >
            ← Bab sebelumnya
          </button>
          {unlocked && chapter < chapters.length - 1 && (
            <button
              type="button"
              className="btn btn-deep"
              disabled={!nextChapterOpen}
              onClick={goNextChapter}
            >
              {nextChapterOpen
                ? `Lanjut ke Bab ${chapter + 2} →`
                : "Bab berikutnya terkunci"}
            </button>
          )}
          {unlocked && chapter === chapters.length - 1 && curFull && (
            <button
              type="button"
              className="btn btn-deep"
              onClick={() => go({ name: "mine" })}
            >
              Semua checklist selesai ✓
            </button>
          )}
        </div>
        {rec && (
          <div className="upsell">
            <img
              className="upsell-thumb"
              src={blueprintImg(rec)}
              alt={rec.imgAlt}
              loading="lazy"
              draggable={false}
            />
            <div className="grow">
              <b>Ide pendamping: {rec.title}</b>
              <span>
                Pelanggan yang sama, modal tambahan kecil. Blueprint-nya nyambung ke aplikasi{" "}
                {rec.appName} yang sama.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-lime btn-sm"
              onClick={() => go({ name: "detail", slug: rec.slug })}
            >
              Lihat blueprint
            </button>
          </div>
        )}
      </article>
      {openItem !== null && cur.checklist[openItem] && (
        <div
          className="ws-modal-backdrop pb-safe"
          onClick={() => {
            if (!saveItem.isPending) setOpenItem(null);
          }}
        >
          <div
            className="ws-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Wizard detail checklist: ${cur.checklist[openItem]}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ws-modal-head">
              <span className="eyebrow">
                Bab {chapter + 1} · Checklist {openItem + 1} dari {checklistCountFor(cur)}
              </span>
              <button
                type="button"
                className="ws-modal-close tooltip-below"
                aria-label="Tutup detail checklist"
                data-tooltip="Tutup"
                autoFocus
                disabled={saveItem.isPending}
                onClick={() => setOpenItem(null)}
              >
                ×
              </button>
            </div>
            <h4>{cur.checklist[openItem]}</h4>
            <p className="ws-modal-status">
              Status:{" "}
              <b>
                {openVerified
                  ? "Terverifikasi selesai ✓"
                  : openDone
                    ? "Belum terverifikasi — data inti belum penuh"
                    : "Belum selesai"}
              </b>
              {openRequired.length > 0 &&
                ` · data inti ${openFilled}/${openRequired.length} terisi`}
            </p>
            <div className="ws-wizard-head">
              <span>
                Langkah {wizardStepClamped + 1} dari {wizardTotal}
                {wizardFinal
                  ? openVerified
                    ? " · Ringkasan isian"
                    : " · Selesai & simpan"
                  : currentWizardStep
                    ? ` · ${currentWizardStep.title}`
                    : ""}
              </span>
              <div className="ws-wizard-dots" role="group" aria-label="Langkah wizard checklist">
                {[
                  ...wizardSteps.map((step) => step.title),
                  openVerified ? "Ringkasan isian" : "Selesai & simpan",
                ].map((title, i) => {
                  const locked = !canJumpToWizardStep(i);
                  return (
                    <button
                      key={`${title}-${i}`}
                      type="button"
                      className={`ws-wizard-dot${i === wizardStepClamped ? " on" : i < wizardStepClamped ? " done" : ""}${locked ? " locked" : ""}`}
                      aria-label={
                        locked
                          ? `Langkah ${i + 1}: ${title} (terkunci — isi kolom inti langkah sebelumnya dulu)`
                          : `Ke langkah ${i + 1}: ${title}`
                      }
                      aria-current={i === wizardStepClamped ? "step" : undefined}
                      disabled={saveItem.isPending || locked}
                      onClick={() => setWizardStep(i)}
                    >
                      {i < wizardStepClamped ? "✓" : i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
            <div
              className="ws-wizard-bar"
              role="progressbar"
              aria-valuenow={Math.round(((wizardStepClamped + 1) / wizardTotal) * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Wizard checklist langkah ${wizardStepClamped + 1} dari ${wizardTotal}`}
            >
              <i style={{ width: `${((wizardStepClamped + 1) / wizardTotal) * 100}%` }} />
            </div>
            {wizardFinal ? (
              <>
                <h5 className="ws-wizard-title">
                  {openVerified ? "Ringkasan isian checklist" : "Selesai & simpan"}
                </h5>
                {openGroup ? (
                  <>
                    <p className="ws-hint">
                      {openVerified
                        ? "Checklist ini sudah terverifikasi selesai. Ini ringkasan isianmu — klik Ubah pada kelompok yang mau diperbaiki, lalu simpan perubahannya di bawah."
                        : "Cek lagi isianmu. Klik Ubah kalau ada yang mau diperbaiki, lalu tekan tombol Simpan ceklis di bawah untuk menyimpan dan menandai checklist ini selesai."}
                    </p>
                    <div className="ws-review">
                      {reviewGroups.map((group) => (
                        <section
                          key={`${group.title}-${group.step}`}
                          className="ws-review-group"
                          aria-label={`Ringkasan isian ${group.title}`}
                        >
                          <div className="ws-review-head">
                            <h6>{group.title}</h6>
                            <button
                              type="button"
                              className="ws-review-edit"
                              aria-label={`${group.empty ? "Isi" : "Ubah"} isian ${group.title}`}
                              disabled={saveItem.isPending}
                              onClick={() => setWizardStep(group.step)}
                            >
                              {group.empty ? "Isi" : "Ubah"}
                            </button>
                          </div>
                          {group.empty ? (
                            <p className="ws-review-empty">Belum diisi</p>
                          ) : (
                            <dl className="ws-review-rows">
                              {group.rows.map(({ field, label }) => {
                                const value = (draft[field.key] ?? "").trim();
                                const wide =
                                  field.type === "textarea" ||
                                  value.length > 70 ||
                                  value.includes("\n");
                                return (
                                  <div
                                    key={field.key}
                                    className={`ws-review-row${wide ? " wide" : ""}`}
                                  >
                                    {!group.hideLabels && (
                                      <dt>
                                        {label}
                                        {field.required && (
                                          <span className="ws-req" aria-hidden="true">
                                            {" "}
                                            *
                                          </span>
                                        )}
                                      </dt>
                                    )}
                                    <dd className={value ? undefined : "empty"}>
                                      {value ? (
                                        <>
                                          {field.type === "number"
                                            ? parseNum(value).toLocaleString("id-ID")
                                            : value}
                                          {field.unit && (
                                            <span className="ws-review-unit">
                                              {" "}
                                              {field.unit}
                                            </span>
                                          )}
                                        </>
                                      ) : (
                                        "Belum diisi"
                                      )}
                                    </dd>
                                  </div>
                                );
                              })}
                            </dl>
                          )}
                        </section>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="ws-hint">
                    {openVerified
                      ? "Checklist ini sudah terverifikasi selesai dan tercatat di Akun Kasolmu. Kalau mau mengerjakan ulang, tekan Batal ceklis di bawah."
                      : "Kerjakan langkah ini di lapangan, lalu tekan tombol Simpan ceklis di bawah supaya progress belajarmu tercatat di Akun Kasol."}
                  </p>
                )}
                {openRequired.length > 0 && !openRequiredFull && (
                  <p className="ws-modal-note">
                    Kolom bertanda * adalah data inti dan wajib penuh sebelum
                    checklist ini bisa diverifikasi ({openFilled}/
                    {openRequired.length} terisi). Lengkapi dulu lewat tombol
                    Sebelumnya atau Ubah/Isi di kartu ringkasan — tombol
                    Simpan ceklis aktif sesudah data intinya penuh.
                  </p>
                )}
              </>
            ) : currentWizardStep ? (
              <>
                {wizardStepClamped === 0 && openGroup?.hint && (
                  <p className="ws-hint">{openGroup.hint}</p>
                )}
                {openGroup?.competitors && (
                  <h5 className="ws-wizard-title">{currentWizardStep.title}</h5>
                )}
                {currentMissingRequired.length > 0 && (
                  <p
                    id="ws-step-required-note"
                    className="ws-modal-note ws-step-note"
                    role="status"
                  >
                    Isi dulu kolom inti (*) yang masih kosong untuk lanjut:{" "}
                    <b>
                      {currentMissingRequired
                        .map((field) => field.label)
                        .join(", ")}
                    </b>
                    .
                    {!account &&
                      " Masuk Akun Kasol dulu supaya kolomnya bisa diisi."}
                  </p>
                )}
                <div className="ws-grid">
                  {currentWizardStep.fields.map((field) => (
                    <WsFieldInput
                      key={field.key}
                      field={field}
                      value={draft[field.key] ?? ""}
                      disabled={!account}
                      invalid={Boolean(
                        field.required && !(draft[field.key] ?? "").trim(),
                      )}
                      onChange={(value) =>
                        setDraft((prev) => ({ ...prev, [field.key]: value }))
                      }
                    />
                  ))}
                </div>
              </>
            ) : null}
            {modalError && (
              <p className="ws-status err" role="alert">{modalError}</p>
            )}
            <div className="ws-modal-foot">
              <button
                type="button"
                className="btn btn-back ws-modal-prev-btn"
                aria-label="Sebelumnya"
                data-tooltip="Sebelumnya"
                disabled={wizardStepClamped === 0 || saveItem.isPending}
                onClick={() => setWizardStep(Math.max(0, wizardStepClamped - 1))}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="ws-modal-foot-spacer" />
              {!wizardFinal ? (
                <button
                  type="button"
                  className="btn btn-lime"
                  disabled={saveItem.isPending || currentMissingRequired.length > 0}
                  aria-describedby={
                    currentMissingRequired.length > 0
                      ? "ws-step-required-note"
                      : undefined
                  }
                  onClick={() =>
                    setWizardStep(Math.min(wizardTotal - 1, wizardStepClamped + 1))
                  }
                >
                  {wizardStepClamped === wizardSteps.length - 1
                    ? openVerified
                      ? "Lanjut ke ringkasan →"
                      : "Lanjut ke selesai →"
                    : "Lanjut →"}
                </button>
              ) : !account ? (
                <button
                  type="button"
                  className="btn btn-lime"
                  onClick={() => go({ name: "mine" })}
                >
                  Masuk Akun Kasol untuk memverifikasi
                </button>
              ) : openDone ? (
                <div className="ws-modal-foot-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label="Batal ceklis — batalkan tanda selesai checklist"
                    disabled={saveItem.isPending}
                    onClick={() => saveItem.mutate({ j: openItem, done: false })}
                  >
                    Batal ceklis
                  </button>
                  {openGroup && (
                    <button
                      type="button"
                      className="btn btn-lime"
                      aria-label={
                        openVerified
                          ? "Simpan ceklis — simpan perubahan checklist"
                          : "Simpan ceklis — simpan dan verifikasi checklist"
                      }
                      disabled={saveItem.isPending || !openRequiredFull}
                      onClick={() => saveItem.mutate({ j: openItem, done: null })}
                    >
                      {saveItem.isPending ? "Menyimpan…" : "Simpan ceklis"}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-lime"
                  aria-label={
                    openGroup
                      ? "Simpan ceklis — simpan dan verifikasi checklist selesai"
                      : "Simpan ceklis — verifikasi checklist selesai"
                  }
                  disabled={saveItem.isPending || !openRequiredFull}
                  onClick={() => saveItem.mutate({ j: openItem, done: true })}
                >
                  {saveItem.isPending ? "Menyimpan…" : "Simpan ceklis"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      <MentorAI
        b={b}
        chapter={chapter}
        cur={cur}
        account={account}
        token={token}
        active={active}
        pending={pending}
        unlocked={unlocked}
        checklistLocked={checklistLocked}
        prerequisite={prerequisite}
        draft={draft}
        setDraft={setDraft}
        templateActive={templateActive}
        go={go}
        onJumpChapter={setChapter}
      />
    </div>
  );
}

/* Mentor Kasol halaman belajar Ide Bisnis (konsep visual +
   arsitektur final pemilik 2026-12-12, aktif semua halaman
   2026-12-13): persona asisten nempel di aplikasi ini dengan
   konteks blueprint/bab/worksheet/SOP, sedangkan otaknya satu
   di Pengaturan Control global yang dibaca server lewat gateway
   AI bersama (nama provider/model tidak ditampilkan ke
   pengguna). Di luar halaman belajar persona yang sama berperan
   Asisten Ide Bisnis (AssistantAI di bawah). Tombol melayang
   beravatar 3D khas Kasol, panel bottom-sheet di HP (di atas
   bottom nav, tidak menutupnya) dan panel kanan di desktop.
   Kepala panel padat: chip bab + sisa kuota sebaris, chip
   worksheet di bawahnya; rekomendasi chat akordeon mengikuti bab + riwayat;
   jawaban AI berangkat dari isi bab/blueprint aktif lewat aksi
   server mentorAsk (gateway AI Control, bukan jawaban statis).
   Tombol aksi di
   bawah jawaban benar-benar bekerja: Masukkan ke worksheet
   menerapkan saran terpilih lewat saveWorksheet yang sama dengan
   wizard checklist, Buatkan SOP menyusun draf dokumen yang bisa
   disimpan ke editor Template SOP lewat saveTemplateEdit (gerbang
   paket +Template tetap), Jelaskan lebih sederhana menanyakan ulang
   dengan mode sederhana. Gerbang bab/paket dan kuota ditegakkan
   server; panel hanya menampilkan keadaannya dengan jujur,
   termasuk "Mentor AI belum diaktifkan" bila konfigurasi AI global
   di Pengaturan Control belum terpasang. */
type MentorMode = "tanya" | "sederhana" | "worksheet" | "sop";
type MentorSuggestion = { fieldKey: string; value: string; note: string };
type MentorMsg = {
  id: number;
  role: "user" | "mentor";
  text: string;
  mode?: MentorMode;
  nextStep?: string;
  followUps?: string[];
  suggestions?: MentorSuggestion[];
  sop?: TemplateEditContent | null;
};
type MentorAskPayload = Parameters<typeof api.mentorAsk>[0];

function MentorText({ text }: { text: string }) {
  text = cleanPlaceholderText(text);
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flushBullets = (key: string) => {
    if (bullets.length === 0) return;
    const items = bullets;
    bullets = [];
    blocks.push(
      <ul key={key} className="mentor-bullets">
        {items.map((item, i) => (
          <li key={i}>{mentorInline(item)}</li>
        ))}
      </ul>,
    );
  };
  text.split("\n").forEach((rawLine, i) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets(`b-${i}`);
      return;
    }
    if (line.startsWith("- ") || line.startsWith("• ")) {
      bullets.push(line.slice(2));
      return;
    }
    flushBullets(`b-${i}`);
    blocks.push(<p key={`p-${i}`}>{mentorInline(line)}</p>);
  });
  flushBullets("b-end");
  return <div className="mentor-text">{blocks}</div>;
}

function mentorInline(text: string): ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? <b key={i}>{part}</b> : <span key={i}>{part}</span>,
  );
}

/* Chip sisa kuota di kepala panel, tepat di bawah judul
   "Asisten Ide Bisnis"/"Mentor Kasol" (keputusan pemilik
   2026-12-13) — bukan lagi sebaris chip konteks halaman. */
function MentorQuotaChip({
  quota,
  account,
}: {
  quota: { total: number; remaining: number } | null;
  account: Account | null;
}) {
  const low =
    quota !== null && quota.remaining <= Math.max(2, quota.total * 0.2);
  return (
    <span
      className={`mentor-chip mentor-chip-quota${low ? " mentor-chip-warn" : ""}`}
    >
      {quota && account
        ? `Sisa kuota ${quota.remaining}/${quota.total}${low ? " · mendekati limit" : ""}`
        : "Kuota nempel Akun Kasol"}
    </span>
  );
}


/* Rekomendasi chat (keputusan pemilik 2026-12-15): tombol kecil
   akordeon di atas kotak ketik, bukan daftar pertanyaan yang
   selalu tampil memenuhi panel. Tertutup secara bawaan; ketuk
   untuk membuka, pilih satu rekomendasi langsung terkirim dan
   akordeon menutup lagi. Isinya relevan riwayat: pertanyaan
   lanjutan dari jawaban terakhir lebih dulu, lalu turunan topik
   obrolan terakhir, lalu pertanyaan cepat halaman/bab yang
   belum pernah ditanyakan — yang sudah ditanyakan tidak
   ditawarkan ulang. */
type ChatRecoItem = { label: string; mode?: MentorMode };

function relevantChatRecommendations(
  base: ChatRecoItem[],
  messages: MentorMsg[],
): ChatRecoItem[] {
  const normalize = (text: string) =>
    text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const asked = new Set(
    messages.filter((msg) => msg.role === "user").map((msg) => normalize(msg.text)),
  );
  const seen = new Set<string>();
  const items: ChatRecoItem[] = [];
  const push = (label: string, mode?: MentorMode) => {
    const clean = cleanPlaceholderText(label).trim();
    const key = normalize(clean);
    if (!clean || !key || asked.has(key) || seen.has(key)) return;
    seen.add(key);
    items.push({ label: clean, mode });
  };

  const lastMentor = [...messages].reverse().find((msg) => msg.role === "mentor");
  const lastUser = [...messages].reverse().find((msg) => msg.role === "user");
  /* Pertanyaan lanjutan buatan AI dari jawaban terakhir adalah
     yang paling relevan dengan riwayat — tampilkan lebih dulu. */
  for (const followUp of lastMentor?.followUps ?? []) push(followUp, "tanya");

  if (lastMentor && lastUser) {
    const topic = `${lastUser.text} ${lastMentor.text}`.toLowerCase();
    if (/(modal|bep|margin|hpp|balik modal|untung)/.test(topic)) {
      push("Bantu hitung skenario modal paling kecil untuk kondisiku", "tanya");
    } else if (/(paket|harga|template|sop|dokumen)/.test(topic)) {
      push("Paket mana yang paling pas untuk kondisiku, dan kenapa?", "tanya");
    } else if (/(bayar|checkout|qris|transfer|bukti|pesanan|verifikasi)/.test(topic)) {
      push("Sesudah bayar, langkahku berikutnya apa saja?", "tanya");
    } else if (/(worksheet|checklist|kolom|isian)/.test(topic)) {
      push("Bantu aku mengisi bagian yang masih kosong dari obrolan ini", "worksheet");
    }
    push("Beri contoh nyata dari jawaban terakhirmu untuk kondisiku", "tanya");
    push("Apa langkah pertama yang harus kulakukan dari jawaban terakhirmu?", "tanya");
    push("Apa risiko atau kesalahan yang harus kuhindari soal ini?", "tanya");
    push("Ringkas jawaban terakhirmu jadi checklist singkat", "tanya");
  }

  for (const item of base) push(item.label, item.mode);
  return items.slice(0, 4);
}

function ChatRecommendations({
  id,
  items,
  note,
  disabled,
  onPick,
}: {
  id: string;
  items: ChatRecoItem[];
  note: string;
  disabled: boolean;
  onPick: (item: ChatRecoItem) => void;
}) {
  const [open, setOpen] = useState(false);
  /* Jawaban baru masuk / lagi mikir: akordeon menutup supaya
     rekomendasi segar tidak tampil setengah terbuka. */
  const signature = items.map((item) => item.label).join("|");
  useEffect(() => {
    setOpen(false);
  }, [signature, disabled]);
  if (items.length === 0) return null;
  return (
    <div className="mentor-reco">
      <button
        type="button"
        className="mentor-reco-toggle"
        aria-expanded={open}
        aria-controls={id}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="mentor-reco-spark" aria-hidden="true">✦</span>
        Rekomendasi chat
        <span className="mentor-reco-count" aria-label={`${items.length} rekomendasi`}>
          {items.length}
        </span>
        <span
          className={`mentor-reco-chevron${open ? " open" : ""}`}
          aria-hidden="true"
        >
          ⌄
        </span>
      </button>
      {open && (
        <div
          id={id}
          className="mentor-reco-body"
          role="group"
          aria-label="Rekomendasi pertanyaan chat"
        >
          <p className="mentor-reco-note">{note}</p>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              className="mentor-quick-btn mentor-reco-btn"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                onPick(item);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MentorAI({
  b,
  chapter,
  cur,
  account,
  token,
  active,
  pending,
  unlocked,
  checklistLocked,
  prerequisite,
  draft,
  setDraft,
  templateActive,
  go,
  onJumpChapter,
}: {
  b: Blueprint;
  chapter: number;
  cur: Chapter;
  account: Account | null;
  token: string;
  active: boolean;
  pending: boolean;
  unlocked: boolean;
  checklistLocked: boolean;
  prerequisite: number | undefined;
  draft: Record<string, string>;
  setDraft: (
    updater: (prev: Record<string, string>) => Record<string, string>,
  ) => void;
  templateActive: boolean;
  go: (v: View) => void;
  onJumpChapter: (chapter: number) => void;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messagesByChapter, setMessagesByChapter] = useState<
    Record<string, MentorMsg[]>
  >({});
  const [error, setError] = useState("");
  const [failedPayload, setFailedPayload] = useState<MentorAskPayload | null>(
    null,
  );
  const [quotaOverride, setQuotaOverride] = useState<{
    total: number;
    used: number;
    remaining: number;
    at: number;
    token: string;
  } | null>(null);
  const [suggestionChoice, setSuggestionChoice] = useState<
    Record<string, boolean>
  >({});
  const [actionStatus, setActionStatus] = useState<Record<number, string>>({});
  const [sopTarget, setSopTarget] = useState<Record<number, string>>({});
  const [sopConfirm, setSopConfirm] = useState<number | null>(null);
  const idRef = useRef(0);
  const fabRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const threadKey = `${b.slug}:${chapter}`;
  const messages = messagesByChapter[threadKey] ?? [];
  const worksheetFields = (worksheetFor(b)[chapter] ?? []).flatMap(
    (group) => group.fields,
  );
  const requiredFields = worksheetFields.filter((field) => field.required);
  const filledRequired = requiredFields.filter((field) =>
    (draft[field.key] ?? "").trim(),
  ).length;
  const { entry: catalogEntry } = useCatalogEntry(b.slug);
  const referencedDocs = chapterTemplateDocuments(b.slug, cur.documents);
  const sopTargetOptions =
    referencedDocs.length > 0
      ? referencedDocs.map(({ doc }) => ({ value: doc.id, label: cleanDocTitle(doc.title) }))
      : templatesFor(b.slug).documents.map((doc) => ({
          value: doc.id,
          label: cleanDocTitle(doc.title),
        }));

  const status = useQuery({
    queryKey: ["mentor-status", token, b.slug, chapter],
    queryFn: () =>
      api.mentorStatus({
        sessionToken: token,
        blueprintSlug: b.slug,
        chapterIndex: chapter,
      }),
    staleTime: 30_000,
  });
  /* Kuota sesudah tanya tampil seketika dari respons ask, lalu
     status segar yang ter-refetch sesudahnya mengambil alih —
     override lama tidak menutupi perubahan jatah dari admin,
     dan tidak ikut terbawa saat akun berganti. */
  const quota =
    quotaOverride &&
    quotaOverride.token === token &&
    quotaOverride.at >= status.dataUpdatedAt
      ? quotaOverride
      : (status.data?.quota ?? null);
  const access = status.data?.access;
  const canAsk = access === "ok" && unlocked && status.data?.provider != null;

  useEffect(() => {
    setError("");
    setFailedPayload(null);
    setQuotaOverride(null);
    setSopConfirm(null);
  }, [token, b.slug]);

  const ask = useMutation({
    mutationFn: async (payload: MentorAskPayload) => api.mentorAsk(payload),
    onSuccess: (data, payload) => {
      setError("");
      setFailedPayload(null);
      setQuotaOverride({
        ...data.quota,
        at: Date.now(),
        token: payload.sessionToken ?? "",
      });
      idRef.current += 1;
      const msg: MentorMsg = {
        id: idRef.current,
        role: "mentor",
        text: data.answer,
        mode: payload.mode,
        nextStep: data.nextStep,
        followUps: data.followUps,
        suggestions: data.worksheetSuggestions,
        sop: data.sop,
      };
      const key = `${payload.blueprintSlug}:${payload.chapterIndex}`;
      setMessagesByChapter((prev) => ({
        ...prev,
        [key]: [...(prev[key] ?? []), msg],
      }));
      queryClient.invalidateQueries({ queryKey: ["mentor-status"] });
      queryClient.invalidateQueries({ queryKey: ["assistant-status"] });
    },
    onError: (err, payload) => {
      setError(
        err instanceof Error
          ? err.message
          : "Mentor AI lagi nggak bisa menjawab. Coba lagi sebentar ya.",
      );
      setFailedPayload(payload);
      queryClient.invalidateQueries({ queryKey: ["mentor-status"] });
      queryClient.invalidateQueries({ queryKey: ["assistant-status"] });
    },
  });

  const applyWorksheet = useMutation({
    mutationFn: async (vars: {
      msgId: number;
      entries: { fieldKey: string; value: string }[];
    }) =>
      api.saveWorksheet({
        sessionToken: token,
        blueprintSlug: b.slug,
        entries: vars.entries,
      }),
    onSuccess: (_data, vars) => {
      setDraft((prev) => {
        const next = { ...prev };
        for (const entry of vars.entries) next[entry.fieldKey] = entry.value;
        return next;
      });
      setActionStatus((prev) => ({
        ...prev,
        [vars.msgId]: `✓ ${vars.entries.length} kolom worksheet tersimpan di Akun Kasolmu. Cek lagi isinya di checklist bab ini ya.`,
      }));
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (err, vars) => {
      setActionStatus((prev) => ({
        ...prev,
        [vars.msgId]:
          err instanceof Error
            ? err.message
            : "Saran worksheet gagal disimpan. Coba lagi ya.",
      }));
    },
  });

  const saveSop = useMutation({
    mutationFn: async (vars: {
      msgId: number;
      documentId: string;
      content: TemplateEditContent;
    }) =>
      api.saveTemplateEdit({
        sessionToken: token,
        blueprintSlug: b.slug,
        documentId: vars.documentId,
        content: vars.content,
      }),
    onSuccess: (_data, vars) => {
      setSopConfirm(null);
      const title =
        sopTargetOptions.find((option) => option.value === vars.documentId)
          ?.label ?? "dokumen template";
      setActionStatus((prev) => ({
        ...prev,
        [vars.msgId]: `✓ Draf SOP tersimpan sebagai versi kamu di “${title}”. Dokumen aslinya tidak berubah dan bisa dikembalikan ke asli kapan pun.`,
      }));
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (err, vars) => {
      setSopConfirm(null);
      setActionStatus((prev) => ({
        ...prev,
        [vars.msgId]:
          err instanceof Error
            ? err.message
            : "Draf SOP gagal disimpan. Coba lagi ya.",
      }));
    },
  });

  const buildPayload = (
    question: string,
    mode: MentorMode,
  ): MentorAskPayload => {
    const chapterText = (cur.sections ?? [])
      .map((section) =>
        [
          section.heading,
          ...(section.paragraphs ?? []),
          ...(section.bullets ?? []).map((bullet) => `- ${bullet}`),
          ...(section.note ? [section.note] : []),
        ].join("\n"),
      )
      .join("\n\n")
      .slice(0, 6000);
    return {
      sessionToken: token,
      blueprintSlug: b.slug,
      chapterIndex: chapter,
      mode,
      question,
      context: {
        blueprintTitle: b.title,
        chapterTitle: cur.title,
        chapterSubtitle: cur.subtitle,
        chapterSummary: cur.summary,
        chapterText,
        checklist: cur.checklist,
        templateDocs: referencedDocs.map(({ doc }) => ({
          id: doc.id,
          title: cleanDocTitle(doc.title),
        })),
      },
      worksheetFields: worksheetFields.map((field) => ({
        key: field.key,
        label: field.label,
        type: field.type,
        unit: field.unit ?? "",
        required: field.required ?? false,
        value: draft[field.key] ?? "",
      })),
      history: messages.slice(-4).map((msg) => ({
        role: msg.role,
        text: msg.text.slice(0, 1200),
      })),
    };
  };

  const send = (question: string, mode: MentorMode) => {
    const trimmed = question.trim();
    if (!trimmed || !canAsk || ask.isPending) return;
    idRef.current += 1;
    const userMsg: MentorMsg = {
      id: idRef.current,
      role: "user",
      text: trimmed,
      mode,
    };
    setMessagesByChapter((prev) => ({
      ...prev,
      [threadKey]: [...(prev[threadKey] ?? []), userMsg],
    }));
    setError("");
    setFailedPayload(null);
    ask.mutate(buildPayload(trimmed, mode));
  };

  const quickQuestions: { label: string; mode: MentorMode }[] = [
    {
      label: `Jelaskan inti Bab ${chapter + 1} ini dengan bahasa sederhana`,
      mode: "tanya" as MentorMode,
    },
    ...(cur.checklist[0]
      ? [
          {
            label: `Bantu aku mengerjakan checklist pertama: ${cur.checklist[0]}`,
            mode: "tanya" as MentorMode,
          },
        ]
      : []),
    ...(worksheetFields.length > 0
      ? [
          {
            label: "Bantu aku mengisi worksheet bab ini — mulai dari kolom mana?",
            mode: "worksheet" as MentorMode,
          },
        ]
      : []),
    ...(referencedDocs[0]
      ? [
          {
            label: `Dokumen SOP apa yang dipakai di bab ini dan kapan kupakai?`,
            mode: "tanya" as MentorMode,
          },
        ]
      : [
          {
            label: `Apa kesalahan paling sering di bab ${cur.title}?`,
            mode: "tanya" as MentorMode,
          },
        ]),
  ].slice(0, 4);
  const recommendations = relevantChatRecommendations(quickQuestions, messages);

  const lastMentorId = [...messages]
    .reverse()
    .find((msg) => msg.role === "mentor")?.id;

  const openPanel = () => setOpen(true);
  const closePanel = () => {
    setOpen(false);
    window.requestAnimationFrame(() => fabRef.current?.focus());
  };

  useEffect(() => {
    if (!open) return;
    const target = canAsk ? inputRef.current : closeRef.current;
    window.requestAnimationFrame(() => target?.focus());
    // Fokus hanya saat panel dibuka, bukan tiap status berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    /* Panel baru dibuka mulai dari atas (konteks + gerbang/sapaan);
       sesudah ada percakapan, ikuti pesan terakhir. */
    if (el && open && (messages.length > 0 || ask.isPending)) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, ask.isPending, open, chapter]);

  const suggestionSelected = (msg: MentorMsg, suggestion: MentorSuggestion) => {
    const key = `${msg.id}:${suggestion.fieldKey}`;
    const chosen = suggestionChoice[key];
    if (chosen !== undefined) return chosen;
    return !(draft[suggestion.fieldKey] ?? "").trim();
  };

  const copySop = async (msg: MentorMsg) => {
    if (!msg.sop) return;
    const lines = [
      cleanDocTitle(msg.sop.title),
      "",
      `Tujuan: ${cleanPlaceholderText(msg.sop.purpose)}`,
      `Kapan dipakai: ${cleanPlaceholderText(msg.sop.useWhen)}`,
      ...msg.sop.sections.flatMap((section, si) => [
        "",
        `${si + 1}. ${cleanPlaceholderText(section.heading)}`,
        ...section.items.map(
          (item, ii) => `${si + 1}.${ii + 1} ${cleanPlaceholderText(item)}`,
        ),
      ]),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setActionStatus((prev) => ({
        ...prev,
        [msg.id]: "✓ Draf SOP tersalin. Tempel di catatanmu ya.",
      }));
    } catch {
      setActionStatus((prev) => ({
        ...prev,
        [msg.id]: "Gagal menyalin dari browser ini.",
      }));
    }
  };

  return (
    <>
      <button
        ref={fabRef}
        type="button"
        className="mentor-fab"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          open
            ? "Tutup Mentor Kasol"
            : `Buka Mentor Kasol${status.data?.access === "inactive" ? " (segera hadir)" : ""} — tanya soal Bab ${chapter + 1} ${cur.title}`
        }
        onClick={() => (open ? closePanel() : openPanel())}
      >
        <img src={mentorAvatar} alt="" draggable={false} />
        <span className="mentor-fab-label">
          Mentor Kasol
          {status.data?.access === "inactive" && (
            <small className="mentor-fab-soon">Segera hadir</small>
          )}
        </span>
        {quota && account && (
          <span
            className="mentor-fab-quota"
            aria-label={`Sisa kuota ${quota.remaining} dari ${quota.total}`}
          >
            {quota.remaining}
          </span>
        )}
      </button>
      {open && (
        <section
          className="mentor-panel"
          role="dialog"
          aria-label={`Mentor Kasol — Bab ${chapter + 1} ${cur.title}`}
          onKeyDown={(e) => {
            if (e.key === "Escape") closePanel();
          }}
        >
          <div className="mentor-head">
            <img
              className="mentor-head-avatar"
              src={mentorAvatar}
              alt="Avatar Mentor Kasol"
              draggable={false}
            />
            <div className="mentor-head-main">
              <b>Mentor Kasol</b>
              <MentorQuotaChip quota={quota} account={account} />
              <span>
                {status.isPending
                  ? "Memeriksa status Mentor…"
                  : status.data?.access === "inactive"
                    ? "Segera hadir · belum diaktifkan"
                    : status.data?.access === "login"
                      ? "Aktif · masuk untuk memakai Mentor"
                      : "Aktif · siap menemani belajarmu"}
              </span>
            </div>
            <button
              ref={closeRef}
              type="button"
              className="mentor-close"
              aria-label="Tutup Mentor Kasol"
              onClick={closePanel}
            >
              ×
            </button>
          </div>
          {/* Chip konteks bab + worksheet; sisa kuota di kepala
              panel di bawah judul. Nama provider/model tidak
              ditampilkan ke pengguna. */}
          <div className="mentor-context" aria-label="Konteks Mentor Kasol">
            <div className="mentor-context-row">
              <span className="mentor-chip mentor-chip-bab">
                Bab {chapter + 1} · {cur.title}
              </span>
            </div>
            <span className="mentor-chip mentor-chip-sub">
              {worksheetFields.length > 0
                ? `Worksheet bab ini · ${filledRequired}/${requiredFields.length} kolom inti terisi`
                : `Checklist bab ini · ${checklistCountFor(cur)} langkah`}
            </span>
          </div>
          <div className="mentor-scroll" ref={scrollRef}>
            {status.isPending ? (
              <p className="mentor-note" role="status">
                Memeriksa status Mentor dan kuotamu…
              </p>
            ) : status.error ? (
              <div className="mentor-gate" role="alert">
                <b>Mentor lagi belum bisa dibuka</b>
                <p>Coba lagi sebentar ya — materi bab ini tetap bisa dibaca.</p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => status.refetch()}
                >
                  Coba lagi
                </button>
              </div>
            ) : access !== "ok" ? (
              <div className="mentor-gate">
                <b>
                  {access === "inactive"
                    ? "Mentor Kasol — Segera hadir"
                    : access === "login"
                      ? "Masuk dulu ya"
                      : access === "kuota_habis"
                        ? "Kuota Mentor habis"
                        : "Bab ini masih terkunci"}
                </b>
                <p>{status.data?.message}</p>
                <div className="mentor-gate-actions">
                  {access === "login" && (
                    <button
                      type="button"
                      className="btn btn-lime btn-sm"
                      onClick={() => go({ name: "mine" })}
                    >
                      Masuk · Akun Kasol
                    </button>
                  )}
                  {access === "locked" && prerequisite !== undefined && (
                    <button
                      type="button"
                      className="btn btn-lime btn-sm"
                      onClick={() => onJumpChapter(prerequisite)}
                    >
                      Ke Bab {prerequisite + 1}
                    </button>
                  )}
                  {access === "locked" && !active && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        go(
                          pending
                            ? { name: "mine" }
                            : {
                                name: "checkout",
                                slug: b.slug,
                                pkg: effectivePackage(catalogEntry, "blueprint_app"),
                              },
                        )
                      }
                    >
                      {pending ? "Lihat Status Pesanan" : "Ajukan Pembelian"}
                    </button>
                  )}
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="mentor-empty">
                <p>
                  Halo{account ? `, ${account.name.split(" ")[0]}` : ""}! Aku
                  menemani <b>Bab {chapter + 1} · {cur.title}</b> blueprint{" "}
                  {b.title}. Tanya apa saja soal bab ini, atau buka
                  Rekomendasi chat di bawah.
                </p>
                <p className="mentor-empty-sub">
                  Tiap pertanyaan memakai 1 kuota
                  {quota ? ` (sisa ${quota.remaining} dari ${quota.total})` : ""}.
                  Jawabanku berangkat dari materi bab ini
                  {worksheetFields.length > 0
                    ? " dan isian worksheet-mu"
                    : ""}
                  .
                </p>
              </div>
            ) : null}


            <div className="mentor-messages" role="log" aria-live="polite" aria-label="Percakapan dengan Mentor Kasol">
              {messages.map((msg) =>
                msg.role === "user" ? (
                  <div key={msg.id} className="mentor-msg user">
                    <p>{msg.text}</p>
                  </div>
                ) : (
                  <div key={msg.id} className="mentor-msg mentor">
                    <MentorText text={msg.text} />
                    {msg.nextStep && (
                      <p className="mentor-next">
                        <b>Langkah berikutnya:</b> {cleanPlaceholderText(msg.nextStep)}
                      </p>
                    )}

                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div
                        className="mentor-action-card"
                        id={`mentor-suggestions-${msg.id}`}
                      >
                        <b>Saran isian worksheet</b>
                        <p className="mentor-action-sub">
                          Periksa dulu sebelum diterapkan. Kolom yang sudah
                          terisi tidak dipilih otomatis.
                        </p>
                        {msg.suggestions.map((suggestion) => {
                          const field = worksheetFields.find(
                            (item) => item.key === suggestion.fieldKey,
                          );
                          const oldValue = (draft[suggestion.fieldKey] ?? "").trim();
                          const selected = suggestionSelected(msg, suggestion);
                          const format = (value: string) =>
                            field?.type === "number"
                              ? parseNum(value).toLocaleString("id-ID")
                              : value;
                          return (
                            <button
                              key={suggestion.fieldKey}
                              type="button"
                              className={`mentor-suggestion${selected ? " on" : ""}`}
                              aria-pressed={selected}
                              aria-label={`${selected ? "Batalkan" : "Pilih"} saran kolom ${field?.label ?? suggestion.fieldKey}`}
                              onClick={() =>
                                setSuggestionChoice((prev) => ({
                                  ...prev,
                                  [`${msg.id}:${suggestion.fieldKey}`]: !selected,
                                }))
                              }
                            >
                              <span className="mentor-check" aria-hidden="true">
                                {selected ? "✓" : ""}
                              </span>
                              <span className="mentor-suggestion-main">
                                <b>
                                  {field?.label ?? suggestion.fieldKey}
                                  {field?.unit ? ` (${field.unit})` : ""}
                                </b>
                                <span>
                                  {oldValue
                                    ? `${format(oldValue)} → ${format(suggestion.value)}`
                                    : format(suggestion.value)}
                                </span>
                                {suggestion.note && (
                                  <small>{suggestion.note}</small>
                                )}
                              </span>
                            </button>
                          );
                        })}
                        {checklistLocked && prerequisite !== undefined ? (
                          <p className="mentor-action-sub">
                            Checklist bab ini masih terkunci sampai Bab{" "}
                            {prerequisite + 1} penuh — saran ini bisa
                            diterapkan sesudahnya.
                          </p>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-lime btn-sm mentor-apply"
                            disabled={
                              applyWorksheet.isPending ||
                              !msg.suggestions.some((suggestion) =>
                                suggestionSelected(msg, suggestion),
                              )
                            }
                            onClick={() =>
                              applyWorksheet.mutate({
                                msgId: msg.id,
                                entries: (msg.suggestions ?? [])
                                  .filter((suggestion) =>
                                    suggestionSelected(msg, suggestion),
                                  )
                                  .map((suggestion) => ({
                                    fieldKey: suggestion.fieldKey,
                                    value: suggestion.value,
                                  })),
                              })
                            }
                          >
                            {applyWorksheet.isPending
                              ? "Menyimpan…"
                              : "Masukkan ke worksheet"}
                          </button>
                        )}
                      </div>
                    )}

                    {msg.sop && (
                      <div
                        className="mentor-action-card"
                        id={`mentor-sop-${msg.id}`}
                      >
                        <b>Draf SOP: {cleanDocTitle(msg.sop.title)}</b>
                        <p className="mentor-action-sub">
                          <b>Tujuan:</b> {cleanPlaceholderText(msg.sop.purpose)}
                        </p>
                        <p className="mentor-action-sub">
                          <b>Kapan dipakai:</b> {cleanPlaceholderText(msg.sop.useWhen)}
                        </p>
                        {msg.sop.sections.map((section, si) => (
                          <div key={si} className="mentor-sop-section">
                            <b>
                              {si + 1}. {cleanPlaceholderText(section.heading)}
                            </b>
                            <ol>
                              {section.items.map((item, ii) => (
                                <li key={ii}>{cleanPlaceholderText(item)}</li>
                              ))}
                            </ol>
                          </div>
                        ))}
                        {templateActive ? (
                          <>
                            <span
                              id={`mentor-sop-target-label-${msg.id}`}
                              className="mentor-action-sub"
                            >
                              Simpan sebagai versi kamu di dokumen:
                            </span>
                            <CustomSelect
                              id={`mentor-sop-target-${msg.id}`}
                              labelId={`mentor-sop-target-label-${msg.id}`}
                              value={
                                sopTarget[msg.id] ??
                                sopTargetOptions[0]?.value ??
                                ""
                              }
                              options={sopTargetOptions}
                              onChange={(value) =>
                                setSopTarget((prev) => ({
                                  ...prev,
                                  [msg.id]: value,
                                }))
                              }
                            />
                            {sopConfirm === msg.id ? (
                              <div className="mentor-confirm">
                                <p>
                                  Draf ini mengganti versi kamu untuk dokumen
                                  terpilih. Dokumen aslinya tidak berubah dan
                                  bisa dikembalikan ke asli kapan pun. Lanjut?
                                </p>
                                <div className="mentor-gate-actions">
                                  <button
                                    type="button"
                                    className="btn btn-lime btn-sm"
                                    disabled={saveSop.isPending || !msg.sop}
                                    onClick={() =>
                                      msg.sop &&
                                      saveSop.mutate({
                                        msgId: msg.id,
                                        documentId:
                                          sopTarget[msg.id] ??
                                          sopTargetOptions[0]?.value ??
                                          "",
                                        content: msg.sop,
                                      })
                                    }
                                  >
                                    {saveSop.isPending
                                      ? "Menyimpan…"
                                      : "Ya, simpan SOP"}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    disabled={saveSop.isPending}
                                    onClick={() => setSopConfirm(null)}
                                  >
                                    Batal
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-lime btn-sm mentor-apply"
                                onClick={() => setSopConfirm(msg.id)}
                              >
                                Simpan ke Template SOP
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            <p className="mentor-action-sub">
                              Menyimpan draf ini sebagai versi kamu di editor
                              dokumen termasuk paket{" "}
                              {packageNameFor(catalogEntry, templatePackageFor(catalogEntry))}.
                              Drafnya tetap bisa kamu salin sekarang.
                            </p>
                            <div className="mentor-gate-actions">
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => copySop(msg)}
                              >
                                Salin draf SOP
                              </button>
                              {!isPackageHidden(catalogEntry, templatePackageFor(catalogEntry)) && (
                                <button
                                  type="button"
                                  className="btn btn-lime btn-sm"
                                  onClick={() =>
                                    go({
                                      name: "checkout",
                                      slug: b.slug,
                                      pkg: templatePackageFor(catalogEntry),
                                    })
                                  }
                                >
                                  Ambil Paket Template SOP
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {actionStatus[msg.id] && (
                      <p className="mentor-action-status" role="status">
                        {actionStatus[msg.id]}
                      </p>
                    )}

                    {msg.id === lastMentorId && (
                      <>
                        <div
                          className="mentor-actions"
                          role="group"
                          aria-label="Aksi dari jawaban Mentor"
                        >
                          {worksheetFields.length > 0 ? (
                            <button
                              type="button"
                              className="mentor-action-btn"
                              disabled={!canAsk || ask.isPending}
                              onClick={() => {
                                if (msg.suggestions && msg.suggestions.length > 0) {
                                  document
                                    .getElementById(`mentor-suggestions-${msg.id}`)
                                    ?.scrollIntoView({
                                      behavior: "smooth",
                                      block: "nearest",
                                    });
                                  return;
                                }
                                send(
                                  "Bantu isi worksheet bab ini dari materi bab dan data yang sudah kuisi. Beri saran isian untuk kolom yang masih kosong atau lemah.",
                                  "worksheet",
                                );
                              }}
                            >
                              Masukkan ke worksheet
                              {!(msg.suggestions && msg.suggestions.length > 0) && (
                                <small>1 kuota</small>
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="mentor-action-btn"
                              disabled
                              aria-label="Masukkan ke worksheet — bab ini tidak punya kolom worksheet"
                            >
                              Masukkan ke worksheet
                              <small>tanpa worksheet</small>
                            </button>
                          )}
                          <button
                            type="button"
                            className="mentor-action-btn"
                            disabled={!canAsk || ask.isPending}
                            onClick={() => {
                              if (msg.sop) {
                                document
                                  .getElementById(`mentor-sop-${msg.id}`)
                                  ?.scrollIntoView({
                                    behavior: "smooth",
                                    block: "nearest",
                                  });
                                return;
                              }
                              send(
                                `Buatkan SOP siap pakai untuk Bab ${chapter + 1} ${cur.title} blueprint ${b.title}, mengikuti materi bab ini${referencedDocs[0] ? ` dan dokumen ${cleanDocTitle(referencedDocs[0].doc.title)}` : ""}.`,
                                "sop",
                              );
                            }}
                          >
                            Buatkan SOP
                            {!msg.sop && <small>1 kuota</small>}
                          </button>
                          <button
                            type="button"
                            className="mentor-action-btn"
                            disabled={!canAsk || ask.isPending}
                            onClick={() =>
                              send(
                                "Jelaskan jawaban terakhirmu lebih sederhana dengan bahasa sehari-hari.",
                                "sederhana",
                              )
                            }
                          >
                            Jelaskan lebih sederhana
                            <small>1 kuota</small>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ),
              )}
              {ask.isPending && (
                <div className="mentor-msg mentor mentor-thinking" role="status">
                  <span>Mentor lagi mikir</span>
                  <span className="mentor-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              )}
            </div>
            {error && (
              <div className="mentor-error" role="alert">
                <p>{error}</p>
                {failedPayload && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={ask.isPending}
                    onClick={() => {
                      setError("");
                      ask.mutate(failedPayload);
                    }}
                  >
                    Coba lagi
                  </button>
                )}
              </div>
            )}
          </div>
          {canAsk && (
            <ChatRecommendations
              id="mentor-recommendations"
              items={recommendations}
              note={
                messages.length > 0
                  ? "Berdasarkan obrolan terakhirmu di bab ini"
                  : `Sesuai Bab ${chapter + 1} · ${cur.title}`
              }
              disabled={!canAsk || ask.isPending}
              onPick={(item) => send(item.label, item.mode ?? "tanya")}
            />
          )}
          <form
            className="mentor-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              send(input, "tanya");
              setInput("");
            }}
          >
            <label className="mentor-sr" htmlFor="mentor-question">
              Tanya Mentor Kasol soal Bab {chapter + 1}
            </label>
            <textarea
              ref={inputRef}
              id="mentor-question"
              className="mentor-input"
              rows={2}
              placeholder={
                canAsk
                  ? `Tanya soal Bab ${chapter + 1}…`
                  : access === "inactive"
                    ? "Mentor Kasol segera hadir"
                    : access === "login"
                      ? "Masuk Akun Kasol dulu ya"
                      : access === "kuota_habis"
                        ? "Kuota Mentor habis"
                        : "Mentor terkunci untuk bab ini"
              }
              value={input}
              disabled={!canAsk || ask.isPending}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (input.trim() && canAsk && !ask.isPending) {
                    send(input, "tanya");
                    setInput("");
                  }
                }
              }}
              maxLength={FIELDS.mentorAsk.question.maxLength}
            />
            <button
              type="submit"
              className="mentor-send"
              aria-label="Kirim pertanyaan ke Mentor Kasol"
              disabled={!canAsk || ask.isPending || !input.trim()}
            >
              {ask.isPending ? "…" : "Kirim"}
            </button>
          </form>
          <p className="mentor-privacy">
            Pertanyaan + konteks bab &amp; worksheet dikirim ke layanan AI
            untuk dijawab. Jangan tulis PIN atau data sensitif.
            {input.length > 600 &&
              ` ${input.length}/${FIELDS.mentorAsk.question.maxLength} huruf.`}
          </p>
        </section>
      )}
    </>
  );
}

/* Asisten Ide Bisnis di semua halaman selain belajar (keputusan
   pemilik 2026-12-13): tombol melayang + panel yang sama dengan
   Mentor Kasol, berperan "Asisten Ide Bisnis" dengan konteks
   halaman yang sedang dibuka + katalog/harga/paket/estimasi
   blueprint dari data katalog Control yang sudah dimuat app
   (harga tidak hardcode). Di halaman belajar perannya Mentor
   Kasol (MentorAI di atas, konteks bab + worksheet). Konteks
   asisten umum hanya metadata publik — judul, kategori, harga
   paket, estimasi, jumlah bab — isi bab berbayar tidak pernah
   ikut terkirim. Wajib masuk Akun Kasol untuk bertanya karena
   kuotanya nempel akun dan jatahnya sama dengan Mentor
   (api.assistantStatus/assistantAsk lewat ai-gateway yang sama);
   belum masuk tampil ajakan masuk, bukan label segera hadir. */
interface AssistantPageContext {
  pageLabel: string;
  chip: string;
  subChip: string;
  greeting: string;
  quickQuestions: string[];
  lines: string[];
}

function assistantPageContext(args: {
  view: View;
  account: Account | null;
  orders: Order[];
  catalogEntries: CatalogEntry[];
  catalogReachable: boolean;
  catalogReady: boolean;
}): AssistantPageContext {
  const { view, account, orders } = args;
  const entryFor = (slug: string) =>
    args.catalogEntries.find(
      (entry) => entry.websiteSlug === slug && catalogEntryIsSellable(entry),
    ) ?? null;
  const priceLine = (b: Blueprint): string => {
    const entry = entryFor(b.slug);
    /* Paket yang tidak dijual untuk blueprint ini (harga kosong)
       tidak disebut ke Asisten sama sekali. */
    return availablePackages(entry)
      .map((pkg) => {
        const rawPrice = entry?.packages[pkg.id].price ?? null;
        const price = rawPrice !== null && rawPrice > 0 ? rawPrice : null;
        /* Gratis hanya penanda eksplisit free=true paket Blueprint
           Saja; harga kosong lain = belum tercantum, bukan gratis. */
        const label =
          price !== null
            ? rupiah(price)
            : pkg.id === "blueprint" && entry && isFreeBlueprint(entry)
              ? "Gratis"
              : "harga belum tercantum";
        return `${packageNameFor(entry, pkg.id)}: ${label}`;
      })
      .join("; ");
  };
  const blueprintLine = (b: Blueprint): string => {
    const estimate = estimateFor(b);
    const modal = modalLabel(b);
    const chapters = entryFor(b.slug)?.chapterCount ?? chapterCountFor(b);
    return [
      `${b.title} | kategori ${b.category} | tempat ${b.tempat} | ${chapters} bab`,
      modal === "—" ? "estimasi modal belum tampil" : `estimasi modal ${modal}`,
      estimate.margin === "—"
        ? "margin belum tampil"
        : `margin kotor ${estimate.margin}`,
      `${estimate.bepLabel} ${estimate.bep}`,
      `balik modal ${estimate.balikModal}`,
      `paket: ${priceLine(b)}`,
    ].join(" | ");
  };
  /* Daftar katalog untuk Asisten fail-closed: hanya blueprint
     yang entri katalog Supabase-nya Tayang + Tampil + Aktif.
     Blueprint bawaan/dinamis tanpa entri dijual tidak disebut
     sama sekali; katalog kosong/gagal = jangan menyebut nama
     blueprint spesifik (pagar tidak mengarang). */
  const sellableBlueprints = allBlueprints().filter(
    (b) => entryFor(b.slug) !== null,
  );
  const catalogLines = !args.catalogReady
    ? [
        "Katalog sedang dimuat; jangan menyebut nama blueprint atau angka harga paket apa pun, arahkan pengguna melihat katalog resmi.",
      ]
    : args.catalogReachable && sellableBlueprints.length > 0
      ? sellableBlueprints.map(blueprintLine)
      : [
          "Katalog belum bisa dimuat atau kosong saat ini; jangan menyebut nama blueprint atau angka harga paket apa pun, arahkan pengguna melihat katalog resmi.",
        ];
  const generalLines = [
    "Preview gratis: Bab 1-2 tiap blueprint bisa dibaca sebelum membayar, plus satu dokumen pertama tiap blueprint sebagai contoh Template SOP. Sesudah pembayaran terverifikasi semua materi bab terbuka dibaca; checklist dan worksheet dikerjakan berurutan.",
    "Beda paket: Blueprint Saja = materi bab + checklist + worksheet di web. Blueprint + Aplikasi = ditambah aplikasi Kasol pendukung usahanya. Blueprint + Aplikasi + Template SOP = ditambah perpustakaan dokumen SOP khusus blueprint itu, termasuk edit dokumennya. Sebagian blueprint tidak dijual dengan aplikasi: untuk blueprint itu paket templatenya bernama Blueprint + Template SOP (tanpa aplikasi/lisensi bundle), dan hanya paket yang tercantum di baris katalog blueprint itu yang boleh ditawarkan.",
    "Cara beli: pilih blueprint dan paket, checkout dengan Akun Kasol, bayar manual QRIS/transfer ke tujuan yang tampil di halaman checkout, lalu upload bukti bayar di Blueprint Saya. Admin memverifikasi manual; status pesanan dipantau di Blueprint Saya dan akses terbuka sesudah terverifikasi.",
    "Datang dari tautan undangan? Kode pengundangmu otomatis terbawa sampai checkout selama 30 hari sejak klik terakhir — tidak perlu diketik. Kode promo tetap dimasukkan saat checkout dan boleh ditumpuk dengan referral, kamu yang memilih. Diskon referral 5% untuk pembelian pertama.",
    "Angka modal/margin/BEP/balik modal adalah estimasi awal, bukan janji hasil. Kalkulator Untung gratis bisa dipakai menghitung dengan angka daerah pengguna.",
    "Kuota Asisten dan Mentor Kasol satu jatah yang sama nempel Akun Kasol; tiap pertanyaan memakai 1 kuota.",
  ];
  const firstName = account ? `, ${account.name.split(/\s+/)[0]}` : "";
  const base = (
    pageLabel: string,
    chip: string,
    subChip: string,
    greeting: string,
    quickQuestions: string[],
    pageLines: string[],
  ): AssistantPageContext => ({
    pageLabel,
    chip,
    subChip,
    greeting,
    quickQuestions,
    lines: [...pageLines, ...generalLines, "Katalog blueprint:", ...catalogLines],
  });

  switch (view.name) {
    case "catalog":
      return base(
        "Katalog Ide",
        "Katalog Ide",
        `${allBlueprints().length} blueprint · bandingkan maks 3`,
        `Halo${firstName}! Aku Asisten Ide Bisnis. Lagi lihat katalog — tanya blueprint mana yang cocok dengan modal dan tempatmu, atau buka Rekomendasi chat di bawah.`,
        [
          "Modal saya terbatas, blueprint mana yang paling cocok mulai dari rumah?",
          "Blueprint mana yang estimasi modalnya paling kecil?",
          "Apa beda paket Blueprint Saja, +Aplikasi, dan +Template?",
          "Bisa lihat isinya dulu sebelum membeli?",
        ],
        ["Pengguna sedang di halaman Katalog Ide, memilih blueprint."],
      );
    case "detail": {
      const b = bySlug(view.slug);
      const chapters = entryFor(b.slug)?.chapterCount ?? chapterCountFor(b);
      return base(
        `Detail ${b.title}`,
        b.title,
        `${b.category} · ${chapters} bab · modal ${modalLabel(b)}`,
        `Halo${firstName}! Kamu lagi lihat ${b.title}. Tanya soal kecocokan, estimasi, atau beda paketnya — atau buka Rekomendasi chat di bawah.`,
        [
          `${b.title} cocok untuk pemula yang belum pernah usaha?`,
          isPackageHidden(entryFor(b.slug), "blueprint_app")
            ? `Apa beda paket-paket ${b.title} dan mana yang sebaiknya kuambil?`
            : `Apa beda tiga paket ${b.title} dan mana yang sebaiknya kuambil?`,
          "Maksud estimasi modal, BEP, dan balik modal blueprint ini apa?",
          "Isi Template SOP blueprint ini apa saja?",
        ],
        [
          `Pengguna sedang di halaman detail blueprint ${b.title}.`,
          `Blueprint yang sedang dibuka: ${blueprintLine(b)}`,
          `Dokumen Template SOP blueprint ini: ${templateCountFor(b.slug)} dokumen; dokumen pertama terbuka sebagai contoh, set lengkap + edit dokumen termasuk paket +Template terverifikasi.`,
        ],
      );
    }
    case "templates": {
      const b = bySlug(view.slug);
      return base(
        `Template SOP ${b.title}`,
        `Template SOP · ${b.title}`,
        `${templateCountFor(b.slug)} dokumen · contoh pertama terbuka`,
        `Halo${firstName}! Kamu lagi lihat Template SOP ${b.title}. Tanya isi dokumennya atau paket yang membukanya — atau buka Rekomendasi chat di bawah.`,
        [
          "Dokumen Template SOP ini isinya apa saja?",
          "Paket apa yang membuka semua dokumen Template SOP?",
          "Dokumennya bisa kuedit dan kuunduh PDF?",
          "Apa beda paket +Template dengan paket di bawahnya?",
        ],
        [
          `Pengguna sedang di perpustakaan Template SOP blueprint ${b.title} (${templateCountFor(b.slug)} dokumen).`,
          `Blueprint yang sedang dibuka: ${blueprintLine(b)}`,
          "Dokumen pertama tiap blueprint terbuka sebagai contoh untuk dibaca, dipersonalisasi, disalin, dan diunduh; set lengkap dan edit isi dokumen terbuka sesudah pesanan paket +Template terverifikasi.",
        ],
      );
    }
    case "checkout": {
      const b = bySlug(view.slug);
      const checkoutPkgName = packageNameFor(
        entryFor(b.slug),
        effectivePackage(entryFor(b.slug), view.pkg),
      );
      return base(
        `Checkout ${b.title}`,
        `Checkout · ${b.title}`,
        `Paket ${checkoutPkgName}`,
        `Halo${firstName}! Kamu lagi checkout ${b.title} paket ${checkoutPkgName}. Tanya cara bayar atau langkah sesudahnya — atau buka Rekomendasi chat di bawah.`,
        [
          "Cara bayarnya bagaimana, QRIS atau transfer?",
          "Bukti bayar diupload di mana dan formatnya apa?",
          "Kode promo atau kode referral dipakai di mana?",
          "Sesudah bayar, kapan akses blueprint saya terbuka?",
        ],
        [
          `Pengguna sedang checkout blueprint ${b.title} paket ${checkoutPkgName}.`,
          `Blueprint yang sedang dibuka: ${blueprintLine(b)}`,
          "Tujuan pembayaran (QRIS/rekening) hanya tampil di halaman checkout ini; jangan menyebut nomor atau tujuan pembayaran apa pun, arahkan pengguna membaca yang tampil di halaman.",
        ],
      );
    }
    case "mine": {
      const orderLines = !account
        ? ["Pengguna belum masuk Akun Kasol."]
        : orders.length === 0
          ? ["Pengguna sudah masuk dan belum punya pesanan tercatat."]
          : [
              `Pesanan pengguna ini: ${orders
                .map(
                  (order) =>
                    `${blueprintBySlug(order.blueprintSlug)?.title ?? "blueprint"} paket ${packageNameFor(entryFor(order.blueprintSlug), order.package)} status ${statusLabel(order.status, order.cancelReason)}`,
                )
                .join("; ")}.`,
            ];
      return base(
        "Blueprint Saya",
        "Blueprint Saya",
        /* Chip hitungan pesanan/terverifikasi di Blueprint Saya
           dihapus (keputusan pemilik 2026-12-13). */
        "",
        `Halo${firstName}! Ini halaman Blueprint Saya. Tanya soal pesanan, bukti bayar, atau lanjut belajar — atau buka Rekomendasi chat di bawah.`,
        [
          "Status pesanan saya bagaimana dan aksesnya kapan terbuka?",
          "Bukti bayar saya upload di mana?",
          "Sesudah terverifikasi, saya mulai belajar dari mana?",
          "Kode referral saya lihat dan bagikan dari mana?",
        ],
        ["Pengguna sedang di halaman Blueprint Saya.", ...orderLines],
      );
    }
    case "faq":
      return base(
        "FAQ",
        "FAQ Ide Bisnis",
        "Paket · bayar · refund · belajar",
        `Halo${firstName}! Lagi baca FAQ — tanya apa saja soal paket, pembayaran, refund, atau belajar, atau buka Rekomendasi chat di bawah.`,
        [
          "Kalau ternyata tidak cocok, bisa refund?",
          "Saya gaptek dan belum pernah usaha, bisa ikut?",
          "Saya lupa PIN Akun Kasol, bagaimana?",
          "Kuota Asisten dan Mentor itu bagaimana hitungannya?",
        ],
        ["Pengguna sedang di halaman FAQ Ide Bisnis."],
      );
    case "legal": {
      const label =
        LEGAL_PAGES.find((item) => item.id === view.page)?.label ?? "Legal";
      return base(
        label,
        label,
        "Ringkasan bahasa sederhana, isi resmi di halaman ini",
        `Halo${firstName}! Kamu lagi baca ${label}. Aku bisa bantu merangkumnya dengan bahasa sederhana — isi resminya tetap yang tertulis di halaman ini.`,
        [
          `Rangkum halaman ${label} ini dengan bahasa sederhana`,
          "Dalam keadaan apa refund bisa diajukan?",
          "Data saya dipakai untuk apa saja?",
          "Kalau mau bertanya ke admin, lewat mana?",
        ],
        [
          `Pengguna sedang membaca halaman legal ${label}; jawabanmu ringkasan bahasa sederhana, bukan pengganti isi resmi halaman itu.`,
          "Refund produk digital sesudah akses terbuka pada dasarnya tidak dapat dikembalikan; keadaan seperti pembayaran dobel, akses gagal dibuka, atau kesalahan penagihan dapat diajukan lewat WhatsApp admin dan ditinjau per kasus.",
          "Data pribadi tidak dijual; pertanyaan ke Asisten/Mentor beserta konteksnya dipakai untuk menjawab, isi tanya-jawab tidak disimpan sebagai riwayat, yang dicatat hanya hitungan kuota.",
        ],
      );
    }
    case "home":
    default:
      return base(
        "Beranda Ide Bisnis",
        "Beranda Ide Bisnis",
        "Katalog blueprint · preview gratis Bab 1–2",
        `Halo${firstName}! Aku Asisten Ide Bisnis. Tanya blueprint mana yang cocok untukmu, beda paketnya, atau cara belinya — atau buka Rekomendasi chat di bawah.`,
        [
          "Saya baru mau mulai usaha dari rumah, blueprint mana yang cocok?",
          "Apa beda paket Blueprint Saja, +Aplikasi, dan +Template?",
          "Cara beli dan bayarnya bagaimana?",
          "Preview gratisnya bisa lihat apa saja?",
        ],
        ["Pengguna sedang di Beranda Ide Bisnis."],
      );
  }
}

function AssistantAI({
  view,
  account,
  token,
  orders,
  catalogEntries,
  catalogReachable,
  catalogReady,
  go,
}: {
  view: View;
  account: Account | null;
  token: string;
  orders: Order[];
  catalogEntries: CatalogEntry[];
  catalogReachable: boolean;
  catalogReady: boolean;
  go: (v: View) => void;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messagesByPage, setMessagesByPage] = useState<
    Record<string, MentorMsg[]>
  >({});
  const [error, setError] = useState("");
  const [failedQuestion, setFailedQuestion] = useState("");
  const [quotaOverride, setQuotaOverride] = useState<{
    total: number;
    used: number;
    remaining: number;
    at: number;
    token: string;
  } | null>(null);
  const idRef = useRef(0);
  const fabRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const context = assistantPageContext({
    view,
    account,
    orders,
    catalogEntries,
    catalogReachable,
    catalogReady,
  });
  const pageKey = `${view.name}-${"slug" in view ? view.slug : ""}`;
  const messages = messagesByPage[pageKey] ?? [];

  const status = useQuery({
    queryKey: ["assistant-status", token],
    queryFn: () => api.assistantStatus({ sessionToken: token }),
    staleTime: 30_000,
  });
  const quota =
    quotaOverride &&
    quotaOverride.token === token &&
    quotaOverride.at >= status.dataUpdatedAt
      ? quotaOverride
      : (status.data?.quota ?? null);
  const access = status.data?.access;
  const canAsk = access === "ok";

  useEffect(() => {
    setError("");
    setFailedQuestion("");
    setQuotaOverride(null);
  }, [token]);

  const ask = useMutation({
    mutationFn: async (vars: { question: string; pageKey: string }) =>
      api.assistantAsk({
        sessionToken: token,
        question: vars.question,
        context: { pageLabel: context.pageLabel, lines: context.lines },
        history: (messagesByPage[vars.pageKey] ?? [])
          .slice(-4)
          .map((msg) => ({ role: msg.role, text: msg.text.slice(0, 1200) })),
      }),
    onSuccess: (data, vars) => {
      setError("");
      setFailedQuestion("");
      setQuotaOverride({ ...data.quota, at: Date.now(), token });
      idRef.current += 1;
      const msg: MentorMsg = {
        id: idRef.current,
        role: "mentor",
        text: data.answer,
        nextStep: data.nextStep,
        followUps: data.followUps,
      };
      setMessagesByPage((prev) => ({
        ...prev,
        [vars.pageKey]: [...(prev[vars.pageKey] ?? []), msg],
      }));
      queryClient.invalidateQueries({ queryKey: ["assistant-status"] });
      queryClient.invalidateQueries({ queryKey: ["mentor-status"] });
    },
    onError: (err, vars) => {
      setError(
        err instanceof Error
          ? err.message
          : "Asisten Ide Bisnis lagi nggak bisa menjawab. Coba lagi sebentar ya.",
      );
      setFailedQuestion(vars.question);
      queryClient.invalidateQueries({ queryKey: ["assistant-status"] });
      queryClient.invalidateQueries({ queryKey: ["mentor-status"] });
    },
  });

  const send = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || !canAsk || ask.isPending) return;
    idRef.current += 1;
    const userMsg: MentorMsg = { id: idRef.current, role: "user", text: trimmed };
    setMessagesByPage((prev) => ({
      ...prev,
      [pageKey]: [...(prev[pageKey] ?? []), userMsg],
    }));
    setError("");
    setFailedQuestion("");
    ask.mutate({ question: trimmed, pageKey });
  };

  const lastAssistantId = [...messages]
    .reverse()
    .find((msg) => msg.role === "mentor")?.id;
  const recommendations = relevantChatRecommendations(
    context.quickQuestions.map((label) => ({ label })),
    messages,
  );
  const closePanel = () => {
    setOpen(false);
    window.requestAnimationFrame(() => fabRef.current?.focus());
  };

  useEffect(() => {
    if (!open) return;
    const target = canAsk ? inputRef.current : closeRef.current;
    window.requestAnimationFrame(() => target?.focus());
    // Fokus hanya saat panel dibuka, bukan tiap status berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && open && (messages.length > 0 || ask.isPending)) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, ask.isPending, open, pageKey]);

  return (
    <>
      <button
        ref={fabRef}
        type="button"
        className="mentor-fab"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          open
            ? "Tutup Asisten Ide Bisnis"
            : `Buka Asisten Ide Bisnis${access === "inactive" ? " (segera hadir)" : ""} — tanya soal ${context.pageLabel}`
        }
        onClick={() => (open ? closePanel() : setOpen(true))}
      >
        <img src={mentorAvatar} alt="" draggable={false} />
        <span className="mentor-fab-label">
          Asisten Ide Bisnis
          {access === "inactive" && (
            <small className="mentor-fab-soon">Segera hadir</small>
          )}
        </span>
        {quota && account && (
          <span
            className="mentor-fab-quota"
            aria-label={`Sisa kuota ${quota.remaining} dari ${quota.total}`}
          >
            {quota.remaining}
          </span>
        )}
      </button>
      {open && (
        <section
          className="mentor-panel"
          role="dialog"
          aria-label={`Asisten Ide Bisnis — ${context.pageLabel}`}
          onKeyDown={(e) => {
            if (e.key === "Escape") closePanel();
          }}
        >
          <div className="mentor-head">
            <img
              className="mentor-head-avatar"
              src={mentorAvatar}
              alt="Avatar Asisten Ide Bisnis"
              draggable={false}
            />
            <div className="mentor-head-main">
              <b>Asisten Ide Bisnis</b>
              <MentorQuotaChip quota={quota} account={account} />
              <span>
                {status.isPending
                  ? "Memeriksa status Asisten…"
                  : access === "inactive"
                    ? "Segera hadir · belum diaktifkan"
                    : access === "login"
                      ? "Aktif · masuk untuk bertanya"
                      : "Aktif · siap bantu pilih blueprint"}
              </span>
            </div>
            <button
              ref={closeRef}
              type="button"
              className="mentor-close"
              aria-label="Tutup Asisten Ide Bisnis"
              onClick={closePanel}
            >
              ×
            </button>
          </div>
          {/* Chip konteks halaman; sisa kuota di kepala panel di
              bawah judul. */}
          <div className="mentor-context" aria-label="Konteks Asisten Ide Bisnis">
            <div className="mentor-context-row">
              <span className="mentor-chip mentor-chip-bab">{context.chip}</span>
            </div>
            {context.subChip && (
              <span className="mentor-chip mentor-chip-sub">{context.subChip}</span>
            )}
          </div>
          <div className="mentor-scroll" ref={scrollRef}>
            {status.isPending ? (
              <p className="mentor-note" role="status">
                Memeriksa status Asisten dan kuotamu…
              </p>
            ) : status.error ? (
              <div className="mentor-gate" role="alert">
                <b>Asisten lagi belum bisa dibuka</b>
                <p>Coba lagi sebentar ya — halaman ini tetap bisa kamu pakai.</p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => status.refetch()}
                >
                  Coba lagi
                </button>
              </div>
            ) : access !== "ok" ? (
              <div className="mentor-gate">
                <b>
                  {access === "inactive"
                    ? "Asisten Ide Bisnis — Segera hadir"
                    : access === "login"
                      ? "Masuk dulu ya"
                      : "Kuota Asisten habis"}
                </b>
                <p>{status.data?.message}</p>
                {access === "login" && (
                  <div className="mentor-gate-actions">
                    <button
                      type="button"
                      className="btn btn-lime btn-sm"
                      onClick={() => {
                        setOpen(false);
                        go({ name: "mine" });
                      }}
                    >
                      Masuk · Akun Kasol
                    </button>
                  </div>
                )}
              </div>
            ) : messages.length === 0 ? (
              <div className="mentor-empty">
                <p>{context.greeting}</p>
                <p className="mentor-empty-sub">
                  Tiap pertanyaan memakai 1 kuota
                  {quota ? ` (sisa ${quota.remaining} dari ${quota.total})` : ""},
                  jatah yang sama dengan Mentor Kasol di halaman belajar.
                </p>
              </div>
            ) : null}


            <div
              className="mentor-messages"
              role="log"
              aria-live="polite"
              aria-label="Percakapan dengan Asisten Ide Bisnis"
            >
              {messages.map((msg) =>
                msg.role === "user" ? (
                  <div key={msg.id} className="mentor-msg user">
                    <p>{msg.text}</p>
                  </div>
                ) : (
                  <div key={msg.id} className="mentor-msg mentor">
                    <MentorText text={msg.text} />
                    {msg.nextStep && (
                      <p className="mentor-next">
                        <b>Langkah berikutnya:</b> {cleanPlaceholderText(msg.nextStep)}
                      </p>
                    )}
                    {msg.id === lastAssistantId && (
                      <>
                        <div
                          className="mentor-actions"
                          role="group"
                          aria-label="Aksi dari jawaban Asisten"
                        >
                          <button
                            type="button"
                            className="mentor-action-btn"
                            disabled={!canAsk || ask.isPending}
                            onClick={() =>
                              send(
                                "Jelaskan jawaban terakhirmu lebih sederhana dengan bahasa sehari-hari.",
                              )
                            }
                          >
                            Jelaskan lebih sederhana
                            <small>1 kuota</small>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ),
              )}
              {ask.isPending && (
                <div className="mentor-msg mentor mentor-thinking" role="status">
                  <span>Asisten lagi mikir</span>
                  <span className="mentor-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              )}
            </div>
            {error && (
              <div className="mentor-error" role="alert">
                <p>{error}</p>
                {failedQuestion && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={ask.isPending}
                    onClick={() => {
                      const question = failedQuestion;
                      setError("");
                      setFailedQuestion("");
                      ask.mutate({ question, pageKey });
                    }}
                  >
                    Coba lagi
                  </button>
                )}
              </div>
            )}
          </div>
          {canAsk && (
            <ChatRecommendations
              id="assistant-recommendations"
              items={recommendations}
              note={
                messages.length > 0
                  ? "Berdasarkan obrolan terakhirmu"
                  : `Sesuai halaman ${context.pageLabel}`
              }
              disabled={!canAsk || ask.isPending}
              onPick={(item) => send(item.label)}
            />
          )}
          <form
            className="mentor-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim()) return;
              send(input);
              setInput("");
            }}
          >
            <label className="mentor-sr" htmlFor="assistant-question">
              Tanya Asisten Ide Bisnis soal {context.pageLabel}
            </label>
            <textarea
              ref={inputRef}
              id="assistant-question"
              className="mentor-input"
              rows={2}
              placeholder={
                canAsk
                  ? `Tanya soal ${context.chip}…`
                  : access === "inactive"
                    ? "Asisten Ide Bisnis segera hadir"
                    : access === "kuota_habis"
                      ? "Kuota Asisten habis"
                      : "Masuk Akun Kasol dulu ya"
              }
              value={input}
              disabled={!canAsk || ask.isPending}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (input.trim() && canAsk && !ask.isPending) {
                    send(input);
                    setInput("");
                  }
                }
              }}
              maxLength={FIELDS.mentorAsk.question.maxLength}
            />
            <button
              type="submit"
              className="mentor-send"
              aria-label="Kirim pertanyaan ke Asisten Ide Bisnis"
              disabled={!canAsk || ask.isPending || !input.trim()}
            >
              {ask.isPending ? "…" : "Kirim"}
            </button>
          </form>
          <p className="mentor-privacy">
            Pertanyaan + konteks halaman &amp; katalog dikirim ke layanan AI
            untuk dijawab. Jangan tulis PIN atau data sensitif.
            {input.length > 600 &&
              ` ${input.length}/${FIELDS.mentorAsk.question.maxLength} huruf.`}
          </p>
        </section>
      )}
    </>
  );
}

function WsFieldInput({
  field,
  value,
  disabled,
  invalid,
  onChange,
}: {
  field: WsField;
  value: string;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  const id = `ws-${field.key}`;
  const label = field.unit ? `${cleanPlaceholderText(field.label)} (${cleanPlaceholderText(field.unit)})` : cleanPlaceholderText(field.label);
  const display =
    field.type === "number" && value
      ? parseNum(value).toLocaleString("id-ID")
      : value;
  return (
    <div
      className={`ws-field${field.type === "textarea" ? " wide" : ""}${invalid ? " ws-field-invalid" : ""}`}
    >
      <label htmlFor={id}>
        {label}
        {field.required && (
          <span className="ws-req" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {field.type === "textarea" ? (
        <textarea
          id={id}
          className={`input ws-input${invalid ? " ws-input-invalid" : ""}`}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "ws-step-required-note" : undefined}
          rows={3}
          maxLength={2000}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={cleanPlaceholderText(field.placeholder)}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          className={`input ws-input${invalid ? " ws-input-invalid" : ""}`}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "ws-step-required-note" : undefined}
          type="text"
          inputMode={field.type === "number" ? "numeric" : undefined}
          maxLength={field.type === "number" ? 15 : 200}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={cleanPlaceholderText(field.placeholder)}
          value={display}
          disabled={disabled}
          onChange={(e) =>
            onChange(
              field.type === "number"
                ? e.target.value.replace(/\D/g, "").slice(0, 12)
                : e.target.value,
            )
          }
        />
      )}
    </div>
  );
}

/* Rekomendasi final personal di bab terakhir Snack Box: dihitung deterministik dari
   isian worksheet user sendiri (pesaing Bab 1, paket Bab 2, modal &
   HPP Bab 3, target pembeli, kapasitas) — bukan angka contoh. */

/* Rekomendasi final lima blueprint perdalan (2026-12-12): dihitung
   deterministik dari isian worksheet pengguna — rumus paket Dimsum
   (buildDimsumRecommendation) dan Kopi (buildKopiRecommendation),
   hitungan langsung dari field inti Laundry/Kelontong/Rosok. Dua
   label BEP selalu tampil terpisah: biaya tetap saja vs termasuk
   target penghasilan pemilik. Kolom belum terisi ditampilkan apa
   adanya, tidak diganti angka contoh. */
function GenericFinalRecommendation({
  b,
  entries,
  onJumpChapter,
}: {
  b: Blueprint;
  entries: Record<string, string>;
  onJumpChapter: (chapter: number) => void;
}) {
  const num = (key: string) => parseNum(entries[key]);
  const txt = (key: string) => (entries[key] ?? "").trim();
  const ws = worksheetFor(b);
  const allFields = Object.values(ws).flatMap((groups) =>
    groups.flatMap((group) => group.fields),
  );
  const filledCount = allFields.filter((f) => txt(f.key)).length;
  const filledPct = allFields.length
    ? Math.round((filledCount / allFields.length) * 100)
    : 0;
  const incompleteChapters = Object.entries(ws)
    .filter(([, groups]) =>
      groups.some((group) =>
        group.fields.some((f) => f.required && !txt(f.key)),
      ),
    )
    .map(([chapter]) => Number(chapter) + 1);
  const rows: { label: string; value: string }[] = [];
  const warnings: string[] = [];
  const rp = (n: number | null | undefined) =>
    n !== null && n !== undefined && n > 0 ? rupiah(n) : null;

  if (b.slug === "dimsum-frozen") {
    const r = buildDimsumRecommendation({
      hppBahanBatch: num("hpp_bahan_batch"),
      hppLainBatch: num("hpp_lain_batch"),
      upahHelperBatch: num("upah_helper_batch"),
      hasilPcsBatch: num("hasil_pcs_batch"),
      isiPorsiPcs: num("isi_porsi_pcs") || 5,
      isiPackPcs: num("isi_pack_pcs") || 10,
      hppSausKemasanPorsi: num("hpp_saus_kemasan_porsi"),
      hppKemasanPack: num("hpp_kemasan_pack"),
      hargaPorsiKukus: num("harga_porsi_kukus"),
      hargaPackEcer: num("harga_pack_ecer"),
      hargaPackReseller: num("harga_pack_reseller"),
      biayaTetapBulan: num("biaya_tetap_bulan_dimsum"),
      listrikFreezerBulan: num("listrik_freezer_bulan"),
      targetPenghasilanBulan: num("target_penghasilan_dimsum"),
      hariOperasionalBulan: num("hari_operasional_bulan") || 24,
      kapasitasFreezerPack: num("kapasitas_freezer_pack"),
      stokMaksPack: num("stok_maks_pack"),
      umurSimpanHari: num("umur_simpan_hari"),
      kapasitasBatchPcsPerHari: num("kapasitas_batch_pcs"),
      targetResellerAktif: num("target_reseller_aktif"),
      modalFreezerAlat: num("modal_freezer_alat"),
      modalWajib: num("modal_wajib_dimsum"),
      danaCadangan: num("dana_cadangan_dimsum"),
      pesaingHargaPorsi: num("pesaing_harga_porsi"),
      pesaingHargaPack: num("pesaing_harga_pack"),
      persenPcsGagal: num("persen_pcs_gagal"),
    });
    rows.push(
      { label: "HPP versimu", value: rp(r.hppPorsi) ? `${rp(r.hppPorsi)}/porsi kukus · ${rp(r.hppPack) ?? "-"}/pack frozen` : "Isi HPP batch & hasil pcs di worksheet dulu" },
      { label: "Sisa per penjualan", value: r.sisaPorsi !== null ? `Kukus ${rupiah(r.sisaPorsi)}/porsi (${r.marginPorsiPct ?? "-"}%) · pack reseller ${r.sisaPackReseller !== null ? rupiah(r.sisaPackReseller) : "-"} (${r.marginPackResellerPct ?? "-"}%)` : "Belum terhitung" },
      { label: "BEP biaya tetap saja", value: r.impasBiayaTetapKukusPerBulan !== null ? `±${r.impasBiayaTetapKukusPerBulan} porsi/bulan jalur kukus (belum termasuk penghasilan pemilik)` : "Isi biaya tetap & HPP dulu" },
      { label: "BEP + target penghasilan pemilik", value: r.impasPlusPenghasilanKukusPerBulan !== null ? `±${r.impasPlusPenghasilanKukusPerBulan} porsi/bulan kukus (±${r.impasPlusPenghasilanKukusPerHari ?? "-"}/hari) atau ±${r.impasPlusPenghasilanResellerPerBulan ?? "-"} pack/bulan reseller` : "Isi target penghasilan dulu" },
      { label: "Modal realistis versimu", value: rp(r.totalModal) ?? "Belum diisi" },
    );
    warnings.push(...r.peringatan);
  } else if (b.slug === "kopi-gerobak") {
    const r = buildKopiRecommendation(entries);
    rows.push(
      { label: "HPP & sisa per cup", value: r.hppPerCup !== null ? `HPP ${rupiah(r.hppPerCup)}/cup · sisa ${r.sisaPerCup !== null ? rupiah(r.sisaPerCup) : "-"} (${r.marginKotorPersen ?? "-"}%)` : "Isi HPP cup di worksheet dulu" },
      { label: "BEP biaya tetap saja", value: r.bepBiayaTetapCupPerHari !== null ? `±${r.bepBiayaTetapCupPerHari} cup/hari jualan (belum termasuk penghasilan pemilik)` : "Isi biaya tetap & HPP dulu" },
      { label: "Target jualan sehat + penghasilan pemilik", value: r.targetSehatCupPerHari !== null ? `±${r.targetSehatCupPerHari} cup/hari (termasuk cadangan waste/hari sepi)` : "Isi target penghasilan dulu" },
      { label: "Modal realistis versimu", value: rp(r.modalTotal) ?? "Belum diisi" },
      { label: "Balik modal skenario ramai", value: r.balikModalBulanSkenarioRamai !== null ? `±${r.balikModalBulanSkenarioRamai} bulan sesudah penghasilan pemilik, bila skenario ramai tercapai terus` : "Isi skenario cup/hari dulu" },
    );
    warnings.push(...r.catatan);
  } else if (b.slug === "laundry-kiloan") {
    const hpp = num("hpp_bahan_kg") + num("hpp_kemasan_kg") + num("hpp_lain_kg");
    const harga = num("harga_reguler");
    const sisa = harga > 0 && hpp > 0 ? harga - hpp : 0;
    const tetap = num("biaya_tetap_bulan_laundry");
    const target = num("target_penghasilan_laundry");
    const hari = num("hari_operasional_laundry") || 30;
    const bep = (extra: number) =>
      sisa > 0 && tetap > 0 ? Math.ceil((tetap + extra) / hari / sisa) : null;
    rows.push(
      { label: "HPP & sisa per kg", value: hpp > 0 ? `HPP ${rupiah(hpp)}/kg${sisa > 0 ? ` · sisa ${rupiah(sisa)}/kg (${Math.round((sisa / harga) * 100)}%)` : ""}` : "Isi HPP per kg di worksheet dulu" },
      { label: "BEP biaya tetap saja", value: bep(0) !== null ? `±${bep(0)} kg/hari (belum termasuk penghasilan pemilik)` : "Isi biaya tetap, harga, & HPP dulu" },
      { label: "BEP + target penghasilan pemilik", value: bep(target) !== null && target > 0 ? `±${bep(target)} kg/hari` : "Isi target penghasilan dulu" },
      { label: "Kapasitas mesinmu", value: num("kapasitas_kg_hari") > 0 ? `${num("kapasitas_kg_hari")} kg/hari` : "Belum diisi" },
      { label: "Modal realistis versimu", value: rp(num("modal_mesin_wajib") + num("modal_instalasi_stok")) ?? "Belum diisi" },
    );
    if (bep(target) !== null && num("kapasitas_kg_hari") > 0 && (bep(target) ?? 0) > num("kapasitas_kg_hari")) {
      warnings.push("Target BEP + penghasilan pemilik di atas kapasitas mesinmu — naikkan harga, tambah mesin/shift, atau turunkan target penghasilan awal.");
    }
  } else if (b.slug === "toko-kelontong") {
    rows.push(
      { label: "Margin campuran tokomu", value: num("margin_campuran_toko") > 0 ? `${num("margin_campuran_toko")}% rata-rata tertimbang` : "Isi margin campuran Bab 3 dulu" },
      { label: "BEP biaya tetap saja", value: rp(num("bep_biaya_tetap")) ? `±${rp(num("bep_biaya_tetap"))} omzet/hari (belum termasuk penghasilan pemilik)` : "Isi titik impas Bab 3 dulu" },
      { label: "BEP + target penghasilan pemilik", value: rp(num("bep_penghasilan_pemilik")) ? `±${rp(num("bep_penghasilan_pemilik"))} omzet/hari` : "Isi titik impas + penghasilan Bab 3 dulu" },
      { label: "Target transaksi hari ke-90", value: num("target_transaksi_harian") > 0 ? `${num("target_transaksi_harian")} transaksi/hari` : "Belum diisi di bab terakhir" },
      { label: "Modal realistis versimu", value: rp(num("modal_total")) ?? "Belum diisi" },
    );
  } else if (b.slug === "rosok-lapak") {
    const sisa = num("sisa_rata_rata_per_kg");
    rows.push(
      { label: "Sisa rata-rata per kg", value: sisa > 0 ? `${rupiah(sisa)}/kg rata-rata tertimbang campuran` : "Isi sisa rata-rata per kg di worksheet dulu" },
      { label: "Target kilo masuk harian", value: num("target_kilo_masuk_harian") > 0 ? `${num("target_kilo_masuk_harian")} kg/hari` : "Belum diisi" },
      { label: "BEP dua label versimu", value: txt("bep_dua_label_sendiri") || "Isi BEP dua label di bab terakhir (biaya tetap saja vs + gaji pemilik)" },
      { label: "Skenario balik modal versimu", value: txt("skenario_balik_modal_sendiri") || "Belum diisi di bab terakhir" },
      { label: "Modal tunai berputar", value: rp(num("modal_tunai_berputar")) ?? "Belum diisi" },
    );
  } else if (b.slug === "ayam-geprek-rumahan") {
    const harga = num("geprek_menu_standar_harga");
    const hpp =
      num("geprek_hpp_bahan") + num("geprek_hpp_kemasan") + num("geprek_hpp_lain");
    const sisa = harga > 0 && hpp > 0 ? harga - hpp : 0;
    const hari = num("geprek_hari_jualan") || 26;
    const bep = (tambahan: number) =>
      sisa > 0 && num("geprek_biaya_tetap_bulan") > 0
        ? Math.ceil((num("geprek_biaya_tetap_bulan") + tambahan) / sisa / hari)
        : null;
    const modal =
      num("geprek_modal_alat") +
      num("geprek_modal_stok_awal") +
      num("geprek_dana_cadangan");
    rows.push(
      { label: "HPP & sisa per porsi", value: hpp > 0 ? `HPP ${rupiah(hpp)}/porsi${sisa > 0 ? ` · sisa ${rupiah(sisa)}/porsi (${Math.round((sisa / harga) * 100)}%)` : ""}` : "Isi HPP per porsi di Bab 3 dulu" },
      { label: "BEP biaya tetap saja", value: bep(0) !== null ? `±${bep(0)} porsi/hari (belum termasuk penghasilan pemilik)` : "Isi biaya tetap, harga, & HPP dulu" },
      { label: "BEP + gaji pemilik", value: bep(num("geprek_target_penghasilan")) !== null && num("geprek_target_penghasilan") > 0 ? `±${bep(num("geprek_target_penghasilan"))} porsi/hari untuk target penghasilan ${rupiah(num("geprek_target_penghasilan"))}/bulan` : "Isi target penghasilan pemilik di Bab 3 dulu" },
      { label: "Modal awal versimu", value: modal > 0 ? rupiah(modal) : "Belum diisi di Bab 3" },
      { label: "Target hari ke-90", value: num("geprek_target_90") > 0 ? `${num("geprek_target_90")} porsi/hari` : "Belum diisi di bab terakhir" },
    );
    if (harga > 0 && hpp > 0 && sisa / harga < 0.25) {
      warnings.push("Margin per porsi di bawah 25% itu tipis untuk harga ayam dan cabai yang naik-turun — naikkan harga, ubah ukuran potongan secara terbuka, atau tekan HPP sebelum jualan.");
    }
  } else if (b.slug === "es-teh-jumbo") {
    const harga = num("harga_original");
    const hpp = num("hpp_bahan") + num("hpp_kemasan") + num("hpp_lain");
    const sisa = harga > 0 && hpp > 0 ? harga - hpp : 0;
    /* 26 hari jualan/bulan, sama dengan contoh hitungan materi. */
    const bep = (tambahan: number) =>
      sisa > 0 && num("tetap_bulan") > 0
        ? Math.ceil((num("tetap_bulan") + tambahan) / sisa / 26)
        : null;
    rows.push(
      { label: "HPP & sisa per cup", value: hpp > 0 ? `HPP ${rupiah(hpp)}/cup${sisa > 0 ? ` · sisa ${rupiah(sisa)}/cup (${Math.round((sisa / harga) * 100)}%)` : ""}` : "Isi HPP per cup di Bab 3 dulu" },
      { label: "BEP biaya tetap saja", value: bep(0) !== null ? `±${bep(0)} cup/hari (26 hari jualan, belum termasuk penghasilan pemilik)` : "Isi biaya tetap, harga, & HPP dulu" },
      { label: "BEP + gaji pemilik", value: bep(num("target_pemilik")) !== null && num("target_pemilik") > 0 ? `±${bep(num("target_pemilik"))} cup/hari untuk target penghasilan ${rupiah(num("target_pemilik"))}/bulan` : "Isi target penghasilan pemilik di Bab 3 dulu" },
      { label: "Modal awal versimu", value: rp(num("modal_total")) ?? "Belum diisi di Bab 3" },
      { label: "Target cup/hari versimu", value: num("target_cup_hari") > 0 ? `${num("target_cup_hari")} cup/hari` : "Belum diisi di Bab 3" },
    );
    if (bep(num("target_pemilik")) !== null && num("target_cup_hari") > 0 && (bep(num("target_pemilik")) ?? 0) > num("target_cup_hari")) {
      warnings.push("Target cup/hari versimu masih di bawah BEP + gaji pemilik — titik mangkal, jam jualan, harga, atau HPP perlu diubah sebelum mulai.");
    }
  }

  return (
    <section className="reco" aria-label="Rekomendasi final personal">
      <span className="eyebrow">Rekomendasi final personalmu</span>
      <h4>Rencana implementasi dari datamu sendiri</h4>
      <p className="reco-sub">
        Dihitung dari isian worksheet-mu di bab-bab sebelumnya — bukan angka
        contoh. Makin lengkap datanya, makin tajam rekomendasinya. Simpan dulu
        isian tiap bab supaya tidak hilang.
      </p>
      <div
        className="bar"
        role="progressbar"
        aria-valuenow={filledPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Data worksheet terisi ${filledPct} persen`}
      >
        <i style={{ width: `${filledPct}%` }} />
      </div>
      <div className="mock-row" style={{ color: "var(--muted)" }}>
        <span>Data terisi</span>
        <span>
          {filledCount}/{allFields.length} kolom · {filledPct}%
        </span>
      </div>
      {incompleteChapters.length > 0 && (
        <p className="reco-gaps">
          Kolom inti belum lengkap di:{" "}
          {incompleteChapters.map((bab) => (
            <button
              key={bab}
              type="button"
              className="reco-jump"
              onClick={() => onJumpChapter(bab - 1)}
            >
              Bab {bab}
            </button>
          ))}
        </p>
      )}
      <div className="reco-rows">
        {rows.map((row) => (
          <div className="reco-row" key={row.label}>
            <span>{row.label}</span>
            <b>{row.value}</b>
          </div>
        ))}
      </div>
      {warnings.length > 0 && (
        <ul className="reco-steps">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      <p className="reco-note">
        Rekomendasi ini alat bantu keputusan dari data yang kamu masukkan —
        sesuaikan lagi dengan harga dan tanggapan pembeli nyata di lapangan.
      </p>
    </section>
  );
}

function FinalRecommendation({
  b,
  entries,
  onJumpChapter,
}: {
  b: Blueprint;
  entries: Record<string, string>;
  onJumpChapter: (chapter: number) => void;
}) {
  if (b.slug !== "snack-box-rumahan") {
    return (
      <GenericFinalRecommendation
        b={b}
        entries={entries}
        onJumpChapter={onJumpChapter}
      />
    );
  }
  const r = buildRecommendation(entries);
  const text = (key: string) => (entries[key] ?? "").trim();
  const firstLines = (key: string, n: number) =>
    text(key)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, n);
  const buyers = firstLines("calon_pembeli", 3);
  const contacts = firstLines("kontak_pertama", 3);
  const minOrder = parseNum(entries["min_order"]);
  const dp = parseNum(entries["dp_persen"]);
  const hasCore = r.competitors.length > 0 || r.standarHarga > 0 || r.hpp > 0;

  const paketAndalan = (() => {
    if (!r.standarHarga) return "Isi harga Paket Standar di Bab 2 dulu supaya paket andalan bisa ditentukan.";
    const isi = text("paket_standar_isi");
    const base = `Paket Standar${isi ? ` (${isi})` : ""} di ${rupiah(r.standarHarga)}/box`;
    if (r.marginPct !== null && r.marginPct < 25) {
      return `${base} marginnya hanya ${r.marginPct}% — terlalu tipis untuk diandalkan. Naikkan harga, ubah isi, atau tekan HPP (Bab 3) sebelum mendorong volume.`;
    }
    if (r.priceVsMedianPct !== null && r.priceVsMedianPct > 15) {
      return `${base} berada ${r.priceVsMedianPct}% di atas harga tengah pesaing. Jadikan Paket Hemat pintu masuk, dan jual Standar lewat keunggulanmu${text("celah_pasar") ? `: ${text("celah_pasar")}` : " (isi lebih / antar lebih pagi / min. order lebih kecil)"}.`;
    }
    if (r.priceVsMedianPct !== null && r.priceVsMedianPct < -15 && r.marginPct !== null && r.marginPct >= 30) {
      return `${base} lebih murah dari pasar dengan margin ${r.marginPct}% yang tetap sehat — pakai sebagai keunggulan penetrasi, atau naikkan sedikit untuk ruang promo ongkir.`;
    }
    return `${base} jadi andalan${r.marginPct !== null ? ` dengan margin ${r.marginPct}%` : ""}${r.priceVsMedianPct !== null ? " dan posisi harga yang masuk akal dibanding pesaing" : ""}. Dorong paket ini di katalog dan penawaran pertama.`;
  })();

  const langkah: string[] = [
    r.competitors.length >= 5
      ? `Minggu 1 — Kunci menu & resep gram; patokan pasarmu ${rupiah(r.competitorMin)}–${rupiah(r.competitorMax)}/box dari ${r.competitors.length} pesaing yang kamu catat.`
      : "Minggu 1 — Lengkapi daftar 5 pesaing di Bab 1 dan kunci menu 4–6 item, lalu uji produksi 50 box.",
    buyers.length
      ? `Minggu 2 — Antar tester ke calon terdekatmu: ${buyers.join("; ")}. Tawarkan Paket Standar${r.standarHarga ? ` ${rupiah(r.standarHarga)}/box` : ""}${minOrder ? `, min. ${minOrder} box` : ""}${dp ? `, DP ${dp}%` : ""}.`
      : "Minggu 2 — Petakan 10 calon pembeli radius 5 km (Bab 1), antar tester ke 3–4 yang paling potensial, catat tindak lanjutnya.",
    r.boxesPerDayNeeded !== null
      ? `Minggu 3 — Kejar pesanan pertama menuju target ±${r.boxesPerDayNeeded} box/hari produksi${r.kapasitasHarian ? ` (kapasitas jujurmu ${r.kapasitasHarian} box/hari)` : ""}; rekap kas dan bandingkan HPP rencana vs nyata.`
      : "Minggu 3 — Jalankan pesanan pertama dengan SOP Bab 5–6, foto hasil, minta testimoni, dan rekap kas.",
    contacts.length
      ? `Minggu 4 — Tindak lanjuti kontak pertamamu (${contacts.join("; ")}) dan ingatkan pelanggan acara rutin menjelang jadwalnya; review KPI lalu tetapkan target bulan kedua.`
      : "Minggu 4 — Tindak lanjuti semua penerima tester, ingatkan pelanggan rutin, review KPI mingguan, dan tetapkan target bulan kedua.",
  ];

  return (
    <section className="reco" aria-label="Rekomendasi final personal">
      <span className="eyebrow">Rekomendasi final personalmu</span>
      <h4>Rencana implementasi dari datamu sendiri</h4>
      <p className="reco-sub">
        Dihitung dari isian worksheet-mu di bab-bab sebelumnya — bukan angka contoh. Makin lengkap
        datanya, makin tajam rekomendasinya. Simpan dulu isian tiap bab supaya tidak hilang.
      </p>
      <div
        className="bar"
        role="progressbar"
        aria-valuenow={r.filledPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Data worksheet terisi ${r.filledPct} persen`}
      >
        <i style={{ width: `${r.filledPct}%` }} />
      </div>
      <div className="mock-row" style={{ color: "var(--muted)" }}>
        <span>Data terisi</span>
        <span>
          {r.filledCount}/{r.totalCount} kolom · {r.filledPct}%
        </span>
      </div>
      {r.incompleteChapters.length > 0 && (
        <p className="reco-gaps">
          Kolom inti belum lengkap di:{" "}
          {r.incompleteChapters.map((bab) => (
            <button
              key={bab}
              type="button"
              className="reco-jump"
              onClick={() => onJumpChapter(bab - 1)}
            >
              Bab {bab}
            </button>
          ))}
        </p>
      )}
      {!hasCore ? (
        <p className="lesson-note">
          Rekomendasi belum bisa dihitung: isi dulu daftar pesaing di Bab 1, paket &amp;
          harga di Bab 2, dan HPP di Bab 3. Begitu tiga itu terisi, posisi harga, paket
          andalan, modal, dan target box/hari versimu muncul di sini.
        </p>
      ) : (
        <>
          <div className="reco-rows">
            <div className="reco-row">
              <span>Posisi harga vs pesaing</span>
              <b>
                {r.competitorMedian > 0
                  ? `Pasar ${rupiah(r.competitorMin)}–${rupiah(r.competitorMax)}, tengah ${rupiah(r.competitorMedian)}/box`
                  : "Belum ada harga pesaing (Bab 1)"}
                {r.priceVsMedianPct !== null &&
                  ` · Standarmu ${r.priceVsMedianPct > 0 ? "+" : ""}${r.priceVsMedianPct}% dari tengah pasar`}
              </b>
            </div>
            <div className="reco-row">
              <span>Paket andalan</span>
              <b>{paketAndalan}</b>
            </div>
            <div className="reco-row">
              <span>Modal realistis versimu</span>
              <b>
                {r.totalModal > 0
                  ? `${rupiah(r.totalModal)} (alat + kemasan awal + bahan uji + cadangan)`
                  : "Belum diisi di Bab 3"}
                {parseNum(entries["batas_modal_uji"]) > 0 &&
                  ` · batas modal uji ${rupiah(parseNum(entries["batas_modal_uji"]))}`}
              </b>
            </div>
            <div className="reco-row">
              <span>HPP &amp; margin Standar</span>
              <b>
                {r.hpp > 0
                  ? `HPP ${rupiah(r.hpp)}/box${r.marginPct !== null ? ` · sisa ${rupiah(r.marginPerBox)}/box (${r.marginPct}%)` : ""}`
                  : "Belum diisi di Bab 3"}
              </b>
            </div>
            <div className="reco-row">
              <span>Target box/hari</span>
              <b>
                {r.boxesPerDayNeeded !== null
                  ? `±${r.boxesPerDayNeeded} box/hari produksi untuk biaya tetap + target penghasilanmu`
                  : "Isi biaya tetap, target penghasilan, dan HPP di Bab 3"}
                {r.kapasitasHarian > 0 &&
                  (r.boxesPerDayNeeded !== null && r.boxesPerDayNeeded > r.kapasitasHarian
                    ? ` · di atas kapasitas jujurmu ${r.kapasitasHarian} box/hari — perlu helper, hari produksi lebih banyak, atau harga lebih tinggi`
                    : ` · kapasitas jujurmu ${r.kapasitasHarian} box/hari`)}
              </b>
            </div>
            <div className="reco-row">
              <span>Target pembeli terdekat</span>
              <b>
                {buyers.length
                  ? buyers.join(" · ")
                  : "Belum dipetakan di Bab 1"}
              </b>
            </div>
            <div className="reco-row">
              <span>Aturan ordermu</span>
              <b>
                {[
                  minOrder ? `Min. ${minOrder} box` : null,
                  dp ? `DP ${dp}%` : null,
                  text("aturan_ongkir") || null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Belum ditetapkan di Bab 2"}
              </b>
            </div>
            {text("celah_pasar") && (
              <div className="reco-row">
                <span>Celah pasar yang kamu ambil</span>
                <b>{text("celah_pasar")}</b>
              </div>
            )}
          </div>
          <h5 className="reco-steps-title">Langkah 30 hari versimu</h5>
          <ol className="reco-steps">
            {langkah.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="reco-note">
            Rekomendasi ini alat bantu keputusan dari data yang kamu masukkan — sesuaikan
            lagi dengan harga bahan dan tanggapan pembeli nyata di lapangan.
          </p>
        </>
      )}
    </section>
  );
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const effectiveMax = Math.max(max, value);
  const pct =
    effectiveMax > min
      ? Math.min(100, Math.max(0, ((value - min) / (effectiveMax - min)) * 100))
      : 0;
  const clampSnap = (next: number) => {
    const snapped = Math.round((next - min) / step) * step + min;
    return Math.min(effectiveMax, Math.max(min, snapped));
  };
  const setFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onChange(clampSnap(min + ratio * (effectiveMax - min)));
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    setFromClientX(event.clientX);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) setFromClientX(event.clientX);
  };
  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = value + step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = value - step;
    else if (event.key === "PageUp") next = value + step * 10;
    else if (event.key === "PageDown") next = value - step * 10;
    else if (event.key === "Home") next = min;
    else if (event.key === "End") next = effectiveMax;
    if (next !== null) {
      event.preventDefault();
      onChange(clampSnap(next));
    }
  };
  return (
    <div className="field">
      <div className="field-label-row">
        <span id={`${id}-label`}>{label}</span>
        <span className="slider-value" aria-hidden="true">
          {rupiah(value)}
        </span>
      </div>
      <div
        ref={trackRef}
        id={id}
        className="custom-slider"
        role="slider"
        tabIndex={0}
        aria-labelledby={`${id}-label`}
        aria-valuemin={min}
        aria-valuemax={effectiveMax}
        aria-valuenow={value}
        aria-valuetext={`${label}: ${rupiah(value)}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onKeyDown={onKeyDown}
      >
        <span className="custom-slider-track" aria-hidden="true">
          <span className="custom-slider-fill" style={{ width: `${pct}%` }} />
        </span>
        <span
          className="custom-slider-thumb"
          style={{ left: `${pct}%` }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

/* Kalkulator HPP sebagai modal satu kolom di atas halaman mana pun
   (bukan halaman terpisah; keputusan pemilik 2026-12-12): modal
   utama hanya menampilkan kartu ringkasan BEP, sedangkan kartu
   custom BEP (preset + slider + angka) menjadi sub-modal yang
   dibuka tombol tepat di bawah ringkasan. Komponen selalu terpasang
   di App; saat tertutup hanya tampilannya yang hilang, state preset
   + angka custom user tetap tersimpan untuk pembukaan berikutnya.
   Dibuka dari detail blueprint (presetSlug) presetnya mengikuti
   blueprint itu; dibuka dari nav/CTA tanpa preset, angka terakhir
   user dipertahankan. */
function CalculatorModal({
  open,
  presetSlug,
  onClose,
  go,
}: {
  open: boolean;
  presetSlug?: string;
  onClose: () => void;
  go: (v: View) => void;
}) {
  const [slug, setSlug] = useState<string>((BLUEPRINTS[0] as Blueprint).slug);
  const [vals, setVals] = useState({ ...calcFor(BLUEPRINTS[0] as Blueprint) });
  /* Target penghasilan pemilik diisi sendiri (default 0 = belum
     diisi, tidak dikarang dari preset): memisahkan BEP biaya tetap
     saja dari BEP termasuk gaji pemilik seperti label detail,
     dan laba/balik modal sesudah target itu. */
  const [targetPenghasilan, setTargetPenghasilan] = useState(0);
  const [customOpen, setCustomOpen] = useState(false);
  const customButtonRef = useRef<HTMLButtonElement>(null);
  const b = bySlug(slug);
  const applyPreset = (s: string) => {
    setSlug(s);
    setVals({ ...calcFor(bySlug(s)) });
  };
  useEffect(() => {
    if (open && presetSlug && presetSlug !== slug) applyPreset(presetSlug);
    // Hanya saat modal dibuka / preset pemanggil berubah; ganti preset
    // manual di dalam modal tidak boleh ditimpa efek ini.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, presetSlug]);
  const closeCustom = () => {
    setCustomOpen(false);
    customButtonRef.current?.focus();
  };
  useEffect(() => {
    if (!open) {
      setCustomOpen(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      /* Dropdown preset yang sedang terbuka menelan Escape-nya
         sendiri; sub-modal dan modal utama tidak ikut tertutup. */
      if (
        document.querySelector(
          '.calc-custom-modal .custom-select-button[aria-expanded="true"]',
        )
      ) {
        return;
      }
      if (customOpen) closeCustom();
      else onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
    // closeCustom hanya memakai setter + ref yang stabil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose, customOpen]);
  const set = (k: keyof typeof vals) => (n: number) => setVals((v) => ({ ...v, [k]: n }));
  const tetapHari = Math.round(vals.tetapBulan / 30);
  const hpp = vals.bahan + vals.kemasan + vals.lain;
  const untung = vals.harga - hpp;
  const marginPct = vals.harga > 0 ? Math.round((untung / vals.harga) * 100) : 0;
  const bepHari = untung > 0 ? Math.ceil(tetapHari / untung) : 0;
  const bepGajiHari =
    untung > 0 && targetPenghasilan > 0
      ? Math.ceil((vals.tetapBulan + targetPenghasilan) / 30 / untung)
      : 0;
  const labaBulan = untung * vals.targetHari * 30 - vals.tetapBulan;
  const labaSesudahGaji = labaBulan - targetPenghasilan;
  const balikDasar = targetPenghasilan > 0 ? labaSesudahGaji : labaBulan;
  const balik = balikDasar > 0 ? vals.modal / balikDasar : 0;
  if (!open) return null;
  return (
    <>
    <div className="calc-modal-backdrop pb-safe" onClick={onClose}>
      <div
        className="calc-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Kalkulator Untung — hitung HPP, margin, dan titik impas"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ws-modal-head">
          <span className="eyebrow">
            <span className="free-text">Gratis</span> · Tanpa login
          </span>
          <button
            type="button"
            className="ws-modal-close tooltip-below"
            aria-label="Tutup kalkulator"
            data-tooltip="Tutup"
            autoFocus
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <h3 className="sec" style={{ fontSize: "clamp(22px,2.8vw,29px)" }}>
          Kalkulator Untung
        </h3>
        <p className="lead">
          Ini ringkasan BEP dari angka yang sedang dipakai. Ganti angkanya
          lewat tombol Atur Custom BEP di bawah ringkasan.
        </p>
        <div className="calc">
          <div className="result">
            <div className="result-head">
              <span>Ringkasan BEP</span>
              <b>{b.title}</b>
            </div>
            <div className="row">
              <span>HPP per {vals.satuan}</span>
              <b>{rupiah(hpp)}</b>
            </div>
            <div className="row">
              <span>Untung per {vals.satuan}</span>
              <b>
                {untung < 0 ? "−" : ""}
                {rupiah(Math.abs(untung))}
              </b>
            </div>
            <div className="row big">
              <span>Margin kotor</span>
              <b>{marginPct}%</b>
            </div>
            <div className="row">
              <span>BEP biaya tetap saja</span>
              <b>{untung > 0 ? `${bepHari.toLocaleString("id-ID")} ${vals.satuan}/hari` : "Tidak impas"}</b>
            </div>
            <div className="row">
              <span>BEP + gaji pemilik</span>
              <b>
                {untung <= 0
                  ? "Tidak impas"
                  : targetPenghasilan > 0
                    ? `${bepGajiHari.toLocaleString("id-ID")} ${vals.satuan}/hari`
                    : "Isi target dulu"}
              </b>
            </div>
            <div className="row">
              <span>Estimasi laba / bulan (sebelum gaji pemilik)</span>
              <b>
                {labaBulan < 0 ? "−" : ""}
                {rupiah(Math.abs(labaBulan))}
              </b>
            </div>
            {targetPenghasilan > 0 && (
              <div className="row">
                <span>Laba sesudah target penghasilan pemilik</span>
                <b>
                  {labaSesudahGaji < 0 ? "−" : ""}
                  {rupiah(Math.abs(labaSesudahGaji))}
                </b>
              </div>
            )}
            <div className="row">
              <span>
                Perkiraan balik modal (target tercapai tiap hari
                {targetPenghasilan > 0 ? ", sesudah gaji pemilik" : ", sebelum gaji pemilik"})
              </span>
              <b>{balik > 0 ? `±${balik.toFixed(1).replace(".", ",")} bulan` : "Belum balik"}</b>
            </div>
          </div>
          <button
            ref={customButtonRef}
            type="button"
            className="btn calc-custom-btn"
            aria-haspopup="dialog"
            aria-expanded={customOpen}
            onClick={() => setCustomOpen(true)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
              <circle cx="15" cy="7" r="2" />
              <circle cx="9" cy="12" r="2" />
              <circle cx="17" cy="17" r="2" />
            </svg>
            Atur Custom BEP
          </button>
          {untung <= 0 && (
            <p className="alert" role="alert" style={{ marginTop: 14 }}>
              Harga jual belum menutup HPP — naikkan harga jual atau tekan biaya bahan/kemasan.
            </p>
          )}
          <div className="upsell soft">
            <div className="grow">
              <b>Angkanya masuk?</b>
              <span>
                Blueprint {b.title} membedah hitungan ini sampai ke supplier dan SOP-nya.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-deep btn-sm"
              onClick={() => {
                onClose();
                go({ name: "detail", slug: b.slug });
              }}
            >
              Lihat blueprint →
            </button>
          </div>
        </div>
      </div>
    </div>
    {customOpen && (
      <div
        className="calc-custom-backdrop pb-safe"
        onClick={(e) => {
          e.stopPropagation();
          closeCustom();
        }}
      >
        <div
          className="calc-custom-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Custom BEP — atur angka kalkulator"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="ws-modal-head">
            <span className="eyebrow">Custom BEP</span>
            <button
              type="button"
              className="ws-modal-close tooltip-below"
              aria-label="Tutup custom BEP"
              data-tooltip="Tutup"
              autoFocus
              onClick={closeCustom}
            >
              ×
            </button>
          </div>
          <h4 className="calc-custom-title">Atur angka BEP-mu</h4>
          <p className="calc-custom-lead">
            Geser angkanya sesuai harga bahan di daerahmu. Ringkasan BEP
            langsung berubah mengikuti angka yang kamu atur di sini.
          </p>
          <div className="calc-custom-form">
            <span id="preset-label" className="field-label">
              Contoh dari blueprint
            </span>
            <CustomSelect
              id="preset"
              labelId="preset-label"
              value={slug}
              options={(BLUEPRINTS.some((x) => x.slug === slug)
                ? BLUEPRINTS
                : [b, ...BLUEPRINTS]
              ).map((x) => ({ value: x.slug, label: x.title }))}
              onChange={applyPreset}
            />
            <Slider id="i-bahan" label={`Biaya bahan per ${vals.satuan}`} value={vals.bahan} min={0} max={30000} step={250} onChange={set("bahan")} />
            <Slider id="i-kemasan" label={`Kemasan per ${vals.satuan}`} value={vals.kemasan} min={0} max={5000} step={100} onChange={set("kemasan")} />
            <Slider id="i-ops" label={`Operasional per ${vals.satuan}`} value={vals.lain} min={0} max={6000} step={100} onChange={set("lain")} />
            <Slider id="i-jual" label={`Harga jual per ${vals.satuan}`} value={vals.harga} min={0} max={60000} step={500} onChange={set("harga")} />
            <Slider
              id="i-tetap"
              label="Biaya tetap per hari (sewa, listrik, dll)"
              value={tetapHari}
              min={0}
              max={500000}
              step={5000}
              onChange={(n) => setVals((v) => ({ ...v, tetapBulan: n * 30 }))}
            />
            <div className="custom-number-grid">
              <CustomNumberField
                id="i-target"
                label={`Target jual / hari (${vals.satuan})`}
                value={vals.targetHari}
                step={1}
                onChange={set("targetHari")}
              />
              <CustomNumberField
                id="i-modal"
                label="Modal awal (Rp)"
                value={vals.modal}
                step={100000}
                onChange={set("modal")}
              />
              <CustomNumberField
                id="i-target-penghasilan"
                label="Target penghasilan pemilik / bulan (Rp, opsional)"
                value={targetPenghasilan}
                step={100000}
                onChange={setTargetPenghasilan}
              />
            </div>
            <p className="calc-preset-note">
              Angka preset adalah contoh awal dari blueprint terpilih, bukan janji
              hasil. Biaya operasional per {vals.satuan} termasuk upah helper/karyawan
              per {vals.satuan} bila ada; penghasilanmu sendiri diisi terpisah di
              target penghasilan pemilik.
            </p>
          </div>
          <div className="calc-custom-foot">
            <div className="calc-custom-live" aria-live="polite">
              <span>Margin kotor <b>{marginPct}%</b></span>
              <span>
                BEP{" "}
                <b>
                  {untung > 0
                    ? `${bepHari.toLocaleString("id-ID")} ${vals.satuan}/hari`
                    : "Tidak impas"}
                </b>
              </span>
            </div>
            <button type="button" className="btn btn-lime" onClick={closeCustom}>
              Lihat Ringkasan BEP
            </button>
          </div>
        </div>
      </div>
    )}
  </>
  );
}

/* Upload bukti bayar custom (keputusan pemilik 2026-12-11: file upload
   bawaan browser tidak dipakai apa adanya) — area dropzone + tombol
   pilih file sendiri, preview gambar, ganti/hapus; input file asli
   disembunyikan dan hanya dipicu komponen ini. Gambar JPG/PNG/WebP
   maks 5 MB, sama dengan batas server. */
const PROOF_MAX_BYTES = 5 * 1024 * 1024;
const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];

function proofSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

function ProofUpload({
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

async function proofPayload(file: File) {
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
   (tabel template_edits lewat aksi saveTemplateEdit/
   resetTemplateEdit, mengikuti jalur akun/progress yang sama) —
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
/* Isi salinan edit pengguna: struktur dokumen master tanpa
   id/category (kategori tetap dari master). Penomoran bagian/poin
   tidak disimpan — selalu diturunkan dari urutan array, jadi
   tambah/hapus/geser tidak pernah mengacaukan nomor. */
type TemplateEditContent = State["templateEdits"][number]["content"];

interface TemplateEdit {
  content: TemplateEditContent;
  updatedAt: string;
  /* "account" = tersimpan mengikuti Akun Kasol (server);
     "device" = salinan dokumen contoh di localStorage perangkat
     ini. Label penyimpanan di UI mengikuti sumber ini persis. */
  source: "account" | "device";
}

function isTemplateEditContent(value: unknown): value is TemplateEditContent {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (
    typeof v.title !== "string" ||
    typeof v.purpose !== "string" ||
    typeof v.useWhen !== "string" ||
    !Array.isArray(v.sections)
  ) {
    return false;
  }
  return v.sections.every((section) => {
    if (!section || typeof section !== "object") return false;
    const s = section as Record<string, unknown>;
    return (
      typeof s.heading === "string" &&
      Array.isArray(s.items) &&
      s.items.every((item) => typeof item === "string")
    );
  });
}

type LocalTemplateEdits = Record<
  string,
  { content: TemplateEditContent; updatedAt: string }
>;

function templateEditsStorageKey(slug: string): string {
  return `idebisnis-template-edits-${slug}`;
}

function readLocalTemplateEdits(slug: string): LocalTemplateEdits {
  try {
    const raw = window.localStorage.getItem(templateEditsStorageKey(slug));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out: LocalTemplateEdits = {};
    for (const [docId, edit] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      if (!edit || typeof edit !== "object") continue;
      const e = edit as Record<string, unknown>;
      if (isTemplateEditContent(e.content) && typeof e.updatedAt === "string") {
        out[docId] = { content: e.content, updatedAt: e.updatedAt };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeLocalTemplateEdits(slug: string, edits: LocalTemplateEdits): void {
  try {
    if (Object.keys(edits).length === 0) {
      window.localStorage.removeItem(templateEditsStorageKey(slug));
    } else {
      window.localStorage.setItem(
        templateEditsStorageKey(slug),
        JSON.stringify(edits),
      );
    }
  } catch {
    /* salinan edit di perangkat bersifat best-effort */
  }
}

/* Gabungan salinan perangkat + akun untuk satu blueprint; salinan
   akun menang bila dua-duanya ada. Salinan perangkat adalah sisa
   masa dokumen contoh boleh dicoba edit — tetap ditampilkan,
   tidak dihapus diam-diam, edit lanjutannya ikut gerbang paket. */
function mergedTemplateEdits(
  slug: string,
  serverEdits: State["templateEdits"],
  localEdits: LocalTemplateEdits = readLocalTemplateEdits(slug),
): Record<string, TemplateEdit> {
  const out: Record<string, TemplateEdit> = {};
  for (const [docId, edit] of Object.entries(localEdits)) {
    out[docId] = { ...edit, source: "device" };
  }
  for (const edit of serverEdits) {
    if (edit.blueprintSlug !== slug) continue;
    out[edit.documentId] = {
      content: edit.content,
      updatedAt: edit.updatedAt,
      source: edit.source ?? "account",
    };
  }
  return out;
}

/* Dokumen yang benar-benar ditampilkan/disalin/diunduh: salinan
   pengguna bila ada, selain itu dokumen master apa adanya. */
function effectiveTemplateDoc(
  master: TemplateDocument,
  edit: TemplateEdit | undefined,
): TemplateDocument {
  if (!edit) return master;
  return {
    ...master,
    title: edit.content.title,
    purpose: edit.content.purpose,
    useWhen: edit.content.useWhen,
    sections: edit.content.sections,
  };
}

function formatTemplateEditDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* Standar dokumen Template SOP (keputusan pemilik 2026-12-11,
   berlaku semua dokumen semua blueprint): kop nomor dokumen +
   kategori, judul, Tujuan dokumen, Kapan dipakai, lalu bagian
   bernomor 1, 2, ... dengan poin bertingkat 1.1, 1.2, ... — sama
   di pembaca web, salin teks, dan unduhan PDF. */
function templatePlainText(
  b: Blueprint,
  doc: TemplateDocument,
  profile: TemplateProfile,
  index: number,
  total: number,
): string {
  const lines = [
    `Dokumen ${index + 1} dari ${total} · ${doc.category}`,
    fillTemplateText(doc.title, profile),
    `${b.title} · Ide Bisnis Kasirsolo`,
    "",
    "Tujuan dokumen",
    fillTemplateText(doc.purpose, profile),
    "",
    "Kapan dipakai",
    fillTemplateText(doc.useWhen, profile),
  ];
  doc.sections.forEach((section, si) => {
    lines.push("", `${si + 1}. ${fillTemplateText(section.heading, profile)}`);
    section.items.forEach((item, ii) => {
      lines.push(`${si + 1}.${ii + 1} ${fillTemplateText(item, profile)}`);
    });
  });
  return lines.join("\n");
}

interface TemplateConfirm {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  action: () => void;
}

function TemplateLibrary({
  b,
  go,
  goBack,
  account,
  token,
  templateActive,
  pendingTemplate,
  initialDocId,
  templateEdits,
}: {
  b: Blueprint;
  go: (v: View) => void;
  goBack: (fallback: View) => void;
  account: Account | null;
  token: string;
  templateActive: boolean;
  pendingTemplate: boolean;
  initialDocId?: string;
  templateEdits: State["templateEdits"];
}) {
  const queryClient = useQueryClient();
  const { entry } = useCatalogEntry(b.slug);
  const templatePkgName = packageNameFor(entry, templatePackageFor(entry));
  const templateSellable = !isPackageHidden(entry, templatePackageFor(entry));
  const templateSet = templatesFor(b.slug);
  /* Rujukan dokumen dari bab materi/detail membuka dokumen itu
     langsung (#template/<slug>/<docId>), bukan selalu dokumen
     pertama; id tak dikenal jatuh ke dokumen contoh pertama. */
  /* Dokumen terpilih bertahan di cache halaman per blueprint:
     kembali ke perpustakaan mendarat di dokumen yang sama.
     Dokumen eksplisit baru dari rujukan bab/detail tetap menang. */
  const [selectedId, setSelectedIdState] = useState(() => {
    const cached = pageStateCache.templateDoc[b.slug];
    const valid = (id: string | undefined) =>
      id !== undefined && templateSet.documents.some((doc) => doc.id === id);
    const start =
      cached && valid(cached.docId) &&
      (initialDocId === undefined || cached.fromDoc === initialDocId)
        ? cached.docId
        : valid(initialDocId)
          ? (initialDocId as string)
          : (templateSet.documents[0]?.id ?? "");
    pageStateCache.templateDoc[b.slug] = { docId: start, fromDoc: initialDocId };
    return start;
  });
  const setSelectedId = (next: string) => {
    const cached = pageStateCache.templateDoc[b.slug];
    pageStateCache.templateDoc[b.slug] = {
      docId: next,
      fromDoc: cached?.fromDoc,
    };
    setSelectedIdState(next);
  };
  const [copyStatus, setCopyStatus] = useState("");
  const profileKey = `idebisnis-template-profile-${b.slug}`;
  const [profile, setProfile] = useState<TemplateProfile>(() => {
    const empty: TemplateProfile = {
      businessName: "",
      whatsapp: "",
      address: "",
      hours: "",
    };
    try {
      const raw = window.localStorage.getItem(profileKey);
      if (!raw) return empty;
      const parsed = JSON.parse(raw) as Partial<TemplateProfile>;
      return {
        businessName: typeof parsed.businessName === "string" ? parsed.businessName : "",
        whatsapp: typeof parsed.whatsapp === "string" ? parsed.whatsapp : "",
        address: typeof parsed.address === "string" ? parsed.address : "",
        hours: typeof parsed.hours === "string" ? parsed.hours : "",
      };
    } catch {
      return empty;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(profileKey, JSON.stringify(profile));
    } catch {
      /* personalisasi template bersifat best-effort di perangkat ini */
    }
  }, [profile, profileKey]);

  /* Salinan edit pengguna: akun (server, pemilik paket +Template)
     + salinan lama perangkat yang tetap ditampilkan. State lokal
     perangkat supaya mengembalikan salinan lama ke asli langsung
     tampil tanpa reload. */
  const [localEdits, setLocalEdits] = useState<LocalTemplateEdits>(() =>
    readLocalTemplateEdits(b.slug),
  );
  const edits = useMemo(
    () => mergedTemplateEdits(b.slug, templateEdits, localEdits),
    [b.slug, templateEdits, localEdits],
  );
  const removeLocalEdit = (docId: string) => {
    setLocalEdits((cur) => {
      if (!cur[docId]) return cur;
      const next = { ...cur };
      delete next[docId];
      writeLocalTemplateEdits(b.slug, next);
      return next;
    });
  };

  const selectedIndex = Math.max(
    0,
    templateSet.documents.findIndex((doc) => doc.id === selectedId),
  );
  const master = templateSet.documents[selectedIndex] ??
    templateSet.documents[0] ?? {
      id: "",
      category: "Template SOP",
      title: "Dokumen belum tersedia",
      purpose: "Dokumen blueprint ini belum tersedia.",
      useWhen: "Coba lagi sebentar ya, atau kembali ke katalog.",
      sections: [],
    };
  const selectedEdit = edits[master.id];
  const selected = effectiveTemplateDoc(master, selectedEdit);
  /* sections [] = metadata terkunci bentuk publik terpangkas:
     tampil terkunci walau paket +Template aktif tetapi isi
     lengkap server belum termuat. Contoh pertama terbuka
     karena sections-nya terisi di salinan publik. Salinan edit
     pengguna sendiri tetap bisa dibaca. */
  const selectedUnlocked =
    selected.sections.length > 0 &&
    (templateActive || selectedIndex === 0 || Boolean(selectedEdit));

  /* Editor terstruktur: draft salinan dokumen terpilih. Nomor
     bagian/poin tidak ikut di draft — diturunkan dari urutan. */
  const [draft, setDraft] = useState<TemplateEditContent | null>(null);
  const [draftDocId, setDraftDocId] = useState("");
  const [draftBase, setDraftBase] = useState("");
  const [editError, setEditError] = useState("");
  const [invalidFields, setInvalidFields] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [confirm, setConfirm] = useState<TemplateConfirm | null>(null);
  const [focusKey, setFocusKey] = useState("");
  const readerRef = useRef<HTMLElement | null>(null);
  const editing = draft !== null;
  const draftDirty = editing && JSON.stringify(draft) !== draftBase;

  useEffect(() => {
    if (!focusKey) return;
    const el = document.querySelector<HTMLElement>(
      `[data-edit-focus="${focusKey}"]`,
    );
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        const end = el.value.length;
        try {
          el.setSelectionRange(end, end);
        } catch {
          /* sebagian input tidak mendukung selection range */
        }
      }
    }
    setFocusKey("");
  }, [focusKey, draft]);

  useEffect(() => {
    if (!confirm) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setConfirm(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirm]);

  const openEditor = () => {
    /* Editor hanya untuk pemilik paket +Template terverifikasi;
       tombolnya memang terkunci untuk pengguna lain, ini penjaga
       kedua supaya draft tidak pernah terbuka tanpa hak. */
    if (!templateActive) return;
    const initial: TemplateEditContent = {
      title: selected.title,
      purpose: selected.purpose,
      useWhen: selected.useWhen,
      sections: selected.sections.map((section) => ({
        heading: section.heading,
        items: [...section.items],
      })),
    };
    setDraft(initial);
    setDraftDocId(master.id);
    setDraftBase(JSON.stringify(initial));
    setEditError("");
    setInvalidFields(new Set());
    setCopyStatus("");
    window.requestAnimationFrame(() => {
      readerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const closeEditor = () => {
    setDraft(null);
    setDraftDocId("");
    setEditError("");
    setInvalidFields(new Set());
  };

  /* Dokumen terpilih berganti dari luar editor (hash/back browser)
     saat draft terbuka: draft milik dokumen lama ditutup supaya
     tidak pernah tersimpan menimpa dokumen lain. */
  useEffect(() => {
    if (draft && draftDocId !== master.id) closeEditor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, draftDocId, master.id]);

  /* Hak paket hilang di tengah edit (mis. status pesanan berubah):
     editor ditutup, server pun akan menolak simpannya. */
  useEffect(() => {
    if (draft && !templateActive) closeEditor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, templateActive]);

  /* Pindah dokumen / kembali ke detail saat draft berubah belum
     disimpan: tanya dulu lewat dialog custom, jangan hilang diam-diam. */
  const leaveEditor = (action: () => void) => {
    if (!draftDirty) {
      closeEditor();
      action();
      return;
    }
    setConfirm({
      title: "Buang perubahan?",
      body: "Perubahan yang belum disimpan akan hilang. Dokumen tetap seperti sebelum kamu edit.",
      confirmLabel: "Ya, buang perubahan",
      danger: true,
      action: () => {
        closeEditor();
        action();
      },
    });
  };

  const updateDraft = (
    fn: (cur: TemplateEditContent) => TemplateEditContent,
  ) => {
    setDraft((cur) => (cur ? fn(cur) : cur));
  };
  const patchSection = (
    si: number,
    fn: (section: TemplateEditContent["sections"][number]) =>
      TemplateEditContent["sections"][number],
  ) =>
    updateDraft((cur) => ({
      ...cur,
      sections: cur.sections.map((section, i) =>
        i === si ? fn(section) : section,
      ),
    }));
  const moveInList = <T,>(list: T[], index: number, dir: -1 | 1): T[] => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    const [moved] = next.splice(index, 1);
    if (moved === undefined) return list;
    next.splice(target, 0, moved);
    return next;
  };

  const saveEdit = useMutation({
    mutationFn: async (vars: {
      documentId: string;
      content: TemplateEditContent;
    }) =>
      api.saveTemplateEdit({
        sessionToken: token,
        blueprintSlug: b.slug,
        documentId: vars.documentId,
        content: vars.content,
      }),
    onSuccess: async (_data, vars) => {
      /* Salinan akun jadi satu-satunya sumber; salinan perangkat
         dokumen ini dibuang supaya tidak dobel. */
      removeLocalEdit(vars.documentId);
      await queryClient.invalidateQueries({ queryKey: ["state"] });
      closeEditor();
      setCopyStatus("Versi kamu tersimpan di akunmu ✓");
    },
    onError: (error) => {
      setEditError(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan. Coba lagi ya.",
      );
    },
  });

  const resetEdit = useMutation({
    mutationFn: async (documentId: string) =>
      api.resetTemplateEdit({
        sessionToken: token,
        blueprintSlug: b.slug,
        documentId,
      }),
    onSuccess: async (_data, documentId) => {
      removeLocalEdit(documentId);
      await queryClient.invalidateQueries({ queryKey: ["state"] });
      closeEditor();
      setCopyStatus("Dokumen kembali ke versi asli ✓");
    },
    onError: (error) => {
      setEditError(
        error instanceof Error
          ? error.message
          : "Gagal mengembalikan ke dokumen asli. Coba lagi ya.",
      );
    },
  });

  const handleSave = () => {
    if (!draft) return;
    const cleaned: TemplateEditContent = {
      title: draft.title.trim(),
      purpose: draft.purpose.trim(),
      useWhen: draft.useWhen.trim(),
      sections: draft.sections.map((section) => ({
        heading: section.heading.trim(),
        items: section.items.map((item) => item.trim()),
      })),
    };
    const invalid = new Set<string>();
    let message = "";
    const flag = (key: string, msg: string) => {
      invalid.add(key);
      if (!message) message = msg;
    };
    if (!cleaned.title) flag("title", "Judul dokumen masih kosong — isi dulu ya.");
    if (!cleaned.purpose)
      flag("purpose", "Blok Tujuan dokumen masih kosong — isi dulu ya.");
    if (!cleaned.useWhen)
      flag("useWhen", "Blok Kapan dipakai masih kosong — isi dulu ya.");
    if (cleaned.sections.length === 0) {
      message =
        message ||
        "Dokumennya belum punya bagian — tambah bagian dulu pakai tombol + Tambah bagian.";
    }
    cleaned.sections.forEach((section, si) => {
      if (!section.heading)
        flag(
          `heading-${si}`,
          `Judul bagian ${si + 1} masih kosong — isi, atau hapus bagiannya.`,
        );
      if (section.items.length === 0) {
        message =
          message ||
          `Bagian ${si + 1} belum punya poin — tambah poin, atau hapus bagiannya.`;
      }
      section.items.forEach((item, ii) => {
        if (!item)
          flag(
            `item-${si}-${ii}`,
            `Poin ${si + 1}.${ii + 1} masih kosong — isi, atau hapus poinnya pakai tombol Hapus.`,
          );
      });
    });
    setInvalidFields(invalid);
    if (message) {
      setEditError(message);
      const first = [...invalid][0];
      if (first) setFocusKey(first);
      return;
    }
    setEditError("");
    /* Simpan hanya jalur akun pemilik paket +Template terverifikasi
       (server menegakkan hak yang sama); tidak ada lagi simpan
       lokal untuk dokumen contoh tanpa paket. */
    if (!templateActive || !account || !token) {
      setEditError(
        `Edit dokumen termasuk paket ${templatePkgName} — versi sendiri hanya bisa disimpan sesudah paket itu terverifikasi di akunmu.`,
      );
      return;
    }
    saveEdit.mutate({ documentId: master.id, content: cleaned });
  };

  const handleCancel = () => {
    if (!draftDirty) {
      closeEditor();
      return;
    }
    setConfirm({
      title: "Buang perubahan?",
      body: "Perubahan yang belum disimpan akan hilang. Dokumen tetap seperti sebelum kamu edit.",
      confirmLabel: "Ya, buang perubahan",
      danger: true,
      action: closeEditor,
    });
  };

  const askReset = () => {
    setConfirm({
      title: "Kembalikan ke dokumen asli?",
      body: `Salinan versi kamu untuk “${selected.title}” dihapus dan isinya kembali persis seperti dokumen asli. Tindakan ini tidak bisa dibatalkan.`,
      confirmLabel: "Ya, kembalikan ke asli",
      danger: true,
      action: () => {
        if (selectedEdit?.source === "account" && account && token) {
          resetEdit.mutate(master.id);
        } else {
          removeLocalEdit(master.id);
          closeEditor();
          setCopyStatus("Dokumen kembali ke versi asli ✓");
        }
      },
    });
  };

  const copySelected = async () => {
    try {
      await navigator.clipboard.writeText(
        templatePlainText(
          b,
          selected,
          profile,
          selectedIndex,
          templateSet.documents.length,
        ),
      );
      setCopyStatus(`“${selected.title}” tersalin ✓`);
    } catch {
      setCopyStatus(
        "Gagal menyalin dari browser ini — pakai tombol Unduh PDF saja ya.",
      );
    }
  };
  const downloadSelected = () => {
    const blob = buildTemplatePdf({
      kicker: `Dokumen ${selectedIndex + 1} dari ${templateSet.documents.length} · ${selected.category}`,
      title: fillTemplateText(selected.title, profile),
      subtitle: `${b.title} · Ide Bisnis Kasirsolo`,
      purpose: fillTemplateText(selected.purpose, profile),
      useWhen: fillTemplateText(selected.useWhen, profile),
      sections: selected.sections.map((section) => ({
        heading: fillTemplateText(section.heading, profile),
        items: section.items.map((item) => fillTemplateText(item, profile)),
      })),
      footer: `Ide Bisnis Kasirsolo · ${b.title}`,
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${b.slug}-${selected.id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setCopyStatus(`“${selected.title}” diunduh sebagai PDF ✓`);
  };

  const profileFields: {
    key: keyof TemplateProfile;
    label: string;
    placeholder: string;
    autoComplete: string;
  }[] = [
    {
      key: "businessName",
      label: "Nama usaha",
      placeholder: `Mis. ${b.title} Berkah`,
      autoComplete: "organization",
    },
    {
      key: "whatsapp",
      label: "No. WhatsApp usaha",
      placeholder: "Mis. 08xxxxxxxxxx",
      autoComplete: "tel",
    },
    {
      key: "address",
      label: "Alamat / area layanan",
      placeholder: "Mis. Jl. Melati No. 1, Solo / antar se-Kecamatan Laweyan",
      autoComplete: "street-address",
    },
    {
      key: "hours",
      label: "Jam operasional",
      placeholder: "Mis. 08.00–20.00 WIB",
      autoComplete: "off",
    },
  ];

  const invalidClass = (key: string) =>
    invalidFields.has(key) ? " ws-input-invalid" : "";

  return (
    <div className="section template-page">
      <button
        type="button"
        className="back-link"
        onClick={() =>
          leaveEditor(() => goBack({ name: "detail", slug: b.slug }))
        }
      >
        ← Kembali
      </button>
      <h3 className="sec" style={{ fontSize: "clamp(20px,2.7vw,27px)" }}>
        {templateSet.headline}
      </h3>
      <p className="lead">{templateSet.intro}</p>
      <div className="template-hero">
        <img src={blueprintImg(b)} alt={b.imgAlt} loading="lazy" draggable={false} />
        <div className="grow">
          <b>
            {templateActive
              ? "Set lengkap terbuka untuk akunmu ✓"
              : pendingTemplate
                ? "Pesanan paket Template SOP-mu menunggu verifikasi"
                : "Dokumen pertama terbuka sebagai contoh"}
          </b>
          <span>
            {templateActive
              ? `Semua ${templateSet.documents.length} dokumen ${b.title} bisa dibaca, disesuaikan isinya, disalin, dan diunduh sebagai PDF per dokumen dari halaman ini — fitur edit dokumennya termasuk paket +Template-mu. Salinan hasil editmu tersimpan di akunmu, dokumen aslinya tidak berubah.`
              : pendingTemplate
                ? "Sesudah admin memverifikasi pembayaranmu, seluruh dokumen di halaman ini terbuka untuk akunmu, termasuk fitur edit dokumennya. Dokumen contoh pertama sudah bisa kamu baca, personalisasi, salin, dan unduh."
                : `Set lengkap ${templateSet.documents.length} dokumen termasuk paket ${templatePkgName} dan terbuka sesudah pesanan terverifikasi admin — termasuk fitur edit dokumennya untuk menyimpan versi sendiri. Dokumen contoh pertama bisa kamu baca, personalisasi, salin, dan unduh.`}
          </span>
        </div>
        {!templateActive && (pendingTemplate || templateSellable) && (
          <button
            type="button"
            className="btn btn-lime"
            onClick={() =>
              leaveEditor(() =>
                go(
                  pendingTemplate
                    ? { name: "mine" }
                    : { name: "checkout", slug: b.slug, pkg: templatePackageFor(entry) },
                ),
              )
            }
          >
            {pendingTemplate
              ? "Lihat Status Pesanan"
              : account
                ? "Ambil Paket Template SOP"
                : "Masuk & Ambil Paket Template SOP"}
          </button>
        )}
      </div>

      <div className="panel template-profile">
        <h4>Personalisasi dokumen</h4>
        <p className="sub">
          Isi sekali, nama usaha, WA, alamat, dan jam operasionalmu langsung
          menggantikan placeholder di semua dokumen {b.title} — termasuk
          salinan hasil editmu, saat disalin atau diunduh sebagai PDF. Isian
          ini tersimpan di perangkat ini.
        </p>
        <div className="template-profile-grid">
          {profileFields.map((field) => (
            <div key={field.key}>
              <label
                className="field-label"
                htmlFor={`template-profile-${b.slug}-${field.key}`}
              >
                {field.label}
              </label>
              <input
                id={`template-profile-${b.slug}-${field.key}`}
                className="input"
                value={profile[field.key]}
                placeholder={cleanPlaceholderText(field.placeholder)}
                autoComplete={field.autoComplete}
                onChange={(e) =>
                  setProfile((cur) => ({ ...cur, [field.key]: e.target.value }))
                }
              />
            </div>
          ))}
        </div>
      </div>

      <div className="template-layout">
        <div
          className="template-list"
          role="listbox"
          aria-label={`Daftar template SOP ${b.title}`}
        >
          {templateSet.documents.map((docMaster, i) => {
            const edit = edits[docMaster.id];
            const doc = effectiveTemplateDoc(docMaster, edit);
            const status = templateCardStatus(templateActive, i, pendingTemplate);
            return (
              <button
                key={doc.id}
                type="button"
                role="option"
                aria-selected={doc.id === master.id}
                aria-label={`${cleanDocTitle(doc.title)} — ${status.label}${edit ? " (versi kamu, sudah disesuaikan)" : ""}`}
                className={`template-list-item${doc.id === master.id ? " on" : ""}`}
                onClick={() =>
                  leaveEditor(() => {
                    setSelectedId(doc.id);
                    setCopyStatus("");
                  })
                }
              >
                <span className="template-list-no" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="grow">
                  <span className="template-list-catrow">
                    <span className="template-preview-cat">{doc.category}</span>
                    {edit && <TemplateEditedMark />}
                  </span>
                  <b>{cleanDocTitle(doc.title)}</b>
                </span>
                <ChapterStatusBadge status={status} />
              </button>
            );
          })}
        </div>

        <article
          className="template-reader"
          aria-live="polite"
          ref={readerRef}
        >
          <span className="eyebrow">
            Dokumen {selectedIndex + 1} dari {templateSet.documents.length} ·{" "}
            {selected.category}
          </span>
          {editing && draft ? (
            <div className="template-editor">
              <h4>Sesuaikan dokumen</h4>
              <p className="template-editor-sub">
                Yang kamu ubah adalah salinan milikmu — dokumen asli tidak
                berubah, dan kapan pun bisa dikembalikan ke asli. Tambah poin
                yang belum ada, hapus yang tidak perlu, geser urutannya;
                penomoran bagian dan poin menyesuaikan otomatis.
              </p>
              <p className="template-editor-hint">
                Tulis <code>{"{{nama_usaha}}"}</code>, <code>{"{{wa}}"}</code>,{" "}
                <code>{"{{alamat}}"}</code>, atau{" "}
                <code>{"{{jam_operasional}}"}</code> di mana pun di dalam teks,
                nanti otomatis diganti isian Personalisasi dokumen di atas.
              </p>

              <label
                className="field-label"
                htmlFor={`template-edit-title-${b.slug}`}
              >
                Judul dokumen
              </label>
              <input
                id={`template-edit-title-${b.slug}`}
                className={`input${invalidClass("title")}`}
                data-edit-focus="title"
                aria-invalid={invalidFields.has("title") || undefined}
                value={draft.title}
                onChange={(e) =>
                  updateDraft((cur) => ({ ...cur, title: e.target.value }))
                }
                {...FIELDS.saveTemplateEdit.content.title}
              />
              <label
                className="field-label"
                htmlFor={`template-edit-purpose-${b.slug}`}
              >
                Tujuan dokumen
              </label>
              <textarea
                id={`template-edit-purpose-${b.slug}`}
                className={`input template-edit-textarea${invalidClass("purpose")}`}
                data-edit-focus="purpose"
                aria-invalid={invalidFields.has("purpose") || undefined}
                rows={3}
                maxLength={FIELDS.saveTemplateEdit.content.purpose.maxLength}
                value={draft.purpose}
                onChange={(e) =>
                  updateDraft((cur) => ({ ...cur, purpose: e.target.value }))
                }
              />
              <label
                className="field-label"
                htmlFor={`template-edit-usewhen-${b.slug}`}
              >
                Kapan dipakai
              </label>
              <textarea
                id={`template-edit-usewhen-${b.slug}`}
                className={`input template-edit-textarea${invalidClass("useWhen")}`}
                data-edit-focus="useWhen"
                aria-invalid={invalidFields.has("useWhen") || undefined}
                rows={2}
                maxLength={FIELDS.saveTemplateEdit.content.useWhen.maxLength}
                value={draft.useWhen}
                onChange={(e) =>
                  updateDraft((cur) => ({ ...cur, useWhen: e.target.value }))
                }
              />

              {draft.sections.map((section, si) => (
                <section
                  key={si}
                  className="template-edit-section"
                  aria-label={`Bagian ${si + 1}`}
                >
                  <div className="template-edit-section-head">
                    <span className="template-section-no" aria-hidden="true">
                      {si + 1}
                    </span>
                    <input
                      className={`input template-edit-heading${invalidClass(`heading-${si}`)}`}
                      data-edit-focus={`heading-${si}`}
                      aria-label={`Judul bagian ${si + 1}`}
                      aria-invalid={
                        invalidFields.has(`heading-${si}`) || undefined
                      }
                      placeholder="Judul bagian"
                      value={section.heading}
                      onChange={(e) =>
                        patchSection(si, (cur) => ({
                          ...cur,
                          heading: e.target.value,
                        }))
                      }
                      {...FIELDS.saveTemplateEdit.content.sections.heading}
                    />
                    <div className="template-edit-tools">
                      <button
                        type="button"
                        className="template-edit-tool"
                        aria-label={`Geser bagian ${si + 1} ke atas`}
                        disabled={si === 0}
                        onClick={() =>
                          updateDraft((cur) => ({
                            ...cur,
                            sections: moveInList(cur.sections, si, -1),
                          }))
                        }
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="template-edit-tool"
                        aria-label={`Geser bagian ${si + 1} ke bawah`}
                        disabled={si === draft.sections.length - 1}
                        onClick={() =>
                          updateDraft((cur) => ({
                            ...cur,
                            sections: moveInList(cur.sections, si, 1),
                          }))
                        }
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="template-edit-tool danger"
                        aria-label={`Hapus bagian ${si + 1}`}
                        onClick={() =>
                          updateDraft((cur) => ({
                            ...cur,
                            sections: cur.sections.filter(
                              (_, i) => i !== si,
                            ),
                          }))
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                  <ol className="template-edit-items">
                    {section.items.map((item, ii) => (
                      <li key={ii} className="template-edit-item">
                        <span className="template-item-no" aria-hidden="true">
                          {si + 1}.{ii + 1}
                        </span>
                        <textarea
                          className={`input template-edit-textarea${invalidClass(`item-${si}-${ii}`)}`}
                          data-edit-focus={`item-${si}-${ii}`}
                          aria-label={`Poin ${si + 1}.${ii + 1}`}
                          aria-invalid={
                            invalidFields.has(`item-${si}-${ii}`) || undefined
                          }
                          placeholder="Tulis poinnya di sini"
                          rows={2}
                          maxLength={
                            FIELDS.saveTemplateEdit.content.sections.items
                              .maxLength
                          }
                          value={item}
                          onChange={(e) =>
                            patchSection(si, (cur) => ({
                              ...cur,
                              items: cur.items.map((text, i) =>
                                i === ii ? e.target.value : text,
                              ),
                            }))
                          }
                        />
                        <div className="template-edit-tools">
                          <button
                            type="button"
                            className="template-edit-tool"
                            aria-label={`Geser poin ${si + 1}.${ii + 1} ke atas`}
                            disabled={ii === 0}
                            onClick={() =>
                              patchSection(si, (cur) => ({
                                ...cur,
                                items: moveInList(cur.items, ii, -1),
                              }))
                            }
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="template-edit-tool"
                            aria-label={`Geser poin ${si + 1}.${ii + 1} ke bawah`}
                            disabled={ii === section.items.length - 1}
                            onClick={() =>
                              patchSection(si, (cur) => ({
                                ...cur,
                                items: moveInList(cur.items, ii, 1),
                              }))
                            }
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="template-edit-tool danger"
                            aria-label={`Hapus poin ${si + 1}.${ii + 1}`}
                            onClick={() =>
                              patchSection(si, (cur) => ({
                                ...cur,
                                items: cur.items.filter((_, i) => i !== ii),
                              }))
                            }
                          >
                            Hapus
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm template-add-btn"
                    disabled={section.items.length >= 60}
                    onClick={() => {
                      patchSection(si, (cur) => ({
                        ...cur,
                        items: [...cur.items, ""],
                      }));
                      setFocusKey(`item-${si}-${section.items.length}`);
                    }}
                  >
                    + Tambah poin
                  </button>
                </section>
              ))}

              <button
                type="button"
                className="btn btn-ghost template-add-section"
                disabled={draft.sections.length >= 30}
                onClick={() => {
                  updateDraft((cur) => ({
                    ...cur,
                    sections: [
                      ...cur.sections,
                      { heading: "", items: [""] },
                    ],
                  }));
                  setFocusKey(`heading-${draft.sections.length}`);
                }}
              >
                + Tambah bagian
              </button>

              {editError && (
                <p className="ws-status err" role="alert">
                  {editError}
                </p>
              )}
              <div className="template-actions template-editor-actions">
                <button
                  type="button"
                  className="btn btn-lime"
                  onClick={handleSave}
                  disabled={saveEdit.isPending}
                >
                  {saveEdit.isPending ? "Menyimpan…" : "Simpan"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleCancel}
                  disabled={saveEdit.isPending}
                >
                  Batal
                </button>
                {selectedEdit && (
                  <button
                    type="button"
                    className="btn btn-ghost template-reset-btn"
                    onClick={askReset}
                    disabled={resetEdit.isPending}
                  >
                    {resetEdit.isPending
                      ? "Mengembalikan…"
                      : "Kembalikan ke dokumen asli"}
                  </button>
                )}
              </div>
              <p className="template-editor-storage">
                Salinan hasil edit tersimpan mengikuti akunmu — fitur edit
                ini termasuk paket +Template-mu.
              </p>
            </div>
          ) : (
            <>
              <h4>{fillTemplateText(selected.title, profile)}</h4>
              {selectedEdit && selectedUnlocked && (
                <p className="template-edited-banner" role="status">
                  <span className="template-edited-chip">Versi kamu</span>
                  <span>
                    Disesuaikan {formatTemplateEditDate(selectedEdit.updatedAt)}{" "}
                    ·{" "}
                    {selectedEdit.source === "account"
                      ? "tersimpan di akunmu"
                      : "tersimpan di perangkat ini"}
                    . Dokumen asli tidak berubah.
                    {!templateActive &&
                      " Versi ini tetap bisa kamu baca, salin, dan unduh; edit lanjutannya terkunci sampai paket +Template blueprint ini terverifikasi di akunmu."}
                  </span>
                </p>
              )}
              <div className="template-reader-meta">
                <div>
                  <span className="template-reader-meta-label">Tujuan dokumen</span>
                  <p>{fillTemplateText(selected.purpose, profile)}</p>
                </div>
                <div>
                  <span className="template-reader-meta-label">Kapan dipakai</span>
                  <p>{fillTemplateText(selected.useWhen, profile)}</p>
                </div>
              </div>
              {selectedUnlocked ? (
                <>
                  {!templateActive && selectedIndex === 0 && (
                    <p className="alert" role="status">
                      Ini contoh dokumen pertama {b.title}. Set lengkapnya berisi{" "}
                      {templateSet.documents.length} dokumen khusus usaha ini.
                      Contoh ini bisa kamu baca, personalisasi, salin, dan
                      unduh; edit isinya termasuk paket +Template.
                    </p>
                  )}
                  {selected.sections.map((section, si) => (
                    <section key={si} className="template-section">
                      <h5>
                        <span className="template-section-no" aria-hidden="true">
                          {si + 1}
                        </span>
                        {fillTemplateText(section.heading, profile)}
                      </h5>
                      <ol>
                        {section.items.map((item, ii) => (
                          <li key={ii}>
                            <span className="template-item-no" aria-hidden="true">
                              {si + 1}.{ii + 1}
                            </span>
                            <span className="template-item-text">
                              {fillTemplateText(item, profile)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </section>
                  ))}
                  <div className="template-actions">
                    <button
                      type="button"
                      className="btn btn-lime"
                      onClick={copySelected}
                    >
                      Salin Dokumen
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={downloadSelected}
                    >
                      Unduh PDF
                    </button>
                    {templateActive ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={openEditor}
                      >
                        ✎ Sesuaikan dokumen
                      </button>
                    ) : (
                      /* Gerbang editor ikut paket +Template: tombolnya
                         tetap kelihatan di preview dokumen tapi
                         terkunci, dengan keterangan di bawahnya.
                         Kartu template tidak diberi label editor. */
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled
                        aria-describedby="template-edit-locked-note"
                      >
                        🔒 Sesuaikan dokumen
                      </button>
                    )}
                    {selectedEdit &&
                      (templateActive || selectedEdit.source === "device") && (
                        <button
                          type="button"
                          className="btn btn-ghost template-reset-btn"
                          onClick={askReset}
                          disabled={resetEdit.isPending}
                        >
                          {resetEdit.isPending
                            ? "Mengembalikan…"
                            : "Kembalikan ke dokumen asli"}
                        </button>
                      )}
                  </div>
                  {!templateActive && (
                    <p
                      className="template-edit-locked-note"
                      id="template-edit-locked-note"
                      role="status"
                    >
                      {pendingTemplate
                        ? "Fitur edit dokumen termasuk paket +Template-mu — terbuka begitu pembayaranmu terverifikasi admin. Tambah/hapus poin, simpan versi sendiri di akunmu, unduh PDF versi editmu."
                        : `Fitur edit dokumen termasuk paket ${templatePkgName}: tambah/hapus poin, simpan versi sendiri di akunmu, unduh PDF versi editmu. Dokumen contoh ini tetap bisa dibaca, dipersonalisasi, disalin, dan diunduh.`}
                    </p>
                  )}
                  {copyStatus && (
                    <p className="ws-status ok" role="status" style={{ marginTop: 12 }}>
                      {copyStatus}
                    </p>
                  )}
                  {editError && (
                    <p className="ws-status err" role="alert" style={{ marginTop: 12 }}>
                      {editError}
                    </p>
                  )}
                </>
              ) : (
                <div className="template-locked">
                  <b>Dokumen ini termasuk paket Template SOP</b>
                  <p>
                    {templateActive
                      ? "Isi lengkap dokumen ini sedang dimuat dari server untuk akunmu. Tunggu sebentar lalu buka lagi dokumen ini ya."
                      : pendingTemplate
                        ? "Pesananmu sudah tercatat dan menunggu verifikasi admin. Dokumen ini — termasuk fitur editnya untuk menyimpan versi sendiri — terbuka begitu statusnya terverifikasi."
                        : `Ambil paket ${templatePkgName} untuk membuka seluruh ${templateSet.documents.length} dokumen ${b.title} beserta fitur edit dokumennya, bukan template umum untuk semua bisnis.`}
                  </p>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {(pendingTemplate || templateSellable) && (
                    <button
                      type="button"
                      className="btn btn-lime"
                      onClick={() =>
                        go(
                          pendingTemplate
                            ? { name: "mine" }
                            : {
                                name: "checkout",
                                slug: b.slug,
                                pkg: templatePackageFor(entry),
                              },
                        )
                      }
                    >
                      {pendingTemplate
                        ? "Lihat Status Pesanan"
                        : "Ambil Paket Template SOP"}
                    </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() =>
                        setSelectedId(templateSet.documents[0]?.id ?? master.id)
                      }
                    >
                      Baca Contoh Terbuka
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </article>
      </div>

      {confirm && (
        <div
          className="ws-modal-backdrop pb-safe"
          onClick={() => setConfirm(null)}
        >
          <div
            className="ws-modal template-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-label={confirm.title}
            onClick={(e) => e.stopPropagation()}
          >
            <h4 style={{ marginTop: 22 }}>{confirm.title}</h4>
            <p className="ws-modal-status">{confirm.body}</p>
            <div className="template-confirm-actions">
              <button
                type="button"
                className="btn btn-ghost"
                autoFocus
                onClick={() => setConfirm(null)}
              >
                Tidak jadi
              </button>
              <button
                type="button"
                className={`btn ${confirm.danger ? "btn-logout" : "btn-lime"}`}
                onClick={() => {
                  const action = confirm.action;
                  setConfirm(null);
                  action();
                }}
              >
                {confirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Step Metode bayar: tampil sesudah pesanan dibuat (keputusan
   nobi 2026-12-15), bukan di checkout. Pilihan disimpan ke
   pesanan lewat set_payment_method oleh pemanggil. */
function PaymentMethodStep({
  payment,
  onPayment,
  payCfg,
  paymentMethods,
  copyText,
  copied,
  selectedOnly = false,
}: {
  payment: "qris" | "transfer_bank";
  onPayment: (m: "qris" | "transfer_bank") => void;
  /* Pesanan tercatat: metode sudah dipilih di ringkasan checkout,
     jadi tampilkan metode itu saja, tanpa tab pilihan lain. */
  selectedOnly?: boolean;
  payCfg: ApiResponse<typeof api, "getPaymentMethods"> | undefined;
  paymentMethods: {
    isPending: boolean;
    refetch: () => unknown;
  };
  copyText: (key: string, value: string) => void;
  copied: string;
}) {
  const qrisAvailable = payCfg?.qris.available ?? false;
  const transferAvailable = payCfg?.bankTransfer.available ?? false;
  const anyPaymentAvailable = qrisAvailable || transferAvailable;
  return (
        <div className="panel">
          <h4>
            {selectedOnly
              ? `Metode pembayaran · ${payment === "qris" ? "QRIS" : "Transfer bank"}`
              : "Metode pembayaran"}
          </h4>
          {paymentMethods.isPending ? (
            <p className="sub" aria-live="polite">
              Memuat data pembayaran…
            </p>
          ) : !payCfg?.reachable ? (
            <p className="alert" role="alert">
              Tujuan pembayarannya lagi belum bisa ditampilkan.{" "}
              <button
                type="button"
                className="pay-retry"
                onClick={() => paymentMethods.refetch()}
              >
                Coba lagi
              </button>
            </p>
          ) : !anyPaymentAvailable && !selectedOnly ? (
            <p className="alert" role="alert">
              Pembayaran lagi belum tersedia. Coba lagi nanti ya, pesananmu tetap tercatat.
              Coba lagi nanti ya.
            </p>
          ) : null}
          {!selectedOnly ? (
          <div className="pay-tabs" role="tablist" aria-label="Metode pembayaran">
            <button
              type="button"
              role="tab"
              id="pay-tab-qris"
              aria-selected={payment === "qris"}
              aria-controls="pay-panel"
              className={`pay-tab${payment === "qris" ? " on" : ""}`}
              disabled={!qrisAvailable}
              onClick={() => onPayment("qris")}
            >
              QRIS{!qrisAvailable && payCfg?.reachable ? " · belum tersedia" : ""}
            </button>
            <button
              type="button"
              role="tab"
              id="pay-tab-transfer"
              aria-selected={payment === "transfer_bank"}
              aria-controls="pay-panel"
              className={`pay-tab${payment === "transfer_bank" ? " on" : ""}`}
              disabled={!transferAvailable}
              onClick={() => onPayment("transfer_bank")}
            >
              Transfer bank
              {!transferAvailable && payCfg?.reachable ? " · belum tersedia" : ""}
            </button>
          </div>
          ) : null}
          <div
            className="pay-detail"
            role={selectedOnly ? undefined : "tabpanel"}
            id="pay-panel"
            aria-labelledby={
              selectedOnly
                ? undefined
                : payment === "qris"
                  ? "pay-tab-qris"
                  : "pay-tab-transfer"
            }
          >
            {payment === "qris" ? (
              qrisAvailable && payCfg ? (
                <>
                  {payCfg.qris.imageUrl ? (
                    <img
                      className="pay-qr"
                      src={payCfg.qris.imageUrl}
                      alt="QRIS pembayaran Ide Bisnis"
                      loading="lazy"
                    />
                  ) : null}
                  <p className="pay-detail-line">
                    Scan dari e-wallet / m-banking apa pun
                    {payCfg.qris.receiverName ? (
                      <>
                        {" "}· a.n. <b>{payCfg.qris.receiverName}</b>
                      </>
                    ) : null}
                  </p>
                  {payCfg.qris.text ? (
                    <>
                      <p className="pay-detail-line">
                        Teks QRIS: <code className="pay-code">{payCfg.qris.text}</code>
                      </p>
                      <button
                        type="button"
                        className="pay-copy"
                        onClick={() => copyText("qris", payCfg.qris.text ?? "")}
                      >
                        {copied === "qris" ? "Tersalin ✓" : "Salin teks QRIS"}
                      </button>
                    </>
                  ) : null}
                </>
              ) : (
                <p className="pay-detail-line">
                  {selectedOnly
                    ? "QRIS lagi belum tersedia. Coba lagi nanti ya, pesananmu tetap tercatat."
                    : "QRIS lagi belum tersedia. Pilih metode lain ya."}
                </p>
              )
            ) : transferAvailable && payCfg ? (
              <>
                <p className="pay-detail-line">
                  {payCfg.bankTransfer.bankName} · a.n.{" "}
                  <b>{payCfg.bankTransfer.accountName}</b>
                </p>
                <p className="pay-account">{payCfg.bankTransfer.accountNumber}</p>
                <button
                  type="button"
                  className="pay-copy"
                  onClick={() =>
                    copyText("rekening", payCfg.bankTransfer.accountNumber ?? "")
                  }
                >
                  {copied === "rekening" ? "Tersalin ✓" : "Salin nomor rekening"}
                </button>
              </>
            ) : (
              <p className="pay-detail-line">
                {selectedOnly
                  ? "Transfer bank lagi belum tersedia. Coba lagi nanti ya, pesananmu tetap tercatat."
                  : "Transfer bank lagi belum tersedia. Pilih metode lain ya."}
              </p>
            )}
          </div>
        </div>
  );
}

/* Opsi pembayaran di Ringkasan checkout (keputusan nobi
   2026-12-15): hanya tombol QRIS/Transfer di bawah nama
   blueprint, tanpa tujuan bayar. Tujuan (QR/rekening) tetap
   tampil di step sesudah pesanan dibuat; pilihan di sini
   terbawa ke step itu dan tersimpan di pesanan. */
function PaymentOptionButtons({
  payment,
  onPayment,
  qrisAvailable,
  transferAvailable,
  reachable,
}: {
  payment: "qris" | "transfer_bank";
  onPayment: (m: "qris" | "transfer_bank") => void;
  qrisAvailable: boolean;
  transferAvailable: boolean;
  reachable: boolean;
}) {
  return (
    <div
      className="pay-tabs pay-options-summary"
      role="group"
      aria-label="Opsi pembayaran"
    >
      <button
        type="button"
        aria-pressed={payment === "qris"}
        className={`pay-tab${payment === "qris" ? " on" : ""}`}
        disabled={reachable && !qrisAvailable}
        onClick={() => onPayment("qris")}
      >
        QRIS{reachable && !qrisAvailable ? " \u00b7 belum tersedia" : ""}
      </button>
      <button
        type="button"
        aria-pressed={payment === "transfer_bank"}
        className={`pay-tab${payment === "transfer_bank" ? " on" : ""}`}
        disabled={reachable && !transferAvailable}
        onClick={() => onPayment("transfer_bank")}
      >
        Transfer bank
        {reachable && !transferAvailable ? " \u00b7 belum tersedia" : ""}
      </button>
    </div>
  );
}

function Checkout({
  b,
  pkg: requestedPkg,
  go,
  goBack,
  account,
  token,
  onAuth,
}: {
  b: Blueprint;
  pkg: PackageId;
  go: (v: View) => void;
  goBack: (fallback: View) => void;
  account: Account | null;
  token: string;
  onAuth: (token: string) => void;
}) {
  const queryClient = useQueryClient();
  const [payment, setPayment] = useState<"qris" | "transfer_bank">("qris");
  /* Satu form kode universal (referral / promo / diskon), sama
     seperti form bersama semua aplikasi Kasir Solo: satu kolom,
     satu tombol Pakai kode. Kode referral dari tautan berbagi
     (?ref=…, ditangkap App dan disimpan di perangkat) menjadi isi
     awal kolom ini. Kode bisa dipakai berurutan — mis. promo lalu
     referral — dan yang terpakai tampil sebagai daftar di bawah
     kolom; transaksi create tetap mengirim promo_code +
     referral_code terpisah ke server seperti sebelumnya.
     Jenis kode dikenali dari awalan referral MKS-; selain itu
     diperiksa sebagai kode promo/diskon. Preview potongan HANYA
     dari respons server (validatePromo / validateReferral),
     tidak pernah dihitung browser, dan terikat paket yang dicek. */
  /* Atribusi undangan tidak lagi sekadar isi awal kolom: kode dari
     tautan (?ref=…) otomatis dicek dan terpasang di checkout ini,
     jadi kolom manual mulai kosong untuk kode promo/lainnya. */
  const [codeInput, setCodeInput] = useState("");
  const [attribution] = useState<ReferralAttribution | null>(() =>
    captureReferralFromUrl(),
  );
  const [useAttribution, setUseAttribution] = useState(true);
  const [discountChoice, setDiscountChoice] = useState<
    "both" | "promo" | "referral"
  >("both");
  const [attributionNote, setAttributionNote] = useState("");
  const [attributionRejected, setAttributionRejected] = useState(false);
  /* Cek atribusi gagal (jaringan/server): checkout TIDAK macet.
     Kode tetap dikirim dan divalidasi server saat reservasi +
     create; total ringkasan dari reservasi server. */
  const [attributionCheckFailed, setAttributionCheckFailed] = useState("");
  const autoAttemptRef = useRef("");
  const [codeError, setCodeError] = useState("");
  const [promoApplied, setPromoApplied] = useState<
    (ApiResponse<typeof api, "validatePromo"> & { pkg: PackageId }) | null
  >(null);
  const [referralApplied, setReferralApplied] = useState<
    | (ApiResponse<typeof api, "validateReferral"> & {
        pkg: PackageId;
        promoCodeUsed: string;
      })
    | null
  >(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [doneOrderRef, setDoneOrderRef] = useState("");
  const [doneOrderId, setDoneOrderId] = useState("");
  const [doneStatus, setDoneStatus] = useState<Order["status"] | "">("");
  const [doneAmount, setDoneAmount] = useState<number | null>(null);
  const [doneAmountBefore, setDoneAmountBefore] = useState<number | null>(null);
  const [donePromoCode, setDonePromoCode] = useState("");
  const [donePromoDiscount, setDonePromoDiscount] = useState(0);
  const [doneReferralDiscount, setDoneReferralDiscount] = useState(0);
  const [doneUniqueCode, setDoneUniqueCode] = useState<number | null>(null);
  const [doneExpiresAt, setDoneExpiresAt] = useState<string | null>(null);
  /* Kunci idempotensi stabil per sesi checkout: dibuat saat
     checkout pertama dipakai, sama untuk retry klik/gagal
     jaringan, diganti hanya bila isi checkout berubah
     (blueprint/paket/metode/promo/referral). */
  const idempotencyRef = useRef<{ key: string; fingerprint: string }>({
    key: "",
    fingerprint: "",
  });
  const idempotencyKeyFor = (fingerprint: string): string => {
    if (
      !idempotencyRef.current.key ||
      idempotencyRef.current.fingerprint !== fingerprint
    ) {
      idempotencyRef.current = { key: crypto.randomUUID(), fingerprint };
    }
    return idempotencyRef.current.key;
  };
  const [donePayable, setDonePayable] = useState<number | null>(null);
  /* Reservasi kode unik server (keputusan nobi 2026-12-15):
     Ringkasan menampilkan total bayar persis sebelum pesanan
     dibuat; kode direservasi server 15 menit untuk isi checkout
     ini dan diklaim create, tidak dikarang browser. Isi berubah
     (paket/metode/promo/referral/nominal) = reservasi baru. */
  const [uniqueReservation, setUniqueReservation] = useState<
    | (ApiResponse<typeof api, "reserveUniqueCode"> & { key: string })
    | null
  >(null);
  const [uniqueReservationError, setUniqueReservationError] =
    useState("");
  const [uniqueReservationTick, setUniqueReservationTick] =
    useState(0);
  /* Token klaim reservasi anon: dibuat sebelum masuk, disimpan
     sesi tab ini per blueprint+paket, dipakai lagi sesudah masuk
     supaya reservasi yang sama nempel ke akun (kode tidak
     berubah) dan diklaim create. */
  const claimTokenRef = useRef<{ key: string; token: string }>({
    key: "",
    token: "",
  });
  const claimTokenFor = (): string => {
    const storageKey = `idebisnis-unique-claim:${b.slug}:${pkg}`;
    if (claimTokenRef.current.key === storageKey && claimTokenRef.current.token) {
      return claimTokenRef.current.token;
    }
    let token = "";
    try {
      token = window.sessionStorage.getItem(storageKey) ?? "";
      if (!token) {
        token =
          crypto.randomUUID().replace(/-/g, "") +
          crypto.randomUUID().replace(/-/g, "");
        window.sessionStorage.setItem(storageKey, token);
      }
    } catch {
      /* sessionStorage ditolak browser: token WAJIB tetap sama
         antara reservasi dan create, jadi simpan di memori tab.
         Token baru tiap panggilan membuat klaim reservasi gagal. */
      token =
        crypto.randomUUID().replace(/-/g, "") +
        crypto.randomUUID().replace(/-/g, "");
    }
    claimTokenRef.current = { key: storageKey, token };
    return token;
  };

  const [copied, setCopied] = useState("");
  /* QRIS + rekening dibaca dari data pembayaran Control yang sudah ada
     (tabel settings Supabase: qris_url + bank_info, lewat aksi
     getPaymentMethods), bukan hardcode website. Metode yang belum
     terisi tampil belum tersedia dan tidak bisa dipilih. */
  const paymentMethods = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.getPaymentMethods({}),
    staleTime: 60_000,
  });
  const payCfg = paymentMethods.data;
  const { catalog, entry, priceFor } = useCatalogEntry(b.slug);
  const pkg = effectivePackage(entry, requestedPkg);
  const selectedPrice = priceFor(pkg);
  const canCheckout = selectedPrice !== null;
  const qrisAvailable = payCfg?.qris.available ?? false;
  const transferAvailable = payCfg?.bankTransfer.available ?? false;
  useEffect(() => {
    if (!payCfg) return;
    if (payment === "qris" && !qrisAvailable && transferAvailable) setPayment("transfer_bank");
    if (payment === "transfer_bank" && !transferAvailable && qrisAvailable) setPayment("qris");
  }, [payCfg, payment, qrisAvailable, transferAvailable]);
  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? "" : c)), 2000);
    } catch {
      setCopied("");
    }
  };
  /* Preview kode hanya berlaku untuk paket yang dicek; ganti paket
     membatalkan preview (kode terpakai kembali ke kolom supaya
     tinggal tekan Pakai kode lagi). */
  useEffect(() => {
    if (
      (promoApplied && promoApplied.pkg !== pkg) ||
      (referralApplied && referralApplied.pkg !== pkg)
    ) {
      /* Kode undangan otomatis tidak dikembalikan ke kolom manual:
         effect atribusi mengeceknya ulang untuk paket baru. */
      const codes = [
        promoApplied?.promoCode,
        referralApplied &&
        !(attribution && useAttribution &&
          referralApplied.referralCode.toUpperCase() === attribution.code)
          ? referralApplied.referralCode
          : undefined,
      ].filter(Boolean) as string[];
      autoAttemptRef.current = "";
      setDiscountChoice("both");
      setPromoApplied(null);
      setReferralApplied(null);
      if (codes.length > 0) {
        setCodeInput(codes[0] ?? "");
        setCodeError(
          `Paket berubah — tekan Pakai kode lagi untuk mengecek ulang ${codes.join(" dan ")} pada paket ini.`,
        );
      }
    }
  }, [pkg, promoApplied, referralApplied]);

  const isReferralCode = (code: string) =>
    code.trim().toUpperCase().startsWith("MKS-");

  /* Satu tombol Pakai kode untuk semua jenis kode. Promo yang
     berubah sesudah referral terpakai membuat rincian referral
     dicek ulang otomatis dengan promo terbaru (basis diskon
     referral 5% = harga sesudah promo, satu hitungan server),
     jadi total tidak pernah menjumlahkan dua basis berbeda dan
     pembeli tidak perlu menekan Pakai dua kali. */
  const applyCode = useMutation({
    mutationFn: async (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (isReferralCode(code)) {
        const result = await api.validateReferral({
          sessionToken: token,
          blueprintSlug: b.slug,
          package: pkg,
          referralCode: code,
          promoCode:
          discountChoice === "referral" ? "" : (promoApplied?.promoCode ?? ""),
        });
        return { kind: "referral" as const, result };
      }
      const promo = await api.validatePromo({
        sessionToken: token,
        blueprintSlug: b.slug,
        package: pkg,
        promoCode: code,
      });
      let referral = null;
      let referralNote = "";
      if (referralApplied) {
        try {
          referral = await api.validateReferral({
            sessionToken: token,
            blueprintSlug: b.slug,
            package: pkg,
            referralCode: referralApplied.referralCode,
            promoCode: promo.promoCode,
          });
        } catch (e) {
          referralNote =
            e instanceof Error
              ? e.message
              : "Kode referral perlu dicek ulang untuk total terbaru.";
        }
      }
      return { kind: "promo" as const, result: promo, referral, referralNote };
    },
    onSuccess: (outcome) => {
      setCodeInput("");
      if (outcome.kind === "referral") {
        if (
          attribution &&
          outcome.result.referralCode.toUpperCase() !== attribution.code
        ) {
          setUseAttribution(false);
        }
        setReferralApplied({
          ...outcome.result,
          pkg,
          promoCodeUsed: promoApplied?.promoCode ?? "",
        });
        setCodeError("");
      } else {
        /* Promo yang baru terpakai ditumpuk dengan referral secara
           bawaan; pembeli bisa mengubahnya lewat pilihan visual. */
        setDiscountChoice("both");
        setPromoApplied({ ...outcome.result, pkg });
        if (referralApplied) {
          if (outcome.referral) {
            setReferralApplied({
              ...outcome.referral,
              pkg,
              promoCodeUsed: outcome.result.promoCode,
            });
            setCodeError("");
          } else {
            setReferralApplied(null);
            setCodeError(outcome.referralNote);
          }
        } else {
          setCodeError("");
        }
      }
    },
    /* Pesan dari server sudah generik untuk kode yang tidak bisa
       dipakai — alasannya tidak dibocorkan ke pembeli. Kode yang
       sudah terpakai sebelumnya tidak ikut dibatalkan. */
    onError: (e) => {
      setCodeError(
        e instanceof Error
          ? e.message
          : "Kode tidak bisa dipakai untuk pesanan ini. Periksa lagi kodenya, atau lanjut tanpa kode ya.",
      );
    },
  });
  const submitCode = () => {
    const code = codeInput.trim().toUpperCase();
    if (!code || applyCode.isPending) return;
    if (
      (promoApplied && code === promoApplied.promoCode.toUpperCase()) ||
      (referralApplied &&
        code === referralApplied.referralCode.trim().toUpperCase())
    ) {
      setCodeError("Kode itu sudah terpakai di pesanan ini.");
      return;
    }
    setCodeError("");
    applyCode.mutate(code);
  };

  const attributionIsOwn = Boolean(
    attribution &&
      account?.referralCode &&
      attribution.code === account.referralCode.trim().toUpperCase(),
  );
  useEffect(() => {
    /* Tautan undangan berisi kode sendiri tidak pernah diatribusikan. */
    if (attributionIsOwn) writeReferralAttribution(null);
  }, [attributionIsOwn]);

  /* Atribusi otomatis: begitu pembeli masuk dan harga paket terbaca,
     kode undangan dicek ke server dan langsung terpasang — pembeli
     tidak perlu mengetik atau menekan Pakai kode. Diskon 5% hanya
     pembelian pertama; pembelian berikutnya server mengembalikan
     potongan 0 tetapi kode tetap tercatat untuk fee pengundang.
     Gagal cek karena layanan belum terhubung tidak membuang
     atribusi: kode tetap dikirim saat pesanan dibuat dan server
     memvalidasinya ulang di transaksi pembuatan pesanan. */
  useEffect(() => {
    if (
      !attribution ||
      !useAttribution ||
      attributionRejected ||
      attributionIsOwn ||
      discountChoice === "promo" ||
      !account ||
      !canCheckout ||
      referralApplied ||
      applyCode.isPending
    ) {
      return;
    }
    const promoCode =
      discountChoice === "referral" ? "" : (promoApplied?.promoCode ?? "");
    const key = `${attribution.code}|${pkg}|${promoCode}|${discountChoice}`;
    if (attributionCheckFailed === key) return;
    if (autoAttemptRef.current === key) return;
    autoAttemptRef.current = key;
    setAttributionNote("Kode undanganmu sedang dicek otomatis…");
    api
      .validateReferral({
        sessionToken: token,
        blueprintSlug: b.slug,
        package: pkg,
        referralCode: attribution.code,
        promoCode,
      })
      .then((result) => {
        setReferralApplied({ ...result, pkg, promoCodeUsed: promoCode });
        setAttributionNote("");
        setAttributionCheckFailed("");
      })
      .catch((e) => {
        const message =
          e instanceof Error
            ? e.message
            : "Kode undangan belum bisa dicek. Kodemu tetap tercatat di pesanan ini.";
        if (message.startsWith("Total bayar persis")) {
        setUniqueReservation(null);
        setUniqueReservationTick((t) => t + 1);
      }
      if (message.startsWith("Kode referral tidak bisa dipakai")) {
          setAttributionRejected(true);
        } else {
          /* Gagal cek bukan penolakan: lepas gerbang pending
             supaya reservasi + Buat Pesanan tetap jalan. */
          setAttributionCheckFailed(key);
        }
        setAttributionNote(message);
      });
    // applyCode berubah tiap render; pemicunya keadaan di bawah ini.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    attribution,
    useAttribution,
    attributionRejected,
    attributionIsOwn,
    discountChoice,
    account,
    canCheckout,
    referralApplied,
    promoApplied,
    pkg,
    token,
    b.slug,
    attributionCheckFailed,
  ]);

  /* Pilihan visual tumpukan diskon (keputusan nobi 2026-12-14):
     promo + referral boleh ditumpuk, pembeli yang memilih. */
  const chooseDiscount = (choice: "both" | "promo" | "referral") => {
    setDiscountChoice(choice);
    if (choice === "promo") {
      setReferralApplied(null);
      return;
    }
    const promoCode = choice === "both" ? (promoApplied?.promoCode ?? "") : "";
    if (referralApplied && referralApplied.promoCodeUsed === promoCode) {
      return;
    }
    const code = referralApplied?.referralCode ?? attribution?.code ?? "";
    if (!code) return;
    if (attribution && code.toUpperCase() === attribution.code) {
      setUseAttribution(true);
      setAttributionRejected(false);
      autoAttemptRef.current = "";
      setReferralApplied(null);
      return;
    }
    setReferralApplied(null);
    api
      .validateReferral({
        sessionToken: token,
        blueprintSlug: b.slug,
        package: pkg,
        referralCode: code,
        promoCode,
      })
      .then((result) =>
        setReferralApplied({ ...result, pkg, promoCodeUsed: promoCode }),
      )
      .catch((e) =>
        setCodeError(
          e instanceof Error
            ? e.message
            : "Kode referral perlu dicek ulang untuk total terbaru.",
        ),
      );
  };

  /* Hapus promo sesudah referral terpakai: rincian referral dicek
     ulang otomatis tanpa promo; gagal cek = referral ikut lepas
     dengan pesan jujur, total kembali harga paket. */
  const removePromo = useMutation({
    mutationFn: async () => {
      if (!referralApplied) return null;
      return api.validateReferral({
        sessionToken: token,
        blueprintSlug: b.slug,
        package: pkg,
        referralCode: referralApplied.referralCode,
        promoCode: "",
      });
    },
    onSuccess: (referral) => {
      setDiscountChoice("both");
      setPromoApplied(null);
      if (referral) {
        setReferralApplied({ ...referral, pkg, promoCodeUsed: "" });
        setCodeError("");
      }
    },
    onError: (e) => {
      setPromoApplied(null);
      setReferralApplied(null);
      setCodeError(
        e instanceof Error
          ? e.message
          : "Kode referral perlu dicek ulang untuk total terbaru.",
      );
    },
  });


  const checkoutReferralCode =
    discountChoice === "promo"
      ? ""
      : (referralApplied?.referralCode ??
        (useAttribution && attribution && !attributionIsOwn &&
        !attributionRejected
          ? attribution.code
          : ""));
  const checkoutPromoCode =
    discountChoice === "referral" ? "" : (promoApplied?.promoCode ?? "");
  const checkoutFinalPreview =
    referralApplied?.finalAmount ??
    promoApplied?.finalAmount ??
    selectedPrice;
  const attributionPending = Boolean(
    account && attribution && useAttribution && !attributionRejected &&
      !attributionIsOwn && discountChoice !== "promo" &&
      !referralApplied &&
      attributionCheckFailed !==
        `${attribution.code}|${pkg}|${discountChoice === "referral" ? "" : (promoApplied?.promoCode ?? "")}|${discountChoice}`,
  );
  /* Reservasi jalan juga sebelum masuk (anon): ringkasan tampil
     total persis berkode unik sejak awal. Kunci tidak memuat
     akun/kode referral supaya masuk tidak mengganti reservasi
     selama nominal final sama. */
  const uniqueReservationKey =
    canCheckout && checkoutFinalPreview !== null &&
    !attributionPending
      ? [b.slug, pkg, checkoutPromoCode,
         checkoutFinalPreview].join("|")
      : "";
  const uniqueReservationReady = Boolean(
    uniqueReservation &&
      uniqueReservation.key === uniqueReservationKey &&
      uniqueReservationKey !== "" &&
      /* Reservasi kedaluwarsa bukan siap: wajib reservasi ulang
         sebelum Buat Pesanan aktif lagi. Pesanan aktif yang
         sudah ada (existingOrder, expiresAt null) tetap siap. */
      (uniqueReservation.existingOrder ||
        !uniqueReservation.expiresAt ||
        Date.parse(uniqueReservation.expiresAt) > Date.now() + 5_000),
  );
  const existingOrderReady = Boolean(
    uniqueReservationReady && uniqueReservation?.existingOrder,
  );
  /* Metode terpilih harus tersedia; dua-duanya tidak tersedia =
     pesanan tidak dibuat (layar berikutnya tidak bisa ganti). */
  const paymentAvailable =
    payment === "qris" ? qrisAvailable : transferAvailable;
  const noPaymentAvailable = Boolean(
    payCfg?.reachable && !qrisAvailable && !transferAvailable,
  );
  useEffect(() => {
    if (!uniqueReservationKey) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      api
        .reserveUniqueCode({
          sessionToken: token,
          blueprintSlug: b.slug,
          package: pkg,
          referralCode: account ? checkoutReferralCode : "",
          promoCode: account ? checkoutPromoCode : "",
          claimToken: claimTokenFor(),
          reservationId: uniqueReservation?.reservationId ?? null,
        })
        .then((result) => {
          if (cancelled) return;
          setUniqueReservation({ ...result, key: uniqueReservationKey });
          setUniqueReservationError("");
        })
        .catch((e) => {
          if (cancelled) return;
          setUniqueReservationError(
            e instanceof Error
              ? e.message
              : "Total bayar persis lagi nggak bisa dimuat. Coba lagi sebentar ya.",
          );
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // checkoutReferralCode/checkoutPromoCode terwakili key-nya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uniqueReservationKey, uniqueReservationTick, token, b.slug, pkg]);
  /* Perpanjang reservasi sebelum kedaluwarsa selama checkout
     masih dibuka; server memakai ulang kode yang sama. */
  useEffect(() => {
    if (!uniqueReservation?.expiresAt || uniqueReservation.existingOrder) return;
    if (uniqueReservation.key !== uniqueReservationKey) return;
    const ms =
      Date.parse(uniqueReservation.expiresAt) - Date.now() - 60_000;
    const timer = window.setTimeout(
      () => setUniqueReservationTick((t) => t + 1),
      Math.max(0, ms),
    );
    return () => window.clearTimeout(timer);
  }, [uniqueReservation, uniqueReservationKey]);

  const create = useMutation({
    mutationFn: async () => {
      const referralCode =
        discountChoice === "promo"
          ? ""
          : (referralApplied?.referralCode ??
            (useAttribution &&
            attribution &&
            !attributionIsOwn &&
            !attributionRejected
              ? attribution.code
              : ""));
      const promoCode =
        discountChoice === "referral" ? "" : (promoApplied?.promoCode ?? "");
      return api.createOrder({
        sessionToken: token,
        blueprintSlug: b.slug,
        package: pkg,
        paymentMethod: payment,
        referralCode,
        note: note.trim(),
        promoCode,
        reservationId: uniqueReservationReady
          ? uniqueReservation?.reservationId
          : null,
        reservationClaimToken: claimTokenFor(),
        idempotencyKey: idempotencyKeyFor(
          [b.slug, pkg, payment, promoCode, referralCode].join("|"),
        ),
        /* Bukti bayar diupload sesudah pesanan dibuat, dari dashboard
           Blueprint Saya (keputusan pemilik 2026-12-12) — checkout
           tidak lagi punya dropzone upload. */
        proof: null,
      });
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      setDoneOrderRef(result.orderRef);
      setDoneOrderId(result.id);
      setDoneStatus(result.status);
      setDoneAmount(result.amount);
      setDoneAmountBefore(result.amountBeforeDiscount);
      setDonePromoCode(result.promoCode);
      setDonePromoDiscount(result.promoDiscount);
      setDoneReferralDiscount(result.referralDiscount);
      setDoneUniqueCode(result.uniqueCode);
      setDonePayable(
        result.amount !== null && result.uniqueCode !== null
          ? result.amount + result.uniqueCode
          : (result.payableAmount ?? result.amount),
      );
      if (result.paymentMethod) setPayment(result.paymentMethod);
      setDoneExpiresAt(result.expiresAt);
      setDone(true);
    },
    onError: (e) => {
      const raw = e instanceof Error ? e.message : "";
      /* Pesan teknis/Inggris mentah tidak pernah tampil: pengguna
         hanya melihat bahasa Indonesia yang jujur. */
      const message =
        !raw ||
        /something went wrong|failed to fetch|network|unexpected|internal server|boot_error|server_error/i.test(raw)
          ? "Pesanan belum berhasil dibuat. Coba lagi sebentar ya."
          : raw;
      setError(message);
      /* Kode promo yang ternyata sudah tidak bisa dipakai saat create
         (mis. kuota habis di antara preview dan checkout) membatalkan
         preview-nya: pembeli bisa cek ulang atau lanjut tanpa promo,
         pesanan harga penuh tidak dibuat diam-diam. */
      if (message.startsWith("Kode promo tidak bisa dipakai")) {
        setPromoApplied(null);
        setCodeError(message);
      }
      if (message.startsWith("Total bayar persis")) {
        setUniqueReservation(null);
        setUniqueReservationTick((t) => t + 1);
      }
      if (message.startsWith("Kode referral tidak bisa dipakai")) {
        setReferralApplied(null);
        setAttributionRejected(true);
        setUseAttribution(false);
        setCodeError(message);
      }
    },
  });

  const setPaymentMethod = useMutation({
    mutationFn: (method: "qris" | "transfer_bank") =>
      api.setOrderPaymentMethod({
        sessionToken: token,
        orderId: doneOrderId,
        paymentMethod: method,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["state"] }),
    onError: (e) =>
      setError(
        e instanceof Error
          ? e.message
          : "Metode bayar lagi nggak bisa disimpan. Coba lagi sebentar ya.",
      ),
  });
  const choosePayment = (method: "qris" | "transfer_bank") => {
    setPayment(method);
    if (doneOrderId) setPaymentMethod.mutate(method);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!account) return setError("Masuk dengan Akun Kasol dulu ya.");
    /* Kode terisi tapi belum dicek tidak boleh diam-diam diabaikan:
       pembeli mengira dapat diskon padahal tidak. */
    if (codeInput.trim()) {
      setCodeError(
        "Kode belum dipakai — tekan Pakai kode untuk mengeceknya, atau kosongkan kolomnya kalau lanjut tanpa kode.",
      );
      return;
    }
    if (noPaymentAvailable || (payCfg?.reachable && !paymentAvailable)) {
      setError(
        "Metode pembayaran lagi belum tersedia. Coba lagi sebentar ya.",
      );
      return;
    }
    if (!uniqueReservationReady) {
      setUniqueReservationTick((t) => t + 1);
      setError("Total bayar persis sedang dimuat ulang. Coba lagi sebentar ya.");
      return;
    }
    setError("");
    create.mutate();
  };

  if (done) {
    return (
      <div className="section order-done">
        <span className="order-done-check" aria-hidden="true">✓</span>
        <h3 className="sec order-done-title">Pesanan tercatat</h3>
        <p className="order-done-sub">
          {b.title} · {packageNameFor(entry, pkg)}
        </p>
        {/* Ringkasan kiri, metode terpilih kanan; HP menumpuk
            (keputusan nobi 2026-12-15). */}
        <div className="order-done-grid">
        <div className="panel order-done-card">
          {donePayable !== null || doneAmount !== null ? (
            <div className="order-done-total">
              <span>Total bayar persis</span>
              <b>{rupiah(donePayable ?? (doneAmount as number))}</b>
              {doneUniqueCode !== null ? (
                <small>
                  Sudah termasuk kode unik {uniqueCodeLabel(doneUniqueCode)} —
                  jangan dibulatkan, nilainya kembali ke saldo akunmu sesudah
                  terverifikasi.
                </small>
              ) : null}
            </div>
          ) : null}
          {doneOrderRef ? (
            <div className="summary-row">
              <span>Kode pesanan</span>
              <b>{doneOrderRef}</b>
            </div>
          ) : null}
          {(donePromoDiscount > 0 || doneReferralDiscount > 0) &&
          doneAmountBefore !== null ? (
            <div className="summary-row">
              <span>Harga sebelum diskon</span>
              <b>{rupiah(doneAmountBefore)}</b>
            </div>
          ) : null}
          {donePromoDiscount > 0 ? (
            <div className="summary-row">
              <span>Potongan promo{donePromoCode ? ` · ${donePromoCode}` : ""}</span>
              <b className="promo-discount-text">−{rupiah(donePromoDiscount)}</b>
            </div>
          ) : null}
          {doneReferralDiscount > 0 ? (
            <div className="summary-row">
              <span>Diskon referral 5%</span>
              <b className="promo-discount-text">−{rupiah(doneReferralDiscount)}</b>
            </div>
          ) : null}
          {doneAmount !== null ? (
            <div className="summary-row">
              <span>Harga paket</span>
              <b>{rupiah(doneAmount)}</b>
            </div>
          ) : null}
          {doneUniqueCode !== null ? (
            <div className="summary-row">
              <span>Kode unik</span>
              <b>
                {uniqueCodeLabel(doneUniqueCode)} (+{rupiah(doneUniqueCode)})
              </b>
            </div>
          ) : null}
          {doneStatus ? (
            <div className="summary-row">
              <span>Status</span>
              <b>{statusLabel(doneStatus)}</b>
            </div>
          ) : null}
          {payBeforeLabel(doneExpiresAt) ? (
            <div className="summary-row">
              <span>Batas bayar</span>
              <b>{payBeforeLabel(doneExpiresAt)}</b>
            </div>
          ) : null}
        </div>
        <div className="order-done-method">
          <PaymentMethodStep
            payment={payment}
            onPayment={choosePayment}
            payCfg={payCfg}
            paymentMethods={paymentMethods}
            copyText={copyText}
            copied={copied}
            selectedOnly
          />
          {error ? (
            <p className="alert" role="alert" style={{ marginTop: 12 }}>
              {error}
            </p>
          ) : null}
        </div>
        </div>
        <ol className="order-done-steps">
          <li>
            <b>
              Bayar {payment === "qris" ? "QRIS" : "transfer bank"} persis
            </b>{" "}
            sesuai total di atas.
          </li>
          <li>
            <b>Upload bukti bayar</b> di halaman Blueprint Saya.
          </li>
          <li>
            <b>Admin memverifikasi manual</b> — belum ada janji batas waktu,
            status bisa dipantau di Blueprint Saya. Sesudah terverifikasi,
            semua bab terbuka
            {isTemplatePkg(pkg)
              ? ` dan ${templateCountFor(b.slug)} template SOP ${b.title} terbuka penuh, termasuk edit dokumennya`
              : ""}
            .
          </li>
        </ol>
        <div className="checkout-certainty" style={{ textAlign: "left" }}>
          <p>
            <b>Sesudah pesanan tercatat:</b> bayar{" "}
            {payment === "qris" ? "QRIS" : "transfer bank"} persis total di
            atas, lalu upload bukti
            bayar di Blueprint Saya. Admin memverifikasi manual — kami belum
            menjanjikan batas waktu verifikasi tertentu, status pesananmu bisa
            dipantau kapan pun di Blueprint Saya, dan akses terbuka begitu
            terverifikasi.
          </p>
          <p>
            <b>Refund ringkas:</b> sesudah akses terbuka pada dasarnya tidak
            dapat dikembalikan. Keadaan seperti pembayaran dobel/kelebihan
            bayar, akses gagal dibuka dan tidak teratasi, atau kesalahan
            penagihan kami dapat diajukan via WhatsApp admin dengan kode
            pesanan dan ditinjau per kasus.
          </p>
        </div>
        <div className="order-done-actions">
          <button type="button" className="btn btn-deep" onClick={() => go({ name: "mine" })}>
            Ke Blueprint Saya
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => go({ name: "learn", slug: b.slug })}>
            Preview <span className="free-text">gratis</span> bab 1–2
          </button>
        </div>
      </div>
    );
  }
  const isi =
    pkg === "blueprint"
      ? b.slug === "snack-box-rumahan"
        ? `${chapterCountFor(b)} bab lengkap + checklist di web`
        : `${chapterCountFor(b)} bab + checklist di web`
      : pkg === "blueprint_app"
        ? `${chapterCountFor(b)} bab + checklist + aplikasi ${b.appName}`
        : isPackageHidden(entry, "blueprint_app")
          ? `Isi Blueprint Saja + ${templateCountFor(b.slug)} template SOP khas ${b.title}, bisa disesuaikan & diunduh PDF`
          : isPackageHidden(entry, "blueprint_app")
          ? `Isi Blueprint Saja + ${templateCountFor(b.slug)} template SOP khas ${b.title}, bisa disesuaikan & diunduh PDF`
          : `Isi Blueprint + Aplikasi + ${templateCountFor(b.slug)} template SOP khas ${b.title}, bisa disesuaikan & diunduh PDF`;

  if (!account) {
    return (
      <div className="section account-page">
        <button type="button" className="back-link" onClick={() => goBack({ name: "detail", slug: b.slug })}>
          ← Kembali
        </button>
        <div style={{ marginTop: 8 }}>
          <span className="eyebrow">Checkout · Akun Kasol</span>
        </div>
        {/* Halaman masuk checkout ikut kolom sempit account-page
            (keputusan pemilik 2026-12-13), sama dengan login
            Blueprint Saya. */}
        <h1 className="sec" style={{ fontSize: "clamp(20px,2.7vw,27px)" }}>
          Masuk dulu, blueprintnya nempel ke akunmu
        </h1>
        <p className="lead" style={{ marginBottom: 26 }}>
          Masuk dengan WA + PIN Akun Kasolmu. Pembelian{" "}
          <b>{b.title}</b> paket {selectedPackageLabel(pkg, b, entry)}{" "}
          nempel ke akun ini — blueprint, favorit, dan progress
          tersimpan, akses terbuka di semua perangkat sesudah
          terverifikasi.
        </p>
        <div className="cols" style={{ marginTop: 0 }}>
          <KasolLogin onAuth={onAuth} go={go} ringkasCheckout />
          <div className="panel">
            <h4>Ringkasan pesanan</h4>
            <p className="sub">{b.title}</p>
            <PaymentOptionButtons
              payment={payment}
              onPayment={setPayment}
              qrisAvailable={qrisAvailable}
              transferAvailable={transferAvailable}
              reachable={payCfg?.reachable ?? false}
            />
            <div className="summary-row">
              <span>Paket</span>
              <b>{selectedPackageLabel(pkg, b, entry)}</b>
            </div>
            <div className="summary-row">
              <span>Isi</span>
              <b>{isi}</b>
            </div>
            <div className="summary-row">
              <span>Harga</span>
              <b
                className={
                  catalogPriceLabel(catalog, entry, selectedPrice, pkg) ===
                  "Gratis"
                    ? "is-free"
                    : selectedPrice !== null
                      ? "summary-price"
                      : undefined
                }
              >
                {catalogPriceLabel(catalog, entry, selectedPrice, pkg)}
              </b>
            </div>
            {uniqueReservationReady && uniqueReservation ? (
              <>
                <div className="summary-row">
                  <span>Kode unik pembayaran</span>
                  <b>+{uniqueCodeLabel(uniqueReservation.uniqueCode)}</b>
                </div>
                <div className="summary-row">
                  <span>Total bayar persis</span>
                  <b className="summary-price">
                    {rupiah(uniqueReservation.payableAmount)}
                  </b>
                </div>
              </>
            ) : (
              <div className="summary-row">
                <span>Total bayar persis</span>
                <b>
                  {uniqueReservationError
                    ? "Belum bisa dimuat"
                    : "Memuat kode unik…"}
                </b>
              </div>
            )}
            {uniqueReservationError && !uniqueReservationReady ? (
              <p className="alert" role="alert" style={{ marginTop: 10 }}>
                {uniqueReservationError}{" "}
                <button
                  type="button"
                  className="legal-link"
                  onClick={() => {
                    setUniqueReservationError("");
                    setUniqueReservationTick((t) => t + 1);
                  }}
                >
                  Coba lagi
                </button>
              </p>
            ) : null}
            <p className="checkout-legal" style={{ marginTop: 12 }}>
              Dengan membuat pesanan, kamu menyetujui{" "}
              <button type="button" className="legal-link" onClick={() => go({ name: "legal", page: "syarat" })}>Syarat &amp; Ketentuan</button>{" "}
              dan{" "}
              <button type="button" className="legal-link" onClick={() => go({ name: "legal", page: "refund" })}>Kebijakan Refund</button>,
              serta memahami{" "}
              <button type="button" className="legal-link" onClick={() => go({ name: "legal", page: "privasi" })}>Kebijakan Privasi</button>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section">
      <button type="button" className="back-link" onClick={() => goBack({ name: "detail", slug: b.slug })}>
        ← Kembali
      </button>
      <div style={{ marginTop: 8 }}>
        <span className="eyebrow">Checkout</span>
      </div>
      <h1 className="sec" style={{ fontSize: "clamp(20px,2.7vw,27px)" }}>
        Selesaikan pembelian
      </h1>
      <div className="flow">
        <span className="fstep on">
          <span className="fdot">1</span>Akun Kasol
        </span>
        <span className="fline" />
        <span className="fstep on">
          <span className="fdot">2</span>Buat pesanan
        </span>
        <span className="fline" />
        <span className="fstep">
          <span className="fdot">3</span>Bayar
        </span>
      </div>
      <form onSubmit={submit} noValidate>
        <div className="cols">
        <div style={{ display: "grid", gap: 18 }}>
          <div className="panel">
            <h4>Akun Kasol terhubung</h4>
            <p className="sub" style={{ marginBottom: 0 }}>
              Pembelian ini dicatat atas <b style={{ color: "var(--ink)" }}>{account.name}</b>{" "}
              · WA {account.whatsappMasked}. Akses belajar terbuka untuk akun
              ini sesudah admin memverifikasi pembayaran.
            </p>
          </div>
          {!catalog.isPending && !canCheckout && (
            <p className="alert" role="alert" style={{ margin: 0 }}>
              {!catalog.data?.reachable
                ? "Harganya lagi belum bisa ditampilkan. Coba lagi sebentar ya."
                : !catalogEntryIsSellable(entry)
                  ? "Blueprint ini belum ditampilkan untuk dijual, jadi checkout belum dibuka."
                  : "Harga paket terpilih belum tersedia. Kembali ke detail untuk memilih paket lain, atau coba lagi nanti."}
            </p>
          )}
          {/* Satu form kode universal: referral / promo / diskon
              dalam satu kolom, sama seperti aplikasi Kasir Solo
              lain. Form promo dan referral terpisah yang lama
              sudah dibuang; kode terpakai tampil sebagai daftar
              dan tetap dikirim terpisah ke server saat create. */}
          <div className="panel">
            <h4>Kode referral / promo / diskon</h4>
            <p className="sub">
              Kode pengundang otomatis terbawa, kode promo/diskon lain
              bisa ditumpuk dan potongannya langsung menyesuaikan
              ringkasan pesanan.
            </p>
            {attribution && !attributionIsOwn && (
              <div className="ref-attribution" role="status">
                <span>
                  Kamu datang dari tautan undangan — kode{" "}
                  <b>{attribution.code}</b> otomatis terbawa, berlaku
                  sampai{" "}
                  {new Date(attribution.expiresAt).toLocaleDateString(
                    "id-ID",
                    { day: "numeric", month: "long", year: "numeric" },
                  )}{" "}
                  (30 hari dari klik terakhir). Diskon 5% untuk pembelian
                  pertamamu; pembelian berikutnya kode ini tetap tercatat
                  untuk pengundangmu.
                </span>
                <div className="ref-choice-row" role="group" aria-label="Pakai kode undangan">
                  <button
                    type="button"
                    aria-pressed={useAttribution && !attributionRejected}
                    className={`ref-choice-btn${useAttribution && !attributionRejected ? " on" : ""}`}
                    onClick={() => {
                      setUseAttribution(true);
                      setAttributionRejected(false);
                      autoAttemptRef.current = "";
                    }}
                  >
                    Pakai kode undangan
                  </button>
                  <button
                    type="button"
                    aria-pressed={!useAttribution}
                    className={`ref-choice-btn${!useAttribution ? " on" : ""}`}
                    onClick={() => {
                      setUseAttribution(false);
                      if (
                        referralApplied?.referralCode.toUpperCase() ===
                        attribution.code
                      ) {
                        setReferralApplied(null);
                      }
                    }}
                  >
                    Tanpa kode undangan
                  </button>
                </div>
                {attributionNote && (
                  <span className="ref-attribution-note">{attributionNote}</span>
                )}
              </div>
            )}
            {attribution && attributionIsOwn && (
              <p className="proof-note ref-own-hint" role="note">
                Tautan yang kamu buka berisi kode referral milikmu sendiri,
                jadi tidak dihitung untuk pesananmu.
              </p>
            )}
            {promoApplied &&
              (referralApplied || (attribution && useAttribution)) && (
                <div className="ref-attribution" role="group" aria-label="Pilihan tumpukan diskon">
                  <span>
                    Promo dan referral bisa ditumpuk. Pilihanmu yang dipakai
                    di pesanan ini:
                  </span>
                  <div className="ref-choice-row">
                    {(
                      [
                        ["both", "Tumpuk promo + referral"],
                        ["promo", "Promo saja"],
                        ["referral", "Referral saja"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={discountChoice === value}
                        className={`ref-choice-btn${discountChoice === value ? " on" : ""}`}
                        onClick={() => chooseDiscount(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            <label className="field-label" htmlFor="kode-universal">
              Kode referral / promo / diskon (opsional)
            </label>
            <div className="promo-row">
              <input
                id="kode-universal"
                className="input promo-input"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.toUpperCase());
                  setCodeError("");
                }}
                onKeyDown={(e) => {
                  /* Enter di kolom kode = Pakai kode, bukan membuat pesanan. */
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitCode();
                  }
                }}
                {...FIELDS.kodeUniversal.code}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="Masukkan kode"
                aria-describedby={codeError ? "kode-universal-error" : undefined}
                aria-invalid={codeError ? true : undefined}
              />
              <button
                type="button"
                className="btn btn-deep promo-apply"
                disabled={!codeInput.trim() || applyCode.isPending || !canCheckout}
                onClick={submitCode}
              >
                {applyCode.isPending ? "Mengecek…" : "Pakai kode"}
              </button>
            </div>
            {account?.referralCode &&
              codeInput.trim() !== "" &&
              codeInput.trim().toUpperCase() ===
                account.referralCode.trim().toUpperCase() && (
                <p className="proof-note ref-own-hint" role="note">
                  Ini kode referral milikmu sendiri — tidak bisa dipakai
                  untuk pesananmu sendiri. Kosongkan saja kolomnya ya.
                </p>
              )}
            {promoApplied && (
              <p className="promo-applied" role="status">
                <span>
                  Promo <b>{promoApplied.promoCode}</b> terpakai ✓ — potongan{" "}
                  <b className="promo-discount-text">
                    −{rupiah(promoApplied.discountAmount)}
                  </b>{" "}
                  dari {rupiah(promoApplied.originalAmount)}.
                </span>
                <button
                  type="button"
                  className="pay-copy promo-remove"
                  disabled={removePromo.isPending}
                  onClick={() => removePromo.mutate()}
                >
                  {removePromo.isPending ? "Mengecek ulang…" : "Hapus promo"}
                </button>
              </p>
            )}
            {referralApplied && (
              <p className="promo-applied" role="status">
                <span>
                  Kode referral <b>{referralApplied.referralCode}</b> terpakai
                  ✓
                  {referralApplied.referralDiscount > 0 ? (
                    <>
                      {" "}— diskon referral 5%{" "}
                      <b className="promo-discount-text">
                        −{rupiah(referralApplied.referralDiscount)}
                      </b>{" "}
                      dari {rupiah(referralApplied.originalAmount)}, total
                      bayar <b>{rupiah(referralApplied.finalAmount)}</b>.
                    </>
                  ) : (
                    <>
                      {" "}— tercatat untuk pengundangmu. Diskon 5% hanya
                      pembelian pertama, jadi harga pesanan ini tidak
                      berubah karena kode referral.
                    </>
                  )}
                </span>
                <button
                  type="button"
                  className="pay-copy promo-remove"
                  onClick={() => {
                    if (
                      attribution &&
                      referralApplied.referralCode.toUpperCase() ===
                        attribution.code
                    ) {
                      setUseAttribution(false);
                    }
                    setReferralApplied(null);
                    setCodeError("");
                  }}
                >
                  Hapus kode
                </button>
              </p>
            )}
            {codeError ? (
              <p
                className="alert"
                role="alert"
                id="kode-universal-error"
                style={{ marginTop: 12 }}
              >
                {codeError}
              </p>
            ) : (
              !promoApplied &&
              !referralApplied && (
                <p className="proof-note">
                  Kosongkan saja kalau tidak punya kode — harga paket tetap
                  seperti di ringkasan.
                </p>
              )
            )}
            <label className="field-label" htmlFor="catatan" style={{ marginTop: 14 }}>
              Catatan (opsional)
            </label>
            <input
              id="catatan"
              className="input"
              style={{ marginBottom: 0 }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              {...FIELDS.createOrder.note}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Mis. sudah punya Akun Kasol"
            />
          </div>
        </div>
        <div className="panel" style={{ position: "sticky", top: 16 }}>
          <h4>Ringkasan pesanan</h4>
          <p className="sub">{b.title}</p>
          <PaymentOptionButtons
            payment={payment}
            onPayment={setPayment}
            qrisAvailable={qrisAvailable}
            transferAvailable={transferAvailable}
            reachable={payCfg?.reachable ?? false}
          />
          <div className="summary-row">
            <span>Paket</span>
            <b>{selectedPackageLabel(pkg, b, entry)}</b>
          </div>
          <div className="summary-row">
            <span>Isi</span>
            <b>{isi}</b>
          </div>
          {referralApplied ? (
            <>
              <div className="summary-row">
                <span>Harga sebelum diskon</span>
                <b>{rupiah(referralApplied.originalAmount)}</b>
              </div>
              {discountChoice !== "referral" && referralApplied.promoDiscount > 0 ? (
                <div className="summary-row">
                  <span>
                    Potongan promo
                    {promoApplied ? ` · ${promoApplied.promoCode}` : ""}
                  </span>
                  <b className="promo-discount-text">
                    −{rupiah(referralApplied.promoDiscount)}
                  </b>
                </div>
              ) : null}
              <div className="summary-row">
                <span>
                  {referralApplied.referralDiscount > 0
                    ? `Diskon referral 5% · ${referralApplied.referralCode}`
                    : `Kode undangan tercatat · ${referralApplied.referralCode}`}
                </span>
                <b className="promo-discount-text">
                  {referralApplied.referralDiscount > 0
                    ? `−${rupiah(referralApplied.referralDiscount)}`
                    : "—"}
                </b>
              </div>
              <div className="summary-row">
                <span>Total bayar</span>
                <b className="summary-price">
                  {rupiah(referralApplied.finalAmount)}
                </b>
              </div>
            </>
          ) : promoApplied ? (
            <>
              <div className="summary-row">
                <span>Harga sebelum diskon</span>
                <b>{rupiah(promoApplied.originalAmount)}</b>
              </div>
              <div className="summary-row">
                <span>Potongan promo · {promoApplied.promoCode}</span>
                <b className="promo-discount-text">
                  −{rupiah(promoApplied.discountAmount)}
                </b>
              </div>
              <div className="summary-row">
                <span>Harga paket</span>
                <b className="summary-price">{rupiah(promoApplied.finalAmount)}</b>
              </div>
            </>
          ) : (
            <div className="summary-row">
              <span>Harga</span>
              <b
                className={
                  catalogPriceLabel(catalog, entry, selectedPrice, pkg) ===
                  "Gratis"
                    ? "is-free"
                    : selectedPrice !== null
                      ? "summary-price"
                      : undefined
                }
              >
                {catalogPriceLabel(catalog, entry, selectedPrice, pkg)}
              </b>
            </div>
          )}

          {uniqueReservationReady && uniqueReservation ? (
            <>
              <div className="summary-row">
                <span>Kode unik pembayaran</span>
                <b>+{uniqueCodeLabel(uniqueReservation.uniqueCode)}</b>
              </div>
              <div className="summary-row">
                <span>Total bayar persis</span>
                <b className="summary-price">
                  {rupiah(uniqueReservation.payableAmount)}
                </b>
              </div>
            </>
          ) : (
            <div className="summary-row">
              <span>Total bayar persis</span>
              <b>
                {uniqueReservationError
                  ? "Belum bisa dimuat"
                  : "Memuat kode unik…"}
              </b>
            </div>
          )}
          {uniqueReservationError && !uniqueReservationReady ? (
            <p className="alert" role="alert" style={{ marginTop: 10 }}>
              {uniqueReservationError}{" "}
              <button
                type="button"
                className="legal-link"
                onClick={() => {
                  setUniqueReservationError("");
                  setUniqueReservationTick((t) => t + 1);
                }}
              >
                Coba lagi
              </button>
            </p>
          ) : null}
          <div className="summary-row">
            <span>Metode bayar</span>
            <b>{payment === "qris" ? "QRIS" : "Transfer bank"}</b>
          </div>
          {pkg !== "blueprint" && !isPackageHidden(entry, "blueprint_app") && (
            <div className="summary-row">
              <span>Lisensi bundle {b.appName}</span>
              <b>Mengikuti ketentuan aplikasi {b.appName}</b>
            </div>
          )}
          {existingOrderReady ? (
            <p className="proof-note" role="status" style={{ marginTop: 10 }}>
              Pesananmu untuk paket ini sudah tercatat dengan total
              persis di atas. Lanjut untuk melihat status dan cara bayarnya.
            </p>
          ) : null}
          {noPaymentAvailable ? (
            <p className="alert" role="alert" style={{ marginTop: 10 }}>
              Metode pembayaran lagi belum tersedia. Pesanan belum
              dibuat — coba lagi sebentar ya.
            </p>
          ) : null}
          {error && (
            <p className="alert" role="alert" style={{ marginTop: 14 }}>
              {error}
            </p>
          )}
          <button
            type="submit"
            className="btn btn-lime"
            style={{ width: "100%", marginTop: 18 }}
            disabled={
              create.isPending || !canCheckout ||
              !uniqueReservationReady || noPaymentAvailable ||
              Boolean(payCfg?.reachable && !paymentAvailable)
            }
          >
            {create.isPending
              ? "Mengirim…"
              : catalog.isPending
                ? "Memuat katalog…"
                : !canCheckout
                  ? "Belum bisa dibeli"
                  : noPaymentAvailable
                    ? "Metode bayar belum tersedia"
                    : !uniqueReservationReady
                      ? "Memuat total bayar persis…"
                      : existingOrderReady
                        ? "Lihat Status Pesanan →"
                        : "Buat Pesanan →"}
          </button>
        </div>
        </div>
        {/* Teks total + legal di bawah ringkasan melebar penuh
            selebar konten checkout, tidak kepotong setengah
            kolom ringkasan (permintaan pemilik 2026-12-15). */}
        <div className="checkout-footnote-full">
          <p className="checkout-legal">
            Dengan membuat pesanan, kamu menyetujui{" "}
            <button
              type="button"
              onClick={() => go({ name: "legal", page: "syarat" })}
            >
              Syarat &amp; Ketentuan
            </button>{" "}
            dan{" "}
            <button
              type="button"
              onClick={() => go({ name: "legal", page: "refund" })}
            >
              Kebijakan Refund
            </button>
            , serta memahami{" "}
            <button
              type="button"
              onClick={() => go({ name: "legal", page: "privasi" })}
            >
              Kebijakan Privasi
            </button>
            .
          </p>
        </div>
      </form>
    </div>
  );
}

/* Tombol smart bukti bayar di kartu Blueprint Saya (keputusan pemilik
   2026-12-11, posisi 2026-12-13): area upload besar di kartu diganti
   satu tombol di blok kiri baris aksi yang label + warnanya berubah
   mengikuti konteks pesanan (Upload bukti bayar / Bukti terkirim /
   Bukti terverifikasi); detail konfirmasi bayar (status, upload/ganti
   bukti) dibuka sebagai modal. Pola tombol smart yang sama dengan
   kaki5 purchase.js. */
function proofSmartState(order: Order): {
  label: string;
  tone: "need" | "sent" | "rejected" | "done";
  aria: string;
} {
  const title = bySlug(order.blueprintSlug).title;
  if (order.status === "terverifikasi") {
    return order.proof
      ? {
          label: "Bukti terverifikasi ✓",
          tone: "done",
          aria: `Lihat detail pembayaran ${title} yang sudah terverifikasi`,
        }
      : {
          label: "Pembayaran terverifikasi ✓",
          tone: "done",
          aria: `Lihat detail pembayaran ${title} yang sudah terverifikasi`,
        };
  }
  if (order.status === "dibatalkan") {
    return order.cancelReason === "kedaluwarsa_otomatis"
      ? {
          label: "Kedaluwarsa — buat pesanan baru",
          tone: "rejected",
          aria: `Lihat detail pesanan ${title} yang kedaluwarsa`,
        }
      : {
          label: "Pesanan dibatalkan",
          tone: "rejected",
          aria: `Lihat detail pesanan ${title} yang dibatalkan`,
        };
  }
  if (order.status === "ditolak") {
    return {
      label: order.proof ? "Upload ulang bukti" : "Upload bukti bayar",
      tone: "rejected",
      aria: `Pesanan ${title} ditolak — buka konfirmasi pembayaran untuk upload bukti baru`,
    };
  }
  return order.proof
    ? {
        label: "Bukti terkirim ✓",
        tone: "sent",
        aria: `Bukti bayar ${title} sudah terkirim — lihat detail konfirmasi pembayaran`,
      }
    : {
        label: "Upload bukti bayar",
        tone: "need",
        aria: `Upload bukti bayar ${title} untuk konfirmasi pembayaran`,
      };
}

/* Chip status + satu baris status ringkas di kartu Blueprint Saya
   (rapikan layout 2026-12-12): chip di kanan judul, baris status di
   atas tombol aksi. Label mengikuti status pesanan nyata; baris
   status menyebut langkah berikutnya tanpa narasi panjang. */
function orderChip(order: Order): {
  label: string;
  tone: "ok" | "wait" | "need" | "off";
  line: string;
} {
  if (order.status === "terverifikasi") {
    return { label: "Akses terbuka", tone: "ok", line: "Pembayaran terverifikasi." };
  }
  if (order.status === "dibatalkan") {
    return order.cancelReason === "kedaluwarsa_otomatis"
      ? {
          label: "Kedaluwarsa",
          tone: "off",
          line: "Kedaluwarsa — buat pesanan baru untuk lanjut.",
        }
      : { label: "Dibatalkan", tone: "off", line: "Pesanan ini sudah dibatalkan." };
  }
  if (order.status === "ditolak") {
    return {
      label: "Ditolak",
      tone: "off",
      line: "Upload bukti baru untuk verifikasi ulang.",
    };
  }
  if (order.status === "menunggu_pembayaran") {
    const payBefore = payBeforeLabel(order.expiresAt);
    return {
      label: "Menunggu pembayaran",
      tone: "need",
      line: order.proof
        ? "Bukti terkirim — menunggu verifikasi admin."
        : payBefore
          ? `Belum ada bukti bayar — ${payBefore.toLowerCase()}.`
          : "Belum ada bukti bayar — upload untuk verifikasi.",
    };
  }
  return {
    label: "Menunggu verifikasi",
    tone: "wait",
    line: order.proof
      ? "Bukti terkirim — menunggu verifikasi admin."
      : "Menunggu verifikasi admin.",
  };
}

function PaymentConfirmModal({
  order,
  accountName,
  token,
  onClose,
}: {
  order: Order;
  accountName: string;
  token: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const b = bySlug(order.blueprintSlug);
  const { entry } = useCatalogEntry(order.blueprintSlug);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [payment, setPayment] = useState<"qris" | "transfer_bank">(
    order.paymentMethod ?? "qris",
  );
  const [copied, setCopied] = useState("");
  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? "" : c)), 2000);
    } catch {
      setCopied("");
    }
  };
  const verified = order.status === "terverifikasi";
  const cancelled = order.status === "dibatalkan";
  /* Metode bayar dipilih sesudah pesanan dibuat (2026-12-15):
     step QRIS/Transfer tampil di modal ini untuk pesanan aktif,
     pilihan disimpan ke pesanan.
     Sebagai gantinya ada tombol Konfirmasi via WhatsApp ke nomor
     admin dari kontak situs (site_content.site.whatsapp lewat aksi
     getPaymentMethods) dengan pesan terisi otomatis dari field
     pesanan yang nyata; tombol disembunyikan sesudah terverifikasi/
     dibatalkan, dan nonaktif jujur bila nomor admin belum ada. */
  const paymentMethods = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.getPaymentMethods({}),
    enabled: !verified && !cancelled,
  });
  const adminWhatsapp = paymentMethods.data?.adminWhatsapp ?? null;
  const waMessage =
    `Halo admin, saya ${accountName} sudah membayar blueprint ${b.title} ` +
    `paket ${packageNameFor(entry, order.package)}` +
    (payableOf(order) !== null
      ? ` sebesar ${rupiah(payableOf(order) as number)}` +
        (order.uniqueCode !== null
          ? ` (termasuk kode unik ${uniqueCodeLabel(order.uniqueCode)})`
          : "")
      : "") +
    `. Kode pesanan: ${order.orderRef}. ` +
    (order.proof || saved
      ? "Bukti bayar sudah saya upload di halaman Blueprint Saya. "
      : "Bukti bayar saya upload di halaman Blueprint Saya. ") +
    "Mohon diverifikasi, terima kasih.";
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);
  const setPaymentMethod = useMutation({
    mutationFn: (method: "qris" | "transfer_bank") =>
      api.setOrderPaymentMethod({
        sessionToken: token,
        orderId: order.id,
        paymentMethod: method,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["state"] }),
    onError: (e) =>
      setError(
        e instanceof Error
          ? e.message
          : "Metode bayar lagi nggak bisa disimpan. Coba lagi sebentar ya.",
      ),
  });
  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Pilih file bukti bayar dulu ya.");
      return api.uploadPaymentProof({
        sessionToken: token,
        orderId: order.id,
        proof: await proofPayload(file),
      });
    },
    onSuccess: () => {
      setFile(null);
      setError("");
      setSaved(true);
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Upload bukti gagal. Coba lagi."),
  });
  return (
    <div className="ws-modal-backdrop pb-safe" onClick={onClose}>
      <div
        className={`ws-modal pay-modal${!verified && !cancelled ? " has-foot" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={`Detail konfirmasi pembayaran ${b.title}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ws-modal-head">
          <span className="eyebrow">Konfirmasi pembayaran</span>
          <button
            type="button"
            className="ws-modal-close tooltip-below"
            aria-label="Tutup detail konfirmasi pembayaran"
            data-tooltip="Tutup"
            autoFocus
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <h4>{b.title}</h4>
        <div className="summary-row">
          <span>Kode pesanan</span>
          <b>{order.orderRef}</b>
        </div>
        <div className="summary-row">
          <span>Paket</span>
          <b>{packageNameFor(entry, order.package)}</b>
        </div>
        {(order.promoDiscount > 0 || order.referralDiscount > 0) &&
        order.amountBeforeDiscount !== null ? (
          <>
            <div className="summary-row">
              <span>Harga sebelum diskon</span>
              <b>{rupiah(order.amountBeforeDiscount)}</b>
            </div>
            {order.promoDiscount > 0 ? (
              <div className="summary-row">
                <span>Potongan promo{order.promoCode ? ` · ${order.promoCode}` : ""}</span>
                <b className="promo-discount-text">−{rupiah(order.promoDiscount)}</b>
              </div>
            ) : null}
            {order.referralDiscount > 0 ? (
              <div className="summary-row">
                <span>
                  Diskon referral 5%
                  {order.referralCode ? ` · ${order.referralCode}` : ""}
                </span>
                <b className="promo-discount-text">
                  −{rupiah(order.referralDiscount)}
                </b>
              </div>
            ) : null}
          </>
        ) : null}
        <div className="summary-row">
          <span>Harga paket</span>
          <b>{order.amount !== null ? rupiah(order.amount) : "Belum terkonfirmasi"}</b>
        </div>
        {order.uniqueCode !== null && (
          <>
            <div className="summary-row">
              <span>Kode unik pembayaran</span>
              <b>
                {uniqueCodeLabel(order.uniqueCode)} (+{rupiah(order.uniqueCode)})
              </b>
            </div>
            <div className="summary-row">
              <span>Total bayar persis</span>
              <b>
                {payableOf(order) !== null
                  ? rupiah(payableOf(order) as number)
                  : "Belum terkonfirmasi"}
              </b>
            </div>
            <div className="summary-row">
              <span>Pengembalian kode unik</span>
              <b>
                {order.uniqueCodeCreditedAt
                  ? `${rupiah(order.uniqueCode)} sudah kembali ke saldo akunmu`
                  : verified
                    ? "Sedang dicatat ke saldo akunmu"
                    : "Kembali ke saldo akun sesudah terverifikasi"}
              </b>
            </div>
          </>
        )}
        {order.bundleApp && order.package !== "blueprint" && !isPackageHidden(entry, "blueprint_app") && (
          <div className="summary-row">
            <span>Bundle aplikasi</span>
            <b>{order.bundleApp} · lisensi mengikuti ketentuan aplikasinya</b>
          </div>
        )}
        <div className="summary-row">
          <span>Metode pembayaran</span>
          <b>
            {order.paymentMethod === "qris"
              ? "QRIS"
              : order.paymentMethod === "transfer_bank"
                ? "Transfer bank"
                : "Belum dipilih"}
          </b>
        </div>
        <div className="summary-row">
          <span>Status</span>
          <b>{statusLabel(order.status, order.cancelReason)}</b>
        </div>
        {!verified && !cancelled && payBeforeLabel(order.expiresAt) && (
          <div className="summary-row">
            <span>Batas bayar</span>
            <b>{payBeforeLabel(order.expiresAt)}</b>
          </div>
        )}
        <div className="summary-row">
          <span>Diajukan</span>
          <b>
            {new Date(order.createdAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </b>
        </div>
        {!verified && !cancelled ? (
          <div style={{ marginTop: 16 }}>
            <PaymentMethodStep
              payment={payment}
              onPayment={(method) => {
                setPayment(method);
                setPaymentMethod.mutate(method);
              }}
              payCfg={paymentMethods.data}
              paymentMethods={paymentMethods}
              copyText={copyText}
              copied={copied}
            />
          </div>
        ) : null}
        <span className="field-label" style={{ marginTop: 16 }}>
          Bukti bayar
        </span>
        {verified || cancelled ? (
          order.proof ? (
            <p className="proof-status">
              {verified ? "Bukti bayar terverifikasi ✓" : "Bukti bayar tersimpan"} ·{" "}
              {order.proof.fileName}
              {order.proof.url ? (
                <>
                  {" "}·{" "}
                  <a href={order.proof.url} target="_blank" rel="noreferrer">
                    Lihat bukti
                  </a>
                </>
              ) : null}
            </p>
          ) : (
            <p className="proof-status">
              {verified
                ? "Pembayaran pesanan ini sudah terverifikasi admin."
                : order.cancelReason === "kedaluwarsa_otomatis"
                  ? "Pesanan ini kedaluwarsa — buat pesanan baru ya."
                  : "Pesanan ini sudah dibatalkan."}
            </p>
          )
        ) : (
          <>
            <ProofUpload
              id={`bukti-${order.id}`}
              file={file}
              onChange={(f) => {
                setFile(f);
                setSaved(false);
              }}
              existing={order.proof}
              compact
            />
            {order.status === "ditolak" && !file && (
              <p className="proof-note">
                Pesanan ini ditolak admin. Upload bukti bayar baru — pesanan
                kembali menunggu verifikasi sesudah bukti masuk.
              </p>
            )}
            {!order.proof && !file && order.status !== "ditolak" && (
              <p className="proof-note">
                Pesanan ini belum ada bukti bayarnya. Upload screenshot struk{" "}
                {order.paymentMethod === "qris" ? "QRIS" : "transfer"}-mu biar
                admin bisa memverifikasinya.
              </p>
            )}
              {saved && !file && (
              <p className="proof-status" role="status">
                Bukti bayar tersimpan ✓ — menunggu verifikasi admin.
              </p>
            )}
            {error && (
              <p className="alert" role="alert" style={{ marginTop: 10 }}>
                {error}
              </p>
            )}
          </>
        )}
        {!verified && !cancelled && (
          <div className="pay-modal-foot">
            {adminWhatsapp ? (
              <a
                className="btn btn-wa"
                href={`https://wa.me/${adminWhatsapp}?text=${encodeURIComponent(waMessage)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Konfirmasi pembayaran ${b.title} via WhatsApp ke admin`}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.034 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.002.547 1.998.9 3.01l-.586 2.135 2.335-.612a11.854 11.854 0 0 0 10.683 2.09h.005c6.554 0 11.89-5.336 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                </svg>
                Konfirmasi via WhatsApp
              </a>
            ) : (
              <>
                <button type="button" className="btn btn-wa" disabled>
                  Konfirmasi via WhatsApp
                </button>
                <p className="proof-note" aria-live="polite">
                  {paymentMethods.isPending
                    ? "Memuat nomor WhatsApp admin…"
                    : "Nomor WhatsApp admin belum tersedia — bukti bayarmu tetap bisa diupload di sini untuk diverifikasi admin."}
                </p>
              </>
            )}
            {/* Tanpa tombol Tutup bawah (keputusan pemilik 2026-12-12):
                menutup modal lewat × di header, ketuk latar, atau Esc.
                Footer sticky: tombol WhatsApp (dan Kirim bukti bayar
                saat ada file) selalu terlihat utuh di bawah area
                scroll modal, tidak terpotong tepi bawah. */}
            {file && (
              <button
                type="button"
                className="btn btn-deep btn-sm pay-upload-btn"
                disabled={upload.isPending}
                onClick={() => upload.mutate()}
              >
                {upload.isPending
                  ? "Mengupload…"
                  : order.proof
                    ? "Simpan bukti baru"
                    : "Kirim bukti bayar"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* Kartu program referral di dashboard Blueprint Saya (keputusan
   pemilik 2026-12-13): diskon pemakai kode 5% pembelian pertama;
   fee mitra bertingkat per bulan kalender dari item terverifikasi
   bulan itu — Bronze 1–10 item 8%, Silver 11–50 item 10%, Gold
   51+ item 15% — persen tier final berlaku ke semua item bulan
   itu, tier reset tiap bulan, cap Rp300.000 per item, pencairan
   mitra maksimal tanggal 7 bulan berikutnya. Pengguna biasa yang
   belum jadi mitra fee-nya 8% tetap, cap sama, pencairan maksimal
   tanggal 14 bulan berikutnya. Minimal pencairan Rp100.000, kode
   sendiri tidak bisa dipakai (ditegakkan server). Kode referral selalu tampil
   dan mudah disalin; angka penjualan/fee hanya tampil bila server
   sudah membacanya dari Control (statsAvailable) — selain itu
   kartunya jujur menyatakan datanya belum terbaca, bukan nol. */
const REFERRAL_TIER_ROWS = [
  { tier: 1, name: "Bronze", range: "1–10 item/bulan", pct: 8 },
  { tier: 2, name: "Silver", range: "11–50 item/bulan", pct: 10 },
  { tier: 3, name: "Gold", range: "51+ item/bulan", pct: 15 },
] as const;

function ReferralCard({
  referral,
}: {
  referral: NonNullable<State["referral"]>;
}) {
  /* Dashboard mitra di tab Referral yang sudah ada (keputusan
     pemilik 2026-12-14, bukan tab dobel): kode + tautan berkode,
     status mitra/pengguna biasa, tier bulan berjalan, item bulan
     ini + sisa ke tier berikut, fee bulan ini + siap cair,
     riwayat item. Semua angka dari agregat server
     (referral_stats); belum terbaca tampil — jujur, tidak
     dikarang. Pencairan tetap di portal mitra, tanpa tombol cair
     di sini. */
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  /* Kode akun ini: dari ringkasan referral bila sudah termuat, bila
     kosong diambil dari server (agregat yang sama lewat
     api.getMyReferralCode). Tautan dashboard tidak pernah polos:
     belum ada kode = memuat/gagal + coba lagi, tanpa tombol bagikan. */
  const [ownCode, setOwnCode] = useState<string>(
    referral.code.trim() ? referral.code.trim() : "",
  );
  const [codeState, setCodeState] = useState<"ready" | "loading" | "error">(
    referral.code.trim() ? "ready" : "loading",
  );
  const [codeAttempt, setCodeAttempt] = useState(0);
  useEffect(() => {
    if (referral.code.trim()) {
      setOwnCode(referral.code.trim());
      setCodeState("ready");
    }
  }, [referral.code]);
  useEffect(() => {
    if (ownCode) return;
    let cancelled = false;
    setCodeState("loading");
    api
      .getMyReferralCode()
      .then((code) => {
        if (cancelled) return;
        setOwnCode(code);
        setCodeState("ready");
      })
      .catch(() => {
        if (!cancelled) setCodeState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [ownCode, codeAttempt]);
  const copy = async (kind: "code" | "link", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2500);
    } catch {
      setCopied(null);
    }
  };
  const hasCode = ownCode.length > 0;
  const link = hasCode
    ? `${PUBLIC_SITE_URL}/?ref=${encodeURIComponent(ownCode)}`
    : null;
  const shareLink = async () => {
    if (!link) return;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Ide Bisnis by KasirSolo",
          text: "Lihat blueprint bisnis siap pakai di Ide Bisnis KasirSolo:",
          url: link,
        });
        return;
      } catch {
        /* dibatalkan pengguna — jatuh ke salin tautan */
      }
    }
    void copy("link", link);
  };
  const sales = referral.verifiedSales;
  const monthItems = referral.monthItems;
  const isMitra = referral.isMitra;
  const tierName =
    referral.tierName ??
    (referral.tier === 3
      ? "Gold"
      : referral.tier === 2
        ? "Silver"
        : referral.tier === 1
          ? "Bronze"
          : null);
  const tierStart = referral.tier === 3 ? 51 : referral.tier === 2 ? 11 : 0;
  const progressPct =
    isMitra &&
    monthItems !== null &&
    referral.nextTierAt !== null &&
    referral.nextTierAt > tierStart
      ? Math.min(
          100,
          Math.round(
            ((monthItems - tierStart) / (referral.nextTierAt - tierStart)) *
              100,
          ),
        )
      : null;
  const itemsToNextTier =
    isMitra && monthItems !== null && referral.nextTierAt !== null
      ? Math.max(0, referral.nextTierAt - monthItems)
      : null;
  const readyForPayout =
    referral.feeReady !== null && referral.feeReady >= referral.payoutMin;
  const payoutDay = isMitra ? 7 : 14;
  const payoutDueLabel = referral.payoutDueDate
    ? new Date(`${referral.payoutDueDate}T00:00:00`).toLocaleDateString(
        "id-ID",
        { day: "numeric", month: "long", year: "numeric" },
      )
    : null;
  const history = referral.history;
  return (
    <section className="ref-card" aria-label="Dashboard mitra dan referral saya">
      <div className="ref-head">
        <span className="ref-head-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="19" y1="5" x2="5" y2="19" />
            <circle cx="6.5" cy="6.5" r="2.5" />
            <circle cx="17.5" cy="17.5" r="2.5" />
          </svg>
        </span>
        <h4>Dashboard Mitra</h4>
        <span className={`ref-status-badge${isMitra ? " mitra" : ""}`}>
          {isMitra === null
            ? "Status mitra —"
            : isMitra
              ? "Mitra KasirSolo"
              : "Pengguna biasa · fee 8% tetap"}
        </span>
        {referral.statsAvailable && tierName !== null ? (
          <span className="ref-tier-badge">
            Tier {tierName}
            {referral.tierPct !== null ? ` · Fee ${referral.tierPct}%` : ""}
          </span>
        ) : (
          <span className="ref-tier-badge">Fee 8% · 10% · 15%</span>
        )}
      </div>
      <p className="ref-lead">
        Bagikan blueprint dengan kodemu — pembeli dapat diskon 5% untuk
        pembelian pertamanya, dan setiap item terverifikasi yang memakai
        kodemu menghasilkan fee untukmu.
      </p>
      {hasCode && link ? (
        <>
          <div className="ref-code-row">
            <span className="ref-code" aria-label={`Kode referral kamu ${ownCode}`}>
              {ownCode}
            </span>
            <div className="ref-code-actions">
              <button
                type="button"
                className="btn btn-deep btn-sm"
                onClick={() => void copy("code", ownCode)}
              >
                {copied === "code" ? "Kode tersalin ✓" : "Salin kode"}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void copy("link", link)}
              >
                {copied === "link" ? "Tautan tersalin ✓" : "Salin tautan referral"}
              </button>
              <button
                type="button"
                className="btn btn-lime btn-sm"
                onClick={() => void shareLink()}
              >
                Bagikan tautan
              </button>
            </div>
          </div>
          <div className="ref-share-row">
            <span className="ref-share-link">{link}</span>
          </div>
        </>
      ) : (
        <div className="ref-unavailable" role="note">
          {codeState === "error" ? (
            <>
              <b>Kode referral akunmu lagi gagal dimuat.</b>
              <p>
                Tautan berbagimu harus membawa kodemu sendiri, jadi
                belum bisa dibagikan atau disalin sekarang — kami tidak
                mengarang kode dan tidak membagikan tautan tanpa kode
                untuk akun yang sudah masuk.
              </p>
              <button
                type="button"
                className="btn btn-deep btn-sm"
                onClick={() => setCodeAttempt((n) => n + 1)}
              >
                Coba lagi
              </button>
            </>
          ) : (
            <>
              <b>Mengambil kode referral akunmu…</b>
              <p>
                Sebentar ya — tautan berbagimu tampil begitu kodemu
                terbaca dari server.
              </p>
            </>
          )}
        </div>
      )}
      <div className="ref-tiers" role="list" aria-label="Tingkatan fee referral">
        {REFERRAL_TIER_ROWS.map((row) => (
          <div
            key={row.tier}
            role="listitem"
            className={`ref-tier${
              referral.statsAvailable && referral.tier === row.tier
                ? " active"
                : ""
            }`}
          >
            <span className="ref-tier-name">
              {row.name}
              {referral.statsAvailable && referral.tier === row.tier
                ? " · tier kamu"
                : ""}
            </span>
            <b className="ref-tier-pct">{row.pct}%</b>
            <span className="ref-tier-range">{row.range} terverifikasi</span>
          </div>
        ))}
      </div>
      {isMitra === false && (
        <p className="ref-note">
          Kamu pengguna biasa: fee-mu Bronze 8% tetap, berapa pun item
          terverifikasi bulan ini. Tier Silver 10% dan Gold 15% khusus
          mitra.
        </p>
      )}
      {progressPct !== null && monthItems !== null && referral.nextTierAt !== null ? (
        <div className="ref-progress">
          <div className="ref-progress-row">
            <span>
              {monthItems} dari {referral.nextTierAt} item bulan ini
              menuju tier berikutnya
            </span>
            <b>{progressPct}%</b>
          </div>
          <div
            className="bar"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progress menuju tier berikutnya ${progressPct} persen`}
          >
            <i style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      ) : isMitra && tierName === "Gold" ? (
        <p className="ref-note">
          Kamu di tier Gold bulan ini — tier tertinggi. Persen tier final
          berlaku ke semua item terverifikasi bulan ini.
        </p>
      ) : (
        <p className="ref-note">
          Tier bulan ini ditentukan item terverifikasi bulan berjalan;
          persen tier finalnya berlaku ke semua item bulan ini.
        </p>
      )}
      <div className="ref-stats">
        <div className="ref-stat">
          <span>Item terverifikasi bulan ini</span>
          <b>{monthItems !== null ? monthItems : "—"}</b>
        </div>
        <div className="ref-stat">
          <span>Sisa ke tier berikut</span>
          <b>
            {isMitra === false
              ? "— khusus mitra"
              : tierName === "Gold"
                ? "Tier tertinggi"
                : itemsToNextTier !== null
                  ? `${itemsToNextTier} item lagi`
                  : "—"}
          </b>
        </div>
        <div className="ref-stat">
          <span>Fee bulan ini</span>
          <b>
            {referral.feeThisMonth !== null
              ? rupiah(referral.feeThisMonth)
              : "—"}
          </b>
        </div>
        <div className="ref-stat">
          <span>Item terverifikasi total</span>
          <b>{sales !== null ? sales : "—"}</b>
        </div>
        <div className="ref-stat">
          <span>Fee terkumpul total</span>
          <b>{referral.feeAccrued !== null ? rupiah(referral.feeAccrued) : "—"}</b>
        </div>
        <div className="ref-stat">
          <span>Fee belum siap cair</span>
          <b>{referral.feePending !== null ? rupiah(referral.feePending) : "—"}</b>
        </div>
      </div>
      <div className="ref-fee-hero">
        <span>Total fee siap cair</span>
        <b className="ref-fee-value">
          {referral.feeReady !== null ? rupiah(referral.feeReady) : "—"}
        </b>
        <p>
          {referral.feeReady === null
            ? "Rincian fee siap cair lagi belum bisa ditampilkan — kosongnya angka ini bukan berarti nol."
            : readyForPayout
              ? `Sudah mencapai minimal pencairan ${rupiah(referral.payoutMin)} — ajukan dari portal mitra, cair maksimal tanggal ${payoutDay} bulan berikutnya${payoutDueLabel ? ` (jadwalmu ${payoutDueLabel})` : ""}.`
              : `Pencairan diajukan dari portal mitra bila fee siap sudah mencapai minimal ${rupiah(referral.payoutMin)}, cair maksimal tanggal ${payoutDay} bulan berikutnya${payoutDueLabel ? ` (jadwalmu ${payoutDueLabel})` : ""}.`}
        </p>
      </div>
      {!referral.statsAvailable && (
        <div className="ref-unavailable" role="note">
          <b>Angka item &amp; fee referralmu lagi belum bisa ditampilkan.</b>
          <p>
            Jumlah item, tier kamu saat ini, dan fee-mu akan tampil di
            sini — kosongnya angka ini bukan berarti nol. Kodemu tetap
            aktif: pembelian terverifikasi lewat kodemu tetap tercatat
            dan fee-nya tetap dihitung untukmu.
          </p>
        </div>
      )}
      <div className="ref-history">
        <h5>Riwayat item terverifikasi</h5>
        {history === null ? (
          <p className="ref-note" style={{ marginTop: 0 }}>
            Riwayat item lagi belum bisa ditampilkan.
          </p>
        ) : history.length === 0 ? (
          <p className="ref-note" style={{ marginTop: 0 }}>
            Belum ada item terverifikasi yang memakai kodemu. Bagikan
            tautan berkodemu untuk mulai.
          </p>
        ) : (
          <ul className="ref-history-list">
            {history.slice(0, 10).map((item, i) => (
              <li key={`${item.orderRef ?? "item"}-${item.verifiedAt ?? i}`}>
                <span>
                  {item.verifiedAt
                    ? new Date(item.verifiedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "—"}
                  {item.appType ? ` · ${item.appType}` : ""}
                  {item.orderRef ? ` · ${item.orderRef}` : ""}
                </span>
                {item.isTest && <span className="ref-history-test">TES</span>}
                <b>
                  {item.itemPrice !== null ? rupiah(item.itemPrice) : "—"}
                </b>
              </li>
            ))}
          </ul>
        )}
        {history !== null && history.length > 10 && (
          <p className="ref-note">
            Menampilkan 10 item terakhir dari {history.length} item
            terverifikasi.
          </p>
        )}
      </div>
      {isMitra === false && (
        <div className="ref-mitra-cta">
          <b>Belum jadi mitra?</b>
          <p>
            Dashboard referral ini tetap jalan untukmu dengan fee 8%
            tetap. Jadi mitra membuka tier Silver 10% (11–50 item
            terverifikasi per bulan) dan Gold 15% (51+ item), plus
            jadwal cair lebih awal: maksimal tanggal 7 bulan berikutnya,
            dibanding tanggal 14 untuk pengguna biasa. Pendaftaran mitra
            lewat portal mitra KasirSolo — tanya admin dulu kalau mau
            dibantu arahnya.
          </p>
          <AskAdminWhatsapp />
        </div>
      )}
      <ul className="ref-rules">
        <li>Pembeli yang memakai kodemu dapat diskon 5% pembelian pertama.</li>
        <li>
          Tier mitra dihitung ulang tiap bulan dari item terverifikasi bulan
          itu; persen tier final berlaku ke semua item bulan tersebut.
          Pengguna biasa Bronze 8% tetap.
        </li>
        <li>Fee maksimal {rupiah(referral.feeCap)} per item.</li>
        <li>
          Pencairan dari portal mitra, minimal {rupiah(referral.payoutMin)},
          maksimal tanggal 7 bulan berikutnya untuk mitra dan tanggal 14
          untuk pengguna biasa.
        </li>
        <li>Kode referral tidak bisa dipakai untuk pesananmu sendiri.</li>
      </ul>
    </section>
  );
}

function PercentIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="19" y1="5" x2="5" y2="19" />
      <circle cx="6.5" cy="6.5" r="2.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}

function OrdersAlertIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

/* Avatar Akun Kasol: foto profil dari global_identities.avatar_url
   (bucket avatars, disinkronkan server dari RPC account_my_profile)
   bila ada; belum ada foto / foto gagal dimuat → fallback inisial
   nama. Kegagalan diikat ke URL-nya supaya foto baru hasil sinkron
   berkala tetap dicoba tampil. */
function AccountAvatar({ account }: { account: Account }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const initial = account.name.trim().charAt(0).toUpperCase() || "A";
  return (
    <span className="account-avatar" aria-hidden="true">
      {account.avatarUrl && failedUrl !== account.avatarUrl ? (
        <img
          src={account.avatarUrl}
          alt=""
          loading="lazy"
          draggable={false}
          onError={() => setFailedUrl(account.avatarUrl)}
        />
      ) : (
        initial
      )}
    </span>
  );
}

function Mine({
  go,
  account,
  token,
  onAuth,
  orders,
  ordersError,
  ordersErrorKind,
  onRetryOrders,
  progress,
  worksheet,
  favoriteSlugs,
  onToggleFavorite,
  referral,
  accountBalance,
}: {
  go: (v: View) => void;
  account: Account | null;
  token: string;
  onAuth: (token: string) => void;
  orders: Order[];
  ordersError: string | null;
  ordersErrorKind: State["ordersErrorKind"];
  onRetryOrders: () => Promise<unknown>;
  progress: State["progress"];
  worksheet: State["worksheet"];
  favoriteSlugs: string[];
  onToggleFavorite: (slug: string) => void;
  referral: State["referral"];
  accountBalance: State["accountBalance"];
}) {
  const queryClient = useQueryClient();
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  /* Tab kategori Blueprint Saya (keputusan pemilik 2026-12-12):
     Blueprint Milikku / Favorit / Referral — satu kategori tampil
     sekali waktu, hitungan tiap kategori jadi lencana di tabnya. */
  const [mineTab, setMineTabState] = useState<
    "milikku" | "favorit" | "referral"
  >(pageStateCache.mineTab);
  const setMineTab = (next: "milikku" | "favorit" | "referral") => {
    pageStateCache.mineTab = next;
    setMineTabState(next);
  };
  /* Pesanan yang detail konfirmasi bayarnya sedang dibuka (modal). */
  const [payOrderId, setPayOrderId] = useState<string | null>(null);
  const payOrder = orders.find((o) => o.id === payOrderId) ?? null;
  /* Overlay pesanan belum terbaca (keputusan pemilik 2026-12-13):
     kegagalan membaca pesanan dari server tampil sebagai overlay
     di atas Blueprint Saya, bukan hanya bar peringatan inline.
     Ditutup pengguna = tidak muncul lagi untuk kegagalan yang
     sama (polling 30 detik tidak membukanya ulang); begitu data
     pulih overlay hilang sendiri, dan kegagalan berikutnya
     sesudah pulih menampilkannya lagi. Bar inline tetap ada
     sesudah overlay ditutup supaya statusnya tidak tersembunyi. */
  const ordersErrorKey =
    ordersError && orders.length === 0
      ? `${ordersErrorKind ?? "other"}:${ordersError}`
      : null;
  const [dismissedOrdersErrorKey, setDismissedOrdersErrorKey] = useState<
    string | null
  >(null);
  const showOrdersOverlay =
    ordersErrorKey !== null && dismissedOrdersErrorKey !== ordersErrorKey;
  /* Data pulih = episode kegagalan selesai: lupakan penutupan
     overlay, supaya kegagalan yang sama di kemudian hari
     menampilkannya lagi. */
  useEffect(() => {
    if (ordersErrorKey === null && dismissedOrdersErrorKey !== null) {
      setDismissedOrdersErrorKey(null);
    }
  }, [ordersErrorKey, dismissedOrdersErrorKey]);
  const [retryingOrders, setRetryingOrders] = useState(false);
  const retryOrders = async () => {
    if (retryingOrders) return;
    setRetryingOrders(true);
    try {
      await onRetryOrders();
    } finally {
      setRetryingOrders(false);
    }
  };
  useEffect(() => {
    if (!showOrdersOverlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDismissedOrdersErrorKey(ordersErrorKey);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [showOrdersOverlay, ordersErrorKey]);
  const logout = useMutation({
    mutationFn: () => api.logoutAccount({ sessionToken: token }),
    onSuccess: () => {
      onAuth("");
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: () => {
      onAuth("");
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
  });
  const owned = new Set(orders.map((o) => o.blueprintSlug));
  const rec = BLUEPRINTS.find((b) => !owned.has(b.slug));
  /* Kartu rekomendasi/ide pendamping bagian sendiri (keputusan
     pemilik 2026-12-13): tidak lagi tercampur di grid Blueprint
     Milikku, selalu selebar kolom di bawah daftar milikmu. */
  const recCard = rec ? (
    <article className="dash-card dash-rec">
      <div className="dash-head">
        <img className="thumb" src={blueprintImg(rec, 400)} alt={rec.imgAlt} loading="lazy" draggable={false} />
        <h4>{rec.title}</h4>
        {isFreeBlueprint(
          catalog.data?.entries.find((e) => e.websiteSlug === rec.slug) ?? null,
        ) ? (
          <span className="dash-chip free">Gratis</span>
        ) : (
          <span className="dash-chip wait">Ide pendamping</span>
        )}
      </div>
      <p className="dash-tagline">{rec.tagline}</p>
      <div className="dash-actions">
        <button
          type="button"
          className="btn btn-mine-primary dash-primary"
          onClick={() => go({ name: "detail", slug: rec.slug })}
        >
          Lihat Blueprint
        </button>
      </div>
    </article>
  ) : null;

  if (!account) {
    /* Halaman login hanya kartu Masuk/Daftar terpusat (keputusan
       pemilik 2026-12-13): tanpa judul/deskripsi halaman dan
       tanpa kartu info; header/footer/Asisten disembunyikan di
       akar aplikasi. Tab Daftar tetap nama/WA/PIN/ulangi PIN +
       tautan legal di dalam kartu. */
    return (
      <div className="login-only-page">
        <KasolLogin onAuth={onAuth} go={go} narasiTertukar />
      </div>
    );
  }

  return (
    <div className="section account-page mine-dash">
      {/* Rombak dashboard Blueprint Saya (keputusan pemilik
          2026-12-13): kepala ringkas satu baris — avatar, sapaan,
          nomor WA, tombol Keluar outline — bukan lagi eyebrow +
          judul besar + bar akun full area bertumpuk. Di bawahnya
          rel kiri sticky (ringkasan, tab vertikal, rekomendasi
          terpisah) dan daftar isi di kolom utama; di HP relnya
          melebur jadi urutan ringkasan → tab sebaris → isi →
          rekomendasi. */}
      <header className="mine-head">
        <AccountAvatar account={account} />
        <div className="mine-head-text">
          <h3>Halo, {account.name.split(/\s+/)[0]} — lanjut belajar yuk</h3>
          <p>
            {account.name} · WA {account.whatsappMasked} · Akun Kasol terhubung
          </p>
        </div>
        <button
          type="button"
          className="btn btn-mine-logout btn-sm"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          {logout.isPending ? "Keluar…" : "Keluar"}
        </button>
      </header>
      <div className="mine-layout">
        <aside className="mine-rail" aria-label="Ringkasan dan kategori blueprint saya">
        {/* Ringkasan sekilas (rapikan 2026-12-12): angka nyata dari
            pesanan + favorit akun ini; bila pesanan belum terbaca,
            angkanya "—", bukan nol karangan. */}
        <div className="mine-summary" aria-label="Ringkasan blueprint saya">
          <div className="mine-stat">
            <b>
              {ordersError && orders.length === 0
                ? "—"
                : new Set(
                    orders
                      .filter((o) => o.status === "terverifikasi")
                      .map((o) => o.blueprintSlug),
                  ).size}
            </b>
            <span>Blueprint dimiliki</span>
          </div>
          <div className="mine-stat">
            <b>
              {ordersError && orders.length === 0
                ? "—"
                : orders.filter(
                    (o) =>
                      o.status === "menunggu_pembayaran" ||
                      o.status === "menunggu_verifikasi",
                  ).length}
            </b>
            <span>Menunggu verifikasi</span>
          </div>
          <div className="mine-stat">
            <b>{favoriteSlugs.length}</b>
            <span>Favorit tersimpan</span>
          </div>
          <div className="mine-stat">
            <b>{accountBalance !== null ? rupiah(accountBalance) : "—"}</b>
            <span>Saldo akun</span>
          </div>
        </div>
        {/* Tab kategori (keputusan pemilik 2026-12-12): Blueprint
            Milikku, Favorit, Referral. Komponen custom pola tab
            detail — ikon + label + lencana hitungan; di HP tiga tab
            tetap sebaris membagi lebar sama rata. */}
        <div className="mine-tabs" role="tablist" aria-label="Kategori blueprint saya">
          {(
            [
              {
                id: "milikku",
                label: "Blueprint Milikku",
                icon: <BookIcon />,
                count:
                  ordersError && orders.length === 0 ? null : orders.length,
              },
              {
                id: "favorit",
                label: "Favorit",
                icon: <HeartIcon filled={mineTab === "favorit"} />,
                count: favoriteSlugs.length,
              },
              {
                id: "referral",
                label: "Referral",
                icon: <PercentIcon />,
                count: null,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`mine-tab-${tab.id}`}
              aria-selected={mineTab === tab.id}
              aria-controls={`mine-panel-${tab.id}`}
              className={`mine-tab${mineTab === tab.id ? " on" : ""}`}
              onClick={() => setMineTab(tab.id)}
            >
              <span className="mine-tab-icon" aria-hidden="true">
                {tab.icon}
              </span>
              <span className="mine-tab-label">{tab.label}</span>
              {tab.count !== null && (
                <span className="mine-tab-count">{tab.count}</span>
              )}
            </button>
          ))}
        </div>
        {rec && (
          <section className="mine-rec-section" aria-labelledby="mine-rec-title">
            <div className="mine-rec-head">
              <h4 id="mine-rec-title">Rekomendasi ide pendamping</h4>
              <p>Belum kamu miliki — satu pilihan lain dari katalog untuk kamu pertimbangkan.</p>
            </div>
            {recCard}
          </section>
        )}
        </aside>
        <div className="mine-main">
      {ordersError && (
        <div className="alert orders-alert" role="alert">
          <p>
            {ordersError} Akses belajar tetap terkunci sampai status pesananmu
            terbaca terverifikasi.
          </p>
          {ordersErrorKind === "relogin" ? (
            <button
              type="button"
              className="btn btn-mine-logout btn-sm"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              {logout.isPending ? "Keluar…" : "Keluar & masuk lagi"}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-mine-ghost btn-sm"
              disabled={retryingOrders}
              onClick={() => void retryOrders()}
            >
              {retryingOrders ? "Mencoba lagi…" : "Coba lagi"}
            </button>
          )}
        </div>
      )}
      {showOrdersOverlay && ordersError && (
        <div
          className="ws-modal-backdrop pb-safe"
          onClick={() => setDismissedOrdersErrorKey(ordersErrorKey)}
        >
          <div
            className="ws-modal orders-overlay"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="orders-overlay-title"
            aria-describedby="orders-overlay-desc"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ws-modal-head">
              <span className="eyebrow">Blueprint Saya</span>
              <button
                type="button"
                className="ws-modal-close tooltip-below"
                aria-label="Tutup pemberitahuan pesanan"
                data-tooltip="Tutup"
                onClick={() => setDismissedOrdersErrorKey(ordersErrorKey)}
              >
                ×
              </button>
            </div>
            <div className="orders-overlay-body">
              <span className="orders-overlay-icon" aria-hidden="true">
                <OrdersAlertIcon />
              </span>
              <h4 id="orders-overlay-title">
                {ordersErrorKind === "relogin"
                  ? "Sesi masukmu perlu diperbarui"
                  : "Pesananmu belum bisa ditampilkan"}
              </h4>
              <p id="orders-overlay-desc" className="ws-modal-status">
                {ordersError} Akses belajar tetap terkunci sampai status
                pesananmu terbaca terverifikasi — favorit dan katalog tetap
                bisa kamu buka.
              </p>
              <div className="orders-overlay-actions">
                {ordersErrorKind === "relogin" ? (
                  <button
                    type="button"
                    className="btn btn-mine-logout"
                    disabled={logout.isPending}
                    onClick={() => logout.mutate()}
                  >
                    {logout.isPending ? "Keluar…" : "Keluar & masuk lagi"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-mine-primary"
                    disabled={retryingOrders}
                    onClick={() => void retryOrders()}
                  >
                    {retryingOrders && (
                      <span className="orders-overlay-spinner" aria-hidden="true" />
                    )}
                    {retryingOrders ? "Mencoba lagi…" : "Coba lagi"}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-mine-ghost"
                  onClick={() => {
                    setDismissedOrdersErrorKey(ordersErrorKey);
                    go({ name: "catalog" });
                  }}
                >
                  Jelajahi Katalog
                </button>
              </div>
              <button
                type="button"
                className="orders-overlay-dismiss"
                onClick={() => setDismissedOrdersErrorKey(ordersErrorKey)}
              >
                Nanti saja, lihat halaman ini
              </button>
            </div>
          </div>
        </div>
      )}
      {mineTab === "milikku" && (
      <section
        className="mine-section"
        role="tabpanel"
        id="mine-panel-milikku"
        aria-labelledby="mine-tab-milikku"
      >
      {orders.length === 0 && ordersError ? (
        <div className="mine-empty">
          <p>
            <b>Daftar blueprintmu lagi belum bisa ditampilkan.</b> Coba
            lagi sebentar lagi ya.
          </p>
          <div className="mine-empty-actions">
            <button
              type="button"
              className="btn btn-mine-primary btn-sm"
              disabled={retryingOrders}
              onClick={() => void retryOrders()}
            >
              {retryingOrders ? "Mencoba lagi…" : "Coba lagi"}
            </button>
            <button type="button" className="btn btn-mine-ghost btn-sm" onClick={() => go({ name: "catalog" })}>
              Jelajahi Katalog
            </button>
          </div>
        </div>
      ) : orders.length === 0 ? (
        <div className="mine-empty">
          <p>
            <b>Belum ada blueprint.</b> Jelajahi katalog, baca preview{" "}
            <span className="free-text">gratis</span> bab 1–2, dan ajukan
            pembelian blueprint yang cocok
            dengan modalmu.
          </p>
          <button type="button" className="btn btn-mine-ghost btn-sm" onClick={() => go({ name: "catalog" })}>
            Jelajahi Katalog
          </button>
        </div>
      ) : (
        <div className="mine-grid mine-grid-owned">
          {orders.map((o) => {
            const b = bySlug(o.blueprintSlug);
            const pct = progressPct(b, progress, worksheet);
            const chapter = currentChapterNumber(b, progress, worksheet);
            const chip = orderChip(o);
            const smart = proofSmartState(o);
            const hasTemplate = isTemplatePkg(o.package);
            return (
              <article key={o.id} className="dash-card">
                <div className="dash-head">
                  <img className="thumb" src={blueprintImg(b, 400)} alt={b.imgAlt} loading="lazy" draggable={false} />
                  <h4>{b.title}</h4>
                  <span className={`dash-chip ${chip.tone}`}>{chip.label}</span>
                </div>
                <div className="dash-meta">
                  <span className="dash-pkg">
                    {packageNameFor(
                      catalog.data?.entries.find(
                        (e) => e.websiteSlug === o.blueprintSlug,
                      ) ?? null,
                      o.package,
                    )}
                    {o.promoDiscount > 0 && o.amountBeforeDiscount !== null && (
                      <span className="dash-promo">
                        Promo{o.promoCode ? ` ${o.promoCode}` : ""}{" "}
                        <span className="promo-discount-text">
                          −{rupiah(o.promoDiscount)}
                        </span>{" "}
                        dari {rupiah(o.amountBeforeDiscount)}
                      </span>
                    )}
                    {o.referralDiscount > 0 && (
                      <span className="dash-promo">
                        Diskon referral 5%{" "}
                        <span className="promo-discount-text">
                          −{rupiah(o.referralDiscount)}
                        </span>
                      </span>
                    )}
                  </span>
                  {payableOf(o) !== null && (
                    <b className="dash-price">
                      {rupiah(payableOf(o) as number)}
                      {o.uniqueCode !== null &&
                        o.status !== "terverifikasi" && (
                          <span className="dash-promo">
                            {" "}termasuk kode unik {uniqueCodeLabel(o.uniqueCode)}
                          </span>
                        )}
                    </b>
                  )}
                </div>
                <div className="dash-progress">
                  <div className="dash-progress-row">
                    <span>
                      Bab {chapter} dari {chapterCountFor(b)}
                      {chaptersFor(b)[chapter - 1]?.title
                        ? ` · ${chaptersFor(b)[chapter - 1]?.title}`
                        : ""}
                    </span>
                    <b>{pct}%</b>
                  </div>
                  <div
                    className="bar"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progress ${b.title} ${pct} persen`}
                  >
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <p className={`dash-status ${chip.tone}`}>
                  <i aria-hidden="true" />
                  <span>{chip.line}</span>
                  <span className="dash-order">
                    {o.orderRef} ·{" "}
                    {new Date(o.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </p>
                {/* Susunan tombol kartu (keputusan pemilik
                    2026-12-13): blok kiri = tombol upload/
                    terverifikasi (smart bukti bayar); blok kanan =
                    Lihat Dokumen (template) di kiri dan Lihat
                    Materi (lanjut belajar/preview) di kanan.
                    Tanpa paket template, Lihat Materi mengisi
                    blok kanan sendirian. */}
                <div className="dash-actions dash-actions-owned">
                  <div className="dash-action-block dash-block-left">
                    <button
                      type="button"
                      className={`btn btn-smart ${smart.tone}`}
                      aria-label={smart.aria}
                      aria-haspopup="dialog"
                      onClick={() => setPayOrderId(o.id)}
                    >
                      {smart.label}
                    </button>
                  </div>
                  <div className="dash-action-block dash-block-right">
                    {hasTemplate && (
                      <button
                        type="button"
                        className="btn btn-mine-ghost"
                        aria-label={
                          o.status === "terverifikasi"
                            ? `Lihat dokumen Template SOP ${b.title} (${templateCountFor(b.slug)} dokumen)`
                            : `Lihat contoh dokumen Template SOP ${b.title}`
                        }
                        onClick={() => go({ name: "templates", slug: b.slug })}
                      >
                        Lihat Dokumen
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-mine-primary dash-primary"
                      aria-label={
                        o.status === "terverifikasi"
                          ? `Lihat materi ${b.title}`
                          : `Baca preview materi ${b.title}`
                      }
                      onClick={() => go({ name: "learn", slug: b.slug })}
                    >
                      Lihat Materi →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </section>
      )}
      {/* Favorit akun (keputusan pemilik 2026-12-12): klik hati di
          kartu katalog wajib login dan datanya tersimpan di dashboard
          ini, kini di tab Favorit. Kartu favorit bisa dibuka
          detailnya / lanjut belajar bila sudah terverifikasi, dan
          dihapus dari sini lewat hati yang sama. */}
      {mineTab === "favorit" && (
      <section
        className="mine-section"
        role="tabpanel"
        id="mine-panel-favorit"
        aria-labelledby="mine-tab-favorit"
      >
        {favoriteSlugs.length === 0 ? (
          <div className="mine-empty">
            <p>
              <b>Belum ada favorit.</b> Ketuk ikon hati di kartu katalog,
              blueprintnya tersimpan di sini untuk kamu buka lagi kapan pun.
            </p>
            <button
              type="button"
              className="btn btn-mine-ghost btn-sm"
              onClick={() => go({ name: "catalog" })}
            >
              Jelajahi Katalog
            </button>
          </div>
        ) : (
          <div className="mine-grid">
            {favoriteSlugs.map((slug) => {
              const b = bySlug(slug);
              const order = orders.find((o) => o.blueprintSlug === slug);
              const verified = order?.status === "terverifikasi";
              const pendingOrder =
                order?.status === "menunggu_pembayaran" ||
                order?.status === "menunggu_verifikasi";
              const freeBlueprint = isFreeBlueprint(
                catalog.data?.entries.find((e) => e.websiteSlug === slug) ??
                  null,
              );
              return (
                <article key={slug} className="dash-card">
                  <div className="dash-head">
                    <img className="thumb" src={blueprintImg(b, 400)} alt={b.imgAlt} loading="lazy" draggable={false} />
                    <h4>{b.title}</h4>
                    <button
                      type="button"
                      className="card-favorite on dash-favorite"
                      aria-pressed={true}
                      aria-label={`Hapus ${b.title} dari favorit`}
                      onClick={() => onToggleFavorite(slug)}
                    >
                      <HeartIcon filled />
                    </button>
                  </div>
                  <p className="dash-tagline">{b.tagline}</p>
                  <div className="fav-meta">
                    <span
                      className={`dash-chip ${freeBlueprint && !verified && !pendingOrder ? "free" : verified ? "ok" : pendingOrder ? "wait" : ""}`}
                    >
                      {verified
                        ? "Terverifikasi"
                        : pendingOrder
                          ? "Menunggu pembayaran/verifikasi"
                          : freeBlueprint
                            ? "Gratis"
                            : "Belum dimiliki"}
                    </span>
                    <span>
                      {chapterCountFor(b)} bab materi ·{" "}
                      {templateCountFor(b.slug)} dokumen Template
                    </span>
                  </div>
                  <div className="dash-actions">
                    <button
                      type="button"
                      className="btn btn-mine-primary dash-primary"
                      aria-label={
                        verified
                          ? `Lihat materi ${b.title}`
                          : `Lihat detail blueprint ${b.title}`
                      }
                      onClick={() =>
                        go(
                          verified
                            ? { name: "learn", slug: b.slug }
                            : { name: "detail", slug: b.slug },
                        )
                      }
                    >
                      {verified ? "Lihat Materi →" : "Lihat Detail"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      )}
      {/* Kartu program referral (skema pemilik 2026-12-13) di
          tab Referral: kode + tier fee bulanan per item + angka
          penjualan/fee dari getState.referral. */}
      {mineTab === "referral" && (
        <section
          className="mine-section mine-section-referral"
          role="tabpanel"
          id="mine-panel-referral"
          aria-labelledby="mine-tab-referral"
        >
          {referral ? (
            <ReferralCard referral={referral} />
          ) : (
            <div className="mine-empty">
              <p>
                <b>Program referralmu lagi belum bisa ditampilkan.</b>{" "}
                Coba muat ulang halamannya sebentar lagi ya.
              </p>
            </div>
          )}
        </section>
      )}
        </div>
      </div>
      {payOrder && (
        <PaymentConfirmModal
          order={payOrder}
          accountName={account?.name ?? ""}
          token={token}
          onClose={() => setPayOrderId(null)}
        />
      )}
    </div>
  );
}
