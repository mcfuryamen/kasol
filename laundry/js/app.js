// ==================== APP (ENTRY + DISPATCHER) — Item 5(g) ====================
// Entry point arsitektur Item 5 (port pola kaki5 js/app.js):
//   • SATU dispatcher handleDataAction(action, el, event) + 4 listener
//     delegasi (click; keydown Enter/Space; input; change).
//   • Menambah aksi = atribut data-action di HTML/render + `case` di sini.
//   • Penegakan peran Item 1 di dispatcher (defense-in-depth): aksi
//     owner/manajer ditolak dengan toast 🔒 bila peran kurang.
//   • app-state.js satu-satunya holder state dispatcher (binding read-only
//     + setter); modul fitur tidak menulis state langsung.
//   • Boot TETAP milik js/laundry-license.js (JANGAN duplikasi boot):
//     file ini hanya wire window + dispatcher + wiring modul Item 5 yang
//     berjalan SETELAH DOM siap (module = deferred, dieksekusi setelah
//     skrip klasik index.html + init()).
//   • Aksi modul lisensi (open-purchase-sheet, check-license-status,
//     buy-gate, close-sheet-purchase, trigger-bukti-input,
//     handle-bukti-upload) SENGAJA tidak punya case di sini — ditangani
//     listener bindDataActions() di laundry-license.js; default dispatcher
//     = no-op supaya tidak dobel.
//   • CSP `script-src 'self'` BELUM dipasang (lihat laporan Item 5):
//     index.html masih punya inline handler tersisa — memasang meta CSP
//     sekarang akan mematikan app. Dispatcher dulu, CSP menyusul.
import { setCurrentPage, setPosCat, setOrderTab, setReportPeriod, setReportDate, setCustomStart, setCustomEnd } from './app-state.js';
import { showToast } from './helpers.js';
import { boleh, sudahLogin } from './account.js';
import { HARD_GATE_OVERLAYS } from './modal.js';
import { showConfirm, closeConfirm, resolveConfirmOk, resolveConfirmCancel } from './confirm.js';
import { initBantuan, switchBantuanTab, openSyaratSheet, closeSyaratSheet, openChangelog } from './bantuan.js';
import * as kasMod from './kas.js';
import { ensureNomorBackfill, nextOrderNumber as nextOrderNumberMod } from './nomor.js';
import { renderKasMasuk, renderAging } from './laporan.js';
import { ensureProdukAktifDefaults, toggleProdukAktif, hapusProduk, validateProduk } from './menu.js';
import * as posMod from './pos.js';
import { installPWA } from './pwa.js';
import { renderKatalogPengaturan } from './katalog-pengaturan.js';

