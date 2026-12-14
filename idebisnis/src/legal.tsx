import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

/* Halaman legal Ide Bisnis by KasirSolo (PT Mesin Kasir Solo):
   Syarat & Ketentuan (#syarat), Kebijakan Refund (#refund), dan
   Kebijakan Privasi (#privasi). Isi mengikuti produk yang benar-benar
   berjalan: blueprint digital, pembayaran manual QRIS/transfer +
   upload bukti, akses sesudah verifikasi admin, lisensi bundle
   mengikuti ketentuan masing-masing aplikasi, Akun Kasol WA + PIN,
   afiliasi generik semua produk/jasa KasirSolo dengan penghasilan
   terakumulasi di portal mitra, dan refund yang ditinjau per kasus
   tanpa klaim persetujuan final. Struktur halamannya mengikuti
   struktur legal bersama KasirSolo/mitra.
   Kontak WhatsApp admin dibaca dari pengaturan yang sama dengan
   tombol konfirmasi pembayaran (api.getPaymentMethods) — nomor
   tidak hardcode di halaman ini. */

export type LegalPageId = "syarat" | "refund" | "privasi";

export const LEGAL_PAGES: { id: LegalPageId; label: string }[] = [
  { id: "syarat", label: "Syarat & Ketentuan" },
  { id: "refund", label: "Kebijakan Refund" },
  { id: "privasi", label: "Kebijakan Privasi" },
];

interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /* true bila daftar poin dibaca sebelum paragraf penutupnya. */
  bulletsFirst?: boolean;
}

const LEGAL_EFFECTIVE_DATE = "13 Desember 2026";

const LEGAL_CONTENT: Record<
  LegalPageId,
  { title: string; intro: string; sections: LegalSection[] }
