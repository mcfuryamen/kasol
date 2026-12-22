// Atribusi referral otomatis KamarKos (keputusan pemilik 2026-12-14).
//
// Link berkode ?ref=KODE ditangkap saat aplikasi dibuka, disimpan 30
// hari, klik terakhir menang (link baru menimpa atribusi lama dan masa
// berlakunya dihitung ulang), kedaluwarsa sesudah 30 hari hilang
// otomatis. Sumber kebenaran simpanan adalah database ruang ini lewat
// action server (localStorage iframe ruang tidak awet antar pembukaan,
// sama seperti sesi Akun Kasol) supaya atribusi nempel melewati
// login/daftar dan pembukaan ulang; localStorage hanya cermin cepat
// bila server sesaat tidak terjangkau. Chip atribusi di gerbang dan
// modal isi saldo menampilkan kode pengundang ini dan
// bisa diganti manual / dihapus; ganti manual juga memulai masa 30
// hari baru. Form kode universal modal isi saldo terisi otomatis dari
// atribusi ini dan divalidasi otomatis ke validator Control.
import { adaTokenSesiLokal, api, diRuang, modeContohAktif } from "./api";

export interface AtribusiReferral {
  /** Kode pengundang (huruf besar). */
  code: string;
  /** Dari link ?ref= atau diganti manual lewat chip. */
  source: "link" | "manual";
  /** Waktu tertangkap (ISO). */
  capturedAt: string;
  /** Kedaluwarsa 30 hari sesudah tertangkap (ISO). */
  expiresAt: string;
}

const MIRROR_KEY = "kamarkos-atribusi-referral";
export const POLA_KODE_PENGUNDANG = /^[A-Z0-9][A-Z0-9_-]{1,63}$/;

export function normalisasiKodePengundang(raw: string | null | undefined): string | null {
  const code = (raw ?? "").trim().toUpperCase();
  return POLA_KODE_PENGUNDANG.test(code) ? code : null;
}

export function atribusiKedaluwarsa(a: AtribusiReferral | null, nowMs = Date.now()): boolean {
  if (!a) return true;
  const expiresMs = Date.parse(a.expiresAt);
  return !Number.isFinite(expiresMs) || nowMs >= expiresMs;
}

/**
 * Sisa hari masa atribusi untuk label chip: dibulatkan terdekat dan
 * dijepit maks 30 supaya selisih jam perangkat/server tidak pernah
 * menampilkan 31 hari. 0 = hari terakhir sebelum kedaluwarsa.
 */
export function sisaHariAtribusi(a: AtribusiReferral, nowMs = Date.now()): number {
  const sisaMs = Date.parse(a.expiresAt) - nowMs;
  return sisaMs <= 0 ? 0 : Math.min(30, Math.round(sisaMs / (24 * 60 * 60 * 1000)));
}

function simpanCermin(a: AtribusiReferral | null) {
  try {
    if (a) localStorage.setItem(MIRROR_KEY, JSON.stringify(a));
    else localStorage.removeItem(MIRROR_KEY);
  } catch { /* cermin perangkat opsional, server tetap sumbernya */ }
}

