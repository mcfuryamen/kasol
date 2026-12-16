/* Island interaktif Ide Bisnis (migrasi Astro) — logika & markup
   dipindah verbatim dari App.tsx beta (commit sumber di
   idebisnis-beta-deploy-20261212) supaya paritas auth/checkout/
   belajar/template tidak ditulis ulang. Navigasi hash lama diganti
   URL bersih lewat go() di shared.tsx. */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type FormEvent,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FIELDS,
  PinField,
  ProofUpload,
  ChapterStatusBadge,
  ChapterStatusIcon,
  TemplateEditedMark,
  bySlug,
  catalogPriceLabel,
  checklistGate,
  currentChapterNumber,
  packageName,
  proofPayload,
  progressItemKey,
  progressPct,
  selectedPackageLabel,
  statusLabel,
  templateCardStatus,
  useCatalogEntry,
  type Account,
  type Order,
  type PackageId,
  type State,
  type View,
} from "./shared";
import {
  BLUEPRINTS,
  PACKAGES,
  SNACK_WORKSHEET,
  api,
  buildRecommendation,
  buildTemplatePdf,
  chapterCountFor,
  chaptersFor,
  parseNum,
  rupiah,
  templateCountFor,
  templatesFor,
  type ApiResponse,
  type Blueprint,
  type TemplateDocument,
  type WsField,
} from "./deps";
import { KasolLogin } from "./auth";

export function proofSmartState(order: Order): {
  label: string;
  tone: "need" | "sent" | "rejected" | "done";
  aria: string;
} {
  const title = bySlug(order.blueprintSlug).title;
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
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const verified = order.status === "terverifikasi";
  const cancelled = order.status === "dibatalkan";
  /* Koreksi pemilik 2026-12-11: tujuan pembayaran (gambar QRIS /
     nomor rekening) tidak ditampilkan lagi di modal ini untuk metode
     apa pun — cukup metode pembayarannya saja. Tujuan pembayaran
     tetap tampil di halaman checkout saat pengguna mau bayar.
     Sebagai gantinya ada tombol Konfirmasi via WhatsApp ke nomor
     admin dari kontak situs (site_content.site.whatsapp lewat aksi
     getPaymentMethods) dengan pesan terisi otomatis dari field
     pesanan yang nyata; tombol disembunyikan sesudah terverifikasi/
     dibatalkan, dan nonaktif jujur bila nomor admin belum ada. */
  const paymentMethods = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.getPaymentMethods({}),
    enabled: !verified && !cancelled,
  });
  const adminWhatsapp = paymentMethods.data?.adminWhatsapp ?? null;
  const waMessage =
    `Halo admin, saya ${accountName} sudah membayar blueprint ${b.title} ` +
    `paket ${packageName(order.package)}` +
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
        aria-label={`Detail konfirmasi pembayaran ${b.title}`}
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
        <h3>{b.title}</h3>
        <div className="summary-row">
          <span>Kode pesanan</span>
          <b>{order.orderRef}</b>
        </div>
        <div className="summary-row">
          <span>Paket</span>
          <b>{packageName(order.package)}</b>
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
            <b>{order.bundleApp} · lisensi mengikuti ketentuan aplikasinya</b>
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
                aria-label={`Konfirmasi pembayaran ${b.title} via WhatsApp ke admin`}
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