> = {
  syarat: {
    title: "Syarat & Ketentuan",
    intro:
      "Syarat & Ketentuan ini berlaku untuk penggunaan Ide Bisnis by KasirSolo, layanan blueprint bisnis digital dari PT Mesin Kasir Solo, termasuk program afiliasi/referral KasirSolo yang terhubung dengan akunmu. Dengan membuat akun, membuat pesanan, atau menggunakan layanan ini, kamu menyetujui ketentuan di bawah ini.",
    sections: [
      {
        heading: "1. Produk yang dijual",
        paragraphs: [
          "Ide Bisnis by KasirSolo menjual produk digital berupa blueprint bisnis: materi bab belajar di web, checklist dan worksheet, serta Kalkulator Untung untuk menghitung estimasi modal, HPP, margin, dan titik balik modal (BEP). Blueprint adalah sistem panduan menjalankan bisnis — materi menjelaskan urutannya, dokumennya menjadi alat kerjanya.",
          "Bab awal tiap blueprint dapat dibaca sebagai preview gratis. Bab dan fitur selebihnya terbuka sesuai paket yang kamu beli dan sesudah pembayaran terverifikasi. Layanan ini juga menyediakan Asisten Ide Bisnis di semua halaman dan Mentor Kasol di halaman belajar untuk membantu memilih blueprint dan memahami materi; keduanya dipakai sesudah masuk Akun Kasol dengan kuota pertanyaan per akun, dan jawabannya adalah bantuan penjelasan, bukan jaminan hasil usaha.",
        ],
        bullets: [
          "Blueprint Saja: materi bab, checklist, dan worksheet blueprint tersebut di web.",
          "Blueprint + Aplikasi: isi Blueprint Saja ditambah aplikasi bundle yang sesuai dengan jenis usahanya, untuk operasional usaha tersebut.",
          "Blueprint + Aplikasi + Template: isi paket sebelumnya ditambah perpustakaan dokumen Template SOP khusus blueprint tersebut, termasuk fitur menyesuaikan isi dokumen sebagai salinan versi sendiri.",
        ],
      },
      {
        heading: "2. Akun Kasol",
        paragraphs: [
          "Layanan ini memakai Akun Kasol, yaitu akun yang sama dengan aplikasi KasirSolo lain, dengan nomor WhatsApp dan PIN 6 digit. Satu Akun Kasol dapat dipakai masuk ke aplikasi KasirSolo lain; hak akses di tiap aplikasi mengikuti pembelian dan peran akunmu di aplikasi tersebut.",
          "Kamu bertanggung jawab atas keamanan akunmu, termasuk menjaga PIN dan tidak membagikannya ke orang lain. Semua aktivitas yang terjadi lewat akunmu dianggap dilakukan olehmu. Bila kamu merasa akunmu dipakai orang lain tanpa izin, segera hubungi admin lewat WhatsApp.",
        ],
      },
      {
        heading: "3. Pemesanan dan pembayaran manual",
        paragraphs: [
          "Pesanan dibuat lebih dulu di checkout atas Akun Kasolmu. Pembayaran dilakukan secara manual lewat QRIS atau transfer bank ke tujuan pembayaran yang ditampilkan saat checkout — tidak ada pembayaran otomatis yang langsung membuka akses. Sesudah membayar, upload bukti bayar di halaman Blueprint Saya; bukti dapat diupload menyusul sesudah pesanan dibuat, dan pesanan tanpa bukti bayar tetap berstatus menunggu. Kamu juga dapat mengonfirmasi pembayaran ke admin lewat tombol WhatsApp yang tersedia di halaman tersebut.",
          "Harga yang berlaku untuk pesananmu adalah harga yang tercatat pada pesanan saat checkout, termasuk potongan kode promo atau kode referral yang tercatat pada pesanan itu bila dipakai. Total pembayaran ditambah kode unik 3 digit yang ditentukan saat pesanan dibuat dan harus dibayar persis sesuai nominal yang tampil; nilai kode unik tersebut dikembalikan ke saldo akunmu sesudah pembayaran terverifikasi, dan dibalik bila pesanan yang sudah terverifikasi kemudian dibatalkan atau direfund. Akses belajar dan fitur paket dibuka sesudah admin memverifikasi pembayaranmu secara manual; kami tidak menjanjikan batas waktu verifikasi tertentu, dan status pesananmu dapat dipantau di Blueprint Saya. Bila bukti bayar tidak terbaca, tidak sesuai nominal, atau tidak dapat dipastikan berasal dari pembayaranmu, admin dapat meminta bukti ulang atau menolak pesanan tersebut.",
        ],
      },
      {
        heading: "4. Lisensi aplikasi bundle",
        paragraphs: [
          "Paket yang menyertakan aplikasi bundle memberi hak memakai aplikasi tersebut sesuai ketentuan lisensi dan aktivasi masing-masing aplikasi. Ketentuan tiap aplikasi dapat berbeda, dan ketentuan aplikasi itulah yang berlaku untuk pemakaian aplikasinya.",
          "Data produk, menu, stok, dan data operasional lain di aplikasi bundle kamu isi sendiri di aplikasi tersebut. Template SOP di web adalah dokumen panduan operasional, bukan data yang terisi otomatis ke aplikasi.",
        ],
      },
      {
        heading: "5. Hak pakai materi dan dokumen",
        paragraphs: [
          "Materi blueprint, checklist, worksheet, dan dokumen Template SOP diberikan untuk dipakai oleh pemilik akun bagi usahanya sendiri. Kamu tidak boleh membagikan, menjual ulang, mengunggah ulang, atau menyebarluaskan materi dan dokumen tersebut, baik sebagian maupun seluruhnya, kepada pihak lain, termasuk dengan membagikan akunmu.",
          "Salinan dokumen Template SOP yang kamu sesuaikan sendiri adalah versi milikmu untuk keperluan usahamu sendiri, dan tersimpan mengikuti akunmu. Dokumen aslinya tetap milik PT Mesin Kasir Solo dan tidak berubah oleh salinanmu.",
        ],
      },
      {
        heading: "6. Program afiliasi dan referral",
        paragraphs: [
          "Program afiliasi/referral KasirSolo berlaku umum untuk produk dan jasa KasirSolo, bukan hanya blueprint Ide Bisnis. Bila seseorang membeli produk atau jasa KasirSolo yang ikut program ini dengan memakai kode atau tautan referralmu dan pembayarannya terverifikasi, kamu dapat memperoleh fee/komisi dalam rupiah sesuai ketentuan program yang berlaku — penghasilan mitra dinyatakan dalam rupiah, bukan poin.",
          "Pembeli yang memakai kode referral memperoleh diskon 5% untuk pembelian pertamanya, selama kodenya aktif dan bukan kode miliknya sendiri. Untuk mitra, tingkatan (tier) fee dihitung per bulan kalender dari item terverifikasi bulan itu — Bronze 1–10 item 8%, Silver 11–50 item 10%, Gold 51 item ke atas 15% — persen tier final berlaku ke semua item bulan tersebut, tier dihitung ulang tiap bulan, dan fee dibatasi maksimal Rp300.000 per item. Pengguna biasa yang belum menjadi mitra memperoleh fee 8% tetap dengan batas per item yang sama.",
          "Semua penghasilan afiliasi/referralmu terakumulasi di portal mitra KasirSolo, dan pencairannya diajukan dari portal mitra tersebut, bukan dari halaman Ide Bisnis, bila sudah mencapai minimal Rp100.000 — maksimal tanggal 7 bulan berikutnya untuk mitra dan tanggal 14 bulan berikutnya untuk pengguna biasa. Item yang verifikasinya baru selesai sesudah bulan berjalan berakhir dihitung pada bulan verifikasinya selesai.",
          "Tautan berbagi yang kamu buat saat masuk dengan Akun Kasol membawa kode referralmu; tautan yang dibagikan tanpa masuk adalah tautan biasa tanpa kode. Kamu tidak boleh memakai kode referralmu sendiri untuk pembelianmu, merekayasa penjualan, atau membagikan kode dengan cara yang menyesatkan. Fee dari penjualan yang kemudian dibatalkan atau dananya dikembalikan dapat dibatalkan atau disesuaikan mengikuti hasil akhir penjualan tersebut.",
        ],
      },
      {
        heading: "7. Estimasi bukan jaminan hasil",
        paragraphs: [
          "Angka modal, margin, BEP, balik modal, dan contoh hitungan lain di katalog, materi, worksheet, Kalkulator Untung, serta jawaban Asisten Ide Bisnis dan Mentor Kasol adalah estimasi awal untuk membantumu merencanakan usaha. Angka dan jawaban tersebut bukan janji atau jaminan hasil usaha. Hasil usahamu bergantung pada lokasi, harga bahan, cara menjalankan usaha, dan kondisi pasar di tempatmu, dan keputusan usaha tetap menjadi tanggung jawabmu.",
        ],
      },
      {
        heading: "8. Perubahan harga dan layanan",
        paragraphs: [
          "Harga paket, isi blueprint, dan fitur layanan dapat berubah dari waktu ke waktu. Perubahan harga tidak mengubah harga pesanan yang sudah tercatat. Perubahan penting pada layanan atau ketentuan ini akan diumumkan di web ini, dan tanggal berlaku di halaman ini diperbarui.",
        ],
      },
      {
        heading: "9. Penghentian akses",
        paragraphs: [
          "Kami dapat membatasi atau menghentikan akses akun yang menyalahgunakan layanan, misalnya membagikan atau menjual ulang materi, memakai bukti bayar palsu, menyalahgunakan program afiliasi/referral, membagikan akun untuk dipakai bersama di luar ketentuan, atau mengganggu keamanan sistem. Penghentian karena penyalahgunaan tidak menghapus kewajiban pembayaran yang sudah timbul.",
        ],
      },
      {
        heading: "10. Ketentuan lain",
        paragraphs: [
          "Bila ada bagian dari ketentuan ini yang tidak dapat diberlakukan, bagian lainnya tetap berlaku. Pertanyaan tentang ketentuan ini dapat disampaikan ke admin lewat WhatsApp dari tombol konfirmasi di halaman Blueprint Saya.",
        ],
      },
    ],
  },
  refund: {
    title: "Kebijakan Refund",
    intro:
      "Kebijakan ini menjelaskan keadaan apa saja yang dapat diajukan untuk pengembalian dana Ide Bisnis by KasirSolo (PT Mesin Kasir Solo) dan cara mengajukannya. Setiap pengajuan ditinjau per kasus berdasarkan catatan pesanan, bukti bayar, dan status aksesmu.",
    sections: [
      {
        heading: "1. Prinsip dasar",
        paragraphs: [
          "Produk yang dijual adalah produk digital dengan pembayaran manual dan verifikasi admin. Sesudah pembayaran terverifikasi dan akses blueprint atau fitur paketmu terbuka, pembayaran pada dasarnya tidak dapat dikembalikan, karena materi dan dokumennya sudah dapat kamu baca dan gunakan.",
          "Karena itu, manfaatkan preview gratis bab awal dan baca isi paket di halaman detail sebelum membayar, supaya paket yang kamu pilih memang sesuai kebutuhan usahamu. Perubahan pikiran sesudah akses terbuka pada dasarnya bukan alasan pengembalian dana.",
        ],
      },
      {
        heading: "2. Keadaan yang dapat diajukan untuk ditinjau",
        bullets: [
          "Pembayaran dobel atau kelebihan bayar untuk pesanan yang sama.",
          "Pesanan sudah terverifikasi tetapi aksesnya gagal dibuka, dan masalahnya tidak teratasi sesudah kamu melaporkannya ke admin.",
          "Kesalahan penagihan dari pihak kami, misalnya nominal yang tercatat tidak sesuai harga paket yang kamu pilih saat checkout.",
          "Pembayaran sudah masuk tetapi pesanan belum terverifikasi dan aksesnya belum dibuka, dengan alasan yang dapat diperiksa dari catatan pesanan dan bukti bayarmu.",
        ],
        bulletsFirst: true,
        paragraphs: [
          "Daftar di atas adalah keadaan yang dapat kamu ajukan untuk ditinjau, bukan jaminan bahwa setiap pengajuan akan disetujui. Hasilnya mengikuti pemeriksaan kasusmu.",
        ],
      },
      {
        heading: "3. Cara mengajukan",
        paragraphs: [
          "Ajukan lewat WhatsApp admin dengan menyebutkan kode pesananmu dan melampirkan bukti pembayaran. Kode pesanan dapat kamu lihat di halaman Blueprint Saya. Ajukan sesegera mungkin sesudah kamu menyadari masalahnya supaya catatan pembayaranmu mudah diperiksa; pengajuan yang datang belakangan tetap dapat disampaikan dan akan ditinjau per kasus berdasarkan catatan yang tersedia.",
        ],
      },
      {
        heading: "4. Pemeriksaan per kasus dan pengembalian dana",
        paragraphs: [
          "Admin akan memeriksa pesanan, bukti bayar, dan status aksesmu, lalu menyampaikan hasil peninjauan kasusmu lewat WhatsApp. Halaman ini bukan persetujuan final atas pengajuan tertentu — keputusan untuk kasusmu mengikuti hasil pemeriksaan tersebut, dan bila pengajuan tidak dapat disetujui, alasannya akan disampaikan apa adanya.",
          "Bila pengajuanmu disetujui, dana dikembalikan ke rekening atau e-wallet asal pembayaran bila memungkinkan, atau ke tujuan lain yang disepakati denganmu. Bila pengembalian menimbulkan biaya transfer antarbank atau biaya layanan pembayaran lain, admin akan menyampaikan besarnya apa adanya sebelum pengembalian diproses, karena biaya tersebut dapat mengurangi nominal yang kamu terima.",
          "Pengembalian dana untuk pesanan yang aksesnya dibatalkan berarti akses blueprint dan fitur paket dari pesanan tersebut ikut ditutup. Fee afiliasi/referral yang terhubung dengan pesanan yang dananya dikembalikan juga dapat dibatalkan atau disesuaikan.",
        ],
      },
    ],
  },
  privasi: {
    title: "Kebijakan Privasi",
    intro:
      "Kebijakan ini menjelaskan data apa yang dikumpulkan Ide Bisnis by KasirSolo (PT Mesin Kasir Solo), untuk apa data itu dipakai, dan hakmu atas data tersebut.",
    sections: [
      {
        heading: "1. Data yang dikumpulkan",
        bullets: [
          "Data akun: nama dan nomor WhatsApp yang kamu daftarkan sebagai Akun Kasol.",
          "Data pesanan: blueprint dan paket yang dipilih, nominal, metode pembayaran, kode promo bila dipakai, catatan, kode referral bila diisi, serta status verifikasinya.",
          "Bukti bayar: gambar bukti pembayaran yang kamu upload.",
          "Data belajar: progress checklist, isian worksheet, dan salinan dokumen Template SOP yang kamu sesuaikan.",
          "Data afiliasi/referral: kode referralmu, penjualan produk atau jasa KasirSolo yang terhubung dengan kodemu dan status verifikasinya, serta catatan fee/komisi dan pencairannya di portal mitra.",
          "Data Asisten dan Mentor: pertanyaan yang kamu kirim ke Asisten Ide Bisnis di halaman mana pun beserta konteks halaman dan katalog publiknya, dan pertanyaan ke Mentor Kasol di halaman belajar beserta konteks bab dan isian worksheet yang relevan untuk menjawabnya. Isi pertanyaan dan jawaban tidak disimpan sebagai riwayat; yang dicatat hanya hitungan pemakaian kuota.",
          "Data di perangkatmu: pilihan tema terang/gelap, sesi masuk, pilihan blueprint yang dibandingkan, dan isian personalisasi dokumen (nama usaha, nomor WA, alamat, jam operasional) yang tersimpan di penyimpanan lokal browser perangkatmu.",
          "Sinyal keamanan perangkat: ID perangkat acak yang dibuat web ini di browsermu dan alamat IP koneksimu, dipakai dalam bentuk hash (bukan bentuk aslinya) untuk pencegahan penyalahgunaan referral, misalnya fee referral ke akun sendiri. Sinyal ini disimpan maksimal 180 hari.",
        ],
      },
      {
        heading: "2. Tujuan pemakaian data",
        bullets: [
          "Membuat dan mengamankan akunmu, serta membuka akses sesuai paket yang terverifikasi.",
          "Memproses pesanan dan memverifikasi pembayaran manualmu.",
          "Menyimpan progress belajar, worksheet, dan salinan dokumenmu supaya mengikuti akunmu antarperangkat.",
          "Menjawab pertanyaanmu lewat Asisten Ide Bisnis berdasarkan halaman dan katalog yang sedang kamu lihat, dan lewat Mentor Kasol berdasarkan materi bab yang sedang kamu pelajari, termasuk menyusun saran isian worksheet dan draf SOP yang kamu minta.",
          "Menghitung fee/komisi afiliasi/referralmu dari penjualan terverifikasi, mengakumulasikannya di portal mitra, dan memproses pencairannya dari portal tersebut.",
          "Menghubungi kamu terkait pesanan atau akunmu, misalnya lewat WhatsApp bila kamu mengonfirmasi pembayaran atau mengajukan pertanyaan.",
          "Menjaga keamanan layanan, mencegah penyalahgunaan referral (ID perangkat dan IP dalam bentuk hash, disimpan maksimal 180 hari), dan menyelesaikan perselisihan terkait pesanan.",
        ],
        bulletsFirst: true,
        paragraphs: ["Data pribadimu tidak dijual kepada pihak lain."],
      },
      {
        heading: "3. Bukti bayar",
        paragraphs: [
          "Bukti bayar yang kamu upload bersifat privat. Bukti tersebut hanya dipakai untuk verifikasi pembayaran oleh admin, tidak dipublikasikan, dan hanya dapat dibuka oleh pemilik pesanan dan admin yang memverifikasi. Bukti bayar disimpan selama diperlukan untuk verifikasi dan penyelesaian perselisihan terkait pesanan tersebut.",
        ],
      },
      {
        heading: "4. Pihak yang memproses data",
        paragraphs: [
          "Untuk menjalankan layanan ini, data diproses memakai layanan pihak ketiga secukupnya: penyedia basis data dan penyimpanan privat untuk akun dan bukti bayarmu, penyedia hosting untuk web ini, WhatsApp (Meta) bila kamu menghubungi admin atau mengonfirmasi pembayaran lewat WhatsApp, serta penyedia layanan AI khusus untuk menjawab pertanyaan Asisten Ide Bisnis dan Mentor Kasol yang kamu kirim. Pembayaran QRIS dan transfer bank diproses oleh bank atau penyedia pembayaran yang kamu pakai. Data afiliasi/referral dan penghasilanmu juga diproses di portal mitra KasirSolo, tempat penghasilan itu terakumulasi dan dicairkan.",
          "Jangan menulis PIN, kata sandi, nomor rekening, atau data sensitif lain ke Asisten Ide Bisnis atau Mentor Kasol — keduanya tidak pernah membutuhkannya.",
          "Pihak-pihak tersebut memproses data hanya untuk menjalankan layanan di atas, sesuai ketentuan masing-masing.",
        ],
      },
      {
        heading: "5. Keamanan akun",
        paragraphs: [
          "Masuk ke layanan ini memakai nomor WhatsApp dan PIN Akun Kasol. PIN tidak disimpan sebagai teks biasa oleh website ini dan tidak pernah ditampilkan kembali. Jangan bagikan PIN-mu kepada siapa pun, termasuk yang mengaku admin — admin tidak akan meminta PIN-mu.",
          "Akses ke data pesanan, progress, worksheet, dan salinan dokumen dibatasi untuk akun pemiliknya. Bukti bayar dibuka lewat tautan privat berumur pendek, bukan tautan publik.",
        ],
      },
      {
        heading: "6. Cookie dan penyimpanan lokal",
        paragraphs: [
          "Web ini tidak memakai cookie iklan atau pelacakan. Browser perangkatmu menyimpan data lokal yang diperlukan untuk fungsi web, seperti sesi masuk (di penyimpanan lokal dan cookie fungsional perangkat ini, supaya kamu tidak perlu masuk lagi setiap membuka halaman), pilihan tema, pilihan perbandingan blueprint, dan personalisasi dokumen. Menghapus data browser akan mengeluarkanmu dari sesi di perangkat itu dan mengosongkan pilihan lokal tersebut, tanpa menghapus data akunmu.",
        ],
      },
      {
        heading: "7. Hakmu atas data",
        paragraphs: [
          "Kamu dapat meminta koreksi data akunmu yang keliru, atau meminta penghapusan data pribadimu, lewat WhatsApp admin. Demi keamanan, admin akan memastikan permintaan itu benar berasal dari pemilik akun. Data transaksi yang wajib disimpan untuk pembukuan atau penyelesaian perselisihan dapat dipertahankan seperlunya sesuai kewajiban tersebut, dan penghapusan akun berarti akses belajar dari akun itu ikut berakhir.",
        ],
      },
      {
        heading: "8. Perubahan kebijakan",
        paragraphs: [
          "Kebijakan ini dapat diperbarui mengikuti perubahan layanan. Versi yang berlaku adalah yang tampil di halaman ini, dengan tanggal berlaku di bawah judulnya.",
        ],
      },
    ],
  },
};

