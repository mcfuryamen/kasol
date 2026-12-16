/* Tema diterapkan sebelum paint pertama (tanpa kedip): TERANG adalah
   default saat membuka web (keputusan pemilik 2026-12-14, sama
   dengan React sekarang); hanya pilihan gelap tersimpan yang
   mengalahkannya. Kunci localStorage sama persis dengan React. */
try {
  if (localStorage.getItem("idebisnis-theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
  }
} catch (e) {
  /* localStorage tidak terbaca: tetap default terang. */
}
