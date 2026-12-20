/* Modul chat AI bersama Ide Bisnis: SATU template yang digerakkan
   data peran, dipakai Asisten publik (src/scripts/assistant.ts,
   peran "asisten", untuk pengunjung umum TANPA login — konteksnya
   di luar materi berbayar) dan
   Mentor belajar (src/islands/mentor.tsx, peran "mentor", untuk
   user terdaftar login = user aktif; isi Bab 3+/SOP tetap
   digembok server per hak paket).

   Kontrak server Edge Function ai-gateway (dikerjakan paralel di
   server, jangan diubah dari sini):
     POST {action:"chat", app:"ide-bisnis",
           feature:"asisten"|"mentor", mode,
           blueprint_slug, chapter_index, prompt} + JWT Akun Kasol
           (Asisten tanpa sesi memakai anon key publik; Mentor
           wajib JWT sesi user aktif)
     sukses {ok:true, answer:{answer, nextStep, followUps,
             links:[{slug,label}], worksheetSuggestions, sop},
             quota}
     gagal  {ok:false, code} — kode diterjemahkan jadi pesan
             spesifik berbahasa sederhana di bawah, tidak pernah
             ditampilkan mentah ke pengguna.

   Asisten TIDAK mengirim konteks bab/SOP (tanpa blueprint_slug /
   chapter_index); Mentor mengirim slug + indeks bab aktif
   (0-based, sama dengan state bab di learn.tsx) dan konteks bab
   diringkas pemanggil ke dalam prompt.

   Modul ini sengaja TIDAK mengimpor supabase-js: skrip publik
   asisten tetap ringan. JWT dibaca dari jembatan sesi memori
   (window.__idebisnisSessionJwt, diterbitkan src/lib/supabase.ts)
   dengan cadangan localStorage "idebisnis-kasol-auth" — pola yang
   sama dengan kartu publik. Sesi kedaluwarsa ditolak server
   sebagai no_session dan pesannya spesifik. */

export type PeranChat = "asisten" | "mentor";
export type ModeChat = "tanya" | "sederhana" | "worksheet" | "sop";

export interface KonfigPeranChat {
  feature: PeranChat;
  judul: string;
  subjudul: string;
  sapaan: string;
  placeholder: string;
  labelBuka: string;
  labelTutup: string;
  labelBerpikir: string;
}

/* Data peran tunggal: judul/sapaan/placeholder Asisten dan Mentor
   hidup di sini, bukan disalin di dua komponen. Asisten dua
   tingkat label: pengunjung umum (di luar materi berbayar) dan
   user terdaftar login (keseluruhan ekosistem Ide Bisnis);
   tingkat sebenarnya ditegakkan server dari sesi. */
export const PERAN_CHAT: Record<PeranChat, KonfigPeranChat> = {
  asisten: {
    feature: "asisten",
    judul: "Asisten Ide Bisnis",
    subjudul: "Katalog, harga, paket & cara beli",
    sapaan:
      "Halo! Aku Asisten Ide Bisnis. Aku bantu rekomendasi blueprint dari katalog, membandingkan harga dan paket, menjelaskan preview gratis Bab 1–2, dan cara belinya. Modal dan tempat usahamu kira-kira bagaimana?",
    placeholder: "Tulis pertanyaanmu…",
    labelBuka: "Buka Asisten Ide Bisnis",
    labelTutup: "Tutup Asisten Ide Bisnis",
    labelBerpikir: "Asisten sedang berpikir",
  },
  mentor: {
    feature: "mentor",
    judul: "Mentor Belajar",
    subjudul: "Konteks materi bab yang kamu kerjakan",
    sapaan:
      "Halo! Aku Mentor Belajarmu. Aku tahu bab yang sedang kamu buka, checklist-nya, dan isian worksheet-mu. Tanya apa saja soal bab ini, atau pilih cara bantu di atas.",
    placeholder: "Tanya soal bab ini…",
    labelBuka: "Buka Mentor Belajar",
    labelTutup: "Tutup Mentor Belajar",
    labelBerpikir: "Mentor sedang berpikir",
  },
};

export const ASISTEN_TERDAFTAR: Pick<
  KonfigPeranChat, "subjudul" | "sapaan"
