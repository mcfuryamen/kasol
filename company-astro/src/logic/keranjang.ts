/**
 * keranjang.ts — keranjang toko hardware (client, localStorage).
 * Item menyimpan snapshot nama/harga; halaman keranjang
 * merekonsiliasi harga+stok dari katalog segar sebelum checkout,
 * dan server pesanan (hardware_orders) wajib validasi ulang
 * harga/stok/varian — snapshot client tidak dipercaya.
 */
export interface ItemKeranjang {
  hardwareId: number;
  slug: string;
  nama: string;
  varianId: string | null;
  varianLabel: string | null;
  harga: number;
  gambar: string;
  qty: number;
  /** Batas stok diketahui; null = belum ada data stok. */
  stokMaks: number | null;
}

const KUNCI = 'mks-keranjang-hardware-v1';

export function bacaKeranjang(): ItemKeranjang[] {
  try {
    const mentah = JSON.parse(localStorage.getItem(KUNCI) || '[]');
    if (!Array.isArray(mentah)) return [];
    return mentah.filter(
      (i) => i && typeof i.hardwareId === 'number' && i.qty > 0 && i.harga >= 0,
    );
  } catch {
    return [];
  }
}

function simpan(items: ItemKeranjang[]) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(items));
  } catch {
    /* penyimpanan penuh/diblokir: keranjang sesi ini saja */
  }
  perbaruiBadgeKeranjang();
  window.dispatchEvent(new CustomEvent('mks:keranjang-berubah'));
}

export const kunciItem = (i: Pick<ItemKeranjang, 'hardwareId' | 'varianId'>) =>
  `${i.hardwareId}:${i.varianId ?? ''}`;

export function tambahKeranjang(item: Omit<ItemKeranjang, 'qty'>, qty = 1) {
  const items = bacaKeranjang();
  const ada = items.find((i) => kunciItem(i) === kunciItem(item));
  // Batas stok hanya dari halaman segar yang baru diklik;
  // snapshot localStorage lama tidak boleh membatasi/menimpa
  // (stokMaks null = tidak diketahui, bukan pakai angka basi).
  const maks = item.stokMaks ?? null;
  if (ada) {
    ada.qty = maks != null ? Math.min(maks, ada.qty + qty) : ada.qty + qty;
    ada.harga = item.harga;
    ada.nama = item.nama;
    ada.stokMaks = maks;
  } else {
    items.push({ ...item, qty: maks != null ? Math.min(maks, qty) : qty });
  }
  simpan(items.filter((i) => i.qty > 0));
}

export function ubahQtyKeranjang(kunci: string, qty: number) {
  const items = bacaKeranjang()
    .map((i) =>
      kunciItem(i) === kunci
        ? { ...i, qty: i.stokMaks != null ? Math.min(i.stokMaks, qty) : qty }
        : i,
    )
    .filter((i) => i.qty > 0);
  simpan(items);
}

export function hapusItemKeranjang(kunci: string) {
  simpan(bacaKeranjang().filter((i) => kunciItem(i) !== kunci));
}

export function tulisKeranjang(items: ItemKeranjang[]) {
  simpan(items.filter((i) => i.qty > 0));
}

export const totalQtyKeranjang = () =>
  bacaKeranjang().reduce((a, i) => a + i.qty, 0);

export function perbaruiBadgeKeranjang() {
  const total = totalQtyKeranjang();
  document.querySelectorAll<HTMLElement>('[data-keranjang-count]').forEach((el) => {
    el.textContent = String(total);
    el.hidden = total === 0;
  });
}

/**
 * Pasang tombol [data-keranjang-tambah] di daftar/detail:
 * dataset id, slug, nama, harga, gambar, varianId, varianLabel,
 * stokMaks, qtySumber (id elemen qty stepper bila ada).
 */
export function pasangTombolKeranjang() {
  perbaruiBadgeKeranjang();
  document
    .querySelectorAll<HTMLButtonElement>('[data-keranjang-tambah]')
    .forEach((btn) => {
      if (btn.dataset.keranjangSiap) return;
      btn.dataset.keranjangSiap = '1';
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const d = btn.dataset;
        let qty = 1;
        if (d.qtySumber) {
          const el = document.getElementById(d.qtySumber);
          qty = Math.max(1, Number(el?.dataset.qty || el?.textContent || 1) || 1);
        }
        tambahKeranjang(
          {
            hardwareId: Number(d.id),
            slug: d.slug || '',
            nama: d.nama || '',
            varianId: d.varianId || null,
            varianLabel: d.varianLabel || null,
            harga: Number(d.harga || 0),
            gambar: d.gambar || '',
            stokMaks: d.stokMaks ? Number(d.stokMaks) : null,
          },
          qty,
        );
        const label = btn.querySelector<HTMLElement>('[data-keranjang-label]');
        if (label) {
          const asli = label.textContent;
          label.textContent =
            document.documentElement.lang === 'en' ? 'Added ✓' : 'Masuk ✓';
          window.setTimeout(() => {
            label.textContent = asli;
          }, 1400);
        }
      });
    });
}
