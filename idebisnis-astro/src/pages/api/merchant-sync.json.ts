/**
 * POST /api/merchant-sync.json — upsert blueprint Ide Bisnis ke
 * Google Merchant Center lewat Merchant API v1 (perintah Amin
 * 2026-12-21). Server-only, tanpa dependency baru: JWT RS256
 * service account ditandatangani WebCrypto bawaan runtime,
 * ditukar OAuth token scope auth/content.
 *
 * Gerbang: header `x-mesin-key` harus sama dengan env server
 * MESIN_ARTIKEL_KEY atau CRON_SECRET (pola mesin existing;
 * `Authorization: Bearer <CRON_SECRET>` pola cron Vercel juga
 * diterima). Tanpa kedua env itu endpoint mati jujur (503) —
 * tidak pernah terbuka tanpa kunci.
 *
 * Env server yang dibaca (nilai tidak pernah dilog/dibalikan):
 * - GOOGLE_MERCHANT_SERVICE_ACCOUNT_JSON (wajib): JSON kunci
 *   service account (atau base64 dari JSON itu).
 * - GOOGLE_MERCHANT_ACCOUNT_ID (opsional): default 724960191.
 * - GOOGLE_MERCHANT_DEVELOPER_EMAIL (opsional): email manusia
 *   kontak developer untuk developerRegistration:registerGcp
 *   bila proyek GCP belum terdaftar. Google menolak email
 *   service account di sini, dan registerGcp menuntut akses
 *   ADMIN di Merchant Center — service account peran Standar
 *   akan ditolak; statusnya dilaporkan apa adanya di respons
 *   dan sinkronisasi tetap dicoba (mungkin sudah terdaftar).
 * - GOOGLE_MERCHANT_DATA_SOURCE (opsional): pin nama data
 *   source API, mis. accounts/724960191/dataSources/123.
 *   Tanpa ini: data source primary API id/ID yang sudah ada
 *   dipakai ulang; bila belum ada, dibuat baru. Feed file
 *   merchant-feed.xml TIDAK bisa di-insert lewat API (hanya
 *   data source tipe API yang bisa), jadi produk API hidup di
 *   data source primary API tersendiri dengan offerId yang
 *   sama persis dengan id feed (slug katalog).
 *
 * Produk: katalog segar Supabase (catalog-server, status
 * tampil+visible+active saja; katalog gagal dibaca = 502,
 * snapshot basi tidak pernah dikirim ke Merchant). Harga =
 * paket berbayar termurah yang benar-benar ditawarkan
 * (resolusi lib/package, sama dengan feed existing; paket
 * gratis tidak jadi harga Merchant). Blueprint tanpa paket
 * berbayar dilewati dan dilaporkan. Insert dengan identitas
 * sama (id~ID~offerId) mengganti entri lama = upsert.
 *
 * Body JSON opsional: { "dryRun": true } hanya memeriksa
 * auth/registrasi/data source + menyusun produk tanpa menulis
 * apa pun ke Google; { "limit": n } membatasi jumlah produk
 * (uji satu dulu); { "slugs": ["..."] } hanya slug katalog
 * tertentu.
 */
import type { APIRoute } from "astro";
import { ambilKatalogSegar } from "../../data/catalog-server";
import type { LiveEntry } from "../../data/catalog-live";
import { resolvePackage, type PackageKey } from "../../lib/package";
import { cloudinaryImage, SITE_ORIGIN } from "../../lib/seo";

export const prerender = false;

const env = (nama: string): string =>
  (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.[nama] ?? "";

const ACCOUNT_ID = env("GOOGLE_MERCHANT_ACCOUNT_ID").trim() || "724960191";
const CONTENT_LANGUAGE = "id";
const FEED_LABEL = "ID";
const SCOPE = "https://www.googleapis.com/auth/content";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const MERCHANT_API = "https://merchantapi.googleapis.com";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

/** Banding kunci tahan timing, tanpa membocorkan panjang isi. */
const kunciSama = (a: string, b: string): boolean => {
  if (!a || !b) return false;
  let beda = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    beda |= (a.charCodeAt(i % a.length) || 0) ^ (b.charCodeAt(i % b.length) || 0);
  }
  return beda === 0;
};

