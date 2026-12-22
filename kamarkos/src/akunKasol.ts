// Adapter Akun Kasol + katalog KamarKos — pola ekosistem kasol yang sama
// dengan kaki5/rosok (docs/ACCOUNT-KASOL.md di repo kasol):
//
// 1. Identitas = nomor WhatsApp + PIN 6 digit. Daftar lewat Edge Function
//    `account-register`, masuk via Supabase Auth email turunan
//    <digitWA>@accounts.kasirsolo.local, keluar scope local, pesan gagal
//    login selalu generik.
// 2. Konsep katalog: saat pengguna melengkapi profil aplikasi (profil kos)
//    dan menekan Simpan, profil itu otomatis dikirim ke katalog aplikasi
//    terkait — upsert baris `clients` app_type='kamarkos' by unit_id stabil
//    properti ini (select dulu, update bila ada, insert bila belum; seed
//    source='app-kamarkos' + status='baru' hanya bila status masih kosong,
//    status admin tidak pernah direset), persis pola pushProfile rosok.
// 3. Segera sesudah simpan katalog berhasil, RPC `app_bind_client` dipanggil
//    memakai sesi Akun Kasol: baris clients terikat ke identitas sesi dan
//    membership owner dipastikan server. Lisensi/saldo urusan terpisah —
//    membership TIDAK menunggu lisensi.
// 4. Role dibaca dari `app_my_access('kamarkos')`: owner→pemilik,
//    manajer→penjaga, kasir→penjaga. Penghuni tetap akun lokal KamarKos
//    tertaut nomor WA-nya. Kelola penjaga lewat app_list_members /
//    app_add_member / app_set_member_role / app_remove_member (owner-only
//    di server).
//
// Konfigurasi Supabase publik (URL + anon key, pola fallback kaki5)
// ditanam di server ruang ini (action kasolProxy) dan semua panggilan
// Akun Kasol dirutekan lewat server itu: iframe ruang memblokir fetch
// langsung ke origin luar (CSP/egress), jadi browser hanya bicara ke
// origin ruang sendiri. Anon key memang publik by design; service key
// tidak pernah masuk aplikasi ini. Dua sesi disimpan terpisah
// seperti rosok: sesi akun (login WA+PIN) dan sesi anon perangkat
// (metadata unit_id untuk RLS hybrid `clients`) — mencampurnya memutus
// klaim baris katalog.

import {
  adaTokenSesiLokal, api, bytesToBase64, diRuang, modeContohAktif,
  PESAN_LAYANAN_BELUM_AKTIF, PESAN_LAYANAN_TIDAK_TERHUBUNG,
} from "./api";

export const APP_KEY = "kamarkos";

// Konfigurasi publik Supabase platform Kasol, tertanam sebagai fallback
// persis pola aplikasi kasol lain (window.KASIRSOLO_SUPABASE_URL/ANON_KEY
// di kaki5/rosok). Transport-nya lewat proxy server ruang ini karena
// iframe memblokir fetch langsung ke origin luar; nilai yang sama
// ditanam di action kasolProxy. Anon key publik by design.
// Porting: URL + anon key TIDAK ditanam di klien. Server lokal membacanya
// dari env-nya sendiri; tanpa konfigurasi itu, login asli ditolak dan
// klien menampilkan pesan manusia "layanan belum aktif" (QA-31) — nama
// env hanya hidup di console/server, tidak di wajah pengguna.
const SESSION_KEY = "kamarkos-akun-kasol-v2";
const ANON_KEY = "kamarkos-anon-kasol-v2";
const DEVICE_KEY = "kamarkos-device-code-v1";

export type KasolServerRole = "owner" | "manajer" | "kasir" | "penghuni" | "tenant";
export type KosRole = "pemilik" | "penjaga" | "penghuni";

export const ROLE_MAP: Record<KasolServerRole, KosRole> = {
  owner: "pemilik",
  manajer: "penjaga",
  kasir: "penjaga",
  // QA-42: penghuni sampai ke UI klien sebagai penghuni, tidak jatuh
  // ke alur calon pemilik.
  penghuni: "penghuni",
  tenant: "penghuni",
};

export interface KasolAccess {
  gid: string;
  /** global_identities.display_name */
  nama: string;
  /** global_identities.phone_e164 */
  wa: string;
  /** global_identities.avatar_url */
  avatarUrl: string | null;
  /**
   * global_identities.status. Doktrin server kasol: 'pending' itu normal
   * (akun belum verifikasi WA / identitas lama), hanya 'suspended' yang
   * diblok. Akun Kasol selalu bisa login di semua aplikasi kasol; peran
   * di KamarKos urusan terpisah dari boleh-tidaknya login.
   */
  akunStatus: string;
  /** app_memberships.role untuk app_key='kamarkos' */
  role: KasolServerRole | null;
  kosRole: KosRole | null;
  /** app_memberships.status='active' dan belum expires_at (server yang menilai). */
  hasAccess: boolean;
  memberId: string | null;
  membershipStatus: string | null;
  membershipExpiresAt: string | null;
  licenseCount: number | null;
}

export interface KasolMember {
  memberId: string;
  nama: string;
  wa: string;
  role: KasolServerRole;
  kosRole: KosRole;
  status: string;
  isSelf: boolean;
}

export interface KosProfileInput {
  nama: string;
  alamat: string;
  pemilik: string;
  waPemilik: string;
  provinsi?: string;
  kabkota?: string;
  kecamatan?: string;
  desa?: string;
  /** Id wilayah emsifa pasangan nama wilayah (kolom *_id di clients). */
  provinsiId?: string;
  kabkotaId?: string;
  kecamatanId?: string;
  desaId?: string;
}

/** Profil kos sebagaimana terbaca balik dari baris katalog clients. */
export interface KosProfileServer {
  nama: string;
  alamat: string;
  pemilik: string;
  waPemilik: string;
  provinsi: string;
  kabkota: string;
  kecamatan: string;
  desa: string;
  provinsiId: string;
  kabkotaId: string;
  kecamatanId: string;
  desaId: string;
}

export type BindState = "bound" | "bound_other" | "no-session" | "failed";

export interface PushProfileResult {
  ok: boolean;
  /** Tahap yang gagal bila ok=false: config/session/claim/select/write/readback. */
  stage?: string;
  /** true bila baris katalog baru dibuat, false bila baris lama diperbarui. */
  created?: boolean;
  bind: BindState;
  access: KasolAccess | null;
  error?: string;
  /** Profil terbaca balik dari server sesudah simpan (bukti cocok). */
  profilServer?: KosProfileServer | null;
  /** unit_id baris katalog yang terbaca balik (bukti, bukan isian lokal). */
  unitId?: string;
  /** app_type baris katalog yang terbaca balik; wajib "kamarkos". */
  appType?: string;
}

/**
 * Terjemahan galat PostgREST/Postgres ke bahasa manusia yang spesifik
 * (pemulihan sinkron): kode/status server TIDAK digenerikkan — RLS,
 * foreign key, unik, kolom/tabel hilang masing-masing disebut sebabnya
 * supaya pengguna (dan auditor) tahu tahap mana yang ditolak server.
 * Pesan mentah server tetap hanya ke console (QA-31).
 */
export function pesanGalatLayanan(
  code: string | null | undefined,
  status: number | undefined,
  konteks = "Permintaan ke layanan Kasol",
): string {
  const c = (code ?? "").trim();
  const akhir = c ? ` (kode server ${c})` : status ? ` (status server ${status})` : "";
  if (c === "42501" || c === "PGRST301" || status === 403)
    return `${konteks} ditolak izin server (RLS): akun ini belum diizinkan menulis/membaca baris itu${akhir}.`;
  if (c === "23503")
    return `${konteks} ditolak server: data terkait yang dirujuk belum ada di server (foreign key)${akhir}.`;
  if (c === "23505")
    return `${konteks} ditolak server: data yang sama sudah tercatat (konflik unik)${akhir}.`;
  if (c === "23502")
    return `${konteks} ditolak server: ada kolom wajib yang kosong${akhir}.`;
  if (c === "23514")
    return `${konteks} ditolak server: ada nilai yang tidak memenuhi aturan kolom${akhir}.`;
  if (c === "22P02" || c === "22007" || c === "22008")
    return `${konteks} ditolak server: ada nilai dengan format tidak sah${akhir}.`;
  if (c === "42P01" || c === "PGRST205")
    return `${konteks} gagal: tabel data di server belum tersedia${akhir}.`;
  if (c === "42703" || c === "PGRST204")
    return `${konteks} gagal: kolom data di server belum tersedia${akhir}.`;
  if (status === 401 || c === "PGRST302")
    return `${konteks} ditolak: sesi Akun Kasol sudah tidak sah, masuk lagi dulu${akhir}.`;
  if (status === 429)
    return `${konteks} ditahan server karena terlalu sering. Tunggu sebentar lalu coba lagi${akhir}.`;
  if (status !== undefined && status >= 500)
    return `${konteks} gagal karena layanan Kasol sedang bermasalah di server${akhir}. Coba lagi sebentar.`;
  return `${konteks} belum berhasil${akhir}. Coba lagi sebentar.`;
}

export class KasolError extends Error {
  code: string;
  status?: number;
  constructor(message: string, code = "failed", status?: number) {
    super(message);
    this.name = "KasolError";
    this.code = code;
    this.status = status;
  }
}

export function normalizeWa(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  return digits;
}

export function validWa(wa: string): boolean {
  return /^62\d{8,13}$/.test(normalizeWa(wa));
}

export function validPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

/**
 * unit_id stabil properti: dibuat sekali, lalu tersimpan di database lokal.
 * Format KKS-XXXX-XXXX mengikuti pola unit kasol (K5-XXXX-XXXX) yang
 * divalidasi RPC device_known di server.
 */
export function newUnitId(): string {
  const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "0");
  return `KKS-${seg()}-${seg()}`;
}

/**
 * Kode perangkat untuk pencatatan/pemantauan perangkat yang memakai akun
 * (device_known, clients.device_code/browser/os/device_type/last_seen).
 * Lisensi/saldo menempel Akun Kasol dan TIDAK ada batasan jumlah
 * perangkat: pencatatan ini tidak boleh dipakai membatasi/memblokir
 * perangkat, dan kegagalannya tidak menghalangi pemakaian (pemanggil
 * device_known menelan kegagalan selain konflik baris katalog).
 */
function deviceCode(): string {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (existing) return existing;
    const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "0");
    const code = `${seg()}-${seg()}`;
    localStorage.setItem(DEVICE_KEY, code);
    return code;
  } catch {
    return "KKS0-PERA";
  }
}

// ------------------------------------------------- transport lewat server
interface KasolResponse { status: number; data: unknown }

/**
 * Satu-satunya jalur ke Supabase Kasol: action kasolProxy di server ruang
 * ini. Kegagalan jaringan sungguhan (proxy tidak terjangkau / server tidak
 * bisa menjangkau Supabase, status 0) dibedakan dari jawaban server
 * (kredensial salah, akun nonaktif, dsb) supaya pesan ke pengguna jujur.
 */