> = {
  subjudul: "Katalog, akun, pesanan & ekosistem Ide Bisnis",
  sapaan:
    "Halo! Aku Asisten Ide Bisnis. Karena kamu sudah masuk, aku bisa bantu soal katalog dan paket, blueprint yang kamu miliki, pesanan, referral, Kalkulator Untung, dan cara belajarnya. Mau mulai dari mana?",
};

export const MODE_CHAT: { key: ModeChat; label: string; hint: string }[] = [
  { key: "tanya", label: "Tanya", hint: "Tanya bebas soal bab ini" },
  { key: "sederhana", label: "Jelaskan sederhana", hint: "Bahasa paling gampang" },
  { key: "worksheet", label: "Bantu worksheet", hint: "Saran isian kolom bab ini" },
  { key: "sop", label: "SOP bab ini", hint: "Dokumen SOP yang nyambung ke bab ini" },
];

export interface TautanChat {
  slug: string;
  label: string;
}

export interface SaranWorksheet {
  /* Kunci kolom worksheet bila server menyebutkannya; null =
     saran bebas yang hanya ditampilkan (tidak bisa dipasang
     otomatis ke kolom mana pun). */
  fieldKey: string | null;
  label: string;
  value: string;
}

export interface SopChat {
  title: string;
  text: string;
  sections: { heading: string; items: string[] }[];
}

export interface KuotaChat {
  remaining: number | null;
  limit: number | null;
}

export interface JawabanChat {
  answer: string;
  nextStep: string;
  /* Tautan blueprint yang disebut langkah berikutnya (slug data
     server); null bila jawaban tidak merekomendasikan blueprint. */
  nextStepLink: TautanChat | null;
  followUps: string[];
  links: TautanChat[];
  worksheetSuggestions: SaranWorksheet[];
  sop: SopChat | null;
  quota: KuotaChat | null;
}

/** Galat chat berkode: pemanggil menampilkan `message` apa adanya
 *  dan boleh bercabang dari `code` (mis. tombol masuk untuk
 *  no_session). */
export class ChatError extends Error {
  readonly code: string;
  constructor(code: string, peran: PeranChat) {
    super(pesanErrorChat(code, peran));
    this.name = "ChatError";
    this.code = code;
  }
}

/* Kode gagal server -> pesan spesifik: apa yang terjadi + sebabnya
   + apa yang bisa dilakukan pengguna, bahasa sederhana. Kode
   tambahan klien: belum_tersambung (env publik kosong),
   jaringan, timeout (lewat 60 detik dibatalkan klien),
   jawaban_kosong (server ok tapi jawaban tidak terbaca). */
