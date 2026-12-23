/* Alur keputusan Masuk dengan Google — helper murni (tanpa
   Supabase/DOM) supaya bisa diuji fixture. Pola Mitra
   (features/akun-google/logic/google.ts), koreksi Amin
   21 Des 2026 + perintah samakan Ide Bisnis 23 Des 2026:
   1. Sudah tertaut -> tujuan asal (atau dashboard).
   2. Belum tertaut + ada token taut (akun WA lama) -> tebus token.
   3. Belum tertaut tanpa token -> server buat Akun Kasol langsung
      (aksi buat-akun), dashboard terbuka; WA dilengkapi belakangan.
   4. Buat-akun gagal -> JWT Google disimpan, sesi ditutup lokal,
      penanda pending: sesudah masuk/daftar WA+PIN penautan ditebus
      dari JWT tersimpan tanpa OAuth ulang (jalur akun lama tetap).
   Tujuan sesudah masuk (mis. checkout slug+paket) disimpan sebelum
   OAuth dan dipulihkan di semua jalur sukses, termasuk pending
   yang selesai lewat WA+PIN — pola Mitra redirect halaman asal.
   Email Google tidak pernah mencocokkan akun WA otomatis. */

export interface HasilPanggilGoogle {
  ok: boolean;
  linked?: boolean;
  token?: string;
  code?: string;
  baru?: boolean;
  perlu_wa?: boolean;
}

/* Tujuan bawaan sesudah masuk: dashboard Blueprint Saya. */
export const TUJUAN_SESUDAH_MASUK_DEFAULT = "/saya/";

/* Hanya rute internal Ide Bisnis yang boleh jadi tujuan sesudah
   masuk. URL eksternal, protocol-relative (//host), backslash,
   skema lain, dan rute non-halaman (mis. /api/) ditolak ke
   bawaan — tidak ada open redirect dari parameter/storage. */
const RUTE_TUJUAN = [
  "/",
  "/katalog/",
  "/blueprint/",
  "/checkout/",
  "/saya/",
  "/belajar/",
  "/template/",
  "/faq/",
  "/kalkulator/",
  "/syarat/",
  "/privasi/",
  "/refund/",
];

/* Query yang dipertahankan: identitas checkout/detail/belajar
   saja. Parameter callback OAuth (code/google/error) dan query
   asing dibuang supaya tujuan tidak memutar callback lagi. */
const QUERY_TUJUAN = ["slug", "blueprint", "paket", "package", "pkg", "tab", "bab", "q", "ref"];
const SLUG_AMAN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PAKET_AMAN = /^[a-z0-9_]+$/;

export function validasiTujuanSesudahMasuk(
  mentah?: string | null,
): string {
  if (!mentah || mentah.length > 512) return TUJUAN_SESUDAH_MASUK_DEFAULT;
  const nilai = mentah.trim();
  if (
    !nilai.startsWith("/") ||
    nilai.startsWith("//") ||
    nilai.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(nilai)
  ) {
    return TUJUAN_SESUDAH_MASUK_DEFAULT;
  }
  let url: URL;
  try {
    /* Basis dummy: tujuan sah harus tetap path di origin yang sama. */
    url = new URL(nilai, "https://idebisnis.invalid");
  } catch {
    return TUJUAN_SESUDAH_MASUK_DEFAULT;
  }
  if (url.origin !== "https://idebisnis.invalid") {
    return TUJUAN_SESUDAH_MASUK_DEFAULT;
  }
  let pathname = url.pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return TUJUAN_SESUDAH_MASUK_DEFAULT;
  }
  if (pathname.includes("//") || pathname.includes("\\") || pathname.includes("..")) {
    return TUJUAN_SESUDAH_MASUK_DEFAULT;
  }
  /* /masuk/ adalah gerbang login itu sendiri: sesudah masuk
     tujuannya dashboard, bukan kembali ke form. */
  if (pathname === "/masuk" || pathname === "/masuk/") {
    return TUJUAN_SESUDAH_MASUK_DEFAULT;
  }
  if (!pathname.endsWith("/")) pathname = `${pathname}/`;
  const ruteSah = RUTE_TUJUAN.some(
    (rute) => pathname === rute || (rute !== "/" && pathname.startsWith(rute)),
  );
  if (!ruteSah) return TUJUAN_SESUDAH_MASUK_DEFAULT;

  const query = new URLSearchParams();
  for (const kunci of QUERY_TUJUAN) {
    const isi = url.searchParams.get(kunci);
    if (!isi) continue;
    if ((kunci === "slug" || kunci === "blueprint") && !SLUG_AMAN.test(isi)) continue;
    if ((kunci === "paket" || kunci === "package" || kunci === "pkg") && !PAKET_AMAN.test(isi)) continue;
    if (kunci === "bab" && !/^\d{1,3}$/.test(isi)) continue;
    if (kunci === "tab" && !/^[a-z]+$/.test(isi)) continue;
    if (kunci === "ref" && !/^[A-Za-z0-9-]{1,40}$/.test(isi)) continue;
    if (kunci === "q" && isi.length > 80) continue;
    query.set(kunci, isi);
  }
  /* Checkout tanpa slug sah tidak bisa dibuka: jangan mendarat
     di gerbang kosong, kembali ke dashboard. */
  if (pathname === "/checkout/") {
    const slug = query.get("slug") ?? query.get("blueprint");
    if (!slug) return TUJUAN_SESUDAH_MASUK_DEFAULT;
  }
  const qs = query.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export type HasilCallbackGoogle =
  | { status: "masuk"; tujuan: string; baru?: boolean; perluWa?: boolean }
  | { status: "gagal"; reason: string };

