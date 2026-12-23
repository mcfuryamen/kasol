/**
 * Uji cek plagiarisme aspek QA "duplikasi" (aturan tim §2.3;
 * perintah Amin 23 Des 2026): kemiripan internal frasa 8 kata vs
 * artikel tayang, pengecualian refresh artikel sendiri, frasa
 * khas eksternal dengan mock fetch (tanpa jaringan sungguhan),
 * dan putaran QA lama 6 aspek yang tidak boleh berubah gagal.
 * Jalankan: node scripts/test-qa-duplikasi.mjs
 */
import assert from 'node:assert/strict';
import {
  QA_ASPECTS,
  cekDuplikasiInternal,
  cekFrasaEksternal,
  normalizeKeywordQueue,
  pilihFrasaKhas,
} from '../api/_ai-artikel-core.js';

// (f) QA_ASPECTS memuat duplikasi, total 7 aspek, urutan aturan tim
assert.equal(QA_ASPECTS.length, 7, 'QA 7 aspek');
assert.deepEqual(QA_ASPECTS, ['visual', 'tipografi', 'narasi', 'fakta', 'seo', 'duplikasi', 'teknis']);

// Fixture deterministik: paragraf kata unik, 28 kata = 21 frasa 8 kata.
const paragraf = (awalan, jumlahKata = 28) => ({
  type: 'paragraph',
  text: Array.from({ length: jumlahKata }, (_, i) => `${awalan}${i}`).join(' '),
});
const artikelLama = {
  slug: 'sop-kasir-anti-maling',
  title: 'SOP Kasir Anti Maling',
  status: 'published',
  blocks: [paragraf('lamaa'), paragraf('lamab'), paragraf('lamac'), paragraf('lamad')],
};
const artikelLain = {
  slug: 'modal-warung-kopi',
  title: 'Modal Warung Kopi',
  status: 'published',
  blocks: [paragraf('kopix'), paragraf('kopiy')],
};

// (a) Jiplakan: draf menyalin 3 dari 4 paragraf artikel lama
const drafJiplak = {
  title: 'Draf Jiplak',
  blocks: [paragraf('lamaa'), paragraf('lamab'), paragraf('lamac'), paragraf('baru')],
};
const hasilJiplak = cekDuplikasiInternal(drafJiplak, [artikelLama, artikelLain]);
assert.equal(hasilJiplak.slugTerdekat, 'sop-kasir-anti-maling', 'terdekat artikel yang dijiplak');
assert.equal(hasilJiplak.judulTerdekat, 'SOP Kasir Anti Maling');
assert.ok(hasilJiplak.persen >= 15, `kemiripan jiplakan tinggi (${hasilJiplak.persen}%)`);
assert.ok(hasilJiplak.skor < 70, `skor jiplakan gagal gerbang (${hasilJiplak.skor})`);
assert.ok(hasilJiplak.skor <= 40, `kemiripan >=15% skor <=40 (${hasilJiplak.skor})`);
assert.ok(hasilJiplak.frasaSama > 0 && hasilJiplak.contohFrasa.length > 0, 'bukti frasa sama tercatat');

// Salinan penuh = kemiripan 100%, skor 0
const hasilPenuh = cekDuplikasiInternal(
  { title: 'Salinan', blocks: artikelLama.blocks }, [artikelLama],
);
assert.equal(hasilPenuh.persen, 100);
assert.equal(hasilPenuh.skor, 0);

// Kemiripan menengah 10% (1 dari 10 paragraf sama) tetap <70
const drafSebagian = {
  title: 'Draf Sebagian',
  blocks: [paragraf('lamaa'),
    ...Array.from({ length: 9 }, (_, i) => paragraf(`segar${i}`))],
};
const hasilSebagian = cekDuplikasiInternal(drafSebagian, [artikelLama]);
assert.ok(hasilSebagian.persen >= 4 && hasilSebagian.persen < 15,
  `kemiripan menengah (${hasilSebagian.persen}%)`);
assert.ok(hasilSebagian.skor < 70, `kemiripan >=4% skor <70 (${hasilSebagian.skor})`);

