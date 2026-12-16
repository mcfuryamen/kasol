/* Logic SearchField: dipisah dari komponen visualnya
   (rapikan atomic 2026-12-16; isi sama persis, perilaku tidak berubah).
   Markup ada di src/components/public/SearchField.astro. */
  document.querySelectorAll(".custom-search").forEach((root) => {
    const input = root.querySelector<HTMLInputElement>("[data-search-input]");
    const clear = root.querySelector<HTMLButtonElement>("[data-search-clear]");
    if (!input || !clear) return;
    const sync = () => {
      clear.hidden = input.value === "";
    };
    input.addEventListener("input", sync);
    clear.addEventListener("click", () => {
      input.value = "";
      sync();
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });
    sync();
  });
