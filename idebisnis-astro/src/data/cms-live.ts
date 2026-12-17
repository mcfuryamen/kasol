/* Registri konten CMS tayang dari Supabase Control
   (site_content.ide_bisnis_cms_*), diisi api.getCmsContent()
   saat halaman privat dibuka — pola React LIVE. Bab, worksheet,
   dan dokumen SOP yang tampil berasal dari CMS ini; konten
   bawaan bundel 6 blueprint lama hanya sandaran bila CMS tidak
   terjangkau sama sekali (lihat chaptersFor/templatesFor).
   Anon hanya menerima preview Bab 1–2 + judul bab/dokumen
   (sections Bab 3+ dan isi SOP dikosongkan server); pembeli
   terverifikasi membaca isi penuh dengan JWT sesinya.

   CMS dimuat PER BLUEPRINT yang sedang dibuka (satu baris
   ±36KB), bukan 44 blueprint sekaligus (±1,2MB): muatan
   sebesar itu lewat transport ruang/webview sering gagal atau
   timeout, dan klik kartu bab/dokumen jatuh ke halaman kosong
   "belum terbaca" padahal datanya ada. Registri karena itu
   digabung (merge), bukan diganti, dan slug dicatat satu-satu
   HANYA bila hasil akhirnya punya bab/SOP usable: respons
   kosong (mis. leg JWT tanpa policy SELECT) tidak menandai
   slug loaded, supaya fallback anon / coba lagi tetap jalan. */
import type { Chapter } from "./blueprint-chapters";
import type { TemplateDocument } from "./blueprint-templates";
import type { WsGroup } from "./snack-box-worksheet";

export interface CmsOverride {
  chapters?: Chapter[];
  worksheet?: Record<number, WsGroup[]>;
  sopDocuments?: TemplateDocument[];
  imageUrl?: string;
  updatedAt: string | null;
}

let overrides: Record<string, CmsOverride> = {};
let allLoaded = false;
const loadedSlugs = new Set<string>();

export function cmsOverrideFor(slug: string): CmsOverride | undefined {
  return overrides[slug];
}

/* True sesudah fetch CMS menyeluruh berhasil. */
export function cmsContentLoaded(): boolean {
  return allLoaded;
}

/* True bila CMS blueprint ini sudah berhasil dibaca (per-slug
   atau menyeluruh): sesudah itu slug tanpa override berarti
   memang tidak ada konten tayang di Supabase, bukan alasan
   menampilkan konten bundel lama. */
export function cmsSlugLoaded(slug: string): boolean {
  return allLoaded || loadedSlugs.has(slug);
}

export function mergeCmsOverrides(
  next: Record<string, CmsOverride>,
  loaded: string[] | "all",
): string {
  overrides = { ...overrides, ...next };
  if (loaded === "all") {
    allLoaded = true;
  } else {
    for (const slug of loaded) loadedSlugs.add(slug);
  }
  const serialized = JSON.stringify(overrides);
  let hash = 0;
  for (let i = 0; i < serialized.length; i += 1) {
    hash = (Math.imul(hash, 31) + serialized.charCodeAt(i)) | 0;
  }
  return `${serialized.length}:${hash}`;
}
