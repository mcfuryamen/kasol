// Patch P1 uang/data KamarKos (sisi klien) — 21 Des 2026, terintegrasi.
// Salinan fungsi murni p1/kamarkos-p1-patch.mjs dengan tipe model.ts;
// logika yang sama persis dengan server/p1.mjs (server = pagar terakhir).
// Sumber bug: audit-aturan P1-1 (bukti dobel/kredit hantu), P1-3 (pindah
// kamar), P1-4 (kode unik tabrak/total negatif), P1-5 (kredit sebelum
// lunas). Semua fungsi mengembalikan state BARU atau melempar Error
// berbahasa Indonesia yang menyebut sebab (aturan Amin: error spesifik).
import type { Bill, KosState, Tenant } from "./model";

const rp = (n: number): string =>
  (n < 0 ? "-Rp" : "Rp") + Math.round(Math.abs(n)).toLocaleString("id-ID");
const uid = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
function fail(message: string): never {
  throw new Error(message);
}
const roomName = (s: KosState, id: string): string =>
  s.rooms.find((r) => r.id === id)?.nama ?? "";

function paidOf(state: KosState, billId: string): number {
  return state.payments
    .filter((p) => p.billId === billId && p.status === "diterima")
    .reduce((sum, p) => sum + p.jumlah, 0);
}
const sisaOf = (state: KosState, bill: Bill): number =>
  Math.max(0, bill.total - paidOf(state, bill.id));

function recomputeBill(state: KosState, bill: Bill): Bill {
  const paid = paidOf(state, bill.id);
  const pending = state.payments.filter(
    (p) => p.billId === bill.id && (p.status === "menunggu" || p.status === "perluDicek"),
  );
  const status: Bill["status"] =
    paid >= bill.total ? "lunas"
    : pending.some((p) => p.status === "perluDicek") ? "perluDicek"
    : pending.length > 0 ? "menunggu"
    : paid > 0 ? "sebagian" : "belum";
  return { ...bill, status };
}
const recomputeOne = (state: KosState, billId: string): KosState => ({
  ...state,
  bills: state.bills.map((b) => (b.id === billId ? recomputeBill(state, b) : b)),
});
function withActivity(state: KosState, teks: string, oleh: string): KosState {
  return {
    ...state,
    activity: [{ id: uid("akt"), tanggal: state.today, teks, oleh }, ...state.activity].slice(0, 200),
  };
}

// ---------------------------------------------------------------------------
// Inti anti-kredit-hantu: selisih kredit akibat total tagihan berubah.
// Positif = kredit baru lahir; negatif = kredit lama harus ditarik kembali.
export const deltaKreditKoreksi = (paid: number, totalLama: number, totalBaru: number): number =>
  Math.max(0, paid - totalBaru) - Math.max(0, paid - totalLama);

/**
 * Tarik kembali kredit sebesar `jumlah` dari penghuni: pertama dari saldo
 * tenant.kredit, sisanya dari potongan kredit yang SUDAH terpakai di
 * tagihan periode sesudah `setelahPeriode`. Melempar error spesifik bila
 * kredit tidak bisa ditarik penuh.
 */
export function tarikKredit(
  state: KosState, tenantId: string, jumlah: number, setelahPeriode: string,
): KosState {
  if (jumlah <= 0) return state;
  const tenant = state.tenants.find((t) => t.id === tenantId);
  if (!tenant) fail("Penghuni pemilik kredit tidak ditemukan.");
  let sisa = jumlah;
  const dariSaldo = Math.min(tenant.kredit, sisa);
  sisa -= dariSaldo;
  let next: KosState = {
    ...state,
    tenants: state.tenants.map((t) =>
      t.id === tenantId ? { ...t, kredit: t.kredit - dariSaldo } : t),
  };
  if (sisa > 0) {
    const calon = next.bills
      .filter((b) => b.tenantId === tenantId && b.period > setelahPeriode && b.komponen.kredit < 0)
      .sort((a, b) => a.period.localeCompare(b.period));
    for (const bill of calon) {
      if (sisa <= 0) break;
      const tarik = Math.min(-bill.komponen.kredit, sisa);
      sisa -= tarik;
      next = {
        ...next,
        bills: next.bills.map((b) =>
          b.id === bill.id
            ? { ...b, komponen: { ...b.komponen, kredit: b.komponen.kredit + tarik }, total: b.total + tarik }
            : b),
      };
      next = recomputeOne(next, bill.id);
    }
  }
  if (sisa > 0)
    fail(
      `Kredit ${tenant.nama} sebesar ${rp(jumlah)} sudah terpakai dan tidak bisa ditarik kembali penuh ` +
      `(kurang ${rp(sisa)}). Periksa tagihan periode berikutnya dulu sebelum mengubah catatan ini.`,
    );
  return next;
}

