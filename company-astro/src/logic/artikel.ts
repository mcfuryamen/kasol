/**
 * artikel.ts — lapisan LOGIC halaman Artikel/Wawasan (murni, tanpa DOM
 * kecuali pasangFilterArtikel, sesuaikanTanggalArtikel, dan
 * pasangNavigasiBacaArtikel).
 * Data artikel dari Supabase site_content.artikel lewat data/portfolio.ts.
 */
import type { Artikel, BlokArtikel } from '../data/artikel';
import { ambilKomentarArtikel, kirimKomentarArtikel, komentarTerlihatSpam } from '../lib/komentar';
import { alamatApi } from './alamat-api';

export const PATH_ARTIKEL = '/artikel';

/**
 * Kartu tampil awal: maks 11 — unggulan melebar 2 kolom + 1 kartu
 * mengisi baris pertama, lalu 3 baris penuh 3 kolom, tidak ada
 * baris bolong. Saat filter/pencarian (unggulan tidak melebar)
 * awal 9 = 3 baris penuh. Tiap klik Muat lainnya +9 (3 baris
 * penuh); baris terakhir boleh tidak penuh hanya bila habis.
 */
export const MAKS_ARTIKEL_AWAL = 11;
export const MAKS_ARTIKEL_PER_HALAMAN = 9;
export const pathArtikel = (a: Pick<Artikel, 'slug'>) => `${PATH_ARTIKEL}/${a.slug}`;

/** Kategori unik + jumlahnya, urut kemunculan pertama. */
export const kategoriArtikel = (list: Artikel[]) => {
  const peta = new Map<string, number>();
  for (const a of list) {
    if (a.category) peta.set(a.category, (peta.get(a.category) ?? 0) + 1);
  }
  return [...peta.entries()].map(([label, jumlah]) => ({ label, jumlah }));
};

/**
 * Artikel pilar buat hero daftar: yang isinya paling panjang
 * (jumlah kata terbesar); seri dimenangkan yang lebih baru
 * (urutan daftar terbaru dulu). Kosong bila belum ada artikel.
 */
export const artikelPilar = (list: Artikel[]) =>
  list.reduce<Artikel | undefined>(
    (pilar, a) => (!pilar || a.kata > pilar.kata ? a : pilar),
    undefined,
  );

/** Total menit baca semua artikel tayang (statistik hero). */
export const totalMenitBaca = (list: Artikel[]) =>
  list.reduce((n, a) => n + a.menitBaca, 0);

/**
 * Badge hero: label editorial database "Wawasan"/"Artikel" ditampilkan
 * utuh sebagai "Artikel & Wawasan" (komposisi hero); label custom lain
 * dari Control dipakai apa adanya.
 */
export const badgeHeroArtikel = (label: string) =>
  /^(wawasan|artikel|artikel\s*&\s*wawasan)$/i.test(label.trim())
    ? 'Artikel & Wawasan'
    : label.trim();

/**
 * Judul hero dipecah tiga baris komposisi Editorial Split:
 * dua baris pertama cokelat bold, dua kata terakhir aksen serif
 * oranye. "Belajar dulu, biar nggak salah pilih." ->
 * ["Belajar dulu", "biar nggak", "salah pilih."].
 */
export const pecahJudulHeroArtikel = (judul: string): [string, string, string] => {
  const kata = judul.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (kata.length < 3) return [judul.trim(), '', ''];
  const aksen = kata.slice(-2).join(' ');
  const sisa = kata.slice(0, -2);
  const tengah = Math.ceil(sisa.length / 2);
  const bersih = (s: string) => s.replace(/[,;]+$/, '');
  return [
    bersih(sisa.slice(0, tengah).join(' ')),
    bersih(sisa.slice(tengah).join(' ')),
    aksen,
  ];
};

/** Artikel lain: kategori sama dulu, lalu sisanya, maks `maks`. */
export const artikelTerkait = (list: Artikel[], kini: Artikel, maks = 3) => {
  const lain = list.filter((a) => a.slug !== kini.slug);
  return [
    ...lain.filter((a) => a.category && a.category === kini.category),
    ...lain.filter((a) => !a.category || a.category !== kini.category),
  ].slice(0, maks);
};

/**
 * Artikel sebelahnya menurut urutan daftar (terbaru dulu):
 * `lebihBaru` = satu tingkat di atasnya, `lebihLama` = di bawahnya.
 */
export const artikelSebelah = (list: Artikel[], kini: Artikel) => {
  const i = list.findIndex((a) => a.slug === kini.slug);
  return {
    lebihBaru: i > 0 ? list[i - 1] : undefined,
    lebihLama: i >= 0 && i < list.length - 1 ? list[i + 1] : undefined,
  };
};

/** Daftar isi dari blok heading (level 2+3): id jangkar unik,
 *  teks heading, dan levelnya buat indentasi. */
export const daftarIsiArtikel = (blok: BlokArtikel[]) => {
  const terpakai = new Set<string>();
  const isi: { id: string; heading: string; level: 2 | 3; indeksBlok: number }[] = [];
  blok.forEach((b, indeksBlok) => {
    if (b.type !== 'heading' || !b.text) return;
    const dasar =
      b.text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'bagian';
    let id = dasar;
    let n = 2;
    while (terpakai.has(id)) id = `${dasar}-${n++}`;
    terpakai.add(id);
    isi.push({ id, heading: b.text, level: b.level, indeksBlok });
  });
  return isi;
};

/**
 * Ambang artikel panjang: mulai jumlah kata ini isi detail dipotong
 * paginasi, dua subjudul per halaman. Artikel lebih pendek tampil
 * utuh seperti biasa.
 */
export const AMBANG_KATA_ARTIKEL_PANJANG = 700;

