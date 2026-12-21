/* Identitas bisnis publik Ide Bisnis — alamat dua-duanya kayak web
   utama kasirsolo.com (company-astro/src/data/local.ts `site`),
   label + kontak persis koreksi pemilik 2026-12-21. */

export const BUSINESS_IDENTITY = {
  legalName: "PT Mesin Kasir Solo",
  email: "owner@kasirsolo.com",
  whatsapp: "628816566935",
  whatsappDisplay: "08816566935",
  addresses: [
    {
      label: "Alamat Legal",
      text: "Perum Graha Tiara 2 B1, Kartasura, Sukoharjo, Jawa Tengah 57557",
    },
    {
      label: "Alamat Operasional",
      text: "Gumiring 04/04, Sidomulyo, Banjarejo, Kab. Blora, Jawa Tengah 58253",
    },
  ],
} as const;
