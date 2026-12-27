/* Tarikan katalog live BERSAMA untuk LiveCatalog,
   CalculatorModal, dan SearchModal (hemat egress Supabase
   2026-12-25): dulu LiveCatalog dan CalculatorModal
   masing-masing menarik katalog utuh + blueprint
   semua CMS di setiap pageview (5 query, ±661 kB terukur).
   Sekarang satu tarikan dipakai bersama:

   - Per pageview: promise yang sama untuk semua pemanggil,
     jadi katalog/CMS/populer hanya ditarik sekali.
   - Antar navigasi dalam sesi: hasil disimpan di
     sessionStorage maksimal 300 detik — sejajar jendela ISR
     300 detik halaman dinamis, jadi kesegaran yang diterima
     pengunjung tidak lebih basi dari render servernya.
     Lewat 300 detik, tarikan segar lagi.
   - Gagal/parsial tidak dikunci di cache: pemanggil
     berikutnya (mis. kalkulator dibuka sesudahnya) boleh
     mencoba lagi, seperti perilaku lama yang fetch sendiri.

   Isi query persis sama dengan sebelumnya; modul ini hanya
   menyatukan tarikannya, bukan mengubah datanya. */

import {
  readCatalogSession,
  writeCatalogSession,
} from "../lib/catalog-session";

export type CatalogEntry = Record<string, any>;

export interface CatalogLiveData {
  /* Entri katalog live; null = gagal/tidak terbaca. */
  entries: CatalogEntry[] | null;
  /* Baris CMS blueprint (subfield); null = gagal terbaca. */
  cmsRows: CatalogEntry[] | null;
  /* Baris RPC populer; null = gagal terbaca. */
  popularRows: CatalogEntry[] | null;
}

let shared: { base: string; promise: Promise<CatalogLiveData> } | null =
  null;

async function fetchFresh(
  base: string,
  anon: string,
): Promise<CatalogLiveData> {
  const headers = { apikey: anon, Authorization: `Bearer ${anon}` };
  const [catRes, cmsRes, popRes] = await Promise.all([
    fetch(`${base}/rest/v1/site_content?select=value&key=eq.ide_bisnis_catalog`, {
      headers,
    }).catch(() => null),
    fetch(
      `${base}/rest/v1/site_content?select=key,status:value->>status,blueprint:value->content->blueprint&key=like.ide_bisnis_cms_*`,
      { headers },
    ).catch(() => null),
    fetch(`${base}/rest/v1/rpc/ide_bisnis_popular_blueprints`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: "{}",
    }).catch(() => null),
  ]);

  let entries: CatalogEntry[] | null = null;
  if (catRes?.ok) {
    try {
      const rows = (await catRes.json()) as { value: unknown }[];
      let value: unknown = rows[0]?.value;
      if (typeof value === "string") value = JSON.parse(value);
      if (Array.isArray(value)) entries = value as CatalogEntry[];
    } catch {
      entries = null;
    }
  }

  let cmsRows: CatalogEntry[] | null = null;
  if (cmsRes?.ok) {
    try {
      const rows = (await cmsRes.json()) as unknown;
      if (Array.isArray(rows)) cmsRows = rows as CatalogEntry[];
    } catch {
      cmsRows = null;
    }
  }

  let popularRows: CatalogEntry[] | null = null;
  if (popRes?.ok) {
    try {
      const rows = (await popRes.json()) as unknown;
      if (Array.isArray(rows)) popularRows = rows as CatalogEntry[];
    } catch {
      popularRows = null;
    }
  }

  return { entries, cmsRows, popularRows };
}

export function fetchCatalogLive(
  base: string,
  anon: string,
): Promise<CatalogLiveData> {
  if (!base || !anon)
    return Promise.resolve({ entries: null, cmsRows: null, popularRows: null });
  if (shared?.base === base) return shared.promise;

  const promise = (async (): Promise<CatalogLiveData> => {
    const cached = readCatalogSession(base);
    if (cached?.cmsRows) return cached;
    const data = await fetchFresh(base, anon);
    /* Hanya hasil lengkap yang disimpan antar navigasi. */
    if (data.entries && data.cmsRows) writeCatalogSession(base, data);
    return data;
  })();
  shared = { base, promise };
  /* Hasil gagal/parsial tidak dikunci per pageview: pemanggil
     berikutnya boleh mencoba tarikan baru. */
  void promise.then((data) => {
    if ((!data.entries || !data.cmsRows) && shared?.promise === promise)
      shared = null;
  });
  return promise;
}
