// Allowlist proxy Hubungkan Google: hanya authorize-url PKCE,
// token pkce, dan account-google yang dibuka; sisanya tetap ditolak.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
const PORT = 18092;
let proc;
const proxy = async (method, path) => {
  const res = await fetch(`http://127.0.0.1:${PORT}/api/actions`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "kasolProxy", args: { method, path, bodyJson: "{}" } }),
  });
  const body = await res.json();
  return { status: res.status, result: body.result, error: body.error };
};
before(async () => {
  proc = spawn("node", ["server.mjs"], {
    env: { ...process.env, PORT: String(PORT),
      SUPABASE_URL: "http://127.0.0.1:9", SUPABASE_ANON_KEY: "anon-uji" },
    stdio: "ignore",
  });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("server tidak naik");
});
after(() => proc.kill());

const chal = "A".repeat(43);
test("authorize google: URL dibangun server, scope terkunci, tanpa anon key", async () => {
  const path = "/auth/v1/authorize?provider=google" +
    `&redirect_to=${encodeURIComponent("http://localhost:8090/?google=callback")}` +
    `&code_challenge=${chal}&code_challenge_method=s256`;
  const r = await proxy("GET", path);
  assert.equal(r.result.status, 200);
  const url = new URL(JSON.parse(r.result.bodyJson).url);
  assert.equal(url.pathname, "/auth/v1/authorize");
  assert.equal(url.searchParams.get("scopes"), "openid email profile");
  assert.equal(url.searchParams.get("redirect_to"), "http://localhost:8090/?google=callback");
  assert.ok(!url.toString().includes("anon-uji"));
});
test("authorize google: tujuan balik asing ditolak", async () => {
  const path = "/auth/v1/authorize?provider=google" +
    `&redirect_to=${encodeURIComponent("https://jahat.example/?google=callback")}` +
    `&code_challenge=${chal}&code_challenge_method=s256`;
  const r = await proxy("GET", path);
  assert.equal(r.result.status, 400);
  assert.match(r.result.bodyJson, /redirect_not_allowed/);
});
test("token pkce diizinkan tanpa sesi (gagal jaringan = status 0, bukan 400 allowlist)", async () => {
  const r = await proxy("POST", "/auth/v1/token?grant_type=pkce");
  assert.equal(r.result.status, 0);
});
test("account-google tanpa sesi lokal ditolak (QA-20: hanya login/daftar/authorize tanpa sesi)", async () => {
  const r = await proxy("POST", "/functions/v1/account-google");
  assert.equal(r.result.status, 400);
  assert.match(r.result.bodyJson, /path_not_allowed/);
});
test("jalur lain tetap ditolak allowlist", async () => {
  for (const [method, path] of [
    ["GET", "/functions/v1/account-google"],
    ["POST", "/auth/v1/token?grant_type=refresh_token"],
    ["POST", "/functions/v1/lainnya"],
    ["GET", "/auth/v1/authorize?provider=facebook&redirect_to=" +
      encodeURIComponent("http://localhost:8090/?google=callback") +
      `&code_challenge=${chal}&code_challenge_method=s256`],
  ]) {
    const r = await proxy(method, path);
    assert.equal(r.result.status, 400, `${method} ${path}`);
  }
});
