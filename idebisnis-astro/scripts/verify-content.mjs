/* Verifikasi hitungan konten Ide Bisnis hasil porting ke Astro.
   Jalankan: node scripts/verify-content.mjs
   Mengompilasi src/data/*.ts (TypeScript, devDependency proyek) ke
   folder sementara lalu mengassert jumlah blueprint/bab/checklist/
   worksheet/dokumen template/legal terhadap angka sumber React
   (idebisnis/src) — termasuk CHECKLIST_COUNTS Edge Function
   ide-bisnis-learning. Gagal = exit 1 dengan daftar selisih.
   Tidak menyentuh jaringan/produksi. */
import ts from "typescript";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "src", "data");
const ENTRY = [
  "data.ts",
  "blueprint-templates.ts",
  "snack-box-worksheet.ts",
  "legal.ts",
  "assets/kasirsolo-logo.ts",
];

const outDir = mkdtempSync(join(tmpdir(), "idebisnis-verify-"));
try {
  const program = ts.createProgram(
    ENTRY.map((f) => join(dataDir, f)),
    {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.NodeJs,
      outDir,
      skipLibCheck: true,
      esModuleInterop: true,
    },
  );
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length > 0) {
    for (const d of diagnostics) {
      console.error(ts.flattenDiagnosticMessageText(d.messageText, "\n"));
    }
    process.exit(1);
  }
  if (program.emit().emitSkipped) {
    console.error("Emit TypeScript gagal.");
    process.exit(1);
  }
  const require = createRequire(join(outDir, "entry.js"));
  const data = require(join(outDir, "data.js"));
  const templates = require(join(outDir, "blueprint-templates.js"));
  const worksheet = require(join(outDir, "snack-box-worksheet.js"));
  const legal = require(join(outDir, "legal.js"));
  const logo = require(join(outDir, "assets", "kasirsolo-logo.js")).default;

  /* Angka sumber (dihitung dari idebisnis/src React, 2026-12-12).
     checklist = CHECKLIST_COUNTS Edge Function ide-bisnis-learning;
     mengubah outline bab mewajibkan sinkronisasi server. */
  const EXPECTED = {
    "snack-box-rumahan": {
      chapters: 10,
      checklist: [4, 4, 4, 4, 4, 4, 4, 5, 4, 4],
      sections: [4, 4, 4, 4, 4, 4, 4, 6, 3, 5],
      documents: 12,
      documentSections: 27,
      documentItems: 117,
    },
    "dimsum-frozen": {
      chapters: 9,
      checklist: [3, 3, 3, 3, 4, 3, 3, 4, 3],
      sections: [0, 0, 0, 0, 0, 0, 0, 2, 0],
      documents: 11,
      documentSections: 25,
      documentItems: 106,
    },
    "kopi-gerobak": {
      chapters: 8,
      checklist: [4, 3, 3, 3, 4, 3, 4, 3],
      sections: [0, 0, 0, 0, 0, 0, 2, 0],
      documents: 11,
      documentSections: 25,
      documentItems: 106,
    },
    "laundry-kiloan": {
      chapters: 11,
      checklist: [3, 4, 3, 3, 4, 4, 3, 3, 4, 3, 3],
      sections: [0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0],
      documents: 12,
      documentSections: 27,
      documentItems: 117,
    },
    "toko-kelontong": {
      chapters: 9,
      checklist: [3, 3, 3, 3, 3, 4, 3, 4, 3],
      sections: [0, 0, 0, 0, 0, 0, 0, 2, 0],
      documents: 11,
      documentSections: 25,
      documentItems: 102,
    },
    "rosok-lapak": {
      chapters: 8,
      checklist: [3, 3, 3, 4, 3, 3, 5, 3],
      sections: [0, 0, 0, 0, 0, 0, 2, 0],
      documents: 11,
      documentSections: 25,
      documentItems: 106,
    },
  };
  const EXPECTED_WORKSHEET = {
    chapters: 10,
    groupsPerChapter: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    fieldsPerChapter: [30, 11, 13, 4, 4, 4, 4, 5, 6, 4],
    totalFields: 85,
    requiredFields: 69,
  };
  const EXPECTED_LEGAL = {
    syarat: { sections: 9, paragraphs: 14, bullets: 3 },
    refund: { sections: 4, paragraphs: 7, bullets: 3 },
    privasi: { sections: 8, paragraphs: 9, bullets: 10 },
  };

  const failures = [];
  const eq = (label, actual, expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      failures.push(
        `${label}: aktual ${JSON.stringify(actual)} != sumber ${JSON.stringify(expected)}`,
      );
    }
  };

  eq("jumlah blueprint", data.BLUEPRINTS.length, 6);
  eq(
    "urutan slug blueprint",
    data.BLUEPRINTS.map((b) => b.slug),
    Object.keys(EXPECTED),
  );
  eq(
    "id paket",
    data.PACKAGES.map((p) => p.id),
    ["blueprint", "blueprint_app", "blueprint_app_template"],
  );

  const rows = [];
  for (const blueprint of data.BLUEPRINTS) {
    const expected = EXPECTED[blueprint.slug];
    const chapters = data.chaptersFor(blueprint);
    const docs = templates.templatesFor(blueprint.slug).documents;
    const actual = {
      chapters: chapters.length,
      checklist: chapters.map((c) => c.checklist.length),
      sections: chapters.map((c) => (c.sections ?? []).length),
      documents: docs.length,
      documentSections: docs.reduce((a, d) => a + d.sections.length, 0),
      documentItems: docs.reduce(
        (a, d) => a + d.sections.reduce((s, sec) => s + sec.items.length, 0),
        0,
      ),
    };
    for (const key of Object.keys(expected)) {
      eq(`${blueprint.slug}.${key}`, actual[key], expected[key]);
    }
    eq(
      `${blueprint.slug}.chapterCountFor`,
      data.chapterCountFor(blueprint),
      expected.chapters,
    );
    eq(
      `${blueprint.slug}.templateCountFor`,
      templates.templateCountFor(blueprint.slug),
      expected.documents,
    );
    /* Id dokumen unik + setiap rujukan bab menunjuk dokumen nyata. */
    const docIds = new Set(docs.map((d) => d.id));
    eq(`${blueprint.slug}.id dokumen unik`, docIds.size, docs.length);
    for (const [i, chapter] of chapters.entries()) {
      for (const id of chapter.documents) {
        if (!docIds.has(id)) {
          failures.push(
            `${blueprint.slug} bab ${i + 1}: rujukan dokumen tidak dikenal "${id}"`,
          );
        }
      }
      if (!chapter.title || !chapter.summary || chapter.checklist.length === 0) {
        failures.push(`${blueprint.slug} bab ${i + 1}: judul/ringkasan/checklist kosong`);
      }
    }
    if (!blueprint.img.startsWith("data:image/webp;base64,") || blueprint.img.length < 10000) {
      failures.push(`${blueprint.slug}: gambar blueprint bukan data URI webp utuh`);
    }
    rows.push(
      `| ${blueprint.slug} | ${actual.chapters} | ${actual.checklist.join(",")} (${actual.checklist.reduce((a, n) => a + n, 0)}) | ${actual.documents} | ${actual.documentSections} | ${actual.documentItems} |`,
    );
  }

  const wsChapters = Object.keys(worksheet.SNACK_WORKSHEET)
    .map(Number)
    .sort((a, b) => a - b);
  eq("worksheet.jumlah bab", wsChapters.length, EXPECTED_WORKSHEET.chapters);
  eq(
    "worksheet.grup per bab",
    wsChapters.map((c) => worksheet.SNACK_WORKSHEET[c].length),
    EXPECTED_WORKSHEET.groupsPerChapter,
  );
  eq(
    "worksheet.field per bab",
    wsChapters.map((c) => worksheet.worksheetFieldsForChapter(c).length),
    EXPECTED_WORKSHEET.fieldsPerChapter,
  );
  const allFields = worksheet.allWorksheetFields();
  eq("worksheet.total field", allFields.length, EXPECTED_WORKSHEET.totalFields);
  eq(
    "worksheet.field wajib",
    allFields.filter((f) => f.required).length,
    EXPECTED_WORKSHEET.requiredFields,
  );
  eq(
    "worksheet.key unik",
    new Set(allFields.map((f) => f.key)).size,
    allFields.length,
  );
  eq("worksheet.COMPETITOR_COUNT", worksheet.COMPETITOR_COUNT, 5);
  eq("worksheet.field pesaing", worksheet.competitorFields().length, 25);
  for (const chapter of wsChapters) {
    for (const group of worksheet.SNACK_WORKSHEET[chapter]) {
      const checklistLen = EXPECTED["snack-box-rumahan"].checklist[chapter];
      if (group.checklistIndex < 0 || group.checklistIndex >= checklistLen) {
        failures.push(
          `worksheet bab ${chapter + 1}: checklistIndex ${group.checklistIndex} di luar 0..${checklistLen - 1}`,
        );
      }
    }
  }

  eq("legal.tanggal berlaku", legal.LEGAL_EFFECTIVE_DATE, "12 Desember 2026");
  eq(
    "legal.halaman",
    legal.LEGAL_PAGES.map((p) => p.id),
    ["syarat", "refund", "privasi"],
  );
  for (const [id, expected] of Object.entries(EXPECTED_LEGAL)) {
    const content = legal.LEGAL_CONTENT[id];
    eq(`legal.${id}.sections`, content.sections.length, expected.sections);
    eq(
      `legal.${id}.paragraphs`,
      content.sections.reduce((a, s) => a + (s.paragraphs ?? []).length, 0),
      expected.paragraphs,
    );
    eq(
      `legal.${id}.bullets`,
      content.sections.reduce((a, s) => a + (s.bullets ?? []).length, 0),
      expected.bullets,
    );
  }
  if (!logo.startsWith("data:image/png;base64,") || logo.length < 10000) {
    failures.push("logo KasirSolo bukan data URI PNG utuh");
  }

  console.log("| Blueprint | Bab | Checklist per bab (total) | Dokumen SOP | Bagian dokumen | Poin dokumen |");
  console.log("|---|---:|---|---:|---:|---:|");
  for (const row of rows) console.log(row);
  console.log(
    `Worksheet Snack Box: ${wsChapters.length} bab, grup/bab ${EXPECTED_WORKSHEET.groupsPerChapter.join(",")}, ` +
      `field/bab ${EXPECTED_WORKSHEET.fieldsPerChapter.join(",")}, total ${allFields.length} field ` +
      `(${allFields.filter((f) => f.required).length} wajib, termasuk 25 field 5 pesaing Bab 1).`,
  );
  console.log(
    "Legal: syarat 9 bagian/14 paragraf/3 poin, refund 4/7/3, privasi 8/9/10; berlaku 12 Desember 2026.",
  );

  if (failures.length > 0) {
    console.error(`\nGAGAL (${failures.length}):`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  console.log("\nLOLOS: semua hitungan sama persis dengan sumber + CHECKLIST_COUNTS Edge Function.");
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
