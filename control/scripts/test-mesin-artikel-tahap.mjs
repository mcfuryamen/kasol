/**
 * Uji mesin artikel bertahap (run-tahap) dengan mock Supabase +
 * mock provider AI lokal: rantai riset→editorial→qa→cover→tayang dalam
 * 5 invocation terpisah, state nyambung lewat settings.mesin_artikel.jobs,
 * dedupe slot, dan gate cron 401 tanpa secret.
 * Jalankan: node scripts/test-mesin-artikel-tahap.mjs
 */
import http from 'node:http';
import assert from 'node:assert/strict';
import { classifyArtikelAuthor, hitungSuksesArtikelBaruHariIni, makeAiArtikelCore, mesinArtikelDue, mesinBatchDue, mesinSlotDue, mesinUpdateDue, normalizeMesinArtikelConfig, pilihJobAktifMesin, pilihTargetUpdate, recommendRoleModel, slotRunLegacy } from '../api/_ai-artikel-core.js';
import { imageModelsOf } from '../api/_ai-core.js';

// Registry model gambar terbukti + rekomendasi teks tidak mengambilnya
assert.deepEqual(imageModelsOf({ nama: 'agnes', baseUrl: 'https://apihub.agnes-ai.com/v1', models: ['agnes-3.0-flash'] }), ['agnes-image-2.5-flash']);
assert.deepEqual(imageModelsOf({ nama: 'google', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', models: ['models/gemini-2.5-flash-image'] }), ['gemini-2.5-flash-image']);
const rek = recommendRoleModel('editorial', [{ id: 'agnes', nama: 'agnes', aktif: true, punyaKey: true, models: ['agnes-image-2.5-flash', 'agnes-3.0-flash'] }]);
assert.equal(rek.model, 'agnes-3.0-flash', 'model gambar tidak direkomendasikan untuk editorial');

// Jadwal update mingguan Selasa 08.00 WIB: due/dedupe/kuota
const cfgUpdate = normalizeMesinArtikelConfig({
  enabled: true, updateSchedule: { enabled: true, frequency: 'mingguan', dayOfWeek: 2, timeWib: '08:00' },
  jobs: [], runs: [],
});
const selasa0800 = new Date('2026-12-22T01:00:00Z'); // Selasa 08.00 WIB
assert.equal(mesinUpdateDue(cfgUpdate, selasa0800).due, true, 'Selasa 08.00 WIB due');
assert.equal(mesinUpdateDue(cfgUpdate, new Date('2026-12-22T00:59:00Z')).due, false, 'Selasa 07.59 WIB belum');
assert.equal(mesinUpdateDue(cfgUpdate, new Date('2026-12-21T01:00:00Z')).due, false, 'Senin bukan hari update');
const cfgDedupe = normalizeMesinArtikelConfig({
  enabled: true, updateSchedule: { enabled: true, frequency: 'mingguan', dayOfWeek: 2, timeWib: '08:00' },
  jobs: [{ id: 'job-x', jenis: 'update', peran: 'update', slotDate: '2026-12-22', tahap: 'audit', status: 'aktif' }],
  runs: [],
});
assert.equal(mesinUpdateDue(cfgDedupe, selasa0800).due, false, 'dedupe job update hari ini');
const cfgKuota = normalizeMesinArtikelConfig({
  enabled: true, updateSchedule: { enabled: true, frequency: 'mingguan', dayOfWeek: 2, timeWib: '08:00' },
  jobs: [], runs: [{ at: '2026-12-22T02:00:00Z', status: 'ok', role: 'update' }],
});
assert.equal(mesinUpdateDue(cfgKuota, new Date('2026-12-22T03:00:00Z')).due, false, 'kuota 1 update/minggu');
// Target: yang baru disentuh <28 hari dilewati, skor SEO terendah dulu
const target = pilihTargetUpdate([
  { slug: 'baru', title: 'Baru', status: 'published', date: '2026-12-20' },
  { slug: 'lama-a', title: 'Lama A', status: 'published', date: '2025-01-01' },
  { slug: 'lama-b', title: 'Lama B', status: 'published', date: '2024-01-01' },
], { seoAudits: { 'lama-a': { score: 40 }, 'lama-b': { score: 80 } }, jobs: [] }, selasa0800);
assert.equal(target.slug, 'lama-a', 'target skor SEO terendah');

// Aturan 1 artikel/hari (Amin, 25 Des 2026): Senin cluster
// ditiadakan, pilar 09.00 satu-satunya; hari lain 1 cluster.
// Senin 2026-12-21, Selasa 2026-12-22 (WIB = UTC+7).
const cfgSatu = (extra = {}) => normalizeMesinArtikelConfig({
  enabled: true, jumlahPerHari: 1, pilarPerMinggu: 1, jobs: [], runs: [], ...extra,
});
const senin = (jamUtc) => new Date(`2026-12-21T${jamUtc}:00Z`);
const selasa = (jamUtc) => new Date(`2026-12-22T${jamUtc}:00Z`);
// Senin sebelum pilar: slot cluster 07.00 tidak dibuat
assert.equal(mesinSlotDue(cfgSatu(), senin('00:00')), null, 'Senin 07.00 WIB cluster ditiadakan');
assert.equal(mesinSlotDue(cfgSatu(), senin('01:59')), null, 'Senin 08.59 WIB belum pilar, tanpa cluster');
// Senin 09.00+: pilar slot 4, bukan cluster slot mana pun
assert.equal(mesinSlotDue(cfgSatu(), senin('02:00'))?.peran, 'pilar', 'Senin 09.00 WIB pilar');
assert.equal(mesinSlotDue(cfgSatu(), senin('02:00'))?.slot, 4, 'Senin pilar slot 4');
assert.equal(mesinSlotDue(cfgSatu(), senin('05:00'))?.peran, 'pilar', 'Senin 12.00 WIB tetap pilar, bukan cluster');
assert.equal(mesinSlotDue(cfgSatu(), senin('10:00'))?.peran, 'pilar', 'Senin 17.00 WIB tetap pilar, bukan cluster');
// Job pilar Senin sudah ada / pilar sudah tayang: tidak ada cluster pengganti
const cfgPilarJob = cfgSatu({ jobs: [{ id: 'job-pilar', peran: 'pilar', slot: 4, slotDate: '2026-12-21', tahap: 'editorial', status: 'aktif', createdAt: '2026-12-21T02:00:00Z' }] });
assert.equal(mesinSlotDue(cfgPilarJob, senin('10:00')), null, 'Senin job pilar ada, cluster tidak dibuat');
const cfgPilarTayang = cfgSatu({ runs: [{ at: '2026-12-21T03:00:00Z', status: 'ok', role: 'pilar', slot: 4 }] });
assert.equal(mesinSlotDue(cfgPilarTayang, senin('10:00')), null, 'Senin pilar tayang, cluster tidak dibuat');
// Cluster telanjur tayang Senin (sebelum aturan): pilar tidak dibatalkan
const cfgClusterSenin = cfgSatu({ runs: [{ at: '2026-12-21T00:30:00Z', status: 'ok', role: 'cluster', slot: 1 }] });
assert.equal(mesinSlotDue(cfgClusterSenin, senin('05:00'))?.peran, 'pilar', 'cluster anomali Senin tidak membatalkan pilar');
// pilarPerMinggu=0: Senin tanpa artikel baru (cluster tetap ditiadakan)
assert.equal(mesinSlotDue(cfgSatu({ pilarPerMinggu: 0 }), senin('05:00')), null, 'Senin pilarPerMinggu=0 tanpa cluster');
// Hari lain: 1 cluster, kuota total cluster+pilar
assert.equal(mesinSlotDue(cfgSatu(), selasa('16:00'))?.peran, 'cluster', 'Selasa 23.00 WIB cluster slot tersisa');
assert.equal(mesinSlotDue(cfgSatu(), new Date('2026-12-21T23:59:00Z')), null, 'Selasa 06.59 WIB belum slot cluster');
assert.equal(mesinSlotDue(cfgSatu(), selasa('00:00'))?.slot, 1, 'Selasa 07.00 WIB cluster slot 1');
const cfgClusterTayang = cfgSatu({ runs: [{ at: '2026-12-22T01:00:00Z', status: 'ok', role: 'cluster', slot: 1 }] });
assert.equal(mesinSlotDue(cfgClusterTayang, selasa('05:00')), null, 'Selasa cluster tayang, kuota 1/hari penuh');
const cfgPilarSisaTayang = cfgSatu({ runs: [{ at: '2026-12-22T01:00:00Z', status: 'ok', role: 'pilar', slot: 4 }] });
assert.equal(mesinSlotDue(cfgPilarSisaTayang, selasa('05:00')), null, 'pilar sisa tayang Selasa menghabiskan kuota Selasa');
const cfgJobSelesai = cfgSatu({ jobs: [{ id: 'job-c', peran: 'cluster', slot: 1, slotDate: '2026-12-22', tahap: 'tayang', status: 'selesai', createdAt: '2026-12-22T00:00:00Z' }] });
assert.equal(mesinSlotDue(cfgJobSelesai, selasa('05:00')), null, 'job cluster selesai Selasa tanpa run tetap kuota penuh');
// jumlahPerHari>1 masa depan: Senin tetap pilar saja, hari lain cluster sampai kuota
assert.equal(mesinSlotDue(cfgSatu({ jumlahPerHari: 3, jobs: cfgPilarJob.jobs }), senin('10:00')), null, 'jumlahPerHari=3 Senin tetap tanpa cluster');
assert.equal(mesinSlotDue(cfgSatu({ jumlahPerHari: 3, runs: cfgClusterTayang.runs }), selasa('05:00'))?.slot, 2, 'jumlahPerHari=3 Selasa cluster kedua slot 2');
// Job cluster sisa Senin: ditunda, pilar dipilih; Selasa jalan lagi
const jobClusterSisa = { id: 'job-sisa', jenis: 'baru', peran: 'cluster', slot: 3, slotDate: '2026-12-20', tahap: 'cover', status: 'aktif', createdAt: '2026-12-20T10:00:00Z' };
const jobPilarSenin = { id: 'job-pilar2', jenis: 'baru', peran: 'pilar', slot: 4, slotDate: '2026-12-21', tahap: 'riset', status: 'aktif', createdAt: '2026-12-21T02:00:00Z' };
const pilihanSenin = pilihJobAktifMesin([jobClusterSisa, jobPilarSenin], senin('05:00'));
assert.equal(pilihanSenin.job.id, 'job-pilar2', 'Senin pilar jalan mendahului cluster sisa');
assert.deepEqual(pilihanSenin.ditunda.map((j) => j.id), ['job-sisa'], 'cluster sisa Senin ditunda, tidak dibatalkan');
const pilihanSeninSaja = pilihJobAktifMesin([jobClusterSisa], senin('05:00'));
assert.equal(pilihanSeninSaja.job, null, 'Senin hanya cluster sisa: tidak dijalankan');
assert.equal(pilihJobAktifMesin([jobClusterSisa], selasa('00:00')).job.id, 'job-sisa', 'Selasa cluster sisa jalan lagi');
assert.equal(pilihJobAktifMesin([jobClusterSisa], senin('05:00'), true).job.id, 'job-sisa', 'force manual admin override Senin');
const jobUpdateSenin = { id: 'job-upd', jenis: 'update', peran: 'update', slot: 0, slotDate: '2026-12-21', tahap: 'audit', status: 'aktif', createdAt: '2026-12-21T01:00:00Z' };
assert.equal(pilihJobAktifMesin([jobUpdateSenin], senin('05:00')).job.id, 'job-upd', 'job update tidak ditunda aturan Senin');
// Jalur lama batch/run terjadwal juga tertutup Senin untuk cluster
assert.equal(mesinBatchDue(cfgSatu(), senin('05:00'), 2, 'cluster').due, false, 'batch cluster Senin tidak due');
assert.equal(mesinBatchDue(cfgSatu(), senin('05:00'), 0, '').due, false, 'batch tanpa peran Senin tidak due');
assert.equal(mesinBatchDue(cfgSatu(), senin('05:00'), 4, 'pilar').due, true, 'batch pilar Senin due');
assert.equal(mesinBatchDue(cfgPilarSisaTayang, selasa('05:00'), 2, 'cluster').due, false, 'batch cluster Selasa kuota total penuh oleh pilar sisa');
assert.equal(mesinBatchDue(cfgSatu(), selasa('00:00'), 1, 'cluster').due, true, 'batch cluster Selasa due');
assert.equal(mesinBatchDue(cfgClusterTayang, selasa('05:00'), 4, 'pilar').due, false, 'batch pilar Selasa sesudah cluster tayang kuota total penuh');
assert.equal(mesinArtikelDue(cfgSatu(), senin('05:00')).due, false, 'run tunggal terjadwal Senin tidak due');
assert.equal(mesinArtikelDue(cfgSatu(), selasa('00:00')).due, true, 'run tunggal Selasa 07.00 WIB due');

// Antrean dua job sisa tidak menembus kuota (QA P1): cluster sisa
// ditunda Senin + pilar Senin belum selesai -> Selasa yang pertama
// tayang menghabiskan kuota, yang kedua ditunda ke Rabu.
const rabu = (jamUtc) => new Date(`2026-12-23T${jamUtc}:00Z`); // Rabu 2026-12-23
const cfgBacklog = (extra = {}) => cfgSatu({
  jobs: [jobClusterSisa, jobPilarSenin], runs: [], history: [], ...extra,
});
// Selasa pagi belum ada yang tayang: cluster sisa (tertua) jalan dulu
const pilihanSelasa = pilihJobAktifMesin(cfgBacklog().jobs, selasa('00:00'), false, cfgBacklog());
assert.equal(pilihanSelasa.job.id, 'job-sisa', 'Selasa cluster sisa jalan pertama');
assert.deepEqual(pilihanSelasa.ditunda, [], 'Selasa belum ada sukses: tidak ada yang ditunda kuota');
// Cluster sisa selesai Selasa: pilar sisa ditunda ke Rabu, tidak dibatalkan
const jobClusterSelesaiSelasa = {
  ...jobClusterSisa, status: 'selesai', tahap: 'tayang', articleSlug: 'cluster-sisa',
  updatedAt: '2026-12-22T03:00:00Z',
};
const cfgBacklogClusterTayang = cfgSatu({
  jobs: [jobClusterSelesaiSelasa, jobPilarSenin],
  runs: [{ at: '2026-12-22T03:00:00Z', status: 'ok', role: 'cluster', slot: 3, articleSlug: 'cluster-sisa' }],
});
const pilihanBacklogSelasa = pilihJobAktifMesin(
  cfgBacklogClusterTayang.jobs, selasa('05:00'), false, cfgBacklogClusterTayang,
);
assert.equal(pilihanBacklogSelasa.job, null, 'Selasa sesudah cluster sisa tayang: pilar sisa tidak jalan');
assert.deepEqual(pilihanBacklogSelasa.ditundaKuota.map((j) => j.id), ['job-pilar2'], 'pilar sisa ditunda kuota Selasa');
assert.equal(jobPilarSenin.status, 'aktif', 'job ditunda tidak dibatalkan');
assert.equal(
  pilihJobAktifMesin(cfgBacklogClusterTayang.jobs, rabu('00:00'), false, cfgBacklogClusterTayang).job.id,
  'job-pilar2', 'Rabu pilar sisa jalan lagi',
);
// Sama tanpa record run (recordRun gagal simpan): jejak job selesai
// Selasa tetap menghabiskan kuota Selasa walau slotDate-nya Minggu.
const cfgBacklogTanpaRun = cfgSatu({ jobs: [jobClusterSelesaiSelasa, jobPilarSenin], runs: [] });
assert.equal(
  pilihJobAktifMesin(cfgBacklogTanpaRun.jobs, selasa('05:00'), false, cfgBacklogTanpaRun).job,
  null, 'job selesai Selasa tanpa run tetap menunda pilar sisa',
);
assert.equal(hitungSuksesArtikelBaruHariIni(cfgBacklogTanpaRun, selasa('05:00')), 1, 'sukses Selasa dari job selesai');
// Urutan terbalik: pilar sisa selesai Selasa dulu, cluster sisa ditunda
const jobPilarSelesaiSelasa = {
  ...jobPilarSenin, status: 'selesai', tahap: 'tayang', articleSlug: 'pilar-sisa',
  updatedAt: '2026-12-22T03:00:00Z',
};
const cfgBacklogPilarTayang = cfgSatu({
  jobs: [jobClusterSisa, jobPilarSelesaiSelasa],
  runs: [{ at: '2026-12-22T03:00:00Z', status: 'ok', role: 'pilar', slot: 4, articleSlug: 'pilar-sisa' }],
});
const pilihanBacklogPilar = pilihJobAktifMesin(
  cfgBacklogPilarTayang.jobs, selasa('05:00'), false, cfgBacklogPilarTayang,
);
assert.equal(pilihanBacklogPilar.job, null, 'Selasa sesudah pilar sisa tayang: cluster sisa tidak jalan');
assert.deepEqual(pilihanBacklogPilar.ditundaKuota.map((j) => j.id), ['job-sisa'], 'cluster sisa ditunda kuota Selasa');
assert.equal(
  pilihJobAktifMesin(cfgBacklogPilarTayang.jobs, rabu('00:00'), false, cfgBacklogPilarTayang).job.id,
  'job-sisa', 'Rabu cluster sisa jalan lagi',
);
// Pengecualian pilar Senin sesudah cluster anomali Senin: pilar
// tetap jalan walau kuota Senin sudah penuh oleh cluster.
const pilihanPilarAnomali = pilihJobAktifMesin(
  [jobClusterSisa, jobPilarSenin], senin('05:00'), false, cfgClusterSenin,
);
assert.equal(pilihanPilarAnomali.job.id, 'job-pilar2', 'pilar Senin jalan sesudah cluster anomali Senin');
assert.deepEqual(pilihanPilarAnomali.ditundaSenin.map((j) => j.id), ['job-sisa'], 'cluster Senin tetap ditunda');
// Pilar Senin sudah sukses: pilar kedua tidak ikut pengecualian
const jobPilarKedua = { ...jobPilarSenin, id: 'job-pilar3', createdAt: '2026-12-21T04:00:00Z' };
assert.equal(
  pilihJobAktifMesin([jobPilarKedua], senin('10:00'), false, cfgPilarTayang).job,
  null, 'pilar kedua Senin ditunda kuota',
);
// Kuota penuh Selasa tidak menunda job update artikel lama
const pilihanUpdateSelasa = pilihJobAktifMesin(
  [jobPilarSenin, { ...jobUpdateSenin, slotDate: '2026-12-22' }],
  selasa('05:00'), false, cfgClusterTayang,
);
assert.equal(pilihanUpdateSelasa.job.id, 'job-upd', 'update Selasa jalan walau kuota artikel baru penuh');
assert.deepEqual(pilihanUpdateSelasa.ditundaKuota.map((j) => j.id), ['job-pilar2'], 'pilar sisa tetap ditunda');
// jumlahPerHari=2: satu sukses belum menunda, dua sukses menunda
assert.equal(
  pilihJobAktifMesin([jobPilarSenin], selasa('05:00'), false,
    cfgSatu({ jumlahPerHari: 2, runs: cfgClusterTayang.runs })).job.id,
  'job-pilar2', 'jumlahPerHari=2 satu sukses: job sisa jalan',
);
assert.equal(
  pilihJobAktifMesin([jobPilarSenin], selasa('05:00'), false,
    cfgSatu({
      jumlahPerHari: 2,
      runs: [...cfgClusterTayang.runs,
        { at: '2026-12-22T06:00:00Z', status: 'ok', role: 'cluster', slot: 2, articleSlug: 'kedua' }],
    })).job,
  null, 'jumlahPerHari=2 dua sukses: job sisa ditunda',
);
// force manual tetap override penundaan kuota (admin eksplisit)
assert.equal(
  pilihJobAktifMesin(cfgBacklogClusterTayang.jobs, selasa('05:00'), true, cfgBacklogClusterTayang).job.id,
  'job-pilar2', 'force manual override tunda kuota',
);

// Jalur legacy run tercatat kuota (QA P1): record sukses role/slot
// menutup slotDue/batchDue/mesinArtikelDue hari yang sama, dan
// sukses yang tertimpa error di lastRun tidak membuka run kedua.
const cfgLegacyTayang = cfgSatu({
  runs: [{ at: '2026-12-22T01:00:00Z', status: 'ok', role: 'cluster', slot: 1, articleSlug: 'legacy' }],
  lastRun: { at: '2026-12-22T02:00:00Z', status: 'error', role: 'cluster', slot: 2, error: 'provider gagal' },
});
assert.equal(mesinArtikelDue(cfgLegacyTayang, selasa('05:00')).due, false, 'legacy sukses tertimpa error: run kedua tidak due');
assert.equal(mesinSlotDue(cfgLegacyTayang, selasa('05:00')), null, 'legacy sukses: slot cluster tidak dibuat lagi');
assert.equal(mesinBatchDue(cfgLegacyTayang, selasa('05:00'), 2, 'cluster').due, false, 'legacy sukses: batch cluster kuota penuh');
assert.equal(mesinArtikelDue(cfgSatu({
  jumlahPerHari: 2, runs: cfgLegacyTayang.runs, lastRun: cfgLegacyTayang.lastRun,
}), selasa('05:00')).due, true, 'jumlahPerHari=2 satu sukses legacy: run berikutnya due');
const cfgLegacyPilar = cfgSatu({
  runs: [{ at: '2026-12-22T01:00:00Z', status: 'ok', role: 'pilar', slot: 4, articleSlug: 'legacy-pilar' }],
});
assert.equal(mesinArtikelDue(cfgLegacyPilar, selasa('05:00')).due, false, 'legacy pilar sukses menghabiskan kuota Selasa');
assert.equal(mesinBatchDue(cfgLegacyPilar, selasa('05:00'), 4, 'pilar').due, false, 'legacy pilar menghabiskan kuota pilar minggu ini');
// Jejak lain tetap dihitung walau runs kosong (recordRun gagal):
// lastRun sukses, job selesai hari ini, history artikel baru.
assert.equal(mesinArtikelDue(cfgSatu({
  lastRun: { at: '2026-12-22T01:00:00Z', status: 'ok', role: 'cluster', slot: 1, articleSlug: 'x' },
}), selasa('05:00')).due, false, 'lastRun sukses cluster menutup run kedua');
assert.equal(mesinArtikelDue(cfgBacklogTanpaRun, selasa('05:00')).due, false, 'job selesai Selasa menutup legacy run');
assert.equal(mesinBatchDue(cfgBacklogTanpaRun, selasa('05:00'), 1, 'cluster').due, false, 'job selesai Selasa menutup batch');
const cfgHistoryBaru = cfgSatu({
  history: [{ slug: 'dari-history', title: 'History', role: 'cluster', action: 'baru', publishedAt: '2026-12-22T01:00:00Z' }],
});
assert.equal(mesinArtikelDue(cfgHistoryBaru, selasa('05:00')).due, false, 'history artikel baru Selasa menutup legacy run');
assert.equal(hitungSuksesArtikelBaruHariIni(cfgSatu({
  runs: cfgLegacyTayang.runs,
  jobs: [{ ...jobClusterSelesaiSelasa, articleSlug: 'legacy', slot: 1 }],
  history: [{ slug: 'legacy', title: 'Legacy', role: 'cluster', action: 'baru', publishedAt: '2026-12-22T01:00:00Z' }],
}), selasa('05:00')), 1, 'run+job+history slug sama dihitung satu sukses');
// Update artikel lama sukses tidak menghabiskan kuota artikel baru
assert.equal(mesinArtikelDue(cfgSatu({
  runs: [{ at: '2026-12-22T01:00:00Z', status: 'ok', role: 'update', slot: 0, articleSlug: 'lama' }],
  history: [{ slug: 'lama', title: 'Lama', role: 'pilar', action: 'update', publishedAt: '2026-12-22T01:00:00Z' }],
}), selasa('05:00')).due, true, 'update sukses tidak masuk kuota artikel baru');
// Slot record legacy: pilar 4, cluster mengikuti jam, slot diminta menang
assert.equal(slotRunLegacy('pilar', selasa('00:00')), 4, 'slot legacy pilar');
assert.equal(slotRunLegacy('cluster', selasa('00:00')), 1, 'slot legacy cluster pagi');
assert.equal(slotRunLegacy('cluster', selasa('05:00')), 2, 'slot legacy cluster siang');
assert.equal(slotRunLegacy('cluster', selasa('10:00')), 3, 'slot legacy cluster sore');
assert.equal(slotRunLegacy('cluster', selasa('10:00'), 2), 2, 'slot legacy diminta pemanggil');

// Aturan penulis: lapangan -> Amin, generik -> tim (deterministik)
assert.equal(classifyArtikelAuthor({ keyword: 'pengalaman pasang kasir di warung klien', sudut: 'lapangan' }).author, 'Amin Maghfuri');
assert.equal(classifyArtikelAuthor({ keyword: 'cerita lapangan instalasi di toko pelanggan' }).sudut, 'lapangan');
const generikQris = classifyArtikelAuthor({ keyword: 'cara daftar qris merchant gratis', brief: 'Panduan pendaftaran QRIS untuk warung.' });
assert.equal(generikQris.sudut, 'generik');
assert.ok(['Editorial Mesin Kasir Solo', 'Tim MKS'].includes(generikQris.author));
assert.equal(classifyArtikelAuthor({ keyword: 'cara daftar qris merchant gratis' }).author,
  classifyArtikelAuthor({ keyword: 'cara daftar qris merchant gratis' }).author, 'penulis tim deterministik');

const blocksId = [
  { type: 'paragraph', text: 'Pembuka masalah kasir warung yang sering selisih.' },
  { type: 'paragraph', text: 'Artikel ini membahas cara membereskannya langkah demi langkah.' },
  { type: 'heading', level: 2, text: 'Kenapa Selisih Sering Tidak Ketahuan' },
  { type: 'paragraph', text: 'Karena catatan manual dan uang tunai tidak pernah dicocokkan.' },
  { type: 'heading', level: 2, text: 'Aturan Dasar yang Wajib Jalan' },
  { type: 'numbered', items: ['Catat semua transaksi', 'Cocokkan uang tiap tutup'] },
  { type: 'heading', level: 2, text: 'SOP Langkah demi Langkah' },
  { type: 'checklist', items: [{ text: 'Buka kasir pagi', checked: false }, { text: 'Tutup dan cocokkan', checked: false }] },
  { type: 'heading', level: 2, text: 'Kesimpulan' },
  { type: 'paragraph', text: 'Mulai minggu ini, cocokkan kas tiap hari. Lihat induknya di [pilar](/artikel/aplikasi-kasir-umkm).' },
];
const blocksEn = blocksId.map((b) => (b.items
  ? { ...b, items: b.items.map((x) => (typeof x === 'object' ? { ...x, text: `EN ${x.text}` } : `EN ${x}`)) }
  : { ...b, text: `EN ${b.text}` }));
// Pilar tayang memakai isi sendiri yang berbeda dari draf cluster:
// kalau sama persis, cek duplikasi QA (frasa 8 kata) memberi skor 0
// dan draf tidak pernah lolos ke tahap cover.
const blocksPilar = [
  { type: 'paragraph', text: 'Aplikasi kasir membantu pemilik usaha kecil mencatat penjualan, stok, dan pembayaran dalam satu tempat.' },
  { type: 'paragraph', text: 'Panduan induk ini merangkum pilihan fitur, biaya, dan cara memulai tanpa mengganggu operasional toko.' },
  { type: 'heading', level: 2, text: 'Fitur Inti untuk Usaha Kecil' },
  { type: 'paragraph', text: 'Pencatatan transaksi cepat, laporan harian otomatis, dan pengelolaan stok menjadi fondasi yang paling terasa manfaatnya.' },
  { type: 'heading', level: 2, text: 'Memilih Paket yang Sesuai Kebutuhan' },
  { type: 'numbered', items: ['Hitung jumlah kasir aktif', 'Periksa dukungan pembayaran digital', 'Uji laporan akhir hari'] },
  { type: 'heading', level: 2, text: 'Mulai Bertahap dari Satu Outlet' },
  { type: 'checklist', items: [{ text: 'Siapkan daftar produk awal', checked: false }, { text: 'Latih kasir memakai mode transaksi', checked: false }] },
  { type: 'heading', level: 2, text: 'Ringkasan Pilihan' },
  { type: 'paragraph', text: 'Pilih sistem yang sederhana dipakai karyawan, transparan biayanya, dan mudah dikembangkan saat cabang bertambah.' },
];

// Tulis ulang update artikel-lama: isi berbeda dari blocksId
// (artikel cluster yang sudah tayang di uji ini). excludeSlug
// hanya mengecualikan artikel-lama sendiri, jadi mock editorial
// update yang mengembalikan blocksId persis akan kena cek
// duplikasi internal vs cluster dan QA tidak pernah lolos ke
// cover — persis perilaku produksi terhadap jiplakan.
const blocksUpdate = [
  { type: 'paragraph', text: 'Selisih di laci sering baru terasa saat pemilik menghitung ulang hasil penjualan menjelang toko tutup.' },
  { type: 'paragraph', text: 'Panduan ringkas ini menunjukkan urutan pemeriksaan harian agar selisih kecil cepat ditemukan sumbernya.' },
  { type: 'heading', level: 2, text: 'Mengapa Selisih Kecil Sering Lolos' },
  { type: 'paragraph', text: 'Catatan penjualan yang tercecer membuat pemilik sulit menelusuri transaksi mana yang belum tercatat rapi.' },
  { type: 'heading', level: 2, text: 'Kebiasaan Dasar di Meja Kasir' },
  { type: 'numbered', items: ['Tulis setiap penjualan segera', 'Hitung uang fisik sebelum pulang'] },
  { type: 'heading', level: 2, text: 'Urutan Pemeriksaan Setiap Malam' },
  { type: 'checklist', items: [{ text: 'Periksa saldo awal laci', checked: false }, { text: 'Bandingkan struk dengan uang masuk', checked: false }] },
  { type: 'heading', level: 2, text: 'Penutup' },
  { type: 'paragraph', text: 'Mulai malam ini, sisihkan sepuluh menit untuk memeriksa laci sebelum lampu toko dimatikan. Lihat induknya di [pilar](/artikel/aplikasi-kasir-umkm).' },
];
const blocksUpdateEn = blocksUpdate.map((b) => (b.items
  ? { ...b, items: b.items.map((x) => (typeof x === 'object' ? { ...x, text: `EN ${x.text}` } : `EN ${x}`)) }
  : { ...b, text: `EN ${b.text}` }));

let risetCount = 0;
const aiReply = (system, prompt = '') => {
  if (system.includes('Riset Kata Kunci')) {
    return JSON.stringify({ keywords: [{
      keyword: `cara mengatasi kasir selisih di warung ${++risetCount}`, role: 'cluster',
      parentSlug: 'aplikasi-kasir-umkm', brief: 'Sudut selisih kas harian.', sudut: 'generik', sudutReason: 'Panduan umum.',
      score: { volume: 70, persaingan: 60, tren: 50, jembatanProduk: 80, alasan: 'estimasi' },
    }] });
  }
  if (system.includes('Agent Audit SEO')) {
    const komponen = { skor: 60, catatan: 'perlu improvisasi' };
    return JSON.stringify({
      components: { keyword: komponen, kedalaman: komponen, internalLink: komponen, meta: komponen, keterbacaan: komponen, kebaruan: komponen },
      findings: ['Perdalam contoh lapangan', 'Rapikan internal link'],
    });
  }
  if (system.includes('Agent QA')) {
    const aspek = { skor: 95, catatan: 'ok' };
    return JSON.stringify({
      aspects: { visual: aspek, tipografi: aspek, narasi: aspek, fakta: { skor: 100, catatan: 'ok' }, seo: aspek, teknis: aspek },
      catatan: [],
    });
  }
  // Editorial update artikel-lama (prompt menyebut slug-nya)
  // mengembalikan tulis ulang blocksUpdate, bukan blocksId.
  const isUpdate = prompt.includes('/artikel/artikel-lama');
  return JSON.stringify({
    title: 'Cara Mengatasi Kasir Selisih di Warung: Cocokkan Tiap Hari',
    excerpt: 'Selisih kas warung beres dengan pencocokan harian.',
    category: 'Operasional', tags: ['kasir', 'warung'],
    role: 'cluster', parentSlug: 'aplikasi-kasir-umkm',
    tone: 'to-the-point', toneReason: 'Cluster spesifik.', sudut: 'generik', sudutReason: 'Panduan umum.',
    blocks: isUpdate ? blocksUpdate : blocksId,
    en: {
      title: 'How to Fix Cash Register Shortages', excerpt: 'Daily reconciliation fixes shortages.',
      category: 'Operations', tags: ['cashier'], blocks: isUpdate ? blocksUpdateEn : blocksEn,
    },
  });
};

// --- Mock server: Supabase REST + provider AI dalam satu port ---
const store = {
  // Injeksi uji: gagal simpan recordRun N kali, delay baca config
  // mesin (membuat dua invocation race membaca revisi yang sama).
  failRecordRun: 0,
  delayMesinLoadMs: 0,
  settings: {
    mesin_artikel: {
      enabled: true, frequency: 'harian', jumlahPerHari: 3, pilarPerMinggu: 1,
      categories: [], topics: [], keywords: [], runs: [], history: [], jobs: [],
    },
    ai_providers: [], // diisi sesudah port diketahui
  },
  site_content: {
    artikel: { items: [{
      slug: 'aplikasi-kasir-umkm', title: 'Aplikasi Kasir UMKM', role: 'pilar',
      status: 'published', published: true, blocks: blocksPilar,
      image: 'https://res.cloudinary.com/khljyz4o/image/upload/company/artikel/aplikasi-kasir-umkm.webp',
      image_alt: 'Kasir warung memakai aplikasi kasir',
    }] },
    ide_bisnis_catalog: [],
  },
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : null;
  const json = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  if (url.pathname.endsWith('/chat/completions')) {
    const system = body.messages.find((m) => m.role === 'system')?.content || '';
    const prompt = body.messages.find((m) => m.role === 'user')?.content || '';
    return json(200, { choices: [{ message: { content: aiReply(system, prompt) } }], usage: {} });
  }
  const m = url.pathname.match(/^\/rest\/v1\/(settings|site_content|products)$/);
  if (!m) return json(404, { message: 'not found' });
  const table = m[1];
  if (table === 'products') return json(200, []);
  const key = (url.searchParams.get('key') || '').replace('eq.', '');
  if (req.method === 'GET') {
    if (table === 'settings' && key === 'mesin_artikel' && store.delayMesinLoadMs) {
      await new Promise((r) => { setTimeout(r, store.delayMesinLoadMs); });
    }
    const value = store[table][key];
    return json(200, value === undefined ? [] : [{ key, value, updated_at: '2026-12-20T00:00:00Z' }]);
  }
  if (req.method === 'POST') { // upsert (on_conflict) atau insert biasa
    const rows = Array.isArray(body) ? body : [body];
    // Gagal simpan khusus recordRun: simpan config yang runs[0]
    // barunya sama dengan lastRun sukses ber-slug.
    if (table === 'settings' && store.failRecordRun > 0 && rows.some((row) => row.key === 'mesin_artikel'
      && row.value?.runs?.[0]?.status === 'ok' && row.value?.runs?.[0]?.articleSlug
      && row.value?.lastRun?.at === row.value?.runs?.[0]?.at)) {
      store.failRecordRun -= 1;
      return json(500, { message: 'mock gagal simpan recordRun' });
    }
    if (!url.searchParams.has('on_conflict')
      && rows.some((row) => store[table][row.key] !== undefined)) {
      return json(409, { message: 'duplicate key value violates unique constraint' });
    }
    for (const row of rows) store[table][row.key] = row.value;
    const representation = String(req.headers.prefer || '').includes('return=representation');
    return json(201, representation ? rows.map((row) => ({ key: row.key, value: row.value })) : []);
  }
  if (req.method === 'PATCH') {
    // CAS revisiConfig: PATCH bersyarat value->>revisiConfig
    // hanya mengenai baris bila token masih sama; kalah race
    // menerima [] tanpa mengubah store (perilaku PostgREST).
    const syaratRevisi = url.searchParams.get('value->>revisiConfig');
    if (syaratRevisi !== null) {
      const revisiSekarang = store[table][key]?.revisiConfig || null;
      const cocok = syaratRevisi === 'is.null'
        ? revisiSekarang === null
        : syaratRevisi === `eq.${revisiSekarang}`;
      if (!cocok) return json(200, []);
      store[table][key] = body.value;
      return json(200, [{ key, value: body.value }]);
    }
    if (key) store[table][key] = body.value;
    return json(200, []);
  }
  return json(405, {});
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
store.settings.ai_providers = [{
  id: 'mock', nama: 'Mock', aktif: true, baseUrl: `${base}/v1`,
  models: ['mock-model'], apiKeys: [{ id: 'k1', key: 'mock-key-123456' }],
}];

const core = makeAiArtikelCore({ supabaseUrl: base, serviceKey: 'mock-service' });
const tahap = async (extra = {}) => {
  const t0 = Date.now();
  const out = await core.handle({ action: 'run-tahap', force: true, peran: 'cluster', slot: 1, source: 'uji-mock', ...extra });
  return { ...out, durasiMs: Date.now() - t0 };
};

// 4 invocation terpisah, satu tahap tiap invocation
const r1 = await tahap();
assert.equal(r1.json.tahap, 'riset', JSON.stringify(r1.json));
assert.equal(r1.json.tahapBerikut, 'editorial');
const r2 = await tahap();
assert.equal(r2.json.tahap, 'editorial', JSON.stringify(r2.json));
assert.equal(r2.json.tahapBerikut, 'qa');
const r3 = await tahap();
assert.equal(r3.json.tahap, 'qa', JSON.stringify(r3.json));
assert.equal(r3.json.tahapBerikut, 'cover');
// Gerbang cover: artikel belum tayang sebelum tahap cover jalan
assert.equal(store.site_content.artikel.items.length, 1, 'belum tayang sebelum cover');
const rCover = await tahap();
assert.equal(rCover.json.tahap, 'cover', JSON.stringify(rCover.json));
assert.equal(rCover.json.tahapBerikut, 'tayang');
assert.equal(store.site_content.artikel.items.length, 1, 'cover selesai, belum tayang');
const r4 = await tahap();
assert.equal(r4.json.tahap, 'tayang', JSON.stringify(r4.json));
assert.equal(r4.json.selesai, true);
assert.ok(r4.json.slug, 'slug artikel tayang ada');
for (const r of [r1, r2, r3, rCover, r4]) assert.ok(r.durasiMs < 240_000, `tahap ${r.json.tahap} <240 dtk`);
// Cover terisi (mock tanpa provider gambar -> cadangan induk pilar)
const tayang = store.site_content.artikel.items.find((x) => x.slug === r4.json.slug);
assert.ok(tayang.image, 'cover artikel tayang tidak kosong');
assert.equal(tayang.coverSource, 'cadangan');
assert.ok(tayang.image_alt, 'alt cover terisi');
// Penulis generik = tim, EN sejajar, tercatat di job state
assert.equal(tayang.sudut, 'generik');
assert.ok(['Editorial Mesin Kasir Solo', 'Tim MKS'].includes(tayang.author), `author tim: ${tayang.author}`);
assert.equal(tayang.en.author, tayang.author, 'author EN sejajar');

// State nyambung + artikel tayang di mock site_content
const job = store.settings.mesin_artikel.jobs[0];
assert.equal(job.status, 'selesai');
assert.equal(job.sudut, 'generik');
assert.equal(job.author, tayang.author, 'author konsisten di job state');
assert.equal(job.tahapLog.length, 5);
assert.deepEqual(job.tahapLog.map((l) => l.tahap), ['riset', 'editorial', 'qa', 'cover', 'tayang']);
assert.ok(store.site_content.artikel.items.some((x) => x.slug === r4.json.slug));
assert.equal(store.settings.mesin_artikel.runs[0].status, 'ok');
assert.equal(store.settings.mesin_artikel.runs[0].slot, 1);

// Dedupe slot: slot 1 hari ini sudah sukses -> slot due berikutnya bukan 1
const cfg = normalizeMesinArtikelConfig(store.settings.mesin_artikel);
const due = mesinSlotDue(cfg, new Date());
assert.ok(!due || due.slot !== 1 || due.slotDate !== job.slotDate, 'slot 1 tidak diulang hari yang sama');

// --- Update artikel lama bertahap: audit→editorial→qa→cover→tayang→audit-akhir ---
store.site_content.artikel.items.push({
  id: 'artikel-lama-1', slug: 'artikel-lama', title: 'Artikel Lama Warung',
  excerpt: 'Versi lama.', category: 'Operasional', tags: ['warung'],
  role: 'pilar', status: 'published', published: true,
  author: 'Amin Maghfuri', sudut: 'lapangan', date: '2024-10-12',
  image: 'https://res.cloudinary.com/khljyz4o/image/upload/company/artikel/foto-manual.webp',
  image_alt: 'Foto manual Amin', coverSource: 'manual',
  blocks: blocksId, content: 'isi lama',
  en: { title: 'Old Article', excerpt: 'Old.', category: 'Operations', tags: ['shop'], blocks: blocksEn, image_alt: 'Manual photo' },
  updateLog: Array.from({ length: 20 }, (_, i) => ({ at: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, summary: `log ${i}` })),
});
store.settings.mesin_artikel.updateSchedule = { enabled: true, frequency: 'mingguan', dayOfWeek: 2, timeWib: '08:00', lastRunAt: '' };
const jumlahItemSebelum = store.site_content.artikel.items.length;
const tahapUpdate = async () => {
  const t0 = Date.now();
  const out = await core.handle({ action: 'run-tahap', jenis: 'update', slug: 'artikel-lama', force: true, source: 'uji-mock-update' });
  return { ...out, durasiMs: Date.now() - t0 };
};
const urutanUpdate = [];
for (let i = 0; i < 6; i += 1) {
  const r = await tahapUpdate();
  assert.equal(r.json.ok, true, JSON.stringify(r.json));
  assert.ok(r.durasiMs < 240_000, `tahap update ${r.json.tahap} <240 dtk`);
  urutanUpdate.push(r.json.tahap);
  if (r.json.tahap === 'cover') assert.equal(r.json.job.coverSumber, 'sudah-ada', 'cover manual dipertahankan, tidak digenerate ulang');
  if (i === 5) {
    assert.equal(r.json.selesai, true);
    assert.equal(r.json.seoBefore, 60);
    assert.equal(r.json.seoAfter, 60);
    assert.ok(r.json.changelog.includes('audit SEO 60'));
  }
}
assert.deepEqual(urutanUpdate, ['audit', 'editorial', 'qa', 'cover', 'tayang', 'audit-akhir']);
assert.equal(store.site_content.artikel.items.length, jumlahItemSebelum, 'update item sama, bukan artikel baru');
const itemUpdate = store.site_content.artikel.items.find((x) => x.slug === 'artikel-lama');
assert.equal(itemUpdate.id, 'artikel-lama-1', 'id dipertahankan');
assert.equal(itemUpdate.date, '2024-10-12', 'tanggal terbit dipertahankan');
assert.ok(itemUpdate.dateModified > '2024-10-12', 'dateModified naik');
assert.equal(itemUpdate.image, 'https://res.cloudinary.com/khljyz4o/image/upload/company/artikel/foto-manual.webp', 'cover manual dipertahankan');
assert.equal(itemUpdate.coverSource, 'manual');
assert.equal(itemUpdate.author, 'Amin Maghfuri', 'penulis lama dipertahankan');
assert.equal(itemUpdate.updateLog.length, 20, 'updateLog maks 20');
assert.ok(itemUpdate.updateLog[19].summary.includes('Update'), 'entri updateLog terbaru');
assert.equal(itemUpdate.updateLog[19].seoBefore, 60);
assert.equal(itemUpdate.updateLog[19].seoAfter, 60);
const jobUpdate = store.settings.mesin_artikel.jobs.find((j) => j.jenis === 'update');
assert.equal(jobUpdate.status, 'selesai');
assert.deepEqual(jobUpdate.tahapLog.map((l) => l.tahap), urutanUpdate);
assert.equal(store.settings.mesin_artikel.runs[0].role, 'update', 'run update tercatat untuk kuota/dedupe');

// Gate cron: GET tanpa secret 401, dengan CRON_SECRET jalan (skipped/due)
process.env.SUPABASE_URL = base;
process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service';
process.env.CRON_SECRET = 'uji-cron-secret';
process.env.MESIN_ARTIKEL_KEY = 'uji-mesin-key';
const { default: handler } = await import('../api/ai-artikel.js');
const callHandler = async (headers) => {
  let status = 0; let payload = null;
  await handler(
    { method: 'GET', url: '/api/ai-artikel', headers },
    { status: (c) => ({ json: (j) => { status = c; payload = j; } }) },
  );
  return { status, payload };
};
assert.equal((await callHandler({})).status, 401);
assert.equal((await callHandler({ authorization: 'Bearer salah' })).status, 401);
const okGate = await callHandler({ authorization: 'Bearer uji-cron-secret' });
assert.equal(okGate.status, 200, JSON.stringify(okGate.payload));
// Cron ?aksi=update dengan secret: 200 (skipped bila bukan Selasa/dedupe)
let statusUpdate = 0; let payloadUpdate = null;
await handler(
  { method: 'GET', url: '/api/ai-artikel?aksi=update', headers: { authorization: 'Bearer uji-cron-secret' } },
  { status: (c) => ({ json: (j) => { statusUpdate = c; payloadUpdate = j; } }) },
);
assert.equal(statusUpdate, 200, JSON.stringify(payloadUpdate));


// --- Legacy run: record sukses menulis role+slot (kuota tercatat) ---
const resetMesin = (extra = {}) => {
  store.settings.mesin_artikel = {
    enabled: true, frequency: 'harian', jumlahPerHari: 1, pilarPerMinggu: 1,
    categories: [], topics: [], keywords: [], runs: [], history: [], jobs: [],
    lastRun: null, revisiConfig: 'rev-uji-awal', ...extra,
  };
};
resetMesin();
// Isi mock dikembalikan ke pilar saja supaya editorial mock yang
// sama tidak terdeteksi refresh/kanibal artikel cluster uji tahap:
// legacy run di bawah benar-benar menerbitkan artikel baru.
store.site_content.artikel.items = store.site_content.artikel.items
  .filter((x) => x.slug === 'aplikasi-kasir-umkm');
store.failRecordRun = 1; // simpan recordRun pertama gagal, retry harus berhasil
const legacyRun = await core.handle({ action: 'run', force: true, source: 'uji-legacy' });
assert.equal(legacyRun.status, 200, JSON.stringify(legacyRun.json));
assert.equal(store.failRecordRun, 0, 'recordRun dicoba ulang sesudah gagal simpan');
assert.equal(store.settings.mesin_artikel.runs[0].status, 'ok');
assert.ok(['cluster', 'pilar'].includes(store.settings.mesin_artikel.runs[0].role),
  `record legacy role terisi: ${store.settings.mesin_artikel.runs[0].role}`);
assert.ok(store.settings.mesin_artikel.runs[0].slot >= 1
  && store.settings.mesin_artikel.runs[0].slot <= 4,
  `record legacy slot terisi: ${store.settings.mesin_artikel.runs[0].slot}`);
assert.equal(
  hitungSuksesArtikelBaruHariIni(normalizeMesinArtikelConfig(store.settings.mesin_artikel), new Date()),
  1, 'sukses legacy terhitung kuota hari ini',
);

// RecordRun gagal simpan terus: error jujur (bukan ok diam-diam),
// artikel sudah tayang dan jejak history tetap menghabiskan kuota.
resetMesin();
store.site_content.artikel.items = store.site_content.artikel.items
  .filter((x) => x.slug === 'aplikasi-kasir-umkm');
store.failRecordRun = 99;
const itemSebelumGagalRecord = store.site_content.artikel.items.length;
const legacyGagalRecord = await core.handle({ action: 'run', force: true, source: 'uji-legacy-gagal-record' });
store.failRecordRun = 0;
assert.equal(legacyGagalRecord.status, 500, JSON.stringify(legacyGagalRecord.json));
assert.ok(legacyGagalRecord.json.message.includes('Catatan run mesin artikel gagal disimpan'),
  legacyGagalRecord.json.message);
assert.ok(legacyGagalRecord.json.message.includes('sudah tayang'), legacyGagalRecord.json.message);
assert.equal(store.site_content.artikel.items.length, itemSebelumGagalRecord + 1, 'artikel tetap tayang');
assert.equal(store.settings.mesin_artikel.runs.length, 0, 'record run memang tidak tersimpan');
assert.equal(
  hitungSuksesArtikelBaruHariIni(normalizeMesinArtikelConfig(store.settings.mesin_artikel), new Date()),
  1, 'jejak history tetap menghabiskan kuota walau recordRun gagal',
);

// Race dua invocation membuat job: keduanya membaca revisiConfig
// yang sama (delay baca config), hanya satu yang terklaim CAS,
// yang kalah skipped tanpa membuat job/tahap kedua.
resetMesin();
store.delayMesinLoadMs = 60;
const risetSebelumRace = risetCount;
const [raceA, raceB] = await Promise.all([
  core.handle({ action: 'run-tahap', force: true, peran: 'cluster', slot: 1, source: 'uji-race-a' }),
  core.handle({ action: 'run-tahap', force: true, peran: 'cluster', slot: 1, source: 'uji-race-b' }),
]);
store.delayMesinLoadMs = 0;
const raceHasil = [raceA, raceB];
assert.equal(raceHasil.filter((r) => r.json.ok && r.json.tahap === 'riset').length, 1,
  `satu invocation menjalankan riset: ${JSON.stringify(raceHasil.map((r) => r.json))}`);
assert.equal(raceHasil.filter((r) => r.json.skipped).length, 1,
  `satu invocation kalah race dan skipped: ${JSON.stringify(raceHasil.map((r) => r.json))}`);
assert.equal(store.settings.mesin_artikel.jobs.length, 1, 'race hanya membuat satu job');
assert.equal(risetCount, risetSebelumRace + 1, 'tahap riset hanya jalan sekali saat race');

server.close();
console.log('OK mesin artikel bertahap: riset→editorial→qa→cover→tayang + update audit→editorial→qa→cover→tayang→audit-akhir, gerbang cover, dedupe slot/update, backlog dua job sisa ditunda kuota, legacy run tercatat role/slot, recordRun retry/gagal jujur, race CAS satu job, gate 401');
console.log('durasi per tahap (mock):', [r1, r2, r3, rCover, r4].map((r) => `${r.json.tahap}=${r.durasiMs}ms`).join(' '));
console.log('slug tayang (mock):', r4.json.slug);
