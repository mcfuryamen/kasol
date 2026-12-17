/* Tema diterapkan sebelum paint pertama (tanpa kedip): default
   pengguna baru adalah palet HANGAT mode TERANG (keputusan
   pemilik 2026-12-17); hanya pilihan tersimpan yang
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
  if (palette === "tenang" || palette === "hangat" || palette === "premium") {
    document.documentElement.dataset.palette = palette;
  } else if (palette !== "neon") {
    /* Belum pernah memilih (atau nilai tidak dikenal): Hangat. */
    document.documentElement.dataset.palette = "hangat";
  }
} catch (e) {
  /* localStorage tidak terbaca (iframe buram): tetap default
     Hangat terang; pilihan selama sesi dipegang memori
     scripts/theme-picker.ts. */
  document.documentElement.dataset.palette = "hangat";
}