export function pesanErrorChat(code: string, peran: PeranChat): string {
  const nama = peran === "mentor" ? "Mentor" : "Asisten";
  switch (code) {
    case "UNAUTHORIZED_LEGACY_JWT":
    case "UNAUTHORIZED_INVALID_JWT_FORMAT":
    case "invalid_jwt":
    case "no_session":
      return peran === "mentor"
        ? "Sesi masukmu sudah berakhir, jadi Mentor belum bisa menjawab. Masuk Akun Kasol lagi ya — pertanyaanmu tetap ada di kolom ini, tinggal kirim ulang sesudah masuk."
        : "Sesi di browser ini tidak terbaca server, jadi Asisten belum bisa menjawab. Muat ulang halaman lalu kirim lagi ya — pertanyaanmu tetap ada di kolom ini.";
    case "not_entitled":
      return peran === "mentor"
        ? "Bab ini materi berbayar yang belum termasuk paketmu, jadi Mentor belum bisa membahas isinya. Ambil paket blueprint ini dulu ya — sesudah pesanan/klaimnya terverifikasi, Mentor bisa menemani bab ini. Bab preview 1–2 tetap bisa kamu tanyakan."
        : "Akunmu belum berhak memakai Asisten ini, jadi pertanyaanmu belum bisa dijawab. Coba muat ulang halaman; bila tetap begini, hubungi admin KasirSolo ya.";
    case "sop_not_entitled":
      return "Cara SOP khusus paket yang ada Template SOP-nya (Blueprint + SOP / Blueprint + Aplikasi + SOP) dan pesanannya sudah terverifikasi. Paketmu untuk blueprint ini belum termasuk SOP, jadi bagian itu belum bisa dibuka Mentor. Cara lain (Tanya / Sederhana / Worksheet) tetap bisa kamu pakai.";
    case "blueprint_not_found":
      return "Blueprint ini tidak dikenal di katalog kami, jadi Mentor tidak punya konteks bab untuk menjawab. Muat ulang halaman belajarnya ya; bila tetap begini, hubungi admin KasirSolo.";
    case "quota_exceeded":
      return peran === "asisten"
        ? "Jatah tanya Asisten untuk hari ini sudah habis, jadi pertanyaan ini belum bisa dijawab. Besok jatahnya terisi lagi; pengguna yang masuk Akun Kasol dapat jatah lebih besar. Pertanyaanmu tetap ada di kolom ini."
        : `Kuota AI akunmu sudah habis, jadi ${nama} belum bisa menjawab lagi. Kuotanya terisi lagi mengikuti jatah akunmu — coba lagi nanti ya. Pertanyaanmu tetap ada di kolom ini.`;
    case "feature_quota_exceeded":
      return `Kuota khusus ${nama} untuk akunmu sudah habis, jadi pertanyaan ini belum bisa dijawab. Fitur AI lain di akunmu mungkin masih ada jatahnya — coba lagi nanti ya. Pertanyaanmu tetap ada di kolom ini.`;
    case "rate_limited":
      return `Pertanyaanmu masuk terlalu rapat, jadi ${nama} minta jeda sebentar supaya tidak menumpuk. Tunggu beberapa detik lalu kirim lagi ya — pertanyaanmu tetap ada di kolom ini.`;
    case "busy":
      return `${nama} lagi melayani banyak pengguna sekaligus, jadi pertanyaanmu belum kebagian giliran. Tunggu sebentar lalu kirim lagi ya — pertanyaanmu tetap ada di kolom ini.`;
    case "ai_unavailable":
      return `Otak AI ${nama} lagi gangguan di server, jadi jawaban belum bisa dibuat. Ini bukan salah pertanyaanmu — coba lagi sebentar ya.`;
    case "ai_not_configured":
      return `${nama} belum dinyalakan admin di server, jadi belum bisa menjawab. Coba lagi nanti ya, atau hubungi admin KasirSolo bila lama begini.`;
    case "prompt_too_long":
      return "Pertanyaanmu kepanjangan, jadi belum bisa diproses. Pendekkan sedikit (inti pertanyaannya saja), lalu kirim lagi ya.";
    case "invalid_request":
      return `Pertanyaanmu tidak terbaca server, jadi belum bisa dijawab. Muat ulang halaman lalu tanya lagi ya.`;
    case "origin_not_allowed":
      return `Alamat web ini belum diizinkan memakai ${nama}. Buka Ide Bisnis dari alamat resminya ya; bila kamu sudah di alamat resmi, hubungi admin KasirSolo.`;
    case "belum_tersambung":
      return `${nama} belum tersambung di alamat ini, jadi belum bisa menjawab. Coba lagi nanti ya.`;
    case "timeout":
      return `${nama} kelamaan menjawab (lebih dari semenit), jadi permintaan ini dihentikan. Coba kirim lagi ya — pertanyaanmu tetap ada di kolom ini.`;
    case "jaringan":
      return `${nama} lagi nggak bisa dihubungi (jaringan atau server tidak menjawab). Periksa koneksimu lalu kirim lagi ya — pertanyaanmu tetap ada di kolom ini.`;
    case "jawaban_kosong":
      return `Jawaban ${nama} lagi nggak rapi terbaca, jadi belum ditampilkan. Coba tanya lagi ya.`;
    case "server_error":
    case "invalid_body":
    case "invalid_action":
    case "method_not_allowed":
    case "body_too_large":
      return `${nama} lagi nggak bisa menjawab karena server menolak permintaan ini (${code}). Muat ulang halaman lalu kirim lagi ya — pertanyaanmu tetap ada di kolom ini.`;
    default:
      return `${nama} lagi nggak bisa menjawab (kode server: ${code}). Coba lagi sebentar ya — pertanyaanmu tetap ada di kolom ini.`;
  }
}

