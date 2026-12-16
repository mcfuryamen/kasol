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

export function Checkout({
  b,
  pkg,
  go,
  account,
  token,
  onAuth,
}: {
  b: Blueprint;
  pkg: PackageId;
  go: (v: View) => void;
  account: Account | null;
  token: string;
  onAuth: (token: string) => void;
}) {
  const queryClient = useQueryClient();
  const [payment, setPayment] = useState<"qris" | "transfer_bank">("qris");
  /* Atribusi referral otomatis (keputusan pemilik 2026-12-14):
     kode dari tautan ?ref= tersimpan 30 hari dan terbawa sampai
     checkout tanpa ketik manual; tetap bisa diubah/dikosongkan. */
  const [referral, setReferral] = useState(() => {
    try {
      const raw = window.localStorage.getItem("idebisnis-referral");
      if (!raw) return "";
      const saved = JSON.parse(raw) as { code?: string; at?: number };
      if (saved.code && saved.at && Date.now() - saved.at < 30 * 24 * 3600 * 1000)
        return saved.code;
    } catch {}
    return "";
  });
  const [note, setNote] = useState("");
  /* Kode promo: preview diskon HANYA dari respons server Control
     (validatePromo -> Edge Function validate_promo), tidak pernah
     dihitung browser. Preview terikat paket yang dicek — ganti paket
     atau ubah kodenya membatalkan preview, wajib cek ulang. */
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState<
    (ApiResponse<typeof api, "validatePromo"> & { pkg: PackageId }) | null
  >(null);
  const [promoError, setPromoError] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [doneOrderRef, setDoneOrderRef] = useState("");
  const [doneStatus, setDoneStatus] = useState<Order["status"] | "">("");
  const [doneAmount, setDoneAmount] = useState<number | null>(null);
  const [doneAmountBefore, setDoneAmountBefore] = useState<number | null>(null);
  const [donePromoCode, setDonePromoCode] = useState("");
  const [donePromoDiscount, setDonePromoDiscount] = useState(0);
  const [copied, setCopied] = useState("");
  const [doneUniqueCode, setDoneUniqueCode] = useState<number | null>(null);
  const [donePayable, setDonePayable] = useState<number | null>(null);
  /* Reservasi kode unik server (port React 2026-12-15/16):
     Ringkasan menampilkan total bayar persis sebelum pesanan
     dibuat; kode direservasi server untuk isi checkout ini dan
     diklaim create, tidak dikarang browser. Baris ringkasannya
     selalu terpasang (anti-bounce): saat reservasi dimuat yang
     tampil skeleton setinggi baris aslinya, bukan baris yang
     muncul-hilang menggeser tombol bayar. */
  const [uniqueReservation, setUniqueReservation] = useState<
    | (ApiResponse<typeof api, "reserveUniqueCode"> & { key: string })
    | null
  >(null);
  const [uniqueReservationError, setUniqueReservationError] = useState("");
  const [uniqueReservationTick, setUniqueReservationTick] = useState(0);
  const claimTokenRef = useRef<{ key: string; token: string }>({
    key: "",
    token: "",
  });
  const claimTokenFor = (): string => {
    const storageKey = `idebisnis-unique-claim:${b.slug}:${pkg}`;
    if (claimTokenRef.current.key === storageKey && claimTokenRef.current.token) {
      return claimTokenRef.current.token;
    }
    let token = "";
    try {
      token = window.sessionStorage.getItem(storageKey) ?? "";
      if (!token) {
        token =
          crypto.randomUUID().replace(/-/g, "") +
          crypto.randomUUID().replace(/-/g, "");
        window.sessionStorage.setItem(storageKey, token);
      }
    } catch {
      token =
        crypto.randomUUID().replace(/-/g, "") +
        crypto.randomUUID().replace(/-/g, "");
    }
    claimTokenRef.current = { key: storageKey, token };
    return token;
  };
  const idempotencyRef = useRef<{ key: string; fingerprint: string }>({
    key: "",
    fingerprint: "",
  });
  const idempotencyKeyFor = (fingerprint: string): string => {
    if (
      !idempotencyRef.current.key ||
      idempotencyRef.current.fingerprint !== fingerprint
    ) {
      idempotencyRef.current = { key: crypto.randomUUID(), fingerprint };
    }
    return idempotencyRef.current.key;
  };
  /* QRIS + rekening dibaca dari data pembayaran Control yang sudah ada
     (tabel settings Supabase: qris_url + bank_info, lewat aksi
     getPaymentMethods), bukan hardcode website. Metode yang belum
     terisi tampil belum tersedia dan tidak bisa dipilih. */
  const paymentMethods = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api.getPaymentMethods({}),
    staleTime: 60_000,
  });
  const payCfg = paymentMethods.data;
  const { catalog, entry, priceFor } = useCatalogEntry(b.slug);
  const selectedPrice = priceFor(pkg);
  const canCheckout = selectedPrice !== null;
  const qrisAvailable = payCfg?.qris.available ?? false;
  const transferAvailable = payCfg?.bankTransfer.available ?? false;
  const anyPaymentAvailable = qrisAvailable || transferAvailable;
  const selectedAvailable = payment === "qris" ? qrisAvailable : transferAvailable;
  const checkoutFinalPreview =
    promoApplied?.finalAmount ?? selectedPrice;
  const checkoutPromoCode = promoApplied?.promoCode ?? "";
  const checkoutReferralCode = account ? referral.trim() : "";
  const uniqueReservationKey =
    canCheckout && checkoutFinalPreview !== null && checkoutFinalPreview > 0
      ? [b.slug, pkg, checkoutPromoCode, checkoutReferralCode.toUpperCase(), checkoutFinalPreview].join("|")
      : "";
  const uniqueReservationReady = Boolean(
    uniqueReservation &&
      uniqueReservation.key === uniqueReservationKey &&
      uniqueReservationKey !== "" &&
      (uniqueReservation.existingOrder ||
        !uniqueReservation.expiresAt ||
        Date.parse(uniqueReservation.expiresAt) > Date.now() + 5_000),
  );
  useEffect(() => {
    if (!uniqueReservationKey) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      api
        .reserveUniqueCode({
          sessionToken: token,
          blueprintSlug: b.slug,
          package: pkg,
          referralCode: checkoutReferralCode,
          promoCode: checkoutPromoCode,
          claimToken: claimTokenFor(),
          reservationId: uniqueReservation?.reservationId ?? null,
        })
        .then((result) => {
          if (cancelled) return;
          setUniqueReservation({ ...result, key: uniqueReservationKey });
          setUniqueReservationError("");
        })
        .catch((e) => {
          if (cancelled) return;
          setUniqueReservationError(
            e instanceof Error
              ? e.message
              : "Total bayar persis lagi nggak bisa dimuat. Coba lagi sebentar ya.",
          );
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // checkoutReferralCode/checkoutPromoCode terwakili key-nya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uniqueReservationKey, uniqueReservationTick, token, b.slug, pkg]);
  useEffect(() => {
    if (!uniqueReservation?.expiresAt || uniqueReservation.existingOrder) return;
    if (uniqueReservation.key !== uniqueReservationKey) return;
    const ms =
      Date.parse(uniqueReservation.expiresAt) - Date.now() - 60_000;
    const timer = window.setTimeout(
      () => setUniqueReservationTick((t) => t + 1),
      Math.max(0, ms),
    );
    return () => window.clearTimeout(timer);
  }, [uniqueReservation, uniqueReservationKey]);
  useEffect(() => {
    if (!payCfg) return;
    if (payment === "qris" && !qrisAvailable && transferAvailable) setPayment("transfer_bank");
    if (payment === "transfer_bank" && !transferAvailable && qrisAvailable) setPayment("qris");
  }, [payCfg, payment, qrisAvailable, transferAvailable]);
  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? "" : c)), 2000);
    } catch {
      setCopied("");
    }
  };
  /* Preview promo hanya berlaku untuk paket yang dicek; ganti paket
     membatalkannya (kode tetap terisi, tinggal tekan Pakai lagi). */
  useEffect(() => {
    if (promoApplied && promoApplied.pkg !== pkg) {
      setPromoApplied(null);
      setPromoError("");
    }
  }, [pkg, promoApplied]);
  const applyPromo = useMutation({
    mutationFn: async (code: string) =>
      api.validatePromo({
        sessionToken: token,
        blueprintSlug: b.slug,
        package: pkg,
        promoCode: code,
      }),
    onSuccess: (result) => {
      setPromoApplied({ ...result, pkg });
      setPromoInput(result.promoCode);
      setPromoError("");
    },
    /* Pesan dari server sudah generik untuk kode yang tidak bisa
       dipakai — alasannya tidak dibocorkan ke pembeli. */
    onError: (e) => {
      setPromoApplied(null);
      setPromoError(
        e instanceof Error
          ? e.message
          : "Kode promo tidak bisa dipakai untuk pesanan ini. Periksa lagi kodenya, atau lanjut tanpa kode promo ya.",
      );
    },
  });
  const submitPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code || applyPromo.isPending) return;
    setPromoError("");
    applyPromo.mutate(code);
  };
  const create = useMutation({
    mutationFn: async () =>
      api.createOrder({
        sessionToken: token,
        blueprintSlug: b.slug,
        package: pkg,
        paymentMethod: payment,
        referralCode: referral.trim(),
        note: note.trim(),
        promoCode: promoApplied?.promoCode ?? "",
        reservationId: uniqueReservationReady
          ? uniqueReservation?.reservationId
          : null,
        reservationClaimToken: claimTokenFor(),
        idempotencyKey: idempotencyKeyFor(
          [b.slug, pkg, payment, promoApplied?.promoCode ?? "", referral.trim()].join("|"),
        ),
        /* Bukti bayar diupload sesudah pesanan dibuat, dari dashboard
           Blueprint Saya (keputusan pemilik 2026-12-12) — checkout
           tidak lagi punya dropzone upload. */
        proof: null,
      }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      setDoneOrderRef(result.orderRef);
      setDoneStatus(result.status);
      setDoneAmount(result.amount);
      setDoneAmountBefore(result.amountBeforeDiscount);
      setDonePromoCode(result.promoCode);
      setDonePromoDiscount(result.promoDiscount);
      setDoneUniqueCode(result.uniqueCode);
      setDonePayable(
        result.amount !== null && result.uniqueCode !== null
          ? result.amount + result.uniqueCode
          : (result.payableAmount ?? result.amount),
      );
      if (result.paymentMethod) setPayment(result.paymentMethod);
      setDone(true);
    },
    onError: (e) => {
      const message = e instanceof Error ? e.message : "Pengajuan gagal. Coba lagi.";
      setError(message);
      /* Kode promo yang ternyata sudah tidak bisa dipakai saat create
         (mis. kuota habis di antara preview dan checkout) membatalkan
         preview-nya: pembeli bisa cek ulang atau lanjut tanpa promo,
         pesanan harga penuh tidak dibuat diam-diam. */
      if (message.startsWith("Kode promo tidak bisa dipakai")) {
        setPromoApplied(null);
        setPromoError(message);
      }
      if (message.startsWith("Total bayar persis")) {
        setUniqueReservation(null);
        setUniqueReservationTick((t) => t + 1);
      }
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!account) return setError("Masuk dengan Akun Kasol dulu ya.");
    /* Kode terisi tapi belum dicek tidak boleh diam-diam diabaikan:
       pembeli mengira dapat diskon padahal tidak. */
    if (promoInput.trim() && !promoApplied) {
      setPromoError(
        "Kode promo belum dipakai — tekan Pakai untuk mengeceknya, atau kosongkan kolomnya kalau lanjut tanpa promo.",
      );
      return;
    }
    setError("");
    create.mutate();
  };

  /* Ringkasan pesanan anti-bounce: baris Paket/Harga/Kode unik/
     Total bayar persis selalu terpasang dengan tinggi sama sejak
     katalog & reservasi dimuat (skeleton) sampai nominal terisi.
     Nominal konsisten: Harga (sesudah promo bila ada) + kode unik
     server = Total bayar persis, sama sebelum masuk, sesudah
     masuk, dan di pesanan tercatat. Baris Isi tidak ditampilkan
     (keputusan pemilik 2026-12-15). */
  const summaryLoading =
    catalog.isPending ||
    (uniqueReservationKey !== "" && !uniqueReservationReady && !uniqueReservationError);
  const summaryRows = (methodRow: boolean) => (
    <div className="summary-stable" aria-live="polite" aria-busy={summaryLoading}>
      <p className="sub summary-title">{b.title}</p>
      <div className="summary-row">
        <span>Paket</span>
        <b>{selectedPackageLabel(pkg, b)}</b>
      </div>
      <div className="summary-row">
        <span>{promoApplied ? "Harga sesudah promo" : "Harga"}</span>
        <b className={checkoutFinalPreview !== null ? "summary-price" : undefined}>
          {catalog.isPending ? (
            <span className="summary-skeleton" aria-label="Memuat harga" />
          ) : checkoutFinalPreview !== null ? (
            rupiah(checkoutFinalPreview)
          ) : (
            catalogPriceLabel(catalog, entry, selectedPrice)
          )}
        </b>
      </div>
      <div className="summary-row">
        <span>Kode unik pembayaran</span>
        <b>
          {uniqueReservationReady && uniqueReservation ? (
            <>+{String(uniqueReservation.uniqueCode).padStart(3, "0")}</>
          ) : uniqueReservationError ? (
            "Belum bisa dimuat"
          ) : checkoutFinalPreview === 0 ? (
            "—"
          ) : (
            <span className="summary-skeleton" aria-label="Memuat kode unik" />
          )}
        </b>
      </div>
      <div className="summary-row">
        <span>Total bayar persis</span>
        <b className="summary-price">
          {uniqueReservationReady && uniqueReservation ? (
            rupiah(uniqueReservation.payableAmount)
          ) : uniqueReservationError ? (
            "Belum bisa dimuat"
          ) : checkoutFinalPreview === 0 ? (
            rupiah(0)
          ) : (
            <span className="summary-skeleton summary-skeleton-wide" aria-label="Memuat total bayar persis" />
          )}
        </b>
      </div>
      {methodRow ? (
        <div className="summary-row">
          <span>Metode bayar</span>
          <b>
            {!payCfg ? (
              <span className="summary-skeleton" aria-label="Memuat metode bayar" />
            ) : !payCfg.reachable ? (
              "Belum terbaca"
            ) : !anyPaymentAvailable ? (
              "Belum tersedia"
            ) : payment === "qris" ? (
              "QRIS"
            ) : (
              `${payCfg.bankTransfer.bankName} · ${payCfg.bankTransfer.accountNumber}`
            )}
          </b>
        </div>
      ) : null}
      {methodRow ? (
        <>
          <div className="summary-row">
            <span>Bukti bayar</span>
            <b>Upload di Blueprint Saya</b>
          </div>
          <div className="summary-row">
            <span>Akses belajar</span>
            <b>Terbuka sesudah terverifikasi admin</b>
          </div>
          {pkg !== "blueprint" && b.appName ? (
            <div className="summary-row">
              <span>Lisensi bundle {b.appName}</span>
              <b>Mengikuti ketentuan aplikasi {b.appName}</b>
            </div>
          ) : null}
        </>
      ) : null}
      <div style={{ minHeight: 36, marginTop: 10 }}>
        {uniqueReservationError && !uniqueReservationReady ? (
          <p className="alert" role="alert" style={{ margin: 0 }}>
            {uniqueReservationError}{" "}
            <button
              type="button"
              className="legal-link"
              onClick={() => {
                setUniqueReservationError("");
                setUniqueReservationTick((t) => t + 1);
              }}
            >
              Coba lagi
            </button>
          </p>
        ) : (
          <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.65, margin: 0 }}>
            Kode unik kembali ke saldo akunmu sesudah pembayaran terverifikasi.
          </p>
        )}
      </div>
    </div>
  );

  if (done) {
    return (
      <div className="section" style={{ maxWidth: 640, margin: "0 auto", textAlign: "center" }}>
        <span
          style={{
            margin: "0 auto",
            display: "grid",
            placeItems: "center",
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "var(--lime)",
            color: "var(--lime-ink)",
            fontSize: 26,
            fontWeight: 800,
          }}
        >
          ✓
        </span>
        <h2 className="sec" style={{ marginTop: 16 }}>
          Pesanan tercatat
        </h2>
        <p className="lead" style={{ margin: "0 auto" }}>
          {b.title} · {packageName(pkg)}
          {doneOrderRef ? (
            <>
              {" "}· kode pesanan <b style={{ color: "var(--ink)" }}>{doneOrderRef}</b>
            </>
          ) : null}
          .{" "}
          {donePromoDiscount > 0 && doneAmountBefore !== null ? (
            <>
              {" "}· harga sebelum diskon{" "}
              <b style={{ color: "var(--ink)" }}>{rupiah(doneAmountBefore)}</b> · potongan
              promo{donePromoCode ? ` ${donePromoCode}` : ""}{" "}
              <b className="promo-discount-text">−{rupiah(donePromoDiscount)}</b>
            </>
          ) : null}
          {donePayable !== null ? <> · total bayar persis <b style={{ color: "var(--ink)" }}>{rupiah(donePayable)}</b>{doneUniqueCode !== null ? <> (termasuk kode unik +{String(doneUniqueCode).padStart(3, "0")})</> : null}</> : doneAmount !== null ? <> · total <b style={{ color: "var(--ink)" }}>{rupiah(doneAmount)}</b></> : null}
          {doneStatus ? <> · status <b style={{ color: "var(--ink)" }}>{statusLabel(doneStatus)}</b></> : null}
          .{" "}
          {`Bayar ${payment === "qris" ? "QRIS" : "transfer bank"} sesuai total di atas, lalu upload bukti bayarnya di dashboard Blueprint Saya.`}{" "}
          Sesudah admin memverifikasi pembayaranmu, bab berbayarnya
          terbuka berurutan di Blueprint Saya sesudah checklist tiap bab penuh terverifikasi
          {pkg === "blueprint_app_template"
            ? `, dan ${templateCountFor(b.slug)} template SOP khusus ${b.title} terbuka penuh di perpustakaan templatenya — termasuk fitur edit dokumennya untuk menyimpan versi sendiri`
            : ""}
          .
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 24 }}>
          <button type="button" className="btn btn-deep" onClick={() => go({ name: "mine" })}>
            Ke Blueprint Saya
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => go({ name: "learn", slug: b.slug })}>
            Preview gratis bab 1–2
          </button>
        </div>
      </div>
    );
  }


  if (!account) {
    return (
      <div className="section">
        <button type="button" className="back-link" onClick={() => go({ name: "detail", slug: b.slug })}>
          ← {b.title}
        </button>
        <div style={{ marginTop: 8 }}>
          <span className="eyebrow">Checkout · Akun Kasol</span>
        </div>
        <h2 className="sec" style={{ fontSize: "clamp(26px,3.6vw,38px)" }}>
          Masuk dulu, blueprintnya nempel ke akunmu
        </h2>
        <p className="lead" style={{ marginBottom: 26 }}>
          Pembelian <b style={{ color: "var(--ink)" }}>{b.title}</b> paket {selectedPackageLabel(pkg, b)} dicatat atas Akun
          Kasolmu, jadi akses belajar terbuka untuk akun yang sama di semua
          perangkat sesudah terverifikasi.
        </p>
        <div className="cols" style={{ marginTop: 0 }}>
          <KasolLogin onAuth={onAuth} />
          <div className="panel">
            <h3>Ringkasan pesanan</h3>
            {summaryRows(false)}
            <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.65, margin: "12px 0 0" }}>
              Sesudah masuk, kamu langsung lanjut ke pembayaran di
              halaman ini — total persisnya tetap sama.
            </p>
            <p className="checkout-legal" style={{ marginTop: 12 }}>
              Dengan membuat pesanan, kamu menyetujui{" "}
              <button type="button" className="legal-link" onClick={() => go({ name: "legal", page: "syarat" })}>Syarat &amp; Ketentuan</button>{" "}
              dan{" "}
              <button type="button" className="legal-link" onClick={() => go({ name: "legal", page: "refund" })}>Kebijakan Refund</button>,
              serta memahami{" "}
              <button type="button" className="legal-link" onClick={() => go({ name: "legal", page: "privasi" })}>Kebijakan Privasi</button>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section">
      <button type="button" className="back-link" onClick={() => go({ name: "detail", slug: b.slug })}>
        ← {b.title}
      </button>
      <div style={{ marginTop: 8 }}>
        <span className="eyebrow">Checkout</span>
      </div>
      <h2 className="sec" style={{ fontSize: "clamp(26px,3.6vw,38px)" }}>
        Selesaikan pembelian
      </h2>
      <div className="flow">
        <span className="fstep on">
          <span className="fdot">1</span>Akun Kasol
        </span>
        <span className="fline" />
        <span className="fstep on">
          <span className="fdot">2</span>Bayar
        </span>
      </div>
      <form onSubmit={submit} className="cols" noValidate>
        <div style={{ display: "grid", gap: 18 }}>
          <div className="panel">
            <h3>Akun Kasol terhubung</h3>
            <p className="sub" style={{ marginBottom: 0 }}>
              Pembelian ini dicatat atas <b style={{ color: "var(--ink)" }}>{account.name}</b>{" "}
              · WA {account.whatsappMasked}. Akses belajar terbuka untuk akun
              ini sesudah admin memverifikasi pembayaran.
            </p>
          </div>
          {!catalog.isPending && !canCheckout && (
            <p className="alert" role="alert" style={{ margin: 0 }}>
              {!catalog.data?.reachable
                ? "Harga lagi nggak bisa dibaca, jadi belum bisa dipastikan. Coba lagi sebentar ya."
                : !entry || entry.status !== "tampil"
                  ? "Blueprint ini belum ditampilkan untuk dijual, jadi checkout belum dibuka."
                  : "Harga paket terpilih belum diisi admin. Kembali ke detail untuk memilih paket lain, atau coba lagi nanti."}
            </p>
          )}
          <div className="panel">
            <h3>Kode promo</h3>
            <p className="sub">
              Punya kode promo? Masukkan di sini — potongannya dicek langsung untuk paket terpilih, ringkasan pesanan langsung
              menyesuaikan.
            </p>
            <label className="field-label" htmlFor="kode-promo">
              Kode promo (opsional)
            </label>
            <div className="promo-row">
              <input
                id="kode-promo"
                className="input promo-input"
                value={promoInput}
                onChange={(e) => {
                  const value = e.target.value.toUpperCase();
                  setPromoInput(value);
                  setPromoError("");
                  if (promoApplied && value.trim() !== promoApplied.promoCode) {
                    setPromoApplied(null);
                  }
                }}
                onKeyDown={(e) => {
                  /* Enter di kolom promo = Pakai, bukan membuat pesanan. */
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitPromo();
                  }
                }}
                {...FIELDS.validatePromo.promoCode}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="Mis. HEMAT50"
                aria-describedby={promoError ? "kode-promo-error" : undefined}
                aria-invalid={promoError ? true : undefined}
              />
              <button
                type="button"
                className="btn btn-deep promo-apply"
                disabled={
                  !promoInput.trim() ||
                  applyPromo.isPending ||
                  !canCheckout ||
                  (promoApplied !== null &&
                    promoInput.trim() === promoApplied.promoCode)
                }
                onClick={submitPromo}
              >
                {applyPromo.isPending ? "Mengecek…" : "Pakai"}
              </button>
            </div>
            {promoApplied ? (
              <p className="promo-applied" role="status">
                <span>
                  Promo <b>{promoApplied.promoCode}</b> terpakai ✓ — potongan{" "}
                  <b className="promo-discount-text">
                    −{rupiah(promoApplied.discountAmount)}
                  </b>{" "}
                  dari {rupiah(promoApplied.originalAmount)}, total bayar{" "}
                  <b>{rupiah(promoApplied.finalAmount)}</b>.
                </span>
                <button
                  type="button"
                  className="pay-copy promo-remove"
                  onClick={() => {
                    setPromoApplied(null);
                    setPromoInput("");
                    setPromoError("");
                  }}
                >
                  Hapus promo
                </button>
              </p>
            ) : promoError ? (
              <p className="alert" role="alert" id="kode-promo-error" style={{ marginTop: 4 }}>
                {promoError}
              </p>
            ) : (
              <p className="proof-note">
                Kosongkan saja kalau tidak punya kode promo — harga paket tetap
                seperti di ringkasan.
              </p>
            )}
          </div>
          <div className="panel">
            <h3>Metode pembayaran</h3>
            <p className="sub">
              Manual dulu: bayar ke QRIS/rekening di bawah ini, buat pesanannya, lalu
              upload bukti bayarnya di dashboard Blueprint Saya — admin verifikasi,
              blueprint langsung terbuka.
            </p>
            {paymentMethods.isPending ? (
              <p className="sub" aria-live="polite">
                Memuat data pembayaran…
              </p>
            ) : !payCfg?.reachable ? (
              <p className="alert" role="alert">
                Data pembayaran lagi nggak bisa dibaca.{" "}
                <button
                  type="button"
                  className="pay-retry"
                  onClick={() => paymentMethods.refetch()}
                >
                  Coba lagi
                </button>
              </p>
            ) : !anyPaymentAvailable ? (
              <p className="alert" role="alert">
                Pembayaran belum tersedia — QRIS dan data rekening belum diisi admin,
                jadi pesanan belum bisa dibuat. Coba lagi nanti ya.
              </p>
            ) : null}
            <div className="pay-tabs" role="tablist" aria-label="Metode pembayaran">
              <button
                type="button"
                role="tab"
                id="pay-tab-qris"
                aria-selected={payment === "qris"}
                aria-controls="pay-panel"
                className={`pay-tab${payment === "qris" ? " on" : ""}`}
                disabled={!qrisAvailable}
                onClick={() => setPayment("qris")}
              >
                QRIS{!qrisAvailable && payCfg?.reachable ? " · belum tersedia" : ""}
              </button>
              <button
                type="button"
                role="tab"
                id="pay-tab-transfer"
                aria-selected={payment === "transfer_bank"}
                aria-controls="pay-panel"
                className={`pay-tab${payment === "transfer_bank" ? " on" : ""}`}
                disabled={!transferAvailable}
                onClick={() => setPayment("transfer_bank")}
              >
                Transfer bank
                {!transferAvailable && payCfg?.reachable ? " · belum tersedia" : ""}
              </button>
            </div>
            <div
              className="pay-detail"
              role="tabpanel"
              id="pay-panel"
              aria-labelledby={payment === "qris" ? "pay-tab-qris" : "pay-tab-transfer"}
            >
              {payment === "qris" ? (
                qrisAvailable && payCfg ? (
                  <>
                    {payCfg.qris.imageUrl ? (
                      <img
                        className="pay-qr"
                        src={payCfg.qris.imageUrl}
                        alt="QRIS pembayaran Ide Bisnis"
                        loading="lazy"
                      />
                    ) : null}
                    <p className="pay-detail-line">
                      Scan dari e-wallet / m-banking apa pun
                      {payCfg.qris.receiverName ? (
                        <>
                          {" "}· a.n. <b>{payCfg.qris.receiverName}</b>
                        </>
                      ) : null}
                    </p>
                    {payCfg.qris.text ? (
                      <>
                        <p className="pay-detail-line">
                          Teks QRIS: <code className="pay-code">{payCfg.qris.text}</code>
                        </p>
                        <button
                          type="button"
                          className="pay-copy"
                          onClick={() => copyText("qris", payCfg.qris.text ?? "")}
                        >
                          {copied === "qris" ? "Tersalin ✓" : "Salin teks QRIS"}
                        </button>
                      </>
                    ) : null}
                  </>
                ) : (
                  <p className="pay-detail-line">
                    QRIS belum tersedia — belum diisi admin.
                  </p>
                )
              ) : transferAvailable && payCfg ? (
                <>
                  <p className="pay-detail-line">
                    {payCfg.bankTransfer.bankName} · a.n.{" "}
                    <b>{payCfg.bankTransfer.accountName}</b>
                  </p>
                  <p className="pay-account">{payCfg.bankTransfer.accountNumber}</p>
                  <button
                    type="button"
                    className="pay-copy"
                    onClick={() =>
                      copyText("rekening", payCfg.bankTransfer.accountNumber ?? "")
                    }
                  >
                    {copied === "rekening" ? "Tersalin ✓" : "Salin nomor rekening"}
                  </button>
                </>
              ) : (
                <p className="pay-detail-line">
                  Transfer bank belum tersedia — data rekening belum diisi admin.
                </p>
              )}
            </div>
            <p className="proof-note">
              Sudah bayar? Upload bukti bayarnya di dashboard Blueprint Saya sesudah
              pesanan dibuat — statusnya langsung menunggu verifikasi admin.
            </p>
            <label className="field-label" htmlFor="referral" style={{ marginTop: 14 }}>
              Kode referral (opsional)
            </label>
            <input
              id="referral"
              className="input"
              value={referral}
              onChange={(e) => setReferral(e.target.value)}
              {...FIELDS.createOrder.referralCode}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Kode referral MKS-… (opsional)"
            />
            <label className="field-label" htmlFor="catatan">
              Catatan (opsional)
            </label>
            <input
              id="catatan"
              className="input"
              style={{ marginBottom: 0 }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              {...FIELDS.createOrder.note}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Mis. sudah punya akun kaki5"
            />
          </div>
        </div>
        <div className="panel" style={{ position: "sticky", top: 16 }}>
          <h3>Ringkasan pesanan</h3>
          {summaryRows(true)}
          {error && (
            <p className="alert" role="alert" style={{ marginTop: 14 }}>
              {error}
            </p>
          )}
          <button
            type="submit"
            className="btn btn-lime checkout-submit-stable"
            style={{ width: "100%", marginTop: 18 }}
            disabled={
              create.isPending ||
              !selectedAvailable ||
              !canCheckout ||
              (uniqueReservationKey !== "" && !uniqueReservationReady)
            }
          >
            {create.isPending
              ? "Mengirim…"
              : catalog.isPending || !payCfg
                ? "Memuat katalog & pembayaran…"
                : uniqueReservationKey !== "" && !uniqueReservationReady
                  ? uniqueReservationError
                    ? "Total bayar persis belum bisa dimuat"
                    : "Memuat total bayar persis…"
                : !canCheckout
                  ? "Belum bisa dibeli"
                  : !anyPaymentAvailable
                    ? "Pembayaran belum tersedia"
                    : "Buat Pesanan & Bayar →"}
          </button>
          <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.65, margin: "12px 0 0" }}>
            {pkg === "blueprint"
              ? "Paket ini tidak termasuk lisensi aplikasi. Total di atas adalah harga yang tercatat untuk pesananmu."
              : `Total di atas adalah harga yang tercatat untuk pesananmu. Lisensi dan aktivasi ${b.appName} mengikuti ketentuan aplikasi tersebut.${pkg === "blueprint_app_template" ? ` Template SOP ${b.title} dibuka di web sesudah terverifikasi, termasuk fitur edit dokumennya — tambah/hapus poin, simpan versi sendiri di akunmu, unduh PDF versi editmu; data produk/menu di ${b.appName} tetap kamu isi sendiri di aplikasinya.` : ""}`}
          </p>
          <p className="checkout-legal">
            Dengan membuat pesanan, kamu menyetujui{" "}
            <button
              type="button"
              onClick={() => go({ name: "legal", page: "syarat" })}
            >
              Syarat &amp; Ketentuan
            </button>{" "}
            dan{" "}
            <button
              type="button"
              onClick={() => go({ name: "legal", page: "refund" })}
            >
              Kebijakan Refund
            </button>
            , serta memahami{" "}
            <button
              type="button"
              onClick={() => go({ name: "legal", page: "privasi" })}
            >
              Kebijakan Privasi
            </button>
            .
          </p>
        </div>
      </form>
    </div>
  );
}

/* Tombol smart bukti bayar di kartu Blueprint Saya (keputusan pemilik
   2026-12-11): area upload besar di kartu diganti satu tombol di bawah
   Baca Preview yang label + warnanya berubah mengikuti konteks
   pesanan; detail konfirmasi bayar (status, upload/ganti bukti)
   dibuka sebagai modal. Pola tombol smart yang sama dengan kaki5
   purchase.js. */

