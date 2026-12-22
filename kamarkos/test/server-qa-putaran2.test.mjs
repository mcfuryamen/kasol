// QA putaran 2 sisi server: QA-19 sisa P0 (rantai penjaga palsukan
// uang), QA-44 aktivitas palsu, QA-45 proxy penjaga, QA-47 kunci
// refundDeposit, QA-43 prorata ganda, QA-10 meteran desimal koma.
// Sesi disimulasikan server Akun Kasol palsu lokal, data sementara.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sewaBelumTerpakaiKeluar, prorataSewa } from "../server/p1.mjs";

const PORT = 18196;
const PORT_PALSU = 18197;
let proc, palsu, dataDir;
const jalurPalsu = [];
const PERAN = {
  "token-pemilik": { userId: "u-pemilik", gid: "gid-kos", role: "owner", nama: "Pemilik Uji", wa: "6281200000099" },
  "token-penjaga": { userId: "u-penjaga", gid: "gid-kos", role: "manajer", nama: "Penjaga Uji", wa: "6281200000098" },
  "token-penghuni": { userId: "u-sari", gid: "gid-sari", role: "penghuni", nama: "Sari", wa: "081200000001" },
};

function stateAwal() {
  return {
    version: 2, today: "2026-12-20", period: "2026-12", contoh: false,
    kos: { nama: "Kos Uji", alamat: "", provinsi: "", kabkota: "", kecamatan: "", desa: "",
      provinsiId: "", kabkotaId: "", kecamatanId: "", desaId: "", pemilik: "Pemilik Uji",
      penjaga: "Penjaga Uji", waPemilik: "", waPenjaga: "", bank: "BCA", rekening: "123",
      atasNama: "Pemilik Uji", qrisNote: "", qrisImageKey: null, tarifListrik: 1500,
      tarifAir: 5000, waMode: "semi", unitId: "KKS-UJI-2" },
    rooms: [
      { id: "r1", nama: "A1", harga: 600000, tarifTambahan: 100000, fasilitas: "" },
      { id: "r2", nama: "A2", harga: 600000, tarifTambahan: 100000, fasilitas: "" },
    ],
    tenants: [
      { id: "t1", roomId: "r1", nama: "Sari", wa: "6281200000001", masuk: "2026-12-11",
        jatuhTempoHari: 5, deposit: 500000, orang: 1, aktif: true, keluarPada: null,
        ktp: "", kredit: 0, catatanKeluar: "" },
      { id: "t2", roomId: "r2", nama: "Dedi", wa: "6281200000002", masuk: "2026-11-01",
        jatuhTempoHari: 5, deposit: 0, orang: 1, aktif: true, keluarPada: null,
        ktp: "", kredit: 0, catatanKeluar: "" },
    ],
    bills: [
      { id: "b1", roomId: "r1", tenantId: "t1", period: "2026-12",
        komponen: { sewa: 406452, listrik: 0, air: 0, lain: 0, kredit: 0 },
        lainLabel: "Prorata 21/31 hari", kodeUnik: 0, total: 406452, status: "belum",
        jatuhTempo: "2026-12-11", waSentAt: null },
      { id: "b2", roomId: "r2", tenantId: "t2", period: "2026-12",
        komponen: { sewa: 600000, listrik: 0, air: 0, lain: 0, kredit: 0 },
        lainLabel: "", kodeUnik: 0, total: 600000, status: "belum",
        jatuhTempo: "2026-12-05", waSentAt: null },
    ],
    payments: [],
    tickets: [{ id: "tk1", roomId: "r1", tenantId: "t1", kategori: "Air", judul: "Keran bocor",
      keterangan: "", status: "baru", penanggungJawab: "Belum ditentukan",
      dibuat: "2026-12-19", selesaiPada: null, biaya: 0, fotoKey: null }],
    meters: [{ id: "m1", roomId: "r1", period: "2026-12", jenis: "listrik",
      awal: 100, akhir: 110, tarif: 1500, fotoKey: null,
      dicatatOleh: "Pemilik Uji (pemilik)", tanggal: "2026-12-15" }],
    expenses: [], history: [],
    activity: [{ id: "akt-1", tanggal: "2026-12-11", teks: "Data uji dibuat.", oleh: "Pemilik Uji (pemilik)" }],
  };
}
const panggil = async (action, args = {}, token = null) => {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(`http://127.0.0.1:${PORT}/api/actions`, {
    method: "POST", headers, body: JSON.stringify({ action, args }),
  });
  return { status: res.status, body: await res.json() };
};
const stateDari = (r) => JSON.parse(r.body.result.stateJson);
const FOTO = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");

