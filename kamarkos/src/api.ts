// Klien action KamarKos (porting keluar Ruang Muse).
// Dua jalur transport, satu pintu panggil():
// 1. Ruang: lapisan kemasan menyuntik window.__KAMARKOS_ACTION_BRIDGE__
//    yang meneruskan ke declared action "kamarkosaction" — di webview
//    Ruang fetch POST /api/actions tidak ada jalurnya (404).
// 2. Host lokal: POST /api/actions {action, args} ke server.mjs.
// Otorisasi TIDAK dari argumen klien: server membaca peran dari sesi
// (token Akun Kasol yang diverifikasi server, atau sesi contoh
// eksplisit). Ke bridge token diteruskan sebagai konteks terpisah
// {contoh, token}, bukan dicampur ke args.

export interface WorkspaceResponse {
  mode: "empty" | "active" | "contoh" | "legacy_contoh";
  revision: number;
  schemaVersion: number;
  stateJson: string | null;
  fotoUrls: Record<string, string>;
  apiKeyMasked: string | null;
  counts: { kamar: number; penghuniAktif: number; tagihan: number; pembayaran: number; tiketTerbuka: number };
}

// Seed contoh yang SAMA dengan server (satu sumber: server/seed.mjs),
// terbundel ke client supaya mode contoh mandiri: bila server Ruang/host
// gagal untuk scope pengguna yang segar, demo tetap masuk beranda
// Kos Melati [CONTOH], tidak pernah layar error (laporan HP Amin
// 21 Des 2026 14:26 WIB: tombol contoh -> "Data kos gagal dimuat").
// @ts-ignore -- modul JS server tanpa deklarasi tipe
import { seedStateJson } from "../server/seed.mjs";

type Args = Record<string, unknown>;
type Foto = { dataBase64: string; contentType: "image/jpeg" | "image/png" | "image/webp" };

export interface Actions {
  getState: (a: Args) => Promise<WorkspaceResponse>;
  saveState: (a: Args) => Promise<WorkspaceResponse>;
  createWorkspace: (a: Args) => Promise<WorkspaceResponse>;
  loadExample: (a: Args) => Promise<WorkspaceResponse>;
  deleteAllData: (a: Args) => Promise<WorkspaceResponse>;
  exportData: (a: Args) => Promise<{ json: string; schemaVersion: number }>;
  importData: (a: Args) => Promise<WorkspaceResponse>;
  confirmPayment: (a: Args) => Promise<WorkspaceResponse>;
  rejectPayment: (a: Args) => Promise<WorkspaceResponse>;
  recordPayment: (a: Args) => Promise<WorkspaceResponse>;
  submitPaymentProof: (a: Args) => Promise<WorkspaceResponse>;
  archivePayment: (a: Args) => Promise<WorkspaceResponse>;
  checkoutTenant: (a: Args) => Promise<WorkspaceResponse>;
  recordMeter: (a: Args) => Promise<WorkspaceResponse>;
  updateTicket: (a: Args) => Promise<WorkspaceResponse>;
  setTicketPhoto: (a: Args) => Promise<WorkspaceResponse>;
  setApiKey: (a: Args) => Promise<{ apiKeyMasked: string }>;
  deleteApiKey: (a: Args) => Promise<{ ok: true }>;
  testApiKey: (a: Args) => Promise<{ ok: boolean; provider: string | null; message: string }>;
  getKasolSessions: (a: Args) => Promise<{ akunJson: string | null; anonJson: string | null }>;
  saveKasolSession: (a: Args) => Promise<{ ok: true }>;
  refreshKasolSession: (a: Args) => Promise<{ state: "ok" | "none" | "revoked" | "error"; sessionJson: string | null; status: number }>;
  getReferralAttribution: (a: Args) => Promise<{ code: string | null; source: "link" | "manual" | null; capturedAt: string | null; expiresAt: string | null }>;
  setReferralAttribution: (a: Args) => Promise<{ code: string; source: "link" | "manual"; capturedAt: string; expiresAt: string }>;
  clearReferralAttribution: (a: Args) => Promise<{ ok: true }>;
  kasolValidateKode: (a: Args) => Promise<any>;
  kasolProxy: (a: Args) => Promise<{ status: number; bodyJson: string }>;
  kasolQrisImage: (a: Args) => Promise<{ dataUrl: string | null }>;
  wilayahEmsifa: (a: Args) => Promise<{ ok: boolean; items: { id: string; name: string }[] }>;
  kasolUploadBukti: (a: Args & Foto) => Promise<{ objectPath: string }>;
  uploadPhoto: (a: Foto) => Promise<{ key: string; url: string }>;
}
export type ApiResponse<T, K extends keyof T> = T[K] extends (...a: never[]) => Promise<infer R> ? R : never;

