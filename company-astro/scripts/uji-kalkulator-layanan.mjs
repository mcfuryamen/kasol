#!/usr/bin/env node
/* Uji logic wizard kalkulator layanan:
   node --experimental-strip-types scripts/uji-kalkulator-layanan.mjs
   Konsep rombak Amin 24 Des 2026 malam: kartu paket dasar
   hanya Basic/Standard, daftar modul lengkap per layanan,
   spek termasuk tercentang terkunci, sisa modul harga
   IDEAL per modul (bukan bagi rata selisih tier), estimasi
   selalu angka = paket dasar dinamis + modul tambahan
   (termasuk addons luar paket antar cabang/akuntansi/
   pajak-e-Faktur/kurir/payment gateway/marketplace/CRM/
   HRD-absensi) + paket Basic/Standard layanan lain.
   Harga paket di sini fixture seed paketanJasa. */
import assert from 'node:assert/strict';
import { koleksiKalkulatorSeed, modulKalkulatorUntuk, modulKalkulatorPerSlug, normalisasiKalkulator, slugAmanKalkulator } from '../src/data/kalkulator-layanan.ts';
import {
  daftarPaketLayananLain, hitungModal, kunciPaketLain, modulTermasuk,
  pecahIsiTier, periodeCampuran, pesanWhatsappModal, saringPaketLainTerpilih,
  teksEstimasiModal, tierDasarWizard,
} from '../src/logic/kalkulator-layanan.ts';

// Harga seed 9 kategori: [slug, tier1, tier2]
const seed = [
  ['company-profile', 2500000, 4500000],
  ['toko-online', 4500000, 7500000],
  ['sistem-kasir', 5000000, 9500000],
  ['sistem-booking', 2000000, 3500000],
  ['perbaikan-bug', 500000, 1000000],
  ['katalog-whatsapp', 750000, 1500000],
  ['jasa-ai', 1500000, 3000000],
  ['optimasi-seo', 1500000, 3500000],
  ['google-bisnis', 1000000, 1500000],
];
const tiersDari = (basic, standard) => [
  { nama: 'Basic', harga: basic },
  { nama: 'Standard', harga: standard },
  { nama: 'Custom', harga: null, hargaKesepakatan: true },
];
assert.equal(Object.keys(modulKalkulatorPerSlug).length, 9, '9 layanan');