// ---- Jembatan window.* untuk modul Item 5 (pola wire-map kaki5) ----
window._ksr_kas = {
  fiturKasAktif: kasMod.fiturKasAktif, setFiturKasAktif: kasMod.setFiturKasAktif,
  getActiveShift: kasMod.getActiveShift, refreshShiftCache: kasMod.refreshShiftCache,
  isKasOpen: kasMod.isKasOpen, bolehJualan: kasMod.bolehJualan,
  kasEntries: kasMod.kasEntries, kasSistem: kasMod.kasSistem,
  openBukaKasModal: kasMod.openBukaKasModal, bukaKas: kasMod.bukaKas,
  catatKas: kasMod.catatKas, tutupKas: kasMod.tutupKas, saveFiturKas: kasMod.saveFiturKas,
  ringkasanShift: kasMod.ringkasanShift, riwayatKas: kasMod.riwayatKas,
};
window._ksr_nomor = { nextOrderNumber: nextOrderNumberMod, ensureNomorBackfill };
window._ksr_laporan = { renderKasMasuk, renderAging };
window._ksr_menu = { ensureProdukAktifDefaults, toggleProdukAktif, hapusProduk, validateProduk };
window._ksr_pos = {
  cekGerbangCheckout: posMod.cekGerbangCheckout, heldAktifId: posMod.heldAktifId,
  tahanOrder: posMod.tahanOrder, bukaHeld: posMod.bukaHeld, hapusHeld: posMod.hapusHeld,
  selesaikanHeld: posMod.selesaikanHeld, lupakanHeldAktif: posMod.lupakanHeldAktif,
  clearCartStorage: posMod.clearCartStorage, saringBarisHantu: posMod.saringBarisHantu,
  listHeld: posMod.listHeld, renderHeldBar: posMod.renderHeldBar,
  openHeldListModal: posMod.openHeldListModal, buktiFieldHtml: posMod.buktiFieldHtml,
  buktiDetailRow: posMod.buktiDetailRow,
  saveCart: posMod.saveCart, loadCart: posMod.loadCart,
  validasiCheckout: posMod.validasiCheckout, gerbangCheckout: posMod.gerbangCheckout,
};
window._ksr_bantuan = { switchBantuanTab, openSyaratSheet, closeSyaratSheet, openChangelog };
window._ksr_renderKatalogPengaturan = renderKatalogPengaturan;
window._ksr_confirmShow = (t, m, ok) => showConfirm(t, m, ok);
// Kompatibilitas: nama lama inline tetap hidup lewat modul.
window.bantuanTab = switchBantuanTab;
window.openSyaratSheet = openSyaratSheet;
window.closeSyaratSheet = closeSyaratSheet;
window.openChangelogSheet = openChangelog;

// ---- Penegakan peran (defense-in-depth, Item 1 + Item 5) ----
// Guard HANYA aktif bila sudah ada sesi Akun Kasol (sudahLogin() true).
// Tanpa sesi, gerbang login adalah penegaknya (fail-open di sini, pola
// Item 1 — pemilik perangkat lama / boot awal tidak boleh terkunci dispatcher
// sebelum akses akun termuat).
const MANAJER_ONLY_ACTIONS = new Set([
  'backup-data', 'restore-data', 'cloud-save-backup', 'cloud-restore-latest',
  'run-diagnosa', 'confirm-clear-all', 'delete-produk', 'save-produk',
  'tutup-kas', 'save-fitur-kas',
]);
const OWNER_ONLY_ACTIONS = new Set([
  'open-staff-modal', 'staff-tab', 'tambah-staff',
]);

function _toast(msg) {
  try { if (typeof window.toast === 'function') window.toast(msg); else showToast(msg, 'error', 3000); } catch (_) {}
}
function _peranDitolak(action) {
  let loggedIn = false;
  try { loggedIn = sudahLogin(); } catch (_) { loggedIn = false; }
  if (!loggedIn) return false; // fail-open: gerbang login yang menegakkan
  if (OWNER_ONLY_ACTIONS.has(action) && !boleh('owner')) {
    _toast('🔒 Fitur ini khusus pemilik.');
    return true;
  }
  if (MANAJER_ONLY_ACTIONS.has(action) && !boleh('manajer')) {
    _toast('🔒 Fitur ini khusus manajer & pemilik.');
    return true;
  }
  return false;
}

// ---- Dispatcher ----
function handleDataAction(action, el, event) {
  try {
    _handleDataActionInner(action, el, event);
  } catch (e) {
    console.error('[APP] data-action "' + action + '" gagal:', e);
    _toast('❌ Aksi gagal dijalankan — coba lagi');
  }
}

