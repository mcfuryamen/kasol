/* Placeholder personalisasi dokumen ({{nama_usaha}} dkk) hanya
   hidup di isi dokumen Template SOP yang dipersonalisasi
   (pembaca/salin/PDF lewat fillTemplateText) dan di editor
   sebagai petunjuk. Semua permukaan visual lain — kartu,
   detail, daftar bab, tab Template, belajar, worksheet, SEO,
   bagikan, Mentor/Asisten — tidak boleh menampilkan kode
   mentahnya, dari sumber mana pun (CMS Supabase, katalog
   Control, konten bawaan, jawaban AI).

   Aturan template konten (audit 2026-12-15): judul SOP TIDAK
   lagi ditempeli {{nama_usaha}} oleh buatKontenBlueprint, dan
   token di luar isi dokumen ditolak kode template. Modul ini
   pertahanan berlapis untuk data lama yang sudah terbit. */

export interface TemplateProfile {
  businessName: string;
  whatsapp: string;
  address: string;
  hours: string;
}

const TOKEN_RE = /\{\{[^}]+\}\}/g;

function tidy(text: string): string {
  return text
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/* Judul: token dibuang (judul SOP lama "SOP X {{nama_usaha}}"
   tampil "SOP X"), bukan diganti label. */
export function cleanDocTitle(text: string): string {
  return tidy(text.replace(/\s*\{\{[^}]+\}\}/g, ""));
}

/* Teks kalimat: token dikenal diganti label terbaca, token
   asing apa pun dibuang — tidak ada {{...}} yang lolos. */
export function cleanPlaceholderText(text: string): string {
  return tidy(
    text
      .replaceAll("{{nama_usaha}}", "[nama usaha]")
      .replaceAll("{{wa}}", "[no. WA]")
      .replaceAll("{{alamat}}", "[alamat/area layanan]")
      .replaceAll("{{jam_operasional}}", "[jam operasional]")
      .replace(TOKEN_RE, ""),
  );
}

/* Isi dokumen yang dipersonalisasi: token dikenal diisi profil,
   token asing dibuang supaya salinan/PDF tidak membawa kode
   mentah yang tidak pernah bisa diisi pengguna. */
export function fillTemplateText(
  text: string,
  profile: TemplateProfile,
): string {
  return tidy(
    text
      .replaceAll("{{nama_usaha}}", profile.businessName.trim() || "[nama usaha]")
      .replaceAll("{{wa}}", profile.whatsapp.trim() || "[no. WA]")
      .replaceAll("{{alamat}}", profile.address.trim() || "[alamat/area layanan]")
      .replaceAll(
        "{{jam_operasional}}",
        profile.hours.trim() || "[jam operasional]",
      )
      .replace(TOKEN_RE, ""),
  );
}

interface ChapterLike {
  title: string;
  subtitle: string;
  summary: string;
  sections?: {
    heading: string;
    paragraphs?: string[];
    bullets?: string[];
    note?: string;
  }[];
  checklist: string[];
}

/* Bab materi bukan dokumen personalisasi: seluruh teksnya
   dibersihkan di pintu masuk data (CMS publik + isi berbayar),
   jadi daftar bab/belajar/Mentor tidak perlu ingat membersihkan
   satu-satu. Id rujukan dokumen tidak disentuh. */
export function sanitizeChapter<T extends ChapterLike>(chapter: T): T {
  return {
    ...chapter,
    title: cleanDocTitle(chapter.title),
    subtitle: cleanPlaceholderText(chapter.subtitle),
    summary: cleanPlaceholderText(chapter.summary),
    sections: chapter.sections?.map((section) => ({
      ...section,
      heading: cleanPlaceholderText(section.heading),
      paragraphs: section.paragraphs?.map(cleanPlaceholderText),
      bullets: section.bullets?.map(cleanPlaceholderText),
      note: section.note ? cleanPlaceholderText(section.note) : section.note,
    })),
    checklist: chapter.checklist.map(cleanPlaceholderText),
  };
}

export function sanitizeChapters<T extends ChapterLike>(chapters: T[]): T[] {
  return chapters.map(sanitizeChapter);
}

interface WsGroupLike {
  hint?: string;
  fields: { label: string; placeholder: string; unit?: string }[];
}

/* Label/placeholder/hint worksheet tampil apa adanya di form:
   bersihkan tokennya, kunci field tidak disentuh. */
export function sanitizeWorksheetGroups<T extends WsGroupLike>(
  groups: T[],
): T[] {
  return groups.map((group) => ({
    ...group,
    hint: group.hint ? cleanPlaceholderText(group.hint) : group.hint,
    fields: group.fields.map((field) => ({
      ...field,
      label: cleanPlaceholderText(field.label),
      placeholder: cleanPlaceholderText(field.placeholder),
      unit: field.unit ? cleanPlaceholderText(field.unit) : field.unit,
    })),
  }));
}

export function sanitizeWorksheetRecord<T extends WsGroupLike>(
  worksheet: Record<number, T[]>,
): Record<number, T[]> {
  const out: Record<number, T[]> = {};
  for (const [key, groups] of Object.entries(worksheet)) {
    out[Number(key)] = sanitizeWorksheetGroups(groups);
  }
  return out;
}

/* Objek metadata teks (estimasi/SEO/deskripsi): semua nilai
   string dibersihkan, angka/null/array FAQ ditangani pemanggil
   bila bentuknya khusus. */
export function cleanTextRecord<T extends object>(record: T): T {
  const out: Record<string, unknown> = {
    ...(record as Record<string, unknown>),
  };
  for (const [key, value] of Object.entries(out)) {
    if (typeof value === "string") out[key] = cleanPlaceholderText(value);
  }
  return out as T;
}
