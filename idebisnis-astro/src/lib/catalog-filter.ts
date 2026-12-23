/* Satu sumber logika filter katalog (2026-12-23, perintah
   pemilik "perbaiki semua filter, bukan cuma tempat"):
   SSR kartu/chip (katalog.astro + BlueprintCard), refresh
   live (live-catalog.ts), dan penyaring client (catalog.ts)
   membaca definisi yang sama dari modul ini — tempat
   terstruktur, modal efektif, teks pencarian. Data tetap
   katalog + CMS fallback yang sama di semua jalur. */

export interface TempatKategori {
  key: string;
  label: string;
}

/* Kategori tempat terstruktur dari teks tempat katalog/CMS.
   Satu blueprint bisa masuk beberapa kategori (mis. basis
   dari rumah + panggilan), hitungan chip = kartu yang
   benar-benar cocok dengan kategori itu. */
export const TEMPAT_KATEGORI: TempatKategori[] = [
  { key: "rumah", label: "Bisa dari rumah" },
  { key: "panggilan", label: "Panggilan & keliling" },
  { key: "gerobak", label: "Gerobak & luar ruang" },
  { key: "ruko", label: "Ruko & gudang" },
  { key: "lainnya", label: "Tempat lainnya" },
];

export function tempatKategori(place: string | null | undefined): string[] {
  const teks = (place ?? "").toLowerCase().trim();
  if (!teks) return ["lainnya"];
  const keys: string[] = [];
  /* "ke rumah pelanggan" bukan basis dari rumah sendiri;
     frasa pelanggan/rute dibuang dulu sebelum uji rumah. */
  const basis = teks
    .replace(/ke rumah pelanggan/g, "")
    .replace(/di rumah pelanggan/g, "")
    .replace(/rumah pelanggan/g, "")
    .replace(/rumah\s*[–-]\s*sekolah/g, "");
  if (/rumah|dapur|pekarangan|teras|halaman|kumbung/.test(basis))
    keys.push("rumah");
  if (
    /panggilan|keliling|antar|jemput|kunjungan|home service|lokasi klien|rute|pasang di/.test(
      teks,
    )
  )
    keys.push("panggilan");
  if (/gerobak|luar ruang/.test(teks)) keys.push("gerobak");
  if (/ruko|toko|gudang|kios/.test(teks)) keys.push("ruko");
  return keys.length ? keys : ["lainnya"];
}

/* Modal efektif: modalMin CMS bila ada, selain itu angka
   pertama modalLabel ("Rp1,5–4 jt" -> 1500000,
   "Rp347–437rb" -> 347000, "Rp0–500rb" -> 0). Keduanya
   kosong = null (tidak diketahui), bukan 0 — kartu tanpa
   data modal tidak boleh lolos filter modal mana pun. */
export function parseModalMin(
  modalMin: number | null | undefined,
  modalLabel: string | null | undefined,
): number | null {
  if (typeof modalMin === "number" && Number.isFinite(modalMin) && modalMin >= 0)
    return modalMin;
  const label = (modalLabel ?? "").toLowerCase();
  const m = label.match(
    /rp\s*([\d.,]+)(?:\s*[–-]\s*[\d.,]+)?\s*(jt|juta|rb|ribu)?/,
  );
  if (!m) return null;
  const angka = Number(m[1].replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(angka)) return null;
  const satuan = m[2] ?? "";
  if (satuan === "jt" || satuan === "juta") return Math.round(angka * 1_000_000);
  if (satuan === "rb" || satuan === "ribu") return Math.round(angka * 1_000);
  return Math.round(angka);
}

/* Batas modal chip (juta). Chip hanya dirender bila ada
   kartu yang cocok DAN tidak semua kartu cocok (opsi mati/
   tidak berguna tidak ditampilkan). */
export const MODAL_BUCKETS = [1, 2, 5, 10] as const;

/* Teks pencarian ternormalisasi: huruf kecil, tanda baca
   jadi spasi, slug ikut terbaca kata per kata. Query
   multi-kata dicocokkan per kata (AND) di catalog.ts. */
export function normalizeSearch(teks: string): string {
  return teks
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export interface SearchFields {
  slug?: string | null;
  name?: string | null;
  category?: string | null;
  bundleApp?: string | null;
  place?: string | null;
  description?: string | null;
  produkInti?: string | null;
  free?: boolean;
}

export function searchText(f: SearchFields): string {
  return normalizeSearch(
    [
      f.name,
      f.category,
      f.bundleApp,
      f.place,
      f.produkInti,
      f.description,
      (f.slug ?? "").replace(/-/g, " "),
      f.free ? "gratis materi gratis" : "",
    ]
      .filter(Boolean)
      .join(" "),
  );
}

export function searchMatches(haystack: string, query: string): boolean {
  const q = normalizeSearch(query);
  if (!q) return true;
  return q.split(" ").every((kata) => haystack.includes(kata));
}
