/* Wrapper island halaman privat: QueryClient + sesi Akun Kasol +
   state server (pesanan/progress/worksheet/salinan template), sama
   seperti App() sumber. Sesi sebenarnya = Supabase Auth browser
   (persistSession di lib/supabase tim B); SESSION_KEY di sini hanya
   penanda UI "sudah masuk" untuk query key + polling, divalidasi
   ulang server tiap getState. Migrasi salinan template lokal sekali
   terjadi di dalam api.getState (lib/api tim B), bukan di sini. */
import { useEffect, useMemo, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { api, supabaseConfigured } from "./deps";
import {
  SESSION_KEY,
  bySlug,
  go,
  isBundledBlueprint,
  isPackageId,
  registerCatalogBlueprints,
  type PackageId,
} from "./shared";
import { KasolLogin } from "./auth";
import { Checkout } from "./checkout";
import { Mine } from "./mine";
import { Learn } from "./learn";
import { TemplateLibrary } from "./template";

export type PrivatePage = "masuk" | "checkout" | "saya" | "belajar" | "template";

export interface PrivateAppProps {
  page: PrivatePage;
  /** Slug blueprint (belajar/template; checkout membaca query bila kosong). */
  slug?: string;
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

function PrivateInner({ page, slug, doc }: PrivateAppProps) {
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
    const q = new URLSearchParams(window.location.search);
    const qSlug = q.get("slug") ?? q.get("blueprint") ?? slug ?? "";
    const qPkg = q.get("paket") ?? q.get("package") ?? q.get("pkg");
    return { slug: qSlug, pkg: (isPackageId(qPkg) ? qPkg : "blueprint_app") as PackageId };
  });
  const [initialChapter] = useState(() => {
    if (page !== "belajar" || typeof window === "undefined") return undefined;
    const bab = Number(new URLSearchParams(window.location.search).get("bab"));
    return Number.isInteger(bab) && bab >= 1 ? bab - 1 : undefined;
  });

  /* Katalog live: daftarkan blueprint di luar 6 bawaan supaya
     checkout/Blueprint Saya benar untuk semua 37 blueprint tampil. */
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
              o.package === "blueprint_app_template",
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
              o.package === "blueprint_app_template",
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
      if (!isBundledBlueprint(b.slug)) {
        return (
          <div className="section" style={{ textAlign: "center" }}>
            <h2 className="sec">Belajar {b.title}</h2>
            <p style={{ color: "var(--muted)", marginTop: 8 }}>
              {activeSlugs.has(b.slug)
                ? "Pesananmu sudah terverifikasi. Materi blueprint ini dibuka dari halaman detailnya — preview Bab 1–2 dan daftar bab lengkap ada di sana."
                : "Preview Bab 1–2 blueprint ini bisa dibaca gratis di halaman detailnya. Bab berikutnya terbuka sesudah pesanan terverifikasi."}
            </p>
            <button
              type="button"
              className="btn btn-deep"
              style={{ marginTop: 12 }}
              onClick={() => go({ name: "detail", slug: b.slug, tab: "materi" })}
            >
              Ke Detail Blueprint
            </button>
          </div>
        );
      }
      /* Paket terpilih untuk CTA di mode belajar: paket pesanan
         blueprint ini bila ada, selain itu default sumber. */
      const orderPkg = orders.find((o) => o.blueprintSlug === b.slug)?.package;
      return (
        <Learn
          b={b}
          go={go}
          account={account}
          token={token}
          active={activeSlugs.has(b.slug)}
          pending={pendingSlugs.has(b.slug)}
          progress={progress}
          worksheet={worksheet}
          pkg={isPackageId(orderPkg) ? orderPkg : "blueprint_app"}
          initialChapter={initialChapter}
        />
      );
    }
    case "template": {
      const b = bySlug(slug ?? "");
      if (!isBundledBlueprint(b.slug)) {
        return (
          <div className="section" style={{ textAlign: "center" }}>
            <h2 className="sec">Template SOP {b.title}</h2>
            <p style={{ color: "var(--muted)", marginTop: 8 }}>
              Daftar dokumen Template SOP blueprint ini ada di tab
              Template halaman detailnya. Set lengkap terbuka di paket
              +Template sesudah pesanan terverifikasi.
            </p>
            <button
              type="button"
              className="btn btn-deep"
              style={{ marginTop: 12 }}
              onClick={() => go({ name: "detail", slug: b.slug, tab: "template" })}
            >
              Ke Detail Blueprint
            </button>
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
