#!/usr/bin/env node
/**
 * _qa-rotate-fixture-pin.mjs — rotasi password akun-uji QA (auth Supabase).
 *
 *   node supabase/_qa-rotate-fixture-pin.mjs <wa> [wa...]
 *   contoh: node supabase/_qa-rotate-fixture-pin.mjs 628990020201 628990010001
 *
 * Password baru dibaca dari `.env.local` (`QA_PIN`) — TIDAK pernah dicetak.
 * Dipakai saat kredensial fixture sempat terekspos (insiden 2026-11-30:
 * AGENTS.md terbuka publik memuat PIN lama '123456').
 *
 * HANYA untuk akun-uji (prefiks 6289900...). JANGAN dipakai pada akun owner
 * sungguhan tanpa konfirmasi pemilik.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = {};
for (const raw of fs.readFileSync(path.join(ROOT, '.env.local'), 'utf-8').split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const eq = line.indexOf('=');
  if (eq <= 0) continue;
  env[line.slice(0, eq).trim()] = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
}
const URL_BASE = env.SUPABASE_URL.replace(/\/$/, '');
const SVC = env.SUPABASE_SERVICE_ROLE_KEY;
const NEW_PIN = env.QA_PIN || '';
if (!NEW_PIN || !/^\d{6}$/.test(NEW_PIN)) {
  console.error('GAGAL: set QA_PIN (6 digit) di .env.local dulu.');
  process.exit(1);
}
const was = process.argv.slice(2).filter((w) => /^628990\d+$/.test(w));
if (!was.length) {
  console.error('GAGAL: sebutkan minimal satu nomor WA akun-uji (prefiks 6289900...).');
  process.exit(1);
}
const HS = { apikey: SVC, Authorization: `Bearer ${SVC}`, 'Content-Type': 'application/json' };

let dirotasi = 0, dilewati = 0;
for (const wa of was) {
  const email = `${wa}@accounts.kasirsolo.local`;
  const list = await fetch(`${URL_BASE}/auth/v1/admin/users?per_page=200`, { headers: HS })
    .then((r) => r.json());
  const u = (list.users || []).find((x) => x.email === email);
  if (!u) { console.log(`LEWATI ${wa} — auth user tidak ada (akan dibuat skrip QA dgn QA_PIN)`); dilewati++; continue; }
  const r = await fetch(`${URL_BASE}/auth/v1/admin/users/${u.id}`, {
    method: 'PUT', headers: HS, body: JSON.stringify({ password: NEW_PIN }),
  });
  if (r.ok) { console.log(`ROTASI OK ${wa}`); dirotasi++; }
  else { console.error(`GAGAL ${wa}: HTTP ${r.status}`); process.exitCode = 1; }
}
console.log(`SELESAI — dirotasi: ${dirotasi}, dilewati: ${dilewati} (password tidak dicetak)`);