const env: Record<string, string | undefined> =
  (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const SUPABASE_URL = (env.PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const SUPABASE_ANON_KEY = (env.PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

/** JWT sesi Akun Kasol browser ini (jembatan memori dulu, lalu
 *  localStorage); "" bila belum masuk. */
/* JWT sesi hanya dianggap masuk bila bentuknya JWT dan exp-nya
   masih di depan. Sesi basi di localStorage (kedaluwarsa/rusak)
   TIDAK boleh membuat panel menyapa sebagai user terdaftar lalu
   ditolak gateway Supabase (401 UNAUTHORIZED_LEGACY_JWT) sebelum
   ai-gateway sempat menurunkan ke anon: turun jujur ke asisten
   umum tanpa login. Refresh sesi tetap urusan supabase-js; bila
   refresh berhasil, jembatan menerbitkan token baru + event. */
export function jwtSesiBerlaku(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
    ) as { exp?: unknown };
    return (
      typeof payload.exp === "number" &&
      payload.exp * 1000 > Date.now() + 30_000
    );
  } catch {
    return false;
  }
}

export function sessionJwtChat(): string {
  try {
    const bridge = (
      window as unknown as { __idebisnisSessionJwt?: string }
    ).__idebisnisSessionJwt;
    if (bridge && jwtSesiBerlaku(bridge)) return bridge;
  } catch {
    /* window tidak terbaca: lanjut ke localStorage */
  }
  try {
    const raw = localStorage.getItem("idebisnis-kasol-auth");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as {
      access_token?: string;
      expires_at?: number;
      currentSession?: { access_token?: string; expires_at?: number };
    };
    const token =
      parsed.access_token ?? parsed.currentSession?.access_token ?? "";
    const expiresAt = parsed.expires_at ?? parsed.currentSession?.expires_at;
    if (
      typeof expiresAt === "number" &&
      expiresAt * 1000 <= Date.now() + 30_000
    ) {
      return "";
    }
    return jwtSesiBerlaku(token) ? token : "";
  } catch {
    return "";
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function teks(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function angka(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.round(value)
    : null;
}

function parseLinks(value: unknown): TautanChat[] {
  if (!Array.isArray(value)) return [];
  const links: TautanChat[] = [];
  for (const item of value) {
    const row = asRecord(item);
    const slug = teks(row.slug).toLowerCase();
    /* Slug hanya boleh bentuk slug katalog; tautan karangan di
       luar pola itu tidak pernah dirender. */
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
    if (links.some((l) => l.slug === slug)) continue;
    links.push({ slug, label: teks(row.label) || slug });
    if (links.length >= 4) break;
  }
  return links;
}

function parseFollowUps(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    const t = typeof item === "string" ? item.trim() : teks(asRecord(item).label);
    if (t && !out.includes(t)) out.push(t.slice(0, 200));
    if (out.length >= 4) break;
  }
  return out;
}

/* Bentuk worksheetSuggestions di kontrak belum dirinci server;
   terima varian wajar: string bebas, atau objek
   {fieldKey|field_key|key, label|title, value|suggestion|text}. */
function parseSaranWorksheet(value: unknown): SaranWorksheet[] {
  if (!Array.isArray(value)) return [];
  const out: SaranWorksheet[] = [];
  for (const item of value) {
    if (typeof item === "string" && item.trim()) {
      out.push({ fieldKey: null, label: "Saran isian", value: item.trim() });
    } else {
      const row = asRecord(item);
      const isi =
        teks(row.value) || teks(row.suggestion) || teks(row.text) || teks(row.isi);
      if (!isi) continue;
      const fieldKey =
        teks(row.fieldKey) || teks(row.field_key) || teks(row.key) || null;
      out.push({
        fieldKey,
        label: teks(row.label) || teks(row.title) || "Saran isian",
        value: isi,
      });
    }
    if (out.length >= 8) break;
  }
  return out;
}

/* Bentuk sop di kontrak belum dirinci server; terima string,
   {title, text|content}, {title, sections:[{heading, items}]},
   atau array section langsung. */
function parseSop(value: unknown): SopChat | null {
  if (typeof value === "string" && value.trim()) {
    return { title: "SOP bab ini", text: value.trim(), sections: [] };
  }
  const rows = Array.isArray(value)
    ? value
    : Array.isArray(asRecord(value).sections)
      ? (asRecord(value).sections as unknown[])
      : [];
  const sections = rows
    .map((item) => {
      const row = asRecord(item);
      const itemsRaw = Array.isArray(row.items)
        ? row.items
        : Array.isArray(row.points)
          ? row.points
          : [];
      return {
        heading: teks(row.heading) || teks(row.title),
        items: itemsRaw
          .map((i) => (typeof i === "string" ? i.trim() : ""))
          .filter(Boolean)
          .slice(0, 12),
      };
    })
    .filter((s) => s.heading || s.items.length > 0)
    .slice(0, 8);
  const row = asRecord(value);
  const text = teks(row.text) || teks(row.content);
  if (!text && sections.length === 0) return null;
  return { title: teks(row.title) || "SOP bab ini", text, sections };
}

function parseKuota(value: unknown): KuotaChat | null {
  const remainingDirect = angka(value);
  if (remainingDirect !== null) return { remaining: remainingDirect, limit: null };
  const row = asRecord(value);
  const remaining =
    angka(row.remaining) ?? angka(row.sisa) ?? angka(row.left);
  const limit = angka(row.limit) ?? angka(row.total);
  if (remaining === null && limit === null) return null;
  return { remaining, limit };
}

function parseJawaban(data: Record<string, unknown>): JawabanChat | null {
  let raw: unknown = data.answer ?? data.result ?? data.text;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw) as unknown;
    } catch {
      raw = { answer: raw };
    }
  }
  const row = asRecord(raw);
  const answer = teks(row.answer) || (typeof raw === "string" ? raw.trim() : "");
  if (!answer) return null;
  const links = parseLinks(row.links);
  const nextStep = teks(row.nextStep) || teks(row.next_step);
  const nextStepLinks = parseLinks(
    row.nextStepLink ? [row.nextStepLink] : row.next_step_link ? [row.next_step_link] : [],
  );
  return {
    answer,
    nextStep,
    /* Server baru mengirim nextStepLink; server lama: turunkan
       dari tautan rekomendasi yang namanya disebut nextStep. */
    nextStepLink:
      nextStepLinks[0] ??
      links.find((l) =>
        nextStep.toLowerCase().includes(l.label.toLowerCase()),
      ) ??
      null,
    followUps: parseFollowUps(row.followUps ?? row.follow_ups),
    links,
    worksheetSuggestions: parseSaranWorksheet(
      row.worksheetSuggestions ?? row.worksheet_suggestions,
    ),
    sop: parseSop(row.sop),
    quota: parseKuota(data.quota ?? row.quota),
  };
}