for (const [slug, basic, standard] of seed) {
  const modul = modulKalkulatorUntuk(slug);
  const grup = (t) => modul.filter((m) => m.tingkat === t);
  assert.ok(modul.length >= 37, `${slug}: daftar modul sangat lengkap (${modul.length})`);
  assert.ok(new Set(modul.map((m) => m.kategori)).size >= 5,
    `${slug}: terkelompok >=5 kategori`);
  for (const m of modul) assert.ok(m.kategori && m.kategoriEn,
    `${slug}/${m.id}: kategori dua bahasa`);
  assert.ok(grup('basic').length >= 3, `${slug}: spek Basic ada`);
  assert.ok(grup('standard').length >= 2, `${slug}: modul Standard ada`);
  assert.ok(grup('tambahan').length >= 28, `${slug}: modul tambahan sangat lengkap`);
  assert.equal(new Set(modul.map((m) => m.id)).size, modul.length, `${slug}: id unik`);
  for (const m of modul) {
    assert.ok(m.label && m.labelEn, `${slug}/${m.id}: label dua bahasa`);
    if (m.tingkat === 'basic') assert.equal(m.hargaIdeal, 0, `${slug}/${m.id}: Basic termasuk`);
    else assert.ok(m.hargaIdeal > 0, `${slug}/${m.id}: harga ideal berangka`);
  }
  // Harga ideal BUKAN bagi rata: dalam satu layanan harga modul bervariasi.
  const hargaTambahan = new Set(grup('tambahan').map((m) => m.hargaIdeal));
  assert.ok(hargaTambahan.size >= 3, `${slug}: harga ideal bervariasi per kompleksitas`);

  const tiers = tiersDari(basic, standard);
  assert.deepEqual(tierDasarWizard(tiers).map((t) => t.nama), ['Basic', 'Standard'],
    `${slug}: kartu wizard hanya Basic/Standard`);

  // Basic polos: estimasi = harga Basic, spek Basic termasuk terkunci.
  let h = hitungModal({ tiers, tierDasarNama: 'Basic', modul, terpilihManual: [] });
  assert.deepEqual([h.total, h.tambahan], [basic, 0], `${slug}: Basic polos angka`);
  assert.equal(h.modulTermasuk.length, grup('basic').length, `${slug}: termasuk Basic`);
  assert.ok(h.modulTermasuk.every((m) => modulTermasuk(m, 0)), `${slug}: terkunci Basic`);

  // Standard polos: spek Basic+Standard termasuk, total = harga Standard.
  h = hitungModal({ tiers, tierDasarNama: 'Standard', modul, terpilihManual: [] });
  assert.deepEqual([h.total, h.tambahan], [standard, 0], `${slug}: Standard polos angka`);
  assert.equal(h.modulTermasuk.length,
    grup('basic').length + grup('standard').length, `${slug}: termasuk Standard`);

  // Basic + 1 modul Standard manual = Basic + harga ideal modul itu.
  const mStd = grup('standard')[0];
  h = hitungModal({ tiers, tierDasarNama: 'Basic', modul, terpilihManual: [mStd.id] });
  assert.equal(h.total, basic + mStd.hargaIdeal, `${slug}: Basic + modul Standard satuan`);

  // Pindah ke Standard: modul manual itu jadi termasuk, tidak ditagih lagi.
  h = hitungModal({ tiers, tierDasarNama: 'Standard', modul, terpilihManual: [mStd.id] });
  assert.deepEqual([h.total, h.tambahan], [standard, 0],
    `${slug}: modul manual termasuk Standard tidak dobel tagih`);

  // Balik ke Basic: centangan manual tetap, berbayar lagi harga idealnya.
  h = hitungModal({ tiers, tierDasarNama: 'Basic', modul, terpilihManual: [mStd.id] });
  assert.equal(h.total, basic + mStd.hargaIdeal, `${slug}: centangan manual awet turun paket`);

  // Standard + modul tambahan = Standard + harga ideal modul itu.
  const mTamb = grup('tambahan')[0];
  h = hitungModal({ tiers, tierDasarNama: 'Standard', modul, terpilihManual: [mTamb.id] });
  assert.equal(h.total, standard + mTamb.hargaIdeal, `${slug}: Standard + modul tambahan`);

  // Semua modul tambahan sekaligus: tetap angka penuh.
  const semuaTamb = grup('tambahan');
  h = hitungModal({
    tiers, tierDasarNama: 'Basic', modul,
    terpilihManual: semuaTamb.map((m) => m.id),
  });
  assert.equal(h.total, basic + semuaTamb.reduce((j, m) => j + m.hargaIdeal, 0),
    `${slug}: Basic + semua modul tambahan angka penuh`);
}

// Contoh konkret harga ideal relevan: rekrutmen > analitik (company-profile).
const cp = modulKalkulatorUntuk('company-profile');
const hargaCp = (id) => cp.find((m) => m.id === id).hargaIdeal;
assert.equal(hargaCp('modul-rekrutmen'), 1750000);
assert.ok(hargaCp('modul-rekrutmen') > hargaCp('analitik-panduan'),
  'modul kompleks lebih mahal dari modul sederhana');
assert.ok(cp.some((m) => m.id === 'modul-booking') && cp.some((m) => m.id === 'cms')
  && cp.some((m) => m.id === 'multi-bahasa') && cp.some((m) => m.id === 'pembayaran-online'),
  'website: rekrutmen/booking/katalog/blog/CMS/multi-bahasa/pembayaran ada');

