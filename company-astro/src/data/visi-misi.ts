/**
 * visi-misi.ts — lapisan DATA seksi Visi & Misi di halaman Profil.
 *
 * Sumber kebenaran: Supabase `site_content` key `visiMisi` (dikelola
 * Control), dibaca + divalidasi di portfolio.ts. Isi di bawah ini hanya
 * cadangan editorial bila key itu belum ada / bentuknya tidak valid —
 * pola yang sama dengan about/services. Visual ada di
 * components/VisiMisi.astro (dirender /about#visi-misi); tidak ada
 * logic klien di komponen itu.
 *
 * Bentuk yang diterima dari Supabase (semua field opsional, yang kosong
 * jatuh ke cadangan per field):
 * {
 *   heroBadge, heroTitle (boleh <span class="accent">), heroSub,
 *   visiLabel, visiQuote,
 *   misiKicker, misiTitle (boleh <span class="hl">), misiSub,
 *   misi: [{ title, desc }],
 *   dnaKicker, dnaTitle (boleh <span class="hl">), dnaSub,
 *   dna: [{ icon: 'shield'|'trend'|'monitor'|'users'|'zap'|'globe', title, desc }],
 *   quoteBig (boleh <br /> + <span class="hl">), quoteCard
 * }
 */
export interface VisiMisiItem {
  title: string;
  desc: string;
}
export interface VisiMisiDna extends VisiMisiItem {
  icon: string;
}
export interface VisiMisi {
  heroBadge: string;
  heroTitle: string;
  heroSub: string;
  visiLabel: string;
  visiQuote: string;
  misiKicker: string;
  misiTitle: string;
  misiSub: string;
  misi: VisiMisiItem[];
  dnaKicker: string;
  dnaTitle: string;
  dnaSub: string;
  dna: VisiMisiDna[];
  quoteBig: string;
  quoteCard: string;
  /** Versi Inggris dari Supabase (field `en`); kosong = fallback ID/kamus. */
  en?: Partial<Omit<VisiMisi, 'en'>>;
}

export const visiMisiCadangan: VisiMisi = {
  heroBadge: 'Peta Perang Kita',
  heroTitle: 'Mimpi Gede &amp; <span class="accent">Kerja Keras.</span>',
  heroSub:
    'Gue gak bangun PT Mesin Kasir Solo cuma buat cari untung receh. Gue punya misi buat nyelametin ribuan UMKM dari kebangkrutan karena buta data.',
  visiLabel: 'VISI GUE (THE DREAM)',
  visiQuote:
    '"Menjadi Benteng Pertahanan Digital #1 buat UMKM Indonesia. Gue mau liat warung kecil punya sistem secanggih minimarket modern, tanpa harus bayar mahal."',
  misiKicker: 'Misi Harian (The Grind)',
  misiTitle: 'Empat Hal Yang <span class="hl">Gue Grind.</span>',
  misiSub: 'Ini yang tim gue kerjain tiap hari buat lo.',
  misi: [
    {
      title: 'Hancurin Mitos Mahal',
      desc: 'Teknologi canggih gak harus bikin kantong bolong. Gue hadirin mesin kasir & software enterprise dengan harga rakyat.',
    },
    {
      title: 'Edukasi Sampai Pinter',
      desc: 'Gue bikin klien paham data itu apa. Lo gak cuma dibekalin alat, tapi juga diajari cara baca data bisnis.',
    },
    {
      title: 'Inovasi Gak Ada Matinya',
      desc: 'Kasir Solo Ecosystem bakal terus gue update. Lo gak perlu pusing mikirin software, biar itu urusan gue.',
    },
    {
      title: 'Support Tanpa Drama',
      desc: 'Kalo alat rusak, gue yang pusing. Bukan lo. Tim teknis gue siap backup biar jualan lo gak keganggu.',
    },
  ],
  dnaKicker: 'Premium Arsenal',
  dnaTitle: 'DNA <span class="hl">GUE</span>',
  dnaSub: 'Prinsip jalanan yang gue tanam ke semua anak buah gue.',
  dna: [
    {
      icon: 'shield',
      title: 'Jujur Harga Mati',
      desc: 'Gue gak bakal jual barang yang gak lo butuhin cuma demi komisi. Kalo barang jelek, gue bilang jelek. Titik. Berani nomor satu.',
    },
    {
      icon: 'trend',
      title: 'Mental Baja',
      desc: 'Berdiri sejak 2015, lolos badai covid & server down berulang. Pengalaman itulah yang bikin mental tim gue baja.',
    },
    {
      icon: 'monitor',
      title: 'Anti Sambat',
      desc: 'Dapet masalah jangan ngeluh — cari solusi. Error? Diberesin. Desain? Dipbenahi. Fix it, jangan nyerah.',
    },
    {
      icon: 'users',
      title: 'Lo Bosnya',
      desc: 'Gue ikut sedih kalo bisnis lo rancu. Bisnis lo mati, bisnis gue ikut mati. Jadi gue bakal mati-matian bikin lo sukses.',
    },
    {
      icon: 'zap',
      title: 'Sat Set Wat Wet',
      desc: 'Bisnis itu balapan. Gue kerja cepat — chat dibalas pada jam kerja, pengiriman disikat, support jelas jalurnya.',
    },
    {
      icon: 'globe',
      title: 'Jangka Panjang',
      desc: 'Gue gak cari hit and run. Gue mau nemenin lo dari toko kecil sampai punya cabang di mana-mana.',
    },
  ],
  quoteBig: 'GUE GAK JUAL ALAT SULAP,<br />GUE JUAL <span class="hl">SENJATA PERANG</span>."',
  quoteCard:
    '"Di PT Mesin Kasir Solo, gue percaya satu hal: Bisnis tanpa data itu judi. Tugas gue adalah pastikan lo pegang kartu As (Sistem & Data) biar selalu menang di pasar."',
};
