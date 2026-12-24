/**
 * validasi-katalog.ts — gerbang struktural data katalog/konten Company.
 *
 * Data yang BERHASIL dibaca dari Supabase tapi bentuknya rusak
 * (field wajib hilang / salah tipe) harus menggagalkan build dengan
 * pesan spesifik koleksi+field+penyebab, bukan diam-diam jatuh ke
 * fallback karangan atau tampil setengah rusak. Fetch gagal/kosong
 * (null) BUKAN kerusakan struktural: jalur kosong jujur/cadangan
 * editorial yang sudah ada tetap berlaku, gerbang tidak ikut campur.
 * Field opsional yang memang boleh kosong di produksi (harga null,
 * tag, tayangToko belum diisi, EN belum diisi) tidak ditolak.
 */

export class GalatValidasiKatalog extends Error {
  constructor(pesan: string) {
    super(`[validasi-katalog] ${pesan}`);
    this.name = 'GalatValidasiKatalog';
  }
}

const gagal = (koleksi: string, field: string, penyebab: string): never => {
  throw new GalatValidasiKatalog(
    `koleksi "${koleksi}" field "${field}": ${penyebab}. ` +
      'Perbaiki datanya di Control/Supabase, lalu build ulang.',
  );
};

const rekaman = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const teksIsi = (v: unknown): boolean =>
  typeof v === 'string' && v.trim().length > 0;
const tipe = (v: unknown): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;

function wajibTeks(
  koleksi: string,
  item: Record<string, unknown>,
  field: string,
  indeks: number,
): void {
  if (!teksIsi(item[field])) {
    gagal(
      koleksi,
      `${field}[${indeks}]`,
      `wajib teks terisi, diterima ${tipe(item[field])}` +
        (typeof item[field] === 'string' ? ' kosong' : ''),
    );
  }
}

function opsionalTeks(
  koleksi: string,
  item: Record<string, unknown>,
  field: string,
  indeks: number,
): void {
  const v = item[field];
  if (v !== undefined && v !== null && typeof v !== 'string') {
    gagal(koleksi, `${field}[${indeks}]`, `harus teks/belum diisi, diterima ${tipe(v)}`);
  }
}

function opsionalDaftarTeks(
  koleksi: string,
  item: Record<string, unknown>,
  field: string,
  indeks: number,
): void {
  const v = item[field];
  if (v === undefined || v === null) return;
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) {
    gagal(koleksi, `${field}[${indeks}]`, `harus daftar teks, diterima ${tipe(v)}`);
  }
}

function opsionalAngka(
  koleksi: string,
  item: Record<string, unknown>,
  field: string,
  indeks: number,
): void {
  const v = item[field];
  if (v === undefined || v === null) return;
  const n = typeof v === 'string' && v.trim() ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) {
    gagal(koleksi, `${field}[${indeks}]`, `harus angka >= 0/belum diisi, diterima ${tipe(v)} ${JSON.stringify(v)}`);
  }
}

function daftarItem(
  koleksi: string,
  nilai: unknown,
): Record<string, unknown>[] | null {
  if (nilai === undefined) return null; // key belum ada: cadangan berlaku
  if (!Array.isArray(nilai)) {
    gagal(koleksi, '(nilai)', `harus daftar, diterima ${tipe(nilai)}`);
  }
  return (nilai as unknown[]).map((item, i) => {
    if (!rekaman(item)) {
      gagal(koleksi, `[${i}]`, `item harus objek, diterima ${tipe(item)}`);
    }
    return item as Record<string, unknown>;
  });
}

function objekKoleksi(
  koleksi: string,
  nilai: unknown,
): Record<string, unknown> | null {
  if (nilai === undefined) return null;
  if (!rekaman(nilai)) {
    gagal(koleksi, '(nilai)', `harus objek, diterima ${tipe(nilai)}`);
  }
  return nilai as Record<string, unknown>;
}

