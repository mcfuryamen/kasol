/* =========================================================================
   KASIR SOLO - ROSOK
   dashboard.js — Dashboard refresh
   ========================================================================= */
import { db } from './db.js';
import { KATEGORI, SETTINGS, loadKategori } from './app-state.js';
import { fmtRupiah, fmtKg, fmtDate, todayStr, escapeHtml, pasangNominalStat } from './utils.js';
import { renderPlatformCarousel } from './carousel.js';
import { refreshShiftCache } from './kas.js';

// Sapaan beranda (port kaki5 helpers.pure.getGreeting + dayName/formatDate)
function updateGreeting(){
  const g = document.getElementById('greetText');
  if (!g) return;
  const h = new Date().getHours();
  g.textContent = h < 11 ? 'Selamat pagi! ☀️' : h < 15 ? 'Selamat siang! 🌤️' : h < 18 ? 'Selamat sore! 🌅' : 'Selamat malam! 🌙';
  const nameEl = document.getElementById('greetBizName');
  const nama = String(SETTINGS.bizName || '').trim() || 'Kasir Solo';
  if (nameEl){ nameEl.textContent = nama; nameEl.title = nama; }
  const dateEl = document.getElementById('todayDate');
  if (dateEl){
    const days = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
    const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    const t = todayStr(); // yyyy-mm-dd lokal
    const d = new Date(t + 'T00:00:00');
    dateEl.textContent = days[d.getDay()] + ', ' + parseInt(t.slice(8,10)) + ' ' + months[parseInt(t.slice(5,7))-1] + ' ' + t.slice(0,4);
  }
}

// Angka panjang otomatis mengecil (port statSizeClass kaki5): aturan digit dulu
// (ratusan juta = 9 digit -> xs), lalu loop scrollWidth sbg jaring pengaman.
// Kartu UANG (Kas/Beli/Jual) TIDAK lagi lewat sini - memakai pasangNominalStat
// (sama dengan kartu KPI laporan, revisi 2026-12-04): bentuk singkat jt/M/T
// + tingkat font terukur + nilai penuh di title/aria-label.
function fitStat(id){
  const el = document.getElementById(id);
  if (!el || !el.clientWidth) return;
  const digits = String(el.textContent).replace(/\D/g, '').length;
  const tiers = ['', 'stat-sm', 'stat-xs', 'stat-xxs'];
  let tier = digits > 8 ? 3 : digits > 6 ? 2 : 1;
  for (; tier < tiers.length; tier++){
    el.classList.remove('stat-sm','stat-xs','stat-xxs');
    if (tiers[tier]) el.classList.add(tiers[tier]);
    if (el.scrollWidth <= el.clientWidth) break;
  }
}

export async function refreshAll(){
  updateGreeting();
  await refreshShiftCache();
  await loadKategori(); // segarkan KATEGORI dari DB (stok berubah setelah transaksi/void/delete)
  renderPlatformCarousel();

  const allKas = await db.kas.toArray();
  const saldo = allKas.reduce((s,k)=> s + (k.tipe==='masuk'?k.jumlah:-k.jumlah), 0);
  pasangNominalStat(document.getElementById('statKas'), saldo);

  const totalStok = KATEGORI.reduce((s,k)=>s+(k.stokKg||0),0);
  document.getElementById('statStok').textContent = fmtKg(totalStok);

  const today = todayStr();
  const allTrans = await db.transaksi.toArray();
  const beliHariIni = allTrans.filter(t=>t.tipe==='beli'&&t.tanggal.slice(0,10)===today&&!t.void).reduce((s,t)=>s+t.total,0);
  const jualHariIni = allTrans.filter(t=>t.tipe==='jual'&&t.tanggal.slice(0,10)===today&&!t.void).reduce((s,t)=>s+t.total,0);
  pasangNominalStat(document.getElementById('statBeliHariIni'), beliHariIni);
  pasangNominalStat(document.getElementById('statJualHariIni'), jualHariIni);
  fitStat('statStok');

  const recent = allTrans.filter(t => !t.void).sort((a,b)=>new Date(b.tanggal)-new Date(a.tanggal)).slice(0,5);
  const recCard = document.getElementById('dashRecentCard');
  if(recCard){
    recCard.innerHTML = recent.length
      ? recent.map(t => `
        <div class="row-item" onclick="window._ksr_viewTransaksiDetail(${t.id})">
          <div class="row-icon ${t.tipe}">${t.tipe==='beli'?'🛒':'📦'}</div>
          <div class="row-body">
            <div class="row-title">${t.tipe==='beli'?'Beli Rosok':'Jual Rosok'}${t.kontakNama?' · '+escapeHtml(t.kontakNama):''}${(t.metodeBayar||'tunai')==='transfer' ? ' <span class="badge blue">Transfer</span>' : ''}</div>
            <div class="row-sub">${fmtDate(t.tanggal)}</div>
          </div>
          <div class="row-amt ${t.tipe==='beli'?'red':'green'}">${t.tipe==='beli'?'-':'+'}${fmtRupiah(t.total)}</div>
        </div>
      `).join('')
      : '<div class="empty-state"><div class="ic">🧾</div><div class="t1">Belum ada transaksi</div><div class="t2">Yuk mulai transaksi pertama!</div></div>';
  }
}

window.addEventListener('ksr-data-changed', refreshAll);
window.addEventListener('ksr-kas-changed', refreshAll);
