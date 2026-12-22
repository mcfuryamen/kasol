// Hubungkan Google — cara masuk TAMBAHAN ke Akun Kasol yang sama.
// Kontrak: kasol/docs/GOOGLE-AKUN-KASOL.md. WA+PIN 6 digit tetap
// utama; email Google tidak pernah auto-cocok. Penautan wajib bukti
// dua sisi: sesi WA+PIN membuat token taut 10 menit sekali pakai,
// sesi Google menebusnya lewat Edge Function account-google.
// Semua panggilan lewat proxy server (kasolProxy): anon key publik
// server-side, tidak ada service-role/token pribadi di klien.
// Scope hanya openid/email/profile (dikunci server proxy juga).
import { diRuang } from "./api";
import {
  KasolError, kasolAccessToken, kasolFetch, kasolLogout,
  kasolMyAccess, kasolSegarkanSesiPaksa, kasolSesiAdalahGoogle,
  kasolSimpanSesiDariToken, type KasolAccess,
} from "./akunKasol";

const KUNCI_VERIFIER = "kamarkos-google-verifier";
const KUNCI_MAKSUD = "kamarkos-google-maksud";
const KUNCI_PERLU_TAUT = "kamarkos-google-perlu-taut";
const KUNCI_TOKEN_TAUT = "kamarkos-google-token-taut";
const KUNCI_TERTAUT = "kamarkos-google-tertaut";

export const PESAN_GOOGLE_BELUM_TERTAUT =
  "Akun Google ini belum tertaut ke Akun Kasol. Masuk dengan nomor WhatsApp + PIN dulu — atau Daftar bila belum punya akun — sesudah itu Google ditautkan otomatis.";
export const PESAN_GOOGLE_DI_RUANG =
  "Masuk dengan Google belum bisa dari Ruang ini karena Google tidak bisa kembali ke halaman Ruang. Buka KamarKos di browser untuk menghubungkan Google, atau masuk dengan WhatsApp + PIN di sini.";
export const PERINGATAN_GOOGLE_BERSAMA =
  "Hati-hati: siapa pun yang bisa memakai akun Google ini bisa masuk penuh ke Akun Kasol kamu. Jangan tautkan akun Google bersama/keluarga.";

type Maksud = "masuk" | "taut" | "putus";

function simpanSesi(kunci: string, nilai: string | null) {
  try {
    if (nilai === null) sessionStorage.removeItem(kunci);
    else sessionStorage.setItem(kunci, nilai);
  } catch { /* sessionStorage bisa diblokir; alur WA tetap jalan */ }
}
function ambilSesi(kunci: string): string | null {
  try { return sessionStorage.getItem(kunci); } catch { return null; }
}

export function googlePerluTaut(): boolean {
  return ambilSesi(KUNCI_PERLU_TAUT) === "1";
}

/** Catatan lokal tautan terbaca di perangkat ini (bukan bukti server). */
export interface CatatanTertaut { email: string; gid: string }
export function catatanGoogleTertaut(gid: string | null | undefined): CatatanTertaut | null {
  if (!gid) return null;
  try {
    const raw = localStorage.getItem(KUNCI_TERTAUT);
    if (!raw) return null;
    const c = JSON.parse(raw) as CatatanTertaut;
    return c.gid === gid && c.email ? c : null;
  } catch { return null; }
}
function simpanCatatanTertaut(email: string | null, gid: string | null) {
  try {
    if (email && gid) localStorage.setItem(KUNCI_TERTAUT, JSON.stringify({ email, gid }));
    else localStorage.removeItem(KUNCI_TERTAUT);
  } catch { /* abaikan */ }
}

export function emailTersamar(email: string): string {
  const [nama, domain] = email.split("@");
  if (!domain) return email;
  const awal = nama.slice(0, 1);
  return `${awal}•••@${domain}`;
}

