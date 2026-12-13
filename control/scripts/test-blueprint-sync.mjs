/**
 * Tes sinkron blueprint katalog/CMS/terbitan web.
 * Jalankan: bun scripts/test-blueprint-sync.mjs
 * Tanpa jaringan/produksi.
 */
import assert from "node:assert";
import {
  activeCatalogDuplicateCount,
  blueprintCategory,
  blueprintEstimate,
  blueprintChapterCount,
  blueprintImageUrl,
  blueprintStartTime,
  blueprintMaterialAccess,
  blueprintMaterialAccessLabel,
  blueprintPackageIsFree,
  blueprintPackagePrice,
  blueprintSyncIssues,
  normalizeDeletedBlueprintPackages,
  publishableContentError,
  revisionBaseSlug,
  syncCatalogEntries,
  withBlueprintCategory,
  withBlueprintEstimate,
  withBlueprintImage,
  withBlueprintStartTime,
  withDeletedBlueprintPackages,
  withoutDeletedBlueprintPackages,
} from "../design-src/blueprint-sync.ts";

assert.equal(revisionBaseSlug("es-teh-jumbo-optimasi-1"), "es-teh-jumbo");
assert.equal(revisionBaseSlug("es-teh-jumbo"), null);

const full = {
  chapters: [{
    title: "Bab 1",
    subtitle: "Mulai",
    summary: "Ringkasan",
    sections: [{ heading: "Materi", paragraphs: ["Isi materi."], bullets: [] }],
    documents: [],
    checklist: ["Lakukan langkah pertama"],
  }],
};
assert.equal(publishableContentError(full), "");
assert.match(publishableContentError({ chapters: [] }), /masih kosong/);
assert.match(
  publishableContentError({ chapters: [{ ...full.chapters[0], summary: "" }] }),
  /belum punya ringkasan/,
);
assert.match(
  publishableContentError({
    chapters: [{ ...full.chapters[0], sections: [{ heading: "Materi", paragraphs: [""], bullets: [] }] }],
  }),
  /materinya masih kosong/,
);

assert.deepEqual(
  blueprintSyncIssues({
    status: "tayang",
    inCatalog: false,
    catalogStatus: "",
    catalogVisible: false,
    catalogDuplicates: 0,
    publicStatus: "tayang",
    publicChapters: 9,
    publishedRevisions: 0,
  }),
  ["published_tanpa_katalog"],
);
assert.deepEqual(
  blueprintSyncIssues({
    status: "tayang",
    inCatalog: true,
    catalogStatus: "tampil",
    catalogVisible: true,
    catalogDuplicates: 1,
    publicStatus: "",
    publicChapters: 0,
    publishedRevisions: 1,
  }),
  ["published_tanpa_terbitan", "katalog_dobel", "revisi_published_dobel"],
);

// Dobel slug/key: satu utama tampil, dobel disembunyikan, tidak dihapus.
const deduped = syncCatalogEntries({
  catalog: [
    { key: "IB-ES-TEH-JUMBO", slug: "es-teh-jumbo", status: "tampil", visible: true, packages: { blueprint: { price: 15000 } } },
    { key: "IB-ES-TEH-JUMBO", slug: "es-teh-jumbo", status: "tampil", visible: true, packages: { blueprint: { price: 79000 } } },
    { key: "IB-LAIN", slug: "lain", status: "tampil", visible: true },
  ],
  slug: "es-teh-jumbo",
  key: "IB-ES-TEH-JUMBO",
  tayang: true,
  now: "2026-12-13T00:00:00.000Z",
  patchPrimary: (entry) => ({ ...entry, name: "Es Teh Jumbo Gerobakan" }),
});
assert.equal(deduped.catalog.length, 3);
assert.equal(deduped.catalog.filter((e) => e.slug === "es-teh-jumbo" && e.visible).length, 1);
assert.equal(deduped.catalog[1].duplicateOf, "es-teh-jumbo");
assert.equal(deduped.catalog[1].visible, false);
assert.equal(deduped.catalog[2].visible, true);

// Published tanpa katalog: entri dibuat tampil.
const created = syncCatalogEntries({
  catalog: [],
  slug: "mie-ayam-gerobakan",
  key: "IB-MIE-AYAM-GEROBAKAN",
  tayang: true,
  now: "2026-12-13T00:00:00.000Z",
  patchPrimary: (entry) => entry,
  createPrimary: () => ({ key: "IB-MIE-AYAM-GEROBAKAN", name: "Mie Ayam Gerobakan" }),
});
assert.equal(created.catalog.length, 1);
assert.equal(created.catalog[0].status, "tampil");
assert.equal(created.catalog[0].visible, true);