// Teks estimasi dua bahasa + periode, selalu angka.
const tiersSeo = tiersDari(1500000, 3500000);
const modulSeo = modulKalkulatorUntuk('optimasi-seo');
let h = hitungModal({
  tiers: tiersSeo, tierDasarNama: 'Basic', modul: modulSeo,
  terpilihManual: ['artikel-seo'],
});
let teks = teksEstimasiModal(h, '/bulan', '/month', false);
assert.equal(teks.utama, 'Rp2.500.000/bulan'); // 1,5jt + artikel SEO 1jt
assert.match(teks.catatan, /harga ideal/);
assert.match(teks.catatan, /disepakati tertulis/);
teks = teksEstimasiModal(h, '/bulan', '/month', true);
assert.equal(teks.utama, 'Rp2.500.000/month');
assert.doesNotMatch(teks.utama + teks.dekat, /kesepakatan|by agreement/);

// Pesan WhatsApp memuat layanan + paket + modul tambahan + estimasi angka.
const pesan = pesanWhatsappModal({
  judul: 'Website Company Profile', judulEn: 'Company Profile Website',
  tierDasarNama: 'Basic', jumlahTermasuk: 6,
  barisModul: ['- Modul rekrutmen: halaman karir + form lamaran + daftar pelamar (+Rp1.750.000)'],
  estimasiUtama: 'Rp4.250.000', en: false,
});
assert.match(pesan, /Website Company Profile/);
assert.match(pesan, /Paket dasar: Basic \(6 spek termasuk\)/);
assert.match(pesan, /Modul rekrutmen.*\+Rp1\.750\.000/);
assert.match(pesan, /Estimasi awal: Rp4\.250\.000/);

// Addons DI LUAR paket lengkap per layanan relevan (Amin
// 24 Des 2026 malam lanjutan): antar cabang/multi-outlet,
// akuntansi, pajak/e-Faktur, kurir, payment gateway,
// marketplace, CRM, HRD/absensi — harga ideal berangka,
// berkategori. SEO/Google Bisnis hanya yang relevan.
const intiAddons = [
  'company-profile', 'toko-online', 'sistem-kasir', 'sistem-booking',
  'perbaikan-bug', 'katalog-whatsapp', 'jasa-ai',
];
for (const slug of intiAddons) {
  const label = modulKalkulatorUntuk(slug).map((m) => m.label.toLowerCase()).join(' | ');
  for (const kata of ['akuntansi', 'e-faktur', 'kurir', 'payment gateway', 'marketplace', 'crm', 'hrd', 'absensi']) {
    assert.ok(label.includes(kata), `${slug}: addons luar paket memuat ${kata}`);
  }
  assert.ok(/antar cabang|multi-cabang|multi-outlet/.test(label),
    `${slug}: addons antar cabang/multi-outlet ada`);
}
for (const slug of ['optimasi-seo', 'google-bisnis']) {
  const label = modulKalkulatorUntuk(slug).map((m) => m.label.toLowerCase()).join(' | ');
  assert.ok(label.includes('multi-cabang') && label.includes('crm'),
    `${slug}: addons relevan multi-cabang + CRM ada`);
}

