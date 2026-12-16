/* Logic Faq: dipisah dari komponen visualnya
   (rapikan atomic 2026-12-16; isi sama persis, perilaku tidak berubah).
   Markup ada di src/components/public/Faq.astro. */
  document.querySelectorAll("[data-faq-item]").forEach((item) => {
    const button = item.querySelector<HTMLButtonElement>("[data-faq-toggle]");
    const answer = item.querySelector<HTMLElement>(".faq-answer");
    if (!button || !answer) return;
    button.addEventListener("click", () => {
      const willOpen = !item.classList.contains("open");
      document.querySelectorAll("[data-faq-item].open").forEach((other) => {
        if (other === item) return;
        other.classList.remove("open");
        other
          .querySelector("[data-faq-toggle]")
          ?.setAttribute("aria-expanded", "false");
        const otherAnswer = other.querySelector<HTMLElement>(".faq-answer");
        if (otherAnswer) otherAnswer.hidden = true;
      });
      item.classList.toggle("open", willOpen);
      button.setAttribute("aria-expanded", String(willOpen));
      answer.hidden = !willOpen;
    });
  });