// Jiplakan multi-sumber: 1 paragraf disalin dari 4 artikel tayang
// berbeda di tengah 28 paragraf baru (total gabungan 12,5% isi,
// terdekat tunggal hanya ~3,1%) — persen gabungan yang menentukan
// skor, tidak boleh lolos seperti cek terdekat saja.
const artikelSumber = [0, 1, 2, 3].map((i) => ({
  slug: `sumber-${i}`,
  title: `Sumber ${i}`,
  status: 'published',
  blocks: [paragraf(`sumber${i}ax`), paragraf(`sumber${i}bx`)],
}));
const drafMultiSumber = {
  title: 'Draf Multi Sumber',
  blocks: [
    ...artikelSumber.map((_, i) => paragraf(`sumber${i}ax`)),
    ...Array.from({ length: 28 }, (_, i) => paragraf(`segarmulti${i}x`)),
  ],
};
const hasilMultiSumber = cekDuplikasiInternal(drafMultiSumber, artikelSumber);
assert.equal(hasilMultiSumber.artikelDiperiksa, 4);
assert.ok(hasilMultiSumber.persen < 4,
  `terdekat tunggal kecil (${hasilMultiSumber.persen}%)`);
assert.ok(hasilMultiSumber.persenGabungan >= 10,
  `gabungan multi-sumber >=10% (${hasilMultiSumber.persenGabungan}%)`);
assert.equal(hasilMultiSumber.persenGabungan, 12.5);
assert.ok(hasilMultiSumber.skor < 70,
  `skor gabungan gagal gerbang (${hasilMultiSumber.skor})`);
// Union tetap menghormati excludeSlug: satu sumber dikecualikan,
// gabungan turun jadi 3 dari 4 potongan (9,4%).
const hasilMultiExclude = cekDuplikasiInternal(
  drafMultiSumber, artikelSumber, { excludeSlug: 'sumber-0' },
);
assert.equal(hasilMultiExclude.persenGabungan, 9.4);
assert.equal(hasilMultiExclude.artikelDiperiksa, 3);

// Heading sama persis (kerangka SOP) tidak dihitung duplikasi
const drafHeadingSama = {
  title: 'Draf Heading Sama',
  blocks: [
    { type: 'heading', level: 2, text: 'Kenapa Masalah Sering Tidak Ketahuan Sama Sekali' },
    paragraf('orisinal'),
  ],
};
const lamaHeadingSama = {
  ...artikelLama,
  blocks: [
    { type: 'heading', level: 2, text: 'Kenapa Masalah Sering Tidak Ketahuan Sama Sekali' },
    ...artikelLama.blocks,
  ],
};
assert.equal(cekDuplikasiInternal(drafHeadingSama, [lamaHeadingSama]).persen, 0,
  'heading template tidak kena cek');

// (b) Artikel asli beda isi: kemiripan 0%, skor >=95
const drafAsli = {
  title: 'Draf Asli',
  blocks: [paragraf('aslia'), paragraf('aslib'), paragraf('aslic'), paragraf('aslid')],
};
const hasilAsli = cekDuplikasiInternal(drafAsli, [artikelLama, artikelLain]);
assert.equal(hasilAsli.persen, 0);
assert.ok(hasilAsli.skor >= 95, `artikel asli skor >=95 (${hasilAsli.skor})`);
assert.equal(hasilAsli.artikelDiperiksa, 2);

// Artikel belum tayang (draft) tidak jadi pembanding
const hasilDraft = cekDuplikasiInternal(drafJiplak, [{ ...artikelLama, status: 'draft', published: false }]);
assert.equal(hasilDraft.persen, 0, 'draft lama tidak dihitung');
assert.equal(hasilDraft.artikelDiperiksa, 0);

// (c) Refresh artikel sendiri dengan excludeSlug tidak kena
const hasilRefresh = cekDuplikasiInternal(
  { title: 'Refresh Sendiri', blocks: artikelLama.blocks },
  [artikelLama, artikelLain],
  { excludeSlug: 'sop-kasir-anti-maling' },
);
assert.equal(hasilRefresh.persen, 0, 'refresh sendiri dikecualikan');
assert.ok(hasilRefresh.skor >= 95);
assert.equal(hasilRefresh.artikelDiperiksa, 1, 'hanya artikel lain yang diperiksa');

