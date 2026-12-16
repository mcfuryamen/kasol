/* Registri konten CMS tayang dari Supabase Control
   (site_content.ide_bisnis_cms_*), diisi api.getCmsContent()
   saat halaman privat dibuka — pola React LIVE. Bab, worksheet,
   dan dokumen SOP yang tampil berasal dari CMS ini; konten
   bawaan bundel 6 blueprint lama hanya sandaran bila CMS tidak
   terjangkau sama sekali (lihat chaptersFor/templatesFor).
   Anon hanya menerima preview Bab 1–2 + judul bab/dokumen
   (sections Bab 3+ dan isi SOP dikosongkan server); pembeli
   terverifikasi membaca isi penuh dengan JWT sesinya. */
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
let cmsLoaded = false;

export function cmsOverrideFor(slug: string): CmsOverride | undefined {
  return overrides[slug];
}

/* True sesudah satu fetch CMS berhasil: sesudah itu slug tanpa
   override berarti memang tidak ada konten tayang di Supabase,
   bukan alasan menampilkan konten bundel lama. */
export function cmsContentLoaded(): boolean {
  return cmsLoaded;
}

export function replaceCmsOverrides(
  next: Record<string, CmsOverride>,
): string {
  overrides = next;
  cmsLoaded = true;
  const serialized = JSON.stringify(next);
  let hash = 0;
  for (let i = 0; i < serialized.length; i += 1) {
    hash = (Math.imul(hash, 31) + serialized.charCodeAt(i)) | 0;
  }
  return `${serialized.length}:${hash}`;
}