function _handleDataActionInner(action, el, event) {
  // Gerbang peran via atribut data-role pada elemen (pola kaki5): elemen
  // ber-data-role yang perannya kurang DITOLAK di sini juga.
  const need = el && el.dataset ? el.dataset.role : null;
  if (need) {
    let loggedIn = false;
    try { loggedIn = sudahLogin(); } catch (_) {}
    if (loggedIn && !boleh(need)) {
      _toast(need === 'owner' ? '🔒 Fitur ini khusus pemilik.' : '🔒 Akses terbatas.');
      return;
    }
  }
  if (_peranDitolak(action)) return;

  const W = window;
  const go = (view) => {
    if (typeof W.go === 'function') W.go(view);
    setCurrentPage(view);
  };
  switch (action) {
    // Navigasi
    case 'go': go(el.dataset.view || 'dashboard'); break;
    case 'open-order-form': if (typeof W.openOrderForm === 'function') W.openOrderForm(); break;
    case 'go-back': if (typeof W.goBack === 'function') W.goBack(); break;

    // Lisensi / akun (aksi lisensi modul ditangani laundry-license.js)
    case 'open-license-sheet': // alias lama → modal lisensi bersama yang sama
      if (typeof W.openLicenseModal === 'function') W.openLicenseModal();
      else if (typeof W.openLicenseSheetSafe === 'function') W.openLicenseSheetSafe();
      break;
    case 'select-license-package': import('./purchase.js').then(m => m.selectLicensePackage(el)).catch(() => {}); break;
    case 'open-purchase-sheet-safe': if (typeof W.openPurchaseSheetSafe === 'function') W.openPurchaseSheetSafe(); break;
    case 'dismiss-quota-banner': if (typeof W.dismissQuotaBanner === 'function') W.dismissQuotaBanner(); break;
    case 'contact-wa': if (typeof W.contactWA === 'function') W.contactWA(); break;
    case 'akun-tab': if (typeof W._ksr_akunTab === 'function') W._ksr_akunTab(el.dataset.mode === 'daftar' ? 'daftar' : 'masuk'); break;
    case 'akun-login': if (typeof W._ksr_akunLogin === 'function') W._ksr_akunLogin(); break;
    case 'akun-daftar': if (typeof W._ksr_akunDaftar === 'function') W._ksr_akunDaftar(); break;
    case 'close-akun-modal': if (typeof W._ksr_closeAkunModal === 'function') W._ksr_closeAkunModal(); break;
    case 'akun-pilih-outlet': if (typeof W._ksr_akunPilihOutlet === 'function') W._ksr_akunPilihOutlet(el.dataset.outlet); break;
    case 'akun-logout': if (typeof W._ksr_akunLogout === 'function') W._ksr_akunLogout(); break;
    case 'akun-google-masuk': if (typeof W._ksr_akunGoogleMasuk === 'function') W._ksr_akunGoogleMasuk(); break;
    case 'akun-google-hubungkan': if (typeof W._ksr_akunGoogleHubungkan === 'function') W._ksr_akunGoogleHubungkan(); break;
    case 'akun-google-putus': if (typeof W._ksr_akunGooglePutus === 'function') W._ksr_akunGooglePutus(); break;
    case 'akun-google-cek': if (typeof W._ksr_akunGoogleCek === 'function') W._ksr_akunGoogleCek(); break;
    case 'open-akun-modal': if (typeof W._ksr_openAkunModal === 'function') W._ksr_openAkunModal(); break;
    case 'open-staff-modal': if (typeof W._ksr_openStaffModal === 'function') W._ksr_openStaffModal(); break;
    // Modal lisensi bersama: data-action ini bisa dipasang di tombol mana
    // pun; padanannya di JS window.openLicenseModal() / closeLicenseModal().
    case 'open-license-modal':
    case 'open-license-account-modal':
      if (typeof W.openLicenseModal === 'function') W.openLicenseModal();
      else import('./account.ui.js').then(m => m.openLicenseModal()).catch(() => {});
      break;
    case 'close-license-modal':
    case 'close-license-account-modal':
      if (typeof W.closeLicenseModal === 'function') W.closeLicenseModal();
      else import('./account.ui.js').then(m => m.closeLicenseModal()).catch(() => {});
      break;
    case 'close-staff-modal': if (typeof W._ksr_closeStaffModal === 'function') W._ksr_closeStaffModal(); break;
    case 'staff-tab': if (typeof W._ksr_staffTab === 'function') W._ksr_staffTab(el.dataset.tab === 'tambah' ? 'tambah' : 'daftar'); break;
    case 'tambah-staff': if (typeof W._ksr_tambahStaff === 'function') W._ksr_tambahStaff(); break;
    case 'hapus-staff': if (typeof W._ksr_hapusStaff === 'function') W._ksr_hapusStaff(el.dataset.member); break;

    // Bantuan / S&K / changelog
    case 'bantuan-tab': switchBantuanTab(el.dataset.tab || 'tutorial'); break;
    case 'buka-syarat': if (event && event.preventDefault) event.preventDefault(); openSyaratSheet(); break;
    case 'close-sheet-syarat': closeSyaratSheet(); break;
    case 'accept-tc': if (typeof W._ksr_acceptTC === 'function') W._ksr_acceptTC(); else if (typeof W.acceptTC === 'function') W.acceptTC(); break;
    case 'open-changelog-sheet': openChangelog(); break;

    // Modal generik / konfirmasi
    case 'close-modal': if (typeof W.closeModal === 'function') W.closeModal(); break;
    case 'close-confirm': if (typeof W.closeConfirm === 'function') W.closeConfirm(); else closeConfirm(); break;
    case 'run-confirm': if (typeof W.runConfirm === 'function') W.runConfirm(); break;
    case 'confirm-ok': resolveConfirmOk(); break;
    case 'confirm-cancel': resolveConfirmCancel(); break;

    // POS / keranjang
    case 'set-pos-cat': setPosCat(el.dataset.cat || 'all'); if (typeof W.setPosCat === 'function') W.setPosCat(el.dataset.cat || 'all'); break;
    case 'go-riwayat':
    case 'pos-tab': {
      // Tab bar Order: panel berganti di tempat di bawah bar yang sama.
      const tab = el.dataset.tab || 'riwayat';
      window._ksrPosTab = tab;
      if (tab === 'order') {
        // Tab Order = katalog order. Kas shift belum dibuka → modal Buka
        // Kas existing (modul kas, tanpa logika baru) muncul di atas
        // katalog; kas sudah terbuka / fitur kas mati → langsung katalog.
        go('kasir');
        if (kasMod.fiturKasAktif() && !kasMod.getActiveShift()) {
          kasMod.openBukaKasModal('Buka kas dulu sebelum menerima order.');
        }
      } else if (tab === 'riwayat') {
        // Tidak ada view riwayat terpisah: riwayat order = Antrian tab Selesai.
        go('antrian');
        setOrderTab('selesai');
        if (typeof W.setOrderTab === 'function') W.setOrderTab('selesai');
      } else if (tab === 'antrian') {
        go('antrian');
        setOrderTab('aktif');
        if (typeof W.setOrderTab === 'function') W.setOrderTab('aktif');
      } else {
        go(tab);
      }
      break;
    }
    case 'pos-search': if (typeof W.renderPosProducts === 'function') W.renderPosProducts(); break;
    case 'add-to-cart': if (typeof W.addToCart === 'function') W.addToCart(el.dataset.id); break;
    case 'open-weight-prompt': if (typeof W.openWeightPrompt === 'function') W.openWeightPrompt(el.dataset.id); break;
    case 'confirm-weight': if (typeof W.confirmWeight === 'function') W.confirmWeight(el.dataset.id); break;
    case 'change-qty': if (typeof W.changeQty === 'function') W.changeQty(el.dataset.id, Number(el.dataset.d) || 0); break;
    case 'clear-cart': if (typeof W.clearCart === 'function') W.clearCart(); break;
    case 'open-cart-modal': if (typeof W.openCartModal === 'function') W.openCartModal(); break;
    case 'select-chip': if (typeof W.selectChip === 'function') W.selectChip(el, el.dataset.group); break;
    case 'checkout': if (typeof W.checkout === 'function') W.checkout(); break;
    case 'order-next': if (typeof W.setOrderStep === 'function') W.setOrderStep((window._orderStep || 1) + 1); break;
    case 'order-back': if (typeof W.setOrderStep === 'function') W.setOrderStep((window._orderStep || 1) - 1); break;
    case 'order-step': if (typeof W.setOrderStep === 'function') W.setOrderStep(Number(el.dataset.step) || 1); break;
    case 'tahan-order': {
      const labelEl = document.getElementById('cartNamaBaru');
      const disEl = document.getElementById('cartDiskon');
      const bayEl = document.getElementById('cartDibayar');
      const held = posMod.tahanOrder(labelEl ? labelEl.value : '', {
        diskon: disEl ? Number(String(disEl.value).replace(/[^0-9]/g, '')) || 0 : 0,
        dibayar: bayEl ? Number(String(bayEl.value).replace(/[^0-9]/g, '')) || 0 : 0,
        uangDiterima: (() => { const u = document.getElementById('cartUangDiterima'); return u ? Number(String(u.value).replace(/[^0-9]/g, '')) || 0 : 0; })(),
      });
      if (held) {
        if (typeof W.closeModal === 'function') W.closeModal();
        if (typeof W.renderCartBar === 'function') W.renderCartBar();
        posMod.renderHeldBar();
        _toast('⏸️ Order ditahan — buka lagi dari halaman Order Baru');
      } else { _toast('Keranjang kosong — tidak ada yang ditahan'); }
      break;
    }
    case 'open-held-list': posMod.openHeldListModal(); break;
    case 'resume-held': {
      const buka = () => {
        const held = posMod.bukaHeld(el.dataset.id);
        if (!held) { _toast('Order ditahan tidak ditemukan — daftar tahanan sudah berubah'); return; }
        if (held.semuaHantu) {
          _toast('Order ditahan ini tidak bisa dibuka — semua layanannya sudah dihapus dari daftar. Hapus tahanannya saja.');
          return;
        }
        window._ksrHeldPayment = held.payment || null;
        window._ksrOrderDraft = null;
        if (typeof W.closeModal === 'function') W.closeModal();
        if (typeof W.renderCartBar === 'function') W.renderCartBar();
        if (typeof W.openCartModal === 'function') W.openCartModal();
        if (held.dibuang) _toast(held.dibuang + ' item di tahanan sudah dihapus dari daftar layanan dan tidak ikut dibuka');
      };
      // Keranjang berisi akan DIGANTI isi tahanan — minta konfirmasi
      // dulu supaya order yang sedang disusun tidak hilang diam-diam.
      // Membuka ulang held yang sama dengan yang sedang terbuka bebas.
      let isiKeranjang = 0;
      try {
        const c = window.LaundryCore && window.LaundryCore.getCart ? window.LaundryCore.getCart() : [];
        isiKeranjang = Array.isArray(c) ? c.length : 0;
      } catch (_) {}
      if (isiKeranjang && posMod.heldAktifId() !== el.dataset.id
          && typeof W.confirmDialog === 'function') {
        W.confirmDialog('Ganti Isi Keranjang?',
          'Keranjang sekarang berisi ' + isiKeranjang + ' item dan akan diganti isi order ditahan ini. Item keranjang sekarang yang belum ditahan akan hilang. Lanjut?',
          'Ya, Ganti', buka);
      } else buka();
      break;
    }
    case 'delete-held': {
      posMod.hapusHeld(el.dataset.id);
      posMod.openHeldListModal();
      posMod.renderHeldBar();
      break;
    }

    // Antrian / detail order
    case 'antrian-search':
    case 'riwayat-search': if (typeof W.renderOrderList === 'function') W.renderOrderList(); break;
    case 'set-order-tab': setOrderTab(el.dataset.s || 'aktif'); if (typeof W.setOrderTab === 'function') W.setOrderTab(el.dataset.s || 'aktif'); break;
    case 'open-order-detail': if (typeof W.openOrderDetail === 'function') W.openOrderDetail(el.dataset.id); break;
    case 'print-nota': if (typeof W.printNotaOrder === 'function') W.printNotaOrder(el.dataset.id); break;
    case 'set-pay-status': if (typeof W.setPayStatus === 'function') W.setPayStatus(el.dataset.p); break;
    case 'save-pay-detail': if (typeof W.savePayDetail === 'function') W.savePayDetail(); break;
    case 'set-order-status': if (typeof W.setOrderStatus === 'function') W.setOrderStatus(el.dataset.s); break;

    // Layanan & stok (menu)
    case 'set-produk-cat': if (typeof W.setProdukCat === 'function') W.setProdukCat(el.dataset.pc || 'all'); break;
    case 'produk-search': if (typeof W.renderProdukList === 'function') W.renderProdukList(); break;
    case 'open-produk-form': if (typeof W.openProdukForm === 'function') W.openProdukForm(el.dataset.id || ''); break;
    case 'toggle-produk-fields': if (typeof W.toggleProdukFields === 'function') W.toggleProdukFields(); break;
    case 'toggle-produk-aktif': toggleProdukAktif(el.dataset.id); break;
    case 'save-produk': if (typeof W.saveProduk === 'function') W.saveProduk(el.dataset.id || ''); break;
    case 'delete-produk': if (typeof W.deleteProduk === 'function') W.deleteProduk(el.dataset.id); break;

    // Pembelian / pelanggan / supplier
    case 'open-pembelian-form': if (typeof W.openPurchaseForm === 'function') W.openPurchaseForm(); break;
    case 'save-purchase': if (typeof W.savePurchase === 'function') W.savePurchase(); break;
    case 'open-customer-form': if (typeof W.openCustomerForm === 'function') W.openCustomerForm(el.dataset.id || ''); break;
    case 'save-customer': if (typeof W.saveCustomer === 'function') W.saveCustomer(el.dataset.id || ''); break;
    case 'delete-customer': if (typeof W.deleteCustomer === 'function') W.deleteCustomer(el.dataset.id); break;
    case 'pelanggan-search': if (typeof W.renderPelangganList === 'function') W.renderPelangganList(); break;
    case 'buy-tab': {
      // Tab bar Pembelian: panel berganti di tempat di bawah bar yang sama.
      go(el.dataset.tab === 'supplier' ? 'supplier' : 'pembelian');
      break;
    }
    case 'pembelian-search': if (typeof W.renderPembelianList === 'function') W.renderPembelianList(); break;
    case 'supplier-search': if (typeof W.renderSupplierList === 'function') W.renderSupplierList(); break;
    case 'open-supplier-form': if (typeof W.openSupplierForm === 'function') W.openSupplierForm(el.dataset.id || ''); break;
    case 'save-supplier': if (typeof W.saveSupplier === 'function') W.saveSupplier(el.dataset.id || ''); break;
    case 'delete-supplier': if (typeof W.deleteSupplier === 'function') W.deleteSupplier(el.dataset.id); break;

    // Laporan
    case 'set-laporan-period':
      setReportPeriod(el.dataset.p || 'harian');
      if (typeof W.setLaporanPeriod === 'function') W.setLaporanPeriod(el.dataset.p || 'harian');
      break;
    case 'lap-nav': if (typeof W.lapNav === 'function') W.lapNav(Number(el.dataset.d) || 0); break;
    case 'lap-toggle-picker': if (typeof W.lapTogglePicker === 'function') W.lapTogglePicker(); break;
    case 'lap-pick-date': setReportDate(el.dataset.ds || ''); if (typeof W.lapPickDate === 'function') W.lapPickDate(el.dataset.ds); break;
    case 'lap-pick-week': if (typeof W.lapPickWeek === 'function') W.lapPickWeek(el.dataset.start); break;
    case 'lap-pick-month': if (typeof W.lapPickMonth === 'function') W.lapPickMonth(el.dataset.ds); break;
    case 'lap-pick-custom': if (typeof W.lapPickCustom === 'function') W.lapPickCustom(el.dataset.side, el.dataset.ds); break;
    case 'lap-apply-numeric': if (typeof W.lapApplyNumeric === 'function') W.lapApplyNumeric(); break;
    case 'lap-shift-month': if (typeof W.lapShiftMonth === 'function') W.lapShiftMonth(Number(el.dataset.dir) || 0); break;
    case 'lap-shift-cal': if (typeof W.lapShiftCal === 'function') W.lapShiftCal(el.dataset.side, Number(el.dataset.dir) || 0); break;

    // Kas
    case 'open-buka-kas': kasMod.openBukaKasModal(); break;
    case 'buka-kas': kasMod.bukaKas(); break;
    case 'open-catat-kas': if (typeof W.openCatatKas === 'function') W.openCatatKas(); break;
    case 'catat-kas': kasMod.catatKas(); break;
    case 'tutup-kas': kasMod.tutupKas(); break;
    case 'save-fitur-kas': kasMod.saveFiturKas(); break;

    // Pengaturan
    case 'save-profile-form': if (typeof W.saveProfileForm === 'function') W.saveProfileForm(); break;
    case 'save-pay-options': if (typeof W.savePayOptions === 'function') W.savePayOptions(); break;
    case 'printer-connect': if (W.LDPrinter) W.LDPrinter.connect(); break;
    case 'printer-test': if (W.LDPrinter) W.LDPrinter.test(); break;
    case 'printer-disconnect': if (W.LDPrinter) W.LDPrinter.disconnect(); break;
    case 'install-pwa': installPWA(); break;
    case 'backup-data': if (typeof W.backupData === 'function') W.backupData(); break;
    case 'restore-file-click': { const f = document.getElementById('restoreFile'); if (f) f.click(); break; }
    case 'restore-data': if (typeof W.restoreData === 'function') W.restoreData(event); break;
    case 'cloud-save-backup': if (typeof W.cloudSaveBackup === 'function') W.cloudSaveBackup(); break;
    case 'cloud-restore-latest': if (typeof W.cloudRestoreLatest === 'function') W.cloudRestoreLatest(); break;
    case 'run-diagnosa': if (typeof W.runDiagnosa === 'function') W.runDiagnosa(); break;
    case 'confirm-clear-all': if (typeof W.confirmClearAll === 'function') W.confirmClearAll(); break;

    // Carousel beranda
    case 'plat-goto': if (typeof W.platGoTo === 'function') W.platGoTo(Number(el.dataset.i) || 0); break;

    // Aksi modul lisensi — ditangani laundry-license.js, bukan di sini.
    case 'open-purchase-sheet':
    case 'check-license-status':
    case 'buy-gate':
    case 'close-sheet-purchase':
    case 'trigger-bukti-input':
    case 'handle-bukti-upload':
      break;

    default:
      if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
        console.log('[APP] Unhandled data-action:', action);
      }
  }
}

