// Pemulihan sinkron KamarKos (builder): verifikasi tertulis records
// (himpunan + hash), pesan galat Postgres spesifik per kode.
// Modul TS asli dibundel esbuild (devDep vite), pola klien-qa-putaran2.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "kamarkos-sinkron-pemulihan-"));
const bundle = join(dir, "bundle.mjs");
buildSync({
  stdin: {
    contents: `
      export { stateToRecords, verifikasiRecordsTerhadapState } from "./src/syncKasol.ts";
      export { pesanGalatLayanan } from "./src/akunKasol.ts";
    `,
    resolveDir: new URL("..", import.meta.url).pathname,
    loader: "ts",
  },
  bundle: true, platform: "browser", format: "esm", outfile: bundle,
  logLevel: "silent",
});
const { stateToRecords, verifikasiRecordsTerhadapState, pesanGalatLayanan } =
  await import(pathToFileURL(bundle).href);

const state = {
  version: 2, today: "2026-12-22", period: "2026-12", contoh: false,
  kos: { unitId: "KKS-UJI-0001", nama: "Kos Uji", alamat: "Jl. Uji 1",
    provinsi: "", kabkota: "", kecamatan: "", desa: "", provinsiId: "",
    kabkotaId: "", kecamatanId: "", desaId: "", pemilik: "Pemilik Uji",
    penjaga: "", waPemilik: "6281200000000", waPenjaga: "", bank: "",
    rekening: "", atasNama: "", qrisNote: "", qrisImageKey: null,
    tarifListrik: 1500, tarifAir: 5000, waMode: "semi" },
  rooms: [{ id: "r1", nama: "01", harga: 600000, tarifTambahan: 100000, fasilitas: "" }],
  tenants: [], bills: [], payments: [], tickets: [], meters: [],
  expenses: [], history: [], activity: [],
};
const rowsDariState = (s) => stateToRecords(s).map((r) => ({
  entity: r.entity, record_id: r.id, data: r.data, deleted_at: null,
}));

test("verifikasi records: himpunan + hash persis = ok", () => {
  const hasil = verifikasiRecordsTerhadapState(state, rowsDariState(state));
  assert.equal(hasil.ok, true);
  assert.equal(hasil.diharapkan, hasil.diServer);
  assert.ok(hasil.diharapkan >= 3);
});

test("verifikasi records: hilang/beda/ekstra masing-masing gagal", () => {
  const rows = rowsDariState(state);
  const hilang = verifikasiRecordsTerhadapState(state, rows.slice(1));
  assert.equal(hilang.ok, false);
  assert.equal(hilang.hilang, 1);

  const bedaRows = rows.map((r, i) => i === 0
    ? { ...r, data: { ...r.data, nama: "Nama Lain" } } : r);
  const beda = verifikasiRecordsTerhadapState(state, bedaRows);
  assert.equal(beda.ok, false);
  assert.equal(beda.bedaIsi, 1);

  const ekstra = verifikasiRecordsTerhadapState(state, [
    ...rows,
    { entity: "kamar", record_id: "kamar-asing", data: { id: "kamar-asing" }, deleted_at: null },
  ]);
  assert.equal(ekstra.ok, false);
  assert.equal(ekstra.ekstra, 1);
});

test("verifikasi records: tombstone + isi saldo bukan data kos", () => {
  const hasil = verifikasiRecordsTerhadapState(state, [
    ...rowsDariState(state),
    { entity: "kamar", record_id: "lama", data: { id: "lama" }, deleted_at: "2026-12-22T00:00:00.000Z" },
    { entity: "isi_saldo", record_id: "isi-1", data: { id: "isi-1" }, deleted_at: null },
  ]);
  assert.equal(hasil.ok, true);
});

test("pesan galat: RLS/FK/unik/kolom hilang spesifik + kode diteruskan", () => {
  assert.match(pesanGalatLayanan("42501", 403, "Data kos di server"), /RLS.*42501/);
  assert.match(pesanGalatLayanan("23503", 409, "Data kos di server"), /foreign key.*23503/);
  assert.match(pesanGalatLayanan("23505", 409, "Katalog kos"), /konflik unik.*23505/);
  assert.match(pesanGalatLayanan("42703", 400, "Data kos di server"), /kolom.*42703/);
  assert.match(pesanGalatLayanan("42P01", 404, "Data kos di server"), /tabel.*42P01/);
  assert.match(pesanGalatLayanan(null, 401, "Data kos di server"), /sesi.*401/);
  assert.match(pesanGalatLayanan(null, 503, "Data kos di server"), /bermasalah di server.*503/);
});