export function LegalPage({
  page,
  onBack,
  onNavigate,
}: {
  page: LegalPageId;
  onBack: () => void;
  onNavigate: (page: LegalPageId) => void;
}) {
  const content = LEGAL_CONTENT[page];
  /* Nomor WhatsApp admin dari pengaturan yang sama dengan tombol
     konfirmasi pembayaran — tidak hardcode. Bila belum terbaca,
     halaman tetap memberi arahan tanpa mengarang nomor. */
  const paymentMethods = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.getPaymentMethods({}),
    staleTime: 60_000,
  });
  const adminWhatsapp = paymentMethods.data?.adminWhatsapp ?? null;
  const waText =
    page === "refund"
      ? "Halo admin KasirSolo, saya mau mengajukan refund Ide Bisnis. Kode pesanan saya: "
      : page === "privasi"
        ? "Halo admin KasirSolo, saya mau bertanya soal data pribadi saya di Ide Bisnis."
        : "Halo admin KasirSolo, saya mau bertanya soal Syarat & Ketentuan Ide Bisnis.";

  return (
    <div className="section legal-page">
      <button type="button" className="back-link" onClick={onBack}>
        ← Kembali
      </button>
      <p className="legal-eyebrow">Ide Bisnis by KasirSolo · PT Mesin Kasir Solo</p>
      <h2 className="legal-title">{content.title}</h2>
      <p className="legal-effective">Berlaku sejak {LEGAL_EFFECTIVE_DATE}</p>
      <p className="legal-intro">{content.intro}</p>

      {content.sections.map((section) => (
        <section key={section.heading} className="legal-section">
          <h3>{section.heading}</h3>
          {(() => {
            const paragraphs = (section.paragraphs ?? []).map((paragraph) => (
              <p key={paragraph.slice(0, 48)}>{paragraph}</p>
            ));
            const bullets = section.bullets ? (
              <ul key="bullets">
                {section.bullets.map((bullet) => (
                  <li key={bullet.slice(0, 48)}>{bullet}</li>
                ))}
              </ul>
            ) : null;
            return section.bulletsFirst
              ? [bullets, ...paragraphs]
              : [...paragraphs, bullets];
          })()}
        </section>
      ))}

      <section className="legal-section legal-contact">
        <h3>Hubungi admin</h3>
        {adminWhatsapp ? (
          <p>
            Pertanyaan
            {page === "refund"
              ? " dan pengajuan refund"
              : page === "privasi"
                ? " serta permintaan koreksi atau penghapusan data"
                : ""}{" "}
            dapat disampaikan ke admin lewat{" "}
            <a
              href={`https://wa.me/${adminWhatsapp}?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp admin
            </a>
            {page === "refund"
              ? ", dengan menyebutkan kode pesanan dan melampirkan bukti pembayaran."
              : "."}
          </p>
        ) : (
          <p>
            Hubungi admin lewat tombol konfirmasi WhatsApp di halaman
            Blueprint Saya
            {page === "refund"
              ? ", dengan menyebutkan kode pesanan dan melampirkan bukti pembayaran."
              : "."}
          </p>
        )}
      </section>

      <nav className="legal-nav" aria-label="Halaman legal lain">
        {LEGAL_PAGES.filter((item) => item.id !== page).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
