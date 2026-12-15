/**
 * control/api/_assistant-config.js — konfigurasi persona + pengetahuan
 * tambahan per asisten AI, TERPISAH satu sama lain.
 * =============================================================================
 * Kontrak field/tabel (satu baris per asisten di tabel yang sama):
 *
 *   Asisten      | Tabel           | settings.key                  | value (jsonb)
 *   -------------+-----------------+-------------------------------+------------------
 *   Mitra        | public.settings | mitra_assistant_config        | {persona, knowledge, updated_at?}
 *   Ide Bisnis   | public.settings | ide_bisnis_assistant_config   | {persona, knowledge, updated_at?}
 *   Agent AI     | public.settings | agent_config                  | {model, variasi, followupAuto,
 *                |                 |                               |  followupHari, arahanGlobal, persona? (lama)}
 *
 * - `persona`   : arahan GAYA bicara saja (maks 1000 karakter). Tidak
 *                 boleh menambah/mengubah produk, harga, status, fitur.
 * - `knowledge` : pengetahuan tambahan/fakta pendukung dari admin
 *                 (maks 6000 karakter; alias lama `pengetahuan` dibaca).
 *                 Bila bertentangan dengan pagar/fakta kanonis dan
 *                 katalog Supabase, yang kanonis/katalog menang.
 * - `updated_at`: cap waktu simpan dari editor Control (opsional,
 *                 tidak dipakai prompt).
 *
 * Kedua config asisten TIDAK saling membaca: mengubah Asisten Mitra
 * tidak mengubah Asisten Ide Bisnis, dan sebaliknya. Satu-satunya
 * cadangan lama: persona Asisten Mitra boleh jatuh ke
 * `settings.agent_config.persona` bila config Mitra masih kosong
 * (perilaku lama sebelum modul terpisah ada). Asisten Ide Bisnis
 * TIDAK memakai cadangan itu — kosong berarti persona bawaan prompt.
 *
 * Keamanan: baris settings ini tidak terbaca anon/authenticated
 * (RLS public.settings hanya membuka app_links + qris_url/bank_info).
 * Konsumsi wajib server-side dengan service key (endpoint Control /
 * Edge Function), tidak pernah dari browser. Provider/model/API key
 * tetap satu pintu di settings.ai_providers (Otak AI Global) dan
 * tidak ikut modul ini.
 * =============================================================================
 */

export const ASSISTANT_PERSONA_MAX_CHARS = 1000;
export const ASSISTANT_KNOWLEDGE_MAX_CHARS = 6000;

export const ASSISTANT_CONFIGS = {
  mitra: {
    kind: 'mitra',
    label: 'Asisten Mitra',
    settingKey: 'mitra_assistant_config',
    personaMaxChars: ASSISTANT_PERSONA_MAX_CHARS,
    knowledgeMaxChars: ASSISTANT_KNOWLEDGE_MAX_CHARS,
    /** Katalog yang boleh disebut: produk tampil public.products. */
    catalogSource: 'products',
    /** Jawaban wajib teks polos tanpa markdown. */
    plainText: true,
    /** Persona lama agent_config hanya cadangan untuk Mitra. */
    legacyPersonaFallback: true,
  },
  ide_bisnis: {
    kind: 'ide_bisnis',
    label: 'Asisten Ide Bisnis',
    settingKey: 'ide_bisnis_assistant_config',
    personaMaxChars: ASSISTANT_PERSONA_MAX_CHARS,
    knowledgeMaxChars: ASSISTANT_KNOWLEDGE_MAX_CHARS,
    /** Katalog yang boleh disebut: blueprint tampil+visible
     *  site_content.ide_bisnis_catalog (Supabase, bukan hardcode). */
    catalogSource: 'ide_bisnis_catalog',
    plainText: true,
    legacyPersonaFallback: false,
  },
};

