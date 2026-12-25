/**
 * Mesin otak AI artikel — satu jalur generate resmi untuk Mesin
 * Artikel AI. Konfigurasi AI diambil dari Otak AI Global
 * (settings.ai_providers) lewat chatOnce: provider aktif berurutan
 * prioritas, model terpilih, multi API key rotasi/flag, gagal jatuh
 * ke key/provider berikutnya. API key tidak pernah keluar server:
 * tidak di respons, tidak di log, tidak di status.
 *
 * Config + status mesin: settings.mesin_artikel {
 *   enabled, frequency: 'harian'|'mingguan', timeWib: 'HH:MM',
 *   dayOfWeek: 0..6 (mingguan), categories: string[],
 *   topics: string[], providerId, model, author,
 *   lastRun: { at, status: 'ok'|'error'|'skipped', error?,
 *              articleSlug?, articleTitle?, provider?, model?,
 *              topic?, category?, source? },
 *   runs: [lastRun, ...] (maks 10)
 * }
 *
 * Aturan fallback (Amin, 17 Des 2026): endpoint ini jalur utama
 * bila konfigurasi Otak AI Global terisi. Bila kosong/belum ada
 * provider aktif, tim agent Muse lokal menjalankan flow yang sama
 * (riset→editorial→QA→terbit/update) dan menulis langsung ke
 * Supabase dengan akses penuh dari Amin; Control lokal adalah
 * mirror live untuk panel/editor.
 *
 * Aksi (POST /api/ai-artikel):
 *   { action:'status' }                 → config + status terakhir
 *   { action:'save-config', config }    → simpan config (admin)
 *   { action:'generate', topic?, category?, prompt? }
 *                                       → draf artikel {title,excerpt,
 *                                         category,tags,blocks,content}
 *                                         TIDAK tayang, tidak disimpan
 *   { action:'run-tahap', slot?, peran?, jenis?, slug?, force?, source? }
 *                                       → SATU tahap satu artikel
 *                                         per invocation cron; state
 *                                         pekerjaan di config.jobs
 *                                         (settings.mesin_artikel),
 *                                         muat batas fungsi 300 dtk.
 *                                         Artikel baru:
 *                                         riset→editorial→qa→cover→tayang.
 *                                         1 artikel baru/hari
 *                                         (jumlahPerHari = kuota
 *                                         total cluster+pilar);
 *                                         Senin cluster ditiadakan,
 *                                         pilar 09.00 satu-satunya,
 *                                         job cluster sisa ditunda
 *                                         ke Selasa. Job sisa jenis
 *                                         baru tidak dijalankan bila
 *                                         kuota hari itu sudah penuh
 *                                         (ditunda ke besok, bukan
 *                                         dibatalkan; pengecualian
 *                                         pilar Senin sesudah cluster
 *                                         anomali Senin). Pembuatan
 *                                         + klaim job atomik via CAS
 *                                         revisiConfig supaya dua
 *                                         invocation tidak dobel.
 *                                         Update artikel lama mingguan
 *                                         (Selasa 08.00 WIB, cron
 *                                         ?aksi=update): audit→editorial
 *                                         →qa→cover→tayang→audit-akhir,
 *                                         item sama (id/slug/tanggal/
 *                                         cover manual dipertahankan,
 *                                         dateModified naik, updateLog
 *                                         maks 20), kuota 1/minggu.
 *   { action:'run-batch', jumlah?, slot?, force?, source? }
 *                                       → batch manual lama: sampai 3
 *                                         artikel berurutan (cron
 *                                         sekarang memakai run-tahap)
 *   { action:'run', force?, source? }   → generate + langsung tayang
 *                                         ke site_content.artikel;
 *                                         tanpa force menghormati
 *                                         enabled + jadwal; semua
 *                                         provider gagal = tidak
 *                                         tayang, error dicatat jujur
 */

import { chatOnce, generateCoverImage, imageModelsOf, isImageModel } from './_ai-core.js';
import { cloudinaryCloudName, cloudinaryUploadPreset } from './_cloudinary-core.js';

export const MESIN_ARTIKEL_SETTING_KEY = 'mesin_artikel';

const BLOCK_TYPES = new Set([
  'paragraph', 'heading', 'bullet', 'numbered', 'checklist',
  'quote', 'callout', 'image', 'divider', 'product', 'portfolio', 'blueprint', 'hardware',
]);

const text = (v) => (v === null || v === undefined ? '' : String(v));
const asRow = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const cleanList = (v, max = 30) => {
  const raw = Array.isArray(v) ? v : text(v).split('\n');
  return [...new Set(raw.map((x) => text(x).trim()).filter(Boolean))].slice(0, max);
};

export function normalizeMesinArtikelConfig(raw) {
  const c = asRow(raw);
  const time = /^\d{2}:\d{2}$/.test(text(c.timeWib)) ? text(c.timeWib) : '07:00';
  const day = Number(c.dayOfWeek);
  return {
    enabled: c.enabled === true,
    frequency: c.frequency === 'mingguan' ? 'mingguan' : 'harian',
    timeWib: time,
    dayOfWeek: Number.isInteger(day) && day >= 0 && day <= 6 ? day : 1,
    jumlahPerHari: Math.min(3, Math.max(1, Number(c.jumlahPerHari) || 1)),
    pilarPerMinggu: Math.min(1, Math.max(0, Number(c.pilarPerMinggu ?? 1))),
    categories: cleanList(c.categories),
    topics: cleanList(c.topics, 60),
    providerId: text(c.providerId).trim(),
    model: text(c.model).trim(),
    author: text(c.author).trim().slice(0, 120) || DEFAULT_ARTIKEL_AUTHOR,
    lastRun: c.lastRun && typeof c.lastRun === 'object' ? c.lastRun : null,
    runs: Array.isArray(c.runs) ? c.runs.slice(0, 30) : [],
    keywords: normalizeKeywordQueue(c.keywords),
    history: normalizeMesinHistory(c.history),
    seoAudits: normalizeSeoAudits(c.seoAudits),
    updateSchedule: normalizeUpdateSchedule(c.updateSchedule),
    roleModels: normalizeRoleModels(c.roleModels),
    jobs: normalizeMesinJobs(c.jobs),
    // Token CAS config: tiap simpan menggantinya, pembuatan +
    // klaim job hanya berhasil bila token yang dibaca masih
    // sama di server (dua invocation bersamaan tidak dobel).
    revisiConfig: text(c.revisiConfig).trim().slice(0, 80),
  };
}

export const MESIN_JOB_TAHAP = ['riset', 'audit', 'editorial', 'qa', 'cover', 'tayang', 'audit-akhir'];
export const MESIN_JOB_JENIS = ['baru', 'update'];
export const MESIN_JOB_STATUS = ['aktif', 'berjalan', 'selesai', 'gagal'];

/**
 * Antrean pekerjaan bertahap Mesin Artikel
 * (settings.mesin_artikel.jobs — satu sumber, tanpa tabel baru):
 * [{ id, peran:'cluster'|'pilar', slot, slotDate (tanggal WIB),
 *    tahap:'riset'|'editorial'|'qa'|'cover'|'tayang',
 *    status:'aktif'|'berjalan'|'selesai'|'gagal',
 *    percobaanTahap, qaRound, keywordId, keyword (snapshot),
 *    generated (draf editorial), qaVerdict, qaRounds,
 *    sudut:'lapangan'|'generik', sudutReason, author,
 *    articleSlug, articleTitle, error, mulaiTahapAt,
 *    tahapLog:[{tahap,at,durasiMs,ok,error}],
 *    createdAt, updatedAt }]
 * Satu invocation cron hanya menjalankan satu tahap satu job;
 * job selesai/gagal drafnya dibuang, riwayat dibatasi 12 job.
 */
export function normalizeMesinJobs(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, 12).map((entry) => {
    const row = asRow(entry);
    if (!text(row.id).trim()) return null;
    const status = MESIN_JOB_STATUS.includes(row.status) ? row.status : 'aktif';
    return {
      id: text(row.id).trim(),
      jenis: row.jenis === 'update' ? 'update' : 'baru',
      peran: row.peran === 'pilar' || row.peran === 'update' ? row.peran : 'cluster',
      slot: Math.min(4, Math.max(0, Number(row.slot) || 0)),
      slotDate: text(row.slotDate).trim(),
      tahap: MESIN_JOB_TAHAP.includes(row.tahap) ? row.tahap : 'riset',
      status,
      percobaanTahap: Math.max(0, Number(row.percobaanTahap) || 0),
      qaRound: Math.min(3, Math.max(0, Number(row.qaRound) || 0)),
      keywordId: text(row.keywordId).trim(),
      keyword: row.keyword && typeof row.keyword === 'object' ? row.keyword : null,
      generated: status === 'selesai' || status === 'gagal' ? null
        : (row.generated && typeof row.generated === 'object' ? row.generated : null),
      qaVerdict: row.qaVerdict && typeof row.qaVerdict === 'object' ? row.qaVerdict : null,
      sudut: row.sudut === 'lapangan' || row.sudut === 'generik' ? row.sudut : '',
      sudutReason: text(row.sudutReason).trim().slice(0, 300),
      author: text(row.author).trim().slice(0, 120),
      qaRounds: Array.isArray(row.qaRounds) ? row.qaRounds.slice(0, 3) : [],
      articleSlug: text(row.articleSlug).trim(),
      articleTitle: text(row.articleTitle).trim(),
      targetSlug: text(row.targetSlug).trim(),
      seoBefore: Number.isFinite(Number(row.seoBefore)) && row.seoBefore !== null && row.seoBefore !== ''
        ? Math.round(Number(row.seoBefore)) : null,
      seoAfter: Number.isFinite(Number(row.seoAfter)) && row.seoAfter !== null && row.seoAfter !== ''
        ? Math.round(Number(row.seoAfter)) : null,
      changelog: text(row.changelog).trim().slice(0, 500),
      coverSumber: text(row.coverSumber).trim(),
      provider: text(row.provider).trim(),
      model: text(row.model).trim(),
      error: text(row.error).trim().slice(0, 500),
      mulaiTahapAt: text(row.mulaiTahapAt),
      tahapLog: (Array.isArray(row.tahapLog) ? row.tahapLog : []).slice(-12).map((log) => {
        const l = asRow(log);
        return {
          tahap: text(l.tahap).trim(), at: text(l.at),
          durasiMs: Math.max(0, Number(l.durasiMs) || 0),
          ok: l.ok === true, error: text(l.error).trim().slice(0, 300),
        };
      }),
      createdAt: text(row.createdAt),
      updatedAt: text(row.updatedAt),
    };
  }).filter(Boolean);
}

/**
 * Slot artikel: cluster 07/12/17 WIB, pilar Senin 09 WIB.
 *
 * Aturan 1 artikel/hari (Amin, 25 Des 2026):
 * - jumlahPerHari = kuota TOTAL artikel baru per hari
 *   (cluster + pilar), bukan kuota cluster terpisah dari pilar.
 * - Senin cluster ditiadakan mutlak di semua jalur terjadwal:
 *   slot 07/12/17 tidak dibuat, job cluster sisa (dari hari
 *   sebelumnya atau slot Senin lama) ditunda ke Selasa, bukan
 *   dibatalkan. Pilar satu-satunya artikel baru Senin, tetap
 *   tunduk kuota pilarPerMinggu. Aturan Senin ini mengalahkan
 *   jumlahPerHari: config >1 pun Senin tetap pilar saja;
 *   hari lain cluster boleh sampai jumlahPerHari.
 * - Job pilar tidak pernah dibatalkan/ditunda aturan Senin.
 *   Bila cluster telanjur tayang Senin (mis. sebelum aturan ini
 *   terpasang), pilar Senin tetap jalan supaya cadence pilar
 *   mingguan tidak hilang; pencegahan ada di sisi cluster.
 * - Job pilar sisa yang baru tayang hari lain menghabiskan
 *   kuota total hari itu, jadi cluster hari itu tidak dibuat.
 * - Dua job sisa jenis baru tidak boleh sama-sama tayang
 *   sehari: sebelum job eksis dijalankan, sukses hari itu
 *   dicek terhadap kuota total; sudah penuh = job ditunda ke
 *   besok (bukan dibatalkan), pengecualian pilar Senin
 *   sesudah cluster anomali Senin.
 * - Update artikel lama Selasa terpisah, tidak masuk kuota ini.
 * - force manual admin per tahap adalah override eksplisit di
 *   luar jadwal; cron tidak pernah mengirim force.
 */
export const MESIN_SLOTS = [
  { slot: 1, peran: 'cluster', jamWib: '07:00' },
  { slot: 4, peran: 'pilar', jamWib: '09:00', hariWib: 1 },
  { slot: 2, peran: 'cluster', jamWib: '12:00' },
  { slot: 3, peran: 'cluster', jamWib: '17:00' },
];

/** Senin WIB? Hari cluster ditiadakan, khusus pilar. */
export function mesinSeninWib(now = new Date()) {
  return wibNow(now).dayOfWeek === 1;
}

/**
 * Daftar sukses artikel BARU (cluster/pilar) pada rentang tanggal
 * WIB, digabung dari semua jejak yang tersimpan dan didedupe per
 * slug (atau peran+slot+tanggal bila slug kosong):
 * - runs + lastRun status ok role cluster/pilar (lastRun saja
 *   tidak cukup: sukses bisa tertimpa error sesudahnya);
 * - job jenis baru status selesai, tanggal selesai = updatedAt /
 *   tahapLog terakhir (bukan slotDate: job sisa slot Senin yang
 *   selesai Selasa menghabiskan kuota Selasa; slotDate hanya
 *   cadangan bila cap waktu selesai tidak ada). Jejak ini tetap
 *   ada walau recordRun gagal simpan;
 * - history action 'baru' (jejak publish; update/refresh artikel
 *   lama tidak masuk kuota artikel baru).
 * Satu sumber hitungan kuota untuk slot/batch/run tunggal dan
 * penundaan job sisa, supaya semua jalur sepakat.
 */
export function daftarSuksesArtikelBaru(config, tanggalAwal, tanggalAkhir = tanggalAwal) {
  const entries = [];
  const tanggalWib = (at) => {
    const ms = Date.parse(at || '');
    return Number.isFinite(ms) ? wibNow(new Date(ms)).date : '';
  };
  const tambah = (entry) => {
    if (!entry.date || entry.date < tanggalAwal || entry.date > tanggalAkhir) return;
    const slug = text(entry.articleSlug).trim();
    const kunci = `${entry.role}|${Number(entry.slot) || 0}|${entry.date}`;
    const sama = entries.find((e) => (slug && e.articleSlug === slug)
      || (!slug && `${e.role}|${Number(e.slot) || 0}|${e.date}` === kunci)
      || (slug && !e.articleSlug && `${e.role}|${Number(e.slot) || 0}|${e.date}` === kunci));
    if (sama) {
      if (!sama.articleSlug && slug) sama.articleSlug = slug;
      if (!Number(sama.slot) && Number(entry.slot)) sama.slot = Number(entry.slot);
      return;
    }
    entries.push({ ...entry, articleSlug: slug, slot: Number(entry.slot) || 0 });
  };
  for (const run of [...(config?.runs || []), config?.lastRun]) {
    if (run?.status !== 'ok' || (run?.role !== 'cluster' && run?.role !== 'pilar')) continue;
    tambah({ role: run.role, slot: run.slot, articleSlug: run.articleSlug, date: tanggalWib(run.at) });
  }
  for (const job of config?.jobs || []) {
    if (job?.status !== 'selesai' || job?.jenis === 'update'
      || (job?.peran !== 'cluster' && job?.peran !== 'pilar')) continue;
    const capSelesai = [job.updatedAt, job.tahapLog?.[job.tahapLog.length - 1]?.at]
      .filter((at) => Number.isFinite(Date.parse(at || '')))
      .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
    tambah({
      role: job.peran, slot: job.slot, articleSlug: job.articleSlug,
      date: capSelesai ? tanggalWib(capSelesai) : text(job.slotDate).trim(),
    });
  }
  for (const h of config?.history || []) {
    if (h?.action !== 'baru') continue;
    tambah({
      role: h.role === 'cluster' ? 'cluster' : 'pilar', slot: 0,
      articleSlug: h.slug, date: tanggalWib(h.publishedAt),
    });
  }
  return entries;
}

/** Jumlah sukses artikel baru hari ini (WIB) untuk kuota total. */
export function hitungSuksesArtikelBaruHariIni(config, now = new Date()) {
  return daftarSuksesArtikelBaru(config, wibNow(now).date).length;
}

/**
 * Job aktif berikutnya yang boleh jalan sekarang:
 * - Senin job cluster (jenis baru) ditunda ke Selasa — tidak
 *   dipilih, tidak dibatalkan — supaya pilar satu-satunya
 *   artikel baru Senin;
 * - job sisa jenis baru (cluster/pilar) ditunda ke besok bila
 *   sukses artikel baru hari ini sudah mencapai kuota total
 *   jumlahPerHari. Ini menutup antrean dua job sisa (mis.
 *   cluster ditunda Senin + pilar Senin belum selesai: Selasa
 *   yang pertama selesai menghabiskan kuota, yang kedua
 *   ditunda ke Rabu, bukan jalan jadi artikel kedua Selasa).
 *   Pengecualian: pilar Senin sesudah cluster anomali tayang
 *   Senin tetap jalan (cadence pilar tidak hilang), kecuali
 *   pilar Senin itu sendiri sudah sukses;
 * - job update artikel lama terpisah, tidak ditunda kuota ini;
 * - force manual memilih seperti biasa (override eksplisit
 *   admin per tahap; cron tidak pernah mengirim force).
 * Argumen pertama boleh daftar jobs (kuota dari configKuota,
 * atau jejak job selesai di daftar itu dengan kuota 1) atau
 * config utuh.
 */
export function pilihJobAktifMesin(jobsAtauConfig, now = new Date(), force = false, configKuota = null) {
  const jobs = Array.isArray(jobsAtauConfig) ? jobsAtauConfig : (jobsAtauConfig?.jobs || []);
  const config = configKuota
    || (Array.isArray(jobsAtauConfig) ? { jobs, runs: [], history: [], jumlahPerHari: 1 } : (jobsAtauConfig || {}));
  const wib = wibNow(now);
  const sukses = daftarSuksesArtikelBaru(
    { ...config, jobs: [...jobs, ...(config.jobs || [])] }, wib.date,
  );
  const kuota = config.jumlahPerHari || 1;
  const senin = wib.dayOfWeek === 1;
  const pilarSeninSesudahClusterAnomali = senin
    && sukses.some((e) => e.role === 'cluster')
    && !sukses.some((e) => e.role === 'pilar');
  const alasanDitunda = (job) => {
    if (force || job.jenis === 'update' || job.peran === 'update') return '';
    if (senin && job.peran === 'cluster') return 'senin';
    if (sukses.length >= kuota
      && !(pilarSeninSesudahClusterAnomali && job.peran === 'pilar')) return 'kuota';
    return '';
  };
  const aktif = [...jobs]
    .filter((j) => j.status === 'aktif' || j.status === 'berjalan')
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const ditunda = aktif.filter((j) => alasanDitunda(j));
  return {
    job: aktif.find((j) => !alasanDitunda(j)) || null,
    ditunda,
    ditundaSenin: ditunda.filter((j) => alasanDitunda(j) === 'senin'),
    ditundaKuota: ditunda.filter((j) => alasanDitunda(j) === 'kuota'),
    suksesHariIni: sukses.length,
    kuotaHariIni: kuota,
  };
}

/**
 * Slot berikutnya yang jatuh tempo dan belum punya job/run sukses:
 * kuota total artikel baru jumlahPerHari/hari (cluster+pilar),
 * Senin cluster ditiadakan, pilar pilarPerMinggu/minggu
 * (Senin-Senin WIB) dan dedupe slot tetap dihormati. Murni fungsi
 * config+jam supaya bisa diuji tanpa AI/Supabase.
 */
export function mesinSlotDue(config, now = new Date()) {
  if (!config.enabled) return null;
  const wib = wibNow(now);
  const jobs = config.jobs || [];
  const suksesHariIni = daftarSuksesArtikelBaru(config, wib.date);
  const senin = new Date(now.getTime() - ((wib.dayOfWeek + 6) % 7) * 86_400_000);
  const tanggalSenin = wibNow(senin).date;
  const pilarMingguIni = daftarSuksesArtikelBaru(config, tanggalSenin, wib.date)
    .filter((e) => e.role === 'pilar').length;
  for (const def of MESIN_SLOTS) {
    if (wib.time < def.jamWib) continue;
    if (def.peran === 'pilar') {
      if (wib.dayOfWeek !== def.hariWib) continue;
      if (pilarMingguIni >= (config.pilarPerMinggu ?? 1)) continue;
      if (jobs.some((j) => j.peran === 'pilar' && j.slotDate >= tanggalSenin)) continue;
    } else {
      // Senin khusus pilar: slot cluster mana pun tidak dibuat.
      if (wib.dayOfWeek === 1) continue;
      if (suksesHariIni.length >= (config.jumlahPerHari || 1)) continue;
      if (jobs.some((j) => j.slot === def.slot && j.slotDate === wib.date)) continue;
      if (suksesHariIni.some((e) => Number(e.slot) === def.slot)) continue;
    }
    return { ...def, slotDate: wib.date };
  }
  return null;
}

export const KEYWORD_STATUSES = ['antre', 'riset', 'editorial', 'qa', 'revisi', 'terbit', 'gagal'];
// Urutan aspek QA persis aturan tim §2.3 (visual, tipografi,
// narasi, fakta/opini, SEO, duplikasi, teknis). Aspek duplikasi
// ditambah 23 Des 2026 (perintah Amin: cek plagiarisme) —
// sebelumnya celah: kode hanya menilai 6 aspek tanpa duplikasi.
export const QA_ASPECTS = ['visual', 'tipografi', 'narasi', 'fakta', 'seo', 'duplikasi', 'teknis'];

/**
 * Antrean kata kunci Mesin Artikel (settings.mesin_artikel.keywords):
 * [{ id, keyword, source:'manual'|'riset',
 *    status:'antre'|'riset'|'editorial'|'qa'|'revisi'|'terbit'|'gagal',
 *    role:'pilar'|'cluster'|null, parentSlug, parentTitle, brief,
 *    articleSlug, articleTitle, error,
 *    qaRounds:[{ round, at, lolos, total,
 *      aspects:{ visual|tipografi|narasi|fakta|seo|duplikasi|teknis:
 *                { skor:number|null, lolos:boolean, catatan:string,
 *                  belumDiperiksa?:boolean } },
 *      catatan:string[] }],
 *    Putaran lama sebelum aspek duplikasi ada (23 Des 2026) tidak
 *    punya aspek itu: ditandai belumDiperiksa + skor null dan
 *    dikeluarkan dari total/lolos putaran tersebut, supaya hasil
 *    lama tidak berubah jadi gagal.
 *    createdAt, updatedAt }]
 */

/** Skor keyword transparan dari Agent Riset (estimasi AI, bukan data
 *  volume pencarian): komponen 0-100 + total + alasan singkat. */
