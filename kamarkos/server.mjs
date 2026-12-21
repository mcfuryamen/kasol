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
// Data per akun: data-lokal/<gid>.json (gitignore). Foto: data URL lokal.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { seedStateJson } from "./server/seed.mjs";
import {
  archivePaymentInState, confirmPaymentInState, koreksiTotalTagihan,
  normalisasiStatusTagihan, paidOf, rejectPaymentInState, sisaOf,
  submitProofInState,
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
const PESAN_ENV =
  "Login Akun Kasol asli belum bisa di server lokal ini: env SUPABASE_URL dan SUPABASE_ANON_KEY belum diisi. Isi keduanya di server (lihat .env.example), atau pakai mode contoh ?contoh=1.";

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
function responsState(data, sesi) {
  let state = data.state;
  if (state && sesi.role !== "pemilik") {
    // Non-pemilik: KTP disembunyikan DAN pengeluaran pemilik tidak
    // pernah dikirim (listExpenses khusus pemilik, state pun sama).
    state = { ...state, expenses: [], tenants: state.tenants.map((t) => ({ ...t, ktp: "" })) };
  }
  const fotoUrls = {};
  for (const [key, foto] of Object.entries(data.fotos ?? {})) {
    fotoUrls[key] = `data:${foto.contentType};base64,${foto.dataBase64}`;
  }
  return {
    mode: data.mode, revision: data.revision, schemaVersion: 2,
    stateJson: state ? JSON.stringify(state) : null, fotoUrls,
    apiKeyMasked: sesi.role === "pemilik" && data.apiKey ? `••••${data.apiKey.slice(-4)}` : null,
    counts: counts(data.state),
  };
}
function validasiState(s) {
  if (!s || typeof s !== "object") gagal(400, "Data kos tidak terbaca, perubahan tidak disimpan.");
  for (const k of ["rooms", "tenants", "bills", "payments", "tickets", "meters", "expenses"]) {
    if (!Array.isArray(s[k])) gagal(400, `Data kos tidak lengkap: bagian ${k} hilang. Perubahan tidak disimpan.`);
  }
  if (!s.kos || typeof s.kos.nama !== "string") gagal(400, "Profil kos tidak terbaca. Perubahan tidak disimpan.");
  return s;
}
const parseJson = (json, pesan) => { try { return JSON.parse(json); } catch { gagal(400, pesan); } };
function simpan(data, scope) { data.revision += 1; tulisScope(scope, data); }

// ------------------------------------------------------------ sesi / peran
const cacheSesi = new Map();
async function sesiDariRequest(req) {
  if (req.headers["x-kamarkos-contoh"] === "1") {
    if (!MODE_CONTOH) gagal(403, "Mode contoh dimatikan di server ini (KAMARKOS_MODE_CONTOH=0). Masuk Akun Kasol untuk melanjutkan.");
    return { gid: "contoh", role: "pemilik", contoh: true, nama: "Bu Ratna [CONTOH]" };
  }
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) gagal(401, "Belum masuk Akun Kasol. Masuk dulu, atau buka mode contoh ?contoh=1.");
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) gagal(503, PESAN_ENV);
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
  if (!rpcRes?.ok) gagal(502, "Peran Akun Kasol belum bisa dibaca dari app_my_access. Coba lagi sebentar.");
  const rows = await rpcRes.json().catch(() => null);
  const row = Array.isArray(rows) ? rows[0] : rows;
  if (row?.akun_status === "suspended" || row?.status === "suspended") {
    gagal(403, "Akun Kasol ini sedang ditangguhkan. Hubungi tim Kasol untuk mengaktifkannya lagi.");
  }
  const roleServer = row?.role ?? row?.app_role ?? null;
  // Fail-closed: peran dikenal dipetakan persis; peran tak dikenal
  // ditolak, TIDAK pernah naik jadi pemilik. Belum punya peran sama
  // sekali (akun baru) = pemilik workspace gid-nya sendiri saja,
  // sesuai alur lengkapi profil (tidak bisa menyentuh scope lain).
  const PETA_PERAN = { owner: "pemilik", pemilik: "pemilik", manajer: "penjaga",
    kasir: "penjaga", penjaga: "penjaga" };
  // Peran penghuni Akun Kasol belum ada di ekosistem (owner/manajer/kasir
  // saja); bila suatu hari muncul, ditolak di sini sampai state penghuni
  // disaring server per orang — jangan pernah beri state kos penuh.
  if (roleServer === "penghuni" || roleServer === "tenant") {
    gagal(403, "Akses penghuni lewat Akun Kasol belum dibuka di KamarKos. Minta link/tagihan dari pemilik atau penjaga kos.");
  }
  if (roleServer && !PETA_PERAN[roleServer]) {
    gagal(403, `Peran Akun Kasol "${roleServer}" tidak dikenal KamarKos, akses ditolak. Hubungi tim Kasol.`);
  }
  const role = roleServer ? PETA_PERAN[roleServer] : "pemilik";
  const sesi = { gid: String(row?.gid ?? row?.global_id ?? user.id), role, contoh: false, nama: row?.nama ?? "", userId: String(user.id) };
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
function cekSimpanPenjaga(lama, baru) {
  if (!lama) return;
  // Pengeluaran tidak pernah diterima dari penjaga: yang tersimpan menang
  // (biaya tiket/refund tetap dicatat action server sendiri).
  baru.expenses = lama.expenses;
  const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!sama(lama.kos, baru.kos)) gagal(403, "Profil kos dan rekening hanya bisa diubah pemilik. Perubahan tidak disimpan.");
  const hargaLama = Object.fromEntries(lama.rooms.map((r) => [r.id, r.harga]));
  if (baru.rooms.some((r) => hargaLama[r.id] !== undefined && hargaLama[r.id] !== r.harga)) {
    gagal(403, "Harga kamar hanya bisa diubah pemilik. Perubahan tidak disimpan.");
  }
  const tenantLama = Object.fromEntries(lama.tenants.map((t) => [t.id, t]));
  if (baru.tenants.some((t) => tenantLama[t.id] && (tenantLama[t.id].ktp !== t.ktp || tenantLama[t.id].deposit !== t.deposit))) {
    gagal(403, "KTP dan deposit penghuni hanya bisa diubah pemilik. Perubahan tidak disimpan.");
  }
}

