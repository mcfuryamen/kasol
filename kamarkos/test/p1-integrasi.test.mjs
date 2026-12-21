// Uji integrasi patch P1 ke host lokal (server.mjs + server/p1.mjs),
// mode contoh eksplisit saja — tidak menyentuh data akun asli.
// Data contoh direset ke seed di awal dan akhir uji.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const PORT = 18091;
let proc;
const H = { "content-type": "application/json", "x-kamarkos-contoh": "1" };
const panggil = async (action, args = {}) => {
  const res = await fetch(`http://127.0.0.1:${PORT}/api/actions`, {
    method: "POST", headers: H, body: JSON.stringify({ action, args }),
  });
  return { status: res.status, body: await res.json() };
};
const stateDari = (r) => JSON.parse(r.body.result.stateJson);
// PNG 1x1 valid (magic bytes lolos pemeriksaan uploadPhoto).
const PNG_1PX =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=";
const unggahFoto = async () => {
  const r = await panggil("uploadPhoto", { contentType: "image/png", dataBase64: PNG_1PX });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body.result.key;
};

before(async () => {
  proc = spawn("node", ["server.mjs"], {
    env: { ...process.env, PORT: String(PORT), SUPABASE_URL: "", SUPABASE_ANON_KEY: "" },
    stdio: "ignore",
  });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  const r = await panggil("loadExample");
  assert.equal(r.status, 200);
});
after(async () => {
  await panggil("loadExample").catch(() => {});
  proc.kill();
});

test("P1-1 submitProof tanpa foto ditolak spesifik", async () => {
  const s = stateDari(await panggil("getState"));
  const bill = s.bills.find((b) => b.status === "belum");
  const r = await panggil("submitPaymentProof", {
    billId: bill.id, tenantId: bill.tenantId, jumlah: bill.total,
    metode: "transfer", buktiKey: null,
  });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /Foto bukti pembayaran wajib/);
});

test("P1-1 bukti cocok sisa + anti-dobel foto/nominal + confirm melunaskan", async () => {
  const s = stateDari(await panggil("getState"));
  const bill = s.bills.find((b) => b.status === "sebagian");
  const paid = s.payments
    .filter((p) => p.billId === bill.id && p.status === "diterima")
    .reduce((sum, p) => sum + p.jumlah, 0);
  const sisa = bill.total - paid;
  assert.ok(sisa > 0);

  const foto1 = await unggahFoto();
  const kirim = await panggil("submitPaymentProof", {
    billId: bill.id, tenantId: bill.tenantId, jumlah: sisa,
    metode: "transfer", buktiKey: foto1,
  });
  assert.equal(kirim.status, 200, JSON.stringify(kirim.body));
  let st = stateDari(kirim);
  const bukti = st.payments.find((p) => p.buktiKey === foto1);
  assert.equal(bukti.status, "menunggu"); // cocok terhadap SISA, bukan total
  assert.equal(bukti.cocok, true);

  // Foto yang sama tidak bisa dipakai dua kali.
  const dobelFoto = await panggil("submitPaymentProof", {
    billId: bill.id, tenantId: bill.tenantId, jumlah: sisa,
    metode: "transfer", buktiKey: foto1,
  });
  assert.equal(dobelFoto.status, 400);
  assert.match(dobelFoto.body.error, /sudah pernah dikirim/);

  // Nominal sama selagi menunggu = kiriman dobel, walau foto beda.
  const foto2 = await unggahFoto();
  const dobelNominal = await panggil("submitPaymentProof", {
    billId: bill.id, tenantId: bill.tenantId, jumlah: sisa,
    metode: "transfer", buktiKey: foto2,
  });
  assert.equal(dobelNominal.status, 400);
  assert.match(dobelNominal.body.error, /sudah masuk dan menunggu konfirmasi/);

  // Bukti nominal beda masuk perluDicek, lalu confirm bukti cocok:
  // tagihan lunas dan bukti dobel menunggu ditolak otomatis.
  const foto3 = await unggahFoto();
  const beda = await panggil("submitPaymentProof", {
    billId: bill.id, tenantId: bill.tenantId, jumlah: 1000,
    metode: "transfer", buktiKey: foto3,
  });
  assert.equal(beda.status, 200, JSON.stringify(beda.body));
  const konfirm = await panggil("confirmPayment", { paymentId: bukti.id });
  assert.equal(konfirm.status, 200, JSON.stringify(konfirm.body));
  st = stateDari(konfirm);
  assert.equal(st.bills.find((b) => b.id === bill.id).status, "lunas");
  assert.equal(st.payments.find((p) => p.buktiKey === foto3).status, "ditolak");
});

test("P1-1 archive menarik kredit kelebihan; reject pembayaran diterima ditolak", async () => {
  const s = stateDari(await panggil("getState"));
  const bill = s.bills.find((b) => b.status === "belum");
  const tenantAwal = s.tenants.find((t) => t.id === bill.tenantId);
  const lebih = 39185;
  const catat = await panggil("recordPayment", {
    billId: bill.id, jumlah: bill.total + lebih, metode: "tunai",
  });
  assert.equal(catat.status, 200, JSON.stringify(catat.body));
  let st = stateDari(catat);
  const bayar = st.payments.find((p) => p.billId === bill.id && p.status === "diterima");
  assert.equal(st.tenants.find((t) => t.id === bill.tenantId).kredit,
    tenantAwal.kredit + lebih);

  const tolak = await panggil("rejectPayment", { paymentId: bayar.id });
  assert.equal(tolak.status, 400);
  assert.match(tolak.body.error, /sudah diterima/);

  const arsip = await panggil("archivePayment", { paymentId: bayar.id });
  assert.equal(arsip.status, 200, JSON.stringify(arsip.body));
  st = stateDari(arsip);
  assert.equal(st.tenants.find((t) => t.id === bill.tenantId).kredit, tenantAwal.kredit);
  assert.equal(st.bills.find((b) => b.id === bill.id).status, "belum");
});
