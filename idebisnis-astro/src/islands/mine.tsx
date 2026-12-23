/* Island interaktif Ide Bisnis (migrasi Astro) — logika & markup
   dipindah verbatim dari App.tsx beta (commit sumber di
   idebisnis-beta-deploy-20261212) supaya paritas auth/checkout/
   belajar/template tidak ditulis ulang. Navigasi hash lama diganti
   URL bersih lewat go() di shared.tsx. */
import {
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ProofUpload,
  bySlug,
  currentChapterNumber,
  isShown,
  packageName,
  recommendCatalogEntry,
  useCatalogEntry,
  proofPayload,
  progressPct,
  statusLabel,
  type Account,
  type Order,
  type State,
  type View,
} from "./shared";
import {
  api,
  chapterCountFor,
  chaptersFor,
  rupiah,
  templateCountFor,
  type Blueprint,
} from "./deps";
import {
  KasolLogin,
} from "./auth";
import { packageOptions } from "../lib/package";

export function proofSmartState(order: Order): {
  label: string;
  tone: "need" | "sent" | "rejected" | "done";
  aria: string;
} {
  const title = bySlug(order.blueprintSlug)?.title ?? "blueprint ini";
  if (order.status === "terverifikasi") {
    return order.proof
      ? {
          label: "Bukti terverifikasi ✓",
          tone: "done",
          aria: `Lihat detail pembayaran ${title} yang sudah terverifikasi`,
        }
      : {
          label: "Pembayaran terverifikasi ✓",
          tone: "done",
          aria: `Lihat detail pembayaran ${title} yang sudah terverifikasi`,
        };
  }
  if (order.status === "dibatalkan") {
    return {
      label: "Pesanan dibatalkan",
      tone: "rejected",
      aria: `Lihat detail pesanan ${title} yang dibatalkan`,
    };
  }
  if (order.status === "ditolak") {
    return {
      label: order.proof ? "Upload ulang bukti" : "Upload bukti bayar",
      tone: "rejected",
      aria: `Pesanan ${title} ditolak — buka konfirmasi pembayaran untuk upload bukti baru`,
    };
  }
  return order.proof
    ? {
        label: "Bukti terkirim ✓",
        tone: "sent",
        aria: `Bukti bayar ${title} sudah terkirim — lihat detail konfirmasi pembayaran`,
      }
    : {
        label: "Upload bukti bayar",
        tone: "need",
        aria: `Upload bukti bayar ${title} untuk konfirmasi pembayaran`,
      };
}

/* Chip status + satu baris status ringkas di kartu Blueprint Saya
   (rapikan layout 2026-12-12): chip di kanan judul, baris status di
   atas tombol aksi. Label mengikuti status pesanan nyata; baris
   status menyebut langkah berikutnya tanpa narasi panjang. */
export function orderChip(order: Order): {
  label: string;
  tone: "ok" | "wait" | "need" | "off";
  line: string;
} {
  if (order.status === "terverifikasi") {
    return { label: "Akses terbuka", tone: "ok", line: "Pembayaran terverifikasi." };
  }
  if (order.status === "dibatalkan") {
    return { label: "Dibatalkan", tone: "off", line: "Pesanan ini sudah dibatalkan." };
  }
  if (order.status === "ditolak") {
    return {
      label: "Ditolak",
      tone: "off",
      line: "Upload bukti baru untuk verifikasi ulang.",
    };
  }
  if (order.status === "menunggu_pembayaran") {
    return {
      label: "Menunggu pembayaran",
      tone: "need",
      line: order.proof
        ? "Bukti terkirim — menunggu verifikasi admin."
        : "Belum ada bukti bayar — upload untuk verifikasi.",
    };
  }
  return {
    label: "Menunggu verifikasi",
    tone: "wait",
    line: order.proof
      ? "Bukti terkirim — menunggu verifikasi admin."
      : "Menunggu verifikasi admin.",
  };
}