before(async () => {
  palsu = createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    jalurPalsu.push(`${req.method} ${req.url}`);
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    const peran = PERAN[token];
    const kirim = (status, obj) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
    if (req.url === "/auth/v1/user") {
      if (!peran) return kirim(401, { message: "token tidak sah" });
      return kirim(200, { id: peran.userId, email: `${peran.wa}@accounts.kasirsolo.local`, user_metadata: {} });
    }
    if (req.url === "/rest/v1/rpc/app_my_access") {
      if (!peran) return kirim(401, {});
      return kirim(200, [{ gid: peran.gid, role: peran.role, status: "active", nama: peran.nama }]);
    }
    if (req.url === "/rest/v1/rpc/account_my_profile") {
      if (!peran) return kirim(401, {});
      return kirim(200, [{ gid: peran.gid, nama: peran.nama, wa: peran.wa, status: "active" }]);
    }
    return kirim(200, []);
  });
  await new Promise((r) => palsu.listen(PORT_PALSU, "127.0.0.1", r));
  dataDir = mkdtempSync(join(tmpdir(), "kamarkos-qa2-"));
  proc = spawn("node", ["server.mjs"], {
    cwd: new URL("..", import.meta.url).pathname,
    env: { ...process.env, PORT: String(PORT), KAMARKOS_DATA_DIR: dataDir,
      SUPABASE_URL: `http://127.0.0.1:${PORT_PALSU}`, SUPABASE_ANON_KEY: "anon-uji" },
    stdio: "ignore",
  });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  const buat = await panggil("createWorkspace", { stateJson: JSON.stringify(stateAwal()) }, "token-pemilik");
  assert.equal(buat.status, 200, JSON.stringify(buat.body));
});
after(() => { proc?.kill(); palsu?.close(); if (dataDir) rmSync(dataDir, { recursive: true, force: true }); });

test("QA-43 prorata: masuk bulan lampau penuh; masuk+keluar bulan sama tidak ganda", () => {
  assert.equal(prorataSewa(600000, "2026-11-11", "2026-12", "masuk").jumlah, 600000);
  const r = sewaBelumTerpakaiKeluar(406452, 600000, "2026-12-11", "2026-12-20", "2026-12");
  assert.equal(r.hariTinggal, 10);
  assert.equal(r.belumTerpakai, 212904);
});

test("QA-19 rantai penjaga: unggah foto boleh, submit bukti atas nama penghuni 403", async () => {
  const up = await panggil("uploadPhoto", { contentType: "image/jpeg", dataBase64: FOTO }, "token-penjaga");
  assert.equal(up.status, 200);
  const key = up.body.result.key;
  const submit = await panggil("submitPaymentProof",
    { billId: "b1", tenantId: "t1", jumlah: 406452, metode: "transfer", buktiKey: key }, "token-penjaga");
  assert.equal(submit.status, 403);
  assert.match(submit.body.error ?? submit.body.message ?? "", /atas nama penghuni/);
  const st = stateDari(await panggil("getState", {}, "token-pemilik"));
  assert.equal(st.payments.length, 0);
  assert.notEqual(st.bills.find((b) => b.id === "b1").status, "lunas");
});

test("QA-19 confirm/reject bukti hanya pemilik; penghuni submit sendiri jalan", async () => {
  const up = await panggil("uploadPhoto", { contentType: "image/jpeg", dataBase64: FOTO }, "token-penghuni");
  assert.equal(up.status, 200, JSON.stringify(up.body));
  const submit = await panggil("submitPaymentProof",
    { billId: "b1", tenantId: "t1", jumlah: 406452, metode: "transfer", buktiKey: up.body.result.key },
    "token-penghuni");
  assert.equal(submit.status, 200, JSON.stringify(submit.body));
  const st = stateDari(await panggil("getState", {}, "token-pemilik"));
  const pay = st.payments.find((p) => p.billId === "b1");
  assert.ok(pay);
  const confirmPenjaga = await panggil("confirmPayment", { paymentId: pay.id }, "token-penjaga");
  assert.equal(confirmPenjaga.status, 403);
  const rejectPenjaga = await panggil("rejectPayment", { paymentId: pay.id }, "token-penjaga");
  assert.equal(rejectPenjaga.status, 403);
  const confirmPemilik = await panggil("confirmPayment", { paymentId: pay.id }, "token-pemilik");
  assert.equal(confirmPemilik.status, 200, JSON.stringify(confirmPemilik.body));
  assert.equal(stateDari(confirmPemilik).bills.find((b) => b.id === "b1").status, "lunas");
});

