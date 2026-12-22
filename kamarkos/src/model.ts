// Model data KamarKos (client). Semua angka layar diturunkan dari state ini.
import { barisNominalWa } from "./p1";

export type Role = "pemilik" | "penjaga" | "penghuni";
export type BillStatus = "belum" | "menunggu" | "perluDicek" | "sebagian" | "lunas";
export type PayStatus = "menunggu" | "perluDicek" | "diterima" | "ditolak";
export type TicketStatus = "baru" | "dikerjakan" | "selesai";

export interface KosInfo {
  /** Identitas stabil properti di katalog KamarKos (clients.unit_id). */
  unitId: string;
  nama: string;
  alamat: string;
  provinsi: string;
  kabkota: string;
  kecamatan: string;
  desa: string;
  /** Id wilayah emsifa (api-wilayah-indonesia) pasangan nama di atas. */
  provinsiId: string;
  kabkotaId: string;
  kecamatanId: string;
  desaId: string;
  pemilik: string;
  penjaga: string;
  waPemilik: string;
  waPenjaga: string;
  bank: string;
  rekening: string;
  atasNama: string;
  qrisNote: string;
  /** Blob key gambar QRIS kos unggahan pemilik; tampil di tagihan penghuni. */
  qrisImageKey: string | null;
  tarifListrik: number;
  tarifAir: number;
  waMode: "semi";
}
export interface Room {
  id: string;
  nama: string;
  harga: number;
  tarifTambahan: number;
  fasilitas: string;
  archived?: boolean;
}
export interface Tenant {
  id: string;
  roomId: string;
  nama: string;
  wa: string;
  masuk: string;
  jatuhTempoHari: number;
  deposit: number;
  orang: number;
  aktif: boolean;
  keluarPada: string | null;
  ktp: string;
  kredit: number;
  catatanKeluar: string;
  /** Ikatan Akun Kasol penghuni (gid) sesudah WA cocok pertama kali. */
  akunGid?: string;
  /** Rincian refund deposit saat keluar (transparan, terlihat penghuni). */
  refundDeposit?: {
    deposit: number; potongan: number; alasan: string; fotoKey: string | null;
    tunggakan: number; kredit: number; sewaBelumTerpakai: number;
    refund: number; kelebihan: number; tanggal: string; oleh: string;
  };
}
export interface Bill {
  id: string;
  roomId: string;
  tenantId: string;
  period: string;
  komponen: { sewa: number; listrik: number; air: number; lain: number; kredit: number };
  lainLabel: string;
  kodeUnik: number;
  total: number;
  status: BillStatus;
  jatuhTempo: string;
  waSentAt: string | null;
}
export interface Payment {
  id: string;
  billId: string;
  roomId: string;
  tenantId: string;
  jumlah: number;
  metode: "transfer" | "tunai" | "qris";
  status: PayStatus;
  cocok: boolean;
  buktiKey: string | null;
  dicatatOleh: string;
  tanggal: string;
  catatan: string;
}
export interface Ticket {
  id: string;
  roomId: string;
  tenantId: string | null;
  kategori: string;
  judul: string;
  keterangan: string;
  status: TicketStatus;
  penanggungJawab: string;
  dibuat: string;
  selesaiPada: string | null;
  biaya: number;
  fotoKey: string | null;
}
export interface Meter {
  id: string;
  roomId: string;
  period: string;
  jenis: "listrik" | "air";
  awal: number;
  akhir: number;
  tarif: number;
  fotoKey: string | null;
  dicatatOleh: string;
  tanggal: string;
}
export interface Expense {
  id: string;
  tanggal: string;
  kategori: string;
  keterangan: string;
  jumlah: number;
  ticketId: string | null;
}
export interface KosState {
  version: number;
  today: string;
  period: string;
  contoh: boolean;
  kos: KosInfo;
  rooms: Room[];
  tenants: Tenant[];
  bills: Bill[];
  payments: Payment[];
  tickets: Ticket[];
  meters: Meter[];
  expenses: Expense[];
  history: { period: string; label: string; pemasukan: number; pengeluaran: number; okupansi: number }[];
  activity: { id: string; tanggal: string; teks: string; oleh: string }[];
}