export interface DepsCallbackGoogle {
  status: () => Promise<HasilPanggilGoogle>;
  taut: (token: string) => Promise<HasilPanggilGoogle>;
  buatAkun: () => Promise<HasilPanggilGoogle>;
  /* Refresh sesi sesudah tertaut: gagalnya berkode, tidak ditelan. */
  segarkanSesi: () => Promise<{ ok: boolean; code?: string } | void>;
  keluarLokal: () => Promise<void>;
  simpanJwtGoogle: () => Promise<void>;
  ambilToken: () => string;
  hapusToken: () => void;
  tandaiPending: (pending: boolean) => void;
  ambilTujuan?: () => string;
  hapusTujuan?: () => void;
}

const kode = (c?: string) => (c ? ` (kode: ${c})` : "");

export async function jalankanCallbackGoogle(
  deps: DepsCallbackGoogle,
): Promise<HasilCallbackGoogle> {
  const tujuan = validasiTujuanSesudahMasuk(deps.ambilTujuan?.());
  /* Tujuan hanya dibersihkan sesudah benar-benar masuk; jalur
     gagal/pending mempertahankannya untuk WA+PIN sesudahnya. */
  const masuk = async (
    extra: { baru?: boolean; perluWa?: boolean },
  ): Promise<HasilCallbackGoogle> => {
    /* app_metadata.gid baru masuk JWT sesudah refresh sesi. */
    const segar = await deps.segarkanSesi();
    if (segar && !segar.ok) {
      return {
        status: "gagal",
        reason: `Akun Google-mu sudah tertaut, tapi sesinya belum bisa disegarkan${kode(segar.code ?? "refresh_session_failed")}. Coba tombol Google lagi ya, atau masuk dengan WhatsApp + PIN — tujuanmu tetap disimpan.`,
      };
    }
    deps.hapusTujuan?.();
    return { status: "masuk", tujuan, ...extra };
  };

  const status = await deps.status();
  if (!status.ok) {
    /* Status gagal bukan "belum tertaut": jangan lanjut buat-akun
       membabi buta. JWT disimpan + pending supaya WA+PIN sesudah
       ini tetap menautkan Google, tujuan asal dipertahankan. */
    await deps.simpanJwtGoogle();
    await deps.keluarLokal();
    deps.tandaiPending(true);
    return {
      status: "gagal",
      reason: `Status penautan Google belum bisa dibaca di server${kode(status.code)}. Coba tombol Google lagi sebentar, atau masuk dengan WhatsApp + PIN — sesudah itu Google ditautkan otomatis dan kamu lanjut ke tujuanmu.`,
    };
  }
  if (status.linked) {
    deps.hapusToken();
    deps.tandaiPending(false);
    return masuk({ perluWa: status.perlu_wa === true });
  }

  /* Akun WA lama yang sedang menautkan Google: token menang atas
     buat-akun supaya Google menempel ke gid lama, bukan akun baru. */
  const token = deps.ambilToken();
  if (token) {
    deps.hapusToken();
    const taut = await deps.taut(token);
    if (taut.ok) {
      deps.tandaiPending(false);
      return masuk({});
    }
    await deps.keluarLokal();
    deps.tandaiPending(true);
    return {
      status: "gagal",
      reason:
        taut.code === "already_linked_other"
          ? "Akun Google ini sudah tertaut ke Akun Kasol lain. Masuk dengan WhatsApp + PIN akunmu, atau pakai akun Google lain."
          : `Penautan Google gagal${kode(taut.code)}. Masuk atau daftar WA+PIN dulu ya, sesudah itu Google ditautkan otomatis.`,
    };
  }

  /* Belum tertaut: buat Akun Kasol langsung dari Google dan masuk
     dashboard; nomor WhatsApp dilengkapi belakangan. */
  const buat = await deps.buatAkun();
  if (buat.ok && buat.linked) {
    deps.tandaiPending(false);
    return masuk({
      baru: buat.baru === true,
      perluWa: buat.perlu_wa === true,
    });
  }
  /* Server gagal membuat akun: simpan JWT Google supaya sesudah
     masuk WA+PIN penautan tetap bisa ditebus tanpa OAuth ulang. */
  await deps.simpanJwtGoogle();
  await deps.keluarLokal();
  deps.tandaiPending(true);
  return {
    status: "gagal",
    reason: `Akun Kasol dari Google belum bisa dibuat di server${kode(buat.code)}. Coba tombol Google lagi sebentar, atau masuk dengan WhatsApp + PIN — sesudah itu Google ditautkan otomatis.`,
  };
}