export function normalizeKeywordScore(raw) {
  const row = asRow(raw);
  if (!Object.keys(row).length) return null;
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  // Skema baru; field lama relevansi/niat/peluang dipetakan agar
  // antrean lama tetap terbaca.
  const volume = clamp(row.volume ?? row.niat);
  const persaingan = clamp(row.persaingan ?? row.peluang);
  const tren = clamp(row.tren);
  const jembatanProduk = clamp(row.jembatanProduk ?? row.relevansi);
  return {
    total: clamp(row.total)
      || Math.round((volume + persaingan + tren + jembatanProduk) / 4),
    volume, persaingan, tren, jembatanProduk,
    // Skor volume/tren adalah estimasi AI beralasan selama jalur
    // data trending sungguhan belum tersedia — bukan angka volume.
    estimasi: row.estimasi !== false,
    alasan: text(row.alasan).trim().slice(0, 400),
  };
}

export const ARTIKEL_TONES = ['santai', 'serius', 'tegas lapangan', 'bercerita', 'to-the-point'];

/**
 * Nada dipilih dari KONTEKS artikel, bukan diacak: editorial memilih
 * + memberi alasan; heuristik ini hanya cadangan deterministik bila
 * model tidak mengembalikan nada yang valid.
 */
export function suggestArtikelTone(keyword = '', role = '') {
  const text_ = String(keyword).toLowerCase();
  if (/maling|curang|kecurangan|selisih|hilang|bocor|karyawan.*(nakal|malas|keluar)|phk|pecat|utang|bangkrut|rugi/.test(text_)) {
    return { tone: 'tegas lapangan', toneReason: 'Topik risiko uang/karyawan, perlu ketegasan lapangan.' };
  }
  if (/pajak|modal|hitung|biaya|margin|hpp|gaji|umr|izin|nib|legal|kontrak/.test(text_)) {
    return { tone: 'serius', toneReason: 'Topik hitungan/modal/aturan, perlu keseriusan dan ketepatan.' };
  }
  if (/kisah|cerita|pengalaman|perjalanan|jatuh bangun|dulu/.test(text_)) {
    return { tone: 'bercerita', toneReason: 'Topik kisah usaha, cocok diceritakan.' };
  }
  if (/pemula|baru mulai|pertama|dasar|untuk pemula|belajar/.test(text_)) {
    return { tone: 'santai', toneReason: 'Pembaca pemula, nada santai lebih masuk.' };
  }
  if (role === 'cluster') {
    return { tone: 'to-the-point', toneReason: 'Cluster spesifik, pembaca mencari jawaban langsung.' };
  }
  return { tone: 'santai', toneReason: 'Topik umum pemilik usaha, nada santai profesional.' };
}

export const ARTIKEL_AUTHOR_LAPANGAN = 'Amin Maghfuri';
export const ARTIKEL_AUTHOR_TIM = ['Editorial Mesin Kasir Solo', 'Tim MKS'];
export const ARTIKEL_SUDUT = ['lapangan', 'generik'];

/**
 * Aturan penulis (Amin, 20 Des 2026): artikel sudut PENGALAMAN
 * LAPANGAN atas nama Amin Maghfuri, artikel GENERIK atas nama tim
 * (dua nama tim nyata dari data lama, dipilih deterministik dari
 * kata kunci supaya dua-duanya terpakai, bukan acak). Klasifikasi
 * ditentukan riset/editorial dari topik+sudut dan dikunci di
 * keyword + job state; heuristik ini cadangan konservatif —
 * hanya sinyal lapangan yang kuat yang masuk lapangan, selebihnya
 * generik, supaya pengalaman atas nama Amin tidak dikarang.
 */
export function classifyArtikelAuthor({ keyword = '', brief = '', title = '', sudut = '', sudutReason = '' } = {}) {
  const gabungan = `${keyword} ${brief} ${title}`.toLowerCase();
  const sinyalLapangan = /pengalaman (lapangan|saya|gue|pasang|instalasi|training|pelatihan|kunjungan|survei)|kisah nyata|cerita lapangan|di lapangan|pasang (kasir|aplikasi|sistem)[^.]{0,40}(di|ke) (warung|toko|kafe|klien|pelanggan)|instalasi di (warung|toko|kafe|klien)|kunjungan (ke|survei)|survei lokasi|training (karyawan|kasir) di|pelatihan (karyawan|kasir) di|yang saya temui|yang gue temui|kejadian di (warung|toko|kafe) (klien|pelanggan)/.test(gabungan);
  const sudutFinal = ARTIKEL_SUDUT.includes(sudut)
    ? sudut
    : sinyalLapangan ? 'lapangan' : 'generik';
  const alasan = text(sudutReason).trim().slice(0, 300)
    || (sudutFinal === 'lapangan'
      ? 'Sudut pengalaman lapangan, atas nama Amin Maghfuri.'
      : 'Artikel generik/panduan umum, atas nama tim.');
  if (sudutFinal === 'lapangan') {
    return { sudut: sudutFinal, sudutReason: alasan, author: ARTIKEL_AUTHOR_LAPANGAN };
  }
  const benih = `${keyword}|${title}`;
  let hash = 0;
  for (let i = 0; i < benih.length; i += 1) hash = (hash * 31 + benih.charCodeAt(i)) >>> 0;
  return { sudut: sudutFinal, sudutReason: alasan, author: ARTIKEL_AUTHOR_TIM[hash % ARTIKEL_AUTHOR_TIM.length] };
}

/** Riwayat artikel terbit mesin untuk umpan balik riset + ringkasan
 *  mingguan. kinerja.views null sampai data analitik benar-benar ada
 *  — tidak dikarang. */
export function normalizeMesinHistory(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, 100).map((entry) => {
    const row = asRow(entry);
    if (!text(row.slug).trim()) return null;
    const kinerja = asRow(row.kinerja);
    return {
      slug: text(row.slug).trim(),
      title: text(row.title).trim(),
      keyword: text(row.keyword).trim(),
      role: row.role === 'cluster' ? 'cluster' : 'pilar',
      parentSlug: text(row.parentSlug).trim(),
      action: row.action === 'refresh' || row.action === 'update' ? row.action : 'baru',
      tone: ARTIKEL_TONES.includes(row.tone) ? row.tone : '',
      toneReason: text(row.toneReason).trim().slice(0, 300),
      publishedAt: text(row.publishedAt),
      qaTotal: Math.max(0, Math.min(100, Math.round(Number(row.qaTotal) || 0))),
      seoBefore: Number.isFinite(Number(row.seoBefore)) && row.seoBefore !== null && row.seoBefore !== ''
        ? Math.round(Number(row.seoBefore)) : null,
      seoAfter: Number.isFinite(Number(row.seoAfter)) && row.seoAfter !== null && row.seoAfter !== ''
        ? Math.round(Number(row.seoAfter)) : null,
      changelog: text(row.changelog).trim().slice(0, 500),
      kinerja: {
        views: Number.isFinite(Number(kinerja.views)) && kinerja.views !== null && kinerja.views !== ''
          ? Number(kinerja.views) : null,
        updatedAt: text(kinerja.updatedAt),
      },
    };
  }).filter(Boolean);
}

/** Ringkasan mingguan mesin (7 hari terakhir), tanpa posting apa pun. */
export function mesinWeeklySummary(config, now = new Date()) {
  const since = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const history = (config.history || []).filter((h) => Date.parse(h.publishedAt) >= since);
  const runs = (config.runs || []).filter((r) => Date.parse(r.at) >= since);
  const queue = config.keywords || [];
  return {
    sejak: new Date(since).toISOString(),
    terbit: history.length,
    pilar: history.filter((h) => h.role === 'pilar').length,
    cluster: history.filter((h) => h.role === 'cluster').length,
    refresh: history.filter((h) => h.action === 'refresh').length,
    update: history.filter((h) => h.action === 'update').length,
    gagalRun: runs.filter((r) => r.status === 'error').length,
    rataQa: history.length
      ? Math.round(history.reduce((sum, h) => sum + h.qaTotal, 0) / history.length)
      : null,
    antre: queue.filter((kw) => kw.status === 'antre').length,
    artikel: history.map((h) => ({
      slug: h.slug, title: h.title, role: h.role, qaTotal: h.qaTotal,
      views: h.kinerja.views,
    })),
  };
}

const STOPWORDS = new Set(['cara', 'yang', 'dan', 'untuk', 'dengan', 'tanpa', 'agar', 'supaya', 'di', 'ke', 'dari', 'ini', 'itu', 'pada', 'adalah', 'bisa', 'lebih', 'paling', 'saat', 'ketika']);
const keywordTokens = (value) => new Set(slugify(value).split('-').filter((w) => w.length > 2 && !STOPWORDS.has(w)));

/** Cek kanibalisasi: keyword dekat artikel terbit = refresh lama. */
export function cannibalizationCheck(keyword, items) {
  const tokens = keywordTokens(keyword);
  if (!tokens.size) return null;
  let best = null;
  for (const item of items) {
    const title = text(item.title ?? item.judul).trim();
    const slug = text(item.slug).trim() || slugify(title);
    if (!title || !slug) continue;
    const other = keywordTokens(`${title} ${slug.replace(/-/g, ' ')} ${text(item.keyword)}`);
    const overlap = [...tokens].filter((w) => other.has(w)).length;
    const ratio = overlap / Math.max(1, Math.min(tokens.size, other.size));
    if (ratio >= 0.7 && (!best || ratio > best.ratio)) best = { slug, title, ratio };
  }
  return best;
}

/**
 * Cek duplikasi/plagiarisme aspek QA "duplikasi" (aturan tim
 * §2.3; perintah Amin 23 Des 2026). Deterministik server-side,
 * tidak mengandalkan skor AI semata:
 * 1) Internal — kemiripan isi draf vs artikel tayang sendiri
 *    memakai frasa 8 kata berurutan (shingle) dari teks blok isi
 *    (paragraph/bullet/numbered/checklist/quote/callout; heading
 *    dikecualikan karena kerangka SOP memang sama antar artikel).
 *    Dinilai dari persen artikel terdekat DAN persen gabungan
 *    (union semua artikel tayang) supaya jiplakan sepotong-sepotong
 *    dari banyak artikel tidak lolos; skor dari persen terbesar.
 * 2) Eksternal — frasa khas 9-16 kata dicari persis dalam tanda
 *    kutip ke mesin pencari tanpa API key (Bing RSS, cadangan
 *    DuckDuckGo HTML). Tautan luar saja BUKAN temuan: frasa wajib
 *    terverifikasi ada di judul+cuplikan hasil (lihat
 *    frasaTerverifikasi). Mesin menjawab valid tanpa hasil
 *    terverifikasi = bersih; kosong/error/captcha di semua mesin
 *    = 'tidak-terperiksa', jujur, tidak dikarang bersih.
 */

const BLOK_ISI_DUPLIKASI = new Set(['paragraph', 'bullet', 'numbered', 'checklist', 'quote', 'callout']);

/** Buang markdown/tautan/HTML, sisakan teks polos terbaca. */
const bersihkanMarkdown = (value) => text(value)
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/[*_`~>#]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const kataNormal = (value) => bersihkanMarkdown(value).toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .split(/[^a-z0-9]+/).filter(Boolean);

/** Segmen teks isi artikel [{type, text}] — heading/kartu/gambar
 *  dilewati. Artikel format lama tanpa blocks memakai `content`
 *  markdown (baris heading dilewati). */
function segmenIsiArtikel(article) {
  const row = asRow(article);
  const segmen = [];
  for (const block of Array.isArray(row.blocks) ? row.blocks : []) {
    const b = asRow(block);
    const type = text(b.type).trim().toLowerCase();
    if (!BLOK_ISI_DUPLIKASI.has(type)) continue;
    if (Array.isArray(b.items)) {
      for (const item of b.items) {
        segmen.push({ type, text: text(item && typeof item === 'object' ? item.text : item) });
      }
    } else {
      segmen.push({ type, text: text(b.text) });
    }
  }
  if (!segmen.some((s) => s.text.trim()) && text(row.content).trim()) {
    for (const line of text(row.content).split('\n')) {
      if (/^\s*#/.test(line) || /^\s*---/.test(line)) continue;
      const bersih = line
        .replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '')
        .replace(/^\s*\[.\]\s+/, '');
      if (bersih.trim()) segmen.push({ type: 'paragraph', text: bersih });
    }
  }
  return segmen
    .map((s) => ({ type: s.type, text: s.text.trim() }))
    .filter((s) => s.text);
}

/** Himpunan frasa N kata berurutan per segmen (tidak melintasi
 *  batas blok/item supaya frasa buatan batas tidak terhitung). */
function himpunanFrasa(segmen, n = 8) {
  const set = new Set();
  for (const s of segmen) {
    const kata = kataNormal(s.text);
    for (let i = 0; i + n <= kata.length; i += 1) {
      set.add(kata.slice(i, i + n).join(' '));
    }
  }
  return set;
}

/**
 * Skor duplikasi internal dari persen kemiripan frasa, interpolasi
 * linear antar titik jangkar (persen → skor):
 *   0% → 100 · 2% → 95 · 4% → 69 · 15% → 40 · 30% → 20 · 100% → 0
 * Ambang wajib: kemiripan <2% skor ≥95 (bersih), ≥4% skor <70
 * (gagal gerbang aspek, wajib revisi), ≥15% skor ≤40 (jiplakan
 * berat). Di antaranya turun mulus: 3% ≈ 82 (lolos tapi tercatat),
 * 10% ≈ 53, 25% ≈ 25.
 */
function skorDuplikasiDariPersen(persen) {
  const jangkar = [[0, 100], [2, 95], [4, 69], [15, 40], [30, 20], [100, 0]];
  const p = Math.max(0, Math.min(100, Number(persen) || 0));
  for (let i = 1; i < jangkar.length; i += 1) {
    const [p1, s1] = jangkar[i];
    if (p <= p1) {
      const [p0, s0] = jangkar[i - 1];
      return Math.round(s0 + ((s1 - s0) * (p - p0)) / (p1 - p0));
    }
  }
  return 0;
}

/**
 * Kemiripan isi draf terhadap artikel tayang sendiri.
 * persen = frasa 8 kata draf yang juga ada di artikel terdekat /
 * total frasa draf × 100. persenGabungan = frasa draf yang ada di
 * artikel tayang mana pun (union semua artikel yang diperiksa) /
 * total frasa draf × 100 — menyalin sepotong dari banyak artikel
 * berbeda tetap tertangkap walau persen per artikel kecil. Skor
 * dari persen yang lebih besar, jangkar yang sama. Artikel target
 * refresh/update (excludeSlug, dari keyword.refreshSlug)
 * dikecualikan dari keduanya supaya refresh artikel sendiri tidak
 * kena ceknya sendiri.
 * Murni + bisa diuji: tidak menyentuh jaringan/database.
 */
export function cekDuplikasiInternal(article, items, { excludeSlug = '' } = {}) {
  const frasaDraf = himpunanFrasa(segmenIsiArtikel(article));
  const hasil = {
    persen: 0,
    persenGabungan: 0,
    skor: 100,
    slugTerdekat: '',
    judulTerdekat: '',
    frasaSama: 0,
    frasaGabungan: 0,
    totalFrasa: frasaDraf.size,
    contohFrasa: [],
    artikelDiperiksa: 0,
  };
  if (!frasaDraf.size) return hasil;
  let terdekat = null;
  const frasaGabungan = new Set();
  for (const item of Array.isArray(items) ? items : []) {
    const row = asRow(item);
    // Hanya artikel tayang (aturan sama publishedItems di core).
    const tayang = row.status === 'published' || row.published === true
      || (!row.status && row.published !== false);
    if (!tayang) continue;
    const slug = text(row.slug).trim() || slugify(row.title);
    if (!slug || (excludeSlug && slug === excludeSlug)) continue;
    hasil.artikelDiperiksa += 1;
    const frasaLama = himpunanFrasa(segmenIsiArtikel(row));
    if (!frasaLama.size) continue;
    const sama = [...frasaDraf].filter((f) => frasaLama.has(f));
    for (const frasa of sama) frasaGabungan.add(frasa);
    const persen = (sama.length / frasaDraf.size) * 100;
    if (!terdekat || persen > terdekat.persen
      || (persen === terdekat.persen && sama.length > terdekat.sama.length)) {
      terdekat = { slug, judul: text(row.title ?? row.judul).trim(), persen, sama };
    }
  }
  if (terdekat && terdekat.sama.length) {
    hasil.persen = Math.round(terdekat.persen * 10) / 10;
    hasil.slugTerdekat = terdekat.slug;
    hasil.judulTerdekat = terdekat.judul;
    hasil.frasaSama = terdekat.sama.length;
    hasil.contohFrasa = terdekat.sama.slice(0, 3);
  }
  hasil.frasaGabungan = frasaGabungan.size;
  hasil.persenGabungan = Math.round((frasaGabungan.size / frasaDraf.size) * 1000) / 10;
  hasil.skor = skorDuplikasiDariPersen(Math.max(hasil.persen, hasil.persenGabungan));
  return hasil;
}

const FRASA_TEMPLATE_GENERIK = /di era digital|penting untuk diketahui|tidak dapat dipungkiri|solusi terbaik|dalam dunia bisnis|artikel ini (membahas|menjelaskan|akan)|sebagai kesimpulan|pada akhirnya|semoga bermanfaat|jangan ragu untuk/i;
const FRASA_NAMA_PRODUK_SENDIRI = /\bkasol\b|kasir\s*solo|mesin\s*kasir|kaki\s?5|kamarkos|ide\s*bisnis/i;

/**
 * Pilih 3-4 frasa khas 9-16 kata tersebar di artikel untuk
 * dicari persis ke mesin pencari: dari paragraf/quote/callout
 * (cadangan item daftar bila kurang), menghindari frasa template
 * generik, nama produk sendiri, tautan, dan kalimat miskin kata
 * isi. Kalimat utuh 9-16 kata didahulukan; bila kurang dari 3,
 * kalimat lebih panjang dari 16 kata menyumbang jendela 13 kata
 * berurutan (dalam rentang 12-14) yang tersebar sepanjang
 * kalimat itu, disaring aturan layak yang sama per jendela —
 * artikel yang semua kalimatnya panjang tidak lagi kosong.
 * Deterministik: artikel dibagi 4 rentang urutan, kandidat
 * terkaya kata isi dari tiap rentang yang diambil.
 */
export function pilihFrasaKhas(article, maks = 4) {
  const segmen = segmenIsiArtikel(article);
  const dariTipe = (tipe) => segmen
    .filter((s) => tipe.includes(s.type))
    .flatMap((s) => bersihkanMarkdown(s.text)
      .split(/(?<=[.!?])\s+/)
      .map((kalimat) => kalimat.replace(/[.!?]+$/, '').trim())
      .filter(Boolean));
  const layak = (daftar) => daftar.filter((k) => {
    const kata = k.split(/\s+/).filter(Boolean);
    if (kata.length < 9 || kata.length > 16) return false;
    if (/https?:|www\.|\.com\b|\.id\b/i.test(k)) return false;
    if (FRASA_TEMPLATE_GENERIK.test(k) || FRASA_NAMA_PRODUK_SENDIRI.test(k)) return false;
    const kataIsi = new Set(kataNormal(k).filter((w) => w.length > 3 && !STOPWORDS.has(w)));
    return kataIsi.size >= 5;
  });
  // Jendela 13 kata berurutan dari kalimat >16 kata: mulai tiap
  // 13 kata supaya tidak tumpang tindih, ditambah jendela penutup
  // di ujung kalimat bila cukup jauh dari jendela terakhir
  // (>=6 kata) supaya ekor kalimat ikut terwakili tanpa
  // menghasilkan frasa nyaris sama.
  const jendelaKalimatPanjang = (kalimat) => {
    const kata = kalimat.split(/\s+/).filter(Boolean);
    const panjangJendela = 13;
    if (kata.length <= 16) return [];
    const awalJendela = [];
    for (let awal = 0; awal + panjangJendela <= kata.length; awal += panjangJendela) {
      awalJendela.push(awal);
    }
    const awalTerakhir = kata.length - panjangJendela;
    if (awalTerakhir - awalJendela[awalJendela.length - 1] >= 6) {
      awalJendela.push(awalTerakhir);
    }
    return awalJendela.map((awal) => kata.slice(awal, awal + panjangJendela).join(' '));
  };
  // Kandidat dalam urutan artikel: kalimat utuh, dan (bila
  // diminta) jendela kalimat panjang di posisi kalimatnya.
  const kandidatDari = (daftarKalimat, sertakanJendela) => layak(daftarKalimat.flatMap((k) => {
    const jumlahKata = k.split(/\s+/).filter(Boolean).length;
    if (jumlahKata >= 9 && jumlahKata <= 16) return [k];
    return sertakanJendela ? jendelaKalimatPanjang(k) : [];
  }));
  const kalimatUtama = dariTipe(['paragraph', 'quote', 'callout']);
  let kandidat = kandidatDari(kalimatUtama, false);
  if (kandidat.length < 3) kandidat = kandidatDari(kalimatUtama, true);
  if (kandidat.length < 3) {
    kandidat = [
      ...kandidat,
      ...kandidatDari(dariTipe(['bullet', 'numbered', 'checklist']), true),
    ];
  }
  const kayaKataIsi = (k) => new Set(
    kataNormal(k).filter((w) => w.length > 3 && !STOPWORDS.has(w)),
  ).size;
  const terpilih = [];
  const sudah = new Set();
  const jumlahRentang = Math.min(maks, kandidat.length);
  for (let r = 0; r < jumlahRentang; r += 1) {
    const awal = Math.floor((r * kandidat.length) / jumlahRentang);
    const akhir = Math.floor(((r + 1) * kandidat.length) / jumlahRentang);
    const rentang = kandidat.slice(awal, Math.max(akhir, awal + 1))
      .filter((k) => !sudah.has(k.toLowerCase()))
      .sort((a, b) => kayaKataIsi(b) - kayaKataIsi(a));
    if (rentang.length) {
      terpilih.push(rentang[0]);
      sudah.add(rentang[0].toLowerCase());
    }
  }
  return terpilih;
}

const DOMAIN_MESIN_PENCARI = [
  'bing.com', 'duckduckgo.com', 'yahoo.com', 'brave.com',
  'yandex.com', 'yandex.ru', 'baidu.com', 'ecosia.org',
  'mojeek.com', 'startpage.com', 'qwant.com', 'aol.com',
  'msn.com', 'microsoft.com',
];

/** Domain sendiri + mesin pencari tidak dihitung temuan. */
function domainDiabaikan(host) {
  const h = text(host).toLowerCase();
  if (!h) return true;
  if (h === 'kasirsolo.com' || h.endsWith('.kasirsolo.com')) return true;
  if (/(^|\.)google\./.test(h)) return true;
  return DOMAIN_MESIN_PENCARI.some((d) => h === d || h.endsWith(`.${d}`));
}

const dariKodeEntitas = (n) => (Number.isFinite(n) && n >= 0 && n <= 0x10FFFF
  ? String.fromCodePoint(n) : ' ');

const decodeEntitas = (value) => text(value)
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#x([0-9a-f]+);/gi, (_, hex) => dariKodeEntitas(parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, desimal) => dariKodeEntitas(Number(desimal)))
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/**
 * Verifikasi frasa khas benar-benar ada di judul+cuplikan satu
 * hasil pencarian. Ketat: rentetan kata berurutan terpanjang
 * yang sama persis (sesudah normalisasi kata) antara frasa dan
 * judul+cuplikan harus >= 85% kata frasa, dibulatkan ke atas —
 * frasa 9 kata perlu >= 8 kata berurutan, frasa 16 kata >= 14.
 * Frasa persis penuh tentu lolos; cuplikan yang terpotong di
 * ujung masih lolos; kata yang sama tapi tersebar, potongan
 * pendek, atau topik mirip TIDAK lolos. Mesin pencari sering
 * mengembalikan hasil tak berhubungan untuk kueri frasa persis
 * (terbukti 23 Des 2026: frasa kasir menghasilkan tautan
 * tripadvisor/sixflags/wikipedia Cedar Point) — tautan luar
 * saja bukan temuan tanpa verifikasi ini.
 */
function frasaTerverifikasi(frasa, judul, cuplikan) {
  const kataFrasa = kataNormal(frasa);
  const kataHasil = kataNormal(`${decodeEntitas(judul)} ${decodeEntitas(cuplikan)}`);
  if (!kataFrasa.length || !kataHasil.length) return false;
  let terpanjang = 0;
  let sebelumnya = new Array(kataFrasa.length).fill(0);
  for (const kata of kataHasil) {
    const sekarang = new Array(kataFrasa.length).fill(0);
    for (let j = 0; j < kataFrasa.length; j += 1) {
      if (kata === kataFrasa[j]) {
        sekarang[j] = (j > 0 ? sebelumnya[j - 1] : 0) + 1;
        if (sekarang[j] > terpanjang) terpanjang = sekarang[j];
      }
    }
    sebelumnya = sekarang;
  }
  return terpanjang >= Math.ceil(kataFrasa.length * 0.85);
}

/** Saring hasil mentah [{url, judul, cuplikan}] jadi URL temuan
 *  yang sah: domain luar DAN frasa terverifikasi di
 *  judul+cuplikannya. Hasil tak berhubungan bukan temuan. */
function saringHasilEksternal(hasil, frasa) {
  const urls = [];
  for (const h of hasil) {
    let url;
    try { url = new URL(decodeEntitas(h.url).trim()); } catch { continue; }
    if (!/^https?:$/.test(url.protocol)) continue;
    if (domainDiabaikan(url.hostname)) continue;
    if (!frasaTerverifikasi(frasa, h.judul, h.cuplikan)) continue;
    if (!urls.includes(url.href)) urls.push(url.href);
  }
  return urls;
}

/** Hasil Bing RSS: <item><title>…</title><link>URL</link>
 *  <description>cuplikan</description></item>. Valid hanya bila
 *  respons memang dokumen RSS ber-channel (item kosong = mesin
 *  menjawab tidak ada hasil, tetap valid); kosong/HTML
 *  captcha/error bukan RSS = tidak valid, jatuh ke cadangan. */
function parseHasilBingRss(xml, frasa) {
  const isi = text(xml);
  if (!/<rss[\s>]/i.test(isi) || !/<channel[\s>]/i.test(isi)) {
    return { valid: false, urls: [] };
  }
  const hasil = [];
  for (const item of isi.match(/<item[\s\S]*?<\/item>/gi) || []) {
    const ambil = (tag) => {
      const cocok = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i'));
      return cocok ? cocok[1].trim() : '';
    };
    const link = ambil('link');
    if (!link) continue;
    hasil.push({ url: link, judul: ambil('title'), cuplikan: ambil('description') });
  }
  return { valid: true, urls: saringHasilEksternal(hasil, frasa) };
}

/** Hasil DuckDuckGo HTML: <a class="result__a" href="…/l/?uddg=
 *  <url ter-encode>">judul</a> diikuti result__snippet berisi
 *  cuplikan hasil itu. Valid bila ada hasil atau halaman "tidak
 *  ada hasil" eksplisit; kosong/error/captcha = tidak valid. */
function parseHasilDuckDuckGo(html, frasa) {
  const isi = text(html);
  if (/anomaly|bots use duckduckgo|complete the following challenge|id="captcha|class="[^"]*captcha/i.test(isi)) {
    return { valid: false, urls: [] };
  }
  const hasil = [];
  const pola = /<a\b([^>]*)>([\s\S]*?)<\/a>|<(\w+)\b[^>]*class=(?:"[^"]*result__snippet[^"]*"|'[^']*result__snippet[^']*')[^>]*>([\s\S]*?)<\/\3>/gi;
  for (const cocok of isi.matchAll(pola)) {
    if (cocok[3]) { // cuplikan bukan tautan (div/td result__snippet)
      if (hasil.length) hasil[hasil.length - 1].cuplikan += ` ${cocok[4]}`;
      continue;
    }
    const attrs = cocok[1];
    const kelas = (attrs.match(/class\s*=\s*"([^"]*)"/i)
      || attrs.match(/class\s*=\s*'([^']*)'/i) || [])[1] || '';
    if (/\bresult__snippet\b/.test(kelas)) {
      if (hasil.length) hasil[hasil.length - 1].cuplikan += ` ${cocok[2]}`;
      continue;
    }
    if (!/\bresult__a\b/.test(kelas)) continue;
    const hrefMentah = (attrs.match(/href\s*=\s*"([^"]*)"/i)
      || attrs.match(/href\s*=\s*'([^']*)'/i) || [])[1] || '';
    const href = decodeEntitas(hrefMentah);
    const uddg = href.match(/[?&]uddg=([^&]+)/);
    let url = '';
    if (uddg) {
      try { url = decodeURIComponent(uddg[1]); } catch { url = ''; }
    } else if (/^https?:\/\//i.test(href)) {
      url = href;
    } else if (href.startsWith('//')) {
      url = `https:${href}`;
    }
    if (url) hasil.push({ url, judul: cocok[2], cuplikan: '' });
  }
  const valid = hasil.length > 0 || /no-results|no results/i.test(isi);
  return { valid, urls: valid ? saringHasilEksternal(hasil, frasa) : [] };
}

/** Ambil satu URL mesin pencari, timeout ±8 detik per permintaan. */
async function ambilMesinPencari(url, fetchImpl) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer = null;
  try {
    return await Promise.race([
      (async () => {
        const res = await fetchImpl(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; KasolArtikelQA/1.0)',
            Accept: 'text/html,application/rss+xml,application/xml',
          },
          signal: controller ? controller.signal : undefined,
        });
        if (!res || res.ok === false || (Number(res.status) >= 400)) {
          throw new Error(`mesin pencari HTTP ${res ? res.status : 'tanpa respons'}`);
        }
        return await res.text();
      })(),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          if (controller) controller.abort();
          reject(new Error('mesin pencari timeout'));
        }, 8000);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Cari frasa khas persis (tanda kutip) ke mesin pencari tanpa
 * API key: Bing RSS dulu, DuckDuckGo HTML sebagai cadangan bila
 * Bing gagal dihubungi. Terima satu frasa atau daftar frasa.
 * Hasil: { status:'bersih'|'ketemu'|'tidak-terperiksa',
 *          temuan:[{frasa,url}], frasaDiperiksa, totalFrasa }.
 * Temuan hanya hasil luar yang frasanya terverifikasi di
 * judul+cuplikan (frasaTerverifikasi). Mesin menjawab valid
 * tapi tidak ada hasil terverifikasi = 'bersih' (hasil tak
 * berhubungan bukan temuan). 'tidak-terperiksa' bila tidak ada
 * frasa untuk dicek atau ada frasa yang semua mesinnya gagal /
 * menjawab kosong/error/captcha — tidak dikarang bersih.
 * fetchImpl bisa disuntik untuk uji mock.
 */
export async function cekFrasaEksternal(frasa, { fetchImpl = globalThis.fetch } = {}) {
  const daftar = (Array.isArray(frasa) ? frasa : [frasa])
    .map((f) => text(f).trim()).filter(Boolean);
  const hasil = {
    status: 'tidak-terperiksa', temuan: [], frasaDiperiksa: 0, totalFrasa: daftar.length,
  };
  if (!daftar.length || typeof fetchImpl !== 'function') return hasil;
  const perFrasa = await Promise.all(daftar.map(async (f) => {
    const q = encodeURIComponent(`"${f}"`);
    try {
      const xml = await ambilMesinPencari(`https://www.bing.com/search?format=rss&q=${q}`, fetchImpl);
      const parsed = parseHasilBingRss(xml, f);
      if (parsed.valid) return { frasa: f, ok: true, urls: parsed.urls };
      // Respons bukan hasil pencarian valid (kosong/captcha) -> cadangan.
    } catch { /* jatuh ke cadangan */ }
    try {
      const html = await ambilMesinPencari(`https://html.duckduckgo.com/html/?q=${q}`, fetchImpl);
      const parsed = parseHasilDuckDuckGo(html, f);
      if (parsed.valid) return { frasa: f, ok: true, urls: parsed.urls };
    } catch { /* semua mesin gagal */ }
    return { frasa: f, ok: false, urls: [] };
  }));
  for (const r of perFrasa) {
    if (r.ok) hasil.frasaDiperiksa += 1;
    for (const url of r.urls) hasil.temuan.push({ frasa: r.frasa, url });
  }
  if (hasil.temuan.length) hasil.status = 'ketemu';
  else if (hasil.frasaDiperiksa === daftar.length) hasil.status = 'bersih';
  return hasil;
}

