/**
 * blueprint-sidebar.ts — logic kartu blueprint Ide Bisnis di sidebar
 * kanan detail artikel. Katalog dibaca live dari Supabase
 * (site_content.ide_bisnis_catalog, hanya Tayang+Tampil+Aktif),
 * satu blueprint dipilih acak tiap halaman dibuka; tombol acak
 * mengganti ke blueprint lain. Gagal baca: kartu render build
 * (blueprint acak saat build) tetap tampil apa adanya.
 */
import { accountUrl, accountAnonKey } from '../lib/supabase-config';
import {
  blueprintAcakBanyak,
  daftarBlueprintTayang,
  type BlueprintSidebar,
} from '../data/blueprint';
import { pasangTeksEn } from './teks-en';
import { varianLebar, srcsetGambar } from './gambar';

export function pasangBlueprintSidebar(): void {
  const wrap = document.querySelector<HTMLElement>('[data-blueprint-sidebar]');
  if (!wrap) return;

  const tampilkan = (item: HTMLElement, b: BlueprintSidebar) => {
    item.dataset.blueprintSlug = b.slug;
    if (item instanceof HTMLAnchorElement) { item.href = b.url; item.setAttribute('aria-label', b.nama); }
    const foto = item.querySelector<HTMLImageElement>('[data-blueprint-foto]');
    if (foto && b.foto) {
      // src+srcset sama-sama diganti: srcset lama akan menimpa
      // src baru di browser (thumbnail 96px, bukan w_640).
      foto.src = varianLebar(b.foto, 192) ?? b.foto;
      const srcset = srcsetGambar(b.foto, [96, 192, 288]);
      if (srcset) foto.srcset = srcset;
      else foto.removeAttribute('srcset');
      const enAlt = b.en?.imageAlt;
      foto.dataset.artIdAlt = b.fotoAlt;
      if (enAlt) foto.dataset.artEnAlt = enAlt;
      else delete foto.dataset.artEnAlt;
      foto.alt =
        document.documentElement.getAttribute('data-lang') === 'en' && enAlt
          ? enAlt
          : b.fotoAlt;
    }
    const kat = item.querySelector<HTMLElement>('[data-blueprint-kat]');
    if (kat) {
      pasangTeksEn(kat, b.kategori, b.en?.category);
      kat.hidden = !b.kategori;
    }
    const nama = item.querySelector<HTMLElement>('[data-blueprint-nama]');
    if (nama) pasangTeksEn(nama, b.nama, b.en?.name);
    const deskripsi = item.querySelector<HTMLElement>('[data-blueprint-deskripsi]');
    if (deskripsi) { pasangTeksEn(deskripsi, b.deskripsi, b.en?.description); deskripsi.hidden = !b.deskripsi; }
  };


  // Jumlah kartu adaptif: ukur tinggi area kosong panel sticky,
  // tampilkan kartu pendek sebanyak yang muat tanpa overflow.
  const sesuaikanJumlah = () => {
    const items = [...wrap.querySelectorAll<HTMLElement>('[data-blueprint-item]')];
    if (!items.length) return;
    if (window.innerWidth <= 860) {
      items.forEach((it, i) => { it.hidden = i >= 2; });
      return;
    }
    const panel = wrap.closest<HTMLElement>('.dtl-panel');
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;
    const tinggiPanel = panel ? parseFloat(getComputedStyle(panel).maxHeight) : NaN;
    const batas = Number.isFinite(tinggiPanel) ? tinggiPanel : window.innerHeight - headerH - 32;
    let terpakai = 0;
    if (panel) {
      const gap = parseFloat(getComputedStyle(panel).rowGap) || 14;
      [...panel.children].forEach((anak) => {
        if (anak !== wrap) terpakai += (anak as HTMLElement).offsetHeight + gap;
      });
      const ps = getComputedStyle(panel);
      terpakai += parseFloat(ps.paddingTop) + parseFloat(ps.paddingBottom);
    }
    const head = wrap.querySelector<HTMLElement>('.dtl-blueprint-head');
    const ws = getComputedStyle(wrap);
    terpakai += (head?.offsetHeight || 34) + 8
      + parseFloat(ws.paddingTop) + parseFloat(ws.paddingBottom)
      + parseFloat(ws.borderTopWidth) + parseFloat(ws.borderBottomWidth);
    const tinggiItem = 92, gapItem = 8;
    const muat = Math.floor((batas - terpakai + gapItem) / (tinggiItem + gapItem));
    const jumlah = Math.max(1, Math.min(items.length, muat));
    items.forEach((it, i) => { it.hidden = i >= jumlah; });
    wrap.dataset.blueprintJumlah = String(jumlah);
  };
  sesuaikanJumlah();
  let timerResize: ReturnType<typeof setTimeout> | undefined;
  window.addEventListener('resize', () => {
    clearTimeout(timerResize);
    timerResize = setTimeout(sesuaikanJumlah, 120);
  });

  let daftar: BlueprintSidebar[] = [];
  const acak = () => {
    const items = [...wrap.querySelectorAll<HTMLElement>('[data-blueprint-item]')];
    const berikut = blueprintAcakBanyak(daftar, items.length);
    items.forEach((item, i) => { if (berikut[i]) tampilkan(item, berikut[i]); });
  };
  wrap
    .querySelector<HTMLButtonElement>('[data-blueprint-acak]')
    ?.addEventListener('click', acak);

  if (!accountUrl || !accountAnonKey) return;
  fetch(
    `${accountUrl}/rest/v1/site_content?select=key,value&key=in.(ide_bisnis_catalog,blueprintEn)`,
    {
      headers: {
        apikey: accountAnonKey,
        Authorization: `Bearer ${accountAnonKey}`,
      },
    },
  )
    .then((res) => (res.ok ? res.json() : null))
    .then((rows: unknown) => {
      const list = Array.isArray(rows)
        ? (rows as { key?: string; value?: unknown }[])
        : [];
      const value = list.find((r) => r.key === 'ide_bisnis_catalog')?.value;
      const enValue = list.find((r) => r.key === 'blueprintEn')?.value;
      daftar = daftarBlueprintTayang(value, enValue);
      acak();
    })
    .catch(() => {
      /* Kartu render build tetap tampil. */
    });
}
