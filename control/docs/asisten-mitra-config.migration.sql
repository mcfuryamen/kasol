-- Asisten Mitra: persona + pengetahuan tambahan yang dikelola dari
-- Control menu Agent AI tab Asisten Mitra, TERPISAH dari Asisten
-- Ide Bisnis (ide_bisnis_assistant_config) dan Agent AI
-- (agent_config). Satu baris settings, dibaca server-side endpoint
-- widget mitra (api/ai-asisten.js).
--
-- Kontrak field/tabel:
--   tabel  : public.settings (satu baris per asisten)
--   key    : mitra_assistant_config
--   value  : jsonb {persona, knowledge, updated_at?}
--     persona   text maks 1000 karakter, arahan gaya saja
--     knowledge text maks 6000 karakter, fakta pendukung admin
--     updated_at cap waktu simpan editor Control (opsional)
-- Katalog produk yang boleh disebut asisten BUKAN dari baris ini:
-- public.products visible=true, dimuat server-side tiap pertanyaan.
-- Jawaban endpoint ai-asisten wajib teks polos tanpa markdown
-- ({ok:true, answer} / {ok:false, error, message}).
-- Baris ini tidak terbaca anon/authenticated (RLS settings hanya
-- membuka app_links + qris_url/bank_info); konsumsi wajib
-- server-side service key, tidak pernah dari browser.
-- Idempoten: tidak menimpa isi yang sudah diatur admin.
insert into public.settings (key, value)
values ('mitra_assistant_config', '{"persona":"","knowledge":""}'::jsonb)
on conflict (key) do nothing;
