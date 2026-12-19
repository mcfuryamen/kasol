// ==================== BANTUAN (ESM) — Item 5(a) ====================
// Halaman Bantuan 3 tab — Tutorial / Video / S&K (port pola kaki5
// js/bantuan.js). Isi tutorial AKURAT dari kode nyata laundry (bukan
// karangan): tiap butir merujuk alur yang benar-benar ada di index.html.
//   • Tab S&K membuka bottom-sheet #sheetSyarat (pola kaki5 2026-11-10,
//     selaras rosok: sheet tetap dibuka dari tautan S&K di modal akun —
//     saat gerbang login aktif, halaman Bantuan di belakangnya tak terlihat,
//     jadi tautan harus membuka sheet, bukan pindah halaman).
//   • Changelog dibaca dari `window.CHANGELOGS` (const di index.html,
//     diekspos ke window di sana) — SATU sumber, tanpa duplikat.
//   • Video dimuat dari cloud (`products.tutorials`, app_type='laundry');
//     tanpa data / offline → pesan "segera hadir".
// Akordeon tutorial: <details> native (satu terbuka = perilaku browser
// bila user menutup yang lain; CONTEXT.md menuntut auto-close satu panel —
// dipenuhi lewat listener toggle di initBantuan()).
import { escapeHtml } from './helpers.js';

export const TUTORIALS = [
  { icon: '🚀', title: 'Memulai Pakai Aplikasi', body: 'Isi <b>Profil Usaha</b> dulu di Pengaturan (nama usaha dan alamat; nama pemilik &amp; nomor WhatsApp mengikuti Akun Kasol yang sedang masuk) supaya data cloud perangkatmu rapi. Layanan contoh sudah tersedia — ubah atau tambah sendiri di <b>Layanan &amp; Stok</b>.' },
  { icon: '🧺', title: 'Membuat Order Baru', body: 'Tekan tombol <b>＋ Order</b> di tengah bawah → pilih layanan (kiloan isi berat kg, satuan isi jumlah) → atur pelanggan, estimasi selesai, status bayar → <b>Simpan Order</b>.' },
  { icon: '📋', title: 'Antrian & Status Cucian', body: 'Pantau cucian di halaman <b>Antrian</b>: diterima → dicuci → disetrika → siap → diambil. Ubah status lewat kartu order. Cucian "siap" menunggu diambil pelanggan.' },
  { icon: '💵', title: 'Pembayaran: Lunas / DP / Belum', body: 'Saat order, pilih status bayar. DP/Belum Bayar otomatis jadi <b>piutang</b> — lunasi dari kartu order kapan saja. Metode bayar (Tunai/Transfer/QRIS) bisa diaktifkan di Pengaturan → Aktifkan Fitur.' },
  { icon: '🧑‍🤝‍🧑', title: 'Pelanggan & Supplier', body: 'Daftarkan pelanggan agar riwayat order rapi (bisa dibuat langsung saat order). Supplier dipakai untuk mencatat pembelian barang (deterjen dsb) — stok bertambah otomatis.' },
  { icon: '🏷️', title: 'Layanan & Stok', body: 'Layanan kiloan/satuan punya harga &amp; durasi pengerjaan. Produk eceran punya stok + stok menipis — dapat peringatan otomatis di Beranda.' },
  { icon: '📊', title: 'Laporan', body: 'Lihat omzet, laba, kg tercuci, dan piutang per Hari / Minggu / Bulan di halaman Laporan.' },
  { icon: '💰', title: 'Kas Harian (Buka / Tutup)', body: 'Buka kas di Beranda tiap mulai kerja (isi modal awal). Selama kas terbuka, order tunai lunas otomatis masuk <b>kas sistem</b>; catat uang keluar/masuk manual lewat 💸 Catat Kas. Tutup kas saat selesai — rekap tersimpan. Matikan gerbang ini di Pengaturan → Aktifkan Fitur.' },
  { icon: '🖨️', title: 'Printer Nota Bluetooth', body: 'Hubungkan printer thermal di Pengaturan → Perangkat → <b>Hubungkan Printer</b> (Chrome Android). Setelah tersambung, tombol <b>🖨️ Cetak Nota</b> muncul di detail order dan ditawarkan otomatis setiap order tersimpan.' },
  { icon: '💾', title: 'Backup & Pulihkan', body: 'Pengaturan → Data &amp; Cadangan: simpan ke file HP, atau <b>Cadangan Cloud</b> (khusus lisensi aktif) agar aman walau HP hilang. Pulihkan Cloud mengambil cadangan terakhir dari server.' },
  { icon: '🎟️', title: 'Lisensi & Kuota Gratis', body: 'Gratis dapat <b>kuota transaksi tiap bulan</b> (jumlahnya tampil di status lisensi), segar tiap awal bulan. Butuh tanpa batas? Beli lisensi di aplikasi (QRIS/transfer → upload bukti → admin verifikasi → aktif otomatis).' },
  { icon: '🏷️', title: 'Kode Referral & Promo', body: 'Punya <b>kode referral</b>? Isi di form pada sheet <b>Beli Lisensi</b> sebelum bayar — diskon <b>5%</b> untuk <b>pembelian pertama</b> berlaku sesudah kode terverifikasi. <b>Kode promo/diskon</b> berlaku sesuai ketentuan kode itu. Harga tidak dipotong sebelum kode terverifikasi, jadi transfer sesuai nominal yang tampil.' },
  { icon: '📲', title: 'Pasang Aplikasi di HP', body: 'Pengaturan → Perangkat → <b>Pasang Aplikasi</b> (atau menu browser ⋮ → Install app) supaya terbuka seperti aplikasi asli dan bisa dipakai luring.' },
];