/** Mode contoh HANYA eksplisit: ?contoh=1 / #contoh / tombol contoh
 * (tersimpan di sessionStorage tab ini). Tombol contoh TIDAK memakai
 * navigasi dokumen (location.search) — di webview Ruang navigasi itu
 * ditelan penjaga klik sehingga tombol terasa mati di HP Amin
 * (21 Des 2026). Aktifkan lewat state aplikasi + sessionStorage. */
let contohMemori = false;
export function aktifkanModeContoh(): void {
  // Bendera memori DULU: webview yang memblokir sessionStorage tidak
  // boleh membuat header x-kamarkos-contoh hilang (getState 401).
  contohMemori = true;
  try { sessionStorage.setItem("kamarkos-contoh", "1"); } catch { /* memori tetap jalan */ }
}
export function nonaktifkanModeContoh(): void {
  contohMemori = false;
  try { sessionStorage.removeItem("kamarkos-contoh"); } catch { /* abaikan */ }
}
export function modeContohAktif(): boolean {
  if (contohMemori) return true;
  try {
    const q = new URLSearchParams(location.search);
    if (q.get("contoh") === "1" || location.hash === "#contoh") sessionStorage.setItem("kamarkos-contoh", "1");
    if (q.get("contoh") === "0") sessionStorage.removeItem("kamarkos-contoh");
    return sessionStorage.getItem("kamarkos-contoh") === "1";
  } catch { return contohMemori; }
}

/** Ada access token sesi tersimpan di perangkat ini? Dipakai penjaga
 * QA-35: sebelum login (dan di luar Ruang) atribusi/sesi tidak
 * memanggil server, supaya gerbang tidak berisik 401 di console. */
export function adaTokenSesiLokal(): boolean {
  return tokenSesiLokal() !== null;
}

function tokenSesiLokal(): string | null {
  try {
    const raw = localStorage.getItem("kamarkos-akun-kasol-v2");
    if (!raw) return null;
    const s = JSON.parse(raw) as { accessToken?: string };
    return s.accessToken ?? null;
  } catch { return null; }
}

/** Respons contoh terbundel (fallback mandiri, tanpa server/storage). */
let contohCache: WorkspaceResponse | null = null;
function responsContohTerbundel(): WorkspaceResponse {
  if (contohCache) return contohCache;
  const s = JSON.parse(seedStateJson() as string) as Record<string, any>;
  s.kos = {
    unitId: "KKS-CONTOH-LOKAL", provinsi: "Jawa Tengah [CONTOH]",
    kabkota: "Kota Surakarta [CONTOH]", kecamatan: "Laweyan [CONTOH]",
    desa: "Penumping [CONTOH]", provinsiId: "", kabkotaId: "",
    kecamatanId: "", desaId: "", ...s.kos,
  };
  contohCache = {
    mode: "contoh", revision: 0, schemaVersion: 2,
    stateJson: JSON.stringify(s), fotoUrls: {}, apiKeyMasked: null,
    counts: {
      kamar: s.rooms?.length ?? 0,
      penghuniAktif: s.tenants?.filter((t: any) => t.aktif).length ?? 0,
      tagihan: s.bills?.length ?? 0, pembayaran: s.payments?.length ?? 0,
      tiketTerbuka: s.tickets?.filter((t: any) => t.status !== "selesai").length ?? 0,
    },
  };
  return contohCache;
}
const AKSI_STATE_CONTOH = new Set(["getState", "loadExample", "saveState", "createWorkspace", "importData"]);
function fallbackContoh(action: string, args: Args): WorkspaceResponse {
  const dasar = responsContohTerbundel();
  const stateJson = typeof args.stateJson === "string" ? args.stateJson
    : action === "importData" && typeof args.json === "string"
      ? (() => { try { return JSON.stringify(JSON.parse(args.json as string).data); } catch { return null; } })()
      : null;
  if (stateJson) {
    contohCache = { ...dasar, revision: dasar.revision + 1, stateJson };
    return contohCache;
  }
  return dasar;
}

/** Pesan manusia untuk kegagalan jaringan/server. Detail teknis
 * (action/status/endpoint) hanya ke console.error, tidak ke pengguna. */
export const PESAN_LAYANAN_TIDAK_TERHUBUNG =
  "Layanan Akun Kasol sedang tidak bisa dihubungi. Periksa koneksi internetmu lalu coba lagi.";
/** Sebab konfigurasi server belum lengkap, diterjemahkan ke bahasa
 * manusia: nama env tidak pernah tampil ke pemilik kos (QA-31). */
export const PESAN_LAYANAN_BELUM_AKTIF =
  "Layanan Akun Kasol belum aktif di server ini. Coba mode contoh, atau hubungi admin Kasir Solo.";

