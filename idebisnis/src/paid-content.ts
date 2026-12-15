/* Isi lengkap blueprint dari server (keamanan isi berbayar,
   2026-12-14). Bundle publik + salinan CMS publik hanya memuat
   metadata + preview Bab 1-2 + 1 dokumen SOP contoh. Isi
   lengkap Bab 3+, checklist/worksheet penuh, dan set Template
   SOP lengkap hanya dilayani Edge Function ide-bisnis-learning
   aksi get_paid_content sesudah JWT Akun Kasol valid DAN:
   - ada pesanan terverifikasi paket apa pun (materi penuh), atau
   - blueprint gratis (harga Blueprint Saja kosong/0, katalog
     tayang+tampil+aktif) untuk pengguna yang sudah masuk;
   set SOP lengkap hanya pemilik paket blueprint_app_template
   terverifikasi. Draft tidak pernah dilayani server.

   Modul ini sengaja tidak mengimpor api.ts/supabase.ts (sesi dan
   plumbing Edge Function milik workstream lain): pemanggil
   menyerahkan fungsi POST terautentikasi yang sudah ada
   (callEdgeFunction di api.ts) lewat fetchPaidContentWith, atau
   token + URL Supabase lewat fetchPaidContent. Hasil sukses
   langsung didaftarkan ke registri berbayar cms-content,
   sehingga chaptersFor/worksheetFor/templatesFor yang sudah
   dipakai App menampilkan isi lengkap tanpa perubahan bentuk.
   Logout wajib memanggil clearPaidContent. */

import type { Chapter } from "./blueprint-chapters";
import type { TemplateDocument } from "./blueprint-templates";
import type { WsGroup } from "./snack-box-worksheet";
import {
  cleanPlaceholderText,
  sanitizeChapters,
  sanitizeWorksheetRecord,
} from "./placeholder-text";
import {
  clearPaidOverrides,
  hasPaidContent,
  registerPaidOverride,
} from "./cms-content";

export { clearPaidOverrides as clearPaidContent, hasPaidContent };

export interface PaidContentEntitlement {
  materi: boolean;
  sopFull: boolean;
  free: boolean;
  ownedPackage: string | null;
}

export interface PaidContentResult {
  entitled: boolean;
  slug: string;
  entitlement: PaidContentEntitlement | null;
  /* Kode server bila ditolak (not_owned, content_not_published,
     not_signed_in, ...); null bila entitled. */
  code: string | null;
}

interface PaidContentPayload {
  ok?: boolean;
  code?: string;
  blueprint_slug?: string;
  website_slug?: string;
  chapters?: Chapter[];
  worksheet?: WsGroup[][] | Record<string, WsGroup[]>;
  sop?: TemplateDocument[];
  entitlement?: {
    materi?: boolean;
    sop_full?: boolean;
    free?: boolean;
    owned_package?: string | null;
  };
}

function worksheetRecord(
  worksheet: PaidContentPayload["worksheet"],
): Record<number, WsGroup[]> | undefined {
  if (!worksheet) return undefined;
  const out: Record<number, WsGroup[]> = {};
  if (Array.isArray(worksheet)) {
    worksheet.forEach((groups, index) => {
      out[index] = groups;
    });
  } else {
    for (const [key, groups] of Object.entries(worksheet)) {
      if (/^\d+$/.test(key)) out[Number(key)] = groups;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

/* Daftarkan payload get_paid_content yang sukses. Mengembalikan
   false (tanpa mengubah registri) bila bentuknya tidak masuk
   akal, supaya respons rusak tidak menimpa preview publik. */
export function applyPaidContent(
  slug: string,
  payload: PaidContentPayload,
): boolean {
  if (!payload || payload.ok !== true) return false;
  if (!Array.isArray(payload.chapters) || payload.chapters.length === 0)
    return false;
  if (
    !payload.chapters.every(
      (chapter) =>
        chapter &&
        typeof chapter.title === "string" &&
        Array.isArray(chapter.checklist),
    )
  )
    return false;
  const worksheet = worksheetRecord(payload.worksheet);
  registerPaidOverride(slug, {
    chapters: sanitizeChapters(payload.chapters),
    worksheet: worksheet ? sanitizeWorksheetRecord(worksheet) : undefined,
    sopDocuments:
      Array.isArray(payload.sop) && payload.sop.length
        ? payload.sop.map((doc) => ({
            ...doc,
            category: cleanPlaceholderText(doc.category),
          }))
        : undefined,
    updatedAt: null,
  });
  return true;
}

function resultFrom(
  slug: string,
  payload: PaidContentPayload,
): PaidContentResult {
  const entitled = applyPaidContent(slug, payload);
  return {
    entitled,
    slug,
    entitlement: payload.entitlement
      ? {
          materi: payload.entitlement.materi === true,
          sopFull: payload.entitlement.sop_full === true,
          free: payload.entitlement.free === true,
          ownedPackage: payload.entitlement.owned_package ?? null,
        }
      : null,
    code: entitled ? null : (payload.code ?? "not_owned"),
  };
}

/* Jalur utama integrasi api.ts: post = pembungkus
   callEdgeFunction("ide-bisnis-learning", body, mapError) yang
   sudah mengurus JWT sesi + refresh. Penolakan entitlement
   (403 not_owned/content_not_published) datang sebagai throw
   EdgeFunctionError di api.ts; pemanggil menangkapnya dan
   membiarkan preview publik tampil apa adanya. */
export async function fetchPaidContentWith(
  post: (body: Record<string, unknown>) => Promise<Record<string, unknown>>,
  args: { slug: string; blueprintKey?: string },
): Promise<PaidContentResult> {
  const payload = (await post({
    action: "get_paid_content",
    ...(args.blueprintKey
      ? { blueprint_key: args.blueprintKey }
      : { blueprint_slug: args.slug }),
  })) as PaidContentPayload;
  return resultFrom(args.slug, payload);
}

/* Jalur mandiri bila pemanggil memegang token sesi + konfigurasi
   Supabase publik sendiri. Anon key hanya apikey publik; JWT
   pengguna yang menentukan entitlement di server. */
export async function fetchPaidContent(args: {
  slug: string;
  blueprintKey?: string;
  accessToken: string;
  supabaseUrl: string;
  anonKey: string;
  fetchFn?: typeof fetch;
}): Promise<PaidContentResult> {
  const fetchFn = args.fetchFn ?? fetch;
  const res = await fetchFn(
    `${args.supabaseUrl.replace(/\/$/, "")}/functions/v1/ide-bisnis-learning`,
    {
      method: "POST",
      headers: {
        apikey: args.anonKey,
        Authorization: `Bearer ${args.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "get_paid_content",
        ...(args.blueprintKey
          ? { blueprint_key: args.blueprintKey }
          : { blueprint_slug: args.slug }),
      }),
    },
  );
  const payload = (await res.json().catch(() => ({}))) as PaidContentPayload;
  if (!res.ok && payload.ok !== true) {
    return {
      entitled: false,
      slug: args.slug,
      entitlement: null,
      code: payload.code ?? `http_${res.status}`,
    };
  }
  return resultFrom(args.slug, payload);
}
