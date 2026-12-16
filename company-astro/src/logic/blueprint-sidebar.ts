/**
 * blueprint-sidebar.ts — logic kartu blueprint Ide Bisnis di sidebar
 * kanan detail artikel. Katalog dibaca live dari Supabase
 * (site_content.ide_bisnis_catalog, hanya Tayang+Tampil+Aktif),
 * satu blueprint dipilih acak tiap halaman dibuka; tombol acak
 * mengganti ke blueprint lain. Gagal baca: kartu render build
 * (blueprint acak saat build) tetap tampil apa adanya.
 */
import { accountUrl, accountAnonKey } from '../lib/account';
import {
  blueprintAcak,
  daftarBlueprintTayang,
  labelHargaBlueprint,
  type BlueprintSidebar,
} from '../data/blueprint';

export function pasangBlueprintSidebar(): void {
  const wrap = document.querySelector<HTMLElement>('[data-blueprint-sidebar]');
  if (!wrap || !accountUrl || !accountAnonKey) return;

  const tampilkan = (b: BlueprintSidebar) => {
    wrap.dataset.blueprintSlug = b.slug;
    const tautan = wrap.querySelector<HTMLAnchorElement>('[data-blueprint-tautan]');
    if (tautan) tautan.href = b.url;
    const cta = wrap.querySelector<HTMLAnchorElement>('[data-blueprint-cta]');
    if (cta) cta.href = b.url;
    const foto = wrap.querySelector<HTMLImageElement>('[data-blueprint-foto]');
    if (foto && b.foto) {
      foto.src = b.foto;
      foto.alt = b.fotoAlt;
    }
    const kat = wrap.querySelector<HTMLElement>('[data-blueprint-kat]');
    if (kat) {
      kat.textContent = b.kategori;
      kat.hidden = !b.kategori;
    }
    const nama = wrap.querySelector<HTMLElement>('[data-blueprint-nama]');
    if (nama) nama.textContent = b.nama;
    const meta = wrap.querySelector<HTMLElement>('[data-blueprint-meta]');
    if (meta) {
      const en = document.documentElement.getAttribute('data-lang') === 'en';
      const bagian: string[] = [];
      if (b.modalLabel) {
        bagian.push(`${en ? 'Estimated capital' : 'Estimasi modal'} ${b.modalLabel}`);
      }
      if (b.bab) bagian.push(`${b.bab} ${en ? 'chapters' : 'bab materi'}`);
      meta.textContent = bagian.join(' · ');
    }
    const harga = wrap.querySelector<HTMLElement>('[data-blueprint-harga]');
    if (harga) {
      const en = document.documentElement.getAttribute('data-lang') === 'en';
      harga.textContent = b.gratis && en ? 'Free' : labelHargaBlueprint(b);
    }
  };

  let daftar: BlueprintSidebar[] = [];
  const acak = () => {
    const berikut = blueprintAcak(daftar, wrap.dataset.blueprintSlug);
    if (berikut) tampilkan(berikut);
  };
  wrap
    .querySelector<HTMLButtonElement>('[data-blueprint-acak]')
    ?.addEventListener('click', acak);

  fetch(
    `${accountUrl}/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog`,
    {
      headers: {
        apikey: accountAnonKey,
        Authorization: `Bearer ${accountAnonKey}`,
      },
    },
  )
    .then((res) => (res.ok ? res.json() : null))
    .then((rows: unknown) => {
      const value = Array.isArray(rows)
        ? (rows[0] as { value?: unknown } | undefined)?.value
        : null;
      daftar = daftarBlueprintTayang(value);
      acak();
    })
    .catch(() => {
      /* Kartu render build tetap tampil. */
    });
}
