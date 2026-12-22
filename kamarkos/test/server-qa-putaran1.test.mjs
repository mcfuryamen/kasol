// QA putaran 1 sisi server: QA-19 (penjaga tidak bisa memalsukan
// uang), QA-15 (refund deposit), QA-13 (nominal negatif), QA-20
// (allowlist proxy), QA-25 (validator kode), QA-31 (pesan manusia).
// Sesi asli disimulasikan lewat server Akun Kasol palsu lokal yang
// menjawab verifikasi token + peran; data di folder sementara.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalisasiWa, prorataSewa } from "../server/p1.mjs";

const PORT = 18093;
const PORT_TANPA_ENV = 18095;
const PORT_PALSU = 18094;
let proc;
let procTanpaEnv;
let palsu;
let dataDir;
let bodyValidatorTerakhir = null;
const jalurPalsuDihubungi = [];

const PERAN = {
  "token-pemilik": { userId: "user-pemilik", gid: "gid-kos-uji", role: "owner", nama: "Pemilik Uji", wa: "6281200000099" },
  "token-penjaga": { userId: "user-penjaga", gid: "gid-kos-uji", role: "manajer", nama: "Penjaga Uji", wa: "6281200000098" },
  "token-penjaga-baru": { userId: "user-penjaga-baru", gid: "gid-kos-kosong", role: "manajer", nama: "Penjaga Baru", wa: "6281200000097" },
  // Penghuni: gid-nya SENDIRI (bukan gid workspace pemilik), WA sesi
  // hanya terbaca dari account_my_profile (app_my_access tanpa wa),
  // format 08... harus ternormalisasi cocok tenant.wa 62812...001.
  "token-penghuni": { userId: "user-penghuni", gid: "gid-penghuni-sari", role: "penghuni", nama: "Sari", wa: "081200000001" },
  "token-penghuni-asing": { userId: "user-asing", gid: "gid-penghuni-asing", role: "tenant", nama: "Asing", wa: "6281999999999" },
};

function stateAwal() {
  return {
    version: 1, today: "2026-12-11", period: "2026-12", contoh: false,
    kos: { nama: "Kos Uji", alamat: "", provinsi: "", kabkota: "", kecamatan: "", desa: "",
      provinsiId: "", kabkotaId: "", kecamatanId: "", desaId: "", pemilik: "Pemilik Uji",
      penjaga: "Penjaga Uji", waPemilik: "", waPenjaga: "", bank: "BCA", rekening: "123",
      atasNama: "Pemilik Uji", qrisNote: "", qrisImageKey: null, tarifListrik: 1500,
      tarifAir: 5000, waMode: "semi", unitId: "KKS-UJI-1" },
    rooms: [
      { id: "r1", nama: "A1", harga: 750000, tarifTambahan: 100000, fasilitas: "" },
      { id: "r2", nama: "A2", harga: 750000, tarifTambahan: 100000, fasilitas: "" },
    ],
    tenants: [
      { id: "t1", roomId: "r1", nama: "Sari", wa: "6281200000001", masuk: "2026-11-01",
        jatuhTempoHari: 5, deposit: 500000, orang: 1, aktif: true, keluarPada: null,
        ktp: "3200000000000001", kredit: 50000, catatanKeluar: "" },
      { id: "t2", roomId: "r2", nama: "Dedi", wa: "6281200000002", masuk: "2026-11-01",
        jatuhTempoHari: 5, deposit: 500000, orang: 1, aktif: true, keluarPada: null,
        ktp: "", kredit: 25000, catatanKeluar: "" },
    ],
    bills: [
      { id: "b1", roomId: "r1", tenantId: "t1", period: "2026-11",
        komponen: { sewa: 300000, listrik: 0, air: 0, lain: 0, kredit: 0 },
        lainLabel: "", kodeUnik: 0, total: 300000, status: "sebagian",
        jatuhTempo: "2026-11-05", waSentAt: null },
      { id: "b2", roomId: "r1", tenantId: "t1", period: "2026-12",
        komponen: { sewa: 200000, listrik: 0, air: 0, lain: 0, kredit: 0 },
        lainLabel: "", kodeUnik: 0, total: 200000, status: "belum",
        jatuhTempo: "2026-12-05", waSentAt: null },
      { id: "b3", roomId: "r2", tenantId: "t2", period: "2026-12",
        komponen: { sewa: 100000, listrik: 0, air: 0, lain: 0, kredit: 0 },
        lainLabel: "", kodeUnik: 0, total: 100000, status: "belum",
        jatuhTempo: "2026-12-05", waSentAt: null },
    ],
    payments: [
      { id: "p1", billId: "b1", roomId: "r1", tenantId: "t1", jumlah: 100000,
        metode: "tunai", status: "diterima", cocok: false, buktiKey: null,
        dicatatOleh: "Pemilik Uji (pemilik)", tanggal: "2026-11-06", catatan: "" },
    ],
    tickets: [
      { id: "tk1", roomId: "r1", tenantId: "t1", kategori: "Air", judul: "Keran bocor",
        keterangan: "", status: "baru", penanggungJawab: "Belum ditentukan",
        dibuat: "2026-12-10", selesaiPada: null, biaya: 0, fotoKey: null },
    ],
    meters: [],
    expenses: [
      { id: "e1", tanggal: "2026-12-02", kategori: "Perbaikan",
        keterangan: "Ganti keran", jumlah: 50000, ticketId: null },
    ],
    history: [{ period: "2026-10", label: "Okt", pemasukan: 1000000, pengeluaran: 50000, okupansi: 2 }],
    activity: [{ id: "akt-1", tanggal: "2026-12-01", teks: "Data uji dibuat.", oleh: "Pemilik Uji (pemilik)" }],
  };
}

