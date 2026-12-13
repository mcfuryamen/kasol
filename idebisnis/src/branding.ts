/* Branding PT Mesin Kasir Solo — favicon, apple-touch-icon, manifest PWA.
 *
 * Tautan statisnya sudah disiapkan di client/index.html (terbawa saat
 * rilis ke repo/beta, aset di client/src/assets/). Di preview artifact
 * Muse berkas statis itu belum tentu terlayani dari jalur yang sama,
 * jadi modul ini memastikan tautan di <head> menunjuk aset terbundel:
 * favicon + apple-touch-icon selalu disetel dari impor bundel, dan
 * manifest statis dipakai apa adanya pada jalur rilis statis —
 * di preview artifact manifest terbundel ber-hash diganti manifest
 * setara yang dibangun dari aset terbundel yang sama. Nama aplikasi
 * dan warna tema sama persis dengan manifest.webmanifest statis. */
import favicon16 from "./assets/favicon-16";
import favicon32 from "./assets/favicon-32";
import appleTouchIcon from "./assets/apple-touch-icon";
import icon192 from "./assets/icon-192";
import icon512 from "./assets/icon-512";
import iconMaskable512 from "./assets/icon-maskable-512";

function setLink(rel: string, href: string, sizes?: string) {
  const selector = sizes
    ? `link[rel="${rel}"][sizes="${sizes}"]`
    : `link[rel="${rel}"]`;
  let link = document.head.querySelector<HTMLLinkElement>(selector);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    if (sizes) link.setAttribute("sizes", sizes);
    document.head.appendChild(link);
  }
  if (rel === "icon" || rel === "apple-touch-icon") link.type = "image/png";
  link.href = href;
}

/* Manifest statis di index.html menunjuk ikon dengan src relatif
 * (icon-192.png dst.) yang hanya benar bila berkas ikon disalin
 * bersama manifest apa adanya — jalur rilis repo/beta. Di preview
 * artifact, bundler menyalin manifest sebagai aset ber-hash
 * (manifest-<hash>.webmanifest) sedangkan ikonnya ber-hash sendiri,
 * jadi src relatif di dalamnya tidak akan ketemu. Bedakan dari bentuk
 * URL-nya secara sinkron, tanpa fetch percobaan yang meninggalkan 404
 * di konsol: manifest ber-hash diganti manifest setara dari aset
 * terbundel, manifest statis tanpa hash dipakai apa adanya. */
function ensureManifest() {
  const existing =
    document.head.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const href = existing?.getAttribute("href") ?? "";
  const bundledHashed = /-[a-z0-9]{6,}\.webmanifest(?:[?#]|$)/i.test(href);
  if (existing && href && !bundledHashed) return;
  const absolute = (asset: string) => new URL(asset, document.baseURI).href;
  const manifest = {
    name: "Ide Bisnis by KasirSolo",
    short_name: "Ide Bisnis",
    description:
      "Katalog ide bisnis end-to-end by KasirSolo: blueprint, aplikasi bundle, dan template SOP.",
    lang: "id",
    start_url: new URL(".", document.baseURI).href,
    scope: new URL(".", document.baseURI).href,
    display: "standalone",
    background_color: "#07071a",
    theme_color: "#07071a",
    icons: [
      { src: absolute(icon192), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: absolute(icon512), sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: absolute(iconMaskable512),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
  const blobUrl = URL.createObjectURL(
    new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" }),
  );
  setLink("manifest", blobUrl);
}

export function installBranding() {
  setLink("icon", favicon32, "32x32");
  setLink("icon", favicon16, "16x16");
  setLink("apple-touch-icon", appleTouchIcon, "180x180");
  ensureManifest();
}
