/**
 * penulis.ts — lapisan DATA penulis artikel Wawasan.
 *
 * Hanya tiga nama penulis yang dikenal situs (field `author`
 * site_content.artikel di Control): Amin Maghfuri, Editorial
 * Mesin Kasir Solo, dan Tim MKS. Profilnya jujur dari fakta yang
 * sudah tayang di situs (halaman Profil/About + editorial
 * Wawasan) — tidak ada bio/keahlian karangan. Penulis di luar
 * daftar ini tidak punya halaman profil; namanya tampil sebagai
 * teks biasa di kartu dan halaman artikel.
 *
 * Foto Amin memakai slot owner yang benar (settings.owner_photo,
 * cadangan about.founder.portrait — pola halaman About), BUKAN
 * foto hero beranda. Tim editorial memakai logo Kasol dari
 * database. Pemilihannya di halaman /penulis/[slug].
 */
export interface Penulis {
  slug: string;
  /** Nama persis field `author` artikel (cocok persis, dwibahasa). */
  nama: string;
  /** Person = orang; Organization = nama redaksi/tim. */
  tipe: 'Person' | 'Organization';
  peran: string;
  peranEn: string;
  bio: string;
  bioEn: string;
}

export const PENULIS: Penulis[] = [
  {
    slug: 'amin-maghfuri',
    nama: 'Amin Maghfuri',
    tipe: 'Person',
    peran: 'Founder PT Mesin Kasir Solo',
    peranEn: 'Founder of PT Mesin Kasir Solo',
    bio: 'Founder PT Mesin Kasir Solo. Di halaman Profil ia menceritakan perjalanannya dari sales jalanan mesin kasir di Solo Raya sejak 2015 sampai membangun Kasir Solo Ecosystem — artikelnya ditulis dari pengalaman lapangan itu, bukan teori.',
    bioEn:
      'Founder of PT Mesin Kasir Solo. On the Profile page he tells his journey from selling cash registers door to door across Solo Raya since 2015 to building the Kasir Solo Ecosystem — his articles are written from that field experience, not theory.',
  },
  {
    slug: 'editorial-mesin-kasir-solo',
    nama: 'Editorial Mesin Kasir Solo',
    tipe: 'Organization',
    peran: 'Redaksi Wawasan PT Mesin Kasir Solo',
    peranEn: 'Insights editorial team of PT Mesin Kasir Solo',
    bio: 'Nama redaksi untuk artikel Wawasan PT Mesin Kasir Solo: panduan praktis soal mesin kasir, aplikasi usaha, dan cara bikin usaha makin rapi — ditulis dari pengalaman lapangan, bukan teori.',
    bioEn:
      'The editorial name for PT Mesin Kasir Solo Insights articles: practical guides on cash registers, business apps, and running a tidier business — written from field experience, not theory.',
  },
  {
    slug: 'tim-mks',
    nama: 'Tim MKS',
    tipe: 'Organization',
    peran: 'Tim PT Mesin Kasir Solo',
    peranEn: 'The PT Mesin Kasir Solo team',
    bio: 'Nama tim untuk artikel Wawasan PT Mesin Kasir Solo: panduan praktis soal mesin kasir, aplikasi usaha, dan cara bikin usaha makin rapi — ditulis dari pengalaman lapangan, bukan teori.',
    bioEn:
      'The team name for PT Mesin Kasir Solo Insights articles: practical guides on cash registers, business apps, and running a tidier business — written from field experience, not theory.',
  },
];