export function PaymentConfirmModal({
  order,
  accountName,
  token,
  onClose,
}: {
  order: Order;
  accountName: string;
  token: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const b = bySlug(order.blueprintSlug);
  const { entry: orderEntry } = useCatalogEntry(order.blueprintSlug);
  const blueprintTitle = b?.title ?? "Blueprint tidak ditemukan";
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const verified = order.status === "terverifikasi";
  const cancelled = order.status === "dibatalkan";
  /* Koreksi pemilik 2026-12-11: tujuan pembayaran (gambar QRIS /
     nomor rekening) tidak ditampilkan lagi di modal ini untuk metode
     apa pun — cukup metode pembayarannya saja. Tujuan pembayaran
     tampil di layar Pesanan tercatat sesudah pesanan dibuat
     (keputusan pemilik 2026-12-16; ringkasan checkout hanya
     memuat tombol pengunci metode).
     Sebagai gantinya ada tombol Konfirmasi via WhatsApp ke nomor
     admin dari kontak situs (site_content.site.whatsapp lewat aksi
     getPaymentMethods) dengan pesan terisi otomatis dari field
     pesanan yang nyata; tombol disembunyikan sesudah terverifikasi/
     dibatalkan, dan nonaktif jujur bila nomor admin belum ada. */
  const paymentMethods = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.getPaymentMethods({}),
    enabled: true,
  });
  const adminWhatsapp = paymentMethods.data?.adminWhatsapp ?? null;
  const waMessage =
    `Halo admin, saya ${accountName} sudah membayar blueprint ${blueprintTitle} ` +
    `paket ${packageName(order.package, orderEntry)}` +
    (order.amount !== null ? ` sebesar ${rupiah(order.amount)}` : "") +
    `. Kode pesanan: ${order.orderRef}. ` +
    (order.proof || saved
      ? "Bukti bayar sudah saya upload di dashboard Blueprint Saya. "
      : "Bukti bayar saya upload di dashboard Blueprint Saya. ") +
    "Mohon diverifikasi, terima kasih.";
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);
  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Pilih file bukti bayar dulu ya.");
      return api.uploadPaymentProof({
        sessionToken: token,
        orderId: order.id,
        proof: await proofPayload(file),
      });
    },
    onSuccess: () => {
      setFile(null);
      setError("");
      setSaved(true);
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Upload bukti gagal. Coba lagi."),
  });
  return (
    <div className="ws-modal-backdrop pb-safe" onClick={onClose}>
      <div
        className={`ws-modal pay-modal${!verified && !cancelled ? " has-foot" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={`Detail konfirmasi pembayaran ${blueprintTitle}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ws-modal-head">
          <span className="eyebrow">Konfirmasi pembayaran</span>
          <button
            type="button"
            className="ws-modal-close tooltip-below"
            aria-label="Tutup detail konfirmasi pembayaran"
            data-tooltip="Tutup"
            autoFocus
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <h3>{blueprintTitle}</h3>
        <div className="summary-row">
          <span>Kode pesanan</span>
          <b>{order.orderRef}</b>
        </div>
        <div className="summary-row">
          <span>Paket</span>
          <b>{packageName(order.package, orderEntry)}</b>
        </div>
        {order.promoDiscount > 0 && order.amountBeforeDiscount !== null ? (
          <>
            <div className="summary-row">
              <span>Harga sebelum diskon</span>
              <b>{rupiah(order.amountBeforeDiscount)}</b>
            </div>
            <div className="summary-row">
              <span>Potongan promo{order.promoCode ? ` · ${order.promoCode}` : ""}</span>
              <b className="promo-discount-text">−{rupiah(order.promoDiscount)}</b>
            </div>
          </>
        ) : null}
        <div className="summary-row">
          <span>Total pesanan</span>
          <b>{order.amount !== null ? rupiah(order.amount) : "Belum terkonfirmasi"}</b>
        </div>
        {order.bundleApp && (
          <div className="summary-row">
            <span>Bundle aplikasi</span>
            <b>
              {order.bundleApp} · lisensi menempel Akun Kasol, tanpa batas perangkat
              {paymentMethods.data?.appLinks?.[order.bundleApp] ? (
                <>
                  {" · "}
                  <a
                    href={paymentMethods.data.appLinks[order.bundleApp]}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Buka aplikasi ↗
                  </a>
                </>
              ) : null}
            </b>
          </div>
        )}
        <div className="summary-row">
          <span>Metode pembayaran</span>
          <b>{order.paymentMethod === "qris" ? "QRIS" : "Transfer bank"}</b>
        </div>
        <div className="summary-row">
          <span>Status</span>
          <b>{statusLabel(order.status)}</b>
        </div>
        <div className="summary-row">
          <span>Diajukan</span>
          <b>
            {new Date(order.createdAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </b>
        </div>
        <span className="field-label" style={{ marginTop: 16 }}>
          Bukti bayar
        </span>
        {verified || cancelled ? (
          order.proof ? (
            <p className="proof-status">
              {verified ? "Bukti bayar terverifikasi ✓" : "Bukti bayar tersimpan"} ·{" "}
              {order.proof.fileName}
              {order.proof.url ? (
                <>
                  {" "}·{" "}
                  <a href={order.proof.url} target="_blank" rel="noreferrer">
                    Lihat bukti
                  </a>
                </>
              ) : null}
            </p>
          ) : (
            <p className="proof-status">
              {verified
                ? "Pembayaran pesanan ini sudah terverifikasi admin."
                : "Pesanan ini sudah dibatalkan."}
            </p>
          )
        ) : (
          <>
            <ProofUpload
              id={`bukti-${order.id}`}
              file={file}
              onChange={(f) => {
                setFile(f);
                setSaved(false);
              }}
              existing={order.proof}
              compact
            />
            {order.status === "ditolak" && !file && (
              <p className="proof-note">
                Pesanan ini ditolak admin. Upload bukti bayar baru — pesanan
                kembali menunggu verifikasi sesudah bukti masuk.
              </p>
            )}
            {!order.proof && !file && order.status !== "ditolak" && (
              <p className="proof-note">
                Pesanan ini belum ada bukti bayarnya. Upload screenshot struk{" "}
                {order.paymentMethod === "qris" ? "QRIS" : "transfer"}-mu biar
                admin bisa memverifikasinya.
              </p>
            )}
              {saved && !file && (
              <p className="proof-status" role="status">
                Bukti bayar tersimpan ✓ — menunggu verifikasi admin.
              </p>
            )}
            {error && (
              <p className="alert" role="alert" style={{ marginTop: 10 }}>
                {error}
              </p>
            )}
          </>
        )}
        {!verified && !cancelled && (
          <div className="pay-modal-foot">
            {adminWhatsapp ? (
              <a
                className="btn btn-wa"
                href={`https://wa.me/${adminWhatsapp}?text=${encodeURIComponent(waMessage)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Konfirmasi pembayaran ${blueprintTitle} via WhatsApp ke admin`}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.034 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.002.547 1.998.9 3.01l-.586 2.135 2.335-.612a11.854 11.854 0 0 0 10.683 2.09h.005c6.554 0 11.89-5.336 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                </svg>
                Konfirmasi via WhatsApp
              </a>
            ) : (
              <>
                <button type="button" className="btn btn-wa" disabled>
                  Konfirmasi via WhatsApp
                </button>
                <p className="proof-note" aria-live="polite">
                  {paymentMethods.isPending
                    ? "Memuat nomor WhatsApp admin…"
                    : "Nomor WhatsApp admin belum tersedia — bukti bayarmu tetap bisa diupload di sini untuk diverifikasi admin."}
                </p>
              </>
            )}
            {/* Tanpa tombol Tutup bawah (keputusan pemilik 2026-12-12):
                menutup modal lewat × di header, ketuk latar, atau Esc.
                Footer sticky: tombol WhatsApp (dan Kirim bukti bayar
                saat ada file) selalu terlihat utuh di bawah area
                scroll modal, tidak terpotong tepi bawah. */}
            {file && (
              <button
                type="button"
                className="btn btn-deep btn-sm pay-upload-btn"
                disabled={upload.isPending}
                onClick={() => upload.mutate()}
              >
                {upload.isPending
                  ? "Mengupload…"
                  : order.proof
                    ? "Simpan bukti baru"
                    : "Kirim bukti bayar"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* Dashboard Blueprint Saya — layout port dari rombakan ruang
   pratinjau (2026-12-16): hero gradasi (sapaan + akun + kode
   referral di bawah sapaan dengan ikon salin/bagikan), panel
   "Tier bulan ini" di kanan hero, rel tab Blueprint Saya /
   Favorit / Referral & Fee + Ide pendamping, kartu grid 2 kolom
   padat, panel referral kompak. Semua angka dari server Akun
   Kasol (pesanan/progress/favorit/referral_stats); statistik yang
   belum terbaca tampil belum tersedia, tidak dikarang. */
const TIER_ROWS = [
  { tier: 1, key: "bronze", name: "Bronze", range: "1–10 item terverifikasi / bulan", pct: 8 },
  { tier: 2, key: "silver", name: "Silver", range: "11–50 item terverifikasi / bulan", pct: 10 },
  { tier: 3, key: "gold", name: "Gold", range: "51+ item terverifikasi / bulan", pct: 15 },
] as const;

function TabIcon({ paths }: { paths: ReactNode }) {
  return (
    <span className="mine-tab-icon" aria-hidden="true">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths}
      </svg>
    </span>
  );
}

function ShareIcon({ size = 17 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  );
}

/* Trio ikon 1:1 rata kanan di kartu dashboard (audit Bandingkan
   & Bagikan 2026-12-16): urutan Bandingkan–Favorit–Bagikan sama
   persis kartu beranda/katalog/detail. Bandingkan + Bagikan
   memakai atribut data-* yang sama dengan kartu publik, jadi
   logic delegasi compare.ts/card-actions.ts (tray + modal tanpa
   foto, tautan berkode referral sendiri, tercatat
   record_product_share) bekerja sekali klik di dashboard juga;
   Favorit tetap React supaya daftar favorit dashboard langsung
   segar dari server. */
function DashIconActions({
  slug,
  title,
  favorite,
  favoritePending,
  onToggleFavorite,
}: {
  slug: string;
  title: string;
  favorite: boolean;
  favoritePending: boolean;
  onToggleFavorite: () => void;
}) {
  return (
    <span className="dash-icon-actions">
      <button
        type="button"
        className="card-compare"
        aria-pressed="false"
        aria-label={`Bandingkan blueprint ${title}`}
        data-tooltip="Bandingkan"
        data-compare-toggle={slug}
        data-compare-title={title}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 3 4 7l4 4" /><path d="M4 7h16" />
          <path d="m16 21 4-4-4-4" /><path d="M20 17H4" />
        </svg>
      </button>
      <button
        type="button"
        className={`card-favorite dash-favorite${favorite ? " on" : ""}`}
        aria-pressed={favorite}
        aria-label={
          favorite
            ? `Hapus ${title} dari favorit`
            : `Tambahkan ${title} ke favorit`
        }
        disabled={favoritePending}
        onClick={onToggleFavorite}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill={favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3.4 1-4.5 2.5C10.9 4 9.3 3 7.5 3A5.5 5.5 0 0 0 2 8.5c0 2.2 1.5 4 3 5.5l7 7Z" />
        </svg>
      </button>
      <button
        type="button"
        className="card-share"
        aria-label={`Bagikan blueprint ${title}`}
        data-tooltip="Bagikan"
        data-share={slug}
        data-share-title={title}
      >
        <ShareIcon size={18} />
      </button>
    </span>
  );
}

/* Aksi kartu dashboard di dalam akordeon (keputusan Amin
   2026-12-23): tertutup default supaya kartu ringkas, klik
   "Aksi" membuka tombol-tombolnya. Satu komponen untuk kartu
   pesanan, materi gratis, favorit, dan rekomendasi. */
function DashActionsAccordion({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="dash-accordion">
      <button
        type="button"
        className="dash-accordion-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${open ? "Tutup" : "Buka"} aksi ${title}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span>Aksi</span>
        <svg
          className="dash-accordion-chevron"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <div className="dash-actions" id={panelId}>
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function Mine({
  go,
  account,
  token,
  onAuth,
  orders,
  ordersError,
  progress,
  worksheet,
  favorites,
  referral,
}: {
  go: (v: View) => void;
  account: Account | null;
  token: string;
  onAuth: (token: string) => void;
  orders: Order[];
  ordersError: string | null;
  progress: State["progress"];
  worksheet: State["worksheet"];
  favorites: State["favorites"];
  referral: State["referral"];
}) {
  const queryClient = useQueryClient();
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 60_000,
  });
  const [mineTab, setMineTab] = useState<"blueprint" | "favorit" | "referral">(
    "blueprint",
  );
  const [payOrderId, setPayOrderId] = useState<string | null>(null);
  const payOrder = orders.find((o) => o.id === payOrderId) ?? null;
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  /* URL foto profil yang gagal dimuat: avatar jatuh ke inisial
     nama, bukan gambar rusak. URL baru (foto diganti) dicoba lagi. */
  const [avatarFailedUrl, setAvatarFailedUrl] = useState("");
  const [shareNote, setShareNote] = useState("");
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const logout = useMutation({
    mutationFn: () => api.logoutAccount({ sessionToken: token }),
    onSuccess: () => {
      onAuth("");
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: () => {
      onAuth("");
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
  });
  /* Pencairan fee langsung dari dashboard ini lewat RPC Supabase
     yang sama dengan Mitra; riwayat pengajuan dibaca dari server. */
  const payouts = useQuery({
    queryKey: ["referral-payouts", token],
    queryFn: () => api.getReferralPayouts({}),
    enabled: Boolean(token),
  });
  /* Logo Kasol gerbang login dari Supabase settings.biz_logo
     (keputusan pemilik 2026-12-17); belum terbaca/gagal -> fallback
     lokal utuh, URL Supabase gagal muat -> tukar ke lokal sekali. */
  const bizLogo = useQuery({
    queryKey: ["biz-logo"],
    queryFn: () => api.getBizLogo({}),
    staleTime: 5 * 60_000,
  });
  const [logoLokal, setLogoLokal] = useState(false);
  const logoSrc =
    !logoLokal && bizLogo.data?.url ? bizLogo.data.url : "/logo-kasirsolo.png";
  const logoAlt = bizLogo.data?.alt ?? "Logo PT Mesin Kasir Solo";
  const [bankInfo, setBankInfo] = useState("");
  const [payoutNote, setPayoutNote] = useState("");
  const requestPayout = useMutation({
    mutationFn: () => api.requestReferralPayout({ bankInfo }),
    onSuccess: (result) => {
      setPayoutNote(
        `Pengajuan pencairan ${rupiah(result.amount)} tercatat. Admin memprosesnya sesuai jadwal cair ya.`,
      );
      setBankInfo("");
      queryClient.invalidateQueries({ queryKey: ["referral-payouts"] });
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (error) => {
      setPayoutNote(
        error instanceof Error
          ? error.message
          : "Pengajuan pencairan gagal. Coba lagi sebentar ya.",
      );
    },
  });
  const toggleFavorite = useMutation({
    mutationFn: (args: { slug: string; favorite: boolean }) =>
      api.toggleFavorite({
        sessionToken: token,
        blueprintSlug: args.slug,
        favorite: args.favorite,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["state"] }),
  });

  const owned = new Set(orders.map((o) => o.blueprintSlug));
  const favSet = new Set(favorites);
  const catalogEntries = catalog.data?.entries ?? [];
  const entryBySlug = new Map(catalogEntries.map((e) => [e.websiteSlug, e]));
  /* Ide pendamping dari katalog live: hanya entri tampil
     (isShown), belum dimiliki; pasangan bundle aplikasi sama
     dengan blueprint milik pertama didahulukan. Blueprint
     dimatikan tidak masuk rekomendasi. */
  const firstBundle = orders.length
    ? (entryBySlug.get(orders[0].blueprintSlug)?.bundleApp ?? "")
    : "";
  const recEntry = recommendCatalogEntry(catalogEntries, {
    ownedSlugs: owned,
    bundleApp: firstBundle,
  });
  const rec = recEntry ? bySlug(recEntry.websiteSlug) : null;
  /* Definisi bersama "materi gratis" yang sama dengan
     isMateriFreeEntry catalog-live.ts, lewat packageOptions
     lib/package.ts: paket mana pun yang membuka materi dan
     benar-benar ditawarkan gratis — Blueprint Saja, +SOP,
     atau paket 3 (hanya bila bundleApp terisi). Label
     Gratis dashboard mengikuti ini, bukan hanya paket
     Blueprint Saja. */
  const entryFree = (e: typeof recEntry | undefined) =>
    Boolean(
      isShown(e) &&
        e &&
        packageOptions(
          { bundleApp: e.bundleApp, packages: e.packages },
          { name: e.name, chapterCount: e.chapterCount ?? 0, docCount: 0 },
        ).some((o) => o.offered && o.free),
    );
  /* Akses gratis terwakili di dashboard: blueprint materi
     gratis yang belum dibeli punya kartu sendiri di tab
     Blueprint Saya (selain label di favorit/rekomendasi).
     Kartu rekomendasi tidak diduplikasi di daftar ini. */
  const freeEntries = catalogEntries.filter(
    (e, i, arr) =>
      entryFree(e) &&
      !owned.has(e.websiteSlug) &&
      e.websiteSlug !== recEntry?.websiteSlug &&
      arr.findIndex((x) => x.websiteSlug === e.websiteSlug) === i,
  );
  const recCard = rec ? (
    <article className="dash-card dash-rec">
      <div className="dash-head">
        <img className="thumb" src={rec.img} alt={rec.imgAlt} loading="lazy" draggable={false} />
        <h4>{rec.title}</h4>
        {/* Satu chip saja: judul seksi sudah "Ide pendamping",
            chip Gratis yang lebih penting bila materinya gratis
            (dua chip tumpang tindih di kartu sempit). */}
        {entryFree(recEntry) ? (
          <span className="dash-chip free">Gratis</span>
        ) : (
          <span className="dash-chip wait">Ide pendamping</span>
        )}
        <DashIconActions
          slug={rec.slug}
          title={rec.title}
          favorite={favSet.has(rec.slug)}
          favoritePending={toggleFavorite.isPending}
          onToggleFavorite={() =>
            toggleFavorite.mutate({
              slug: rec.slug,
              favorite: !favSet.has(rec.slug),
            })
          }
        />
      </div>
      <p className="dash-tagline">
        {rec.tagline ||
          `Blueprint lain yang sedang tampil di katalog.${
            recEntry?.modalLabel
              ? ` Estimasi modal ${recEntry.modalLabel}.`
              : ""
          }${
            recEntry?.chapterCount
              ? ` ${recEntry.chapterCount} bab materi.`
              : ""
          }`}
      </p>
      <DashActionsAccordion title={rec.title}>
        <button
          type="button"
          className="btn btn-lime dash-primary"
          onClick={() => go({ name: "detail", slug: rec.slug })}
        >
          Lihat Blueprint
        </button>
      </DashActionsAccordion>
    </article>
  ) : null;

  if (!account) {
    /* Gerbang login (keputusan pemilik 2026-12-16): hanya logo
       IdeBisnis by KasirSolo + kartu login di tengah halaman.
       Judul besar + kartu info kanan dihilangkan, dan shell
       (header/nav, footer, Asisten) disembunyikan CSS
       body:has(.login-center) di theme.css selama gerbang ini
       tampil; sesudah masuk shell kembali normal. */
    return (
      <div className="section login-center">
        <a className="logo login-logo" href="/" aria-label="IdeBisnis — ke Beranda">
          <img
            className="logo-img"
            src={logoSrc}
            alt={logoAlt}
            width="52"
            height="52"
            onError={() => setLogoLokal(true)}
          />
          <span className="logo-text">
            Ide<span className="brand-bisnis">Bisnis</span>
            <small>by KasirSolo</small>
          </span>
        </a>
        <KasolLogin onAuth={onAuth} />
      </div>
    );
  }

  const referralCode = referral?.code || account.referralCode;
  const referralLink = referralCode
    ? `https://idebisnis.kasirsolo.com/?ref=${encodeURIComponent(referralCode)}`
    : "";
  /* Salin dan Bagikan beda sungguhan (keluhan pemilik
     2026-12-17: keduanya terasa sama karena bagikan di
     desktop/Ruang jatuh ke salin diam-diam). Salin =
     tautan ke clipboard. Bagikan = lembar bagikan
     perangkat, atau menu pilihan WhatsApp/Telegram/X
     bila tidak didukung — tidak pernah menyalin. */
  const copyReferralLink = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied("link");
      setShareNote("Tautan referral tersalin.");
      window.setTimeout(() => setCopied(null), 2500);
    } catch {
      setShareNote(referralLink);
    }
  };
  const shareReferral = async () => {
    if (!referralLink) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Ide Bisnis by KasirSolo",
          text: "Blueprint bisnis siap jalan dari KasirSolo.",
          url: referralLink,
        });
        void api.recordShare({
          slug: "ide-bisnis",
          name: "Ide Bisnis by KasirSolo",
          channel: "perangkat",
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        /* ditolak iframe/tidak didukung: menu pilihan di bawah */
      }
    }
    setShareMenuOpen((open) => !open);
  };
  const shareText = "Blueprint bisnis siap jalan dari KasirSolo.";
  const shareTargets = [
    {
      key: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${referralLink}`)}`,
    },
    {
      key: "telegram",
      label: "Telegram",
      href: `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(shareText)}`,
    },
    {
      key: "x",
      label: "X",
      href: `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(referralLink)}`,
    },
  ];

  const monthItems = referral?.monthItems ?? null;
  const tier = referral?.tier ?? null;
  const tierName =
    tier !== null ? (TIER_ROWS.find((r) => r.tier === tier)?.name ?? null) : null;
  const tierPct = referral?.tierPct ?? null;
  const nextTierAt = referral?.nextTierAt ?? null;
  const nextTierRow =
    nextTierAt !== null
      ? TIER_ROWS.find((r) => r.tier === (tier ?? 1) + 1)
      : undefined;
  const tierProgressPct =
    monthItems !== null && nextTierAt !== null && nextTierAt > 0
      ? Math.min(100, Math.round((monthItems / nextTierAt) * 100))
      : tier === 3
        ? 100
        : null;
  const feeReady = referral?.feeReady ?? null;
  const payoutMin = referral?.payoutMin ?? 100000;
  const readyForPayout = feeReady !== null && feeReady >= payoutMin;
  const transactions = referral?.transactions ?? [];
  const verifiedTx = transactions.filter((t) => t.verified);
  const verifiedTxFee = verifiedTx.reduce(
    (sum, t) => (t.fee !== null ? sum + t.fee : sum),
    0,
  );
  const hasTxFee = verifiedTx.some((t) => t.fee !== null);

  /* Favorit blueprint dimatikan/tak dikenal tidak ditampilkan. */
  const favEntries = favorites.flatMap((slug) => {
    const entry = entryBySlug.get(slug);
    const b = bySlug(slug);
    return b && isShown(entry) ? [{ slug, entry, b }] : [];
  });

  return (
    <div className="section mine-dash">
      <div className="dash-hero">
        <div className="dash-hero-main">
          <div className="dash-hero-top">
            <span className="eyebrow">Blueprint Saya · Akun Kasol terhubung</span>
          </div>
          <div className="mine-head">
            <span className="account-avatar" aria-hidden="true">
              {account.avatarUrl && avatarFailedUrl !== account.avatarUrl ? (
                <img
                  src={account.avatarUrl}
                  alt=""
                  onError={() => setAvatarFailedUrl(account.avatarUrl ?? "")}
                />
              ) : (
                account.name.trim().charAt(0).toUpperCase()
              )}
            </span>
            <div className="mine-head-text">
              <h2 className="dash-greet">
                Halo, {account.name.split(/\s+/)[0]} — lanjut belajar yuk
              </h2>
              <p className="dash-account">
                <b>{account.name}</b> · WA {account.whatsappMasked}
                {referralCode ? (
                  <>
                    {" "}· Referral{" "}
                    <span className="dash-ref-code">{referralCode}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>
          <p className="lead">
            Blueprint milik akunmu, progress belajar, dan status pesanannya dalam
            satu layar.
          </p>
          {/* Tombol Keluar sejajar di kanan kotak kode referral
              (permintaan pemilik 2026-12-16), bukan lagi di baris
              sapaan. Tanpa kode referral tombolnya tetap tampil
              sendiri di baris yang sama. */}
          <div className="dash-refcode">
            {referralCode ? (
              <div className="dash-refcode-label">
                <span>Kode referralmu</span>
              </div>
            ) : null}
            <div className="dash-refcode-row">
              {referralCode ? (
              <div className="dash-refcode-box">
                <span className="dash-refcode-value">{referralCode}</span>
                <button
                  type="button"
                  className="dash-refcode-btn is-copy tooltip-below"
                  aria-label="Salin tautan referral"
                  data-tooltip={copied === "link" ? "Tersalin" : "Salin tautan"}
                  onClick={() => void copyReferralLink()}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="9" y="9" width="12" height="12" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="dash-refcode-btn is-share tooltip-below"
                  aria-label="Bagikan tautan referral"
                  aria-haspopup="menu"
                  aria-expanded={shareMenuOpen}
                  data-tooltip="Bagikan tautan"
                  onClick={() => void shareReferral()}
                >
                  <ShareIcon />
                </button>
              </div>
              ) : null}
              <button
                type="button"
                className="btn btn-logout dash-logout"
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
              >
                {logout.isPending ? "Keluar…" : "Keluar"}
              </button>
            </div>
            {referralCode && shareMenuOpen ? (
              <div className="dash-share-menu" role="menu" aria-label="Pilih tempat membagikan tautan referral">
                {shareTargets.map((target) => (
                  <a
                    key={target.key}
                    role="menuitem"
                    className="dash-share-target"
                    href={target.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      void api.recordShare({
                        slug: "ide-bisnis",
                        name: "Ide Bisnis by KasirSolo",
                        channel: target.key,
                      });
                      setShareMenuOpen(false);
                    }}
                  >
                    {target.label}
                  </a>
                ))}
              </div>
            ) : null}
            {referralCode ? (
              <p className="dash-refcode-note">
                Link referral membawa kodemu otomatis sampai checkout, pembeli tidak
                perlu mengetik kode manual.
                {shareNote ? <span role="status"> {shareNote}</span> : null}
              </p>
            ) : null}
          </div>
        </div>
        <section
          className={`dash-tier-panel${tier !== null ? ` dash-tier-panel--${TIER_ROWS.find((r) => r.tier === tier)?.key ?? ""}` : ""}`}
          aria-label="Tier fee bulan ini"
        >
          <div className="ref-panel-head">
            <h5>Tier bulan ini</h5>
            <span className="ref-panel-tag">
              {monthItems !== null
                ? `${monthItems} item terverifikasi`
                : "Belum terbaca"}
            </span>
          </div>
          <div className="ref-tiers">
            {TIER_ROWS.map((row) => (
              <div
                key={row.tier}
                className={`ref-tier ref-tier--${row.key}${tier === row.tier ? " active" : ""}`}
                aria-current={tier === row.tier ? "true" : undefined}
              >
                <span className="ref-tier-main">
                  <span className="ref-tier-name">
                    {row.name}
                    {tier === row.tier ? (
                      <span className="ref-tier-now">Tier kamu</span>
                    ) : null}
                  </span>
                  <span className="ref-tier-range">{row.range}</span>
                </span>
                <span className="ref-tier-pct">{row.pct}%</span>
              </div>
            ))}
          </div>
          <div className="ref-progress">
            <div className="ref-progress-row">
              <span>
                {monthItems !== null ? (
                  <>
                    <b>{monthItems} item</b> terverifikasi bulan ini
                  </>
                ) : (
                  "Item terverifikasi bulan ini belum terbaca"
                )}
              </span>
              <span>
                {tier === 3
                  ? "Tier tertinggi"
                  : monthItems !== null && nextTierAt !== null && nextTierRow
                    ? `${Math.max(0, nextTierAt - monthItems)} item lagi ke ${nextTierRow.name} ${nextTierRow.pct}%`
                    : ""}
              </span>
            </div>
            {tierProgressPct !== null ? (
              <div
                className="bar"
                role="progressbar"
                aria-valuenow={tierProgressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progress tier referral ${monthItems ?? 0} dari ${nextTierAt ?? monthItems ?? 0} item`}
              >
                <i style={{ width: `${tierProgressPct}%` }} />
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <div className="mine-layout">
        <div className="mine-rail">
          <div className="mine-tabs" role="tablist" aria-label="Bagian Blueprint Saya">
            <button
              type="button"
              className={`mine-tab${mineTab === "blueprint" ? " on" : ""}`}
              role="tab"
              aria-selected={mineTab === "blueprint"}
              onClick={() => setMineTab("blueprint")}
            >
              <TabIcon
                paths={
                  <>
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
                  </>
                }
              />
              <span className="mine-tab-label">Blueprint Saya</span>
              <span className="mine-tab-count">{orders.length}</span>
            </button>
            <button
              type="button"
              className={`mine-tab${mineTab === "favorit" ? " on" : ""}`}
              role="tab"
              aria-selected={mineTab === "favorit"}
              onClick={() => setMineTab("favorit")}
            >
              <TabIcon
                paths={
                  <path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3.4 1-4.5 2.5C10.9 4 9.3 3 7.5 3A5.5 5.5 0 0 0 2 8.5c0 2.2 1.5 4 3 5.5l7 7Z" />
                }
              />
              <span className="mine-tab-label">Favorit</span>
              <span className="mine-tab-count">{favEntries.length}</span>
            </button>
            <button
              type="button"
              className={`mine-tab${mineTab === "referral" ? " on" : ""}`}
              role="tab"
              aria-selected={mineTab === "referral"}
              onClick={() => setMineTab("referral")}
            >
              <TabIcon
                paths={
                  <>
                    <circle cx="18" cy="5" r="3" />
                    <circle cx="6" cy="12" r="3" />
                    <circle cx="18" cy="19" r="3" />
                    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
                  </>
                }
              />
              <span className="mine-tab-label">Referral &amp; Fee</span>
            </button>
          </div>
          {recCard ? (
            <div className="mine-rec-section">
              <div className="mine-rec-head">
                <h4>Ide pendamping</h4>
                <p>Pelanggan yang sama, modal tambahan kecil.</p>
              </div>
              {recCard}
            </div>
          ) : null}
        </div>

        <div className="mine-main">
          {mineTab === "blueprint" ? (
            <div className="mine-section" data-mine-panel="blueprint">
              {ordersError ? (
                <div className="alert" role="alert" style={{ marginBottom: 14 }}>
                  <p style={{ margin: 0 }}>
                    {ordersError} Akses belajar tetap terkunci sampai status
                    pesananmu terbaca terverifikasi.
                  </p>
                  {ordersError.includes("Keluar lalu masuk lagi") ? (
                    <button
                      type="button"
                      className="btn btn-logout btn-sm"
                      style={{ marginTop: 10 }}
                      disabled={logout.isPending}
                      onClick={() => logout.mutate()}
                    >
                      {logout.isPending ? "Keluar…" : "Keluar & masuk lagi"}
                    </button>
                  ) : null}
                </div>
              ) : null}
              {orders.length === 0 ? (
                <div className="empty" style={{ margin: "0 0 14px" }}>
                  <b>
                    {ordersError
                      ? "Daftar blueprintmu belum terbaca."
                      : "Belum ada blueprint."}
                  </b>
                  <br />
                  {ordersError
                    ? "Kami belum bisa memastikan blueprint apa saja yang sudah milik akunmu sampai pesananmu terbaca."
                    : freeEntries.length > 0
                      ? "Belum ada pesanan, tapi materi gratis di bawah ini sudah terbuka buatmu — semua babnya bisa langsung dibaca tanpa membeli."
                      : "Jelajahi katalog, baca preview gratis bab 1–2, dan ajukan pembelian blueprint yang cocok dengan modalmu."}
                  <div style={{ marginTop: 16 }}>
                    <button
                      type="button"
                      className="btn btn-deep btn-sm"
                      onClick={() => go({ name: "catalog" })}
                    >
                      Jelajahi Katalog
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mine-grid">
                  {orders.map((o) => {
                    const b = bySlug(o.blueprintSlug);
                    if (!b) {
                      /* Slug pesanan tak dikenal di katalog live:
                         kartu jujur, bukan blueprint lain. */
                      const chip = orderChip(o);
                      return (
                        <article key={o.id} className={`dash-card tone-${chip.tone}`}>
                          <div className="dash-head">
                            <h4>Blueprint tidak ditemukan</h4>
                            <span className={`dash-chip ${chip.tone}`}>{chip.label}</span>
                          </div>
                          <p className="dash-status">
                            <span>
                              {catalog.isPending
                                ? "Memuat katalog…"
                                : "Blueprint pesanan ini belum terbaca dari katalog server."}
                            </span>
                            <span className="dash-order">{o.orderRef}</span>
                          </p>
                        </article>
                      );
                    }
                    const pct = progressPct(b, progress, worksheet);
                    /* Jumlah bab satu sumber katalog Supabase yang
                       sama dengan kartu favorit/detail: bab CMS live
                       bisa belum termuat saat dashboard pertama
                       tampil, dan tanpa cadangan ini kartu pesanan
                       menampilkan "Bab 0 dari 0" padahal blueprint
                       itu punya bab. */
                    const babTotal =
                      chapterCountFor(b) ||
                      entryBySlug.get(o.blueprintSlug)?.chapterCount ||
                      0;
                    const chapterRaw = currentChapterNumber(b, progress, worksheet);
                    const chapter =
                      chapterRaw > 0 ? chapterRaw : babTotal > 0 ? 1 : 0;
                    const chip = orderChip(o);
                    const smart = proofSmartState(o);
                    const hasTemplate =
                      o.package === "blueprint_app_template" ||
                      o.package === "blueprint_template";
                    return (
                      <article key={o.id} className={`dash-card tone-${chip.tone}`}>
                        <div className="dash-head">
                          <img className="thumb" src={b.img} alt={b.imgAlt} loading="lazy" draggable={false} />
                          <h4>{b.title}</h4>
                          <span className={`dash-chip ${chip.tone}`}>{chip.label}</span>
                          <DashIconActions
                            slug={b.slug}
                            title={b.title}
                            favorite={favSet.has(b.slug)}
                            favoritePending={toggleFavorite.isPending}
                            onToggleFavorite={() =>
                              toggleFavorite.mutate({
                                slug: b.slug,
                                favorite: !favSet.has(b.slug),
                              })
                            }
                          />
                        </div>
                        <div className="dash-meta">
                          <span className="dash-pkg">
                            {packageName(o.package, entryBySlug.get(o.blueprintSlug))}
                            {o.promoDiscount > 0 && o.amountBeforeDiscount !== null ? (
                              <span className="dash-promo">
                                Promo{o.promoCode ? ` ${o.promoCode}` : ""}{" "}
                                <span className="promo-discount-text">
                                  −{rupiah(o.promoDiscount)}
                                </span>{" "}
                                dari {rupiah(o.amountBeforeDiscount)}
                              </span>
                            ) : null}
                          </span>
                          <b className="dash-price">
                            {o.amount === null
                              ? "Harga belum terbaca"
                              : o.amount === 0
                                ? "Gratis"
                                : rupiah(o.amount)}
                          </b>
                        </div>
                        <div className="dash-progress">
                          <div className="dash-progress-row">
                            <span>
                              {babTotal > 0
                                ? `Bab ${chapter} dari ${babTotal}`
                                : "Materi belum terbaca"}
                              {chaptersFor(b)[chapter - 1]?.title
                                ? ` · ${chaptersFor(b)[chapter - 1]?.title}`
                                : ""}
                            </span>
                            <b>{pct}%</b>
                          </div>
                          <div
                            className="bar"
                            role="progressbar"
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Progress ${b.title} ${pct} persen`}
                          >
                            <i style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                        <p className={`dash-status ${chip.tone}`}>
                          <i aria-hidden="true" />
                          <span>{chip.line}</span>
                          <span className="dash-order">
                            {o.orderRef} ·{" "}
                            {new Date(o.createdAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </p>
                        <DashActionsAccordion title={b.title}>
                          <button
                            type="button"
                            className="btn btn-deep dash-primary"
                            onClick={() => go({ name: "learn", slug: b.slug })}
                          >
                            {o.status === "terverifikasi" ? "Lanjut Belajar →" : "Baca Preview →"}
                          </button>
                          <button
                            type="button"
                            className={`btn btn-smart ${smart.tone}${hasTemplate ? "" : " solo"}`}
                            aria-label={smart.aria}
                            aria-haspopup="dialog"
                            onClick={() => setPayOrderId(o.id)}
                          >
                            {smart.label}
                          </button>
                          {hasTemplate ? (
                            <button
                              type="button"
                              className="btn btn-lime"
                              onClick={() => go({ name: "templates", slug: b.slug })}
                            >
                              {o.status === "terverifikasi"
                                ? `Template SOP (${templateCountFor(b.slug)}) →`
                                : "Lihat Contoh Template"}
                            </button>
                          ) : null}
                        </DashActionsAccordion>
                      </article>
                    );
                  })}
                </div>
              )}
              {freeEntries.length > 0 ? (
                <div data-mine-free-section style={{ marginTop: 18 }}>
                  <div className="mine-rec-head">
                    <h4>Materi gratis buatmu</h4>
                    <p>
                      Blueprint ini materinya terbuka tanpa membeli —
                      semua bab bisa langsung dibaca.
                    </p>
                  </div>
                  <div className="mine-grid">
                    {freeEntries.map((entry) => {
                      const b = bySlug(entry.websiteSlug);
                      const bab =
                        entry.chapterCount ??
                        (b ? chapterCountFor(b) : null);
                      return (
                        <article
                          key={entry.websiteSlug}
                          className="dash-card tone-fav"
                          data-mine-free-card={entry.websiteSlug}
                        >
                          <div className="dash-head">
                            {entry.imageUrl || b ? (
                              <img
                                className="thumb"
                                src={entry.imageUrl ?? b?.img}
                                alt={b?.imgAlt ?? entry.name}
                                loading="lazy"
                                draggable={false}
                              />
                            ) : null}
                            <h4>{entry.name}</h4>
                            <span className="dash-chip free">Gratis</span>
                            <DashIconActions
                              slug={entry.websiteSlug}
                              title={entry.name}
                              favorite={favSet.has(entry.websiteSlug)}
                              favoritePending={toggleFavorite.isPending}
                              onToggleFavorite={() =>
                                toggleFavorite.mutate({
                                  slug: entry.websiteSlug,
                                  favorite: !favSet.has(entry.websiteSlug),
                                })
                              }
                            />
                          </div>
                          <p className="dash-tagline">
                            Materi gratis — semua bab terbuka
                            {bab ? ` (${bab} bab)` : ""}
                            {entry.category ? ` · ${entry.category}` : ""}.
                          </p>
                          <DashActionsAccordion title={entry.name}>
                            <button
                              type="button"
                              className="btn btn-lime dash-primary"
                              onClick={() =>
                                go({ name: "learn", slug: entry.websiteSlug })
                              }
                            >
                              Buka Materi Gratis →
                            </button>
                            <button
                              type="button"
                              className="btn btn-deep"
                              onClick={() =>
                                go({ name: "detail", slug: entry.websiteSlug })
                              }
                            >
                              Lihat Detail
                            </button>
                          </DashActionsAccordion>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {mineTab === "favorit" ? (
            <div className="mine-section" data-mine-panel="favorit">
              {favEntries.length === 0 ? (
                <div className="empty" style={{ margin: "0 0 14px" }}>
                  <b>Belum ada favorit.</b>
                  <br />
                  Tandai hati di katalog, blueprint pilihanmu berkumpul di sini.
                  <div style={{ marginTop: 16 }}>
                    <button
                      type="button"
                      className="btn btn-deep btn-sm"
                      onClick={() => go({ name: "catalog" })}
                    >
                      Jelajahi Katalog
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mine-grid">
                  {favEntries.map(({ slug, entry, b }) => {
                    const bab = entry?.chapterCount ?? chapterCountFor(b);
                    const pct = bab ? Math.round((Math.min(2, bab) / bab) * 100) : 0;
                    const modal = entry?.modalLabel || "-";
                    const margin = entry?.margin || (b.margin !== "-" ? b.margin : "");
                    return (
                      <article key={slug} className="dash-card tone-fav">
                        <div className="dash-head">
                          <img className="thumb" src={b.img} alt={b.imgAlt} loading="lazy" draggable={false} />
                          <h4>{b.title}</h4>
                          <span className="dash-chip wait">{b.category}</span>
                          {entryFree(entry) && (
                            <span className="dash-chip free">Gratis</span>
                          )}
                          <DashIconActions
                            slug={slug}
                            title={b.title}
                            favorite
                            favoritePending={toggleFavorite.isPending}
                            onToggleFavorite={() =>
                              toggleFavorite.mutate({ slug, favorite: false })
                            }
                          />
                        </div>
                        <div className="dash-meta">
                          <span className="dash-pkg">
                            Estimasi modal{margin ? ` · margin ${margin}` : ""}
                          </span>
                          <b className="dash-price">{modal}</b>
                        </div>
                        <div className="dash-progress">
                          <div className="dash-progress-row">
                            <span>
                              {entryFree(entry)
                                ? "Materi gratis — semua bab terbuka"
                                : "Preview gratis Bab 1–2"}
                            </span>
                            <b>{bab} bab</b>
                          </div>
                          <div
                            className="bar"
                            role="progressbar"
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Preview gratis Bab 1 sampai 2 dari ${bab} bab ${b.title}`}
                          >
                            <i style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                        <p className="dash-status fav">
                          <i aria-hidden="true" />
                          <span>Tersimpan di favoritmu.</span>
                          <span className="dash-order">
                            {bab} bab · {entry?.templateCount ?? templateCountFor(b.slug)}{" "}
                            dokumen SOP
                          </span>
                        </p>
                        <DashActionsAccordion title={b.title}>
                          <button
                            type="button"
                            className="btn btn-deep dash-primary"
                            onClick={() => go({ name: "detail", slug })}
                          >
                            Lihat Detail →
                          </button>
                        </DashActionsAccordion>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {mineTab === "referral" ? (
            <div className="mine-section mine-section-referral" data-mine-panel="referral">
              <div className="ref-card">
                <div className="ref-head">
                  <span className="ref-head-icon" aria-hidden="true">
                    <ShareIcon size={22} />
                  </span>
                  <div className="ref-head-text">
                    <h4>Bagikan, dapat fee referral</h4>
                    <p>Dari penjualan produk &amp; jasa Kasir Solo lewat kodemu.</p>
                  </div>
                  <span
                    className={`ref-tier-badge${tier !== null ? ` ref-tier-badge--${TIER_ROWS.find((r) => r.tier === tier)?.key ?? ""}` : ""}`}
                  >
                    {tierName && tierPct !== null
                      ? `Tier ${tierName} · ${tierPct}%`
                      : "Fee 8% · 10% · 15%"}
                  </span>
                </div>
                <p className="ref-lead">
                  Tiap item yang dibeli lewat kodemu dan terverifikasi bulan ini
                  memberi fee per item. Persen tier final berlaku ke semua item
                  bulan itu, lalu tier reset bulan berikutnya.
                </p>
                <div className="ref-grid">
                  <section className="ref-panel ref-payout" aria-label="Status pencairan fee">
                    <div className="ref-panel-head">
                      <h5>Pencairan fee</h5>
                      <span className={`ref-status-chip${readyForPayout ? " ok" : ""}`}>
                        {feeReady === null
                          ? "Belum terbaca"
                          : readyForPayout
                            ? "Siap diajukan"
                            : "Belum mencapai minimum"}
                      </span>
                    </div>
                    <div className="ref-fee-hero">
                      <span>Saldo fee siap cair</span>
                      <span className="ref-fee-value">
                        {feeReady !== null ? rupiah(feeReady) : "Belum terbaca"}
                      </span>
                      <span className="ref-fee-min">
                        Minimum pencairan{" "}
                        <b>
                          {rupiah(payoutMin)} ·{" "}
                          {feeReady === null
                            ? "belum terbaca"
                            : readyForPayout
                              ? "tercapai"
                              : "belum tercapai"}
                        </b>
                      </span>
                    </div>
                    <ul className="ref-rows">
                      <li>
                        <span>Terkumpul (fee accrued)</span>
                        <b>
                          {referral?.feeAccrued != null
                            ? rupiah(referral.feeAccrued)
                            : "Belum terbaca"}
                        </b>
                      </li>
                      <li>
                        <span>Tertahan (belum cair)</span>
                        <b className="ref-held">
                          {referral?.feePending != null
                            ? rupiah(referral.feePending)
                            : "Belum terbaca"}
                        </b>
                      </li>
                      {referral?.feeThisMonth != null ? (
                        <li>
                          <span>Fee bulan ini</span>
                          <b>{rupiah(referral.feeThisMonth)}</b>
                        </li>
                      ) : null}
                      <li>
                        <span>Item terverifikasi bulan ini</span>
                        <b>{monthItems !== null ? `${monthItems} item` : "Belum terbaca"}</b>
                      </li>
                      <li>
                        <span>Jadwal cair</span>
                        <b>
                          {referral?.isMitra === false
                            ? "Maks tanggal 14 bulan berikutnya"
                            : referral?.isMitra === true
                              ? "Maks tanggal 7 bulan berikutnya"
                              : "Bulan berikutnya (mitra maks tgl 7, user maks tgl 14)"}
                        </b>
                      </li>
                      <li>
                        <span>Periode berikutnya</span>
                        <b>Tier reset awal bulan</b>
                      </li>
                    </ul>
                    <div className="ref-actions">
                      {readyForPayout ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            requestPayout.mutate();
                          }}
                        >
                          <label className="field-label" htmlFor="payout-bank">
                            Rekening tujuan pencairan
                          </label>
                          <input
                            id="payout-bank"
                            type="text"
                            value={bankInfo}
                            maxLength={300}
                            placeholder="mis. BCA 1234567890 a.n. Nama Kamu"
                            onChange={(e) => setBankInfo(e.target.value)}
                          />
                          <button
                            type="submit"
                            className="btn btn-lime"
                            disabled={requestPayout.isPending}
                          >
                            {requestPayout.isPending
                              ? "Mengajukan…"
                              : `Ajukan pencairan ${feeReady !== null ? rupiah(feeReady) : ""}`}
                          </button>
                        </form>
                      ) : (
                        <p style={{ color: "var(--muted)", fontSize: 13 }}>
                          Tombol ajukan pencairan muncul sesudah saldo fee
                          siap cair mencapai {rupiah(payoutMin)}.
                        </p>
                      )}
                      {payoutNote ? (
                        <p role="status" style={{ fontSize: 13 }}>
                          {payoutNote}
                        </p>
                      ) : null}
                      {(payouts.data ?? []).length > 0 ? (
                        <ul className="ref-rows" aria-label="Riwayat pengajuan pencairan">
                          {(payouts.data ?? []).map((payout) => (
                            <li key={payout.id}>
                              <span>
                                {payout.createdAt
                                  ? new Date(payout.createdAt).toLocaleDateString("id-ID", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })
                                  : "Pengajuan"}{" "}
                                · {payout.status}
                              </span>
                              <b>{rupiah(payout.amount)}</b>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </section>
                  <div className="ref-side">
                    <div className="ref-stats" aria-label="Ringkasan fee">
                      <div className="ref-stat">
                        <span>Item bulan ini</span>
                        <b>{monthItems !== null ? monthItems : "—"}</b>
                      </div>
                      <div className="ref-stat">
                        <span>Cap fee per item</span>
                        <b>{rupiah(referral?.feeCap ?? 300000)}</b>
                      </div>
                    </div>
                    <section
                      className="ref-panel ref-history"
                      aria-label="Riwayat transaksi kode referral"
                    >
                      <div className="ref-panel-head">
                        <h5>Riwayat transaksi</h5>
                        <span className="ref-panel-tag">
                          {transactions.length
                            ? `${transactions.length} transaksi`
                            : "Belum ada data"}
                        </span>
                      </div>
                      {transactions.length ? (
                        <>
                          <ul
                            className="ref-tx-list"
                            tabIndex={0}
                            aria-label="Daftar transaksi kode referral, bisa digeser ke bawah"
                          >
                            {transactions.map((t, i) => (
                              <li key={`${t.name}-${t.date ?? i}`}>
                                <span className="ref-tx-main">
                                  <span className="ref-tx-name">
                                    {t.name}
                                    {t.packageLabel ? ` · ${t.packageLabel}` : ""}
                                  </span>
                                  <span className="ref-tx-meta">
                                    {t.date
                                      ? `${new Date(t.date).toLocaleDateString("id-ID", {
                                          day: "numeric",
                                          month: "short",
                                          year: "numeric",
                                        })} · `
                                      : ""}
                                    {t.verified
                                      ? "Terverifikasi"
                                      : "Menunggu verifikasi"}{" "}
                                    · {rupiah(t.amount)}
                                  </span>
                                </span>
                                {t.fee !== null ? (
                                  <b className={t.verified ? "ref-plus" : "ref-held"}>
                                    +{rupiah(t.fee)}
                                  </b>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                          {hasTxFee ? (
                            <div className="ref-tx-total">
                              <span>
                                Total terverifikasi · {verifiedTx.length} item
                              </span>
                              <b className="ref-plus">+{rupiah(verifiedTxFee)}</b>
                            </div>
                          ) : null}
                        </>
                      ) : (
                        <p className="ref-note">
                          {referral?.statsAvailable
                            ? "Belum ada transaksi lewat kodemu yang tercatat."
                            : "Riwayat transaksi belum bisa dibaca dari server. Coba lagi sebentar ya."}
                        </p>
                      )}
                    </section>
                  </div>
                </div>
                <ul className="ref-notes">
                  <li>Kode sendiri tidak bisa dipakai buat beli sendiri.</li>
                  <li>Fee dihitung per item terverifikasi, bukan per pesanan.</li>
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {payOrder ? (
        <PaymentConfirmModal
          order={payOrder}
          accountName={account?.name ?? ""}
          token={token}
          onClose={() => setPayOrderId(null)}
        />
      ) : null}
    </div>
  );
}
