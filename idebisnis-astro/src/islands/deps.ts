/* Island interaktif Ide Bisnis (migrasi Astro) — logika & markup
   dipindah verbatim dari App.tsx beta (commit sumber di
   idebisnis-beta-deploy-20261212) supaya paritas auth/checkout/
   belajar/template tidak ditulis ulang. Navigasi hash lama diganti
   URL bersih lewat go() di shared.tsx. */
/* SATU PINTU dependensi tim B (src/data + src/lib). ASUMSI nama file
   sama dengan sumber: data di src/data/*.ts, api/supabase/template-pdf
   di src/lib/*.ts. Bila tim B memilih path lain, cukup ubah file ini. */
export { api, type ApiResponse } from "../lib/api";
export { supabaseConfigured, SUPABASE_CONFIG_ERROR } from "../lib/supabase";
export {
  BLUEPRINTS,
  PACKAGES,
  chapterCountFor,
  chaptersFor,
  worksheetFor,
  rupiah,
  type Blueprint,
} from "../data/data";
export {
  templateCountFor,
  templatesFor,
  type TemplateDocument,
} from "../data/blueprint-templates";
export {
  SNACK_WORKSHEET,
  buildRecommendation,
  parseNum,
  type WsField,
} from "../data/snack-box-worksheet";
export { buildTemplatePdf } from "../lib/template-pdf";
