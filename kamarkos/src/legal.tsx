// Dokumen legal KamarKos (Syarat & Ketentuan, Kebijakan Privasi,
// Kebijakan Refund). Isinya persis teks yang disiapkan pemilik di
// ~/workspace/goals/kamarkos-kos-management-app/files/legal-kamarkos.md
// (berlaku 13 Desember 2026, PT Mesin Kasir Solo); catatan internal
// "disiapkan lokal / belum dipublikasikan" di berkas itu bukan isi
// dokumen dan tidak ditampilkan ke pengguna. Tautan legal membuka
// modal berisi dokumennya langsung di aplikasi — bukan tautan mati.
// Isi kanonis nantinya dikumpulkan di repo Control dan KamarKos
// mengacu ke sana; sampai itu ada, teks di sini dijaga sama persis
// dengan draf lokal di atas, jangan diubah menyimpang sendiri.
// Satu pengecualian atas arahan pemilik 2026-12-13 (skema kode
// referral/promo/diskon): klausul kode di 1.3 ditambahkan di sini dan
// perlu ikut digabung ke kanonis Control. Angka fee/tier/pencairan
// mitra urusan portal mitra, sengaja tidak ditulis di dokumen ini.
// QA putaran 1 (22 Des 2026): teks saldo/topup/penghuni/AI dibuat jujur
// soal bagian yang sedang disiapkan dan belum aktif (mesin potong
// otomatis, verifikasi isi saldo, ikatan penghuni ke kamar, Asisten
// AI) — tarif Rp300/hari/kamar terisi dan tenggang 7 hari tidak
// berubah. Perubahan kejujuran ini juga perlu ikut digabung ke
// kanonis Control supaya dokumen di sana tidak menjanjikan lebih.
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, FileText, ReceiptText, ShieldCheck, type LucideIcon } from "lucide-react";
import { GhostBtn, Segmented, Sheet, SheetActions } from "./ui";
// Satu sumber angka tarif/pilihan isi saldo: konstanta model.ts yang
// sama dengan yang dipakai modal saldo — legal tidak menulis ulang
// angkanya sendiri (QA-27). model.ts tidak mengimpor legal, jadi
// tidak ada sirkular.
import { PILIHAN_ISI_SALDO, TARIF_HARIAN_PER_KAMAR, rp } from "./model";

export type LegalDocId = "syarat" | "privasi" | "refund";

interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

interface LegalDoc {
  id: LegalDocId;
  title: string;
  shortLabel: string;
  ringkasan: string;
  icon: LucideIcon;
  sections: LegalSection[];
}

const LEGAL_META = "Berlaku mulai 13 Desember 2026 · PT Mesin Kasir Solo · Kontak: admin Kasir Solo";
const LEGAL_PENUTUP = "Kontak untuk semua dokumen ini: admin Kasir Solo. PIN Anda tidak pernah kami minta lewat chat.";

