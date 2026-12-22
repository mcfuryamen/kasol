// Sinkron database lokal KamarKos <-> Supabase (kamarkos_records).
//
// Satu baris server per record lokal: properti, pengaturan non-rahasia,
// kamar, penghuni, sewa, tagihan, pembayaran, meteran, tiket, pengeluaran,
// kredit, ringkasan bulanan, dan log aktivitas. API key AI dan rahasia lain
// TIDAK ikut — kunci itu hanya hidup di database lokal perangkat ini.
// Foto bukti/meterankomplain ikut sebagai data URL di record-nya, supaya
// perangkat lain bisa menampilkan foto yang sama.
//
// Aturan gabung: updated_at terbaru menang, deleted_at adalah tombstone
// (record yang dihapus di satu perangkat ikut hilang di perangkat lain).
// Dua pagar lokal QA-21: (1) sesudah gabung, status tagihan
// dinormalisasi dari pembayaran hasil gabungan SEBELUM push, jadi
// status lunas tanpa pembayaran diterima tidak pernah ter-push ke
// cloud (dan record cloud lama yang begitu ikut disembuhkan);
// (2) updatedAt yang jauh di masa depan (jam perangkat miring)
// dijepit ke sekarang saat gabung, supaya satu perangkat berjam
// miring tidak memenangkan semua edit berikutnya. Sisa yang butuh
// server: cap waktu server/trigger updated_at di SQL — selama
// updated_at masih ditulis klien, jepitan ini hanya mengurangi
// risiko, bukan menghilangkannya.
// Baris server dijaga RLS owner_gid = identitas sesi Akun Kasol; gid selalu
// dibaca dari app_my_access sesi, tidak pernah dari input pengguna.
// Penjaga tidak menyinkronkan atas nama pemilik: baris pemilik memang tidak
// bisa dibaca sesi penjaga, dan status itu ditampilkan apa adanya di UI.
//
// Kegagalan jaringan tidak menghilangkan data lokal: sinkron berhenti,
// perubahan ditandai menunggu, lalu dicoba lagi saat masuk, saat data
// berubah, saat koneksi kembali, atau lewat tombol Sinkronkan sekarang.

import { kasolCekKatalogAkun, kasolMyAccess, kasolRest, KasolError } from "./akunKasol";
import { recomputeBill, type Bill, type KosState, type Payment } from "./model";

export type SyncPhase =
  | "idle" | "syncing" | "ok" | "pending" | "error"
  | "penjaga" | "penghuni" | "contoh" | "belum-masuk" | "kosong";

export type JenisKosongSinkron =
  | "belum-membership" | "owner-kosong" | "owner-katalog-saja"
  | "records-tanpa-properti" | "katalog-tidak-terbaca";

export interface KosongInfoSinkron {
  jenis: JenisKosongSinkron;
  /** Record hidup (bukan tombstone/isi saldo) yang terbaca di server. */
  recordsHidup: number;
  /** Baris katalog clients terbaca sesi ini; null = belum terbaca. */
  clients: number | null;
}

export interface SyncOutcome {
  ok: boolean;
  phase: SyncPhase;
  message: string;
  at: string | null;
  total: number;
  pushed: number;
  pulled: number;
  state: KosState | null;
  /** Tahap yang gagal (bahasa manusia) bila ok=false. */
  tahapGagal?: string;
  /** Klasifikasi layar kosong bila phase="kosong". */
  kosongInfo?: KosongInfoSinkron;
}

export interface SyncDeps {
  state: KosState | null;
  fotoUrls: Record<string, string>;
  /** Unggah foto hasil pull ke penyimpanan lokal, kembalikan blob key baru. */
  uploadFoto: (dataUrl: string) => Promise<string>;
  /** Terapkan state hasil gabungan ke database lokal (null = kosongkan). */
  applyState: (state: KosState | null) => Promise<boolean>;
}

interface SyncRecord {
  entity: string;
  id: string;
  unitId: string | null;
  data: Record<string, unknown>;
  updatedAt: string;
  deletedAt: string | null;
  hash: string;
  source: "local" | "server";
}

interface ServerRow {
  owner_gid: string;
  entity: string;
  record_id: string;
  unit_id: string | null;
  data: Record<string, unknown> | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

interface MetaRecord {
  hash: string;
  serverHash: string;
  at: string;
  deleted: boolean;
  pendingHash?: string;
  pendingAt?: string;
}
interface SyncMeta {
  records: Record<string, MetaRecord>;
  lastSyncAt: string | null;
  total: number;
  pending: boolean;
  unitId: string;
}

const META_PREFIX = "kamarkos-sync-v1-";
const SUPPRESS_PREFIX = "kamarkos-sync-ganti-";
const EPOCH = "1970-01-01T00:00:00.000Z";
const FOTO_FIELD: Record<string, string> = {
  pengaturan: "qrisImageKey",
  pembayaran: "buktiKey",
  tiket: "fotoKey",
  meteran: "fotoKey",
  // QA-41: foto refund deposit ikut sinkron lewat field sewa.
  sewa: "refundFotoKey",
};

const keyOf = (entity: string, id: string) => `${entity}:${id}`;
const nowIso = () => new Date().toISOString();

/** Toleransi selisih jam wajar antarperangkat (5 menit). */
export const TOLERANSI_JAM_SINKRON_MS = 5 * 60 * 1000;

/**
 * Jepit cap waktu sinkron yang jauh di masa depan ke sekarang
 * (QA-21): jam perangkat yang miring maju tidak boleh membuat
 * record-nya selalu menang LWW melawan edit sah berikutnya.
 * Cap waktu dalam toleransi dibiarkan; yang tidak terbaca diganti
 * sekarang supaya perbandingan string tetap masuk akal. Fungsi
 * murni — bisa diuji tanpa server.
 */
export function jepitWaktuSinkron(
  iso: string,
  sekarangMs: number = Date.now(),
  toleransiMs: number = TOLERANSI_JAM_SINKRON_MS,
): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return new Date(sekarangMs).toISOString();
  return t > sekarangMs + toleransiMs ? new Date(sekarangMs).toISOString() : iso;
}