export function normalizeKeywordQueue(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, 100).map((entry) => {
    const row = asRow(entry);
    const keyword = text(row.keyword).trim().slice(0, 200);
    if (!keyword) return null;
    return {
      id: text(row.id).trim() || `kw-${Math.random().toString(36).slice(2, 10)}`,
      keyword,
      source: row.source === 'riset' ? 'riset' : 'manual',
      status: KEYWORD_STATUSES.includes(row.status) ? row.status : 'antre',
      role: row.role === 'pilar' || row.role === 'cluster' ? row.role : null,
      parentSlug: text(row.parentSlug).trim(),
      parentTitle: text(row.parentTitle).trim(),
      brief: text(row.brief).trim().slice(0, 2000),
      score: normalizeKeywordScore(row.score),
      action: row.action === 'refresh' ? 'refresh' : 'baru',
      tone: ARTIKEL_TONES.includes(row.tone) ? row.tone : '',
      toneReason: text(row.toneReason).trim().slice(0, 300),
      sudut: row.sudut === 'lapangan' || row.sudut === 'generik' ? row.sudut : '',
      sudutReason: text(row.sudutReason).trim().slice(0, 300),
      author: text(row.author).trim().slice(0, 120),
      refreshSlug: text(row.refreshSlug).trim(),
      articleSlug: text(row.articleSlug).trim(),
      articleTitle: text(row.articleTitle).trim(),
      error: text(row.error).trim().slice(0, 500),
      qaRounds: (Array.isArray(row.qaRounds) ? row.qaRounds : []).slice(0, 3).map((round, i) => {
        const r = asRow(round);
        const rawAspects = asRow(r.aspects);
        const aspects = {};
        const aspekDiperiksa = [];
        for (const aspect of QA_ASPECTS) {
          const a = asRow(rawAspects[aspect]);
          // Aspek yang tidak ada di data putaran lama (mis.
          // duplikasi sebelum 23 Des 2026) ditandai belum
          // diperiksa dan dikeluarkan dari total/lolos putaran
          // itu — hasil lama tidak boleh berubah jadi gagal.
          if (a.belumDiperiksa === true || a.skor === null || a.skor === undefined || a.skor === ''
            || !Number.isFinite(Number(a.skor))) {
            aspects[aspect] = {
              skor: null,
              lolos: true,
              belumDiperiksa: true,
              catatan: text(a.catatan).trim().slice(0, 500)
                || 'Belum diperiksa pada putaran ini (aspek belum ada saat putaran berjalan).',
            };
            continue;
          }
          aspekDiperiksa.push(aspect);
          const skor = Math.max(0, Math.min(100, Math.round(Number(a.skor) || 0)));
          aspects[aspect] = {
            skor,
            lolos: aspect === 'fakta' ? skor >= 100 : skor >= 70,
            catatan: text(a.catatan).trim().slice(0, 500),
          };
        }
        const total = aspekDiperiksa.length
          ? Math.round(aspekDiperiksa.reduce((sum, a) => sum + aspects[a].skor, 0) / aspekDiperiksa.length)
          : 0;
        return {
          round: Number(r.round) || i + 1,
          at: text(r.at),
          total,
          lolos: aspekDiperiksa.length > 0 && total >= 85
            && aspekDiperiksa.every((a) => aspects[a].lolos),
          aspects,
          catatan: cleanList(r.catatan, 10),
        };
      }),
      createdAt: text(row.createdAt),
      updatedAt: text(row.updatedAt),
    };
  }).filter(Boolean);
}


export const SEO_COMPONENTS = ['keyword', 'kedalaman', 'internalLink', 'meta', 'keterbacaan', 'kebaruan'];

/** Penilaian SEO per slug: settings.mesin_artikel.seoAudits. */
export function normalizeSeoAudits(raw) {
  const out = {};
  for (const [slug, entry] of Object.entries(asRow(raw)).slice(0, 200)) {
    const row = asRow(entry);
    const components = {};
    for (const name of SEO_COMPONENTS) {
      const c = asRow(asRow(row.components)[name]);
      components[name] = {
        skor: Math.max(0, Math.min(100, Math.round(Number(c.skor) || 0))),
        catatan: text(c.catatan).trim().slice(0, 400),
      };
    }
    out[slug] = {
      slug,
      title: text(row.title).trim(),
      score: Math.round(SEO_COMPONENTS.reduce((sum, n) => sum + components[n].skor, 0) / SEO_COMPONENTS.length),
      components,
      findings: cleanList(row.findings, 12),
      assessedAt: text(row.assessedAt),
      provider: text(row.provider).trim(),
      model: text(row.model).trim(),
    };
  }
  return out;
}

/** Jadwal update artikel lama terpisah dari jadwal artikel baru.
 *  Bawaan mingguan Selasa (2) 08.00 WIB; enabled tetap saklar admin
 *  di Control (Mesin Artikel → Jadwal update berkala). */
export function normalizeUpdateSchedule(raw) {
  const row = asRow(raw);
  const day = Number(row.dayOfWeek);
  return {
    enabled: row.enabled === true,
    frequency: row.frequency === 'harian' ? 'harian' : 'mingguan',
    timeWib: /^\d{2}:\d{2}$/.test(text(row.timeWib)) ? text(row.timeWib) : '08:00',
    dayOfWeek: Number.isInteger(day) && day >= 0 && day <= 6 ? day : 2,
    lastRunAt: text(row.lastRunAt),
  };
}

export const UPDATE_KUOTA_PER_MINGGU = 1;
export const UPDATE_JARAK_MIN_HARI = 28;

/**
 * Update artikel lama jatuh tempo? Mingguan Selasa 08.00 WIB
 * (updateSchedule), kuota 1 update sukses per minggu (Selasa-Selasa
 * WIB), dedupe: job update hari ini (aktif/selesai/gagal) atau run
 * update hari ini = tidak membuat job kedua. Murni config+jam.
 */
export function mesinUpdateDue(config, now = new Date()) {
  if (!config.enabled) return { due: false, reason: 'Mesin Artikel nonaktif.' };
  const schedule = config.updateSchedule || normalizeUpdateSchedule(null);
  if (!schedule.enabled) return { due: false, reason: 'Jadwal update artikel lama nonaktif.' };
  const wib = wibNow(now);
  if (schedule.frequency !== 'harian' && wib.dayOfWeek !== schedule.dayOfWeek) {
    return { due: false, reason: 'Belum hari jadwal update mingguan.' };
  }
  if (wib.time < schedule.timeWib) {
    return { due: false, reason: `Belum jam jadwal update (${schedule.timeWib} WIB).` };
  }
  const jobHariIni = (config.jobs || []).some((j) => j.jenis === 'update' && j.slotDate === wib.date);
  if (jobHariIni) return { due: false, reason: 'Job update minggu ini sudah ada hari ini.', slotDate: wib.date };
  const runHariIni = (config.runs || []).some((r) => r?.role === 'update' && r?.at
    && wibNow(new Date(r.at)).date === wib.date);
  if (runHariIni) return { due: false, reason: 'Update artikel lama sudah jalan hari ini.', slotDate: wib.date };
  if (schedule.lastRunAt && wibNow(new Date(schedule.lastRunAt)).date === wib.date) {
    return { due: false, reason: 'Update artikel lama sudah jalan hari ini.', slotDate: wib.date };
  }
  // Kuota minggu: sukses update sejak hari jadwal minggu ini.
  const selisihHari = (wib.dayOfWeek - schedule.dayOfWeek + 7) % 7;
  const awalMinggu = wibNow(new Date(now.getTime() - selisihHari * 86_400_000)).date;
  const suksesMingguIni = (config.runs || []).filter((r) => r?.role === 'update'
    && r?.status === 'ok' && r?.at && wibNow(new Date(r.at)).date >= awalMinggu).length;
  if (suksesMingguIni >= UPDATE_KUOTA_PER_MINGGU) {
    return { due: false, reason: 'Kuota update artikel lama minggu ini sudah penuh.', slotDate: wib.date };
  }
  return { due: true, reason: '', slotDate: wib.date };
}

/**
 * Target update artikel lama: artikel tayang yang belum diupdate
 * >=28 hari (dateModified/updateLog terakhir), prioritas skor SEO
 * audit terendah, lalu paling lama belum disentuh. Target job update
 * aktif dilewati (dedupe). Null = tidak ada yang layak minggu ini.
 */
export function pilihTargetUpdate(items, config, now = new Date()) {
  const batas = now.getTime() - UPDATE_JARAK_MIN_HARI * 86_400_000;
  const targetAktif = new Set((config.jobs || [])
    .filter((j) => j.jenis === 'update' && (j.status === 'aktif' || j.status === 'berjalan'))
    .map((j) => j.targetSlug).filter(Boolean));
  const kandidat = (items || [])
    .filter((x) => x && (x.status === 'published' || x.published === true
      || (!x.status && x.published !== false)))
    .map((item) => {
      const slug = text(item.slug).trim() || slugify(item.title);
      const logTerakhir = Array.isArray(item.updateLog) && item.updateLog.length
        ? Date.parse(item.updateLog[item.updateLog.length - 1]?.at || '') : NaN;
      const disentuh = Math.max(
        Date.parse(item.dateModified || '') || 0,
        Number.isFinite(logTerakhir) ? logTerakhir : 0,
        Date.parse(item.date || '') || 0,
      );
      return { item, slug, disentuh, audit: config.seoAudits?.[slug] || null };
    })
    .filter((x) => x.slug && !targetAktif.has(x.slug) && x.disentuh < batas)
    .sort((a, b) => ((a.audit?.score ?? 999) - (b.audit?.score ?? 999))
      || (a.disentuh - b.disentuh));
  return kandidat[0]?.item || null;
}


export const DEFAULT_ARTIKEL_AUTHOR = 'Editorial Mesin Kasir Solo';

export const MESIN_ROLES = ['riset', 'editorial', 'qa', 'update'];

/** Model per tupoksi: config.roleModels[role] = {providerId, model};
 *  kosong = rekomendasi otomatis dari provider yang tersedia.
 *  Terjemahan dual bahasa ikut editorial (satu keluaran sejajar). */
export function normalizeRoleModels(raw) {
  const out = {};
  for (const role of MESIN_ROLES) {
    const row = asRow(asRow(raw)[role]);
    out[role] = {
      providerId: text(row.providerId).trim(),
      model: text(row.model).trim(),
    };
  }
  return out;
}

/**
 * Rekomendasi model per tupoksi dari daftar provider tersedia
 * ({id, nama, aktif, models, punyaKey} — tanpa nilai key):
 * riset cepat+analitis, editorial kualitas bahasa terbaik,
 * QA penalaran ketat, update seimbang. Provider ber-key didahulukan.
 */
export function recommendRoleModel(role, providers) {
  const candidates = [];
  for (const provider of providers || []) {
    if (provider.aktif === false) continue;
    for (const model of provider.models || []) {
      // Model gambar/video terdaftar (cover) bukan model teks:
      // jangan pernah direkomendasikan untuk riset/editorial/qa/update.
      if (isImageModel(model) || /video/i.test(String(model))) continue;
      candidates.push({ providerId: provider.id, providerName: provider.nama, model, punyaKey: provider.punyaKey === true });
    }
  }
  if (!candidates.length) return null;
  const score = (c) => {
    const m = c.model.toLowerCase();
    let s = c.punyaKey ? 1000 : 0;
    const lite = /lite|nano|mini|xs/.test(m);
    const big = /ultra|large|pro|max|550b|1t/.test(m);
    const reasoning = /reasoning|thinking|nemotron|kimi/.test(m);
    if (role === 'riset') s += lite ? 60 : 30;
    else if (role === 'editorial') s += big ? 80 : lite ? 20 : 50;
    else if (role === 'qa') s += reasoning ? 80 : big ? 60 : lite ? 25 : 45;
    else s += big ? 55 : lite ? 40 : 50; // update seimbang
    const version = Number(m.match(/(\d+)\.(\d+)/)?.[0] || 0);
    if (role === 'riset' || role === 'update') s += version * 2;
    if (role === 'editorial' && /latest/.test(m)) s += 6;
    if (role === 'qa' && !/latest|preview/.test(m)) s += 6;
    if (/preview/.test(m)) s -= 8;
    return s;
  };
  return candidates.sort((a, b) => score(b) - score(a))[0];
}

const slugify = (value) => text(value).toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120).replace(/-+$/g, '');

let blockSeq = 0;
const blockId = () => `blok-${Date.now().toString(36)}-${(blockSeq += 1).toString(36)}`;