/** Pesan manusia per kode server; tanpa jargon endpoint di wajah pengguna. */
export function pesanGoogle(code: string | undefined, status?: number): string {
  if (status === 404) return "Layanan Hubungkan Google belum aktif. Masuk dengan WhatsApp + PIN dulu.";
  switch (code) {
    case "already_linked_other":
      return "Akun Google ini sudah tertaut ke Akun Kasol lain. Pakai akun Google lain, atau masuk dengan WhatsApp + PIN akunmu.";
    case "token_invalid":
    case "token_kosong":
      return "Penautan Google sudah kedaluwarsa atau sudah terpakai. Masuk dengan WhatsApp + PIN dulu, lalu hubungkan lagi dari Pengaturan.";
    case "perlu_login_wa":
      return "Masuk dengan WhatsApp + PIN dulu, baru Google bisa ditautkan.";
    case "bukan_sesi_google":
      return "Sesi ini bukan sesi Google. Ketuk Hubungkan Google dan pilih akun Google kamu.";
    case "no_session":
    case "session_invalid":
      return "Sesi masuk sudah berakhir. Masuk lagi dengan WhatsApp + PIN atau Google.";
    case "redirect_not_allowed":
      return "Alamat balik Google untuk halaman ini belum diizinkan server. Masuk dengan WhatsApp + PIN dulu.";
    case "provider_disabled":
    case "oauth_provider_not_supported":
      return "Masuk dengan Google belum diaktifkan di server Kasol. Masuk dengan WhatsApp + PIN dulu.";
    default:
      return "Hubungkan Google belum berhasil. Coba lagi sebentar, atau masuk dengan WhatsApp + PIN.";
  }
}

interface HasilFunction {
  ok: boolean; code?: string; linked?: boolean;
  gid?: string | null; email?: string | null; token?: string;
}

async function panggilFunction(
  action: "status" | "buat-token" | "taut" | "putus",
  tokenTaut?: string,
): Promise<HasilFunction> {
  const jwt = await kasolAccessToken();
  if (!jwt) return { ok: false, code: "no_session" };
  const res = await kasolFetch("POST", "/functions/v1/account-google", {
    body: tokenTaut ? { action, token: tokenTaut } : { action },
    accessToken: jwt,
  });
  const data = (res.data ?? {}) as HasilFunction;
  if (res.status === 404) return { ok: false, code: "function_belum_live" };
  if (typeof data.ok !== "boolean") return { ok: false, code: "server_error" };
  return data;
}

function base64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Mulai OAuth Google (PKCE): buat code_verifier, minta URL authorize
 * ke proxy server (scope + tujuan balik divalidasi server), lalu
 * navigasi browser ke Google. Balik ke origin aplikasi
 * `/?google=callback` — satu-satunya path callback SPA ini, jalan di
 * host lokal, preview, dan calon domain produksi.
 * Melempar KasolError berpesan manusia bila tidak bisa mulai.
 */
export async function mulaiGoogle(maksud: Maksud = "masuk"): Promise<void> {
  if (diRuang()) throw new KasolError(PESAN_GOOGLE_DI_RUANG, "di_ruang");
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = base64Url(new Uint8Array(digest));
  const redirectTo = `${location.origin}/?google=callback`;
  const path = "/auth/v1/authorize?provider=google" +
    `&redirect_to=${encodeURIComponent(redirectTo)}` +
    `&code_challenge=${challenge}&code_challenge_method=s256`;
  const res = await kasolFetch("GET", path);
  const data = (res.data ?? {}) as { url?: string; code?: string };
  if (res.status !== 200 || !data.url) {
    throw new KasolError(pesanGoogle(data.code, res.status), data.code ?? "authorize", res.status);
  }
  simpanSesi(KUNCI_VERIFIER, verifier);
  simpanSesi(KUNCI_MAKSUD, maksud);
  location.assign(data.url);
}