export async function kasolFetch(
  method: "GET" | "POST" | "PATCH" | "PUT",
  path: string,
  opts: { body?: unknown; accessToken?: string; prefer?: string } = {},
): Promise<KasolResponse> {
  let res: { status: number; bodyJson: string };
  try {
    res = await api.kasolProxy({
      method,
      path,
      bodyJson: opts.body === undefined ? null : JSON.stringify(opts.body),
      accessToken: opts.accessToken ?? null,
      prefer: opts.prefer ?? null,
    });
  } catch (err) {
    const pesan = err instanceof Error ? err.message : "";
    // Detail teknis (path transport, sebab konfigurasi server) hanya
    // ke console; pengguna membaca pesan manusia (QA-31).
    console.error("[KamarKos] layanan Akun Kasol gagal dihubungi", { path, pesan });
    throw new KasolError(
      pesan.includes("SUPABASE_") ? PESAN_LAYANAN_BELUM_AKTIF : PESAN_LAYANAN_TIDAK_TERHUBUNG,
      pesan.includes("SUPABASE_") ? "env_belum_diisi" : "network",
    );
  }
  if (res.status === 0) {
    console.error("[KamarKos] layanan Akun Kasol gagal dihubungi", { path, status: 0 });
    throw new KasolError(PESAN_LAYANAN_TIDAK_TERHUBUNG, "network");
  }
  let data: unknown = null;
  try { data = res.bodyJson ? JSON.parse(res.bodyJson) : null; } catch { data = null; }
  return { status: res.status, data };
}

// ------------------------------------------------------------------- sesi
interface StoredSession {
  accessToken: string;
  /**
   * Hanya ada sesaat sesudah login/daftar di klien, lalu disimpan ke
   * server ruang ini. Sesi hasil pulihan dari server TIDAK membawa
   * refresh token — refresh dilakukan server (refreshKasolSession).
   */
  refreshToken?: string;
  expiresAt: number; // epoch detik
  userId: string;
  unitId?: string;
  cachedAccess?: KasolAccess | null;
}

/**
 * Penyimpanan sesi: database ruang ini adalah sumber kebenaran.
 * localStorage iframe ruang TIDAK awet — saat ruang ditutup/dibuka ulang
 * isinya hilang, dan itulah sebab pengguna harus masuk lagi. Jadi sesi
 * (access + refresh token) disimpan server-side lewat action
 * saveKasolSession dan dipulihkan lewat getKasolSessions setiap halaman
 * dibuka. localStorage hanya cache cepat + jalur migrasi sesi lama.
 */
const memorySessions = new Map<string, StoredSession | null>();
const writtenBeforeLoad = new Set<string>();
const pendingPersists = new Map<string, Promise<void>>();
let sessionsLoad: Promise<void> | null = null;
let sessionsLoaded = false;

function parseSession(raw: string | null): StoredSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSession;
    return parsed.accessToken ? parsed : null;
  } catch {
    return null;
  }
}
function readLocalSession(key: string): StoredSession | null {
  try { return parseSession(localStorage.getItem(key)); } catch { return null; }
}
function readSession(key: string): StoredSession | null {
  if (memorySessions.has(key)) return memorySessions.get(key) ?? null;
  return readLocalSession(key);
}

function persistSession(key: string, session: StoredSession | null): Promise<void> {
  // Sesi tanpa refresh token adalah sesi hasil pulihan/refresh server:
  // server sudah menyimpan refresh tokennya, menulis ulang dari klien
  // justru akan menghapusnya. Hanya sesi utuh (login/daftar) dan
  // penghapusan (Keluar/dicabut) yang dikirim ke server.
  if (session && !session.refreshToken) return Promise.resolve();
  const kind = key === ANON_KEY ? "anon" as const : "akun" as const;
  const run = (pendingPersists.get(key) ?? Promise.resolve())
    .catch(() => undefined)
    .then(async () => {
      await api.saveKasolSession({
        kind,
        sessionJson: session ? JSON.stringify(session) : null,
      });
    });
  pendingPersists.set(key, run);
  return run;
}

/** Tunggu simpanan sesi terakhir benar-benar sampai ke server ruang ini. */
async function awaitPersisted(key: string): Promise<void> {
  await pendingPersists.get(key)?.catch(() => undefined);
}

/** Salinan sesi tanpa refresh token: satu-satunya bentuk yang boleh
 * hidup di localStorage (QA-23). Refresh token berumur panjang hanya
 * disimpan server ruang ini; access token tetap di cache lokal
 * seperlunya untuk header Authorization. */
function tanpaRefreshToken(session: StoredSession): StoredSession {
  if (!session.refreshToken) return session;
  const { refreshToken: _buang, ...sisa } = session;
  return sisa;
}
function tulisCacheLokal(key: string, session: StoredSession | null): void {
  try {
    if (session) localStorage.setItem(key, JSON.stringify(tanpaRefreshToken(session)));
    else localStorage.removeItem(key);
  } catch { /* cache lokal gagal tidak masalah: server yang menyimpan */ }
}

function writeSession(key: string, session: StoredSession | null): void {
  memorySessions.set(key, session);
  if (!sessionsLoaded) writtenBeforeLoad.add(key);
  // Cache lokal TIDAK PERNAH memuat refresh token, bahkan sesaat
  // sesudah login: yang ditulis selalu salinan tanpa refresh.
  tulisCacheLokal(key, session);
  void persistSession(key, session)
    .then(() => {
      // Sesudah tersimpan di server, refresh token juga dibersihkan
      // dari memori halaman ini (refresh berikutnya server-side).
      // Bila simpanan gagal, memori mempertahankannya supaya percobaan
      // berikutnya masih bisa mengangkatnya ke server; localStorage
      // tetap bersih apa pun hasilnya.
      if (session?.refreshToken && memorySessions.get(key) === session) {
        memorySessions.set(key, tanpaRefreshToken(session));
      }
    })
    .catch(() => undefined);
}

/**
 * Muat sesi tersimpan dari server ruang ini (sekali per pembukaan
 * halaman). Sesi server menang atas cache lokal; sesi lokal lama yang
 * belum ada di server diangkat naik supaya pengguna yang sudah masuk
 * tidak perlu masuk lagi setelah perbaikan ini. Sesi yang baru ditulis
 * sebelum pemuatan selesai (login cepat) tidak ditimpa.
 */
function ensureSessionsLoaded(): Promise<void> {
  if (sessionsLoaded) return Promise.resolve();
  // QA-35: mode contoh tidak menyentuh sesi akun asli, dan di host
  // biasa panggilan sesi tanpa token pasti ditolak 401 (console
  // gerbang berisik) — pakai cache lokal saja. Di Ruang database
  // ruang per pengguna memang sumber pemulihan sesi sebelum login,
  // jadi jalur itu tetap memanggil server. Sesudah login, sesi
  // ditulis writeSession dan pemuatan ini tidak dibutuhkan lagi.
  if (modeContohAktif() || (!diRuang() && !adaTokenSesiLokal())) {
    sessionsLoaded = true;
    return Promise.resolve();
  }
  sessionsLoad ??= (async () => {
    try {
      const stored = await api.getKasolSessions({});
      const entries: [string, string | null][] = [
        [SESSION_KEY, stored.akunJson],
        [ANON_KEY, stored.anonJson],
      ];
      for (const [key, json] of entries) {
        if (writtenBeforeLoad.has(key)) {
          await persistSession(key, readSession(key)).catch(() => undefined);
          continue;
        }
        const serverSession = parseSession(json);
        if (serverSession) {
          // Server memang sudah menghapus refresh token dari salinan
          // pulihan; dibersihkan lagi di sini supaya server lama yang
          // masih mengirimnya tidak menaruhnya di localStorage.
          const bersih = tanpaRefreshToken(serverSession);
          memorySessions.set(key, bersih);
          tulisCacheLokal(key, bersih);
        } else {
          const local = readLocalSession(key);
          memorySessions.set(key, local);
          // Sesi lokal lama diangkat ke server dan ditunggu, supaya
          // refresh server-side punya refresh tokennya; sesudah
          // terangkat, refresh token dibersihkan dari memori + cache
          // lokal (QA-23) — cache ditulis ulang tanpa refresh.
          if (local) {
            const terangkat = await persistSession(key, local)
              .then(() => true).catch(() => false);
            if (terangkat && local.refreshToken) {
              const bersih = tanpaRefreshToken(local);
              if (memorySessions.get(key) === local) memorySessions.set(key, bersih);
              tulisCacheLokal(key, bersih);
            }
          }
        }
      }
      sessionsLoaded = true;
    } catch {
      // Server ruang tidak terjangkau sesaat: pakai cache lokal halaman
      // ini dan izinkan percobaan muat berikutnya.
      sessionsLoad = null;
    }
  })();
  return sessionsLoad;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  expires_at?: number;
  user?: { id: string };
}

function toSession(data: TokenResponse, extra?: Partial<StoredSession>): StoredSession {
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: data.expires_at ?? Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
    userId: data.user?.id ?? extra?.userId ?? "",
    unitId: extra?.unitId,
    cachedAccess: extra?.cachedAccess ?? null,
  };
}

async function authRequest<T>(path: string, body: unknown, accessToken?: string): Promise<T> {
  const res = await kasolFetch("POST", path, { body, accessToken });
  const data = res.data as
    | (T & { error?: string; error_description?: string; msg?: string; code?: string })
    | null;
  if (res.status < 200 || res.status >= 300) {
    // Pesan mentah layanan auth (Inggris/jargon) hanya ke console;
    // pengguna membaca pesan manusia, kode tetap untuk logika (QA-31).
    console.error("[KamarKos] permintaan auth ditolak", {
      status: res.status, code: data?.code ?? data?.error ?? null,
      pesan: data?.msg ?? data?.error_description ?? data?.error ?? null,
    });
    throw new KasolError(
      "Permintaan masuk belum berhasil. Coba lagi sebentar.",
      data?.code ?? data?.error ?? "auth",
      res.status,
    );
  }
  return data as T;
}

/**
 * Sesi yang masih segar; refresh bila mendekati kedaluwarsa.
 * Sesi tersimpan HANYA dibuang bila server menolak refresh secara
 * definitif (refresh token tidak sah/dicabut). Gangguan sesaat
 * (jaringan, rate-limit, layanan 5xx) dilempar ke pemanggil dan sesi
 * dipertahankan — pengguna tidak boleh terlempar ke gerbang dan
 * kehilangan sesi hanya karena koneksi berkedip.
 */
