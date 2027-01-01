/* Lapisan data web Ide Bisnis (migrasi Astro; diporting apa adanya
   dari aplikasi mandiri `idebisnis` di kasol-beta — kontrak server
   Edge Function TIDAK diubah, hanya env Supabase yang kini
   PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY, lihat
   src/lib/supabase.ts). Modul ini untuk browser/islands: sesi
   Akun Kasol + localStorage salinan template lama hidup di
   browser, jangan panggil untuk data pengguna saat SSR/build.
   TIDAK ada harga fallback statis: harga/status paket hanya dari
   Katalog Control (getCatalog); bila katalog tidak terjangkau
   atau harga paket null, tampilkan belum bisa dibeli apa adanya.

   Semua data produksi hidup di Supabase Control (proyek mcfury):
   - Katalog + harga: site_content.ide_bisnis_catalog (anon SELECT).
   - Pembayaran checkout: settings.qris_url + settings.bank_info
     yang sudah ada di Control (anon SELECT), tidak hardcode.
   - Login Akun Kasol: daftar lewat Edge Function account-register,
     masuk lewat Supabase Auth (email sintetis
     <62xx>@accounts.kasirsolo.local + PIN), profil lewat RPC
     account_my_profile. Sesi Supabase Auth disimpan browser
     (supabase-js) dan JWT-nya dipakai ke Edge Functions.
   - Pesanan / bukti / promo: Edge Function ide-bisnis-orders
     (validate_promo, create, list, upload_proof, proof_url).
   - Progress belajar + worksheet + salinan edit Template SOP:
     Edge Function ide-bisnis-learning (get_state, save_worksheet,
     verify_checklist, unverify_checklist, save_template_edit,
     reset_template_edit). Menyimpan worksheet tidak pernah
     menandai checklist selesai; hanya verify_checklist (tombol
     akhir modal detail checklist) yang menandai selesai. Gerbang
     server: bab 1-2 preview gratis berurutan, bab berbayar hanya
     pesanan terverifikasi, simpan/reset salinan template hanya
     pemilik paket +SOP terverifikasi. Salinan edit mengikuti
     Akun Kasol antarperangkat (tabel ide_bisnis_template_edits,
     RLS default-deny); salinan lokal lama di perangkat ini
     dimigrasikan/diunggah sekali saat login bila server kosong
     untuk dokumen itu, dan tidak dihapus diam-diam bila gagal.
   Website tidak memegang service-role key dan tidak punya database
   lokal: harga snapshot, pemilik pesanan/progress, potongan promo,
   dan status ditentukan server dari JWT + Katalog Control. */

import {
  SUPABASE_ANON_KEY,
  SUPABASE_CONFIG_ERROR,
  SUPABASE_URL,
  publishSessionJwt,
  supabase,
  supabaseConfigured,
} from "./supabase";
import {
  mergeCmsOverrides,
  type CmsOverride,
} from "../data/cms-live";
import type {
  Chapter,
  TemplateDocument,
  WsGroup,
} from "../data/content-types";
import { catalogSlugFor, websiteSlugFor } from "./slug";
import {
  readCatalogSession,
  writeCatalogSession,
} from "./catalog-session";
import { isShown } from "./shown";
import {
  canonicalPackageLabel,
  isTemplatePackage,
  resolvePackage,
  type PackageKey,
} from "./package";

export { websiteSlugFor, catalogSlugFor, isShown };
export { isTemplatePackage, resolvePackage, type PackageKey };

/* Aplikasi bundle = string bebas dari katalog Control
   (bundleApp); kosong/null = tanpa aplikasi bundle. Tidak ada
   enum aplikasi dan tidak ada default aplikasi karangan. */
export type BundleApp = string;
export type OrderStatus =
  | "menunggu_pembayaran"
  | "menunggu_verifikasi"
  | "terverifikasi"
  | "ditolak"
  | "dibatalkan";

export interface PublicOrder {
  id: string;
  /* Kode pesanan pendek untuk ditampilkan; id uuid penuh tetap ada. */
  orderRef: string;
  name: string;
  whatsapp: string;
  blueprintKey: string;
  /* Slug website (untuk konten bab), dipetakan dari blueprint_key. */
  blueprintSlug: string;
  package: PackageKey;
  bundleApp: BundleApp | null;
  /* Snapshot harga katalog Control saat checkout (Rupiah): amount =
     harga akhir yang dibayar, amountBeforeDiscount = harga sebelum
     potongan promo, promoDiscount = potongannya (0 tanpa promo).
     Ketiganya ditentukan server Control, bukan hitungan browser. */
  amount: number | null;
  amountBeforeDiscount: number | null;
  /* Kode unik pembayaran 3 digit dari server: total bayar persis =
     amount + uniqueCode (payableAmount), kembali ke saldo sesudah
     terverifikasi. Browser tidak pernah mengarang kode ini. */
  uniqueCode: number | null;
  payableAmount: number | null;
  expiresAt: string | null;
  promoCode: string;
  promoDiscount: number;
  paymentMethod: "qris" | "transfer_bank" | null;
  referralCode: string;
  note: string;
  status: OrderStatus;
  createdAt: string;
  verifiedAt: string | null;
  /* Bukti bayar privat di bucket `bukti` Control; url adalah signed
     URL pendek (15 menit) yang hanya diterbitkan server untuk
     pemilik pesanan. */
  proof: {
    fileName: string;
    contentType: string;
    uploadedAt: string;
    url: string | null;
  } | null;
}

export interface PublicAccount {
  name: string;
  whatsappMasked: string;
  referralCode: string;
  /* Foto profil Akun Kasol (global_identities.avatar_url lewat RPC
     account_my_profile, sumber yang sama dengan nama/WA/referral;
     pola Mitra). null = belum ada foto, UI jatuh ke inisial nama. */
  avatarUrl: string | null;
}

/* Salinan dokumen Template SOP yang disesuaikan pengguna (fitur edit
   termasuk paket +SOP). Dokumen master tidak berubah; salinan
   hanya menimpa tampilan pemiliknya. Salinan tersimpan di server
   Control mengikuti Akun Kasol (Edge Function ide-bisnis-learning),
   jadi ikut antarperangkat. source "device" hanya untuk salinan
   lokal lama yang belum berhasil dimigrasikan ke server — label UI
   menyebut sumbernya apa adanya. */
export interface TemplateEditContent {
  title: string;
  purpose: string;
  useWhen: string;
  sections: { heading: string; items: string[] }[];
}

export interface TemplateEdit {
  blueprintSlug: string;
  documentId: string;
  content: TemplateEditContent;
  updatedAt: string;
  source?: "account" | "device";
}

export interface AppState {
  account: PublicAccount | null;
  orders: PublicOrder[];
  /* Pesan jujur bila pesanan Control gagal dibaca; daftar kosong
     karena gagal baca tidak disamarkan sebagai belum punya
     pesanan, dan akses belajar tetap terkunci (aman). */
  ordersError: string | null;
  /* Sama untuk progress/worksheet dari ide-bisnis-learning. */
  learningError: string | null;
  progress: { blueprintSlug: string; itemKey: string; done: boolean }[];
  worksheet: { blueprintSlug: string; fieldKey: string; value: string }[];
  /* Salinan dokumen Template SOP akun ini dari server Control;
     tanpa login daftar ini kosong. Menyimpan salinan baru hanya
     untuk pemilik paket +SOP terverifikasi (dicek server dari
     pesanan Control); salinan lama tetap dikirim supaya tetap bisa
     dilihat. Salinan lokal lama yang belum termigrasi ikut tampil
     berlabel source "device". */
  templateEdits: TemplateEdit[];
  /* Slug blueprint favorit akun ini (terbaru dulu). Tanpa login
     kosong — favorit wajib Akun Kasol. */
  favorites: string[];
  /* Ringkasan referral akun ini; tanpa login null. Angka hanya
     dari Control (referral_stats), selain itu null jujur. */
  referral: ReferralSummary | null;
}

export interface PaymentConfig {
  reachable: boolean;
  /* Nomor WhatsApp admin untuk konfirmasi pembayaran, dari kontak
     situs Control yang sudah ada (site_content.site.whatsapp) —
     tidak hardcode; kosong dilaporkan null apa adanya. */
  adminWhatsapp: string | null;
  qris: {
    available: boolean;
    imageUrl: string | null;
    text: string | null;
    receiverName: string | null;
  };
  bankTransfer: {
    available: boolean;
    bankName: string | null;
    accountNumber: string | null;
    accountName: string | null;
  };
  /* Tautan aplikasi bundle dari settings.app_links Control
     (kunci per aplikasi: kaki5/laundry/retail/rosok/...). */
  appLinks: Record<string, string>;
}

export interface CatalogPackage {
  label: string;
  price: number | null;
  priceBefore: number | null;
  /* Saklar Gratis per paket dari Control (free=true + harga
     kosong = gratis; harga kosong saja = belum diatur). */
  free?: boolean;
}

/* Aturan gratis per paket, sama server entitlement: katalog
   tampil + free=true eksplisit + harga kosong/0. */
export function isFreeCatalogPackage(
  entry: CatalogEntry | null | undefined,
  pkg: PackageKey,
): boolean {
  if (!isShown(entry) || !entry) return false;
  const resolved = resolvePackage(entry, pkg);
  if (!resolved.available || !resolved.sourceKey) return false;
  const p = entry.packages[resolved.sourceKey];
  return p?.free === true && !(p.price ?? 0);
}

export interface CatalogEntry {
  key: string;
  slug: string;
  websiteSlug: string;
  name: string;
  category: string;
  imageUrl: string | null;
  featured: boolean;
  bundleApp: string;
  chapterCount: number | null;
  /* Estimasi katalog untuk kartu favorit dashboard: label modal +
     margin + jumlah dokumen SOP dari entri katalog Control. */
  modalLabel: string;
  margin: string;
  templateCount: number | null;
  status: string;
  visible: boolean;
  active: boolean;
  packages: Record<PackageKey, CatalogPackage>;
}

export interface CatalogConfig {
  reachable: boolean;
  entries: CatalogEntry[];
}

export interface PromoPreview {
  promoCode: string;
  discountType: string;
  discountValue: number | null;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
}

export interface ProofInput {
  fileName: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
  dataBase64: string;
}

/* Penanda "sudah masuk" untuk UI (query key + polling). Bukan token:
   sesi sebenarnya adalah sesi Supabase Auth di browser, dan
   getState memvalidasinya ulang ke server setiap kali. */
export const SESSION_MARKER = "akun-kasol";

/** Ada sesi Akun Kasol di browser ini? Untuk gerbang login
 * sebelum klaim paket gratis di halaman publik; kebenaran
 * sesi tetap divalidasi server dari JWT saat klaim. */
export async function hasKasolSession(): Promise<boolean> {
  if (!supabaseConfigured) return false;
  try {
    const { data } = await supabase.auth.getSession();
    return Boolean(data.session?.access_token);
  } catch {
    return false;
  }
}

const SUPABASE_UNREACHABLE =
  "Akun Kasol lagi nggak bisa dihubungi. Coba lagi sebentar ya.";

/* Diagnostik kegagalan jaringan: leg yang gagal + origin halaman,
   supaya laporan "kode: jaringan" bisa dibedakan antara blokir
   webview/iframe (origin buram "null") dan gangguan server. */
function networkDiag(leg: string): string {
  let origin = "";
  try {
    origin = window.location.origin || "";
  } catch {
    origin = "";
  }
  return `${SUPABASE_UNREACHABLE} (kode: jaringan, ${leg}${origin ? `, origin: ${origin}` : ""})`;
}
const LOGIN_ERROR = "Nomor WhatsApp atau PIN tidak valid.";
const SESSION_EXPIRED =
  "Sesi masukmu sudah berakhir, jadi data akunmu belum bisa dibaca. Keluar lalu masuk lagi sekali ya — sesudah itu pesanan dan progressmu terbaca lagi.";
const ORIGIN_NOT_ALLOWED =
  "Alamat web ini belum diizinkan untuk Akun Kasol. Hubungi admin KasirSolo ya.";
const PROMO_INVALID_MESSAGE =
  "Kode promo tidak bisa dipakai untuk pesanan ini. Periksa lagi kodenya, atau lanjut tanpa kode promo ya.";

/** 08xx / 8xx / +62xx → 62xx; null bila tidak masuk akal sebagai nomor WA. */
function normWa(input: string): string | null {
  let v = input.replace(/\D/g, "");
  if (v.startsWith("0")) v = `62${v.slice(1)}`;
  else if (v.startsWith("8")) v = `62${v}`;
  if (!/^62\d{8,13}$/.test(v)) return null;
  return v;
}

function maskWa(wa: string): string {
  const d = wa.replace(/\D/g, "");
  return d.length > 7 ? `${d.slice(0, 5)}••••${d.slice(-3)}` : "••••";
}

function strField(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function nullText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function priceOrNull(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.round(value);
  }
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0) return Math.round(n);
  }
  return null;
}

/** POST JSON ke Supabase; data selalu objek ({} bila badan bukan JSON). */
async function supabasePost(
  path: string,
  body: Record<string, unknown>,
  bearer?: string,
  timeoutMs = 15000,
): Promise<{ status: number; data: Record<string, unknown> }> {
  if (!supabaseConfigured) throw new Error(SUPABASE_CONFIG_ERROR);
  let res: Response;
  /* Pola kasolFetch Dashboard Masjid (terbukti di ruang Muse):
     mode cors + credentials omit + no-store. RPC profil di-retry
     karena idempoten dan menentukan berhasil/gagalnya login. */
  const tries = path.includes("account_my_profile") ? 3 : 1;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(`${SUPABASE_URL}${path}`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${bearer ?? SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        signal: (() => {
          try {
            return AbortSignal.timeout(timeoutMs);
          } catch {
            return undefined;
          }
        })(),
      });
      break;
    } catch {
      if (attempt + 1 >= tries) {
        throw new Error(networkDiag(path.includes("account_my_profile") ? "profil" : "layanan"));
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, data };
}

/* Format settings terbaru Control (19 Des 2026): unik (scope, key),
   baris Kasol global scope='global' (outlet POS scope='outlet:<id>').
   Baca scope global dulu supaya key sama antar-scope tidak tertukar;
   fallback tanpa scope hanya bila kolom scope belum ada di produksi
   (pra-migrasi expand) atau baris global kosong. */
async function settingsGetRows(keys: string): Promise<unknown[] | null> {
  const scoped = await supabaseGetRows(
    `/rest/v1/settings?scope=eq.global&key=in.(${keys})&select=key,value`,
  );
  if (scoped && scoped.length > 0) return scoped;
  const unscoped = await supabaseGetRows(
    `/rest/v1/settings?key=in.(${keys})&select=key,value`,
  );
  return unscoped ?? scoped;
}