// Kelompok "Paket layanan lain": Basic/Standard 8 layanan
// lain, layanan dasar tidak dobel, harga+periode dinamis.
const judulSeed = {
  'company-profile': ['Website Company Profile', 'Company Profile Website'],
  'toko-online': ['Toko Online / Katalog Produk', 'Online Store / Product Catalogue'],
  'sistem-kasir': ['Sistem Kasir, Stok, dan Dashboard', 'POS, Stock, and Owner Dashboard System'],
  'sistem-booking': ['Sistem Booking / Reservasi', 'Booking / Reservation System'],
  'perbaikan-bug': ['Perbaikan Bug dan Pengembangan Website', 'Website Bug Fixes and Development'],
  'katalog-whatsapp': ['Katalog + Order WhatsApp (Pemula)', 'Catalogue + WhatsApp Orders (Starter)'],
  'jasa-ai': ['Jasa AI untuk Usaha', 'AI Services for Business'],
  'optimasi-seo': ['Optimasi SEO Website', 'Website SEO Optimization'],
  'google-bisnis': ['Google Bisnis (Google Business Profile)', 'Google Business Profile'],
};
const layananFixture = seed.map(([slug, basic, standard]) => ({
  slug,
  judul: judulSeed[slug][0],
  judulEn: judulSeed[slug][1],
  periode: slug === 'optimasi-seo' ? '/bulan' : '',
  periodeEn: slug === 'optimasi-seo' ? '/month' : '',
  tiers: slug === 'perbaikan-bug'
    ? [
      { nama: 'Audit + 1 Bug', harga: basic },
      { nama: 'Perbaikan Menengah', harga: standard },
      { nama: 'Custom', harga: null, hargaKesepakatan: true },
    ]
    : tiersDari(basic, standard),
}));
const daftarLainCp = daftarPaketLayananLain(layananFixture, 'company-profile');
assert.equal(daftarLainCp.length, 16, 'paket lain: 8 layanan x Basic/Standard');
assert.equal(new Set(daftarLainCp.map((p) => p.slug)).size, 8, 'paket lain: 8 layanan lain');
assert.ok(!daftarLainCp.some((p) => p.slug === 'company-profile'),
  'paket lain: layanan dasar tidak dobel');
assert.ok(daftarLainCp.every((p) => p.harga > 0 && p.tierNama !== 'Custom'),
  'paket lain: semua berangka, Custom tidak ikut');
const cariLain = (slug, tier) => daftarLainCp.find((p) => p.slug === slug && p.tierNama === tier);
assert.deepEqual(
  [cariLain('sistem-booking', 'Basic').harga, cariLain('toko-online', 'Standard').harga],
  [2000000, 7500000], 'paket lain: harga paket existing dinamis');
assert.equal(cariLain('optimasi-seo', 'Basic').periode, '/bulan',
  'paket lain: SEO periode /bulan tampil benar');
assert.equal(cariLain('google-bisnis', 'Basic').periode, '',
  'paket lain: Google Bisnis mengikuti periode data (seed tanpa periode)');
assert.ok(cariLain('perbaikan-bug', 'Audit + 1 Bug'),
  'paket lain: nama tier berangka non-Basic/Standard tetap tampil apa adanya');

// Contoh terverifikasi: Company Profile Basic 2,5jt +
// modul rekrutmen 1,75jt + Sistem Booking Basic 2jt +
// Toko Online Standard 7,5jt = Rp13.750.000.
h = hitungModal({
  tiers: tiersDari(2500000, 4500000), tierDasarNama: 'Basic',
  modul: cp, terpilihManual: ['modul-rekrutmen'],
  slugDasar: 'company-profile', layananLain: layananFixture,
  terpilihPaketLain: [
    kunciPaketLain('sistem-booking', 'Basic'),
    kunciPaketLain('toko-online', 'Standard'),
  ],
});
assert.deepEqual(h.paketLain.map((p) => [p.slug, p.tierNama, p.harga]), [
  ['toko-online', 'Standard', 7500000],
  ['sistem-booking', 'Basic', 2000000],
], 'paket lain terpilih urut data layanan');
assert.equal(h.totalPaketLain, 9500000);
assert.equal(h.total, 13750000, 'contoh: 2,5jt + 1,75jt + 2jt + 7,5jt = 13,75jt');
teks = teksEstimasiModal(h, '', '', false);
assert.equal(teks.utama, 'Rp13.750.000');
assert.match(teks.dekat, /2 paket layanan lain Rp9\.500\.000/);

