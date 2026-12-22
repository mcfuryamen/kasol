// Patch P1 uang/data KamarKos — 21 Des 2026, TERINTEGRASI ke app lokal
// (salinan p1/kamarkos-p1-patch.mjs; fungsi klien yang sama ada di
// src/p1.ts). Sumber bug: audit-aturan P1-1, P1-3, P1-4, P1-5.
// Modul murni tanpa dependensi: state bentuk KosState (src/model.ts),
// semua fungsi mengembalikan state BARU atau melempar Error berbahasa
// Indonesia yang menyebut sebab (aturan Amin: error spesifik).
// Dipakai server.mjs: confirm/reject/archive/submitProof/recordMeter,
// normalisasi status saat save/import. Peta asal: ../../p1/INTEGRASI.md.

export const rp = (n) =>
  (n < 0 ? "-Rp" : "Rp") + Math.round(Math.abs(n)).toLocaleString("id-ID");
const uid = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
function fail(message) {
  throw new Error(message);
}
const roomName = (s, id) => s.rooms.find((r) => r.id === id)?.nama ?? "";
const tenantName = (s, id) => s.tenants.find((t) => t.id === id)?.nama ?? "";

export function paidOf(state, billId) {
  return state.payments
    .filter((p) => p.billId === billId && p.status === "diterima")
    .reduce((sum, p) => sum + p.jumlah, 0);
}
export const sisaOf = (state, bill) => Math.max(0, bill.total - paidOf(state, bill.id));

export function recomputeBill(state, bill) {
  const paid = paidOf(state, bill.id);
  const pending = state.payments.filter(
    (p) => p.billId === bill.id && (p.status === "menunggu" || p.status === "perluDicek"),
  );
  const status =
    paid >= bill.total ? "lunas"
    : pending.some((p) => p.status === "perluDicek") ? "perluDicek"
    : pending.length > 0 ? "menunggu"
    : paid > 0 ? "sebagian" : "belum";
  return { ...bill, status };
}
const recomputeOne = (state, billId) => ({
  ...state,
  bills: state.bills.map((b) => (b.id === billId ? recomputeBill(state, b) : b)),
});
function withActivity(state, teks, oleh) {
  return {
    ...state,
    activity: [{ id: uid("akt"), tanggal: state.today, teks, oleh }, ...state.activity].slice(0, 200),
  };
}
function actorName(state, role, tenantId) {
  if (role === "pemilik") return `${state.kos.pemilik} (pemilik)`;
  if (role === "penjaga") return `${state.kos.penjaga || "Penjaga"} (penjaga)`;
  const t = state.tenants.find((x) => x.id === tenantId);
  return t ? `${t.nama} (penghuni)` : "Penghuni";
}

// ---------------------------------------------------------------------------
// Inti anti-kredit-hantu: selisih kredit akibat total tagihan berubah.
// Positif = kredit baru lahir; negatif = kredit lama harus ditarik kembali.
// Kode lama hanya menangani positif (repository.ts:545-549, App.tsx:6110-6116)
// sehingga koreksi bolak-balik mencetak kredit hantu (P1-5).
export const deltaKreditKoreksi = (paid, totalLama, totalBaru) =>
  Math.max(0, paid - totalBaru) - Math.max(0, paid - totalLama);

/**
 * Tarik kembali kredit sebesar `jumlah` dari penghuni: pertama dari saldo
 * tenant.kredit, sisanya dari potongan kredit yang SUDAH terpakai di
 * tagihan periode sesudah `setelahPeriode` (komponen.kredit dinaikkan
 * menuju 0, total tagihan itu naik, status dihitung ulang).
 * Melempar error spesifik bila kredit tidak bisa ditarik penuh — lebih baik
 * operasi ditolak terang-terangan daripada uang hantu tertinggal diam-diam.
 */