async function freshSession(key: string): Promise<StoredSession | null> {
  // Mode contoh terisolasi dari Akun Kasol asli: tidak ada panggilan
  // sesi/peran ke server dari contoh (QA-35, akar console 401 modal
  // saldo contoh). Sesi asli yang tersimpan tidak disentuh/dihapus.
  if (modeContohAktif()) return null;
  await ensureSessionsLoaded();
  const session = readSession(key);
  if (!session) return null;
  // Refresh jauh sebelum kedaluwarsa (5 menit) supaya token tidak
  // pernah mati di tengah pemakaian. Refresh dilakukan server ruang
  // ini — refresh token tidak pernah kembali ke klien, hasil rotasi
  // langsung tersimpan server-side.
  if (session.expiresAt - Math.floor(Date.now() / 1000) > 300) return session;
  let result: { state: string; sessionJson: string | null; status: number };
  try {
    result = await api.refreshKasolSession({ kind: key === ANON_KEY ? "anon" : "akun" });
  } catch (err) {
    const pesan = err instanceof Error ? err.message : "";
    console.error("[KamarKos] memperbarui sesi Akun Kasol gagal", { pesan });
    throw new KasolError(
      pesan.includes("SUPABASE_") ? PESAN_LAYANAN_BELUM_AKTIF : PESAN_LAYANAN_TIDAK_TERHUBUNG,
      pesan.includes("SUPABASE_") ? "env_belum_diisi" : "network",
    );
  }
  if (result.state === "ok") {
    const next = parseSession(result.sessionJson);
    if (next) {
      const merged = { ...session, ...next, cachedAccess: session.cachedAccess ?? next.cachedAccess ?? null };
      writeSession(key, merged);
      return merged;
    }
    throw new KasolError("Layanan Akun Kasol sedang bermasalah. Coba lagi sebentar.", "service_error");
  }
  if (result.state === "error") {
    // Gangguan sesaat: sesi dipertahankan, pengguna tidak terlempar
    // ke gerbang hanya karena koneksi berkedip.
    throw new KasolError(
      result.status === 0
        ? PESAN_LAYANAN_TIDAK_TERHUBUNG
        : "Layanan Akun Kasol sedang bermasalah. Coba lagi sebentar.",
      result.status === 0 ? "network" : "service_error",
      result.status || undefined,
    );
  }
  // "revoked"/"none": refresh token ditolak/dicabut server Kasol atau
  // sesi memang tidak ada lagi — sesi lokal dibersihkan, gerbang tampil.
  writeSession(key, null);
  await awaitPersisted(key);
  return null;
}

/**
 * Refresh proaktif sesi akun (dipanggil berkala selama aplikasi terbuka).
 * Mengembalikan false hanya bila sesi benar-benar dicabut server;
 * gangguan sesaat dilempar dan sesi dipertahankan.
 */
export async function kasolRefreshSession(): Promise<boolean> {
  return (await freshSession(SESSION_KEY)) !== null;
}

async function rpc<T>(name: string, args: Record<string, unknown>, accessToken: string): Promise<T> {
  const res = await kasolFetch("POST", `/rest/v1/rpc/${name}`, { body: args, accessToken });
  const data = res.data as (T & { message?: string; code?: string }) | null;
  if (res.status < 200 || res.status >= 300) {
    console.error("[KamarKos] permintaan layanan ditolak", {
      status: res.status, code: data?.code ?? null, pesan: data?.message ?? null,
    });
    throw new KasolError(
      pesanGalatLayanan(data?.code, res.status, "Permintaan ke layanan Kasol"),
      data?.code ?? "rpc", res.status,
    );
  }
  return data as T;
}

interface MembershipRow {
  app_key?: string; role?: KasolServerRole | null; status?: string | null;
  expires_at?: string | null; member_id?: string | null; id?: string | null;
}
interface AccessRow {
  ok?: boolean; code?: string; gid?: string; nama?: string; wa?: string;
  role?: KasolServerRole | null; status?: string | null;
  member_id?: string | null; has_access?: boolean;
  memberships?: MembershipRow[];
  apps?: MembershipRow[];
}
interface ProfileRow {
  ok?: boolean; gid?: string; nama?: string; wa?: string;
  status?: string; avatar_url?: string | null; license_count?: number;
}

function toAccess(row: AccessRow, profile: ProfileRow | null): KasolAccess {
  const membership = (row.memberships ?? row.apps ?? []).find((m) => m.app_key === APP_KEY);
  const role = row.role ?? membership?.role ?? null;
  const membershipStatus = row.status ?? membership?.status ?? null;
  const expiresAt = membership?.expires_at ?? null;
  const belumKedaluwarsa = !expiresAt || new Date(expiresAt).getTime() > Date.now();
  return {
    gid: row.gid ?? profile?.gid ?? "",
    nama: profile?.nama ?? row.nama ?? "",
    wa: profile?.wa ?? row.wa ?? "",
    avatarUrl: profile?.avatar_url ?? null,
    akunStatus: profile?.status ?? "",
    role,
    kosRole: role ? ROLE_MAP[role] : null,
    hasAccess: row.has_access === true && membershipStatus === "active" && belumKedaluwarsa,
    memberId: row.member_id ?? membership?.member_id ?? membership?.id ?? null,
    membershipStatus,
    membershipExpiresAt: expiresAt,
    licenseCount: typeof profile?.license_count === "number" ? profile.license_count : null,
  };
}

// ------------------------------------------------------------ daftar/masuk
/**
 * Daftar Akun Kasol baru lewat Edge Function account-register (dirutekan
 * proxy server ruang ini; origin muse.ai sudah didaftarkan pemilik di
 * ACCOUNT_CORS_ORIGIN). 409 already_registered → pemanggil mengarahkan
 * ke Masuk.
 */
export async function kasolRegister(wa: string, pin: string, nama: string): Promise<void> {
  const res = await kasolFetch("POST", "/functions/v1/account-register", {
    body: { wa: normalizeWa(wa), pin, nama: nama.trim() },
  });
  const data = res.data as { ok?: boolean; code?: string; reason?: string } | null;
  if (res.status >= 200 && res.status < 300 && data?.ok) return;
  const code = data?.code ?? (res.status === 409 ? "already_registered" : "failed");
  if (code === "already_registered") {
    throw new KasolError("Nomor ini sudah punya Akun Kasol. Masuk saja dengan PIN kamu.", code, res.status);
  }
  if (code === "rate_limited" || res.status === 429) {
    throw new KasolError("Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.", code, res.status);
  }
  if (code === "origin_not_allowed") {
    throw new KasolError(
      "Pendaftaran ditolak server untuk halaman ini. Kalau sudah punya Akun Kasol dari aplikasi Kasol lain, masuk saja.",
      code,
      res.status,
    );
  }
  if (data?.reason) {
    console.error("[KamarKos] pendaftaran ditolak", { status: res.status, code, pesan: data.reason });
  }
  throw new KasolError("Pendaftaran gagal. Coba lagi sebentar.", code, res.status);
}

/** Masuk WA + PIN, lalu baca role KamarKos dari app_my_access. */
export async function kasolLogin(wa: string, pin: string): Promise<KasolAccess> {
  let data: TokenResponse;
  try {
    data = await authRequest<TokenResponse>("/auth/v1/token?grant_type=password", {
      email: `${normalizeWa(wa)}@accounts.kasirsolo.local`,
      password: pin,
    });
  } catch (err) {
    if (err instanceof KasolError &&
        (err.code === "network" || err.code === "env_belum_diisi" || err.code === "service_error")) throw err;
    if (err instanceof KasolError && (err.status === 429 || err.code === "over_request_rate_limit")) {
      throw new KasolError("Terlalu banyak percobaan masuk. Tunggu sebentar lalu coba lagi.", "rate_limited", err.status);
    }
    if (err instanceof KasolError && err.status !== undefined && err.status >= 500) {
      throw new KasolError("Layanan Akun Kasol sedang bermasalah. Coba lagi sebentar.", "service_error", err.status);
    }
    // Kredensial salah: pesan selalu generik — jangan bocorkan nomor
    // terdaftar/tidak.
    throw new KasolError("Nomor WhatsApp atau PIN tidak valid.", "invalid_login");
  }
  const session = toSession(data);
  writeSession(SESSION_KEY, session);
  // Sesi harus benar-benar tersimpan di server ruang ini sebelum masuk
  // dianggap selesai, supaya membuka ulang halaman tidak minta PIN lagi.
  await awaitPersisted(SESSION_KEY);
  let access: KasolAccess | null;
  try {
    access = await kasolMyAccessWithRetry();
  } catch (err) {
    // Kredensial sah dan sesi sudah tersimpan, tapi peran gagal dimuat
    // karena gangguan sesaat: sesi dipertahankan supaya membuka aplikasi
    // lagi memulihkannya; gerbang menampilkan pesan jujur, bukan PIN salah.
    if (err instanceof KasolError && (err.code === "network" || err.code === "service_error")) throw err;
    throw new KasolError("Sudah terhubung, tapi peran Akun Kasol gagal dimuat. Coba masuk lagi sebentar.", "access_failed");
  }
  if (!access) {
    writeSession(SESSION_KEY, null);
    throw new KasolError("Nomor WhatsApp atau PIN tidak valid.", "invalid_login");
  }
  // Semua Akun Kasol bisa login di semua aplikasi kasol. Belum punya
  // peran di KamarKos bukan alasan menolak: pengguna diarahkan
  // melengkapi profil kos, dan Simpan menjadikannya Pemilik. Status
  // identitas 'pending' normal; hanya 'suspended' yang diblok server.
  if (access.akunStatus === "suspended") {
    await kasolLogout().catch(() => undefined);
    throw new KasolError("Akun Kasol ini sedang ditangguhkan. Hubungi tim Kasol untuk mengaktifkannya lagi.", "account_suspended");
  }
  return access;
}

/**
 * Keluar selalu scope local: hanya perangkat ini. Sesi tersimpan di
 * server ruang ini dihapus dan ditunggu selesai, supaya muat ulang
 * halaman sesudah Keluar tetap di gerbang (tidak hidup lagi).
 */
export async function kasolLogout(): Promise<void> {
  await ensureSessionsLoaded();
  const session = readSession(SESSION_KEY);
  writeSession(SESSION_KEY, null);
  await awaitPersisted(SESSION_KEY);
  if (!session) return;
  try {
    await authRequest("/auth/v1/logout?scope=local", {}, session.accessToken);
  } catch { /* sesi lokal sudah dibersihkan */ }
}

/** Token sesi akun saat ini (segar), null bila belum masuk. */
export async function kasolAccessToken(): Promise<string | null> {
  const session = await freshSession(SESSION_KEY);
  return session?.accessToken ?? null;
}

/** Simpan sesi hasil tukar kode OAuth Google (PKCE) sebagai sesi akun. */
export async function kasolSimpanSesiDariToken(data: TokenResponse): Promise<void> {
  writeSession(SESSION_KEY, toSession(data));
  await awaitPersisted(SESSION_KEY);
}

/**
 * Paksa refresh sesi akun sekarang (mis. sesudah taut Google, supaya
 * JWT baru membawa app_metadata.gid). False bila sesi dicabut server.
 */
export async function kasolSegarkanSesiPaksa(): Promise<boolean> {
  const session = readSession(SESSION_KEY);
  if (!session) return false;
  const result = await api.refreshKasolSession({ kind: "akun" }).catch(() => null);
  if (!result || result.state !== "ok") return result?.state !== "revoked";
  const next = parseSession(result.sessionJson);
  if (next) {
    writeSession(SESSION_KEY, { ...session, ...next, cachedAccess: session.cachedAccess ?? null });
  }
  return true;
}

/**
 * True bila sesi tersimpan adalah sesi Google. Hanya untuk merutekan
 * UI (status/putus tautan) — otorisasi tetap server, bukan klaim ini.
 */
