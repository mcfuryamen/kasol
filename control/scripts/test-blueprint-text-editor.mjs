/**
 * Tes editor blueprint ringan (teks ala legal <-> struktur CMS).
 * Jalankan: bun scripts/test-blueprint-text-editor.mjs
 * Tanpa jaringan/produksi.
 */
import assert from "node:assert";
import {
  chapterToText,
  sopToText,
  textToChapter,
  textToSop,
} from "../design-src/cms/text-doc.ts";

const chapter = {
  title: "Mulai Usaha",
  subtitle: "Fondasi awal",
  summary: "Ringkasan bab pertama.",
  sections: [
    {
      heading: "Riset pasar",
      paragraphs: ["Paragraf satu.", "Paragraf dua lebih panjang."],
      bullets: ["Poin pertama", "Poin kedua"],
      note: "Jangan lewatkan ini.",
    },
    { heading: "Modal", paragraphs: ["Hitung modal."], bullets: [], note: "" },
  ],
  documents: ["sop-riset", "sop-modal"],
  checklist: ["Survei 10 calon pembeli", "Catat harga kompetitor"],
};
const worksheet = [
  {
    checklistIndex: 0,
    hint: "Isi hasil survei",
    fields: [
      { key: "nama_pembeli", label: "Nama calon pembeli", type: "text", placeholder: "cth: Bu Sari", required: true },
      { key: "budget", label: "Budget per order", type: "number", placeholder: "50000", unit: "Rp" },
      { key: "catatan", label: "Catatan", type: "textarea", placeholder: "" },
    ],
  },
  {
    checklistIndex: 1,
    competitors: true,
    fields: [
      { key: "kompetitor", label: "Nama kompetitor", type: "text", placeholder: "" },
    ],
  },
];

const text = chapterToText(chapter, worksheet);
const parsed = textToChapter(text, "Bab 1");
assert.deepEqual(parsed.chapter, chapter);
assert.deepEqual(parsed.worksheet, worksheet);
// Idempoten: serialisasi hasil urai sama persis.
assert.equal(chapterToText(parsed.chapter, parsed.worksheet), text);

// Edit bebas: judul/checklist berubah, worksheet label saja dapat kode.
const edited = textToChapter(
  "# Judul Baru\n\n## Materi\n\nIsi bebas.\n\n## Checklist\n- [ ] Langkah baru\n\n## Worksheet\n\n### Checklist 1\n- Nama Usaha\n",
  "Bab 1",
);
assert.equal(edited.chapter.title, "Judul Baru");
assert.deepEqual(edited.chapter.checklist, ["Langkah baru"]);
assert.equal(edited.worksheet[0].fields[0].key, "nama_usaha");

// Tanpa checklist/worksheet tetap valid bentuknya.
const bare = textToChapter("# Bab Polos\n\n## Materi\n\nHanya isi.\n", "Bab 1");
assert.deepEqual(bare.chapter.checklist, []);
assert.deepEqual(bare.worksheet, []);

const sop = {
  id: "sop-riset",
  category: "Operasional",
  title: "SOP Riset Pasar",
  purpose: "Mengetahui calon pembeli.",
  useWhen: "Sebelum mulai jualan.",
  sections: [
    { heading: "Persiapan", items: ["Siapkan daftar pertanyaan", "Tentukan lokasi survei"] },
    { heading: "Pelaksanaan", items: ["Wawancara 10 orang"] },
  ],
};
const sopText = sopToText(sop);
assert.deepEqual(textToSop(sopText, sop), sop);
assert.equal(sopToText(textToSop(sopText, sop)), sopText);

console.log("test-blueprint-text-editor: lolos");
