/* Island interaktif Ide Bisnis (migrasi Astro) — logika & markup
   dipindah verbatim dari App.tsx beta (commit sumber di
   idebisnis-beta-deploy-20261212) supaya paritas auth/checkout/
   belajar/template tidak ditulis ulang. Navigasi hash lama diganti
   URL bersih lewat go() di shared.tsx. */
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  FIELDS,
  catalogPriceLabel,
  isShown,
  packageName,
  selectedPackageLabel,
  statusLabel,
  useCatalogEntry,
  type Account,
  type Order,
  type PackageId,
  type View,
} from "./shared";
import {
  defaultOfferedPackage,
  freePackageCovering,
  isTemplatePackage,
  packageCovers,
} from "../lib/package";
import {
  api,
  rupiah,
  templateCountFor,
  type ApiResponse,
  type Blueprint,
} from "./deps";
import {
  KasolLogin,
} from "./auth";

export function Checkout({
  b,
  pkg: initialPkg,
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
  /* Paket eksplisit dari URL (?paket=) dihormati; tanpa
     paket eksplisit, bawaan checkout BUKAN kunci lama
     blueprint_app — paket bawaan template bersama
     (gratis dulu, lalu termurah ditawarkan) dipilih
     sesudah katalog terbaca di bawah. */
  const [explicitPkg] = useState(() => {
    try {
      const spaceQuery = (window as unknown as { __spaceRouteQuery?: string })
        .__spaceRouteQuery;
      const hashQuery = window.location.hash.split("?")[1] ?? "";
      const q = new URLSearchParams(
        spaceQuery || window.location.search.replace(/^\?/, "") || hashQuery,
      );
      return Boolean(q.get("paket") ?? q.get("package") ?? q.get("pkg"));
    } catch {
      return false;
    }
  });
  const [pkg, setPkg] = useState<PackageId>(() =>
    explicitPkg ? initialPkg : "blueprint",
  );
  const [payment, setPayment] = useState<"qris" | "transfer_bank">("qris");
  /* Foto profil gagal dimuat: avatar kartu akun jatuh ke inisial. */
  const [avatarFailedUrl, setAvatarFailedUrl] = useState("");
  /* Atribusi referral otomatis (keputusan pemilik 2026-12-14):
     kode dari tautan ?ref= tersimpan 30 hari dan terbawa sampai
     checkout tanpa ketik manual; tampil sebagai chip referral
     terpakai di form kode universal, bisa dihapus pembeli. */
  const [referral, setReferral] = useState(() => {
    try {
      const raw = window.localStorage.getItem("idebisnis-referral");
      if (!raw) return "";
      const saved = JSON.parse(raw) as { code?: string; at?: number };
      if (saved.code && saved.at && Date.now() - saved.at < 30 * 24 * 3600 * 1000)
        return saved.code.trim().toUpperCase();
    } catch {}
    return "";
  });
  const [referralSource, setReferralSource] = useState<"link" | "manual" | "">(
    () => (referral ? "link" : ""),
  );
  const [note, setNote] = useState("");
  /* Form kode universal (keputusan pemilik 2026-12-16): satu kolom
     menerima kode promo ATAU kode referral. Promo divalidasi server
     Control (validatePromo -> Edge validate_promo), preview diskon
     tidak pernah dihitung browser dan terikat paket yang dicek.
     Kode berbentuk referral (MKS-…) yang bukan promo terpakai
     sebagai referral; promo + referral boleh ditumpuk bersamaan,
     masing-masing tampil sebagai chip yang bisa dihapus pembeli
     (pilihan visual), dan kode referral sendiri ditolak. Nominal
     final tumpukan dihitung server saat reservasi kode unik. */
  const [codeInput, setCodeInput] = useState("");
  const [promoApplied, setPromoApplied] = useState<
    (ApiResponse<typeof api, "validatePromo"> & { pkg: PackageId }) | null
  >(null);
  const [codeError, setCodeError] = useState("");
  const ownReferralCode = account?.referralCode?.trim().toUpperCase() ?? "";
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
  const { catalog, entry, priceFor, freeFor, resolvedFor } =
    useCatalogEntry(b.slug);
  /* Paket teresolusi yang boleh dikirim: +Aplikasi bundleApp
     kosong tidak ditawarkan; template sebenarnya jadi
     blueprint_template. */
  useEffect(() => {
    if (explicitPkg || !entry) return;
    const fallback = defaultOfferedPackage(entry);
    if (fallback && fallback.key !== pkg) setPkg(fallback.key);
    // pkg sengaja tidak jadi dependensi: bawaan hanya
    // dipilih sekali saat katalog pertama terbaca.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [explicitPkg, entry]);
  const resolvedPkg = resolvedFor(pkg);
  /* Label checkout = paket yang dikirim persis: kunci
     hasil resolusi (legacy melebur paket 3, slot template
     menyamar jadi +SOP), bukan kunci permintaan mentah. */
  const effectivePkg: PackageId = resolvedPkg.key ?? pkg;
  const selectedPrice = priceFor(pkg);
  const selectedPriceBefore = resolvedPkg.sourceKey
    ? (entry?.packages[resolvedPkg.sourceKey].priceBefore ?? null)
    : null;
  /* Paket gratis (saklar per paket): tidak ada pembayaran;
     klaimnya dicatat server sebagai pesanan (claim_free). */
  const selectedFree = freeFor(pkg);
  /* Kepemilikan dari state pesanan yang sudah diambil
     klien (cache query yang sama dengan PrivateApp):
     pesanan terverifikasi setara/lebih tinggi, atau paket
     gratis ditawarkan setara/lebih tinggi, membuat
     pembelian ini tidak perlu — ditolak dengan pesan
     jujur + tautan belajar/klaim, bukan dibiarkan bayar. */
  const ownership = useQuery({
    queryKey: ["state", token],
    queryFn: () => api.getState({ sessionToken: token }),
    enabled: Boolean(account),
    staleTime: 30_000,
  });
  const ownOrders = (ownership.data?.orders ?? []).filter(
    (o) => o.blueprintSlug === b.slug,
  );
  const verifiedCovering = ownOrders.find(
    (o) => o.status === "terverifikasi" && packageCovers(o.package, effectivePkg),
  );
  const pendingCovering = ownOrders.find(
    (o) =>
      (o.status === "menunggu_pembayaran" ||
        o.status === "menunggu_verifikasi") &&
      packageCovers(o.package, effectivePkg),
  );
  const freeCovering =
    !selectedFree && entry ? freePackageCovering(entry, effectivePkg) : null;
  const purchaseBlocked = Boolean(account && (verifiedCovering || freeCovering));
  const ownershipPending = Boolean(account && ownership.isPending);
  const canCheckout =
    resolvedPkg.available &&
    selectedPrice !== null &&
    !selectedFree &&
    !purchaseBlocked;
  const qrisAvailable = payCfg?.qris.available ?? false;
  const transferAvailable = payCfg?.bankTransfer.available ?? false;
  const anyPaymentAvailable = qrisAvailable || transferAvailable;
  const selectedAvailable = payment === "qris" ? qrisAvailable : transferAvailable;
  const checkoutFinalPreview =
    promoApplied?.finalAmount ?? selectedPrice;
  const checkoutPromoCode = promoApplied?.promoCode ?? "";
  const checkoutReferralCode =
    account && referral.trim().toUpperCase() !== ownReferralCode
      ? referral.trim().toUpperCase()
      : "";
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
          package: effectivePkg,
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
     membatalkannya (chip referral tetap, tinggal Pakai lagi promo). */
  useEffect(() => {
    if (promoApplied && promoApplied.pkg !== effectivePkg) {
      setPromoApplied(null);
      setCodeError("");
    }
  }, [effectivePkg, promoApplied]);
  /* Kode referral dari tautan yang ternyata kode sendiri tidak
     dipakai (larangan beli pakai kode sendiri). */
  useEffect(() => {
    if (ownReferralCode && referral.trim().toUpperCase() === ownReferralCode) {
      setReferral("");
      setReferralSource("");
      setCodeError(
        "Kode referral dari tautan itu kodemu sendiri, jadi tidak dipakai untuk pembelian ini.",
      );
    }
  }, [ownReferralCode, referral]);
  const applyCode = useMutation({
    mutationFn: async (
      code: string,
    ): Promise<
      | { kind: "promo"; result: ApiResponse<typeof api, "validatePromo"> }
      | { kind: "referral"; code: string }
    > => {
      if (ownReferralCode && code === ownReferralCode) {
        throw new Error(
          "Itu kode referralmu sendiri — tidak bisa dipakai untuk pembelianmu. Pakai kode promo atau kode referral pengundang ya.",
        );
      }
      try {
        const result = await api.validatePromo({
          sessionToken: token,
          blueprintSlug: b.slug,
          package: effectivePkg,
          promoCode: code,
        });
        return { kind: "promo", result };
      } catch (e) {
        /* Bukan promo tapi berbentuk kode referral: terpakai sebagai
           referral (atribusi + diskon pembelian pertama dicek server
           saat reservasi/pesanan dibuat, nominal final dari server). */
        const message = e instanceof Error ? e.message : "";
        if (
          /^MKS-[A-Z0-9]{4,10}$/.test(code) &&
          message.startsWith("Kode promo tidak bisa dipakai")
        ) {
          return { kind: "referral", code };
        }
        if (message.startsWith("Kode promo tidak bisa dipakai")) {
          throw new Error(
            "Kode promo/referral tidak bisa dipakai untuk pesanan ini. Periksa lagi kodenya, atau lanjut tanpa kode ya.",
          );
        }
        throw e;
      }
    },
    onSuccess: (applied) => {
      if (applied.kind === "promo") {
        setPromoApplied({ ...applied.result, pkg: effectivePkg });
      } else {
        setReferral(applied.code);
        setReferralSource("manual");
      }
      /* Kolom dikosongkan supaya kode satunya bisa ditumpuk. */
      setCodeInput("");
      setCodeError("");
    },
    /* Kode yang gagal tidak membatalkan chip yang sudah terpakai. */
    onError: (e) => {
      setCodeError(
        e instanceof Error
          ? e.message
          : "Kode promo/referral tidak bisa dipakai untuk pesanan ini. Periksa lagi kodenya, atau lanjut tanpa kode ya.",
      );
    },
  });
  const submitCode = () => {
    const code = codeInput.trim().toUpperCase();
    if (!code || applyCode.isPending) return;
    if (promoApplied && code === promoApplied.promoCode) {
      setCodeError("Promo itu sudah terpakai — chip-nya ada di bawah kolom ini.");
      return;
    }
    if (checkoutReferralCode && code === checkoutReferralCode) {
      setCodeError("Referral itu sudah terpakai — chip-nya ada di bawah kolom ini.");
      return;
    }
    setCodeError("");
    applyCode.mutate(code);
  };
  const create = useMutation({
    mutationFn: async () =>
      api.createOrder({
        sessionToken: token,
        blueprintSlug: b.slug,
        package: effectivePkg,
        paymentMethod: payment,
        referralCode: checkoutReferralCode,
        note: note.trim(),
        promoCode: promoApplied?.promoCode ?? "",
        reservationId: uniqueReservationReady
          ? uniqueReservation?.reservationId
          : null,
        reservationClaimToken: claimTokenFor(),
        idempotencyKey: idempotencyKeyFor(
          [b.slug, pkg, payment, promoApplied?.promoCode ?? "", checkoutReferralCode].join("|"),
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
        setCodeError(message);
      }
      if (message.startsWith("Total bayar persis")) {
        setUniqueReservation(null);
        setUniqueReservationTick((t) => t + 1);
      }
    },
  });
  /* Klaim paket gratis dari checkout (sesudah login):
     POST claim_free server, sukses/sudah tercatat ->
     pesan jujur + belajar; gagal -> pesan server. */
  const [claimMessage, setClaimMessage] = useState("");
  const claimFree = useMutation({
    mutationFn: () =>
      api.claimFreePackage({ blueprintSlug: b.slug, package: effectivePkg }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      const verified = result.status === "terverifikasi";
      setClaimMessage(
        (result.already
          ? "Paket gratis ini sudah tercatat di akunmu."
          : verified
            ? "Paket gratis berhasil diambil dan pesananmu terverifikasi."
            : "Klaim paket gratis tercatat; akses penuh mengikuti status pesananmu sesudah terverifikasi.") +
          (effectivePkg === "blueprint_app_template"
            ? verified
              ? " Lisensi aplikasi mengikuti pesanan gratis terverifikasi ini."
              : " Lisensi aplikasi aktif mengikuti pesanan ini sesudah terverifikasi."
            : "") +
          " Mengarahkan ke halaman belajar…",
      );
      window.setTimeout(() => go({ name: "learn", slug: b.slug }), 1600);
    },
    onError: (e) => {
      setClaimMessage(
        e instanceof Error
          ? e.message
          : "Klaim paket gratis gagal diproses. Coba lagi sebentar ya.",
      );
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!account) return setError("Masuk dengan Akun Kasol dulu ya.");
    if (purchaseBlocked) {
      return setError(
        "Pembelian ini tidak perlu — akses paket ini sudah kamu punya. Buka halaman belajarnya ya.",
      );
    }
    if (ownershipPending) {
      return setError("Kepemilikan paketmu lagi diperiksa. Tunggu sebentar ya.");
    }
    /* Kode terisi tapi belum dicek tidak boleh diam-diam diabaikan:
       pembeli mengira dapat potongan/atribusi padahal tidak. */
    if (codeInput.trim()) {
      setCodeError(
        "Kode belum dipakai — tekan Pakai untuk mengeceknya, atau kosongkan kolomnya kalau lanjut tanpa kode.",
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
        <b>{selectedPackageLabel(effectivePkg, b, entry)}</b>
      </div>
      <div className="summary-row">
        <span>
          {promoApplied && checkoutReferralCode
            ? "Harga sesudah promo + referral"
            : promoApplied
              ? "Harga sesudah promo"
              : checkoutReferralCode
                ? "Harga sesudah referral"
                : "Harga"}
        </span>
        <b className={checkoutFinalPreview !== null ? "summary-price" : undefined}>
          {catalog.isPending ? (
            <span className="summary-skeleton" aria-label="Memuat harga" />
          ) : uniqueReservationReady && uniqueReservation ? (
            /* Nominal final server (promo+referral ditumpuk) supaya
               Harga + kode unik = Total bayar persis selalu sama. */
            rupiah(uniqueReservation.amount)
          ) : (promoApplied || checkoutReferralCode) &&
            uniqueReservationKey !== "" &&
            !uniqueReservationError ? (
            <span className="summary-skeleton" aria-label="Memuat harga sesudah kode" />
          ) : checkoutFinalPreview !== null ? (
            <>
              {selectedPriceBefore !== null &&
              selectedPrice !== null &&
              selectedPrice > 0 &&
              selectedPriceBefore > selectedPrice &&
              checkoutFinalPreview === selectedPrice ? (
                <s className="summary-price-before">
                  {rupiah(selectedPriceBefore)}{" "}
                </s>
              ) : null}
              {rupiah(checkoutFinalPreview)}
            </>
          ) : (
            catalogPriceLabel(catalog, entry, selectedPrice, effectivePkg)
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
          ) : purchaseBlocked || checkoutFinalPreview === 0 ? (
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
          ) : purchaseBlocked ? (
            "Tidak perlu dibayar"
          ) : selectedFree ? (
            <span className="free-label">Gratis</span>
          ) : checkoutFinalPreview === 0 ? (
            rupiah(0)
          ) : (
            <span className="summary-skeleton summary-skeleton-wide" aria-label="Memuat total bayar persis" />
          )}
        </b>
      </div>
      {methodRow ? (
        /* Opsi pembayaran di ringkasan (keputusan pemilik
           2026-12-16): hanya tombol QRIS/Bank kecil di baris
           Metode bayar ini yang mengunci pilihan metode pesanan;
           gambar QRIS/nomor rekening tidak ikut ke ringkasan —
           tujuan bayar tampil di layar Pesanan tercatat sesudah
           pesanan dibuat. Kartu Metode pembayaran kiri dihapus. */
        <div className="summary-row summary-pay-row">
          <span>Metode bayar</span>
          <div
            className="pay-tabs summary-pay-tabs"
            role="group"
            aria-label="Metode pembayaran"
          >
            <button
              type="button"
              aria-pressed={payment === "qris"}
              className={`pay-tab${payment === "qris" ? " on" : ""}`}
              disabled={!qrisAvailable}
              onClick={() => setPayment("qris")}
            >
              QRIS{!qrisAvailable && payCfg?.reachable ? " · belum tersedia" : ""}
            </button>
            <button
              type="button"
              aria-pressed={payment === "transfer_bank"}
              className={`pay-tab${payment === "transfer_bank" ? " on" : ""}`}
              disabled={!transferAvailable}
              onClick={() => setPayment("transfer_bank")}
            >
              Bank
              {!transferAvailable && payCfg?.reachable ? " · belum tersedia" : ""}
            </button>
          </div>
          {paymentMethods.isPending ? (
            <p className="proof-note summary-pay-note" aria-live="polite">
              Memuat data pembayaran…
            </p>
          ) : !payCfg?.reachable ? (
            <p className="alert summary-pay-note" role="alert">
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
            <p className="alert summary-pay-note" role="alert">
              Pembayaran belum tersedia — QRIS dan data rekening belum diisi
              admin, jadi pesanan belum bisa dibuat. Coba lagi nanti ya.
            </p>
          ) : null}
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
          {(effectivePkg === "blueprint_app" || effectivePkg === "blueprint_app_template") && b.appName ? (
            <div className="summary-row">
              <span>Lisensi bundle {b.appName}</span>
              <b>Akun Kasol · tanpa batas perangkat</b>
            </div>
          ) : null}
        </>
      ) : null}
      {/* minHeight hanya setinggi satu baris teks info (20px):
          lebih dari itu menyisakan ruang kosong lebar sebelum
          teks info berikutnya di atas tombol Buat Pesanan
          (koreksi pemilik 2026-12-16, jarak terlalu lebar). */}
      <div style={{ minHeight: 20, marginTop: 10 }}>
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
          <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.55, margin: 0 }}>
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
          {b.title} · {packageName(effectivePkg, entry)}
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
          {effectivePkg === "blueprint_app_template" ||
          effectivePkg === "blueprint_template"
            ? `, dan ${templateCountFor(b.slug)} template SOP khusus ${b.title} terbuka penuh di perpustakaan templatenya — termasuk fitur edit dokumennya untuk menyimpan versi sendiri`
            : ""}
          .
        </p>
        {/* Tujuan bayar tampil di sini sesudah pesanan dibuat
            (keputusan pemilik 2026-12-16): ringkasan checkout hanya
            memuat tombol pengunci metode, gambar QRIS/nomor
            rekening dari Control ditampilkan di layar ini. */}
        <div className="panel checkout-done-pay">
          <h3>
            Tujuan pembayaran · {payment === "qris" ? "QRIS" : "Transfer bank"}
          </h3>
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
                  {donePayable !== null ? (
                    <>
                      {" "}· bayar persis <b>{rupiah(donePayable)}</b>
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
                Tujuan QRIS lagi nggak bisa dibaca — hubungi admin KasirSolo
                ya, pesanannya tetap tercatat.
              </p>
            )
          ) : transferAvailable && payCfg ? (
            <>
              <p className="pay-detail-line">
                {payCfg.bankTransfer.bankName} · a.n.{" "}
                <b>{payCfg.bankTransfer.accountName}</b>
                {donePayable !== null ? (
                  <>
                    {" "}· bayar persis <b>{rupiah(donePayable)}</b>
                  </>
                ) : null}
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
              Tujuan transfer lagi nggak bisa dibaca — hubungi admin
              KasirSolo ya, pesanannya tetap tercatat.
            </p>
          )}
          <p className="proof-note">
            Sudah bayar? Upload bukti bayarnya di dashboard Blueprint Saya —
            statusnya langsung menunggu verifikasi admin.
          </p>
        </div>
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
      <div className="section checkout-gate">
        <button type="button" className="back-link" onClick={() => go({ name: "detail", slug: b.slug })}>
          ← {b.title}
        </button>
        <div style={{ marginTop: 8 }}>
          <span className="eyebrow">Checkout</span>
        </div>
        <h2 className="sec" style={{ fontSize: "clamp(26px,3.6vw,38px)" }}>
          Masuk dulu untuk checkout
        </h2>
        <p className="lead" style={{ marginBottom: 26 }}>
          Pembelian <b style={{ color: "var(--ink)" }}>{b.title}</b> paket {selectedPackageLabel(effectivePkg, b, entry)} dicatat atas Akun
          Kasolmu, jadi akses belajar terbuka untuk akun yang sama di semua
          perangkat sesudah terverifikasi.
        </p>
        {!selectedFree && freeCovering && (
          <div className="alert" role="alert" style={{ marginBottom: 18 }}>
            <b>Ada paket gratis yang isinya setara atau lebih lengkap</b>{" "}
            ({freeCovering.label}), jadi paket berbayar ini tidak perlu
            dibeli.{" "}
            <a className="legal-link" href={`/blueprint/${b.slug}/?paket=${freeCovering.key}`}>
              Ambil paket gratis di detail →
            </a>
          </div>
        )}
        <div className="cols checkout-gate-cols" style={{ marginTop: 0 }}>
          <KasolLogin
            onAuth={onAuth}
            tujuanSesudahMasuk={`/checkout/?slug=${encodeURIComponent(b.slug)}&paket=${effectivePkg}`}
          />
          <div className="panel checkout-gate-summary">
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
          <div
            className="panel checkout-account-panel"
            style={{ display: "flex", gap: 14, alignItems: "center" }}
          >
            {/* Foto/nama/WA satu sumber akun yang sama dengan
                dashboard (RPC account_my_profile). */}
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
            <div style={{ minWidth: 0 }}>
              <h3>Akun Kasol terhubung</h3>
              <p className="sub" style={{ marginBottom: 0 }}>
                Pembelian ini dicatat atas <b style={{ color: "var(--ink)" }}>{account.name}</b>{" "}
                · WA {account.whatsappMasked}. Akses belajar terbuka untuk akun
                ini sesudah admin memverifikasi pembayaran.
              </p>
            </div>
          </div>
          {!catalog.isPending && selectedFree && (
            <p className="alert" role="alert" style={{ margin: 0 }}>
              Paket ini <b>Gratis</b> — tidak perlu pembayaran. Ambil
              paketnya supaya klaimnya tercatat sebagai pesanan di
              akunmu; akses dan lisensi mengikuti pesanan yang
              terverifikasi.
            </p>
          )}
          {account && verifiedCovering && (
            <div className="alert" role="alert" style={{ margin: 0 }}>
              <b>Kamu sudah punya akses paket ini.</b> Pesanan{" "}
              {packageName(verifiedCovering.package, entry)} untuk {b.title}{" "}
              sudah terverifikasi di akunmu dan isinya setara atau lebih
              lengkap dari paket yang mau dibeli, jadi pembelian ini tidak
              perlu dan tidak bisa dilanjutkan.{" "}
              <button
                type="button"
                className="legal-link"
                onClick={() => go({ name: "learn", slug: b.slug })}
              >
                Buka halaman belajar →
              </button>
            </div>
          )}
          {!verifiedCovering && freeCovering && (
            <div className="alert" role="alert" style={{ margin: 0 }}>
              <b>Ada paket gratis yang isinya setara atau lebih lengkap.</b>{" "}
              Paket {freeCovering.label} untuk {b.title} gratis, jadi paket
              berbayar ini tidak perlu dibeli. Ambil paket gratisnya —
              klaimnya dicatat sebagai pesanan dan akses/lisensi mengikuti
              pesanan yang terverifikasi.{" "}
              <a
                className="legal-link"
                href={`/blueprint/${b.slug}/?paket=${freeCovering.key}`}
              >
                Ambil paket gratis di detail →
              </a>{" "}
              <button
                type="button"
                className="legal-link"
                onClick={() => go({ name: "learn", slug: b.slug })}
              >
                Preview belajar Bab 1–2
              </button>
            </div>
          )}
          {account && !purchaseBlocked && pendingCovering && (
            <div className="alert" role="alert" style={{ margin: 0 }}>
              <b>Pesanan paket ini sudah tercatat</b> dan sedang{" "}
              {statusLabel(pendingCovering.status).toLowerCase()}. Membeli
              lagi bisa membuat pesanan dobel — periksa dulu statusnya
              sebelum membayar.{" "}
              <button
                type="button"
                className="legal-link"
                onClick={() => go({ name: "mine" })}
              >
                Lihat status pesanan →
              </button>
            </div>
          )}
          {account && ownership.data?.ordersError && (
            <p className="alert" role="alert" style={{ margin: 0 }}>
              Riwayat pesananmu lagi nggak bisa dibaca ({ownership.data.ordersError}),
              jadi kepemilikan paket ini belum bisa dipastikan dari sini.
              Periksa Blueprint Saya dulu supaya tidak membeli dobel ya.
            </p>
          )}
          {!catalog.isPending && !canCheckout && !selectedFree && !purchaseBlocked && (
            <p className="alert" role="alert" style={{ margin: 0 }}>
              {!catalog.data?.reachable
                ? "Harga lagi nggak bisa dibaca, jadi belum bisa dipastikan. Coba lagi sebentar ya."
                : !isShown(entry)
                  ? "Blueprint ini belum ditampilkan untuk dijual, jadi checkout belum dibuka."
                  : resolvedPkg.reason === "bundle_app_empty"
                    ? "Paket aplikasi blueprint ini tidak tersedia karena aplikasi bundle-nya belum ditetapkan admin. Kembali ke detail untuk memilih paket lain."
                    : "Harga paket terpilih belum diisi admin. Kembali ke detail untuk memilih paket lain, atau coba lagi nanti."}
            </p>
          )}
          <div className="panel">
            <h3>Kode promo / referral</h3>
            <p className="sub">
              Punya kode promo atau kode referral pengundang? Masukkan di
              sini — keduanya bisa dipakai bersamaan, ringkasan pesanan
              langsung menyesuaikan. Kode referralmu sendiri tidak bisa
              dipakai.
            </p>
            <label className="field-label" htmlFor="kode-promo-referral">
              Kode promo / referral (opsional)
            </label>
            <div className="promo-row">
              <input
                id="kode-promo-referral"
                className="input promo-input"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.toUpperCase());
                  setCodeError("");
                }}
                onKeyDown={(e) => {
                  /* Enter di kolom kode = Pakai, bukan membuat pesanan. */
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitCode();
                  }
                }}
                {...FIELDS.validatePromo.promoCode}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="Mis. HEMAT50 atau MKS-XXXXXX"
                aria-describedby={codeError ? "kode-promo-referral-error" : undefined}
                aria-invalid={codeError ? true : undefined}
              />
              <button
                type="button"
                className="btn btn-deep promo-apply"
                disabled={!codeInput.trim() || applyCode.isPending || !canCheckout}
                onClick={submitCode}
              >
                {applyCode.isPending ? "Mengecek…" : "Pakai"}
              </button>
            </div>
            {codeError ? (
              <p
                className="alert"
                role="alert"
                id="kode-promo-referral-error"
                style={{ marginTop: 12 }}
              >
                {codeError}
              </p>
            ) : null}
            {promoApplied ? (
              <p className="promo-applied" role="status">
                <span>
                  Promo <b>{promoApplied.promoCode}</b> terpakai ✓ — potongan{" "}
                  <b className="promo-discount-text">
                    −{rupiah(promoApplied.discountAmount)}
                  </b>{" "}
                  dari {rupiah(promoApplied.originalAmount)}.
                </span>
                <button
                  type="button"
                  className="pay-copy promo-remove"
                  onClick={() => {
                    setPromoApplied(null);
                    setCodeError("");
                  }}
                >
                  Hapus promo
                </button>
              </p>
            ) : null}
            {checkoutReferralCode ? (
              <p className="promo-applied referral-applied" role="status">
                <span>
                  Referral <b>{checkoutReferralCode}</b> terpakai ✓
                  {referralSource === "link"
                    ? " — dari tautan pengundang, atribusi tercatat untuk pesanan ini."
                    : " — atribusi pengundang tercatat untuk pesanan ini."}
                </span>
                <button
                  type="button"
                  className="pay-copy promo-remove"
                  onClick={() => {
                    setReferral("");
                    setReferralSource("");
                    setCodeError("");
                  }}
                >
                  Hapus referral
                </button>
              </p>
            ) : null}
            {!promoApplied && !checkoutReferralCode && !codeError ? (
              <p className="proof-note">
                Kosongkan saja kalau tidak punya kode — harga paket tetap
                seperti di ringkasan.
              </p>
            ) : null}
            {/* Catatan paling bawah kartu ini (keputusan pemilik
                2026-12-16, sesudah kartu Metode pembayaran dihapus). */}
            <label className="field-label" htmlFor="catatan" style={{ marginTop: 16 }}>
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
          <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.55, margin: "6px 0 0" }}>
            {effectivePkg === "blueprint" ||
            effectivePkg === "blueprint_template" ||
            !b.appName?.trim()
              ? "Paket ini tidak termasuk lisensi aplikasi. Total di atas adalah harga yang tercatat untuk pesananmu."
              : `Total di atas adalah harga yang tercatat untuk pesananmu. Lisensi ${b.appName.trim()} menempel pada Akun Kasolmu, tanpa batas jumlah perangkat.${isTemplatePackage(effectivePkg) ? ` Template SOP ${b.title} dibuka di web sesudah terverifikasi, termasuk fitur edit dokumennya — tambah/hapus poin, simpan versi sendiri di akunmu, unduh PDF versi editmu; data produk/menu di ${b.appName.trim()} tetap kamu isi sendiri di aplikasinya.` : ""}`}
          </p>
          {claimMessage && (
            <p className="alert" role="status" style={{ marginTop: 12 }}>
              {claimMessage}
            </p>
          )}
          {selectedFree ? (
            <button
              type="button"
              className="btn btn-free checkout-submit-stable"
              style={{ width: "100%", marginTop: 12 }}
              disabled={claimFree.isPending || claimFree.isSuccess || Boolean(verifiedCovering)}
              onClick={() => {
                setClaimMessage("");
                claimFree.mutate();
              }}
            >
              {verifiedCovering
                ? "Sudah tercatat di akunmu"
                : claimFree.isPending
                  ? "Mengambil paket gratis…"
                  : "Ambil paket gratis →"}
            </button>
          ) : (
          <button
            type="submit"
            className="btn btn-lime checkout-submit-stable"
            style={{ width: "100%", marginTop: 12 }}
            disabled={
              create.isPending ||
              ownershipPending ||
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
                : ownershipPending
                ? "Memeriksa kepemilikan…"
                : purchaseBlocked
                  ? "Tidak perlu dibeli lagi"
                  : !canCheckout
                    ? "Belum bisa dibeli"
                  : !anyPaymentAvailable
                    ? "Pembayaran belum tersedia"
                    : "Buat Pesanan & Bayar →"}
          </button>
          )}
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