export function kasolSesiAdalahGoogle(): boolean {
  const session = readSession(SESSION_KEY);
  if (!session) return false;
  try {
    const payload = JSON.parse(
      atob(session.accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    ) as { app_metadata?: { provider?: string; providers?: string[] } };
    const meta = payload.app_metadata ?? {};
    return meta.provider === "google" ||
      (Array.isArray(meta.providers) && meta.providers.includes("google"));
  } catch {
    return false;
  }
}

/**
 * Identitas + role sesi: nama/nomor/avatar/status dari global_identities
 * (account_my_profile), role/status/expires dari app_memberships
 * app_key='kamarkos' (app_my_access). Null bila belum masuk.
 */
export async function kasolMyAccess(): Promise<KasolAccess | null> {
  const session = await freshSession(SESSION_KEY);
  if (!session) return null;
  const row = await rpc<AccessRow>("app_my_access", { p_app_key: APP_KEY }, session.accessToken);
  if (!row || row.ok === false) {
    // Sesi/identitas memang mati di server: bukan gangguan sesaat.
    if (!row || row.code === "not_signed_in" || row.code === "identity_missing" ||
        row.code === "identity_not_found") {
      return null;
    }
    throw new KasolError("Peran Akun Kasol gagal dimuat. Coba lagi sebentar.", row.code ?? "access_failed");
  }
  const profile = await rpc<ProfileRow>("account_my_profile", {}, session.accessToken)
    .catch(() => null);
  const access = toAccess(row, profile && profile.ok !== false ? profile : null);
  // Identitas sudah dihapus di server: gid terbaca dari token tapi baris
  // identitasnya tidak ada (wa kosong) — sesi dianggap mati, pola kaki5.
  if (access.gid && !access.wa) return null;
  writeSession(SESSION_KEY, { ...session, cachedAccess: access });
  return access;
}


/**
 * kasolMyAccess dengan percobaan ulang untuk gangguan sesaat: koneksi
 * berkedip saat halaman dibuka tidak boleh melempar pengguna yang sudah
 * masuk ke gerbang. Kegagalan definitif langsung dilempar.
 */
async function kasolMyAccessWithRetry(): Promise<KasolAccess | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await kasolMyAccess();
    } catch (err) {
      const sesaat = err instanceof KasolError &&
        (err.code === "network" || err.code === "service_error" ||
         err.status === 429 || (err.status !== undefined && err.status >= 500));
      if (!sesaat || attempt >= 2) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    }
  }
}

/**
 * Pulihkan status akun saat aplikasi dibuka: sesi tersimpan WAJIB
 * diverifikasi ke server (app_my_access) — cache lokal bukan bukti
 * login. Sesi mati di server (token dicabut / akses tidak terbaca)
 * membersihkan sesi lokal dan mengembalikan gerbang. Kegagalan jaringan
 * dilempar ke pemanggil: gerbang tetap tertutup dengan pesan jujur,
 * sesi lokal dipertahankan supaya bisa dicoba lagi.
 */
export async function kasolRestoreAccess(): Promise<KasolAccess | null> {
  await ensureSessionsLoaded();
  const stored = readSession(SESSION_KEY);
  if (!stored) return null;
  let access: KasolAccess | null;
  try {
    access = await kasolMyAccessWithRetry();
  } catch (err) {
    // Gangguan sesaat: sesi dipertahankan, gerbang menampilkan pesan
    // jujur dan pengguna bisa mencoba masuk lagi tanpa kehilangan sesi.
    if (err instanceof KasolError &&
        (err.code === "network" || err.code === "service_error" ||
         err.status === 429 || (err.status !== undefined && err.status >= 500))) {
      throw err;
    }
    // Token ditolak server (401/403) atau identitas tidak sah: sesi mati.
    writeSession(SESSION_KEY, null);
    await awaitPersisted(SESSION_KEY);
    return null;
  }
  if (!access) {
    writeSession(SESSION_KEY, null);
    await awaitPersisted(SESSION_KEY);
    return null;
  }
  return access;
}

// ------------------------------------------------- katalog: simpan profil
/** Sesi anon perangkat dengan metadata unit_id (RLS hybrid clients). */
async function anonSession(unitId: string): Promise<StoredSession> {
  // Contoh tidak membuat sesi anon/katalog asli (QA-35).
  if (modeContohAktif()) {
    throw new KasolError("[CONTOH] Tersedia sesudah masuk Akun Kasol.", "mode_contoh");
  }
  const existing = await freshSession(ANON_KEY);
  if (existing && existing.unitId === unitId) return existing;
  if (existing && existing.unitId !== unitId) {
    // Ganti unit: perbarui metadata lalu refresh supaya klaim JWT segar
    // (pola ensureSession rosok — updateUser saja tidak me-refresh token).
    try {
      const res = await kasolFetch("PUT", "/auth/v1/user", {
        body: { data: { unit_id: unitId } },
        accessToken: existing.accessToken,
      });
      if (res.status >= 200 && res.status < 300) {
        const result = await api.refreshKasolSession({ kind: "anon" });
        const refreshed = result.state === "ok" ? parseSession(result.sessionJson) : null;
        if (refreshed) {
          const next = { ...refreshed, unitId };
          writeSession(ANON_KEY, next);
          return next;
        }
      }
    } catch { /* jatuh ke sesi anon baru di bawah */ }
    writeSession(ANON_KEY, null);
  }
  const data = await authRequest<TokenResponse>("/auth/v1/signup", {
    data: { unit_id: unitId },
  });
  const session = toSession(data, { unitId });
  writeSession(ANON_KEY, session);
  return session;
}

async function clientsRequest<T>(
  method: string,
  query: string,
  accessToken: string,
  body?: unknown,
): Promise<T> {
  const res = await kasolFetch(method as "GET" | "POST" | "PATCH", `/rest/v1/clients${query}`, {
    body,
    accessToken,
    prefer: "return=representation",
  });
  const data = res.data as (T & { message?: string; code?: string }) | null;
  if (res.status < 200 || res.status >= 300) {
    console.error("[KamarKos] katalog ditolak", {
      status: res.status, code: data?.code ?? null, pesan: data?.message ?? null,
    });
    throw new KasolError(
      pesanGalatLayanan(data?.code, res.status, "Katalog kos"),
      data?.code ?? "clients", res.status,
    );
  }
  return data as T;
}

interface ClientRow {
  unit_id: string;
  app_type?: string | null;
  nama_usaha?: string | null;
  nama_pemilik?: string | null;
  no_whatsapp?: string | null;
  alamat_detail?: string | null;
  provinsi_id?: string | null;
  provinsi?: string | null;
  kabkota_id?: string | null;
  kabkota?: string | null;
  kecamatan_id?: string | null;
  kecamatan?: string | null;
  desa_id?: string | null;
  desa?: string | null;
  status?: string | null;
  source?: string | null;
}

/**
 * Kolom profil di katalog clients persis pola kaki5 (license.sync.js):
 * nama_usaha, nama_pemilik, no_whatsapp, provinsi_id, provinsi,
 * kabkota_id, kabkota, kecamatan_id, kecamatan, desa_id, desa,
 * alamat_detail. Satu daftar ini dipakai menulis, membaca balik, dan
 * memverifikasi hasil simpan supaya tidak pernah beda.
 */
const CLIENT_PROFILE_COLUMNS =
  "unit_id,app_type,nama_usaha,nama_pemilik,no_whatsapp,provinsi_id,provinsi,kabkota_id,kabkota,kecamatan_id,kecamatan,desa_id,desa,alamat_detail";

function clientRowToProfile(row: ClientRow): KosProfileServer {
  return {
    nama: row.nama_usaha ?? "",
    alamat: row.alamat_detail ?? "",
    pemilik: row.nama_pemilik ?? "",
    waPemilik: row.no_whatsapp ?? "",
    provinsi: row.provinsi ?? "",
    kabkota: row.kabkota ?? "",
    kecamatan: row.kecamatan ?? "",
    desa: row.desa ?? "",
    provinsiId: row.provinsi_id ?? "",
    kabkotaId: row.kabkota_id ?? "",
    kecamatanId: row.kecamatan_id ?? "",
    desaId: row.desa_id ?? "",
  };
}

function profileToClientPayload(profile: KosProfileInput): Record<string, unknown> {
  return {
    nama_usaha: profile.nama.trim(),
    nama_pemilik: profile.pemilik.trim(),
    no_whatsapp: normalizeWa(profile.waPemilik),
    provinsi_id: profile.provinsiId?.trim() || null,
    provinsi: profile.provinsi?.trim() || null,
    kabkota_id: profile.kabkotaId?.trim() || null,
    kabkota: profile.kabkota?.trim() || null,
    kecamatan_id: profile.kecamatanId?.trim() || null,
    kecamatan: profile.kecamatan?.trim() || null,
    desa_id: profile.desaId?.trim() || null,
    desa: profile.desa?.trim() || null,
    alamat_detail: profile.alamat.trim(),
  };
}

function deviceInfo(): { browser: string; os: string; device_type: string } {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  // Nilai harus lolos check constraint clients_browser_check/clients_os_check.
  const browser = /Edg\//.test(ua) ? "Edge"
    : /OPR\//.test(ua) ? "Opera"
    : /SamsungBrowser/.test(ua) ? "Samsung Internet"
    : /Chrome\//.test(ua) ? "Chrome"
    : /Firefox\//.test(ua) ? "Firefox"
    : /Safari\//.test(ua) ? "Safari" : "Lainnya";
  const os = /Android/.test(ua) ? "Android"
    : /iPhone|iPad|iPod/.test(ua) ? "iOS"
    : /Windows/.test(ua) ? "Windows"
    : /Mac OS/.test(ua) ? "macOS"
    : /Linux/.test(ua) ? "Linux" : "Lainnya";
  const deviceType = /Mobi|Android|iPhone/.test(ua) ? "mobile" : /iPad|Tablet/.test(ua) ? "tablet" : "desktop";
  return { browser, os, device_type: deviceType };
}

/**
 * Kirim profil kos ke katalog KamarKos lalu ikat ke Akun Kasol sesi.
 * Dipanggil tepat saat pengguna menekan Simpan pada profil aplikasi.
 * Kegagalan katalog tidak membatalkan simpan lokal — pemanggil menampilkan
 * pesan jujur dan pengguna bisa menekan Simpan lagi.
 */