type BridgeRuang = (
  action: string,
  args: Args,
  konteks: { contoh: boolean; token: string | null },
) => Promise<unknown>;

declare global {
  interface Window {
    __KAMARKOS_ACTION_BRIDGE__?: BridgeRuang;
  }
}

/** True bila berjalan di dalam Ruang (bridge action tersuntik).
 * OAuth Google tidak bisa balik ke origin Ruang, jadi alur Google
 * memberi pesan jujur di sana, bukan redirect yang hilang. */
export function diRuang(): boolean {
  return bridgeRuang() !== null;
}

function bridgeRuang(): BridgeRuang | null {
  try {
    return typeof window !== "undefined" &&
      typeof window.__KAMARKOS_ACTION_BRIDGE__ === "function"
      ? window.__KAMARKOS_ACTION_BRIDGE__
      : null;
  } catch {
    return null;
  }
}

/**
 * Pesan yang boleh tampil ke pengguna dari kegagalan action (QA-31):
 * pesan server yang spesifik dan berbahasa manusia diteruskan apa
 * adanya; pesan berbau jargon (nama env, endpoint, nama fungsi/tabel
 * server, pesan mentah database) diganti pesan manusia. Detail
 * aslinya selalu dicatat ke console.error saja — args tidak pernah
 * dicatat (bisa memuat PIN/token).
 */
const JARGON_SERVER =
  /SUPABASE_|\.env\b|\/api\/|\/auth\/|\/rest\/|kasolProxy|kamarkosaction|app_[a-z_]+|referral_[a-z_]+|kamarkos_records|\bclients\b|\brpc\b|postgres|postgrest|\bRLS\b|SQLSTATE|duplicate key|violates|permission denied|does not exist|Action .* tidak dikenal|Jalur API|HTTP\s*\d|status\s*\d|fetch|network|404|Failed to/i;
function pesanPengguna(action: string, err: unknown, status?: number): Error {
  const asli = err instanceof Error ? err.message
    : typeof err === "string" ? err : "";
  console.error("[KamarKos] action gagal", { action, status: status ?? null, pesan: asli || String(err) });
  const bersih = (pesan: string) => Object.assign(new Error(pesan), { kamarkosBersih: true });
  if (asli.includes("SUPABASE_")) return bersih(PESAN_LAYANAN_BELUM_AKTIF);
  if (asli && !JARGON_SERVER.test(asli)) return bersih(asli);
  return bersih(PESAN_LAYANAN_TIDAK_TERHUBUNG);
}

async function panggil(action: string, args: Args): Promise<unknown> {
  const contoh = modeContohAktif();
  // Mode contoh TIDAK mengirim token Akun Kasol tersimpan: token lama/
  // kedaluwarsa dari percobaan login sebelumnya tidak boleh meracuni
  // sesi contoh (server bisa menolak token dulu sebelum contoh).
  const token = contoh ? null : tokenSesiLokal();
  let result: any;
  try {
    const bridge = bridgeRuang();
    if (bridge) {
      // Jalur Ruang: hasil bridge dipakai langsung sebagai result.
      result = await bridge(action, args, { contoh, token });
      if (result == null) throw new Error("bridge mengembalikan hasil kosong");
    } else {
      const headers: Record<string, string> = { "content-type": "application/json" };
      if (token) headers.authorization = `Bearer ${token}`;
      if (contoh) headers["x-kamarkos-contoh"] = "1";
      const res = await fetch("/api/actions", {
        method: "POST", headers, body: JSON.stringify({ action, args }),
      });
      const data = (await res.json().catch(() => null)) as { result?: any; error?: string } | null;
      if (!res.ok || data?.result == null) {
        throw pesanPengguna(action, data?.error || "", res.status);
      }
      result = data.result;
    }
  } catch (e) {
    if (contoh && AKSI_STATE_CONTOH.has(action)) return fallbackContoh(action, args);
    // pesanPengguna sudah mencatat detail + membersihkan jargon;
    // kegagalan transport mentah (fetch/bridge menolak) dibersihkan di sini.
    throw e instanceof Error && (e as { kamarkosBersih?: boolean }).kamarkosBersih
      ? e
      : pesanPengguna(action, e);
  }
  // Hasil state contoh yang kosong/rusak = perlakukan sebagai gagal
  // server, pakai terbundel — demo tidak boleh layar error/kosong.
  if (contoh && (action === "getState" || action === "loadExample") &&
      (!result.stateJson || result.mode === "empty")) {
    return fallbackContoh(action, args);
  }
  return result;
}

export const api = new Proxy({} as Actions, {
  get: (_t, prop: string) => (args: Args = {}) => panggil(prop, args ?? {}),
});

/** Pengganti bytesToBase64 SDK Ruang. */
export function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}