// Draft konten tidak membuat katalog; simpan harga draft boleh.
const draftContent = syncCatalogEntries({
  catalog: [],
  slug: "draft-baru",
  tayang: false,
  now: "2026-12-13T00:00:00.000Z",
  patchPrimary: (entry) => entry,
  createPrimary: () => ({ key: "IB-DRAFT-BARU" }),
});
assert.equal(draftContent.catalog.length, 0);
const draftPrice = syncCatalogEntries({
  catalog: [],
  slug: "draft-baru",
  tayang: false,
  createWhenDraft: true,
  now: "2026-12-13T00:00:00.000Z",
  patchPrimary: (entry) => entry,
  createPrimary: () => ({ key: "IB-DRAFT-BARU" }),
});
assert.equal(draftPrice.catalog[0].status, "draft");
assert.equal(draftPrice.catalog[0].visible, false);

// Gambar: meta.image_url kanonis, katalog jadi fallback, kosong jujur.
assert.equal(
  blueprintImageUrl({ image_url: " https://cdn/meta.webp " }, { image_url: "https://cdn/katalog.webp" }),
  "https://cdn/meta.webp",
);
assert.equal(blueprintImageUrl({}, { imageUrl: "https://cdn/katalog.webp" }), "https://cdn/katalog.webp");
assert.equal(blueprintImageUrl({}, {}), "");
assert.deepEqual(
  withBlueprintImage({ slug: "x" }, "https://cdn/x.webp"),
  { slug: "x", image_url: "https://cdn/x.webp", imageUrl: "https://cdn/x.webp" },
);
assert.deepEqual(
  withBlueprintImage({ slug: "x", image_url: "a", imageUrl: "a" }, ""),
  { slug: "x" },
);

// Waktu mulai: meta.waktuMulai kanonis, katalog/alias fallback, kosong jujur.
assert.equal(
  blueprintStartTime({ waktuMulai: " 1–2 minggu " }, { waktuMulai: "3 minggu" }),
  "1–2 minggu",
);
assert.equal(blueprintStartTime({}, { waktu_mulai: "2–3 minggu" }), "2–3 minggu");
assert.equal(blueprintStartTime({}, { start_time: "1 minggu" }), "1 minggu");
assert.equal(blueprintStartTime({}, {}), "");
assert.deepEqual(
  withBlueprintStartTime({ slug: "x", startTime: "lama" }, " 1–2 minggu "),
  { slug: "x", waktuMulai: "1–2 minggu", waktu_mulai: "1–2 minggu" },
);
assert.deepEqual(
  withBlueprintStartTime(
    { slug: "x", waktuMulai: "a", waktu_mulai: "a", mulai: "a" }, "",
  ),
  { slug: "x" },
);

// Jumlah bab: meta.counts.chapters kanonis, 0/kosong tidak menutupi fallback.
assert.equal(blueprintChapterCount({ counts: { chapters: 9 } }, { chapterCount: 0 }), 9);
assert.equal(blueprintChapterCount({}, { chapterCount: 0 }, { content: full }), 1);
assert.equal(blueprintChapterCount({ chapterCount: "10" }), 10);
assert.equal(blueprintChapterCount({}, { chapterCount: 0 }, null), 0);

// Harga kosong/null/0 = gratis; paket dasar gratis membuka materi,
// paket peningkatan boleh tetap berbayar.
assert.equal(blueprintPackagePrice({ price: null }), null);
assert.equal(blueprintPackagePrice({ price: "" }), null);
assert.equal(blueprintPackagePrice({ price: 0 }), null);
assert.equal(blueprintPackagePrice({ price: 79000 }), 79000);
assert.equal(blueprintPackageIsFree({}), true);
assert.equal(blueprintMaterialAccess({}), "berbayar");
assert.equal(blueprintMaterialAccess({
  blueprint: { price: null }, blueprint_app: { price: 199000 },
}), "gratis");
assert.equal(blueprintMaterialAccess({ blueprint: { price: 79000 } }), "berbayar");
/* Paket dasar yang dihapus tidak membuat paket aplikasi ikut gratis. */
assert.equal(blueprintMaterialAccess({ blueprint_app: { price: 199000 } }), "berbayar");
assert.equal(blueprintMaterialAccessLabel({}), "Belum ada paket harga");
assert.equal(
  blueprintMaterialAccessLabel({ blueprint: { price: null } }),
  "Gratis · materi bisa dibuka",
);

/* Hapus paket harga: penanda katalog + meta.pricing digabung,
   paket terhapus dibuang dari daftar dan tidak hidup lagi. */
