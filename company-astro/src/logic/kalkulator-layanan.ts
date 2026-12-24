/**
 * Logic hitung modal kalkulator layanan (wizard) — murni,
 * tanpa DOM, teruji lewat scripts/uji-kalkulator-layanan.mjs.
 *
 * Konsep rombak Amin 24 Des 2026 malam:
 *  - Kartu paket dasar HANYA dua tier berangka pertama
 *    (Basic/Standard; Custom tidak jadi kartu paket dasar).
 *  - Daftar modul lengkap per layanan (data/kalkulator-
 *    layanan.ts): spek termasuk paket terpilih otomatis
 *    tercentang + TERKUNCI; sisa modul bisa dicentang,
 *    tiap modul label HARGA IDEAL modul itu sendiri
 *    (menurut kompleksitasnya, bukan bagi rata selisih
 *    tier).
 *  - Estimasi SELALU angka = harga paket dasar dinamis
 *    paketanJasa + jumlah harga ideal modul tambahan
 *    tercentang manual yang belum termasuk paket +
 *    harga paket layanan LAIN terpilih (kelompok addons
 *    "Paket layanan lain" langkah 3, Amin 24 Des 2026
 *    malam lanjutan: dasar Company Profile boleh tambah
 *    paket Sistem Booking / Toko Online / dst).
 *    Label estimasi; harga final kesepakatan tertulis.
 *  - Paket layanan lain: dua tier berangka (Basic/
 *    Standard) dari SEMUA layanan selain layanan dasar
 *    terpilih (tidak dobel), harga + periode persis data
 *    dinamis paketanJasa layanan itu (SEO /bulan tampil
 *    /bulan; Google Bisnis mengikuti periodenya di data
 *    bila berlaku). Boleh gabung beberapa layanan, tapi
 *    satu paket per layanan lain — Basic dan Standard
 *    layanan yang sama tidak pernah ditagih dua-duanya.
 *    Periode campuran (mis. dasar sekali bayar + paket
 *    SEO /bulan): total gabungan awal tetap angka tanpa
 *    akhiran periode yang menyesatkan, tiap baris paket
 *    menampilkan periodenya sendiri + catatan periode.
 *  - UX ganti paket: modul yang dicentang manual TETAP
 *    tercentang saat pindah paket (selama belum termasuk
 *    paket baru ia tetap berbayar; begitu termasuk, ia
 *    terkunci tanpa biaya tambahan). Modul bawaan
 *    Standard yang tidak pernah dicentang manual lepas
 *    lagi saat balik ke Basic. Jadi pilihan user tidak
 *    pernah hilang diam-diam dan tidak pernah ditagih
 *    dua kali.
 */
import type { ModulTambahan } from '../data/kalkulator-layanan';

export interface TierKalk {
  nama: string;
  harga: number | null;
  hargaKesepakatan?: boolean;
  hari?: number | null;
  revisi?: number | null;
}

/** Satu layanan paketanJasa dinamis untuk kelompok paket layanan lain. */
export interface LayananKalk {
  slug: string;
  judul: string;
  judulEn: string;
  /** Akhiran periode harga layanan ini, mis. '/bulan'; '' bila tak berperiode. */
  periode: string;
  periodeEn: string;
  tiers: TierKalk[];
}

/** Satu pilihan paket (Basic/Standard) dari layanan lain. */
export interface PaketLayananLain {
  /** Kunci pilihan stabil: `<slug>::<nama tier>`. */
  kunci: string;
  slug: string;
  judul: string;
  judulEn: string;
  tierNama: string;
  harga: number;
  periode: string;
  periodeEn: string;
  hari: number | null;
  revisi: number | null;
}

export const kunciPaketLain = (slug: string, tierNama: string): string =>
  `${slug}::${tierNama}`;

/**
 * Semua pilihan paket layanan lain: dua tier berangka
 * (Basic/Standard; Custom kesepakatan tidak ikut) dari
 * tiap layanan SELAIN layanan dasar terpilih, urutan
 * layanan mengikuti data paketanJasa dinamis.
 */
export function daftarPaketLayananLain(
  layananList: LayananKalk[],
  slugDasar: string,
): PaketLayananLain[] {
  return layananList
    .filter((l) => l.slug !== slugDasar)
    .flatMap((l) => tierDasarWizard(l.tiers).map((t) => ({
      kunci: kunciPaketLain(l.slug, t.nama),
      slug: l.slug,
      judul: l.judul,
      judulEn: l.judulEn,
      tierNama: t.nama,
      harga: t.harga,
      periode: l.periode,
      periodeEn: l.periodeEn,
      hari: t.hari ?? null,
      revisi: t.revisi ?? null,
    })));
}

