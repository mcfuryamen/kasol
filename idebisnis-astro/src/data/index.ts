/* Pintu masuk data/konten Ide Bisnis (migrasi Astro).
   Isi diporting apa adanya dari web sumber React; nama export
   dipertahankan. Dokumentasi + hitungan terverifikasi:
   docs/CONTENT-COUNTS.md (scripts/verify-content.mjs).
   Catatan bundle: mengimpor barrel ini menarik seluruh konten +
   aset gambar data-URI. Untuk halaman/island yang hanya butuh
   sebagian, impor modul spesifiknya langsung, mis.
   `../data/data`, `../data/legal`, `../data/blueprint-templates`. */
export * from "./data";
export { CHAPTER_OUTLINES, CHAPTER_RATIONALE } from "./blueprint-chapters";
export * from "./blueprint-templates";
export * from "./snack-box-content";
export * from "./snack-box-worksheet";
export * from "./legal";
export { default as kasirsoloLogo } from "./assets/kasirsolo-logo";