/**
 * Sesudah Masuk/Daftar WA+PIN berhasil: bila ada Google menunggu
 * ditautkan, buat token taut dari sesi WA lalu OAuth Google lagi
 * untuk menebusnya. True = browser sedang pindah ke Google.
 */
export async function lanjutTautSesudahWa(): Promise<{ redirect: boolean; pesan?: string }> {
  if (!googlePerluTaut()) return { redirect: false };
  try {
    const hasil = await panggilFunction("buat-token");
    if (!hasil.ok || !hasil.token) {
      simpanSesi(KUNCI_PERLU_TAUT, null);
      return { redirect: false, pesan: `Sudah masuk. ${pesanGoogle(hasil.code)}` };
    }
    simpanSesi(KUNCI_TOKEN_TAUT, JSON.stringify({
      token: hasil.token, kedaluwarsa: Date.now() + 10 * 60 * 1000,
    }));
    await mulaiGoogle("taut");
    return { redirect: true };
  } catch (err) {
    simpanSesi(KUNCI_TOKEN_TAUT, null);
    simpanSesi(KUNCI_PERLU_TAUT, null);
    // Hanya pesan KasolError (bahasa manusia) yang tampil; detail
    // mentah ke console saja (QA-31).
    if (!(err instanceof KasolError)) {
      console.error("[KamarKos] penautan Google gagal dimulai", { pesan: err instanceof Error ? err.message : String(err) });
    }
    return {
      redirect: false,
      pesan: `Sudah masuk. Penautan Google belum bisa dimulai: ${err instanceof KasolError ? err.message : "coba lagi dari Pengaturan."}`,
    };
  }
}

/** Hubungkan Google dari Pengaturan (sesi WA+PIN sedang aktif). */
export async function hubungkanGoogle(): Promise<void> {
  if (diRuang()) throw new KasolError(PESAN_GOOGLE_DI_RUANG, "di_ruang");
  if (kasolSesiAdalahGoogle()) {
    // Sudah sesi Google: cukup periksa status, tidak perlu OAuth lagi.
    const status = await panggilFunction("status");
    if (status.ok && status.linked) {
      simpanCatatanTertaut(status.email ?? null, status.gid ?? null);
      return;
    }
    throw new KasolError(PESAN_GOOGLE_BELUM_TERTAUT, "belum_tertaut");
  }
  const hasil = await panggilFunction("buat-token");
  if (!hasil.ok || !hasil.token) {
    throw new KasolError(pesanGoogle(hasil.code), hasil.code ?? "buat_token");
  }
  simpanSesi(KUNCI_TOKEN_TAUT, JSON.stringify({
    token: hasil.token, kedaluwarsa: Date.now() + 10 * 60 * 1000,
  }));
  simpanSesi(KUNCI_PERLU_TAUT, "1");
  await mulaiGoogle("taut");
}

/**
 * Putus tautan. Sesi Google: langsung ke server. Sesi WA: server
 * hanya menerima putus dari sesi Google, jadi OAuth Google dulu
 * (maksud "putus"), callback yang mengeksekusi sesudah konfirmasi UI.
 */
export async function putusGoogle(): Promise<"selesai" | "redirect"> {
  if (diRuang()) throw new KasolError(PESAN_GOOGLE_DI_RUANG, "di_ruang");
  if (!kasolSesiAdalahGoogle()) {
    await mulaiGoogle("putus");
    return "redirect";
  }
  const hasil = await panggilFunction("putus");
  if (!hasil.ok) throw new KasolError(pesanGoogle(hasil.code), hasil.code ?? "putus");
  simpanCatatanTertaut(null, null);
  await kasolLogout().catch(() => undefined);
  return "selesai";
}

export type HasilCallbackGoogle =
  | { jenis: "bukan-callback" }
  | { jenis: "masuk"; access: KasolAccess; pesan: string }
  | { jenis: "gerbang"; pesan: string };