const panggil = async (action, args = {}, token = null, port = PORT) => {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(`http://127.0.0.1:${port}/api/actions`, {
    method: "POST", headers, body: JSON.stringify({ action, args }),
  });
  return { status: res.status, body: await res.json() };
};
const stateDari = (r) => JSON.parse(r.body.result.stateJson);
const tungguServer = async (port) => {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`server ${port} tidak naik`);
};

before(async () => {
  palsu = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks).toString("utf8");
    jalurPalsuDihubungi.push(`${req.method} ${req.url}`);
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    const peran = PERAN[token];
    const kirim = (status, obj) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(obj));
    };
    if (req.url === "/auth/v1/user") {
      if (!peran) return kirim(401, { message: "token tidak sah" });
      return kirim(200, { id: peran.userId });
    }
    if (req.url === "/rest/v1/rpc/app_my_access") {
      if (!peran) return kirim(401, { message: "token tidak sah" });
      return kirim(200, [{ gid: peran.gid, role: peran.role, nama: peran.nama, status: "active" }]);
    }
    if (req.url === "/rest/v1/rpc/account_my_profile") {
      if (!peran) return kirim(401, { message: "token tidak sah" });
      return kirim(200, { ok: true, gid: peran.gid, nama: peran.nama, wa: peran.wa, status: "active" });
    }
    if (req.url === "/rest/v1/rpc/referral_validate_code") {
      bodyValidatorTerakhir = JSON.parse(body || "{}");
      return kirim(200, {
        ok: true, valid: true, kind: "referral", reason: null,
        referral_code: "MKS-UJI123", promo_code: null, is_first_purchase: true,
        amount: bodyValidatorTerakhir.p_amount, discount_amount: 25000,
        discount_source: "referral", final_amount: bodyValidatorTerakhir.p_amount - 25000,
        fee_eligible: true,
      });
    }
    return kirim(200, {});
  });
  await new Promise((r) => palsu.listen(PORT_PALSU, "127.0.0.1", r));

  dataDir = mkdtempSync(join(tmpdir(), "kamarkos-qa-"));
  proc = spawn("node", ["server.mjs"], {
    env: { ...process.env, PORT: String(PORT), KAMARKOS_DATA_DIR: dataDir,
      SUPABASE_URL: `http://127.0.0.1:${PORT_PALSU}`, SUPABASE_ANON_KEY: "anon-uji" },
    stdio: "ignore",
  });
  procTanpaEnv = spawn("node", ["server.mjs"], {
    env: { ...process.env, PORT: String(PORT_TANPA_ENV),
      KAMARKOS_DATA_DIR: join(dataDir, "tanpa-env"), SUPABASE_URL: "", SUPABASE_ANON_KEY: "" },
    stdio: "ignore",
  });
  await tungguServer(PORT);
  await tungguServer(PORT_TANPA_ENV);
  const buat = await panggil("createWorkspace",
    { stateJson: JSON.stringify(stateAwal()) }, "token-pemilik");
  assert.equal(buat.status, 200, JSON.stringify(buat.body));
});
after(() => {
  proc.kill(); procTanpaEnv.kill(); palsu.close();
  rmSync(dataDir, { recursive: true, force: true });
});