function terapkanDeltaKredit(state: KosState, bill: Bill, delta: number): KosState {
  if (delta > 0)
    return {
      ...state,
      tenants: state.tenants.map((t) =>
        t.id === bill.tenantId ? { ...t, kredit: t.kredit + delta } : t),
    };
  if (delta < 0) return tarikKredit(state, bill.tenantId, -delta, bill.period);
  return state;
}

/**
 * Ubah komponen+total satu tagihan (koreksi jumlah orang/sewa pindah
 * kamar) dengan kredit yang simetris dua arah.
 */
export function koreksiTotalTagihan(
  state: KosState, billId: string, komponenBaru: Bill["komponen"],
): KosState {
  const bill = state.bills.find((b) => b.id === billId);
  if (!bill) fail("Tagihan yang dikoreksi tidak ditemukan.");
  const totalBaru =
    komponenBaru.sewa + komponenBaru.listrik + komponenBaru.air +
    komponenBaru.lain + komponenBaru.kredit + bill.kodeUnik;
  if (totalBaru < 0)
    fail(`Koreksi membuat total tagihan kamar ${roomName(state, bill.roomId)} negatif (${rp(totalBaru)}). Kurangi potongan kreditnya dulu.`);
  const delta = deltaKreditKoreksi(paidOf(state, bill.id), bill.total, totalBaru);
  let next: KosState = {
    ...state,
    bills: state.bills.map((b) =>
      b.id === billId ? { ...b, komponen: komponenBaru, total: totalBaru } : b),
  };
  next = terapkanDeltaKredit(next, bill, delta);
  return recomputeOne(next, billId);
}

// ---------------------------------------------------------------------------
// (b)+(d) P1-4/P1-5 Terbit tagihan: kode unik tidak tabrak tagihan lama,
// kredit dibatasi supaya total tidak negatif, sisa kredit TIDAK hangus,
// dan kredit kode unik hanya diberikan bila tagihan lalu benar-benar lunas.
export function pilihKodeUnik(usedCodes: Set<number>, rng: () => number = Math.random): number {
  if (usedCodes.size >= 900)
    fail("Kode unik periode ini sudah habis (900 tagihan). Hubungi pengelola aplikasi sebelum menerbitkan tagihan lagi.");
  let kode = 100 + Math.floor(rng() * 900);
  for (let i = 0; i < 900 && usedCodes.has(kode); i++)
    kode = 100 + Math.floor(rng() * 900);
  while (usedCodes.has(kode)) kode = kode >= 999 ? 100 : kode + 1;
  return kode;
}

/** Kredit yang berhak dipakai penghuni pada terbitan berikutnya. */
export function kreditBerhak(
  state: KosState, tenant: Tenant, periodeLalu: string,
): { total: number; kodeKembali: number; prev: Bill | null } {
  const prev = state.bills.find(
    (b) => b.tenantId === tenant.id && b.period === periodeLalu,
  );
  const kodeKembali = prev && paidOf(state, prev.id) >= prev.total ? prev.kodeUnik : 0;
  return { total: Math.max(0, tenant.kredit) + kodeKembali, kodeKembali, prev: prev ?? null };
}

/**
 * Terbitkan tagihan untuk daftar penghuni pada periode `target`.
 * tenant.kredit diisi SISA kredit yang belum terpakai (bukan di-nol-kan).
 */
export function terbitkanTagihan(
  state: KosState,
  args: { tenants: Tenant[]; target: string; rng?: () => number },
): KosState {
  const { tenants, target, rng = Math.random } = args;
  const usedCodes = new Set(
    state.bills.filter((b) => b.period === target).map((b) => b.kodeUnik),
  );
  const sudahDitagih = new Set(
    state.bills.filter((b) => b.period === target).map((b) => b.tenantId),
  );
  const newBills: Bill[] = [];
  const sisaKredit = new Map<string, number>();
  for (const tenant of tenants) {
    if (sudahDitagih.has(tenant.id)) continue;
    const room = state.rooms.find((r) => r.id === tenant.roomId);
    if (!room) fail(`Kamar penghuni ${tenant.nama} tidak ditemukan, tagihan ${target} tidak diterbitkan.`);
    const kode = pilihKodeUnik(usedCodes, rng);
    usedCodes.add(kode);
    const { total: kreditTersedia, prev } = kreditBerhak(state, tenant, state.period);
    const sewa = room.harga + (tenant.orang - 1) * room.tarifTambahan;
    const lain = prev?.komponen.lain ?? 0;
    const kreditDipakai = Math.min(kreditTersedia, sewa + lain + kode);
    sisaKredit.set(tenant.id, kreditTersedia - kreditDipakai);
    const komponen = { sewa, listrik: 0, air: 0, lain, kredit: kreditDipakai ? -kreditDipakai : 0 };
    const total = sewa + lain - kreditDipakai + kode;
    newBills.push({
      id: uid("tagihan"), roomId: tenant.roomId, tenantId: tenant.id, period: target,
      komponen, lainLabel: prev?.lainLabel ?? "", kodeUnik: kode, total,
      status: total === 0 ? "lunas" : "belum",
      jatuhTempo: `${target}-${String(tenant.jatuhTempoHari).padStart(2, "0")}`,
      waSentAt: null,
    });
  }
  return {
    ...state,
    period: target,
    bills: [...state.bills, ...newBills],
    tenants: state.tenants.map((t) =>
      sisaKredit.has(t.id) ? { ...t, kredit: sisaKredit.get(t.id) ?? t.kredit } : t),
  };
}

