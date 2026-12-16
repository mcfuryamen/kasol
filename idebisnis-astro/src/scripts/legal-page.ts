/* Logic LegalPage: dipisah dari komponen visualnya
   (rapikan atomic 2026-12-16; isi sama persis, perilaku tidak berubah).
   Markup ada di src/components/public/LegalPage.astro. */
  import { api } from "../lib/api";

  /* Kembali ke halaman sebelumnya bila dari situs ini (paritas
     onBack React); tanpa riwayat, href="/" beranda. */
  document.querySelector("[data-legal-back]")?.addEventListener("click", (e) => {
    try {
      if (window.history.length > 1 && document.referrer && new URL(document.referrer).origin === window.location.origin) {
        e.preventDefault();
        window.history.back();
      }
    } catch {
      /* biarkan href beranda */
    }
  });

  const contact = document.querySelector<HTMLElement>("[data-legal-contact]");
  if (contact) {
    api
      .getPaymentMethods({})
      .then((data) => {
        const adminWhatsapp = data?.adminWhatsapp ?? null;
        if (!adminWhatsapp) return;
        const lead = contact.dataset.contactLead ?? "";
        const suffix = contact.dataset.contactSuffix ?? ".";
        const text = encodeURIComponent(contact.dataset.waText ?? "");
        contact.innerHTML = "";
        contact.append(document.createTextNode(lead));
        const a = document.createElement("a");
        a.href = `https://wa.me/${adminWhatsapp}?text=${text}`;
        a.target = "_blank";
        a.rel = "noreferrer";
        a.textContent = "WhatsApp admin";
        contact.append(a, document.createTextNode(suffix));
      })
      .catch(() => {
        /* fallback statis tetap tampil */
      });
  }