/** Bentuk record minimal untuk normalisasi status (subset SyncRecord). */
export interface RecordSinkronMinimal {
  entity: string;
  id: string;
  data: Record<string, unknown>;
  deletedAt: string | null;
}

/**
 * Normalisasi status tagihan dari pembayaran pada kumpulan record
 * hasil gabungan (QA-21): status selalu turunan pembayaran nyata —
 * lunas hanya bila pembayaran diterima menutup total, persis aturan
 * recomputeBill model.ts (satu logika, bukan salinan baru; fungsi
 * ini hanya jembatan record<->state dan murni supaya bisa diuji
 * pembanding melawan p1 klien/server, QA-28). Record tombstone dan
 * entity lain tidak disentuh; tagihan yang statusnya sudah benar
 * dikembalikan apa adanya (referensi sama).
 */
export function normalisasiStatusRecordTagihan<T extends RecordSinkronMinimal>(
  records: readonly T[],
): T[] {
  const payments = records
    .filter((r) => r.entity === "pembayaran" && !r.deletedAt)
    .map((r) => r.data as unknown as Payment);
  const state = { payments } as unknown as KosState;
  return records.map((r) => {
    if (r.entity !== "tagihan" || r.deletedAt) return r;
    const bill = r.data as unknown as Bill;
    if (typeof bill.total !== "number" || !Number.isFinite(bill.total)) return r;
    const status = recomputeBill(state, bill).status;
    return status === bill.status ? r : { ...r, data: { ...r.data, status } };
  });
}