test("prorata server sama persis klien: masuk/keluar 11 Des sewa 600rb", () => {
  // Masuk 11 Des: tinggal 21/31 hari -> Rp406.452.
  assert.deepEqual(prorataSewa(600000, "2026-12-11", "2026-12", "masuk"),
    { jumlah: 406452, hariTinggal: 21, hariBulan: 31, belumTerpakai: 193548 });
  // Keluar 11 Des: tinggal 11/31, belum terpakai 20/31 -> Rp387.097.
  assert.deepEqual(prorataSewa(600000, "2026-12-11", "2026-12", "keluar"),
    { jumlah: 212903, hariTinggal: 11, hariBulan: 31, belumTerpakai: 387097 });
  // Masuk tgl 1 = sebulan penuh; Februari kabisat 29 hari.
  assert.equal(prorataSewa(600000, "2026-12-01", "2026-12", "masuk").jumlah, 600000);
  assert.equal(prorataSewa(290000, "2028-02-29", "2028-02", "keluar").hariBulan, 29);
  assert.equal(normalisasiWa("0812-0000-0001"), "6281200000001");
  assert.equal(normalisasiWa("+62 812 0000 0001"), "6281200000001");
});

test("QA-19 penjaga saveState memalsukan pembayaran diterima ditolak", async () => {
  const s = stateDari(await panggil("getState", {}, "token-penjaga"));
  assert.deepEqual(s.expenses, []); // pengeluaran memang disembunyikan
  assert.equal(s.tenants[0].ktp, ""); // KTP disembunyikan
  s.payments.push({ id: "p-palsu", billId: "b2", roomId: "r1", tenantId: "t1",
    jumlah: 200000, metode: "tunai", status: "diterima", cocok: true, buktiKey: null,
    dicatatOleh: "Penjaga Uji (penjaga)", tanggal: s.today, catatan: "" });
  const r = await panggil("saveState", { stateJson: JSON.stringify(s) }, "token-penjaga");
  assert.equal(r.status, 403, JSON.stringify(r.body));
  assert.match(r.body.error, /menambah pembayaran/);
});

test("QA-19 penjaga mengubah total tagihan / menghapus pembayaran / kredit ditolak", async () => {
  const dasar = stateDari(await panggil("getState", {}, "token-penjaga"));

  const ubahTotal = structuredClone(dasar);
  ubahTotal.bills.find((b) => b.id === "b2").total = 1;
  let r = await panggil("saveState", { stateJson: JSON.stringify(ubahTotal) }, "token-penjaga");
  assert.equal(r.status, 403); assert.match(r.body.error, /mengubah tagihan/);

  const hapusBayar = structuredClone(dasar);
  hapusBayar.payments = [];
  r = await panggil("saveState", { stateJson: JSON.stringify(hapusBayar) }, "token-penjaga");
  assert.equal(r.status, 403); assert.match(r.body.error, /menghapus pembayaran/);

  const ubahKredit = structuredClone(dasar);
  ubahKredit.tenants.find((t) => t.id === "t1").kredit = 999999;
  r = await panggil("saveState", { stateJson: JSON.stringify(ubahKredit) }, "token-penjaga");
  assert.equal(r.status, 403); assert.match(r.body.error, /kredit, deposit, dan KTP/);

  const sisipPengeluaran = structuredClone(dasar);
  sisipPengeluaran.expenses = [{ id: "e-palsu", tanggal: dasar.today, kategori: "Lainnya",
    keterangan: "karangan", jumlah: 1000, ticketId: null }];
  r = await panggil("saveState", { stateJson: JSON.stringify(sisipPengeluaran) }, "token-penjaga");
  assert.equal(r.status, 403); assert.match(r.body.error, /pengeluaran/);
});

test("QA-19 penjaga boleh kamar baru + tiket baru, tanpa uang karangan", async () => {
  const s = stateDari(await panggil("getState", {}, "token-penjaga"));
  s.rooms.push({ id: "r3", nama: "A3", harga: 800000, tarifTambahan: 100000, fasilitas: "" });
  s.tickets.unshift({ id: "tk2", roomId: "r3", tenantId: null, kategori: "Lainnya",
    judul: "Lampu mati", keterangan: "", status: "baru",
    penanggungJawab: "Belum ditentukan", dibuat: s.today, selesaiPada: null,
    biaya: 0, fotoKey: null });
  s.activity.unshift({ id: "akt-2", tanggal: s.today, teks: "Penjaga menambah kamar A3.", oleh: "Penjaga Uji (penjaga)" });
  const r = await panggil("saveState", { stateJson: JSON.stringify(s) }, "token-penjaga");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  // Pengeluaran + KTP pemilik tetap utuh sesudah simpan penjaga.
  const pemilik = stateDari(await panggil("getState", {}, "token-pemilik"));
  assert.equal(pemilik.expenses.length, 1);
  assert.equal(pemilik.tenants.find((t) => t.id === "t1").ktp, "3200000000000001");
});