// Basic + Standard layanan lain yang sama tidak dobel
// tagih: pilihan terakhir menang. Layanan dasar yang
// ikut tercentang (keadaan basi) dibuang.
const saring = saringPaketLainTerpilih(daftarLainCp, [
  kunciPaketLain('sistem-booking', 'Basic'),
  kunciPaketLain('sistem-booking', 'Standard'),
  kunciPaketLain('company-profile', 'Basic'),
  'kunci-ngawur',
]);
assert.deepEqual(saring.map((p) => [p.slug, p.tierNama, p.harga]),
  [['sistem-booking', 'Standard', 3500000]],
  'paket lain: satu per layanan, dasar tidak dobel, kunci ngawur dibuang');

// Periode campuran: dasar Company (sekali bayar) + paket
// SEO Basic Rp1,5jt/bulan = total gabungan angka tanpa
// akhiran menyesatkan + catatan periode.
h = hitungModal({
  tiers: tiersDari(2500000, 4500000), tierDasarNama: 'Basic',
  modul: cp, terpilihManual: [],
  slugDasar: 'company-profile', layananLain: layananFixture,
  terpilihPaketLain: [kunciPaketLain('optimasi-seo', 'Basic')],
});
assert.equal(h.total, 4000000, 'periode campuran: 2,5jt + 1,5jt/bulan = 4jt gabungan');
assert.equal(periodeCampuran(h, '', '', false), true);
teks = teksEstimasiModal(h, '', '', false);
assert.equal(teks.utama, 'Rp4.000.000', 'total campuran tanpa akhiran periode');
assert.match(teks.dekat, /1 paket layanan lain Rp1\.500\.000\/bulan/);
assert.match(teks.catatan, /dibayar mengikuti periodenya masing-masing/);
teks = teksEstimasiModal(h, '', '', true);
assert.equal(teks.utama, 'Rp4.000.000');
assert.match(teks.dekat, /1 other service package Rp1\.500\.000\/month/);

// Seperiode: dasar SEO /bulan + paket Google Bisnis yang
// di data berperiode /bulan (bila berlaku) = total /bulan.
const layananGoogleBulanan = layananFixture.map((l) => l.slug === 'google-bisnis'
  ? { ...l, periode: '/bulan', periodeEn: '/month' } : l);
h = hitungModal({
  tiers: tiersSeo, tierDasarNama: 'Basic', modul: modulSeo, terpilihManual: [],
  slugDasar: 'optimasi-seo', layananLain: layananGoogleBulanan,
  terpilihPaketLain: [kunciPaketLain('google-bisnis', 'Basic')],
});
assert.equal(h.total, 2500000, 'SEO Basic 1,5jt + Google Basic 1jt, sama-sama /bulan');
assert.equal(periodeCampuran(h, '/bulan', '/month', false), false);
assert.equal(teksEstimasiModal(h, '/bulan', '/month', false).utama, 'Rp2.500.000/bulan');
assert.equal(teksEstimasiModal(h, '/bulan', '/month', true).utama, 'Rp2.500.000/month');

// Pesan WA menyebut paket layanan lain terpilih + harga
// + periode, dua bahasa.
const pesanLain = pesanWhatsappModal({
  judul: 'Website Company Profile', judulEn: 'Company Profile Website',
  tierDasarNama: 'Basic', jumlahTermasuk: 6,
  barisModul: ['- Modul rekrutmen: halaman karir + form lamaran + daftar pelamar (+Rp1.750.000)'],
  barisPaketLain: [
    '- Toko Online / Katalog Produk — Standard (+Rp7.500.000)',
    '- Sistem Booking / Reservasi — Basic (+Rp2.000.000)',
    '- Optimasi SEO Website — Basic (+Rp1.500.000/bulan)',
  ],
  periodeCampuran: true,
  estimasiUtama: 'Rp15.250.000', en: false,
});
assert.match(pesanLain, /Paket layanan lain:/);
assert.match(pesanLain, /Sistem Booking \/ Reservasi — Basic \(\+Rp2\.000\.000\)/);
assert.match(pesanLain, /Optimasi SEO Website — Basic \(\+Rp1\.500\.000\/bulan\)/);
assert.match(pesanLain, /Estimasi awal: Rp15\.250\.000/);
assert.match(pesanLain, /dibayar mengikuti periodenya masing-masing/);
const pesanLainEn = pesanWhatsappModal({
  judul: 'Website Company Profile', judulEn: 'Company Profile Website',
  tierDasarNama: 'Basic', jumlahTermasuk: 6, barisModul: [],
  barisPaketLain: ['- Booking / Reservation System — Basic (+Rp2.000.000)'],
  estimasiUtama: 'Rp4.500.000', en: true,
});
assert.match(pesanLainEn, /Other service packages:/);
assert.match(pesanLainEn, /Booking \/ Reservation System — Basic \(\+Rp2\.000\.000\)/);
assert.match(pesanLainEn, /Initial estimate: Rp4\.500\.000/);