const gerbangLolos = (request: Request): boolean => {
  const mesin = env("MESIN_ARTIKEL_KEY").trim();
  const cron = env("CRON_SECRET").trim();
  const header = request.headers.get("x-mesin-key")?.trim() ?? "";
  const bearer = (request.headers.get("authorization") ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim();
  return (
    kunciSama(header, mesin) ||
    kunciSama(header, cron) ||
    kunciSama(bearer, cron)
  );
};

/* ---------- OAuth service account (JWT RS256, WebCrypto) ---------- */

interface ServiceAccount {
  client_email: string;
  private_key: string;
  private_key_id?: string;
}

const b64url = (data: ArrayBuffer | Uint8Array | string): string => {
  const bytes =
    typeof data === "string"
      ? new TextEncoder().encode(data)
      : data instanceof Uint8Array
        ? data
        : new Uint8Array(data);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

function parseServiceAccount(): ServiceAccount {
  const raw = env("GOOGLE_MERCHANT_SERVICE_ACCOUNT_JSON").trim();
  if (!raw) throw new Error("env GOOGLE_MERCHANT_SERVICE_ACCOUNT_JSON kosong");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    /* Cadangan: nilai env berupa base64 dari JSON kunci. */
    try {
      parsed = JSON.parse(atob(raw.replace(/\s+/g, "")));
    } catch {
      throw new Error("GOOGLE_MERCHANT_SERVICE_ACCOUNT_JSON bukan JSON valid");
    }
  }
  const sa = parsed as Partial<ServiceAccount>;
  if (!sa.client_email || !sa.private_key) {
    throw new Error("JSON service account tidak memuat client_email/private_key");
  }
  return sa as ServiceAccount;
}

async function accessToken(sa: ServiceAccount): Promise<string> {
  const pem = sa.private_key.replace(/\\n/g, "\n");
  const derB64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");
  const der = Uint8Array.from(atob(derB64), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    "pkcs8",
    der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: "RS256",
    typ: "JWT",
    ...(sa.private_key_id ? { kid: sa.private_key_id } : {}),
  };
  const claims = {
    iss: sa.client_email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600,
  };
  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  );
  const assertion = `${unsigned}.${b64url(signature)}`;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const body = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !body.access_token) {
    throw new Error(
      `tukar token Google gagal HTTP ${res.status}: ${body.error ?? ""} ${body.error_description ?? ""}`.trim(),
    );
  }
  return body.access_token;
}

/* ---------- Panggilan Merchant API ---------- */

interface HasilApi {
  ok: boolean;
  status: number;
  body: Record<string, any>;
  pesan: string;
}

async function panggilApi(
  token: string,
  method: string,
  url: string,
  payload?: unknown,
): Promise<HasilApi> {
  for (let percobaan = 0; percobaan < 2; percobaan++) {
    try {
      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(payload !== undefined
            ? { "Content-Type": "application/json" }
            : {}),
        },
        body: payload !== undefined ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(30000),
      });
      const body = (await res.json().catch(() => ({}))) as Record<string, any>;
      const pesan = String(
        body?.error?.message ?? body?.error?.status ?? "",
      ).slice(0, 300);
      /* 429/5xx dicoba sekali lagi; selain itu apa adanya. */
      if ((res.status === 429 || res.status >= 500) && percobaan === 0) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      return { ok: res.ok, status: res.status, body, pesan };
    } catch (e) {
      if (percobaan === 0) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      return {
        ok: false,
        status: 0,
        body: {},
        pesan: e instanceof Error ? e.message.slice(0, 300) : "fetch gagal",
      };
    }
  }
  return { ok: false, status: 0, body: {}, pesan: "tidak terjangkau" };
}

/**
 * Registrasi developer proyek GCP (satu kali). Sudah terdaftar
 * = lanjut. Belum + ada email developer manusia = coba
 * registerGcp (butuh ADMIN; peran Standar ditolak Google dan
 * penolakannya dilaporkan, bukan disembunyikan).
 */
async function pastikanRegistrasi(
  token: string,
  dryRun: boolean,
): Promise<Record<string, unknown>> {
  const url = `${MERCHANT_API}/accounts/v1/accounts/${ACCOUNT_ID}/developerRegistration`;
  const cek = await panggilApi(token, "GET", url);
  const gcpIds = Array.isArray(cek.body?.gcpIds) ? cek.body.gcpIds : [];
  if (cek.ok && gcpIds.length > 0) {
    return { status: "terdaftar", gcpIds };
  }
  const email = env("GOOGLE_MERCHANT_DEVELOPER_EMAIL").trim();
  if (!email || email.endsWith(".gserviceaccount.com")) {
    return {
      status: "belum_terdaftar_atau_tidak_terbaca",
      http: cek.status,
      pesan: cek.pesan,
      catatan:
        "Isi env GOOGLE_MERCHANT_DEVELOPER_EMAIL dengan email manusia kontak developer, lalu panggil lagi; registerGcp menuntut akses ADMIN di Merchant Center (service account Standar akan ditolak).",
    };
  }
  if (dryRun) {
    return { status: "belum_terdaftar", http: cek.status, pesan: cek.pesan };
  }
  const daftar = await panggilApi(token, "POST", `${url}:registerGcp`, {
    developerEmail: email,
  });
  return daftar.ok
    ? { status: "baru_terdaftar", gcpIds: daftar.body?.gcpIds ?? [] }
    : {
        status: "registrasi_ditolak",
        http: daftar.status,
        pesan: daftar.pesan,
        catatan:
          "registerGcp menuntut akses ADMIN; naikkan peran service account sementara atau daftarkan proyek GCP dari akun Admin, sesudah itu peran Standar cukup untuk sinkronisasi produk.",
      };
}

