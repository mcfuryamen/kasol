// QA putaran 2 sisi klien murni: QA-41 sinkron bolak-balik
// akunGid+refundDeposit, QA-42 ROLE_MAP penghuni, QA-43 prorata
// klien sama server. Modul TS asli dibundel esbuild (devDep vite).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "kamarkos-klien-qa2-"));
const bundle = join(dir, "bundle.mjs");
buildSync({
  stdin: {
    contents: `
      export { stateToRecords, recordsToState } from "./src/syncKasol.ts";
      export { ROLE_MAP } from "./src/akunKasol.ts";
      export { prorataSewa, sewaBelumTerpakaiKeluar } from "./src/model.ts";
    `,
    resolveDir: new URL("..", import.meta.url).pathname,
    loader: "ts",
  },
  bundle: true, platform: "browser", format: "esm", outfile: bundle,
  logLevel: "silent",
});
const { stateToRecords, recordsToState, ROLE_MAP, prorataSewa, sewaBelumTerpakaiKeluar } =
  await import(pathToFileURL(bundle).href);

test("QA-42 ROLE_MAP penghuni/tenant sampai UI", () => {
  assert.equal(ROLE_MAP.penghuni, "penghuni");
  assert.equal(ROLE_MAP.tenant, "penghuni");
  assert.equal(ROLE_MAP.owner, "pemilik");
  assert.equal(ROLE_MAP.manajer, "penjaga");
});

test("QA-43 prorata klien: bulan lampau penuh, masuk+keluar sama tidak ganda", () => {
  assert.equal(prorataSewa(600000, "2026-11-11", "2026-12", "masuk").jumlah, 600000);
  assert.equal(prorataSewa(600000, "2026-12-11", "2026-12", "masuk").jumlah, 406452);
  const r = sewaBelumTerpakaiKeluar(406452, 600000, "2026-12-11", "2026-12-20", "2026-12");
  assert.equal(r.belumTerpakai, 212904);
});

test("QA-41 sinkron bolak-balik akunGid + refundDeposit + foto refund utuh", () => {
  const refund = { deposit: 500000, potongan: 50000, alasan: "Cat dinding",
    fotoKey: "foto/refund-1", tunggakan: 0, kredit: 0, sewaBelumTerpakai: 212904,
    refund: 662904, kelebihan: 0, tanggal: "2026-12-20", oleh: "Pemilik Uji (pemilik)" };
  const state = {
    version: 2, today: "2026-12-20", period: "2026-12", contoh: false,
    kos: { unitId: "KKS-1", nama: "Kos Uji", alamat: "", provinsi: "", kabkota: "",
      kecamatan: "", desa: "", provinsiId: "", kabkotaId: "", kecamatanId: "", desaId: "",
      pemilik: "Pemilik Uji", penjaga: "", waPemilik: "", waPenjaga: "", bank: "",
      rekening: "", atasNama: "", qrisNote: "", qrisImageKey: null,
      tarifListrik: 1500, tarifAir: 5000, waMode: "semi" },
    rooms: [{ id: "r1", nama: "A1", harga: 600000, tarifTambahan: 100000, fasilitas: "" }],
    tenants: [{ id: "t1", roomId: "r1", nama: "Sari", wa: "6281200000001",
      masuk: "2026-12-11", jatuhTempoHari: 5, deposit: 500000, orang: 1,
      aktif: false, keluarPada: "2026-12-20", ktp: "", kredit: 0,
      catatanKeluar: "Keluar.", akunGid: "gid-sari", refundDeposit: refund }],
    bills: [], payments: [], tickets: [], meters: [], expenses: [],
    history: [], activity: [],
  };
  const records = stateToRecords(state);
  const sewa = records.find((r) => r.entity === "sewa");
  assert.equal(sewa.data.akunGid, "gid-sari");
  assert.deepEqual(sewa.data.refundDeposit, refund);
  assert.equal(sewa.data.refundFotoKey, "foto/refund-1");
  const merged = new Map(records.map((r) => [`${r.entity}:${r.id}`,
    { entity: r.entity, id: r.id, data: r.data, deletedAt: null }]));
  const balik = recordsToState(merged, "2026-12-20");
  assert.equal(balik.tenants[0].akunGid, "gid-sari");
  assert.deepEqual(balik.tenants[0].refundDeposit, refund);
});