function ambilTokenTaut(): string | null {
  const raw = ambilSesi(KUNCI_TOKEN_TAUT);
  simpanSesi(KUNCI_TOKEN_TAUT, null); // sekali pakai: hapus apa pun hasilnya
  if (!raw) return null;
  try {
    const t = JSON.parse(raw) as { token: string; kedaluwarsa: number };
    return t.token && t.kedaluwarsa > Date.now() ? t.token : null;
  } catch { return null; }
}

/**
 * Tangani balik OAuth di `/?google=callback&code=...`: tukar kode
 * PKCE lewat proxy, periksa status tautan di server, lalu:
 * tertaut -> masuk Akun Kasol sama; ada token taut -> tebus;
 * maksud putus -> putuskan; belum tertaut -> keluar lokal + arahkan
 * WA+PIN/daftar (Google baru lengkapi WA+PIN dulu sebelum aktivasi).
 */
export async function tanganiCallbackGoogle(): Promise<HasilCallbackGoogle> {
  const q = new URLSearchParams(location.search);
  const code = q.get("code");
  const oauthError = q.get("error_description") || q.get("error");
  if (q.get("google") !== "callback" && !code && !oauthError) {
    return { jenis: "bukan-callback" };
  }
  const maksud = (ambilSesi(KUNCI_MAKSUD) as Maksud | null) ?? "masuk";
  const verifier = ambilSesi(KUNCI_VERIFIER);
  simpanSesi(KUNCI_VERIFIER, null);
  simpanSesi(KUNCI_MAKSUD, null);
  // Kode/error tidak boleh menggantung di address bar.
  for (const k of ["google", "code", "error", "error_description", "error_code"]) q.delete(k);
  history.replaceState(null, "", location.pathname + (q.toString() ? `?${q}` : ""));

  if (oauthError) {
    simpanSesi(KUNCI_TOKEN_TAUT, null);
    const sebab = /redirect/i.test(oauthError)
      ? pesanGoogle("redirect_not_allowed")
      : /provider|disabled|not enabled/i.test(oauthError)
        ? pesanGoogle("provider_disabled")
        : "Masuk dengan Google gagal atau dibatalkan. Coba lagi, atau masuk dengan WhatsApp + PIN.";
    return { jenis: "gerbang", pesan: sebab };
  }
  if (!code || !verifier) {
    simpanSesi(KUNCI_TOKEN_TAUT, null);
    return { jenis: "gerbang", pesan: "Masuk dengan Google tidak lengkap. Coba lagi, atau masuk dengan WhatsApp + PIN." };
  }

  let tokenData: { access_token: string; refresh_token: string; expires_in?: number; expires_at?: number; user?: { id: string } };
  try {
    const res = await kasolFetch("POST", "/auth/v1/token?grant_type=pkce", {
      body: { auth_code: code, code_verifier: verifier },
    });
    const data = (res.data ?? {}) as typeof tokenData & { code?: string; msg?: string; error_description?: string };
    if (res.status < 200 || res.status >= 300 || !data.access_token) {
      simpanSesi(KUNCI_TOKEN_TAUT, null);
      const sebab = `${data.code ?? ""} ${data.msg ?? ""} ${data.error_description ?? ""}`;
      return {
        jenis: "gerbang",
        pesan: /provider|disabled/i.test(sebab)
          ? pesanGoogle("provider_disabled")
          : "Masuk dengan Google gagal ditukar jadi sesi. Coba lagi, atau masuk dengan WhatsApp + PIN.",
      };
    }
    tokenData = data;
  } catch (err) {
    simpanSesi(KUNCI_TOKEN_TAUT, null);
    if (!(err instanceof KasolError)) {
      console.error("[KamarKos] tukar kode Google gagal", { pesan: err instanceof Error ? err.message : String(err) });
    }
    return { jenis: "gerbang", pesan: err instanceof KasolError ? err.message : pesanGoogle(undefined) };
  }

  await kasolSimpanSesiDariToken(tokenData);
  const status = await panggilFunction("status").catch(() => ({ ok: false, code: "network" } as HasilFunction));
  if (!status.ok) {
    await kasolLogout().catch(() => undefined);
    simpanSesi(KUNCI_TOKEN_TAUT, null);
    return {
      jenis: "gerbang",
      pesan: status.code === "function_belum_live"
        ? "Layanan Hubungkan Google belum aktif. Masuk dengan WhatsApp + PIN dulu."
        : pesanGoogle(status.code),
    };
  }

  if (maksud === "putus") {
    simpanSesi(KUNCI_TOKEN_TAUT, null);
    if (!status.linked) {
      simpanCatatanTertaut(null, null);
      await kasolLogout().catch(() => undefined);
      return { jenis: "gerbang", pesan: "Akun Google ini memang belum tertaut ke Akun Kasol. Masuk dengan WhatsApp + PIN." };
    }
    const hasil = await panggilFunction("putus");
    simpanCatatanTertaut(null, null);
    await kasolLogout().catch(() => undefined);
    return {
      jenis: "gerbang",
      pesan: hasil.ok
        ? "Tautan Google sudah diputus. Masuk lagi dengan WhatsApp + PIN — akun dan datamu tetap sama."
        : pesanGoogle(hasil.code),
    };
  }

  if (status.linked) {
    simpanSesi(KUNCI_TOKEN_TAUT, null);
    simpanSesi(KUNCI_PERLU_TAUT, null);
    simpanCatatanTertaut(status.email ?? null, status.gid ?? null);
    await kasolSegarkanSesiPaksa().catch(() => undefined);
    const access = await kasolMyAccess().catch(() => null);
    if (!access) {
      await kasolLogout().catch(() => undefined);
      return { jenis: "gerbang", pesan: "Google tertaut, tapi peran Akun Kasol gagal dimuat. Masuk dengan WhatsApp + PIN dulu." };
    }
    return { jenis: "masuk", access, pesan: "Kamu masuk dengan Google ke Akun Kasol yang sama." };
  }

  // Belum tertaut: tebus token taut bila ini callback sesudah WA+PIN.
  const tokenTaut = ambilTokenTaut();
  if (tokenTaut) {
    const hasil = await panggilFunction("taut", tokenTaut);
    if (hasil.ok) {
      simpanSesi(KUNCI_PERLU_TAUT, null);
      simpanCatatanTertaut(status.email ?? null, hasil.gid ?? null);
      await kasolSegarkanSesiPaksa().catch(() => undefined);
      const access = await kasolMyAccess().catch(() => null);
      if (!access) {
        await kasolLogout().catch(() => undefined);
        return { jenis: "gerbang", pesan: "Google sudah tertaut. Masuk dengan WhatsApp + PIN atau Google untuk melanjutkan." };
      }
      return { jenis: "masuk", access, pesan: "Akun Google tertaut. Sekarang bisa masuk dengan Google atau WhatsApp + PIN." };
    }
    await kasolLogout().catch(() => undefined);
    simpanSesi(KUNCI_PERLU_TAUT, "1");
    return { jenis: "gerbang", pesan: pesanGoogle(hasil.code) };
  }
  if (ambilSesi(KUNCI_TOKEN_TAUT) === null && maksud === "taut") {
    // Token taut kedaluwarsa sebelum callback kembali.
    await kasolLogout().catch(() => undefined);
    simpanSesi(KUNCI_PERLU_TAUT, "1");
    return { jenis: "gerbang", pesan: pesanGoogle("token_invalid") };
  }

  // Google baru/belum tertaut tanpa bukti WA: jangan biarkan sesi
  // Google menggantung seolah masuk. Keluar lokal, lengkapi WA+PIN.
  await kasolLogout().catch(() => undefined);
  simpanSesi(KUNCI_PERLU_TAUT, "1");
  return { jenis: "gerbang", pesan: PESAN_GOOGLE_BELUM_TERTAUT };
}

