#!/usr/bin/env python3
"""Pecah paket ruang Astro (space/ide-bisnis-astro.html hasil
package-space.mjs) ke artifact Muse ide-bisnis-astro:
index.html (shell SEO + beranda inline + router/guard/seo-runtime
pembungkus ruang yang dipertahankan) + assets/pages.js +
assets/chunk-N.js + assets/img-N.*.

Isi halaman/chunk/beranda selalu dari build Astro terbaru;
yang dipertahankan dari index lama hanya pembungkus ruang Muse
(head SEO/CSS audit, router hash + sinkron katalog asli, guard
aliran database, seo-runtime) karena ruang statis satu entry
tidak bisa melayani rute URL bersih dist/ apa adanya. Ruang
tidak memakai sesi/data contoh (dibersihkan 2026-12-16 atas
keputusan pemilik): /saya/ dan /checkout/ memakai pulau
PrivateApp asli dengan gerbang login Akun Kasol. CSS tema di
index wajib disegarkan dari dist/_astro/*.css tiap build supaya
gaya dashboard terbaru ikut.

Jalankan sesudah: fetch-catalog -> astro build -> package-space.
  python3 scripts/package-artifact.py
"""
import base64
import json
import os
import re
import shutil
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.expanduser("~/workspace/ts-spaces/ide-bisnis-astro")
PKG = os.path.join(ROOT, "space/ide-bisnis-astro.html")

pkg = open(PKG).read()
marker = "const DATA = "
i = pkg.index(marker) + len(marker)
data, _ = json.JSONDecoder().raw_decode(pkg[i:])
pages, chunks, refs, images = (
    data["pages"],
    data["chunkCodes"],
    data["chunkRefs"],
    data["images"],
)

# --- transform gambar blueprint (SEO + fallback lokal ruang) ---
IMG_RE = re.compile(
    r'<img class="(card-img|detail-img)" '
    r'src="https://res\.cloudinary\.com/khljyz4o/image/upload/(?:v\d+/)?idebisnis/([^"]+)" '
    r'alt="([^"]*)" loading="(lazy|eager)" draggable="false">'
)


def img_sub(m):
    cls, fname, alt, loading = m.groups()
    base = "https://res.cloudinary.com/khljyz4o/image/upload/"
    if cls == "card-img":
        w, h, sw, sh = 800, 500, 400, 250
        sizes = "(max-width:640px) 100vw, 400px"
        extra = ""
    else:
        w, h, sw, sh = 1200, 750, 800, 500
        sizes = "(max-width:900px) 100vw, 760px"
        extra = ' fetchpriority="high"'
    src = f"{base}f_auto,q_auto,c_fill,w_{w},h_{h}/idebisnis/{fname}"
    srcset = (
        f"{base}f_auto,q_auto,c_fill,w_{sw},h_{sh}/idebisnis/{fname} {sw}w, "
        f"{src} {w}w"
    )
    fallback = f"assets/bp-{fname}"
    fb = (
        f' data-fallback="{fallback}"'
        if os.path.exists(os.path.join(ART, fallback))
        else ""
    )
    return (
        f'<img class="{cls}" src="{src}" alt="{alt}" draggable="false" '
        f'srcset="{srcset}" sizes="{sizes}" width="{w}" height="{h}" '
        f'loading="{loading}"{extra} decoding="async" title="{alt}"{fb}>'
    )


n_img = 0
for page in pages.values():
    page["body"], k = IMG_RE.subn(img_sub, page["body"])
    n_img += k

# --- backup artifact lama ---
stamp = time.strftime("%Y%m%d-%H%M%S")
backup = f"/tmp/ide-bisnis-astro-backup-{stamp}"
os.makedirs(backup, exist_ok=True)
for name in ["index.html"] + [
    f"assets/{f}" for f in os.listdir(os.path.join(ART, "assets"))
    if f == "pages.js" or re.fullmatch(r"chunk-\d+\.js", f)
]:
    shutil.copy2(os.path.join(ART, name), os.path.join(backup, os.path.basename(name)))