/* Riwayat percakapan bertahan lintas halaman: klik rekomendasi
   produk memuat halaman baru, panel tidak boleh reset. Disimpan
   di sessionStorage browser per peran (Mentor per blueprint):
   lintas halaman bertahan, jendela browser ditutup riwayat
   hilang (penegasan pemilik 2026-12-18),
   maks 30 pesan terakhir, hanya teks pertanyaan/jawaban +
   langkah/tautan/saran — tanpa PIN/data sensitif, tanpa saran
   worksheet/SOP Mentor. "Percakapan baru" menghapusnya. */
export interface RiwayatChatItem {
  role: "user" | "assistant";
  text: string;
  nextStep?: string;
  nextStepLink?: TautanChat | null;
  followUps?: string[];
  links?: TautanChat[];
}

const MAKS_RIWAYAT = 30;

/* Cermin memori jendela: sessionStorage adalah penyimpanan utama
   (bertahan lintas halaman, hilang saat jendela ditutup), tapi
   webview/iframe bisa menolak sessionStorage. Cermin di window
   menjaga riwayat tetap hidup selama dokumen/jendela ini terbuka
   (di Ruang, navigasi mengganti DOM tanpa memuat ulang dokumen)
   dan ikut hilang saat jendela ditutup — batas umurnya sama. */