export const rp = (n: number): string =>
  (n < 0 ? "-Rp" : "Rp") + Math.round(Math.abs(n)).toLocaleString("id-ID");
export const rpPlain = (n: number): string => n.toLocaleString("id-ID");

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const BULAN_SINGKAT = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

export function periodLabel(period: string): string {
  const [y = "2026", m = "1"] = period.split("-");
  return `${BULAN[Number(m) - 1] ?? ""} ${y}`;
}
export function periodShort(period: string): string {
  const [, m = "1"] = period.split("-");
  return BULAN_SINGKAT[Number(m) - 1] ?? "";
}
export function tgl(iso: string | null | undefined): string {
  if (!iso) return "-";
  const [y = "", m = "1", d = "1"] = iso.split("-");
  return `${Number(d)} ${BULAN_SINGKAT[Number(m) - 1] ?? ""} ${y}`;
}
export function daysBetween(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00`).getTime();
  const b = new Date(`${toIso}T00:00:00`).getTime();
  return Math.round((b - a) / 86400000);
}
export function nextPeriod(period: string): string {
  const [y = 2026, m = 1] = period.split("-").map(Number);
  const nm = m === 12 ? 1 : m + 1;
  const ny = m === 12 ? y + 1 : y;
  return `${ny}-${String(nm).padStart(2, "0")}`;
}
export const uid = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function activeTenant(state: KosState, roomId: string): Tenant | undefined {
  return state.tenants.find((t) => t.roomId === roomId && t.aktif);
}
export function roomOf(state: KosState, roomId: string): Room | undefined {
  return state.rooms.find((r) => r.id === roomId);
}
export function tenantOf(state: KosState, tenantId: string): Tenant | undefined {
  return state.tenants.find((t) => t.id === tenantId);
}
export function billOf(state: KosState, roomId: string, period = state.period): Bill | undefined {
  return state.bills.find((b) => b.roomId === roomId && b.period === period);
}
export function paidOf(state: KosState, billId: string): number {
  return state.payments
    .filter((p) => p.billId === billId && p.status === "diterima")
    .reduce((sum, p) => sum + p.jumlah, 0);
}
export function sisaOf(state: KosState, bill: Bill): number {
  return Math.max(0, bill.total - paidOf(state, bill.id));
}
export function isTelat(state: KosState, bill: Bill): boolean {
  return (bill.status === "belum" || bill.status === "sebagian") && bill.jatuhTempo < state.today;
}
export type RoomStatus = "kosong" | "lunas" | "menunggu" | "perluDicek" | "sebagian" | "belum" | "telat" | "akanKeluar";
export function roomStatus(state: KosState, room: Room): RoomStatus {
  if (room.archived) return "kosong";
  const tenant = activeTenant(state, room.id);
  if (!tenant) return "kosong";
  const bill = billOf(state, room.id);
  if (tenant.keluarPada && bill?.status === "lunas") return "akanKeluar";
  if (!bill) return "belum";
  if (isTelat(state, bill)) return "telat";
  return bill.status;
}
export const ROOM_STATUS_LABEL: Record<RoomStatus, string> = {
  kosong: "Kosong",
  lunas: "Lunas",
  menunggu: "Menunggu konfirmasi",
  perluDicek: "Perlu dicek",
  sebagian: "Bayar sebagian",
  belum: "Belum bayar",
  telat: "Telat",
  akanKeluar: "Akan keluar",
};
export const BILL_STATUS_LABEL: Record<BillStatus, string> = {
  belum: "Belum bayar",
  menunggu: "Menunggu konfirmasi",
  perluDicek: "Perlu dicek",
  sebagian: "Bayar sebagian",
  lunas: "Lunas",
};

/** Hitung ulang status tagihan dari pembayaran yang ada. */
export function recomputeBill(state: KosState, bill: Bill): Bill {
  const paid = paidOf(state, bill.id);
  const pending = state.payments.filter(
    (p) => p.billId === bill.id && (p.status === "menunggu" || p.status === "perluDicek"),
  );
  let status: BillStatus;
  if (paid >= bill.total) status = "lunas";
  else if (pending.some((p) => p.status === "perluDicek")) status = "perluDicek";
  else if (pending.length > 0) status = "menunggu";
  else if (paid > 0) status = "sebagian";
  else status = "belum";
  return { ...bill, status };
}

export function withActivity(state: KosState, teks: string, oleh: string): KosState {
  return {
    ...state,
    activity: [{ id: uid("akt"), tanggal: state.today, teks, oleh }, ...state.activity].slice(0, 60),
  };
}

/**
 * Satu-satunya hitungan jumlah kamar, dipakai halaman Kamar, kartu member,
 * dan modal saldo supaya angkanya selalu sama persis: total = kamar
 * tidak terarsip (daftar yang tampil di halaman Kamar), terisi = kamar
 * berstatus terisi di halaman Kamar (ada penghuni aktif), kosong sisanya.
 * Saldo hanya berkurang untuk kamar terisi; kamar kosong tidak ditagih.
 */
export function hitungKamar(state: KosState): { terisi: number; total: number; kosong: number } {
  const aktif = state.rooms.filter((r) => !r.archived);
  const terisi = aktif.filter((r) => activeTenant(state, r.id)).length;
  return { terisi, total: aktif.length, kosong: aktif.length - terisi };
}

// ------------------------------------------------------------------ saldo
/**
 * Saldo KamarKos (keputusan pemilik 2026-12-11, disederhanakan): isi saldo
 * rupiah — Rp100.000, Rp500.000, atau nominal custom. Saldo otomatis
 * terpotong per hari: kamar terisi (hitungan halaman Kamar) x Rp300.
 * Kamar kosong tidak dipotong.
 */
export const TARIF_HARIAN_PER_KAMAR = 300;
export const PILIHAN_ISI_SALDO = [100000, 500000] as const;

/** Potongan saldo per hari pada hunian saat ini. */
export function potonganHarian(kamarTerisi: number): number {
  return Math.max(0, kamarTerisi) * TARIF_HARIAN_PER_KAMAR;
}

/**
 * Perkiraan saldo cukup berapa hari pada hunian saat ini.
 * Null = tidak terpotong karena tidak ada kamar terisi.
 */
export function cukupHari(saldo: number, kamarTerisi: number): number | null {
  if (saldo <= 0) return 0;
  const potongan = potonganHarian(kamarTerisi);
  if (potongan === 0) return null;
  return Math.floor(saldo / potongan);
}

/** Saldo menipis bila pada hunian saat ini cukup 7 hari atau kurang. */
export function saldoMenipis(saldo: number, kamarTerisi: number): boolean {
  const hari = cukupHari(saldo, kamarTerisi);
  return saldo > 0 && hari !== null && hari <= 7;
}

export interface Summary {
  pemasukan: number;
  pengeluaran: number;
  laba: number;
  terisi: number;
  totalKamar: number;
  tunggakan: number;
  belumBayar: Bill[];
  menunggu: Payment[];
  perluDicek: Payment[];
  tiketMenggantung: Ticket[];
  telat: Bill[];
}
export function summarize(state: KosState, period: string = state.period): Summary {
  // QA-12: pemasukan mengikuti PERIODE TAGIHAN yang dibayar, bukan tanggal
  // bayar — tagihan Januari yang dibayar Desember masuk laporan Januari.
  const periodeTagihan = new Map(state.bills.map((b) => [b.id, b.period]));
  const pemasukan = state.payments
    .filter((p) => p.status === "diterima" && periodeTagihan.get(p.billId) === period)
    .reduce((s, p) => s + p.jumlah, 0);
  const pengeluaran = state.expenses
    .filter((e) => e.tanggal.startsWith(period))
    .reduce((s, e) => s + e.jumlah, 0);
  // QA-11: tunggakan periode sebelumnya tidak pernah hilang dari hitungan
  // hanya karena tagihan periode baru terbit.
  const bills = state.bills.filter((b) => b.period <= period);
  const belumBayar = bills.filter((b) => b.status !== "lunas");
  return {
    pemasukan,
    pengeluaran,
    laba: pemasukan - pengeluaran,
    terisi: hitungKamar(state).terisi,
    totalKamar: hitungKamar(state).total,
    tunggakan: belumBayar.reduce((s, b) => s + sisaOf(state, b), 0),
    belumBayar,
    menunggu: state.payments.filter((p) => p.status === "menunggu"),
    perluDicek: state.payments.filter((p) => p.status === "perluDicek"),
    tiketMenggantung: state.tickets.filter(
      (t) => t.status !== "selesai" && daysBetween(t.dibuat, state.today) > 2,
    ),
    telat: bills.filter((b) => isTelat(state, b)),
  };
}

/** Semua periode yang punya tagihan/pengeluaran + periode berjalan, urut. */
export function daftarPeriode(state: KosState): string[] {
  const set = new Set<string>([state.period]);
  for (const b of state.bills) set.add(b.period);
  for (const e of state.expenses) set.add(e.tanggal.slice(0, 7));
  return [...set].sort();
}

/** Sisa tunggakan dari periode SEBELUM `period` (belum lunas). */
export function tunggakanLama(state: KosState, period: string): number {
  return state.bills
    .filter((b) => b.period < period && b.status !== "lunas")
    .reduce((s, b) => s + sisaOf(state, b), 0);
}

/**
 * Link penghuni per kamar: petunjuk masuk khusus penghuni kamar itu.
 * URL publik KamarKos belum ada (kamarkos.kasirsolo.com belum live,
 * dicek 2026-12-11), jadi link-nya berupa petunjuk masuk Akun Kasol
 * dengan nomor WhatsApp tertaut — bukan URL karangan. Begitu domain
 * publik live, teks ini yang diganti URL aslinya.
 */
export function linkPenghuniText(state: KosState, tenant: Tenant, room: Room): string {
  return `Link penghuni kamar ${room.nama}: buka aplikasi KamarKos di HP kamu, lalu masuk Akun Kasol dengan nomor WhatsApp ini (${tenant.wa}) dan PIN 6 digit buatanmu. Setelah pemilik/penjaga memastikan nomor ini terikat ke kamar ${room.nama} di ${state.kos.nama}, kamu bisa melihat tagihan, mengirim bukti pembayaran, dan melapor komplain. Kalau belum bisa masuk, hubungi pemilik/penjaga kos.`;
}

export function waDraft(state: KosState, bill: Bill): string {
  const tenant = tenantOf(state, bill.tenantId);
  const room = roomOf(state, bill.roomId);
  const sisa = sisaOf(state, bill);
  const telat = isTelat(state, bill);
  const sapaan = telat
    ? `Halo ${tenant?.nama ?? ""}, semoga sehat selalu. Kami mengingatkan tagihan kos kamar ${room?.nama ?? ""} untuk ${periodLabel(bill.period)} yang jatuh tempo ${tgl(bill.jatuhTempo)} masih ada sisa ${rp(sisa)}.`
    : `Halo ${tenant?.nama ?? ""}, ini tagihan kos kamar ${room?.nama ?? ""} untuk ${periodLabel(bill.period)}, jatuh tempo ${tgl(bill.jatuhTempo)}.`;
  const tujuan = [
    state.kos.bank && state.kos.rekening ? `Transfer ke ${state.kos.bank} ${state.kos.rekening} a.n. ${state.kos.atasNama}.` : "",
    state.kos.qrisNote
      ? `Bisa juga bayar lewat ${state.kos.qrisNote}.`
      : state.kos.qrisImageKey
        ? "Bisa juga bayar lewat QRIS di link tagihan."
        : "",
  ].filter(Boolean).join(" ");
  const link = tenant && room && tenant.wa ? `\n\n${linkPenghuniText(state, tenant, room)}` : "";
  // P1-1: nominal WA = sisa tagihan (barisNominalWa), bukan total awal;
  // janji potongan kode unik bersyarat sesudah tagihan lunas.
  return `${sapaan}\n\n${barisNominalWa(state, bill)}${tujuan ? `\n${tujuan}` : ""}${link}\n\nSetelah transfer, kirim bukti bayarnya lewat link penghuni di atas atau balas pesan ini ya. Terima kasih.\n— ${state.kos.nama}`;
}

/** Hari dalam bulan periode "YYYY-MM". */
export function hariDalamBulan(period: string): number {
  const [y = 2026, mo = 1] = period.split("-").map(Number);
  return new Date(y, mo, 0).getDate();
}
/**
 * Prorata sebanding hari tinggal (keputusan Amin 22 Des 2026):
 * masuk tanggal D -> tinggal hari D..akhir bulan (inklusif);
 * keluar tanggal D -> hari tinggal 1..D, sisanya belum terpakai.
 * Pembulatan rupiah terdekat. Masuk tgl 1 = sebulan penuh.
 */
export function prorataSewa(
  sewaPenuh: number, tanggal: string, period: string, arah: "masuk" | "keluar",
): { jumlah: number; hariTinggal: number; hariBulan: number; belumTerpakai: number } {
  const hariBulan = hariDalamBulan(period);
  // QA-43: masuk bulan lampau, tagihan periode ini sebulan penuh —
  // prorata hanya untuk bulan masuknya sendiri.
  if (arah === "masuk" && tanggal.slice(0, 7) < period) {
    return { jumlah: sewaPenuh, hariTinggal: hariBulan, hariBulan, belumTerpakai: 0 };
  }
  const d = Math.min(hariBulan, Math.max(1, Number(tanggal.slice(8, 10)) || 1));
  const hariTinggal = arah === "masuk" ? hariBulan - d + 1 : d;
  const jumlah = Math.round((sewaPenuh * hariTinggal) / hariBulan);
  return { jumlah, hariTinggal, hariBulan, belumTerpakai: sewaPenuh - jumlah };
}

/**
 * QA-43: sewa belum terpakai saat keluar, tanpa prorata ganda.
 * Masuk+keluar bulan yang sama: komponen tagihan sudah prorata
 * masuk, jadi yang terpakai dihitung dari sewa PENUH × hari tinggal
 * sebenarnya (masuk..keluar inklusif), sisanya dari komponen yang
 * ditagih. Bulan berbeda: prorata keluar biasa dari komponen.
 * Contoh: sewa penuh 600rb, masuk 11 Des (tagihan 406.452), keluar
 * 20 Des -> terpakai 10/31×600rb=193.548, belum terpakai 212.904.
 */
export function sewaBelumTerpakaiKeluar(
  sewaKomponen: number, sewaPenuh: number, masuk: string, tanggalKeluar: string, period: string,
): { belumTerpakai: number; hariTinggal: number; hariBulan: number } {
  const hariBulan = hariDalamBulan(period);
  if (masuk.slice(0, 7) === period && tanggalKeluar.slice(0, 7) === period) {
    const dMasuk = Math.min(hariBulan, Math.max(1, Number(masuk.slice(8, 10)) || 1));
    const dKeluar = Math.min(hariBulan, Math.max(dMasuk, Number(tanggalKeluar.slice(8, 10)) || dMasuk));
    const hariTinggal = dKeluar - dMasuk + 1;
    // Sewa penuh diturunkan dari komponen prorata masuknya sendiri
    // (masuk tgl 1: komponen = penuh), bukan harga kamar sekarang
    // yang bisa sudah berubah/pindah kamar.
    const hariMasuk = hariBulan - dMasuk + 1;
    // Sewa penuh dari pemanggil dipakai bila prorata masuknya memang
    // menghasilkan komponen ini; kalau tidak cocok (harga kamar
    // berubah), diturunkan dari komponennya sendiri.
    const cocok = Math.abs(Math.round((sewaPenuh * hariMasuk) / hariBulan) - sewaKomponen) <= 1;
    const sewaPenuhEfektif = cocok ? sewaPenuh
      : dMasuk === 1 ? sewaKomponen
      : Math.round((sewaKomponen * hariBulan) / hariMasuk);
    const terpakai = Math.round((sewaPenuhEfektif * hariTinggal) / hariBulan);
    return { belumTerpakai: Math.max(0, sewaKomponen - terpakai), hariTinggal, hariBulan };
  }
  const pro = prorataSewa(sewaKomponen, tanggalKeluar, period, "keluar");
  return {
    belumTerpakai: pro.hariTinggal < pro.hariBulan ? pro.belumTerpakai : 0,
    hariTinggal: pro.hariTinggal, hariBulan,
  };
}
