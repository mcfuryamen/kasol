-- =============================================================================
-- UJI VALIDASI CHARSET ID SINKRON (audit 2026-11-29, T1)
-- =============================================================================
-- Jalankan SETELAH migration-masjid-sync-id-charset.sql di-apply:
--   node supabase/apply-migration.js --ref=hhywrvedlwljawgxzpkq \
--        --file=supabase/_test-masjid-sync-id-charset.sql --dry-run
--
-- Cara kerja sama seperti _test-masjid-sync.sql: seluruh uji berjalan dalam
-- transaksi DRY-RUN yang diakhiri ROLLBACK (tidak ada sisa data), hasil
-- dikumpulkan lalu ditampilkan lewat RAISE EXCEPTION.
--
-- EKSPEKTASI:
--   A_dilewati=1  A_diterima=0  A_masuk_db=0   (id berisi markup XSS ditolak)
--   B_dilewati=1                                 (id kutip tunggal ditolak)
--   C_diterima=1  C_masuk_db=1                  (id pola uid() diterima)
--   D_diterima=1  D_masuk_db_200=1              (201 char ditolak, 200 diterima)
--   E_ok=true     E_dilewati=1  E_diterima=1    (op cacat tipe tak mematikan batch)
-- =============================================================================
do $$
declare
  v_gid_owner text := '05d7b964-e2c7-4748-bfa8-ac5f78351239';
  v_h jsonb := '{}'::jsonb;
  v_p jsonb;
begin
  perform set_config('request.jwt.claims', jsonb_build_object(
      'sub', '00000000-0000-0000-0000-000000000000',
      'role', 'authenticated',
      'app_metadata', jsonb_build_object('gid', v_gid_owner))::text, true);

  -- A. id berisi markup (XSS ganda-kutip) → DILEWATI, tidak masuk DB
  v_p := public.masjid_sync_push('masjid', jsonb_build_array(
    jsonb_build_object('coll','kas','id','"><img src=x onerror=alert(1)>',
                       'data',jsonb_build_object('jumlah',1),'deleted',false,'mt',1000)
  ));
  v_h := v_h || jsonb_build_object(
    'A_dilewati',  (v_p->>'dilewati')::int,
    'A_diterima',  (v_p->>'diterima')::int,
    'A_masuk_db',  (select count(*) from public.masjid_records
                     where site_slug='masjid' and coll='kas'
                       and rec_id like '%onerror%'));

  -- B. id kutip tunggal (memecah onclick string) → DILEWATI
  v_p := public.masjid_sync_push('masjid', jsonb_build_array(
    jsonb_build_object('coll','kas','id',$id$x');alert(1);//$id$,
                       'data',jsonb_build_object('jumlah',1),'deleted',false,'mt',1000)
  ));
  v_h := v_h || jsonb_build_object('B_dilewati', (v_p->>'dilewati')::int);

  -- C. id sah (pola uid() aplikasi) → DITERIMA
  v_p := public.masjid_sync_push('masjid', jsonb_build_array(
    jsonb_build_object('coll','kas','id','xuji_charset_ok',
                       'data',jsonb_build_object('jumlah',1),'deleted',false,'mt',1000)
  ));
  v_h := v_h || jsonb_build_object(
    'C_diterima', (v_p->>'diterima')::int,
    'C_masuk_db', (select count(*) from public.masjid_records
                     where site_slug='masjid' and coll='kas'
                       and rec_id = 'xuji_charset_ok'));

  -- D. panjang: 201 karakter → DILEWATI; tepat 200 → DITERIMA
  v_p := public.masjid_sync_push('masjid', jsonb_build_array(
    jsonb_build_object('coll','kas','id',repeat('a',201),
                       'data',jsonb_build_object('jumlah',1),'deleted',false,'mt',1000),
    jsonb_build_object('coll','kas','id',repeat('b',200),
                       'data',jsonb_build_object('jumlah',1),'deleted',false,'mt',1000)
  ));
  v_h := v_h || jsonb_build_object(
    'D_diterima',   (v_p->>'diterima')::int,
    'D_masuk_db_200', (select count(*) from public.masjid_records
                        where site_slug='masjid' and coll='kas'
                          and rec_id = repeat('b',200)));

  -- E. op cacat tipe (mt bukan angka) → op itu DILEWATI, batch tetap OK
  v_p := public.masjid_sync_push('masjid', jsonb_build_array(
    jsonb_build_object('coll','kas','id','xop_cacat',
                       'data',jsonb_build_object('jumlah',1),'deleted',false,'mt','bukan-angka'),
    jsonb_build_object('coll','kas','id','xop_sehat',
                       'data',jsonb_build_object('jumlah',1),'deleted',false,'mt',2000)
  ));
  v_h := v_h || jsonb_build_object(
    'E_ok',       v_p->>'ok',
    'E_dilewati', (v_p->>'dilewati')::int,
    'E_diterima', (v_p->>'diterima')::int);

  raise exception 'HASIL_UJI_ID_CHARSET %', v_h::text;
end $$;