// ---- 4 listener delegasi (pola kaki5 app.js) ----
function initDispatcher() {
  // 1) click — utama; sekalian menutup backdrop/modal (kecuali hard gate).
  document.addEventListener('click', (e) => {
    const t = e.target;
    // Klik backdrop modal generik (#modalBackdrop sendiri) → tutup, kecuali
    // hard gate sedang aktif di dalamnya (akunModal memakai .license-modal
    // terpisah, bukan backdrop ini — gerbang aman).
    if (t instanceof Element && t.id === 'modalBackdrop') {
      if (typeof window.closeModal === 'function') window.closeModal();
      return;
    }
    // Klik backdrop sheet S&K → tutup sheet.
    if (t instanceof Element && t.classList && t.classList.contains('syarat-sheet-backdrop')) {
      closeSyaratSheet();
      return;
    }
    // Klik nav bawah → tutup semua modal non-gate (pola kaki5 app.js:1162).
    if (t instanceof Element && t.closest && t.closest('.nav-item')) {
      // HARD_GATE_OVERLAYS dikecualikan di dalam closeModal modul; modal
      // generik inline tidak kenal daftar itu — tutup manual di sini.
      if (typeof window.closeModal === 'function') window.closeModal();
    }
    const actionEl = (t && t.closest) ? t.closest('[data-action]') : null;
    if (actionEl) handleDataAction(actionEl.dataset.action, actionEl, e);
  });

  // 2) keydown Enter/Space — aksesibilitas elemen non-native ber-data-action.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    const actionEl = t.closest ? t.closest('[data-action]') : null;
    if (!actionEl) return;
    // Button/link/input menangani key-nya sendiri — jangan eksekusi dobel.
    if (t.closest('button, a, input, select, textarea, [contenteditable]')) return;
    e.preventDefault();
    handleDataAction(actionEl.dataset.action, actionEl, e);
  });

  // 3) + 4) input / change — data-action pada <input>/<select> tidak pernah
  // memicu click (pencarian, saklar, upload file).
  const dispatchDataAction = (e) => {
    if (!(e.target instanceof Element)) return;
    if (e.type === 'input' && (e.target.id === 'cartDiskon' || e.target.id === 'cartDibayar' || e.target.id === 'cartUangDiterima')) {
      if (typeof window.updateOrderPaySummary === 'function')
        window.updateOrderPaySummary(e.target.id === 'cartDiskon' ? 'diskon' : undefined);
      return;
    }
    if (e.type === 'input' && e.target.classList && e.target.classList.contains('lap-num-input')) {
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
      if (typeof window.lapNumPreview === 'function') window.lapNumPreview();
      return;
    }
    if (e.type === 'input' && (e.target.id === 'detailDiskon' || e.target.id === 'detailDibayar' || e.target.id === 'detailUangDiterima' || e.target.id === 'detailBuktiRef')) {
      if (typeof window.updateDetailPaySummary === 'function') window.updateDetailPaySummary();
      return;
    }
    const actionEl = e.target.closest ? e.target.closest('[data-action]') : null;
    if (actionEl) handleDataAction(actionEl.dataset.action, actionEl, e);
  };
  document.addEventListener('input', dispatchDataAction);
  document.addEventListener('change', dispatchDataAction);

  // Escape menutup modal generik + sheet syarat (hard gate dikecualikan:
  // akunModal/lockOverlay/updateOverlay tidak memakai jalur ini).
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeSyaratSheet();
    const sheet = document.getElementById('sheetSyarat');
    if (sheet && sheet.classList.contains('open')) return;
    if (typeof window.closeModal === 'function') window.closeModal();
  });
}

// ---- Wiring modul Item 5 (jalan sekali, setelah DOM siap) ----
function wireItem5() {
  try { initBantuan(); } catch (e) { console.warn('[APP] initBantuan gagal:', e && e.message ? e.message : e); }
  try { ensureProdukAktifDefaults(); } catch (_) {}
  try { ensureNomorBackfill(); } catch (_) {}
  try { kasMod.refreshShiftCache(); } catch (_) {}
  try { kasMod.armKasGateWatcher(); } catch (_) {}
  try {
    posMod.loadCart();
    if (typeof window.renderCartBar === 'function') window.renderCartBar();
    posMod.renderHeldBar();
  } catch (_) {}
  initDispatcher();
  // Sinyal ke koordinator/QA: dispatcher Item 5 aktif.
  window.__ksrDispatcherReady = true;
}

wireItem5();