# --- tulis pages.js + chunk-N.js + img-N ---
with open(os.path.join(ART, "assets/pages.js"), "w") as f:
    f.write("window.__SPACE_PAGES=" + json.dumps(pages, ensure_ascii=False) + ";\n")
for idx, code in enumerate(chunks):
    with open(os.path.join(ART, f"assets/chunk-{idx}.js"), "w") as f:
        f.write(
            "window.__SPACE_CHUNK_CODES=window.__SPACE_CHUNK_CODES||{};"
            f"window.__SPACE_CHUNK_CODES[{idx}]="
            + json.dumps(code, ensure_ascii=False)
            + ";\n"
        )
img_files = []
for idx, uri in enumerate(images):
    head, b64 = uri.split(",", 1)
    ext = {"image/png": "png", "image/webp": "webp", "image/jpeg": "jpg"}[
        head.split(";")[0].removeprefix("data:")
    ]
    name = f"assets/img-{idx}.{ext}"
    img_files.append(name)
    with open(os.path.join(ART, name), "wb") as f:
        f.write(base64.b64decode(b64))

# --- index.html: ganti beranda inline + HOME_INLINE + CHUNK_REFS ---
index = open(os.path.join(ART, "index.html")).read()
home = pages["/"]["body"]
for idx, name in enumerate(img_files):
    home = home.replace(f"__SPACE_IMG_{idx}__", name)

root_open = index.index('<div id="space-root">') + len('<div id="space-root">')
noscript_at = index.index("<noscript><p", root_open)
index = index[:root_open] + home + "\n</div>\n" + index[noscript_at:]

home_inline = [s["code"] for s in pages["/"]["scripts"] if "code" in s]
index, k = re.subn(
    r"^var HOME_INLINE = .*;$",
    lambda m: "var HOME_INLINE = "
    + json.dumps(home_inline, ensure_ascii=False)
    + ";",
    index,
    count=1,
    flags=re.M,
)
assert k == 1, "HOME_INLINE tidak ditemukan"
index, k = re.subn(
    r"var CHUNK_REFS = \{[^}]*\};",
    "var CHUNK_REFS = " + json.dumps(refs) + ";",
    index,
    count=1,
)
assert k == 1, "CHUNK_REFS tidak ditemukan"
# HOME_CHUNKS/HOME_CHUNK: hash chunk Compare beranda ikut build
# terbaru (hash berubah tiap theme/komponen berubah; nilai lama
# membuat konsol "chunk tidak dikenal" dan tray banding mati).
home_chunks = [name for name in refs if name.startswith("Compare.")]
index, k = re.subn(
    r"^var HOME_CHUNKS = .*;$",
    lambda m: "var HOME_CHUNKS = " + json.dumps(home_chunks) + ";",
    index,
    count=1,
    flags=re.M,
)
assert k == 1, "HOME_CHUNKS tidak ditemukan"
index, k = re.subn(
    r"^var HOME_CHUNK = .*;$",
    lambda m: "var HOME_CHUNK = "
    + json.dumps(home_chunks[0] if home_chunks else "")
    + ";",
    index,
    count=1,
    flags=re.M,
)
assert k == 1, "HOME_CHUNK tidak ditemukan"
index, k = re.subn(
    r"var IMG = \[[^\]]*\];",
    "var IMG = " + json.dumps(img_files) + ";",
    index,
    count=1,
)
assert k == 1, "IMG tidak ditemukan"

with open(os.path.join(ART, "index.html"), "w") as f:
    f.write(index)

bp = [r for r in pages if r.startswith("/blueprint/")]
print(
    f"package-artifact: {len(pages)} rute, {len(bp)} detail blueprint, "
    f"{len(chunks)} chunk, {n_img} gambar ditransform, backup {backup}"
)