export async function kasolPushProfile(
  profile: KosProfileInput,
  unitId: string,
): Promise<PushProfileResult> {
  const fail = (stage: string, err: unknown): PushProfileResult => {
    // Hanya pesan KasolError (sudah bahasa manusia) yang diteruskan
    // ke UI; sisanya detail console saja (QA-31).
    if (!(err instanceof KasolError)) {
      console.error("[KamarKos] simpan profil katalog gagal", { stage, pesan: err instanceof Error ? err.message : String(err) });
    }
    return {
      ok: false,
      stage,
      bind: "failed",
      access: null,
      error: err instanceof KasolError
        ? err.message
        : "Profil kos belum tersimpan ke katalog. Tekan Simpan lagi sebentar.",
    };
  };

  let anon: StoredSession;
  try {
    anon = await anonSession(unitId);
  } catch (err) {
    return fail("session", err);
  }

  // Klaim kepemilikan baris lebih dulu (pola kaki5/rosok): tanpa ini update
  // bisa mentok RLS saat baris masih milik sesi anon lama.
  try {
    await rpc("device_known", {
      p_unit_id: unitId,
      p_device_code: deviceCode(),
      p_app_type: APP_KEY,
    }, anon.accessToken);
  } catch (err) {
    const code = err instanceof KasolError ? err.code : "";
    if (code !== "23505") {
      // Klaim gagal bukan akhir: select/update di bawah yang menentukan.
      console.warn("[KATALOG] device_known:", err instanceof Error ? err.message : err);
    }
  }

  const dev = deviceInfo();
  // Pemetaan persis kolom clients pola kaki5, termasuk id wilayah emsifa.
  const payload: Record<string, unknown> = {
    ...profileToClientPayload(profile),
    device_code: deviceCode(),
    install_id: unitId,
    last_seen: new Date().toISOString(),
    browser: dev.browser,
    os: dev.os,
    device_type: dev.device_type,
  };
  const filter = `?unit_id=eq.${encodeURIComponent(unitId)}&app_type=eq.${APP_KEY}`;

  let created = false;
  try {
    const existing = await clientsRequest<ClientRow[]>(
      "GET", `${filter}&select=unit_id,status,source`, anon.accessToken,
    );
    if (existing.length > 0) {
      const tertulis = await clientsRequest<ClientRow[]>("PATCH", filter, anon.accessToken, payload);
      // return=representation: 0 baris kembali = RLS membuang tulisan
      // diam-diam. Itu gagal tahap tulis, bukan sukses.
      if (!Array.isArray(tertulis) || tertulis.length === 0) {
        throw new KasolError(
          "Katalog kos ditolak izin server (RLS): baris katalog tidak berubah (0 baris tertulis).",
          "42501", 403,
        );
      }
    } else {
      created = true;
      const tertulis = await clientsRequest<ClientRow[]>("POST", "", anon.accessToken, {
        unit_id: unitId,
        app_type: APP_KEY,
        user_id: anon.userId || null,
        tx_used: 0,
        tx_adjust: 0,
        ...payload,
      });
      if (!Array.isArray(tertulis) || tertulis.length === 0) {
        throw new KasolError(
          "Katalog kos ditolak izin server (RLS): baris katalog baru tidak tertulis (0 baris kembali).",
          "42501", 403,
        );
      }
    }
  } catch (err) {
    return fail(created ? "insert" : "write", err);
  }

  // Seed pipeline: source/status HANYA saat status masih kosong — tidak
  // pernah me-reset status yang sudah dimajukan admin.
  try {
    const cur = await clientsRequest<ClientRow[]>(
      "GET", `${filter}&select=unit_id,status,source`, anon.accessToken,
    );
    const row = cur[0];
    if (row && (!row.status || row.status.trim() === "")) {
      await clientsRequest("PATCH", filter, anon.accessToken, {
        source: `app-${APP_KEY}`,
        status: "baru",
      });
    } else if (row && !row.source) {
      await clientsRequest("PATCH", filter, anon.accessToken, { source: `app-${APP_KEY}` });
    }
  } catch (err) {
    console.warn("[KATALOG] seed pipeline dilewati:", err instanceof Error ? err.message : err);
  }

  // Readback: tulis "sukses" tapi baris tak terbaca kembali = RLS membuang
  // diam-diam; jangan anggap terkirim. Semua kolom profil yang ditulis
  // harus terbaca balik persis sama — itu bukti profil benar-benar
  // tersimpan di server, bukan hanya lokal.
  let profilServer: KosProfileServer;
  try {
    const back = await clientsRequest<ClientRow[]>(
      "GET", `${filter}&select=${CLIENT_PROFILE_COLUMNS}`, anon.accessToken,
    );
    if (!back[0]) {
      return fail("readback", new KasolError(
        "Profil kos belum terbaca kembali dari katalog server (0 baris untuk unit ini). Tekan Simpan lagi.",
        "readback_kosong",
      ));
    }
    if (back[0].unit_id !== unitId || (back[0].app_type ?? APP_KEY) !== APP_KEY) {
      return fail("readback", new KasolError(
        "Baris katalog yang terbaca balik bukan milik kos ini (unit/aplikasi tidak cocok). Tekan Simpan lagi.",
        "readback_beda_unit",
      ));
    }
    profilServer = clientRowToProfile(back[0]);
    const diharapkan: KosProfileServer = {
      nama: profile.nama.trim(),
      alamat: profile.alamat.trim(),
      pemilik: profile.pemilik.trim(),
      waPemilik: normalizeWa(profile.waPemilik),
      provinsi: profile.provinsi?.trim() ?? "",
      kabkota: profile.kabkota?.trim() ?? "",
      kecamatan: profile.kecamatan?.trim() ?? "",
      desa: profile.desa?.trim() ?? "",
      provinsiId: profile.provinsiId?.trim() ?? "",
      kabkotaId: profile.kabkotaId?.trim() ?? "",
      kecamatanId: profile.kecamatanId?.trim() ?? "",
      desaId: profile.desaId?.trim() ?? "",
    };
    const beda = (Object.keys(diharapkan) as (keyof KosProfileServer)[])
      .filter((k) => profilServer[k] !== diharapkan[k]);
    if (beda.length) {
      console.error("[KamarKos] profil terbaca balik tidak sama", { kolom: beda });
      return fail("readback", new KasolError("Profil yang tersimpan di server belum sama dengan isianmu. Periksa lagi lalu tekan Simpan.", "readback_beda"));
    }
  } catch (err) {
    return fail("readback", err);
  }

  // Ikat baris katalog ke Akun Kasol sesi + pastikan membership owner.
  // Tanpa sesi, baris katalog tetap terkirim; ikatan menyusul saat pengguna
  // masuk lalu menekan Simpan lagi. Lisensi tidak ikut campur di sini.
  const buktiKatalog = { created, profilServer, unitId, appType: APP_KEY };
  const account = await freshSession(SESSION_KEY);
  if (!account) {
    // Profil terbaca balik, tapi tanpa sesi ikatan ke akun TIDAK
    // terbukti — ok=false supaya pemanggil tidak menampilkan sukses.
    return {
      ok: false, stage: "bind", bind: "no-session", access: null, ...buktiKatalog,
      error: "Profil terbaca balik dari katalog, tapi belum terikat ke Akun Kasol karena sesi masuk tidak ada. Masuk Akun Kasol, lalu tekan Simpan lagi.",
    };
  }
  try {
    const bound = await rpc<{ ok?: boolean; code?: string }>("app_bind_client", {
      p_app_type: APP_KEY,
      p_unit_id: unitId,
    }, account.accessToken);
    if (bound && bound.ok === false && bound.code === "bound_other") {
      return {
        ok: false, stage: "bind", bind: "bound_other",
        access: await kasolMyAccess().catch(() => null), ...buktiKatalog,
        error: "Kos ini sudah terikat ke Akun Kasol lain, jadi ikatannya tidak dipindah ke akun ini.",
      };
    }
    if (bound && bound.ok === false) {
      console.error("[KamarKos] ikat katalog ditolak", { code: bound.code ?? null });
      return {
        ok: false, stage: "bind", bind: "failed", access: null, ...buktiKatalog,
        error: `Profil terbaca balik dari katalog, tapi ikatan ke Akun Kasol ditolak server${bound.code ? ` (kode server ${bound.code})` : ""}. Tekan Simpan lagi sebentar.`,
      };
    }
    const access = await kasolMyAccess().catch(() => null);
    return { ok: true, bind: "bound", access, ...buktiKatalog };
  } catch (err) {
    if (!(err instanceof KasolError)) {
      console.error("[KamarKos] ikat katalog gagal", { pesan: err instanceof Error ? err.message : String(err) });
    }
    return {
      ok: false, stage: "bind", bind: "failed", access: null, ...buktiKatalog,
      error: err instanceof KasolError
        ? `Ikatan katalog ke Akun Kasol gagal: ${err.message}`
        : "Profil terbaca balik dari katalog, tapi ikatan ke Akun Kasol belum berhasil. Tekan Simpan lagi sebentar.",
    };
  }
}

/**
 * Baca balik profil kos dari baris katalog clients kamarkos unit ini
 * (pola kaki5 license.sync.js). Dipakai saat aplikasi dibuka: profil
 * yang tampil berasal dari server, bukan hanya simpanan lokal.
 * Null = baris belum ada / belum terbaca; pemanggil mempertahankan
 * data lokal apa adanya dan tidak mengarang profil.
 */
export async function kasolReadProfile(unitId: string): Promise<KosProfileServer | null> {
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{5,63}$/.test(unitId.trim())) return null;
  const anon = await anonSession(unitId.trim());
  // Klaim baris dulu seperti saat simpan, supaya RLS mengizinkan baca.
  await rpc("device_known", {
    p_unit_id: unitId.trim(),
    p_device_code: deviceCode(),
    p_app_type: APP_KEY,
  }, anon.accessToken).catch(() => undefined);
  const filter = `?unit_id=eq.${encodeURIComponent(unitId.trim())}&app_type=eq.${APP_KEY}`;
  const rows = await clientsRequest<ClientRow[]>(
    "GET", `${filter}&select=${CLIENT_PROFILE_COLUMNS}`, anon.accessToken,
  );
  return rows[0] ? clientRowToProfile(rows[0]) : null;
}

// ------------------------------------------------------------ kelola penjaga
interface MembersRow {
  ok?: boolean; code?: string; role?: string;
  members?: {
    member_id: string; nama?: string | null; wa?: string | null;
    role: KasolServerRole; status?: string; is_self?: boolean;
  }[];
  licensed?: boolean; max_users?: number | null; users?: number;
}

export interface MembersResult {
  members: KasolMember[];
  licensed: boolean | null;
  maxUsers: number | null;
  users: number | null;
}

function memberError(code: string | undefined, fallback: string): KasolError {
  if (code === "forbidden") return new KasolError("Hanya pemilik yang bisa mengelola penjaga.", code);
  if (code === "need_license") {
    return new KasolError("Menambah penjaga butuh saldo KamarKos aktif. Profil dan akun pemilikmu sudah terdaftar; verifikasi isi saldo sedang disiapkan dan belum aktif di aplikasi.", code);
  }
  if (code === "user_limit") return new KasolError("Kuota pengguna akunmu sudah penuh.", code);
  if (code === "invalid_wa") return new KasolError("Nomor WhatsApp penjaga tidak valid.", code);
  if (code === "self") return new KasolError("Nomor itu nomor kamu sendiri, sudah jadi pemilik.", code);
  if (code === "last_owner") return new KasolError("Pemilik terakhir tidak bisa dihapus atau diturunkan.", code);
  return new KasolError(fallback, code ?? "members");
}

async function accountToken(): Promise<string> {
  const session = await freshSession(SESSION_KEY);
  if (!session) throw new KasolError("Masuk Akun Kasol dulu.", "not_signed_in");
  return session.accessToken;
}

/**
 * REST Supabase memakai sesi Akun Kasol (bukan sesi anon perangkat).
 * Dipakai sinkron database KamarKos: baris `kamarkos_records` dijaga RLS
 * owner_gid = identitas sesi, jadi token ini yang menentukan pemilik baris.
 */
export async function kasolRest<T>(
  method: string,
  path: string,
  body?: unknown,
  prefer?: string,
): Promise<T> {
  const token = await accountToken();
  const res = await kasolFetch(method as "GET" | "POST" | "PATCH", `/rest/v1/${path}`, {
    body,
    accessToken: token,
    prefer,
  });
  const data = res.data as (T & { message?: string; code?: string }) | null;
  if (res.status < 200 || res.status >= 300) {
    console.error("[KamarKos] permintaan data ditolak", {
      status: res.status, code: data?.code ?? null, pesan: data?.message ?? null,
    });
    throw new KasolError(
      pesanGalatLayanan(data?.code, res.status, "Data kos di server"),
      data?.code ?? "rest", res.status,
    );
  }
  return data as T;
}