const LEGAL_DOCS: LegalDoc[] = [
  {
    id: "syarat",
    title: "Syarat & Ketentuan",
    shortLabel: "Syarat",
    ringkasan: "Aturan pakai KamarKos dan saldo langganan",
    icon: FileText,
    sections: [
      {
        heading: "1.1 Tentang KamarKos",
        paragraphs: [
          "KamarKos adalah aplikasi pengelolaan kos dari PT Mesin Kasir Solo untuk pemilik kos, penjaga yang ditunjuk pemilik, dan penghuni yang terikat kamarnya. Penghuni masuk dengan Akun Kasol yang nomor WhatsApp-nya sama dengan catatan penghuni dari pemilik (atau akun yang sudah terikat kamarnya); sesudah terikat, penghuni hanya melihat tagihan, bukti bayar, komplain, meteran, dan rincian deposit kamarnya sendiri — bukan data penghuni lain atau keuangan pemilik. Nomor yang belum terikat kamar tidak membuka data kos mana pun; hubungi pemilik kos untuk memastikan nomor Anda tercatat.",
        ],
      },
      {
        heading: "1.2 Akun Kasol",
        bullets: [
          "Satu Akun Kasol (nomor WhatsApp + PIN 6 digit) bisa masuk ke semua aplikasi ekosistem Kasir Solo. Peran di KamarKos (Pemilik/Penjaga/Penghuni) menentukan akses di aplikasi ini: konfirmasi bukti pembayaran, biaya perbaikan, koreksi meteran tercatat, dan refund deposit khusus Pemilik; Penjaga mencatat tunai, tiket, dan meteran baru; Penghuni hanya kamarnya sendiri.",
          "Lisensi dan saldo KamarKos menempel pada Akun Kasol, bukan pada perangkat. Tidak ada batasan jumlah perangkat: Anda dapat masuk dengan akun yang sama di perangkat lain dan memakai saldo yang sama. Perangkat yang memakai akun dapat tercatat/terpantau untuk keamanan dan pemantauan layanan, tetapi pencatatan itu tidak membatasi atau memblokir jumlah perangkat.",
          "Nama pada Akun Kasol adalah nama lengkap orangnya, bukan nama usaha. Nama usaha/kos diisi di profil masing-masing aplikasi.",
          "Jaga PIN Anda. Admin Kasir Solo tidak pernah meminta PIN lewat chat, telepon, atau email. Semua tindakan dari akun Anda dianggap tindakan Anda.",
          "Pemilik bertanggung jawab atas penjaga yang ia tambahkan, termasuk data yang dicatat penjaga atas namanya.",
        ],
      },
      {
        heading: "1.3 Saldo langganan",
        bullets: [
          `KamarKos memakai saldo langganan rupiah: isi saldo ${PILIHAN_ISI_SALDO.map((n) => rp(n)).join(", ")}, atau nominal lain yang tersedia.`,
          `Tarif KamarKos ${rp(TARIF_HARIAN_PER_KAMAR)} per hari per kamar terisi (setara ${rp(TARIF_HARIAN_PER_KAMAR * 30)} per kamar per bulan); kamar kosong tidak dihitung, dan jumlah kamar terisi dihitung dari data kamar di aplikasi. Pemotongan saldo otomatis setiap hari sedang disiapkan dan belum aktif sampai dinyatakan aktif di aplikasi — selama belum aktif, saldo Anda tidak terpotong otomatis.`,
          "Tarif dapat berubah; perubahan diumumkan sebelum berlaku dan tidak berlaku surut untuk saldo yang sudah terpotong.",
          "Isi saldo dibayar manual (QRIS/transfer) dan pengajuannya tercatat sebagai menunggu verifikasi. Verifikasi pembayaran dan penambahan saldo sedang disiapkan dan belum aktif sampai dinyatakan aktif di aplikasi, jadi pengajuan yang terkirim belum berarti saldo sudah bertambah. Simpan bukti pembayaran Anda.",
          "Kode referral/promo/diskon dimasukkan lewat satu kolom kode di modal isi saldo, sebelum pembayaran. Kode yang dinyatakan valid memberi diskon 5% untuk pembelian isi saldo pertama; diskon memotong nominal yang Anda bayar, sedangkan saldo yang masuk tetap nominal isi saldo penuh. Diskon hanya berlaku bila sudah terkonfirmasi pada pembayaran Anda, bukan dari sekadar memasukkan kode.",
          "Bila Anda membuka KamarKos dari link undangan berkode, kode pengundang tersimpan otomatis selama 30 hari sejak link terakhir dibuka (link berkode yang lebih baru menggantikan yang lama) dan terisi otomatis pada kolom kode isi saldo; kode itu tampil sebagai chip kode pengundang yang dapat Anda ganti atau hapus kapan pun, dan sesudah 30 hari kode tersimpan hilang sendiri. Kode Anda sendiri tidak dapat dipakai untuk pembelian Anda. Bila kode promo dan kode pengundang keduanya dapat dipakai, Anda memilih sendiri yang dipakai: promo saja, kode pengundang saja, atau keduanya bertumpuk.",
          "Sesudah pemotongan otomatis aktif, bila saldo habis ada masa tenggang 7 hari dengan fitur penuh; sesudah tenggang itu fitur berbayar dapat dibatasi sampai saldo diisi kembali. Data Anda tidak dikunci dan tidak dihapus karena saldo habis, dan kekurangan saldo bukan utang.",
        ],
      },
      {
        heading: "1.4 Data yang Anda masukkan",
        bullets: [
          "Anda bertanggung jawab atas kebenaran data kos, kamar, penghuni, tagihan, dan pembayaran yang Anda masukkan.",
          "Masukkan data penghuni (nama, nomor WhatsApp, foto komplain, dan sejenisnya) hanya bila Anda berhak mengelolanya untuk keperluan kos. Jangan memasukkan data orang lain untuk tujuan di luar pengelolaan kos.",
          "Uang sewa penghuni dibayar langsung ke pemilik kos. KamarKos tidak menampung, meneruskan, atau menjamin uang sewa penghuni.",
        ],
      },
      {
        heading: "1.5 WhatsApp semi-otomatis",
        paragraphs: [
          "Pengingat dan pesan ke penghuni disiapkan aplikasi, tetapi Anda yang menekan kirim dari WhatsApp Anda sendiri. Anda bertanggung jawab atas isi pesan dan nomor tujuan. Jangan memakai fitur ini untuk spam atau pesan yang melanggar hukum.",
        ],
      },
      {
        heading: "1.6 Asisten AI (opsional)",
        paragraphs: [
          "Asisten AI sedang disiapkan dan belum aktif sampai dinyatakan aktif di aplikasi; memasang API key saja belum membuat aplikasi membaca bukti pembayaran atau foto meteran untuk Anda. Sesudah aktif, fitur AI memakai API key milik Anda sendiri dan gambar/dokumen yang Anda kirim untuk dibaca AI diteruskan ke penyedia AI pilihan Anda sesuai ketentuan penyedia itu. Jangan kirim dokumen identitas penghuni ke layanan AI gratis. Hasil bacaan AI tetap perlu Anda periksa sebelum dinyatakan lunas.",
        ],
      },
      {
        heading: "1.7 Batasan tanggung jawab",
        paragraphs: [
          "KamarKos adalah alat bantu pencatatan. Keputusan soal tagihan, keterlambatan, pengembalian deposit, dan hubungan pemilik–penghuni tetap tanggung jawab pemilik kos. PT Mesin Kasir Solo tidak bertanggung jawab atas kerugian akibat data yang salah dimasukkan, PIN yang bocor, atau pembayaran penghuni ke pihak yang salah.",
        ],
      },
      {
        heading: "1.8 Perubahan dan penghentian",
        paragraphs: [
          "Syarat ini dapat diperbarui; versi terbaru berlaku sejak diumumkan. Akun yang disalahgunakan (penipuan, spam, mengganggu layanan) dapat dibatasi atau dihentikan.",
        ],
      },
    ],
  },
  {
    id: "privasi",
    title: "Kebijakan Privasi",
    shortLabel: "Privasi",
    ringkasan: "Data yang disimpan dan hak kamu",
    icon: ShieldCheck,
    sections: [
      {
        heading: "2.1 Data yang kami simpan",
        bullets: [
          "Data Akun Kasol: nama lengkap, nomor WhatsApp, dan peran Anda di KamarKos.",
          "Data profil kos: nama kos, wilayah, alamat, nama pemilik dan nomor WhatsApp dari Akun Kasol.",
          "Data operasional kos yang Anda masukkan: kamar, penghuni, sewa, tagihan, pembayaran, meteran, komplain beserta fotonya, pengeluaran, dan catatan aktivitas.",
          "Bukti pembayaran isi saldo yang Anda unggah.",
          "Data perangkat yang memakai akun (mis. kode perangkat, jenis perangkat, browser, sistem operasi, dan waktu terakhir terlihat) untuk keamanan dan pemantauan layanan. Pencatatan perangkat ini tidak membatasi atau memblokir jumlah perangkat yang dapat memakai akun Anda.",
          "API key AI Anda disimpan terenkripsi dan hanya ditampilkan 4 karakter terakhir; tidak ikut ekspor/backup.",
        ],
      },
      {
        heading: "2.2 Untuk apa data dipakai",
        paragraphs: [
          "Data dipakai untuk menjalankan KamarKos: menampilkan data kos Anda, menghitung tagihan dan — sesudah dinyatakan aktif di aplikasi — potongan saldo serta verifikasi pembayaran isi saldo, menyinkronkan data antarperangkat Anda, memantau perangkat yang memakai akun Anda (tanpa membatasi atau memblokir jumlahnya), dan membantu admin menyelesaikan kendala yang Anda laporkan.",
        ],
      },
      {
        heading: "2.3 Data tidak dijual",
        paragraphs: [
          "Data Anda tidak dijual. Data hanya dibagikan bila: (a) Anda sendiri yang mengirimnya, misalnya pesan WhatsApp ke penghuni; (b) diperlukan penyedia layanan yang menjalankan KamarKos (mis. penyimpanan cloud) sebatas menjalankan layanan; (c) diwajibkan hukum.",
        ],
      },
      {
        heading: "2.4 Data penghuni",
        paragraphs: [
          "Data penghuni dimasukkan dan dikendalikan pemilik kos. Penghuni yang ingin melihat, memperbaiki, atau menghapus datanya dapat menghubungi pemilik kosnya, atau admin Kasir Solo bila pemilik tidak dapat dihubungi.",
        ],
      },
      {
        heading: "2.5 Keamanan",
        paragraphs: [
          "PIN tidak pernah diminta lewat chat. Akses data dibatasi per akun pemilik; penjaga hanya melihat data kos pemilik yang menunjuknya. Meski begitu, tidak ada sistem yang 100% aman — jaga HP dan PIN Anda, dan segera hubungi admin Kasir Solo bila akun terasa dipakai orang lain.",
        ],
      },
      {
        heading: "2.6 Hak Anda",
        paragraphs: [
          "Anda dapat meminta salinan data kos Anda (fitur backup/ekspor), memperbaiki data, dan meminta penghapusan akun beserta datanya lewat admin Kasir Solo. Penghapusan dapat ditunda untuk data yang wajib disimpan menurut hukum atau untuk menyelesaikan pembayaran yang belum tuntas.",
        ],
      },
    ],
  },
  {
    id: "refund",
    title: "Kebijakan Refund",
    shortLabel: "Refund",
    ringkasan: "Aturan pengembalian sisa saldo",
    icon: ReceiptText,
    sections: [
      {
        heading: "3.1 Isi saldo",
        bullets: [
          "Sesudah pemotongan otomatis aktif, saldo yang sudah terpotong untuk hari berjalan tidak dapat dikembalikan, karena layanan hari itu sudah dipakai.",
          "Sisa saldo yang belum terpotong dapat diminta kembali bila: pembayaran terverifikasi tetapi saldo tidak masuk; terjadi pembayaran ganda; atau layanan berhenti permanen dari pihak kami.",
          "Permintaan refund diajukan ke admin Kasir Solo dengan bukti pembayaran. Refund yang disetujui dikembalikan ke rekening/e-wallet asal pembayaran, paling lambat 14 hari kerja sesudah disetujui.",
        ],
      },
      {
        heading: "3.2 Yang tidak dapat direfund",
        bullets: [
          "Saldo yang habis terpotong sesuai jumlah kamar terisi yang Anda catat sendiri, sesudah pemotongan otomatis dinyatakan aktif di aplikasi.",
          "Kesalahan nominal yang Anda transfer sendiri tanpa konfirmasi admin, bila saldo sudah diterbitkan sesuai nominal itu.",
          "Uang sewa penghuni — itu urusan langsung pemilik dan penghuni, KamarKos tidak menampungnya.",
        ],
      },
      {
        heading: "3.3 Saldo dan penutupan akun",
        paragraphs: [
          "Bila Anda menutup akun, sisa saldo yang belum terpotong dapat diminta kembali mengikuti aturan 3.1. Saldo tidak dapat dipindahkan ke akun orang lain.",
        ],
      },
    ],
  },
];