test("QA-19 biaya tiket penjaga 403, status tiket boleh; meteran koreksi 403, baru desimal koma jalan", async () => {
  const biaya = await panggil("updateTicket",
    { ticketId: "tk1", status: "selesai", penanggungJawab: "Penjaga Uji", biaya: 250000 }, "token-penjaga");
  assert.equal(biaya.status, 403);
  const status = await panggil("updateTicket",
    { ticketId: "tk1", status: "proses", penanggungJawab: "Penjaga Uji", biaya: 0 }, "token-penjaga");
  assert.equal(status.status, 200, JSON.stringify(status.body));
  assert.equal(stateDari(status).expenses.length, 0);

  const koreksi = await panggil("recordMeter",
    { roomId: "r1", jenis: "listrik", awal: 100, akhir: 210 }, "token-penjaga");
  assert.equal(koreksi.status, 403);
  // Meteran baru kamar lain, desimal koma persis ketikan (QA-10).
  const baru = await panggil("recordMeter",
    { roomId: "r2", jenis: "listrik", awal: "1500", akhir: "1506,5" }, "token-penjaga");
  assert.equal(baru.status, 200, JSON.stringify(baru.body));
  const meter = stateDari(baru).meters.find((m) => m.roomId === "r2");
  assert.equal(meter.akhir, 1506.5);
});

test("QA-44 aktivitas palsu penjaga ditulis ulang server + field ekstra dibuang", async () => {
  const st = stateDari(await panggil("getState", {}, "token-penjaga"));
  st.saldoKarangan = 5000000;
  st.activity = [{ id: "akt-palsu", tanggal: "2026-12-20",
    teks: "Pemilik menyetujui refund Rp5.000.000.", oleh: "Pemilik Uji (pemilik)" },
    ...st.activity];
  const simpan = await panggil("saveState", { stateJson: JSON.stringify(st) }, "token-penjaga");
  assert.equal(simpan.status, 200, JSON.stringify(simpan.body));
  const sesudah = stateDari(await panggil("getState", {}, "token-pemilik"));
  assert.equal("saldoKarangan" in sesudah, false);
  const palsuAkt = sesudah.activity.find((a) => a.id === "akt-palsu");
  assert.match(palsuAkt.oleh, /Penjaga Uji \(penjaga\)/);
});

test("QA-45 proxy penjaga: records/clients tulis + RPC anggota ditolak, tidak diteruskan", async () => {
  const sebelum = jalurPalsu.length;
  for (const [method, path] of [
    ["PATCH", "/rest/v1/kamarkos_records?id=eq.1"],
    ["POST", "/rest/v1/kamarkos_records"],
    ["PATCH", "/rest/v1/clients?id=eq.1"],
    ["POST", "/rest/v1/rpc/app_add_member"],
    ["POST", "/rest/v1/rpc/app_set_member_role"],
    ["POST", "/rest/v1/rpc/app_remove_member"],
    ["GET", "/rest/v1/licenses?app_type=eq.kamarkos"],
  ]) {
    const r = await panggil("kasolProxy",
      { method, path, accessToken: "token-penjaga", bodyJson: "{}" }, "token-penjaga");
    assert.equal(r.body.result.status, 400, `${method} ${path}`);
  }
  const diteruskan = jalurPalsu.slice(sebelum).filter((j) =>
    /kamarkos_records|clients|app_add_member|app_set_member_role|app_remove_member|licenses/.test(j));
  assert.deepEqual(diteruskan, []);
});

test("QA-43+47 checkout prorata persis lalu refundDeposit terkunci saveState", async () => {
  const keluar = await panggil("checkoutTenant",
    { tenantId: "t1", tanggal: "2026-12-20", potongan: 0, alasan: "", fotoKey: null }, "token-pemilik");
  assert.equal(keluar.status, 200, JSON.stringify(keluar.body));
  const st = stateDari(keluar);
  const t1 = st.tenants.find((t) => t.id === "t1");
  // deposit 500rb - tunggakan 0 (lunas) + belum terpakai 212.904
  assert.equal(t1.refundDeposit.sewaBelumTerpakai, 212904);
  assert.equal(t1.refundDeposit.refund, 712904);

  const ubah = structuredClone(st);
  ubah.tenants.find((t) => t.id === "t1").refundDeposit =
    { ...t1.refundDeposit, potongan: 300000, alasan: "diganti", fotoKey: "foto/karangan", refund: 412904 };
  const simpan = await panggil("saveState", { stateJson: JSON.stringify(ubah) }, "token-pemilik");
  assert.equal(simpan.status, 403);
  const sesudah = stateDari(await panggil("getState", {}, "token-pemilik"));
  assert.equal(sesudah.tenants.find((t) => t.id === "t1").refundDeposit.refund, 712904);
});
