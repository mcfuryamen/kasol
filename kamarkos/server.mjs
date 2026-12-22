// Host lokal KamarKos (porting keluar Ruang Muse) — Node murni, tanpa deps.
// Produksi lokal: `node server.mjs` -> http://127.0.0.1:8090 (dist + /api)
// Dev: `node server.mjs --dev` -> API 8091 + Vite 8090 (proxy /api).
//
// OTORISASI: peran HANYA dari sesi server.
//  - Mode contoh eksplisit (header x-kamarkos-contoh: 1 dari ?contoh=1,
//    bisa dimatikan KAMARKOS_MODE_CONTOH=0): pemilik contoh, data contoh
//    terpisah di data-lokal/contoh.json, tidak menyentuh data akun asli.
//  - Login asli: Authorization Bearer <access token Akun Kasol> diverifikasi
//    server ke Supabase Auth (/auth/v1/user) lalu peran dibaca RPC
//    app_my_access('kamarkos'). Env SUPABASE_URL + SUPABASE_ANON_KEY wajib;
//    tanpa env, jalur asli ditolak dengan pesan spesifik (bukan diam-diam).
//  - role/viewRole dari klien yang LEBIH TINGGI dari sesi ditolak 403;
//    yang lebih rendah diabaikan (simulasi penghuni oleh pemilik).
//  - QA-18 penghuni: role penghuni/tenant dari app_my_access diterima
//    sebagai penghuni, diikat ke tenant aktif lewat akunGid atau nomor
//    WA sesi (profil Akun Kasol) = tenant.wa ternormalisasi 62. State
//    yang dikirim TERFILTER hanya dirinya; workspace yang dibaca adalah
//    workspace PEMILIK (pencarian ikatan lintas scope data-lokal).
// Data per akun: data-lokal/<gid>.json (gitignore). Foto: data URL lokal.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { seedStateJson } from "./server/seed.mjs";
import {
  archivePaymentInState, confirmPaymentInState, koreksiTotalTagihan,
  normalisasiStatusTagihan, normalisasiWa, paidOf, prorataSewa, sewaBelumTerpakaiKeluar,
  rejectPaymentInState, sisaOf, stateUntukPenghuni, submitProofInState,
} from "./server/p1.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
// Di Vercel filesystem proyek read-only; /tmp satu-satunya yang bisa
// ditulis (efemeral per instance — data kos asli tersinkron ke
// kamarkos_records Supabase lewat klien, scope lokal ini cache sesi).
const DATA_DIR = process.env.KAMARKOS_DATA_DIR
  || (process.env.VERCEL ? "/tmp/kamarkos-data" : join(ROOT, "data-lokal"));
mkdirSync(DATA_DIR, { recursive: true });
const DEV = process.argv.includes("--dev");
const PORT = Number(process.env.PORT || (DEV ? 8091 : 8090));
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "";
const MODE_CONTOH = process.env.KAMARKOS_MODE_CONTOH !== "0";
const RANK = { penghuni: 1, penjaga: 2, pemilik: 3 };
// Pesan ke pengguna: bahasa manusia, tanpa nama env/jargon teknis.
// Detail teknis (env mana yang kosong) hanya ke console server.
const PESAN_ENV =
  "Layanan Akun Kasol belum terhubung di server ini, jadi masuk akun asli belum bisa. Coba lagi nanti, atau pakai mode contoh dulu.";
function pesanEnvKeConsole(konteks) {
  console.error(
    `[KamarKos] ${konteks}: konfigurasi layanan Akun Kasol belum lengkap di server ` +
    `(SUPABASE_URL ${SUPABASE_URL ? "terisi" : "kosong"}, SUPABASE_ANON_KEY ${SUPABASE_ANON_KEY ? "terisi" : "kosong"}).`,
  );
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const gagal = (status, pesan) => { throw new HttpError(status, pesan); };

// ------------------------------------------------------------ penyimpanan
const fileScope = (scope) => join(DATA_DIR, `${scope.replace(/[^A-Za-z0-9_-]/g, "_")}.json`);
function bacaScope(scope) {
  const f = fileScope(scope);
  if (existsSync(f)) {
    try { return JSON.parse(readFileSync(f, "utf8")); } catch { /* rusak: mulai ulang di bawah */ }
  }
  const awal = {
    mode: scope === "contoh" ? "contoh" : "empty", revision: 0, schemaVersion: 2,
    state: scope === "contoh" ? lengkapiSeed(JSON.parse(seedStateJson())) : null,
    apiKey: null, sessions: { akun: null, anon: null }, atribusi: null, fotos: {},
  };
  tulisScope(scope, awal);
  return awal;
}
// Baca scope yang SUDAH ada tanpa membuat berkas baru (pencarian
// ikatan penghuni lintas scope tidak boleh menciptakan workspace).
function bacaScopeAda(scope) {
  const f = fileScope(scope);
  if (!existsSync(f)) return null;
  try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; }
}
function tulisScope(scope, data) {
  const f = fileScope(scope);
  writeFileSync(`${f}.tmp`, JSON.stringify(data));
  renameSync(`${f}.tmp`, f);
}
function lengkapiSeed(s) {
  s.kos = {
    unitId: "KKS-CONTOH-LOKAL", provinsi: "Jawa Tengah [CONTOH]", kabkota: "Kota Surakarta [CONTOH]", kecamatan: "Laweyan [CONTOH]", desa: "Penumping [CONTOH]",
    provinsiId: "", kabkotaId: "", kecamatanId: "", desaId: "", ...s.kos,
  };
  return s;
}
const counts = (s) => ({
  kamar: s?.rooms.filter((r) => !r.archived).length ?? 0,
  penghuniAktif: s?.tenants.filter((t) => t.aktif).length ?? 0,
  tagihan: s?.bills.length ?? 0, pembayaran: s?.payments.length ?? 0,
  tiketTerbuka: s?.tickets.filter((t) => t.status !== "selesai").length ?? 0,
});
function responsState(data, sesi, ikatan = null) {
  let state = data.state;
  // QA-18: penghuni hanya menerima dirinya (stateUntukPenghuni) +
  // foto yang dirujuk datanya sendiri/QRIS/refund-nya + counts dirinya.
  const penghuni = sesi.role === "penghuni" && ikatan;
  if (state && penghuni) {
    state = stateUntukPenghuni(state, ikatan.tenant.id);
  } else if (state && sesi.role !== "pemilik") {
    // Penjaga: KTP disembunyikan DAN pengeluaran pemilik tidak
    // pernah dikirim (listExpenses khusus pemilik, state pun sama).
    state = { ...state, expenses: [], tenants: state.tenants.map((t) => ({ ...t, ktp: "" })) };
  }
  const kunciFotoIzinkan = penghuni && state ? new Set([
    state.kos.qrisImageKey,
    state.tenants[0]?.refundDeposit?.fotoKey,
    ...state.payments.map((p) => p.buktiKey),
    ...state.tickets.map((t) => t.fotoKey),
    ...state.meters.map((m) => m.fotoKey),
  ].filter(Boolean)) : null;
  const fotoUrls = {};
  for (const [key, foto] of Object.entries(data.fotos ?? {})) {
    if (kunciFotoIzinkan && !kunciFotoIzinkan.has(key)) continue;
    fotoUrls[key] = `data:${foto.contentType};base64,${foto.dataBase64}`;
  }
  return {
    mode: data.mode, revision: data.revision, schemaVersion: 2,
    stateJson: state ? JSON.stringify(state) : null, fotoUrls,
    apiKeyMasked: sesi.role === "pemilik" && data.apiKey ? `••••${data.apiKey.slice(-4)}` : null,
    counts: penghuni && state ? counts(state) : counts(data.state),
  };
}
const LABEL_KOLEKSI = {
  rooms: "kamar", tenants: "penghuni", bills: "tagihan", payments: "pembayaran",
  tickets: "tiket", meters: "meteran", expenses: "pengeluaran",
};
function validasiState(s) {
  if (!s || typeof s !== "object") gagal(400, "Data kos tidak terbaca, perubahan tidak disimpan.");
  for (const k of ["rooms", "tenants", "bills", "payments", "tickets", "meters", "expenses"]) {
    if (!Array.isArray(s[k])) gagal(400, `Data kos tidak lengkap: bagian ${LABEL_KOLEKSI[k]} hilang. Perubahan tidak disimpan.`);
    const ids = new Set();
    for (const item of s[k]) {
      if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id) {
        gagal(400, `Data ${LABEL_KOLEKSI[k]} ada yang tidak terbaca. Perubahan tidak disimpan.`);
      }
      if (ids.has(item.id)) gagal(400, `Data ${LABEL_KOLEKSI[k]} ada yang dobel. Perubahan tidak disimpan.`);
      ids.add(item.id);
    }
  }
  if (!s.kos || typeof s.kos.nama !== "string") gagal(400, "Profil kos tidak terbaca. Perubahan tidak disimpan.");
  // QA-44: field di luar skema state dibuang, tidak pernah tersimpan
  // (mis. saldoKarangan sisipan penjaga lewat saveState).
  const KUNCI_STATE = new Set(["version", "today", "period", "contoh", "kos", "rooms",
    "tenants", "bills", "payments", "tickets", "meters", "expenses", "history", "activity"]);
  for (const k of Object.keys(s)) if (!KUNCI_STATE.has(k)) delete s[k];
  if (!Array.isArray(s.activity)) s.activity = [];
  if (!Array.isArray(s.history)) s.history = [];
  // Nominal uang: rupiah bilangan bulat, tidak pernah negatif (QA-13).
  // Pemilik atas datanya sendiri pun tidak bisa menyimpan angka mustahil.
  const bulat = (v) => typeof v === "number" && Number.isInteger(v);
  const cek = (ok, pesan) => { if (!ok) gagal(400, `${pesan} Perubahan tidak disimpan.`); };
  for (const r of s.rooms) {
    cek(bulat(r.harga) && r.harga >= 0, `Harga kamar ${r.nama ?? ""} harus bilangan bulat Rp0 atau lebih.`);
    cek(r.tarifTambahan === undefined || (bulat(r.tarifTambahan) && r.tarifTambahan >= 0),
      `Tarif tambahan kamar ${r.nama ?? ""} harus bilangan bulat Rp0 atau lebih.`);
  }
  for (const t of s.tenants) {
    cek(bulat(t.deposit ?? 0) && (t.deposit ?? 0) >= 0, `Deposit ${t.nama ?? "penghuni"} harus bilangan bulat Rp0 atau lebih.`);
    cek(bulat(t.kredit ?? 0) && (t.kredit ?? 0) >= 0, `Kredit ${t.nama ?? "penghuni"} harus bilangan bulat Rp0 atau lebih.`);
    cek(t.akunGid === undefined || typeof t.akunGid === "string",
      `Ikatan akun ${t.nama ?? "penghuni"} tidak terbaca.`);
    if (t.refundDeposit !== undefined && t.refundDeposit !== null) {
      const r = t.refundDeposit;
      cek(r && typeof r === "object", `Rincian refund deposit ${t.nama ?? "penghuni"} tidak terbaca.`);
      for (const k of ["deposit", "potongan", "tunggakan", "kredit", "sewaBelumTerpakai", "refund", "kelebihan"]) {
        cek(bulat(r[k] ?? 0) && (r[k] ?? 0) >= 0,
          `Rincian refund deposit ${t.nama ?? "penghuni"} (${k}) harus bilangan bulat Rp0 atau lebih.`);
      }
      cek(typeof (r.alasan ?? "") === "string" && (r.fotoKey === null || r.fotoKey === undefined || typeof r.fotoKey === "string"),
        `Alasan/foto refund deposit ${t.nama ?? "penghuni"} tidak terbaca.`);
      // Deposit transparan: potongan tercatat wajib alasan + foto,
      // juga bila rincian masuk lewat saveState/impor, bukan checkout.
      cek((r.potongan ?? 0) === 0 || (String(r.alasan ?? "").trim() && r.fotoKey),
        `Potongan deposit ${t.nama ?? "penghuni"} wajib disertai alasan tertulis dan foto bukti.`);
    }
  }
  for (const b of s.bills) {
    cek(bulat(b.total) && b.total >= 0, "Total tagihan harus bilangan bulat Rp0 atau lebih.");
    cek(bulat(b.kodeUnik ?? 0) && (b.kodeUnik ?? 0) >= 0, "Kode unik tagihan harus bilangan bulat Rp0 atau lebih.");
    const k = b.komponen ?? {};
    for (const nama of ["sewa", "listrik", "air", "lain"]) {
      cek(bulat(k[nama] ?? 0) && (k[nama] ?? 0) >= 0, `Komponen ${nama} tagihan harus bilangan bulat Rp0 atau lebih.`);
    }
    cek(bulat(k.kredit ?? 0) && (k.kredit ?? 0) <= 0, "Potongan kredit tagihan tidak boleh positif.");
  }
  for (const p of s.payments) {
    cek(bulat(p.jumlah) && p.jumlah > 0,
      "Nominal pembayaran harus bilangan bulat lebih dari Rp0. Nominal negatif atau nol tidak dicatat.");
  }
  for (const e of s.expenses) {
    cek(bulat(e.jumlah) && e.jumlah > 0, "Jumlah pengeluaran harus bilangan bulat lebih dari Rp0.");
  }
  for (const t of s.tickets) {
    cek(bulat(t.biaya ?? 0) && (t.biaya ?? 0) >= 0, "Biaya tiket harus bilangan bulat Rp0 atau lebih.");
  }
  for (const m of s.meters) {
    cek(Number.isFinite(m.awal) && Number.isFinite(m.akhir) && m.awal >= 0 && m.akhir >= m.awal,
      "Angka meteran akhir tidak boleh lebih kecil dari angka awal.");
    cek(m.tarif === undefined || (Number.isFinite(m.tarif) && m.tarif >= 0), "Tarif meteran tidak boleh negatif.");
  }
  if (Array.isArray(s.history)) {
    for (const h of s.history) {
      cek(bulat(h.pemasukan ?? 0) && (h.pemasukan ?? 0) >= 0, "Pemasukan riwayat periode tidak boleh negatif.");
      cek(bulat(h.pengeluaran ?? 0) && (h.pengeluaran ?? 0) >= 0, "Pengeluaran riwayat periode tidak boleh negatif.");
    }
  }
  return s;
}
// Nominal dari action: bilangan bulat rupiah persis, tanpa pembulatan
// diam-diam dan tanpa Math.abs (QA-13).
function nominalBulat(v, pesan) {
  if (typeof v !== "number" || !Number.isInteger(v)) gagal(400, pesan);
  return v;
}
const parseJson = (json, pesan) => { try { return JSON.parse(json); } catch { gagal(400, pesan); } };
function simpan(data, scope) { data.revision += 1; tulisScope(scope, data); }

