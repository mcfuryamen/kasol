/**
 * ongkir-server.ts — mesin ongkir RajaOngkir (Komerce) sisi SERVER.
 *
 * Murni + teruji (scripts/uji-ongkir.mjs): tanpa membaca env di
 * sini, fetch bisa diinjeksi (mockable). Pemanggil (endpoint
 * /api/ongkir, /api/hardware-orders) meneruskan API key dari env
 * server RAJAONGKIR_API_KEY, origin opsional RAJAONGKIR_ORIGIN_ID,
 * dan berat kemasan dari ONGKIR_BERAT_KEMASAN_GRAM.
 *
 * Kontrak API resmi terverifikasi:
 *   base https://rajaongkir.komerce.id/api/v1, header `key: <APIKEY>`
 *   GET  destination/domestic-destination?search=&limit=&offset=
 *        -> data[{id,label,province_name,city_name,district_name,
 *                 subdistrict_name,zip_code}]
 *   POST calculate/domestic-cost (form-urlencoded)
 *        origin,destination,weight(gram),courier,price=lowest
 *        -> data[{name,code,service,description,cost,etd}]
 *
 * Tanpa API key TIDAK ada fetch sama sekali: hasil jujur
 * {ok:false,error:'ongkir_belum_aktif',fallback:'konfirmasi_admin'}.
 * Tarif tidak pernah dikarang: berat tidak diketahui -> null ->
 * fallback konfirmasi admin; opsi hanya dari respons upstream
 * yang lolos whitelist kurir dan cost > 0.
 */

export const KURIR_WHITELIST = ['jne', 'jnt', 'sicepat', 'anteraja', 'pos'] as const;
export type KurirOngkir = (typeof KURIR_WHITELIST)[number];

export const BASE_RAJAONGKIR = 'https://rajaongkir.komerce.id/api/v1';

export type ErrorOngkir = 'ongkir_belum_aktif' | 'ongkir_gagal';

export type HasilGagalOngkir = {
  ok: false;
  error: ErrorOngkir;
  fallback: 'konfirmasi_admin';
};

const gagal = (error: ErrorOngkir): HasilGagalOngkir => ({
  ok: false,
  error,
  fallback: 'konfirmasi_admin',
});

/* ------------------------------------------------------------------ */
/* Berat                                                               */
/* ------------------------------------------------------------------ */

export interface ItemBerat {
  hardware_id: number | string;
  varian_id?: number | string | null;
  qty: number;
}

export interface ProdukBerat {
  id: number | string;
  /** Gram per unit dari katalog; null = belum dicatat di Control. */
  beratGram: number | null;
}

/**
 * Berat kirim total (gram) dari items + katalog beratGram +
 * berat kemasan (diteruskan pemanggil dari env, default 0).
 * Ada item yang produknya tidak dikenal katalog, beratGram-nya
 * null/tidak valid, qty tidak valid, atau kemasan tidak valid
 * -> null (fallback konfirmasi admin). Tidak mengarang berat.
 */
export function hitungBeratGram(
  items: ItemBerat[],
  katalog: ProdukBerat[],
  beratKemasanGram = 0,
): number | null {
  if (!Array.isArray(items) || !items.length) return null;
  if (!Number.isFinite(beratKemasanGram) || beratKemasanGram < 0) return null;
  let total = Math.floor(beratKemasanGram);
  for (const item of items) {
    const qty = Number(item?.qty);
    if (!Number.isFinite(qty) || qty <= 0) return null;
    const produk = katalog.find((p) => String(p.id) === String(item.hardware_id));
    const berat = produk?.beratGram;
    if (berat == null || !Number.isFinite(berat) || berat <= 0) return null;
    total += Math.floor(berat) * Math.floor(qty);
  }
  return total > 0 ? total : null;
}

/**
 * Env ONGKIR_BERAT_KEMASAN_GRAM -> gram. Kosong = 0 (tanpa
 * tambahan kemasan). Terisi tapi bukan angka >= 0 = null, supaya
 * pemanggil jatuh ke fallback jujur, bukan menebak.
 */
