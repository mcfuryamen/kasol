// ==================== MODAL ADAPTER (laundry) ====================
// Modul lisensi kaki5 memanggil openModal(id)/closeModal(id) untuk overlay
// lisensi. Elemen yang dipakai modul (id wajib ada di index.html):
//   • #lockOverlay  — overlay kunci lisensi (kartu + halaman revoked)
//   • #licenseAccountModal — modal lisensi bersama (#licenseInfoCard)
//   • #sheetPurchase — sheet "Beli Lisensi"   (#purchaseSheetBody)
// Tampilan dikendalikan class 'open' + CSS di index.html (kontrak z-index:
// lockOverlay 600 < sheet 640 < akun-lock-overlay 645 < toast 650 < updateOverlay 800
// — toast sengaja di atas lock akun supaya kabar tetap terbaca saat gerbang aktif).
//
// HARD_GATE_OVERLAYS (pola kaki5 js/modal.js): overlay yang TIDAK BOLEH
// ditutup dari UI selama terdaftar — closeModal() menolak menutupnya, dan
// pemanggil wajib menghapus id dari daftar ini dulu (lihat hideAkunLock di
// account.ui.js). Anggota saat ini: 'akunModal' (gerbang login, hanya saat
// gerbang aktif). Catatan laundry: tidak ada listener Escape / klik-backdrop
// global untuk `.license-modal`, jadi gerbang juga tertutup dari dua jalur itu
// secara struktural — overlay penuh (z 645) menutup bottom-nav di belakangnya.

export const HARD_GATE_OVERLAYS = new Set();

const _selectors = {};

export function registerModalSelector(id, selector){
  _selectors[id] = selector;
}

export async function openModal(id){
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('open');
  try { document.body.style.overflow = 'hidden'; } catch (_){ }
}

export function closeModal(id){
  // Gerbang aktif (mis. gerbang login) tidak boleh ditutup dari jalur umum —
  // hanya modul pemilik gerbang yang boleh melepasnya (hapus dari
  // HARD_GATE_OVERLAYS dulu, lalu closeModal).
  if (HARD_GATE_OVERLAYS.has(id)) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  el.classList.remove('open');
  try { document.body.style.overflow = ''; } catch (_){ }
  return true;
}