/**
 * Data source primary API untuk id/ID: pakai yang sudah ada,
 * buat bila belum ada (kecuali dryRun). Feed file existing
 * tidak memenuhi syarat insert API.
 */
async function pastikanDataSource(
  token: string,
  dryRun: boolean,
): Promise<{ name: string | null; status: string; pesan?: string }> {
  const pin = env("GOOGLE_MERCHANT_DATA_SOURCE").trim();
  if (pin) return { name: pin, status: "dari_env" };
  const daftar = await panggilApi(
    token,
    "GET",
    `${MERCHANT_API}/datasources/v1/accounts/${ACCOUNT_ID}/dataSources?pageSize=1000`,
  );
  if (!daftar.ok) {
    return { name: null, status: "gagal_membaca", pesan: `HTTP ${daftar.status} ${daftar.pesan}` };
  }
  const sources = Array.isArray(daftar.body?.dataSources)
    ? daftar.body.dataSources
    : [];
  const cocok = sources.find((s: Record<string, any>) => {
    const p = s?.primaryProductDataSource;
    if (!p || s?.input !== "API") return false;
    const bahasaOk = !p.contentLanguage || p.contentLanguage === CONTENT_LANGUAGE;
    const labelOk = !p.feedLabel || p.feedLabel === FEED_LABEL;
    const negaraOk =
      !Array.isArray(p.countries) ||
      p.countries.length === 0 ||
      p.countries.includes(FEED_LABEL);
    return bahasaOk && labelOk && negaraOk;
  });
  if (cocok?.name) return { name: String(cocok.name), status: "sudah_ada" };
  if (dryRun) return { name: null, status: "belum_ada_akan_dibuat" };
  const buat = await panggilApi(
    token,
    "POST",
    `${MERCHANT_API}/datasources/v1/accounts/${ACCOUNT_ID}/dataSources`,
    {
      displayName: "Ide Bisnis API (merchant-sync)",
      primaryProductDataSource: {
        contentLanguage: CONTENT_LANGUAGE,
        feedLabel: FEED_LABEL,
        countries: [FEED_LABEL],
      },
    },
  );
  return buat.ok && buat.body?.name
    ? { name: String(buat.body.name), status: "baru_dibuat" }
    : {
        name: null,
        status: "gagal_membuat",
        pesan: `HTTP ${buat.status} ${buat.pesan}`,
      };
}

/* ---------- Pemetaan blueprint -> ProductInput ---------- */

const PAKET_KEYS: PackageKey[] = [
  "blueprint",
  "blueprint_template",
  "blueprint_app_template",
];

/** Harga paket berbayar termurah yang ditawarkan; null = tidak ada. */
function hargaMerchant(e: LiveEntry): number | null {
  const harga: number[] = [];
  for (const key of PAKET_KEYS) {
    const r = resolvePackage(e, key);
    if (!r.available || !r.sourceKey) continue;
    const price = e.packages[r.sourceKey]?.price;
    if (typeof price === "number" && price > 0) harga.push(price);
  }
  return harga.length ? Math.min(...harga) : null;
}

function productInput(e: LiveEntry, harga: number): Record<string, unknown> {
  const deskripsi = (e.description ?? e.seo?.description ?? e.name)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 5000);
  return {
    offerId: e.catalogSlug,
    contentLanguage: CONTENT_LANGUAGE,
    feedLabel: FEED_LABEL,
    productAttributes: {
      title: `Panduan Digital Blueprint Bisnis ${e.name}`.slice(0, 150),
      description: `Produk digital: panduan bisnis online dari PT Mesin Kasir Solo, dibaca di web Ide Bisnis sesudah pembayaran terverifikasi. Bukan barang fisik, tidak ada pengiriman barang. ${deskripsi} Angka modal/margin/balik modal adalah estimasi contoh, bukan janji penghasilan.`.slice(0,5000),
      link: `${SITE_ORIGIN}/blueprint/${e.slug}/`,
      ...(e.imageUrl
        ? { imageLink: cloudinaryImage(e.imageUrl, 1200) ?? e.imageUrl }
        : {}),
      price: {
        amountMicros: String(Math.round(harga) * 1_000_000),
        currencyCode: "IDR",
      },
      availability: "IN_STOCK",
      condition: "NEW",
      brand: "PT Mesin Kasir Solo",
      identifierExists: false,
      googleProductCategory: "Media > Books > E-Books",
      productTypes: [`Blueprint Bisnis Digital > ${e.category}`],
    },
  };
}