async function supabaseGetRows(path: string): Promise<unknown[] | null> {
  if (!supabaseConfigured) return null;
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}${path}`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return null;
  }
  if (!res.ok) return null;
  const rows = (await res.json().catch(() => null)) as unknown;
  return Array.isArray(rows) ? rows : null;
}

/* Katalog Ide Bisnis Control: site_content.ide_bisnis_catalog
   (kontrak control/docs/13-ide-bisnis-catalog.md). Harga snapshot
   pesanan diambil dari sini saat checkout — tidak ada harga
   hardcode di website. Registri kunci kanonik <-> slug website
   diisi DINAMIS dari entri katalog live saat katalog dibaca
   (tidak ada peta 6 blueprint hardcoded); alias slug lama satu
   modul di lib/slug.ts. Pemanggil yang butuh kunci wajib
   fetchCatalog() dulu — semua aksi di bawah sudah begitu,
   termasuk getState sebelum memparse pesanan/progress. */
const BLUEPRINT_CONTROL: Record<
  string,
  { key: string; catalogSlug: string; bundleApp: string }
> = {};
const WEBSITE_SLUG_BY_KEY: Record<string, string> = {};

function registerCatalogEntry(entry: CatalogEntry): void {
  BLUEPRINT_CONTROL[entry.websiteSlug] = {
    key: entry.key,
    catalogSlug: entry.slug,
    bundleApp: entry.bundleApp,
  };
  WEBSITE_SLUG_BY_KEY[entry.key] = entry.websiteSlug;
}
export function controlKeyForSlug(slug: string): string | null {
  return BLUEPRINT_CONTROL[slug]?.key ?? null;
}

function parseCatalogEntry(value: unknown): CatalogEntry | null {
  const row = asRecord(value);
  const key = nullText(row.key);
  const slug = nullText(row.slug);
  if (!key || !slug) return null;
  const packagesRaw = asRecord(row.packages);
  const packages = {} as Record<PackageKey, CatalogPackage>;
  /* Keempat slot apa adanya, TIDAK digabung: blueprint_template
     tidak disamarkan jadi blueprint_app_template (server
     menolak app/app_template bila bundleApp kosong; resolusi
     kunci kirim di lib/package.ts). */
  for (const pkg of [
    "blueprint",
    "blueprint_app",
    "blueprint_template",
    "blueprint_app_template",
  ] as const) {
    const raw = asRecord(packagesRaw[pkg]);
    packages[pkg] = {
      label: nullText(raw.label) ?? pkg,
      price: priceOrNull(raw.price),
      priceBefore: priceOrNull(raw.priceBefore),
      ...(typeof raw.free === "boolean" ? { free: raw.free } : {}),
    };
  }
  const entry: CatalogEntry = {
    key,
    slug,
    websiteSlug: websiteSlugFor(slug),
    name: nullText(row.name) ?? key,
    category: nullText(row.category) ?? "",
    imageUrl: nullText(row.imageUrl) ?? nullText(row.image_url),
    featured: row.featured === true,
    bundleApp: nullText(row.bundleApp) ?? "",
    chapterCount:
      typeof row.chapterCount === "number" && row.chapterCount > 0
        ? Math.round(row.chapterCount)
        : null,
    modalLabel:
      nullText(row.modalLabel) ??
      nullText(asRecord(row.estimate).modal) ??
      nullText(row.modal) ??
      "",
    margin:
      nullText(row.margin) ?? nullText(asRecord(row.estimate).margin) ?? "",
    templateCount:
      typeof row.documentCount === "number" && row.documentCount > 0
        ? Math.round(row.documentCount)
        : typeof row.templateCount === "number" && row.templateCount > 0
          ? Math.round(row.templateCount)
          : null,
    status: nullText(row.status) ?? "draft",
    /* visible/active tidak dibuang saat parsing: isShown
       membutuhkannya supaya blueprint dimatikan tidak tampil,
       tidak masuk checkout/rekomendasi. */
    visible: row.visible !== false,
    active: row.active !== false,
    packages,
  };
  registerCatalogEntry(entry);
  return entry;
}

async function fetchCatalog(): Promise<CatalogConfig> {
  /* Cache sesi bersama tarikan katalog publik (TTL 300
     detik sejajar ISR): checkout/dashboard sesudah
     katalog/detail tidak menarik katalog 208KB lagi.
     Harga tetap data katalog apa adanya; server orders
     memvalidasi harga saat pesanan dibuat. */
  const cached = readCatalogSession(SUPABASE_URL.replace(/\/+$/, ""));
  if (cached?.entries) {
    const entries = cached.entries
      .map(parseCatalogEntry)
      .filter((entry): entry is CatalogEntry => entry !== null);
    if (entries.length) return { reachable: true, entries };
  }
  const rows = await supabaseGetRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  if (!rows) return { reachable: false, entries: [] };
  const first = asRecord(rows[0]);
  let value: unknown = first.value;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value) as unknown;
    } catch {
      value = [];
    }
  }
  const entries = Array.isArray(value)
    ? value
        .map(parseCatalogEntry)
        .filter((entry): entry is CatalogEntry => entry !== null)
    : [];
  if (Array.isArray(value) && entries.length) {
    writeCatalogSession(SUPABASE_URL.replace(/\/+$/, ""), {
      entries: value as Record<string, any>[],
      cmsRows: null,
      popularRows: null,
    });
  }
  return { reachable: true, entries };
}

/* Metode pembayaran checkout memakai data pembayaran Control yang
   SUDAH ADA di tabel public.settings Supabase Control: qris_url =
   { url } gambar QRIS dan bank_info = { bank, account_number,
   account_name } — dibaca anon SELECT. Tidak ada data pembayaran
   baru dan QRIS/nomor rekening TIDAK hardcode: bila baris settings
   kosong/belum lengkap, metode itu tampil belum tersedia dan
   ditolak saat membuat pesanan. */
function emptyPayment(reachable: boolean): PaymentConfig {
  return {
    reachable,
    adminWhatsapp: null,
    qris: { available: false, imageUrl: null, text: null, receiverName: null },
    bankTransfer: {
      available: false,
      bankName: null,
      accountNumber: null,
      accountName: null,
    },
    appLinks: {},
  };
}

function settingValue(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      return asRecord(JSON.parse(value) as unknown);
    } catch {
      return {};
    }
  }
  return asRecord(value);
}

/* Nomor WhatsApp admin dari kontak situs Control yang sudah ada
   (site_content.site.whatsapp), dibaca anon SELECT seperti katalog —
   tidak hardcode. Kosong/tidak valid -> null, tombol konfirmasi
   WhatsApp tidak ditampilkan. */
async function fetchAdminWhatsapp(): Promise<string | null> {
  const rows = await supabaseGetRows(
    "/rest/v1/site_content?select=value&key=eq.site",
  );
  if (!rows || rows.length === 0) return null;
  const site = settingValue(asRecord(rows[0]).value);
  const raw =
    typeof site.whatsapp === "number"
      ? String(site.whatsapp)
      : nullText(site.whatsapp);
  return normWa(raw ?? "");
}

async function fetchPaymentConfig(): Promise<PaymentConfig> {
  const adminWhatsappPromise = fetchAdminWhatsapp();
  const rows = await settingsGetRows("qris_url,bank_info,app_links");
  if (!rows) return { ...emptyPayment(false), adminWhatsapp: await adminWhatsappPromise };
  const byKey = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    const record = asRecord(row);
    if (typeof record.key === "string") byKey.set(record.key, settingValue(record.value));
  }
  const imageUrlRaw = nullText(byKey.get("qris_url")?.url);
  const imageUrl =
    imageUrlRaw && /^https:\/\//i.test(imageUrlRaw) ? imageUrlRaw : null;
  const bank = byKey.get("bank_info") ?? {};
  const bankName = nullText(bank.bank);
  const accountNumber = nullText(
    typeof bank.account_number === "number"
      ? String(bank.account_number)
      : bank.account_number,
  );
  const accountName = nullText(bank.account_name);
  const bankAvailable = !!bankName && !!accountNumber && !!accountName;
  const appLinksRaw = byKey.get("app_links") ?? {};
  const appLinks: Record<string, string> = {};
  for (const [k, v] of Object.entries(appLinksRaw)) {
    const url = nullText(v);
    if (url && /^https:\/\//i.test(url)) appLinks[k] = url;
  }
  return {
    reachable: true,
    adminWhatsapp: await adminWhatsappPromise,
    // Data sebagian (belum lengkap) tidak ditampilkan sama sekali.
    // Nama penerima QRIS tidak ada di settings, jadi tidak dikarang.
    qris: imageUrl
      ? { available: true, imageUrl, text: null, receiverName: null }
      : { available: false, imageUrl: null, text: null, receiverName: null },
    bankTransfer: bankAvailable
      ? { available: true, bankName, accountNumber, accountName }
      : { available: false, bankName: null, accountNumber: null, accountName: null },
    appLinks,
  };
}

/* Logo Kasol dari Supabase (keputusan pemilik 2026-12-17):
   settings.biz_logo ({ url, alt }), cadangan biz_info.logoUrl/logo
   — sumber brand yang sama dengan Company Kasol, dibaca anon
   SELECT seperti katalog. Kosong/gagal -> null, pemanggil memakai
   fallback lokal utuh /logo-kasirsolo.png. */
async function fetchBizLogo(): Promise<{ url: string; alt: string } | null> {
  const rows = await settingsGetRows("biz_logo,biz_info");
  if (!rows) return null;
  const byKey = new Map<string, Record<string, unknown>>();
  for (const row of rows) {
    const record = asRecord(row);
    if (typeof record.key === "string") byKey.set(record.key, settingValue(record.value));
  }
  const bizLogo = byKey.get("biz_logo") ?? {};
  const bizInfo = byKey.get("biz_info") ?? {};
  const url =
    nullText(bizLogo.url) ?? nullText(bizInfo.logoUrl) ?? nullText(bizInfo.logo);
  if (!url || !/^https:\/\//i.test(url)) return null;
  return { url, alt: nullText(bizLogo.alt) ?? "Logo PT Mesin Kasir Solo" };
}

/**
 * Entri katalog + harga paket yang wajib bisa dibeli (status tampil,
 * harga terisi) — pra-cek yang sama untuk checkout dan cek kode
 * promo. Harga akhir + potongan tetap ditentukan Edge Function.
 */
async function requireCatalogPrice(
  blueprintKey: string,
  pkg: PackageKey,
): Promise<{
  entry: CatalogEntry;
  amount: number;
  packageKey: PackageKey;
  sourceKey: PackageKey;
}> {
  const catalog = await fetchCatalog();
  if (!catalog.reachable) {
    throw new Error("Katalog harga lagi nggak bisa dibaca. Coba lagi sebentar ya.");
  }
  const entry = catalog.entries.find((e) => e.key === blueprintKey);
  if (!isShown(entry) || !entry) {
    throw new Error(
      "Blueprint ini belum ditampilkan untuk dijual. Coba lagi nanti ya.",
    );
  }
  /* Paket +Aplikasi dengan bundleApp kosong tidak pernah
     dikirim ke server: paket template sebenarnya dikirim
     blueprint_template, paket aplikasi sebenarnya ditolak
     jujur di sini (server juga menolak not_available). */
  const resolved = resolvePackage(entry, pkg);
  if (!resolved.available || !resolved.key || !resolved.sourceKey) {
    throw new Error(
      resolved.reason === "bundle_app_empty"
        ? "Paket aplikasi blueprint ini tidak tersedia karena aplikasi bundle-nya belum ditetapkan admin. Pilih paket lain atau coba lagi nanti ya."
        : "Harga paket ini belum diisi admin, jadi belum bisa checkout. Pilih paket lain atau coba lagi nanti ya.",
    );
  }
  if (isFreeCatalogPackage(entry, pkg)) {
    throw new Error(
      "Paket ini gratis, tidak perlu checkout pembayaran. Buka materinya langsung ya.",
    );
  }
  const amount = entry.packages[resolved.sourceKey].price;
  if (amount === null) {
    throw new Error(
      "Harga paket ini belum diisi admin, jadi belum bisa checkout. Pilih paket lain atau coba lagi nanti ya.",
    );
  }
  return {
    entry,
    amount,
    packageKey: resolved.key,
    sourceKey: resolved.sourceKey,
  };
}

/* Panggilan Edge Function Supabase Control dengan JWT sesi Akun
   Kasol browser ini: POST /functions/v1/<nama>, header apikey anon +
   Authorization Bearer <JWT>. Sekali 401 (JWT kedaluwarsa di tengah
   jalan) -> refresh sesi Supabase Auth lalu ulangi sekali. */
class EdgeFunctionError extends Error {
  readonly status: number;
  readonly code: string;
  readonly data: Record<string, unknown>;
  constructor(status: number, data: Record<string, unknown>, message: string) {
    super(message);
    this.status = status;
    this.code = strField(data, "code");
    this.data = data;
  }
}

async function edgeFunctionPost(
  name: string,
  jwt: string,
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<{ status: number; data: Record<string, unknown> }> {
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new Error(
      "Layanan kami lagi nggak bisa dihubungi. Coba lagi sebentar ya.",
    );
  }
  const data = asRecord(await res.json().catch(() => null));
  return { status: res.status, data };
}

async function callEdgeFunction(
  name: "ide-bisnis-orders" | "ide-bisnis-learning",
  body: Record<string, unknown>,
  mapError: (code: string, data: Record<string, unknown>) => string,
  timeoutMs = 20000,
): Promise<Record<string, unknown>> {
  if (!supabaseConfigured) throw new Error(SUPABASE_CONFIG_ERROR);
  const { data: sessionData } = await supabase.auth.getSession();
  const jwt = sessionData.session?.access_token;
  if (!jwt) throw new Error(SESSION_EXPIRED);
  let result = await edgeFunctionPost(name, jwt, body, timeoutMs);
  if (result.status === 401) {
    const { data: refreshed } = await supabase.auth.refreshSession();
    const nextJwt = refreshed.session?.access_token;
    if (nextJwt && nextJwt !== jwt) {
      result = await edgeFunctionPost(name, nextJwt, body, timeoutMs);
    }
  }
  if (result.status < 200 || result.status >= 300 || result.data.ok === false) {
    throw new EdgeFunctionError(
      result.status,
      result.data,
      mapError(strField(result.data, "code"), result.data),
    );
  }
  return result.data;
}

/* Kode gagal ide-bisnis-orders -> pesan pengguna. Kode promo yang
   tidak bisa dipakai selalu generik: alasan persisnya sengaja tidak
   dibocorkan ke pembeli. Kode tak dikenal tidak ditampilkan mentah. */
function ordersErrorMessage(code: string, fallback: string): string {
  switch (code) {
    case "not_signed_in":
    case "no_session":
    case "unauthorized":
    case "invalid_jwt":
    case "identity_not_found":
      return SESSION_EXPIRED;
    case "origin_not_allowed":
      return ORIGIN_NOT_ALLOWED;
    case "invalid_blueprint":
    case "blueprint_not_found":
      return "Blueprint ini tidak dikenal di katalog kami.";
    case "blueprint_not_available":
    case "not_available":
    case "blueprint_not_shown":
    case "draft":
      return "Blueprint ini belum ditampilkan untuk dijual. Coba lagi nanti ya.";
    case "invalid_package":
    case "package_not_available":
    case "price_not_set":
      return "Harga paket ini belum diisi admin, jadi belum bisa checkout. Pilih paket lain atau coba lagi nanti ya.";
    case "not_free":
    case "package_not_free":
    case "not_free_package":
      return "Paket ini sudah tidak gratis di katalog, jadi klaim gratisnya tidak bisa diproses. Muat ulang halaman untuk melihat harga terbarunya ya.";
    case "already_owned":
    case "already_claimed":
      return "Paket ini sudah tercatat di akunmu, jadi tidak perlu diambil lagi.";
    case "bundle_app_empty":
    case "bundle_not_available":
    case "app_not_set":
      return "Paket aplikasi blueprint ini tidak tersedia karena aplikasi bundle-nya belum ditetapkan admin. Pilih paket lain atau coba lagi nanti ya.";
    case "legacy_package_not_offered":
      return "Paket lama aplikasi-saja tidak ditawarkan untuk pesanan baru. Pilih salah satu paket di halaman detail ya.";
    case "invalid_payment_method":
      return "Metode pembayaran ini belum tersedia. Pilih metode lain ya.";
    case "promo_invalid":
    case "invalid_promo":
    case "promo_not_found":
    case "promo_expired":
    case "promo_exhausted":
      return PROMO_INVALID_MESSAGE;
    case "order_not_found":
    case "not_found":
      return "Pengajuan tidak ditemukan di akunmu.";
    case "already_verified":
      return "Pembayaran pengajuan ini sudah terverifikasi.";
    case "not_uploadable":
      return "Bukti bayar pengajuan ini sudah tidak bisa diganti.";
    case "order_cancelled":
    case "cancelled":
      return "Pesanan ini sudah dibatalkan, bukti baru tidak bisa diupload.";
    case "proof_too_large":
    case "file_too_large":
      return "Bukti bayar maks 5 MB. Kecilkan dulu gambarnya ya.";
    case "invalid_proof":
    case "proof_invalid":
    case "unsupported_proof_type":
      return "Bukti bayar harus gambar JPG, PNG, atau WebP.";
    case "rate_limited":
      return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi ya.";
    default:
      return fallback;
  }
}

/* Kode gagal ide-bisnis-learning -> pesan pengguna, mengikuti
   kontrak gerbang server (bab gratis berurutan, bab berbayar hanya
   pesanan terverifikasi, data inti worksheet wajib penuh). */
function learningErrorMessage(
  code: string,
  data: Record<string, unknown>,
  fallback: string,
): string {
  switch (code) {
    case "not_signed_in":
    case "no_session":
    case "unauthorized":
    case "invalid_jwt":
    case "identity_not_found":
      return SESSION_EXPIRED;
    case "origin_not_allowed":
      return ORIGIN_NOT_ALLOWED;
    case "not_owned":
      return "Bab ini bagian blueprint berbayar. Aksesnya terbuka sesudah pembayaranmu terverifikasi admin ya.";
    case "template_not_owned":
      return `Edit/sesuaikan dokumen termasuk paket ${canonicalPackageLabel(null, "blueprint_template")} / ${canonicalPackageLabel(null, "blueprint_app_template")}. Pesanan paket itu untuk blueprint ini belum terverifikasi di akunmu, jadi versi sendiri belum bisa disimpan.`;
    case "checklist_locked": {
      const prereq =
        typeof data.prerequisite_chapter === "number"
          ? data.prerequisite_chapter
          : null;
      const prereqItem =
        typeof data.prerequisite_item === "number"
          ? data.prerequisite_item
          : null;
      if (prereq && prereqItem) {
        return `Checklist ini terkunci berurutan. Selesaikan dulu checklist ${prereqItem} Bab ${prereq} lewat detail checklist-nya, baru lanjut ke poin berikutnya.`;
      }
      return prereq
        ? `Checklist Bab ${prereq} belum penuh terverifikasi. Selesaikan dulu semua checklist Bab ${prereq} lewat detail checklist-nya, baru lanjut ke bab berikutnya.`
        : "Checklist sebelumnya belum terverifikasi. Selesaikan dulu poin sebelumnya, baru lanjut ya.";
    }
    case "worksheet_incomplete":
      return "Data inti checklist ini belum penuh. Lengkapi kolom bertanda * di detail checklist dulu, baru verifikasi selesai.";
    case "worksheet_not_available":
      return "Worksheet interaktif blueprint ini belum tersedia di server.";
    case "invalid_request":
    case "invalid_body":
      return "Data checklist tidak valid. Muat ulang halaman lalu coba lagi ya.";
    case "body_too_large":
      return "Isian terlalu besar untuk disimpan sekaligus. Kecilkan dulu isianmu ya.";
    case "rate_limited":
      return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi ya.";
    default:
      return fallback;
  }
}

interface KasolProfile {
  gid: string;
  name: string;
  wa: string;
  referralCode: string;
  avatarUrl: string;
}

/* Profil Akun Kasol dari RPC account_my_profile (JWT sesi). Retry
   sekali bila 401 sesaat ("JWT issued at future", pola mitra). */
async function fetchKasolProfile(accessToken: string): Promise<KasolProfile> {
  let profile = await supabasePost("/rest/v1/rpc/account_my_profile", {}, accessToken);
  if (profile.status === 401) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    profile = await supabasePost("/rest/v1/rpc/account_my_profile", {}, accessToken);
  }
  if (profile.data.ok !== true) {
    const code = strField(profile.data, "code");
    if (code === "identity_not_found" || code === "not_signed_in") {
      throw new Error("Akun ini belum terhubung ke Akun Kasol. Hubungi admin KasirSolo ya.");
    }
    throw new Error(SUPABASE_UNREACHABLE);
  }
  const mitra = profile.data.mitra;
  let referralCode =
    mitra && typeof mitra === "object"
      ? strField(mitra as Record<string, unknown>, "code")
      : "";
  if (!referralCode) {
    // Kode referal otomatis tiap akun; RPC idempoten, non-fatal.
    const ensured = await supabasePost(
      "/rest/v1/rpc/account_ensure_referral",
      {},
      accessToken,
    ).catch(() => null);
    if (ensured?.data.ok === true) referralCode = strField(ensured.data, "code");
  }
  const avatarUrl = strField(profile.data, "avatar_url").trim();
  return {
    gid: strField(profile.data, "gid"),
    name: strField(profile.data, "nama").trim() || "Akun Kasol",
    wa: normWa(strField(profile.data, "wa")) ?? "",
    referralCode,
    /* Foto profil dari sumber akun yang sama (bucket `avatars`,
       URL publik https); nilai lain dianggap belum ada foto. */
    avatarUrl: /^https:\/\//.test(avatarUrl) ? avatarUrl : "",
  };
}

/* Cache profil per pengguna sesi, umurnya pendek (30 detik,
   seirama polling getState): foto/nama/WA/referral yang diubah
   di aplikasi Kasol lain (mis. unggah foto di Mitra) ikut
   tersinkron di dashboard/checkout tanpa muat ulang halaman,
   tapi ledakan panggilan dalam satu render tetap didedupe.
   Sebelumnya cache tanpa kedaluwarsa membuat identitas beku
   sejak login pertama sementara pesanan/progress segar. */
const PROFILE_CACHE_MS = 30_000;
let profileCache: {
  userId: string;
  profile: KasolProfile;
  fetchedAt: number;
} | null = null;

async function currentProfile(): Promise<KasolProfile | null> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  /* Jembatan sesi kartu publik (lihat supabase.ts): token memori
     diterbitkan supaya Bagikan/Favorit tidak mengira belum masuk
     di iframe yang localStorage-nya tidak terbaca. */
  publishSessionJwt(session?.access_token ?? "");
  if (!session) {
    profileCache = null;
    return null;
  }
  if (
    profileCache &&
    profileCache.userId === session.user.id &&
    Date.now() - profileCache.fetchedAt < PROFILE_CACHE_MS
  ) {
    return profileCache.profile;
  }
  const profile = await fetchKasolProfile(session.access_token);
  profileCache = { userId: session.user.id, profile, fetchedAt: Date.now() };
  return profile;
}

/** Simpan sesi hasil masuk: storageKey yang sama dengan
 *  supabase-js lalu setSession dicoba supaya getSession/
 *  auto-refresh tetap hidup; kegagalan setSession tidak
 *  menggagalkan login (sesi manual sudah cukup di iframe ruang
 *  yang localStorage-nya buram). */
async function simpanSesiMasuk(data: Record<string, unknown>): Promise<{
  access_token: string;
  refresh_token: string;
  user: { id: string };
}> {
  const expiresIn =
    typeof data.expires_in === "number" ? data.expires_in : 3600;
  const stored = {
    access_token: data.access_token as string,
    refresh_token: data.refresh_token as string,
    token_type:
      typeof data.token_type === "string" ? data.token_type : "bearer",
    expires_in: expiresIn,
    expires_at:
      typeof data.expires_at === "number"
        ? data.expires_at
        : Math.floor(Date.now() / 1000) + expiresIn,
    user: data.user,
  };
  try {
    localStorage.setItem("idebisnis-kasol-auth", JSON.stringify(stored));
  } catch {
    /* storage tak tersedia: sesi hidup di memori halaman ini */
  }
  try {
    await supabase.auth.setSession({
      access_token: stored.access_token,
      refresh_token: stored.refresh_token,
    });
  } catch {
    /* sesi manual di atas sudah cukup untuk getSession */
  }
  publishSessionJwt(stored.access_token);
  return stored as {
    access_token: string;
    refresh_token: string;
    user: { id: string };
  };
}

/** Masuk WA + PIN satu pintu lewat Edge Function account-login
 *  (lockout progresif server + token Turnstile diteruskan ke
 *  Supabase Auth), lalu ambil profil Akun Kasol. Tanpa token
 *  payload sama persis seperti lama, jadi login tetap jalan
 *  selama CAPTCHA dashboard belum aktif. Token sekali pakai:
 *  tidak ada retry otomatis dengan token yang sama; retry hanya
 *  di jalur cadangan tanpa token di bawah. Fallback aman HANYA
 *  bila account-login belum terdeploy (404): grant langsung lama
 *  dengan token tetap diteruskan, supaya deploy web mendahului
 *  Edge tidak mengunci pengguna; 429/401/503 dari account-login
 *  TIDAK di-fallback (pagarnya bekerja / fail-closed). */
async function kasolLogin(
  wa: string,
  pin: string,
  captchaToken?: string,
): Promise<KasolProfile> {
  if (!supabaseConfigured) throw new Error(SUPABASE_CONFIG_ERROR);
  const viaEdge = await supabasePost("/functions/v1/account-login", {
    wa,
    pin,
    ...(captchaToken ? { captchaToken } : {}),
  }).catch(() => null);
  let session: {
    access_token: string;
    refresh_token: string;
    user: { id: string };
  } | null = null;
  if (viaEdge?.data.ok === true) {
    session = await simpanSesiMasuk(viaEdge.data);
  } else if (viaEdge && viaEdge.status !== 404) {
    const code = strField(viaEdge.data, "code");
    if (code === "locked" || code === "rate_limited" || viaEdge.status === 429) {
      const menit = Math.max(
        1,
        Math.ceil(Number(viaEdge.data.retry_after_sec || 60) / 60),
      );
      throw new Error(
        `Terlalu banyak percobaan masuk. Coba lagi sekitar ${menit} menit ya.`,
      );
    }
    if (code === "invalid_credentials") throw new Error(LOGIN_ERROR);
    if (code === "captcha_failed") {
      /* Bukan PIN salah: token basi/gagal. Form me-reset widget
         untuk token segar sebelum percobaan berikutnya. */
      throw new Error(
        strField(viaEdge.data, "reason").trim() ||
          "Verifikasi keamanan gagal atau sudah kedaluwarsa. Tunggu kotak verifikasi selesai, lalu coba masuk lagi ya.",
      );
    }
    if (code === "origin_not_allowed") throw new Error(ORIGIN_NOT_ALLOWED);
    if (code === "pin_reset_required") {
      throw new Error(
        strField(viaEdge.data, "reason").trim() ||
          "PIN wajib tepat 6 digit angka. Reset PIN lewat chat admin KasirSolo ya.",
      );
    }
    throw new Error(SUPABASE_UNREACHABLE);
  }
  if (!session && !viaEdge) {
    /* Edge tidak menjawab: jangan jatuh ke grant langsung
       (melewati lockout) dan token mungkin sudah terpakai di
       server. Form mengambil token segar untuk percobaan
       berikutnya. Cadangan di bawah hanya untuk 404. */
    throw new Error(networkDiag("masuk"));
  }
  if (!session) {
    /* 404 = account-login belum terdeploy di lingkungan ini
       (token belum terpakai). Grant langsung lama;
       token diteruskan sebagai gotrue_meta_security supaya jalur
       ini tidak langsung ditolak begitu CAPTCHA aktif. Retry
       jaringan/5xx hanya tanpa token: token sekali pakai tidak
       boleh dikirim ulang. */
    let status = 0;
    let captchaDitolak = false;
    const maksPercobaan = captchaToken ? 1 : 3;
    for (let attempt = 0; attempt < maksPercobaan && !session; attempt++) {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
          {
            method: "POST",
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: `${wa}@accounts.kasirsolo.local`,
              password: pin,
              ...(captchaToken
                ? { gotrue_meta_security: { captcha_token: captchaToken } }
                : {}),
            }),
            mode: "cors",
            credentials: "omit",
            cache: "no-store",
            signal: (() => {
              try {
                return AbortSignal.timeout(15000);
              } catch {
                return undefined;
              }
            })(),
          },
        );
        const data = (await res.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
        status = res.status;
        if (res.ok && typeof data.access_token === "string") {
          session = await simpanSesiMasuk(data);
        } else if (
          /captcha/i.test(
            [data.msg, data.message, data.error_description, data.error_code]
              .filter((v) => typeof v === "string")
              .join(" "),
          )
        ) {
          captchaDitolak = true;
          break;
        } else if (res.status < 500) {
          break;
        }
      } catch {
        status = 0;
      }
      if (!session && attempt < maksPercobaan - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, 800 * (attempt + 1)),
        );
      }
    }
    if (!session) {
      if (captchaDitolak) {
        throw new Error(
          "Verifikasi keamanan gagal atau sudah kedaluwarsa. Tunggu kotak verifikasi selesai, lalu coba masuk lagi ya.",
        );
      }
      if (status === 429) {
        throw new Error("Terlalu banyak percobaan masuk. Tunggu sebentar lalu coba lagi ya.");
      }
      if (status === 400 || status === 401 || status === 422) {
        throw new Error(LOGIN_ERROR);
      }
      throw new Error(
        status ? `${SUPABASE_UNREACHABLE} (kode: ${status})` : networkDiag("masuk"),
      );
    }
  }
  try {
    const profile = await fetchKasolProfile(session.access_token);
    if (!profile.wa) profile.wa = wa;
    profileCache = { userId: session.user.id, profile, fetchedAt: Date.now() };
    return profile;
  } catch (e) {
    // Sesi Auth tanpa profil Akun Kasol tidak ditinggalkan menggantung.
    await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    profileCache = null;
    throw e;
  }
}

function publicAccount(profile: KasolProfile): PublicAccount {
  return {
    name: profile.name,
    whatsappMasked: maskWa(profile.wa),
    referralCode: profile.referralCode,
    avatarUrl: profile.avatarUrl || null,
  };
}

/* Upload bukti bayar: gambar screenshot/foto struk saja, maks 5 MB.
   Bytes dikirim base64 ke Edge Function; tipe diverifikasi dari
   magic bytes di sini sebelum diteruskan, dan Edge Function
   memverifikasinya lagi sebelum masuk bucket privat `bukti`. */
const PROOF_MAX_BYTES = 5 * 1024 * 1024;

function validateProof(input: ProofInput): void {
  let binary: string;
  try {
    binary = atob(input.dataBase64);
  } catch {
    throw new Error("File bukti bayar nggak terbaca. Coba pilih file lain ya.");
  }
  if (binary.length === 0 || binary.length > PROOF_MAX_BYTES) {
    throw new Error("Bukti bayar maks 5 MB. Kecilkan dulu gambarnya ya.");
  }
  const b = (i: number) => binary.charCodeAt(i);
  const isJpeg = b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff;
  const isPng = b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47;
  const isWebp =
    b(0) === 0x52 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x46 &&
    b(8) === 0x57 && b(9) === 0x45 && b(10) === 0x42 && b(11) === 0x50;
  const matches =
    (input.contentType === "image/jpeg" && isJpeg) ||
    (input.contentType === "image/png" && isPng) ||
    (input.contentType === "image/webp" && isWebp);
  if (!matches) {
    throw new Error("Bukti bayar harus gambar JPG, PNG, atau WebP.");
  }
}

const ORDER_STATUSES: OrderStatus[] = [
  "menunggu_pembayaran",
  "menunggu_verifikasi",
  "terverifikasi",
  "ditolak",
  "dibatalkan",
];

function orderStatusOrNull(value: unknown): OrderStatus | null {
  return typeof value === "string" &&
    (ORDER_STATUSES as string[]).includes(value)
    ? (value as OrderStatus)
    : null;
}

/* Baris pesanan dari Edge Function -> bentuk publik untuk pembeli
   pemiliknya. proof_path/global_identity_id tidak ditampilkan.
   Status tak dikenal tidak pernah membuka akses belajar: hanya
   "terverifikasi" persis yang membuka. */
function parseEdgeOrder(
  value: unknown,
  account: KasolProfile,
  fallback: Partial<{
    blueprintKey: string;
    packageKey: PackageKey;
    bundleApp: string | null;
    amount: number | null;
    amountBeforeDiscount: number | null;
    promoCode: string;
    promoDiscount: number;
    paymentMethod: PublicOrder["paymentMethod"];
    referralCode: string;
    note: string;
    status: OrderStatus;
  }> = {},
): PublicOrder | null {
  const row = asRecord(value);
  const id = nullText(row.id) ?? nullText(row.order_id) ?? nullText(row.orderId);
  const blueprintKey =
    nullText(row.blueprint_key) ??
    nullText(row.blueprintKey) ??
    fallback.blueprintKey ??
    "";
  const blueprintSlug =
    WEBSITE_SLUG_BY_KEY[blueprintKey] ??
    nullText(row.blueprint_slug) ??
    nullText(row.blueprintSlug) ??
    websiteSlugFor(
      blueprintKey
        .replace(/^IB-/i, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
    );
  if (!id || !blueprintSlug) return null;
  const packageRaw = nullText(row.package_key) ?? nullText(row.packageKey) ?? nullText(row.package);
  const packageKey: PackageKey =
    packageRaw === "blueprint_app" ||
    packageRaw === "blueprint_template" ||
    packageRaw === "blueprint_app_template" ||
    packageRaw === "blueprint"
      ? packageRaw
      : (fallback.packageKey ?? "blueprint");
  /* bundle_app string bebas dari server/katalog; kosong = tanpa
     aplikasi bundle, tidak diganti aplikasi default. */
  const bundleApp: string | null =
    nullText(row.bundle_app) ??
    nullText(row.bundleApp) ??
    fallback.bundleApp ??
    null;
  const methodRaw =
    nullText(row.payment_method) ?? nullText(row.paymentMethod);
  const paymentMethod: PublicOrder["paymentMethod"] =
    methodRaw === "qris"
      ? "qris"
      : methodRaw === "transfer_bank" || methodRaw === "transfer"
        ? "transfer_bank"
        : (fallback.paymentMethod ?? null);
  const createdAt =
    nullText(row.created_at) ?? nullText(row.createdAt) ?? new Date().toISOString();
  const proofRaw = asRecord(row.proof);
  const proofPath =
    nullText(row.proof_path) ?? nullText(row.proofPath) ?? nullText(proofRaw.path);
  const proofUploadedAt =
    nullText(row.proof_uploaded_at) ??
    nullText(row.proofUploadedAt) ??
    nullText(proofRaw.uploaded_at) ??
    nullText(proofRaw.uploadedAt);
  const hasProof =
    !!proofPath ||
    !!proofUploadedAt ||
    row.has_proof === true ||
    row.hasProof === true ||
    Object.keys(proofRaw).length > 0;
  const proofUrl =
    nullText(row.proof_url) ??
    nullText(row.proofUrl) ??
    nullText(proofRaw.url) ??
    nullText(proofRaw.signed_url) ??
    nullText(proofRaw.signedUrl);
  const ext =
    proofPath?.split(".").pop()?.toLowerCase() ??
    nullText(proofRaw.file_name)?.split(".").pop()?.toLowerCase() ??
    "";
  const amount = priceOrNull(row.amount) ?? fallback.amount ?? null;
  const amountBeforeDiscount =
    priceOrNull(row.amount_before_discount) ??
    priceOrNull(row.amountBeforeDiscount) ??
    fallback.amountBeforeDiscount ??
    amount;
  const promoDiscount =
    priceOrNull(row.promo_discount) ??
    priceOrNull(row.promoDiscount) ??
    priceOrNull(row.discount_amount) ??
    (amount !== null && amountBeforeDiscount !== null
      ? Math.max(0, amountBeforeDiscount - amount)
      : (fallback.promoDiscount ?? 0));
  return {
    id,
    orderRef:
      nullText(row.order_ref) ??
      nullText(row.orderRef) ??
      `IB-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`,
    name: nullText(row.buyer_name) ?? nullText(row.buyerName) ?? account.name,
    whatsapp: maskWa(
      nullText(row.buyer_wa) ?? nullText(row.buyerWa) ?? account.wa,
    ),
    blueprintKey,
    blueprintSlug,
    package: packageKey,
    bundleApp,
    amount,
    amountBeforeDiscount,
    uniqueCode:
      priceOrNull(row.unique_code) ?? priceOrNull(row.uniqueCode) ?? null,
    payableAmount:
      priceOrNull(row.payable_amount) ??
      priceOrNull(row.payableAmount) ??
      (amount !== null &&
      (priceOrNull(row.unique_code) ?? priceOrNull(row.uniqueCode)) !== null
        ? amount +
          (priceOrNull(row.unique_code) ?? priceOrNull(row.uniqueCode) ?? 0)
        : amount),
    expiresAt: nullText(row.expires_at) ?? nullText(row.expiresAt),
    promoCode:
      nullText(row.promo_code) ??
      nullText(row.promoCode) ??
      fallback.promoCode ??
      "",
    promoDiscount,
    paymentMethod,
    referralCode:
      nullText(row.referral_code) ??
      nullText(row.referralCode) ??
      fallback.referralCode ??
      "",
    note: nullText(row.note) ?? fallback.note ?? "",
    status:
      orderStatusOrNull(row.status) ?? fallback.status ?? "menunggu_pembayaran",
    createdAt,
    verifiedAt: nullText(row.verified_at) ?? nullText(row.verifiedAt),
    proof: hasProof
      ? {
          fileName:
            nullText(proofRaw.file_name) ??
            nullText(proofRaw.fileName) ??
            `bukti-bayar.${ext || "jpg"}`,
          contentType:
            nullText(proofRaw.content_type) ??
            nullText(proofRaw.contentType) ??
            (ext === "png"
              ? "image/png"
              : ext === "webp"
                ? "image/webp"
                : "image/jpeg"),
          uploadedAt: proofUploadedAt ?? createdAt,
          url: proofUrl,
        }
      : null,
  };
}

/** Ambil objek pesanan dari respons Edge Function ({order} atau datar). */
function edgeOrderRecord(data: Record<string, unknown>): unknown {
  if (data.order && typeof data.order === "object") return data.order;
  if (data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
    return data.data;
  }
  return data;
}

/* Cache signed URL bukti per pesanan: getState dipolling 30 detik,
   jadi proof_url tidak perlu dipanggil ulang selama URL sebelumnya
   masih segar. */
const proofUrlCache = new Map<string, { url: string; expiresAt: number }>();

async function fetchProofUrl(orderId: string): Promise<string | null> {
  const cached = proofUrlCache.get(orderId);
  if (cached && cached.expiresAt > Date.now()) return cached.url;
  try {
    const data = await callEdgeFunction(
      "ide-bisnis-orders",
      { action: "proof_url", order_id: orderId },
      (code) =>
        ordersErrorMessage(
          code,
          "Bukti bayar lagi nggak bisa dibuka. Coba lagi sebentar ya.",
        ),
    );
    const url =
      nullText(data.url) ??
      nullText(data.signed_url) ??
      nullText(data.signedUrl) ??
      nullText(data.proof_url) ??
      nullText(asRecord(data.proof).url);
    if (url) {
      proofUrlCache.set(orderId, { url, expiresAt: Date.now() + 10 * 60_000 });
    }
    return url;
  } catch {
    // URL bukti gagal diambil tidak menggagalkan daftar pesanan.
    return null;
  }
}

/* Kode promo dinormalkan sama seperti Edge Function Control:
   trim + huruf besar, maks 32 karakter. */
function normalizePromoCode(value: string): string {
  return value.trim().toUpperCase().slice(0, 32);
}

/* --- Salinan edit dokumen Template SOP (server, mengikuti akun) ---
   Sumber kebenaran: tabel ide_bisnis_template_edits di Supabase
   Control lewat Edge Function ide-bisnis-learning (get_state /
   save_template_edit / reset_template_edit, JWT Akun Kasol, gerbang
   paket +SOP terverifikasi dicek server). Isi divalidasi batas
   yang sama dengan editor + server (judul/bagian maks 200,
   Tujuan/Kapan maks 1.000, poin maks 2.000 huruf, maks 30 bagian x
   60 poin, tidak ada yang kosong); baris rusak dilewati diam-diam.

   Salinan lokal lama (localStorage per gid, masa sebelum penyimpanan
   server ada) dimigrasikan sekali saat login: bila server belum
   punya salinan dokumen itu, salinan lokal diunggah lewat
   save_template_edit yang sama; berhasil -> salinan lokal dokumen
   itu dibuang karena sudah pindah ke akun, gagal/ditolak gerbang ->
   salinan lokal TIDAK dihapus diam-diam, tetap tampil berlabel
   source "device" dan dicoba lagi pada sesi login berikutnya. */
function templateEditsKey(gid: string): string {
  return `idebisnis-template-edits-akun-${gid}`;
}

function parseTemplateEditContent(value: unknown): TemplateEditContent | null {
  const row = asRecord(value);
  const title = nullText(row.title);
  const purpose = nullText(row.purpose);
  const useWhen = nullText(row.useWhen);
  if (!title || title.length > 200) return null;
  if (!purpose || purpose.length > 1000) return null;
  if (!useWhen || useWhen.length > 1000) return null;
  if (!Array.isArray(row.sections) || row.sections.length < 1 || row.sections.length > 30) {
    return null;
  }
  const sections: TemplateEditContent["sections"] = [];
  for (const rawSection of row.sections) {
    const section = asRecord(rawSection);
    const heading = nullText(section.heading);
    if (!heading || heading.length > 200) return null;
    if (!Array.isArray(section.items) || section.items.length < 1 || section.items.length > 60) {
      return null;
    }
    const items: string[] = [];
    for (const rawItem of section.items) {
      const item = nullText(rawItem);
      if (!item || item.length > 2000) return null;
      items.push(item);
    }
    sections.push({ heading, items });
  }
  return { title, purpose, useWhen, sections };
}

/* Salinan lokal lama per gid (hanya untuk migrasi; bukan lagi tempat
   menyimpan salinan baru). */
function readLocalTemplateEdits(gid: string): TemplateEdit[] {
  try {
    const raw = window.localStorage.getItem(templateEditsKey(gid));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const edits: TemplateEdit[] = [];
    for (const value of parsed) {
      const row = asRecord(value);
      const blueprintSlug = nullText(row.blueprintSlug);
      const documentId = nullText(row.documentId);
      const updatedAt = nullText(row.updatedAt);
      const content = parseTemplateEditContent(row.content);
      if (!blueprintSlug || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(blueprintSlug)) continue;
      if (!documentId || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(documentId)) continue;
      if (!content || !updatedAt) continue;
      edits.push({ blueprintSlug, documentId, content, updatedAt, source: "device" });
    }
    return edits;
  } catch {
    return [];
  }
}

/* Buang satu salinan lokal lama sesudah salinannya pasti ada di
   server (migrasi berhasil / simpan eksplisit) atau sesudah pengguna
   eksplisit mengembalikan dokumen ke asli. Best-effort: gagal buang
   tidak menggagalkan aksi server yang sudah berhasil. */
function pruneLocalTemplateEdit(
  gid: string,
  blueprintSlug: string,
  documentId: string,
): void {
  try {
    const rest = readLocalTemplateEdits(gid).filter(
      (edit) =>
        !(edit.blueprintSlug === blueprintSlug && edit.documentId === documentId),
    );
    if (rest.length === 0) {
      window.localStorage.removeItem(templateEditsKey(gid));
    } else {
      window.localStorage.setItem(templateEditsKey(gid), JSON.stringify(rest));
    }
  } catch {
    /* salinan lokal lama bersifat best-effort */
  }
}

function parseServerTemplateEdit(value: unknown): TemplateEdit | null {
  const row = asRecord(value);
  const blueprintSlug =
    nullText(row.website_slug) ??
    WEBSITE_SLUG_BY_KEY[nullText(row.blueprint_key) ?? ""] ??
    nullText(row.blueprint_slug) ??
    "";
  const documentId = nullText(row.document_id) ?? "";
  const content = parseTemplateEditContent(row.content);
  const updatedAt = nullText(row.updated_at) ?? "";
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(blueprintSlug)) return null;
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(documentId)) return null;
  if (!content || !updatedAt) return null;
  return { blueprintSlug, documentId, content, updatedAt, source: "account" };
}

const TEMPLATE_EDIT_INVALID =
  "Isi dokumen belum valid: judul, Tujuan, Kapan dipakai, judul bagian, dan setiap poin wajib terisi dalam batas hurufnya.";

function templateEditErrorMessage(code: string, data: Record<string, unknown>, fallback: string): string {
  if (code === "invalid_request" || code === "invalid_body") {
    return TEMPLATE_EDIT_INVALID;
  }
  return learningErrorMessage(code, data, fallback);
}

/* Simpan salinan ke server; gerbang paket +SOP terverifikasi
   ditegakkan Edge Function dari pesanan Control atas nama sesi ini,
   bukan dari klaim browser. */
async function saveTemplateEditToServer(
  blueprintSlug: string,
  documentId: string,
  content: TemplateEditContent,
): Promise<TemplateEdit> {
  await fetchCatalog();
  const control = BLUEPRINT_CONTROL[blueprintSlug];
  if (!control) throw new Error("Blueprint tidak dikenal.");
  const data = await callEdgeFunction(
    "ide-bisnis-learning",
    {
      action: "save_template_edit",
      blueprint_key: control.key,
      document_id: documentId,
      content,
    },
    (code, errData) =>
      templateEditErrorMessage(
        code,
        errData,
        "Salinan dokumen gagal disimpan ke akunmu. Coba lagi sebentar ya.",
      ),
  );
  const saved = parseServerTemplateEdit(data.template_edit);
  return (
    saved ?? {
      blueprintSlug,
      documentId,
      content,
      updatedAt: new Date().toISOString(),
      source: "account" as const,
    }
  );
}

/* Migrasi salinan lokal lama dicoba sekali per dokumen per sesi
   halaman (getState dipolling berkala, jangan unggah berulang);
   sesi login berikutnya mencoba lagi yang belum berhasil. */
const templateMigrationAttempted = new Set<string>();

async function migrateLocalTemplateEdits(
  gid: string,
  serverEdits: TemplateEdit[],
): Promise<TemplateEdit[]> {
  const local = readLocalTemplateEdits(gid);
  if (local.length === 0) return serverEdits;
  const merged = [...serverEdits];
  const serverKeys = new Set(
    serverEdits.map((edit) => `${edit.blueprintSlug}/${edit.documentId}`),
  );
  for (const edit of local) {
    const key = `${edit.blueprintSlug}/${edit.documentId}`;
    // Server sudah punya salinan dokumen itu: salinan server yang
    // tampil; salinan lokal lama dibiarkan apa adanya, tidak dihapus
    // diam-diam dan tidak menimpa server.
    if (serverKeys.has(key)) continue;
    const attemptKey = `${gid}/${key}/${edit.updatedAt}`;
    if (templateMigrationAttempted.has(attemptKey)) {
      merged.push(edit);
      continue;
    }
    templateMigrationAttempted.add(attemptKey);
    try {
      const saved = await saveTemplateEditToServer(
        edit.blueprintSlug,
        edit.documentId,
        edit.content,
      );
      pruneLocalTemplateEdit(gid, edit.blueprintSlug, edit.documentId);
      merged.push(saved);
    } catch {
      // Gagal/ditolak gerbang: salinan lokal tetap ada dan tetap
      // tampil berlabel perangkat ini, tidak hilang diam-diam.
      merged.push(edit);
    }
  }
  return merged;
}

function assertTemplateTarget(blueprintSlug: string, documentId: string): void {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(blueprintSlug)) {
    throw new Error("Blueprint tidak dikenal.");
  }
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(documentId)) {
    throw new Error("Dokumen template tidak dikenal.");
  }
}


/* --- Referral: tier fee + statistik dari Control ---
   Skema keputusan pemilik 2026-12-13 (sama dengan React): fee
   bertingkat per bulan kalender dari item terverifikasi bulan itu
   (Bronze 1-10 item 8%, Silver 11-50 item 10%, Gold 51+ item
   15%); persen tier final berlaku ke semua item bulan itu, tier
   reset tiap bulan, cap Rp300.000/item, minimal pencairan
   Rp100.000. Angka per akun HANYA dari RPC referral_stats
   (authenticated, pola Mitra account_my_ide_referral) apa adanya —
   client tidak menghitung fee/tier sendiri; Edge ide-bisnis-orders
   tidak punya aksi referral_stats, jadi jangan panggil ke sana
   (selalu invalid_request -> label "Belum terbaca"). Bila RPC
   gagal dibaca hasilnya jujur belum tersedia, saldo tidak pernah
   dikarang. Riwayat transaksi hanya diisi bila server mengirim
   daftar itemnya. */
export interface ReferralTransaction {
  name: string;
  packageLabel: string;
  amount: number;
  fee: number | null;
  verified: boolean;
  date: string | null;
}

export interface ReferralSummary {
  code: string;
  statsAvailable: boolean;
  isMitra: boolean | null;
  verifiedSales: number | null;
  monthItems: number | null;
  tier: number | null;
  tierPct: number | null;
  nextTierAt: number | null;
  feeAccrued: number | null;
  feeReady: number | null;
  feePending: number | null;
  feeThisMonth: number | null;
  payoutMin: number;
  feeCap: number;
  payoutDueDate: string | null;
  transactions: ReferralTransaction[];
}

const REFERRAL_FEE_CAP = 300_000;
const REFERRAL_PAYOUT_MIN = 100_000;

interface ReferralStats {
  available: boolean;
  code: string;
  isMitra: boolean | null;
  verifiedSales: number | null;
  monthItems: number | null;
  tier: number | null;
  tierPct: number | null;
  nextTierAt: number | null;
  feeAccrued: number | null;
  feeReady: number | null;
  feePending: number | null;
  feeThisMonth: number | null;
  payoutMin: number | null;
  feeCap: number | null;
  payoutDueDate: string | null;
  transactions: ReferralTransaction[];
}

const REFERRAL_STATS_UNAVAILABLE: ReferralStats = {
  available: false,
  code: "",
  isMitra: null,
  verifiedSales: null,
  monthItems: null,
  tier: null,
  tierPct: null,
  nextTierAt: null,
  feeAccrued: null,
  feeReady: null,
  feePending: null,
  feeThisMonth: null,
  payoutMin: null,
  feeCap: null,
  payoutDueDate: null,
  transactions: [],
};

const referralStatsCache = new Map<
  string,
  { stats: ReferralStats; expiresAt: number }
>();

/* Nama item riwayat dari server: blueprint (bentuk orders) atau
   item_ref blueprint_key (bentuk items, mis. IB-KOPI-GEROBAKAN ->
   "Kopi Gerobakan"); tanpa keduanya label aplikasi asalnya. Item
   TES ditandai apa adanya, tidak disembunyikan. */
function referralItemName(row: Record<string, unknown>): string {
  const named =
    nullText(row.blueprint_name) ??
    nullText(row.blueprint) ??
    nullText(row.product_name) ??
    nullText(row.name) ??
    nullText(row.title);
  if (named) return named;
  const itemRef = nullText(row.item_ref);
  if (itemRef) {
    const slug = WEBSITE_SLUG_BY_KEY[itemRef] ?? itemRef.replace(/^IB-/, "");
    const words = slug
      .toLowerCase()
      .split(/[-_]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    if (words) return words;
  }
  const app = nullText(row.app_type);
  return app === "idebisnis" ? "Blueprint Ide Bisnis" : "Item Kasir Solo";
}

function parseReferralTransactions(raw: unknown): ReferralTransaction[] {
  if (!Array.isArray(raw)) return [];
  const txs: ReferralTransaction[] = [];
  for (const item of raw) {
    const row = asRecord(item);
    const amount =
      priceOrNull(row.amount) ??
      priceOrNull(row.item_price) ??
      priceOrNull(row.final_amount) ??
      priceOrNull(row.total_amount) ??
      priceOrNull(row.price);
    if (amount === null) continue;
    const status = nullText(row.status);
    const isTest = row.is_test === true;
    txs.push({
      name: referralItemName(row) + (isTest ? " (TES)" : ""),
      packageLabel:
        nullText(row.package_label) ?? nullText(row.package) ?? "",
      amount,
      /* Fee per item hanya bila server mengirimnya; client tidak
         menghitung sendiri dari persen tier. */
      fee:
        priceOrNull(row.fee) ??
        priceOrNull(row.fee_amount) ??
        priceOrNull(row.commission),
      verified: status === null || status === "terverifikasi",
      date:
        nullText(row.verified_at) ??
        nullText(row.verifiedAt) ??
        nullText(row.created_at) ??
        nullText(row.date),
    });
  }
  return txs;
}

/* Statistik referral akun login dari RPC referral_stats (JWT sesi,
   authenticated saja; anon ditolak server). Bentuk respons skema
   bulanan: items_this_month, tier_name/tier_name_this_month,
   tier_pct, fee_this_month/fee_estimate_this_month,
   fee_test_this_month, fee_total, fee_ready, payout_min,
   fee_cap_per_item, payout_due_date, is_mitra, items[]/orders[].
   RPC account_my_ide_referral (yang dipakai Mitra) jadi cadangan
   bila referral_stats belum ada di lingkungan server itu. */
async function fetchReferralStats(gid: string): Promise<ReferralStats> {
  const cached = referralStatsCache.get(gid);
  if (cached && cached.expiresAt > Date.now()) return cached.stats;
  let stats: ReferralStats = REFERRAL_STATS_UNAVAILABLE;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    let jwt = sessionData.session?.access_token;
    if (!jwt) throw new Error(SESSION_EXPIRED);
    let res = await supabasePost("/rest/v1/rpc/referral_stats", {}, jwt);
    if (res.status === 401) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      const nextJwt = refreshed.session?.access_token;
      if (nextJwt && nextJwt !== jwt) {
        jwt = nextJwt;
        res = await supabasePost("/rest/v1/rpc/referral_stats", {}, jwt);
      }
    }
    if (res.status === 404 || strField(res.data, "code") === "PGRST202") {
      res = await supabasePost(
        "/rest/v1/rpc/account_my_ide_referral",
        {},
        jwt,
      );
    }
    const root = res.data;
    if (res.status < 200 || res.status >= 300 || root.ok !== true) {
      throw new Error("referral_stats tidak terbaca");
    }
    const itemsRaw = Array.isArray(root.orders)
      ? root.orders
      : Array.isArray(root.items)
        ? root.items
        : null;
    const transactions = parseReferralTransactions(itemsRaw);
    const tierName = (
      nullText(root.tier_name_this_month) ??
      nullText(root.tier_name) ??
      ""
    ).toLowerCase();
    const tierPct = priceOrNull(root.tier_pct) ?? priceOrNull(root.tierPct);
    const tier =
      tierName === "gold"
        ? 3
        : tierName === "silver"
          ? 2
          : tierName === "bronze"
            ? 1
            : tierPct === 15
              ? 3
              : tierPct === 10
                ? 2
                : tierPct === 8
                  ? 1
                  : priceOrNull(root.tier);
    const isMitra =
      typeof root.is_mitra === "boolean" ? root.is_mitra : null;
    const feeAccrued =
      priceOrNull(root.fee_total) ??
      priceOrNull(root.fee_accrued) ??
      priceOrNull(root.feeAccrued);
    const feeReady =
      priceOrNull(root.fee_ready) ??
      priceOrNull(root.feeReady) ??
      priceOrNull(root.payout_ready) ??
      priceOrNull(root.balance_for_license);
    const feeThisMonthRaw =
      priceOrNull(root.fee_estimate_this_month) ??
      priceOrNull(root.fee_this_month);
    const feeTestThisMonth = priceOrNull(root.fee_test_this_month) ?? 0;
    stats = {
      available: true,
      code: nullText(root.code) ?? "",
      isMitra,
      verifiedSales:
        priceOrNull(root.sales) ??
        priceOrNull(root.verified_sales) ??
        (itemsRaw ? transactions.length : null),
      monthItems:
        priceOrNull(root.items_this_month) ??
        priceOrNull(root.month_items) ??
        priceOrNull(root.monthItems),
      tier,
      tierPct,
      /* Ambang tier berikutnya dari skema server (Silver mulai
         item ke-11, Gold ke-51); akun non-mitra tier-nya tetap
         Bronze di server, jadi tidak dijanjikan naik tier. */
      nextTierAt:
        priceOrNull(root.next_tier_at) ??
        (isMitra === false
          ? null
          : tier === 1
            ? 11
            : tier === 2
              ? 51
              : null),
      feeAccrued,
      feeReady,
      feePending:
        priceOrNull(root.fee_pending) ??
        (feeAccrued !== null && feeReady !== null
          ? Math.max(0, feeAccrued - feeReady)
          : null),
      /* Fee bulan berjalan tanpa item TES (fee TES tidak cair). */
      feeThisMonth:
        feeThisMonthRaw !== null
          ? Math.max(0, feeThisMonthRaw - feeTestThisMonth)
          : null,
      payoutMin: priceOrNull(root.payout_min),
      feeCap: priceOrNull(root.fee_cap_per_item) ?? priceOrNull(root.fee_cap),
      payoutDueDate: nullText(root.payout_due_date),
      transactions,
    };
  } catch {
    stats = REFERRAL_STATS_UNAVAILABLE;
  }
  referralStatsCache.set(gid, {
    stats,
    /* Umur cache seirama polling getState (30 detik) supaya
       tier/item/fee tidak tertinggal menit-an dari pesanan dan
       progress yang segar tiap polling; gagal baca juga dicoba
       lagi pada polling berikutnya. */
    expiresAt: Date.now() + 30_000,
  });
  return stats;
}

async function referralSummaryFor(
  profile: KasolProfile,
): Promise<ReferralSummary> {
  const stats = await fetchReferralStats(profile.gid || profile.wa);
  return {
    code: profile.referralCode || stats.code,
    statsAvailable: stats.available,
    isMitra: stats.isMitra,
    verifiedSales: stats.verifiedSales,
    monthItems: stats.monthItems,
    tier: stats.tier,
    tierPct: stats.tierPct,
    nextTierAt: stats.nextTierAt,
    feeAccrued: stats.feeAccrued,
    feeReady: stats.feeReady,
    feePending: stats.feePending,
    feeThisMonth: stats.feeThisMonth,
    payoutMin: stats.payoutMin ?? REFERRAL_PAYOUT_MIN,
    feeCap: stats.feeCap ?? REFERRAL_FEE_CAP,
    payoutDueDate: stats.payoutDueDate,
    transactions: stats.transactions,
  };
}

/* --- Favorit blueprint per Akun Kasol ---
   Sumber kebenaran: tabel ide_bisnis_favorites di Supabase
   lewat Edge Function ide-bisnis-learning aksi toggle_favorite
   + get_state.favorites (JWT sesi, sama seperti progress/
   worksheet) supaya favorit mengikuti akun antarperangkat.
   Tidak ada salinan lokal: gagal simpan dilaporkan apa adanya. */
function parseFavoriteSlugs(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const slugs: string[] = [];
  for (const item of value) {
    let slug: string | null = null;
    if (typeof item === "string") {
      slug = WEBSITE_SLUG_BY_KEY[item] ?? websiteSlugFor(item);
    } else {
      const row = asRecord(item);
      const key = nullText(row.blueprint_key);
      const raw =
        nullText(row.website_slug) ?? nullText(row.blueprint_slug);
      slug =
        (key ? (WEBSITE_SLUG_BY_KEY[key] ?? null) : null) ??
        (raw ? websiteSlugFor(raw) : null);
    }
    if (slug && !slugs.includes(slug)) slugs.push(slug);
  }
  return slugs;
}


/* Sinyal perangkat stabil untuk reservasi kode unik anon
   (anti-abuse server, pola React): id acak per browser, bukan
   identitas pengguna. */
export function deviceSignal(): string {
  try {
    const existing = window.localStorage.getItem("kasol_device_id");
    if (existing) return existing;
    const created = crypto.randomUUID();
    window.localStorage.setItem("kasol_device_id", created);
    return created;
  } catch {
    return "";
  }
}

/* --- Konten CMS tayang (site_content.ide_bisnis_cms_*) ---
   Satu baris per blueprint di Supabase Control. Dibaca dengan
   JWT sesi bila masuk (pembeli terverifikasi menerima Bab 3+ dan
   isi SOP penuh dari server), anon bila belum (preview Bab 1–2 +
   judul bab/dokumen; isi berbayar dikosongkan server). Hanya
   status tayang/tampil yang diterapkan. Hasilnya mengisi
   registri cms-live yang dibaca chaptersFor/templatesFor/
   worksheetFor, jadi materi semua blueprint berasal dari
   Supabase, bukan bundel. */
/* Parser CMS toleran per item: satu item melanggar batas
   TIDAK lagi membuang seluruh bab/worksheet/SOP blueprint itu
   (dulu: satu checklist/poin kepanjangan -> parse null ->
   halaman jatuh ke salinan bundel basi). Teks kepanjangan
   dipangkas, item tak berbentuk dilewati, sisanya tetap tampil
   dari CMS. Gagal total (bukan array/kosong) tetap null dan
   pemanggil menampilkan "belum terbaca" jujur. */
function cmsStr(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const t = value.trim();
  return t ? t.slice(0, max) : null;
}
function cmsStrArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    const t = cmsStr(item, maxLen);
    if (t !== null) out.push(t);
    if (out.length >= maxItems) break;
  }
  return out;
}
function parseCmsChapters(value: unknown): Chapter[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const chapters: Chapter[] = [];
  for (const raw of value.slice(0, 60)) {
    const row = asRecord(raw);
    const title = cmsStr(row.title, 300);
    if (!title) continue;
    const subtitle = cmsStr(row.subtitle, 500) ?? "";
    const summary = cmsStr(row.summary, 5000) ?? "";
    const documents = cmsStrArray(row.documents ?? [], 40, 120);
    /* Bab terkunci (Bab 3+ untuk yang belum terverifikasi) memang
       dikirim server dengan checklist + sections KOSONG — judul,
       subtitle, dan ringkasannya tetap ada supaya mode belajar
       bisa menampilkan bab itu sebagai terkunci. */
    const checklist = cmsStrArray(row.checklist ?? [], 60, 2000);
    const rawSections = Array.isArray(row.sections) ? row.sections : [];
    const sections: NonNullable<Chapter["sections"]> = [];
    for (const rawSection of rawSections.slice(0, 60)) {
      const section = asRecord(rawSection);
      const heading = cmsStr(section.heading, 500) ?? "";
      const paragraphs = cmsStrArray(section.paragraphs, 100, 10000);
      const bullets = cmsStrArray(section.bullets, 100, 5000);
      const note = cmsStr(section.note, 5000);
      if (!heading && !paragraphs.length && !bullets.length && !note) continue;
      sections.push({
        heading,
        ...(paragraphs.length ? { paragraphs } : {}),
        ...(bullets.length ? { bullets } : {}),
        ...(note ? { note } : {}),
      });
    }
    chapters.push({ title, subtitle, summary, sections, documents, checklist });
  }
  return chapters.length ? chapters : null;
}
function parseCmsWorksheet(value: unknown): Record<number, WsGroup[]> | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const out: Record<number, WsGroup[]> = {};
  for (let i = 0; i < Math.min(value.length, 60); i += 1) {
    const rawGroups = value[i];
    const groups: WsGroup[] = [];
    if (Array.isArray(rawGroups)) {
      for (const rawGroup of rawGroups.slice(0, 60)) {
        const group = asRecord(rawGroup);
        if (
          typeof group.checklistIndex !== "number" ||
          !Number.isInteger(group.checklistIndex) ||
          group.checklistIndex < 0 ||
          !Array.isArray(group.fields)
        ) {
          continue;
        }
        const fields: WsGroup["fields"] = [];
        for (const rawField of group.fields.slice(0, 80)) {
          const field = asRecord(rawField);
          const key = cmsStr(field.key, 60);
          if (!key || !/^[a-z0-9_]+$/.test(key)) continue;
          fields.push({
            key,
            label: cmsStr(field.label, 300) ?? key,
            type: field.type === "number" || field.type === "textarea" ? field.type : "text",
            placeholder: cmsStr(field.placeholder, 500) ?? "",
            ...(cmsStr(field.unit, 40) ? { unit: cmsStr(field.unit, 40) as string } : {}),
            ...(field.required === true ? { required: true } : {}),
          });
        }
        if (!fields.length) continue;
        groups.push({
          checklistIndex: group.checklistIndex,
          ...(cmsStr(group.hint, 2000) ? { hint: cmsStr(group.hint, 2000) as string } : {}),
          ...(group.competitors === true ? { competitors: true } : {}),
          fields,
        });
      }
    }
    out[i] = groups;
  }
  return Object.values(out).some((g) => g.length > 0) ? out : null;
}
function parseCmsSop(value: unknown): TemplateDocument[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const docs: TemplateDocument[] = [];
  const seen = new Set<string>();
  for (const raw of value.slice(0, 80)) {
    const row = asRecord(raw);
    const id = cmsStr(row.id, 80);
    const title = cmsStr(row.title, 300);
    if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id) || !title || seen.has(id)) continue;
    seen.add(id);
    const sections: TemplateDocument["sections"] = [];
    const rawSections = Array.isArray(row.sections) ? row.sections : [];
    for (const rawSection of rawSections.slice(0, 60)) {
      const section = asRecord(rawSection);
      const heading = cmsStr(section.heading, 500) ?? "";
      const items = cmsStrArray(section.items, 100, 5000);
      if (!heading && !items.length) continue;
      sections.push({ heading, items });
    }
    docs.push({
      id,
      category: cmsStr(row.category, 120) ?? "",
      title,
      purpose: cmsStr(row.purpose, 2000) ?? "",
      useWhen: cmsStr(row.useWhen, 2000) ?? "",
      sections,
    });
  }
  return docs.length ? docs : null;
}

/* CMS dibaca per blueprint yang sedang dibuka saja (slug
   website): satu baris ±36KB, bukan 44 blueprint sekaligus
   ±1,2MB yang lewat transport ruang/webview sering gagal atau
   timeout sampai klik kartu bab/dokumen jatuh ke halaman
   kosong "belum terbaca". Tanpa slug = menyeluruh (cadangan).
   Gagal sekali dicoba lagi sekali: satu gangguan transport
   tidak boleh mengosongkan mode belajar/template. */
async function fetchCmsContent(
  slugs?: string[],
): Promise<{ reachable: boolean; signature: string }> {
  if (!supabaseConfigured) return { reachable: false, signature: "" };
  const wanted = [...new Set((slugs ?? []).filter(Boolean))];
  const keys = wanted.map(
    (slug) =>
      `ide_bisnis_cms_${(BLUEPRINT_CONTROL[slug]?.catalogSlug ?? catalogSlugFor(slug)).replace(/-/g, "_")}`,
  );
  const filter = keys.length
    ? keys.length === 1
      ? `key=eq.${keys[0]}`
      : `key=in.(${keys.join(",")})`
    : "key=like.ide_bisnis_cms_*";
  /* Preview Bab 1–2 terbuka tanpa login, jadi baca CMS tidak
     boleh bergantung sesi: getSession dibatasi waktu (di webview
     ruang origin buram localStorage melempar dan sesi bisa
     menggantung). Leg JWT dicoba dulu supaya pembeli
     terverifikasi menerima isi penuh, tetapi respons ok saja
     TIDAK cukup: policy SELECT site_content saat ini hanya
     untuk anon, sehingga JWT login bisa dibalas 200 dengan []
     kosong. Leg yang gagal, tidak terparse, 0 baris, atau tidak
     menghasilkan bab/SOP usable selalu lanjut ke salinan publik
     anon (sudah dipangkas preview oleh server). Slug hanya
     ditandai loaded bila hasil akhirnya benar-benar punya
     bab/SOP; hasil kosong tidak boleh mengunci chaptersFor ke
     "belum terbaca" permanen. */
  const jwt = await Promise.race([
    supabase.auth
      .getSession()
      .then(({ data }) => data.session?.access_token)
      .catch(() => undefined),
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 3000)),
  ]);
  const legs: Array<{ leg: "jwt" | "anon"; bearer: string }> = jwt
    ? [
        { leg: "jwt", bearer: jwt },
        { leg: "anon", bearer: SUPABASE_ANON_KEY },
        { leg: "anon", bearer: SUPABASE_ANON_KEY },
      ]
    : [
        { leg: "anon", bearer: SUPABASE_ANON_KEY },
        { leg: "anon", bearer: SUPABASE_ANON_KEY },
      ];
  const next: Record<string, CmsOverride> = {};
  const usableSlugs = new Set<string>();
  const isUsable = (override: CmsOverride | undefined): boolean =>
    Boolean(override?.chapters?.length || override?.sopDocuments?.length);
  const allWantedUsable = (): boolean =>
    wanted.length > 0 && wanted.every((slug) => usableSlugs.has(slug));

  for (let attempt = 0; attempt < legs.length; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
    const { leg, bearer } = legs[attempt];
    let status = 0;
    let rowCount = 0;
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/site_content?select=key,value&${filter}`,
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${bearer}`,
          },
          /* Pola transport terbukti di ruang Muse, sama
             supabasePost: mode cors + credentials omit + no-store. */
          mode: "cors",
          credentials: "omit",
          cache: "no-store",
          signal:
            typeof AbortSignal !== "undefined" &&
            typeof AbortSignal.timeout === "function"
              ? AbortSignal.timeout(20000)
              : undefined,
        },
      );
      status = res.status;
      if (!res.ok) {
        console.warn(`[cms] leg=${leg} status=${status} rows=0 usable=${usableSlugs.size}`);
        continue;
      }
      const rows = (await res.json().catch(() => null)) as unknown;
      if (!Array.isArray(rows)) {
        console.warn(`[cms] leg=${leg} status=${status} rows=unparsed usable=${usableSlugs.size}`);
        continue;
      }
      rowCount = rows.length;
      for (const rawRow of rows) {
        const row = asRecord(rawRow);
        const key = nullText(row.key) ?? "";
        let doc: unknown = row.value;
        if (typeof doc === "string") {
          try { doc = JSON.parse(doc) as unknown; } catch { continue; }
        }
        const docRec = asRecord(doc);
        const docStatus = nullText(docRec.status);
        if (docStatus !== "tayang" && docStatus !== "tampil") continue;
        const content = asRecord(docRec.content);
        const bp = asRecord(content.blueprint);
        const catalogSlug =
          nullText(docRec.slug) ??
          nullText(bp.slug) ??
          key.replace(/^ide_bisnis_cms_/, "").replace(/_/g, "-");
        const slug = websiteSlugFor(catalogSlug);
        /* Salinan anon preview tidak menimpa isi penuh leg JWT
           yang sudah usable untuk slug yang sama. */
        if (usableSlugs.has(slug)) continue;
        const chapters = parseCmsChapters(content.chapters);
        const worksheet = parseCmsWorksheet(content.worksheet);
        const sop = parseCmsSop(content.sop ?? content.templates);
        const override: CmsOverride = {
          updatedAt: nullText(docRec.updatedAt),
        };
        const imageUrl = nullText(docRec.imageUrl) ?? nullText(docRec.image_url);
        if (imageUrl) override.imageUrl = imageUrl;
        /* Bab + worksheet diterapkan sepasang dan sejajar
           jumlahnya, sama seperti React LIVE, supaya gerbang
           checklist tidak menunjuk struktur yang tidak tampil. */
        if (
          chapters &&
          worksheet &&
          Object.keys(worksheet).length === chapters.length
        ) {
          override.chapters = chapters;
          override.worksheet = worksheet;
        } else if (chapters) {
          override.chapters = chapters;
        }
        if (sop && new Set(sop.map((d) => d.id)).size === sop.length) {
          override.sopDocuments = sop;
        }
        if (override.chapters || override.sopDocuments || override.imageUrl) {
          next[slug] = override;
          if (isUsable(override)) usableSlugs.add(slug);
        }
      }
      if (rowCount === 0 || usableSlugs.size === 0 || (wanted.length > 0 && !allWantedUsable())) {
        console.warn(`[cms] leg=${leg} status=${status} rows=${rowCount} usable=${usableSlugs.size}`);
      }
    } catch {
      console.warn(`[cms] leg=${leg} status=${status} rows=${rowCount} usable=${usableSlugs.size}`);
      continue;
    }
    if (allWantedUsable() || (wanted.length === 0 && usableSlugs.size > 0)) break;
  }

  /* Isi penuh Bab 3+/SOP TIDAK ada di salinan publik site_content
     (lockdown: sections Bab 3+ dikosongkan). Jalur resminya Edge
     ide-bisnis-learning aksi get_paid_content: server memeriksa
     entitlement (paket free apa pun ATAU pesanan terverifikasi)
     dari JWT sesi. Tanpa login tidak diminta (anon tetap preview
     Bab 1–2); 403 not_owned = preview publik dipertahankan apa
     adanya, bukan error. Hasil penuh menimpa salinan preview slug
     yang sama di registri cms-live. */
  if (jwt && wanted.length > 0) {
    for (const slug of wanted) {
      try {
        const catalogSlug =
          BLUEPRINT_CONTROL[slug]?.catalogSlug ?? catalogSlugFor(slug);
        const { status, data } = await supabasePost(
          "/functions/v1/ide-bisnis-learning",
          { action: "get_paid_content", blueprint_slug: catalogSlug },
          jwt,
          20000,
        );
        if (status !== 200 || data.ok !== true) {
          console.warn(`[cms] leg=paid slug=${slug} status=${status}`);
          continue;
        }
        const chapters = parseCmsChapters(data.chapters);
        const worksheet = parseCmsWorksheet(data.worksheet);
        const sop = parseCmsSop(data.sop);
        if (!chapters && !sop) continue;
        const prev = next[slug];
        const override: CmsOverride = { ...prev, updatedAt: prev?.updatedAt ?? null };
        if (chapters) {
          override.chapters = chapters;
          if (worksheet && Object.keys(worksheet).length === chapters.length) {
            override.worksheet = worksheet;
          }
        }
        if (sop && new Set(sop.map((d) => d.id)).size === sop.length) {
          override.sopDocuments = sop;
        }
        next[slug] = override;
        if (isUsable(override)) usableSlugs.add(slug);
      } catch {
        console.warn(`[cms] leg=paid slug=${slug} status=0`);
      }
    }
  }

  if (usableSlugs.size === 0) {
    /* Jangan merge/tandai loaded: slug tetap boleh dicoba lagi;
       pemanggil menampilkan "belum terbaca" jujur, bukan salinan
       bundel basi. */
    return { reachable: false, signature: "" };
  }
  const loaded = wanted.length
    ? wanted.filter((slug) => usableSlugs.has(slug))
    : "all";
  return {
    reachable: true,
    signature: mergeCmsOverrides(next, loaded),
  };
}

/* Pencairan fee referral: RPC Supabase yang sama dengan Mitra
   (account_request_ide_referral_payout /
   account_my_ide_referral_payouts, authenticated). */
export interface ReferralPayout {
  id: string;
  amount: number;
  orders: number;
  bankInfo: string;
  status: string;
  note: string;
  createdAt: string;
  paidAt: string;
}

export const api = {
  /* Akun yang sedang masuk (sesi Supabase Auth browser) + pesanan
     miliknya dari ide-bisnis-orders + progress/worksheet dari
     ide-bisnis-learning. Tanpa login tidak ada data pembeli yang
     dikirim sama sekali. */
  async getState(_args: { sessionToken?: string } = {}): Promise<AppState> {
    void _args;
    const empty: AppState = {
      account: null,
      orders: [],
      ordersError: null,
      learningError: null,
      progress: [],
      worksheet: [],
      templateEdits: [],
      favorites: [],
      referral: null,
    };
    if (!supabaseConfigured) return empty;
    let profile: KasolProfile | null;
    try {
      profile = await currentProfile();
    } catch {
      // Sesi ada tapi profil gagal dibaca: UI kembali ke belum masuk
      // dan pengguna masuk ulang, bukan data setengah tampil.
      return empty;
    }
    if (!profile) return empty;

    let orders: PublicOrder[] = [];
    let ordersError: string | null = null;
    let progress: AppState["progress"] = [];
    let worksheet: AppState["worksheet"] = [];
    let templateEdits: TemplateEdit[] = [];
    let learningError: string | null = null;
    let favorites: string[] = [];
    /* Katalog live dulu: registri kunci->slug website terisi dari
       data Control, jadi pesanan/progress/favorit blueprint mana
       pun terpetakan benar tanpa peta hardcoded. Gagal baca
       katalog tidak mengosongkan state (slug dari server tetap
       dipakai apa adanya). */
    await fetchCatalog().catch(() => null);
    const referralPromise = referralSummaryFor(profile).catch(() => null);

    const [ordersResult, learningResult] = await Promise.allSettled([
      callEdgeFunction(
        "ide-bisnis-orders",
        { action: "list" },
        (code) =>
          ordersErrorMessage(
            code,
            "Pesananmu lagi nggak bisa dibaca. Coba lagi sebentar ya.",
          ),
      ),
      callEdgeFunction(
        "ide-bisnis-learning",
        { action: "get_state" },
        (code, data) =>
          learningErrorMessage(
            code,
            data,
            "Progress belajarmu lagi nggak bisa dibaca. Coba lagi sebentar ya.",
          ),
      ),
    ]);

    if (ordersResult.status === "fulfilled") {
      const data = ordersResult.value;
      const rows = Array.isArray(data.orders)
        ? data.orders
        : Array.isArray(data.data)
          ? data.data
          : [];
      orders = rows
        .map((row) => parseEdgeOrder(row, profile))
        .filter((order): order is PublicOrder => order !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      orders = await Promise.all(
        orders.map(async (order) => {
          if (!order.proof || order.proof.url) return order;
          const url = await fetchProofUrl(order.id);
          return url ? { ...order, proof: { ...order.proof, url } } : order;
        }),
      );
    } else {
      ordersError =
        ordersResult.reason instanceof Error
          ? ordersResult.reason.message
          : "Pesananmu lagi nggak bisa dibaca. Coba lagi sebentar ya.";
    }

    if (learningResult.status === "fulfilled") {
      const data = learningResult.value;
      const progressRows = Array.isArray(data.progress) ? data.progress : [];
      progress = progressRows
        .map((value) => {
          const row = asRecord(value);
          const blueprintSlug =
            nullText(row.website_slug) ??
            WEBSITE_SLUG_BY_KEY[nullText(row.blueprint_key) ?? ""] ??
            nullText(row.blueprint_slug) ??
            "";
          const itemKey = nullText(row.item_key) ?? "";
          if (!blueprintSlug || !itemKey) return null;
          return { blueprintSlug, itemKey, done: row.done === true };
        })
        .filter(
          (row): row is AppState["progress"][number] => row !== null,
        );
      const worksheetRows = Array.isArray(data.worksheet) ? data.worksheet : [];
      worksheet = worksheetRows
        .map((value) => {
          const row = asRecord(value);
          const blueprintSlug =
            nullText(row.website_slug) ??
            WEBSITE_SLUG_BY_KEY[nullText(row.blueprint_key) ?? ""] ??
            nullText(row.blueprint_slug) ??
            "";
          const fieldKey = nullText(row.field_key) ?? "";
          if (!blueprintSlug || !fieldKey) return null;
          return {
            blueprintSlug,
            fieldKey,
            value: typeof row.value === "string" ? row.value : "",
          };
        })
        .filter(
          (row): row is AppState["worksheet"][number] => row !== null,
        );
      const templateRows = Array.isArray(data.template_edits)
        ? data.template_edits
        : [];
      templateEdits = templateRows
        .map(parseServerTemplateEdit)
        .filter((edit): edit is TemplateEdit => edit !== null);
      // Salinan lokal lama dimigrasikan sekali saat login bila server
      // kosong untuk dokumen itu (lihat migrateLocalTemplateEdits).
      templateEdits = await migrateLocalTemplateEdits(profile.gid, templateEdits);
      favorites = parseFavoriteSlugs(data.favorites) ?? [];
    } else {
      learningError =
        learningResult.reason instanceof Error
          ? learningResult.reason.message
          : "Progress belajarmu lagi nggak bisa dibaca. Coba lagi sebentar ya.";
    }

    return {
      account: publicAccount(profile),
      orders,
      ordersError,
      learningError,
      progress,
      worksheet,
      // Server gagal dibaca: salinan lokal lama tetap tampil berlabel
      // perangkat ini, bukan hilang diam-diam.
      templateEdits:
        learningResult.status === "fulfilled"
          ? templateEdits
          : readLocalTemplateEdits(profile.gid),
      favorites,
      referral: await referralPromise,
    };
  },

  /* Daftar Akun Kasol baru (account-register) lalu langsung masuk;
     akun yang sama berlaku di kaki5/mitra. */
  /* Tambah/hapus favorit blueprint akun yang sedang masuk (wajib
     login), tersimpan di Supabase (ide_bisnis_favorites). */
  async toggleFavorite(args: {
    sessionToken?: string;
    blueprintSlug: string;
    favorite: boolean;
  }): Promise<{ ok: boolean; favorite: boolean; favorites: string[] }> {
    const profile = await currentProfile().catch(() => null);
    if (!profile) {
      throw new Error(
        "Sesi habis — masuk Akun Kasol dulu untuk menyimpan favorit ya.",
      );
    }
    await fetchCatalog();
    const data = await callEdgeFunction(
      "ide-bisnis-learning",
      {
        action: "toggle_favorite",
        blueprint_key: controlKeyForSlug(args.blueprintSlug) ?? args.blueprintSlug,
        favorite: args.favorite,
      },
      (code, errData) =>
        learningErrorMessage(
          code,
          errData,
          "Favorit gagal disimpan ke akunmu. Coba lagi sebentar ya.",
        ),
    );
    const favorites = parseFavoriteSlugs(data.favorites) ?? [];
    return { ok: true, favorite: args.favorite, favorites };
  },

  async registerAccount(args: {
    name: string;
    whatsapp: string;
    pin: string;
    /* Token Turnstile form daftar: hanya untuk masuk otomatis
       sesudah daftar (account-register tidak kena CAPTCHA). */
    captchaToken?: string;
  }): Promise<{ token: string; account: PublicAccount }> {
    const name = args.name.trim();
    if (name.length < 2 || name.length > 80) {
      throw new Error("Nama minimal 2 huruf.");
    }
    const wa = normWa(args.whatsapp);
    if (!wa) throw new Error("Nomor WhatsApp nggak valid.");
    if (!/^\d{6}$/.test(args.pin.trim())) {
      throw new Error("PIN baru wajib tepat 6 digit angka.");
    }
    const registered = await supabasePost("/functions/v1/account-register", {
      wa,
      pin: args.pin.trim(),
      nama: name,
    });
    if (registered.data.ok !== true) {
      const code = strField(registered.data, "code");
      if (code === "already_registered" || code === "auth_rejected") {
        throw new Error("Nomor ini sudah punya Akun Kasol. Coba masuk ya.");
      }
      if (code === "origin_not_allowed") throw new Error(ORIGIN_NOT_ALLOWED);
      if (code === "rate_limited") {
        throw new Error(
          "Terlalu banyak percobaan daftar. Tunggu beberapa menit lalu coba lagi ya.",
        );
      }
      if (code === "invalid_wa") throw new Error("Nomor WhatsApp nggak valid.");
      if (code === "invalid_nama") throw new Error("Nama minimal 2 huruf.");
      if (code === "invalid_pin")
        throw new Error("PIN baru wajib tepat 6 digit angka.");
      if (code === "weak_pin")
        throw new Error(
          "PIN itu terlalu mudah ditebak. Pilih 6 digit lain yang tidak berurutan atau berulang ya.",
        );
      throw new Error("Pendaftaran gagal. Coba lagi sebentar.");
    }
    let profile: KasolProfile;
    try {
      profile = await kasolLogin(wa, args.pin.trim(), args.captchaToken);
    } catch (e) {
      const sebab = e instanceof Error ? e.message : "";
      throw new Error(
        /verifikasi keamanan/i.test(sebab)
          ? "Akun Kasol berhasil dibuat, tapi masuk otomatis gagal karena verifikasi keamanan. Pindah ke tab Masuk dan coba masuk manual ya."
          : "Akun Kasol berhasil dibuat, tapi masuk otomatis gagal. Coba masuk manual ya.",
      );
    }
    if (!profile.referralCode) {
      profile.referralCode = strField(registered.data, "referral_code");
    }
    return { token: SESSION_MARKER, account: publicAccount(profile) };
  },

  async loginAccount(args: {
    whatsapp: string;
    pin: string;
    captchaToken?: string;
  }): Promise<{ token: string; account: PublicAccount }> {
    const wa = normWa(args.whatsapp);
    if (!wa) throw new Error(LOGIN_ERROR);
    if (!/^\d{6}$/.test(args.pin.trim())) {
      throw new Error(
        "PIN wajib tepat 6 digit angka. Kalau PIN lamamu lebih dari 6 digit, PIN itu tidak bisa dipakai masuk lagi — reset PIN lewat chat admin KasirSolo ya.",
      );
    }
    const profile = await kasolLogin(wa, args.pin.trim(), args.captchaToken);
    return { token: SESSION_MARKER, account: publicAccount(profile) };
  },

  /* Keluar di perangkat ini saja (scope local): sesi perangkat
     lain tetap hidup. */
  async logoutAccount(
    _args: { sessionToken?: string } = {},
  ): Promise<{ ok: boolean }> {
    void _args;
    profileCache = null;
    proofUrlCache.clear();
    publishSessionJwt("");
    await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    return { ok: true };
  },

  async getPaymentMethods(
    _args: Record<string, never> = {},
  ): Promise<PaymentConfig> {
    void _args;
    return fetchPaymentConfig();
  },

  async getBizLogo(
    _args: Record<string, never> = {},
  ): Promise<{ url: string; alt: string } | null> {
    void _args;
    return fetchBizLogo();
  },

  async getCatalog(
    _args: Record<string, never> = {},
  ): Promise<CatalogConfig> {
    void _args;
    return fetchCatalog();
  },

  /* Muat konten CMS tayang dari Supabase ke registri cms-live
     (bab/worksheet/SOP blueprint yang dibuka saja, per slug).
     Panggil sebelum render belajar/template/dashboard; tanda
     tangan berubah = render ulang dengan materi terbaru. */
  async getCmsContent(
    args: { slugs?: string[] } = {},
  ): Promise<{ reachable: boolean; signature: string }> {
    return fetchCmsContent(args.slugs);
  },

  /* Catat kejadian bagikan ke Supabase (RPC record_product_share,
     pemantauan Pembagian di Control). Kontrak parameter sama
     persis Mitra (catatBagikanProduk): p_channel
     perangkat|salin, p_device_type hp|desktop, p_event_id uuid
     per kejadian — nilai lama share|salin-tautan tanpa
     device/event tidak mengikuti kontrak itu (audit Bandingkan
     & Bagikan 2026-12-16). Best-effort: gagal catat tidak
     menggagalkan aksi bagikan pengguna. */
  async recordShare(args: {
    slug: string;
    name: string;
    channel: string;
  }): Promise<{ ok: boolean }> {
    if (!supabaseConfigured) return { ok: false };
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const jwt = sessionData.session?.access_token;
      const res = await supabasePost(
        "/rest/v1/rpc/record_product_share",
        {
          p_item_type: "blueprint",
          p_item_slug: args.slug,
          p_channel: args.channel,
          p_device_type:
            typeof window !== "undefined" && window.innerWidth < 640
              ? "hp"
              : "desktop",
          p_source_app: "ide-bisnis",
          p_event_id:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        },
        jwt,
      );
      return { ok: res.status >= 200 && res.status < 300 };
    } catch {
      return { ok: false };
    }
  },

  /* Tempel atribusi referral ?ref= ke Akun Kasol yang sedang
     masuk (RPC referral_capture_attribution, authenticated);
     atribusi anon tetap terbawa checkout lewat kode tersimpan. */
  async captureReferralAttribution(args: {
    code: string;
  }): Promise<{ ok: boolean }> {
    const code = args.code.trim().toUpperCase().slice(0, 40);
    if (!code || !supabaseConfigured) return { ok: false };
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const jwt = sessionData.session?.access_token;
      if (!jwt) return { ok: false };
      const res = await supabasePost(
        "/rest/v1/rpc/referral_capture_attribution",
        { p_code: code, p_source: "ide-bisnis-web", p_app_type: "idebisnis" },
        jwt,
      );
      return { ok: res.status >= 200 && res.status < 300 };
    } catch {
      return { ok: false };
    }
  },

  /* Riwayat pengajuan pencairan fee akun ini dari Supabase. */
  async getReferralPayouts(
    _args: Record<string, never> = {},
  ): Promise<ReferralPayout[]> {
    void _args;
    const { data: sessionData } = await supabase.auth.getSession();
    const jwt = sessionData.session?.access_token;
    if (!jwt) return [];
    const res = await supabasePost(
      "/rest/v1/rpc/account_my_ide_referral_payouts",
      {},
      jwt,
    ).catch(() => null);
    if (!res || res.status < 200 || res.status >= 300) return [];
    const rows = Array.isArray(res.data)
      ? res.data
      : Array.isArray((res.data as { payouts?: unknown }).payouts)
        ? ((res.data as { payouts: unknown[] }).payouts)
        : [];
    return rows.map((raw) => {
      const row = asRecord(raw);
      return {
        id: nullText(row.id) ?? nullText(row.payout_id) ?? "",
        amount: priceOrNull(row.amount) ?? 0,
        orders: priceOrNull(row.orders) ?? priceOrNull(row.order_count) ?? 0,
        bankInfo: nullText(row.bank_info) ?? "",
        status: nullText(row.status) ?? "",
        note: nullText(row.note) ?? "",
        createdAt: nullText(row.created_at) ?? nullText(row.date) ?? "",
        paidAt: nullText(row.paid_at) ?? "",
      };
    });
  },

  /* Ajukan pencairan fee siap cair ke rekening tujuan; jumlah
     dan kelayakan ditentukan server Supabase. */
  async requestReferralPayout(args: {
    bankInfo: string;
  }): Promise<{ amount: number; orders: number }> {
    const bankInfo = args.bankInfo.trim().slice(0, 300);
    if (bankInfo.length < 4) {
      throw new Error("Isi rekening tujuan pencairan dulu ya.");
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const jwt = sessionData.session?.access_token;
    if (!jwt) throw new Error(SESSION_EXPIRED);
    const res = await supabasePost(
      "/rest/v1/rpc/account_request_ide_referral_payout",
      { p_bank_info: bankInfo },
      jwt,
    );
    if (res.data.ok !== true) {
      const code = strField(res.data, "code");
      const messages: Record<string, string> = {
        no_session: SESSION_EXPIRED,
        bank_info_required: "Isi rekening tujuan pencairan dulu ya.",
        no_code: "Kode referral belum aktif di akun ini.",
        pending_exists:
          "Masih ada pengajuan pencairan yang menunggu. Tunggu selesai dulu ya.",
        below_min: "Fee siap cair belum mencapai minimum pencairan.",
      };
      throw new Error(
        messages[code] ?? "Pengajuan pencairan belum bisa diproses. Coba lagi sebentar ya.",
      );
    }
    return {
      amount: priceOrNull(res.data.amount) ?? 0,
      orders: priceOrNull(res.data.orders) ?? 0,
    };
  },

  /* Klaim paket gratis ke server (P1 gembok 2026-12-18):
     POST Edge ide-bisnis-orders aksi claim_free
     {slug, package_key} dengan JWT sesi Akun Kasol.
     slug = slug katalog entri itu, package_key = kunci
     kirim hasil resolusi template bersama (paket 3 tanpa
     bundleApp tidak pernah dikirim; slot template yang
     menyamar app_template dikirim blueprint_template).
     Gratis dicek ulang dari katalog segar di sini dan
     ditegakkan server; respons kontrak {ok, already,
     order_id/status}. Gagal = pesan spesifik server,
     tidak pernah pura-pura berhasil. Lisensi aplikasi
     mengikuti pesanan terverifikasi hasil klaim ini. */
  async claimFreePackage(args: {
    blueprintSlug: string;
    package: PackageKey;
  }): Promise<{
    ok: true;
    already: boolean;
    orderId: string | null;
    status: OrderStatus | null;
    packageKey: PackageKey;
  }> {
    const profile = await currentProfile().catch(() => null);
    if (!profile) throw new Error(SESSION_EXPIRED);
    const catalog = await fetchCatalog();
    if (!catalog.reachable) {
      throw new Error("Katalog lagi nggak bisa dibaca, jadi klaim gratis belum bisa diproses. Coba lagi sebentar ya.");
    }
    const entry = catalog.entries.find(
      (e) => e.websiteSlug === args.blueprintSlug,
    );
    if (!isShown(entry) || !entry) {
      throw new Error("Blueprint ini belum ditampilkan untuk dijual. Coba lagi nanti ya.");
    }
    const resolved = resolvePackage(entry, args.package);
    if (!resolved.available || !resolved.key || !resolved.sourceKey) {
      throw new Error(
        resolved.reason === "bundle_app_empty"
          ? "Paket aplikasi blueprint ini tidak tersedia karena aplikasi bundle-nya belum ditetapkan admin. Pilih paket lain atau coba lagi nanti ya."
          : "Paket ini sedang tidak ditawarkan, jadi belum bisa diambil. Pilih paket lain di halaman detail ya.",
      );
    }
    if (!isFreeCatalogPackage(entry, resolved.key)) {
      throw new Error(
        "Paket ini sudah tidak gratis di katalog, jadi klaim gratisnya tidak bisa diproses. Muat ulang halaman untuk melihat harga terbarunya ya.",
      );
    }
    const data = await callEdgeFunction(
      "ide-bisnis-orders",
      {
        action: "claim_free",
        slug: entry.slug,
        package_key: resolved.key,
      },
      (code, errData) => {
        /* Pesan spesifik dari server didahulukan (dibatasi
           panjangnya), selain itu peta kode yang sama
           dengan pesanan berbayar. */
        const serverMessage =
          nullText(errData.message) ?? nullText(errData.error);
        if (serverMessage && serverMessage.length <= 300) {
          return serverMessage;
        }
        return ordersErrorMessage(
          code,
          "Klaim paket gratis gagal diproses server. Coba lagi sebentar ya.",
        );
      },
    );
    /* Kontrak respons server persis: {ok:true, already,
       order_id, status:"terverifikasi", package_key}.
       Respons 200 yang tidak memenuhi kontrak itu TIDAK
       dianggap berhasil — tidak pura-pura akses terbuka. */
    const orderId = nullText(data.order_id);
    const status = orderStatusOrNull(data.status);
    if (data.ok !== true || !orderId || status !== "terverifikasi") {
      throw new Error(
        "Klaim paket gratis belum terkonfirmasi server. Coba lagi sebentar ya, atau periksa Blueprint Saya.",
      );
    }
    const serverPackageKey = nullText(data.package_key);
    return {
      ok: true,
      already: data.already === true,
      orderId,
      status,
      packageKey:
        serverPackageKey === "blueprint" ||
        serverPackageKey === "blueprint_app" ||
        serverPackageKey === "blueprint_template" ||
        serverPackageKey === "blueprint_app_template"
          ? serverPackageKey
          : resolved.key,
    };
  },

  /* Cek kode promo lewat validate_promo; preview murni dari server
     Control, kode tak bisa dipakai dijawab generik. */
  async validatePromo(args: {
    sessionToken?: string;
    blueprintSlug: string;
    package: PackageKey;
    promoCode: string;
  }): Promise<PromoPreview> {
    await fetchCatalog();
    const control = BLUEPRINT_CONTROL[args.blueprintSlug];
    if (!control) throw new Error("Blueprint tidak dikenal.");
    const promoCode = normalizePromoCode(args.promoCode);
    if (!promoCode) throw new Error("Isi kode promonya dulu ya.");
    const { packageKey } = await requireCatalogPrice(control.key, args.package);
    let data: Record<string, unknown>;
    try {
      data = await callEdgeFunction(
        "ide-bisnis-orders",
        {
          action: "validate_promo",
          blueprint_key: control.key,
          package_key: packageKey,
          promo_code: promoCode,
        },
        (code) =>
          ordersErrorMessage(
            code,
            "Kode promo lagi nggak bisa dicek. Coba lagi sebentar ya.",
          ),
      );
    } catch (e) {
      if (
        e instanceof EdgeFunctionError &&
        (e.code === "promo_invalid" || e.code === "invalid_request")
      ) {
        throw new Error(PROMO_INVALID_MESSAGE);
      }
      throw e;
    }
    const promo = asRecord(data.promo);
    const source = Object.keys(promo).length > 0 ? promo : data;
    const originalAmount =
      priceOrNull(source.original_amount) ?? priceOrNull(source.originalAmount);
    const discountAmount =
      priceOrNull(source.discount_amount) ?? priceOrNull(source.discountAmount);
    const finalAmount =
      priceOrNull(source.final_amount) ??
      priceOrNull(source.finalAmount) ??
      priceOrNull(source.amount);
    if (
      originalAmount === null ||
      discountAmount === null ||
      discountAmount <= 0 ||
      finalAmount === null
    ) {
      throw new Error("Kode promo lagi nggak bisa dicek. Coba lagi sebentar ya.");
    }
    return {
      promoCode: nullText(source.code) ?? promoCode,
      discountType:
        nullText(source.discount_type) ?? nullText(source.discountType) ?? "",
      discountValue:
        priceOrNull(source.discount_value) ?? priceOrNull(source.discountValue),
      originalAmount,
      discountAmount,
      finalAmount,
    };
  },

  /* Reservasi kode unik server untuk Ringkasan checkout
     (port React 2026-12-15/16): total persis tampil sebelum
     pesanan dibuat dan kode yang sama diklaim create. Nominal
     final dihitung server dari katalog + promo/referral; browser
     tidak mengarang kode. Belum masuk: reservasi anon memakai
     anon key + token klaim; sudah masuk: JWT sesi, server
     menempelkan reservasi anon yang sama ke akun. */
  async reserveUniqueCode(args: {
    sessionToken?: string;
    blueprintSlug: string;
    package: PackageKey;
    referralCode?: string;
    promoCode?: string;
    claimToken?: string;
    reservationId?: string | null;
  }): Promise<{
    reservationId: string | null;
    existingOrder: boolean;
    uniqueCode: number;
    amount: number;
    payableAmount: number;
    expiresAt: string | null;
  }> {
    /* Katalog dibaca dulu supaya slug baru terdaftar dinamis
       (registri kunci diisi dari katalog live). */
    await fetchCatalog();
    const control = BLUEPRINT_CONTROL[args.blueprintSlug];
    if (!control) throw new Error("Blueprint tidak dikenal.");
    const { packageKey } = await requireCatalogPrice(control.key, args.package);
    const referralCode = (args.referralCode ?? "").trim().slice(0, 40);
    const promoCode = normalizePromoCode(args.promoCode ?? "");
    const reserveBody: Record<string, unknown> = {
      action: "reserve_unique_code",
      blueprint_key: control.key,
      package_key: packageKey,
      ...(referralCode ? { referral_code: referralCode } : {}),
      ...(promoCode ? { promo_code: promoCode } : {}),
      ...(args.claimToken ? { claim_token: args.claimToken } : {}),
      ...(args.reservationId
        ? { reservation_id: args.reservationId }
        : {}),
      ...(deviceSignal() ? { device_signal: deviceSignal() } : {}),
    };
    const reserveError = (code: string) =>
      ordersErrorMessage(
        code,
        "Total bayar persis lagi nggak bisa dimuat. Coba lagi sebentar ya.",
      );
    const { data: sessionData } = await supabase.auth.getSession();
    let data: Record<string, unknown>;
    if (sessionData.session?.access_token) {
      data = await callEdgeFunction(
        "ide-bisnis-orders",
        reserveBody,
        reserveError,
      );
    } else {
      if (!supabaseConfigured) throw new Error(SUPABASE_CONFIG_ERROR);
      const result = await edgeFunctionPost(
        "ide-bisnis-orders",
        SUPABASE_ANON_KEY,
        reserveBody,
        20000,
      );
      if (
        result.status < 200 || result.status >= 300 ||
        result.data.ok === false
      ) {
        throw new EdgeFunctionError(
          result.status,
          result.data,
          reserveError(strField(result.data, "code")),
        );
      }
      data = result.data;
    }
    const r = asRecord(data.reservation);
    const uniqueCode = priceOrNull(r.unique_code);
    const amount = priceOrNull(r.amount);
    const payableAmount = priceOrNull(r.payable_amount);
    if (
      uniqueCode === null || uniqueCode < 1 || uniqueCode > 999 ||
      amount === null || payableAmount !== amount + uniqueCode
    ) {
      throw new Error(
        "Total bayar persis lagi nggak bisa dimuat. Coba lagi sebentar ya.",
      );
    }
    return {
      reservationId: nullText(r.reservation_id),
      existingOrder: r.existing_order === true,
      uniqueCode,
      amount,
      payableAmount,
      expiresAt: nullText(r.expires_at),
    };
  },

  /* Buat pesanan lewat ide-bisnis-orders (create, termasuk
     promo_code bila sudah terverifikasi); bukti yang dilampirkan
     menyusul lewat upload_proof, gagal upload tidak membatalkan
     pesanan. */
  async createOrder(args: {
    sessionToken?: string;
    blueprintSlug: string;
    package: PackageKey;
    paymentMethod: "qris" | "transfer_bank";
    referralCode?: string;
    note?: string;
    promoCode?: string;
    proof?: ProofInput | null;
    /* Reservasi kode unik dari reserveUniqueCode + token klaim
       anonnya; server mencocokkan lalu menempelkan reservasi
       yang sama ke akun pembeli (kode tidak berubah). */
    reservationId?: string | null;
    reservationClaimToken?: string;
    /* Kunci idempotensi stabil per sesi checkout. */
    idempotencyKey?: string;
  }): Promise<{
    id: string;
    orderRef: string;
    status: OrderStatus;
    amount: number | null;
    amountBeforeDiscount: number | null;
    uniqueCode: number | null;
    payableAmount: number | null;
    expiresAt: string | null;
    paymentMethod: "qris" | "transfer_bank" | null;
    promoCode: string;
    promoDiscount: number;
    proofError: string | null;
  }> {
    const profile = await currentProfile();
    if (!profile) throw new Error(SESSION_EXPIRED);
    await fetchCatalog();
    const control = BLUEPRINT_CONTROL[args.blueprintSlug];
    if (!control) throw new Error("Blueprint tidak dikenal.");
    const referralCode = (args.referralCode ?? "").trim().slice(0, 40);
    const note = (args.note ?? "").trim().slice(0, 300);
    if (args.proof) validateProof(args.proof);
    const promoCode = normalizePromoCode(args.promoCode ?? "");
    const [{ entry, amount, packageKey }, payment] = await Promise.all([
      requireCatalogPrice(control.key, args.package),
      fetchPaymentConfig(),
    ]);
    if (!payment.reachable) {
      throw new Error(
        "Data pembayaran lagi nggak bisa dibaca. Coba lagi sebentar ya.",
      );
    }
    const methodAvailable =
      args.paymentMethod === "qris"
        ? payment.qris.available
        : payment.bankTransfer.available;
    if (!methodAvailable) {
      throw new Error(
        args.paymentMethod === "qris"
          ? "QRIS belum tersedia — data QRIS belum diisi admin. Pilih metode lain ya."
          : "Transfer bank belum tersedia — data rekening belum diisi admin. Pilih metode lain ya.",
      );
    }
    /* Lisensi aplikasi sesuai data katalog: bundleApp kosong =
       tanpa aplikasi, tidak ada default kaki5/enum. */
    const bundleApp: string | null =
      packageKey === "blueprint_app" ||
      packageKey === "blueprint_app_template"
        ? entry.bundleApp.trim() || null
        : null;
    const created = await callEdgeFunction(
      "ide-bisnis-orders",
      {
        action: "create",
        blueprint_key: control.key,
        package_key: packageKey,
        payment_method: args.paymentMethod,
        referral_code: referralCode,
        note,
        ...(promoCode ? { promo_code: promoCode } : {}),
        ...(args.reservationId
          ? { reservation_id: args.reservationId }
          : {}),
        ...(args.reservationClaimToken
          ? { claim_token: args.reservationClaimToken }
          : {}),
        ...(args.idempotencyKey
          ? { idempotency_key: args.idempotencyKey }
          : {}),
        ...(deviceSignal() ? { device_signal: deviceSignal() } : {}),
      },
      (code) =>
        ordersErrorMessage(
          code,
          "Pesanan gagal disimpan. Coba lagi sebentar ya.",
        ),
    );
    let order = parseEdgeOrder(edgeOrderRecord(created), profile, {
      blueprintKey: control.key,
      packageKey,
      bundleApp,
      amount,
      amountBeforeDiscount: amount,
      promoCode,
      promoDiscount: 0,
      paymentMethod: args.paymentMethod,
      referralCode,
      note,
      status: "menunggu_pembayaran",
    });
    if (!order) {
      throw new Error("Pesanan gagal disimpan. Coba lagi sebentar ya.");
    }
    let proofError: string | null = null;
    if (args.proof) {
      try {
        const uploaded = await callEdgeFunction(
          "ide-bisnis-orders",
          {
            action: "upload_proof",
            order_id: order.id,
            proof_base64: args.proof.dataBase64,
          },
          (code) =>
            ordersErrorMessage(
              code,
              "Bukti bayar gagal diupload. Upload susulan dari Blueprint Saya ya.",
            ),
          60000,
        );
        const updated = parseEdgeOrder(edgeOrderRecord(uploaded), profile, {
          blueprintKey: control.key,
          packageKey,
          bundleApp,
          amount: order.amount,
          amountBeforeDiscount: order.amountBeforeDiscount,
          promoCode: order.promoCode,
          promoDiscount: order.promoDiscount,
          paymentMethod: args.paymentMethod,
          status: "menunggu_verifikasi",
        });
        if (updated && updated.id === order.id) order = updated;
        else order = { ...order, status: "menunggu_verifikasi" };
        proofUrlCache.delete(order.id);
      } catch (e) {
        proofError =
          e instanceof Error
            ? e.message
            : "Bukti bayar gagal diupload. Upload susulan dari Blueprint Saya ya.";
      }
    }
    return {
      id: order.id,
      orderRef: order.orderRef,
      status: order.status,
      amount: order.amount,
      amountBeforeDiscount: order.amountBeforeDiscount,
      uniqueCode: order.uniqueCode,
      payableAmount: order.payableAmount,
      expiresAt: order.expiresAt,
      paymentMethod: order.paymentMethod,
      promoCode: order.promoCode,
      promoDiscount: order.promoDiscount,
      proofError,
    };
  },

  async uploadPaymentProof(args: {
    sessionToken?: string;
    orderId: string;
    proof: ProofInput;
  }): Promise<{ ok: boolean; status: string }> {
    const profile = await currentProfile();
    if (!profile) throw new Error(SESSION_EXPIRED);
    validateProof(args.proof);
    const data = await callEdgeFunction(
      "ide-bisnis-orders",
      {
        action: "upload_proof",
        order_id: args.orderId,
        proof_base64: args.proof.dataBase64,
      },
      (code) =>
        ordersErrorMessage(
          code,
          "Upload bukti bayar gagal. Coba lagi sebentar ya.",
        ),
      60000,
    );
    proofUrlCache.delete(args.orderId);
    const updated = parseEdgeOrder(edgeOrderRecord(data), profile, {
      status: "menunggu_verifikasi",
    });
    return {
      ok: true,
      status:
        orderStatusOrNull(data.status) ??
        updated?.status ??
        "menunggu_verifikasi",
    };
  },

  /* Verifikasi / batalkan satu checklist lewat ide-bisnis-learning.
     done=true hanya dari tombol akhir modal detail checklist dan
     ditegakkan gerbang server; done=false tanpa gerbang. */
  async toggleProgress(args: {
    sessionToken?: string;
    blueprintSlug: string;
    itemKey: string;
    done: boolean;
  }): Promise<{ ok: boolean }> {
    await fetchCatalog();
    const control = BLUEPRINT_CONTROL[args.blueprintSlug];
    if (!control) throw new Error("Blueprint tidak dikenal.");
    await callEdgeFunction(
      "ide-bisnis-learning",
      {
        action: args.done ? "verify_checklist" : "unverify_checklist",
        blueprint_key: control.key,
        item_key: args.itemKey,
      },
      (code, data) =>
        learningErrorMessage(
          code,
          data,
          args.done
            ? "Checklist gagal diverifikasi selesai. Coba lagi sebentar ya."
            : "Tanda selesai gagal dibatalkan. Coba lagi sebentar ya.",
        ),
    );
    return { ok: true };
  },

  /* Simpan isian worksheet blueprint mana pun lewat
     ide-bisnis-learning (struktur kolom dari CMS Supabase).
     Menyimpan tidak menandai checklist selesai; kolom kosong
     menghapus baris dan mengosongkan kolom inti membatalkan
     verifikasi item pemiliknya (server). */
  async saveWorksheet(args: {
    sessionToken?: string;
    blueprintSlug: string;
    entries: { fieldKey: string; value: string }[];
  }): Promise<{ ok: boolean; saved: number }> {
    await fetchCatalog();
    const control = BLUEPRINT_CONTROL[args.blueprintSlug];
    if (!control) throw new Error("Blueprint tidak dikenal.");
    if (args.entries.length < 1 || args.entries.length > 80) {
      throw new Error("Data worksheet tidak valid.");
    }
    for (const entry of args.entries) {
      if (!/^[a-z0-9_]{1,60}$/.test(entry.fieldKey)) {
        throw new Error("Kolom worksheet tidak valid.");
      }
      if (entry.value.length > 2000) {
        throw new Error("Isian worksheet terlalu panjang (maks 2.000 karakter per kolom).");
      }
    }
    const data = await callEdgeFunction(
      "ide-bisnis-learning",
      {
        action: "save_worksheet",
        blueprint_key: control.key,
        entries: args.entries.map((entry) => ({
          field_key: entry.fieldKey,
          value: entry.value,
        })),
      },
      (code, data) =>
        learningErrorMessage(
          code,
          data,
          "Isian worksheet gagal disimpan. Coba lagi sebentar ya.",
        ),
    );
    return {
      ok: true,
      saved: typeof data.saved === "number" ? data.saved : 0,
    };
  },

  /* Simpan salinan dokumen Template SOP yang disesuaikan pengguna
     (judul, Tujuan, Kapan dipakai, judul bagian, poin-poin) per
     blueprint+dokumen ke server mengikuti Akun Kasol, jadi ikut
     antarperangkat. Hanya pemilik paket +SOP terverifikasi
     blueprint itu — gerbangnya ditegakkan server Edge Function dari
     pesanan Control. Dokumen master tidak berubah. */
  async saveTemplateEdit(args: {
    sessionToken?: string;
    blueprintSlug: string;
    documentId: string;
    content: TemplateEditContent;
  }): Promise<{ ok: boolean; updatedAt: string }> {
    assertTemplateTarget(args.blueprintSlug, args.documentId);
    const content = parseTemplateEditContent(args.content);
    if (!content) {
      throw new Error(TEMPLATE_EDIT_INVALID);
    }
    const profile = await currentProfile().catch(() => null);
    if (!profile) {
      throw new Error("Masuk dulu dengan Akun Kasol untuk menyesuaikan dokumen.");
    }
    const saved = await saveTemplateEditToServer(
      args.blueprintSlug,
      args.documentId,
      content,
    );
    // Salinan lokal lama dokumen ini sudah tergantikan salinan server
    // hasil simpan eksplisit ini.
    pruneLocalTemplateEdit(profile.gid, args.blueprintSlug, args.documentId);
    return { ok: true, updatedAt: saved.updatedAt };
  },

  /* Kembalikan dokumen ke versi asli: hapus salinan akun ini untuk
     dokumen itu di server. Gerbang paket yang sama di server. */
  async resetTemplateEdit(args: {
    sessionToken?: string;
    blueprintSlug: string;
    documentId: string;
  }): Promise<{ ok: boolean }> {
    assertTemplateTarget(args.blueprintSlug, args.documentId);
    const profile = await currentProfile().catch(() => null);
    if (!profile) {
      throw new Error("Masuk dulu dengan Akun Kasol untuk menyesuaikan dokumen.");
    }
    await fetchCatalog();
    const control = BLUEPRINT_CONTROL[args.blueprintSlug];
    if (!control) throw new Error("Blueprint tidak dikenal.");
    await callEdgeFunction(
      "ide-bisnis-learning",
      {
        action: "reset_template_edit",
        blueprint_key: control.key,
        document_id: args.documentId,
      },
      (code, data) =>
        templateEditErrorMessage(
          code,
          data,
          "Dokumen gagal dikembalikan ke versi asli. Coba lagi sebentar ya.",
        ),
    );
    pruneLocalTemplateEdit(profile.gid, args.blueprintSlug, args.documentId);
    return { ok: true };
  },
};

export type ApiResponse<
  T extends Record<string, (...args: never[]) => unknown>,
  K extends keyof T,
> = Awaited<ReturnType<T[K]>>;