/**
 * Ada/tidaknya baris katalog clients kamarkos yang terbaca sesi akun
 * ini. Dipakai membedakan layar kosong: membership owner tapi katalog
 * + records kosong vs katalog ada tapi records kosong. Kegagalan baca
 * (RLS/jaringan) dikembalikan sebagai terbaca=false — pemanggil TIDAK
 * boleh menyimpulkan katalog kosong dari kegagalan itu.
 */
export async function kasolCekKatalogAkun(): Promise<{ terbaca: boolean; jumlah: number | null }> {
  try {
    const rows = await kasolRest<{ unit_id: string; app_type?: string }[]>(
      "GET",
      `clients?app_type=eq.${APP_KEY}&select=unit_id,app_type&limit=5`,
    );
    if (!Array.isArray(rows)) return { terbaca: false, jumlah: null };
    return { terbaca: true, jumlah: rows.length };
  } catch (err) {
    console.error("[KamarKos] katalog akun belum terbaca", {
      pesan: err instanceof Error ? err.message : String(err),
    });
    return { terbaca: false, jumlah: null };
  }
}

export async function kasolListMembers(): Promise<MembersResult> {
  const row = await rpc<MembersRow>("app_list_members", { p_app_key: APP_KEY }, await accountToken());
  if (!row || row.ok === false) throw memberError(row?.code, "Daftar penjaga belum bisa dimuat.");
  return {
    members: (row.members ?? []).map((m) => ({
      memberId: m.member_id,
      nama: m.nama ?? "",
      wa: m.wa ?? "",
      role: m.role,
      kosRole: ROLE_MAP[m.role] ?? "penjaga",
      status: m.status ?? "active",
      isSelf: m.is_self === true,
    })),
    licensed: typeof row.licensed === "boolean" ? row.licensed : null,
    maxUsers: typeof row.max_users === "number" ? row.max_users : null,
    users: typeof row.users === "number" ? row.users : null,
  };
}

/** Tambah penjaga (role server manajer). Owner-only ditegakkan server. */
export async function kasolAddMember(wa: string, nama: string): Promise<void> {
  const row = await rpc<{ ok?: boolean; code?: string; reason?: string }>("app_add_member", {
    p_app_key: APP_KEY,
    p_wa: normalizeWa(wa),
    p_role: "manajer",
    p_nama: nama.trim() || null,
  }, await accountToken());
  if (!row || row.ok === false) {
    if (row?.reason) console.error("[KamarKos] tambah penjaga ditolak", { code: row.code ?? null, pesan: row.reason });
    throw memberError(row?.code, "Penjaga belum bisa ditambahkan. Coba lagi sebentar.");
  }
}

export async function kasolSetMemberRole(memberId: string, role: KasolServerRole): Promise<void> {
  const row = await rpc<{ ok?: boolean; code?: string }>("app_set_member_role", {
    p_member_id: memberId,
    p_role: role,
  }, await accountToken());
  if (!row || row.ok === false) throw memberError(row?.code, "Role belum bisa diubah.");
}

export async function kasolRemoveMember(memberId: string): Promise<void> {
  const row = await rpc<{ ok?: boolean; code?: string }>("app_remove_member", {
    p_member_id: memberId,
  }, await accountToken());
  if (!row || row.ok === false) throw memberError(row?.code, "Penjaga belum bisa dihapus.");
}

// ------------------------------------------------------- lisensi, saldo & katalog
export interface KasolLicense {
  status: string;
  expiresAt: string | null;
  serial: string | null;
  outletRef: string | null;
  /**
   * Sisa saldo rupiah dari server. Null berarti server belum
   * menyediakan/mengembalikan angka saldo untuk baris ini — klien tidak
   * boleh mengarangnya dari pilihan isi saldo lokal.
   */
  saldoRupiah: number | null;
  saldoAwalRupiah: number | null;
  saldoDiperbaruiPada: string | null;
}
export interface KasolProduct {
  name: string;
  priceLabel: string | null;
  maxUsers: number | null;
  status: string | null;
  visible: boolean | null;
}
export interface KasolLicenseInfo {
  /** Baris licenses app_type='kamarkos' milik akun ini; kosong = belum isi saldo. */
  licenses: KasolLicense[];
  licensed: boolean | null;
  maxUsers: number | null;
  users: number | null;
  /** Baris products app_type='kamarkos' bila katalog bisa dibaca klien. */
  product: KasolProduct | null;
}

/**
 * Status saldo dari tabel licenses (bukan karangan lokal), kuota pengguna
 * dari app_list_members, katalog dari products bila bisa dibaca. Lisensi/
 * saldo menempel Akun Kasol, bukan perangkat, tanpa batasan jumlah
 * perangkat (kuota pengguna di sini soal jumlah pengguna/penjaga, bukan
 * perangkat). Saldo
 * rupiah dibaca dari kolom saldo server pada baris licenses yang sama
 * (saldo_rupiah, saldo_awal_rupiah, saldo_diperbarui_pada) lewat
 * query terpisah: bila server belum menyediakan kolom itu, lisensi lama
 * tetap terbaca dan saldo tampil "belum terbaca", bukan angka karangan.
 * Pilihan isi saldo di perangkat tidak pernah menambah saldo di sini —
 * saldo hanya bertambah setelah pembayaran diverifikasi dan server
 * menerbitkan/memperbarui baris lisensinya; verifikasi itu sedang
 * disiapkan dan belum aktif sampai dinyatakan aktif di aplikasi
 * (QA-17), jadi pengajuan terkirim belum berarti saldo bertambah.
 */
export async function kasolLicenseInfo(): Promise<KasolLicenseInfo> {
  const token = await accountToken();
  const [licenseRows, saldoRows, members, productRows] = await Promise.all([
    kasolRest<{ status?: string; expires_at?: string | null; current_serial?: string | null; outlet_ref?: string | null }[]>(
      "GET",
      `licenses?app_type=eq.${APP_KEY}&select=status,expires_at,current_serial,outlet_ref&order=expires_at.desc`,
    ).catch(() => []),
    kasolRest<{
      status?: string; expires_at?: string | null; current_serial?: string | null; outlet_ref?: string | null;
      saldo_rupiah?: number | string | null;
      saldo_awal_rupiah?: number | string | null;
      saldo_diperbarui_pada?: string | null;
    }[]>(
      "GET",
      `licenses?app_type=eq.${APP_KEY}&select=status,expires_at,current_serial,outlet_ref,saldo_rupiah,saldo_awal_rupiah,saldo_diperbarui_pada&order=saldo_diperbarui_pada.desc.nullslast,expires_at.desc`,
    ).catch(() => []),
    rpc<MembersRow>("app_list_members", { p_app_key: APP_KEY }, token).catch(() => null),
    kasolRest<{ name?: string; price_label?: string | null; max_users?: number | null; status?: string | null; visible?: boolean | null }[]>(
      "GET",
      `products?app_type=eq.${APP_KEY}&select=name,price_label,max_users,status,visible&limit=1`,
    ).catch(() => []),
  ]);
  const product = productRows[0];
  const angkaSaldo = (v: number | string | null | undefined): number | null => {
    const n = typeof v === "string" ? Number(v) : v;
    return typeof n === "number" && Number.isFinite(n) ? n : null;
  };
  const saldoUntuk = (r: { status?: string; expires_at?: string | null; current_serial?: string | null; outlet_ref?: string | null }) =>
    saldoRows.find((s) =>
      (s.current_serial ?? null) === (r.current_serial ?? null) &&
      (s.outlet_ref ?? null) === (r.outlet_ref ?? null) &&
      (s.expires_at ?? null) === (r.expires_at ?? null) &&
      (s.status ?? "") === (r.status ?? ""),
    );
  return {
    licenses: licenseRows.map((r) => {
      const saldo = saldoUntuk(r);
      return {
        status: r.status ?? "",
        expiresAt: r.expires_at ?? null,
        serial: r.current_serial ?? null,
        outletRef: r.outlet_ref ?? null,
        saldoRupiah: angkaSaldo(saldo?.saldo_rupiah),
        saldoAwalRupiah: angkaSaldo(saldo?.saldo_awal_rupiah),
        saldoDiperbaruiPada: saldo?.saldo_diperbarui_pada ?? null,
      };
    }),
    licensed: members && typeof members.licensed === "boolean" ? members.licensed : null,
    maxUsers: members && typeof members.max_users === "number" ? members.max_users : product?.max_users ?? null,
    users: members && typeof members.users === "number" ? members.users : null,
    product: product
      ? {
          name: product.name ?? "KamarKos",
          priceLabel: product.price_label?.trim() || null,
          maxUsers: product.max_users ?? null,
          status: product.status ?? null,
          visible: product.visible ?? null,
        }
      : null,
  };
}

// ------------------------------------------------- pengaturan pembayaran
export interface KasolPaymentSettings {
  /** URL gambar QRIS merchant dari settings.qris_url; null bila belum diatur. */
  qrisUrl: string | null;
  /**
   * Byte gambar QRIS sebagai data URL, diambil server ruang ini dari URL
   * di atas setiap modal dibuka supaya pasti tampil di iframe. Null bila
   * server tidak bisa mengambilnya — klien jatuh ke qrisUrl langsung.
   */
  qrisImageDataUrl: string | null;
  /** Rekening bank dari settings.bank_info; null bila belum diatur lengkap. */
  bank: { bank: string; accountNumber: string; accountName: string } | null;
}

/**
 * Cara bayar isi saldo (QRIS + rekening bank) dibaca langsung dari tabel
 * `settings` Supabase platform — kunci `qris_url` ({url}, gambar di bucket
 * publik `qris`) dan `bank_info` ({bank, account_number, account_name}) —
 * yang ditanam pemilik di pengaturan repo Control. Nilainya TIDAK
 * di-hardcode di aplikasi dan tidak di-cache: dipanggil segar setiap modal
 * pembayaran dibuka lewat proxy server ruang ini, jadi perubahan di
 * Control langsung ikut tampil. RLS server membuka dua kunci publik ini
 * untuk anon/authenticated; kunci settings lain tidak ikut terbaca.
 */
export async function kasolPaymentSettings(): Promise<KasolPaymentSettings> {
  const res = await kasolFetch(
    "GET",
    "/rest/v1/settings?key=in.(qris_url,bank_info)&select=key,value",
  );
  if (res.status < 200 || res.status >= 300 || !Array.isArray(res.data)) {
    throw new KasolError(
      "Cara bayar belum bisa dimuat. Coba lagi sebentar lagi.",
      "payment_settings",
      res.status,
    );
  }
  const nilai = (row: { value?: unknown }): Record<string, unknown> => {
    if (typeof row.value === "string") {
      try {
        const parsed = JSON.parse(row.value) as unknown;
        return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
      } catch { return {}; }
    }
    return row.value && typeof row.value === "object"
      ? (row.value as Record<string, unknown>)
      : {};
  };
  const teks = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
  let qrisUrl: string | null = null;
  let bank: KasolPaymentSettings["bank"] = null;
  for (const row of res.data as { key?: string; value?: unknown }[]) {
    const v = nilai(row);
    if (row.key === "qris_url") {
      const url = teks(v.url);
      qrisUrl = /^https?:\/\//i.test(url) ? url : null;
    } else if (row.key === "bank_info") {
      const namaBank = teks(v.bank);
      const nomor = teks(v.account_number);
      bank = namaBank && nomor
        ? { bank: namaBank, accountNumber: nomor, accountName: teks(v.account_name) }
        : null;
    }
  }
  let qrisImageDataUrl: string | null = null;
  if (qrisUrl) {
    try {
      qrisImageDataUrl = (await api.kasolQrisImage({ url: qrisUrl })).dataUrl;
    } catch { qrisImageDataUrl = null; }
  }
  return { qrisUrl, qrisImageDataUrl, bank };
}

