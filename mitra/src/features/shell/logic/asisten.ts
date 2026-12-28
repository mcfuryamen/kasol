/**
 * Logic Shell — Asisten Mitra. Markup di layouts/Base.astro, data katalog lewat lib/katalog (Supabase), gateway AI lewat features/shell/data.
 */
import { tanyaAiAsisten } from '../data/asisten';
// Asisten Mitra — menjawab dari data program (FAQ, tier, legal).
// Gateway AI Control belum aktif; basis pengetahuan lokal ini
// diganti sambungan gateway begitu siap.
const aBtn = document.getElementById('asistenBtn');
const aPanel = document.getElementById('asistenPanel');
const aBody = document.getElementById('asistenBody');
const aChips = document.getElementById('asistenChips');
const aText = document.getElementById('asistenText') as HTMLInputElement;
const rpA = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const KB: Array<{ k: string[]; a: string; link?: [string, string] }> = [
  { k: ['daftar', 'jadi mitra', 'gabung', 'mulai'], a: 'Daftar cukup nama lengkap, nomor WhatsApp, dan PIN 6 digit. Nggak sampai semenit kamu langsung dapat kode referral sendiri.', link: ['Daftar jadi mitra', '/akun?mode=daftar'] },
  { k: ['tier', 'bronze', 'silver', 'gold', 'persen', 'fee', 'komisi'], a: 'Tier mitra dari jumlah item terverifikasi sebulan: Bronze 8% untuk 1–10 item, Silver 10% untuk 11–50 item, Gold 15% untuk 51 item ke atas. Persen tier final berlaku untuk semua item bulan itu, fee maksimal Rp300.000 per item. Pengguna biasa tetap Bronze 8%. Khusus proyek website/webapp: 10% sampai Rp10 juta, 7,5% di atasnya, plafon Rp2,5 juta.' },
  { k: ['cair', 'pencairan', 'payout', 'tarik', 'rekening'], a: 'Fee bulan ini cair bulan berikutnya: mitra maksimal tanggal 7, pengguna biasa maksimal tanggal 14. Diajukan dari menu Ringkasan, minimal Rp100.000, atau saldo fee dipakai membeli lisensi.' },
  { k: ['kode saya', 'kode referral', 'berlaku untuk'], a: 'Satu kode berlaku untuk semua produk dan jasa Kasir Solo. Temanmu memasukkan kodemu di form kode referral pada aplikasi pilihannya saat membeli, dan dia dapat diskon 5% pembelian pertama.', link: ['Lihat katalog', '/katalog'] },
  { k: ['modal', 'stok'], a: 'Tidak perlu modal atau stok. Kamu cukup membagikan kode referralmu; pembelian dan pengiriman diurus Kasir Solo.' },
  { k: ['sendiri', 'beli sendiri'], a: 'Beli memakai kode sendiri tidak menghasilkan fee. Kode referral untuk merekomendasikan ke orang lain.' },
  { k: ['refund', 'batal', 'kembali'], a: 'Bila item yang menghasilkan fee dibatalkan atau direfund, fee terkait dibatalkan. Fee bulan ini dicairkan bulan berikutnya, mitra maksimal tanggal 7 dan pengguna biasa maksimal tanggal 14.', link: ['Kebijakan Refund', '/refund'] },
  { k: ['poin', 'point'], a: 'Program Mitra tidak memakai poin. Penghasilanmu fee rupiah per item terverifikasi, tercatat di dashboard, bisa dicairkan tunai atau dipakai membeli lisensi.' },
  { k: ['privasi', 'data saya', 'data pribadi'], a: 'Data kamu tidak dijual ke pihak ketiga dan PIN tidak pernah kami minta lewat chat. Detailnya di Kebijakan Privasi.', link: ['Kebijakan Privasi', '/privasi'] },
  { k: ['syarat', 'ketentuan', 'aturan'], a: 'Aturan main program ada di Syarat & Ketentuan, termasuk tier fee, pencairan, dan larangan spam.', link: ['Syarat & Ketentuan', '/syarat'] },
  { k: ['diskon', 'teman'], a: 'Teman yang memakai kodemu dapat diskon 5% pembelian pertama, dan kamu dapat fee per item yang terverifikasi.' },
  // Konteks ekosistem kasol (dari repo proyek ekosistem Kasir Solo)
  { k: ['aplikasi apa', 'produk apa', 'jual apa', 'katalog'], a: 'Katalog memisahkan aplikasi yang sudah tayang dan yang masih dalam pengembangan, lengkap dengan harga dan tautan belinya.', link: ['Lihat katalog', '/katalog'] },
  { k: ['rosok'], a: 'Kasir Rosok aplikasi kasir untuk usaha rosok/besi tua dan barang bekas: timbang, harga per kilo, transaksi, dan laporan. Detail dan harga terkininya ada di katalog.', link: ['Lihat katalog', '/katalog'] },
  { k: ['kaki5', 'kaki lima', 'warung', 'kedai'], a: 'Kasir Kaki5 aplikasi kasir untuk warung dan usaha kuliner kaki lima: menu, pesanan, pembayaran, dan laporan penjualan. Detail dan harga terkininya ada di katalog.', link: ['Lihat katalog', '/katalog'] },
  { k: ['retail', 'toko', 'minimarket', 'kelontong'], a: 'Untuk toko dan minimarket ada Kasir Retail dan Minimarket Kasir Solo: produk, stok, kasir, dan laporan. Yang sudah tayang tampil di katalog beserta harganya.', link: ['Lihat katalog', '/katalog'] },
  { k: ['laundry'], a: 'Kasir Laundry untuk usaha laundry: order kiloan/satuan, status cucian, pembayaran, dan laporan. Status tayang dan harganya mengikuti katalog.', link: ['Lihat katalog', '/katalog'] },
  { k: ['masjid'], a: 'Aplikasi Masjid membantu pengurus mengelola kas, jadwal, jamaah, zakat, dan wakaf. Status tayang dan detailnya mengikuti katalog.', link: ['Lihat katalog', '/katalog'] },
  { k: ['ide bisnis', 'blueprint'], a: 'Ide Bisnis berisi blueprint usaha siap jalan — materi langkah demi langkah, template SOP, dan kalkulator untung — bisa dibundel dengan aplikasi kasir yang cocok. Pembelian dan belajarnya di idebisnis.kasirsolo.com.' },
  { k: ['kamarkos', 'kos'], a: 'KamarKos aplikasi kelola kos untuk pemilik dan penjaga: kamar, penghuni, tagihan, bukti pembayaran, dan komplain. Status tayangnya mengikuti katalog.' },
  { k: ['kadesa', 'kepala desa'], a: 'Kadesa aplikasi personal untuk calon kepala desa dan tim intinya: agenda, program, dan tugas tim. Status tayangnya mengikuti katalog.' },
  { k: ['lisensi', 'aktivasi', 'kode aktivasi', 'perangkat'], a: 'Aplikasi dan lisensimu tampil di menu Pesananku tab Aplikasi pada dashboard sesudah masuk. Lisensi menempel ke akun, tanpa batas jumlah perangkat. Perangkat terhubung otomatis saat aplikasi dipakai dengan akunmu, tetap tercatat supaya bisa kamu pantau, dan aksesnya bisa kamu cabut per perangkat dari Detail perangkat.' },
  { k: ['beli', 'harga', 'order', 'pesan'], a: 'Harga dan tautan beli tiap aplikasi ada di katalog, dipisah antara yang sudah tayang dan yang masih dalam pengembangan. Jangan lupa, pakai kode referral mitra untuk diskon 5% pembelian pertama.', link: ['Lihat katalog', '/katalog'] },
  { k: ['akun kasol', 'satu akun', 'login aplikasi'], a: 'Satu Akun Kasol (nama lengkap, nomor WhatsApp, PIN) dipakai masuk ke semua aplikasi Kasir Solo. Nama usaha diisi di masing-masing aplikasi, bukan di nama akun.' },
  { k: ['atribusi', 'link referral', 'tautan referral', '30 hari'], a: 'Pengunjung yang datang lewat tautan referralmu otomatis membawa kodemu sampai pembayaran, berlaku 30 hari dan klik terakhir yang dipakai. Diskon 5% hanya pembelian pertama, fee kamu tetap jalan di pembelian berikutnya selama atribusi masih berlaku.' },
  { k: ['kode unik', '3 digit', 'tiga digit'], a: 'Pada produk yang memakai kode unik pembayaran, nominal bayar ditambah kode unik 3 digit di belakangnya. Sesudah pembayaran terverifikasi, nilai kode unik itu kembali ke saldo akun pembeli.' },
  { k: ['bagikan', 'share', 'sebarkan'], a: 'Di katalog, tombol Bagikan pada aplikasi yang sudah tayang membagikan tautan produk itu lengkap dengan kode referralmu, jadi relasimu langsung terhubung ke kodemu.', link: ['Lihat katalog', '/katalog'] },
  { k: ['request', 'tidak ada aplikasinya', 'butuh aplikasi', 'cari aplikasi'], a: 'Kalau kebutuhanmu belum ada di katalog, pakai tombol Request produk/layanan di bawah katalog. Ceritakan kebutuhanmu, tim Kasir Solo akan menindaklanjutinya.', link: ['Lihat katalog', '/katalog'] },
  { k: ['tpa', 'tpq', 'ngaji'], a: 'Manajemen TPA/TPQ membantu pengelola TPA mencatat santri, iuran, dan kegiatan. Status tayang dan detailnya mengikuti katalog.', link: ['Lihat katalog', '/katalog'] },
  { k: ['bengkel', 'sparepart'], a: 'Bengkel + Sparepart untuk usaha bengkel: servis, suku cadang, stok, dan tagihan. Status tayang dan detailnya mengikuti katalog.', link: ['Lihat katalog', '/katalog'] },
  { k: ['saldo', 'dompet'], a: 'Saldo fee kamu tampil di menu Ringkasan dashboard, gabungan kode referral, tier, analitik, fee, saldo, dan pencairan. Bisa dicairkan tunai minimal Rp100.000 sesuai jadwal, atau dipakai membeli lisensi.' },
  { k: ['offline', 'internet', 'tanpa internet'], a: 'Sebagian aplikasi Kasir Solo dirancang bisa jalan offline untuk transaksi harian, sebagian berbasis cloud untuk sinkronisasi. Keterangan tiap aplikasi ada di katalog dan halaman aplikasinya.' },
];
function aSay(text: string, me = false, link?: [string, string]) {
  const div = document.createElement('div');
  div.className = 'asisten-msg' + (me ? ' me' : '');
  aBody?.appendChild(div);
  const finish = () => {
    if (link) {
      const a = document.createElement('a');
      a.href = link[1]; a.textContent = link[0]; a.className = 'asisten-link';
      div.appendChild(document.createElement('br')); div.appendChild(a);
    }
    if (aBody) aBody.scrollTop = aBody.scrollHeight;
  };
  // Jawaban asisten ditampilkan teks polos: buang penanda
  // markdown (asterik tebal/miring, judul, backtick) dari
  // otak AI supaya tidak tampil mentah di gelembung chat.
  if (!me) text = text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/\*\*/g, '').replace(/^#{1,6}\s+/gm, '').replace(/`([^`]+)`/g, '$1');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (me || reduced) { div.textContent = text; finish(); return; }
  // Efek menulis: indikator mengetik, lalu teks per kata.
  div.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
  if (aBody) aBody.scrollTop = aBody.scrollHeight;
  const words = text.split(' ');
  setTimeout(() => {
    div.textContent = '';
    let i = 0;
    const step = Math.max(1, Math.ceil(words.length / 28));
    const timer = setInterval(() => {
      i = Math.min(words.length, i + step);
      div.textContent = words.slice(0, i).join(' ');
      if (aBody) aBody.scrollTop = aBody.scrollHeight;
      if (i >= words.length) { clearInterval(timer); finish(); }
    }, 34);
  }, 520);
}
let aTopik = '';
type ProdukRingkas = { name: string; status: string; price_label: string | null };
let aKatalogCache: ProdukRingkas[] | null = null; let aKatalogPada = 0;
async function aKatalog(): Promise<ProdukRingkas[]> {
  if (aKatalogCache && Date.now() - aKatalogPada < 300000) return aKatalogCache;
  try {
    const { ambilKatalog } = await import('../../../lib/katalog');
    const { produk } = await ambilKatalog(false);
    aKatalogPada = Date.now(); aKatalogCache = produk.map((x) => ({ name: x.name, status: x.status, price_label: x.priceLabel }));
    return aKatalogCache;
  } catch { return []; }
}
const aBarisProduk = (x: ProdukRingkas) =>
  `${x.name}: ${x.status === 'live' ? 'sudah tayang' : 'dalam pengembangan'}${x.price_label ? ', ' + x.price_label : ', harga belum tercantum'}`;