export interface DepsLanjutTaut {
  pending: () => boolean;
  buatToken: () => Promise<HasilPanggilGoogle>;
  tautDenganJwt: (token: string, jwt: string) => Promise<HasilPanggilGoogle>;
  ambilJwtGoogle: () => string;
  hapusJwtGoogle: () => void;
  simpanToken: (token: string) => void;
  hapusToken: () => void;
  tandaiPending: (pending: boolean) => void;
  mulaiOAuth: () => Promise<{ ok: boolean; reason?: string }>;
  ambilTujuan?: () => string;
  hapusTujuan?: () => void;
}

export interface HasilLanjutTaut {
  /* Browser dialihkan ke Google: pemanggil berhenti di sini. */
  dialihkan: boolean;
  /* Tujuan asal tervalidasi bila ada (mis. checkout slug+paket);
     kosong = pemanggil memakai perilaku bawaannya. */
  tujuan?: string;
  /* Penautan belum selesai tapi login WA sudah sukses: kabar
     spesifik berkode untuk ditampilkan, bukan dibersihkan diam-diam. */
  peringatan?: string;
}

/** Sesudah login/daftar WA+PIN sukses: selesaikan penautan Google
    yang tertunda, dan pulihkan tujuan asal (checkout) di semua
    jalur — termasuk yang tidak pending (mis. OAuth dibatalkan
    lalu pengguna memilih WA+PIN). */
export async function jalankanLanjutTaut(
  deps: DepsLanjutTaut,
): Promise<HasilLanjutTaut> {
  const tujuanTersimpan = deps.ambilTujuan?.() ?? "";
  const tujuan = tujuanTersimpan
    ? validasiTujuanSesudahMasuk(tujuanTersimpan)
    : undefined;
  if (!deps.pending()) {
    if (tujuan) deps.hapusTujuan?.();
    return { dialihkan: false, tujuan };
  }
  const buat = await deps.buatToken();
  if (!buat.ok || !buat.token) {
    /* Buat-token gagal: pending/JWT/tujuan dipertahankan supaya
       login berikutnya mencoba lagi; pengguna dikabari berkode. */
    return {
      dialihkan: false,
      tujuan,
      peringatan: `Kamu sudah masuk, tapi penautan Google belum bisa disiapkan di server${kode(buat.code)}. Penautannya tidak dibatalkan — coba masuk lagi nanti, atau lanjut dulu ke tujuanmu.`,
    };
  }
  const jwtGoogle = deps.ambilJwtGoogle();
  if (jwtGoogle) {
    const taut = await deps.tautDenganJwt(buat.token, jwtGoogle);
    deps.hapusJwtGoogle();
    if (taut.ok) {
      deps.tandaiPending(false);
      if (tujuan) deps.hapusTujuan?.();
      return { dialihkan: false, tujuan }; /* tertaut tanpa OAuth ulang */
    }
    /* JWT kedaluwarsa/gagal: jatuh ke OAuth sekali lagi di bawah,
       token taut yang sama masih berlaku 10 menit. Pending dan
       tujuan tetap dipertahankan selama OAuth berjalan. */
    deps.tandaiPending(true);
  }
  deps.simpanToken(buat.token);
  const mulai = await deps.mulaiOAuth();
  if (!mulai.ok) {
    deps.hapusToken();
    /* Pending/tujuan dipertahankan + dikabari, bukan dibersihkan
       diam-diam: login berikutnya mencoba penautan lagi. */
    return {
      dialihkan: false,
      tujuan,
      peringatan: `Kamu sudah masuk, tapi Google belum bisa dibuka untuk menyelesaikan penautan${mulai.reason ? `: ${mulai.reason}` : ""}. Penautannya tidak dibatalkan — coba masuk lagi nanti, atau lanjut dulu ke tujuanmu.`,
    };
  }
  return { dialihkan: true, tujuan };
}
