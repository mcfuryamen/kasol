/**
 * Control Center Kasir Solo — Dialog konfirmasi & isian (custom)
 *
 * Pengganti confirm()/prompt() bawaan browser: dialog bawaan tidak tampil
 * di iframe/webview (mis. ruang Muse) sehingga aksi hapus/revoke/reset
 * diam-diam batal tanpa penjelasan. Dialog ini komponen halaman sendiri:
 *   confirmDialog(pesan, opsi?) -> Promise<boolean>
 *   promptDialog(pesan, nilaiAwal?, opsi?) -> Promise<string|null>
 * Esc / klik latar = batal (false / null). Dialog antre bila dibuka
 * bersamaan, fokus dikembalikan ke pemicu sesudah ditutup.
 */

let antrean = Promise.resolve();

function bukaDialog({ pesan, isian = null, confirmText, cancelText, danger, inputMode }) {
  return new Promise((resolve) => {
    const pemicu = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'overlay open dlg-overlay';
    overlay.style.display = 'flex';
    overlay.setAttribute('role', isian === null ? 'alertdialog' : 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', String(pesan).split('\n')[0]);

    const sheet = document.createElement('div');
    sheet.className = 'sheet dlg-sheet';

    const teks = document.createElement('p');
    teks.className = 'dlg-pesan';
    teks.textContent = String(pesan ?? '');
    sheet.appendChild(teks);

    let input = null;
    if (isian !== null) {
      input = document.createElement('input');
      input.className = 'dlg-input';
      input.type = 'text';
      input.value = isian;
      input.autocomplete = 'off';
      if (inputMode) input.inputMode = inputMode;
      input.setAttribute('aria-label', 'Isian');
      sheet.appendChild(input);
    }

    const baris = document.createElement('div');
    baris.className = 'dlg-actions';
    const btnBatal = document.createElement('button');
    btnBatal.type = 'button';
    btnBatal.className = 'btn dlg-btn-batal';
    btnBatal.textContent = cancelText;
    const btnOk = document.createElement('button');
    btnOk.type = 'button';
    btnOk.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');
    btnOk.textContent = confirmText;
    baris.append(btnBatal, btnOk);
    sheet.appendChild(baris);
    overlay.appendChild(sheet);

    let selesai = false;
    const tutup = (nilai) => {
      if (selesai) return;
      selesai = true;
      document.removeEventListener('keydown', onKey, true);
      overlay.remove();
      document.body.style.overflow = '';
      if (pemicu && pemicu.isConnected) pemicu.focus();
      resolve(nilai);
    };
    const nilaiBatal = isian === null ? false : null;
    const nilaiOk = () => (isian === null ? true : input.value);

    // Capture: Esc/Tab ditangani dialog ini sendiri agar overlay-a11y
    // tidak menutup overlay di belakangnya atau membiarkan promise menggantung.
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        tutup(nilaiBatal);
      } else if (e.key === 'Enter' && input && document.activeElement === input) {
        e.preventDefault();
        tutup(nilaiOk());
      } else if (e.key === 'Tab') {
        const items = [input, btnBatal, btnOk].filter(Boolean);
        const idx = items.indexOf(document.activeElement);
        e.preventDefault();
        const next = e.shiftKey
          ? items[(idx <= 0 ? items.length : idx) - 1]
          : items[(idx + 1) % items.length];
        next.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);

    btnBatal.addEventListener('click', () => tutup(nilaiBatal));
    btnOk.addEventListener('click', () => tutup(nilaiOk()));
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) tutup(nilaiBatal);
    });

    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    if (input) {
      input.focus();
      input.select();
    } else {
      // Aksi merusak: fokus awal di Batal agar Enter refleks tidak menghapus.
      (danger ? btnBatal : btnOk).focus();
    }
  });
}

function antre(fn) {
  const hasil = antrean.then(fn, fn);
  antrean = hasil.then(() => {}, () => {});
  return hasil;
}

const KATA_MERUSAK = /hapus|revoke|reset|peringatan|batalkan|putuskan|suspend|nonaktifkan|arsipkan/i;

export function confirmDialog(pesan, opsi = {}) {
  const danger = opsi.danger ?? KATA_MERUSAK.test(String(pesan));
  return antre(() => bukaDialog({
    pesan,
    confirmText: opsi.confirmText || (danger ? 'Ya, lanjutkan' : 'Ya'),
    cancelText: opsi.cancelText || 'Batal',
    danger,
  }));
}

export function promptDialog(pesan, nilaiAwal = '', opsi = {}) {
  return antre(() => bukaDialog({
    pesan,
    isian: String(nilaiAwal ?? ''),
    confirmText: opsi.confirmText || 'Simpan',
    cancelText: opsi.cancelText || 'Batal',
    danger: false,
    inputMode: opsi.inputMode || (/\bPIN\b/.test(String(pesan)) ? 'numeric' : undefined),
  }));
}
