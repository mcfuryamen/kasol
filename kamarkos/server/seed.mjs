const TARIF_LISTRIK = 1500;
const TARIF_AIR = 6e3;
const ROOMS = [
  ...["A1", "A2", "A3", "A4", "A5", "A6"].map((nama) => ({
    id: `kamar-${nama.toLowerCase()}`,
    nama,
    harga: 85e4,
    tarifTambahan: 15e4,
    fasilitas: "Kamar mandi dalam, AC"
  })),
  ...["B1", "B2", "B3", "B4", "B5", "B6"].map((nama) => ({
    id: `kamar-${nama.toLowerCase()}`,
    nama,
    harga: 7e5,
    tarifTambahan: 15e4,
    fasilitas: "Kamar mandi luar, kipas"
  }))
];
const TENANTS = [
  { room: "A1", nama: "Rina Amelia", wa: "6281234500101", masuk: "2026-08-05", jatuhTempoHari: 5, orang: 1, deposit: 5e5, kwh: 42, m3: 4, lain: 5e4, lainLabel: "WiFi", kreditLalu: 112, kodeUnik: 137, status: "lunas", metode: "transfer", dicatatOleh: "Bu Ratna (pemilik)", tanggalBayar: "2026-12-04", ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220101" },
  { room: "A2", nama: "Dedi Saputra", wa: "6281234500102", masuk: "2026-09-05", jatuhTempoHari: 5, orang: 1, deposit: 5e5, kwh: 55, m3: 5, lain: 5e4, lainLabel: "WiFi", kreditLalu: 98, kodeUnik: 214, status: "menunggu", metode: "transfer", dicatatOleh: "Penghuni (kirim bukti)", tanggalBayar: "2026-12-10", ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220102" },
  { room: "A3", nama: "Sari Wulandari", wa: "6281234500103", masuk: "2026-07-10", jatuhTempoHari: 10, orang: 2, deposit: 75e4, kwh: 68, m3: 7, lain: 5e4, lainLabel: "WiFi", kreditLalu: 176, kodeUnik: 321, status: "sebagian", metode: "tunai", dicatatOleh: "Pak Slamet (penjaga)", tanggalBayar: "2026-12-09", jumlahSebagian: 5e5, ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220103" },
  { room: "A4", nama: "Budi Hartono", wa: "6281234500104", masuk: "2026-06-03", jatuhTempoHari: 3, orang: 1, deposit: 5e5, kwh: 38, m3: 4, lain: 0, lainLabel: "", kreditLalu: 145, kodeUnik: 428, status: "belum", ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220104" },
  { room: "A5", nama: "Maya Putri", wa: "6281234500105", masuk: "2026-10-07", jatuhTempoHari: 7, orang: 1, deposit: 5e5, kwh: 47, m3: 5, lain: 5e4, lainLabel: "WiFi", kreditLalu: 201, kodeUnik: 509, status: "perluDicek", metode: "transfer", dicatatOleh: "Penghuni (kirim bukti)", tanggalBayar: "2026-12-10", jumlahTransferBeda: 9e5, ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220105" },
  { room: "B1", nama: "Andi Pratama", wa: "6281234500106", masuk: "2026-05-05", jatuhTempoHari: 5, orang: 1, deposit: 4e5, kwh: 30, m3: 3, lain: 25e3, lainLabel: "Parkir motor", kreditLalu: 87, kodeUnik: 613, status: "lunas", metode: "tunai", dicatatOleh: "Pak Slamet (penjaga)", tanggalBayar: "2026-12-05", ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220106" },
  { room: "B2", nama: "Fitri Rahmawati", wa: "6281234500107", masuk: "2026-09-08", jatuhTempoHari: 8, orang: 1, deposit: 4e5, kwh: 35, m3: 4, lain: 5e4, lainLabel: "WiFi", kreditLalu: 154, kodeUnik: 702, status: "menunggu", metode: "qris", dicatatOleh: "Penghuni (kirim bukti)", tanggalBayar: "2026-12-11", ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220107" },
  { room: "B3", nama: "Joko Susilo", wa: "6281234500108", masuk: "2026-11-12", jatuhTempoHari: 12, orang: 1, deposit: 4e5, kwh: 28, m3: 3, lain: 0, lainLabel: "", kreditLalu: 0, kodeUnik: 815, status: "belum", ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220108" },
  { room: "B4", nama: "Lilis Suryani", wa: "6281234500109", masuk: "2026-04-05", jatuhTempoHari: 5, orang: 1, deposit: 4e5, kwh: 33, m3: 4, lain: 5e4, lainLabel: "WiFi", kreditLalu: 119, kodeUnik: 246, status: "lunas", metode: "transfer", dicatatOleh: "Bu Ratna (pemilik)", tanggalBayar: "2026-12-03", ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220109" },
  { room: "B5", nama: "Rudi Gunawan", wa: "6281234500110", masuk: "2026-03-05", jatuhTempoHari: 5, orang: 1, deposit: 4e5, kwh: 31, m3: 3, lain: 25e3, lainLabel: "Parkir motor", kreditLalu: 163, kodeUnik: 357, status: "lunas", metode: "transfer", dicatatOleh: "Bu Ratna (pemilik)", tanggalBayar: "2026-12-05", keluarPada: "2026-12-31", ktp: "3578\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220110" }
];
function seedStateJson() {
  const roomByName = new Map(ROOMS.map((r) => [r.nama, r]));
  const tenants = [];
  const bills = [];
  const payments = [];
  const meters = [];
  for (const t of TENANTS) {
    const room = roomByName.get(t.room);
    if (!room) continue;
    const tenantId = `penghuni-${t.room.toLowerCase()}`;
    const billId = `tagihan-${t.room.toLowerCase()}-2026-12`;
    tenants.push({
      id: tenantId,
      roomId: room.id,
      nama: t.nama,
      wa: t.wa,
      masuk: t.masuk,
      jatuhTempoHari: t.jatuhTempoHari,
      deposit: t.deposit,
      orang: t.orang,
      aktif: true,
      keluarPada: t.keluarPada ?? null,
      ktp: t.ktp,
      kredit: 0,
      catatanKeluar: t.keluarPada ? "Rencana keluar akhir Desember, deposit dikembalikan setelah cek kamar." : ""
    });
    const komponen = {
      sewa: room.harga + (t.orang - 1) * room.tarifTambahan,
      listrik: t.kwh * TARIF_LISTRIK,
      air: t.m3 * TARIF_AIR,
      lain: t.lain,
      kredit: -t.kreditLalu
    };
    const total = komponen.sewa + komponen.listrik + komponen.air + komponen.lain + komponen.kredit + t.kodeUnik;
    const jatuhTempo = `2026-12-${String(t.jatuhTempoHari).padStart(2, "0")}`;
    bills.push({
      id: billId,
      roomId: room.id,
      tenantId,
      period: "2026-12",
      komponen,
      lainLabel: t.lainLabel,
      kodeUnik: t.kodeUnik,
      total,
      status: t.status,
      jatuhTempo,
      waSentAt: t.status === "belum" && t.room === "A4" ? "2026-12-08" : null
    });
    meters.push(
      {
        id: `meter-${t.room.toLowerCase()}-listrik-2026-12`,
        roomId: room.id,
        period: "2026-12",
        jenis: "listrik",
        awal: 1200 + t.kwh * 7,
        akhir: 1200 + t.kwh * 7 + t.kwh,
        tarif: TARIF_LISTRIK,
        fotoKey: null,
        dicatatOleh: "Pak Slamet (penjaga)",
        tanggal: "2026-12-01"
      },
      {
        id: `meter-${t.room.toLowerCase()}-air-2026-12`,
        roomId: room.id,
        period: "2026-12",
        jenis: "air",
        awal: 300 + t.m3 * 11,
        akhir: 300 + t.m3 * 11 + t.m3,
        tarif: TARIF_AIR,
        fotoKey: null,
        dicatatOleh: "Pak Slamet (penjaga)",
        tanggal: "2026-12-01"
      }
    );
    if (t.status === "lunas" || t.status === "menunggu" || t.status === "perluDicek" || t.status === "sebagian") {
      payments.push({
        id: `bayar-${t.room.toLowerCase()}-2026-12-1`,
        billId,
        roomId: room.id,
        tenantId,
        jumlah: t.status === "sebagian" ? t.jumlahSebagian ?? 0 : t.status === "perluDicek" ? t.jumlahTransferBeda ?? 0 : total,
        metode: t.metode ?? "transfer",
        status: t.status === "menunggu" ? "menunggu" : t.status === "perluDicek" ? "perluDicek" : "diterima",
        cocok: t.status === "menunggu" || t.status === "lunas",
        buktiKey: null,
        dicatatOleh: t.dicatatOleh ?? "Bu Ratna (pemilik)",
        tanggal: t.tanggalBayar ?? "2026-12-05",
        catatan: t.status === "perluDicek" ? "Nominal transfer tidak sama dengan nominal unik tagihan." : t.status === "sebagian" ? "Cicilan pertama, sisanya dijanjikan minggu depan." : ""
      });
    }
  }
  const state = {
    version: 2,
    today: "2026-12-11",
    period: "2026-12",
    contoh: true,
    kos: {
      nama: "Kos Melati [CONTOH]",
      alamat: "Jl. Melati No. 8",
      pemilik: "Bu Ratna",
      penjaga: "Pak Slamet",
      waPemilik: "6281234500000",
      waPenjaga: "6281234500001",
      bank: "BCA",
      rekening: "1234567890",
      atasNama: "Ratna Wijaya",
      qrisNote: "QRIS atas nama Kos Melati",
      qrisImageKey: null,
      tarifListrik: TARIF_LISTRIK,
      tarifAir: TARIF_AIR,
      waMode: "semi"
    },
    rooms: ROOMS,
    tenants,
    bills,
    payments,
    meters,
    tickets: [
      { id: "tiket-1", roomId: "kamar-a4", tenantId: "penghuni-a4", kategori: "Air", judul: "Keran kamar mandi bocor", keterangan: "Air netes terus, sudah lapor dari kemarin lusa.", status: "baru", penanggungJawab: "Pak Slamet (penjaga)", dibuat: "2026-12-07", selesaiPada: null, biaya: 0, fotoKey: null },
      { id: "tiket-2", roomId: "kamar-b2", tenantId: "penghuni-b2", kategori: "AC", judul: "AC tidak dingin", keterangan: "Sudah dibersihkan filternya, tetap hangat. Teknisi dijadwalkan besok.", status: "dikerjakan", penanggungJawab: "Pak Slamet (penjaga)", dibuat: "2026-12-09", selesaiPada: null, biaya: 0, fotoKey: null },
      { id: "tiket-3", roomId: "kamar-a1", tenantId: "penghuni-a1", kategori: "Listrik", judul: "Lampu kamar mandi mati", keterangan: "Diganti lampu baru.", status: "selesai", penanggungJawab: "Pak Slamet (penjaga)", dibuat: "2026-12-05", selesaiPada: "2026-12-06", biaya: 75e3, fotoKey: null },
      { id: "tiket-4", roomId: "kamar-b3", tenantId: "penghuni-b3", kategori: "Lainnya", judul: "WiFi lemot di lantai B", keterangan: "Sinyal putus-putus sejak semalam.", status: "baru", penanggungJawab: "Belum ditentukan", dibuat: "2026-12-10", selesaiPada: null, biaya: 0, fotoKey: null }
    ],
    expenses: [
      { id: "keluar-1", tanggal: "2026-12-06", kategori: "Perbaikan", keterangan: "Lampu kamar mandi A1", jumlah: 75e3, ticketId: "tiket-3" },
      { id: "keluar-2", tanggal: "2026-12-02", kategori: "Listrik umum", keterangan: "Token listrik area bersama", jumlah: 32e4, ticketId: null },
      { id: "keluar-3", tanggal: "2026-12-03", kategori: "Air", keterangan: "Tagihan PDAM", jumlah: 21e4, ticketId: null },
      { id: "keluar-4", tanggal: "2026-12-01", kategori: "Kebersihan", keterangan: "Iuran sampah dan kebersihan", jumlah: 15e4, ticketId: null }
    ],
    history: [
      { period: "2026-07", label: "Jul", pemasukan: 685e4, pengeluaran: 92e4, okupansi: 9 },
      { period: "2026-08", label: "Agu", pemasukan: 724e4, pengeluaran: 86e4, okupansi: 10 },
      { period: "2026-09", label: "Sep", pemasukan: 751e4, pengeluaran: 104e4, okupansi: 10 },
      { period: "2026-10", label: "Okt", pemasukan: 718e4, pengeluaran: 79e4, okupansi: 10 },
      { period: "2026-11", label: "Nov", pemasukan: 762e4, pengeluaran: 98e4, okupansi: 11 }
    ],
    activity: [
      { id: "akt-1", tanggal: "2026-12-11", teks: "Fitri Rahmawati (B2) mengirim bukti QRIS, nominal cocok, menunggu konfirmasi.", oleh: "Sistem" },
      { id: "akt-2", tanggal: "2026-12-10", teks: "Dedi Saputra (A2) mengirim bukti transfer, nominal unik cocok.", oleh: "Sistem" },
      { id: "akt-3", tanggal: "2026-12-09", teks: "Pak Slamet mencatat tunai Rp500.000 dari Sari Wulandari (A3).", oleh: "Pak Slamet (penjaga)" },
      { id: "akt-4", tanggal: "2026-12-08", teks: "Pengingat WA terkirim ke Budi Hartono (A4).", oleh: "Bu Ratna (pemilik)" }
    ]
  };
  return JSON.stringify(state);
}
export {
  seedStateJson
};