const aRiwayat: Array<{ role: string; content: string }> = [];
async function aAnswer(q: string) {
  const s = q.toLowerCase().trim();
  const topikBaru = /(daftar|jadi mitra|gabung)/.test(s) ? 'daftar'
    : /(tier|fee|komisi|hitung)/.test(s) ? 'tier'
    : /(cair|payout|tarik|saldo|dompet)/.test(s) ? 'cair'
    : /(kode|atribusi|bagikan|referral)/.test(s) ? 'kode'
    : /(aplikasi|usaha|harga|katalog|rosok|kaki5|retail|laundry|masjid|ide bisnis)/.test(s) ? 'aplikasi' : '';
  if (topikBaru) (window as any).__chipsMitra?.(topikBaru);
  // Otak AI dari konfig Pengaturan Control; basis lokal hanya cadangan
  // bila endpoint belum diset/gagal, supaya widget tidak bisu.
  const ai = await tanyaAiAsisten(q, aRiwayat);
  if (ai) {
    aRiwayat.push({ role: 'user', content: q }, { role: 'assistant', content: ai });
    aSay(ai);
    return;
  }
  // Sapaan
  if (/^(halo|hai|hei|selamat (pagi|siang|sore|malam)|pagi|siang|sore|malam|assalamu)/.test(s)) {
    aSay('Halo juga! Senang bisa bantu. Kamu tertarik jadi mitra, atau lagi cari aplikasi buat usaha? Sebutkan jenis usahanya, biar kurekomendasikan yang pas.');
    return;
  }
  // Hitung fee: jumlah item + rata-rata harga (Rp500.000 / 500 ribu / 1,5 juta)
  const hitung = s.match(/(\d+)\s*(item|penjualan|pesanan|order)/);
  if (hitung) {
    const n = parseInt(hitung[1], 10);
    let avg = 500000;
    let avgDariTanya = false;
    const mSatuan = s.match(/([\d.,]+)\s*(ribu|rb|juta|jt)\b/);
    const mRp = s.match(/rp\s*([\d.]+)/);
    if (mSatuan) {
      avg = parseFloat(mSatuan[1].replace(/\./g, '').replace(',', '.')) * (mSatuan[2].startsWith('j') ? 1000000 : 1000);
      avgDariTanya = true;
    } else if (mRp) {
      avg = parseInt(mRp[1].replace(/\./g, ''), 10);
      avgDariTanya = true;
    }
    const tier = n <= 10 ? { nama: 'Bronze', pct: 8 } : n <= 50 ? { nama: 'Silver', pct: 10 } : { nama: 'Gold', pct: 15 };
    const perItem = Math.min((avg * tier.pct) / 100, 300000);
    const total = n * perItem;
    aSay(`Perkiraan fee ${n} item sebulan rata-rata ${rpA(avg)}${avgDariTanya ? '' : ' (contoh rata-rata, sebutkan harga itemmu untuk hitungan lain)'}: ${rpA(total)}. ${n} item masuk tier ${tier.nama} ${tier.pct}%, persen itu berlaku untuk semua item bulan itu, fee per item ${rpA(perItem)} (maks Rp300.000 per item). Cair bulan berikutnya maksimal tanggal 7 untuk mitra, tanggal 14 untuk pengguna biasa. Angka pastinya mengikuti item terverifikasi.`);
    return;
  }
  // Harga/status/daftar aplikasi: jawab dari katalog Supabase, bukan kalengan.
  const tanyaKatalog =
    /(harga|berapa|tayang|tersedia|status|aplikasi apa|produk apa|daftar aplikasi|katalog)/.test(s) &&
    /(rosok|kaki5|kaki lima|retail|minimarket|laundry|masjid|ide bisnis|kamarkos|aplikasi|produk|katalog)/.test(s);
  if (tanyaKatalog) {
    const daftar = await aKatalog();
    if (!daftar.length) {
      aSay('Katalognya belum bisa kumuat barusan, jadi aku nggak mau mengarang harga. Coba tanya lagi sebentar lagi, atau buka katalognya langsung.', false, ['Lihat katalog', '/katalog']);
      return;
    }
    // Kata khas produk saja (buang kata umum seperti kasir/harga/aplikasi)
    // supaya "harga Kasir Rosok" tidak ikut menarik Kasir Kaki5 dkk.
    const umum = new Set(['kasir', 'harga', 'berapa', 'aplikasi', 'produk', 'sudah', 'tayang', 'status', 'yang', 'solo', 'katalog', 'tersedia', 'dalam', 'pengembangan']);
    const kata = s.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !umum.has(w));
    const cocok = daftar.filter((x) => {
      const nama = x.name.toLowerCase();
      return kata.some((w) => nama.split(/[^a-z0-9]+/).includes(w) || nama.includes(w));
    });
    if (cocok.length) {
      aSay(cocok.map(aBarisProduk).join('. ') + '. Pakai kode referral mitra untuk diskon 5% pembelian pertama.', false, ['Lihat katalog', '/katalog']);
    } else {
      const tayang = daftar.filter((x) => x.status === 'live');
      const kembang = daftar.filter((x) => x.status !== 'live');
      const bagian: string[] = [];
      if (tayang.length) bagian.push('Sudah tayang: ' + tayang.map(aBarisProduk).join('; ') + '.');
      if (kembang.length) bagian.push('Dalam pengembangan: ' + kembang.map((x) => x.name).join(', ') + '.');
      aSay(bagian.join(' ') + ' Pakai kode referral mitra untuk diskon 5% pembelian pertama.', false, ['Lihat katalog', '/katalog']);
    }
    return;
  }
  const cocokKata = (k: string) => new RegExp('(^|[^a-z0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)').test(s);
  if (/(fee saya|saldo saya|kode saya apa|item saya|tier saya|penghasilan saya)/.test(s)) {
    aSay('Angka punyamu ada di dashboard sesudah masuk: fee, item bulan ini, tier, dan kode referralmu tampil di sana. Aku tidak bisa melihat data akunmu dari sini.', false, ['Buka dashboard', '/akun']);
    return;
  }
  const skor = KB.map((e) => ({ e, n: e.k.reduce((a, k) => a + (cocokKata(k) ? k.length : 0), 0) })).sort((a, b) => b.n - a.n);
  const found = skor[0]?.n > 0 ? skor[0].e : undefined;
  if (found) { aTopik = found.k[0]; aSay(found.a, false, found.link); }
  else if (aTopik && /(itu|tadi|lanjut|terus|gimana|bagaimana)/.test(s)) aSay('Soal ' + aTopik + ' tadi: detail lengkapnya ada di FAQ. Kalau maksudmu beda, sebutkan kata kuncinya ya, misalnya fee, cair, atau kode.', false, ['Lihat FAQ', '/faq']);
  else aSay('Hmm, yang itu belum ada di dataku, aku nggak mau mengarang. Boleh ceritakan sedikit lagi maksudmu? Atau tanya soal fee, pencairan, kode referral, dan aplikasi — itu kubantu sampai jelas. Kalau tetap buntu, admin Kasir Solo siap bantu.', false, ['Lihat FAQ', '/faq']);
}
if (aBtn && aPanel) {
  let greeted = false;
  const rekomendasi: Record<string, string[]> = {
    awal: ['Cara jadi mitra', 'Hitung fee saya', 'Aplikasi buat usaha saya', 'Kapan bisa cair?'],
    daftar: ['Tier & fee', 'Kode referral saya', 'Aplikasi apa saja?'],
    tier: ['Hitung fee saya', 'Kapan bisa cair?', 'Cara jadi mitra'],
    cair: ['Tier & fee', 'Saldo saya', 'Cara jadi mitra'],
    aplikasi: ['Harga aplikasinya', 'Cara jadi mitra', 'Request produk/layanan'],
    kode: ['Atribusi referral', 'Tier & fee', 'Bagikan katalog'],
  };
  const tampilChips = (topik: string) => {
    if (!aChips) return;
    aChips.innerHTML = '';
    (rekomendasi[topik] || rekomendasi.awal).forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = c;
      b.addEventListener('click', () => { aChips!.hidden = true; document.getElementById('asistenRekomBtn')?.setAttribute('aria-expanded', 'false'); aSay(c, true); void aAnswer(c); });
      aChips.appendChild(b);
    });
  };
  tampilChips('awal');
  document.getElementById('asistenRekomBtn')?.addEventListener('click', (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    const buka = aChips!.hidden;
    aChips!.hidden = !buka;
    btn.setAttribute('aria-expanded', String(buka));
  });
  (window as any).__chipsMitra = tampilChips;
  const toggle = (open: boolean) => {
    aPanel.hidden = !open;
    aBtn.setAttribute('aria-expanded', String(open));
    if (open && !greeted) { greeted = true; aSay('Halo, selamat datang di Program Mitra Kasir Solo! Aku siap bantu. Kamu mau cari penghasilan tambahan dari rekomendasi aplikasi, atau lagi cari aplikasi buat usahamu? Ceritakan saja, nanti kuarahkan yang paling cocok.'); }
    if (open) aText?.focus();
  };
  aBtn.addEventListener('click', () => toggle(aPanel.hidden));
  document.getElementById('asistenClose')?.addEventListener('click', () => toggle(false));
  const send = () => { const v = aText.value.trim(); if (!v) return; aText.value = ''; aSay(v, true); void aAnswer(v); };
  document.getElementById('asistenSend')?.addEventListener('click', send);
  aText?.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
}