function stable(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj).sort().map((k) => `${JSON.stringify(k)}:${stable(obj[k])}`).join(",")}}`;
}
function hashOf(data: Record<string, unknown>): string {
  const { fotoData: _foto, ...rest } = data;
  const text = stable(rest);
  let h1 = 5381;
  let h2 = 52711;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = ((h1 << 5) + h1 + c) >>> 0;
    h2 = ((h2 << 5) + h2) ^ c;
    h2 >>>= 0;
  }
  return `${text.length.toString(36)}-${h1.toString(36)}-${h2.toString(36)}`;
}

/** Hash isi record (fotoData dikecualikan) — sama persis hash sinkron. */
export const hashDataSinkron = hashOf;

export interface BarisRecordServer {
  entity: string;
  record_id: string;
  data: Record<string, unknown> | null;
  deleted_at: string | null;
}

export interface HasilVerifikasiRecords {
  ok: boolean;
  /** Jumlah record yang diharapkan dari state. */
  diharapkan: number;
  /** Jumlah record hidup di server (di luar isi saldo). */
  diServer: number;
  hilang: number;
  bedaIsi: number;
  ekstra: number;
  pesan: string;
}

/**
 * Verifikasi tertulis records (murni, bisa diuji): himpunan
 * entity/record_id hidup di server harus PERSIS himpunan
 * stateToRecords(state) dan hash data tiap record harus sama.
 * Tombstone dan record isi saldo bukan data kos, dikecualikan.
 * Ekstra hidup di server = gagal juga: state yang dinyatakan siap
 * harus sama dengan yang benar-benar tertulis, bukan sebagian.
 */
export function verifikasiRecordsTerhadapState(
  state: KosState,
  rows: readonly BarisRecordServer[],
): HasilVerifikasiRecords {
  const harap = new Map(stateToRecords(state).map((r) => [keyOf(r.entity, r.id), hashOf(r.data)]));
  const server = new Map<string, string>();
  for (const row of rows) {
    if (row.deleted_at) continue;
    if (row.entity === "isi_saldo" || row.entity === "isi_saldo_tes") continue;
    server.set(keyOf(row.entity, row.record_id), hashOf(row.data ?? {}));
  }
  let hilang = 0;
  let bedaIsi = 0;
  for (const [key, hash] of harap) {
    const ada = server.get(key);
    if (ada === undefined) hilang++;
    else if (ada !== hash) bedaIsi++;
  }
  let ekstra = 0;
  for (const key of server.keys()) if (!harap.has(key)) ekstra++;
  const ok = hilang === 0 && bedaIsi === 0 && ekstra === 0;
  return {
    ok, diharapkan: harap.size, diServer: server.size, hilang, bedaIsi, ekstra,
    pesan: ok
      ? `${harap.size} catatan terbaca balik dari server dan isinya sama persis.`
      : `Catatan di server belum sama dengan data ini: ${hilang} belum tertulis, ${bedaIsi} isinya beda, ${ekstra} catatan lain ikut terbaca (diharapkan ${harap.size}, terbaca ${server.size}).`,
  };
}

function loadMeta(gid: string): SyncMeta | null {
  try {
    const raw = localStorage.getItem(META_PREFIX + gid);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SyncMeta;
    return parsed && typeof parsed === "object" && parsed.records ? parsed : null;
  } catch {
    return null;
  }
}
function saveMeta(gid: string, meta: SyncMeta): void {
  try {
    localStorage.setItem(META_PREFIX + gid, JSON.stringify(meta));
  } catch { /* penyimpanan penuh: sinkron berikutnya mengulang dari server */ }
}
function isSuppressed(gid: string): boolean {
  try { return localStorage.getItem(SUPPRESS_PREFIX + gid) === "1"; } catch { return false; }
}
/** Tandai: kos lokal ini menggantikan kos cloud lama (hapus/buat baru/impor). */
export function kasolSyncMarkReplace(gid: string | null | undefined): void {
  if (!gid) return;
  try { localStorage.setItem(SUPPRESS_PREFIX + gid, "1"); } catch { /* abaikan */ }
}
function clearSuppress(gid: string): void {
  try { localStorage.removeItem(SUPPRESS_PREFIX + gid); } catch { /* abaikan */ }
}

export function kasolSyncStatus(gid: string | null | undefined): { at: string | null; total: number; pending: boolean } {
  if (!gid) return { at: null, total: 0, pending: false };
  const meta = loadMeta(gid);
  return { at: meta?.lastSyncAt ?? null, total: meta?.total ?? 0, pending: meta?.pending ?? false };
}

// ---------------------------------------------------------- state -> record
type RawRecord = { entity: string; id: string; data: Record<string, unknown> };

export function stateToRecords(state: KosState): RawRecord[] {
  const unitId = state.kos.unitId || "properti-utama";
  const out: RawRecord[] = [];
  const push = (entity: string, id: string, data: Record<string, unknown>, urutan: number) =>
    out.push({ entity, id, data: { ...data, _urutan: urutan } });

  push("properti", unitId, {
    id: unitId, unitId: state.kos.unitId,
    nama: state.kos.nama, alamat: state.kos.alamat,
    provinsi: state.kos.provinsi, kabkota: state.kos.kabkota,
    kecamatan: state.kos.kecamatan, desa: state.kos.desa,
    provinsiId: state.kos.provinsiId, kabkotaId: state.kos.kabkotaId,
    kecamatanId: state.kos.kecamatanId, desaId: state.kos.desaId,
    pemilik: state.kos.pemilik,
    penjaga: state.kos.penjaga, waPemilik: state.kos.waPemilik, waPenjaga: state.kos.waPenjaga,
  }, 0);
  push("pengaturan", "pengaturan-utama", {
    id: "pengaturan-utama",
    bank: state.kos.bank, rekening: state.kos.rekening, atasNama: state.kos.atasNama,
    qrisNote: state.kos.qrisNote, qrisImageKey: state.kos.qrisImageKey,
    tarifListrik: state.kos.tarifListrik,
    tarifAir: state.kos.tarifAir, waMode: state.kos.waMode,
    period: state.period,
  }, 0);
  state.rooms.forEach((r, i) => push("kamar", r.id, { ...r }, i));
  state.tenants.forEach((t, i) => {
    push("penghuni", t.id, { id: t.id, nama: t.nama, wa: t.wa, ktp: t.ktp }, i);
    push("sewa", `sewa-${t.id}`, {
      id: `sewa-${t.id}`, tenantId: t.id, roomId: t.roomId, masuk: t.masuk,
      jatuhTempoHari: t.jatuhTempoHari, deposit: t.deposit, orang: t.orang,
      aktif: t.aktif, keluarPada: t.keluarPada, catatanKeluar: t.catatanKeluar,
      // QA-41: ikatan akun penghuni + rincian refund deposit satu
      // sumber ikut sinkron, tidak hilang di perangkat lain.
      akunGid: t.akunGid ?? null,
      refundDeposit: t.refundDeposit ?? null,
      refundFotoKey: t.refundDeposit?.fotoKey ?? null,
    }, i);
    push("kredit", `kredit-${t.id}`, { id: `kredit-${t.id}`, tenantId: t.id, jumlah: t.kredit }, i);
  });
  state.bills.forEach((b, i) => push("tagihan", b.id, { ...b, komponen: { ...b.komponen } }, i));
  state.payments.forEach((p, i) => push("pembayaran", p.id, { ...p }, i));
  state.meters.forEach((m, i) => push("meteran", m.id, { ...m }, i));
  state.tickets.forEach((t, i) => push("tiket", t.id, { ...t }, i));
  state.expenses.forEach((e, i) => push("pengeluaran", e.id, { ...e }, i));
  state.history.forEach((h, i) => push("ringkasan", `ringkasan-${h.period}`, { id: `ringkasan-${h.period}`, ...h }, i));
  state.activity.forEach((a, i) => push("log", a.id, { ...a }, i));
  return out;
}

// ---------------------------------------------------------- record -> state
export function recordsToState(
  merged: Map<string, SyncRecord>,
  fallbackToday: string,
): KosState | null {
  const alive = [...merged.values()].filter((r) => !r.deletedAt);
  const byEntity = (entity: string) =>
    alive.filter((r) => r.entity === entity)
      .sort((a, b) =>
        (Number(a.data._urutan ?? 0) - Number(b.data._urutan ?? 0)) ||
        a.id.localeCompare(b.id));
  const properti = byEntity("properti")[0];
  if (!properti) return null;
  const p = properti.data;
  const s = byEntity("pengaturan")[0]?.data ?? {};
  const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
  const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
  const strip = (data: Record<string, unknown>) => {
    const { _urutan: _u, fotoData: _f, ...rest } = data;
    return rest;
  };

  const sewaByTenant = new Map(byEntity("sewa").map((r) => [str(r.data.tenantId), r.data]));
  const kreditByTenant = new Map(byEntity("kredit").map((r) => [str(r.data.tenantId), num(r.data.jumlah)]));

  return {
    version: 2,
    today: fallbackToday,
    period: str(s.period, fallbackToday.slice(0, 7)),
    contoh: false,
    kos: {
      unitId: str(p.unitId),
      nama: str(p.nama), alamat: str(p.alamat),
      provinsi: str(p.provinsi), kabkota: str(p.kabkota),
      kecamatan: str(p.kecamatan), desa: str(p.desa),
      provinsiId: str(p.provinsiId), kabkotaId: str(p.kabkotaId),
      kecamatanId: str(p.kecamatanId), desaId: str(p.desaId),
      pemilik: str(p.pemilik),
      penjaga: str(p.penjaga), waPemilik: str(p.waPemilik), waPenjaga: str(p.waPenjaga),
      bank: str(s.bank), rekening: str(s.rekening), atasNama: str(s.atasNama),
      qrisNote: str(s.qrisNote),
      qrisImageKey: typeof s.qrisImageKey === "string" && s.qrisImageKey ? s.qrisImageKey : null,
      tarifListrik: num(s.tarifListrik), tarifAir: num(s.tarifAir),
      waMode: "semi",
    },
    rooms: byEntity("kamar").map((r) => strip(r.data)) as unknown as KosState["rooms"],
    tenants: byEntity("penghuni").flatMap((r) => {
      const sewa = sewaByTenant.get(r.id);
      if (!sewa) return [];
      return [{
        id: r.id, roomId: str(sewa.roomId), nama: str(r.data.nama), wa: str(r.data.wa),
        masuk: str(sewa.masuk), jatuhTempoHari: num(sewa.jatuhTempoHari, 5),
        deposit: num(sewa.deposit), orang: num(sewa.orang, 1),
        aktif: sewa.aktif === true,
        keluarPada: typeof sewa.keluarPada === "string" && sewa.keluarPada ? sewa.keluarPada : null,
        ktp: str(r.data.ktp), kredit: kreditByTenant.get(r.id) ?? 0,
        catatanKeluar: str(sewa.catatanKeluar),
        akunGid: typeof sewa.akunGid === "string" && sewa.akunGid ? sewa.akunGid : undefined,
        refundDeposit: sewa.refundDeposit && typeof sewa.refundDeposit === "object"
          ? (sewa.refundDeposit as KosState["tenants"][number]["refundDeposit"])
          : undefined,
      }];
    }),
    bills: byEntity("tagihan").map((r) => strip(r.data)) as unknown as KosState["bills"],
    payments: byEntity("pembayaran").map((r) => strip(r.data)) as unknown as KosState["payments"],
    tickets: byEntity("tiket").map((r) => strip(r.data)) as unknown as KosState["tickets"],
    meters: byEntity("meteran").map((r) => strip(r.data)) as unknown as KosState["meters"],
    expenses: byEntity("pengeluaran").map((r) => strip(r.data)) as unknown as KosState["expenses"],
    history: byEntity("ringkasan").map((r) => {
      const { id: _id, ...rest } = strip(r.data);
      return rest;
    }) as unknown as KosState["history"],
    activity: byEntity("log").map((r) => strip(r.data)) as unknown as KosState["activity"],
  };
}

// ------------------------------------------------------------------- foto
async function fotoToDataUrl(url: string): Promise<string> {
  if (url.startsWith("data:")) return url;
  const res = await fetch(url);
  if (!res.ok) throw new Error("foto lokal tidak terbaca");
  const blob = await res.blob();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let base64 = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    base64 += chars[a >> 2];
    base64 += chars[((a & 3) << 4) | (b >> 4)];
    base64 += i + 1 < bytes.length ? chars[((b & 15) << 2) | (c >> 6)] : "=";
    base64 += i + 2 < bytes.length ? chars[c & 63] : "=";
  }
  return `data:${blob.type || "image/jpeg"};base64,${base64}`;
}

// ------------------------------------------------------------------- REST
async function pullRows(gid: string): Promise<ServerRow[]> {
  const rows: ServerRow[] = [];
  const page = 1000;
  for (let offset = 0; ; offset += page) {
    const batch = await kasolRest<ServerRow[]>(
      "GET",
      `kamarkos_records?owner_gid=eq.${encodeURIComponent(gid)}&select=owner_gid,entity,record_id,unit_id,data,deleted_at,created_at,updated_at&order=entity.asc,record_id.asc&limit=${page}&offset=${offset}`,
    );
    rows.push(...batch);
    if (batch.length < page) return rows;
  }
}

async function pushRows(gid: string, records: SyncRecord[]): Promise<number> {
  // Potong per ukuran payload: foto membuat baris besar, satu permintaan
  // raksasa mudah gagal di jaringan HP.
  // return=representation + hitung baris kembali: tulisan yang dibuang
  // RLS diam-diam (0/kurang baris kembali) adalah GAGAL, bukan sukses.
  let chunk: Record<string, unknown>[] = [];
  let size = 0;
  let tertulis = 0;
  const flush = async () => {
    if (!chunk.length) return;
    const dikirim = chunk;
    const kembali = await kasolRest<{ entity: string; record_id: string }[]>(
      "POST",
      "kamarkos_records?on_conflict=owner_gid,entity,record_id&select=entity,record_id",
      dikirim,
      "resolution=merge-duplicates,return=representation",
    );
    const kunciKembali = new Set(
      (Array.isArray(kembali) ? kembali : []).map((r) => keyOf(r.entity, r.record_id)),
    );
    const kurang = dikirim.filter(
      (r) => !kunciKembali.has(keyOf(String(r.entity), String(r.record_id))),
    ).length;
    if (!Array.isArray(kembali) || kembali.length !== dikirim.length || kurang > 0) {
      throw new KasolError(
        `Mengirim data kos ke server ditolak izin server (RLS): ${dikirim.length} catatan dikirim, hanya ${Array.isArray(kembali) ? kembali.length : 0} baris tertulis kembali.`,
        "42501", 403,
      );
    }
    tertulis += kembali.length;
    chunk = [];
    size = 0;
  };
  for (const r of records) {
    const row = {
      owner_gid: gid, entity: r.entity, record_id: r.id, unit_id: r.unitId,
      data: r.data,
      // Pagar terakhir QA-21: cap waktu masa depan tidak pernah
      // tertulis ke cloud apa pun jalur record-nya.
      deleted_at: r.deletedAt ? jepitWaktuSinkron(r.deletedAt) : null,
      updated_at: jepitWaktuSinkron(r.updatedAt),
    };
    const rowSize = JSON.stringify(row).length;
    if (chunk.length && size + rowSize > 800_000) await flush();
    chunk.push(row);
    size += rowSize;
  }
  await flush();
  return tertulis;
}

/**
 * Baca ulang records akun ini dari server dan verifikasi tertulis
 * terhadap state (himpunan + hash). Dipakai sebelum toast "siap"/
 * "tersimpan": sukses hanya sesudah bukti ini cocok.
 */
export async function kasolVerifikasiRecordsTertulis(
  state: KosState,
): Promise<HasilVerifikasiRecords> {
  const access = await kasolMyAccess();
  if (!access?.gid) {
    throw new KasolError("Masuk Akun Kasol dulu supaya catatan di server bisa diperiksa.", "not_signed_in");
  }
  const rows = await pullRows(access.gid);
  return verifikasiRecordsTerhadapState(state, rows);
}

/**
 * Hapus kos dari cloud saat pengguna menghapus semua data / membuat kos baru:
 * properti ditombstone supaya perangkat lain tidak menghidupkannya lagi,
 * dan sinkron berikutnya membersihkan sisa record unit lama.
 */
export async function kasolSyncDeleteWorkspace(unitId: string): Promise<boolean> {
  const access = await kasolMyAccess().catch(() => null);
  if (!access?.gid) return false;
  kasolSyncMarkReplace(access.gid);
  const at = nowIso();
  const tombstone = (entity: string, id: string): SyncRecord => ({
    entity, id, unitId: unitId || null, data: { id }, updatedAt: at,
    deletedAt: at, hash: hashOf({ id }), source: "local",
  });
  try {
    await pushRows(access.gid, [
      tombstone("properti", unitId || "properti-utama"),
      tombstone("pengaturan", "pengaturan-utama"),
    ]);
    const meta = loadMeta(access.gid);
    if (meta) saveMeta(access.gid, { ...meta, pending: true });
    return true;
  } catch {
    const meta = loadMeta(access.gid);
    if (meta) saveMeta(access.gid, { ...meta, pending: true });
    return false;
  }
}

// ------------------------------------------------------------------ sinkron
export async function kasolSyncNow(deps: SyncDeps): Promise<SyncOutcome> {
  let tahap = "memeriksa Akun Kasol";
  const fail = (phase: SyncPhase, message: string, gid?: string): SyncOutcome => {
    const status = gid ? kasolSyncStatus(gid) : { at: null, total: 0, pending: true };
    return {
      ok: false, phase, message, at: status.at, total: status.total,
      pushed: 0, pulled: 0, state: deps.state, tahapGagal: tahap,
    };
  };

  let access;
  try {
    access = await kasolMyAccess();
  } catch {
    return fail("pending", "Belum bisa menghubungi layanan Kasol. Data di perangkat ini aman, sinkron dicoba lagi otomatis.");
  }
  if (!access?.gid) return fail("belum-masuk", "Masuk Akun Kasol dulu supaya data kos tersinkron ke akunmu.");
  const gid = access.gid;
  if (access.kosRole === "penjaga") {
    return fail("penjaga", "Sinkron cloud berjalan dari akun pemilik. Data yang kamu catat tersimpan di perangkat ini; pemilik yang menyinkronkannya ke akunnya.", gid);
  }

  const meta = loadMeta(gid);
  const suppress = isSuppressed(gid);
  const localState = deps.state && !deps.state.contoh ? deps.state : null;
  const localContoh = Boolean(deps.state?.contoh);
  let candidateMeta: SyncMeta | null = null;

  try {
    tahap = "membaca data kos di server";
    const serverRows = await pullRows(gid);
    const server = new Map<string, SyncRecord>();
    for (const row of serverRows) {
      // Pengajuan isi saldo bukan data kos: record-nya hanya untuk
      // verifikasi admin, tidak ikut gabung state dan tidak boleh
      // ditombstone sinkron berikutnya karena tidak ada di state lokal.
      if (row.entity === "isi_saldo" || row.entity === "isi_saldo_tes") continue;
      const data = row.data ?? {};
      server.set(keyOf(row.entity, row.record_id), {
        entity: row.entity, id: row.record_id, unitId: row.unit_id, data,
        // Jam perangkat lain yang miring maju dijepit di pintu masuk
        // gabungan (QA-21), termasuk tombstone-nya.
        updatedAt: jepitWaktuSinkron(row.updated_at),
        deletedAt: row.deleted_at ? jepitWaktuSinkron(row.deleted_at) : null,
        hash: hashOf(data), source: "server",
      });
    }
    const serverProperti = [...server.values()]
      .filter((r) => r.entity === "properti" && !r.deletedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    const serverUnit = serverProperti
      ? (typeof serverProperti.data.unitId === "string" && serverProperti.data.unitId
        ? serverProperti.data.unitId : serverProperti.unitId ?? "")
      : "";
    const localUnit = localState?.kos.unitId ?? "";

    // Kos dihapus dari perangkat lain: properti tombstone lebih baru dari
    // properti lokal dan tidak ada properti hidup di server.
    const localRaw = localState ? stateToRecords(localState) : [];
    const localHash = new Map(localRaw.map((r) => [keyOf(r.entity, r.id), hashOf(r.data)]));
    const localAt = (key: string, hash: string): string => {
      const m = meta?.records[key];
      // Meta lama bisa menyimpan cap waktu masa depan dari jam yang
      // dulu miring: jepit juga di sini (QA-21). EPOCH tetap EPOCH.
      if (m && m.hash === hash) return jepitWaktuSinkron(m.at);
      if (m?.pendingHash === hash && m.pendingAt) return jepitWaktuSinkron(m.pendingAt);
      const srv = server.get(key);
      if (!m && srv && srv.hash === hash) return srv.updatedAt;
      // Perangkat ini belum pernah sinkron dan server sudah punya record
      // yang sama dengan isi beda: isi server yang menang, lokal hanya
      // menyumbang record yang belum ada di server.
      if (!meta && srv && serverProperti) return EPOCH;
      return nowIso();
    };

    const propertiKey = localState ? keyOf("properti", localUnit || "properti-utama") : "";
    const propertiTombstone = [...server.values()]
      .filter((r) => r.entity === "properti" && r.deletedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (
      localState && !suppress && !serverProperti && propertiTombstone &&
      propertiTombstone.updatedAt > localAt(propertiKey, localHash.get(propertiKey) ?? "")
    ) {
      tahap = "mengosongkan data di perangkat ini";
      const applied = await deps.applyState(null);
      if (!applied) throw new Error("Data lokal belum bisa dikosongkan.");
      const records: Record<string, MetaRecord> = {};
      for (const [key, r] of server) {
        records[key] = { hash: r.hash, serverHash: r.hash, at: r.updatedAt, deleted: Boolean(r.deletedAt) };
      }
      saveMeta(gid, { records, lastSyncAt: nowIso(), total: 0, pending: false, unitId: "" });
      return {
        ok: true, phase: "kosong", at: nowIso(), total: 0, pushed: 0,
        pulled: server.size, state: null,
        message: "Kos ini sudah dihapus dari perangkat lain, jadi data di perangkat ini ikut dikosongkan.",
      };
    }

    // Beda unit: dua kos berbeda di satu akun. Yang menang satu workspace
    // utuh, bukan campur record dua kos.
    let serverWinsWorkspace = false;
    let localWinsWorkspace = false;
    if (localState && serverProperti && localUnit && serverUnit && localUnit !== serverUnit) {
      const localPropertiAt = localAt(propertiKey, localHash.get(propertiKey) ?? "");
      if (suppress || (meta && localPropertiAt > serverProperti.updatedAt)) localWinsWorkspace = true;
      else serverWinsWorkspace = true;
    }
    if (!localState && serverProperti) serverWinsWorkspace = true;
    if (suppress && localState) localWinsWorkspace = true;

    const merged = new Map<string, SyncRecord>();
    const pushList: SyncRecord[] = [];
    let pulled = 0;

    if (serverWinsWorkspace) {
      for (const [key, r] of server) {
        if (r.unitId && serverUnit && r.unitId !== serverUnit && !r.deletedAt) continue;
        merged.set(key, r);
        if (!r.deletedAt && localHash.get(key) !== r.hash) pulled++;
      }
    } else {
      // Record lokal (atau kosong bila contoh/belum ada kos: contoh tidak
      // pernah didorong ke cloud, server yang mengisi perangkat ini).
      const local = new Map<string, SyncRecord>();
      for (const raw of localRaw) {
        const key = keyOf(raw.entity, raw.id);
        const hash = localHash.get(key) ?? hashOf(raw.data);
        local.set(key, {
          entity: raw.entity, id: raw.id, unitId: localUnit || null, data: raw.data,
          updatedAt: localAt(key, hash), deletedAt: null, hash, source: "local",
        });
      }
      // Tombstone lokal: record yang dulu tersinkron, sekarang hilang lokal.
      if (meta) {
        for (const [key, m] of Object.entries(meta.records)) {
          if (local.has(key) || m.deleted) continue;
          const [entity = "", ...rest] = key.split(":");
          const id = rest.join(":");
          const at = m.pendingHash === `hapus:${key}` && m.pendingAt
            ? jepitWaktuSinkron(m.pendingAt) : nowIso();
          local.set(key, {
            entity, id, unitId: meta.unitId || localUnit || null,
            data: { id }, updatedAt: at, deletedAt: at,
            hash: hashOf({ id }), source: "local",
          });
        }
      }

      const keys = new Set([...local.keys(), ...server.keys()]);
      for (const key of keys) {
        const loc = local.get(key);
        const srv = server.get(key);
        // Sisa unit lama saat kos diganti: tombstone, jangan digabung.
        if (localWinsWorkspace && srv && !loc && srv.unitId && localUnit && srv.unitId !== localUnit) {
          if (!srv.deletedAt) {
            const at = nowIso();
            const tomb: SyncRecord = { ...srv, data: { id: srv.id }, updatedAt: at, deletedAt: at, hash: hashOf({ id: srv.id }), source: "local" };
            merged.set(key, tomb);
            pushList.push(tomb);
          } else {
            merged.set(key, srv);
          }
          continue;
        }
        if (loc && srv) {
          const m = meta?.records[key];
          if (m && loc.hash === m.hash && srv.hash === m.serverHash && !loc.deletedAt && !srv.deletedAt) {
            merged.set(key, { ...loc, updatedAt: m.at });
          } else if (loc.updatedAt > srv.updatedAt) {
            merged.set(key, loc);
            pushList.push(loc);
          } else {
            merged.set(key, srv);
            if (!srv.deletedAt && loc.hash !== srv.hash) pulled++;
            if (srv.deletedAt && !loc.deletedAt) pulled++;
          }
        } else if (loc) {
          merged.set(key, loc);
          pushList.push(loc);
        } else if (srv) {
          merged.set(key, srv);
          if (!srv.deletedAt) pulled++;
        }
      }
    }

    // Normalisasi status tagihan hasil gabungan SEBELUM push (QA-21):
    // status lunas tanpa pembayaran diterima tidak boleh ter-push,
    // dan record cloud lama yang statusnya tidak sesuai pembayaran
    // disembuhkan lewat push koreksi pada sinkron ini juga.
    // updatedAt koreksi dipertahankan: ini perbaikan turunan, bukan
    // edit pengguna baru.
    for (const record of normalisasiStatusRecordTagihan([...merged.values()])) {
      const key = keyOf(record.entity, record.id);
      const sebelum = merged.get(key);
      if (!sebelum || sebelum === record) continue;
      const terkoreksi: SyncRecord = { ...record, hash: hashOf(record.data) };
      merged.set(key, terkoreksi);
      const idx = pushList.findIndex((r) => keyOf(r.entity, r.id) === key);
      if (idx >= 0) pushList[idx] = terkoreksi;
      else if (server.get(key)?.hash !== terkoreksi.hash) pushList.push(terkoreksi);
    }

    // Foto: record lokal yang didorong membawa foto sebagai data URL;
    // record dari server yang fotonya belum ada lokal diunggah ke blob lokal.
    for (const record of pushList) {
      const field = FOTO_FIELD[record.entity];
      if (!field || record.deletedAt) continue;
      const fotoKey = record.data[field];
      if (typeof fotoKey !== "string" || !fotoKey) continue;
      const url = deps.fotoUrls[fotoKey];
      if (url) {
        record.data = { ...record.data, fotoData: await fotoToDataUrl(url) };
      } else {
        const srv = server.get(keyOf(record.entity, record.id));
        if (srv && srv.data[field] === fotoKey && typeof srv.data.fotoData === "string") {
          record.data = { ...record.data, fotoData: srv.data.fotoData };
        } else {
          throw new Error("Foto di perangkat ini belum terbaca, sinkron ditunda supaya foto tidak hilang.");
        }
      }
    }

    const today = localState?.today ?? new Date().toLocaleDateString("en-CA");
    let composed = recordsToState(merged, today);
    if (composed) {
      // Unggah foto dari server yang belum ada di penyimpanan lokal.
      const remap = new Map<string, string>();
      for (const record of merged.values()) {
        const field = FOTO_FIELD[record.entity];
        if (!field || record.deletedAt) continue;
        const fotoKey = record.data[field];
        const fotoData = record.data.fotoData;
        if (typeof fotoKey !== "string" || !fotoKey) continue;
        if (deps.fotoUrls[fotoKey] || remap.has(fotoKey)) continue;
        if (typeof fotoData === "string" && fotoData.startsWith("data:image/")) {
          remap.set(fotoKey, await deps.uploadFoto(fotoData));
        }
      }
      if (remap.size) {
        const swap = (key: string | null) => (key ? remap.get(key) ?? key : key);
        composed = {
          ...composed,
          kos: { ...composed.kos, qrisImageKey: swap(composed.kos.qrisImageKey) },
          payments: composed.payments.map((p) => ({ ...p, buktiKey: swap(p.buktiKey) })),
          tickets: composed.tickets.map((t) => ({ ...t, fotoKey: swap(t.fotoKey) })),
          meters: composed.meters.map((m) => ({ ...m, fotoKey: swap(m.fotoKey) })),
          tenants: composed.tenants.map((t) => t.refundDeposit?.fotoKey
            ? { ...t, refundDeposit: { ...t.refundDeposit, fotoKey: swap(t.refundDeposit.fotoKey) } }
            : t),
        };
      }
    }

    const aliveTotal = [...merged.values()].filter((r) => !r.deletedAt).length;
    const at = nowIso();

    // Meta akhir dihitung dari representasi lokal sesudah gabung, supaya
    // sinkron berikutnya tahu persis mana yang berubah di perangkat ini.
    const finalLocalHash = new Map<string, string>();
    if (composed) {
      for (const raw of stateToRecords(composed)) {
        finalLocalHash.set(keyOf(raw.entity, raw.id), hashOf(raw.data));
      }
    }
    const records: Record<string, MetaRecord> = {};
    for (const [key, r] of merged) {
      records[key] = {
        hash: finalLocalHash.get(key) ?? r.hash,
        serverHash: r.hash,
        at: r.updatedAt,
        deleted: Boolean(r.deletedAt),
      };
    }
    candidateMeta = {
      records, lastSyncAt: meta?.lastSyncAt ?? null, total: aliveTotal,
      pending: true, unitId: composed?.kos.unitId ?? localUnit,
    };

    const localComparable = localState
      ? stable({ ...localState, today: "", contoh: false })
      : "";
    const composedComparable = composed
      ? stable({ ...composed, today: "", contoh: false })
      : "";
    if (composed && (localContoh || !localState || composedComparable !== localComparable)) {
      tahap = "menyimpan data hasil sinkron di perangkat ini";
      const applied = await deps.applyState(composed);
      if (!applied) throw new Error("Data hasil sinkron belum bisa disimpan di perangkat ini.");
    }

    if (pushList.length) {
      tahap = "mengirim data kos ke server";
      await pushRows(gid, pushList);
    }

    saveMeta(gid, { ...candidateMeta, lastSyncAt: at, pending: false });
    if (localWinsWorkspace || suppress) clearSuppress(gid);

    // Layar kosong dibedakan dari bukti server, bukan form polos:
    // belum membership / owner tapi records+katalog kosong / katalog
    // ada tapi records kosong / records ada tanpa properti hidup.
    let kosongInfo: KosongInfoSinkron | undefined;
    if (!composed) {
      const recordsHidup = [...merged.values()].filter((r) => !r.deletedAt).length;
      const adaPropertiHidup = [...merged.values()]
        .some((r) => r.entity === "properti" && !r.deletedAt);
      if (recordsHidup > 0 && !adaPropertiHidup) {
        kosongInfo = { jenis: "records-tanpa-properti", recordsHidup, clients: null };
      } else if (access.kosRole !== "pemilik") {
        kosongInfo = { jenis: "belum-membership", recordsHidup, clients: null };
      } else {
        tahap = "memeriksa katalog kos di server";
        const katalog = await kasolCekKatalogAkun();
        kosongInfo = !katalog.terbaca
          ? { jenis: "katalog-tidak-terbaca", recordsHidup, clients: null }
          : (katalog.jumlah ?? 0) > 0
            ? { jenis: "owner-katalog-saja", recordsHidup, clients: katalog.jumlah }
            : { jenis: "owner-kosong", recordsHidup, clients: 0 };
      }
    }

    return {
      ok: true, phase: composed ? "ok" : "kosong", at, total: aliveTotal,
      pushed: pushList.length, pulled, state: composed, kosongInfo,
      message: composed
        ? `Data kos tersimpan di Akun Kasol (${aliveTotal} catatan). Masuk dengan akun yang sama di perangkat lain untuk melihat data yang sama.`
        : kosongInfo?.jenis === "owner-kosong"
          ? "Akun ini tercatat sebagai pemilik, tapi data kos dan katalognya kosong di server. Jangan buat kos baru dulu kalau kamu pernah membuatnya di perangkat lain — periksa ulang, atau masuk dengan akun yang sama seperti saat membuat."
          : kosongInfo?.jenis === "owner-katalog-saja"
            ? "Katalog kos akun ini ada di server, tapi catatan kosnya kosong. Jangan buat kos baru dulu — periksa ulang, datanya mungkin belum tersinkron dari perangkat lain."
            : kosongInfo?.jenis === "records-tanpa-properti"
              ? "Ada catatan kos di server, tapi properti kosnya tidak terbaca hidup. Jangan buat kos baru dulu — periksa ulang supaya data lama tidak tertimpa."
              : kosongInfo?.jenis === "katalog-tidak-terbaca"
                ? "Catatan kos di server kosong, tapi katalog kos belum terbaca. Periksa ulang sebelum membuat kos baru."
                : "Belum ada data kos di Akun Kasol ini. Buat kosmu, nanti datanya tersinkron otomatis.",
    };
  } catch (err) {
    // Antrekan: catat perubahan lokal yang menunggu beserta waktu ubahnya,
    // supaya percobaan berikutnya memakai urutan waktu yang sama.
    if (candidateMeta) {
      saveMeta(gid, candidateMeta);
    } else if (meta) {
      saveMeta(gid, { ...meta, pending: true });
    } else if (localState) {
      const records: Record<string, MetaRecord> = {};
      for (const raw of stateToRecords(localState)) {
        const key = keyOf(raw.entity, raw.id);
        const hash = hashOf(raw.data);
        records[key] = {
          hash: "", serverHash: "", at: EPOCH, deleted: false,
          pendingHash: hash, pendingAt: nowIso(),
        };
      }
      saveMeta(gid, { records, lastSyncAt: null, total: 0, pending: true, unitId: localState.kos.unitId });
    }
    // Hanya pesan yang memang bahasa manusia yang diteruskan:
    // KasolError (sudah dibersihkan di akunKasol) dan pesan pagar
    // sinkron sendiri. Sisanya detail console saja (QA-31).
    const pesanSendiri = err instanceof Error && (
      err.message.startsWith("Foto di perangkat ini") ||
      err.message.startsWith("Data hasil sinkron") ||
      err.message.startsWith("Data lokal belum bisa")
    ) ? err.message : null;
    if (!(err instanceof KasolError) && !pesanSendiri) {
      console.error("[KamarKos] sinkron gagal", { pesan: err instanceof Error ? err.message : String(err) });
    }
    const sebab = err instanceof KasolError && err.code === "network"
      ? "Koneksi terputus."
      : err instanceof KasolError
        ? err.message
        : pesanSendiri ?? "Sinkron belum berhasil.";
    const message =
      `Gagal pada tahap ${tahap}: ${sebab} Data di perangkat ini aman, sinkron dicoba lagi otomatis — atau tekan Sinkronkan sekarang.`;
    return fail("pending", message, gid);
  }
}