function legalDoc(id: LegalDocId): LegalDoc {
  const found = LEGAL_DOCS.find((d) => d.id === id);
  if (!found) throw new Error(`Dokumen legal tidak dikenal: ${id}`);
  return found;
}

/** Modal dokumen legal: isi lengkap satu dokumen, bisa pindah ke dua
 *  dokumen lain lewat tab di atas atau tautan di bawah. Di-portal ke
 *  body supaya selalu di atas modal yang menaunginya (isi saldo,
 *  Tentang & bantuan, gerbang masuk). */
function LegalSheet({ docId, onClose }: { docId: LegalDocId; onClose: () => void }) {
  const [active, setActive] = useState<LegalDocId>(docId);
  const topRef = useRef<HTMLDivElement>(null);
  const doc = legalDoc(active);
  const switchDoc = (id: LegalDocId) => {
    setActive(id);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }));
  };
  return createPortal(
    <Sheet title={doc.title} onClose={onClose}>
      <div ref={topRef}>
        <p className="text-xs font-semibold leading-relaxed text-[var(--dim)]">{LEGAL_META}</p>
        <div className="py-3">
          <Segmented
            ariaLabel="Pilih dokumen legal"
            value={active}
            onChange={switchDoc}
            options={LEGAL_DOCS.map((d) => ({ value: d.id, label: d.shortLabel }))}
          />
        </div>
        {doc.sections.map((section) => (
          <section key={section.heading} className="pb-4">
            <h4 className="pb-1.5 text-[15px] font-extrabold leading-snug">{section.heading}</h4>
            {section.paragraphs?.map((p) => (
              <p key={p} className="pb-2 text-sm leading-relaxed text-[var(--dim)]">{p}</p>
            ))}
            {section.bullets ? (
              <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--dim)]">
                {section.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <p className="rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-[13px] font-semibold leading-relaxed">
          {LEGAL_PENUTUP}
        </p>
        <p className="pt-4 text-center text-[13px] leading-relaxed text-[var(--dim)]">
          Dokumen lain:{" "}
          {LEGAL_DOCS.filter((d) => d.id !== active).map((d, i) => (
            <span key={d.id}>
              {i > 0 ? " · " : ""}
              <button
                type="button"
                aria-label={`Baca ${d.title}`}
                onClick={() => switchDoc(d.id)}
                className="font-bold text-[var(--brand-d)] underline underline-offset-2"
              >
                {d.title}
              </button>
            </span>
          ))}
        </p>
      </div>
      <SheetActions>
        <GhostBtn onClick={onClose}>Tutup</GhostBtn>
      </SheetActions>
    </Sheet>,
    document.body,
  );
}

/** Tautan legal sebaris untuk gerbang masuk/daftar dan modal isi
 *  saldo: kalimat pengantar + tiga tautan yang membuka modalnya. */
export function LegalLinks({ lead }: { lead: string }) {
  const [open, setOpen] = useState<LegalDocId | null>(null);
  return (
    <>
      <p className="text-center text-[13px] leading-relaxed text-[var(--dim)]">
        {lead}{" "}
        {LEGAL_DOCS.map((d, i) => (
          <span key={d.id}>
            {i > 0 ? (i === LEGAL_DOCS.length - 1 ? ", dan " : ", ") : ""}
            <button
              type="button"
              aria-label={`Baca ${d.title}`}
              onClick={() => setOpen(d.id)}
              className="py-1 font-bold text-[var(--brand-d)] underline underline-offset-2"
            >
              {d.title}
            </button>
          </span>
        ))}
        .
      </p>
      {open ? <LegalSheet docId={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/** Baris legal berikon untuk Pengaturan (Tentang & bantuan) dan
 *  tampilan penghuni: tiap baris membuka modal dokumennya. */
export function LegalRows() {
  const [open, setOpen] = useState<LegalDocId | null>(null);
  return (
    <>
      {LEGAL_DOCS.map((d) => {
        const Icon = d.icon;
        return (
          <button
            key={d.id}
            type="button"
            className="setrow"
            aria-label={`${d.title}. ${d.ringkasan}. Ketuk untuk membaca`}
            onClick={() => setOpen(d.id)}
          >
            <span className="sic" style={{ background: "var(--brand-soft)", color: "var(--brand-d)" }}>
              <Icon size={21} />
            </span>
            <span className="tx">
              <b>{d.title}</b>
              <span>{d.ringkasan}</span>
            </span>
            <span className="chev"><ChevronRight size={20} /></span>
          </button>
        );
      })}
      {open ? <LegalSheet docId={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
