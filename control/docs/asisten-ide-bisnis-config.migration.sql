-- Asisten Ide Bisnis: persona + pengetahuan tambahan yang dikelola
-- dari Control menu Agent AI tab Asisten Ide Bisnis, TERPISAH dari
-- Asisten Mitra (mitra_assistant_config) dan Agent AI (agent_config).
--
-- Kontrak field/tabel:
--   tabel  : public.settings (satu baris per asisten)
--   key    : ide_bisnis_assistant_config
--   value  : jsonb {persona, knowledge, updated_at?}
--     persona   text maks 1000 karakter, arahan gaya saja
--     knowledge text maks 6000 karakter, fakta pendukung admin
--     updated_at cap waktu simpan editor Control (opsional)
-- Katalog blueprint yang boleh disebut asisten BUKAN dari baris ini:
-- public.site_content key ide_bisnis_catalog (status tampil +
-- visible=true), dimuat server-side tiap pertanyaan.
-- Baris ini tidak terbaca anon/authenticated (RLS settings hanya
-- membuka app_links + qris_url/bank_info); konsumsi wajib
-- server-side service key, tidak pernah dari browser.
-- Idempoten: tidak menimpa isi yang sudah diatur admin.
insert into public.settings (key, value)
values ('ide_bisnis_assistant_config', '{"persona":"","knowledge":""}'::jsonb)
on conflict (key) do nothing;
