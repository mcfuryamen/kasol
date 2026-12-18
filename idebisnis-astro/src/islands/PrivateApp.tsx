/* Wrapper island halaman privat: QueryClient + sesi Akun Kasol +
   state server (pesanan/progress/worksheet/salinan template), sama
   seperti App() sumber. Sesi sebenarnya = Supabase Auth browser
   (persistSession di lib/supabase tim B); SESSION_KEY di sini hanya
   penanda UI "sudah masuk" untuk query key + polling, divalidasi
   ulang server tiap getState. Migrasi salinan template lokal sekali
   terjadi di dalam api.getState (lib/api tim B), bukan di sini. */
import {
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  api,
  chaptersFor,
  supabaseConfigured,
  templatesFor,
} from "./deps";
import {
  SESSION_KEY,
  bySlug,
  go,
  isPackageId,
  isShown,
  registerCatalogBlueprints,
  type PackageId,
} from "./shared";
import {
  KasolLogin,
} from "./auth";
import {
  Checkout,
} from "./checkout";
import {
  Mine,
} from "./mine";
import {
  Learn,
} from "./learn";
import {
  TemplateLibrary,
} from "./template";
import { PACKAGE_TEMPLATE } from "../lib/package";

export type PrivatePage = "masuk" | "checkout" | "saya" | "belajar" | "template";

export interface PrivateAppProps {
  page: PrivatePage;
  /** Slug blueprint (belajar/template; checkout membaca query bila kosong). */
  slug?: string;
  /** Judul blueprint dari halaman statis (belajar/template):
      identitas mode belajar/template benar seketika tanpa
      menunggu katalog live termuat. */
  title?: string;
  /** Id dokumen template (template/[slug]/[doc]). */
  doc?: string;
}

const queryClient = new QueryClient();

export default function PrivateApp(props: PrivateAppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <PrivateInner {...props} />
    </QueryClientProvider>
  );
}