/** Baris tabel products yang tayang (sudah tersaring live+tampil+aktif). */
export function validasiProduk(rows: unknown): void {
  if (rows === null || rows === undefined) return; // fetch gagal: kosong jujur
  const daftar = daftarItem('products', rows) ?? [];
  daftar.forEach((r, i) => {
    for (const f of ['id', 'app_type', 'name']) wajibTeks('products', r, f, i);
    for (const f of ['tagline', 'description', 'price_status_label', 'icon', 'color', 'store_url', 'vercel_url', 'kode_produk', 'image_url', 'card_template']) {
      opsionalTeks('products', r, f, i);
    }
    for (const f of ['license_price_annual', 'license_price_lifetime', 'price_amount', 'price_before_amount', 'order_index']) {
      opsionalAngka('products', r, f, i);
    }
    opsionalDaftarTeks('products', r, 'features', i);
  });
}

/** Koleksi site_content yang dibaca loader Company (pick()/hanyaRemote). */
export function validasiSiteContent(remote: Record<string, unknown>): void {
  const proyek = daftarItem('projects', remote.projects);
  proyek?.forEach((p, i) => {
    for (const f of ['title', 'client', 'city']) wajibTeks('projects', p, f, i);
    for (const f of ['desc', 'tag', 'category', 'image', 'slug', 'value', 'duration']) opsionalTeks('projects', p, f, i);
    if (p.en !== undefined && p.en !== null && !rekaman(p.en)) {
      gagal('projects', `en[${i}]`, `harus objek/belum diisi, diterima ${tipe(p.en)}`);
    }
  });

  const layanan = daftarItem('services', remote.services);
  layanan?.forEach((s, i) => {
    for (const f of ['title', 'desc']) wajibTeks('services', s, f, i);
    opsionalTeks('services', s, 'subtitle', i);
  });

  const hardware = daftarItem('hardware', remote.hardware);
  hardware?.forEach((h, i) => {
    wajibTeks('hardware', h, 'name', i);
    if (h.id === undefined || h.id === null || h.id === '') {
      gagal('hardware', `id[${i}]`, 'wajib terisi (kunci detail/keranjang)');
    }
    // Harga wajib angka: kartu/checkout tidak boleh menebak harga.
    if (typeof h.price !== 'number' || !Number.isFinite(h.price) || h.price < 0) {
      gagal('hardware', `price[${i}]`, `wajib angka >= 0, diterima ${tipe(h.price)} ${JSON.stringify(h.price)}`);
    }
    for (const f of ['desc', 'review', 'image', 'weight', 'dimensions', 'tag']) opsionalTeks('hardware', h, f, i);
    for (const f of ['specs', 'inBox', 'gallery']) opsionalDaftarTeks('hardware', h, f, i);
    if (h.category !== undefined && h.category !== null &&
        !['ANDROID', 'PC', 'PERIPHERALS'].includes(String(h.category))) {
      gagal('hardware', `category[${i}]`, `harus ANDROID/PC/PERIPHERALS, diterima ${JSON.stringify(h.category)}`);
    }
    // tayangToko belum diisi = sembunyi (aturan tayang persis true);
    // terisi tapi bukan boolean = kerusakan, bukan tebakan tampil/sembunyi.
    if (h.tayangToko !== undefined && typeof h.tayangToko !== 'boolean') {
      gagal('hardware', `tayangToko[${i}]`, `harus boolean/belum diisi, diterima ${tipe(h.tayangToko)}`);
    }
  });

  const kota = daftarItem('cities', remote.cities);
  kota?.forEach((c, i) => {
    for (const f of ['slug', 'name', 'type']) wajibTeks('cities', c, f, i);
  });

  const infoKota = objekKoleksi('cityInfo', remote.cityInfo);
  if (infoKota) {
    for (const [slug, nilai] of Object.entries(infoKota)) {
      if (!rekaman(nilai)) gagal('cityInfo', slug, `harus objek, diterima ${tipe(nilai)}`);
      for (const f of ['intro', 'landmark']) {
        const v = (nilai as Record<string, unknown>)[f];
        if (v !== undefined && v !== null && typeof v !== 'string') {
          gagal('cityInfo', `${slug}.${f}`, `harus teks/belum diisi, diterima ${tipe(v)}`);
        }
      }
    }
  }

  const testimoni = daftarItem('testimonials', remote.testimonials);
  testimoni?.forEach((t, i) => {
    for (const f of ['quote', 'name', 'business']) wajibTeks('testimonials', t, f, i);
    opsionalTeks('testimonials', t, 'since', i);
  });

  for (const kunci of ['site', 'about', 'visiMisi', 'rekrutmen', 'productsEn', 'blueprintEn', 'layananWebapp', 'layananJasaDigital']) {
    objekKoleksi(kunci, remote[kunci]);
  }
  daftarItem('portal', remote.portal);
  if (remote.artikel !== undefined && !Array.isArray(remote.artikel) && !rekaman(remote.artikel)) {
    gagal('artikel', '(nilai)', `harus daftar/objek editorial, diterima ${tipe(remote.artikel)}`);
  }
}

