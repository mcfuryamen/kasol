/* Daftar pencari kerja / kerja sampingan hasil riset sosmed
   14–16 Desember 2026 (sumber: daftar-pencari-kerja-sampingan.md,
   166 entri: 161 lama + 5 baru riset ketiga belas, tanpa duplikat link).
   Snapshot riset untuk dieksekusi manual dari tab Grow Up; klik
   entri langsung ke postingannya. Kata kunci riset hidup di
   Supabase grow_up_research_keywords, penanda sudah dibalas di
   grow_up_job_seeker_status — bukan di berkas ini. Entri yang
   sudah dibalas tetap di arsip dan tidak diangkat lagi. */
export type GrowUpJobSeeker = {
  nama: string;
  platform: string;
  kebutuhan: string;
  tanggal: string;
  link: string;
};

export const GROW_UP_JOB_SEEKERS: GrowUpJobSeeker[] = [
  {
    "nama": "@aldoryandetra",
    "platform": "Threads",
    "kebutuhan": "Cari part-time maks 5 jam, area Solo",
    "tanggal": "2026-12-13",
    "link": "https://www.threads.com/@aldoryandetra/post/Dg4tYy8k2pn"
  },
  {
    "nama": "fahmi @mad_fhm",
    "platform": "Threads",
    "kebutuhan": "Mahasiswa, mulai cari penghasilan tambahan karena biaya hidup",
    "tanggal": "2026-12-13",
    "link": "https://www.threads.com/@mad_fhm/post/Dg5A_oMHd_P"
  },
  {
    "nama": "galerilvr @galerilvr",
    "platform": "Threads",
    "kebutuhan": "Cari kerja WFH/indoor ber-AC di Solo Raya, capek kerja lapangan",
    "tanggal": "2026-12-12",
    "link": "https://www.threads.com/@galerilvr/post/Dg17Xktk4mS"
  },
  {
    "nama": "Je @je.laras",
    "platform": "Threads",
    "kebutuhan": "Cari loker part-time untuk weekend, area Solo",
    "tanggal": "2026-12-10",
    "link": "https://www.threads.com/@je.laras/post/DgwlRoAAYp7"
  },
  {
    "nama": "cikoooo @favo.page",
    "platform": "Threads",
    "kebutuhan": "Cari part-time Solo jam 17.00–23.00",
    "tanggal": "2026-12-08",
    "link": "https://www.threads.com/@favo.page/post/DgrQZinH-ae"
  },
  {
    "nama": "yoriestevanii @yoriestevanii",
    "platform": "Threads",
    "kebutuhan": "Cari loker Solo/Sukoharjo jam 14.00/15.00 sampai malam, minta DM",
    "tanggal": "2026-12-08",
    "link": "https://www.threads.com/@yoriestevanii/post/DgrqsHVEXUG"
  },
  {
    "nama": "ianma @ianma__",
    "platform": "Threads",
    "kebutuhan": "Cari part-time Solo sore sampai malam",
    "tanggal": "2026-12-02",
    "link": "https://www.threads.com/@ianma__/post/DgcxB1BkxY5"
  },
  {
    "nama": "@buble6054_",
    "platform": "Threads",
    "kebutuhan": "Di Solo, cari freelance/part-time harian untuk mengisi waktu",
    "tanggal": "2026-11-30",
    "link": "https://www.threads.com/@buble6054_/post/DgXI1x7I_e_"
  },
  {
    "nama": "salz @salshaha9",
    "platform": "Threads",
    "kebutuhan": "Cari part-time Solo mulai jam 18.00",
    "tanggal": "2026-11-29",
    "link": "https://www.threads.com/@salshaha9/post/DgVARX1kvo7"
  },
  {
    "nama": "@thebackenbauer_",
    "platform": "Threads",
    "kebutuhan": "Cari part-time Kota Solo jam 18.00–22.00",
    "tanggal": "2026-11-28",
    "link": "https://www.threads.com/@thebackenbauer_/post/DgROSomkdzb"
  },
  {
    "nama": "mieayam @mieayamnyamhmzt",
    "platform": "Threads",
    "kebutuhan": "Cari part-time Solo mulai jam 17.00",
    "tanggal": "2026-11-27",
    "link": "https://www.threads.com/@mieayamnyamhmzt/post/DgPRhr8j2C1"
  },
  {
    "nama": "afifaaaa @nrfaaa012",
    "platform": "Threads",
    "kebutuhan": "Cari part-time Solo sore/malam/weekend",
    "tanggal": "2026-11-24",
    "link": "https://www.threads.com/@nrfaaa012/post/DgJIAZHgbcA"
  },
  {
    "nama": "korban marinasi @im.rethh",
    "platform": "Threads",
    "kebutuhan": "Cari part-time sore–malam Solo dan sekitarnya",
    "tanggal": "2026-11-23",
    "link": "https://www.threads.com/@im.rethh/post/DgGj2VoEn5r"
  },
  {
    "nama": "Indah @yl_indhw",
    "platform": "Threads",
    "kebutuhan": "Butuh part-time sore–malam, Solo, mendesak",
    "tanggal": "2026-11-20",
    "link": "https://www.threads.com/@yl_indhw/post/Df9nNEjEzyO"
  },
  {
    "nama": "sahel @mshlf_",
    "platform": "Threads",
    "kebutuhan": "Tim 3 siswa SMK cari kerja harian sementara di Solo Raya",
    "tanggal": "2026-11-13",
    "link": "https://www.threads.com/@mshlf_/post/Dfqu-fLkiWf"
  },
  {
    "nama": "(nama tidak tampil)",
    "platform": "Facebook Grup",
    "kebutuhan": "Di Mojosongo Solo, cari kerja kasar untuk keluarga, siap mulai Senin",
    "tanggal": "2026-12-05",
    "link": "https://www.facebook.com/groups/1607732032936086/permalink/3032795077096434/"
  },
  {
    "nama": "(nama tidak tampil)",
    "platform": "Facebook Grup",
    "kebutuhan": "Di Mojosongo Solo, cari kerja kasar dekat rumah untuk keluarga",
    "tanggal": "2026-12-05",
    "link": "https://www.facebook.com/groups/1688628009043251/permalink/1857882608784456/"
  },
  {
    "nama": "Daina Selora",
    "platform": "Facebook Grup LOKER KARTASURA UPDATE",
    "kebutuhan": "Cari part-time area Pajang/Kerten/Jajar Surakarta",
    "tanggal": "2026-12-03",
    "link": "https://www.facebook.com/groups/1077680389510290/permalink/2152768438668141/"
  },
  {
    "nama": "(nama tidak tampil)",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info lowongan kerja",
    "tanggal": "2026-11-29",
    "link": "https://www.facebook.com/groups/1414362245327239/permalink/29166997196303704/"
  },
  {
    "nama": "Chariez",
    "platform": "Facebook Grup Loker kudus dan sekitarnya",
    "kebutuhan": "Cari kerja sampingan part-time mulai jam 18.00",
    "tanggal": "2026-11-11",
    "link": "https://www.facebook.com/groups/973811712644005/permalink/40353491747582512/"
  },
  {
    "nama": "(nama tidak tampil)",
    "platform": "Facebook Grup lowongansoloupdate",
    "kebutuhan": "Pria 27 tahun SIM A, pengalaman sopir truk/pribadi, cari kerja",
    "tanggal": "2026-10-01",
    "link": "https://www.facebook.com/groups/lowongansoloupdate/permalink/29277013175224289/"
  },
  {
    "nama": "ucup @yusufarendra",
    "platform": "Threads",
    "kebutuhan": "Cari part-time malam tiap hari atau kerja sampingan dari rumah, Solo/Sukoharjo",
    "tanggal": "2026-12-13",
    "link": "https://www.threads.com/@yusufarendra/post/Dg48XOJIyqp"
  },
  {
    "nama": "JO! @jova.dbr",
    "platform": "Threads",
    "kebutuhan": "Open freelance content creator brand, area Jogja/Solo",
    "tanggal": "2026-12-13",
    "link": "https://www.threads.com/@jova.dbr/post/Dg5DIboEqlz"
  },
  {
    "nama": "Umar Jundullah @mar_lom13",
    "platform": "Threads",
    "kebutuhan": "Siap kerja part-time, minta DM",
    "tanggal": "2026-12-12",
    "link": "https://www.threads.com/@mar_lom13/post/Dg1DTu7k0Bp"
  },
  {
    "nama": "Eugenia Ekklesia @eugenia.esi",
    "platform": "Threads",
    "kebutuhan": "Warga Solo, open freelance personal assistant, foto/video/edit konten",
    "tanggal": "2026-12-11",
    "link": "https://www.threads.com/@eugenia.esi/post/DgztrXSk09JT9SgOISEKpSC8PmC8p54fkhzXEs0"
  },
  {
    "nama": "Pratama Aldi",
    "platform": "Facebook Grup",
    "kebutuhan": "Usia 23 Sukoharjo, pengalaman warung bakso, siap langsung kerja",
    "tanggal": "2026-12-10",
    "link": "https://www.facebook.com/groups/560700215864616/permalink/1565493212051973/"
  },
  {
    "nama": "@_pumpkiin.piee",
    "platform": "Threads",
    "kebutuhan": "Mahasiswa semester akhir Solo, mendesak cari part-time",
    "tanggal": "2026-12-10",
    "link": "https://www.threads.com/@_pumpkiin.piee/post/DgwVuU2hfX1"
  },
  {
    "nama": "Pelopor Ayam Keju Lumer @ayamrektor",
    "platform": "Threads",
    "kebutuhan": "Cari part-time harian Solo Raya, minta DM",
    "tanggal": "2026-12-10",
    "link": "https://www.threads.com/@ayamrektor/post/Dgxlyi1ksMo"
  },
  {
    "nama": "Dessyy Zahra Syariah @dessyyzahra",
    "platform": "Threads",
    "kebutuhan": "Open freelance fee 200–300rb",
    "tanggal": "2026-12-10",
    "link": "https://www.threads.com/@dessyyzahra/post/DgwMkAgmKpM"
  },
  {
    "nama": "ly @putriregina.ofcl",
    "platform": "Threads",
    "kebutuhan": "Cari kerjaan/freelance/part-time Sukoharjo/Solo/Karanganyar, kosong pertengahan Des–Feb",
    "tanggal": "2026-12-09",
    "link": "https://www.threads.com/@putriregina.ofcl/post/DguFmkAEvDo"
  },
  {
    "nama": "antaratandajeda @antaratanda.jeda",
    "platform": "Threads",
    "kebutuhan": "Open freelance graphic design mulai Rp100rb, WFH se-Indonesia",
    "tanggal": "2026-12-09",
    "link": "https://www.threads.com/@antaratanda.jeda/post/Dgt_zaUmvuq"
  },
  {
    "nama": "Satriya @satriyarmin",
    "platform": "Threads",
    "kebutuhan": "Buka slot freelance content creator & video editor",
    "tanggal": "2026-12-07",
    "link": "https://www.threads.com/@satriyarmin/post/Dgo67JYH-v4"
  },
  {
    "nama": "r▽madani @blueeskyy_0",
    "platform": "Threads",
    "kebutuhan": "Mahasiswa farmasi cari part-time apotek Sukoharjo–Solo",
    "tanggal": "2026-12-05",
    "link": "https://www.threads.com/@blueeskyy_0/post/DgjIS0_I2Eg"
  },
  {
    "nama": "Salsabila Wahdhaniaq",
    "platform": "Facebook Grup",
    "kebutuhan": "Pelajar cari part-time jaga stand es pagi/siang Sukoharjo",
    "tanggal": "2026-12-04",
    "link": "https://www.facebook.com/groups/478191849698996/permalink/2414984986019663/"
  },
  {
    "nama": "@ericaliyaa_",
    "platform": "Threads",
    "kebutuhan": "Open freelance, minta DM/komen",
    "tanggal": "2026-12-02",
    "link": "https://www.threads.com/@ericaliyaa_/post/Dgc9H2kk0fC"
  },
  {
    "nama": "Yoga Pramudya",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari pekerjaan Kota Solo, siap pagi–sore, usia 38",
    "tanggal": "2026-11-30",
    "link": "https://www.facebook.com/groups/1068198117742921/permalink/1815007813061944/"
  },
  {
    "nama": "Muhammad Falen Juliwasa",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari part-time upah harian Baki/Ndaleman Sukoharjo",
    "tanggal": "2026-11-30",
    "link": "https://www.facebook.com/groups/284756840602098/permalink/1176005531477220/"
  },
  {
    "nama": "Jeremy Leif @jeremy_l3if",
    "platform": "Threads",
    "kebutuhan": "Open freelance Social Media Specialist",
    "tanggal": "2026-11-30",
    "link": "https://www.threads.com/@jeremy_l3if/post/DgWulkhEgwy"
  },
  {
    "nama": "Dwi_Gitara @hujan_di_hatiku",
    "platform": "Threads",
    "kebutuhan": "Open freelance fee Rp250rb, minta DM",
    "tanggal": "2026-11-30",
    "link": "https://www.threads.com/@hujan_di_hatiku/post/DgW2mtIGXCB"
  },
  {
    "nama": "fitri_yani @fitriyani_1991",
    "platform": "Threads",
    "kebutuhan": "Open freelance fee 250K, minta DM",
    "tanggal": "2026-11-24",
    "link": "https://www.threads.com/@fitriyani_1991/post/DgHBZX6IL2O"
  },
  {
    "nama": "Muryanto Catur Atmojo",
    "platform": "Facebook",
    "kebutuhan": "Siap part-time sore/malam Sukoharjo",
    "tanggal": "2026-11-23",
    "link": "https://www.facebook.com/matmojo/posts/pfbid025ksCqSzncprFXBiMakacnnj5E6dBgHwFWAMHcqPHgn7x5qMsn1fRuCsboVkanvLFl"
  },
  {
    "nama": "Dharto Dharto",
    "platform": "Facebook Grup LOKER SUKOHARJO",
    "kebutuhan": "Minta info lowongan kerja Sukoharjo",
    "tanggal": "2026-11-21",
    "link": "https://www.facebook.com/groups/284756840602098/permalink/1167141669030273/"
  },
  {
    "nama": "elllllll @ellyswdya",
    "platform": "Threads",
    "kebutuhan": "Open freelance content creation Sragen–Karanganyar–Solo Raya",
    "tanggal": "2026-11-16",
    "link": "https://www.threads.com/@ellyswdya/post/DfzK4kTkiOs"
  },
  {
    "nama": "monicha salsabila @salsaa.7931",
    "platform": "Threads",
    "kebutuhan": "Menawarkan jasa freelance fee 200rb, ajak DM",
    "tanggal": "2026-11-14",
    "link": "https://www.threads.com/@salsaa.7931/post/DftzIGLGYcp"
  },
  {
    "nama": "Wahyu Sriyanto",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info pekerja Sukoharjo, siap mulai Senin",
    "tanggal": "2026-11-05",
    "link": "https://www.facebook.com/groups/1153656612264826/permalink/1942786613351818/"
  },
  {
    "nama": "Dewi Safitri",
    "platform": "Facebook Grup",
    "kebutuhan": "Usia 37 Sukoharjo, cari kerja sore 17.00–malam",
    "tanggal": "2026-11-01",
    "link": "https://www.facebook.com/groups/1728330814074925/permalink/4464108377163808/"
  },
  {
    "nama": "Kurnia Lim",
    "platform": "Facebook Grup",
    "kebutuhan": "Solo/Sukoharjo, cari kerja kenek/laden",
    "tanggal": "2026-10-31",
    "link": "https://www.facebook.com/groups/675337266335177/permalink/2373650736503813/"
  },
  {
    "nama": "Joepin Joe Pin",
    "platform": "Facebook Grup",
    "kebutuhan": "Punya kerja siang, cari kerja tambahan setelah Maghrib",
    "tanggal": "2026-10-30",
    "link": "https://www.facebook.com/groups/192987274608831/permalink/2260099967897541/"
  },
  {
    "nama": "Raffialasfani",
    "platform": "Facebook Grup",
    "kebutuhan": "Sedang mencari pekerjaan, siap bantu-bantu",
    "tanggal": "2026-10-28",
    "link": "https://www.facebook.com/groups/681127098887684/permalink/3009188812748156/"
  },
  {
    "nama": "Wahyu Tika",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja dua orang Sukoharjo, lama menganggur",
    "tanggal": "2026-10-25",
    "link": "https://www.facebook.com/groups/1607732032936086/permalink/2979825112393431/"
  },
  {
    "nama": "Andry Eka",
    "platform": "Facebook Grup",
    "kebutuhan": "Laki-laki 20 tahun Sukoharjo, terbuka pekerjaan apa pun",
    "tanggal": "2026-10-20",
    "link": "https://www.facebook.com/groups/953491774717767/permalink/29130356049937962/"
  },
  {
    "nama": "Iyan To",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja untuk diri dan istri, asal Sukoharjo, siap merantau",
    "tanggal": "2026-10-17",
    "link": "https://www.facebook.com/groups/766138288365196/permalink/1419435183035500/"
  },
  {
    "nama": "Dian Putra",
    "platform": "Facebook Grup",
    "kebutuhan": "Siap part-time sore–malam Solo Raya",
    "tanggal": "2026-10-15",
    "link": "https://www.facebook.com/groups/953491774717767/permalink/29060148403625394/"
  },
  {
    "nama": "ndun @anggunnvtsrr",
    "platform": "Threads",
    "kebutuhan": "Minta info loker Surakarta/Solo/Sukoharjo sambil kuliah",
    "tanggal": "2026-07-28",
    "link": "https://www.threads.com/@anggunnvtsrr/post/DbVfuq-lJ89"
  },
  {
    "nama": "Wahyu Qurainy",
    "platform": "Facebook Grup LOKER SUKOHARJO",
    "kebutuhan": "Mau kerja, tanya lowongan cocok",
    "tanggal": "2026-05-20",
    "link": "https://www.facebook.com/groups/284756840602098/permalink/1004784698599305/"
  },
  {
    "nama": "Rio Gunawan O",
    "platform": "Facebook Grup LOKER SOLO RAYA",
    "kebutuhan": "Usia 51, mendesak butuh kerja apa saja",
    "tanggal": "2026-04-30",
    "link": "https://www.facebook.com/groups/1728330814074925/permalink/4267791873462127/"
  },
  {
    "nama": "Adrian Syah",
    "platform": "Facebook Grup LOKER SOLO RAYA",
    "kebutuhan": "Lulusan SMA usia 20, cari lowongan",
    "tanggal": "2026-04-30",
    "link": "https://www.facebook.com/groups/1728330814074925/permalink/4267771466797501/"
  },
  {
    "nama": "Citraa",
    "platform": "Facebook Grup LOWONGAN KERJA SOLO",
    "kebutuhan": "Butuh info loker parttime Solo untuk pelajar",
    "tanggal": "2026-04-28",
    "link": "https://www.facebook.com/groups/574381142159689/permalink/797942923136842/"
  },
  {
    "nama": "Farhan @nahraf._",
    "platform": "Threads",
    "kebutuhan": "Open freelance fotografer & photo editor Solo–Jogja",
    "tanggal": "2026-01-19",
    "link": "https://www.threads.com/@nahraf._/post/DTsSF2tkqmF"
  },
  {
    "nama": "Nela",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari info part-time, perempuan area Gawok/Sukoharjo/Kartasura",
    "tanggal": "2026-12-13",
    "link": "https://www.facebook.com/groups/657630304739426/permalink/2634522173716886/"
  },
  {
    "nama": "Dirgha Fitryana",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info loker Semarang yang bisa langsung kerja",
    "tanggal": "2026-12-13",
    "link": "https://www.facebook.com/groups/482531688766420/permalink/3451700305182862/"
  },
  {
    "nama": "Cha Kono Kare",
    "platform": "Facebook Grup InfoLokerJawaTengah",
    "kebutuhan": "Minta info loker lulusan SD, siap berangkat, utamakan ada mess",
    "tanggal": "2026-12-12",
    "link": "https://www.facebook.com/groups/InfoLokerJawaTengah/permalink/30428021116785366/"
  },
  {
    "nama": "Novian Lembiz",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari part-time sore-malam Solo, usia 18, pengalaman stand teh",
    "tanggal": "2026-12-11",
    "link": "https://www.facebook.com/groups/lowongansoloupdate/permalink/30249143578011239/"
  },
  {
    "nama": "Jengkarti",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info loker kerja sore pulang malam area Solo Baru",
    "tanggal": "2026-12-11",
    "link": "https://www.facebook.com/groups/953491774717767/permalink/29828718590101701/"
  },
  {
    "nama": "Krisna Biru",
    "platform": "Facebook Grup",
    "kebutuhan": "Nyari kerjaan modal KTP/KK, terakhir kerja toko/serabutan, area Semarang Timur/Tengah",
    "tanggal": "2026-12-11",
    "link": "https://www.facebook.com/groups/730921247899142/permalink/1887422358915686/"
  },
  {
    "nama": "hitode @karberariaria",
    "platform": "Threads",
    "kebutuhan": "Open jasa konten bisnis/sosmed mulai Rp49rb, kolaborasi Solo Raya WFH/onsite",
    "tanggal": "2026-12-11",
    "link": "https://www.threads.com/@karberariaria/post/DgyhwfYAeQZ"
  },
  {
    "nama": "Akila Wulandari",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari loker perempuan menikah ART/bersih-bersih/warung makan PP area Karangpandan-Matesih",
    "tanggal": "2026-12-09",
    "link": "https://www.facebook.com/groups/5921415811263790/permalink/40531799816465281/"
  },
  {
    "nama": "Abdillah Oke",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja harian/serabutan area Semarang, punya SIM A dan C",
    "tanggal": "2026-12-09",
    "link": "https://www.facebook.com/groups/388234802114534/permalink/2240972263507436/"
  },
  {
    "nama": "Andra Kurnia",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja Semarang utamakan ada mess, pengalaman kuliner",
    "tanggal": "2026-12-09",
    "link": "https://www.facebook.com/groups/482531688766420/permalink/3446271535725739/"
  },
  {
    "nama": "Adila @adilawijayamajid",
    "platform": "Threads",
    "kebutuhan": "Adezia MUA open freelance/sub-job makeup area Solo/Purwokerto/Semarang/Jogja",
    "tanggal": "2026-12-09",
    "link": "https://www.threads.com/@adilawijayamajid/post/Dguuigbk1W5"
  },
  {
    "nama": "she @galeryamri_",
    "platform": "Threads",
    "kebutuhan": "Tawarkan diri asisten harian proyek/dokumentasi HP area Solo, fee fleksibel",
    "tanggal": "2026-12-09",
    "link": "https://www.threads.com/@galeryamri_/post/Dgt0dfkFnH5"
  },
  {
    "nama": "Hari",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja, pengalaman bengkel bubut 6 tahun dan sopir truk box L300 2 tahun",
    "tanggal": "2026-12-08",
    "link": "https://www.facebook.com/groups/1728330814074925/permalink/4514271055480873/"
  },
  {
    "nama": "Alfian",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari loker usia 37 khusus perempuan selain jahit",
    "tanggal": "2026-12-07",
    "link": "https://www.facebook.com/groups/953491774717767/permalink/29778783608428533/"
  },
  {
    "nama": "Rian Syah",
    "platform": "Facebook Grup",
    "kebutuhan": "Siap jadi helper/kenek, siap berangkat ke mana saja",
    "tanggal": "2026-12-06",
    "link": "https://www.facebook.com/groups/576267509487568/permalink/2692150547899243/"
  },
  {
    "nama": "zii @rifaiizi08",
    "platform": "Threads",
    "kebutuhan": "Cari part-time/freelance sekitar UNS Solo",
    "tanggal": "2026-12-04",
    "link": "https://www.threads.com/@rifaiizi08/post/DgiPx1lnyOp"
  },
  {
    "nama": "Gabriel Angela",
    "platform": "Facebook Grup",
    "kebutuhan": "Mahasiswa PKL cari part-time fleksibel ikut shift PKL area Karanganyar/Solo untuk penghasilan tambahan",
    "tanggal": "2026-12-03",
    "link": "https://www.facebook.com/groups/657630304739426/permalink/2623024318200005/"
  },
  {
    "nama": "Agus Sentanu",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja satpam malam Solo Raya, usia 50, SIM A aktif",
    "tanggal": "2026-12-02",
    "link": "https://www.facebook.com/groups/953491774717767/permalink/29717041361269425/"
  },
  {
    "nama": "Putri Tunggal",
    "platform": "Facebook Grup",
    "kebutuhan": "Usia 52 cari kerja langsung ke pemilik usaha, pengalaman di Jawa Tengah",
    "tanggal": "2026-11-25",
    "link": "https://www.facebook.com/groups/494024992205442/permalink/1884902183117709/"
  },
  {
    "nama": "Diah Ayu Sri Lhestari",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja semi-skilled area Karanganyar",
    "tanggal": "2026-11-14",
    "link": "https://www.facebook.com/groups/784107606242258/permalink/1861213901864951/"
  },
  {
    "nama": "Dewi Rachmawati",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info loker Kebakkramat Karanganyar untuk laki-laki, part-time jam 17.00 ke atas",
    "tanggal": "2026-11-11",
    "link": "https://www.facebook.com/groups/1503892906997513/permalink/2110190449701086/"
  },
  {
    "nama": "Memet Toretto",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari part-time sore-malam mulai 16.00 area Masaran/Karanganyar/Solo Utara",
    "tanggal": "2026-11-01",
    "link": "https://www.facebook.com/groups/768910387109265/permalink/2000192310647727/"
  },
  {
    "nama": "Cici Cici",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info loker Klaten untuk perempuan fresh graduate manajemen",
    "tanggal": "2026-12-07",
    "link": "https://www.facebook.com/groups/1595582487418672/permalink/4475412046102354/"
  },
  {
    "nama": "Kolis Majid",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info loker area Boyolali kota yang ada mess",
    "tanggal": "2026-12-12",
    "link": "https://www.facebook.com/groups/542265534523859/permalink/1507668537983549/"
  },
  {
    "nama": "Bagus Terate",
    "platform": "Facebook Grup",
    "kebutuhan": "Menawarkan diri jadi kenek, siap berangkat, target area Solo Utara",
    "tanggal": "2026-11-22",
    "link": "https://www.facebook.com/groups/6425337684227089/permalink/29263606899973510/"
  },
  {
    "nama": "Iza Reza",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info part-time jualan minuman/makanan area Klaten tengah–utara",
    "tanggal": "2026-11-22",
    "link": "https://www.facebook.com/groups/908693149860900/permalink/1925836864813185/"
  },
  {
    "nama": "Kang Colek Senggol Bebas",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info loker Boyolali untuk laki-laki, mendesak, utamakan ada mess",
    "tanggal": "2026-11-11",
    "link": "https://www.facebook.com/groups/934259215718664/permalink/1138977701913480/"
  },
  {
    "nama": "Bejo Janiyah",
    "platform": "Facebook Grup",
    "kebutuhan": "Sedang menganggur, cari kerja tukang/serabutan area Boyolali",
    "tanggal": "2026-11-04",
    "link": "https://www.facebook.com/groups/bangunanjepara/permalink/2003534790630995/"
  },
  {
    "nama": "Fajar",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info loker, pengalaman helper AC, pabrik roti, dan pabrik plastik",
    "tanggal": "2026-11-04",
    "link": "https://www.facebook.com/groups/621085287948011/permalink/29321639957465828/"
  },
  {
    "nama": "Disinii Sayaa",
    "platform": "Facebook Grup",
    "kebutuhan": "Laki-laki Boyolali cari kerja di luar pabrik, pengalaman kandang ayam dan sopir",
    "tanggal": "2026-11-01",
    "link": "https://www.facebook.com/groups/688877139027563/permalink/1795440601704539/"
  },
  {
    "nama": "Migut",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info part-time area Klaten Utara",
    "tanggal": "2026-10-25",
    "link": "https://www.facebook.com/groups/1474460172957473/permalink/2471792439890903/"
  },
  {
    "nama": "Spong Rob",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari part-time Sabtu–Minggu siang sampai malam area Klaten",
    "tanggal": "2026-09-10",
    "link": "https://www.facebook.com/groups/908693149860900/permalink/1861380774592128/"
  },
  {
    "nama": "Bara Sho",
    "platform": "Facebook Grup",
    "kebutuhan": "Laki-laki 33 tahun cari pekerjaan area Boyolali kota",
    "tanggal": "2026-07-25",
    "link": "https://www.facebook.com/groups/443239854778730/permalink/916758674093510/"
  },
  {
    "nama": "Stya Janeta",
    "platform": "Facebook Grup",
    "kebutuhan": "Siap kerja apa saja area Boyolali biar dekat, minta japri",
    "tanggal": "2026-07-20",
    "link": "https://www.facebook.com/groups/1190441531796092/permalink/2211253383048230/"
  },
  {
    "nama": "Casmiprott Casmi",
    "platform": "Facebook Grup",
    "kebutuhan": "Perantau dari Tegal cari loker area Boyolali setelah keluar dari PT",
    "tanggal": "2026-07-15",
    "link": "https://www.facebook.com/groups/619593757320530/permalink/1027143913232177/"
  },
  {
    "nama": "Kalila Zea @fabiaan_biaan",
    "platform": "Threads",
    "kebutuhan": "Cari part-time mulai 18.00 sampai malam area Karanganyar/Solo Kota",
    "tanggal": "2026-12-13",
    "link": "https://www.threads.com/@fabiaan_biaan/post/Dg5BAP8n-r9"
  },
  {
    "nama": "htammsniez @dimasariel29",
    "platform": "Threads",
    "kebutuhan": "Menawarkan tenaga part-time area Solo dan sekitarnya, lagi butuh banget, minta DM",
    "tanggal": "2026-12-09",
    "link": "https://www.threads.com/@dimasariel29/post/Dgu9_zImItB"
  },
  {
    "nama": "@bluestory_zaa",
    "platform": "Threads",
    "kebutuhan": "Cari freelance/part-time area Sukoharjo sekitar UIN RMS, mendesak",
    "tanggal": "2026-12-07",
    "link": "https://www.threads.com/@bluestory_zaa/post/DgpPa9OAhZr"
  },
  {
    "nama": "tirta Sahrul Widiantoro @_tirtashrul",
    "platform": "Threads",
    "kebutuhan": "Minta info part-time/freelance area Karanganyar, mendesak, terbuka kerja apa saja",
    "tanggal": "2026-12-06",
    "link": "https://www.threads.com/@_tirtashrul/post/Dgma1DMEUOd"
  },
  {
    "nama": "Wil Wil @dhewi_s123",
    "platform": "Threads",
    "kebutuhan": "Open part-time live host 2–3 jam untuk brand/online shop area Klaten",
    "tanggal": "2026-12-03",
    "link": "https://www.threads.com/@dhewi_s123/post/DgfP_cFEo83"
  },
  {
    "nama": "masssyooo @massyyooo08",
    "platform": "Threads",
    "kebutuhan": "Minta info kerja sampingan sore–malam area Klaten untuk penghasilan tambahan biaya hidup",
    "tanggal": "2026-11-22",
    "link": "https://www.threads.com/@massyyooo08/post/DgBh2FbmYwC"
  },
  {
    "nama": "jeje @pistachiojelly",
    "platform": "Threads",
    "kebutuhan": "Minta info/rekomendasi part-time sore–malam di Kota Solo",
    "tanggal": "2026-11-21",
    "link": "https://www.threads.com/@pistachiojelly/post/Df_XYtWkTOU"
  },
  {
    "nama": "Miftah @21mif_tah",
    "platform": "Threads",
    "kebutuhan": "Cari part-time khusus weekend area Klaten",
    "tanggal": "2026-11-15",
    "link": "https://www.threads.com/@21mif_tah/post/DfvyrnCCWBZ"
  },
  {
    "nama": "wddw @__ww.jjpg",
    "platform": "Threads",
    "kebutuhan": "Minta bantuan info part-time area Solo Raya",
    "tanggal": "2026-11-14",
    "link": "https://www.threads.com/@__ww.jjpg/post/Dfs_KEHDs6p"
  },
  {
    "nama": "Faizal Arif Setiawan",
    "platform": "LinkedIn",
    "kebutuhan": "Aktif mencari peluang kerja HR, terbuka penempatan seluruh Jawa Tengah",
    "tanggal": "2026-08-03",
    "link": "https://www.linkedin.com/posts/faizal-arif-setiawan-002286290_opentowork-humanresources-hr-activity-7490188046429241344-UWiA"
  },
  {
    "nama": "Eka Pratiwi Nugrahini",
    "platform": "LinkedIn",
    "kebutuhan": "Domisili Surakarta, switch career ke Virtual Assistant, #OpenToWork, remote/freelance VA",
    "tanggal": "tidak diketahui",
    "link": "https://id.linkedin.com/in/ekapratiwin"
  },
  {
    "nama": "Toriqul Huda",
    "platform": "LinkedIn",
    "kebutuhan": "Berbasis Kendal/Semarang, mencari peluang kerja konstruksi/manajemen proyek, #OpenToWork",
    "tanggal": "2026-05-12",
    "link": "https://id.linkedin.com/in/toriqul-huda"
  },
  {
    "nama": "Dhodhy Setiawan",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja sesudah kontrak pabrik habis, konteks Semarang",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/356873211165362/permalink/3420814578104528/"
  },
  {
    "nama": "anggap saja susu kedele @susukedeleee98",
    "platform": "Threads",
    "kebutuhan": "Open jasa asisten pribadi/pendamping acara Rp25rb/jam area Klaten/Jogja",
    "tanggal": "2026-12-14",
    "link": "https://www.threads.com/@susukedeleee98/post/Dg6V87yk4lD"
  },
  {
    "nama": "kayarayaplis @ubicilembuuuy_",
    "platform": "Threads",
    "kebutuhan": "Cari part-time barista area Semarang",
    "tanggal": "2026-12-11",
    "link": "https://www.threads.com/@ubicilembuuuy_/post/DgzVM_mAIjQ"
  },
  {
    "nama": "Iwan Setiawan",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja las/HPL, posisi di Semarang",
    "tanggal": "2026-12-11",
    "link": "https://www.facebook.com/groups/3033063600156572/permalink/29185730584463183/"
  },
  {
    "nama": "Angg Gaa",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja juru masak gorengan/penyetan area Solo Raya, utamakan ada mess",
    "tanggal": "2026-12-10",
    "link": "https://www.facebook.com/groups/163034915365022/permalink/1478314620503705/"
  },
  {
    "nama": "Le Lesta Lestari",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info kerja harian/mingguan 2–3x seminggu area Purwokerto, butuh untuk hidup",
    "tanggal": "2026-12-09",
    "link": "https://www.facebook.com/groups/1800570763591417/permalink/4605433159771816/"
  },
  {
    "nama": "Rian Yusnianto",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja pendamping/bawakan barang untuk bos, lok pbg",
    "tanggal": "2026-12-09",
    "link": "https://www.facebook.com/groups/565943371879534/permalink/1658441842629676/"
  },
  {
    "nama": "Oktha viana @okta_vyana",
    "platform": "Threads",
    "kebutuhan": "Kontrak habis bulan ini, pengalaman admin finance, cari kerja Kudus/Pati/Semarang",
    "tanggal": "2026-12-09",
    "link": "https://www.threads.com/@okta_vyana/post/DgtssEjkmyJ"
  },
  {
    "nama": "Al II",
    "platform": "Facebook Grup InfoLokerJawaTengah",
    "kebutuhan": "Minta info loker Semarang, modal KTP dan SIM A",
    "tanggal": "2026-12-09",
    "link": "https://www.facebook.com/groups/InfoLokerJawaTengah/permalink/30394232363497575/"
  },
  {
    "nama": "Gerrybontang Ganzz",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta bantuan info kerja area Purwokerto/Purbalingga",
    "tanggal": "2026-12-08",
    "link": "https://www.facebook.com/groups/667025781553179/permalink/1673769937545420/"
  },
  {
    "nama": "Sri Wahyuningsih",
    "platform": "Facebook Grup",
    "kebutuhan": "Perempuan 33 tahun cari kerja Semarang Tengah dan sekitarnya",
    "tanggal": "2026-12-04",
    "link": "https://www.facebook.com/groups/388234802114534/permalink/2234902770781052/"
  },
  {
    "nama": "Dhevi Veronica",
    "platform": "Facebook Grup",
    "kebutuhan": "Di Semarang, aktif cari kerja, siap kerja kasar dan berangkat ke mana saja",
    "tanggal": "2026-12-03",
    "link": "https://www.facebook.com/groups/410091184203714/permalink/1611861834026637/"
  },
  {
    "nama": "Ahmad Nur Syifa",
    "platform": "Facebook Grup",
    "kebutuhan": "Usia 22, pengalaman pabrik rak piring, mendesak cari kerja Purwokerto",
    "tanggal": "2026-12-03",
    "link": "https://www.facebook.com/groups/1146221226760752/permalink/1956008502448683/"
  },
  {
    "nama": "Siiguds Joko Lelono",
    "platform": "Facebook Grup",
    "kebutuhan": "Menawarkan diri jadi sopir Solo Raya, punya SIM B1 umum",
    "tanggal": "2026-12-01",
    "link": "https://www.facebook.com/groups/473263333083393/permalink/2501629296913443/"
  },
  {
    "nama": "Wahyu Arap",
    "platform": "Facebook Grup",
    "kebutuhan": "Laki-laki 27 tahun lulusan SMK Purwokerto, pengalaman kenek bangunan, cari kerja",
    "tanggal": "2026-12-01",
    "link": "https://www.facebook.com/groups/2184157648534893/permalink/4643974562553177/"
  },
  {
    "nama": "Eko Setiawan @eko.stiawn",
    "platform": "Threads",
    "kebutuhan": "Open freelance branding, desain grafis, dan kelola sosmed, tag lokasi Semarang",
    "tanggal": "2026-11-24",
    "link": "https://www.threads.com/@eko.stiawn/post/DgIUZbJkoZt"
  },
  {
    "nama": "Wiro Sableng",
    "platform": "Facebook Grup",
    "kebutuhan": "Dua orang siap kerja kasar/laden, posisi Solo kota",
    "tanggal": "2026-11-20",
    "link": "https://www.facebook.com/groups/6425337684227089/permalink/29237063315961202/"
  },
  {
    "nama": "Nafis Jaya Nafis",
    "platform": "Facebook Grup",
    "kebutuhan": "Siap kerja, khusus area Kudus",
    "tanggal": "2026-11-15",
    "link": "https://www.facebook.com/groups/303242431535450/permalink/1665665251959821/"
  },
  {
    "nama": "Ukyy",
    "platform": "Facebook Grup",
    "kebutuhan": "Usia 19 cari kerja Sokaraja–Purwokerto, pengalaman helper warung bakso, maunya berangkat pagi pulang sore",
    "tanggal": "2026-10-14",
    "link": "https://www.facebook.com/groups/537927804320181/permalink/1855840515862230/"
  },
  {
    "nama": "gie @monolougief",
    "platform": "X",
    "kebutuhan": "Semarang, sulit mencari kerjaan tambahan untuk mengisi waktu luang",
    "tanggal": "2026-12-14",
    "link": "https://x.com/monolougief/status/2132334436779966830"
  },
  {
    "nama": "Melody @tealblues5",
    "platform": "X",
    "kebutuhan": "Boyolali, butuh kerjaan admin rekap/packing",
    "tanggal": "2026-12-13",
    "link": "https://x.com/tealblues5/status/2132110478197575816"
  },
  {
    "nama": "nessa @promiesue",
    "platform": "X",
    "kebutuhan": "Mencari info part time di Solo/Surakarta",
    "tanggal": "2026-12-09",
    "link": "https://x.com/promiesue/status/2130607886057488522"
  },
  {
    "nama": "mel @abcdumel",
    "platform": "X",
    "kebutuhan": "Solo, mencari freelance/penghasilan tambahan remote dari HP (label Parody account, verifikasi dulu)",
    "tanggal": "2026-11-17",
    "link": "https://x.com/abcdumel/status/2121840639477600264"
  },
  {
    "nama": "Je @jeennyx",
    "platform": "X",
    "kebutuhan": "Semarang, mencari info freelance",
    "tanggal": "2026-10-07",
    "link": "https://x.com/jeennyx/status/2105519775823368442"
  },
  {
    "nama": "grey @skyzierr",
    "platform": "X",
    "kebutuhan": "Mencari part-time Solo/freelance sore, belum berpengalaman",
    "tanggal": "2026-08-12",
    "link": "https://x.com/skyzierr/status/2087420000613118424"
  },
  {
    "nama": "Fafa @esthernyaa",
    "platform": "X",
    "kebutuhan": "Mencari kerja area Solo/Jogja/Semarang/Wonosobo",
    "tanggal": "2026-08-10",
    "link": "https://x.com/esthernyaa/status/2086808275924963731"
  },
  {
    "nama": "Jivex @Gxelion",
    "platform": "X",
    "kebutuhan": "Mencari info part-time Solo Raya",
    "tanggal": "2026-08-02",
    "link": "https://x.com/Gxelion/status/2083921888494203152"
  },
  {
    "nama": "Nac @tanpanada__",
    "platform": "X",
    "kebutuhan": "Mencari part-time/freelance Solo setelah 18.00",
    "tanggal": "2026-07-27",
    "link": "https://x.com/tanpanada__/status/2081733796316201176"
  },
  {
    "nama": "Neli @bluestillness25",
    "platform": "X",
    "kebutuhan": "Mencari kerja area Joglo gaji di atas UMR Solo",
    "tanggal": "2026-07-06",
    "link": "https://x.com/bluestillness25/status/2074137863462244472"
  },
  {
    "nama": "Rara Aulia Putri Hapsari @raraalph_",
    "platform": "Threads",
    "kebutuhan": "Kontrak pelatih SMA di Solo berakhir akhir tahun, cari info freelance; mahasiswa akhir Farmasi, bisa Word/Excel/PPT/desain sederhana/konten/talent",
    "tanggal": "2026-12-14",
    "link": "https://www.threads.com/@raraalph_/post/Dg7wytpBMtf"
  },
  {
    "nama": "@xxalnm_",
    "platform": "Threads",
    "kebutuhan": "Siap part-time area Solo, pengalaman waiter",
    "tanggal": "2026-12-14",
    "link": "https://www.threads.com/@xxalnm_/post/Dg6y6S6gF7S"
  },
  {
    "nama": "Jojo Zee",
    "platform": "Facebook Grup",
    "kebutuhan": "Siap kerja harian/part-time Solo, pengalaman waiter sekitar 1 tahun",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/1408618003018893/permalink/2291942838019734/"
  },
  {
    "nama": "Remon S",
    "platform": "Facebook Grup",
    "kebutuhan": "Mencarikan kerja untuk laki-laki 19 tahun area Magelang, siap kerja apa saja/sales/koperasi, tanpa ijazah, siap merantau bila ada mess",
    "tanggal": "2026-12-13",
    "link": "https://www.facebook.com/groups/1521096361471151/permalink/4610984752482281/"
  },
  {
    "nama": "Pak Chom",
    "platform": "Facebook Grup",
    "kebutuhan": "Siap jadi marketing freelance untuk usaha yang butuh tenaga pemasaran wilayah Solo Raya, untuk tambahan pemasukan",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/2276530662441078/permalink/29498326153168161/"
  },
  {
    "nama": "Abdul Wahid Khusnul Wafa",
    "platform": "Facebook Grup",
    "kebutuhan": "Butuh kerjaan sekitar Kudus sebagai kuli kenek, siap merantau ke Jepara/Semarang",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/bangunankudus/permalink/2933021593747075/"
  },
  {
    "nama": "@alyaforyyou",
    "platform": "Threads",
    "kebutuhan": "Cari kerja part-time selama liburan sekolah 2 minggu, area Solo",
    "tanggal": "2026-12-14",
    "link": "https://www.threads.com/@alyaforyyou/post/Dg6hRdDEVYO"
  },
  {
    "nama": "@snrhmlg",
    "platform": "Threads",
    "kebutuhan": "Minta info part-time untuk mengisi libur kuliah, area Solo",
    "tanggal": "2026-12-14",
    "link": "https://www.threads.com/@snrhmlg/post/Dg61dFpk-1U"
  },
  {
    "nama": "Ady Ady @adynata817",
    "platform": "Threads",
    "kebutuhan": "Mendesak butuh kerjaan area Solo, minta diberi kerjaan",
    "tanggal": "2026-12-15",
    "link": "https://www.threads.com/@adynata817/post/Dg85RnEluQU"
  },
  {
    "nama": "Al Bert",
    "platform": "Facebook Grup",
    "kebutuhan": "Laki-laki 20 tahun lulusan SMK, pengalaman perusahaan di Cikarang, cari kerja/part-time/sampingan area Purwokerto",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/206267212889305/permalink/3580730405442952/"
  },
  {
    "nama": "Keysa Khumaira",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari part-time area Solo jam 09.00–15.00, pengalaman cat sitter",
    "tanggal": "2026-12-13",
    "link": "https://www.facebook.com/groups/644646845207420/permalink/1155816177423815/"
  },
  {
    "nama": "Erris Nor Diyana",
    "platform": "Facebook Grup",
    "kebutuhan": "Siap kerja kasar harian, area Solo Raya",
    "tanggal": "2026-12-15",
    "link": "https://www.facebook.com/groups/1771942336467289/permalink/4642856339375860/"
  },
  {
    "nama": "Tomang Angin",
    "platform": "Facebook Grup",
    "kebutuhan": "Minta info loker Sukoharjo/Karanganyar, tanpa KTP, pendidikan SMP",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/478191849698996/permalink/2426554228196072/"
  },
  {
    "nama": "roseadore @jeqqyyy",
    "platform": "Threads",
    "kebutuhan": "Warga Solo, open freelance personal assistant, pengalaman Event Organizer, bisa take content/edit video/sosmed",
    "tanggal": "2026-12-15",
    "link": "https://www.threads.com/@jeqqyyy/post/Dg9tFzpkjDr"
  },
  {
    "nama": "Sego Gurih",
    "platform": "Facebook Grup",
    "kebutuhan": "Lama menganggur, skill laden, lokasi Mojosongo Solo, siap berangkat besok",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/1607732032936086/permalink/3044797349229540/"
  },
  {
    "nama": "Surya All Xxl",
    "platform": "Facebook Grup",
    "kebutuhan": "Usia 40-an ijazah SMK, pengalaman pabrik/jualan/driver/cuci mobil, cari kerja ada mess (grup loker Boyolali)",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/542265534523859/permalink/1509878177762585/"
  },
  {
    "nama": "Bayu",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja upah harian modal KTP, area Ngaliyan Semarang",
    "tanggal": "2026-12-15",
    "link": "https://www.facebook.com/groups/702012421628762/permalink/1705717537924907/"
  },
  {
    "nama": "Yusuf Irawan",
    "platform": "Facebook Grup",
    "kebutuhan": "Memposting CV lulusan SMP, pengalaman pedagang dan driver distributor, alamat PasirMuncang Purwokerto Barat",
    "tanggal": "2026-12-15",
    "link": "https://www.facebook.com/groups/1800570763591417/permalink/4614103458904786/"
  },
  {
    "nama": "Dhika Satya Anggita Putra",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja sales motoris/kurir/driver, punya SIM B1, konteks Klaten",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/3133368400308056/permalink/4480110992300450/"
  },
  {
    "nama": "Agus Priono",
    "platform": "Facebook Grup",
    "kebutuhan": "Usia 38, pengalaman gudang, cari kerja area Purwokerto",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/1800570763591417/permalink/4612497859065346/"
  },
  {
    "nama": "Diplomats Click",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja area Solo, saat ini buruh/karyawan",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/1607732032936086/permalink/3044570552585553/"
  },
  {
    "nama": "Sugirin Susilo",
    "platform": "Facebook Grup",
    "kebutuhan": "Siap kerja bangunan/tukang/mandor area Semarang, rumah Meranggen",
    "tanggal": "2026-12-14",
    "link": "https://www.facebook.com/groups/2086062311804586/permalink/2642504382827040/"
  },
  {
    "nama": "Johan Yusuf Ardian",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja gudang gaji sekitar Rp2,8jt, fleksibel soal mess (grup lowongansoloupdate)",
    "tanggal": "2026-12-13",
    "link": "https://www.facebook.com/groups/lowongansoloupdate/permalink/30272866625638934/"
  },
  {
    "nama": "Aziist Djokam",
    "platform": "Facebook Grup",
    "kebutuhan": "Laki-laki 23 tahun pengalaman server rumah makan/penjaga toko/driver online, cari kerja Solo ada mess",
    "tanggal": "2026-12-13",
    "link": "https://www.facebook.com/groups/lowongansoloupdate/permalink/30271917345733862/"
  },
  {
    "nama": "Mahdaleni @_dumpith",
    "platform": "Threads",
    "kebutuhan": "Open freelance kelola konten untuk Solo/Jogja, 25 konten Rp1,5jt, bisa remote dari rumah",
    "tanggal": "2026-12-15",
    "link": "https://www.threads.com/@_dumpith/post/Dg-IK31EoSO"
  },
  {
    "nama": "Baihaqi Romadhon @baihaqiromadhon",
    "platform": "Threads",
    "kebutuhan": "Sedang menganggur, cari part-time harian/bulanan area Purwokerto sampai Februari, pengalaman buruh pabrik Suzuki, painter di Jepang, dan maintenance resto",
    "tanggal": "2026-12-16",
    "link": "https://www.threads.com/@baihaqiromadhon/post/Dg_tfWpji-F"
  },
  {
    "nama": "Sity Ropiah",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerjaan proyek area Solo, tukang finishing",
    "tanggal": "2026-12-15",
    "link": "https://www.facebook.com/groups/1607732032936086/permalink/3045571495818792/"
  },
  {
    "nama": "Bang Asep",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari part-time sore–malam area Sukoharjo",
    "tanggal": "2026-12-15",
    "link": "https://www.facebook.com/groups/953491774717767/permalink/29873035862336640/"
  },
  {
    "nama": "Andreyansyah Ndrey",
    "platform": "Facebook Grup",
    "kebutuhan": "Menawarkan diri jadi sopir truk area Solo Raya, siap rute luar kota",
    "tanggal": "2026-12-15",
    "link": "https://www.facebook.com/groups/1248709091862259/permalink/29486545300985260/"
  },
  {
    "nama": "Nariyem Nariyem",
    "platform": "Facebook Grup",
    "kebutuhan": "Usia 56 cari kerja apa saja area selatan Solo, bisa menyetir",
    "tanggal": "2026-12-15",
    "link": "https://www.facebook.com/groups/478191849698996/permalink/2427522424765919/"
  },
  {
    "nama": "Ical Muhammad",
    "platform": "Facebook Grup",
    "kebutuhan": "Cari kerja tukang martabak area Tegal/Pemalang/Brebes/Pekalongan",
    "tanggal": "2026-12-15",
    "link": "https://www.facebook.com/groups/167645970607418/permalink/2137257386979590/"
  }
];