function PrivateInner({ page, slug, title, doc }: PrivateAppProps) {
  /* Identitas blueprint belajar/template dari halaman statisnya
     sendiri: mode belajar/dokumen yang diklik langsung benar
     blueprint-nya, tidak menunggu katalog live (±147KB) dan
     tidak jatuh ke blueprint pertama. Katalog live yang tiba
     belakangan menimpa entri ini dengan foto/kategori aslinya. */
  if (slug && title) {
    registerCatalogBlueprints([
      {
        websiteSlug: slug,
        name: title,
        category: "",
        imageUrl: null,
        bundleApp: "",
        featured: false,
      },
    ]);
  }
  const [token, setTokenState] = useState<string>(() => {
    try {
      return window.localStorage.getItem(SESSION_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const setToken = (next: string) => {
    setTokenState(next);
    try {
      if (next) window.localStorage.setItem(SESSION_KEY, next);
      else window.localStorage.removeItem(SESSION_KEY);
    } catch {
      /* session persistence is best-effort */
    }
  };

  /* Checkout: paket + blueprint dari query (?slug=&paket=, alias
     blueprint/package/pkg diterima), sama seperti paket terpilih di
     detail yang terbawa masuk. Tanpa slug sah -> katalog. */
  const [checkoutParams] = useState(() => {
    if (page !== "checkout" || typeof window === "undefined") return null;
    /* Di ruang preview query rute shell adalah sumber paling
       segar: sinkron URL (pushState) bisa ditolak webview,
       sehingga location.search/hash masih rute sebelumnya dan
       slug checkout hilang/tertukar. Di hosting biasa penanda
       ini tidak ada; query URL yang dipakai. */
    const spaceQuery = (window as unknown as { __spaceRouteQuery?: string })
      .__spaceRouteQuery;
    const hashQuery = window.location.hash.split("?")[1] ?? "";
    const q = new URLSearchParams(
      spaceQuery || window.location.search.replace(/^\?/, "") || hashQuery,
    );
    const qSlug = q.get("slug") ?? q.get("blueprint") ?? slug ?? "";
    const qPkg = q.get("paket") ?? q.get("package") ?? q.get("pkg");
    /* Tanpa paket eksplisit di query: bawaan = paket pertama
       template bersama (Blueprint Saja), BUKAN kunci lama
       blueprint_app; checkout lalu memilih paket bawaan
       template bersama (gratis dulu, lalu termurah
       ditawarkan) sesudah katalog terbaca. */
    return {
      slug: qSlug,
      pkg: (isPackageId(qPkg) ? qPkg : PACKAGE_TEMPLATE[0].key) as PackageId,
    };
  });
  const [initialChapter] = useState(() => {
    if (page !== "belajar" || typeof window === "undefined") return undefined;
    /* ?bab=N dari kartu bab tab Materi detail. Di ruang preview
       hash-router query-nya bisa tinggal di hash
       (#/belajar/<slug>/?bab=N) bila sinkron URL ditolak webview,
       jadi baca keduanya — bab yang diklik yang dibuka, bukan
       selalu bab pertama. */
    const spaceQuery = (window as unknown as { __spaceRouteQuery?: string })
      .__spaceRouteQuery;
    const fromSpace = spaceQuery
      ? new URLSearchParams(spaceQuery).get("bab")
      : null;
    const fromSearch = new URLSearchParams(window.location.search).get("bab");
    const hashQuery = window.location.hash.split("?")[1] ?? "";
    const bab = Number(
      fromSpace ?? fromSearch ?? new URLSearchParams(hashQuery).get("bab"),
    );
    return Number.isInteger(bab) && bab >= 1 ? bab - 1 : undefined;
  });

  /* Katalog live: daftarkan identitas semua blueprint katalog
     supaya checkout/Blueprint Saya/belajar/template benar dari
     data live, bukan salinan bundel. */
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api.getCatalog({}),
    staleTime: 60_000,
  });
  if (catalog.data?.entries) registerCatalogBlueprints(catalog.data.entries);

  const state = useQuery({
    queryKey: ["state", token],
    queryFn: () => api.getState({ sessionToken: token }),
    /* Status pesanan diubah admin; polling berkala supaya akses
       belajar terbuka sendiri sesudah terverifikasi tanpa pembeli
       harus memuat ulang halaman. */
    refetchInterval: token ? 30_000 : false,
  });
  const account = state.data?.account ?? null;

  /* Konten CMS Supabase (bab/worksheet/SOP) hanya blueprint
     yang sedang dibuka: belajar/template/checkout satu slug,
     dashboard slug pesanan+favorit. Dulu 44 blueprint sekaligus
     (±1,2MB) — lewat transport ruang/webview muatan itu sering
     gagal/timeout dan klik kartu bab/dokumen jatuh ke halaman
     kosong "belum terbaca" padahal datanya ada. Dimuat ulang
     sesudah login supaya pembeli terverifikasi menerima isi
     penuh Bab 3+/SOP dari server. */
  const cmsSlugs =
    page === "belajar" || page === "template"
      ? slug
        ? [slug]
        : []
      : page === "checkout"
        ? checkoutParams?.slug
          ? [checkoutParams.slug]
          : []
        : page === "saya" && state.data
          ? [
              ...new Set([
                ...state.data.orders.map((o) => o.blueprintSlug),
                ...state.data.favorites,
              ]),
            ]
          : [];
  const cms = useQuery({
    queryKey: ["cms", token, cmsSlugs.join(",")],
    queryFn: () => api.getCmsContent({ slugs: cmsSlugs }),
    enabled: cmsSlugs.length > 0,
    staleTime: 60_000,
  });
  void cms.data?.signature;

  /* Atribusi referral ?ref= yang tersimpan ditempel ke akun
     sesudah masuk (RPC Supabase), sekali per kode per sesi. */
  useEffect(() => {
    if (!token || !state.data?.account) return;
    try {
      const raw = window.localStorage.getItem("idebisnis-referral");
      const parsed = raw ? (JSON.parse(raw) as { code?: string; at?: number }) : null;
      const code = parsed?.code ?? "";
      if (!code) return;
      if (parsed?.at && Date.now() - parsed.at > 30 * 24 * 3600_000) return;
      const marker = `idebisnis-referral-captured-${code}`;
      if (window.sessionStorage.getItem(marker)) return;
      window.sessionStorage.setItem(marker, "1");
      void api.captureReferralAttribution({ code });
    } catch {
      /* atribusi best-effort; kode tetap terbawa checkout */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, state.data?.account?.referralCode]);

  const orders = state.data?.orders ?? [];
  const progress = state.data?.progress ?? [];
  const worksheet = state.data?.worksheet ?? [];
  const templateEdits = state.data?.templateEdits ?? [];

  // Penanda tersimpan tapi sesi sudah tidak sah: bersihkan supaya UI
  // kembali ke keadaan belum masuk.
  useEffect(() => {
    if (token && state.data && !state.data.account) setToken("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, state.data]);

  const activeSlugs = useMemo(
    () =>
      new Set(
        orders.filter((o) => o.status === "terverifikasi").map((o) => o.blueprintSlug),
      ),
    [orders],
  );
  const pendingSlugs = useMemo(
    () =>
      new Set(
        orders
          .filter(
            (o) =>
              o.status === "menunggu_pembayaran" ||
              o.status === "menunggu_verifikasi",
          )
          .map((o) => o.blueprintSlug),
      ),
    [orders],
  );
  const templateSlugs = useMemo(
    () =>
      new Set(
        orders
          .filter(
            (o) =>
              o.status === "terverifikasi" &&
              (o.package === "blueprint_app_template" ||
                o.package === "blueprint_template"),
          )
          .map((o) => o.blueprintSlug),
      ),
    [orders],
  );
  const pendingTemplateSlugs = useMemo(
    () =>
      new Set(
        orders
          .filter(
            (o) =>
              (o.status === "menunggu_pembayaran" ||
                o.status === "menunggu_verifikasi") &&
              (o.package === "blueprint_app_template" ||
                o.package === "blueprint_template"),
          )
          .map((o) => o.blueprintSlug),
      ),
    [orders],
  );

  if (!supabaseConfigured) {
    /* Keadaan belum terkonfigurasi jujur: tidak mengarang data,
       tidak menampilkan login/pesanan seolah jalan. Narasi ke
       pengguna tanpa nama backend. */
    return (
      <div className="section" style={{ textAlign: "center" }}>
        <h2 className="sec">Layanan akun belum tersambung</h2>
        <p style={{ color: "var(--muted)", marginTop: 8 }}>
          Masuk Akun Kasol, pesanan, dan progress belajar belum bisa
          dibaca di alamat ini. Coba lagi nanti ya, atau lihat-lihat
          dulu katalog blueprint-nya.
        </p>
        <button
          type="button"
          className="btn btn-deep"
          style={{ marginTop: 12 }}
          onClick={() => go({ name: "catalog" })}
        >
          Ke Katalog
        </button>
      </div>
    );
  }

  if (state.isPending) {
    return (
      <p className="section" style={{ textAlign: "center", color: "var(--muted)" }}>
        Memuat…
      </p>
    );
  }
  if (state.error) {
    return (
      <div className="section" style={{ textAlign: "center" }}>
        <p style={{ color: "var(--muted)" }}>Data gagal dimuat.</p>
        <button
          type="button"
          onClick={() => state.refetch()}
          className="btn btn-deep"
          style={{ marginTop: 12 }}
        >
          Coba lagi
        </button>
      </div>
    );
  }

  switch (page) {
    case "masuk":
      return account ? (
        <div className="section" style={{ textAlign: "center" }}>
          <h2 className="sec">Kamu sudah masuk</h2>
          <p style={{ color: "var(--muted)", marginTop: 8 }}>
            {account.name} · {account.whatsappMasked}
          </p>
          <button
            type="button"
            className="btn btn-deep"
            style={{ marginTop: 12 }}
            onClick={() => go({ name: "mine" })}
          >
            Ke Blueprint Saya
          </button>
        </div>
      ) : (
        <div className="section" style={{ maxWidth: 520, margin: "0 auto" }}>
          <KasolLogin
            onAuth={(next) => {
              setToken(next);
              go({ name: "mine" });
            }}
          />
        </div>
      );
    case "checkout": {
      if (!checkoutParams?.slug) {
        return (
          <div className="section" style={{ textAlign: "center" }}>
            <p style={{ color: "var(--muted)" }}>
              Pilih blueprint dan paketnya dulu dari katalog ya.
            </p>
            <button
              type="button"
              className="btn btn-deep"
              style={{ marginTop: 12 }}
              onClick={() => go({ name: "catalog" })}
            >
              Ke Katalog
            </button>
          </div>
        );
      }
      const b = bySlug(checkoutParams.slug);
      const checkoutEntry =
        catalog.data?.entries.find(
          (e) => e.websiteSlug === checkoutParams.slug,
        ) ?? null;
      /* Slug tak dikenal / blueprint dimatikan tidak pernah jatuh
         ke blueprint lain: katalog belum tiba = memuat, katalog
         gagal = belum terbaca, katalog terbaca tapi slug tidak
         ada/tidak tampil = tidak ditemukan jujur. */
      if (catalog.isPending) {
        return (
          <p className="section" style={{ textAlign: "center", color: "var(--muted)" }}>
            Memuat checkout…
          </p>
        );
      }
      if (!b || !checkoutEntry || !isShown(checkoutEntry)) {
        const unreachable = catalog.data && !catalog.data.reachable;
        return (
          <div className="section" style={{ textAlign: "center" }}>
            <p style={{ color: "var(--muted)" }}>
              {unreachable
                ? "Blueprint ini belum terbaca dari server, jadi checkoutnya belum bisa dibuka. Coba lagi sebentar ya."
                : "Blueprint ini tidak ditemukan atau belum ditampilkan untuk dijual, jadi checkoutnya tidak bisa dibuka."}
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 12 }}>
              {unreachable ? (
                <button
                  type="button"
                  className="btn btn-deep"
                  onClick={() => catalog.refetch()}
                >
                  Coba lagi
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => go({ name: "catalog" })}
              >
                Ke Katalog
              </button>
            </div>
          </div>
        );
      }
      return (
        <Checkout
          b={b}
          pkg={checkoutParams.pkg}
          go={go}
          account={account}
          token={token}
          onAuth={setToken}
        />
      );
    }
    case "saya":
      return (
        <Mine
          go={go}
          account={account}
          token={token}
          onAuth={setToken}
          orders={orders}
          ordersError={state.data?.ordersError ?? null}
          progress={progress}
          worksheet={worksheet}
          favorites={state.data?.favorites ?? []}
          referral={state.data?.referral ?? null}
        />
      );
    case "belajar": {
      const b = bySlug(slug ?? "");
      if (!b) {
        return (
          <div className="section" style={{ textAlign: "center" }}>
            <p style={{ color: "var(--muted)" }}>
              {catalog.isPending
                ? "Memuat materi…"
                : "Blueprint ini tidak ditemukan atau belum terbaca dari server."}
            </p>
            {!catalog.isPending && (
              <button
                type="button"
                className="btn btn-deep"
                style={{ marginTop: 12 }}
                onClick={() => go({ name: "catalog" })}
              >
                Ke Katalog
              </button>
            )}
          </div>
        );
      }
      /* Identitas blueprint dari judul halaman statis (di atas),
         jadi mode belajar hanya menunggu CMS blueprint ini
         sendiri — bukan katalog live. Bab yang diklik langsung
         terbuka, preview Bab 1–2 gratis tanpa login. */
      if (cms.isPending) {
        return (
          <p className="section" style={{ textAlign: "center", color: "var(--muted)" }}>
            Memuat materi…
          </p>
        );
      }
      if (chaptersFor(b).length === 0) {
        return (
          <div className="section" style={{ textAlign: "center" }}>
            <h2 className="sec">Belajar {b.title}</h2>
            <p style={{ color: "var(--muted)", marginTop: 8 }}>
              Materi blueprint ini belum terbaca dari server. Coba muat
              lagi sebentar ya.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 12 }}>
              <button
                type="button"
                className="btn btn-deep"
                onClick={() => cms.refetch()}
              >
                Coba muat lagi
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => go({ name: "detail", slug: b.slug, tab: "materi" })}
              >
                Ke Detail Blueprint
              </button>
            </div>
          </div>
        );
      }
      return (
        <Learn
          b={b}
          go={go}
          account={account}
          token={token}
          active={activeSlugs.has(b.slug)}
          ownedPackageKeys={orders
            .filter(
              (o) => o.status === "terverifikasi" && o.blueprintSlug === b.slug,
            )
            .map((o) => o.package)}
          ownedSlugs={[...activeSlugs]}
          pending={pendingSlugs.has(b.slug)}
          progress={progress}
          worksheet={worksheet}
          initialChapter={initialChapter}
        />
      );
    }
    case "template": {
      const b = bySlug(slug ?? "");
      if (!b) {
        return (
          <div className="section" style={{ textAlign: "center" }}>
            <p style={{ color: "var(--muted)" }}>
              {catalog.isPending
                ? "Memuat dokumen…"
                : "Blueprint ini tidak ditemukan atau belum terbaca dari server."}
            </p>
            {!catalog.isPending && (
              <button
                type="button"
                className="btn btn-deep"
                style={{ marginTop: 12 }}
                onClick={() => go({ name: "catalog" })}
              >
                Ke Katalog
              </button>
            )}
          </div>
        );
      }
      /* Sama seperti belajar: hanya menunggu CMS blueprint ini,
         dokumen yang diklik langsung terbuka. */
      if (cms.isPending) {
        return (
          <p className="section" style={{ textAlign: "center", color: "var(--muted)" }}>
            Memuat dokumen…
          </p>
        );
      }
      if (templatesFor(b.slug).documents.length === 0) {
        return (
          <div className="section" style={{ textAlign: "center" }}>
            <h2 className="sec">Template SOP {b.title}</h2>
            <p style={{ color: "var(--muted)", marginTop: 8 }}>
              Dokumen Template SOP blueprint ini belum terbaca dari
              server. Coba muat lagi sebentar ya.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 12 }}>
              <button
                type="button"
                className="btn btn-deep"
                onClick={() => cms.refetch()}
              >
                Coba muat lagi
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => go({ name: "detail", slug: b.slug, tab: "template" })}
              >
                Ke Detail Blueprint
              </button>
            </div>
          </div>
        );
      }
      return (
        <TemplateLibrary
          b={b}
          go={go}
          account={account}
          token={token}
          templateActive={templateSlugs.has(b.slug)}
          pendingTemplate={pendingTemplateSlugs.has(b.slug)}
          initialDocId={doc}
          templateEdits={templateEdits}
        />
      );
    }
  }
}