/** Katalog blueprint Ide Bisnis (site_content.ide_bisnis_catalog). */
export function validasiBlueprint(nilai: unknown): void {
  if (nilai === null || nilai === undefined) return;
  let isi: unknown = nilai;
  if (typeof isi === 'string') {
    try { isi = JSON.parse(isi); } catch {
      gagal('ide_bisnis_catalog', '(nilai)', 'string bukan JSON valid');
    }
  }
  const daftar = daftarItem('ide_bisnis_catalog', isi) ?? [];
  daftar.forEach((b, i) => {
    // Hanya entri tayang yang wajib utuh; draft boleh belum lengkap.
    if (b.status !== 'tampil' || b.visible === false || b.active === false) return;
    for (const f of ['slug', 'name']) wajibTeks('ide_bisnis_catalog', b, f, i);
    const paket = rekaman(b.packages) ? (b.packages as Record<string, unknown>).blueprint : undefined;
    if (rekaman(paket)) {
      opsionalAngka('ide_bisnis_catalog', paket as Record<string, unknown>, 'price', i);
    }
  });
}

/** Koleksi paketan jasa (site_content.paketanJasa). */
export function validasiPaketan(nilai: unknown): void {
  if (nilai === null || nilai === undefined) return;
  const daftarMentah = Array.isArray(nilai)
    ? nilai
    : rekaman(nilai) ? (nilai as Record<string, unknown>).paket : undefined;
  if (!Array.isArray(daftarMentah)) {
    gagal('paketanJasa', 'paket', `harus daftar paket, diterima ${tipe(daftarMentah)}`);
  }
  const daftar = daftarItem('paketanJasa.paket', daftarMentah) ?? [];
  daftar.forEach((p, i) => {
    if (p.tayang === false) return; // paket dimatikan boleh belum lengkap
    wajibTeks('paketanJasa', p, 'judul', i);
    if (!Array.isArray(p.tiers) || !p.tiers.length) {
      gagal('paketanJasa', `tiers[${i}]`, `paket tayang wajib punya daftar tier terisi, diterima ${tipe(p.tiers)}`);
    }
    (p.tiers as unknown[]).forEach((tm, j) => {
      if (!rekaman(tm)) gagal('paketanJasa', `tiers[${i}][${j}]`, `tier harus objek, diterima ${tipe(tm)}`);
      const t = tm as Record<string, unknown>;
      if (!teksIsi(t.nama)) gagal('paketanJasa', `tiers[${i}][${j}].nama`, 'wajib teks terisi');
      // Tier Custom: harga null (dengan/tanpa hargaKesepakatan)
      // = harga menyesuaikan kesepakatan, tier tetap tayang.
      // Nilai periode/platform/hargaKesepakatan tak dikenal
      // ditoleransi loader (diabaikan), bukan menggagalkan build.
      // Harga non-null wajib angka/string numerik > 0.
      const kesepakatan = t.hargaKesepakatan === true || t.hargaKesepakatan === 1 ||
        (typeof t.hargaKesepakatan === 'string' && ['true','ya','yes','1'].includes(t.hargaKesepakatan.trim().toLowerCase())) ||
        t.harga === null || t.harga === undefined;
      if (!kesepakatan) {
        const n = Number(t.harga);
        if (!Number.isFinite(n) || n <= 0) {
          gagal('paketanJasa', `tiers[${i}][${j}].harga`, `wajib angka > 0, null (Custom), atau hargaKesepakatan true, diterima ${tipe(t.harga)} ${JSON.stringify(t.harga)}`);
        }
      }
      for (const f of ['isi', 'isiEn', 'cocok', 'cocokEn']) {
        if (t[f] !== undefined && t[f] !== null && typeof t[f] !== 'string') {
          gagal('paketanJasa', `tiers[${i}][${j}].${f}`, `harus teks/belum diisi, diterima ${tipe(t[f])}`);
        }
      }
    });
  });
}
