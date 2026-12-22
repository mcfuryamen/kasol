/**
 * Logic (atomic): penyegaran katalog Semua Mesin Kasir saat
 * halaman dibuka. Data hardware dari Supabase site_content
 * koleksi `hardware` (diatur dari Control) — ganti nama, harga,
 * foto, deskripsi, spesifikasi di database langsung tampil tanpa
 * rebuild, sama seperti etalase beranda. Stok ikut disegarkan
 * dari sumber tunggal hardware_stock (logic/stok-hardware).
 * Render awal dari server (SEO + tampil seketika); fungsi ini
 * memperbarui kartu yang
 * sudah ada berdasarkan id (klik kartu langsung detail). Mesin yang dihapus dari
 * database disembunyikan; mesin yang benar-benar baru tampil
 * sesudah build berikutnya. Gagal ambil = tampilan build apa
 * adanya, tidak jatuh ke daftar lama.
 */
import { accountUrl, accountAnonKey } from '../lib/supabase-config';
import { EN } from '../i18n/dictionary';
import { pasangTeksEn, pasangAriaEn } from './teks-en';
import {
  normalisasiProdukToko, hargaTampil, hargaKatalog, labelGaransi, LABEL_STOK, LABEL_HARGA_KOSONG,
  pathHardware, bisaMasukKeranjang, disembunyikanDariWeb, stokVarian,
} from '../data/toko-hardware';
import { ambilPetaStokHardware } from './stok-hardware';

interface MesinDb {
  id: number;
  name: string;
  price: number;
  image: string;
  gallery: string[];
  desc: string;
  review: string;
  specs: string[];
  inBox: string[];
  weight: string;
  dimensions: string;
  tag?: string;
  category: string;
  en?: {
    name?: string; desc?: string; review?: string;
    specs?: string[]; inBox?: string[]; tag?: string;
  };
}

const LABEL_KATEGORI: Record<string, string> = {
  ANDROID: 'POS Android',
  PC: 'Desktop PC',
  PERIPHERALS: 'Aksesoris',
};

const formatRupiah = (n: number) =>
  'Rp ' + new Intl.NumberFormat('id-ID').format(n);

/** Varian lebar foto yang sama dengan data layer (portfolio.ts). */
const varianFoto = (url: string, lebar: number): string => {
  if (/^https:\/\/res\.cloudinary\.com\/khljyz4o\/image\/upload\//.test(url)) {
    return url.replace(
      /\/image\/upload\/(f_auto,q_auto,w_\d+\/)?/,
      `/image/upload/f_auto,q_auto,w_${lebar}/`,
    );
  }
  if (/^https:\/\/images\.unsplash\.com\//.test(url)) {
    return /[?&]w=\d+/.test(url)
      ? url.replace(/([?&]w=)\d+/, `$1${lebar}`)
      : `${url}${url.includes('?') ? '&' : '?'}w=${lebar}`;
  }
  return url;
};

/** Atribut scoped-style Astro (data-astro-cid-*) dari elemen acuan,
 *  supaya elemen hasil refresh tetap kena gaya halaman. */
function cidDari(acuan: HTMLElement | null): string | null {
  if (!acuan) return null;
  for (const attr of Array.from(acuan.attributes)) {
    if (attr.name.startsWith('data-astro-cid')) return attr.name;
  }
  return null;
}

function isiDaftar(
  ul: HTMLElement | null,
  items: string[],
  chip = false,
  itemsEn?: string[],
) {
  if (!ul) return;
  const cid = cidDari(ul);
  ul.replaceChildren(
    ...items.map((item, i) => {
      const li = document.createElement('li');
      if (chip) li.className = 'hw-spec-chip';
      if (cid) li.setAttribute(cid, '');
      pasangTeksEn(li, item, itemsEn?.[i]);
      return li;
    }),
  );
}

