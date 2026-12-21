/**
 * Logic Masuk dengan Google — merangkai data akun-google ke form
 * Masuk/Daftar WA+PIN (AuthPanel). Google bukan akun terpisah:
 * belum tertaut = wajib bukti WA+PIN dulu, baru ditautkan.
 *
 * Alur:
 * 1. Tombol Google -> OAuth -> callback ditangkap di sini.
 * 2. Sudah tertaut -> dashboard.
 * 3. Belum tertaut -> sesi Google dikeluarkan lokal, form WA+PIN
 *    ditampilkan + penanda sessionStorage. Sesudah Masuk/Daftar
 *    WA berhasil, dashboard.ts memanggil lanjutTautSesudahWa():
 *    buat token taut (sesi WA) -> simpan sessionStorage -> OAuth
 *    Google lagi -> callback menebus token -> dashboard.
 * Token taut sekali pakai, kedaluwarsa 10 menit (server).
 */
import {
  masukGoogle, statusGoogle, buatTokenTautGoogle, tautGoogle,
  tangkapCallbackGoogle, sesiAdalahGoogle, segarkanSesi, keluarLokal, jwtSesiGoogle,
} from '../data/google-account';

const KUNCI_PERLU_TAUT = 'ksr_google_perlu_taut';
const KUNCI_TOKEN = 'ksr_google_token_taut';

export interface KonteksGoogle {
  setMsg: (id: string, pesan: string, ok?: boolean) => void;
  muatDashboard: () => Promise<void>;
  toast: (pesan: string) => void;
}

function simpan(kunci: string, nilai: string | null) {
  try {
    if (nilai === null) sessionStorage.removeItem(kunci);
    else sessionStorage.setItem(kunci, nilai);
  } catch { /* sessionStorage bisa diblokir; alur WA tetap jalan */ }
}
function ambil(kunci: string): string | null {
  try { return sessionStorage.getItem(kunci); } catch { return null; }
}

const PESAN_BELUM_TERTAUT =
  'Google-mu diterima. Tinggal lengkapi nomor WhatsApp + PIN 6 digit di form Daftar ini — akun Kasol langsung dibuat dan Google tertaut otomatis. Sudah punya akun? Pakai tab Masuk, tetap tertaut otomatis.';

/**
 * Dipanggil dashboard.ts saat halaman akun dimuat, SEBELUM cek sesi
 * biasa. Balik true bila keadaan sudah ditangani di sini (dashboard
 * dimuat / form WA ditampilkan dengan pesan), false bila bukan urusan
 * Google dan dashboard lanjut seperti biasa.
 */
export async function tanganiAwalGoogle(ctx: KonteksGoogle): Promise<boolean> {
  const callback = await tangkapCallbackGoogle();
  if (callback === 'error') {
    simpan(KUNCI_TOKEN, null);
    ctx.setMsg('authMsg', 'Masuk dengan Google gagal atau dibatalkan. Coba lagi, atau masuk dengan WhatsApp + PIN.');
    return true;
  }
  if (callback !== 'callback' && !(await sesiAdalahGoogle())) return false;

  // Ada sesi Google: cek tautan di server (bukan tebak dari email).
  const status = await statusGoogle();
  if (status.ok && status.linked) {
    simpan(KUNCI_PERLU_TAUT, null);
    simpan(KUNCI_TOKEN, null);
    await segarkanSesi();
    await ctx.muatDashboard();
    return true;
  }

  // Belum tertaut: tebus token bila ini callback sesudah login WA.
  const token = ambil(KUNCI_TOKEN);
  if (token) {
    simpan(KUNCI_TOKEN, null);
    const hasil = await tautGoogle(token);
    if (hasil.ok) {
      simpan(KUNCI_PERLU_TAUT, null);
      await segarkanSesi();
      ctx.toast('Akun Google tertaut. Sekarang bisa masuk dengan Google.');
      await ctx.muatDashboard();
      return true;
    }
    await keluarLokal();
    simpan(KUNCI_PERLU_TAUT, '1');
    ctx.setMsg('authMsg', hasil.code === 'already_linked_other'
      ? 'Akun Google ini sudah tertaut ke Akun Kasol lain. Masuk dengan WhatsApp + PIN akunmu, atau pakai akun Google lain.'
      : 'Penautan Google kedaluwarsa. Masuk dengan WhatsApp + PIN dulu, lalu kami tautkan lagi otomatis.');
    return true;
  }

  // Belum tertaut & belum ada bukti WA: jangan biarkan sesi Google
  // menggantung seolah sudah masuk — keluarkan lokal, arahkan WA+PIN.
  simpan(KUNCI_JWT_GOOGLE, await jwtSesiGoogle());
  await keluarLokal();
  simpan(KUNCI_PERLU_TAUT, '1');
  document.querySelector<HTMLButtonElement>('[data-auth-tab="daftar"]')?.click();
  ctx.setMsg('authMsg', PESAN_BELUM_TERTAUT, true);
  return true;
}

/**
 * Dipanggil dashboard.ts sesudah Masuk/Daftar WA+PIN berhasil.
 * Balik true bila browser sedang dialihkan ke Google untuk penautan
 * (dashboard tidak perlu dimuat), false bila tidak ada penautan
 * tertunda / gagal dan dashboard lanjut normal.
 */
export async function lanjutTautSesudahWa(ctx: KonteksGoogle): Promise<boolean> {
  if (!ambil(KUNCI_PERLU_TAUT)) return false;
  const hasil = await buatTokenTautGoogle();
  if (!hasil.ok || !hasil.token) {
    simpan(KUNCI_PERLU_TAUT, null);
    ctx.toast('Sudah masuk. Penautan Google belum bisa dibuat, coba tombol Google lagi nanti.');
    return false;
  }
  const jwtGoogle = ambil(KUNCI_JWT_GOOGLE);
  if (jwtGoogle) {
    const taut = await tautGoogle(hasil.token, jwtGoogle);
    simpan(KUNCI_JWT_GOOGLE, null);
    simpan(KUNCI_PERLU_TAUT, null);
    if (taut.ok) {
      ctx.toast('Akun Kasol jadi dan Google tertaut. Berikutnya bisa masuk pakai Google.');
      return false;
    }
  }
  simpan(KUNCI_TOKEN, hasil.token);
  ctx.toast('Sudah masuk. Mengalihkan ke Google untuk menautkan akun…');
  const mulai = await masukGoogle(location.origin + location.pathname);
  if (!mulai.ok) {
    simpan(KUNCI_TOKEN, null);
    simpan(KUNCI_PERLU_TAUT, null);
    ctx.toast(mulai.reason || 'Google menolak mulai masuk.');
    return false;
  }
  return true; // browser pindah ke Google
}

/** Pasang handler tombol "Masuk dengan Google" di AuthPanel. */
export function pasangTombolGoogle(ctx: KonteksGoogle) {
  const btn = document.getElementById('btnGoogle') as HTMLButtonElement | null;
  if (!btn) return;
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    ctx.setMsg('authMsg', '');
    const mulai = await masukGoogle(location.origin + location.pathname);
    if (!mulai.ok) {
      btn.disabled = false;
      ctx.setMsg('authMsg', mulai.reason || 'Google menolak mulai masuk. Coba lagi sebentar.');
    }
    // Sukses = browser pindah ke Google; tombol tetap nonaktif.
  });
}