// Pecah isi tier: koma dalam kurung bukan pemisah.
assert.deepEqual(
  pecahIsiTier('Hingga 7 halaman (beranda, tentang, kontak), blog/artikel, SEO dasar.'),
  ['Hingga 7 halaman (beranda, tentang, kontak)', 'Blog/artikel', 'SEO dasar'],
);

// Koleksi dinamis Control: seed persis cadangan, roundtrip normalisasi.
const seedKoleksi = koleksiKalkulatorSeed();
const totalCadangan = Object.values(modulKalkulatorPerSlug).reduce((j, d) => j + d.length, 0);
assert.equal(seedKoleksi.addons.length, totalCadangan, 'seed addons = total modul cadangan');
for (const a of seedKoleksi.addons) {
  assert.ok(a.slug && a.judul && a.judulEn && a.paketSlug && a.kategori && a.kategoriEn, `seed ${a.paketSlug}/${a.slug} lengkap`);
  assert.equal(a.tayang, true);
  if (a.tingkat === 'basic') assert.equal(a.harga, 0);
  else assert.ok(a.harga > 0, `seed ${a.slug} harga ideal berangka`);
}
const roundtrip = normalisasiKalkulator(JSON.parse(JSON.stringify(seedKoleksi)));
assert.ok(roundtrip, 'seed ternormalisasi');
for (const [slug, daftar] of Object.entries(modulKalkulatorPerSlug)) {
  assert.deepEqual(
    roundtrip.perSlug[slug].map((m) => [m.id, m.label, m.labelEn, m.tingkat, m.kategori, m.kategoriEn, m.hargaIdeal]),
    daftar.map((m) => [m.id, m.label, m.labelEn, m.tingkat, m.kategori, m.kategoriEn, m.hargaIdeal]),
    `${slug}: roundtrip seed persis cadangan (urutan+label+kategori+harga)`,
  );
}
assert.equal(roundtrip.perSlug['optimasi-seo'][0].periode, '/bulan', 'periode SEO /bulan dari koleksi');
// Toleran rusak: koleksi kosong/rusak total -> null (cadangan kode).
for (const rusak of [null, undefined, 42, 'x', [], {}, { addons: 'x' }, { addons: [] },
  { addons: [{ judul: 'Tanpa harga', harga: null, paketSlug: 'company-profile' }] },
  { addons: [{ judul: 'Harga nol', harga: 0, tingkat: 'tambahan', paketSlug: 'company-profile' }] },
  { addons: [{ judul: 'Kesepakatan', harga: null, hargaKesepakatan: true, paketSlug: 'company-profile' }] },
]) assert.equal(normalisasiKalkulator(rusak), null, `rusak -> null: ${JSON.stringify(rusak)}`);
// Sebagian valid: yang rusak dibuang, tak dikenal ditoleransi, tanpa Rp0 karangan.
const sebagian = normalisasiKalkulator({
  judul: 'Uji', addons: [
    { slug: 'a', judul: 'Modul A', harga: '500000', tingkat: 'aneh', kategori: '', paketSlug: 'company-profile', urutan: 2, fieldAsing: 1 },
    { slug: 'b', judul: 'Modul B nonaktif', harga: 100000, tayang: false, paketSlug: 'company-profile', urutan: 1 },
    { slug: 'c', judul: 'Modul C semua layanan', judulEn: 'Module C', harga: 250000, paketSlug: '', urutan: 1 },
    { slug: 'a', judul: 'Duplikat A', harga: 999000, paketSlug: 'company-profile', urutan: 3 },
    { slug: 'd', judul: 'Basic termasuk', harga: 123000, tingkat: 'basic', paketSlug: 'company-profile', urutan: 0 },
    { slug: 'e', judul: 'Harga sampah', harga: 'abc', paketSlug: 'company-profile', urutan: 4 },
  ],
});
assert.deepEqual(sebagian.perSlug['company-profile'].map((m) => m.id), ['d', 'c', 'a'],
  'urutan + tayang + duplikat + harga sampah tersaring');
