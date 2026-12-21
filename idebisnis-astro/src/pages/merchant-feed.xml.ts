import type { APIRoute } from "astro";
import { cloudinaryImage } from "../lib/seo";
import { resolvePackage, type PackageKey } from "../lib/package";
import {
  CACHE_KATALOG,
  CACHE_SNAPSHOT,
  ambilKatalogSegar,
  entriSnapshot,
} from "../data/catalog-server";

/* Feed Google Merchant Center khusus blueprint Ide Bisnis
   (keputusan Amin 2026-12-20), dinamis ISR ±30 detik dari
   katalog Supabase yang sama dengan katalog/sitemap:
   hanya entri tampil+visible+active (penyaringan loader),
   harga = paket BERBAYAR termurah yang benar-benar
   ditawarkan (resolusi lib/package.ts). Paket gratis
   (free:true harga 0) tidak dipakai sebagai harga Merchant
   karena harga 0 rawan ditolak; blueprint yang hanya
   gratis / tanpa paket berbayar ditawarkan dilewati.
   Harga tidak diubah, dibaca katalog apa adanya. */
export const prerender = false;

const SITE = "https://idebisnis.kasirsolo.com";
const PACKAGE_KEYS: PackageKey[] = [
  "blueprint",
  "blueprint_template",
  "blueprint_app_template",
];

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const GET: APIRoute = async () => {
  const segar = await ambilKatalogSegar(true);
  const katalog = segar ?? entriSnapshot();
  const items: string[] = [];
  for (const e of katalog.entries) {
    const prices: number[] = [];
    for (const key of PACKAGE_KEYS) {
      const r = resolvePackage(e, key);
      if (!r.available || !r.sourceKey) continue;
      const price = e.packages[r.sourceKey]?.price;
      if (typeof price === "number" && price > 0) prices.push(price);
    }
    if (!prices.length || !e.imageUrl) continue;
    const price = Math.min(...prices);
    const title = `Panduan Digital Blueprint Bisnis ${e.name}`.slice(0, 150);
    const isi =
      e.seo?.description ||
      e.description ||
      `Bab panduan, hitungan modal, dan langkah eksekusi usaha ${e.name}.`;
    const desc = (
      `Produk digital: panduan bisnis online dari PT Mesin Kasir Solo, ` +
      `dibaca di web Ide Bisnis sesudah pembayaran terverifikasi. ` +
      `Bukan barang fisik, bukan bahan/produk usaha yang dijual, ` +
      `tidak ada pengiriman barang. ${isi} ` +
      `Angka modal/margin/balik modal di materi adalah estimasi contoh, bukan janji penghasilan.`
    ).slice(0, 5000);
    items.push(`    <item>
      <g:id>${esc(e.catalogSlug)}</g:id>
      <g:title>${esc(title)}</g:title>
      <g:description>${esc(desc)}</g:description>
      <g:link>${SITE}/blueprint/${esc(e.slug)}/</g:link>
      <g:image_link>${esc(cloudinaryImage(e.imageUrl, 1200) ?? e.imageUrl)}</g:image_link>
      <g:availability>in_stock</g:availability>
      <g:price>${price.toFixed(2)} IDR</g:price>
      <g:brand>PT Mesin Kasir Solo</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>false</g:identifier_exists>
      <g:google_product_category>Media &gt; Books &gt; E-Books</g:google_product_category>
      <g:product_type>Blueprint Bisnis Digital &gt; ${esc(e.category)}</g:product_type>
    </item>`);
  }
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n` +
    `  <channel>\n` +
    `    <title>Ide Bisnis by KasirSolo — Blueprint Usaha</title>\n` +
    `    <link>${SITE}/katalog/</link>\n` +
    `    <description>Blueprint bisnis digital siap jalan dari PT Mesin Kasir Solo.</description>\n` +
    items.join("\n") +
    `\n  </channel>\n</rss>\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": katalog.snapshot ? CACHE_SNAPSHOT : CACHE_KATALOG,
    },
  });
};
