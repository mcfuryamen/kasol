// ==================== KATALOG KASIRSOLO DI PENGATURAN ====================
// Daftar aplikasi & layanan di paling bawah Pengaturan, diambil dari
// katalog existing: tabel `products` Supabase (visible + active +
// status live/tayang saja, urut order_index) + fallback link
// `settings.app_links` — pola yang sama dengan katalog Mitra
// (kasol/mitra/src/lib/katalog.ts). Kartu disederhanakan (perintah
// pemilik 19 Des 2026): HANYA foto + nama (tidak bold), tanpa
// tagline/harga/kuota/status; yang belum tayang tidak ditampilkan.
// Foto, nama, dan link SEMUA dari data; tidak ada yang ditulis tangan
// di sini. Dibaca dengan sesi Akun Kasol (anon key + JWT);
// gagal/kosong tampil jujur, tidak jatuh ke daftar karangan.
import { akunKlien } from './account.js';
import { escapeHtml } from './helpers.js';

const APP_TYPE = 'laundry';
const KOLOM =
  'id,app_type,name,icon,color,order_index,visible,store_url,vercel_url,status,active,image_url';
// Logo aplikasi masing-masing didahulukan (perintah pemilik 19 Des 2026);
// kolom logo_url dicoba dulu, katalog tetap jalan bila kolomnya belum ada.
const KOLOM_LOGO = KOLOM + ',logo_url';

let _muatPromise = null;

function urlAman(v) {
  return typeof v === 'string' && /^https:\/\//.test(v.trim()) ? v.trim() : null;
}
function warnaAman(v) {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : null;
}

function kartuHtml(p, appLinks) {
  const nama = String(p.name || '').trim();
  if (!nama) return '';
  const url = urlAman(p.store_url) || appLinks[p.app_type] || urlAman(p.vercel_url);
  // Urutan gambar kartu: logo aplikasi → foto produk → ikon emoji.
  const logo = urlAman(p.logo_url);
  const foto = urlAman(p.image_url);
  const gambar = logo || foto;
  const dipakai = p.app_type === APP_TYPE;
  const ikon = `<span class="katalog-ic-emoji" aria-hidden="true">${escapeHtml(String(p.icon || '📦').slice(0, 4))}</span>` +
    (gambar
      ? `<img class="katalog-ic-img${logo ? ' katalog-ic-logo' : ''}" src="${escapeHtml(gambar)}" alt="" loading="eager" decoding="async" referrerpolicy="no-referrer"${logo && foto ? ` data-foto-cadangan="${escapeHtml(foto)}"` : ''} onerror="if(this.dataset.fotoCadangan){this.src=this.dataset.fotoCadangan;this.classList.remove('katalog-ic-logo');delete this.dataset.fotoCadangan}else{this.remove()}">`
      : '') +
    // Tanda sedang dipakai: titik ✓ di sudut foto, tidak menambah tinggi kartu.
    (dipakai ? '<span class="katalog-dipakai-dot" aria-hidden="true">✓</span>' : '');
  const warna = warnaAman(p.color);
  const isi = `
    <span class="katalog-ic"${warna ? ` style="background:${warna}22;border-color:${warna}66"` : ''}>${ikon}</span>
    <span class="katalog-nama">${escapeHtml(nama)}</span>`;
  const label = dipakai ? `${nama} (sedang dipakai)` : nama;
  return url
    ? `<a class="katalog-kartu" href="${escapeHtml(url)}" target="_blank" rel="noopener" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${isi}</a>`
    : `<div class="katalog-kartu katalog-kartu-mati" title="${escapeHtml(label)}">${isi}</div>`;
}

/** Muat + render daftar katalog. Dimuat ulang tiap Pengaturan dibuka
 *  (tanpa cache sekali-muat) supaya perubahan katalog — mis. logo yang
 *  baru didaftarkan Control — langsung tampil tanpa muat ulang halaman. */
export async function renderKatalogPengaturan() {
  const grid = document.getElementById('katalogGrid');
  const status = document.getElementById('katalogStatus');
  if (!grid) return;
  if (_muatPromise) return _muatPromise;
  _muatPromise = (async () => {
    try {
      const sb = akunKlien();
      if (!sb) throw new Error('klien belum siap');
      // Hanya yang tayang: visible + active + status live.
      const ambil = (kolom) => sb.from('products').select(kolom)
        .eq('visible', true).eq('active', true).eq('status', 'live')
        .order('order_index', { ascending: true });
      let res = await ambil(KOLOM_LOGO);
      if (res.error) {
        // Jangan diam-diam jatuh ke foto: catat tahap + penyebabnya.
        // (19 Des 2026: logo_url terisi tapi izin baca kolomnya belum ada
        // untuk anon/authenticated → query ini ditolak, kartu jadi foto.)
        console.warn('[KATALOG] baca logo_url gagal, jatuh ke foto katalog:', res.error.code || '', res.error.message || res.error);
        res = await ambil(KOLOM);
      }
      if (res.error) throw res.error;
      const rows = (Array.isArray(res.data) ? res.data : [])
        .filter((p) => String(p.status || '') === 'live');

      const appLinks = {};
      try {
        const s = await sb.from('settings').select('key,value').eq('key', 'app_links').maybeSingle();
        const value = s.data?.value;
        if (value && typeof value === 'object') {
          for (const [k, v] of Object.entries(value)) {
            const u = urlAman(v);
            if (u) appLinks[k] = u;
          }
        }
      } catch { /* fallback link saja, katalog tetap tampil */ }

      const kartu = rows.map((p) => kartuHtml(p, appLinks)).filter(Boolean);
      if (!kartu.length) {
        if (status) status.textContent = 'Katalog aplikasi & layanan belum tersedia.';
        return;
      }
      grid.innerHTML = kartu.join('');
      if (status) status.textContent = '';
    } catch (e) {
      console.warn('[KATALOG] daftar aplikasi gagal dimuat di tahap baca katalog:', e?.code || '', e?.message || e);
      if (status) status.textContent = 'Daftar aplikasi & layanan belum bisa dimuat — periksa koneksi, lalu buka Pengaturan lagi.';
    } finally {
      _muatPromise = null;
    }
  })();
  return _muatPromise;
}