// pilihFrasaKhas: 3-4 kalimat 9-16 kata tersebar, tanpa nama
// produk sendiri dan tanpa frasa template generik
const artikelNarasi = {
  title: 'Narasi',
  blocks: [
    { type: 'paragraph', text: 'Pagi itu laci kasir dibuka dan uang receh dihitung satu per satu sebelum warung mulai ramai. Kasir Solo membantu pemilik warung mencatat transaksi harian dengan rapi sekali.' },
    { type: 'paragraph', text: 'Di era digital ini penting untuk diketahui bahwa pencatatan manual sering membuat pemilik usaha pusing sendiri. Selisih kecil yang dibiarkan tiap hari lama lama menjadi lubang besar di akhir bulan.' },
    { type: 'paragraph', text: 'Karyawan baru biasanya gugup saat antrean panjang dan pembeli mulai tidak sabar menunggu giliran mereka. Aturan sederhana yang ditempel di dinding dekat kasir jauh lebih ditaati daripada teguran lisan.' },
    { type: 'paragraph', text: 'Setiap tutup toko pemilik membandingkan catatan penjualan dengan uang tunai yang benar benar masuk laci. Kebiasaan lima menit itu menyelamatkan banyak warung dari selisih yang tidak pernah ketahuan sumbernya.' },
  ],
};
const frasaKhas = pilihFrasaKhas(artikelNarasi);
assert.ok(frasaKhas.length >= 3 && frasaKhas.length <= 4,
  `frasa khas 3-4 (${frasaKhas.length})`);
for (const frasa of frasaKhas) {
  const jumlahKata = frasa.split(/\s+/).length;
  assert.ok(jumlahKata >= 9 && jumlahKata <= 16, `frasa 9-16 kata (${jumlahKata}): ${frasa}`);
  assert.ok(!/kasir solo|di era digital/i.test(frasa), `bukan produk/template: ${frasa}`);
}

// pilihFrasaKhas kalimat panjang: semua kalimat >16 kata tetap
// menghasilkan >=3 frasa dari jendela 12-14 kata berurutan,
// tersebar, dan jendela berisi nama produk sendiri tersaring.
const kalimatPanjang = [
  'Pemilik warung yang rajin mencatat setiap pengeluaran kecil pada buku khusus biasanya lebih cepat menemukan kebocoran uang sebelum jumlahnya membesar dan mengganggu modal belanja mingguan mereka.',
  'Karyawan yang memahami urutan membuka laci menghitung receh memeriksa struk dan menyerahkan laporan sederhana akan bekerja lebih tenang ketika antrean pembeli mulai memanjang di depan meja.',
  'Harga bahan pokok yang berubah setiap pekan memaksa pemilik kedai meninjau ulang porsi menu margin keuntungan dan jadwal belanja agar dapur tetap berjalan tanpa mengorbankan kualitas rasa.',
  'Pelanggan setia sering kembali bukan hanya karena harga murah melainkan karena sapaan hangat tempat bersih dan pesanan yang selalu datang tepat seperti yang mereka harapkan setiap kali.',
  'Kasir Solo disebut pemilik sebagai alat bantu pencatatan harian mereka sedangkan kebiasaan memeriksa stok gudang setiap malam membuat kekurangan bahan ketahuan sebelum toko dibuka pagi berikutnya.',
];
for (const kalimat of kalimatPanjang) {
  assert.ok(kalimat.split(/\s+/).length > 16, `fixture kalimat >16 kata: ${kalimat}`);
}
const frasaKalimatPanjang = pilihFrasaKhas({
  title: 'Kalimat Panjang',
  blocks: kalimatPanjang.map((text) => ({ type: 'paragraph', text })),
});
assert.ok(frasaKalimatPanjang.length >= 3 && frasaKalimatPanjang.length <= 4,
  `frasa kalimat panjang 3-4 (${frasaKalimatPanjang.length})`);
for (const frasa of frasaKalimatPanjang) {
  const jumlahKata = frasa.split(/\s+/).length;
  assert.ok(jumlahKata >= 12 && jumlahKata <= 14,
    `jendela 12-14 kata (${jumlahKata}): ${frasa}`);
  assert.ok(!/kasir solo|di era digital|https?:|www\./i.test(frasa),
    `bukan produk/template/URL: ${frasa}`);
}