/** Normalisasi blok keluaran model ke skema blok v1 yang aman. */
export function normalizeArtikelBlocks(raw, topic = '') {
  const blocks = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    const row = asRow(entry);
    const type = text(row.type).trim().toLowerCase();
    if (!BLOCK_TYPES.has(type)) continue;
    const block = { id: text(row.id).trim() || blockId(), type };
    if (type === 'heading') {
      block.level = Number(row.level) === 3 ? 3 : 2;
      block.text = text(row.text).trim();
      if (!block.text) continue;
    } else if (type === 'bullet' || type === 'numbered') {
      block.items = (Array.isArray(row.items) ? row.items : [])
        .map((x) => text(x && typeof x === 'object' ? x.text : x).trim()).filter(Boolean).slice(0, 20);
      if (!block.items.length) continue;
    } else if (type === 'checklist') {
      block.items = (Array.isArray(row.items) ? row.items : [])
        .map((x) => ({
          text: text(x && typeof x === 'object' ? x.text : x).trim(),
          checked: Boolean(x && typeof x === 'object' && x.checked),
        })).filter((x) => x.text).slice(0, 20);
      if (!block.items.length) continue;
    } else if (type === 'image') {
      block.src = text(row.src).trim();
      if (!/^https?:\/\//.test(block.src)) continue;
      block.alt = text(row.alt).trim().slice(0, 240);
      block.caption = text(row.caption).trim().slice(0, 300);
    } else if (type === 'product' || type === 'portfolio' || type === 'blueprint' || type === 'hardware') {
      block.ref = text(row.ref).trim();
      block.mode = text(row.mode).toLowerCase() === 'manual' && block.ref ? 'manual' : 'auto';
      if (block.mode === 'auto') block.ref = '';
    } else if (type !== 'divider') {
      block.text = text(row.text).trim();
      if (!block.text) continue;
    }
    blocks.push(block);
    if (blocks.length >= 80) break;
  }
  // Kartu terkait wajib ada di tengah: portfolio sesudah bagian SOP
  // (kira-kira tengah), product menjelang akhir (peran aplikasi).
  const ensureCard = (type, atRatio) => {
    if (blocks.some((b) => b.type === type)) return;
    const at = Math.min(blocks.length, Math.max(1, Math.floor(blocks.length * atRatio)));
    blocks.splice(at, 0, { id: blockId(), type, mode: 'auto', ref: '' });
  };
  // Kartu satu biji per HALAMAN PAGINASI artikel (definisi
  // Company: 2 subjudul per halaman untuk artikel panjang
  // >=700 kata dan >2 subjudul; selain itu satu halaman utuh),
  // jenis bergilir kontekstual sesuai pembahasan
  // halaman itu: software/hardware/portofolio. Halaman tanpa
  // konteks relevan tidak dipaksa kartu. Blueprint inline.
  const CARD_WORDS = {
    hardware: ['printer', 'scanner', 'perangkat', 'hardware', 'komputer', 'tablet', 'laci kasir', 'timbangan', 'barcode'],
    portfolio: ['portofolio', 'klien', 'instalasi', 'pemasangan', 'proyek', 'studi kasus'],
    product: ['kasir', 'aplikasi', 'software', 'sistem kasir', 'transaksi', 'stok', 'laporan penjualan', 'pos'],
  };
  // Kartu manual dari editor: susunan dibiarkan apa adanya.
  if (blocks.some((b) => ['product', 'hardware', 'portfolio'].includes(b.type))) return blocks;
  const isi = blocks.filter((b) => b.type !== 'blueprint');
  const kata = isi.reduce((n, b) => n + (b.text || (b.items || []).join(' ')).split(/\s+/).filter(Boolean).length, 0);
  const subjudul = isi.filter((b) => b.type === 'heading' && b.level !== 3).length;
  const halamanBlok = [];
  if (kata < 700 || subjudul <= 2) {
    halamanBlok.push(isi);
  } else {
    let chunk = [];
    let judulDiHalaman = 0;
    for (const b of isi) {
      if (b.type === 'heading' && b.level !== 3) {
        if (judulDiHalaman >= 2 && chunk.length) { halamanBlok.push(chunk); chunk = []; judulDiHalaman = 0; }
        judulDiHalaman += 1;
      }
      chunk.push(b);
    }
    if (chunk.length) halamanBlok.push(chunk);
  }
  const hasil = [];
  const urutan = ['product', 'hardware', 'portfolio'];
  halamanBlok.forEach((chunk, idx) => {
    hasil.push(...chunk);
    const hay = `${topic} ${chunk.map((b) => b.text || (b.items || []).join(' ')).join(' ')}`.toLowerCase();
    const skor = urutan.map((type) => ({
      type,
      n: CARD_WORDS[type].filter((w) => hay.includes(w)).length,
    })).sort((a, b) => b.n - a.n);
    const pilihan = skor[0].n >= 2 ? skor[0].type : urutan[idx % 3];
    if (skor[0].n >= 1 || idx < 3) {
      hasil.push({ id: blockId(), type: pilihan, mode: 'auto', ref: '' });
    }
  });
  return hasil;
}

export function blocksToContentText(blocks) {
  return blocks.map((b) => {
    switch (b.type) {
      case 'heading': return `${b.level === 3 ? '###' : '##'} ${b.text}`;
      case 'bullet': return b.items.map((v) => `- ${v}`).join('\n');
      case 'numbered': return b.items.map((v, i) => `${i + 1}. ${v}`).join('\n');
      case 'checklist': return b.items.map((v) => `- [${v.checked ? 'x' : ' '}] ${v.text}`).join('\n');
      case 'quote': return b.text.split('\n').map((v) => `> ${v}`).join('\n');
      case 'image': return `![${b.alt || ''}](${b.src})${b.caption ? ` ${b.caption}` : ''}`;
      case 'divider': return '---';
      case 'product':
      case 'portfolio': return '';
      case 'blueprint': return '';
      case 'hardware': return '';
      default: return b.text || '';
    }
  }).filter((part) => part.trim()).join('\n\n');
}

const TEMPLATE_SECTIONS = [
  'Pembuka pengalaman/masalah nyata: 2 paragraf tanpa heading (pengalaman pahit/masalah pembaca, lalu janji artikel + buat siapa + tujuan akhir)',
  'Kenapa masalah sering tidak ketahuan: heading level 2 + 2 paragraf',
  'Celah/pola paling sering dipakai: heading level 2 + paragraf + bullet 4-6 item format "Nama pola: penjelasan" + paragraf pola umum',
  'Aturan dasar yang wajib jalan: heading level 2 + numbered aturan beserta alasannya',
  'SOP langkah demi langkah: heading level 2 + paragraf konteks + checklist urutan langkah + callout prinsip kunci',
  'Titik paling berbahaya/pengecualian: heading level 2 + 2-3 paragraf risiko + batas kewenangan + cara memeriksa berkala',
  'Pasangan wajib/pendukung: heading level 2 + 2 paragraf + jadwal realistis',
  'Peran aplikasi Kasir Solo: heading level 2 + 2 paragraf fitur yang perlu dipastikan + kaitan ekosistem, jujur tanpa klaim karangan',
  'Budaya/sisi manusia: heading level 2 + 2 paragraf cara menjelaskan ke tim + jalan keluar manusiawi',
  'Kesimpulan: heading "Kesimpulan" + 2 paragraf ringkasan + langkah konkret mulai minggu ini + CTA halus di kalimat terakhir',
];

export function artikelPrompt({ topic, category, existingTitles = [], extraPrompt = '' }) {
  const system = [
    'Kamu penulis artikel Wawasan PT Mesin Kasir Solo untuk pemilik warung, toko, kafe, dan ritel Indonesia.',
    'Tulis Bahasa Indonesia yang hangat, konkret, dan praktis. Tanpa klaim karangan: jangan mengarang nama produk, harga, diskon, testimoni, klien, statistik, atau janji penghasilan.',
    'Keluaran HANYA JSON valid tanpa pagar kode dan tanpa kalimat pembuka.',
  ].join(' ');
  const prompt = [
    `Topik artikel: ${topic || 'pilih topik operasional kasir/usaha yang paling berguna dan belum dibahas'}`,
    category ? `Kategori: ${category}` : 'Kategori: pilih satu label singkat yang pas (mis. Panduan, SOP, Operasional).',
    existingTitles.length
      ? `Judul artikel yang sudah ada (jangan mengulang topik/judul ini): ${existingTitles.slice(0, 40).join(' | ')}`
      : '',
    extraPrompt ? `Arahan tambahan admin: ${text(extraPrompt).slice(0, 2000)}` : '',
    '',
    'Ikuti kerangka baku 10 bagian ini persis urutannya:',
    ...TEMPLATE_SECTIONS.map((s, i) => `${i + 1}. ${s}`),
    '',
    'Skema keluaran JSON:',
    '{"title":"Topik: Manfaat/Masalah yang Ditutup","excerpt":"2-3 kalimat ringkasan janji artikel","category":"satu label","tags":["±5 tag"],"blocks":[{"type":"paragraph","text":"..."},{"type":"heading","level":2,"text":"..."},{"type":"bullet","items":["..."]},{"type":"numbered","items":["..."]},{"type":"checklist","items":[{"text":"...","checked":false}]},{"type":"callout","text":"..."},{"type":"quote","text":"..."}]}',
    'Aturan blok: hanya type paragraph/heading/bullet/numbered/checklist/quote/callout/divider. Jangan membuat blok image/product/portfolio/blueprint/hardware — kartu terkait disisipkan sistem. Inline boleh **tebal**, *miring*, dan tautan internal [teks](/artikel/slug) hanya ke artikel yang sudah ada di daftar judul. Panjang total sekitar 900-1400 kata.',
  ].filter(Boolean).join('\n');
  return { system, prompt };
}

/** Ambil objek JSON artikel dari balasan model. */
export function extractArtikelJson(raw) {
  const source = text(raw).trim();
  const candidates = [];
  const fence = source.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) candidates.push(fence[1]);
  candidates.push(source);
  const brace = source.match(/\{[\s\S]*\}/);
  if (brace) candidates.push(brace[0]);
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch { /* coba kandidat lain */ }
  }
  return null;
}