function segarkanKartu(mesin: MesinDb, petaStok: Map<string, number> | null) {
  const card = document.getElementById(`p${mesin.id}`);
  if (!card) return;
  card.dataset.removed = '';
  card.dataset.cat = mesin.category;
  card.dataset.price = String(hargaKatalog(mesin as any) ?? 0);
  card.dataset.search =
    `${mesin.name} ${mesin.desc} ${mesin.specs.join(' ')}`.toLowerCase();

  const en = document.documentElement.lang === 'en';
  const labelKategori = en
    ? EN[`hw.filter.${mesin.category}`] || LABEL_KATEGORI[mesin.category] || mesin.category
    : LABEL_KATEGORI[mesin.category] || mesin.category;

  card.querySelectorAll<HTMLElement>('[data-hw-name]').forEach((el) => {
    pasangTeksEn(el, mesin.name, mesin.en?.name);
  });
  card.querySelectorAll<HTMLElement>('[data-hw-cat]').forEach((el) => {
    el.textContent = labelKategori;
    el.setAttribute('data-i18n', `hw.filter.${mesin.category}`);
  });
  // petaStok null = stok tidak terbaca: label stok + tombol
  // dari render server dipertahankan, tidak ditimpa 'konfirmasi'
  // basi. Peta terbaca (termasuk kosong) = keadaan segar jujur.
  const produk = normalisasiProdukToko(mesin as any, petaStok ?? undefined);
  const harga = card.querySelector<HTMLElement>('[data-hw-price]');
  if (harga) { const ht = hargaTampil(produk).harga; harga.textContent = ht == null ? (en ? LABEL_HARGA_KOSONG.en : LABEL_HARGA_KOSONG.id) : formatRupiah(ht); }
  const stokEl = card.querySelector<HTMLElement>('[data-toko-stok]');
  if (stokEl && petaStok) {
    stokEl.className = `hw-stok hw-stok-${produk.statusStok}`;
    stokEl.setAttribute('data-i18n', `toko.status.${produk.statusStok}`);
    stokEl.textContent = en ? LABEL_STOK[produk.statusStok].en : LABEL_STOK[produk.statusStok].id;
  }
  pasangTeksEn(card.querySelector<HTMLElement>('[data-toko-garansi]'),
    labelGaransi(produk).id, labelGaransi(produk).en);
  card.querySelectorAll<HTMLAnchorElement>('[data-toko-detail]').forEach((a) => {
    a.href = pathHardware(produk);
    pasangAriaEn(a, `Detail ${mesin.name}`, `Details for ${mesin.en?.name || mesin.name}`);
  });
  const tombolKeranjang = card.querySelector<HTMLButtonElement>('[data-keranjang-tambah]');
  if (tombolKeranjang) {
    tombolKeranjang.dataset.slug = produk.slug;
    tombolKeranjang.dataset.nama = mesin.name;
    tombolKeranjang.dataset.harga = hargaTampil(produk).harga != null ? String(hargaTampil(produk).harga) : '';
    tombolKeranjang.dataset.gambar = mesin.image || '';
    if (petaStok) {
      const maks = stokVarian(produk, null);
      tombolKeranjang.dataset.stokMaks = maks != null ? String(maks) : '';
      tombolKeranjang.disabled = !bisaMasukKeranjang(produk);
    }
  }
  pasangTeksEn(
    card.querySelector<HTMLElement>('[data-hw-desc]'),
    mesin.desc,
    mesin.en?.desc,
  );
  const tag = card.querySelector<HTMLElement>('[data-hw-tag]');
  if (tag) {
    pasangTeksEn(tag, mesin.tag || '', mesin.en?.tag);
    tag.hidden = !mesin.tag;
  }
  const img = card.querySelector<HTMLImageElement>('[data-hw-img]');
  if (img && mesin.image) {
    img.src = varianFoto(mesin.image, 800);
    img.alt = mesin.name;
  }
  isiDaftar(
    card.querySelector<HTMLElement>('[data-hw-specs]'),
    mesin.specs.slice(0, 3),
    true,
    mesin.en?.specs?.slice(0, 3),
  );

}

export function segarkanHardware() {
  if (!accountUrl || !accountAnonKey) return;
  const ambilAnon = async (path: string, init?: { method?: string; body?: string }) => {
    try {
      const res = await fetch(`${accountUrl}${path}`, {
        method: init?.method || 'GET',
        headers: {
          apikey: accountAnonKey,
          Authorization: `Bearer ${accountAnonKey}`,
          ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: init?.body,
      });
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  };
  // Katalog + stok satu sumber (RPC publik -> fallback tabel)
  // dibaca sejajar; stok gagal = null, tampilan server dipertahankan.
  Promise.all([
    ambilAnon('/rest/v1/site_content?select=value&key=eq.hardware'),
    ambilPetaStokHardware(ambilAnon),
  ])
    .then(([rows, petaStok]: [unknown, Map<string, number> | null]) => {
      const value = Array.isArray(rows)
        ? (rows[0] as { value?: unknown } | undefined)?.value
        : undefined;
      if (!Array.isArray(value)) return;
      const mesin = value.filter(
        (m): m is MesinDb =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as MesinDb).id === 'number' &&
          typeof (m as MesinDb).name === 'string',
      );
      const tampil = mesin.filter((m) => !disembunyikanDariWeb(m as any));
      const idHidup = new Set(tampil.map((m) => m.id));
      document
        .querySelectorAll<HTMLElement>('.hw-card')
        .forEach((card) => {
          const id = Number(card.id.replace(/^p/, ''));
          if (!idHidup.has(id)) card.dataset.removed = '1';
        });
      tampil.forEach((m) => segarkanKartu(m, petaStok));

      // Hitungan chip + ringkasan hero mengikuti database.
      const hidup = tampil.filter((m) =>
        document.getElementById(`p${m.id}`),
      );
      document
        .querySelectorAll<HTMLElement>('[data-hw-count]')
        .forEach((el) => {
          const key = el.dataset.hwCount || 'ALL';
          el.textContent = String(
            key === 'ALL'
              ? hidup.length
              : hidup.filter((m) => m.category === key).length,
          );
        });
      const total = document.querySelector<HTMLElement>('[data-hw-total]');
      if (total) total.textContent = String(hidup.length);
      const mulai = document.querySelector<HTMLElement>('[data-hw-min]');
      if (mulai && hidup.length) {
        const valid = hidup.map((m) => hargaKatalog(m as any)).filter((n): n is number => n != null);
        mulai.textContent = valid.length
          ? formatRupiah(Math.min(...valid))
          : (document.documentElement.lang === 'en' ? LABEL_HARGA_KOSONG.en : LABEL_HARGA_KOSONG.id);
      }
      window.dispatchEvent(new CustomEvent('mks:hardware-segar'));
    })
    .catch(() => {
      /* tampilan build tetap dipakai apa adanya */
    });
}