function memoriJendela(): Map<string, string> {
  const w = window as unknown as {
    __idebisnisChatMemori?: Map<string, string>;
  };
  if (!w.__idebisnisChatMemori) w.__idebisnisChatMemori = new Map();
  return w.__idebisnisChatMemori;
}

function bacaSesi(kunci: string): string | null {
  try {
    const raw = sessionStorage.getItem(kunci);
    if (raw !== null) return raw;
  } catch {
    /* sessionStorage ditolak: pakai cermin memori jendela */
  }
  try {
    return memoriJendela().get(kunci) ?? null;
  } catch {
    return null;
  }
}

function tulisSesi(kunci: string, nilai: string): void {
  try {
    memoriJendela().set(kunci, nilai);
  } catch {
    /* abaikan */
  }
  try {
    sessionStorage.setItem(kunci, nilai);
  } catch {
    /* penyimpanan ditolak: cermin memori jendela tetap memegangnya */
  }
}

function hapusSesi(kunci: string): void {
  try {
    memoriJendela().delete(kunci);
  } catch {
    /* abaikan */
  }
  try {
    sessionStorage.removeItem(kunci);
  } catch {
    /* abaikan */
  }
}

/* Deteksi perangkat: id acak lokal tersimpan di browser ini
   (bukan fingerprint). Riwayat terikat perangkat ini + keadaan
   akun: tanpa login = anon perangkat ini; login = akun itu di
   perangkat ini. Ganti akun/logout: kunci berubah, riwayat akun
   sebelumnya tidak tampil ke orang berikutnya. Perangkat lain
   tidak menerima riwayat ini (tidak pernah dikirim ke server). */
export function deviceIdChat(): string {
  let id = bacaSesi("idebisnis-device-id") ?? "";
  if (!/^[a-z0-9-]{16,64}$/i.test(id)) {
    id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    tulisSesi("idebisnis-device-id", id);
  }
  return id;
}

function identitasChat(): string {
  const jwt = sessionJwtChat();
  if (!jwt) return "anon";
  try {
    const payload = JSON.parse(
      atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    ) as { sub?: unknown };
    return typeof payload.sub === "string" && payload.sub
      ? `akun-${payload.sub}`
      : "anon";
  } catch {
    return "anon";
  }
}

/* Kunci riwayat perangkat ini + identitas sekarang. Pemanggil
   yang mengirim pertanyaan menangkap kunci ini SEKALI saat kirim
   dan memakainya untuk simpan jawaban, supaya jawaban tidak
   nyasar ke kunci akun lain bila pengguna logout/ganti akun
   selagi menunggu jawaban. */
export function kunciRiwayatChat(
  peran: PeranChat,
  blueprintSlug?: string,
): string {
  const dasar = `idebisnis-chat-${deviceIdChat()}-${identitasChat()}-${peran}`;
  return peran === "mentor" && blueprintSlug
    ? `${dasar}-${blueprintSlug}`
    : dasar;
}

export function muatRiwayatChat(
  peran: PeranChat,
  blueprintSlug?: string,
): RiwayatChatItem[] {
  try {
    const raw = bacaSesi(kunciRiwayatChat(peran, blueprintSlug));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (i): i is RiwayatChatItem =>
          Boolean(i) &&
          typeof i === "object" &&
          ((i as RiwayatChatItem).role === "user" ||
            (i as RiwayatChatItem).role === "assistant") &&
          typeof (i as RiwayatChatItem).text === "string" &&
          (i as RiwayatChatItem).text.trim().length > 0,
      )
      .slice(-MAKS_RIWAYAT);
  } catch {
    return [];
  }
}

export function simpanRiwayatChat(
  peran: PeranChat,
  items: RiwayatChatItem[],
  blueprintSlug?: string,
  kunciTertangkap?: string,
): void {
  tulisSesi(
    kunciTertangkap ?? kunciRiwayatChat(peran, blueprintSlug),
    JSON.stringify(items.slice(-MAKS_RIWAYAT)),
  );
}

export function hapusRiwayatChat(
  peran: PeranChat,
  blueprintSlug?: string,
): void {
  hapusSesi(kunciRiwayatChat(peran, blueprintSlug));
}