// ------------------------------------------------------------ sesi / peran
const cacheSesi = new Map();
async function sesiDariRequest(req) {
  if (req.headers["x-kamarkos-contoh"] === "1") {
    if (!MODE_CONTOH) gagal(403, "Mode contoh dimatikan di server ini. Masuk Akun Kasol untuk melanjutkan.");
    return { gid: "contoh", role: "pemilik", contoh: true, nama: "Bu Ratna [CONTOH]" };
  }
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) gagal(401, "Belum masuk Akun Kasol. Masuk dulu, atau buka mode contoh ?contoh=1.");
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) { pesanEnvKeConsole("memverifikasi sesi akun"); gagal(503, PESAN_ENV); }
  const kunci = createHash("sha256").update(token).digest("hex");
  const cached = cacheSesi.get(kunci);
  if (cached && cached.exp > Date.now()) return cached.sesi;
  const headers = { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${token}`, "content-type": "application/json" };
  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers }).catch(() => null);
  if (!userRes?.ok) gagal(401, "Sesi Akun Kasol tidak terverifikasi server. Masuk lagi.");
  const user = await userRes.json();
  const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/app_my_access`, {
    method: "POST", headers, body: JSON.stringify({ p_app_key: "kamarkos" }),
  }).catch(() => null);
  if (!rpcRes?.ok) { console.error("[KamarKos] membaca peran akun gagal", { status: rpcRes?.status ?? 0 }); gagal(502, "Peran Akun Kasolmu belum bisa dibaca. Coba lagi sebentar."); }
  const rows = await rpcRes.json().catch(() => null);
  const row = Array.isArray(rows) ? rows[0] : rows;
  if (row?.akun_status === "suspended" || row?.status === "suspended") {
    gagal(403, "Akun Kasol ini sedang ditangguhkan. Hubungi tim Kasol untuk mengaktifkannya lagi.");
  }
  // Peran bisa di baris utama atau membership kamarkos (pola klien
  // toAccess di src/akunKasol.ts).
  const membership = (row?.memberships ?? row?.apps ?? [])
    .find((m) => m?.app_key === "kamarkos");
  const roleServer = row?.role ?? row?.app_role ?? membership?.role ?? null;
  // Fail-closed: peran dikenal dipetakan persis; peran tak dikenal
  // ditolak, TIDAK pernah naik jadi pemilik. Belum punya peran sama
  // sekali (akun baru) = pemilik workspace gid-nya sendiri saja,
  // sesuai alur lengkapi profil (tidak bisa menyentuh scope lain).
  // QA-18: penghuni/tenant diterima SEBAGAI PENGHUNI (state terfilter
  // per orang di jalankanAction), tidak pernah state kos penuh.
  const PETA_PERAN = { owner: "pemilik", pemilik: "pemilik", manajer: "penjaga",
    kasir: "penjaga", penjaga: "penjaga", penghuni: "penghuni", tenant: "penghuni" };
  if (roleServer && !PETA_PERAN[roleServer]) {
    gagal(403, `Peran Akun Kasol "${roleServer}" tidak dikenal KamarKos, akses ditolak. Hubungi tim Kasol.`);
  }
  const role = roleServer ? PETA_PERAN[roleServer] : "pemilik";
  // Nomor WA sesi untuk ikatan penghuni: app_my_access.wa bila ada,
  // kalau tidak profil Akun Kasol (account_my_profile.wa — cara yang
  // sama dipakai klien kasolMyAccess), terakhir token Auth (phone /
  // email turunan <wa>@accounts.kasirsolo.local / user_metadata).
  // Profil gagal dibaca tidak menggagalkan sesi pemilik/penjaga;
  // penghuni tanpa WA terbaca hanya bisa terikat lewat akunGid.
  let profile = null;
  if (!row?.wa || !row?.nama) {
    const profRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/account_my_profile`, {
      method: "POST", headers, body: JSON.stringify({}),
    }).catch(() => null);
    if (profRes?.ok) {
      const profRows = await profRes.json().catch(() => null);
      profile = Array.isArray(profRows) ? profRows[0] : profRows;
      if (profile?.ok === false) profile = null;
    }
  }
  if (profile?.status === "suspended") {
    gagal(403, "Akun Kasol ini sedang ditangguhkan. Hubungi tim Kasol untuk mengaktifkannya lagi.");
  }
  const emailWa = /^(\d+)@accounts\.kasirsolo\.local$/.exec(user.email ?? "")?.[1] ?? "";
  const waMentah = profile?.wa ?? row?.wa ?? user.phone ??
    user.user_metadata?.wa ?? user.user_metadata?.phone ?? emailWa;
  const sesi = {
    gid: String(row?.gid ?? row?.global_id ?? profile?.gid ?? user.id),
    role, contoh: false,
    nama: profile?.nama ?? row?.nama ?? user.user_metadata?.nama ?? user.user_metadata?.name ?? "",
    wa: normalisasiWa(waMentah ?? ""),
    userId: String(user.id), token,
  };
  cacheSesi.set(kunci, { sesi, exp: Date.now() + 60_000 });
  return sesi;
}
function cekRoleKlien(sesi, args) {
  for (const k of ["role", "viewRole"]) {
    const klaim = args?.[k];
    if (klaim && RANK[klaim] > RANK[sesi.role]) {
      gagal(403, `Peran ${klaim} dari klien ditolak: sesi server kamu ${sesi.role}. Peran ditentukan server, bukan aplikasi di HP.`);
    }
  }
}
const hanyaPemilik = (sesi, pesan) => { if (sesi.role !== "pemilik") gagal(403, pesan); };

// ------------------------------------------------------------ mutasi state
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
function recomputeBill(s, bill) {
  const paid = s.payments.filter((p) => p.billId === bill.id && p.status === "diterima")
    .reduce((sum, p) => sum + p.jumlah, 0);
  const pending = s.payments.filter((p) => p.billId === bill.id && (p.status === "menunggu" || p.status === "perluDicek"));
  bill.status = paid >= bill.total ? "lunas"
    : pending.some((p) => p.status === "perluDicek") ? "perluDicek"
    : pending.length ? "menunggu" : paid > 0 ? "sebagian" : "belum";
  return paid;
}
function aktivitas(s, teks, oleh) {
  s.activity = [{ id: uid("akt"), tanggal: s.today, teks, oleh }, ...(s.activity ?? [])].slice(0, 60);
}
const aktor = (s, sesi) => sesi.contoh ? "Bu Ratna [CONTOH] (pemilik)"
  : `${sesi.nama || s.kos.pemilik || "Akun Kasol"} (${sesi.role})`;
function wajibState(data) {
  if (!data.state) gagal(400, "Belum ada data kos. Buat kos dulu dari halaman awal.");
  return data.state;
}
// Logika P1 (server/p1.mjs) melempar Error spesifik berbahasa Indonesia;
// di jalur HTTP itu penolakan 400, bukan 500.
function jalankanP1(fn) {
  try { return fn(); } catch (err) {
    if (err instanceof HttpError) throw err;
    gagal(400, err?.message || "Perubahan ditolak server KamarKos.");
  }
}
// QA-19: saveState penjaga tidak dipercaya soal uang. Koleksi uang
// dibandingkan per-id dengan yang tersimpan: menyisipkan, mengubah,
// atau menghapus tagihan/pembayaran/pengeluaran ditolak spesifik.
// Yang tetap boleh: kamar/penghuni baru (tanpa tagihan/pembayaran
// karangan, tanpa deposit/kredit/KTP), tiket komplain baru biaya Rp0,
// tanda pengingat WA terkirim, dan catatan aktivitas baru.
function cekSimpanPenjaga(lama, baru) {
  if (!lama) {
    gagal(403, "Penjaga tidak bisa membuat data kos baru. Minta pemilik membuat kos dulu, sesudah itu kamu bisa membantu mencatat di dalamnya.");
  }
  const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const tolak = (pesan) => gagal(403, `${pesan} Perubahan tidak disimpan.`);
  if (!sama(lama.kos, baru.kos)) tolak("Profil kos dan rekening hanya bisa diubah pemilik.");
  if (lama.period !== baru.period || lama.today !== baru.today || lama.contoh !== baru.contoh) {
    tolak("Periode dan tanggal kos hanya bisa diubah pemilik.");
  }
  if (!sama(lama.history ?? [], baru.history ?? [])) {
    tolak("Riwayat pemasukan/pengeluaran periode lalu hanya bisa diubah pemilik.");
  }
  const peta = (arr) => new Map(arr.map((x) => [x.id, x]));
  // Koleksi uang persis sama per-id. Pengecualian tampilan penjaga:
  // pengeluaran memang tidak pernah dikirim ke penjaga (kosong), jadi
  // kosong berarti "tidak berubah" dan yang tersimpan dipulihkan —
  // bukan penghapusan. Isi pengeluaran apa pun yang beda ditolak.
  const koleksiUang = (kunci, label, bolehBeda) => {
    const lamaMap = peta(lama[kunci]);
    const baruMap = peta(baru[kunci]);
    for (const [id, itemBaru] of baruMap) {
      const itemLama = lamaMap.get(id);
      if (!itemLama) tolak(`Penjaga tidak bisa menambah ${label} lewat penyimpanan data. ${label === "pembayaran" ? "Catat pembayaran tunai dari menu tagihan." : label === "catatan meteran" ? "Catat meteran dari menu meteran kamar." : "Minta pemilik yang mencatatnya."}`);
      if (!sama(itemLama, itemBaru) && !(bolehBeda && bolehBeda(itemLama, itemBaru))) {
        tolak(`Penjaga tidak bisa mengubah ${label} yang sudah tercatat. Minta pemilik yang mengoreksinya.`);
      }
    }
    for (const id of lamaMap.keys()) {
      if (!baruMap.has(id)) tolak(`Penjaga tidak bisa menghapus ${label} yang sudah tercatat. Minta pemilik yang mengoreksinya.`);
    }
  };
  // Tagihan: satu-satunya beda yang sah dari penjaga adalah tanda
  // pengingat WA terkirim (bukan angka uang).
  koleksiUang("bills", "tagihan", (a, b) => sama({ ...a, waSentAt: null }, { ...b, waSentAt: null }));
  koleksiUang("payments", "pembayaran");
  if (baru.expenses.length === 0 && lama.expenses.length > 0) {
    baru.expenses = lama.expenses;
  } else {
    koleksiUang("expenses", "pengeluaran");
  }
  koleksiUang("meters", "catatan meteran");
  // Kamar lama tidak berubah sama sekali (harga/form kamar khusus
  // pemilik); kamar baru boleh, tanpa tagihan/pembayaran karangan
  // (koleksi uang di atas sudah mengunci itu).
  const kamarLama = peta(lama.rooms);
  for (const r of baru.rooms) {
    const rLama = kamarLama.get(r.id);
    if (rLama && !sama(rLama, r)) tolak("Data dan harga kamar yang sudah ada hanya bisa diubah pemilik.");
  }
  for (const id of kamarLama.keys()) {
    if (!baru.rooms.some((r) => r.id === id)) tolak("Penjaga tidak bisa menghapus kamar.");
  }
  // Penghuni lama tidak berubah (kredit/deposit/KTP/status keluar
  // khusus pemilik); KTP memang disembunyikan dari penjaga, jadi
  // kosong berarti tidak berubah dan dipulihkan dari yang tersimpan.
  const penghuniLama = peta(lama.tenants);
  for (const t of baru.tenants) {
    const tLama = penghuniLama.get(t.id);
    if (!tLama) {
      if ((t.deposit ?? 0) !== 0 || (t.kredit ?? 0) !== 0 || (t.ktp ?? "") !== "") {
        tolak("Deposit, kredit, dan KTP penghuni baru hanya bisa dicatat pemilik.");
      }
      if (t.aktif === false || t.keluarPada) tolak("Penghuni baru dari penjaga harus tercatat aktif, belum keluar.");
      if (!baru.rooms.some((r) => r.id === t.roomId)) tolak("Penghuni baru harus masuk kamar yang sudah ada.");
      continue;
    }
    if ((t.ktp ?? "") === "" && (tLama.ktp ?? "") !== "") t.ktp = tLama.ktp;
    if (!sama(tLama, t)) {
      tolak("Data penghuni yang sudah ada — termasuk kredit, deposit, dan KTP — hanya bisa diubah pemilik.");
    }
  }
  for (const id of penghuniLama.keys()) {
    if (!baru.tenants.some((t) => t.id === id)) tolak("Penjaga tidak bisa menghapus penghuni.");
  }
  // Tiket lama tidak berubah lewat saveState (status/biaya lewat
  // action tiket); tiket komplain baru boleh dengan biaya Rp0.
  const tiketLama = peta(lama.tickets);
  for (const t of baru.tickets) {
    const tLama = tiketLama.get(t.id);
    if (!tLama) {
      if ((t.biaya ?? 0) !== 0) tolak("Biaya perbaikan tiket hanya bisa dicatat pemilik.");
      continue;
    }
    if (!sama(tLama, t)) tolak("Tiket yang sudah ada diubah dari menu tiket, bukan lewat penyimpanan data.");
  }
  for (const id of tiketLama.keys()) {
    if (!baru.tickets.some((t) => t.id === id)) tolak("Penjaga tidak bisa menghapus tiket.");
  }
  // Aktivitas: catatan lama yang masih ada tidak boleh diubah;
  // catatan baru boleh (mis. menambah kamar/tiket). Yang hilang hanya
  // boleh karena batas 60 catatan terakhir.
  const aktLama = peta(lama.activity ?? []);
  const aktBaru = baru.activity ?? [];
  for (const a of aktBaru) {
    const aLama = aktLama.get(a.id);
    if (aLama && !sama(aLama, a)) tolak("Catatan aktivitas lama tidak bisa diubah penjaga.");
  }
  const aktHilang = [...aktLama.keys()].filter((id) => !aktBaru.some((a) => a.id === id));
  if (aktHilang.length && aktBaru.length < 60) tolak("Catatan aktivitas lama tidak bisa dihapus penjaga.");
}

// QA-18: ikatan penghuni lintas scope lokal. Scope sesi penghuni
// adalah gid-nya sendiri, sedangkan data kos ada di scope PEMILIK —
// jadi ikatan dicari di semua berkas scope data-lokal (kecuali contoh
// dan anon-login). Urutan: akunGid tenant aktif, lalu nomor WA sesi =
// tenant.wa aktif yang belum terikat akun lain (cocok pertama:
// akunGid disimpan + dicatat aktivitas), terakhir akunGid tenant yang
// sudah keluar supaya rincian refund depositnya tetap bisa ia lihat.
// WA yang cocok ke lebih dari satu kamar aktif ditolak terang-terangan
// (tidak menebak kamar), begitu pula akun yang terikat dua kamar.
function cariIkatanPenghuni(sesi) {
  let berkas = [];
  try { berkas = readdirSync(DATA_DIR); } catch { berkas = []; }
  const scopes = berkas.filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -5))
    .filter((s) => s !== "contoh" && s !== "anon-login")
    .sort();
  const kandidat = [];
  for (const scope of scopes) {
    const data = bacaScopeAda(scope);
    if (!data?.state || !Array.isArray(data.state.tenants)) continue;
    for (const tenant of data.state.tenants) {
      if (tenant.akunGid && tenant.akunGid === sesi.gid) {
        kandidat.push({ jenis: "akunGid", scope, data, tenant });
      } else if (tenant.aktif && sesi.wa && !tenant.akunGid &&
          normalisasiWa(tenant.wa) === sesi.wa) {
        kandidat.push({ jenis: "wa", scope, data, tenant });
      }
    }
  }
  const tingkat = (k) => (k.tenant.aktif ? (k.jenis === "akunGid" ? 0 : 1) : 2);
  kandidat.sort((a, b) => tingkat(a) - tingkat(b));
  if (!kandidat.length) return null;
  const setingkat = kandidat.filter((k) => tingkat(k) === tingkat(kandidat[0]));
  if (setingkat.length > 1) {
    gagal(403, "Akun/nomor WhatsApp ini tercatat sebagai penghuni aktif di lebih dari satu kamar, jadi KamarKos tidak menebak kamarmu. Hubungi pemilik kos untuk memastikan ikatan kamarmu.");
  }
  const ikatan = kandidat[0];
  if (ikatan.jenis === "wa") {
    ikatan.tenant.akunGid = sesi.gid;
    const kamar = ikatan.data.state.rooms.find((r) => r.id === ikatan.tenant.roomId);
    aktivitas(ikatan.data.state,
      `Akun Kasol penghuni ${ikatan.tenant.nama} terikat ke kamar ${kamar?.nama ?? ""} lewat nomor WhatsApp yang sama dengan catatan penghuni.`,
      aktor(ikatan.data.state, sesi));
    simpan(ikatan.data, ikatan.scope);
  }
  return ikatan;
}
const PESAN_BELUM_TERIKAT =
  "Nomor WhatsApp akun penghuni ini belum terikat kamar, hubungi pemilik kos untuk memastikan nomor ini tercatat sebagai penghuni kamar kamu.";
// Aksi yang boleh untuk penghuni terikat. uploadPhoto adalah pendukung
// wajib bukti bayar/foto komplain (foto bukti memang wajib), dan
// kasolProxy/sesi Kasol adalah jalur masuk akunnya sendiri (allowlist
// proxy tetap berlaku; data kos tidak lewat sana). Sisanya 403.
const AKSI_PENGHUNI = new Set([
  "getState", "submitPaymentProof", "createTicket", "saveState",
  "uploadPhoto", "kasolProxy",
  "getKasolSessions", "saveKasolSession", "refreshKasolSession",
]);

// QA-18: saveState penghuni HANYA menambah satu tiket komplain
// kamarnya sendiri (jalur TicketForm asTenantId klien saat ini),
// divalidasi ketat terhadap state terfilter yang memang ia terima.
// State penuh pemilik tidak pernah diganti state terfilter kirimannya;
// yang diterapkan ke state penuh hanya tiket barunya.
function tiketBaruDariSimpanPenghuni(lama, baru, ikatan, data) {
  const tolak = (pesan) => gagal(403, `${pesan} Perubahan tidak disimpan.`);
  if (!ikatan.tenant.aktif) {
    tolak("Kamu sudah tercatat keluar dari kos ini, laporan komplain baru tidak bisa dibuat.");
  }
  const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const terfilter = stateUntukPenghuni(lama, ikatan.tenant.id);
  if (!sama(Object.keys(baru).sort(), Object.keys(terfilter).sort())) {
    tolak("Penghuni hanya bisa menambah satu laporan komplain kamarnya sendiri.");
  }
  const LABEL = { kos: "profil kos", rooms: "kamar", tenants: "data penghuni",
    bills: "tagihan", payments: "pembayaran", meters: "meteran",
    expenses: "pengeluaran", history: "riwayat periode" };
  for (const k of ["version", "today", "period", "contoh", ...Object.keys(LABEL)]) {
    if (!sama(baru[k], terfilter[k])) {
      tolak(`Penghuni tidak bisa mengubah ${LABEL[k] ?? k} lewat penyimpanan data. Penghuni hanya bisa menambah satu laporan komplain kamarnya sendiri.`);
    }
  }
  const tiketLama = new Map(terfilter.tickets.map((t) => [t.id, t]));
  const tiketBaru = [];
  for (const t of baru.tickets) {
    const tLama = tiketLama.get(t.id);
    if (!tLama) { tiketBaru.push(t); continue; }
    if (!sama(tLama, t)) tolak("Tiket yang sudah ada tidak bisa diubah penghuni.");
    tiketLama.delete(t.id);
  }
  if (tiketLama.size) tolak("Tiket yang sudah ada tidak bisa dihapus penghuni.");
  if (tiketBaru.length !== 1) {
    tolak(tiketBaru.length === 0
      ? "Tidak ada laporan komplain baru di kiriman ini. Penghuni hanya bisa menyimpan laporan komplain kamarnya sendiri."
      : "Penghuni hanya bisa menambah satu laporan komplain dalam sekali kirim.");
  }
  // Aktivitas kiriman klien (withActivity) boleh kosong atau satu
  // catatan baru; teksnya tidak dipercaya — server menulis catatannya
  // sendiri saat tiket diterapkan.
  const akt = baru.activity ?? [];
  if (!Array.isArray(akt) || akt.length > 1 ||
      (akt.length === 1 && (akt[0].tanggal !== lama.today ||
        typeof akt[0].teks !== "string" || !akt[0].teks.trim() ||
        typeof akt[0].oleh !== "string" || !akt[0].oleh.trim()))) {
    tolak("Catatan aktivitas tidak bisa diubah penghuni.");
  }
  return validasiTiketBaruPenghuni(lama, tiketBaru[0], ikatan, data);
}
function validasiTiketBaruPenghuni(s, t, ikatan, data) {
  const tolak = (pesan) => gagal(403, `${pesan} Laporan tidak disimpan.`);
  if (!t || typeof t !== "object") tolak("Laporan komplain tidak terbaca.");
  if (t.roomId !== ikatan.tenant.roomId || t.tenantId !== ikatan.tenant.id) {
    tolak("Penghuni hanya bisa melapor komplain untuk kamarnya sendiri.");
  }
  if (t.status !== "baru" || (t.biaya ?? 0) !== 0 || t.selesaiPada != null) {
    tolak("Laporan komplain baru harus berstatus baru tanpa biaya perbaikan.");
  }
  if (typeof t.judul !== "string" || !t.judul.trim()) {
    gagal(400, "Judul komplain wajib diisi, misalnya Keran bocor.");
  }
  if (t.judul.trim().length > 200 || String(t.kategori ?? "").length > 50 ||
      String(t.keterangan ?? "").length > 2000) {
    gagal(400, "Judul/keterangan komplain terlalu panjang. Ringkas dulu lalu kirim lagi.");
  }
  const fotoKey = t.fotoKey ?? null;
  if (fotoKey !== null && (!String(fotoKey).startsWith("foto/") || !data.fotos?.[fotoKey])) {
    tolak("Foto komplain belum terunggah di server. Unggah fotonya dulu lalu kirim laporan lagi.");
  }
  const dupe = s.tickets.find((x) => x.roomId === t.roomId && x.status !== "selesai" &&
    x.judul.toLowerCase() === t.judul.trim().toLowerCase());
  if (dupe) {
    gagal(400, `Laporan "${dupe.judul}" sudah ada sebagai tiket terbuka untuk kamarmu, tidak dibuat dobel. Pemilik/penjaga sedang menanganinya.`);
  }
  return {
    id: typeof t.id === "string" && t.id && !s.tickets.some((x) => x.id === t.id)
      ? t.id : uid("tiket"),
    roomId: ikatan.tenant.roomId, tenantId: ikatan.tenant.id,
    kategori: String(t.kategori ?? "Lainnya").trim() || "Lainnya",
    judul: t.judul.trim(), keterangan: String(t.keterangan ?? "").trim(),
    status: "baru", penanggungJawab: "Belum ditentukan",
    dibuat: s.today, selesaiPada: null, biaya: 0, fotoKey,
  };
}

// ------------------------------------------------------------ proxy Supabase
const RPC_IZIN = new Set([
  "app_my_access", "account_my_profile", "app_bind_client", "app_list_members", "app_add_member",
  "app_set_member_role", "app_remove_member", "device_known",
  "referral_capture_attribution", "referral_resolve_attribution", "referral_my_attribution", "referral_clear_attribution",
  "referral_validate_code",
]);
// Origin yang boleh jadi tujuan balik OAuth Google (redirect_to).
// Harus sama dengan allowlist Supabase Auth; server hanya MEMBANGUN
// URL authorize (tanpa anon key di dalamnya), browser yang navigasi.
const ORIGIN_GOOGLE_IZIN = new Set([
  "http://localhost:8090", "http://127.0.0.1:8090",
  "https://kamarkos-git-preview-mcfury.vercel.app",
  "https://kamarkos-mcfury.vercel.app",
  "https://kamarkos.kasirsolo.com",
]);
function urlAuthorizeGoogle(path) {
  const q = new URLSearchParams(path.slice(path.indexOf("?") + 1));
  const redirectTo = q.get("redirect_to") || "";
  const challenge = q.get("code_challenge") || "";
  let tujuan;
  try { tujuan = new URL(redirectTo); } catch { return null; }
  if (q.get("provider") !== "google" || q.get("code_challenge_method") !== "s256" ||
      !/^[A-Za-z0-9_-]{43,128}$/.test(challenge) ||
      !ORIGIN_GOOGLE_IZIN.has(tujuan.origin) || tujuan.pathname !== "/" ||
      tujuan.searchParams.get("google") !== "callback") return null;
  const params = new URLSearchParams({
    provider: "google", redirect_to: redirectTo,
    scopes: "openid email profile", code_challenge: challenge,
    code_challenge_method: "s256", prompt: "select_account",
  });
  return `${SUPABASE_URL}/auth/v1/authorize?${params}`;
}
async function kasolProxy(args, sesi) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) { pesanEnvKeConsole("meneruskan permintaan Akun Kasol"); gagal(503, PESAN_ENV); }
  const { method, path } = args;
  // Mulai OAuth Google: klien minta URL authorize PKCE, server
  // memvalidasi tujuan balik + challenge lalu mengembalikan URL-nya.
  // Scope dikunci server (openid/email/profile saja).
  if (method === "GET" && typeof path === "string" && path.startsWith("/auth/v1/authorize?")) {
    const url = urlAuthorizeGoogle(path);
    if (!url) {
      return { status: 400, bodyJson: JSON.stringify({ code: "redirect_not_allowed", message: "Alamat balik Google untuk halaman ini belum diizinkan." }) };
    }
    return { status: 200, bodyJson: JSON.stringify({ url }) };
  }
  // QA-20: allowlist sempit per metode. Tanpa sesi lokal hanya jalur
  // yang memang perlu untuk masuk/daftar/Google; sisanya wajib sesi
  // akun asli terverifikasi server (mode contoh dan anon-login tidak
  // dihitung sesi). Metode di luar daftar — termasuk DELETE ke
  // clients/kamarkos_records — ditolak di sini, tidak diteruskan.
  const sesiAsli = Boolean(sesi && !sesi.contoh && sesi.gid !== "anon-login" && sesi.userId);
  const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(path || "");
  const tanpaSesi =
    (method === "POST" && path === "/auth/v1/token?grant_type=password") ||
    (method === "POST" && path === "/auth/v1/token?grant_type=pkce") ||
    (method === "POST" && path === "/auth/v1/signup") ||
    (method === "POST" && path === "/functions/v1/account-register") ||
    // Keluar: klien sudah menghapus sesi lokal sebelum memanggil, jadi
    // header sesi kosong; token yang dicabut itu sendiri kredensialnya.
    (method === "POST" && path === "/auth/v1/logout?scope=local" && Boolean(args.accessToken));
  // QA-18: proxy penghuni hanya jalur akunnya sendiri (peran/profil/
  // keluar/Google/QRIS publik). Records katalog, anggota, dan lisensi
  // pemilik tidak pernah lewat sesi penghuni — sinkron cloud adalah
  // urusan pemilik, RLS produksi tahap 5 tetap pagar terakhirnya.
  const RPC_PENGHUNI = new Set(["app_my_access", "account_my_profile"]);
  const denganSesiPenghuni = sesiAsli && sesi?.role === "penghuni" && (
    (method === "POST" && path === "/auth/v1/logout?scope=local") ||
    (method === "POST" && path === "/functions/v1/account-google") ||
    (method === "PUT" && path === "/auth/v1/user") ||
    (method === "POST" && rpc && RPC_PENGHUNI.has(rpc[1])) ||
    (method === "GET" && path === "/rest/v1/settings?key=in.(qris_url,bank_info)&select=key,value")
  );
  // QA-45: penjaga sama sempitnya dengan penghuni di proxy — records/
  // clients tulis dan RPC kelola anggota khusus pemilik. Klien penjaga
  // tidak sinkron cloud; token penjaga manual tidak boleh menulis
  // record pemilik melewati cekSimpanPenjaga.
  const denganSesi = sesi?.role === "penghuni" || sesi?.role === "penjaga"
    ? (sesiAsli && (
    (method === "POST" && path === "/auth/v1/logout?scope=local") ||
    (method === "POST" && path === "/functions/v1/account-google") ||
    (method === "PUT" && path === "/auth/v1/user") ||
    (method === "POST" && rpc && RPC_PENGHUNI.has(rpc[1])) ||
    (method === "GET" && path === "/rest/v1/settings?key=in.(qris_url,bank_info)&select=key,value")
  )) : sesiAsli && (
    (method === "POST" && path === "/auth/v1/logout?scope=local") ||
    (method === "POST" && path === "/functions/v1/account-google") ||
    (method === "PUT" && path === "/auth/v1/user") ||
    (method === "POST" && rpc && RPC_IZIN.has(rpc[1])) ||
    (/^\/rest\/v1\/(clients|kamarkos_records)(\?.*)?$/.test(path || "") &&
      ["GET", "POST", "PATCH"].includes(method)) ||
    (/^\/rest\/v1\/(licenses|products)\?.*$/.test(path || "") && method === "GET") ||
    (method === "GET" && path === "/rest/v1/settings?key=in.(qris_url,bank_info)&select=key,value")
  );
  const izin = tanpaSesi || denganSesi;
  if (!izin || typeof path !== "string" || path.includes("..") || path.includes("\\")) {
    console.error("[KamarKos] permintaan layanan Akun Kasol ditolak allowlist", { method, path, sesiAsli });
    return { status: 400, bodyJson: JSON.stringify({ code: "path_not_allowed", message: "Permintaan ini tidak diizinkan server KamarKos. Masuk Akun Kasol dulu, lalu coba lagi." }) };
  }
  const headers = { apikey: SUPABASE_ANON_KEY, "content-type": "application/json" };
  if (args.accessToken) headers.authorization = `Bearer ${args.accessToken}`;
  // Header prefer hanya nilai yang benar-benar dipakai klien.
  const PREFER_IZIN = new Set(["return=representation", "return=minimal", "resolution=merge-duplicates,return=minimal", "resolution=merge-duplicates,return=representation"]);
  if (args.prefer && PREFER_IZIN.has(args.prefer)) headers.prefer = args.prefer;
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method, headers, body: args.bodyJson ?? undefined,
  }).catch(() => null);
  if (!res) return { status: 0, bodyJson: "" };
  return { status: res.status, bodyJson: await res.text() };
}

// ------------------------------------------------------------ actions
const OWNER_ONLY = {
  deleteAllData: "Menghapus semua data hanya bisa dilakukan pemilik.",
  exportData: "Backup data hanya bisa dibuat pemilik.",
  importData: "Impor data hanya bisa dilakukan pemilik.",
  setApiKey: "API key AI hanya bisa diatur pemilik.",
  deleteApiKey: "API key AI hanya bisa diatur pemilik.",
  testApiKey: "API key AI hanya bisa diuji pemilik.",
  createWorkspace: "Membuat kos hanya bisa dilakukan pemilik.",
  archivePayment: "Mengarsipkan pembayaran hanya bisa dilakukan pemilik.",
  checkoutTenant: "Mengeluarkan penghuni dan refund deposit hanya bisa dilakukan pemilik.",
};
async function jalankanAction(sesi, action, args) {
  cekRoleKlien(sesi, args);
  if (OWNER_ONLY[action]) hanyaPemilik(sesi, OWNER_ONLY[action]);
  // QA-18: penghuni membaca workspace PEMILIK tempat ia terikat, bukan
  // scope gid-nya sendiri. Aksi di luar daftar penghuni ditolak
  // spesifik sebelum menyentuh data apa pun.
  let ikatan = null;
  let scope = sesi.gid;
  let data;
  if (sesi.role === "penghuni" && sesi.gid !== "anon-login") {
    if (!AKSI_PENGHUNI.has(action)) {
      gagal(403, "Penghuni hanya bisa melihat tagihan dan depositnya sendiri, mengirim bukti bayar tagihannya sendiri, dan melapor komplain kamarnya sendiri. Permintaan lain ditolak.");
    }
    // Jalur masuk akunnya sendiri (proxy Akun Kasol + sesi tersimpan)
    // tidak menunggu ikatan kamar — kalau ikut diblokir, penghuni
    // belum terikat tidak bisa masuk sama sekali untuk membaca pesan
    // belum terikatnya. Datanya scope gid-nya sendiri, bukan kos.
    const AKSI_INFRA = ["kasolProxy", "getKasolSessions", "saveKasolSession", "refreshKasolSession"];
    if (AKSI_INFRA.includes(action)) {
      data = bacaScope(scope);
    } else {
      ikatan = cariIkatanPenghuni(sesi);
      if (!ikatan) gagal(403, PESAN_BELUM_TERIKAT);
      scope = ikatan.scope;
      data = ikatan.data;
    }
  } else {
    data = bacaScope(scope);
  }
  // Sesi Kasol tersimpan per pengguna terverifikasi, bukan per scope:
  // penjaga/penghuni yang berbagi workspace tidak pernah menerima
  // token pemilik.
  if (sesi.userId) {
    data.sessionsPengguna ??= {};
    data.sessions = data.sessionsPengguna[sesi.userId] ??= { akun: null, anon: null };
  }
  const R = () => responsState(data, sesi, ikatan);

  switch (action) {
    case "getState": return R();
    case "loadExample": {
      // QA-19: data contoh tidak pernah masuk scope akun asli, walau
      // masih kosong — akun asli mulai dari buat kos sendiri.
      if (!sesi.contoh) gagal(403, "Data contoh hanya bisa dimuat di mode contoh. Data akun aslimu tidak diubah.");
      data.state = lengkapiSeed(JSON.parse(seedStateJson()));
      data.mode = "contoh"; simpan(data, scope); return R();
    }
    case "saveState": {
      const baru = validasiState(parseJson(args.stateJson, "Data tidak terbaca, perubahan tidak disimpan."));
      if (args.expectedRevision !== undefined && args.expectedRevision !== data.revision && data.state) {
        // Revisi basi: tetap terima bila isi sama, tolak bila beda (anti timpa diam-diam).
        if (JSON.stringify(baru) !== JSON.stringify(data.state)) {
          gagal(409, "Data sudah berubah di tempat lain. Muat ulang dulu, lalu ulangi perubahanmu.");
        }
        return R();
      }
      if (sesi.role === "penghuni") {
        // QA-18: hanya satu tiket komplain kamarnya sendiri yang
        // diterapkan ke state penuh pemilik (lihat
        // tiketBaruDariSimpanPenghuni); sisanya ditolak spesifik.
        const s = wajibState(data);
        const tiket = tiketBaruDariSimpanPenghuni(s, baru, ikatan, data);
        s.tickets = [tiket, ...s.tickets];
        const kamar = s.rooms.find((r) => r.id === tiket.roomId);
        aktivitas(s, `Komplain baru kamar ${kamar?.nama ?? ""}: ${tiket.judul}.`,
          `${ikatan.tenant.nama} (penghuni)`);
        simpan(data, scope); return R();
      }
      if (sesi.role === "penjaga") cekSimpanPenjaga(data.state, baru);
      // QA-47: rincian refund deposit hanya lahir dari checkoutTenant
      // (alasan+foto nyata+audit). Lewat saveState rincian yang sudah
      // tercatat tidak bisa diubah/dihapus, dan rincian baru karangan
      // ditolak — yang dilihat penghuni tidak ditulis ulang diam-diam.
      if (data.state) {
        const lamaTenant = new Map(data.state.tenants.map((t) => [t.id, t]));
        for (const t of baru.tenants) {
          const refundLama = lamaTenant.get(t.id)?.refundDeposit ?? null;
          const refundBaru = t.refundDeposit ?? null;
          if (JSON.stringify(refundLama) !== JSON.stringify(refundBaru)) {
            gagal(403, `Rincian refund deposit ${t.nama ?? "penghuni"} terkunci sesudah checkout dan tidak bisa diubah lewat penyimpanan data. Koreksi refund dicatat pemilik sebagai catatan baru, rincian aslinya tetap. Perubahan tidak disimpan.`);
          }
        }
        // QA-44: catatan aktivitas BARU ditulis ulang server — oleh
        // dari sesi terverifikasi, tanggal hari ini. Teks klien boleh
        // menggambarkan tindakannya, tetapi tidak bisa mengaku
        // persetujuan pemilik bila yang menyimpan penjaga.
        const aktLamaIds = new Set((data.state.activity ?? []).map((a) => a.id));
        baru.activity = (baru.activity ?? []).map((a) => aktLamaIds.has(a.id) ? a : {
          id: typeof a.id === "string" && a.id ? a.id : uid("akt"),
          tanggal: baru.today,
          teks: String(a.teks ?? "").slice(0, 500),
          oleh: aktor(baru, sesi),
        });
      }
      // Deposit transparan: perubahan deposit lewat saveState pemilik
      // dicatat aktivitas (banding lama-baru per penghuni; penghuni
      // baru berdeposit di kos yang sudah ada ikut tercatat), supaya
      // penghuni/pemilik bisa menelusuri kapan deposit berubah.
      if (sesi.role === "pemilik" && data.state) {
        const lamaMap = new Map(data.state.tenants.map((t) => [t.id, t]));
        const rpD = (n) => `Rp${n.toLocaleString("id-ID")}`;
        for (const t of baru.tenants) {
          const depositLama = lamaMap.get(t.id)?.deposit ?? 0;
          const depositBaru = t.deposit ?? 0;
          if (depositBaru !== depositLama) {
            baru.activity = [{
              id: uid("akt"), tanggal: baru.today,
              teks: lamaMap.has(t.id)
                ? `Deposit ${t.nama} berubah dari ${rpD(depositLama)} menjadi ${rpD(depositBaru)}.`
                : `Deposit ${t.nama} tercatat ${rpD(depositBaru)} saat masuk.`,
              oleh: aktor(baru, sesi),
            }, ...(baru.activity ?? [])].slice(0, 60);
          }
        }
      }
      // P1-2 pendukung: status tersimpan selalu turunan pembayaran nyata.
      data.state = normalisasiStatusTagihan(baru); if (data.mode === "empty") data.mode = sesi.contoh ? "contoh" : "active";
      simpan(data, scope); return R();
    }
    case "createWorkspace": {
      data.state = normalisasiStatusTagihan(validasiState(parseJson(args.stateJson, "Data kos baru tidak terbaca.")));
      data.mode = sesi.contoh ? "contoh" : "active"; simpan(data, scope); return R();
    }
    case "deleteAllData": {
      data.state = null; data.mode = "empty"; data.apiKey = null; data.fotos = {};
      simpan(data, scope); return R();
    }
    case "exportData": {
      const s = wajibState(data);
      return { json: JSON.stringify({ app: "KamarKos", schemaVersion: 2, mode: data.mode, data: s }, null, 2), schemaVersion: 2 };
    }
    case "importData": {
      const env = parseJson(args.json, "Berkas backup tidak bisa dibaca.");
      data.state = normalisasiStatusTagihan(validasiState(env.data ?? env));
      data.mode = sesi.contoh ? "contoh" : "active"; simpan(data, scope); return R();
    }
    case "confirmPayment": case "rejectPayment": {
      // QA-19: konfirmasi/tolak bukti hanya pemilik — uang transfer/
      // QRIS masuk rekening pemilik, penjaga tidak melunaskan sendiri
      // bukti yang dia kirim/terima.
      if (sesi.role !== "pemilik") gagal(403, "Konfirmasi bukti pembayaran hanya bisa dilakukan pemilik. Penjaga mencatat pembayaran tunai yang diterimanya; bukti transfer/QRIS menunggu pemilik memeriksa mutasi rekening.");
      const s = wajibState(data);
      // P1-1: confirm pakai logika patch (foto sama tak bisa diterima 2x,
      // bukti dobel menunggu ditolak otomatis saat tagihan lunas, kredit
      // kelebihan = selisih baru saja). Reject: pagar yang sama.
      data.state = jalankanP1(() => action === "confirmPayment"
        ? confirmPaymentInState(s, args.paymentId, sesi.role)
        : rejectPaymentInState(s, args.paymentId, sesi.role));
      simpan(data, scope); return R();
    }
    case "submitPaymentProof": {
      const jumlahBukti = nominalBulat(args.jumlah,
        "Nominal bukti pembayaran harus bilangan bulat lebih dari Rp0. Nominal negatif atau nol tidak dicatat.");
      if (jumlahBukti <= 0) gagal(400, "Nominal bukti pembayaran harus bilangan bulat lebih dari Rp0. Nominal negatif atau nol tidak dicatat.");
      const s = wajibState(data);
      // QA-19: penjaga tidak mengirim bukti atas nama penghuni —
      // rantai unggah foto sendiri -> submit -> confirm sendiri
      // tertutup di pintu pertama juga.
      if (sesi.role === "penjaga") {
        gagal(403, "Penjaga tidak bisa mengirim bukti pembayaran atas nama penghuni. Penghuni mengirim buktinya sendiri, pemilik yang mengonfirmasi; penjaga mencatat tunai yang diterimanya.");
      }
      if (sesi.role === "penghuni") {
        // QA-18: bukti hanya untuk tagihan dirinya sendiri, metode
        // transfer/QRIS, dan foto buktinya benar-benar terunggah di
        // workspace pemilik (bukan kunci karangan berpola foto/).
        const bill = s.bills.find((b) => b.id === args.billId);
        if (!bill || bill.tenantId !== ikatan.tenant.id ||
            (args.tenantId && args.tenantId !== ikatan.tenant.id)) {
          gagal(403, "Penghuni hanya bisa mengirim bukti bayar untuk tagihannya sendiri.");
        }
        if (!["transfer", "qris"].includes(args.metode ?? "transfer")) {
          gagal(400, "Bukti bayar penghuni hanya untuk transfer atau QRIS. Pembayaran tunai dicatat pemilik/penjaga yang menerimanya.");
        }
      }
      if (!args.buktiKey || !data.fotos?.[args.buktiKey]) {
        gagal(400, "Foto bukti pembayaran wajib diunggah dulu sebelum bukti bayar dikirim.");
      }
      // P1-1: foto wajib, anti-dobel foto/nominal, cocok terhadap SISA.
      data.state = jalankanP1(() => submitProofInState(s, {
        billId: args.billId,
        tenantId: sesi.role === "penghuni" ? ikatan.tenant.id
          : args.tenantId ?? s.bills.find((b) => b.id === args.billId)?.tenantId,
        jumlah: jumlahBukti,
        metode: args.metode ?? "transfer", buktiKey: args.buktiKey ?? null,
      }));
      simpan(data, scope); return R();
    }
    case "recordPayment": {
      if (sesi.role === "penghuni") gagal(403, "Mencatat pembayaran diterima hanya untuk pemilik/penjaga. Penghuni mengirim bukti bayar saja.");
      const s = wajibState(data);
      const bill = s.bills.find((b) => b.id === args.billId);
      if (!bill) gagal(404, "Tagihan tidak ditemukan.");
      if (args.tenantId && args.tenantId !== bill.tenantId) gagal(400, "Tagihan ini bukan milik penghuni tersebut.");
      const metode = args.metode ?? "tunai";
      if (!["tunai", "transfer", "qris"].includes(metode)) {
        gagal(400, "Metode pembayaran harus tunai, transfer, atau QRIS.");
      }
      // QA-19: penjaga hanya mencatat uang tunai yang dia terima;
      // transfer/QRIS masuk rekening pemilik, buktinya dikonfirmasi.
      if (sesi.role === "penjaga" && metode !== "tunai") {
        gagal(403, "Penjaga hanya bisa mencatat pembayaran tunai. Pembayaran transfer/QRIS dikonfirmasi pemilik dari buktinya.");
      }
      const jumlah = nominalBulat(args.jumlah,
        "Nominal pembayaran harus bilangan bulat lebih dari Rp0, misalnya Rp50.000. Nominal negatif atau nol tidak dicatat.");
      if (jumlah <= 0) gagal(400, "Nominal pembayaran harus bilangan bulat lebih dari Rp0, misalnya Rp50.000. Nominal negatif atau nol tidak dicatat.");
      const sisaSebelum = sisaOf(s, bill);
      const paidBefore = paidOf(s, bill.id);
      // Kredit kelebihan hanya selisih BARU (pola confirm P1), bukan
      // seluruh kelebihan dihitung ulang tiap pembayaran.
      const excess = Math.max(0, paidBefore + jumlah - bill.total) - Math.max(0, paidBefore - bill.total);
      s.payments.push({
        id: uid("bayar"), billId: bill.id, roomId: bill.roomId,
        tenantId: bill.tenantId, jumlah, metode,
        status: "diterima", cocok: jumlah === sisaSebelum,
        buktiKey: args.buktiKey ?? null, dicatatOleh: aktor(s, sesi),
        tanggal: s.today, catatan: args.catatan ?? "",
      });
      if (excess > 0) {
        const tenant = s.tenants.find((t) => t.id === bill.tenantId);
        if (tenant) tenant.kredit = (tenant.kredit ?? 0) + excess;
      }
      recomputeBill(s, bill);
      aktivitas(s, `${aktor(s, sesi)} mencatat pembayaran Rp${jumlah.toLocaleString("id-ID")}${excess > 0 ? `, kelebihan Rp${excess.toLocaleString("id-ID")} jadi kredit bulan depan` : ""}.`, aktor(s, sesi));
      simpan(data, scope); return R();
    }
    case "archivePayment": {
      const s = wajibState(data);
      // P1-1: kredit kelebihan ditarik penuh, termasuk yang sudah jadi
      // potongan tagihan berikut (tidak ada kredit hantu tertinggal).
      data.state = jalankanP1(() => archivePaymentInState(s, args.paymentId, sesi.role));
      simpan(data, scope); return R();
    }
    case "checkoutTenant": {
      // Khusus pemilik (OWNER_ONLY). QA-15 + prorata + deposit
      // transparan (keputusan Amin 22 Des 2026): refund sama persis
      // tampilan klien — deposit - potongan - tunggakan SEMUA periode
      // + kredit + sewa belum terpakai prorata keluar tengah bulan.
      // Potongan >0 wajib alasan tertulis + foto bukti terunggah;
      // rincian disimpan di tenant.refundDeposit supaya penghuni
      // melihatnya di akunnya, dan jejak auditnya di activity.
      const s = wajibState(data);
      const tenant = s.tenants.find((t) => t.id === args.tenantId);
      if (!tenant) gagal(404, "Penghuni tidak ditemukan.");
      if (!tenant.aktif) gagal(400, `${tenant.nama} sudah tercatat keluar, refund deposit tidak dicatat dua kali.`);
      const tanggal = args.tanggal || s.today;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) ||
          Number.isNaN(Date.parse(`${tanggal}T00:00:00Z`)) ||
          new Date(`${tanggal}T00:00:00Z`).toISOString().slice(0, 10) !== tanggal) {
        gagal(400, "Tanggal keluar belum benar. Tulis seperti 2026-12-31.");
      }
      const potongan = nominalBulat(args.potongan ?? 0,
        "Potongan deposit harus bilangan bulat Rp0 atau lebih.");
      if (potongan < 0) gagal(400, "Potongan deposit harus bilangan bulat Rp0 atau lebih.");
      const alasan = String(args.alasan ?? "").trim();
      const fotoKey = args.fotoKey ?? null;
      if (potongan > 0 && !alasan) {
        gagal(400, "Potongan deposit wajib disertai alasan tertulis yang bisa dibaca penghuni. Tulis alasannya dulu, refund belum dicatat.");
      }
      if (potongan > 0 && !fotoKey) {
        gagal(400, "Potongan deposit wajib disertai foto bukti (kerusakan/kondisi kamar saat keluar). Unggah fotonya dulu, refund belum dicatat.");
      }
      if (fotoKey !== null && (!String(fotoKey).startsWith("foto/") || !data.fotos?.[fotoKey])) {
        gagal(400, "Foto bukti potongan deposit belum terunggah di server. Unggah fotonya dulu lalu catat keluar lagi.");
      }
      const deposit = tenant.deposit ?? 0;
      const kredit = Math.max(0, tenant.kredit ?? 0);
      const tunggakan = s.bills
        .filter((b) => b.tenantId === tenant.id && b.status !== "lunas")
        .reduce((sum, b) => sum + sisaOf(s, b), 0);
      // Prorata keluar: tagihan periode bulan keluar, sewa komponen
      // tagihan itu, rumus prorataSewa yang sama dengan klien.
      const billBerjalan = s.bills.find(
        (b) => b.tenantId === tenant.id && b.period === tanggal.slice(0, 7));
      // QA-43: masuk+keluar bulan sama tidak prorata dua kali —
      // sewa penuh dari harga kamar + tambahan orang.
      const kamarKeluar = s.rooms.find((r) => r.id === tenant.roomId);
      const sewaPenuhKeluar = kamarKeluar
        ? kamarKeluar.harga + Math.max(0, (tenant.orang ?? 1) - 1) * (kamarKeluar.tarifTambahan ?? 0)
        : billBerjalan?.komponen.sewa ?? 0;
      const proKeluar = billBerjalan
        ? sewaBelumTerpakaiKeluar(billBerjalan.komponen.sewa, sewaPenuhKeluar,
            tenant.masuk, tanggal, billBerjalan.period)
        : null;
      const sewaBelumTerpakai = proKeluar ? proKeluar.belumTerpakai : 0;
      const refundMentah = deposit - potongan - tunggakan + kredit + sewaBelumTerpakai;
      const refund = Math.max(0, refundMentah);
      const kelebihan = Math.max(0, -refundMentah);
      const rp = (n) => `Rp${n.toLocaleString("id-ID")}`;
      const pelaku = aktor(s, sesi);
      tenant.aktif = false; tenant.keluarPada = tanggal;
      tenant.kredit = 0; // kredit sudah dibayarkan/dipotong dalam hitungan ini
      tenant.refundDeposit = {
        deposit, potongan, alasan, fotoKey, tunggakan, kredit,
        sewaBelumTerpakai, refund, kelebihan, tanggal, oleh: pelaku,
      };
      const rincianProrata = proKeluar
        ? `sewa belum terpakai prorata ${rp(sewaBelumTerpakai)} ` +
          `(keluar tgl ${Number(tanggal.slice(8, 10))}, tinggal ${proKeluar.hariTinggal}/${proKeluar.hariBulan} hari, ` +
          `sisa ${proKeluar.hariBulan - Number(tanggal.slice(8, 10))} hari dari sewa ${rp(billBerjalan.komponen.sewa)})`
        : `sewa belum terpakai prorata ${rp(0)} (tidak ada tagihan periode ${tanggal.slice(0, 7)})`;
      const rincian =
        `Keluar ${tanggal} oleh ${pelaku}: deposit ${rp(deposit)}, potongan ${rp(potongan)}` +
        `${alasan ? ` (${alasan})` : ""}${fotoKey ? `, foto bukti ${fotoKey}` : ""}, ` +
        `tunggakan semua periode ${rp(tunggakan)}, kredit ${rp(kredit)}, ` +
        `${rincianProrata}, refund ${rp(refund)}.` +
        (kelebihan > 0
          ? ` Kelebihan potongan/tunggakan ${rp(kelebihan)} di atas deposit+kredit+sewa belum terpakai tercatat sebagai sisa kewajiban ${tenant.nama} yang belum terbayar.`
          : "");
      tenant.catatanKeluar = [tenant.catatanKeluar, rincian].filter(Boolean).join(" ");
      if (refund > 0) {
        s.expenses.push({ id: uid("keluar"), tanggal, kategori: "Refund deposit",
          keterangan: `Refund deposit ${tenant.nama} — deposit ${rp(deposit)} - potongan ${rp(potongan)}${alasan ? ` (${alasan})` : ""}${fotoKey ? `, foto bukti ${fotoKey}` : ""} - tunggakan ${rp(tunggakan)} + kredit ${rp(kredit)} + ${rincianProrata}`,
          jumlah: refund, ticketId: null });
      }
      aktivitas(s, `${tenant.nama} keluar. ${rincian}`, pelaku);
      simpan(data, scope); return R();
    }
    case "recordMeter": {
      if (sesi.role === "penghuni") gagal(403, "Mencatat meteran hanya untuk pemilik/penjaga.");
      const s = wajibState(data);
      if (!["listrik", "air"].includes(args.jenis)) gagal(400, "Jenis meteran harus listrik atau air.");
      // QA-10: angka meteran desimal koma diterima server persis
      // seperti diketik ("1506,5" = 1506.5, bukan 15065).
      const angkaMeter = (v) => typeof v === "string"
        ? Number(v.trim().replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."))
        : v;
      args = { ...args, awal: angkaMeter(args.awal), akhir: angkaMeter(args.akhir) };
      if (!Number.isFinite(args.awal) || !Number.isFinite(args.akhir) || args.awal < 0 || args.akhir < args.awal) {
        gagal(400, "Angka meteran akhir tidak boleh lebih kecil dari angka awal.");
      }
      // QA-19: mencatat meteran baru boleh penjaga; MENGOREKSI
      // meteran periode berjalan yang sudah tercatat (mengubah total
      // tagihan) khusus pemilik.
      const meterLama = s.meters.find((m) => m.roomId === args.roomId && m.jenis === args.jenis && m.period === s.period);
      if (meterLama && sesi.role !== "pemilik" &&
          (meterLama.awal !== args.awal || meterLama.akhir !== args.akhir)) {
        gagal(403, "Meteran periode ini sudah tercatat. Koreksi angka meteran yang mengubah total tagihan hanya bisa dilakukan pemilik.");
      }
      const tarif = args.jenis === "listrik" ? s.kos.tarifListrik : s.kos.tarifAir;
      const meter = { id: uid("meter"), roomId: args.roomId, period: s.period, jenis: args.jenis,
        awal: args.awal, akhir: args.akhir, tarif, fotoKey: args.fotoKey ?? null,
        dicatatOleh: aktor(s, sesi), tanggal: s.today };
      s.meters = [...s.meters.filter((m) => !(m.roomId === args.roomId && m.jenis === args.jenis && m.period === s.period)), meter];
      const bill = s.bills.find((b) => b.roomId === args.roomId && b.period === s.period);
      if (bill) {
        // P1-5: koreksi meteran simetris — kredit ditarik kembali saat
        // koreksi dibalik, bukan hanya ditambah saat turun.
        const komponenBaru = { ...bill.komponen,
          [args.jenis]: Math.max(0, Math.round((args.akhir - args.awal) * tarif)) };
        data.state = jalankanP1(() => koreksiTotalTagihan(s, bill.id, komponenBaru));
      }
      simpan(data, scope); return R();
    }
    case "createTicket": {
      // QA-18: jalur khusus buat tiket komplain. Penghuni dipaksa
      // kamar/dirinya sendiri (args kamar/penghuni lain ditolak);
      // pemilik/penjaga menyebut kamar (+penghuni aktifnya bila ada).
      const s = wajibState(data);
      let tiket;
      if (sesi.role === "penghuni") {
        if (!ikatan.tenant.aktif) {
          gagal(403, "Kamu sudah tercatat keluar dari kos ini, laporan komplain baru tidak bisa dibuat.");
        }
        if ((args.roomId && args.roomId !== ikatan.tenant.roomId) ||
            (args.tenantId && args.tenantId !== ikatan.tenant.id)) {
          gagal(403, "Penghuni hanya bisa melapor komplain untuk kamarnya sendiri.");
        }
        tiket = validasiTiketBaruPenghuni(s, {
          id: args.id, roomId: ikatan.tenant.roomId, tenantId: ikatan.tenant.id,
          kategori: args.kategori, judul: args.judul,
          keterangan: args.keterangan, status: "baru", biaya: 0,
          selesaiPada: null, fotoKey: args.fotoKey ?? null,
        }, ikatan, data);
      } else {
        const room = s.rooms.find((r) => r.id === args.roomId && !r.archived);
        if (!room) gagal(400, "Pilih kamar dulu — tiket tidak dibuat ke kamar tebakan.");
        if (typeof args.judul !== "string" || !args.judul.trim()) {
          gagal(400, "Judul komplain wajib diisi, misalnya Keran bocor.");
        }
        const tenantTiket = args.tenantId
          ? s.tenants.find((t) => t.id === args.tenantId)
          : s.tenants.find((t) => t.roomId === room.id && t.aktif);
        if (args.tenantId && (!tenantTiket || tenantTiket.roomId !== room.id)) {
          gagal(400, "Penghuni tiket ini tidak menempati kamar tersebut.");
        }
        const fotoKey = args.fotoKey ?? null;
        if (fotoKey !== null && (!String(fotoKey).startsWith("foto/") || !data.fotos?.[fotoKey])) {
          gagal(400, "Foto komplain belum terunggah di server. Unggah fotonya dulu lalu simpan tiket lagi.");
        }
        const dupe = s.tickets.find((x) => x.roomId === room.id && x.status !== "selesai" &&
          x.judul.toLowerCase() === args.judul.trim().toLowerCase());
        if (dupe) gagal(400, `Laporan "${dupe.judul}" sudah ada sebagai tiket terbuka untuk kamar ${room.nama}, tidak dibuat dobel.`);
        tiket = {
          id: uid("tiket"), roomId: room.id, tenantId: tenantTiket?.id ?? null,
          kategori: String(args.kategori ?? "Lainnya").trim() || "Lainnya",
          judul: args.judul.trim(), keterangan: String(args.keterangan ?? "").trim(),
          status: "baru", penanggungJawab: "Belum ditentukan",
          dibuat: s.today, selesaiPada: null, biaya: 0, fotoKey,
        };
      }
      s.tickets = [tiket, ...s.tickets];
      const kamarTiket = s.rooms.find((r) => r.id === tiket.roomId);
      aktivitas(s, `Komplain baru kamar ${kamarTiket?.nama ?? ""}: ${tiket.judul}.`,
        sesi.role === "penghuni" ? `${ikatan.tenant.nama} (penghuni)` : aktor(s, sesi));
      simpan(data, scope); return R();
    }
    case "updateTicket": {
      if (sesi.role === "penghuni") gagal(403, "Mengubah status/biaya tiket hanya untuk pemilik/penjaga.");
      const s = wajibState(data);
      const ticket = s.tickets.find((t) => t.id === args.ticketId);
      if (!ticket) gagal(404, "Tiket tidak ditemukan.");
      const biaya = nominalBulat(args.biaya ?? 0, "Biaya perbaikan harus bilangan bulat Rp0 atau lebih.");
      if (biaya < 0) gagal(400, "Biaya perbaikan harus bilangan bulat Rp0 atau lebih.");
      // QA-19: biaya tiket menjadi pengeluaran pemilik — mencatat/
      // mengubahnya khusus pemilik. Penjaga tetap bisa mengubah
      // status dan penanggung jawab tiket.
      if (sesi.role !== "pemilik" && biaya !== (ticket.biaya ?? 0)) {
        gagal(403, "Biaya perbaikan tiket hanya bisa dicatat pemilik karena menjadi pengeluaran kos. Penjaga bisa mengubah status tiketnya.");
      }
      Object.assign(ticket, { status: args.status, penanggungJawab: args.penanggungJawab, biaya,
        selesaiPada: args.status === "selesai" ? s.today : null });
      s.expenses = s.expenses.filter((e) => e.ticketId !== ticket.id);
      if (ticket.biaya > 0) {
        s.expenses.push({ id: uid("keluar"), tanggal: s.today, kategori: "Perbaikan",
          keterangan: ticket.judul, jumlah: ticket.biaya, ticketId: ticket.id });
      }
      simpan(data, scope); return R();
    }
    case "setTicketPhoto": {
      if (sesi.role === "penghuni") gagal(403, "Foto tiket hanya bisa diatur pemilik/penjaga.");
      const s = wajibState(data);
      const ticket = s.tickets.find((t) => t.id === args.ticketId);
      if (!ticket) gagal(404, "Tiket tidak ditemukan.");
      ticket.fotoKey = args.fotoKey ?? null;
      simpan(data, scope); return R();
    }
    case "uploadPhoto": {
      // Penghuni terikat boleh mengunggah foto bukti bayar/komplainnya
      // (tersimpan di workspace pemilik, hanya tampil balik ke dia
      // bila dirujuk datanya sendiri); yang belum terikat sudah
      // ditolak di gerbang ikatan sebelum sampai sini.
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.contentType)) {
        gagal(400, "Foto harus JPG, PNG, atau WebP maksimal 5 MB.");
      }
      const bytes = Buffer.from(args.dataBase64 || "", "base64");
      if (bytes.length === 0 || bytes.length > 5 * 1024 * 1024) gagal(400, "Foto harus JPG, PNG, atau WebP maksimal 5 MB.");
      const magic = bytes.subarray(0, 12).toString("hex");
      const cocokMagic = magic.startsWith("ffd8ff") || magic.startsWith("89504e47") ||
        (magic.startsWith("52494646") && magic.slice(16, 24) === "57454250");
      if (!cocokMagic) gagal(400, "Isi berkas bukan gambar JPG/PNG/WebP yang valid.");
      const key = `foto/${randomUUID()}`;
      data.fotos[key] = { contentType: args.contentType, dataBase64: args.dataBase64 };
      tulisScope(scope, data);
      return { key, url: `data:${args.contentType};base64,${args.dataBase64}` };
    }
    case "setApiKey": {
      if (!args.key || args.key.trim().length < 8) gagal(400, "API key terlalu pendek.");
      data.apiKey = args.key.trim(); tulisScope(scope, data);
      return { apiKeyMasked: `••••${data.apiKey.slice(-4)}` };
    }
    case "deleteApiKey": data.apiKey = null; tulisScope(scope, data); return { ok: true };
    case "testApiKey": {
      const key = args.key?.trim() || data.apiKey;
      if (!key) return { ok: false, provider: null, message: "Belum ada API key tersimpan. Isi dulu lalu uji." };
      return { ok: false, provider: null, message: "Uji API key ke provider belum dijalankan di host lokal ini; key tersimpan ter-masking saja." };
    }
    case "getKasolSessions": {
      // Sesi asli hanya untuk sesi terverifikasi/contoh; refresh token tidak
      // pernah dikembalikan ke klien (dihapus dari salinan).
      const bersih = (json) => {
        if (!json) return null;
        try { const s = JSON.parse(json); delete s.refreshToken; return JSON.stringify(s); } catch { return null; }
      };
      return { akunJson: bersih(data.sessions.akun), anonJson: bersih(data.sessions.anon) };
    }
    case "saveKasolSession": {
      if (!["akun", "anon"].includes(args.kind)) gagal(400, "Jenis sesi tidak dikenal.");
      data.sessions[args.kind] = args.sessionJson ?? null;
      tulisScope(scope, data); return { ok: true };
    }
    case "refreshKasolSession": {
      const raw = data.sessions[args.kind];
      if (!raw) return { state: "none", sessionJson: null, status: 0 };
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { state: "error", sessionJson: null, status: 503 };
      let refreshToken = null;
      try { refreshToken = JSON.parse(raw).refreshToken; } catch { /* abaikan */ }
      if (!refreshToken) return { state: "none", sessionJson: null, status: 0 };
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST", headers: { apikey: SUPABASE_ANON_KEY, "content-type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      }).catch(() => null);
      if (!res) return { state: "error", sessionJson: null, status: 0 };
      if (!res.ok) {
        if (res.status === 400 || res.status === 401) { data.sessions[args.kind] = null; tulisScope(scope, data); return { state: "revoked", sessionJson: null, status: res.status }; }
        return { state: "error", sessionJson: null, status: res.status };
      }
      const tok = await res.json();
      const lama = JSON.parse(raw);
      const baru = { ...lama, accessToken: tok.access_token, refreshToken: tok.refresh_token,
        expiresAt: tok.expires_at ?? Math.floor(Date.now() / 1000) + (tok.expires_in ?? 3600) };
      data.sessions[args.kind] = JSON.stringify(baru); tulisScope(scope, data);
      const { refreshToken: _buang, ...tanpaRefresh } = baru;
      return { state: "ok", sessionJson: JSON.stringify(tanpaRefresh), status: 200 };
    }
    case "getReferralAttribution": {
      const a = data.atribusi;
      if (!a || Date.parse(a.expiresAt) < Date.now()) { data.atribusi = null; tulisScope(scope, data); return { code: null, source: null, capturedAt: null, expiresAt: null }; }
      return a;
    }
    case "setReferralAttribution": {
      const captured = args.capturedAtMs ? Math.min(args.capturedAtMs, Date.now()) : Date.now();
      data.atribusi = { code: String(args.code).trim().toUpperCase(), source: args.source ?? "manual",
        capturedAt: new Date(captured).toISOString(),
        expiresAt: new Date(captured + 30 * 24 * 3600 * 1000).toISOString() };
      tulisScope(scope, data); return data.atribusi;
    }
    case "clearReferralAttribution": data.atribusi = null; tulisScope(scope, data); return { ok: true };
    case "kasolProxy": return kasolProxy(args, sesi);
    case "kasolValidateKode": {
      // QA-25: validator asli, bukan stub. Kontrak Control
      // (14-validator-kode-universal): referral_validate_code dengan
      // gid dari JWT sesi pembeli (p_buyer_gid kosong), bukan dari
      // kiriman klien. Hasil dipetakan ke HasilValidasiKode klien.
      const amount = nominalBulat(args.amount, "Nominal isi saldo harus bilangan bulat lebih dari Rp0.");
      if (amount <= 0) gagal(400, "Nominal isi saldo harus bilangan bulat lebih dari Rp0.");
      const code = String(args.code ?? "").trim();
      if (!code) gagal(400, "Kode belum diisi. Tulis kode referral/promo dulu.");
      if (sesi.contoh) {
        return { ok: false, valid: false, kind: null, reason: "mode_contoh", referralCode: null,
          promoCode: null, isFirstPurchase: null, amount, discountAmount: 0,
          discountSource: null, finalAmount: amount, feeEligible: false };
      }
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        pesanEnvKeConsole("memeriksa kode referral/promo");
        gagal(503, "Pemeriksaan kode belum bisa dilakukan karena layanan Akun Kasol belum terhubung di server ini. Isi saldo tetap bisa lanjut tanpa kode, atau coba lagi nanti.");
      }
      let tokenSesi = sesi.token ?? null;
      if (!tokenSesi && data.sessions.akun) {
        try { tokenSesi = JSON.parse(data.sessions.akun).accessToken ?? null; } catch { /* abaikan */ }
      }
      if (!tokenSesi) gagal(401, "Masuk Akun Kasol dulu untuk memeriksa kode.");
      const hasilProxy = await kasolProxy({
        method: "POST", path: "/rest/v1/rpc/referral_validate_code",
        accessToken: tokenSesi,
        bodyJson: JSON.stringify({
          p_code: code, p_amount: amount, p_app_type: "kamarkos",
          p_buyer_gid: null, p_promo_code: null,
          p_item_key: "topup-saldo", p_package_key: null,
        }),
      }, { ...sesi, userId: sesi.userId ?? sesi.gid });
      let row = null;
      try { row = hasilProxy.bodyJson ? JSON.parse(hasilProxy.bodyJson) : null; } catch { row = null; }
      if (Array.isArray(row)) row = row[0] ?? null;
      if (hasilProxy.status < 200 || hasilProxy.status >= 300 || !row || typeof row !== "object") {
        console.error("[KamarKos] pemeriksaan kode gagal", { status: hasilProxy.status });
        gagal(502, "Pemeriksaan kode belum berhasil menghubungi layanan Kasol. Coba lagi sebentar, atau lanjut isi saldo tanpa kode.");
      }
      const angka = (v, bawaan) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : bawaan);
      return {
        ok: row.ok === true,
        valid: row.valid === true,
        kind: row.kind ?? null,
        reason: row.reason ?? row.code ?? null,
        referralCode: row.referral_code ?? null,
        promoCode: row.promo_code ?? null,
        isFirstPurchase: typeof row.is_first_purchase === "boolean" ? row.is_first_purchase : null,
        amount: angka(row.amount, amount),
        discountAmount: angka(row.discount_amount, 0),
        discountSource: row.discount_source ?? null,
        finalAmount: angka(row.final_amount, amount),
        feeEligible: row.fee_eligible === true,
      };
    }
    case "kasolQrisImage": {
      let url; try { url = new URL(args.url); } catch { return { dataUrl: null }; }
      if (!SUPABASE_URL || url.origin !== new URL(SUPABASE_URL).origin ||
          !url.pathname.startsWith("/storage/v1/object/public/qris/")) return { dataUrl: null };
      const res = await fetch(url).catch(() => null);
      if (!res?.ok) return { dataUrl: null };
      const buf = Buffer.from(await res.arrayBuffer());
      return { dataUrl: `data:${res.headers.get("content-type") || "image/png"};base64,${buf.toString("base64")}` };
    }
    case "kasolUploadBukti": {
      if (sesi.contoh) gagal(400, "Mode contoh tidak mengunggah bukti isi saldo asli. Masuk Akun Kasol untuk isi saldo sungguhan.");
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) { pesanEnvKeConsole("mengunggah bukti isi saldo"); gagal(503, PESAN_ENV); }
      const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[args.contentType];
      if (!ext) gagal(400, "Bukti harus JPG, PNG, atau WebP maksimal 5 MB.");
      const objectPath = `${args.unitId}/${randomUUID()}.${ext}`;
      const res = await fetch(`${SUPABASE_URL}/storage/v1/object/bukti/${objectPath}`, {
        method: "POST",
        headers: { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${args.accessToken}`, "content-type": args.contentType },
        body: Buffer.from(args.dataBase64, "base64"),
      }).catch(() => null);
      if (!res?.ok) gagal(502, "Bukti isi saldo gagal diunggah ke penyimpanan Kasol. Coba lagi.");
      return { objectPath };
    }
    case "wilayahEmsifa": {
      const jalur = { provinsi: "provinces.json", kabkota: `regencies/${args.parentId}.json`,
        kecamatan: `districts/${args.parentId}.json`, desa: `villages/${args.parentId}.json` }[args.level];
      if (!jalur || !/^\d{0,10}$/.test(args.parentId ?? "")) return { ok: false, items: [] };
      const res = await fetch(`https://www.emsifa.com/api-wilayah-indonesia/api/${jalur}`).catch(() => null);
      if (!res?.ok) return { ok: false, items: [] };
      const items = await res.json().catch(() => []);
      return { ok: true, items: items.map((i) => ({ id: String(i.id), name: i.name })) };
    }
    // Daftar ringkas (dipakai bila klien/AI memanggil; peran tetap dari sesi)
    case "listRooms": return { rooms: wajibState(data).rooms.filter((r) => !r.archived) };
    case "listTenants": return { tenants: wajibState(data).tenants.map((t) => sesi.role === "pemilik" ? t : { ...t, ktp: "" }) };
    case "listBills": return { bills: wajibState(data).bills };
    case "listPayments": return { payments: wajibState(data).payments };
    case "listTickets": return { tickets: wajibState(data).tickets };
    case "listMeters": return { meters: wajibState(data).meters };
    case "listExpenses": hanyaPemilik(sesi, "Pengeluaran hanya bisa dilihat pemilik."); return { expenses: wajibState(data).expenses };
    default: console.error("[KamarKos] permintaan tidak dikenal", { action }); gagal(404, "Permintaan itu tidak dikenal KamarKos. Muat ulang halaman lalu coba lagi.");
  }
}