/** Subjudul yang tampil dalam satu halaman paginasi artikel panjang. */
export const SUBJUDUL_PER_HALAMAN_ARTIKEL = 2;

/**
 * Kelompokkan blok jadi bagian-bagian artikel: blok heading
 * level 2 membuka bagian baru, blok lain (termasuk heading
 * level 3) menempel bagian sebelumnya. Pembuka sebelum heading
 * pertama menyatu dengan bagian pertama, jadi halaman pertama
 * tidak cuma berisi pembuka.
 */
export const bagianArtikel = (
  blok: BlokArtikel[],
  daftarIsi: ReturnType<typeof daftarIsiArtikel>,
) => {
  const idDariBlok = new Map(daftarIsi.map((d) => [d.indeksBlok, d.id]));
  const bagian: { id: string | null; heading: string | null; indeksBlok: number[] }[] = [];
  blok.forEach((b, i) => {
    const kini = bagian[bagian.length - 1];
    const kepala = b.type === 'heading' && b.level === 2 && b.text ? b.text : null;
    if (kepala && kini?.heading) {
      bagian.push({ id: idDariBlok.get(i) ?? null, heading: kepala, indeksBlok: [i] });
    } else if (kepala && kini) {
      kini.id = idDariBlok.get(i) ?? null;
      kini.heading = kepala;
      kini.indeksBlok.push(i);
    } else if (kini) {
      kini.indeksBlok.push(i);
    } else {
      bagian.push({ id: null, heading: null, indeksBlok: [i] });
    }
  });
  return bagian;
};

const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const BULAN_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Inline formatting aman di teks blok (skema v1): **tebal**,
 * *miring*, dan tautan [teks](url) — url hanya jalur internal,
 * https://, mailto:, tel:. Dipecah jadi segmen buat dirender
 * sebagai <strong>/<em>/<a>; format lain dan HTML mentah
 * dibiarkan teks biasa — isi database tidak bisa menyuntikkan
 * HTML. Penanda boleh bersarang sederhana, mis.
 * **[teks](/artikel/slug)** atau [**teks**](/artikel/slug).
 */