test("QA-19 penjaga workspace kosong tidak bisa membuat kos / memuat contoh", async () => {
  let r = await panggil("saveState",
    { stateJson: JSON.stringify(stateAwal()) }, "token-penjaga-baru");
  assert.equal(r.status, 403); assert.match(r.body.error, /tidak bisa membuat data kos baru/);

  r = await panggil("loadExample", {}, "token-penjaga-baru");
  assert.equal(r.status, 403); assert.match(r.body.error, /hanya bisa dimuat di mode contoh/);

  r = await panggil("loadExample", {}, "token-pemilik");
  assert.equal(r.status, 403); assert.match(r.body.error, /hanya bisa dimuat di mode contoh/);
});

test("QA-19/13 recordPayment: penjaga hanya tunai, nominal negatif ditolak", async () => {
  let r = await panggil("recordPayment",
    { billId: "b2", jumlah: 50000, metode: "transfer" }, "token-penjaga");
  assert.equal(r.status, 403); assert.match(r.body.error, /hanya bisa mencatat pembayaran tunai/);

  r = await panggil("recordPayment",
    { billId: "b2", jumlah: -5000, metode: "tunai" }, "token-penjaga");
  assert.equal(r.status, 400); assert.match(r.body.error, /negatif atau nol tidak dicatat/);

  r = await panggil("recordPayment",
    { billId: "b2", jumlah: 0, metode: "tunai" }, "token-pemilik");
  assert.equal(r.status, 400); assert.match(r.body.error, /lebih dari Rp0/);

  r = await panggil("recordPayment",
    { billId: "b2", jumlah: 50000.5, metode: "tunai" }, "token-pemilik");
  assert.equal(r.status, 400); assert.match(r.body.error, /bilangan bulat/);
});

test("QA-19 checkout penjaga ditolak; penghuni belum terikat ditolak spesifik", async () => {
  let r = await panggil("checkoutTenant",
    { tenantId: "t1", tanggal: "2026-12-31", potongan: 0, alasan: "" }, "token-penjaga");
  assert.equal(r.status, 403); assert.match(r.body.error, /hanya bisa dilakukan pemilik/);

  // WA sesi tidak cocok penghuni aktif mana pun -> belum terikat.
  r = await panggil("uploadPhoto",
    { contentType: "image/png", dataBase64: "iVBORw0KGgo=" }, "token-penghuni-asing");
  assert.equal(r.status, 403); assert.match(r.body.error, /belum terikat kamar, hubungi pemilik/);
  r = await panggil("getState", {}, "token-penghuni-asing");
  assert.equal(r.status, 403); assert.match(r.body.error, /belum terikat kamar, hubungi pemilik/);
});

test("QA-18 penghuni terikat WA lintas scope: state terfilter hanya dirinya", async () => {
  // gid penghuni != gid workspace pemilik; ikatan ditemukan lintas
  // scope lewat WA profil (08...) = tenant.wa (62812...001).
  const r = await panggil("getState", {}, "token-penghuni");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const s = stateDari(r);
  assert.deepEqual(s.rooms.map((x) => x.id), ["r1"]);
  assert.deepEqual(s.tenants.map((x) => x.id), ["t1"]);
  assert.equal(s.tenants[0].ktp, "");
  assert.equal(s.tenants[0].deposit, 500000);
  assert.deepEqual(s.bills.map((x) => x.id), ["b1", "b2"]);
  assert.deepEqual(s.payments.map((x) => x.id), ["p1"]);
  assert.deepEqual(s.tickets.map((x) => x.id), ["tk1"]);
  assert.deepEqual(s.expenses, []);
  assert.deepEqual(s.history, []);
  assert.deepEqual(s.activity, []);
  assert.equal(s.kos.nama, "Kos Uji");
  assert.equal(s.kos.bank, "BCA");
  assert.equal(s.kos.rekening, "123");
  assert.equal(s.kos.atasNama, "Pemilik Uji");
  assert.equal(s.kos.waPemilik, "");
  assert.equal(s.kos.tarifListrik, 0);
  assert.equal(s.kos.unitId, "");
  assert.equal(r.body.result.apiKeyMasked, null);
  assert.deepEqual(r.body.result.counts,
    { kamar: 1, penghuniAktif: 1, tagihan: 2, pembayaran: 1, tiketTerbuka: 1 });
  assert.deepEqual(r.body.result.fotoUrls, {});
  // Ikatan tersimpan di workspace pemilik + tercatat aktivitas.
  const pemilik = stateDari(await panggil("getState", {}, "token-pemilik"));
  assert.equal(pemilik.tenants.find((x) => x.id === "t1").akunGid, "gid-penghuni-sari");
  assert.match(pemilik.activity[0].teks, /terikat ke kamar A1 lewat nomor WhatsApp/);
});