export function renderTutorials() {
  const wrap = document.getElementById('btTutorials');
  if (!wrap) return;
  wrap.innerHTML = TUTORIALS.map(t =>
    '<details class="tut-item">' +
    '<summary><span>' + escapeHtml(t.icon) + '</span><span>' + escapeHtml(t.title) + '</span><span class="chev">›</span></summary>' +
    '<div class="tut-body">' + t.body + '</div>' +
    '</details>').join('');
  // Akordeon auto-close (CONTEXT.md): hanya satu panel terbuka.
  wrap.querySelectorAll('details.tut-item').forEach(d => {
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      wrap.querySelectorAll('details.tut-item').forEach(o => { if (o !== d && o.open) o.open = false; });
    });
  });
}

export function switchBantuanTab(tab) {
  // S&K = SHEET, bukan panel (pola kaki5): tab tetap terlihat aktif sesaat,
  // lalu sheet terbuka di atas halaman.
  if (tab === 'tc') { openSyaratSheet(); return; }
  ['tutorial', 'video'].forEach(t => {
    const panel = document.getElementById('btPanel' + t.charAt(0).toUpperCase() + t.slice(1));
    if (panel) panel.style.display = (t === tab) ? 'block' : 'none';
    const btn = document.getElementById('btTab' + t.charAt(0).toUpperCase() + t.slice(1));
    if (btn) { btn.classList.toggle('active', t === tab); btn.setAttribute('aria-selected', t === tab ? 'true' : 'false'); }
  });
  const tcPanel = document.getElementById('btPanelTc');
  if (tcPanel) tcPanel.style.display = 'none';
  const tcBtn = document.getElementById('btTabTc');
  if (tcBtn) { tcBtn.classList.remove('active'); tcBtn.setAttribute('aria-selected', 'false'); }
  if (tab === 'video') loadBantuanVideos();
}

// Alias kompatibilitas (nama lama inline).
export function bantuanTab(tab) { switchBantuanTab(tab); }