// (d) Frasa eksternal dengan mock fetch. Item RSS membawa
// judul + cuplikan (description): temuan wajib frasanya
// terverifikasi di judul+cuplikan, tautan luar saja bukan temuan.
const rssBing = (items) => `<?xml version="1.0"?><rss><channel><title>Bing</title>`
  + items.map((item) => `<item><title>${item.title || 'Hasil'}</title>`
    + `<link>${item.link}</link><description>${item.description || ''}</description></item>`).join('')
  + '</channel></rss>';
const responsOk = (isi) => ({ ok: true, status: 200, text: async () => isi });
const FRASA_UJI = 'frasa khas artikel kami yang unik sekali';

// Hasil domain luar dengan frasa persis di cuplikan = ketemu
const ketemu = await cekFrasaEksternal(FRASA_UJI, {
  fetchImpl: async () => responsOk(rssBing([{
    link: 'https://contoh-situs.com/artikel-jiplak',
    title: 'Artikel Jiplak',
    description: `Tulisan ini memuat ${FRASA_UJI} persis seperti aslinya.`,
  }])),
});
assert.equal(ketemu.status, 'ketemu');
assert.equal(ketemu.temuan[0].url, 'https://contoh-situs.com/artikel-jiplak');

// Hasil hanya kasirsolo.com + subdomainnya (frasa ada) = bersih
const bersih = await cekFrasaEksternal(FRASA_UJI, {
  fetchImpl: async () => responsOk(rssBing([
    'https://www.kasirsolo.com/artikel/contoh',
    'https://idebisnis.kasirsolo.com/blueprint/contoh',
    'https://kasirsolo.com/artikel/lain',
  ].map((link) => ({ link, description: FRASA_UJI })))),
});
assert.equal(bersih.status, 'bersih');
assert.equal(bersih.temuan.length, 0);

// Regresi bug 23 Des 2026: Bing mengembalikan hasil luar tak
// berhubungan (Cedar Point) untuk frasa kasir — tanpa frasa di
// judul/cuplikan itu BUKAN temuan, artikel asli harus bersih.
const FRASA_BUG = 'Karena catatan manual dan uang tunai tidak pernah dicocokkan';
const takBerhubungan = await cekFrasaEksternal(FRASA_BUG, {
  fetchImpl: async () => responsOk(rssBing([
    {
      link: 'https://www.tripadvisor.com/Attraction_Review-Cedar_Point',
      title: 'Cedar Point, Sandusky - Tripadvisor',
      description: 'Roller coasters, thrill rides and ticket prices for the amusement park in Sandusky, Ohio.',
    },
    {
      link: 'https://www.sixflags.com/national',
      title: 'Six Flags Theme Parks',
      description: 'Season passes, daily tickets and park hours for thrill rides across the country.',
    },
    {
      link: 'https://en.wikipedia.org/wiki/Cedar_Point',
      title: 'Cedar Point - Wikipedia',
      description: 'Cedar Point is an amusement park located on a peninsula in Sandusky, Ohio, United States.',
    },
  ])),
});
assert.equal(takBerhubungan.status, 'bersih', 'hasil tak berhubungan bukan temuan');
assert.equal(takBerhubungan.temuan.length, 0);
assert.equal(takBerhubungan.frasaDiperiksa, 1);

// Frasa persis di cuplikan hasil luar = ketemu (regresi pasangan)
const ketemuPersis = await cekFrasaEksternal(FRASA_BUG, {
  fetchImpl: async () => responsOk(rssBing([{
    link: 'https://situs-jiplak.id/kasir-selisih',
    title: 'Kasir Selisih',
    description: 'Selisih muncul karena catatan manual dan uang tunai tidak pernah dicocokkan dengan benar.',
  }])),
});
assert.equal(ketemuPersis.status, 'ketemu');
assert.equal(ketemuPersis.temuan[0].url, 'https://situs-jiplak.id/kasir-selisih');

