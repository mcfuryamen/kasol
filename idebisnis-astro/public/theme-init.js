/* Tema diterapkan sebelum paint pertama (tanpa kedip): default
   pengguna baru adalah palet TENANG mode TERANG (keputusan
   pemilik 2026-12-16); hanya pilihan tersimpan yang
   mengalahkannya. Kunci localStorage mode sama persis dengan
   React ("idebisnis-theme"), palet pilihan pemilih tema custom
   tersimpan di "idebisnis-palette" (neon = tanpa atribut
   data-palette; tenang/hangat/premium dipasang sebagai
   data-palette di <html>, tokennya di lapisan CSS 09). */
try {
  if (localStorage.getItem("idebisnis-theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
  }
  var palette = localStorage.getItem("idebisnis-palette");
  if (palette === "hangat" || palette === "premium") {
    document.documentElement.dataset.palette = palette;
  } else if (palette !== "neon") {
    /* Belum pernah memilih (atau nilai tidak dikenal): Tenang. */
    document.documentElement.dataset.palette = "tenang";
  }
} catch (e) {
  /* localStorage tidak terbaca: tetap default Tenang terang. */
  document.documentElement.dataset.palette = "tenang";
}
