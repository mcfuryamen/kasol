/* Uji sambungan ai-gateway -> settings.ide_bisnis_assistant_config.
   Jalankan: bun scripts/test-ai-gateway-assistant-config.mjs
   (gateway Edge Function TypeScript/Deno; bun mengimpornya tanpa
   menjalankan Deno.serve). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  IDE_BISNIS_ASSISTANT_SETTING_KEY,
  appendIdeBisnisAssistantConfig,
  normalizeIdeBisnisAssistantConfig,
} from '../supabase/functions/ai-gateway/index.ts';

assert.equal(IDE_BISNIS_ASSISTANT_SETTING_KEY, 'ide_bisnis_assistant_config');
assert.deepEqual(
  normalizeIdeBisnisAssistantConfig({ persona: '  hangat ', knowledge: ' fakta ' }),
  { persona: 'hangat', knowledge: 'fakta' },
);
assert.deepEqual(
  normalizeIdeBisnisAssistantConfig('{"persona":"x","pengetahuan":"y"}'),
  { persona: 'x', knowledge: 'y' },
  'alias lama pengetahuan tetap dibaca',
);
assert.deepEqual(normalizeIdeBisnisAssistantConfig(null), { persona: '', knowledge: '' });
assert.deepEqual(normalizeIdeBisnisAssistantConfig(['bukan', 'objek']), { persona: '', knowledge: '' });
assert.equal(normalizeIdeBisnisAssistantConfig({ persona: 'p'.repeat(1500) }).persona.length, 1000);
assert.equal(normalizeIdeBisnisAssistantConfig({ knowledge: 'k'.repeat(7000) }).knowledge.length, 6000);

const base = 'Pagar dasar. Harga hanya dari katalog yang diberikan.';
const withConfig = appendIdeBisnisAssistantConfig(base, {
  persona: 'Sapa dengan semangat.',
  knowledge: 'Fakta pendukung uji.',
});
assert.ok(withConfig.startsWith(base), 'system dasar web tetap di depan');
assert.ok(withConfig.includes('Sapa dengan semangat.') && withConfig.includes('Fakta pendukung uji.'),
  'persona+pengetahuan editor masuk prompt gateway');
assert.ok(withConfig.includes('di bawah pagar pengetahuan'),
  'lapisan editor tidak mengalahkan pagar/katalog');
assert.equal(
  appendIdeBisnisAssistantConfig(withConfig, { persona: 'Sapa dengan semangat.', knowledge: 'Fakta pendukung uji.' }),
  withConfig,
  'penempelan idempoten, tidak dobel',
);
assert.equal(appendIdeBisnisAssistantConfig(base, null), base, 'config kosong = system dasar apa adanya');
assert.equal(appendIdeBisnisAssistantConfig(base, { persona: '', knowledge: '' }), base);

const src = fs.readFileSync(new URL('../supabase/functions/ai-gateway/index.ts', import.meta.url), 'utf8');
assert.ok(src.includes('await setting(IDE_BISNIS_ASSISTANT_SETTING_KEY)'),
  'gateway membaca baris config yang sudah ada, server-side service key');
assert.ok(src.includes('if (app === "ide-bisnis")'),
  'config hanya untuk permukaan Ide Bisnis');
assert.ok(!src.includes('setting("mitra_assistant_config")') && !src.includes('setting("agent_config")'),
  'tidak meminjam config Mitra/Agent AI');
assert.equal((src.match(/ide_bisnis_assistant_config/g) || []).length, 2,
  'satu key kanonis (komentar kontrak + konstanta), tanpa key tandingan');

console.log('test-ai-gateway-assistant-config: OK');