// ------------------------------------- validator kode universal Control
export interface HasilValidasiKode {
  ok: boolean;
  valid: boolean;
  kind: string | null;
  /** Sebab gagal / catatan: code_invalid, own_code, not_first_purchase, dst. */
  reason: string | null;
  referralCode: string | null;
  promoCode: string | null;
  isFirstPurchase: boolean | null;
  /** Nominal top-up (saldo yang masuk), sebelum diskon. */
  amount: number;
  discountAmount: number;
  discountSource: string | null;
  /** Nominal BAYAR sesudah diskon; saldo masuk tetap `amount` penuh. */
  finalAmount: number;
  feeEligible: boolean;
}

/**
 * Validasi kode referral/promo/diskon satu kolom form universal ke
 * validator bersama Control (RPC referral_validate_code, kontrak
 * control/docs/14-validator-kode-universal.md). Panggilan lewat action
 * server ruang ini: JWT sesi Akun Kasol pembeli dibaca server-side dari
 * sesi tersimpan, p_buyer_gid dikosongkan (gid dari JWT),
 * p_app_type="kamarkos", p_item_key="topup-saldo". Diskon 5% pembelian
 * pertama memotong nominal bayar (finalAmount), saldo yang masuk tetap
 * nominal top-up penuh (amount).
 */
export async function kasolValidateKode(code: string, amount: number): Promise<HasilValidasiKode> {
  return api.kasolValidateKode({ code: code.trim(), amount: Math.round(amount) });
}

// ------------------------------------- atribusi referral terikat akun
/**
 * Atribusi referral otomatis terikat gid pembeli di server Control
 * (dokumen kanonis 15-atribusi-referral-otomatis): sesudah login/
 * daftar, atribusi lokal diikat lewat referral_capture_attribution
 * dengan waktu klik aslinya (masa 30 hari tidak mulai ulang);
 * atribusi server yang kliknya lebih baru menang atas lokal yang
 * lebih lama. Kode tidak ditemukan/tidak aktif/kode sendiri ditolak
 * server tanpa menimpa atribusi lama. Belum masuk = null, atribusi
 * lokal tetap nempel sampai login.
 */
export interface AtribusiServer {
  code: string;
  source: "link" | "manual";
  capturedAt: string;
  expiresAt: string;
}
interface AtribusiRpcRow {
  ok?: boolean; valid?: boolean; applied?: boolean; reason?: string;
  attribution?: {
    referral_code?: string; clicked_at?: string; expires_at?: string;
    source?: string | null;
  } | null;
}
function keAtribusiServer(row: AtribusiRpcRow | null): AtribusiServer | null {
  const a = row?.attribution;
  if (!a?.referral_code || !a.clicked_at || !a.expires_at) return null;
  return {
    code: a.referral_code.toUpperCase(),
    source: a.source === "manual" ? "manual" : "link",
    capturedAt: a.clicked_at,
    expiresAt: a.expires_at,
  };
}

/** Ikat atribusi lokal ke akun yang sedang masuk; balasan = atribusi
 * server yang berlaku (bisa yang lebih baru dari perangkat lain),
 * null bila ditolak server (kode sendiri/tidak aktif/kedaluwarsa). */
export async function kasolIkatAtribusi(a: {
  code: string; source: "link" | "manual"; capturedAt: string;
}): Promise<AtribusiServer | null> {
  const session = await freshSession(SESSION_KEY);
  if (!session) return null;
  const row = await rpc<AtribusiRpcRow>("referral_capture_attribution", {
    p_code: a.code,
    p_source: a.source,
    p_app_type: APP_KEY,
    p_clicked_at: a.capturedAt,
  }, session.accessToken);
  return keAtribusiServer(row);
}

/** Baca atribusi aktif akun yang sedang masuk (pindah perangkat). */
export async function kasolBacaAtribusiServer(): Promise<AtribusiServer | null> {
  const session = await freshSession(SESSION_KEY);
  if (!session) return null;
  const row = await rpc<AtribusiRpcRow>("referral_resolve_attribution", {}, session.accessToken);
  return keAtribusiServer(row);
}

/** Hapus atribusi terikat akun (penghapusan manual dihormati). */
export async function kasolHapusAtribusiServer(): Promise<void> {
  const session = await freshSession(SESSION_KEY);
  if (!session) return;
  await rpc("referral_clear_attribution", {}, session.accessToken);
}

// ------------------------------------------- bukti pembayaran isi saldo
/** Batas bukti pembayaran isi saldo: JPG/PNG/WebP maks 5 MB (pola kaki5). */
export const BUKTI_SALDO_MAX_BYTES = 5 * 1024 * 1024;

/** Pesan kesalahan bila berkas bukti tidak sah; null bila boleh dikirim. */
export function validasiBuktiSaldo(file: File): string | null {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type) || file.size <= 0 || file.size > BUKTI_SALDO_MAX_BYTES) {
    return "Bukti pembayaran harus berupa gambar JPG, PNG, atau WebP maksimal 5 MB.";
  }
  return null;
}

export interface KirimBuktiSaldoResult {
  /** Path objek bukti di bucket privat `bukti` (clients.bukti_url). */
  buktiPath: string;
  /** Waktu pengajuan terkirim (ISO), untuk mencocokkan verifikasi server. */
  dikirimPada: string;
  /** Id top-up pengajuan (order_ref pencatatan item terverifikasi). */
  topupId: string;
}

/**
 * Kirim pengajuan isi saldo + bukti pembayaran untuk verifikasi admin,
 * persis pola purchase kaki5/rosok:
 * 1. sesi anon perangkat (metadata unit_id) + klaim device_known,
 * 2. bukti diunggah ke bucket privat `bukti` lewat server ruang ini
 *    (action kasolUploadBukti membuat object path-nya),
 * 3. nominal menempel pada akun sebagai record `isi_saldo` di
 *    kamarkos_records (kolom harga clients tidak ada/tidak bisa ditulis
 *    klien — terverifikasi live; record ini yang menyimpan nominalnya),
 * 4. baris katalog clients unit ini jadi status menunggu_verifikasi +
 *    bukti_url = path bukti, lalu dibaca balik sebagai bukti terkirim.
 * Status menunggu verifikasi hanya dinyatakan sesudah langkah 4 terbaca
 * kembali; kegagalan di tengah jalan melempar KasolError dan pengajuan
 * tidak dianggap terkirim.
 */
export async function kasolKirimBuktiIsiSaldo(args: {
  unitId: string;
  /** Nominal top-up = saldo yang masuk sesudah terverifikasi. */
  nominal: number;
  /** Nominal BAYAR final sesudah diskon kode; kosong = sama dengan nominal. */
  nominalBayar?: number;
  discountAmount?: number;
  referralCode?: string | null;
  promoCode?: string | null;
  discountSource?: string | null;
  /** Atribusi referral yang terkunci pada top-up ini (kode pengundang
   * dari link ?ref=/chip, masa berlaku 30 hari klik terakhir). */
  attributionCode?: string | null;
  attributionExpiresAt?: string | null;
  /** Id top-up stabil (order_ref pencatatan item terverifikasi). */
  topupId?: string;
  namaPembayar: string;
  waPembayar: string;
  file: File;
}): Promise<KirimBuktiSaldoResult> {
  const unitId = args.unitId.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{5,63}$/.test(unitId)) {
    throw new KasolError(
      "Profil kos belum tersimpan ke katalog. Lengkapi profil kos di Pengaturan lalu tekan Simpan pengaturan, sesudah itu bukti bisa dikirim.",
      "profil_belum",
    );
  }
  if (!Number.isFinite(args.nominal) || args.nominal <= 0) {
    throw new KasolError("Nominal isi saldo belum benar.", "nominal");
  }
  const salahBerkas = validasiBuktiSaldo(args.file);
  if (salahBerkas) throw new KasolError(salahBerkas, "berkas");

  const access = await kasolMyAccess().catch(() => null);
  if (!access?.gid) {
    throw new KasolError("Masuk Akun Kasol dulu supaya bukti masuk ke akunmu.", "not_signed_in");
  }
  const anon = await anonSession(unitId);
  try {
    await rpc("device_known", {
      p_unit_id: unitId,
      p_device_code: deviceCode(),
      p_app_type: APP_KEY,
    }, anon.accessToken);
  } catch (err) {
    const code = err instanceof KasolError ? err.code : "";
    if (code !== "23505") {
      console.warn("[BUKTI SALDO] device_known:", err instanceof Error ? err.message : err);
    }
  }

  const filter = `?unit_id=eq.${encodeURIComponent(unitId)}&app_type=eq.${APP_KEY}`;
  const existing = await clientsRequest<{ unit_id: string }[]>(
    "GET", `${filter}&select=unit_id`, anon.accessToken,
  );
  if (existing.length === 0) {
    throw new KasolError(
      "Profil kos belum tersimpan ke katalog. Lengkapi profil kos di Pengaturan lalu tekan Simpan pengaturan, sesudah itu bukti bisa dikirim.",
      "profil_belum",
    );
  }

  const bytes = new Uint8Array(await args.file.arrayBuffer());
  const uploaded = await api.kasolUploadBukti({
    unitId,
    accessToken: anon.accessToken,
    contentType: args.file.type.toLowerCase() as "image/jpeg" | "image/png" | "image/webp",
    dataBase64: bytesToBase64(bytes),
  });
  const buktiPath = uploaded.objectPath;
  const dikirimPada = new Date().toISOString();
  const recordId = args.topupId?.trim()
    || `isi-${buktiPath.split("/")[1]?.replace(/\.jpg$/, "") ?? Date.now()}`;
  const nominalSaldo = Math.round(args.nominal);
  const nominalBayar = Math.round(args.nominalBayar ?? args.nominal);
  const discountAmount = Math.max(0, Math.round(args.discountAmount ?? nominalSaldo - nominalBayar));

  // Nominal + bukti menempel pada akun pemilik pengajuan. Kode dan
  // diskon hasil validasi ulang validator Control ikut tersimpan persis
  // kontrak: referral_code, promo_code, discount_amount/discount_source,
  // amount_before_discount (saldo masuk), amount final (yang dibayar).
  await kasolRest(
    "POST",
    "kamarkos_records?on_conflict=owner_gid,entity,record_id",
    [{
      owner_gid: access.gid,
      entity: "isi_saldo",
      record_id: recordId,
      unit_id: unitId,
      data: {
        id: recordId,
        order_ref: recordId,
        item_ref: "topup-saldo",
        nominal: nominalSaldo,
        nominalBayar,
        amount: nominalBayar,
        amount_before_discount: nominalSaldo,
        discount_amount: discountAmount,
        discount_source: args.discountSource ?? null,
        referral_code: args.referralCode ?? null,
        promo_code: args.promoCode ?? null,
        attribution_code: args.attributionCode ?? null,
        attribution_expires_at: args.attributionExpiresAt ?? null,
        buktiPath,
        unitId,
        namaPembayar: args.namaPembayar,
        waPembayar: args.waPembayar,
        status: "menunggu_verifikasi",
        dikirimPada,
      },
      deleted_at: null,
      updated_at: dikirimPada,
    }],
    "resolution=merge-duplicates,return=minimal",
  );

  // Antrean verifikasi admin di Control: status + bukti pada baris katalog.
  const updated = await clientsRequest<{ status?: string | null; bukti_url?: string | null }[]>(
    "PATCH", filter, anon.accessToken,
    { status: "menunggu_verifikasi", bukti_url: buktiPath, updated_at: dikirimPada },
  );
  if (updated.length === 0) {
    throw new KasolError(
      "Bukti terunggah, tapi pengajuan belum tercatat di server. Tekan Kirim bukti pembayaran lagi.",
      "clients_tidak_tercatat",
    );
  }
  const back = await clientsRequest<{ status?: string | null; bukti_url?: string | null }[]>(
    "GET", `${filter}&select=status,bukti_url`, anon.accessToken,
  );
  if (back[0]?.status !== "menunggu_verifikasi" || back[0]?.bukti_url !== buktiPath) {
    throw new KasolError(
      "Pengajuan belum terbaca kembali dari server. Tekan Kirim bukti pembayaran lagi.",
      "readback",
    );
  }
  return { buktiPath, dikirimPada, topupId: recordId };
}