assert.equal(sebagian.perSlug['company-profile'].find((m) => m.id === 'd').hargaIdeal, 0, 'basic selalu termasuk');
assert.equal(sebagian.perSlug['company-profile'].find((m) => m.id === 'a').kategori, 'Lainnya');
assert.equal(sebagian.perSlug['toko-online'].map((m) => m.id).join(), 'c', 'paketSlug kosong = semua layanan');

// --- Perbaikan P1 QA addons 25 Des 2026 ---
// P1-1 periode per addon: total campuran tidak berlabel periode dasar.
const campur = normalisasiKalkulator({ addons: [
  { slug: 'sekali', judul: 'Sekali bayar', harga: 1000000, periode: 'sekali-bayar', urutan: 1, tayang: true, paketSlug: 'optimasi-seo', tingkat: 'tambahan' },
  { slug: 'bulanan', judul: 'Bulanan di kasir', harga: 500000, periode: 'per-bulan', urutan: 1, tayang: true, paketSlug: 'sistem-kasir', tingkat: 'tambahan' },
] });
let hCampur = hitungModal({ tiers: tiersDari(1500000, 3500000), tierDasarNama: 'Basic', modul: campur.perSlug['optimasi-seo'], terpilihManual: ['sekali'] });
assert.equal(periodeCampuran(hCampur, '/bulan', '/month', false), true, 'SEO /bulan + modul sekali = campuran');
let teksCampur = teksEstimasiModal(hCampur, '/bulan', '/month', false);
assert.equal(teksCampur.utama, 'Rp2.500.000', 'total campuran tanpa /bulan menyesatkan');
assert.match(teksCampur.dekat, /1 modul tambahan Rp1\.000\.000 sekali bayar/);
assert.match(teksCampur.catatan, /sekali bayar cukup sekali/);
hCampur = hitungModal({ tiers: tiersDari(5000000, 9500000), tierDasarNama: 'Basic', modul: campur.perSlug['sistem-kasir'], terpilihManual: ['bulanan'] });
assert.equal(periodeCampuran(hCampur, '', '', false), true, 'kasir sekali + modul /bulan = campuran');
teksCampur = teksEstimasiModal(hCampur, '', '', false);
assert.equal(teksCampur.utama, 'Rp5.500.000');
assert.match(teksCampur.dekat, /1 modul tambahan Rp500\.000\/bulan/);
assert.match(teksCampur.catatan, /Totalnya gabungan awal/);
// Seperiode tetap berlabel: SEO + modul per-bulan.
const seperiode = normalisasiKalkulator({ addons: [
  { slug: 'b', judul: 'Bulanan', harga: 700000, periode: 'per-bulan', tayang: true, paketSlug: 'optimasi-seo', tingkat: 'tambahan' },
] });
hCampur = hitungModal({ tiers: tiersDari(1500000, 3500000), tierDasarNama: 'Basic', modul: seperiode.perSlug['optimasi-seo'], terpilihManual: ['b'] });
assert.equal(teksEstimasiModal(hCampur, '/bulan', '/month', false).utama, 'Rp2.200.000/bulan', 'seperiode tetap /bulan');
// P1-2 slug sama global + spesifik: satu modul, harga spesifik, hitung sekali.
for (const urutanGlobalDulu of [true, false]) {
  const dup = normalisasiKalkulator({ addons: [
    { slug: 'sama', judul: 'Global', harga: 100000, urutan: urutanGlobalDulu ? 1 : 2, tayang: true, paketSlug: '', tingkat: 'tambahan' },
    { slug: 'sama', judul: 'Spesifik kasir', harga: 200000, urutan: urutanGlobalDulu ? 2 : 1, tayang: true, paketSlug: 'sistem-kasir', tingkat: 'tambahan' },
  ] });
  assert.deepEqual(dup.perSlug['sistem-kasir'].map((m) => [m.id, m.hargaIdeal]), [['sama', 200000]],
    'global+spesifik slug sama = satu modul spesifik di kasir');
  assert.deepEqual(dup.perSlug['toko-online'].map((m) => [m.id, m.hargaIdeal]), [['sama', 100000]],
    'layanan lain tetap dapat globalnya');
  const hDup = hitungModal({ tiers: tiersDari(5000000, 9500000), tierDasarNama: 'Basic', modul: dup.perSlug['sistem-kasir'], terpilihManual: ['sama'] });
  assert.equal(hDup.tambahan, 200000, 'centang satu id tidak dobel hitung');
}
// Konsumen hitungModal juga dedupe id mentah.
assert.equal(hitungModal({ tiers: tiersDari(5000000, 9500000), tierDasarNama: 'Basic',
  modul: [
    { id: 'x', label: 'X', labelEn: 'X', tingkat: 'tambahan', kategori: 'K', kategoriEn: 'K', hargaIdeal: 100000 },
    { id: 'x', label: 'X2', labelEn: 'X2', tingkat: 'tambahan', kategori: 'K', kategoriEn: 'K', hargaIdeal: 200000 },
  ], terpilihManual: ['x'] }).tambahan, 100000, 'hitungModal dedupe id');
