/* Masuk dengan Google untuk Akun Kasol (kontrak
   docs/GOOGLE-AKUN-KASOL.md, pola Mitra): Google adalah kunci
   akun juga — pengguna Google yang belum tertaut langsung
   dibuatkan Akun Kasol oleh server (aksi buat-akun) dan masuk
   ke tujuan asal (checkout bila dari gerbang checkout, selain
   itu dashboard); nomor WhatsApp dilengkapi belakangan. Akun WA lama
   tetap bisa menautkan Google lewat token taut dari sesi WA+PIN.
   Email Google tidak pernah mencocokkan akun WA otomatis.
   Keputusan alurnya di google-flow.ts (murni, teruji fixture);
   file ini hanya wiring Supabase/sessionStorage/fetch. */
import { supabase, supabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase";
import {
  jalankanCallbackGoogle,
  jalankanLanjutTaut,
  validasiTujuanSesudahMasuk,
  type HasilCallbackGoogle,
  type HasilLanjutTaut,
  type HasilPanggilGoogle,
} from "./google-flow";

export type { HasilCallbackGoogle, HasilLanjutTaut };
export { TUJUAN_SESUDAH_MASUK_DEFAULT, validasiTujuanSesudahMasuk } from "./google-flow";

const PENDING_KEY = "idebisnis-google-taut-pending";
const TOKEN_KEY = "idebisnis-google-taut-token";
const JWT_KEY = "idebisnis-google-jwt";
const PERLU_WA_KEY = "idebisnis-google-perlu-wa";
const TUJUAN_KEY = "idebisnis-google-tujuan-sesudah-masuk";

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

/** Akun Google baru yang WA-nya belum dilengkapi: penanda untuk
    catatan "lengkapi WhatsApp belakangan" di dashboard. */
export const googlePerluLengkapiWa = () => ambil(PERLU_WA_KEY) === "1";
export const tandaiGooglePerluLengkapiWa = (perlu: boolean) =>
  simpan(PERLU_WA_KEY, perlu ? "1" : "");

/** Mulai OAuth Google, balik ke /masuk/ untuk diproses island auth.
    Tujuan asal (mis. checkout slug+paket dari gerbang checkout)
    disimpan tervalidasi sebelum OAuth dan dipulihkan sesudah
    callback sukses / jalur pending yang selesai lewat WA+PIN.
    Tanpa tujuan eksplisit: tujuan tersimpan dipertahankan (jalur
    lanjut-taut dari /masuk/ tidak menimpanya), selain itu halaman
    asal saat ini. */
export async function masukGoogle(
  tujuanAsal?: string,
): Promise<{ ok: boolean; reason?: string }> {
  if (!supabaseConfigured) return { ok: false, reason: "Layanan akun belum tersambung di alamat ini." };
  const tujuan = validasiTujuanSesudahMasuk(
    tujuanAsal ?? (ambil(TUJUAN_KEY) || `${location.pathname}${location.search}`),
  );
  simpan(TUJUAN_KEY, tujuan);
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
  jwtOverride?: string,
): Promise<HasilPanggilGoogle> {
  let jwt = jwtOverride;
  if (!jwt) {
    const { data } = await supabase.auth.getSession();
    jwt = data.session?.access_token;
  }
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
      baru: isi.baru === true,
      perlu_wa: isi.perlu_wa === true,
    };
  } catch {
    return { ok: false, code: "network" };
  }
}

/** Proses balik OAuth (?code=): tukar sesi, lalu keputusan alur
    (sudah tertaut / tebus token akun lama / buat-akun langsung). */
export async function prosesCallbackGoogle(): Promise<HasilCallbackGoogle> {
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  const oauthError = params.get("error_description") || params.get("error");
  if (oauthError) return { status: "gagal", reason: `Masuk Google dibatalkan/ditolak: ${oauthError}` };
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return { status: "gagal", reason: `Sesi Google gagal ditukar: ${error.message}` };
  }
  const hasil = await jalankanCallbackGoogle({
    status: () => panggilGoogle("status"),
    taut: (token) => panggilGoogle("taut", token),
    buatAkun: () => panggilGoogle("buat-akun"),
    segarkanSesi: async () => {
      try {
        const { error } = await supabase.auth.refreshSession();
        return error
          ? { ok: false, code: error.code ?? "refresh_session_failed" }
          : { ok: true };
      } catch {
        return { ok: false, code: "refresh_session_failed" };
      }
    },
    keluarLokal: async () => {
      await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    },
    simpanJwtGoogle: async () => {
      const { data } = await supabase.auth.getSession();
      simpan(JWT_KEY, data.session?.access_token ?? "");
    },
    ambilToken: () => ambil(TOKEN_KEY),
    hapusToken: () => simpan(TOKEN_KEY, ""),
    tandaiPending: (pending) => simpan(PENDING_KEY, pending ? "1" : ""),
    ambilTujuan: () => ambil(TUJUAN_KEY),
    hapusTujuan: () => simpan(TUJUAN_KEY, ""),
  });
  if (hasil.status === "masuk") {
    simpan(JWT_KEY, "");
    tandaiGooglePerluLengkapiWa(hasil.perluWa === true);
  }
  return hasil;
}

/** Sesudah login/daftar WA+PIN sukses: bila ada penautan Google
    tertunda (buat-akun gagal / akun lama), selesaikan sekarang. */
export async function lanjutTautGoogleSesudahWa(): Promise<HasilLanjutTaut> {
  return jalankanLanjutTaut({
    pending: googleTautPending,
    buatToken: () => panggilGoogle("buat-token"),
    tautDenganJwt: (token, jwt) => panggilGoogle("taut", token, jwt),
    ambilJwtGoogle: () => ambil(JWT_KEY),
    hapusJwtGoogle: () => simpan(JWT_KEY, ""),
    simpanToken: (token) => simpan(TOKEN_KEY, token),
    hapusToken: () => simpan(TOKEN_KEY, ""),
    tandaiPending: (pending) => simpan(PENDING_KEY, pending ? "1" : ""),
    /* Tanpa argumen: tujuan checkout tersimpan dipertahankan. */
    mulaiOAuth: () => masukGoogle(),
    ambilTujuan: () => ambil(TUJUAN_KEY),
    hapusTujuan: () => simpan(TUJUAN_KEY, ""),
  });
}