const wibNow = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short',
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`,
    dayOfWeek: days[get('weekday')] ?? 1,
  };
};

/**
 * Jadwal run tunggal jatuh tempo? (enabled + hari/jam WIB +
 * sukses artikel baru cluster/pilar hari ini belum mencapai
 * kuota total jumlahPerHari). Sukses dihitung dari semua jejak
 * (runs/lastRun/job selesai/history), bukan lastRun saja:
 * sukses yang tertimpa error sesudahnya tidak membuka run
 * kedua hari yang sama.
 */
export function mesinArtikelDue(config, now = new Date()) {
  if (!config.enabled) return { due: false, reason: 'Mesin Artikel nonaktif.' };
  const wib = wibNow(now);
  // Senin khusus pilar lewat slot pilar 09.00; jalur run tunggal
  // terjadwal tidak boleh menyelipkan artikel kedua Senin.
  if (wib.dayOfWeek === 1) {
    return { due: false, reason: 'Senin khusus pilar; artikel Senin jalan lewat slot pilar 09.00 WIB.' };
  }
  if (config.frequency === 'mingguan' && wib.dayOfWeek !== config.dayOfWeek) {
    return { due: false, reason: 'Belum hari jadwal mingguan.' };
  }
  if (wib.time < config.timeWib) return { due: false, reason: `Belum jam jadwal (${config.timeWib} WIB).` };
  const suksesHariIni = hitungSuksesArtikelBaruHariIni(config, now);
  const kuota = config.jumlahPerHari || 1;
  if (suksesHariIni >= kuota) {
    return {
      due: false, suksesHariIni,
      reason: `Kuota ${kuota} artikel baru hari ini sudah penuh (${suksesHariIni} sukses cluster/pilar).`,
    };
  }
  return { due: true, reason: '', suksesHariIni };
}

/**
 * Slot record untuk jalur legacy run/run-batch yang tidak
 * membawa slot cron: slot diminta pemanggil bila valid, pilar
 * slot 4, cluster mengikuti jam WIB terdekat yang sudah lewat
 * (07/12/17). Record sukses legacy wajib menulis role+slot
 * supaya terhitung kuota total dan dedupe slot jalur tahap.
 */
export function slotRunLegacy(role, now = new Date(), slotDiminta = 0) {
  const slot = Math.min(4, Math.max(0, Number(slotDiminta) || 0));
  if (slot) return slot;
  if (role === 'pilar') return 4;
  const jam = wibNow(now).time;
  return jam < '12:00' ? 1 : jam < '17:00' ? 2 : 3;
}

/**
 * Jatuh tempo batch cron: enabled + hari jadwal + kuota total
 * artikel baru sukses hari ini (jumlahPerHari, maks 3,
 * cluster+pilar, semua jejak sukses) belum penuh + slot cron
 * yang sama belum sukses hari ini (anti dobel saat
 * retry/drift). Senin cluster ditiadakan: batch non-pilar
 * Senin tidak jatuh tempo.
 */
export function mesinBatchDue(config, now = new Date(), slot = 0, peran = '') {
  if (!config.enabled) return { due: false, reason: 'Mesin Artikel nonaktif.' };
  const wib = wibNow(now);
  if (config.frequency === 'mingguan' && wib.dayOfWeek !== config.dayOfWeek) {
    return { due: false, reason: 'Belum hari jadwal mingguan.' };
  }
  if (wib.dayOfWeek === 1 && peran !== 'pilar') {
    return { due: false, reason: 'Senin khusus pilar; cluster Senin ditiadakan.' };
  }
  const suksesHariIni = daftarSuksesArtikelBaru(config, wib.date);
  if (peran === 'pilar') {
    // Pilar 1x/minggu (Senin-Senin WIB): hitung sukses pilar
    // sejak Senin minggu ini dari semua jejak sukses.
    const senin = new Date(now.getTime() - ((wib.dayOfWeek + 6) % 7) * 86_400_000);
    const tanggalSenin = wibNow(senin).date;
    const pilarMingguIni = daftarSuksesArtikelBaru(config, tanggalSenin, wib.date)
      .filter((e) => e.role === 'pilar');
    if (pilarMingguIni.length >= (config.pilarPerMinggu ?? 1)) {
      return { due: false, reason: 'Kuota pilar minggu ini sudah penuh.' };
    }
    // Di luar Senin, pilar batch tunduk kuota total hari itu;
    // Senin pilar tetap jalan walau cluster telanjur tayang.
    if (wib.dayOfWeek !== 1 && suksesHariIni.length >= (config.jumlahPerHari || 1)) {
      return { due: false, reason: `Kuota ${config.jumlahPerHari || 1} artikel hari ini sudah penuh.` };
    }
    return { due: true, reason: '', suksesHariIni: suksesHariIni.length };
  }
  if (slot && suksesHariIni.some((e) => Number(e.slot) === Number(slot))) {
    return { due: false, reason: `Slot cron ${slot} sudah jalan hari ini.` };
  }
  // Kuota total artikel baru hari ini, bukan per peran: pilar
  // sisa yang tayang hari ini ikut menghabiskan kuota cluster.
  if (suksesHariIni.length >= (config.jumlahPerHari || 1)) {
    return { due: false, reason: `Kuota ${config.jumlahPerHari || 1} artikel hari ini sudah penuh.` };
  }
  return { due: true, reason: '', suksesHariIni: suksesHariIni.length };
}

/**
 * Dual bahasa penuh: en.blocks sejajar persis blocks Indonesia —
 * id/type/level/ref/mode dipaksa sama per urutan, teks/item dari
 * versi Inggris. Blok Inggris yang hilang dibiarkan kosong agar
 * QA teknis menggagalkannya, bukan ditambal diam-diam.
 */
export function alignEnBlocks(idBlocks, enRaw) {
  // Kartu product/portfolio disisipkan sistem ke blocks ID; versi
  // Inggris boleh menyertakannya atau tidak — blok non-kartu
  // dipasangkan berurutan, kartu selalu sejajar otomatis.
  const enNonCard = (Array.isArray(enRaw) ? enRaw : [])
    .filter((b) => !['product', 'portfolio', 'blueprint', 'hardware'].includes(text(asRow(b).type)));
  let cursor = 0;
  return (idBlocks || []).map((block) => {
    const en = ['product', 'portfolio', 'blueprint', 'hardware'].includes(block.type)
      ? {} : asRow(enNonCard[cursor++]);
    const aligned = { id: block.id, type: block.type };
    if (block.type === 'heading') aligned.level = block.level || 2;
    if (block.type === 'product' || block.type === 'portfolio' || block.type === 'blueprint' || block.type === 'hardware') {
      aligned.mode = block.mode || 'auto';
      aligned.ref = block.ref || '';
      return aligned;
    }
    if (block.type === 'bullet' || block.type === 'numbered') {
      aligned.items = (Array.isArray(en.items) ? en.items : [])
        .map((x) => text(x && typeof x === 'object' ? x.text : x).trim()).filter(Boolean);
      return aligned;
    }
    if (block.type === 'checklist') {
      aligned.items = (Array.isArray(en.items) ? en.items : [])
        .map((x, j) => ({
          text: text(x && typeof x === 'object' ? x.text : x).trim(),
          checked: Boolean(block.items?.[j]?.checked),
        })).filter((x) => x.text);
      return aligned;
    }
    if (block.type === 'image') {
      aligned.src = block.src;
      aligned.alt = text(en.alt).trim().slice(0, 240);
      aligned.caption = text(en.caption).trim().slice(0, 300);
      return aligned;
    }
    if (block.type !== 'divider') aligned.text = text(en.text).trim();
    return aligned;
  });
}

/** EN sejajar? Semua blok teks/list Inggris terisi sesuai ID-nya. */
export function enBlocksAligned(idBlocks, enBlocks) {
  if (!Array.isArray(enBlocks) || enBlocks.length !== (idBlocks || []).length) return false;
  return (idBlocks || []).every((block, i) => {
    const en = enBlocks[i];
    if (!en || en.id !== block.id || en.type !== block.type) return false;
    if (['paragraph', 'heading', 'quote', 'callout'].includes(block.type)) return Boolean(text(en.text).trim());
    if (['bullet', 'numbered', 'checklist'].includes(block.type)) {
      return Array.isArray(en.items) && en.items.length >= (block.items?.length || 0)
        && en.items.every((x) => text(x && typeof x === 'object' ? x.text : x).trim());
    }
    return true;
  });
}

export function makeAiArtikelCore({ supabaseUrl, serviceKey }) {
  const base = text(supabaseUrl).replace(/\/$/, '');
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };
  const rest = async (path, init = {}) => {
    const res = await fetch(`${base}/rest/v1${path}`, {
      ...init,
      headers: { ...headers, ...(init.headers || {}) },
      signal: AbortSignal.timeout(20_000),
    });
    const raw = await res.text();
    let json = null;
    try { json = raw ? JSON.parse(raw) : null; } catch { /* abaikan */ }
    if (!res.ok) throw new Error(`Supabase HTTP ${res.status}: ${raw.slice(0, 200)}`);
    return json;
  };

  const loadConfig = async () => {
    const rows = await rest(`/settings?key=eq.${MESIN_ARTIKEL_SETTING_KEY}&select=value&limit=1`);
    return normalizeMesinArtikelConfig(rows?.[0]?.value);
  };
  const tokenRevisi = () => `rev-${Date.now().toString(36)}-${globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID() : Math.random().toString(36).slice(2, 12)}`;
  const saveConfig = async (config) => {
    // Tiap simpan mengganti token revisi: invocation lain yang
    // masih memegang token lama akan gagal CAS di bawah,
    // bukan menimpa config yang lebih baru diam-diam.
    config.revisiConfig = tokenRevisi();
    await rest('/settings?on_conflict=key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ key: MESIN_ARTIKEL_SETTING_KEY, value: config }]),
    });
    return config;
  };
  /**
   * Simpan config hanya bila revisiConfig di server masih sama
   * dengan yang dibaca invocation ini (compare-and-swap satu
   * baris settings, atomik di Postgres): PATCH bersyarat
   * value->>revisiConfig. True = tersimpan; false = config
   * sudah berubah oleh invocation lain (mis. job sudah dibuat/
   * diklaim di sana) — pemanggil wajib melewati gilirannya,
   * bukan menjalankan tahap dobel. Baris settings belum ada
   * sama sekali: INSERT biasa, yang kalah race kena konflik
   * kunci dan menerima false.
   */
  const simpanConfigCas = async (config) => {
    const diharapkan = text(config.revisiConfig).trim();
    const revisiBaru = tokenRevisi();
    const kandidat = { ...config, revisiConfig: revisiBaru };
    const filter = diharapkan
      ? `${encodeURIComponent('value->>revisiConfig')}=eq.${encodeURIComponent(diharapkan)}`
      : `${encodeURIComponent('value->>revisiConfig')}=is.null`;
    const rows = await rest(`/settings?key=eq.${MESIN_ARTIKEL_SETTING_KEY}&${filter}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ value: kandidat }),
    });
    if (Array.isArray(rows) && rows.length) {
      config.revisiConfig = revisiBaru;
      return true;
    }
    if (diharapkan) return false;
    try {
      await rest('/settings', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify([{ key: MESIN_ARTIKEL_SETTING_KEY, value: kandidat }]),
      });
      config.revisiConfig = revisiBaru;
      return true;
    } catch (e) {
      if (text(e?.message).includes('HTTP 409')) return false;
      throw e;
    }
  };
  const recordRun = async (config, run) => {
    const next = { ...config, lastRun: run, runs: [run, ...(config.runs || [])].slice(0, 30) };
    // Gagal simpan catatan run tidak boleh ditelan diam-diam:
    // coba sekali lagi (gangguan sesaat), sesudah itu error
    // jujur ke pemanggil. Kuota hari itu tetap terhitung dari
    // jejak job selesai/history walau catatan ini hilang.
    let errorTerakhir = null;
    for (let percobaan = 0; percobaan < 2; percobaan += 1) {
      try {
        await saveConfig(next);
        return next;
      } catch (e) {
        errorTerakhir = e;
        if (percobaan === 0) await new Promise((r) => { setTimeout(r, 400); });
      }
    }
    const konteks = run.status === 'ok' && run.articleSlug
      ? ` Artikel /artikel/${run.articleSlug} sudah tayang; jangan jalankan ulang sebelum memeriksa status dan kuota hari ini.`
      : '';
    throw new Error(`Catatan run mesin artikel gagal disimpan sesudah 2 percobaan: ${text(errorTerakhir?.message || errorTerakhir).slice(0, 250)}.${konteks}${run.error ? ` Error run asal: ${text(run.error).slice(0, 200)}` : ''}`);
  };

  const loadArtikel = async () => {
    const rows = await rest('/site_content?key=eq.artikel&select=value&limit=1');
    const value = rows?.[0]?.value;
    const raw = Array.isArray(value) ? { items: value } : asRow(value);
    const items = (Array.isArray(raw.items) ? raw.items : [])
      .filter((x) => x && typeof x === 'object');
    return { content: { ...raw, items }, items };
  };

  /** Katalog blueprint Ide Bisnis relevan sebagai materi narasi. */
  const loadBlueprintContext = async (keywordText = '') => {
    const rows = await rest('/site_content?key=eq.ide_bisnis_catalog&select=value&limit=1').catch(() => []);
    const list = (Array.isArray(rows?.[0]?.value) ? rows[0].value : [])
      .filter((x) => x && typeof x === 'object' && x.visible !== false && x.active !== false);
    const words = new Set(text(keywordText).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3));
    const scored = list.map((b) => {
      const hay = `${text(b.name)} ${text(b.category)} ${text(b.description)}`.toLowerCase();
      let score = 0;
      for (const w of words) if (hay.includes(w)) score += 1;
      return { b, score };
    }).sort((a, b2) => b2.score - a.score);
    return scored.slice(0, 8).map(({ b }) =>
      `${text(b.name)} [slug:${text(b.slug) || text(b.key)}] (${text(b.category)}${text(b.modalLabel) ? `, modal ${text(b.modalLabel)}` : ''}${b.chapterCount ? `, ${b.chapterCount} bab` : ''})`).join(' | ');
  };

  /** Katalog produk Kasol terbaru tiap run — tanpa cache/dokumen. */
  const loadProductContext = async (keywordText = '') => {
    const rows = await rest('/products?select=name,app_type,tagline,description,price_label,status,visible,active&status=eq.live&visible=eq.true&active=eq.true&limit=100').catch(() => []);
    const list = (Array.isArray(rows) ? rows : [])
      .filter((x) => x && typeof x === 'object' && text(x.status).toLowerCase() === 'live' && x.visible === true && x.active === true);
    const words = new Set(text(keywordText).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3));
    const scored = list.map((prod) => {
      const hay = `${text(prod.name)} ${text(prod.tagline)} ${text(prod.description)}`.toLowerCase();
      let score = 0;
      for (const w of words) if (hay.includes(w)) score += 1;
      return { prod, score };
    }).sort((a, b) => b.score - a.score);
    return scored.slice(0, 10).map(({ prod }) =>
      `${text(prod.name)}${text(prod.price_label) ? ` (${text(prod.price_label)})` : ''}${text(prod.tagline) ? ` — ${text(prod.tagline)}` : ''}`).join(' | ');
  };

  const loadProviderChoices = async () => {
    const rows = await rest('/settings?key=eq.ai_providers&select=value&limit=1').catch(() => []);
    const list = Array.isArray(rows?.[0]?.value) ? rows[0].value : [];
    return list.filter((x) => x && typeof x === 'object').map((x) => ({
      id: text(x.id), nama: text(x.nama), aktif: x.aktif !== false,
      models: (Array.isArray(x.models) ? x.models : []).map(text).filter(Boolean),
      // Model gambar terdaftar di settings + registry terbukti
      // (agnes-image-2.5-flash / gemini-2.5-flash-image native);
      // status saja, tanpa nilai key.
      imageModels: imageModelsOf(x),
      imageModelsTerdaftar: (Array.isArray(x.models) ? x.models : []).map(text).filter(isImageModel),
      punyaKey: (Array.isArray(x.apiKeys) && x.apiKeys.some((k) => text(k?.key ?? k).trim()))
        || Boolean(text(x.apiKey).trim()),
    }));
  };

  const callAi = async (config, body, { system, prompt, temperature = 0.7, maxTokens = 6000, role = 'editorial' }) => {
    const roleChoice = config.roleModels?.[role] || {};
    let providerId = text(body.providerId).trim() || roleChoice.providerId || config.providerId || '';
    let modelId = text(body.model).trim() || roleChoice.model || config.model || '';
    if (!providerId && !modelId) {
      const recommended = recommendRoleModel(role, await loadProviderChoices());
      if (recommended) { providerId = recommended.providerId; modelId = recommended.model; }
    }
    const out = await chatOnce({
    supabaseUrl: base,
    serviceKey,
    providerId: providerId || undefined,
    modelId: modelId || undefined,
    system,
    prompt,
    temperature,
    maxTokens,
    timeoutMs: Math.min(120_000, Math.max(10_000, Number(body.__timeoutMs) || 120_000)),
    });
    return { ...out, role, requestedProviderId: providerId, requestedModel: modelId };
  };

  const aiFailure = (out, stage) => ({
    ok: false,
    stage,
    error: out.error || 'provider_error',
    message: `Tahap ${stage}: ${text(out.message).slice(0, 350) || 'semua provider AI gagal menjawab.'}`,
    attempts: (out.attempts || []).map((a) => ({
      provider: a.provider, ok: a.ok, error: a.error, status: a.status ?? null,
    })),
  });

  const updateKeyword = async (config, id, patch) => {
    config.keywords = (config.keywords || []).map((kw) => (kw.id === id
      ? { ...kw, ...patch, updatedAt: new Date().toISOString() }
      : kw));
    await saveConfig(config).catch(() => null);
    return config.keywords.find((kw) => kw.id === id);
  };

  /** Tahap 1 — Agent Riset Kata Kunci: usulkan keyword potensial. */
  const risetKeywords = async (config, body, items) => {
    const existing = items.map((x) => text(x.title ?? x.judul).trim()).filter(Boolean);
    const queued = (config.keywords || []).map((kw) => kw.keyword);
    const out = await callAi(config, body, {
      role: 'riset',
      temperature: 0.8,
      maxTokens: 2000,
      system: 'Kamu Agent Riset Kata Kunci PT Mesin Kasir Solo. Usulkan kata kunci yang dicari pemilik usaha Indonesia — TIDAK harus berkaitan produk Kasol. Wilayah luas: usaha/UMKM, keuangan, karyawan, lokasi, promo, teknologi usaha, topik trending pemilik usaha. Keluaran HANYA JSON valid tanpa pagar kode.',
      prompt: [
        config.categories.length ? `Kategori prioritas: ${config.categories.join(', ')}` : '',
        config.topics.length ? `Topik prioritas admin: ${config.topics.join(' | ')}` : '',
        existing.length ? `Artikel sudah ada (jangan mengulang): ${existing.slice(0, 40).join(' | ')}` : '',
        queued.length ? `Sudah di antrean (jangan mengulang): ${queued.join(' | ')}` : '',
        (config.history || []).length
          ? `Riwayat artikel mesin (umpan balik: dahulukan sudut yang terbukti, hindari pengulangan): ${config.history.slice(0, 15).map((h) => `${h.title} [${h.role}, QA ${h.qaTotal}${h.kinerja.views !== null ? `, ${h.kinerja.views} tayangan` : ''}]`).join(' | ')}`
          : '',
        body.peran === 'pilar'
          ? 'PERAN WAJIB RUN INI: PILAR. Semua usulan role="pilar", parentSlug kosong: topik besar induk yang belum ada artikelnya, berpotensi jadi induk banyak cluster.'
          : body.peran === 'cluster'
            ? 'PERAN WAJIB RUN INI: CLUSTER. Semua usulan role="cluster" turunan spesifik, parentSlug WAJIB slug artikel pilar yang sudah ada dari daftar artikel; jangan usulkan pilar baru.'
            : '',
        'Usulkan 5 kata kunci potensial: prioritas volume pencarian terbesar dengan persaingan rendah/medium, termasuk topik trending pemilik usaha dan topik membuka usaha dari katalog blueprint Ide Bisnis (46 blueprint: kuliner, jasa, ritel, dll) sebagai materi improvisasi konten. Utamakan cluster rutin (turunan spesifik menaut pilar yang sudah ada), pilar baru hanya bila topik besarnya belum ada — kira-kira 4 cluster : 1 pilar.',
        'Skor transparan 0-100 per komponen: volume (besar pencarian), persaingan (100 = persaingan paling rendah/mudah menang), tren (sedang naik), jembatanProduk (seberapa alami topik dijembatani ke produk Kasol sebagai alat). Skor volume/tren adalah ESTIMASI AI beralasan — dilarang mengarang angka volume pencarian; tulis alasannya.',
        'Tentukan sudut tiap usulan secara jujur: "lapangan" HANYA bila sudutnya pengalaman lapangan nyata (pasang/instalasi/training/kunjungan/kejadian di tempat klien) — artikel itu atas nama Amin Maghfuri; panduan/cara/hitungan/topik umum = "generik" atas nama tim. Jangan mengarang pengalaman lapangan untuk topik generik.',
        'Skema: {"keywords":[{"keyword":"...","role":"pilar|cluster","parentSlug":"slug artikel induk atau kosong","brief":"sudut bahasan + maksud pencarian pembaca, 1-2 kalimat","sudut":"lapangan|generik","sudutReason":"alasan klasifikasi sudut, 1 kalimat","score":{"volume":0,"persaingan":0,"tren":0,"jembatanProduk":0,"alasan":"..."}}]}',
      ].filter(Boolean).join('\n'),
    });
    if (!out.ok) return aiFailure(out, 'riset');
    const parsed = extractArtikelJson(out.text);
    const list = (Array.isArray(parsed?.keywords) ? parsed.keywords : [])
      .map((entry) => {
        const row = asRow(entry);
        return {
          keyword: text(row.keyword).trim().slice(0, 200),
          role: body.peran === 'pilar' || body.peran === 'cluster'
            ? body.peran
            : row.role === 'cluster' ? 'cluster' : 'pilar',
          parentSlug: text(row.parentSlug).trim(),
          brief: text(row.brief).trim().slice(0, 2000),
          ...classifyArtikelAuthor({
            keyword: text(row.keyword).trim(), brief: text(row.brief).trim(),
            sudut: text(row.sudut).trim(), sudutReason: text(row.sudutReason).trim(),
          }),
      score: normalizeKeywordScore(row.score),
      action: row.action === 'refresh' ? 'refresh' : 'baru',
      tone: ARTIKEL_TONES.includes(row.tone) ? row.tone : '',
      toneReason: text(row.toneReason).trim().slice(0, 300),
      refreshSlug: text(row.refreshSlug).trim(),
        };
      })
      .filter((entry) => entry.keyword
        && !queued.some((q) => q.toLowerCase() === entry.keyword.toLowerCase()))
      .slice(0, 5);
    if (!list.length) {
      return { ok: false, stage: 'riset', error: 'invalid_output', message: 'Tahap riset: usulan kata kunci kosong/tidak valid; tidak tayang.' };
    }
    const now = new Date().toISOString();
    const added = list.map((entry) => {
      const cannibal = cannibalizationCheck(entry.keyword, items);
      return {
      id: `kw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      keyword: entry.keyword,
      source: 'riset',
      status: 'antre',
      role: entry.role,
      parentSlug: entry.parentSlug,
      parentTitle: '',
      brief: entry.brief,
      sudut: entry.sudut, sudutReason: entry.sudutReason, author: entry.author,
      score: entry.score,
      action: cannibal ? 'refresh' : 'baru',
      refreshSlug: cannibal?.slug || '',
      articleSlug: '', articleTitle: '', error: '', qaRounds: [],
      createdAt: now, updatedAt: now,
      };
    });
    config.keywords = [...(config.keywords || []), ...added];
    await saveConfig(config).catch(() => null);
    return { ok: true, added, provider: out.provider, model: out.model };
  };

  /** Tahap 2 — Copywriting & Editorial: tentukan pilar/cluster, tulis/revisi artikel. */
  const editorialGenerate = async (config, body, keyword, items, revision = null) => {
    const runCount = (config.runs || []).filter((r) => r.status === 'ok').length;
    const category = text(body.category).trim()
      || (config.categories.length ? config.categories[runCount % config.categories.length] : '');
    const existing = items.map((x) => ({
      slug: text(x.slug).trim() || slugify(x.title),
      title: text(x.title ?? x.judul).trim(),
      role: text(x.role).trim(), parentSlug: text(x.parentSlug).trim(),
    })).filter((x) => x.title);
    const { system, prompt } = artikelPrompt({
      topic: keyword.keyword,
      category,
      existingTitles: existing.map((x) => x.title),
      extraPrompt: [
        keyword.brief ? `Brief riset: ${keyword.brief}` : '',
        body.peran === 'pilar' || body.peran === 'cluster'
          ? `PERAN WAJIB RUN INI: ${body.peran.toUpperCase()}. Field role keluaran wajib "${body.peran}"${body.peran === 'cluster' ? ', parentSlug wajib slug pilar yang sudah ada dan isi artikel wajib menaut ke pilar induk itu' : ', parentSlug kosong, bahas topik besar sebagai induk cluster berikutnya'}.`
          : keyword.role ? `Peran dari riset: ${keyword.role}${keyword.parentSlug ? `, induk /artikel/${keyword.parentSlug}` : ''}. Pertahankan kecuali jelas keliru.` : '',
        'Tentukan peran artikel: "pilar" (topik besar, lebih dalam 1400-2000 kata) atau "cluster" (turunan spesifik rutin, 800-1200 kata). Peta internal link wajib: cluster menaut ke pilar induknya [teks](/artikel/parentSlug) dan boleh ke cluster saudara seinduk; pilar menaut ke cluster-cluster anaknya yang sudah ada dari daftar berikut. Bila cluster, parentSlug wajib slug artikel pilar yang sudah ada.',
        keyword.action === 'refresh' && keyword.refreshSlug
          ? `Ini REFRESH artikel lama /artikel/${keyword.refreshSlug} (kanibalisasi terdeteksi): tulis ulang lebih baik dan mutakhir, pertahankan topik dan alamatnya, jangan membuat artikel saingan.`
          : '',
        existing.length ? `Artikel yang sudah ada (slug — judul): ${existing.slice(0, 40).map((x) => `${x.slug} — ${x.title}`).join(' | ')}` : 'Belum ada artikel lain; artikel ini menjadi pilar.',
        text(body.prompt).trim(),
        await loadProductContext(keyword.keyword).then((ctx) => ctx
          ? `Katalog produk Kasol TERBARU dari Supabase run ini (hanya live+visible+active; harga/status dari data ini saja, jangan pakai ingatan/dokumen lama): ${ctx}`
          : ''),
        await loadBlueprintContext(keyword.keyword).then((ctx) => ctx
          ? `Blueprint Ide Bisnis relevan (materi narasi, pakai modal/bab dari data ini saja, jangan mengarang): ${ctx}. Sebut 2-4 blueprint relevan secara alami tersebar di narasi dengan TAUTAN INLINE markdown ke halaman blueprint-nya: [nama blueprint](https://idebisnis.kasirsolo.com/blueprint/<slug>/) memakai slug persis dari daftar ini — bukan cuma kartu. Pembaca yang mau membuka usaha itu diarahkan lewat tautan itu, bukan iklan paksa. Blueprint BUKAN kartu — hanya tautan inline; kartu sisipan sistem hanya produk software 1, hardware 1, portofolio 1.`
          : ''),
      ].filter(Boolean).join('\n'),
    });
    const revisionPrompt = revision
      ? [
        '',
        'REVISI dari catatan Agent QA putaran sebelumnya — perbaiki SEMUA catatan ini, pertahankan yang sudah baik:',
        ...revision.catatan.map((note) => `- ${note}`),
        ...QA_ASPECTS.filter((a) => !revision.aspects[a].lolos)
          .map((a) => `- Aspek ${a}: ${revision.aspects[a].catatan}`),
        '',
        `Artikel sebelumnya (JSON): ${JSON.stringify(revision.article).slice(0, 12000)}`,
      ].join('\n')
      : '';
    const suggested = suggestArtikelTone(keyword.keyword, keyword.role || '');
    const out = await callAi(config, body, {
      role: body.__role === 'update' ? 'update' : 'editorial',
      system: `${system} Kamu tahap Copywriting & Editorial dalam tim Mesin Artikel. Bahasa street smart ala pemilik usaha berpengalaman di lapangan: profesional, lugas, paham realita warung/toko/kafe, tidak menggurui.`,
      prompt: `${prompt}
Nada artikel TIDAK diacak — pilih dari konteksnya (topik, maksud pencarian pembaca, berat masalah, pilar/cluster): santai | serius | tegas lapangan | bercerita | to-the-point. Pemetaan contoh: risiko uang/karyawan → tegas lapangan; pemula → santai; hitungan/modal/pajak → serius atau to-the-point; kisah usaha → bercerita; cluster spesifik → to-the-point. Saran awal sistem: ${suggested.tone} (${suggested.toneReason}) — pakai itu kecuali konteksnya jelas menuntut lain. Nada terpilih konsisten dari awal sampai akhir, dan kembalikan alasannya. Tambahkan field "tone" dan "toneReason" di JSON keluaran.
DUAL BAHASA PENUH wajib: field "en" berisi {title,excerpt,category,tags,blocks} — en.blocks sejajar persis blocks Indonesia: jumlah, urutan, dan type sama, teks/item diterjemahkan alami ke Bahasa Inggris (bukan terjemahan kaku kata per kata), blok kartu product/hardware/portfolio ikut di posisi yang sama.
Jembatan produk wajib alami: jawab topiknya dulu sampai pembaca dapat manfaat, baru produk Kasol masuk sebagai alat menyelesaikan masalah di bagian peran aplikasi + kartu terkait + internal link. Bukan iklan paksa, jangan memaksa produk di topik yang tidak nyambung, jangan mengarang fitur/harga.
Tulis seperti manusia berpengalaman, bukan pola khas AI. DILARANG: pembuka generik ("Di era digital ini", "Penting untuk diketahui"), frasa klise ("tidak dapat dipungkiri", "solusi terbaik", "dalam dunia bisnis yang kompetitif"), daftar yang terlalu simetris, paragraf seragam panjangnya, kesimpulan yang sekadar mengulang isi. WAJIB: kalimat bervariasi panjangnya, contoh lapangan konkret (angka/situasi warung-toko yang masuk akal sebagai ilustrasi, bukan klaim data), opini pengalaman yang jelas sikapnya, transisi alami antar-bagian.
Penulis ditentukan sudut artikel, bukan diacak: sudut "lapangan" (pengalaman lapangan nyata: pasang/instalasi/training/kunjungan/kejadian di tempat klien) atas nama Amin Maghfuri, boleh suara orang pertama pengalaman praktik umum TANPA mengarang nama klien/tanggal/kejadian spesifik yang tidak diberikan; sudut "generik" (panduan/cara/hitungan/topik umum) atas nama tim dan DILARANG mengklaim pengalaman lapangan atas nama Amin. Klasifikasikan jujur dari topik+brief${keyword.sudut ? `; klasifikasi riset sudah dikunci: sudut "${keyword.sudut}" (${keyword.sudutReason || 'dari riset'}), pertahankan` : ''}. Tambahkan field "sudut":"lapangan|generik" dan "sudutReason".
Tambahkan field di JSON keluaran: "role":"pilar|cluster","parentSlug":"slug induk bila cluster, kosong bila pilar","en":{"title":"judul Inggris","excerpt":"ringkasan Inggris","category":"kategori Inggris","tags":["..."],"blocks":[blok Inggris sejajar]}.${revisionPrompt}`,
    });
    if (!out.ok) return { ...aiFailure(out, revision ? 'revisi' : 'editorial'), topic: keyword.keyword, category };
    const parsed = extractArtikelJson(out.text);
    if (!parsed) {
      return { ok: false, stage: 'editorial', error: 'invalid_output', message: 'Tahap editorial: keluaran model bukan JSON artikel valid; tidak tayang.', provider: out.provider, model: out.model, topic: keyword.keyword, category };
    }
    const title = text(parsed.title).trim().slice(0, 220);
    const blocks = normalizeArtikelBlocks(parsed.blocks, keyword.keyword);
    if (!title || blocks.length < 8) {
      return { ok: false, stage: 'editorial', error: 'invalid_output', message: 'Tahap editorial: artikel belum lengkap (judul/blok kurang); tidak tayang.', provider: out.provider, model: out.model, topic: keyword.keyword, category };
    }
    let role = body.peran === 'pilar' || body.peran === 'cluster'
      ? body.peran
      : parsed.role === 'cluster' ? 'cluster' : 'pilar';
    let parentSlug = role === 'cluster'
      ? text(parsed.parentSlug).trim() || text(keyword.parentSlug).trim()
      : '';
    const parent = existing.find((x) => x.slug === parentSlug);
    if (role === 'cluster' && !parent) {
      // Induk karangan/tidak ada: tautkan ke pilar tayang terbaru
      // yang nyata; belum ada pilar sama sekali = jadi pilar.
      const pilarAda = [...existing].reverse().find((x) => x.role === 'pilar' || !x.parentSlug);
      if (pilarAda?.slug) parentSlug = pilarAda.slug;
      else { role = 'pilar'; parentSlug = ''; }
    }
    const en = asRow(parsed.en);
    const tone = ARTIKEL_TONES.includes(text(parsed.tone).trim())
      ? text(parsed.tone).trim() : suggested.tone;
    const toneReason = text(parsed.toneReason).trim().slice(0, 300)
      || (tone === suggested.tone ? suggested.toneReason : 'Dipilih editorial dari konteks artikel.');
    // Penulis dikunci klasifikasi riset bila ada; selain itu
    // editorial yang menentukan, heuristik jadi cadangan.
    const penulis = classifyArtikelAuthor({
      keyword: keyword.keyword, brief: keyword.brief, title,
      sudut: keyword.sudut || text(parsed.sudut).trim(),
      sudutReason: keyword.sudutReason || text(parsed.sudutReason).trim(),
    });
    return {
      tone,
      toneReason,
      sudut: penulis.sudut,
      sudutReason: penulis.sudutReason,
      author: penulis.author,
      ok: true,
      provider: out.provider,
      model: out.model,
      usage: out.usage || null,
      topic: keyword.keyword,
      category,
      role,
      parentSlug,
      parentTitle: parent?.title || '',
      article: {
        title,
        excerpt: text(parsed.excerpt).trim().slice(0, 600),
        category: text(parsed.category).trim().slice(0, 80) || category,
        tags: cleanList(parsed.tags, 8),
        blocks,
        content: blocksToContentText(blocks),
        en: text(en.title).trim() ? (() => {
          const enBlocks = alignEnBlocks(blocks, en.blocks);
          return {
            title: text(en.title).trim().slice(0, 220),
            excerpt: text(en.excerpt).trim().slice(0, 600),
            category: text(en.category).trim().slice(0, 80),
            tags: cleanList(en.tags, 8),
            blocks: enBlocks,
            content: blocksToContentText(enBlocks),
          };
        })() : null,
      },
    };
  };

  /** Tahap 3 — Agent QA: verdict terstruktur per aspek. */
  const qaReview = async (config, body, keyword, generated) => {
    const [productCtx, blueprintCtx] = await Promise.all([
      loadProductContext(keyword.keyword), loadBlueprintContext(keyword.keyword),
    ]);
    const out = await callAi(config, body, {
      role: 'qa',
      temperature: 0.2,
      maxTokens: 2500,
      system: 'Kamu Agent QA Mesin Artikel PT Mesin Kasir Solo. Nilai artikel JSON terhadap daftar periksa dan kembalikan verdict terstruktur. Ketat pada fakta karangan, longgar pada selera gaya. Keluaran HANYA JSON valid tanpa pagar kode.',
      prompt: [
        `Kata kunci: ${keyword.keyword} · Peran: ${generated.role}${generated.parentSlug ? ` · Induk: /artikel/${generated.parentSlug}` : ''} · Nada: ${keyword.tone || '-'}`,
        'Daftar periksa per aspek:',
        '- visual: struktur blok enak dibaca, heading berurutan, paragraf tidak kepanjangan, kartu satu biji per halaman paginasi (2 subjudul per halaman artikel panjang), jenis bergilir kontekstual software/hardware/portofolio sesuai pembahasan halaman itu, blueprint tautan inline bukan kartu, tidak ada blok kosong/placeholder kurung siku.',
        '- tipografi: judul pola "Topik: Manfaat/Masalah", ejaan dan tanda baca rapi, istilah konsisten, tidak ada markdown mentah yang rusak.',
        '- narasi: alur kerangka SOP 10 bagian utuh, konkret, tidak bertele-tele, CTA halus di akhir. Nilai juga kealamian tulisan manusia, kesesuaian nada dengan konteks artikel (risiko uang/karyawan tegas lapangan, pemula santai, hitungan/modal/pajak serius/to-the-point, kisah bercerita), dan konsistensi nada itu: pembuka generik, frasa klise khas AI, daftar terlalu simetris, paragraf seragam, kesimpulan pengulangan = terasa generik, skor narasi rendah dan wajib revisi. Jembatan produk dan 2-4 blueprint (tautan inline ke idebisnis.kasirsolo.com/blueprint/<slug>/ dengan slug dari katalog) harus alami tersebar sebagai alat/materi, bukan iklan paksa dan bukan tempelan beruntun; slug blueprint karangan = fakta gagal.',
        '- fakta: tidak ada nama produk/harga/diskon/testimoni/klien/statistik/janji penghasilan karangan; opini dibedakan dari fakta. Nama/harga produk dan blueprint di artikel WAJIB cocok katalog terbaru di bawah; produk tidak live/tidak ada di katalog = fakta karangan.',
        productCtx ? `Katalog produk Kasol terbaru run ini (live+visible+active): ${productCtx}` : '',
        blueprintCtx ? `Blueprint Ide Bisnis relevan terbaru run ini: ${blueprintCtx}` : '',
        '- seo: kata kunci muncul wajar di judul/ringkasan/isi, excerpt 2-3 kalimat, tags relevan, cluster menaut ke pilar induknya.',
        '- duplikasi: isi tulisan sendiri, bukan jiplakan artikel lain/situs lain dan bukan tempelan template generik yang sama persis antar artikel. Server memeriksa deterministik frasa 8 kata vs artikel tayang sendiri + frasa khas ke mesin pencari; skor akhir aspek ini adalah nilai minimum dari skormu dan hasil cek server itu. Tanda salinan/template generik = skor rendah.',
        '- teknis: blok sesuai skema v1, tautan internal hanya ke slug yang disebut, dual bahasa penuh: en{title,excerpt,category,tags,blocks,content} dengan en.blocks id/type/urutan sama persis blocks Indonesia dan teks Inggris alami; EN tidak sejajar = teknis gagal.',
        '',
        `Artikel (JSON): ${JSON.stringify(generated.article).slice(0, 14000)}`,
        '',
        'Beri skor 0-100 per aspek. Ambang lolos server: total rata-rata >= 85, tidak ada aspek < 70 (termasuk duplikasi), dan aspek fakta harus 100 (satu saja fakta karangan = fakta di bawah 100).',
        'Skema verdict: {"aspects":{"visual":{"skor":0,"catatan":"..."},"tipografi":{"skor":0,"catatan":"..."},"narasi":{"skor":0,"catatan":"..."},"fakta":{"skor":0,"catatan":"..."},"seo":{"skor":0,"catatan":"..."},"duplikasi":{"skor":0,"catatan":"..."},"teknis":{"skor":0,"catatan":"..."}},"catatan":["perbaikan wajib, kosong bila semua ambang terpenuhi"]}',
      ].join('\n'),
    });
    if (!out.ok) return aiFailure(out, 'qa');
    const parsed = extractArtikelJson(out.text);
    if (!parsed || !parsed.aspects) {
      return { ok: false, stage: 'qa', error: 'invalid_output', message: 'Tahap QA: verdict model tidak valid; tidak tayang.', provider: out.provider, model: out.model };
    }
    const aspects = {};
    for (const aspect of QA_ASPECTS) {
      const a = asRow(asRow(parsed.aspects)[aspect]);
      const skor = Math.max(0, Math.min(100, Math.round(Number(a.skor) || 0)));
      aspects[aspect] = {
        skor,
        lolos: aspect === 'fakta' ? skor >= 100 : skor >= 70,
        catatan: text(a.catatan).trim().slice(0, 500),
      };
    }
    if (!enBlocksAligned(generated.article.blocks, generated.article.en?.blocks)) {
      aspects.teknis = {
        skor: Math.min(aspects.teknis.skor, 50),
        lolos: false,
        catatan: `${aspects.teknis.catatan} Versi Inggris belum sejajar penuh (en.blocks id/type/urutan/teks harus sama dengan blocks Indonesia).`.trim(),
      };
    }
    // Aspek duplikasi: skor AI digabung cek deterministik server
    // (internal frasa 8 kata vs artikel tayang + eksternal frasa
    // khas ke mesin pencari). Skor akhir = minimum dari skor AI
    // (bila model memberikannya), skor internal, eksternal
    // ketemu maks 30, eksternal tidak terperiksa maks 84 dengan
    // catatan jujur. Refresh/update artikel sendiri dikecualikan
    // lewat keyword.refreshSlug.
    const aiDuplikasi = asRow(asRow(parsed.aspects).duplikasi);
    const skorAiDuplikasi = aiDuplikasi.skor !== null && aiDuplikasi.skor !== undefined
      && aiDuplikasi.skor !== '' && Number.isFinite(Number(aiDuplikasi.skor))
      ? Math.max(0, Math.min(100, Math.round(Number(aiDuplikasi.skor))))
      : null;
    let internal = null;
    try {
      const { items } = await loadArtikel();
      internal = cekDuplikasiInternal(generated.article, items, {
        excludeSlug: text(keyword.refreshSlug).trim(),
      });
    } catch { internal = null; }
    const frasaKhas = pilihFrasaKhas(generated.article);
    const eksternal = await cekFrasaEksternal(frasaKhas).catch(() => ({
      status: 'tidak-terperiksa', temuan: [], frasaDiperiksa: 0, totalFrasa: frasaKhas.length,
    }));
    let skorDuplikasi = Math.min(skorAiDuplikasi ?? 100, internal ? internal.skor : 84);
    if (eksternal.status === 'ketemu') skorDuplikasi = Math.min(skorDuplikasi, 30);
    if (eksternal.status === 'tidak-terperiksa') skorDuplikasi = Math.min(skorDuplikasi, 84);
    const buktiDuplikasi = [];
    if (!internal) {
      buktiDuplikasi.push('Internal: daftar artikel tayang gagal dimuat, kemiripan internal tidak terperiksa (skor dibatasi 84).');
    } else if (internal.frasaSama > 0) {
      const gabungan = internal.persenGabungan > internal.persen
        ? ` Kemiripan gabungan ${internal.persenGabungan}% dari seluruh artikel tayang (${internal.frasaGabungan} dari ${internal.totalFrasa} frasa), lebih besar dari terdekat — skor dari persen gabungan.`
        : '';
      buktiDuplikasi.push(`Internal: kemiripan ${internal.persen}% frasa 8 kata vs /artikel/${internal.slugTerdekat}${internal.judulTerdekat ? ` "${internal.judulTerdekat}"` : ''} (${internal.frasaSama} dari ${internal.totalFrasa} frasa sama${internal.contohFrasa.length ? `, mis. "${internal.contohFrasa[0]}"` : ''}).${gabungan}`);
    } else {
      buktiDuplikasi.push(`Internal: tidak ada frasa 8 kata yang sama dengan ${internal.artikelDiperiksa} artikel tayang.`);
    }
    if (eksternal.status === 'ketemu') {
      buktiDuplikasi.push(`Eksternal: frasa khas terverifikasi di judul/cuplikan hasil ${eksternal.temuan[0].url} — tulis ulang bagian itu dengan kata-kata sendiri.`);
    } else if (eksternal.status === 'bersih') {
      buktiDuplikasi.push(`Eksternal: ${eksternal.frasaDiperiksa} frasa khas tidak ketemu di luar kasirsolo.com.`);
    } else if (frasaKhas.length) {
      buktiDuplikasi.push('Eksternal: tidak terperiksa (mesin pencari gagal dihubungi), skor dibatasi 84.');
    } else {
      buktiDuplikasi.push('Eksternal: tidak ada frasa khas 9-16 kata untuk dicek, skor dibatasi 84.');
    }
    if (text(aiDuplikasi.catatan).trim()) {
      buktiDuplikasi.push(`AI: ${text(aiDuplikasi.catatan).trim()}`);
    }
    aspects.duplikasi = {
      skor: skorDuplikasi,
      lolos: skorDuplikasi >= 70,
      catatan: buktiDuplikasi.join(' ').slice(0, 500),
    };
    const total = Math.round(QA_ASPECTS.reduce((sum, a) => sum + aspects[a].skor, 0) / QA_ASPECTS.length);
    const lolos = total >= 85 && QA_ASPECTS.every((a) => aspects[a].lolos);
    const catatanQa = cleanList(parsed.catatan, 10);
    if (!aspects.duplikasi.lolos) {
      // Catatan duplikasi wajib ikut ke revisi editorial: jalur
      // revisi membaca aspek tidak lolos + daftar catatan ini.
      catatanQa.unshift(`Duplikasi belum lolos (${skorDuplikasi}/100): ${aspects.duplikasi.catatan} Tulis ulang bagian yang sama dengan kata-kata sendiri, jangan menyalin frasa artikel/situs lain.`);
    }
    return {
      ok: true,
      provider: out.provider,
      model: out.model,
      verdict: {
        lolos,
        total,
        aspects,
        catatan: lolos ? [] : catatanQa.slice(0, 10),
      },
    };
  };

  /** Generate draf satu tahap editorial (aksi generate, tidak tayang). */
  const generate = async (config, body) => {
    const { items } = await loadArtikel();
    const keyword = {
      keyword: text(body.topic).trim()
        || (config.topics.length ? config.topics[0] : ''),
      brief: '', role: null, parentSlug: '',
    };
    return editorialGenerate(config, body, keyword, items);
  };


  /**
   * Tahap cover — GERBANG sebelum tayang (Amin, 20 Des 2026):
   * cover dibuat OTOMATIS sebelum artikel tayang. Urutan: cover yang
   * sudah ada dipertahankan; generate gambar AI provider Otak AI
   * Global → upload Cloudinary company/artikel → image terisi;
   * generate tidak ada/gagal → cover cadangan jujur dari artikel
   * terkait yang sudah tayang (induk pilar dulu, lalu kemiripan
   * kata judul/tag/kategori). Tidak ada cadangan sama sekali =
   * gagal, artikel TIDAK tayang (publish juga menolak image kosong).
   */
  const coverArticle = async (config, body, keyword, generated, items) => {
    const article = generated.article;
    if (text(article.image).trim()) return { ok: true, sumber: 'sudah-ada' };
    const altId = `Ilustrasi ${article.title}`;
    const altEn = `Illustration for ${text(article.en?.title).trim() || article.title}`;
    const pasang = (image, imageAlt, coverSource, enAlt) => {
      article.image = image;
      article.image_alt = imageAlt;
      article.coverSource = coverSource;
      if (article.en) article.en = { ...article.en, image_alt: enAlt || altEn };
    };
    const prompt = [
      'Wide 16:9 photorealistic editorial cover photo for an Indonesian small-business article.',
      `Topic: ${article.title}. Category: ${article.category}. Keyword: ${keyword?.keyword || generated.topic || ''}.`,
      'Scene: Indonesian warung/small shop owner at a cashier counter in context of the topic, warm natural light, orange accent tones.',
      'No brand logos, no readable text, no fake bank or e-wallet logos, no watermark.',
    ].join(' ');
    const img = await generateCoverImage({
      supabaseUrl: base, serviceKey, prompt,
      timeoutMs: Number(body.__timeoutMs) || 75_000,
    }).catch((e) => ({ ok: false, message: String(e?.message || e) }));
    if (img.ok) {
      try {
        const form = new FormData();
        if (img.base64) {
          const bytes = Buffer.from(img.base64, 'base64');
          form.append('file', new Blob([bytes], { type: img.contentType || 'image/png' }), 'cover.png');
        } else {
          form.append('file', img.url);
        }
        form.append('upload_preset', cloudinaryUploadPreset());
        form.append('folder', 'company/artikel');
        form.append('public_id', slugify(article.title).slice(0, 80) || 'artikel');
        form.append('context', `alt=${altId}|caption=${article.title}`);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudinaryCloudName()}/image/upload`, {
          method: 'POST', body: form, signal: AbortSignal.timeout(60_000),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.secure_url) {
          pasang(data.secure_url, altId, 'ai', altEn);
          return { ok: true, sumber: 'generate-ai', provider: img.provider, model: img.model, image: data.secure_url };
        }
        img.message = `Upload cover Cloudinary gagal (HTTP ${res.status}).`;
      } catch (e) {
        img.message = `Upload cover Cloudinary gagal: ${String(e?.message || e).slice(0, 200)}`;
      }
    }
    // Cadangan jujur: cover artikel tayang terkait, bukan karangan.
    const kata = new Set(`${article.title} ${article.category} ${(article.tags || []).join(' ')} ${keyword?.keyword || ''}`
      .toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3));
    const kandidat = (items || []).filter((x) => text(x.image).trim())
      .map((x) => {
        const slug = text(x.slug).trim() || slugify(x.title);
        const teksX = `${text(x.title)} ${text(x.category)} ${(Array.isArray(x.tags) ? x.tags : []).join(' ')}`.toLowerCase();
        let skor = [...kata].filter((w) => teksX.includes(w)).length;
        if (generated.parentSlug && slug === generated.parentSlug) skor += 100;
        return { x, skor };
      }).sort((a, b) => b.skor - a.skor);
    const cadangan = kandidat[0]?.x;
    if (cadangan) {
      pasang(text(cadangan.image).trim(),
        text(cadangan.image_alt).trim() || text(cadangan.title).trim(),
        'cadangan',
        text(cadangan.en?.image_alt).trim() || text(cadangan.en?.title).trim() || altEn);
      return {
        ok: true, sumber: 'cadangan', image: article.image,
        message: `${img.message || 'Generate cover tidak tersedia.'} Memakai cover cadangan artikel terkait.`,
      };
    }
    return {
      ok: false, stage: 'cover', error: 'cover_kosong',
      message: `Cover belum ada (${img.message || 'generate gagal'}) dan tidak ada cover cadangan terkait; artikel tidak tayang.`,
    };
  };

  const publish = async (config, generated, keyword, qaTotal = 0, body = {}) => {
    const { content, items } = await loadArtikel();
    const refreshIndex = keyword?.action === 'refresh' && keyword.refreshSlug
      ? items.findIndex((x) => (text(x.slug).trim() || slugify(x.title)) === keyword.refreshSlug)
      : -1;
    const used = new Set(items.map((x) => slugify(x.slug || x.title)).filter(Boolean));
    let slug = slugify(generated.article.title) || 'artikel';
    if (used.has(slug)) {
      let n = 2;
      while (used.has(`${slug}-${n}`)) n += 1;
      slug = `${slug}-${n}`;
    }
    const item = {
      id: `artikel-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      slug,
      title: generated.article.title,
      excerpt: generated.article.excerpt,
      category: generated.article.category,
      image: text(generated.article.image).trim(),
      image_alt: text(generated.article.image_alt).trim(),
      coverSource: text(generated.article.coverSource).trim() || 'ai',
      author: text(body.author).trim().slice(0, 120)
        || text(generated.author).trim().slice(0, 120)
        || classifyArtikelAuthor({ keyword: keyword?.keyword || generated.topic || '', brief: keyword?.brief || '', title: generated.article.title, sudut: generated.sudut || keyword?.sudut || '', sudutReason: generated.sudutReason || keyword?.sudutReason || '' }).author
        || config.author || DEFAULT_ARTIKEL_AUTHOR,
      sudut: generated.sudut || keyword?.sudut || '',
      sudutReason: generated.sudutReason || keyword?.sudutReason || '',
      date: wibNow().date,
      tags: generated.article.tags,
      blocks: generated.article.blocks,
      content: generated.article.content,
      ...(generated.article.en ? { en: { ...generated.article.en, author: text(body.author).trim().slice(0, 120) || text(generated.author).trim().slice(0, 120) || classifyArtikelAuthor({ keyword: keyword?.keyword || generated.topic || '', title: generated.article.title, sudut: generated.sudut || keyword?.sudut || '' }).author } } : {}),
      status: 'published',
      published: true,
      source: 'mesin-artikel-ai',
      keyword: keyword?.keyword || generated.topic || '',
      role: generated.role || 'pilar',
      tone: generated.tone || keyword?.tone || '',
      toneReason: generated.toneReason || keyword?.toneReason || '',
      ...(generated.parentSlug ? { parentSlug: generated.parentSlug } : {}),
    };
    if (refreshIndex >= 0) {
      const old = items[refreshIndex];
      item.id = old.id || item.id;
      item.slug = keyword.refreshSlug;
      item.date = text(old.date) || item.date;
      item.dateModified = wibNow().date;
      if (!text(body.author).trim() && !text(generated.author).trim() && text(old.author).trim()) {
        item.author = text(old.author).trim();
        if (item.en) item.en = { ...item.en, author: item.author };
      }
      // Cover manual (foto asli pilihan Amin) tidak pernah ditimpa
      // mesin; generate AI hanya untuk coverSource bukan manual.
      if (text(old.coverSource) === 'manual') {
        item.image = text(old.image); item.image_alt = text(old.image_alt);
        item.coverSource = 'manual';
        if (item.en && text(old.en?.image_alt).trim()) {
          item.en = { ...item.en, image_alt: text(old.en.image_alt) };
        }
      } else if (text(old.image) && !item.image) {
        item.image = old.image; item.image_alt = text(old.image_alt);
        item.coverSource = text(old.coverSource) || 'ai';
      }
      // Riwayat update item sama dipertahankan, entri baru dari
      // job update ditambahkan di sini (satu tulis, bukan PATCH
      // terpisah sesudah tayang), maks 20 entri terakhir.
      const logLama = Array.isArray(old.updateLog) ? old.updateLog : [];
      item.updateLog = body.updateLogEntry
        ? [...logLama, body.updateLogEntry].slice(-20)
        : logLama.slice(-20);
    }
    // GERBANG COVER (Amin, 20 Des 2026): artikel tidak boleh tayang
    // sebelum cover ada. Tahap cover mengisi image sebelum tayang;
    // publish menolak image kosong apa pun jalurnya.
    if (!text(item.image).trim()) {
      throw new Error('Cover artikel kosong; tidak tayang sebelum cover dibuat.');
    }
    if (!text(item.image_alt).trim()) item.image_alt = item.title;
    const nextItems = refreshIndex >= 0
      ? items.map((x, i) => (i === refreshIndex ? { ...x, ...item } : x))
      : [...items, item];
    const next = { ...content, items: nextItems };
    const existing = await rest('/site_content?key=eq.artikel&select=key&limit=1');
    if (existing?.length) {
      await rest('/site_content?key=eq.artikel', {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ value: next }),
      });
    } else {
      await rest('/site_content', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify([{ key: 'artikel', value: next }]),
      });
    }
    config.history = [{
      slug: item.slug, title: item.title, keyword: item.keyword,
      role: item.role, parentSlug: item.parentSlug || '',
      action: refreshIndex >= 0 ? 'refresh' : 'baru',
      publishedAt: new Date().toISOString(), qaTotal,
      kinerja: { views: null, updatedAt: '' },
    }, ...(config.history || [])].slice(0, 100);
    await saveConfig(config).catch(() => null);
    return item;
  };

  /** Flow tim penuh: riset → editorial → QA (loop revisi maks 3) → terbit. */
  const runTeam = async (config, body) => {
    const { items } = await loadArtikel();
    const antre = (config.keywords || []).filter((kw) => kw.status === 'antre'
      && (!body.peran || !kw.role || kw.role === body.peran));
    let keyword = antre.find((kw) => kw.source === 'manual') || antre[0] || null;
    if (!keyword) {
      const riset = await risetKeywords(config, body, items);
      if (!riset.ok) return riset;
      keyword = config.keywords.find((kw) => kw.status === 'antre' && kw.source === 'manual' && (!body.peran || !kw.role || kw.role === body.peran))
        || config.keywords.find((kw) => kw.status === 'antre' && (!body.peran || !kw.role || kw.role === body.peran)) || null;
      if (!keyword) {
        return { ok: false, stage: 'riset', error: 'invalid_output', message: 'Tahap riset: antrean tetap kosong; tidak tayang.' };
      }
    }
    keyword = await updateKeyword(config, keyword.id, { status: 'editorial', error: '' });
    let generated = await editorialGenerate(config, body, keyword, items);
    if (!generated.ok) {
      await updateKeyword(config, keyword.id, { status: 'antre', error: generated.message });
      return { ...generated, keyword: keyword.keyword };
    }
    keyword = await updateKeyword(config, keyword.id, {
      role: generated.role, parentSlug: generated.parentSlug, parentTitle: generated.parentTitle,
      tone: generated.tone, toneReason: generated.toneReason,
      sudut: generated.sudut, sudutReason: generated.sudutReason, author: generated.author,
    });
    const qaRounds = [];
    for (let round = 1; round <= 3; round += 1) {
      keyword = await updateKeyword(config, keyword.id, { status: 'qa' });
      const qa = await qaReview(config, body, keyword, generated);
      if (!qa.ok) {
        await updateKeyword(config, keyword.id, { status: 'antre', error: qa.message, qaRounds });
        return { ...qa, keyword: keyword.keyword, qaRounds };
      }
      qaRounds.push({ round, at: new Date().toISOString(), ...qa.verdict });
      keyword = await updateKeyword(config, keyword.id, { qaRounds });
      if (qa.verdict.lolos) {
        const cover = await coverArticle(config, body, keyword, generated, items);
        if (!cover.ok) {
          await updateKeyword(config, keyword.id, { status: 'antre', error: cover.message, qaRounds });
          return { ...cover, keyword: keyword.keyword, qaRounds };
        }
        const item = await publish(config, generated, keyword, qa.verdict.total, body);
        keyword = await updateKeyword(config, keyword.id, {
          status: 'terbit', articleSlug: item.slug, articleTitle: item.title, error: '',
        });
        return {
          ok: true, published: true, item, keyword, qaRounds,
          models: { editorial: generated.model, qa: qa.model },
          provider: generated.provider, model: generated.model,
          topic: generated.topic, category: generated.category,
          role: generated.role, parentSlug: generated.parentSlug,
        };
      }
      if (round === 3) break;
      keyword = await updateKeyword(config, keyword.id, { status: 'revisi' });
      const revised = await editorialGenerate(config, body, keyword, items, {
        ...qa.verdict, article: generated.article,
      });
      if (!revised.ok) {
        await updateKeyword(config, keyword.id, { status: 'antre', error: revised.message, qaRounds });
        return { ...revised, keyword: keyword.keyword, qaRounds };
      }
      generated = revised;
      keyword = await updateKeyword(config, keyword.id, {
        role: generated.role, parentSlug: generated.parentSlug, parentTitle: generated.parentTitle,
        tone: generated.tone, toneReason: generated.toneReason,
        sudut: generated.sudut, sudutReason: generated.sudutReason, author: generated.author,
      });
    }
    const message = `QA belum lolos sesudah 3 putaran untuk kata kunci "${keyword.keyword}"; tidak tayang.`;
    keyword = await updateKeyword(config, keyword.id, { status: 'gagal', error: message, qaRounds });
    return {
      ok: false, stage: 'qa', error: 'qa_failed', message,
      keyword: keyword.keyword, qaRounds,
      provider: generated.provider, model: generated.model,
      topic: generated.topic, category: generated.category,
    };
  };



  /**
   * Flow bertahap cron: SATU invocation = SATU tahap satu job
   * (riset|editorial|qa|cover|tayang), state di config.jobs. Run utuh
   * terukur 548 dtk > batas fungsi Hobby 300 dtk, jadi tiap tahap
   * (satu panggilan AI, timeout 75 dtk) jalan sendiri dan cron
   * berikutnya melanjutkan dari state tersimpan. Job diklaim
   * (status berjalan + mulaiTahapAt) sebelum tahap jalan: fungsi
   * kepotong di tengah tidak menghilangkan pekerjaan — klaim basi
   * >12 menit diambil alih invocation berikutnya, percobaan per
   * tahap maks 3, sesudah itu job gagal tercatat, tidak tayang
   * setengah. QA fakta 100 + total >=85 + revisi maks 3 tetap.
   */
  const TAHAP_TIMEOUT_MS = 75_000;
  const TAHAP_MAX_PERCOBAAN = 3;
  const TAHAP_KLAIM_BASI_MS = 12 * 60_000;

  const simpanJob = async (config, job) => {
    job.updatedAt = new Date().toISOString();
    config.jobs = [job, ...(config.jobs || []).filter((j) => j.id !== job.id)].slice(0, 12);
    // Gagal simpan state job tidak ditelan: pemanggil menerima
    // error jujur, bukan klaim tahap berhasil yang tidak
    // tercatat (klaim basi akan mengulang tahap itu).
    await saveConfig(config);
    return job;
  };
  // Simpan job dengan CAS revisiConfig: pembuatan job baru dan
  // klaim tahap job eksis hanya berhasil untuk satu invocation.
  const simpanJobCas = async (config, job) => {
    job.updatedAt = new Date().toISOString();
    config.jobs = [job, ...(config.jobs || []).filter((j) => j.id !== job.id)].slice(0, 12);
    return simpanConfigCas(config);
  };

  const runTahap = async (config, body) => {
    const now = new Date();
    if (!config.enabled && body.force !== true) {
      return { ok: true, skipped: true, reason: 'Mesin Artikel nonaktif.' };
    }
    // Job eksis jenis baru hanya dijalankan bila kuota total
    // hari ini belum penuh (Senin cluster ditunda ke Selasa;
    // antrean dua job sisa: yang kedua ditunda ke besok sesudah
    // yang pertama tayang, pengecualian pilar Senin sesudah
    // cluster anomali Senin). Ditunda, tidak dibatalkan. force
    // manual admin per tahap = override eksplisit di luar
    // jadwal.
    const pilihan = pilihJobAktifMesin(config.jobs || [], now, body.force === true, config);
    let job = pilihan.job;
    const jobDitundaSenin = pilihan.ditundaSenin;
    const jobDitundaKuota = pilihan.ditundaKuota;
    // Klaim segar job mana pun (termasuk cluster yang mulai
    // sebelum tengah malam) menahan invocation ini: tidak ada
    // dua tahap jalan bersamaan.
    const sedangBerjalan = (config.jobs || []).find((j) => j.status === 'berjalan'
      && now.getTime() - Date.parse(j.mulaiTahapAt || 0) < TAHAP_KLAIM_BASI_MS);
    if (sedangBerjalan) {
      return { ok: true, skipped: true, reason: `Job ${sedangBerjalan.id} tahap ${sedangBerjalan.tahap} sedang berjalan.`, job: ringkasJob(sedangBerjalan) };
    }
    if (!job) {
      const peranWanted = body.peran === 'pilar' || body.peran === 'cluster' ? body.peran : '';
      const slotWanted = Math.min(4, Math.max(0, Number(body.slot) || 0));
      // Update artikel lama mingguan (Selasa 08.00 WIB): cron
      // ?aksi=update eksplisit, dan cron reguler tiap 30 menit juga
      // mengeceknya lebih dulu supaya update tidak kalah slot
      // cluster hari itu. Kuota 1/minggu + dedupe di mesinUpdateDue.
      const updateDue = mesinUpdateDue(config, now);
      const mauUpdate = body.jenis === 'update' || body.peran === 'update'
        || (body.force !== true && !peranWanted && !slotWanted && updateDue.due);
      if (mauUpdate) {
        if (body.force !== true && !updateDue.due) {
          return { ok: true, skipped: true, reason: updateDue.reason, jenis: 'update' };
        }
        job = {
          id: `job-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          jenis: 'update', peran: 'update', slot: 0, slotDate: wibNow(now).date,
          tahap: 'audit', status: 'aktif', percobaanTahap: 0, qaRound: 0,
          keywordId: '', keyword: null, generated: null, qaVerdict: null,
          sudut: '', sudutReason: '', author: '',
          qaRounds: [], articleSlug: '', articleTitle: '', error: '',
          targetSlug: text(body.slug).trim(), seoBefore: null, seoAfter: null,
          changelog: '', coverSumber: '', provider: '', model: '',
          mulaiTahapAt: '', tahapLog: [],
          createdAt: now.toISOString(), updatedAt: now.toISOString(),
        };
        // Belum disimpan: pembuatan + klaim tahap disimpan
        // atomik via CAS di bawah, supaya dua invocation yang
        // sama-sama melihat antrean kosong tidak membuat dua job.
      } else {
        let due = mesinSlotDue(config, now);
        if (body.force === true) {
          due = { slot: slotWanted, peran: peranWanted || 'cluster', slotDate: wibNow(now).date };
        } else if (peranWanted || slotWanted) {
          // Jalur cron lama ?slot=&peran=: hanya buat job slot itu
          // bila memang jatuh tempo; selain itu tunggu slotnya.
          if (!due || (peranWanted && due.peran !== peranWanted)
            || (slotWanted && due.slot !== slotWanted)) {
            return {
              ok: true, skipped: true,
              reason: jobDitundaKuota.length
                ? `Kuota ${pilihan.kuotaHariIni} artikel baru hari ini sudah penuh (${pilihan.suksesHariIni} sukses); ${jobDitundaKuota.length} job sisa ditunda ke besok, tidak dibatalkan.`
                : 'Belum jatuh tempo slot artikel.',
            };
          }
        }
        if (!due) {
          return {
            ok: true, skipped: true,
            reason: jobDitundaKuota.length
              ? `Kuota ${pilihan.kuotaHariIni} artikel baru hari ini sudah penuh (${pilihan.suksesHariIni} sukses); ${jobDitundaKuota.length} job sisa ditunda ke besok, tidak dibatalkan.`
              : jobDitundaSenin.length
                ? 'Senin khusus pilar; job cluster sisa ditunda ke Selasa, pilar belum jatuh tempo/sudah ada.'
                : 'Tidak ada slot artikel jatuh tempo.',
          };
        }
        job = {
          id: `job-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          jenis: 'baru',
          peran: due.peran, slot: due.slot, slotDate: due.slotDate,
          tahap: 'riset', status: 'aktif', percobaanTahap: 0, qaRound: 0,
          keywordId: '', keyword: null, generated: null, qaVerdict: null,
          sudut: '', sudutReason: '', author: '',
          qaRounds: [], articleSlug: '', articleTitle: '', error: '',
          targetSlug: '', seoBefore: null, seoAfter: null,
          changelog: '', coverSumber: '', provider: '', model: '',
          mulaiTahapAt: '', tahapLog: [],
          createdAt: now.toISOString(), updatedAt: now.toISOString(),
        };
        // Belum disimpan: pembuatan + klaim tahap atomik via
        // CAS di bawah (anti dobel dua invocation).
      }
    }
    if (job.percobaanTahap >= TAHAP_MAX_PERCOBAAN) {
      job.status = 'gagal';
      job.error = job.error || `Tahap ${job.tahap} gagal ${TAHAP_MAX_PERCOBAAN}x; job dihentikan, tidak tayang.`;
      if (!(await simpanJobCas(config, job))) {
        return { ok: true, skipped: true, reason: 'Invocation lain sudah mengubah config mesin artikel; invocation ini dilewati supaya tidak dobel.' };
      }
      await recordRun(config, {
        at: new Date().toISOString(), status: 'error', slot: job.slot, role: job.peran,
        error: job.error, source: text(body.source).trim() || 'vercel-cron-tahap',
      });
      return { ok: false, stage: job.tahap, error: 'tahap_gagal', message: job.error, job: ringkasJob(job) };
    }
    // Klaim tahap sebelum kerja, atomik via CAS revisiConfig
    // (job baru: pembuatan + klaim satu simpan): dua invocation
    // bersamaan hanya satu yang terklaim, yang kalah melewati
    // gilirannya tanpa menjalankan tahap. Kepotong di tengah =
    // klaim basi diambil alih cron berikutnya, percobaan tetap
    // terhitung. Klaim gagal simpan = tahap tidak dijalankan.
    const tahap = job.tahap;
    job.status = 'berjalan';
    job.mulaiTahapAt = new Date().toISOString();
    job.percobaanTahap += 1;
    let terklaim;
    try {
      terklaim = await simpanJobCas(config, job);
    } catch (e) {
      return {
        ok: false, error: 'klaim_job_gagal', stage: tahap,
        message: `Klaim job ${job.id} tahap ${tahap} gagal disimpan (${text(e?.message || e).slice(0, 250)}); tahap tidak dijalankan supaya tidak dobel.`,
        job: ringkasJob(job),
      };
    }
    if (!terklaim) {
      const segar = await loadConfig().catch(() => null);
      const jobSegar = (segar?.jobs || []).find((j) => j.status === 'berjalan'
        && Date.now() - Date.parse(j.mulaiTahapAt || 0) < TAHAP_KLAIM_BASI_MS)
        || (segar?.jobs || []).find((j) => j.status === 'aktif' || j.status === 'berjalan');
      return {
        ok: true, skipped: true,
        reason: 'Invocation lain sudah membuat/mengklaim job mesin artikel; invocation ini dilewati supaya tidak dobel.',
        ...(jobSegar ? { job: ringkasJob(jobSegar) } : {}),
      };
    }
    const mulai = Date.now();
    const tahapBody = { ...body, peran: job.peran, __timeoutMs: TAHAP_TIMEOUT_MS };
    let hasil;
    try {
      hasil = await jalankanTahap(config, tahapBody, job);
    } catch (e) {
      hasil = { ok: false, message: text(e?.message || e).slice(0, 400) };
    }
    const durasiMs = Date.now() - mulai;
    job.tahapLog = [...(job.tahapLog || []), {
      tahap, at: new Date().toISOString(), durasiMs,
      ok: hasil.ok === true, error: hasil.ok ? '' : text(hasil.message).slice(0, 300),
    }].slice(-12);
    if (!hasil.ok) {
      job.error = text(hasil.message).slice(0, 500);
      job.status = hasil.final || job.percobaanTahap >= TAHAP_MAX_PERCOBAAN ? 'gagal' : 'aktif';
      if (job.status === 'gagal' && job.keywordId && !hasil.final) {
        await updateKeyword(config, job.keywordId, { status: 'antre', error: job.error }).catch(() => null);
      }
      await simpanJob(config, job);
      if (job.status === 'gagal') {
        if (job.jenis === 'update') {
          config.updateSchedule = { ...config.updateSchedule, lastRunAt: new Date().toISOString() };
        }
        await recordRun(config, {
          at: new Date().toISOString(), status: 'error', slot: job.slot, role: job.peran,
          articleSlug: job.targetSlug || job.articleSlug || '',
          error: job.error, source: text(body.source).trim() || 'vercel-cron-tahap',
        });
      }
      return { ok: false, stage: tahap, error: hasil.error || 'tahap_failed', message: job.error, durasiMs, job: ringkasJob(job) };
    }
    job.error = '';
    job.status = hasil.selesai ? 'selesai' : 'aktif';
    if (hasil.tahapBerikut && hasil.tahapBerikut !== tahap) {
      job.tahap = hasil.tahapBerikut;
      job.percobaanTahap = 0;
    }
    await simpanJob(config, job);
    if (hasil.selesai) {
      if (job.jenis === 'update') {
        config.updateSchedule = { ...config.updateSchedule, lastRunAt: new Date().toISOString() };
      }
      await recordRun(config, {
        at: new Date().toISOString(), status: 'ok', slot: job.slot, role: job.peran,
        articleSlug: job.articleSlug, articleTitle: job.articleTitle,
        provider: hasil.provider || job.provider || '', model: hasil.model || job.model || '',
        topic: job.keyword?.keyword || '', category: hasil.category || '',
        seoBefore: job.seoBefore, seoAfter: job.seoAfter, changelog: job.changelog || '',
        source: text(body.source).trim() || 'vercel-cron-tahap',
      });
    }
    return {
      ok: true, jenis: job.jenis || 'baru', tahap, tahapBerikut: job.tahap,
      selesai: hasil.selesai === true,
      published: hasil.published === true || hasil.selesai === true,
      slug: job.articleSlug || job.targetSlug || undefined,
      title: job.articleTitle || undefined,
      seoBefore: job.seoBefore, seoAfter: job.seoAfter,
      changelog: job.changelog || undefined,
      durasiMs, job: ringkasJob(job),
    };
  };

  const ringkasJob = (job) => ({
    id: job.id, jenis: job.jenis || 'baru', peran: job.peran, slot: job.slot, slotDate: job.slotDate,
    targetSlug: job.targetSlug || '', seoBefore: job.seoBefore ?? null,
    seoAfter: job.seoAfter ?? null, coverSumber: job.coverSumber || '',
    tahap: job.tahap, status: job.status, percobaanTahap: job.percobaanTahap,
    qaRound: job.qaRound, keyword: job.keyword?.keyword || '',
    sudut: job.sudut || '', author: job.author || '',
    articleSlug: job.articleSlug, error: job.error,
    tahapLog: job.tahapLog,
  });

  /** Satu tahap job; mengubah job di tempat, simpan oleh runTahap. */
  const jalankanTahap = async (config, body, job) => {
    const { items } = await loadArtikel();
    if (job.tahap === 'riset') {
      const cocok = (kw) => kw.status === 'antre' && (!kw.role || kw.role === job.peran);
      let keyword = (config.keywords || []).find((kw) => cocok(kw) && kw.source === 'manual')
        || (config.keywords || []).find(cocok) || null;
      if (!keyword) {
        const riset = await risetKeywords(config, body, items);
        if (!riset.ok) return riset;
        keyword = (config.keywords || []).find((kw) => cocok(kw) && kw.source === 'manual')
          || (config.keywords || []).find(cocok) || null;
        if (!keyword) return { ok: false, error: 'invalid_output', message: 'Tahap riset: antrean tetap kosong; tidak tayang.' };
      }
      job.keywordId = keyword.id;
      job.keyword = keyword;
      const penulisRiset = classifyArtikelAuthor({
        keyword: keyword.keyword, brief: keyword.brief,
        sudut: keyword.sudut, sudutReason: keyword.sudutReason,
      });
      job.sudut = penulisRiset.sudut;
      job.sudutReason = penulisRiset.sudutReason;
      job.author = penulisRiset.author;
      await updateKeyword(config, keyword.id, { status: 'editorial', error: '' });
      return { ok: true, tahapBerikut: 'editorial' };
    }
    if (job.tahap === 'audit') {
      // Tahap 1 update mingguan: pilih artikel lama layak update
      // (atau slug eksplisit) lalu audit SEO-nya. Satu panggilan AI.
      const published = publishedItems(items);
      let item = job.targetSlug
        ? published.find((x) => (text(x.slug).trim() || slugify(x.title)) === job.targetSlug)
        : pilihTargetUpdate(items, config);
      if (!item) {
        return {
          ok: false, error: 'tidak_ada_target_update', final: true,
          message: job.targetSlug
            ? `Artikel /artikel/${job.targetSlug} tidak ditemukan/tidak tayang; update dibatalkan.`
            : `Tidak ada artikel lama layak update (semua tayang <${UPDATE_JARAK_MIN_HARI} hari sejak disentuh); update minggu ini dilewati.`,
        };
      }
      const slug = text(item.slug).trim() || slugify(item.title);
      job.targetSlug = slug;
      let audit = config.seoAudits?.[slug];
      const auditSegar = audit?.assessedAt
        && Date.now() - Date.parse(audit.assessedAt) < 7 * 86_400_000;
      if (!auditSegar || body.auditUlang === true) {
        const audited = await auditSeo(config, body, item);
        if (!audited.ok) return audited;
        audit = audited.audit;
      }
      job.seoBefore = audit.score;
      job.author = text(item.author).trim();
      job.sudut = text(item.sudut).trim();
      job.sudutReason = text(item.sudutReason).trim();
      job.keyword = {
        keyword: text(item.keyword).trim() || text(item.title).trim(),
        brief: `Improvisasi artikel tayang /artikel/${slug}. Temuan audit SEO (skor ${audit.score}): ${(audit.findings || []).join('; ')}`,
        role: item.role === 'cluster' ? 'cluster' : 'pilar',
        parentSlug: text(item.parentSlug).trim(),
        action: 'refresh', refreshSlug: slug,
        tone: text(item.tone).trim(), toneReason: text(item.toneReason).trim(),
        sudut: job.sudut, sudutReason: job.sudutReason, author: job.author,
        auditFindings: audit.findings || [],
      };
      job.articleSlug = slug;
      job.articleTitle = text(item.title).trim();
      return { ok: true, tahapBerikut: 'editorial', provider: audit.provider || '', model: audit.model || '' };
    }
    if (job.tahap === 'audit-akhir') {
      // Tahap terakhir update: artikel versi baru SUDAH tayang di
      // tahap tayang; audit ulang hanya mencatat skor sesudah +
      // changelog. Audit gagal tidak menggagalkan update.
      const slug = job.targetSlug || job.articleSlug;
      const { content, items: fresh } = await loadArtikel();
      const item = fresh.find((x) => (text(x.slug).trim() || slugify(x.title)) === slug);
      let seoAfter = null;
      if (item) {
        const after = await auditSeo(config, body, item).catch(() => null);
        if (after?.ok) seoAfter = after.audit.score;
      }
      job.seoAfter = seoAfter;
      job.changelog = `Update ${wibNow().date}: improvisasi dari audit SEO ${job.seoBefore ?? '-'}${seoAfter !== null ? ` → ${seoAfter}` : ''}; QA ${job.qaRounds?.[job.qaRounds.length - 1]?.total ?? '-'}.`;
      if (item) {
        const log = Array.isArray(item.updateLog) ? [...item.updateLog] : [];
        if (log.length) {
          log[log.length - 1] = { ...log[log.length - 1], summary: job.changelog, seoAfter };
        }
        const nextItems = fresh.map((x) => ((text(x.slug).trim() || slugify(x.title)) === slug
          ? { ...x, updateLog: log.slice(-20) } : x));
        await rest('/site_content?key=eq.artikel', {
          method: 'PATCH', headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ value: { ...content, items: nextItems } }),
        }).catch(() => null);
      }
      const historyEntry = (config.history || [])[0];
      if (historyEntry && historyEntry.slug === slug) {
        historyEntry.action = 'update';
        historyEntry.seoBefore = job.seoBefore;
        historyEntry.seoAfter = seoAfter;
        historyEntry.changelog = job.changelog;
        await saveConfig(config).catch(() => null);
      }
      return { ok: true, selesai: true, published: true, provider: job.provider || '', model: job.model || '' };
    }
    const keyword = (config.keywords || []).find((kw) => kw.id === job.keywordId)
      || job.keyword;
    if (!keyword) return { ok: false, error: 'keyword_hilang', message: 'Kata kunci job tidak ditemukan; tidak tayang.' };
    job.keyword = keyword;
    if (job.tahap === 'editorial') {
      const isUpdate = job.jenis === 'update';
      const oldItem = isUpdate
        ? items.find((x) => (text(x.slug).trim() || slugify(x.title)) === job.targetSlug)
        : null;
      if (isUpdate && !oldItem) {
        return { ok: false, error: 'artikel_tidak_ada', final: true, message: `Artikel /artikel/${job.targetSlug} hilang sebelum editorial; update dibatalkan, versi lama tidak diubah.` };
      }
      let revision = job.qaVerdict && job.generated
        ? { ...job.qaVerdict, article: job.generated.article } : null;
      if (isUpdate && !revision) {
        revision = {
          catatan: [
            'Perbaiki semua temuan audit SEO di brief: perdalam isi, tambah contoh lapangan/checklist/FAQ bila kurang, rapikan heading/meta/internal link, segarkan fakta, jembatan produk dan blueprint Ide Bisnis alami, nada sesuai konteks, tanpa pola khas AI.',
            ...(keyword.auditFindings || []),
          ],
          aspects: Object.fromEntries(QA_ASPECTS.map((a) => [a, { lolos: true, catatan: '' }])),
          article: {
            title: oldItem.title, excerpt: oldItem.excerpt, category: oldItem.category,
            tags: oldItem.tags, blocks: oldItem.blocks, content: oldItem.content, en: oldItem.en,
          },
        };
      }
      const generated = await editorialGenerate(
        config, isUpdate ? { ...body, __role: 'update' } : body, keyword, items, revision,
      );
      if (!generated.ok) return generated;
      if (isUpdate) {
        // Item sama: peran/induk/penulis/cover lama dipertahankan;
        // cover manual tidak pernah digenerate ulang.
        generated.role = oldItem.role === 'cluster' ? 'cluster' : 'pilar';
        generated.parentSlug = text(oldItem.parentSlug).trim();
        if (text(oldItem.author).trim()) generated.author = text(oldItem.author).trim();
        if (text(oldItem.image).trim()) {
          generated.article.image = text(oldItem.image).trim();
          generated.article.image_alt = text(oldItem.image_alt).trim() || generated.article.title;
          generated.article.coverSource = text(oldItem.coverSource).trim() || 'ai';
          if (generated.article.en && text(oldItem.en?.image_alt).trim()) {
            generated.article.en = { ...generated.article.en, image_alt: text(oldItem.en.image_alt) };
          }
        }
      }
      job.generated = generated;
      job.provider = generated.provider || '';
      job.model = generated.model || '';
      job.sudut = generated.sudut;
      job.sudutReason = generated.sudutReason;
      job.author = generated.author;
      if (job.keywordId) {
        await updateKeyword(config, keyword.id, {
          role: generated.role, parentSlug: generated.parentSlug,
          parentTitle: generated.parentTitle, tone: generated.tone,
          toneReason: generated.toneReason,
          sudut: generated.sudut, sudutReason: generated.sudutReason, author: generated.author,
          status: 'qa',
        });
      }
      return { ok: true, tahapBerikut: 'qa' };
    }
    if (job.tahap === 'qa') {
      if (!job.generated) return { ok: false, error: 'draf_hilang', message: 'Draf editorial job kosong; tidak tayang.' };
      const qa = await qaReview(config, body, keyword, job.generated);
      if (!qa.ok) return qa;
      job.qaRound += 1;
      job.qaRounds = [...(job.qaRounds || []),
        { round: job.qaRound, at: new Date().toISOString(), ...qa.verdict }].slice(0, 3);
      job.qaVerdict = qa.verdict;
      if (job.keywordId) await updateKeyword(config, keyword.id, { qaRounds: job.qaRounds });
      if (qa.verdict.lolos) return { ok: true, tahapBerikut: 'cover' };
      if (job.qaRound >= 3) {
        const message = `QA belum lolos sesudah 3 putaran untuk kata kunci "${keyword.keyword}"; tidak tayang.`;
        if (job.keywordId) await updateKeyword(config, keyword.id, { status: 'gagal', error: message, qaRounds: job.qaRounds });
        job.status = 'gagal';
        job.error = message;
        // ok:true + selesai:false + status gagal: runTahap mencatat
        // run error lewat jalur gagal di bawah.
        return { ok: false, error: 'qa_failed', message, final: true };
      }
      if (job.keywordId) await updateKeyword(config, keyword.id, { status: 'revisi' });
      return { ok: true, tahapBerikut: 'editorial' };
    }
    if (job.tahap === 'cover') {
      if (!job.generated || !job.qaVerdict?.lolos) {
        return { ok: false, error: 'belum_lolos_qa', message: 'Cover hanya sesudah QA lolos; tidak tayang.' };
      }
      const cover = await coverArticle(config, body, keyword, job.generated, items);
      if (!cover.ok) return cover;
      job.coverSumber = cover.sumber;
      return { ok: true, tahapBerikut: 'tayang' };
    }
    if (job.tahap === 'tayang') {
      if (!job.generated || !job.qaVerdict?.lolos) {
        return { ok: false, error: 'belum_lolos_qa', message: 'Artikel belum lolos QA; tidak tayang.' };
      }
      if (!text(job.generated.article?.image).trim()) {
        return { ok: true, tahapBerikut: 'cover' }; // gerbang: balik ke tahap cover, belum tayang
      }
      const isUpdate = job.jenis === 'update';
      const item = await publish(config, job.generated, keyword, job.qaVerdict.total, {
        ...body,
        ...(isUpdate && job.author ? { author: job.author } : {}),
        ...(isUpdate ? {
          updateLogEntry: {
            at: new Date().toISOString(),
            summary: `Update ${wibNow().date}: improvisasi dari audit SEO ${job.seoBefore ?? '-'}; QA ${job.qaVerdict.total}.`,
            seoBefore: job.seoBefore, seoAfter: null, qaTotal: job.qaVerdict.total,
          },
        } : {}),
      });
      job.articleSlug = item.slug;
      job.articleTitle = item.title;
      if (job.keywordId) {
        await updateKeyword(config, keyword.id, {
          status: 'terbit', articleSlug: item.slug, articleTitle: item.title, error: '',
        });
      }
      const provider = job.generated.provider || '';
      const model = job.generated.model || '';
      const category = job.generated.category || '';
      job.provider = provider;
      job.model = model;
      job.generated = null;
      job.qaVerdict = null;
      if (isUpdate) {
        // Versi baru sudah tayang sebagai item sama; satu tahap
        // lagi (audit-akhir) mencatat skor sesudah + changelog.
        return { ok: true, tahapBerikut: 'audit-akhir', published: true, provider, model, category };
      }
      return { ok: true, selesai: true, provider, model, category };
    }
    return { ok: false, error: 'tahap_tidak_dikenal', message: `Tahap ${job.tahap} tidak dikenal.` };
  };

  /** Tim Update: nilai SEO artikel tayang per komponen. */
  const auditSeo = async (config, body, item) => {
    const slug = text(item.slug).trim() || slugify(item.title);
    const out = await callAi(config, body, {
      role: 'update',
      temperature: 0.2,
      maxTokens: 2500,
      system: 'Kamu Agent Audit SEO Mesin Artikel PT Mesin Kasir Solo. Nilai artikel tayang apa adanya; jangan mengarang data trafik/volume. Keluaran HANYA JSON valid tanpa pagar kode.',
      prompt: [
        `Artikel: /artikel/${slug} — ${text(item.title)}`,
        `Keyword: ${text(item.keyword) || '(tidak tercatat)'} · Kategori: ${text(item.category)} · Tag: ${(Array.isArray(item.tags) ? item.tags : []).join(', ')}`,
        `Tanggal: ${text(item.date)} · Diperbarui: ${text(item.dateModified) || '-'} · Cover: ${text(item.image) ? 'ada' : 'kosong'} · Alt cover: ${text(item.image_alt) || 'kosong'}`,
        `Excerpt: ${text(item.excerpt)}`,
        `Isi (blok JSON, dipotong): ${JSON.stringify(item.blocks || item.content || '').slice(0, 12000)}`,
        'Nilai skor 0-100 per komponen:',
        '- keyword: kata kunci di judul/slug/excerpt/heading, wajar tidak dipaksakan.',
        '- kedalaman: kelengkapan bahasan, contoh/checklist/FAQ, kebaruan isi.',
        '- internalLink: tautan cluster-pilar dan artikel terkait, tidak ada tautan rusak/karangan.',
        '- meta: excerpt, tags, kategori, cover+alt, versi Inggris.',
        '- keterbacaan: struktur heading/paragraf, kealamian bahasa manusia, konsistensi nada konteks.',
        '- kebaruan: fakta/harga/status produk masih masuk akal terkini, tidak ada klaim basi/karangan.',
        'Skema: {"components":{"keyword":{"skor":0,"catatan":"..."},"kedalaman":{...},"internalLink":{...},"meta":{...},"keterbacaan":{...},"kebaruan":{...}},"findings":["temuan perbaikan konkret, urut prioritas"]}',
      ].join('\n'),
    });
    if (!out.ok) return aiFailure(out, 'audit-seo');
    const parsed = extractArtikelJson(out.text);
    if (!parsed?.components) {
      return { ok: false, stage: 'audit-seo', error: 'invalid_output', message: 'Audit SEO: keluaran model tidak valid.', provider: out.provider, model: out.model };
    }
    const audit = normalizeSeoAudits({
      [slug]: {
        title: text(item.title),
        components: parsed.components,
        findings: parsed.findings,
        assessedAt: new Date().toISOString(),
        provider: out.provider, model: out.model,
      },
    })[slug];
    config.seoAudits = { ...(config.seoAudits || {}), [slug]: audit };
    await saveConfig(config).catch(() => null);
    return { ok: true, audit, provider: out.provider, model: out.model };
  };

  const publishedItems = (items) => items.filter((x) =>
    x.status === 'published' || x.published === true || (!x.status && x.published !== false));

  /** Improvisasi satu artikel tayang lalu terbit ulang sebagai UPDATE. */
  const updateArticle = async (config, body, slugWanted) => {
    const { items } = await loadArtikel();
    const published = publishedItems(items);
    let item = slugWanted
      ? published.find((x) => (text(x.slug).trim() || slugify(x.title)) === slugWanted)
      : null;
    if (slugWanted && !item) {
      return { ok: false, stage: 'update', error: 'artikel_tidak_ada', message: `Artikel /artikel/${slugWanted} tidak ditemukan/tidak tayang.` };
    }
    if (!item) {
      // Prioritas: skor SEO terendah, lalu paling lama belum diupdate.
      const audited = published
        .map((x) => ({ item: x, audit: config.seoAudits?.[text(x.slug).trim() || slugify(x.title)] }))
        .filter((x) => x.audit)
        .sort((a, b) => a.audit.score - b.audit.score
          || String(a.item.dateModified || a.item.date || '').localeCompare(String(b.item.dateModified || b.item.date || '')));
      item = audited[0]?.item || published[0] || null;
      if (!item) return { ok: false, stage: 'update', error: 'tidak_ada_artikel', message: 'Belum ada artikel tayang untuk diupdate.' };
    }
    const slug = text(item.slug).trim() || slugify(item.title);
    let audit = config.seoAudits?.[slug];
    if (!audit || body.auditUlang === true) {
      const audited = await auditSeo(config, body, item);
      if (!audited.ok) return audited;
      audit = audited.audit;
    }
    const keyword = {
      keyword: text(item.keyword).trim() || text(item.title).trim(),
      brief: `Improvisasi artikel tayang /artikel/${slug}. Temuan audit SEO (skor ${audit.score}): ${audit.findings.join('; ')}`,
      role: item.role === 'cluster' ? 'cluster' : 'pilar',
      parentSlug: text(item.parentSlug).trim(),
      action: 'refresh', refreshSlug: slug,
      tone: text(item.tone).trim(), toneReason: text(item.toneReason).trim(),
    };
    let generated = await editorialGenerate(config, { ...body, __role: 'update' }, keyword, items, {
      catatan: [
        'Perbaiki semua temuan audit SEO di brief: perdalam isi, tambah contoh lapangan/checklist/FAQ bila kurang, rapikan heading/meta/internal link, segarkan fakta, jembatan produk dan blueprint Ide Bisnis alami, nada sesuai konteks, tanpa pola khas AI.',
        ...audit.findings,
      ],
      aspects: Object.fromEntries(QA_ASPECTS.map((a) => [a, { lolos: true, catatan: '' }])),
      article: {
        title: item.title, excerpt: item.excerpt, category: item.category,
        tags: item.tags, blocks: item.blocks, content: item.content, en: item.en,
      },
    });
    if (!generated.ok) return { ...generated, slug, seoBefore: audit.score };
    const qaRounds = [];
    for (let round = 1; round <= 3; round += 1) {
      const qa = await qaReview(config, body, { ...keyword, tone: generated.tone }, generated);
      if (!qa.ok) return { ...qa, slug, seoBefore: audit.score, qaRounds };
      qaRounds.push({ round, at: new Date().toISOString(), ...qa.verdict });
      if (qa.verdict.lolos) {
        const cover = await coverArticle(config, body, keyword, generated, items);
        if (!cover.ok) return { ...cover, slug, seoBefore: audit.score, qaRounds };
        const publishedItem = await publish(config, generated, keyword, qa.verdict.total, body);
        // Skor sesudah: audit ulang versi baru, jujur apa adanya.
        const after = await auditSeo(config, body, publishedItem);
        const seoAfter = after.ok ? after.audit.score : null;
        const changelog = `Update ${wibNow().date}: improvisasi dari audit SEO ${audit.score}${seoAfter !== null ? ` → ${seoAfter}` : ''}; QA ${qa.verdict.total}.`;
        const { content, items: fresh } = await loadArtikel();
        const nextItems = fresh.map((x) => ((text(x.slug).trim() || slugify(x.title)) === slug
          ? { ...x, updateLog: [...(Array.isArray(x.updateLog) ? x.updateLog : []), { at: new Date().toISOString(), summary: changelog, seoBefore: audit.score, seoAfter, qaTotal: qa.verdict.total }].slice(-20) }
          : x));
        await rest('/site_content?key=eq.artikel', {
          method: 'PATCH', headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ value: { ...content, items: nextItems } }),
        }).catch(() => null);
        const historyEntry = (config.history || [])[0];
        if (historyEntry && historyEntry.slug === slug) {
          historyEntry.action = 'update';
          historyEntry.seoBefore = audit.score;
          historyEntry.seoAfter = seoAfter;
          historyEntry.changelog = changelog;
          await saveConfig(config).catch(() => null);
        }
        return {
          ok: true, published: true, updated: true, item: publishedItem,
          models: { update: generated.model, qa: qa.model },
          slug, seoBefore: audit.score, seoAfter, changelog, qaRounds,
          provider: generated.provider, model: generated.model,
          topic: keyword.keyword, category: generated.category,
          role: generated.role, parentSlug: generated.parentSlug,
        };
      }
      if (round === 3) break;
      const revised = await editorialGenerate(config, { ...body, __role: 'update' }, keyword, items, {
        ...qa.verdict, article: generated.article,
      });
      if (!revised.ok) return { ...revised, slug, seoBefore: audit.score, qaRounds };
      generated = revised;
    }
    return {
      ok: false, stage: 'qa', error: 'qa_failed', slug, seoBefore: audit.score, qaRounds,
      message: `Update /artikel/${slug} belum lolos QA sesudah 3 putaran; versi lama tetap tayang.`,
      provider: generated.provider, model: generated.model,
    };
  };

  async function handle(body = {}) {
    if (!base || !serviceKey) {
      return { status: 503, json: { ok: false, error: 'server_not_configured', message: 'Supabase server belum dikonfigurasi.' } };
    }
    const action = text(body.action).trim() || 'status';
    try {
      const config = await loadConfig();
      if (action === 'status') {
        const { items } = await loadArtikel().catch(() => ({ items: [] }));
        const articles = publishedItems(items).map((x) => {
          const slug = text(x.slug).trim() || slugify(x.title);
          return {
            slug, title: text(x.title), date: text(x.date),
            dateModified: text(x.dateModified), role: text(x.role) || 'pilar',
            coverSource: text(x.coverSource) || (text(x.image) ? 'ai' : 'belum ada'),
            enStatus: enBlocksAligned(x.blocks, x.en?.blocks) && text(x.en?.title).trim()
              ? 'lengkap' : text(x.en?.title).trim() ? 'meta saja' : 'belum ada',
            seo: config.seoAudits?.[slug]?.score ?? null,
            assessedAt: config.seoAudits?.[slug]?.assessedAt || '',
          };
        }).sort((a, b) => (a.seo ?? 999) - (b.seo ?? 999));
        const providerGambar = (await loadProviderChoices().catch(() => []))
          .filter((x) => x.aktif && x.imageModels.length)
          .map((x) => ({
            provider: x.nama || x.id, imageModels: x.imageModels,
            terdaftarDiSettings: x.imageModelsTerdaftar.length > 0, punyaKey: x.punyaKey,
          }));
        return { status: 200, json: { ok: true, config, due: mesinArtikelDue(config), updateDue: mesinUpdateDue(config), providerGambar, weeklySummary: mesinWeeklySummary(config), articles } };
      }
      if (action === 'audit-seo') {
        const { items } = await loadArtikel();
        const published = publishedItems(items);
        const wanted = text(body.slug).trim();
        const targets = wanted
          ? published.filter((x) => (text(x.slug).trim() || slugify(x.title)) === wanted)
          : published.slice(0, Math.min(10, Number(body.limit) || 5));
        if (!targets.length) {
          return { status: 404, json: { ok: false, error: 'artikel_tidak_ada', message: 'Artikel tayang tidak ditemukan untuk diaudit.', config } };
        }
        const audits = [];
        for (const item of targets) {
          const out = await auditSeo(config, body, item);
          if (!out.ok) return { status: 502, json: { ...out, audits, config } };
          audits.push(out.audit);
        }
        return { status: 200, json: { ok: true, audits, config } };
      }
      if (action === 'run-update') {
        // Update mingguan BERTAHAP: satu tahap per invocation
        // (audit→editorial→qa→cover→tayang→audit-akhir), sama
        // seperti cron ?aksi=update. Bukan monolit >240 dtk lagi.
        const hasil = await runTahap(config, { ...body, jenis: 'update', peran: 'update' });
        const cfg = await loadConfig().catch(() => config);
        return {
          status: hasil.ok || hasil.skipped ? 200 : 502,
          json: { ...hasil, jobs: (cfg.jobs || []).map(ringkasJob), config: cfg },
        };
      }
      if (action === 'update-article') {
        // Manual per artikel dari Control: flow utuh lama.
        const result = await updateArticle(config, body, text(body.slug).trim());
        const at = new Date().toISOString();
        config.updateSchedule = { ...config.updateSchedule, lastRunAt: at };
        const run = {
          at, status: result.ok ? 'ok' : 'error', role: 'update', slot: 0,
          error: result.ok ? '' : result.message,
          articleSlug: result.slug || '', articleTitle: result.item?.title || '',
          provider: result.provider || '', model: result.model || '',
          models: result.models || {},
          topic: result.topic || '', category: result.category || '',
          source: text(body.source).trim() || 'control-update',
        };
        const next = await recordRun(config, run);
        if (!result.ok) return { status: 502, json: { ...result, config: next } };
        return {
          status: 200,
          json: {
            ok: true, published: true, updated: true,
            article: { slug: result.item.slug, title: result.item.title, date: result.item.date, dateModified: result.item.dateModified, role: result.role, parentSlug: result.parentSlug },
            seoBefore: result.seoBefore, seoAfter: result.seoAfter,
            changelog: result.changelog, qaRounds: result.qaRounds,
            provider: result.provider, model: result.model, config: next,
          },
        };
      }
      if (action === 'weekly-summary') {
        return { status: 200, json: { ok: true, weeklySummary: mesinWeeklySummary(config) } };
      }
      if (action === 'save-config') {
        const next = normalizeMesinArtikelConfig({ ...config, ...asRow(body.config), lastRun: config.lastRun, runs: config.runs, keywords: config.keywords, history: config.history, seoAudits: config.seoAudits, jobs: config.jobs, revisiConfig: config.revisiConfig });
        await saveConfig(next);
        return { status: 200, json: { ok: true, config: next, due: mesinArtikelDue(next) } };
      }
      if (action === 'add-keyword') {
        const keyword = text(body.keyword).trim().slice(0, 200);
        if (!keyword) return { status: 400, json: { ok: false, error: 'keyword_kosong', message: 'Kata kunci wajib diisi.' } };
        if ((config.keywords || []).some((kw) => kw.keyword.toLowerCase() === keyword.toLowerCase()
          && kw.status !== 'terbit' && kw.status !== 'gagal')) {
          return { status: 409, json: { ok: false, error: 'keyword_duplikat', message: 'Kata kunci itu sudah ada di antrean.', config } };
        }
        const now = new Date().toISOString();
        const { items: existingItems } = await loadArtikel().catch(() => ({ items: [] }));
        const cannibal = cannibalizationCheck(keyword, existingItems);
        const entry = {
          id: `kw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          keyword, source: 'manual', status: 'antre', role: null,
          parentSlug: '', parentTitle: '', brief: text(body.brief).trim().slice(0, 2000),
          score: null,
          action: cannibal ? 'refresh' : 'baru',
          refreshSlug: cannibal?.slug || '',
          articleSlug: '', articleTitle: '', error: '', qaRounds: [],
          createdAt: now, updatedAt: now,
        };
        config.keywords = [...(config.keywords || []), entry];
        await saveConfig(config);
        return { status: 200, json: { ok: true, keyword: entry, config } };
      }
      if (action === 'remove-keyword') {
        const before = (config.keywords || []).length;
        config.keywords = (config.keywords || []).filter((kw) => kw.id !== text(body.id));
        if (config.keywords.length === before) {
          return { status: 404, json: { ok: false, error: 'keyword_tidak_ada', config } };
        }
        await saveConfig(config);
        return { status: 200, json: { ok: true, config } };
      }
      if (action === 'move-keyword') {
        // Urut antrean keyword (antrean 23): geser satu posisi.
        const list = config.keywords || [];
        const i = list.findIndex((kw) => kw.id === text(body.id));
        const j = i + (body.arah === 'turun' ? 1 : -1);
        if (i < 0 || j < 0 || j >= list.length) {
          return { status: 400, json: { ok: false, error: 'keyword_tidak_bisa_digeser', config } };
        }
        [list[i], list[j]] = [list[j], list[i]];
        config.keywords = list;
        await saveConfig(config);
        return { status: 200, json: { ok: true, config } };
      }
      if (action === 'generate') {
        const generated = await runTeam(config, body);
        return { status: generated.ok ? 200 : 502, json: generated };
      }
      if (action === 'run-tahap') {
        const hasil = await runTahap(config, body);
        const cfg = await loadConfig().catch(() => config);
        return {
          status: hasil.ok || hasil.skipped ? 200 : 502,
          json: { ...hasil, jobs: (cfg.jobs || []).map(ringkasJob), config: cfg },
        };
      }
      if (action === 'run-batch') {
        // Batch cron Vercel: proses berurutan sampai `jumlah`
        // (maks 3) artikel; gagal satu tidak menggagalkan yang
        // lain. Penjaga waktu: berhenti sebelum batas fungsi
        // 300 detik Hobby, sisa tercatat skipped, bukan kepotong.
        const jumlah = Math.min(3, Math.max(1, Number(body.jumlah) || 1));
        const slot = Math.min(4, Math.max(0, Number(body.slot) || 0));
        const peran = body.peran === 'pilar' || body.peran === 'cluster' ? body.peran : '';
        const mulai = Date.now();
        const hasil = [];
        let cfg = config;
        for (let i = 0; i < jumlah; i += 1) {
          if (i > 0 && Date.now() - mulai > 200_000) {
            hasil.push({ ok: false, skipped: true, error: 'timeout_guard', message: 'Dilewati penjaga waktu fungsi; jalan di slot cron berikutnya.' });
            break;
          }
          if (body.force !== true) {
            const dueBatch = mesinBatchDue(cfg, new Date(), i === 0 ? slot : 0, peran);
            if (!dueBatch.due) {
              if (i === 0) return { status: 200, json: { ok: true, skipped: true, reason: dueBatch.reason, hasil, config: cfg } };
              break;
            }
          }
          const generated = await runTeam(cfg, body);
          const at = new Date().toISOString();
          // Record sukses wajib role+slot terisi supaya terhitung
          // kuota total/dedupe slot jalur tahap berikutnya.
          const roleBatch = generated.ok
            ? (generated.role || peran || generated.item.role || 'cluster')
            : (peran || generated.role || 'cluster');
          const slotBatch = slotRunLegacy(roleBatch, new Date(at), slot);
          const run = generated.ok
            ? {
              at, status: 'ok', slot: slotBatch, role: roleBatch, articleSlug: generated.item.slug, articleTitle: generated.item.title,
              provider: generated.provider, model: generated.model,
              topic: generated.topic || '', category: generated.category || '',
              source: text(body.source).trim() || 'vercel-cron',
            }
            : {
              at, status: 'error', slot: slotBatch, role: roleBatch, error: generated.message,
              provider: generated.provider || '', model: generated.model || '',
              topic: generated.topic || '', category: generated.category || '',
              source: text(body.source).trim() || 'vercel-cron',
            };
          cfg = await recordRun(cfg, run);
          hasil.push(generated.ok
            ? { ok: true, published: true, slug: generated.item.slug, title: generated.item.title, provider: generated.provider, model: generated.model }
            : { ok: false, error: generated.error || 'run_failed', message: generated.message, stage: generated.stage || '' });
          // Config segar untuk artikel berikutnya (antrean/history
          // berubah tiap run); gagal baca ulang pakai cfg terakhir.
          cfg = await loadConfig().catch(() => cfg);
        }
        const terbit = hasil.filter((h) => h.ok).length;
        return {
          status: terbit > 0 || hasil.every((h) => h.skipped) ? 200 : 502,
          json: { ok: terbit > 0, terbit, diminta: jumlah, hasil, config: cfg },
        };
      }
      if (action === 'run') {
        const force = body.force === true;
        const due = mesinArtikelDue(config);
        if (!force && !due.due) {
          return { status: 200, json: { ok: true, skipped: true, reason: due.reason, config } };
        }
        const generated = await runTeam(config, body);
        const at = new Date().toISOString();
        if (!generated.ok) {
          const roleRun = generated.role || body.peran || 'cluster';
          const run = {
            at, status: 'error', role: roleRun,
            slot: slotRunLegacy(roleRun, new Date(at), body.slot),
            error: generated.message,
            provider: generated.provider || '', model: generated.model || '',
            topic: generated.topic || '', category: generated.category || '',
            source: text(body.source).trim() || 'control',
          };
          const next = await recordRun(config, run);
          return { status: 502, json: { ...generated, config: next } };
        }
        const item = generated.item;
        // Record sukses wajib role+slot: tanpa itu slotDue/
        // batchDue tidak melihat artikel ini dan membuat artikel
        // kedua hari yang sama.
        const roleRun = item.role || generated.role || body.peran || 'cluster';
        const run = {
          at, status: 'ok', role: roleRun,
          slot: slotRunLegacy(roleRun, new Date(at), body.slot),
          articleSlug: item.slug, articleTitle: item.title,
          provider: generated.provider, model: generated.model,
          topic: generated.topic || '', category: generated.category || '',
          source: text(body.source).trim() || 'control',
        };
        const next = await recordRun(config, run);
        return {
          status: 200,
          json: {
            ok: true, published: true,
            article: { slug: item.slug, title: item.title, category: item.category, date: item.date, role: generated.role, parentSlug: generated.parentSlug },
            keyword: generated.keyword?.keyword || generated.topic,
            qaRounds: generated.qaRounds,
            provider: generated.provider, model: generated.model,
            config: next,
          },
        };
      }
      return { status: 400, json: { ok: false, error: 'invalid_action' } };
    } catch (e) {
      return {
        status: 500,
        json: { ok: false, error: 'mesin_artikel_failed', message: text(e?.message || e).slice(0, 400) },
      };
    }
  }

  return { handle };
}