export function parseBeratKemasanGram(nilai: string | undefined | null): number | null {
  const s = typeof nilai === 'string' ? nilai.trim() : '';
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

/* ------------------------------------------------------------------ */
/* Normalisasi tujuan + opsi                                           */
/* ------------------------------------------------------------------ */

export interface TujuanOngkir {
  id: string;
  label: string;
  zip_code: string | null;
}

const teksBersih = (v: unknown, maks = 200): string =>
  typeof v === 'string' ? v.trim().slice(0, maks) : '';

/** Baris destination upstream -> {id,label,zip_code}; baris rusak dibuang. */
export function normalisasiTujuan(rows: unknown): TujuanOngkir[] {
  if (!Array.isArray(rows)) return [];
  const out: TujuanOngkir[] = [];
  const terlihat = new Set<string>();
  for (const mentah of rows) {
    if (!mentah || typeof mentah !== 'object') continue;
    const r = mentah as Record<string, unknown>;
    const id =
      typeof r.id === 'number' && Number.isFinite(r.id)
        ? String(Math.floor(r.id))
        : teksBersih(r.id, 64);
    const label = teksBersih(r.label, 300);
    if (!id || !label || terlihat.has(id)) continue;
    terlihat.add(id);
    const zip =
      typeof r.zip_code === 'number' && Number.isFinite(r.zip_code)
        ? String(Math.floor(r.zip_code))
        : teksBersih(r.zip_code, 16);
    out.push({ id, label, zip_code: zip || null });
  }
  return out;
}

export interface OpsiOngkir {
  kurir: KurirOngkir;
  layanan: string;
  deskripsi: string;
  ongkir: number;
  etd: string | null;
}

/**
 * Baris calculate upstream -> opsi bersih: hanya kurir whitelist,
 * cost angka > 0, layanan terisi. Duplikat kurir+layanan diambil
 * termurah. Urut termurah dulu (lalu kurir, layanan).
 */
export function normalisasiOpsi(rows: unknown): OpsiOngkir[] {
  if (!Array.isArray(rows)) return [];
  const perKunci = new Map<string, OpsiOngkir>();
  for (const mentah of rows) {
    if (!mentah || typeof mentah !== 'object') continue;
    const r = mentah as Record<string, unknown>;
    const kurir = teksBersih(r.code, 32).toLowerCase() as KurirOngkir;
    if (!(KURIR_WHITELIST as readonly string[]).includes(kurir)) continue;
    const layanan = teksBersih(r.service, 64);
    const cost = typeof r.cost === 'string' ? Number(r.cost) : Number(r.cost);
    if (!layanan || !Number.isFinite(cost) || cost <= 0) continue;
    const opsi: OpsiOngkir = {
      kurir,
      layanan,
      deskripsi: teksBersih(r.description, 200) || teksBersih(r.name, 200),
      ongkir: Math.round(cost),
      etd: teksBersih(r.etd, 64) || null,
    };
    const kunci = `${kurir}::${layanan.toUpperCase()}`;
    const lama = perKunci.get(kunci);
    if (!lama || opsi.ongkir < lama.ongkir) perKunci.set(kunci, opsi);
  }
  return [...perKunci.values()].sort(
    (a, b) =>
      a.ongkir - b.ongkir ||
      a.kurir.localeCompare(b.kurir) ||
      a.layanan.localeCompare(b.layanan),
  );
}

/**
 * Pilih opsi yang cocok persis kurir + layanan pilihan klien
 * (tidak peka huruf besar/kecil). Tidak cocok -> null; pemanggil
 * jatuh ke fallback, bukan mengganti layanan diam-diam.
 */
export function pilihOpsiOngkir(
  opsi: OpsiOngkir[],
  kurir: unknown,
  layanan: unknown,
): OpsiOngkir | null {
  const k = teksBersih(kurir, 32).toLowerCase();
  const l = teksBersih(layanan, 64).toUpperCase();
  if (!k || !l) return null;
  return opsi.find((o) => o.kurir === k && o.layanan.toUpperCase() === l) ?? null;
}

/* ------------------------------------------------------------------ */
/* Cache TTL + rate limiter                                            */
/* ------------------------------------------------------------------ */

/** Cache Map sederhana dengan TTL per entri; `sekarang` bisa diinjeksi untuk uji. */
export class CacheTtl<T> {
  private peta = new Map<string, { nilai: T; kedaluwarsa: number }>();
  private ttlMs: number;
  private sekarang: () => number;
  private maksEntri: number;
  constructor(ttlMs = 10 * 60_000, sekarang: () => number = () => Date.now(), maksEntri = 500) {
    this.ttlMs = ttlMs;
    this.sekarang = sekarang;
    this.maksEntri = maksEntri;
  }

  ambil(kunci: string): T | undefined {
    const entri = this.peta.get(kunci);
    if (!entri) return undefined;
    if (entri.kedaluwarsa <= this.sekarang()) {
      this.peta.delete(kunci);
      return undefined;
    }
    return entri.nilai;
  }

  simpan(kunci: string, nilai: T, ttlMs = this.ttlMs): void {
    if (this.peta.size >= this.maksEntri && !this.peta.has(kunci)) {
      // Buang entri tertua (urutan sisip Map) supaya cache tidak tumbuh bebas.
      const tertua = this.peta.keys().next().value;
      if (tertua !== undefined) this.peta.delete(tertua);
    }
    this.peta.set(kunci, { nilai, kedaluwarsa: this.sekarang() + ttlMs });
  }

  get ukuran(): number {
    return this.peta.size;
  }
}

/** Rate limiter jendela tetap per kunci (mis. per IP). */
export class PembatasLaju {
  private jendela = new Map<string, { hitung: number; resetPada: number }>();
  private maksPerJendela: number;
  private jendelaMs: number;
  private sekarang: () => number;
  constructor(maksPerJendela = 30, jendelaMs = 60_000, sekarang: () => number = () => Date.now()) {
    this.maksPerJendela = maksPerJendela;
    this.jendelaMs = jendelaMs;
    this.sekarang = sekarang;
  }

  /** true = boleh lanjut (dan tercatat); false = melebihi batas jendela ini. */
  izinkan(kunci: string): boolean {
    const kini = this.sekarang();
    const ada = this.jendela.get(kunci);
    if (!ada || ada.resetPada <= kini) {
      this.jendela.set(kunci, { hitung: 1, resetPada: kini + this.jendelaMs });
      return true;
    }
    if (ada.hitung >= this.maksPerJendela) return false;
    ada.hitung += 1;
    return true;
  }
}

/* ------------------------------------------------------------------ */
/* Klien RajaOngkir                                                    */
/* ------------------------------------------------------------------ */

/** Bentuk fetch minimal supaya mudah di-mock di uji lokal. */
export type FetchOngkir = (
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export interface OpsiKlienOngkir {
  /** Dari env server RAJAONGKIR_API_KEY; kosong = belum aktif, tanpa fetch. */
  apiKey?: string | null;
  /** Dari env server RAJAONGKIR_ORIGIN_ID (opsional). */
  originId?: string | null;
  fetchFn?: FetchOngkir;
  cache?: CacheTtl<unknown>;
  timeoutMs?: number;
  baseUrl?: string;
}

export type HasilCariTujuan = { ok: true; tujuan: TujuanOngkir[] } | HasilGagalOngkir;
export type HasilHitungOngkir = { ok: true; opsi: OpsiOngkir[] } | HasilGagalOngkir;

export interface KlienOngkir {
  aktif: boolean;
  cariTujuan: (q: string) => Promise<HasilCariTujuan>;
  hitungOngkir: (input: {
    destinationId: string | number;
    beratGram: number;
  }) => Promise<HasilHitungOngkir>;
}

/** Cache bersama antar-request di proses server yang sama. */
export const cacheOngkirBersama = new CacheTtl<unknown>(10 * 60_000);

const idTujuanValid = (v: unknown): string => {
  const s =
    typeof v === 'number' && Number.isFinite(v)
      ? String(Math.floor(v))
      : teksBersih(v, 64);
  return s && !/[\s\u0000-\u001f\u007f]/.test(s) ? s : '';
};

export function buatKlienOngkir(opsi: OpsiKlienOngkir): KlienOngkir {
  const apiKey = teksBersih(opsi.apiKey, 512);
  const originEnv = idTujuanValid(opsi.originId ?? '');
  const base = (opsi.baseUrl || BASE_RAJAONGKIR).replace(/\/$/, '');
  const cache = opsi.cache ?? cacheOngkirBersama;
  const timeoutMs = opsi.timeoutMs ?? 10_000;
  const fetchFn: FetchOngkir =
    opsi.fetchFn ??
    ((url, init) =>
      fetch(url, {
        method: init?.method,
        headers: init?.headers,
        body: init?.body,
        signal: init?.signal ?? AbortSignal.timeout(timeoutMs),
        cache: 'no-store',
      } as RequestInit));

  const ambilData = async (
    path: string,
    init?: { method?: string; body?: string },
  ): Promise<unknown[] | null> => {
    try {
      const res = await fetchFn(`${base}${path}`, {
        method: init?.method || 'GET',
        headers: {
          key: apiKey,
          Accept: 'application/json',
          ...(init?.body
            ? { 'Content-Type': 'application/x-www-form-urlencoded' }
            : {}),
        },
        body: init?.body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { data?: unknown };
      return Array.isArray(json?.data) ? json.data : null;
    } catch {
      // Error mentah upstream tidak diteruskan ke klien/log di sini.
      return null;
    }
  };

  const cariTujuanMentah = async (q: string): Promise<TujuanOngkir[] | null> => {
    const kunciCache = `tujuan:${q.toLowerCase()}`;
    const tersimpan = cache.ambil(kunciCache) as TujuanOngkir[] | undefined;
    if (tersimpan) return tersimpan;
    const params = new URLSearchParams({ search: q, limit: '10', offset: '0' });
    const data = await ambilData(`/destination/domestic-destination?${params}`);
    if (!data) return null;
    const tujuan = normalisasiTujuan(data);
    cache.simpan(kunciCache, tujuan);
    return tujuan;
  };

  /**
   * Origin pengirim: env RAJAONGKIR_ORIGIN_ID bila ada; selain itu
   * cari "Kartasura" sekali (ter-cache) dan pilih label yang
   * memuat Kartasura + Sukoharjo. Gagal -> null -> fallback.
   */
  let originMemo: string | null = null;
  const originId = async (): Promise<string | null> => {
    if (originEnv) return originEnv;
    if (originMemo) return originMemo;
    const tersimpan = cache.ambil('origin:kartasura') as string | undefined;
    if (tersimpan) {
      originMemo = tersimpan;
      return tersimpan;
    }
    const tujuan = await cariTujuanMentah('Kartasura');
    const cocok = tujuan?.find((t) => {
      const label = t.label.toLowerCase();
      return label.includes('kartasura') && label.includes('sukoharjo');
    });
    if (!cocok) return null;
    originMemo = cocok.id;
    // Origin jarang berubah: cache lebih lama dari hasil cari biasa.
    cache.simpan('origin:kartasura', cocok.id, 24 * 60 * 60_000);
    return cocok.id;
  };

  return {
    aktif: apiKey.length > 0,

    async cariTujuan(q: string): Promise<HasilCariTujuan> {
      if (!apiKey) return gagal('ongkir_belum_aktif');
      const kata = teksBersih(q, 100);
      if (kata.length < 3) return { ok: true, tujuan: [] };
      const tujuan = await cariTujuanMentah(kata);
      return tujuan ? { ok: true, tujuan } : gagal('ongkir_gagal');
    },

    async hitungOngkir(input): Promise<HasilHitungOngkir> {
      if (!apiKey) return gagal('ongkir_belum_aktif');
      const destination = idTujuanValid(input?.destinationId);
      const berat = Math.floor(Number(input?.beratGram));
      if (!destination || !Number.isFinite(berat) || berat <= 0)
        return gagal('ongkir_gagal');

      const kunciCache = `hitung:${destination}:${berat}`;
      const tersimpan = cache.ambil(kunciCache) as OpsiOngkir[] | undefined;
      if (tersimpan) return { ok: true, opsi: tersimpan };

      const origin = await originId();
      if (!origin) return gagal('ongkir_gagal');

      const body = new URLSearchParams({
        origin,
        destination,
        weight: String(berat),
        courier: KURIR_WHITELIST.join(':'),
        price: 'lowest',
      }).toString();
      const data = await ambilData('/calculate/domestic-cost', {
        method: 'POST',
        body,
      });
      if (!data) return gagal('ongkir_gagal');
      const opsiOngkir = normalisasiOpsi(data);
      if (!opsiOngkir.length) return gagal('ongkir_gagal');
      cache.simpan(kunciCache, opsiOngkir);
      return { ok: true, opsi: opsiOngkir };
    },
  };
}