export function parseYoutubeId(raw) {
  const u = String(raw || '');
  const m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/) || u.match(/([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

export async function loadBantuanVideos() {
  const wrap = document.getElementById('btVideos');
  if (!wrap || wrap.dataset.loaded === '1') return;
  wrap.dataset.loaded = '1';
  try {
    const sb = (typeof window.getSupabaseClient === 'function') ? window.getSupabaseClient() : null;
    if (!sb || !navigator.onLine) throw new Error('offline');
    const { data, error } = await sb.from('products').select('tutorials').eq('app_type', 'laundry').maybeSingle();
    const list = (!error && data && Array.isArray(data.tutorials)) ? data.tutorials : [];
    if (!list.length) {
      wrap.innerHTML = '<p class="muted" style="text-align:center;padding:20px 0;">Belum ada video tutorial — segera hadir 🎬</p>';
      return;
    }
    wrap.innerHTML = list.map(v => {
      const id = parseYoutubeId(v.url);
      if (!id) return '';
      return '<div class="video-item">' +
        '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '" title="' + escapeHtml(v.judul || 'Video') + '" loading="lazy" allowfullscreen></iframe>' +
        '<div class="v-title">' + escapeHtml(v.judul || '') + (v.durasi ? ' <span class="v-dur">· ' + escapeHtml(v.durasi) + '</span>' : '') + '</div>' +
        (v.deskripsi ? '<div class="v-dur">' + escapeHtml(v.deskripsi) + '</div>' : '') +
        '</div>';
    }).join('');
  } catch (_) {
    wrap.innerHTML = '<p class="muted" style="text-align:center;padding:20px 0;">Belum ada video tutorial — segera hadir 🎬</p>';
  }
}

// ---- Syarat & Ketentuan: bottom-sheet #sheetSyarat ----
export function openSyaratSheet() {
  const sheet = document.getElementById('sheetSyarat');
  if (!sheet) return;
  sheet.classList.add('open');
  refreshTcAcceptState();
}
export function closeSyaratSheet() {
  const sheet = document.getElementById('sheetSyarat');
  if (sheet) sheet.classList.remove('open');
}

// Baris "✓ Saya Setuju" di sheet hanya tampil bila tcAcceptedAt belum ada
// (pola kaki5 app.js:284-296); persetujuan dicatat modul lisensi.
export async function refreshTcAcceptState() {
  try {
    let accepted = false;
    if (window.LaundryCore && window.LaundryCore.getDB) {
      // tcAcceptedAt tinggal di settings Dexie (db.js getSetting) — baca
      // lewat modul db bila tersedia, fallback: baris tetap tampil.
      const { getSetting } = await import('./db.js');
      accepted = !!await getSetting('tcAcceptedAt', null);
    }
    const row = document.getElementById('tcAcceptRowSheet');
    if (row) row.style.display = accepted ? 'none' : 'block';
    const rowPanel = document.getElementById('tcAcceptRow');
    if (rowPanel) rowPanel.style.display = accepted ? 'none' : 'block';
  } catch (_) { /* gagal baca = tampilkan baris (non-blocking) */ }
}

// ---- Changelog (dari window.CHANGELOGS — satu sumber di index.html) ----
export function renderChangelogHtml() {
  const logs = Array.isArray(window.CHANGELOGS) ? window.CHANGELOGS : [];
  if (!logs.length) return '<p class="muted">Belum ada riwayat versi.</p>';
  return logs.map((c, i) =>
    '<div style="padding:' + (i ? 12 : 2) + 'px 0 ' + (i === logs.length - 1 ? 4 : 12) + 'px;' + (i ? 'border-top:1px solid var(--border);' : '') + '">' +
    '<div style="font-size:14px;font-weight:800;color:var(--ink);">Versi ' + escapeHtml(c.version) + (i === 0 ? ' <span style="font-size:11px;background:var(--success-bg);color:var(--success);padding:2px 8px;border-radius:99px;font-weight:700;">TERBARU</span>' : '') + '</div>' +
    '<ul style="margin:8px 0 0;padding-left:18px;color:var(--ink-soft);font-size:12.5px;line-height:1.7;">' +
    (Array.isArray(c.notes) ? c.notes : []).map(n => '<li>' + escapeHtml(n) + '</li>').join('') +
    '</ul></div>').join('');
}

export function openChangelog() {
  if (typeof window.openModal !== 'function') return;
  window.openModal(
    '<div class="modal-head"><h2>🕓 Riwayat Versi</h2><button class="modal-close" data-action="close-modal" type="button">✕</button></div>' +
    renderChangelogHtml()
  );
}

export function initBantuan() {
  renderTutorials();
}
