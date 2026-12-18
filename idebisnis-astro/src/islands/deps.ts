/* Satu pintu dependensi island ke src/data + src/lib.
   Identitas blueprint dari katalog live, isi bab/worksheet/SOP
   dari CMS Supabase — tidak ada salinan bundel blueprint. */
export { api, type ApiResponse } from "../lib/api";
export { supabaseConfigured, SUPABASE_CONFIG_ERROR } from "../lib/supabase";
export { isShown } from "../lib/shown";
export { recommendCatalogEntry } from "../lib/recommend";
export {
  isTemplatePackage,
  resolvePackage,
  packageOptionLabels,
  type PackageKey,
  type ResolvedPackage,
} from "../lib/package";
export {
  PACKAGES,
  rupiah,
  type Blueprint,
} from "../data/data";
export {
  chapterCountFor,
  chaptersFor,
  worksheetFor,
  templateCountFor,
  templatesFor,
  chapterTemplateDocuments,
} from "../data/blueprint-content";
export type {
  Chapter,
  TemplateDocument,
  WsField,
  WsGroup,
} from "../data/content-types";
export {
  buildWorksheetSummary,
  parseNum,
  type WorksheetSummary,
} from "../lib/worksheet-summary";
export { buildTemplatePdf } from "../lib/template-pdf";