/**
 * Pilihan paket layanan lain yang sah dari kunci
 * tercentang: layanan dasar tidak pernah ikut (tidak
 * dobel), kunci tak dikenal dibuang, dan satu layanan
 * lain hanya menyumbang SATU paket — bila Basic +
 * Standard layanan sama sama-sama ada di kunci (keadaan
 * basi), pilihan terakhir yang menang. Hasil urut
 * mengikuti daftar pilihan.
 */
export function saringPaketLainTerpilih(
  daftar: PaketLayananLain[],
  terpilihKunci: string[],
): PaketLayananLain[] {
  const perKunci = new Map(daftar.map((p) => [p.kunci, p]));
  const perSlug = new Map<string, PaketLayananLain>();
  for (const kunci of terpilihKunci) {
    const p = perKunci.get(kunci);
    if (p) perSlug.set(p.slug, p);
  }
  return daftar.filter((p) => perSlug.get(p.slug) === p);
}

/** Pecah isi tier jadi item checklist: koma di luar kurung jadi pemisah. */
export function pecahIsiTier(teks: string): string[] {
  const hasil: string[] = [];
  let buf = '';
  let kurung = 0;
  for (const c of teks) {
    if (c === '(') kurung++;
    if (c === ')') kurung = Math.max(0, kurung - 1);
    if (c === ',' && kurung === 0) { hasil.push(buf); buf = ''; continue; }
    buf += c;
  }
  if (buf.trim()) hasil.push(buf);
  return hasil
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1));
}

/** Dua tier berangka pertama urut harga naik = kartu paket dasar wizard. */
export const tierDasarWizard = (tiers: TierKalk[]): (TierKalk & { harga: number })[] =>
  tiers
    .filter((t): t is TierKalk & { harga: number } => t.harga != null && t.harga > 0)
    .sort((a, b) => a.harga - b.harga)
    .slice(0, 2);

/** Indeks paket dasar di antara dua tier wizard (0 = Basic, 1 = Standard). */
export function indeksTierDasar(tiers: TierKalk[], tierDasarNama: string): number {
  const idx = tierDasarWizard(tiers).findIndex((t) => t.nama === tierDasarNama);
  return idx < 0 ? 0 : idx;
}

/** Modul termasuk paket dasar terpilih (tercentang + terkunci)? */
export const modulTermasuk = (modul: ModulTambahan, indeksDasar: number): boolean =>
  modul.tingkat === 'basic' || (modul.tingkat === 'standard' && indeksDasar >= 1);

export interface HasilModal {
  /** Harga paket dasar berangka (dinamis paketanJasa). */
  dasar: number;
  namaDasar: string;
  indeksDasar: number;
  /** Modul termasuk paket terpilih (terkunci tercentang). */
  modulTermasuk: ModulTambahan[];
  /** Modul tambahan tercentang manual yang berbayar harga ideal. */
  modulTambahan: ModulTambahan[];
  /** Jumlah harga ideal modul tambahan tercentang. */
  tambahan: number;
  /** Paket layanan lain terpilih (satu per layanan, bukan layanan dasar). */
  paketLain: PaketLayananLain[];
  /** Jumlah harga paket layanan lain terpilih. */
  totalPaketLain: number;
  /** Estimasi total, selalu angka. */
  total: number;
}

export function hitungModal(opts: {
  tiers: TierKalk[];
  tierDasarNama: string;
  modul: ModulTambahan[];
  /** id modul yang dicentang manual oleh user. */
  terpilihManual: string[];
  /** Slug layanan dasar terpilih (dikecualikan dari paket layanan lain). */
  slugDasar?: string;
  /** Semua layanan paketanJasa dinamis untuk kelompok paket layanan lain. */
  layananLain?: LayananKalk[];
  /** Kunci paket layanan lain yang dicentang user. */
  terpilihPaketLain?: string[];
}): HasilModal {
  const wizard = tierDasarWizard(opts.tiers);
  const indeksDasar = indeksTierDasar(opts.tiers, opts.tierDasarNama);
  const tier = wizard[indeksDasar] ?? { nama: opts.tierDasarNama, harga: 0 };
  // Dedupe id modul (P1 QA 25 Des 2026): slug sama dari
  // addon global + spesifik layanan tidak boleh terhitung
  // dua kali hanya karena satu id dicentang. Kemunculan
  // pertama menang (normalisasi menaruh spesifik di depan
  // global untuk slug yang sama).
  const modulUnik = [...opts.modul.reduce((peta, md) => {
    if (!peta.has(md.id)) peta.set(md.id, md);
    return peta;
  }, new Map<string, ModulTambahan>()).values()];
  const termasuk = modulUnik.filter((md) => modulTermasuk(md, indeksDasar));
  const tambahanModul = modulUnik.filter(
    (md) => !modulTermasuk(md, indeksDasar) && opts.terpilihManual.includes(md.id),
  );
  const tambahan = tambahanModul.reduce((j, md) => j + md.hargaIdeal, 0);
  const paketLain = saringPaketLainTerpilih(
    daftarPaketLayananLain(opts.layananLain ?? [], opts.slugDasar ?? ''),
    opts.terpilihPaketLain ?? [],
  );
  const totalPaketLain = paketLain.reduce((j, p) => j + p.harga, 0);
  return {
    dasar: tier.harga,
    namaDasar: tier.nama,
    indeksDasar,
    modulTermasuk: termasuk,
    modulTambahan: tambahanModul,
    tambahan,
    paketLain,
    totalPaketLain,
    total: tier.harga + tambahan + totalPaketLain,
  };
}