test("QA-18 aksi terlarang penghuni ditolak; bukti hanya tagihan sendiri", async () => {
  for (const [action, args] of [
    ["recordPayment", { billId: "b2", jumlah: 1000, metode: "tunai" }],
    ["confirmPayment", { paymentId: "p1" }],
    ["listBills", {}],
    ["listTenants", {}],
    ["exportData", {}],
    ["deleteAllData", {}],
    ["recordMeter", { roomId: "r1", jenis: "listrik", awal: 0, akhir: 1 }],
    ["updateTicket", { ticketId: "tk1", status: "selesai", biaya: 0 }],
  ]) {
    const r = await panggil(action, args, "token-penghuni");
    assert.equal(r.status, 403, `${action}: ${JSON.stringify(r.body)}`);
  }
  // Bukti untuk tagihan penghuni lain ditolak.
  let r = await panggil("submitPaymentProof",
    { billId: "b3", tenantId: "t2", jumlah: 100000, metode: "transfer", buktiKey: "foto/x" },
    "token-penghuni");
  assert.equal(r.status, 403); assert.match(r.body.error, /tagihannya sendiri/);
  // Bukti tagihan sendiri tanpa foto terunggah ditolak.
  r = await panggil("submitPaymentProof",
    { billId: "b2", tenantId: "t1", jumlah: 50000, metode: "transfer", buktiKey: null },
    "token-penghuni");
  assert.equal(r.status, 400); assert.match(r.body.error, /Foto bukti pembayaran wajib/);
  // Unggah foto bukti lalu kirim: masuk antrean pemilik.
  const up = await panggil("uploadPhoto",
    { contentType: "image/png", dataBase64: "iVBORw0KGgo=" }, "token-penghuni");
  assert.equal(up.status, 200, JSON.stringify(up.body));
  r = await panggil("submitPaymentProof",
    { billId: "b2", tenantId: "t1", jumlah: 50000, metode: "transfer", buktiKey: up.body.result.key },
    "token-penghuni");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const s = stateDari(r);
  const bukti = s.payments.find((x) => x.buktiKey === up.body.result.key);
  assert.equal(bukti.tenantId, "t1");
  assert.equal(bukti.status, "perluDicek"); // sisa 200rb, nominal 50rb
  assert.ok(r.body.result.fotoUrls[up.body.result.key]);
  const pemilik = stateDari(await panggil("getState", {}, "token-pemilik"));
  assert.ok(pemilik.payments.some((x) => x.id === bukti.id));
});

test("QA-18 tiket penghuni: saveState ketat + createTicket khusus", async () => {
  // Menyisipkan tiket sambil mengubah tagihan ditolak.
  const curang = stateDari(await panggil("getState", {}, "token-penghuni"));
  curang.bills[0].total = 1;
  curang.tickets.unshift({ id: "tk-curang", roomId: "r1", tenantId: "t1",
    kategori: "Air", judul: "Keran bocor lagi", keterangan: "", status: "baru",
    penanggungJawab: "Belum ditentukan", dibuat: curang.today,
    selesaiPada: null, biaya: 0, fotoKey: null });
  let r = await panggil("saveState", { stateJson: JSON.stringify(curang) }, "token-penghuni");
  assert.equal(r.status, 403); assert.match(r.body.error, /tidak bisa mengubah tagihan/);

  // Jalur TicketForm klien: state terfilter + satu tiket + aktivitas.
  const s = stateDari(await panggil("getState", {}, "token-penghuni"));
  s.tickets.unshift({ id: "tk-sari", roomId: "r1", tenantId: "t1",
    kategori: "Air", judul: "Air mati", keterangan: "Sejak pagi", status: "baru",
    penanggungJawab: "Belum ditentukan", dibuat: s.today,
    selesaiPada: null, biaya: 0, fotoKey: null });
  s.activity.unshift({ id: "akt-sari", tanggal: s.today,
    teks: "Komplain baru kamar A1: Air mati.", oleh: "Sari (penghuni)" });
  r = await panggil("saveState", { stateJson: JSON.stringify(s) }, "token-penghuni");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(stateDari(r).tickets.some((x) => x.id === "tk-sari"));
  // State penuh pemilik utuh: penghuni/tagihan lain tidak hilang.
  const pemilik = stateDari(await panggil("getState", {}, "token-pemilik"));
  assert.equal(pemilik.tenants.length, 2);
  assert.equal(pemilik.bills.length, 3);
  assert.ok(pemilik.tickets.some((x) => x.id === "tk-sari"));
  assert.ok(pemilik.tickets.some((x) => x.id === "tk2"));

  // saveState tanpa tiket baru ditolak.
  const polos = stateDari(await panggil("getState", {}, "token-penghuni"));
  r = await panggil("saveState", { stateJson: JSON.stringify(polos) }, "token-penghuni");
  assert.equal(r.status, 403); assert.match(r.body.error, /Tidak ada laporan komplain baru/);

  // createTicket khusus: kamar sendiri saja, anti-dobel.
  r = await panggil("createTicket",
    { kategori: "Listrik", judul: "Lampu kamar mati", keterangan: "" }, "token-penghuni");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(stateDari(r).tickets.some((x) => x.judul === "Lampu kamar mati" && x.roomId === "r1"));
  r = await panggil("createTicket",
    { roomId: "r2", judul: "Komplain kamar orang" }, "token-penghuni");
  assert.equal(r.status, 403); assert.match(r.body.error, /kamarnya sendiri/);
  r = await panggil("createTicket",
    { kategori: "Listrik", judul: "Lampu kamar mati" }, "token-penghuni");
  assert.equal(r.status, 400); assert.match(r.body.error, /tidak dibuat dobel/);
});