// Ambang verifikasi >=85% kata berurutan: cuplikan terpotong
// 8 dari 9 kata frasa = ketemu; potongan 5 kata saja = bersih.
const terpotong = await cekFrasaEksternal(FRASA_BUG, {
  fetchImpl: async () => responsOk(rssBing([{
    link: 'https://situs-jiplak.id/terpotong',
    description: '...karena catatan manual dan uang tunai tidak pernah...',
  }])),
});
assert.equal(terpotong.status, 'ketemu', '8/9 kata berurutan >=85% terverifikasi');
const potonganPendek = await cekFrasaEksternal(FRASA_BUG, {
  fetchImpl: async () => responsOk(rssBing([{
    link: 'https://situs-lain.id/topik-mirip',
    title: 'Catatan Manual dan Uang Tunai',
    description: 'Panduan mencatat uang tunai warung supaya tidak selisih tiap tutup toko.',
  }])),
});
assert.equal(potonganPendek.status, 'bersih', 'topik mirip/potongan pendek bukan temuan');

// RSS valid tanpa item (mesin menjawab: tidak ada hasil) = bersih
const rssKosong = await cekFrasaEksternal(FRASA_BUG, {
  fetchImpl: async () => responsOk(rssBing([])),
});
assert.equal(rssKosong.status, 'bersih');
assert.equal(rssKosong.frasaDiperiksa, 1);

// Semua mesin gagal dihubungi = tidak-terperiksa, bukan bersih karangan
const gagal = await cekFrasaEksternal('frasa khas artikel kami yang unik sekali', {
  fetchImpl: async () => { throw new Error('jaringan putus'); },
});
assert.equal(gagal.status, 'tidak-terperiksa');
assert.equal(gagal.frasaDiperiksa, 0);

// Bing gagal, cadangan DuckDuckGo HTML: frasa persis di
// result__snippet hasil luar = ketemu
const hasilDdg = (urlTujuan, judul, cuplikan) => '<a class="result__a" href="//duckduckgo.com/l/?uddg='
  + `${encodeURIComponent(urlTujuan)}&amp;rut=abc">${judul}</a>`
  + `<a class="result__snippet" href="//duckduckgo.com/l/?uddg=${encodeURIComponent(urlTujuan)}">${cuplikan}</a>`;
const cadangan = await cekFrasaEksternal(FRASA_UJI, {
  fetchImpl: async (url) => {
    if (String(url).includes('bing.com')) throw new Error('bing putus');
    return responsOk(hasilDdg('https://situs-lain.id/jiplak', 'Hasil',
      `Cuplikan memuat ${FRASA_UJI} persis.`));
  },
});
assert.equal(cadangan.status, 'ketemu');
assert.equal(cadangan.temuan[0].url, 'https://situs-lain.id/jiplak');

// DDG hasil luar tak berhubungan tanpa frasa = bersih
const ddgTakBerhubungan = await cekFrasaEksternal(FRASA_BUG, {
  fetchImpl: async (url) => {
    if (String(url).includes('bing.com')) throw new Error('bing putus');
    return responsOk(
      hasilDdg('https://www.tripadvisor.com/Attraction_Review-Cedar_Point',
        'Cedar Point, Sandusky - Tripadvisor',
        'Roller coasters, thrill rides and ticket prices in Sandusky, Ohio.')
      + hasilDdg('https://en.wikipedia.org/wiki/Cedar_Point',
        'Cedar Point - Wikipedia',
        'Cedar Point is an amusement park on a peninsula in Sandusky, Ohio.'),
    );
  },
});
assert.equal(ddgTakBerhubungan.status, 'bersih', 'DDG tak berhubungan bukan temuan');
assert.equal(ddgTakBerhubungan.temuan.length, 0);
assert.equal(ddgTakBerhubungan.frasaDiperiksa, 1);

// Bing kosong + DDG captcha = tidak-terperiksa, bukan bersih
const captcha = await cekFrasaEksternal(FRASA_BUG, {
  fetchImpl: async (url) => (String(url).includes('bing.com')
    ? responsOk('')
    : responsOk('<html><body>Unfortunately, bots use DuckDuckGo too. '
      + 'Please complete the following challenge to confirm this search was made by a human.</body></html>')),
});
assert.equal(captcha.status, 'tidak-terperiksa');
assert.equal(captcha.frasaDiperiksa, 0);