export function jawabanKeRiwayat(jawaban: JawabanChat): RiwayatChatItem {
  return {
    role: "assistant",
    text: jawaban.answer,
    nextStep: jawaban.nextStep,
    nextStepLink: jawaban.nextStepLink,
    followUps: jawaban.followUps,
    links: jawaban.links,
  };
}

export interface KirimChatInput {
  peran: PeranChat;
  mode?: ModeChat;
  prompt: string;
  /* Khusus Mentor: blueprint + bab aktif (0-based). Asisten
     tidak pernah mengirim keduanya. */
  blueprintSlug?: string;
  chapterIndex?: number;
  signal?: AbortSignal;
}

/** Kirim satu pertanyaan ke ai-gateway. Timeout klien 60 detik
 *  (AbortController); anti kirim ganda adalah tanggung jawab
 *  pemanggil (tombol nonaktif + penanda sibuk selama menunggu).
 *  Asisten umum TIDAK butuh login: tanpa sesi memakai anon key
 *  publik dan server memberi jatah anon harian per hash IP.
 *  Mentor wajib sesi user aktif; belum masuk ditolak lokal
 *  sebagai no_session tanpa memanggil server. */
export async function kirimChat(input: KirimChatInput): Promise<JawabanChat> {
  const { peran } = input;
  const prompt = input.prompt.trim();
  if (!prompt) throw new ChatError("invalid_request", peran);
  if (!SUPABASE_URL) throw new ChatError("belum_tersambung", peran);
  const sessionJwt = sessionJwtChat();
  if (peran === "mentor" && !sessionJwt) {
    throw new ChatError("no_session", peran);
  }
  const jwt = sessionJwt || SUPABASE_ANON_KEY;

  const body: Record<string, unknown> = {
    action: "chat",
    app: "ide-bisnis",
    feature: PERAN_CHAT[peran].feature,
    mode: input.mode ?? "tanya",
    prompt,
  };
  if (peran === "mentor") {
    if (input.blueprintSlug) body.blueprint_slug = input.blueprintSlug;
    if (typeof input.chapterIndex === "number") {
      body.chapter_index = input.chapterIndex;
    }
  }

  /* Satu percobaan kirim dengan JWT tertentu. Asisten dengan
     sesi yang ditolak gateway (401, mis. token dicabut sebelum
     exp) diulang SEKALI sebagai pengunjung umum anon supaya
     langsung dijawab, bukan error; Mentor tidak pernah turun. */
  const cobaKirim = async (jwtPakai: string) => {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 60_000);
    const onExternalAbort = () => controller.abort();
    input.signal?.addEventListener("abort", onExternalAbort, { once: true });
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/ai-gateway`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(SUPABASE_ANON_KEY ? { apikey: SUPABASE_ANON_KEY } : {}),
          Authorization: `Bearer ${jwtPakai}`,
        },
        body: JSON.stringify(body),
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal,
      });
      const data = asRecord(await res.json().catch(() => null));
      return { res, data };
    } catch {
      if (timedOut) throw new ChatError("timeout", peran);
      throw new ChatError("jaringan", peran);
    } finally {
      clearTimeout(timer);
      input.signal?.removeEventListener("abort", onExternalAbort);
    }
  };

  let { res, data } = await cobaKirim(jwt);
  if (
    peran === "asisten" &&
    sessionJwt &&
    SUPABASE_ANON_KEY &&
    res.status === 401
  ) {
    ({ res, data } = await cobaKirim(SUPABASE_ANON_KEY));
    try {
      window.dispatchEvent(new CustomEvent("idebisnis:session"));
    } catch {
      /* label tingkat diperbarui kiriman berikutnya */
    }
  }
  if (!res.ok || data.ok === false) {
    const code =
      teks(data.code) ||
      (res.status === 401
        ? "no_session"
        : res.status === 429
          ? "rate_limited"
          : res.status === 403
            ? "not_entitled"
            : res.status === 413
              ? "prompt_too_long"
              : "ai_unavailable");
    throw new ChatError(code, peran);
  }
  const jawaban = parseJawaban(data);
  if (!jawaban) throw new ChatError("jawaban_kosong", peran);
  return jawaban;
}