const deletedPkgs = normalizeDeletedBlueprintPackages(
  { deletedPackages: [{ key: "blueprint_app", label: "Blueprint + Aplikasi" }] },
  { pricing: { deletedPackages: ["blueprint_app", { key: "custom", label: "Paket Khusus" }] } },
);
assert.deepEqual(deletedPkgs, [
  { key: "blueprint_app", label: "Blueprint + Aplikasi" },
  { key: "custom", label: "Paket Khusus" },
]);
assert.deepEqual(
  withoutDeletedBlueprintPackages(
    { blueprint: { price: null }, blueprint_app: { price: 199000 }, custom: { price: 1 } },
    deletedPkgs,
  ),
  { blueprint: { price: null } },
);
assert.deepEqual(
  withDeletedBlueprintPackages({ slug: "x" }, deletedPkgs),
  { slug: "x", deletedPackages: deletedPkgs },
);
assert.deepEqual(
  withDeletedBlueprintPackages({ slug: "x", deletedPackages: deletedPkgs }, []),
  { slug: "x" },
);

console.log("blueprint-sync: semua lolos");

// Kategori: katalog Supabase menang, meta fallback, kosong jujur.
assert.equal(blueprintCategory({ category: "Kuliner" }, { category: "Jasa" }), "Kuliner");
assert.equal(blueprintCategory({}, { kategori: "Retail" }), "Retail");
assert.equal(blueprintCategory({}, {}), "");
assert.deepEqual(withBlueprintCategory({ slug: "x" }, " Kuliner "),
  { slug: "x", category: "Kuliner", kategori: "Kuliner" });
assert.deepEqual(withBlueprintCategory({ slug: "x", category: "Kuliner", kategori: "Kuliner" }, ""),
  { slug: "x" });

// Dobel yang sudah disembunyikan sinkron bukan masalah lagi:
// badge "Perlu sinkron" harus hilang sesudah sinkron berhasil.
assert.equal(activeCatalogDuplicateCount([
  { slug: "es-teh-jumbo", status: "draft", visible: false, duplicateOf: "es-teh-jumbo" },
]), 0);
assert.equal(activeCatalogDuplicateCount([
  { slug: "es-teh-jumbo-optimasi-1", status: "tampil", visible: true },
  { slug: "es-teh-jumbo", status: "draft", visible: false, duplicateOf: "es-teh-jumbo" },
]), 1);
console.log("blueprint-sync: dobel tersembunyi tidak lagi memicu badge");

// Estimasi: meta.estimate kanonis, katalog fallback per field, kosong jujur.
assert.deepEqual(
  blueprintEstimate({ estimate: { modal: "Rp2 jt", margin: "30%" } }, { estimate: { modal: "Rp9 jt", bep: "85/bln", balikModal: "4 bln" } }),
  { modal: "Rp2 jt", margin: "30%", bep: "85/bln", balikModal: "4 bln" },
);
assert.deepEqual(blueprintEstimate({}, {}),
  { modal: null, margin: null, bep: null, balikModal: null });
assert.deepEqual(
  withBlueprintEstimate({ slug: "x" }, { modal: " Rp2 jt ", margin: null, bep: null, balikModal: null }),
  { slug: "x", modalLabel: "Rp2 jt", estimate: { modal: "Rp2 jt", margin: null, bep: null, balikModal: null }, estimates: { modalLabel: "Rp2 jt", margin: null, bep: null, balikModal: null } },
);
assert.deepEqual(
  withBlueprintEstimate({ slug: "x", estimate: { modal: "a" } },
    { modal: null, margin: null, bep: null, balikModal: null }),
  { slug: "x" },
);
assert.deepEqual(
  blueprintEstimate({ estimates: { modalMin: 4000000, modalMax: 12000000, modalLabel: "Rp4–12 jt", margin: "73–80%", bep: "±13 motor/hari", balikModal: "2–5 bulan" } }),
  { modal: "Rp4–12 jt", margin: "73–80%", bep: "±13 motor/hari", balikModal: "2–5 bulan" },
);
assert.deepEqual(
  withBlueprintEstimate(
    { slug: "x", estimates: { modalMin: 4000000, modalMax: 12000000, modalLabel: "lama" } },
    { modal: "Rp4–12 jt", margin: "73–80%", bep: null, balikModal: null },
  ).estimates,
  { modalMin: 4000000, modalMax: 12000000, modalLabel: "Rp4–12 jt", margin: "73–80%", bep: null, balikModal: null },
);
assert.deepEqual(
  withBlueprintEstimate(
    { slug: "x", estimate: { modal: "a" }, estimates: { modalLabel: "a" }, modalLabel: "a", modalEstimate: "a", marginEstimate: "30%" },
    { modal: null, margin: null, bep: null, balikModal: null },
  ),
  { slug: "x" },
);
console.log("blueprint-sync: estimasi lolos");