// ------------------------------------------------------------ HTTP
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml",
  ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2" };
function kirimJson(res, status, obj) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(obj));
}
// Handler API yang sama untuk host lokal dan Vercel Function
// (api/actions.mjs + api/health.mjs mengimpor ini).
export async function tanganiApi(req, res) {
  const url = new URL(req.url, "http://127.0.0.1");
  try {
    if (url.pathname === "/api/health") {
      return kirimJson(res, 200, { ok: true, app: "kamarkos", modeContoh: MODE_CONTOH, supabaseTerisi: Boolean(SUPABASE_URL && SUPABASE_ANON_KEY) });
    }
    if (url.pathname === "/api/actions" && req.method === "POST") {
      // Vercel bisa sudah mem-parsing body JSON; host lokal membaca stream.
      let body = req.body && typeof req.body === "object" ? req.body : null;
      if (!body) {
        const chunks = []; let ukuran = 0;
        for await (const c of req) { ukuran += c.length; if (ukuran > 12_000_000) gagal(413, "Permintaan terlalu besar (maksimal sekitar 12 MB)."); chunks.push(c); }
        body = parseJson(Buffer.concat(chunks).toString("utf8"), "Permintaan tidak terbaca.");
      }
      if (!body.action) gagal(400, "Action kosong.");
      // kasolProxy login/daftar boleh tanpa sesi lokal (itulah jalur loginnya),
      // tapi tetap lewat allowlist + env server di kasolProxy().
      const jalurLogin = body.action === "kasolProxy";
      const sesi = jalurLogin && !req.headers.authorization && req.headers["x-kamarkos-contoh"] !== "1"
        ? { gid: "anon-login", role: "penghuni", contoh: false }
        : await sesiDariRequest(req);
      const result = await jalankanAction(sesi, body.action, body.args ?? {});
      return kirimJson(res, 200, { result });
    }
    console.error("[KamarKos] jalur tidak ditemukan", { pathname: url.pathname });
    return kirimJson(res, 404, { error: "Halaman yang kamu tuju tidak ditemukan di KamarKos." });
  } catch (err) {
    kirimJson(res, err.status || 500, { error: err.message || "Server KamarKos gagal memproses. Coba lagi." });
  }
}
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  try {
    if (url.pathname.startsWith("/api/")) return tanganiApi(req, res);
    if (DEV) return kirimJson(res, 404, { error: "Mode dev: halaman disajikan Vite di port 8090." });
    const dist = join(ROOT, "dist");
    let berkas = normalize(join(dist, url.pathname === "/" ? "index.html" : url.pathname));
    if (!berkas.startsWith(dist) || !existsSync(berkas)) berkas = join(dist, "index.html");
    if (!existsSync(berkas)) return kirimJson(res, 503, { error: "Build belum ada. Jalankan npm run build dulu." });
    res.writeHead(200, { "content-type": MIME[extname(berkas)] || "application/octet-stream" });
    res.end(readFileSync(berkas));
  } catch (err) {
    kirimJson(res, err.status || 500, { error: err.message || "Server KamarKos gagal memproses. Coba lagi." });
  }
});
// Hanya listen bila dijalankan langsung (host lokal); di Vercel modul
// ini diimpor api/actions.mjs sebagai Function, tanpa listen.
const dijalankanLangsung = process.argv[1]
  && fileURLToPath(import.meta.url) === normalize(process.argv[1]);
if (dijalankanLangsung) server.listen(PORT, "127.0.0.1", () => {
  console.log(`KamarKos API lokal: http://127.0.0.1:${PORT} (contoh=${MODE_CONTOH}, supabase=${Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)})`);
  if (DEV) {
    const vite = spawn("npx", ["vite", "--port", "8090", "--strictPort", "--host", "127.0.0.1"],
      { cwd: ROOT, stdio: "inherit", shell: process.platform === "win32" });
    vite.on("exit", (code) => process.exit(code ?? 0));
    console.log("KamarKos dev: http://127.0.0.1:8090");
  }
});