// Bing captcha (HTML, bukan RSS) jatuh ke DDG "tidak ada hasil" = bersih
const jatuhKeDdg = await cekFrasaEksternal(FRASA_BUG, {
  fetchImpl: async (url) => (String(url).includes('bing.com')
    ? responsOk('<html><body>Please solve the captcha to continue</body></html>')
    : responsOk('<html><body><div class="no-results">No results.</div></body></html>')),
});
assert.equal(jatuhKeDdg.status, 'bersih');
assert.equal(jatuhKeDdg.frasaDiperiksa, 1);

// Tanpa frasa untuk dicek = tidak-terperiksa
const kosong = await cekFrasaEksternal([], { fetchImpl: async () => responsOk(rssBing([])) });
assert.equal(kosong.status, 'tidak-terperiksa');

// (e) Putaran lama 6 aspek tetap lolos seperti semula
const antrean = normalizeKeywordQueue([{
  keyword: 'kata kunci lama',
  qaRounds: [{
    round: 1,
    at: '2026-12-20T00:00:00.000Z',
    total: 92,
    lolos: true,
    aspects: {
      visual: { skor: 90, catatan: 'ok' },
      tipografi: { skor: 90, catatan: 'ok' },
      narasi: { skor: 90, catatan: 'ok' },
      fakta: { skor: 100, catatan: 'ok' },
      seo: { skor: 90, catatan: 'ok' },
      teknis: { skor: 90, catatan: 'ok' },
    },
    catatan: [],
  }],
}]);
const putaranLama = antrean[0].qaRounds[0];
assert.equal(putaranLama.lolos, true, 'putaran lama tetap lolos');
assert.equal(putaranLama.total, 92, 'total lama dari 6 aspek yang diperiksa');
assert.equal(putaranLama.aspects.duplikasi.belumDiperiksa, true, 'duplikasi ditandai belum diperiksa');
assert.equal(putaranLama.aspects.duplikasi.skor, null);

// Putaran lama yang memang gagal tetap gagal (fakta <100)
const antreanGagal = normalizeKeywordQueue([{
  keyword: 'kata kunci gagal',
  qaRounds: [{
    round: 1,
    aspects: {
      visual: { skor: 90 }, tipografi: { skor: 90 }, narasi: { skor: 90 },
      fakta: { skor: 90 }, seo: { skor: 90 }, teknis: { skor: 90 },
    },
    catatan: [],
  }],
}]);
assert.equal(antreanGagal[0].qaRounds[0].lolos, false, 'putaran lama gagal tetap gagal');

// Putaran baru 7 aspek: duplikasi <70 = tidak lolos walau total tinggi
const antreanBaru = normalizeKeywordQueue([{
  keyword: 'kata kunci baru',
  qaRounds: [{
    round: 1,
    aspects: {
      visual: { skor: 95 }, tipografi: { skor: 95 }, narasi: { skor: 95 },
      fakta: { skor: 100 }, seo: { skor: 95 }, duplikasi: { skor: 50 }, teknis: { skor: 95 },
    },
    catatan: [],
  }],
}]);
assert.equal(antreanBaru[0].qaRounds[0].lolos, false, 'duplikasi <70 tidak lolos');
assert.equal(antreanBaru[0].qaRounds[0].aspects.duplikasi.lolos, false);

console.log('test-qa-duplikasi: semua assert lolos');
console.log(`  jiplakan ${hasilJiplak.persen}% skor ${hasilJiplak.skor} · sebagian ${hasilSebagian.persen}% skor ${hasilSebagian.skor} · asli ${hasilAsli.persen}% skor ${hasilAsli.skor} · refresh ${hasilRefresh.persen}% skor ${hasilRefresh.skor}`);
console.log(`  multi-sumber terdekat ${hasilMultiSumber.persen}% gabungan ${hasilMultiSumber.persenGabungan}% skor ${hasilMultiSumber.skor} · frasa kalimat panjang: ${frasaKalimatPanjang.length}`);
console.log(`  frasa khas terpilih: ${frasaKhas.length} · eksternal ketemu/bersih/tidak-terperiksa/cadangan DDG ok · regresi hasil tak berhubungan (Bing+DDG) bersih, frasa persis ketemu, captcha tidak-terperiksa · putaran lama tetap lolos`);