test("QA-15 refund: deposit - potongan - tunggakan semua periode + kredit, kelebihan tercatat", async () => {
  // Deposit transparan: potongan >0 tanpa alasan / tanpa foto /
  // foto karangan ditolak spesifik, refund belum dicatat.
  let tolak = await panggil("checkoutTenant",
    { tenantId: "t1", tanggal: "2026-12-31", potongan: 200000, alasan: "", fotoKey: null },
    "token-pemilik");
  assert.equal(tolak.status, 400); assert.match(tolak.body.error, /wajib disertai alasan tertulis/);
  tolak = await panggil("checkoutTenant",
    { tenantId: "t1", tanggal: "2026-12-31", potongan: 200000, alasan: "kunci hilang", fotoKey: null },
    "token-pemilik");
  assert.equal(tolak.status, 400); assert.match(tolak.body.error, /wajib disertai foto bukti/);
  tolak = await panggil("checkoutTenant",
    { tenantId: "t1", tanggal: "2026-12-31", potongan: 200000, alasan: "kunci hilang", fotoKey: "foto/karangan" },
    "token-pemilik");
  assert.equal(tolak.status, 400); assert.match(tolak.body.error, /belum terunggah/);
  const upFoto = await panggil("uploadPhoto",
    { contentType: "image/png", dataBase64: "iVBORw0KGgo=" }, "token-pemilik");
  assert.equal(upFoto.status, 200, JSON.stringify(upFoto.body));
  const fotoDeposit = upFoto.body.result.key;
  // t1: 500.000 - 200.000 - (200.000 Nov + 200.000 Des) + 50.000
  //     + prorata keluar 31 Des (tinggal 31/31, belum terpakai 0) = -50.000
  const r = await panggil("checkoutTenant",
    { tenantId: "t1", tanggal: "2026-12-31", potongan: 200000, alasan: "kunci hilang", fotoKey: fotoDeposit },
    "token-pemilik");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const s = stateDari(r);
  const t1 = s.tenants.find((t) => t.id === "t1");
  assert.equal(t1.aktif, false);
  assert.equal(t1.kredit, 0);
  assert.match(t1.catatanKeluar, /tunggakan semua periode Rp400\.000/);
  assert.match(t1.catatanKeluar, /refund Rp0/);
  assert.match(t1.catatanKeluar, /Kelebihan potongan\/tunggakan Rp50\.000/);
  assert.ok(!s.expenses.some((e) => e.kategori === "Refund deposit" && e.keterangan.includes("Sari")));
  assert.match(s.activity[0].teks, /Kelebihan potongan\/tunggakan Rp50\.000/);
  // Rincian refund tersimpan di tenant + jejak audit lengkap.
  assert.deepEqual(
    { ...t1.refundDeposit, oleh: undefined },
    { deposit: 500000, potongan: 200000, alasan: "kunci hilang", fotoKey: fotoDeposit,
      tunggakan: 400000, kredit: 50000, sewaBelumTerpakai: 0, refund: 0,
      kelebihan: 50000, tanggal: "2026-12-31", oleh: undefined });
  assert.match(t1.refundDeposit.oleh, /Pemilik Uji \(pemilik\)/);
  assert.match(t1.catatanKeluar, /foto bukti foto\//);
  assert.match(t1.catatanKeluar, /sewa belum terpakai prorata Rp0 \(keluar tgl 31, tinggal 31\/31 hari/);
  assert.match(s.activity[0].teks, /deposit Rp500\.000, potongan Rp200\.000 \(kunci hilang\), foto bukti/);
  assert.equal(s.activity[0].oleh, t1.refundDeposit.oleh);

  // Checkout dua kali tidak menggandakan refund.
  const lagi = await panggil("checkoutTenant",
    { tenantId: "t1", tanggal: "2026-12-31", potongan: 0, alasan: "" }, "token-pemilik");
  assert.equal(lagi.status, 400); assert.match(lagi.body.error, /sudah tercatat keluar/);

  // t2: 500.000 - 0 - 100.000 + 25.000 = 425.000 tercatat pengeluaran.
  const r2 = await panggil("checkoutTenant",
    { tenantId: "t2", tanggal: "2026-12-31", potongan: 0, alasan: "" }, "token-pemilik");
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  const s2 = stateDari(r2);
  const refund = s2.expenses.find((e) => e.kategori === "Refund deposit");
  assert.equal(refund.jumlah, 425000);
  assert.match(s2.tenants.find((t) => t.id === "t2").catatanKeluar, /refund Rp425\.000/);
  assert.equal(s2.tenants.find((t) => t.id === "t2").refundDeposit.refund, 425000);
  assert.equal(s2.tenants.find((t) => t.id === "t2").refundDeposit.sewaBelumTerpakai, 0);

  // Penghuni yang sudah terikat akunnya tetap bisa melihat rincian
  // refund depositnya sesudah keluar (hanya dirinya), tapi tidak
  // bisa membuat laporan komplain baru.
  const lihat = await panggil("getState", {}, "token-penghuni");
  assert.equal(lihat.status, 200, JSON.stringify(lihat.body));
  const sLihat = stateDari(lihat);
  assert.deepEqual(sLihat.tenants.map((x) => x.id), ["t1"]);
  assert.equal(sLihat.tenants[0].refundDeposit.potongan, 200000);
  assert.equal(sLihat.tenants[0].refundDeposit.alasan, "kunci hilang");
  assert.ok(lihat.body.result.fotoUrls[fotoDeposit]);
  assert.equal(lihat.body.result.counts.penghuniAktif, 0);
  const tiketKeluar = await panggil("createTicket",
    { judul: "Komplain sesudah keluar" }, "token-penghuni");
  assert.equal(tiketKeluar.status, 403);
  assert.match(tiketKeluar.body.error, /sudah tercatat keluar/);
});

test("prorata checkout + audit deposit saveState pemilik", async () => {
  // Penghuni baru berdeposit lewat saveState pemilik tercatat audit.
  const s = stateDari(await panggil("getState", {}, "token-pemilik"));
  s.tenants.push({ id: "t3", roomId: "r3", nama: "Rina", wa: "6281200000003",
    masuk: "2026-12-01", jatuhTempoHari: 5, deposit: 500000, orang: 1,
    aktif: true, keluarPada: null, ktp: "", kredit: 0, catatanKeluar: "" });
  s.bills.push({ id: "b4", roomId: "r3", tenantId: "t3", period: "2026-12",
    komponen: { sewa: 600000, listrik: 0, air: 0, lain: 0, kredit: 0 },
    lainLabel: "", kodeUnik: 0, total: 600000, status: "belum",
    jatuhTempo: "2026-12-05", waSentAt: null });
  let r = await panggil("saveState", { stateJson: JSON.stringify(s) }, "token-pemilik");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.match(stateDari(r).activity[0].teks, /Deposit Rina tercatat Rp500\.000 saat masuk/);

  // Perubahan deposit tercatat lama -> baru.
  const s2 = stateDari(r);
  s2.tenants.find((x) => x.id === "t3").deposit = 550000;
  r = await panggil("saveState", { stateJson: JSON.stringify(s2) }, "token-pemilik");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.match(stateDari(r).activity[0].teks,
    /Deposit Rina berubah dari Rp500\.000 menjadi Rp550\.000/);

  // Keluar 11 Des, tagihan Des sewa 600rb belum dibayar:
  // refund = 550.000 - 0 - 600.000 + 0 + belum terpakai 387.097
  //        = 337.097 (tinggal 11/31, sisa 20 hari).
  r = await panggil("checkoutTenant",
    { tenantId: "t3", tanggal: "2026-12-11", potongan: 0, alasan: "", fotoKey: null },
    "token-pemilik");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const s3 = stateDari(r);
  const t3 = s3.tenants.find((x) => x.id === "t3");
  assert.equal(t3.refundDeposit.sewaBelumTerpakai, 387097);
  assert.equal(t3.refundDeposit.tunggakan, 600000);
  assert.equal(t3.refundDeposit.refund, 337097);
  assert.match(t3.catatanKeluar, /tinggal 11\/31 hari, sisa 20 hari dari sewa Rp600\.000/);
  const refund = s3.expenses.find((e) => e.kategori === "Refund deposit" && e.keterangan.includes("Rina"));
  assert.equal(refund.jumlah, 337097);
  assert.match(s3.activity[0].teks, /sewa belum terpakai prorata Rp387\.097/);
});

test("QA-20 proxy: DELETE clients/records, RPC anggota tanpa sesi, PUT user tanpa sesi ditolak", async () => {
  const sebelum = jalurPalsuDihubungi.length;
  const proxy = (method, path, token = null) =>
    panggil("kasolProxy", { method, path, bodyJson: "{}" }, token);

  for (const [method, path, token] of [
    ["DELETE", "/rest/v1/clients?unit_id=eq.x", "token-pemilik"],
    ["DELETE", "/rest/v1/kamarkos_records?owner_gid=eq.x", "token-pemilik"],
    ["PUT", "/rest/v1/clients?unit_id=eq.x", "token-pemilik"],
    ["POST", "/rest/v1/rpc/app_add_member", null],
    ["POST", "/rest/v1/rpc/app_remove_member", null],
    ["GET", "/rest/v1/rpc/app_list_members", "token-pemilik"],
    ["PUT", "/auth/v1/user", null],
    ["GET", "/auth/v1/signup", null],
    ["GET", "/functions/v1/account-register", null],
    ["POST", "/functions/v1/account-google", null],
    ["GET", "/rest/v1/clients?unit_id=eq.x", null],
  ]) {
    const r = await proxy(method, path, token);
    assert.equal(r.body.result.status, 400, `${method} ${path}: ${JSON.stringify(r.body)}`);
    assert.match(r.body.result.bodyJson, /path_not_allowed/);
  }
  // Tidak satu pun diteruskan ke layanan Akun Kasol.
  const diteruskan = jalurPalsuDihubungi.slice(sebelum)
    .filter((j) => !j.includes("app_my_access") && !j.includes("/auth/v1/user") || j.startsWith("DELETE"));
  assert.ok(!diteruskan.some((j) => j.startsWith("DELETE")), diteruskan.join(", "));

  // Proxy penghuni: records/anggota pemilik ditolak, peran sendiri boleh.
  let rp = await proxy("PATCH", "/rest/v1/kamarkos_records?owner_gid=eq.x", "token-penghuni");
  assert.equal(rp.body.result.status, 400);
  assert.match(rp.body.result.bodyJson, /path_not_allowed/);
  rp = await proxy("POST", "/rest/v1/rpc/app_list_members", "token-penghuni");
  assert.equal(rp.body.result.status, 400);
  rp = await panggil("kasolProxy",
    { method: "POST", path: "/rest/v1/rpc/app_my_access", bodyJson: "{}",
      accessToken: "token-penghuni" }, "token-penghuni");
  assert.equal(rp.body.result.status, 200);

  // Jalur sah tetap jalan: login tanpa sesi + RPC anggota dengan sesi.
  let r = await proxy("POST", "/auth/v1/token?grant_type=password");
  assert.notEqual(r.body.result.status, 400);
  r = await proxy("POST", "/rest/v1/rpc/app_list_members", "token-pemilik");
  assert.equal(r.body.result.status, 200);
  r = await proxy("PATCH", "/rest/v1/clients?unit_id=eq.x", "token-pemilik");
  assert.equal(r.body.result.status, 200);
});

test("QA-25 validator kode memanggil RPC asli dan memetakan hasil", async () => {
  const r = await panggil("kasolValidateKode",
    { code: "MKS-UJI123", amount: 500000 }, "token-pemilik");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.result.valid, true);
  assert.equal(r.body.result.referralCode, "MKS-UJI123");
  assert.equal(r.body.result.discountAmount, 25000);
  assert.equal(r.body.result.finalAmount, 475000);
  assert.equal(r.body.result.isFirstPurchase, true);
  assert.equal(bodyValidatorTerakhir.p_app_type, "kamarkos");
  assert.equal(bodyValidatorTerakhir.p_item_key, "topup-saldo");
  assert.equal(bodyValidatorTerakhir.p_buyer_gid, null);
});

test("QA-25/31 validator tanpa layanan terhubung: pesan jujur tanpa jargon", async () => {
  const r = await panggil("kasolValidateKode",
    { code: "MKS-UJI123", amount: 500000 }, "token-pemilik", PORT_TANPA_ENV);
  assert.equal(r.status, 503, JSON.stringify(r.body));
  assert.match(r.body.error, /belum terhubung|belum bisa/);
  assert.doesNotMatch(r.body.error, /SUPABASE_|env|\.env/);
});

test("QA-13 pemilik saveState nominal pembayaran negatif ditolak", async () => {
  const s = stateDari(await panggil("getState", {}, "token-pemilik"));
  s.payments.push({ id: "p-negatif", billId: "b3", roomId: "r2", tenantId: "t2",
    jumlah: -5000, metode: "tunai", status: "diterima", cocok: false, buktiKey: null,
    dicatatOleh: "Pemilik Uji (pemilik)", tanggal: s.today, catatan: "" });
  const r = await panggil("saveState", { stateJson: JSON.stringify(s) }, "token-pemilik");
  assert.equal(r.status, 400); assert.match(r.body.error, /negatif atau nol tidak dicatat/);
});