export const formatRupiahKalk = (n: number): string =>
  'Rp' + n.toLocaleString('id-ID');

export interface TeksModal {
  utama: string;
  dekat: string;
  catatan: string;
}

/**
 * Periode efektif satu modul tambahan: periode addon
 * sendiri bila diisi Control, kosong = ikut periode
 * layanan dasar. ' sekali bayar'/' one-time' setara
 * tanpa periode (dasar tanpa akhiran = sekali bayar),
 * jadi dinormalkan ke '' supaya tidak dianggap campuran
 * palsu melawan dasar tanpa akhiran.
 */
export function periodeEfektifModul(
  md: ModulTambahan,
  periode: string,
  periodeEn: string,
  en: boolean,
): string {
  const sendiri = en ? (md.periodeEn ?? '') : (md.periode ?? '');
  const per = sendiri || (en ? periodeEn : periode);
  return per === ' sekali bayar' || per === ' one-time' ? '' : per;
}

/**
 * Periode campuran? Ada komponen terpilih — modul
 * tambahan ATAU paket layanan lain — yang periode
 * efektifnya beda dari paket dasar (mis. dasar SEO
 * /bulan + modul sekali bayar, atau dasar sekali bayar
 * + modul /bulan; P1 QA 25 Des 2026). Total gabungan
 * awal tetap angka, tapi akhiran periode dasar tidak
 * ditempel ke total supaya tidak menyesatkan; tiap
 * baris menampilkan periodenya sendiri.
 */
export function periodeCampuran(
  hasil: HasilModal,
  periode: string,
  periodeEn: string,
  en: boolean,
): boolean {
  const perMentah = en ? periodeEn : periode;
  const per = perMentah === ' sekali bayar' || perMentah === ' one-time' ? '' : perMentah;
  const samakan = (x: string) => (x === ' sekali bayar' || x === ' one-time' ? '' : x);
  return hasil.paketLain.some((p) => samakan(en ? p.periodeEn : p.periode) !== per)
    || hasil.modulTambahan.some(
      (md) => periodeEfektifModul(md, periode, periodeEn, en) !== per,
    );
}

