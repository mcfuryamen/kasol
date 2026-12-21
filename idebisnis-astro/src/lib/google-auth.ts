/* Masuk dengan Google untuk Akun Kasol (perintah Amin 2026-12-21,
   kontrak docs/GOOGLE-AKUN-KASOL.md): Google hanya cara masuk
   tambahan, akun tetap global_identities (WA+PIN 6 digit).
   Sesi Google yang sudah tertaut dikenali RPC existing lewat
   account_auth_links/app_metadata.gid. Belum tertaut: pengguna
   masuk/daftar WA+PIN dulu, token taut dibuat dari sesi WA,
   lalu OAuth Google sekali lagi menebusnya — email Google tidak
   pernah mencocokkan akun WA otomatis. */
import { supabase, supabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase";

const PENDING_KEY = "idebisnis-google-taut-pending";
const TOKEN_KEY = "idebisnis-google-taut-token";

const simpan = (k: string, v: string) => {
  try {
    if (v) sessionStorage.setItem(k, v);
    else sessionStorage.removeItem(k);
  } catch {
    /* storage tak tersedia: alur taut tidak lanjut, login WA tetap jalan */
  }
};
const ambil = (k: string) => {
  try {
    return sessionStorage.getItem(k) ?? "";
  } catch {
    return "";
  }
};

export const googleTautPending = () => ambil(PENDING_KEY) === "1";

/** Mulai OAuth Google, balik ke /masuk/ untuk diproses island auth. */
export async function masukGoogle(): Promise<{ ok: boolean; reason?: string }> {
  if (!supabaseConfigured) return { ok: false, reason: "Layanan akun belum tersambung di alamat ini." };
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${location.origin}/masuk/?google=callback`,
      scopes: "openid email profile",
      queryParams: { prompt: "select_account" },
    },
  });
  return error ? { ok: false, reason: `Google belum bisa dibuka: ${error.message}` } : { ok: true };
}

async function panggilGoogle(
  action: string,
  token?: string,
): Promise<{ ok: boolean; linked?: boolean; token?: string; code?: string }> {
  const { data } = await supabase.auth.getSession();
  const jwt = data.session?.access_token;
  if (!jwt) return { ok: false, code: "no_session" };
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/account-google`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(token ? { action, token } : { action }),
      credentials: "omit",
      cache: "no-store",
    });
    const isi = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return {
      ok: res.ok && isi.ok === true,
      linked: isi.linked === true,
      token: typeof isi.token === "string" ? isi.token : undefined,
      code: typeof isi.code === "string" ? isi.code : undefined,
    };
  } catch {
    return { ok: false, code: "network" };
  }
}

export type HasilCallbackGoogle =
  | { status: "masuk" }
  | { status: "perlu-wa" }
  | { status: "gagal"; reason: string };

/** Proses balik OAuth (?code=): tukar sesi, cek/tautkan, putuskan. */
export async function prosesCallbackGoogle(): Promise<HasilCallbackGoogle> {
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  const oauthError = params.get("error_description") || params.get("error");
  if (oauthError) return { status: "gagal", reason: `Masuk Google dibatalkan/ditolak: ${oauthError}` };
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return { status: "gagal", reason: `Sesi Google gagal ditukar: ${error.message}` };
  }
  const token = ambil(TOKEN_KEY);
  if (token) {
    simpan(TOKEN_KEY, "");
    simpan(PENDING_KEY, "");
    const taut = await panggilGoogle("taut", token);
    if (taut.ok) {
      /* app_metadata.gid baru masuk JWT sesudah refresh sesi. */
      await supabase.auth.refreshSession().catch(() => null);
      return { status: "masuk" };
    }
    return {
      status: "gagal",
      reason:
        taut.code === "already_linked_other"
          ? "Akun Google ini sudah tertaut ke Akun Kasol lain."
          : "Penautan Google gagal (token kedaluwarsa?). Masuk WA+PIN lalu coba lagi ya.",
    };
  }
  const status = await panggilGoogle("status");
  if (status.ok && status.linked) return { status: "masuk" };
  if (status.ok) {
    /* Belum tertaut: sesi Google ditutup supaya form WA+PIN bersih,
       penanda pending membuat tautan otomatis sesudah login WA. */
    simpan(PENDING_KEY, "1");
    await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    return { status: "perlu-wa" };
  }
  return { status: "gagal", reason: "Status tautan Google belum terbaca dari server. Coba lagi sebentar ya." };
}

/** Sesudah login/daftar WA+PIN sukses: bila ada Google pending,
    buat token taut lalu OAuth Google untuk menebusnya. */
export async function lanjutTautGoogleSesudahWa(): Promise<boolean> {
  if (!googleTautPending()) return false;
  const buat = await panggilGoogle("buat-token");
  if (!buat.ok || !buat.token) {
    simpan(PENDING_KEY, "");
    return false;
  }
  simpan(TOKEN_KEY, buat.token);
  const mulai = await masukGoogle();
  if (!mulai.ok) {
    simpan(TOKEN_KEY, "");
    simpan(PENDING_KEY, "");
    return false;
  }
  return true;
}
