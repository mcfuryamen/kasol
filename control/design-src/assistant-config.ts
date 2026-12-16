/* Modul konfigurasi asisten AI Control — Asisten Mitra dan Asisten
   Ide Bisnis TERPISAH satu sama lain di menu Agent AI.
   Kontrak field/tabel (sama persis dengan api/_assistant-config.js):
     public.settings key mitra_assistant_config
       value {persona, knowledge, updated_at?}
     public.settings key ide_bisnis_assistant_config
       value {persona, knowledge, updated_at?}
   persona = arahan gaya saja (maks 1000), knowledge = pengetahuan
   tambahan admin (maks 6000). Katalog yang boleh disebut asisten
   tidak diatur di sini: Mitra mengikuti products tampil, Ide Bisnis
   mengikuti site_content.ide_bisnis_catalog tampil+visible, keduanya
   dimuat server-side dari Supabase tiap pertanyaan. */

export type AssistantKind = "mitra" | "ide_bisnis";

export type AssistantConfigDef = {
  kind: AssistantKind;
  /** Tab di menu Agent AI. */
  tabLabel: string;
  title: string;
  settingKey: string;
  personaMaxChars: number;
  knowledgeMaxChars: number;
  subtitle: string;
  personaPlaceholder: string;
  personaHint: string;
  knowledgePlaceholder: string;
  knowledgeHint: string;
  testTitle: string;
  testSubtitle: string;
  questionPlaceholder: string;
  chips: string[];
};

export const ASSISTANT_CONFIG_DEFS: Record<AssistantKind, AssistantConfigDef> = {
  mitra: {
    kind: "mitra",
    tabLabel: "Asisten Mitra",
    title: "Asisten Mitra",
    settingKey: "mitra_assistant_config",
    personaMaxChars: 1000,
    knowledgeMaxChars: 6000,
    subtitle:
      "Atur gaya bicara dan fakta pendukung asisten di halaman mitra. Langsung dipakai sesudah disimpan.",
    personaPlaceholder:
      "Contoh: Sapa kakak, santai dan hangat, jawaban singkat. Tanyakan kebutuhan usaha sebelum merekomendasikan.",
    personaHint:
      "Gaya bicara saja — fakta referral dan pagar keamanan tetap bawaan.",
    knowledgePlaceholder:
      "Satu fakta per baris. Contoh:\nPromo bulan ini: …\nJam layanan admin: …\nSyarat pengiriman hardware: …",
    knowledgeHint:
      "Harga dan status produk mengikuti katalog, jangan ditulis di sini.",
    testTitle: "Uji chat Asisten Mitra",
    testSubtitle: "Seperti yang dialami mitra",
    questionPlaceholder: "Tulis pertanyaan seperti mitra…",
    chips: [
      "Cara jadi mitra gimana?",
      "Fee referral berapa?",
      "Link referralku dipakai temanku, aku dapat apa?",
      "Usaha snack box cocoknya paket apa?",
    ],
  },
  ide_bisnis: {
    kind: "ide_bisnis",
    tabLabel: "Asisten Ide Bisnis",
    title: "Asisten Ide Bisnis",
    settingKey: "ide_bisnis_assistant_config",
    personaMaxChars: 1000,
    knowledgeMaxChars: 6000,
    subtitle:
      "Atur gaya bicara dan fakta pendukung asisten di halaman Ide Bisnis. Langsung dipakai sesudah disimpan.",
    personaPlaceholder:
      "Contoh: Sapa kakak, santai dan menyemangati, jawaban singkat. Tanyakan modal, tempat, dan waktu mulai sebelum merekomendasikan blueprint.",
    personaHint:
      "Gaya bicara saja — blueprint, harga, dan pagar keamanan mengikuti katalog.",
    knowledgePlaceholder:
      "Satu fakta per baris. Contoh:\nPromo blueprint bulan ini: …\nJam layanan admin: …\nCatatan pendampingan pembeli: …",
    knowledgeHint:
      "Nama blueprint, harga, dan estimasi mengikuti katalog, jangan ditulis di sini.",
    testTitle: "Uji chat Asisten Ide Bisnis",
    testSubtitle: "Seperti yang dialami pengunjung Ide Bisnis",
    questionPlaceholder: "Tulis pertanyaan seperti calon pemilik usaha…",
    chips: [
      "Modal kecil, usaha dari rumah apa yang cocok?",
      "Blueprint apa saja yang jadi Kartu Pilihan?",
      "Bedanya Blueprint Saja dan +Template SOP apa?",
      "Cara bayar dan akses materinya gimana?",
    ],
  },
};