/* ---------- Handler ---------- */

export const POST: APIRoute = async ({ request }) => {
  if (!env("MESIN_ARTIKEL_KEY").trim() && !env("CRON_SECRET").trim()) {
    return json(503, {
      ok: false,
      error: "gerbang_belum_diatur",
      pesan:
        "Env MESIN_ARTIKEL_KEY atau CRON_SECRET belum terisi di server ini; endpoint merchant-sync mati sampai salah satunya diatur.",
    });
  }
  if (!gerbangLolos(request)) {
    return json(401, { ok: false, error: "kunci_salah" });
  }

  const opsi = (await request.json().catch(() => ({}))) as {
    dryRun?: unknown;
    limit?: unknown;
    slugs?: unknown;
  };
  const dryRun = opsi.dryRun === true;
  const limit =
    typeof opsi.limit === "number" && opsi.limit > 0
      ? Math.floor(opsi.limit)
      : null;
  const slugs = Array.isArray(opsi.slugs)
    ? new Set(opsi.slugs.filter((s): s is string => typeof s === "string"))
    : null;

  const katalog = await ambilKatalogSegar();
  if (!katalog) {
    return json(502, {
      ok: false,
      error: "katalog_gagal_dibaca",
      pesan:
        "Katalog segar Supabase tidak terjangkau; sinkronisasi dibatalkan supaya harga/status basi tidak terkirim ke Merchant.",
    });
  }

  let entries = katalog.entries;
  if (slugs) entries = entries.filter((e) => slugs.has(e.catalogSlug));
  const dilewati: { offerId: string; alasan: string }[] = [];
  const siap: { entry: LiveEntry; harga: number }[] = [];
  for (const e of entries) {
    const harga = hargaMerchant(e);
    if (harga === null) {
      dilewati.push({
        offerId: e.catalogSlug,
        alasan: "tidak ada paket berbayar yang ditawarkan",
      });
    } else if (!e.imageUrl) {
      dilewati.push({ offerId: e.catalogSlug, alasan: "imageUrl kosong" });
    } else {
      siap.push({ entry: e, harga });
    }
  }
  const target = limit ? siap.slice(0, limit) : siap;

  let token: string;
  try {
    token = await accessToken(parseServiceAccount());
  } catch (e) {
    return json(502, {
      ok: false,
      error: "auth_google_gagal",
      pesan: e instanceof Error ? e.message : "auth gagal",
    });
  }

  const registrasi = await pastikanRegistrasi(token, dryRun);
  const dataSource = await pastikanDataSource(token, dryRun);

  if (dryRun) {
    return json(200, {
      ok: true,
      dryRun: true,
      account: ACCOUNT_ID,
      registrasi,
      dataSource,
      katalog: katalog.entries.length,
      siapKirim: target.length,
      dilewati,
      contoh: target[0] ? productInput(target[0].entry, target[0].harga) : null,
    });
  }
  if (!dataSource.name) {
    return json(502, {
      ok: false,
      error: "data_source_tidak_tersedia",
      registrasi,
      dataSource,
    });
  }

  const insertUrl =
    `${MERCHANT_API}/products/v1/accounts/${ACCOUNT_ID}/productInputs:insert` +
    `?dataSource=${encodeURIComponent(dataSource.name)}`;
  const berhasil: string[] = [];
  const gagal: { offerId: string; http: number; pesan: string }[] = [];
  /* Lima sejajar: cukup cepat untuk ±49 produk, tetap sopan
     ke kuota Merchant API. */
  for (let i = 0; i < target.length; i += 5) {
    const batch = target.slice(i, i + 5);
    const hasil = await Promise.all(
      batch.map(async ({ entry, harga }) => ({
        offerId: entry.catalogSlug,
        hasil: await panggilApi(token, "POST", insertUrl, productInput(entry, harga)),
      })),
    );
    for (const { offerId, hasil: h } of hasil) {
      if (h.ok) berhasil.push(offerId);
      else gagal.push({ offerId, http: h.status, pesan: h.pesan });
    }
  }

  return json(gagal.length ? 207 : 200, {
    ok: gagal.length === 0,
    account: ACCOUNT_ID,
    registrasi,
    dataSource,
    katalog: katalog.entries.length,
    terkirim: berhasil.length,
    gagal,
    dilewati,
    offerIds: berhasil,
  });
};

export const GET: APIRoute = async () =>
  json(405, {
    ok: false,
    error: "pakai_post",
    pesan:
      "POST /api/merchant-sync.json dengan header x-mesin-key; body opsional {\"dryRun\":true} untuk pemeriksaan tanpa menulis.",
  });