// P1-4 slug teks bebas disanitasi; judul </script> lolos sebagai data
// (escape JSON di komponen yang menahan markup-nya).
assert.equal(slugAmanKalkulator('a"b\\c </script>'), 'a-b-c-script');
const slugAneh = normalisasiKalkulator({ addons: [
  { slug: 'a"b\\c', judul: '</script><b>X</b>', harga: 1000, tayang: true, paketSlug: 'Jasa AI!', tingkat: 'tambahan' },
] });
assert.equal(slugAneh.addons[0].slug, 'a-b-c');
assert.equal(slugAneh.addons[0].paketSlug, 'jasa-ai');
assert.ok(slugAneh.perSlug['jasa-ai'], 'paketSlug tersanitasi tetap mendarat');
// P2 murah: tayang 0/"tidak" sembunyi, harga "250.000" ambigu ditolak.
assert.equal(normalisasiKalkulator({ addons: [
  { slug: 'x', judul: 'X', harga: 1000, tayang: 0, paketSlug: 'jasa-ai', tingkat: 'tambahan' },
  { slug: 'y', judul: 'Y', harga: 1000, tayang: 'tidak', paketSlug: 'jasa-ai', tingkat: 'tambahan' },
  { slug: 'z', judul: 'Z', harga: '250.000', tayang: true, paketSlug: 'jasa-ai', tingkat: 'tambahan' },
] }), null, 'tayang longgar + harga ambigu tidak tampil');

console.log('uji-kalkulator-layanan: SEMUA LULUS (9 layanan, modul + addons luar paket lengkap harga ideal, paket layanan lain Basic/Standard 8 layanan, terkunci termasuk, wizard Basic/Standard, estimasi selalu angka, periode campuran, WA)');