// ------------------------------------------------------------ proxy Supabase
const RPC_IZIN = new Set([
  "app_my_access", "account_my_profile", "app_bind_client", "app_list_members", "app_add_member",
  "app_set_member_role", "app_remove_member", "device_known",
  "referral_capture_attribution", "referral_resolve_attribution", "referral_my_attribution", "referral_clear_attribution",
  "validate_referral_code", "kamarkos_validate_kode",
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
async function kasolProxy(args) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) gagal(503, PESAN_ENV);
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
  const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(path || "");
  const izin =
    path === "/auth/v1/token?grant_type=password" || path === "/auth/v1/signup" ||
    (method === "POST" && path === "/auth/v1/token?grant_type=pkce") ||
    (method === "POST" && path === "/functions/v1/account-google") ||
    path === "/auth/v1/logout?scope=local" || path === "/functions/v1/account-register" ||
    (method === "PUT" && path === "/auth/v1/user") ||
    (rpc && RPC_IZIN.has(rpc[1])) ||
    (/^\/rest\/v1\/(clients|kamarkos_records)(\?.*)?$/.test(path) && method !== "PUT") ||
    (/^\/rest\/v1\/(licenses|products)\?.*$/.test(path) && method === "GET") ||
    path === "/rest/v1/settings?key=in.(qris_url,bank_info)&select=key,value";
  if (!izin || path.includes("..") || path.includes("\\")) {
    return { status: 400, bodyJson: JSON.stringify({ code: "path_not_allowed", message: "Jalur ini tidak diizinkan server KamarKos." }) };
  }
  const headers = { apikey: SUPABASE_ANON_KEY, "content-type": "application/json" };
  if (args.accessToken) headers.authorization = `Bearer ${args.accessToken}`;
  if (args.prefer) headers.prefer = args.prefer;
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
};
async function jalankanAction(sesi, action, args) {
  cekRoleKlien(sesi, args);
  if (OWNER_ONLY[action]) hanyaPemilik(sesi, OWNER_ONLY[action]);
  const scope = sesi.gid;
  const data = bacaScope(scope);
  // Sesi Kasol tersimpan per pengguna terverifikasi, bukan per scope:
  // penjaga yang berbagi workspace tidak pernah menerima token pemilik.
  if (sesi.userId) {
    data.sessionsPengguna ??= {};
    data.sessions = data.sessionsPengguna[sesi.userId] ??= { akun: null, anon: null };
  }
  const R = () => responsState(data, sesi);

  switch (action) {
    case "getState": return R();
    case "loadExample": {
      if (!sesi.contoh && data.state) return R();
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
      if (sesi.role === "penjaga") cekSimpanPenjaga(data.state, baru);
      if (sesi.role === "penghuni") gagal(403, "Penghuni tidak bisa menyimpan data kos. Kirim bukti bayar atau laporan komplain saja.");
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
      if (sesi.role === "penghuni") gagal(403, "Konfirmasi pembayaran hanya untuk pemilik/penjaga.");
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
      const s = wajibState(data);
      // P1-1: foto wajib, anti-dobel foto/nominal, cocok terhadap SISA.
      data.state = jalankanP1(() => submitProofInState(s, {
        billId: args.billId,
        tenantId: args.tenantId ?? s.bills.find((b) => b.id === args.billId)?.tenantId,
        jumlah: Math.round(args.jumlah),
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
      const jumlah = Math.round(args.jumlah);
      if (!(jumlah > 0)) gagal(400, "Nominal pembayaran harus lebih dari Rp0.");
      const sisaSebelum = sisaOf(s, bill);
      const paidBefore = paidOf(s, bill.id);
      // Kredit kelebihan hanya selisih BARU (pola confirm P1), bukan
      // seluruh kelebihan dihitung ulang tiap pembayaran.
      const excess = Math.max(0, paidBefore + jumlah - bill.total) - Math.max(0, paidBefore - bill.total);
      s.payments.push({
        id: uid("bayar"), billId: bill.id, roomId: bill.roomId,
        tenantId: bill.tenantId, jumlah, metode: args.metode ?? "tunai",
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
      if (sesi.role === "penghuni") gagal(403, "Mengeluarkan penghuni dan refund deposit hanya untuk pemilik/penjaga.");
      const s = wajibState(data);
      const tenant = s.tenants.find((t) => t.id === args.tenantId);
      if (!tenant) gagal(404, "Penghuni tidak ditemukan.");
      tenant.aktif = false; tenant.keluarPada = args.tanggal || s.today;
      const refund = Math.max(0, (tenant.deposit ?? 0) - (args.potongan ?? 0));
      if (refund > 0) {
        s.expenses.push({ id: uid("keluar"), tanggal: tenant.keluarPada, kategori: "Refund deposit",
          keterangan: `Refund deposit ${tenant.nama}${args.alasan ? ` (${args.alasan})` : ""}`, jumlah: refund, ticketId: null });
      }
      aktivitas(s, `${tenant.nama} keluar, refund deposit Rp${refund.toLocaleString("id-ID")}.`, aktor(s, sesi));
      simpan(data, scope); return R();
    }
    case "recordMeter": {
      if (sesi.role === "penghuni") gagal(403, "Mencatat meteran hanya untuk pemilik/penjaga.");
      const s = wajibState(data);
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
    case "updateTicket": {
      if (sesi.role === "penghuni") gagal(403, "Mengubah status/biaya tiket hanya untuk pemilik/penjaga.");
      const s = wajibState(data);
      const ticket = s.tickets.find((t) => t.id === args.ticketId);
      if (!ticket) gagal(404, "Tiket tidak ditemukan.");
      Object.assign(ticket, { status: args.status, penanggungJawab: args.penanggungJawab, biaya: args.biaya ?? 0,
        selesaiPada: args.status === "selesai" ? s.today : null });
      s.expenses = s.expenses.filter((e) => e.ticketId !== ticket.id);
      if (ticket.biaya > 0) {
        s.expenses.push({ id: uid("keluar"), tanggal: s.today, kategori: "Perbaikan",
          keterangan: ticket.judul, jumlah: ticket.biaya, ticketId: ticket.id });
      }
      simpan(data, scope); return R();
    }
    case "setTicketPhoto": {
      const s = wajibState(data);
      const ticket = s.tickets.find((t) => t.id === args.ticketId);
      if (!ticket) gagal(404, "Tiket tidak ditemukan.");
      ticket.fotoKey = args.fotoKey ?? null;
      simpan(data, scope); return R();
    }
    case "uploadPhoto": {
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
    case "kasolProxy": return kasolProxy(args);
    case "kasolValidateKode": {
      if (sesi.contoh) {
        return { ok: false, valid: false, kind: null, reason: "mode_contoh", referralCode: null,
          promoCode: null, isFirstPurchase: null, amount: args.amount, discountAmount: 0,
          discountSource: null, finalAmount: args.amount, feeEligible: false };
      }
      gagal(503, PESAN_ENV);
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
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) gagal(503, PESAN_ENV);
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
    default: gagal(404, `Action ${action} tidak dikenal server KamarKos.`);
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
    if (url.pathname.startsWith("/api/")) return kirimJson(res, 404, { error: "Jalur API tidak ditemukan." });
    return kirimJson(res, 404, { error: "Jalur API tidak ditemukan." });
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
