/* Tema diterapkan sebelum paint pertama (tanpa kedip): terang adalah
   default saat buka web, hanya pilihan gelap tersimpan yang
   mengalahkannya. */
try {
  if (localStorage.getItem("idebisnis-theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
  }
} catch (e) {
  /* default terang: tanpa data-theme gelap */
}