export const MITRA_ASSISTANT_SETTING_KEY = ASSISTANT_CONFIGS.mitra.settingKey;
export const IDE_BISNIS_ASSISTANT_SETTING_KEY = ASSISTANT_CONFIGS.ide_bisnis.settingKey;
export const MITRA_PERSONA_MAX_CHARS = ASSISTANT_CONFIGS.mitra.personaMaxChars;
export const MITRA_KNOWLEDGE_MAX_CHARS = ASSISTANT_CONFIGS.mitra.knowledgeMaxChars;
export const IDE_BISNIS_PERSONA_MAX_CHARS = ASSISTANT_CONFIGS.ide_bisnis.personaMaxChars;
export const IDE_BISNIS_KNOWLEDGE_MAX_CHARS = ASSISTANT_CONFIGS.ide_bisnis.knowledgeMaxChars;

/** Definisi config satu asisten; kind tak dikenal -> null. */
export function assistantConfigDef(kind) {
  return ASSISTANT_CONFIGS[String(kind || '')] || null;
}

/**
 * Normalisasi value settings {persona, knowledge} satu asisten.
 * Nilai bisa objek jsonb atau string JSON lama; selain itu kosong.
 * Field lain (termasuk updated_at) tidak diteruskan ke prompt.
 */
export function normalizeAssistantConfig(value, kind = 'mitra') {
  const def = assistantConfigDef(kind) || ASSISTANT_CONFIGS.mitra;
  let v = value;
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { v = null; } }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { persona: '', knowledge: '' };
  return {
    persona: String(v.persona || '').trim().slice(0, def.personaMaxChars),
    knowledge: String(v.knowledge || v.pengetahuan || '').trim().slice(0, def.knowledgeMaxChars),
  };
}

export const normalizeMitraAssistantConfig = (value) =>
  normalizeAssistantConfig(value, 'mitra');
export const normalizeIdeBisnisAssistantConfig = (value) =>
  normalizeAssistantConfig(value, 'ide_bisnis');

/**
 * Baca persona+pengetahuan SATU asisten dari Supabase (service key).
 * Hanya baris asisten itu yang dibaca (ditambah agent_config khusus
 * cadangan persona lama Mitra). Gagal baca = kosong jujur, prompt
 * bawaan tetap jalan; tidak pernah meminjam config asisten lain.
 */
export async function loadAssistantConfig(supabaseUrl, serviceKey, kind = 'mitra') {
  const def = assistantConfigDef(kind);
  if (!def) return { persona: '', knowledge: '' };
  try {
    const base = String(supabaseUrl || '').replace(/\/$/, '');
    if (!base || !serviceKey) return { persona: '', knowledge: '' };
    const keys = def.legacyPersonaFallback
      ? `${def.settingKey},agent_config`
      : def.settingKey;
    const r = await fetch(`${base}/rest/v1/settings?key=in.(${keys})&select=key,value`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) return { persona: '', knowledge: '' };
    const rows = await r.json().catch(() => []);
    const byKey = new Map((Array.isArray(rows) ? rows : []).map((row) => [row.key, row.value]));
    const cfg = normalizeAssistantConfig(byKey.get(def.settingKey), def.kind);
    if (!cfg.persona && def.legacyPersonaFallback) {
      let legacy = byKey.get('agent_config');
      if (typeof legacy === 'string') { try { legacy = JSON.parse(legacy); } catch { legacy = null; } }
      cfg.persona = String(legacy?.persona || '').trim().slice(0, def.personaMaxChars);
    }
    return cfg;
  } catch { return { persona: '', knowledge: '' }; }
}

export const loadMitraAssistantConfig = (supabaseUrl, serviceKey) =>
  loadAssistantConfig(supabaseUrl, serviceKey, 'mitra');
export const loadIdeBisnisAssistantConfig = (supabaseUrl, serviceKey) =>
  loadAssistantConfig(supabaseUrl, serviceKey, 'ide_bisnis');