/**
 * Status pengajuan isi saldo di baris katalog unit ini, untuk tahu apakah
 * admin sudah memverifikasi (status aktif) atau menolak (batal/ditolak)
 * pengajuan yang buktinya sama. Null bila baris belum ada/belum terbaca.
 */
export async function kasolCekPengajuanSaldo(
  unitId: string,
): Promise<{ status: string; buktiUrl: string | null } | null> {
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{5,63}$/.test(unitId.trim())) return null;
  const anon = await anonSession(unitId.trim());
  const filter = `?unit_id=eq.${encodeURIComponent(unitId.trim())}&app_type=eq.${APP_KEY}`;
  const rows = await clientsRequest<{ status?: string | null; bukti_url?: string | null }[]>(
    "GET", `${filter}&select=status,bukti_url`, anon.accessToken,
  );
  const row = rows[0];
  if (!row) return null;
  return { status: row.status ?? "", buktiUrl: row.bukti_url ?? null };
}

// ------------------------------------------- jalur TES isi saldo (akun uji)
/**
 * Jalur TES pembayaran tanpa uang asli, HANYA untuk akun uji bertanda
 * jelas (nama mengandung "UJI KAMARKOS"). Pengajuan TES hidup sebagai
 * record `isi_saldo_tes` milik akun uji itu sendiri di kamarkos_records
 * (RLS owner_gid), bertanda tes:true di semua field-nya: TIDAK menyentuh
 * baris katalog clients (antrean verifikasi produksi pelanggan), TIDAK
 * mengunggah bukti seolah pembayaran asli ke bucket bukti, dan TIDAK
 * menulis baris licenses — saldo TES adalah jumlah record TES yang
 * terverifikasi jalur TES, tampil terpisah bertanda TES dan tidak pernah
 * tercampur saldo asli. Pencatatan item referral jalur TES
 * (referral_record_verified_item p_is_test:true) urusan server Control
 * sesudah verifikasi TES ini, memakai order_ref yang sama.
 */
export function akunUjiTes(nama: string | null | undefined): boolean {
  return /UJI KAMARKOS/i.test(nama ?? "");
}

export interface PengajuanTes {
  topupId: string;
  status: string;
  nominalSaldo: number;
  nominalBayar: number;
  discountAmount: number;
  referralCode: string | null;
  promoCode: string | null;
  discountSource: string | null;
  attributionCode: string | null;
  dikirimPada: string | null;
  terverifikasiPada: string | null;
}

interface TesRow {
  record_id: string;
  data: Record<string, unknown> | null;
  deleted_at: string | null;
}

function rowKePengajuanTes(row: TesRow): PengajuanTes | null {
  const d = row.data ?? {};
  if (d.tes !== true) return null;
  const angka = (v: unknown): number => {
    const n = typeof v === "string" ? Number(v) : v;
    return typeof n === "number" && Number.isFinite(n) ? Math.round(n) : 0;
  };
  const teks = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
  return {
    topupId: row.record_id,
    status: teks(d.status) ?? "",
    nominalSaldo: angka(d.nominal),
    nominalBayar: angka(d.amount),
    discountAmount: angka(d.discount_amount),
    referralCode: teks(d.referral_code),
    promoCode: teks(d.promo_code),
    discountSource: teks(d.discount_source),
    attributionCode: teks(d.attribution_code),
    dikirimPada: teks(d.dikirimPada),
    terverifikasiPada: teks(d.terverifikasiPada),
  };
}

/** Semua pengajuan TES akun yang sedang masuk + total saldo TES terverifikasi. */
export async function kasolSaldoTes(): Promise<{ saldoTes: number; pengajuan: PengajuanTes[] }> {
  const access = await kasolMyAccess().catch(() => null);
  if (!access?.gid) return { saldoTes: 0, pengajuan: [] };
  const rows = await kasolRest<TesRow[]>(
    "GET",
    `kamarkos_records?owner_gid=eq.${encodeURIComponent(access.gid)}&entity=eq.isi_saldo_tes&select=record_id,data,deleted_at&order=updated_at.desc&limit=100`,
  );
  const pengajuan = rows
    .filter((r) => !r.deleted_at)
    .map(rowKePengajuanTes)
    .filter((p): p is PengajuanTes => p !== null);
  const saldoTes = pengajuan
    .filter((p) => p.status === "terverifikasi_tes")
    .reduce((sum, p) => sum + p.nominalSaldo, 0);
  return { saldoTes, pengajuan };
}

/**
 * Kirim pengajuan TES + bukti TES (kartu bukti bertanda TES yang dibuat
 * aplikasi, bukan berkas pembayaran asli) untuk verifikasi admin jalur
 * TES. Hanya record isi_saldo_tes akun uji; antrean produksi tidak
 * disentuh sama sekali.
 */
export async function kasolKirimPengajuanTes(args: {
  topupId: string;
  nominalSaldo: number;
  nominalBayar: number;
  discountAmount: number;
  referralCode: string | null;
  promoCode: string | null;
  discountSource: string | null;
  attributionCode?: string | null;
  attributionExpiresAt?: string | null;
  namaPembayar: string;
  waPembayar: string;
}): Promise<{ topupId: string; dikirimPada: string; gid: string }> {
  const access = await kasolMyAccess().catch(() => null);
  if (!access?.gid) throw new KasolError("Masuk Akun Kasol dulu supaya pengajuan TES masuk ke akun uji.", "not_signed_in");
  if (!akunUjiTes(access.nama)) {
    throw new KasolError("Jalur TES hanya untuk akun uji bertanda jelas.", "bukan_akun_uji");
  }
  const dikirimPada = new Date().toISOString();
  const topupId = args.topupId.startsWith("TES-") ? args.topupId : `TES-${args.topupId}`;
  await kasolRest(
    "POST",
    "kamarkos_records?on_conflict=owner_gid,entity,record_id",
    [{
      owner_gid: access.gid,
      entity: "isi_saldo_tes",
      record_id: topupId,
      unit_id: null,
      data: {
        id: topupId,
        tes: true,
        order_ref: topupId,
        item_ref: "topup-saldo",
        nominal: Math.round(args.nominalSaldo),
        nominalBayar: Math.round(args.nominalBayar),
        amount: Math.round(args.nominalBayar),
        amount_before_discount: Math.round(args.nominalSaldo),
        discount_amount: Math.max(0, Math.round(args.discountAmount)),
        discount_source: args.discountSource,
        referral_code: args.referralCode,
        promo_code: args.promoCode,
        attribution_code: args.attributionCode ?? null,
        attribution_expires_at: args.attributionExpiresAt ?? null,
        buktiTes: `TES — BUKTI PEMBAYARAN TES TANPA UANG ASLI · bayar ${Math.round(args.nominalBayar)} · saldo masuk ${Math.round(args.nominalSaldo)} · ${topupId}`,
        namaPembayar: args.namaPembayar,
        waPembayar: args.waPembayar,
        status: "menunggu_verifikasi_tes",
        dikirimPada,
      },
      deleted_at: null,
      updated_at: dikirimPada,
    }],
    "resolution=merge-duplicates,return=minimal",
  );
  const back = await kasolSaldoTes();
  if (!back.pengajuan.some((p) => p.topupId === topupId && p.status === "menunggu_verifikasi_tes")) {
    throw new KasolError("Pengajuan TES belum terbaca kembali dari server. Tekan Kirim pengajuan TES lagi.", "readback");
  }
  return { topupId, dikirimPada, gid: access.gid };
}

/**
 * Verifikasi admin jalur TES: pengajuan TES akun uji dinyatakan
 * terverifikasi dan saldo TES-nya diterbitkan (record yang sama berubah
 * status, dibaca balik sebagai bukti). Saldo asli (licenses) dan antrean
 * produksi tidak disentuh.
 */
export async function kasolVerifikasiTes(topupId: string): Promise<PengajuanTes> {
  const access = await kasolMyAccess().catch(() => null);
  if (!access?.gid) throw new KasolError("Masuk Akun Kasol dulu.", "not_signed_in");
  if (!akunUjiTes(access.nama)) {
    throw new KasolError("Verifikasi jalur TES hanya untuk akun uji bertanda jelas.", "bukan_akun_uji");
  }
  const sebelum = await kasolSaldoTes();
  const target = sebelum.pengajuan.find((p) => p.topupId === topupId);
  if (!target) throw new KasolError("Pengajuan TES tidak ditemukan di akun uji ini.", "tes_tidak_ada");
  if (target.status === "terverifikasi_tes") return target;
  const terverifikasiPada = new Date().toISOString();
  const rows = await kasolRest<TesRow[]>(
    "GET",
    `kamarkos_records?owner_gid=eq.${encodeURIComponent(access.gid)}&entity=eq.isi_saldo_tes&record_id=eq.${encodeURIComponent(topupId)}&select=record_id,data,deleted_at&limit=1`,
  );
  const dataLama = rows[0]?.data ?? {};
  await kasolRest(
    "POST",
    "kamarkos_records?on_conflict=owner_gid,entity,record_id",
    [{
      owner_gid: access.gid,
      entity: "isi_saldo_tes",
      record_id: topupId,
      unit_id: null,
      data: {
        ...dataLama,
        tes: true,
        status: "terverifikasi_tes",
        terverifikasiPada,
        diverifikasiOleh: "admin jalur TES",
      },
      deleted_at: null,
      updated_at: terverifikasiPada,
    }],
    "resolution=merge-duplicates,return=minimal",
  );
  const sesudah = await kasolSaldoTes();
  const hasil = sesudah.pengajuan.find((p) => p.topupId === topupId);
  if (!hasil || hasil.status !== "terverifikasi_tes") {
    throw new KasolError("Verifikasi TES belum terbaca kembali dari server. Coba lagi.", "readback");
  }
  return hasil;
}
