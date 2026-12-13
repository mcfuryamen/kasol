/* Tema diterapkan sebelum paint pertama (tanpa kedip): gelap neon N2
   adalah default, hanya pilihan terang yang tersimpan mengalahkannya. */
try {
  if (localStorage.getItem("idebisnis-theme") !== "light") {
    document.documentElement.dataset.theme = "dark";
  }
} catch (e) {
  document.documentElement.dataset.theme = "dark";
}