export function Mine({
  go,
  account,
  token,
  onAuth,
  orders,
  ordersError,
  progress,
  worksheet,
}: {
  go: (v: View) => void;
  account: Account | null;
  token: string;
  onAuth: (token: string) => void;
  orders: Order[];
  ordersError: string | null;
  progress: State["progress"];
  worksheet: State["worksheet"];
}) {
  const queryClient = useQueryClient();
  /* Pesanan yang detail konfirmasi bayarnya sedang dibuka (modal). */
  const [payOrderId, setPayOrderId] = useState<string | null>(null);
  const payOrder = orders.find((o) => o.id === payOrderId) ?? null;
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
  const owned = new Set(orders.map((o) => o.blueprintSlug));
  const rec = BLUEPRINTS.find((b) => !owned.has(b.slug));
  const recCard = rec ? (
    <article className={`dash-card dash-rec${orders.length === 0 ? " span" : ""}`}>
      <div className="dash-head">
        <img className="thumb" src={rec.img} alt={rec.imgAlt} loading="lazy" draggable={false} />
        <h3>{rec.title}</h3>
        <span className="dash-chip wait">Ide pendamping</span>
      </div>
      <p className="dash-tagline">{rec.tagline}</p>
      <div className="dash-actions">
        <button
          type="button"
          className="btn btn-lime dash-primary"
          onClick={() => go({ name: "detail", slug: rec.slug })}
        >
          Lihat Blueprint
        </button>
      </div>
    </article>
  ) : null;

  if (!account) {
    return (
      <div className="section">
        <span className="eyebrow">Blueprint Saya · Akun Kasol</span>
        <h2 className="sec" style={{ fontSize: "clamp(26px,3.6vw,38px)" }}>
          Masuk untuk membuka blueprintmu
        </h2>
        <p className="lead" style={{ marginBottom: 26 }}>
          Blueprint yang kamu beli dan progress belajar tersimpan di akunmu — masuk
          dengan nomor WA dan PIN 6 digit.
        </p>
        <div className="cols" style={{ marginTop: 0 }}>
          <KasolLogin onAuth={onAuth} />
          <div style={{ display: "grid", gap: 14 }}>
            <div className="step">
              <h3>Satu akun untuk blueprintmu</h3>
              <p>WA + PIN 6 digit membuka Blueprint Saya, checkout, dan progress belajarmu.</p>
            </div>
            <div className="step">
              <h3>Progress tidak hilang</h3>
              <p>Checklist tiap bab tersimpan per akun, lanjut belajar dari perangkat mana pun.</p>
            </div>
            <div className="step">
              <h3>Bundle mengikuti jenis ide</h3>
              <p>Aplikasi bundle mengikuti jenis ide bisnisnya. Lisensi dan aktivasinya mengikuti ketentuan masing-masing aplikasi.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section">
      <span className="eyebrow">Blueprint Saya · Akun Kasol terhubung</span>
      <h2 className="sec" style={{ fontSize: "clamp(26px,3.6vw,38px)" }}>
        Halo, {account.name.split(/\s+/)[0]} — lanjut belajar yuk
      </h2>
      <div className="account-bar">
        <span className="account-avatar" aria-hidden="true">
          {account.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="grow">
          <b>{account.name}</b>
          <span>
            WA {account.whatsappMasked}
            {account.referralCode ? ` · Referral ${account.referralCode}` : ""}
          </span>
        </span>
        <button
          type="button"
          className="btn btn-logout btn-sm"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          {logout.isPending ? "Keluar…" : "Keluar"}
        </button>
      </div>
      <p className="lead" style={{ marginBottom: 20 }}>
        Blueprint milik akunmu, progress belajar, dan status pesanannya dalam
        satu layar.
      </p>
      {ordersError && (
        <div className="alert" role="alert" style={{ marginBottom: 14 }}>
          <p style={{ margin: 0 }}>
            {ordersError} Akses belajar tetap terkunci sampai status pesananmu
            terbaca terverifikasi.
          </p>
          {ordersError.includes("Keluar lalu masuk lagi") && (
            <button
              type="button"
              className="btn btn-logout btn-sm"
              style={{ marginTop: 10 }}
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              {logout.isPending ? "Keluar…" : "Keluar & masuk lagi"}
            </button>
          )}
        </div>
      )}
      {orders.length === 0 && ordersError ? (
        <div className="empty" style={{ margin: "0 0 14px" }}>
          <b>Daftar blueprintmu belum terbaca.</b>
          <br />
          Kami belum bisa memastikan blueprint apa saja yang sudah milik akunmu
          sampai pesananmu terbaca.
          <div style={{ marginTop: 16 }}>
            <button type="button" className="btn btn-deep btn-sm" onClick={() => go({ name: "catalog" })}>
              Jelajahi Katalog
            </button>
          </div>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty" style={{ margin: "0 0 14px" }}>
          <b>Belum ada blueprint.</b>
          <br />
          Jelajahi katalog, baca preview gratis bab 1–2, dan ajukan pembelian blueprint yang
          cocok dengan modalmu.
          <div style={{ marginTop: 16 }}>
            <button type="button" className="btn btn-deep btn-sm" onClick={() => go({ name: "catalog" })}>
              Jelajahi Katalog
            </button>
          </div>
        </div>
      ) : (
        <div className="mine-grid">
          {orders.map((o) => {
            const b = bySlug(o.blueprintSlug);
            const pct = progressPct(b, progress, worksheet);
            const chapter = currentChapterNumber(b, progress, worksheet);
            const chip = orderChip(o);
            const smart = proofSmartState(o);
            const hasTemplate = o.package === "blueprint_app_template";
            return (
              <article key={o.id} className="dash-card">
                <div className="dash-head">
                  <img className="thumb" src={b.img} alt={b.imgAlt} loading="lazy" draggable={false} />
                  <h3>{b.title}</h3>
                  <span className={`dash-chip ${chip.tone}`}>{chip.label}</span>
                </div>
                <div className="dash-meta">
                  <span className="dash-pkg">
                    {packageName(o.package)}
                    {o.promoDiscount > 0 && o.amountBeforeDiscount !== null && (
                      <span className="dash-promo">
                        Promo{o.promoCode ? ` ${o.promoCode}` : ""}{" "}
                        <span className="promo-discount-text">
                          −{rupiah(o.promoDiscount)}
                        </span>{" "}
                        dari {rupiah(o.amountBeforeDiscount)}
                      </span>
                    )}
                  </span>
                  {o.amount !== null && (
                    <b className="dash-price">{rupiah(o.amount)}</b>
                  )}
                </div>
                <div className="dash-progress">
                  <div className="dash-progress-row">
                    <span>
                      Bab {chapter} dari {chapterCountFor(b)}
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
                <div className="dash-actions">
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
                  {hasTemplate && (
                    <button
                      type="button"
                      className="btn btn-lime"
                      onClick={() => go({ name: "templates", slug: b.slug })}
                    >
                      {o.status === "terverifikasi"
                        ? `Template SOP (${templateCountFor(b.slug)}) →`
                        : "Lihat Contoh Template"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
          {recCard}
        </div>
      )}
      {orders.length === 0 && rec && <div className="mine-grid">{recCard}</div>}
      {payOrder && (
        <PaymentConfirmModal
          order={payOrder}
          accountName={account?.name ?? ""}
          token={token}
          onClose={() => setPayOrderId(null)}
        />
      )}
    </div>
  );
}