export interface SegmenInline {
  teks: string;
  href?: string;
  tebal?: boolean;
  miring?: boolean;
}
// Dibuat per panggilan: segmenInline rekursif, regex global
// bersama akan saling menimpa lastIndex dan berputar tanpa akhir.
const polaInline = () =>
  /(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\((?:\/[a-z0-9\-\/#?=&%]+|https:\/\/[^\s)]+|mailto:[^\s)]+|tel:[^\s)]+)\))/gi;
const POLA_TAUTAN =
  /^\[([^\]]+)\]\((\/[a-z0-9\-\/#?=&%]+|https:\/\/[^\s)]+|mailto:[^\s)]+|tel:[^\s)]+)\)$/i;
export const segmenInline = (
  teks: string,
  warisan: { tebal?: boolean; miring?: boolean; href?: string } = {},
): SegmenInline[] => {
  const hasil: SegmenInline[] = [];
  let terakhir = 0;
  let cocok: RegExpExecArray | null;
  const pola = polaInline();
  while ((cocok = pola.exec(teks)) !== null) {
    if (cocok.index > terakhir) {
      hasil.push({ teks: teks.slice(terakhir, cocok.index), ...warisan });
    }
    const token = cocok[0];
    if (token.startsWith('**')) {
      hasil.push(...segmenInline(token.slice(2, -2), { ...warisan, tebal: true }));
    } else if (token.startsWith('*')) {
      hasil.push(...segmenInline(token.slice(1, -1), { ...warisan, miring: true }));
    } else {
      const tautan = POLA_TAUTAN.exec(token);
      if (tautan) {
        hasil.push(
          ...segmenInline(tautan[1] ?? '', { ...warisan, href: tautan[2] }),
        );
      } else {
        hasil.push({ teks: token, ...warisan });
      }
    }
    terakhir = cocok.index + token.length;
  }
  if (terakhir < teks.length) hasil.push({ teks: teks.slice(terakhir), ...warisan });
  return hasil.length ? hasil : [{ teks, ...warisan }];
};

/** Kompatibilitas lama: segmen tautan saja. */
export const segmenTautan = segmenInline;

/**
 * Tautan inline di narasi artikel (arahan Amin: blueprint,
 * layanan, mitra, kota, artikel terkait masuk inline sebagai
 * tautan, bukan kartu sisipan): tampil gaya tautan artikel
 * biasa (.dtl-isi a); tautan eksternal — termasuk blueprint
 * Ide Bisnis (idebisnis.kasirsolo.com) dan situs mitra —
 * dibuka di tab baru supaya pembaca tidak kehilangan artikel,
 * tautan internal Company (jalur relatif atau
 * kasirsolo.com/www) tetap di tab yang sama. Berlaku sama di
 * render ID (TeksInline) dan HTML versi Inggris
 * (htmlIsiArtikel).
 */
export const tautanEksternalArtikel = (href: string): boolean => {
  const cocok = /^https?:\/\/([^/?#]+)/i.exec(href);
  if (!cocok) return false;
  const host = cocok[1].toLowerCase();
  return host !== 'kasirsolo.com' && host !== 'www.kasirsolo.com';
};

/**
 * Isi artikel jadi HTML aman (teks di-escape, inline jadi
 * <strong>/<em>/<a>) buat atribut data-art-en: versi Inggris
 * ditukar per elemen oleh logic/artikel-bahasa.ts tanpa mengubah
 * struktur halaman.
 */
const escapeHtml = (teks: string) =>
  teks
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
export const htmlIsiArtikel = (teks: string): string =>
  segmenInline(teks)
    .map((seg) => {
      let aman = escapeHtml(seg.teks);
      if (seg.miring) aman = `<em>${aman}</em>`;
      if (seg.tebal) aman = `<strong>${aman}</strong>`;
      if (!seg.href) return aman;
      const tabBaru = tautanEksternalArtikel(seg.href)
        ? ' target="_blank" rel="noopener noreferrer"'
        : '';
      return `<a href="${escapeHtml(seg.href)}"${tabBaru}>${aman}</a>`;
    })
    .join('');

/** Meta description maks `maks` karakter, dipotong di batas kata. */
export const potongMeta = (teks: string, maks = 160): string => {
  const bersih = teks.replace(/\s+/g, ' ').trim();
  if (bersih.length <= maks) return bersih;
  const potong = bersih.slice(0, maks - 1);
  const batas = potong.lastIndexOf(' ');
  return `${(batas > maks * 0.6 ? potong.slice(0, batas) : potong).trimEnd()}…`;
};

/** "2026-12-16" -> "16 Desember 2026" / "December 16, 2026". */
export const formatTanggalArtikel = (iso: string, lang: 'id' | 'en' = 'id') => {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!cocok) return '';
  const [, tahun, bulan, tanggal] = cocok;
  const idx = Number(bulan) - 1;
  if (idx < 0 || idx > 11) return '';
  return lang === 'en'
    ? `${BULAN_EN[idx]} ${Number(tanggal)}, ${tahun}`
    : `${Number(tanggal)} ${BULAN_ID[idx]} ${tahun}`;
};

/**
 * Tanggal artikel mengikuti bahasa aktif: markup membawa teks ID +
 * atribut data-en; saklar bahasa mengubah html[data-lang], jadi
 * pantau atribut itu dan tukar teksnya.
 */
export function sesuaikanTanggalArtikel(): void {
  const elemen = document.querySelectorAll<HTMLElement>('[data-tanggal-en]');
  if (!elemen.length) return;
  const terapkan = () => {
    const en = document.documentElement.getAttribute('data-lang') === 'en';
    elemen.forEach((el) => {
      const teks = en ? el.dataset.tanggalEn : el.dataset.tanggalId;
      if (teks) el.textContent = teks;
    });
  };
  terapkan();
  new MutationObserver(terapkan).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-lang'],
  });
}


/**
 * Cadangan klik kartu artikel: tautan judul stretched (::after)
 * menutupi kartu, tapi sebagian browser/webview meng-clip pseudo
 * itu ke kotak judul (overflow hidden + line-clamp) sehingga klik
 * di foto/isi kartu mati di live padahal di Ruang jalan. Klik di
 * kartu yang tidak mengenai tautan/tombol diarahkan ke artikelnya.
 */
let klikKartuTerpasang = false;
export function pasangKlikKartuArtikel(): void {
  if (klikKartuTerpasang) return;
  klikKartuTerpasang = true;
  document.addEventListener('click', (e) => {
    const target = e.target as Element | null;
    const kartu = target?.closest?.('.ka-card');
    if (!kartu || target?.closest('a, button')) return;
    const tautan = kartu.querySelector<HTMLAnchorElement>('.ka-title-link');
    if (tautan?.href) location.href = tautan.href;
  });
}

/**
 * Daftar artikel: chip filter kategori custom (bukan select bawaan)
 * + pencarian teks + paginasi maks 12 kartu per halaman + hitungan
 * hasil + keadaan hasil kosong. Filter/pencarian selalu kembali ke
 * halaman 1; ganti halaman menggulir ke atas grid.
 * Keadaan awal boleh dari alamat: /artikel?kategori=<label>,
 * /artikel?q=<kata> (tag di detail menaut ke sini), /artikel?halaman=<n>.
 * Kartu unggulan hanya melebar di halaman 1 saat tanpa filter/pencarian.
 */
export function pasangFilterArtikel(): void {
  pasangKlikKartuArtikel();
  const chip = [...document.querySelectorAll<HTMLButtonElement>('[data-art-filter]')];
  const kartu = [...document.querySelectorAll<HTMLElement>('[data-art-category]')];
  if (!kartu.length) return;
  const cari = document.querySelector<HTMLInputElement>('[data-art-search]');
  const hitungan = document.querySelector<HTMLElement>('[data-art-count]');
  const kosong = document.querySelector<HTMLElement>('[data-art-kosong-hasil]');
  const reset = document.querySelector<HTMLButtonElement>('[data-art-reset]');
  const unggulan = kartu.filter((k) => k.classList.contains('ka-unggulan'));
  const btnMuat = document.querySelector<HTMLButtonElement>('[data-art-muat]');
  const sisaMuat = document.querySelector<HTMLElement>('[data-art-muat-sisa]');
  const btnFilter = document.querySelector<HTMLButtonElement>('[data-art-filter-btn]');
  const panelFilter = document.querySelector<HTMLElement>('#artFilterPanel');
  const labelFilter = document.querySelector<HTMLElement>('[data-art-filter-label]');
  btnFilter?.addEventListener('click', () => {
    const buka = btnFilter.getAttribute('aria-expanded') !== 'true';
    btnFilter.setAttribute('aria-expanded', String(buka));
    if (panelFilter) panelFilter.hidden = !buka;
  });

  let kategori = '';
  let kata = '';
  const jumlahAwal = () =>
    kategori === '' && kata === '' && unggulan.length
      ? MAKS_ARTIKEL_AWAL
      : MAKS_ARTIKEL_PER_HALAMAN;
  let tampil = MAKS_ARTIKEL_AWAL;

  const terapkan = () => {
    const cocok = kartu.filter((k) => {
      const cocokKategori = kategori === '' || k.dataset.artCategory === kategori;
      const cocokKata =
        kata === '' || (k.dataset.artSearch ?? '').includes(kata);
      return cocokKategori && cocokKata;
    });
    const sehalaman = new Set(cocok.slice(0, tampil));
    kartu.forEach((k) => {
      k.hidden = !sehalaman.has(k);
    });
    const polos = kategori === '' && kata === '';
    unggulan.forEach((k) =>
      k.classList.toggle('ka-unggulan', polos),
    );
    chip.forEach((b) => {
      const aktif = (b.dataset.artFilter ?? '') === kategori;
      b.classList.toggle('aktif', aktif);
      b.setAttribute('aria-pressed', String(aktif));
    });
    // Kategori terpilih tetap terlihat di tombol Filter akordeon.
    if (btnFilter) btnFilter.classList.toggle('aktif', kategori !== '');
    if (labelFilter) {
      labelFilter.hidden = kategori === '';
      labelFilter.textContent = kategori;
    }
    if (kosong) kosong.hidden = cocok.length > 0;
    const en = document.documentElement.getAttribute('data-lang') === 'en';
    if (hitungan) {
      hitungan.textContent = polos
        ? en
          ? `${kartu.length} articles`
          : `${kartu.length} artikel`
        : en
          ? `${cocok.length} of ${kartu.length} articles`
          : `${cocok.length} dari ${kartu.length} artikel`;
    }
    if (btnMuat) {
      const sisa = cocok.length - Math.min(tampil, cocok.length);
      btnMuat.hidden = sisa <= 0;
      if (sisaMuat) sisaMuat.textContent = sisa > 0 ? String(sisa) : '';
    }
  };

  btnMuat?.addEventListener('click', () => {
    tampil += MAKS_ARTIKEL_PER_HALAMAN;
    terapkan();
  });

  chip.forEach((btn) => {
    btn.addEventListener('click', () => {
      kategori = btn.dataset.artFilter ?? '';
      tampil = jumlahAwal();
      terapkan();
      // Panel filter ditutup sesudah kategori dipilih: strip
      // sticky yang tetap terbuka membengkak ~398px di HP dan
      // menutupi kartu hasil filter, klik kartu mati (audit
      // independen 25 Des 2026).
      if (panelFilter && !panelFilter.hidden) {
        panelFilter.hidden = true;
        btnFilter?.setAttribute('aria-expanded', 'false');
      }
      // Sesudah filter, gulir ke awal daftar: hasil filter tampil
      // dari kartu pertama utuh. Tanpa ini di HP kartu pertama bisa
      // berhenti di tepi bawah viewport tertutup tabbar fixed,
      // tap judulnya kena tabbar dan artikel tidak terbuka
      // (QA independen 25 Des 2026).
      document
        .getElementById('daftar-artikel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  cari?.addEventListener('input', () => {
    kata = cari.value.trim().toLowerCase();
    tampil = jumlahAwal();
    terapkan();
  });
  reset?.addEventListener('click', () => {
    kategori = '';
    kata = '';
    tampil = jumlahAwal();
    if (cari) cari.value = '';
    terapkan();
    cari?.focus();
  });
  window.addEventListener('mks:lang', terapkan);

  const params = new URLSearchParams(location.search);
  const kategoriAwal = params.get('kategori') ?? '';
  if (kategoriAwal && chip.some((b) => b.dataset.artFilter === kategoriAwal)) {
    kategori = kategoriAwal;
  }
  const kataAwal = (params.get('q') ?? '').trim().toLowerCase();
  if (kataAwal) {
    kata = kataAwal;
    if (cari) cari.value = params.get('q') ?? '';
  }
  tampil = jumlahAwal();
  terapkan();
}

/** Form langganan artikel di bawah daftar: validasi spesifik,
 * kirim ke /api/langganan-artikel, sukses/gagal jelas ID/EN. */
export function pasangLanggananArtikel(): void {
  const form = document.querySelector<HTMLFormElement>('[data-art-langganan]');
  if (!form) return;
  const input = form.querySelector<HTMLInputElement>('[data-art-langganan-email]');
  const btn = form.querySelector<HTMLButtonElement>('[data-art-langganan-btn]');
  const pesan = form.querySelector<HTMLElement>('[data-art-langganan-pesan]');
  const en = () => document.documentElement.getAttribute('data-lang') === 'en';
  const mulaiForm = Date.now();
  const tampilPesan = (teks: string, ok: boolean) => {
    if (!pesan) return;
    pesan.textContent = teks;
    pesan.classList.toggle('sukses', ok);
    pesan.classList.toggle('gagal', !ok);
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (input?.value ?? '').trim().toLowerCase();
    if (!email) {
      input?.setAttribute('aria-invalid', 'true');
      tampilPesan(en() ? 'Email is required.' : 'Email wajib diisi dulu.', false);
      input?.focus();
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      input?.setAttribute('aria-invalid', 'true');
      tampilPesan(en() ? 'That email format looks off, e.g. name@email.com.' : 'Format email belum benar, contoh: nama@email.com.', false);
      input?.focus();
      return;
    }
    input?.removeAttribute('aria-invalid');
    if (btn) btn.disabled = true;
    tampilPesan(en() ? 'Subscribing…' : 'Mendaftarkan…', true);
    try {
      const res = await fetch(alamatApi('/api/langganan-artikel'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, bahasa: en() ? 'en' : 'id', website: form.querySelector<HTMLInputElement>('[data-art-langganan-website]')?.value || '', mulai: mulaiForm }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        tampilPesan(data.sudah
          ? (en() ? 'That email is already subscribed, you are all set.' : 'Email ini sudah terdaftar, aman.')
          : (en() ? 'Subscribed. New articles will land in your inbox.' : 'Berhasil langganan. Artikel baru bakal dikirim ke emailmu.'), true);
        if (input) input.value = '';
      } else {
        tampilPesan(en()
          ? 'Subscription is not active yet, please try again later.'
          : (data.message || 'Langganan gagal disimpan, coba lagi.'), false);
      }
    } catch {
      tampilPesan(en() ? 'Network hiccup, please try again.' : 'Koneksi gagal, coba lagi ya.', false);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

/**
 * Detail artikel: garis progres baca di atas + daftar isi sebagai
 * tombol FAB di tepi atas (klik membuka panelnya; klik tautan,
 * klik di luar, tombol tutup, atau Escape menutupnya) + penanda
 * daftar isi aktif mengikuti posisi subjudul. Artikel panjang
 * (paginasi dari markup) menampilkan dua subjudul per halaman:
 * tombol sebelumnya/berikutnya + nomor halaman di bawah isi, klik
 * daftar isi pindah ke halaman subjudul itu, tag/navigasi artikel
 * sebelah baru tampil di halaman terakhir. Semua bagian tetap ada
 * di DOM (disembunyikan), jadi tanpa JS isi tampil utuh.
 * Dihitung dari kotak isi artikel terhadap viewport, jadi tetap
 * benar di kontainer scroll mana pun.
 */
export function pasangNavigasiBacaArtikel(): void {
  pasangKlikKartuArtikel();
  const garis = document.querySelector<HTMLElement>('[data-art-progres]');
  const isi = document.querySelector<HTMLElement>('[data-art-isi]');
  const tautanToc = [...document.querySelectorAll<HTMLAnchorElement>('[data-art-toc]')];

  // ---- Paginasi artikel panjang: dua subjudul per halaman ----
  const bagianEls = [...document.querySelectorAll<HTMLElement>('[data-art-bagian]')];
  const navBagian = document.querySelector<HTMLElement>('[data-art-bagian-paginasi]');
  const perHalaman = SUBJUDUL_PER_HALAMAN_ARTIKEL;
  const totalHalaman = Math.ceil(bagianEls.length / perHalaman);
  const paginasi = Boolean(navBagian && totalHalaman > 1);
  let halamanKini = 0;

  // Shell Ruang memakai rute hash (#/artikel/<slug>): routernya
  // menangkap klik jangkar daftar isi di fase capture (sebelum
  // handler TOC di sini) lalu menempelkan fragmen subjudul ke
  // hash rute (#/artikel/<slug>#kesimpulan). Pencegahan tanam-hash
  // harus ikut membersihkan tempelan itu, bukan hanya pathname
  // /artikel/... di situs live.
  const fragmenHash = (): string => {
    const h = location.hash;
    if (h.startsWith('#/')) {
      const kedua = h.indexOf('#', 2);
      return kedua >= 0 ? h.slice(kedua + 1) : '';
    }
    return h.length > 1 ? h.slice(1) : '';
  };
  const bersihkanHash = () => {
    const h = location.hash;
    if (h.startsWith('#/')) {
      const kedua = h.indexOf('#', 2);
      if (kedua >= 0) {
        history.replaceState(null, '', location.pathname + location.search + h.slice(0, kedua));
      }
    } else if (location.pathname.startsWith('/artikel/') && h) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  };

  const tampilkanHalaman = (
    indeks: number,
    gulirKeBagian?: number,
    opsi: { hash?: boolean | string; seketika?: boolean } = {},
  ) => {
    halamanKini = Math.min(Math.max(0, indeks), totalHalaman - 1);
    const bagianHalaman = bagianEls.filter(
      (_, i) => Math.floor(i / perHalaman) === halamanKini,
    );
    bagianEls.forEach((el, i) => {
      el.hidden = Math.floor(i / perHalaman) !== halamanKini;
    });
    if (!navBagian) return;
    navBagian.hidden = false;
    const en = document.documentElement.getAttribute('data-lang') === 'en';
    const status = navBagian.querySelector<HTMLElement>('[data-art-bagian-status]');
    if (status) {
      const judul = bagianHalaman
        .map((el) =>
          en
            ? el.dataset.artBagianJudulEn ?? el.dataset.artBagianJudul ?? ''
            : el.dataset.artBagianJudul ?? '',
        )
        .filter(Boolean)
        .join(' · ');
      status.textContent =
        `${en ? 'Page' : 'Halaman'} ${halamanKini + 1} ${en ? 'of' : 'dari'} ${totalHalaman}` +
        (judul ? ` · ${judul}` : '');
    }
    navBagian
      .querySelectorAll<HTMLButtonElement>('[data-art-bagian-ke]')
      .forEach((tombol) => {
        const aktif = Number(tombol.dataset.artBagianKe) === halamanKini;
        tombol.classList.toggle('aktif', aktif);
        if (aktif) tombol.setAttribute('aria-current', 'page');
        else tombol.removeAttribute('aria-current');
      });
    const prev = navBagian.querySelector<HTMLButtonElement>('[data-art-bagian-prev]');
    const next = navBagian.querySelector<HTMLButtonElement>('[data-art-bagian-next]');
    if (prev) prev.disabled = halamanKini <= 0;
    if (next) next.disabled = halamanKini >= totalHalaman - 1;
    // Tag + artikel sebelah + kembali: penutup, tampil di halaman akhir.
    const penutup = document.querySelector<HTMLElement>('[data-art-penutup]');
    if (penutup) penutup.hidden = halamanKini < totalHalaman - 1;
    // Penanda daftar isi mengikuti subjudul yang tampil di halaman ini.
    const idHalaman = new Set(
      bagianHalaman.map((el) => el.dataset.artBagianId ?? '').filter(Boolean),
    );
    tautanToc.forEach((tautan) =>
      tautan.classList.toggle('aktif', idHalaman.has(tautan.dataset.artToc ?? '')),
    );
    // Hash TIDAK PERNAH ditanam di alamat (25 Des 2026): hash yang
    // tertinggal membuat browser melompat ke subjudul saat reload,
    // lalu paginasi menyembunyikan bagian lain, halaman menyusut,
    // dan posisi gulir terlempar/clamp ke footer — hard refresh
    // mengulanginya karena hash tetap di alamat (layar Amin cuma
    // footer). Pindah halaman/daftar isi justru MEMBERSIHKAN hash
    // warisan dari alamat — di live maupun tempelan fragmen pada
    // hash rute shell Ruang (bersihkanHash).
    if (opsi.hash) bersihkanHash();
    if (gulirKeBagian !== undefined) {
      bagianEls[gulirKeBagian]?.scrollIntoView({
        // 'instant', bukan 'auto': 'auto' mengikuti CSS
        // scroll-behavior:smooth sehingga posisi akhir bisa
        // digeser scroll-anchoring saat gambar/font termuat.
        behavior: opsi.seketika ? ('instant' as ScrollBehavior) : 'smooth',
        block: 'start',
      });
    }
    // Garis progres membaca halaman kini dari event scroll.
    window.dispatchEvent(new Event('scroll'));
  };

  if (paginasi && navBagian) {
    navBagian
      .querySelector('[data-art-bagian-prev]')
      ?.addEventListener('click', () =>
        tampilkanHalaman(halamanKini - 1, (halamanKini - 1) * perHalaman, { hash: true }),
      );
    navBagian
      .querySelector('[data-art-bagian-next]')
      ?.addEventListener('click', () =>
        tampilkanHalaman(halamanKini + 1, (halamanKini + 1) * perHalaman, { hash: true }),
      );
    navBagian
      .querySelectorAll<HTMLButtonElement>('[data-art-bagian-ke]')
      .forEach((tombol) =>
        tombol.addEventListener('click', () => {
          const halaman = Number(tombol.dataset.artBagianKe) || 0;
          tampilkanHalaman(halaman, halaman * perHalaman, { hash: true });
        }),
      );
    // Buka langsung di halaman subjudul dari hash (#subjudul), bila
    // ada. Hash boleh menunjuk subjudul h3 di dalam bagian (id
    // bagian hanya id h2-nya): selesaikan lewat elemen headingnya,
    // bukan hanya data-art-bagian-id.
    const dariHash = (() => {
      const frag = fragmenHash();
      if (!frag) return -1;
      let id = '';
      try { id = decodeURIComponent(frag); } catch { return -1; }
      const langsung = bagianEls.findIndex((el) => el.dataset.artBagianId === id);
      if (langsung >= 0) return langsung;
      const heading = document.getElementById(id);
      const bagian = heading?.closest<HTMLElement>('[data-art-bagian]');
      return bagian ? bagianEls.indexOf(bagian) : -1;
    })();
    // Hash warisan/deep-link: sesudah bagian lain disembunyikan,
    // posisikan ulang seketika ke subjudul tujuan supaya pembaca
    // tidak terlempar ke footer oleh penyusutan halaman.
    if (dariHash >= 0) {
      // Hash deep-link dikonsumsi sekali lalu dibersihkan dari
      // alamat: reload/hard refresh sesudahnya membuka artikel
      // normal, tidak mengulang lompatan+clamp ke footer.
      const idHash = (() => {
        try { return decodeURIComponent(fragmenHash()); } catch { return ''; }
      })();
      const posisikanHash = () => {
        tampilkanHalaman(Math.floor(dariHash / perHalaman), dariHash, { seketika: true, hash: true });
        // Tujuan h3 di dalam bagian: gulir persis ke headingnya.
        const heading = idHash ? document.getElementById(idHash) : null;
        if (heading && heading.id !== bagianEls[dariHash]?.dataset.artBagianId) {
          heading.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' });
        }
      };
      posisikanHash();
      // Gambar/font yang termuat belakangan menggeser tata letak:
      // posisikan ulang sekali sesudah load supaya pembaca tidak
      // terlempar ke footer (kejadian live 25 Des 2026) — kecuali
      // pembaca sudah menggulir sendiri sebelum load selesai.
      let disentuh = false;
      ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((ev) =>
        window.addEventListener(ev, () => { disentuh = true; }, { passive: true, once: true }),
      );
      window.addEventListener(
        'load',
        () => { if (!disentuh) posisikanHash(); },
        { once: true },
      );
    } else {
      tampilkanHalaman(0);
      // Buka artikel tanpa hash selalu mendarat di atas, kecuali
      // navigasi back/forward yang posisinya dipulihkan browser.
      const nav = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (nav?.type !== 'back_forward' && location.pathname.startsWith('/artikel/')) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    }
    window.addEventListener('mks:lang', () => tampilkanHalaman(halamanKini));
  }

  // ---- FAB daftar isi di tepi atas ----
  const bungkusToc = document.querySelector<HTMLElement>('[data-art-toc-wrap]');
  const fabToc = document.querySelector<HTMLButtonElement>('[data-art-toc-fab]');
  const panelToc = document.getElementById('dtl-toc-panel');
  if (bungkusToc && fabToc && panelToc) {
    const aturToc = (buka: boolean) => {
      panelToc.hidden = !buka;
      fabToc.setAttribute('aria-expanded', String(buka));
      if (buka) {
        // Bagian yang sedang dibaca langsung terlihat di panel.
        panelToc
          .querySelector('.aktif')
          ?.scrollIntoView({ block: 'nearest' });
      }
    };
    fabToc.addEventListener('click', () => aturToc(panelToc.hidden));
    panelToc
      .querySelector('[data-art-toc-tutup]')
      ?.addEventListener('click', () => {
        aturToc(false);
        fabToc.focus();
      });
    tautanToc.forEach((tautan) =>
      tautan.addEventListener('click', (e) => {
        aturToc(false);
        // Jangkar biasa tidak dipakai: ia menanam hash di alamat
        // (reload berikutnya bisa nyangkut footer, lihat
        // tampilkanHalaman) dan tidak sampai ke bagian yang sedang
        // disembunyikan paginasi. Subjudul h3 diselesaikan lewat
        // elemen headingnya (id bagian hanya id h2).
        e.preventDefault();
        const id = tautan.dataset.artToc ?? '';
        const heading = id ? document.getElementById(id) : null;
        if (paginasi) {
          const bagian = heading?.closest<HTMLElement>('[data-art-bagian]');
          const tujuan = bagian
            ? bagianEls.indexOf(bagian)
            : bagianEls.findIndex((el) => el.dataset.artBagianId === id);
          if (tujuan >= 0) {
            tampilkanHalaman(Math.floor(tujuan / perHalaman), tujuan, { hash: id });
            // Tujuan h3: sesudah halamannya tampil, gulir persis
            // ke headingnya, bukan awal bagiannya.
            if (heading && heading.id !== bagianEls[tujuan]?.dataset.artBagianId) {
              heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            return;
          }
        }
        heading?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        bersihkanHash();
      }),
    );
    document.addEventListener('click', (e) => {
      if (!panelToc.hidden && !bungkusToc.contains(e.target as Node)) {
        aturToc(false);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !panelToc.hidden) {
        aturToc(false);
        fabToc.focus();
      }
    });
  }

  if (!isi || (!garis && !tautanToc.length)) return;

  const perbarui = () => {
    const kotak = isi.getBoundingClientRect();
    const jangkar = window.innerHeight * 0.45;
    const dalamBagian =
      kotak.height > 0
        ? Math.min(1, Math.max(0, (jangkar - kotak.top) / kotak.height))
        : 0;
    if (garis) {
      // Paginasi: progres = halaman selesai + kemajuan halaman kini.
      const progres = paginasi
        ? (halamanKini + dalamBagian) / totalHalaman
        : dalamBagian;
      garis.style.transform = `scaleX(${progres})`;
    }
    if (tautanToc.length && !paginasi) {
      let aktif: HTMLAnchorElement | undefined;
      tautanToc.forEach((tautan) => {
        const target = document.getElementById(tautan.dataset.artToc ?? '');
        if (target && target.getBoundingClientRect().top <= jangkar) aktif = tautan;
      });
      tautanToc.forEach((tautan) =>
        tautan.classList.toggle('aktif', tautan === aktif),
      );
    }
  };

  perbarui();
  window.addEventListener('scroll', perbarui, { passive: true });
  // Kontainer gulir selain window (mis. shell pratinjau/Ruang) tidak
  // memicu scroll window; tangkap fase capture dari dokumen juga.
  document.addEventListener('scroll', perbarui, { passive: true, capture: true });
  window.addEventListener('resize', perbarui);
}

/**
 * Footer detail artikel — bagikan: tombol salin tautan (umpan balik
 * sesaat di tombolnya) + bagikan bawaan perangkat bila tersedia.
 * Tautan WA/Facebook/X/Telegram adalah <a> biasa dari markup.
 */
export function pasangBagikanArtikel(): void {
  const wrap = document.querySelector<HTMLElement>('[data-art-bagikan]');
  if (!wrap) return;
  const url = wrap.dataset.artUrl ?? '';
  const judul = wrap.dataset.artJudul ?? document.title;

  const salin = wrap.querySelector<HTMLButtonElement>('[data-art-salin]');
  salin?.addEventListener('click', async () => {
    const label = salin.querySelector<HTMLElement>('[data-art-salin-label]');
    const awal = label?.textContent ?? '';
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    const en = document.documentElement.getAttribute('data-lang') === 'en';
    if (label) label.textContent = en ? 'Link copied' : 'Tautan tersalin';
    salin.classList.add('tersalin');
    window.setTimeout(() => {
      if (label) label.textContent = awal;
      salin.classList.remove('tersalin');
    }, 2200);
  });

  const bawaan = wrap.querySelector<HTMLButtonElement>('[data-art-bagikan-bawaan]');
  if (bawaan && 'share' in navigator) {
    bawaan.hidden = false;
    bawaan.addEventListener('click', () => {
      navigator.share({ title: judul, url }).catch(() => {});
    });
  }
}

const teksKomentar = (_kunci: string, id: string, en: string) =>
  document.documentElement.getAttribute('data-lang') === 'en' ? en : id;

/**
 * Footer detail artikel — komentar bermoderasi. Daftar komentar
 * disetujui dimuat dari Supabase (lib/komentar); kiriman masuk
 * antrean moderasi. Tabel belum dibuat / jaringan gagal: status
 * jujur belum bisa dimuat + form nonaktif, bukan daftar karangan.
 * Isi komentar dirender lewat textContent (aman dari HTML suntikan).
 */
export function pasangKomentarArtikel(): void {
  const wrap = document.querySelector<HTMLElement>('[data-art-komentar]');
  if (!wrap) return;
  // Akordeon komentar: default tertutup (hidden dari markup), tombol
  // kepala membuka/menutup panel. Jumlah komentar tetap dimuat di
  // bawah supaya badge hitungan akurat sebelum dibuka.
  const toggle = wrap.querySelector<HTMLButtonElement>('[data-komen-toggle]');
  const panel = wrap.querySelector<HTMLElement>('[data-komen-panel]');
  if (toggle && panel) {
    toggle.addEventListener('click', () => {
      const buka = panel.hidden;
      panel.hidden = !buka;
      toggle.setAttribute('aria-expanded', String(buka));
    });
  }
  const slug = wrap.dataset.artSlug ?? '';
  const daftar = wrap.querySelector<HTMLElement>('[data-komen-daftar]');
  const status = wrap.querySelector<HTMLElement>('[data-komen-status]');
  const form = wrap.querySelector<HTMLFormElement>('[data-komen-form]');
  const inputNama = wrap.querySelector<HTMLInputElement>('[data-komen-nama]');
  const inputWebsite = wrap.querySelector<HTMLInputElement>('[data-komen-website]');
  const inputIsi = wrap.querySelector<HTMLTextAreaElement>('[data-komen-isi]');
  const jebakan = wrap.querySelector<HTMLInputElement>('[data-komen-jebakan]');
  const tombol = wrap.querySelector<HTMLButtonElement>('[data-komen-kirim]');
  const hitung = wrap.querySelector<HTMLElement>('[data-komen-hitung]');
  if (!slug || !daftar || !form || !inputNama || !inputIsi || !tombol) return;

  const setStatus = (teks: string, jenis: '' | 'sukses' | 'gagal' = '') => {
    if (!status) return;
    status.textContent = teks;
    status.className = `komen-status${jenis ? ` komen-status-${jenis}` : ''}`;
    status.hidden = teks === '';
  };
  const nonaktifkanForm = () => {
    inputNama.disabled = true;
    if (inputWebsite) inputWebsite.disabled = true;
    inputIsi.disabled = true;
    tombol.disabled = true;
  };

  const renderDaftar = (list: { nama: string; komentar: string; createdAt: string }[]) => {
    if (hitung) hitung.textContent = String(list.length);
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'komen-kosong';
      p.textContent = teksKomentar(
        'kosong',
        'Belum ada komentar yang tayang. Jadi yang pertama berkomentar.',
        'No comments published yet. Be the first to comment.',
      );
      daftar.replaceChildren(p);
      return;
    }
    daftar.replaceChildren(
      ...list.map((k) => {
        const item = document.createElement('article');
        item.className = 'komen-item';
        const avatar = document.createElement('span');
        avatar.className = 'komen-avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = (k.nama.trim()[0] ?? '?').toUpperCase();
        const badan = document.createElement('div');
        badan.className = 'komen-badan';
        const kepala = document.createElement('p');
        kepala.className = 'komen-kepala';
        const nama = document.createElement('b');
        nama.textContent = k.nama;
        kepala.appendChild(nama);
        const tanggal = formatTanggalArtikel(k.createdAt.slice(0, 10),
          document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'id');
        if (tanggal) {
          const waktu = document.createElement('time');
          waktu.dateTime = k.createdAt;
          waktu.textContent = tanggal;
          kepala.appendChild(waktu);
        }
        const isi = document.createElement('p');
        isi.className = 'komen-isi';
        isi.textContent = k.komentar;
        badan.append(kepala, isi);
        item.append(avatar, badan);
        return item;
      }),
    );
  };

  setStatus(teksKomentar('muat', 'Memuat komentar…', 'Loading comments…'));
  ambilKomentarArtikel(slug)
    .then((list) => {
      setStatus('');
      renderDaftar(list);
    })
    .catch(() => {
      if (hitung) hitung.textContent = '0';
      daftar.replaceChildren();
      setStatus(
        teksKomentar(
          'belum',
          'Komentar belum bisa dimuat. Coba lagi nanti.',
          'Comments could not be loaded yet. Please try again later.',
        ),
        'gagal',
      );
      nonaktifkanForm();
    });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (jebakan?.value) return; // jebakan bot terisi: diamkan
    if (komentarTerlihatSpam(inputNama.value, inputIsi.value)) {
      setStatus(teksKomentar('spam', 'Komentar belum bisa dikirim. Coba tulis dengan cara lain.', 'Your comment could not be sent. Please rephrase it.'), 'gagal');
      return;
    }
    const nama = inputNama.value.trim();
    const isi = inputIsi.value.trim();
    if (nama.length < 2 || isi.length < 3) {
      setStatus(
        teksKomentar('validasi', 'Isi nama dan komentarnya dulu ya.', 'Please fill in your name and comment first.'),
        'gagal',
      );
      (nama.length < 2 ? inputNama : inputIsi).focus();
      return;
    }
    // Alamat website opsional: kosong boleh; bila diisi, validasi
    // ringan — skema http/https (tanpa skema dianggap https) dan
    // host bertitik. Yang disimpan bentuk ternormalisasi.
    let website = '';
    const websiteMentah = inputWebsite?.value.trim() ?? '';
    if (websiteMentah) {
      try {
        const url = new URL(
          /^https?:\/\//i.test(websiteMentah) ? websiteMentah : `https://${websiteMentah}`,
        );
        if (!url.hostname.includes('.') || url.href.length > 200) throw new Error('website');
        website = url.href;
      } catch {
        setStatus(
          teksKomentar(
            'website',
            'Alamat websitenya belum valid. Contoh: https://websitekamu.com',
            'That website address is not valid yet. Example: https://yourwebsite.com',
          ),
          'gagal',
        );
        inputWebsite?.focus();
        return;
      }
    }
    tombol.disabled = true;
    setStatus(teksKomentar('kirim', 'Mengirim komentar…', 'Sending your comment…'));
    kirimKomentarArtikel(slug, nama, isi, website || undefined)
      .then(() => {
        form.reset();
        setStatus(
          teksKomentar(
            'sukses',
            'Makasih! Komentarmu masuk antrean moderasi dan tayang sesudah disetujui.',
            'Thanks! Your comment is in the moderation queue and will appear once approved.',
          ),
          'sukses',
        );
      })
      .catch(() => {
        setStatus(
          teksKomentar(
            'gagal',
            'Komentar belum bisa dikirim. Coba lagi nanti.',
            'Your comment could not be sent yet. Please try again later.',
          ),
          'gagal',
        );
      })
      .finally(() => {
        tombol.disabled = false;
      });
  });
}
