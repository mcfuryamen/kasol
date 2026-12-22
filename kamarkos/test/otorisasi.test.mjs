import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const PORT = 18090;
let proc;
const panggil = async (action, args = {}, headers = {}) => {
  const res = await fetch(`http://127.0.0.1:${PORT}/api/actions`, {
    method: "POST", headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ action, args }),
  });
  return { status: res.status, body: await res.json() };
};
before(async () => {
  proc = spawn("node", ["server.mjs"], { env: { ...process.env, PORT: String(PORT), SUPABASE_URL: "", SUPABASE_ANON_KEY: "" }, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("server tidak naik");
});
after(() => proc.kill());
test("tanpa sesi data tidak keluar", async () => {
  const r = await panggil("getState", { role: "pemilik" });
  assert.equal(r.status, 401);
});
test("mode contoh eksplisit dapat data Kos Melati [CONTOH]", async () => {
  const r = await panggil("getState", { role: "pemilik" }, { "x-kamarkos-contoh": "1" });
  assert.equal(r.status, 200);
  const s = JSON.parse(r.body.result.stateJson);
  assert.match(s.kos.nama, /CONTOH/);
  assert.equal(s.rooms.length, 12);
});
test("login asli tanpa layanan terhubung: pesan manusia tanpa jargon (QA-31)", async () => {
  const r = await panggil("kasolProxy", { method: "POST", path: "/auth/v1/token?grant_type=password", bodyJson: "{}" });
  assert.equal(r.status, 503);
  assert.match(r.body.error, /belum terhubung/);
  assert.doesNotMatch(r.body.error, /SUPABASE_|env|\.env/);
});
test("token palsu tanpa env ditolak, bukan jadi pemilik", async () => {
  const r = await panggil("getState", { role: "pemilik" }, { authorization: "Bearer palsu" });
  assert.equal(r.status, 503);
});