export function tarikKredit(state, tenantId, jumlah, setelahPeriode) {
  if (jumlah <= 0) return state;
  const tenant = state.tenants.find((t) => t.id === tenantId);
  if (!tenant) fail("Penghuni pemilik kredit tidak ditemukan.");
  let sisa = jumlah;
  const dariSaldo = Math.min(tenant.kredit, sisa);
  sisa -= dariSaldo;
  let next = {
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

/** Terapkan delta kredit koreksi (bisa negatif) ke state. */
function terapkanDeltaKredit(state, bill, delta) {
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
 * Ubah komponen+total satu tagihan (koreksi meteran/jumlah orang/sewa
 * pindah kamar) dengan kredit yang simetris dua arah. Menggantikan pola
 * `newExcess > 0 ? kredit += newExcess : diam` di repository.ts:543-549
 * dan App.tsx:6113-6116.
 */
export function koreksiTotalTagihan(state, billId, komponenBaru) {
  const bill = state.bills.find((b) => b.id === billId);
  if (!bill) fail("Tagihan yang dikoreksi tidak ditemukan.");
  const totalBaru =
    komponenBaru.sewa + komponenBaru.listrik + komponenBaru.air +
    komponenBaru.lain + komponenBaru.kredit + bill.kodeUnik;
  if (totalBaru < 0)
    fail(`Koreksi membuat total tagihan kamar ${roomName(state, bill.roomId)} negatif (${rp(totalBaru)}). Kurangi potongan kreditnya dulu.`);
  const delta = deltaKreditKoreksi(paidOf(state, bill.id), bill.total, totalBaru);
  let next = {
    ...state,
    bills: state.bills.map((b) =>
      b.id === billId ? { ...b, komponen: komponenBaru, total: totalBaru } : b),
  };
  next = terapkanDeltaKredit(next, bill, delta);
  return recomputeOne(next, billId);
}

// ---------------------------------------------------------------------------
// (a) P1-1 Bukti bayar: foto wajib, anti-dobel, cocok terhadap SISA.
// Menggantikan submitProofInState repository.ts:453-473.
export function submitProofInState(state, args) {
  const bill = state.bills.find((b) => b.id === args.billId);
  if (!bill) fail("Tagihan tidak ditemukan.");
  if (bill.tenantId !== args.tenantId) fail("Tagihan ini bukan milik penghuni tersebut.");
  const sisa = sisaOf(state, bill);
  if (sisa === 0) fail("Tagihan ini sudah lunas.");
  if (!Number.isInteger(args.jumlah) || args.jumlah <= 0)
    fail("Isi nominal yang kamu transfer dulu.");
  // Foto bukti WAJIB untuk transfer/QRIS (sebelumnya buktiKey null lolos).
  if (!args.buktiKey || !String(args.buktiKey).startsWith("foto/"))
    fail("Foto bukti pembayaran wajib diunggah dulu sebelum bukti bayar dikirim.");
  // Anti-dobel 1: foto yang sama tidak boleh dipakai dua kali, status apa pun.
  const fotoSama = state.payments.find((p) => p.buktiKey && p.buktiKey === args.buktiKey);
  if (fotoSama)
    fail(
      `Foto bukti ini sudah pernah dikirim untuk tagihan kamar ${roomName(state, fotoSama.roomId)} ` +
      `sebesar ${rp(fotoSama.jumlah)}. Satu foto hanya untuk satu pembayaran.`,
    );
  // Anti-dobel 2: kiriman menunggu/perluDicek dengan nominal sama untuk
  // tagihan yang sama = kiriman dobel (klik dua kali / kirim ulang).
  const dobel = state.payments.find(
    (p) => p.billId === bill.id && p.jumlah === args.jumlah &&
      (p.status === "menunggu" || p.status === "perluDicek"),
  );
  if (dobel)
    fail(
      `Bukti bayar ${rp(args.jumlah)} untuk tagihan ini sudah masuk dan menunggu konfirmasi pemilik. ` +
      `Tidak perlu dikirim lagi.`,
    );
  // Cocok dihitung terhadap SISA, bukan total (sebelumnya repository.ts:462).
  const cocok = args.jumlah === sisa;
  const payment = {
    id: uid("bayar"), billId: bill.id, roomId: bill.roomId, tenantId: bill.tenantId,
    jumlah: args.jumlah, metode: args.metode, status: cocok ? "menunggu" : "perluDicek",
    cocok, buktiKey: args.buktiKey, dicatatOleh: "Penghuni (kirim bukti)",
    tanggal: state.today,
    catatan: cocok ? "" : `Nominal transfer tidak sama dengan sisa tagihan ${rp(sisa)}.`,
  };
  let next = { ...state, payments: [...state.payments, payment] };
  next = recomputeOne(next, bill.id);
  return withActivity(
    next,
    `${tenantName(state, bill.tenantId)} (${roomName(state, bill.roomId)}) mengirim bukti ${rp(args.jumlah)}${cocok ? ", nominal cocok dengan sisa, menunggu konfirmasi" : ", nominal beda dari sisa, perlu dicek"}.`,
    "Sistem",
  );
}

/**
 * Konfirmasi bukti dengan pagar anti-kredit-hantu: foto yang sama tidak
 * boleh diterima dua kali, dan bukti dobel (nominal sama, masih menunggu)
 * untuk tagihan yang sesudah konfirmasi ini lunas otomatis ditolak supaya
 * tidak bisa dikonfirmasi menjadi kelebihan/kredit hantu.
 * Menggantikan confirmPaymentInState repository.ts:393-414.
 */
export function confirmPaymentInState(state, paymentId, role) {
  if (role === "penghuni") fail("Konfirmasi pembayaran hanya bisa dilakukan pemilik atau penjaga.");
  const payment = state.payments.find((p) => p.id === paymentId);
  if (!payment) fail("Pembayaran tidak ditemukan.");
  if (payment.status === "diterima") return state;
  if (payment.status === "ditolak") fail("Bukti ini sudah ditolak dan tidak bisa dikonfirmasi.");
  const bill = state.bills.find((b) => b.id === payment.billId);
  if (!bill) fail("Tagihan pembayaran ini tidak ditemukan.");
  if (payment.buktiKey) {
    const sudahDiterima = state.payments.find(
      (p) => p.id !== payment.id && p.buktiKey === payment.buktiKey && p.status === "diterima",
    );
    if (sudahDiterima)
      fail(`Foto bukti ini sudah diterima sebagai pembayaran ${rp(sudahDiterima.jumlah)}. Bukti yang sama tidak bisa diterima dua kali.`);
  }
  const paidBefore = paidOf(state, bill.id);
  const excess =
    Math.max(0, paidBefore + payment.jumlah - bill.total) -
    Math.max(0, paidBefore - bill.total);
  let next = {
    ...state,
    payments: state.payments.map((p) =>
      p.id === payment.id ? { ...p, status: "diterima" } : p),
    tenants: excess > 0
      ? state.tenants.map((t) => (t.id === payment.tenantId ? { ...t, kredit: t.kredit + excess } : t))
      : state.tenants,
  };
  // Tagihan lunas sesudah ini: bukti menunggu lain untuk tagihan yang sama
  // tidak lagi punya sisa untuk dibayar -> tolak otomatis (anti-dobel).
  let dobelDitolak = 0;
  if (sisaOf(next, bill) === 0) {
    next = {
      ...next,
      payments: next.payments.map((p) => {
        if (p.billId === bill.id && (p.status === "menunggu" || p.status === "perluDicek")) {
          dobelDitolak += 1;
          return { ...p, status: "ditolak", catatan: "Ditolak otomatis: tagihan sudah lunas, bukti ini dobel." };
        }
        return p;
      }),
    };
  }
  next = recomputeOne(next, bill.id);
  return withActivity(
    next,
    `${actorName(state, role)} mengonfirmasi pembayaran ${rp(payment.jumlah)} dari ${tenantName(state, payment.tenantId)} (${roomName(state, payment.roomId)})` +
      `${excess > 0 ? `, kelebihan ${rp(excess)} jadi kredit bulan depan` : ""}` +
      `${dobelDitolak > 0 ? `. ${dobelDitolak} bukti dobel yang masih menunggu ditolak otomatis karena tagihan sudah lunas` : ""}.`,
    actorName(state, role),
  );
}

/**
 * Tolak bukti yang masih menunggu/perluDicek (tambahan integrasi app;
 * patch asal tidak punya fungsi reject). Pembayaran yang sudah diterima
 * tidak bisa "ditolak" — jalurnya hapus catatan (archivePaymentInState)
 * supaya kredit kelebihannya ikut ditarik simetris.
 */
export function rejectPaymentInState(state, paymentId, role) {
  if (role === "penghuni") fail("Menolak bukti pembayaran hanya bisa dilakukan pemilik atau penjaga.");
  const payment = state.payments.find((p) => p.id === paymentId);
  if (!payment) fail("Pembayaran tidak ditemukan.");
  if (payment.status === "ditolak") return state;
  if (payment.status === "diterima")
    fail("Pembayaran ini sudah diterima dan tidak bisa ditolak. Bila catatannya salah, pemilik bisa menghapus catatan pembayaran itu supaya kredit kelebihannya ikut ditarik.");
  let next = {
    ...state,
    payments: state.payments.map((p) =>
      p.id === payment.id ? { ...p, status: "ditolak" } : p),
  };
  next = recomputeOne(next, payment.billId);
  return withActivity(
    next,
    `${actorName(state, role)} menolak bukti pembayaran ${rp(payment.jumlah)} dari ${tenantName(state, payment.tenantId)} (${roomName(state, payment.roomId)}). Tagihan kembali belum lunas.`,
    actorName(state, role),
  );
}

/**
 * Hapus catatan pembayaran: kredit kelebihan yang lahir darinya ditarik
 * penuh — termasuk yang sudah terpakai di tagihan berikutnya (sebelumnya
 * Math.max(0,...) repository.ts:485 membiarkan potongan hantu tertinggal).
 */
export function archivePaymentInState(state, paymentId, role) {
  if (role !== "pemilik") fail("Menghapus catatan pembayaran hanya bisa dilakukan pemilik.");
  const payment = state.payments.find((p) => p.id === paymentId);
  if (!payment) fail("Pembayaran tidak ditemukan.");
  const bill = state.bills.find((b) => b.id === payment.billId);
  let next = state;
  if (bill && payment.status === "diterima") {
    const paidBefore = paidOf(state, bill.id);
    const creditFromThis = Math.min(payment.jumlah, Math.max(0, paidBefore - bill.total));
    if (creditFromThis > 0) next = tarikKredit(next, payment.tenantId, creditFromThis, bill.period);
  }
  next = { ...next, payments: next.payments.filter((p) => p.id !== payment.id) };
  if (bill) next = recomputeOne(next, bill.id);
  return withActivity(
    next,
    `${actorName(state, role)} menghapus catatan pembayaran ${rp(payment.jumlah)} kamar ${roomName(state, payment.roomId)}.`,
    actorName(state, role),
  );
}

// ---------------------------------------------------------------------------
// (b)+(d) P1-4/P1-5 Terbit tagihan: kode unik tidak tabrak tagihan lama,
// kredit dibatasi supaya total tidak negatif, sisa kredit TIDAK hangus,
// dan kredit kode unik hanya diberikan bila tagihan lalu benar-benar lunas.
// Menggantikan isi issue() App.tsx:6879-6923 (bagian newBills + kredit:0).
export function pilihKodeUnik(usedCodes, rng = Math.random) {
  if (usedCodes.size >= 900)
    fail("Kode unik periode ini sudah habis (900 tagihan). Hubungi pengelola aplikasi sebelum menerbitkan tagihan lagi.");
  let kode = 100 + Math.floor(rng() * 900);
  // Putaran dibatasi: sesudah 900 percobaan acak, pindai berurutan.
  for (let i = 0; i < 900 && usedCodes.has(kode); i++)
    kode = 100 + Math.floor(rng() * 900);
  while (usedCodes.has(kode)) kode = kode >= 999 ? 100 : kode + 1;
  return kode;
}

/** Kredit yang berhak dipakai penghuni pada terbitan berikutnya. */
export function kreditBerhak(state, tenant, periodeLalu) {
  const prev = state.bills.find(
    (b) => b.tenantId === tenant.id && b.period === periodeLalu,
  );
  // Kode unik hanya kembali jadi potongan bila tagihan lalu LUNAS dibayar.
  // Menunggak = tidak ada potongan kode (sebelumnya App.tsx:6892 selalu memberi).
  const kodeKembali = prev && paidOf(state, prev.id) >= prev.total ? prev.kodeUnik : 0;
  return { total: Math.max(0, tenant.kredit) + kodeKembali, kodeKembali, prev: prev ?? null };
}

/**
 * Terbitkan tagihan untuk daftar penghuni pada periode `target`.
 * Mengembalikan state baru; tenant.kredit diisi SISA kredit yang belum
 * terpakai (bukan di-nol-kan), jadi kredit besar tidak hangus dan tidak
 * membuat total negatif.
 */
export function terbitkanTagihan(state, { tenants, target, rng = Math.random }) {
  // Seed kode terpakai dari tagihan yang SUDAH ADA pada periode target
  // (sebelumnya App.tsx:6880 mulai dari Set kosong -> tabrak -> semua gagal).
  const usedCodes = new Set(
    state.bills.filter((b) => b.period === target).map((b) => b.kodeUnik),
  );
  const sudahDitagih = new Set(
    state.bills.filter((b) => b.period === target).map((b) => b.tenantId),
  );
  const newBills = [];
  const sisaKredit = new Map();
  for (const tenant of tenants) {
    if (sudahDitagih.has(tenant.id)) continue; // anti-dobel per penghuni+periode
    const room = state.rooms.find((r) => r.id === tenant.roomId);
    if (!room) fail(`Kamar penghuni ${tenant.nama} tidak ditemukan, tagihan ${target} tidak diterbitkan.`);
    const kode = pilihKodeUnik(usedCodes, rng);
    usedCodes.add(kode);
    const { total: kreditTersedia, prev } = kreditBerhak(state, tenant, state.period);
    const sewa = room.harga + (tenant.orang - 1) * room.tarifTambahan;
    const lain = prev?.komponen.lain ?? 0;
    // Batas kredit: total minimal Rp0. Kelebihan kredit ditahan untuk
    // bulan berikutnya, bukan membuat total negatif (P1-4).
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
      sisaKredit.has(t.id) ? { ...t, kredit: sisaKredit.get(t.id) } : t),
  };
}

// ---------------------------------------------------------------------------
// (c) P1-3 Pindah kamar: pembayaran ikut pindah (sebelumnya App.tsx:6221-6226
// hanya tenant+bill -> validasi repository.ts:300-301 menolak simpan),
// sewa menyesuaikan kamar tujuan selama tagihan belum lunas.
// Menggantikan move() di MoveSheet App.tsx:6219-6230.
export function pindahKamar(state, { tenantId, targetRoomId, actor = "Pemilik" }) {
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
  let next = {
    ...state,
    tenants: state.tenants.map((t) => (t.id === tenant.id ? { ...t, roomId: to.id } : t)),
    bills: bill
      ? state.bills.map((b) => (b.id === bill.id ? { ...b, roomId: to.id } : b))
      : state.bills,
    // KUNCI PERBAIKAN: semua pembayaran tagihan berjalan ikut kamar tujuan,
    // termasuk yang ditolak/menunggu, supaya cocok dengan bill.roomId.
    payments: bill
      ? state.payments.map((p) => (p.billId === bill.id ? { ...p, roomId: to.id } : p))
      : state.payments,
    // Tiket terbuka penghuni ini ikut kamar tujuan; tiket selesai = riwayat, tetap.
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
// Pendukung P1-1: nominal transfer di WA = SISA (sebelumnya model.ts:357
// memakai bill.total). Kembalikan baris pengganti untuk waDraft.
export function barisNominalWa(state, bill) {
  const sisa = sisaOf(state, bill);
  return (
    `Nominal yang perlu ditransfer persis: ${rp(sisa)}` +
    (sisa === bill.total
      ? ` (ada kode unik ${bill.kodeUnik} supaya pembayaranmu langsung ketahuan dari kamar mana; kode ini jadi potongan bulan depan sesudah tagihan lunas).`
      : ` (sisa tagihan sesudah pembayaran sebagian; total awal ${rp(bill.total)}).`)
  );
}

// Pendukung P1-2: normalisasi status semua tagihan dari pembayaran nyata.
// Panggil sesudah impor/sinkron/saveState sebelum validateState, supaya
// status "lunas" tanpa pembayaran tidak bisa masuk.
export function normalisasiStatusTagihan(state) {
  return { ...state, bills: state.bills.map((b) => recomputeBill(state, b)) };
}

// ---------------------------------------------------------------------------
// Prorata sebanding hari tinggal (keputusan Amin 22 Des 2026) — rumus
// SAMA PERSIS klien src/model.ts prorataSewa: masuk tanggal D tinggal
// D..akhir bulan (inklusif); keluar tanggal D tinggal 1..D, sisanya
// belum terpakai. Pembulatan rupiah terdekat. Masuk tgl 1 = penuh.
/** Hari dalam bulan periode "YYYY-MM". */
export function hariDalamBulan(period) {
  const [y = 2026, mo = 1] = String(period).split("-").map(Number);
  return new Date(y, mo, 0).getDate();
}
export function prorataSewa(sewaPenuh, tanggal, period, arah) {
  const hariBulan = hariDalamBulan(period);
  // QA-43: masuk bulan lampau, tagihan periode ini sebulan penuh.
  if (arah === "masuk" && String(tanggal).slice(0, 7) < period) {
    return { jumlah: sewaPenuh, hariTinggal: hariBulan, hariBulan, belumTerpakai: 0 };
  }
  const d = Math.min(hariBulan, Math.max(1, Number(String(tanggal).slice(8, 10)) || 1));
  const hariTinggal = arah === "masuk" ? hariBulan - d + 1 : d;
  const jumlah = Math.round((sewaPenuh * hariTinggal) / hariBulan);
  return { jumlah, hariTinggal, hariBulan, belumTerpakai: sewaPenuh - jumlah };
}

/** QA-43: sama persis klien src/model.ts sewaBelumTerpakaiKeluar —
 * masuk+keluar bulan sama tidak kena prorata dua kali. */
export function sewaBelumTerpakaiKeluar(sewaKomponen, sewaPenuh, masuk, tanggalKeluar, period) {
  const hariBulan = hariDalamBulan(period);
  if (String(masuk).slice(0, 7) === period && String(tanggalKeluar).slice(0, 7) === period) {
    const dMasuk = Math.min(hariBulan, Math.max(1, Number(String(masuk).slice(8, 10)) || 1));
    const dKeluar = Math.min(hariBulan, Math.max(dMasuk, Number(String(tanggalKeluar).slice(8, 10)) || dMasuk));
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

/** Normalisasi nomor WA ke 62... — sama persis normalizeWa klien. */
export function normalisasiWa(raw) {
  let digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  return digits;
}

/**
 * State TERFILTER untuk satu penghuni (QA-18): hanya kamar + dirinya
 * (KTP kosong), tagihan/pembayaran/tiket dirinya, meteran kamarnya,
 * profil kos seperlunya untuk membayar (nama, alamat, bank/rekening/
 * atas nama/QRIS). Pengeluaran, riwayat periode, dan aktivitas pemilik
 * tidak pernah ikut. Field kos lain dikosongkan supaya bentuknya tetap
 * KosState utuh di klien tanpa membocorkan data pemilik.
 */
export function stateUntukPenghuni(state, tenantId) {
  const tenant = state.tenants.find((t) => t.id === tenantId);
  if (!tenant) fail("Penghuni tidak ditemukan.");
  const kos = state.kos ?? {};
  return {
    version: state.version, today: state.today, period: state.period,
    contoh: state.contoh,
    kos: {
      unitId: "", nama: kos.nama ?? "", alamat: kos.alamat ?? "",
      provinsi: "", kabkota: "", kecamatan: "", desa: "",
      provinsiId: "", kabkotaId: "", kecamatanId: "", desaId: "",
      pemilik: "", penjaga: "", waPemilik: "", waPenjaga: "",
      bank: kos.bank ?? "", rekening: kos.rekening ?? "",
      atasNama: kos.atasNama ?? "", qrisNote: kos.qrisNote ?? "",
      qrisImageKey: kos.qrisImageKey ?? null,
      tarifListrik: 0, tarifAir: 0, waMode: "semi",
    },
    rooms: state.rooms.filter((r) => r.id === tenant.roomId),
    tenants: [{ ...tenant, ktp: "" }],
    bills: state.bills.filter((b) => b.tenantId === tenant.id),
    payments: state.payments.filter((p) => p.tenantId === tenant.id),
    tickets: state.tickets.filter(
      (t) => t.tenantId === tenant.id || (t.tenantId == null && t.roomId === tenant.roomId)),
    meters: state.meters.filter((m) => m.roomId === tenant.roomId),
    expenses: [], history: [], activity: [],
  };
}