// ---------------------------------------------------------------------------
// (c) P1-3 Pindah kamar: pembayaran + tiket terbuka ikut pindah, sewa
// menyesuaikan kamar tujuan selama tagihan belum lunas.
export function pindahKamar(
  state: KosState,
  args: { tenantId: string; targetRoomId: string; actor?: string },
): KosState {
  const { tenantId, targetRoomId, actor = "Pemilik" } = args;
  const tenant = state.tenants.find((t) => t.id === tenantId);
  if (!tenant || !tenant.aktif) fail("Penghuni aktif yang akan pindah tidak ditemukan.");
  const from = state.rooms.find((r) => r.id === tenant.roomId);
  const to = state.rooms.find((r) => r.id === targetRoomId);
  if (!to || to.archived) fail("Kamar tujuan tidak ditemukan atau sudah diarsipkan.");
  if (to.id === tenant.roomId) fail(`${tenant.nama} sudah menempati kamar ${to.nama}.`);
  const penghuniTujuan = state.tenants.find((t) => t.roomId === to.id && t.aktif);
  if (penghuniTujuan)
    fail(`Kamar ${to.nama} masih ditempati ${penghuniTujuan.nama}. Pilih kamar kosong lain.`);

  const bill = state.bills.find(
    (b) => b.tenantId === tenant.id && b.period === state.period,
  );
  let next: KosState = {
    ...state,
    tenants: state.tenants.map((t) => (t.id === tenant.id ? { ...t, roomId: to.id } : t)),
    bills: bill
      ? state.bills.map((b) => (b.id === bill.id ? { ...b, roomId: to.id } : b))
      : state.bills,
    payments: bill
      ? state.payments.map((p) => (p.billId === bill.id ? { ...p, roomId: to.id } : p))
      : state.payments,
    tickets: state.tickets.map((t) =>
      t.tenantId === tenant.id && t.status !== "selesai" ? { ...t, roomId: to.id } : t),
  };
  let catatanHarga = "";
  if (bill && bill.status !== "lunas") {
    const sewaBaru = to.harga + (tenant.orang - 1) * to.tarifTambahan;
    if (sewaBaru !== bill.komponen.sewa) {
      next = koreksiTotalTagihan(next, bill.id, { ...bill.komponen, sewa: sewaBaru });
      catatanHarga = ` Sewa tagihan berjalan menyesuaikan kamar tujuan: ${rp(bill.komponen.sewa)} menjadi ${rp(sewaBaru)}.`;
    }
  } else if (bill) {
    catatanHarga = ` Tagihan berjalan sudah lunas, harga kamar ${to.nama} berlaku mulai tagihan berikutnya.`;
  }
  return withActivity(
    next,
    `${tenant.nama} pindah dari kamar ${from?.nama ?? ""} ke ${to.nama}. Riwayat tagihan ikut.${catatanHarga}`,
    actor,
  );
}

// ---------------------------------------------------------------------------
// Pendukung P1-1: nominal transfer di WA = SISA, bukan total.
export function barisNominalWa(state: KosState, bill: Bill): string {
  const sisa = sisaOf(state, bill);
  return (
    `Nominal yang perlu ditransfer persis: ${rp(sisa)}` +
    (sisa === bill.total
      ? ` (ada kode unik ${bill.kodeUnik} supaya pembayaranmu langsung ketahuan dari kamar mana; kode ini jadi potongan bulan depan sesudah tagihan lunas).`
      : ` (sisa tagihan sesudah pembayaran sebagian; total awal ${rp(bill.total)}).`)
  );
}

// Pendukung P1-2: normalisasi status semua tagihan dari pembayaran nyata.
export function normalisasiStatusTagihan(state: KosState): KosState {
  return { ...state, bills: state.bills.map((b) => recomputeBill(state, b)) };
}
