#!/usr/bin/env node
/**
 * cek-aplikasi-down.mjs — peringatan aplikasi down/pulih (antrean 21).
 * Cek URL aplikasi katalog + situs utama; kabari HANYA saat berubah
 * status (down -> pulih / pulih -> down), anti-spam via file status.
 * Default dry-run (cetak saja). Kirim notifikasi hanya bila env
 * NOTIF_WEBHOOK_URL terpasang dan flag --kirim; jalur WA/email
 * dipilih Amin, skrip ini tidak mengarang penerima.
 *
 * Pakai: node scripts/cek-aplikasi-down.mjs [--kirim]
 * Cron contoh (belum diaktifkan): tiap 10 menit.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const TARGET = [
  { nama: 'Company', url: 'https://www.kasirsolo.com/' },
  { nama: 'Kaki5', url: 'https://kaki5.kasirsolo.com/' },
  { nama: 'Rosok', url: 'https://rosok.kasirsolo.com/' },
  { nama: 'Laundry', url: 'https://laundry.kasirsolo.com/' },
  { nama: 'Ide Bisnis', url: 'https://idebisnis.kasirsolo.com/' },
  { nama: 'Mitra', url: 'https://mitra.kasirsolo.com/' },
  { nama: 'Control', url: 'https://ctrl.kasirsolo.com/' },
];
const FILE_STATUS = new URL('./.status-aplikasi.json', import.meta.url).pathname;
const kirim = process.argv.includes('--kirim');

async function cek(t) {
  try {
    const r = await fetch(t.url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(15000) });
    return r.status < 500;
  } catch { return false; }
}

const lama = existsSync(FILE_STATUS) ? JSON.parse(readFileSync(FILE_STATUS, 'utf8')) : {};
const baru = {};
const perubahan = [];
for (const t of TARGET) {
  baru[t.nama] = (await cek(t)) ? 'hidup' : 'down';
  if (lama[t.nama] && lama[t.nama] !== baru[t.nama]) {
    perubahan.push(`${t.nama}: ${lama[t.nama]} -> ${baru[t.nama]} (${t.url})`);
  }
}
writeFileSync(FILE_STATUS, JSON.stringify(baru, null, 2));
console.log('Status:', baru);
if (!perubahan.length) { console.log('Tidak ada perubahan, tidak ada notifikasi.'); process.exit(0); }
const pesan = `Kasol status berubah:\n${perubahan.join('\n')}`;
console.log(pesan);
if (!kirim) { console.log('Dry-run: notifikasi tidak dikirim.'); process.exit(0); }
const hook = process.env.NOTIF_WEBHOOK_URL;
if (!hook) { console.error('NOTIF_WEBHOOK_URL belum terpasang; berhenti.'); process.exit(2); }
const r = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: pesan }) });
console.log('Webhook:', r.status);