/** Teks estimasi dua bahasa; periode = akhiran harga data (mis. '/bulan'). */
export function teksEstimasiModal(
  hasil: HasilModal,
  periode: string,
  periodeEn: string,
  en: boolean,
): TeksModal {
  const per = en ? periodeEn : periode;
  const campuran = periodeCampuran(hasil, periode, periodeEn, en);
  const catatanPeriode = campuran
    ? (en
      ? ' The total is a combined initial figure; modules/packages with a period (e.g. /month) are paid per their own period, one-time items once — see each line in the summary.'
      : ' Totalnya gabungan awal; modul/paket berperiode (mis. /bulan) dibayar mengikuti periodenya masing-masing, yang sekali bayar cukup sekali — lihat tiap baris di ringkasan.')
    : '';
  const catatan = (en
    ? 'Initial estimate: base package price plus the ideal price of each extra module and the price of each other service package you picked. Not a final offer — the final price is agreed in writing before starting, after your needs are examined.'
    : 'Estimasi awal: harga paket dasar ditambah harga ideal tiap modul tambahan dan harga paket layanan lain pilihanmu. Bukan penawaran final — harga final disepakati tertulis sebelum mulai, setelah kebutuhanmu dibedah.')
    + catatanPeriode;
  const bagian: string[] = [];
  if (hasil.modulTambahan.length) {
    // Akhiran jumlah modul = periode efektif modulnya
    // sendiri (kosong = ikut layanan dasar), BUKAN selalu
    // periode dasar; beda-beda antar modul = tanpa akhiran,
    // rincian per baris di ringkasan yang menyebutnya.
    const perModul = hasil.modulTambahan.map(
      (md) => (en ? (md.periodeEn ?? '') : (md.periode ?? '')) || per,
    );
    const akhiranModul = perModul.every((x) => x === perModul[0]) ? perModul[0] : '';
    bagian.push(en
      ? `${hasil.modulTambahan.length} extra module${hasil.modulTambahan.length > 1 ? 's' : ''} ${formatRupiahKalk(hasil.tambahan)}${akhiranModul}`
      : `${hasil.modulTambahan.length} modul tambahan ${formatRupiahKalk(hasil.tambahan)}${akhiranModul}`);
  }
  if (hasil.paketLain.length) {
    // Akhiran periode jumlah paket lain hanya bila semua
    // paket lain seperiode; campuran tampil per baris saja.
    const perPaketLain = hasil.paketLain.map((p) => (en ? p.periodeEn : p.periode));
    const akhiran = perPaketLain.every((x) => x === perPaketLain[0]) ? perPaketLain[0] : '';
    bagian.push(en
      ? `${hasil.paketLain.length} other service package${hasil.paketLain.length > 1 ? 's' : ''} ${formatRupiahKalk(hasil.totalPaketLain)}${akhiran}`
      : `${hasil.paketLain.length} paket layanan lain ${formatRupiahKalk(hasil.totalPaketLain)}${akhiran}`);
  }
  const rincian = bagian.length
    ? ` + ${bagian.join(' + ')}`
    : (en ? ', no extra modules yet' : ', belum ada modul tambahan');
  return {
    utama: `${formatRupiahKalk(hasil.total)}${campuran ? '' : per}`,
    dekat: en
      ? `${hasil.namaDasar} package ${formatRupiahKalk(hasil.dasar)}${per}${rincian}. ${hasil.modulTermasuk.length} specs are already included in the package.`
      : `Paket ${hasil.namaDasar} ${formatRupiahKalk(hasil.dasar)}${per}${rincian}. ${hasil.modulTermasuk.length} spek sudah termasuk paket.`,
    catatan,
  };
}

/** Pesan WhatsApp: layanan + paket dasar + modul + paket layanan lain + estimasi angka. */
export function pesanWhatsappModal(opts: {
  judul: string;
  judulEn: string;
  tierDasarNama: string;
  jumlahTermasuk: number;
  /** Baris modul tambahan siap tampil, mis. "- Modul rekrutmen (+Rp1.750.000)". */
  barisModul: string[];
  /** Baris paket layanan lain siap tampil, mis. "- Sistem Booking / Reservasi — Basic (+Rp2.000.000)". */
  barisPaketLain?: string[];
  /** true bila ada paket berperiode beda dari paket dasar (mis. SEO /bulan). */
  periodeCampuran?: boolean;
  estimasiUtama: string;
  en: boolean;
}): string {
  const barisPaketLain = opts.barisPaketLain ?? [];
  if (opts.en) {
    return [
      `Hi, I want to talk about ${opts.judulEn}.`,
      `Base package: ${opts.tierDasarNama} (${opts.jumlahTermasuk} specs included).`,
      ...(opts.barisModul.length
        ? ['Extra modules:', ...opts.barisModul]
        : ['Extra modules: none.']),
      ...(barisPaketLain.length
        ? ['Other service packages:', ...barisPaketLain]
        : ['Other service packages: none.']),
      `Initial estimate: ${opts.estimasiUtama}.`,
      ...(opts.periodeCampuran
        ? ['Note: combined initial total; modules/packages with a period (e.g. /month) are paid per their own period, one-time items once.']
        : []),
      'My needs: ',
    ].join('\n');
  }
  return [
    `Halo, gue mau ngobrol soal ${opts.judul}.`,
    `Paket dasar: ${opts.tierDasarNama} (${opts.jumlahTermasuk} spek termasuk).`,
    ...(opts.barisModul.length
      ? ['Modul tambahan:', ...opts.barisModul]
      : ['Modul tambahan: tidak ada.']),
    ...(barisPaketLain.length
      ? ['Paket layanan lain:', ...barisPaketLain]
      : ['Paket layanan lain: tidak ada.']),
    `Estimasi awal: ${opts.estimasiUtama}.`,
    ...(opts.periodeCampuran
      ? ['Catatan: total gabungan awal; modul/paket berperiode (mis. /bulan) dibayar mengikuti periodenya masing-masing, yang sekali bayar cukup sekali.']
      : []),
    'Kebutuhan gue: ',
  ].join('\n');
}