function bacaCermin(): AtribusiReferral | null {
  try {
    const raw = localStorage.getItem(MIRROR_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<AtribusiReferral>;
    const code = normalisasiKodePengundang(v.code);
    if (!code || typeof v.capturedAt !== "string" || typeof v.expiresAt !== "string") return null;
    const a: AtribusiReferral = {
      code,
      source: v.source === "link" ? "link" : "manual",
      capturedAt: v.capturedAt,
      expiresAt: v.expiresAt,
    };
    return atribusiKedaluwarsa(a) ? null : a;
  } catch {
    return null;
  }
}

/**
 * Kode pengundang dari URL saat aplikasi dibuka (?ref=KODE). Hanya
 * parameter ref yang dibaca; alamat halaman tidak dipakai untuk hal
 * lain. Kode tidak terbaca = null dan atribusi lama tidak ditimpa.
 */
export function kodeRefDariUrl(): string | null {
  try {
    return normalisasiKodePengundang(new URLSearchParams(window.location.search).get("ref"));
  } catch {
    return null;
  }
}

/**
 * Sesudah ?ref= tertangkap, parameternya dibersihkan dari alamat
 * supaya muat ulang halaman tidak menangkap ulang klik yang sama dan
 * memperpanjang masa 30 harinya. Parameter lain tidak disentuh.
 */
export function bersihkanRefDariUrl() {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("ref")) return;
    url.searchParams.delete("ref");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  } catch { /* alamat iframe tidak bisa diubah: atribusi tetap tersimpan */ }
}

/**
 * Boleh memanggil server untuk atribusi? Di Ruang, database ruang
 * adalah simpanan per pengguna dan bekerja sebelum login Akun Kasol
 * (itulah gunanya atribusi nempel melewati gerbang). Di host biasa,
 * server menolak panggilan tanpa sesi (401 berisik di console
 * gerbang, QA-35) dan mode contoh tidak boleh menyentuh server akun
 * asli — di dua keadaan itu cermin lokal yang dipakai, dan atribusi
 * diikat ke akun sesudah login. Sesudah login (ada token) server
 * dipakai lagi seperti biasa.
 */
function bolehKeServer(): boolean {
  if (modeContohAktif()) return false;
  return diRuang() || adaTokenSesiLokal();
}

/**
 * Muat atribusi tersimpan dari server (kedaluwarsa dibersihkan di
 * server). Server menjawab kosong = memang tidak ada atribusi, cermin
 * lokal ikut dibersihkan supaya tidak hidup lagi. Server tidak
 * terjangkau = cermin lokal yang masih berlaku dipakai sementara.
 */
export async function muatAtribusi(): Promise<AtribusiReferral | null> {
  if (!bolehKeServer()) return bacaCermin();
  try {
    const res = await api.getReferralAttribution({});
    const code = normalisasiKodePengundang(res.code);
    if (!code || !res.capturedAt || !res.expiresAt) {
      simpanCermin(null);
      return null;
    }
    const a: AtribusiReferral = {
      code,
      source: res.source === "link" ? "link" : "manual",
      capturedAt: res.capturedAt,
      expiresAt: res.expiresAt,
    };
    if (atribusiKedaluwarsa(a)) {
      simpanCermin(null);
      return null;
    }
    simpanCermin(a);
    return a;
  } catch {
    return bacaCermin();
  }
}

/** Simpan atribusi baru menimpa yang lama (klik terakhir menang). */
export async function simpanAtribusi(
  code: string,
  source: "link" | "manual",
  capturedAtMs?: number,
): Promise<AtribusiReferral> {
  if (!bolehKeServer()) {
    // Belum login/contoh di host: tangkap ke cermin lokal saja (masa
    // 30 hari dari klik aslinya), tanpa panggilan server yang pasti
    // ditolak 401. Pengikatan ke akun menyusul sesudah login.
    const captured = capturedAtMs ?? Date.now();
    const a: AtribusiReferral = {
      code: normalisasiKodePengundang(code) ?? code,
      source,
      capturedAt: new Date(captured).toISOString(),
      expiresAt: new Date(captured + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
    simpanCermin(a);
    return a;
  }
  const res = await api.setReferralAttribution({
    code, source, capturedAtMs: capturedAtMs ?? null,
  });
  const a: AtribusiReferral = {
    code: res.code,
    source: res.source,
    capturedAt: res.capturedAt,
    expiresAt: res.expiresAt,
  };
  simpanCermin(a);
  return a;
}

export async function hapusAtribusi(): Promise<void> {
  simpanCermin(null);
  if (!bolehKeServer()) return;
  await api.clearReferralAttribution({});
}
