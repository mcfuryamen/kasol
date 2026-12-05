-- =============================================================================
-- HARDENING SINKRON: VALIDASI CHARSET ID RECORD + OP TAHAN-CACAT (T1)
-- =============================================================================
-- Tanggal : 29 November 2026 (audit total masjid, temuan T1)
-- Target  : project Supabase hhywrvedlwljawgxzpkq
--
-- MASALAH:
--   1. masjid_sync_push hanya membatasi PANJANG id (<= 200), bukan
--      karakternya. Id record disisipkan klien adm-masjid ke atribut
--      onclick di daftar record ("openTransaksiDetail('<id>')") tanpa
--      escaping (81 titik render). Perangkat ber-role sah (kasir/manajer/
--      owner) yang jahat/tercompromi bisa mendorong record ber-id
--      `"><img src=x onerror=...>` → tereksekusi di SEMUA perangkat lain
--      masjid yang sama saat daftar dirender (stored XSS lintas perangkat,
--      bisa mencuri token sesi owner dari localStorage).
--   2. Satu op dengan tipe salah (mis. "mt" bukan angka) melempar cast error
--      yang menggagalkan SELURUH batch (hingga 400 op) → antrean perangkat
--      bisa macet berulang.
--
-- PERBAIKAN:
--   1. Id wajib cocok ^[A-Za-z0-9_.:-]{1,200}$ — charset yang dipakai uid()
--      aplikasi (huruf/angka base36 + prefix). Op di luar pola DILEWATI,
--      tidak pernah masuk DB. Klien sah tidak terdampak.
--      (Sisi klien ikut membersihkan id/foto saat muat, restore, dan tarik
--      — lihat sanitasiRecord/sanitasiDb di masjid/adm-masjid/app.js.)
--   2. Body loop per-op dibungkus blok EXCEPTION: op cacat dilewati
--      (v_skip++), batch tetap diproses.
--
-- CARA JALANKAN:
--   node supabase/apply-migration.js --ref=hhywrvedlwljawgxzpkq \
--        --file=supabase/migration-masjid-sync-id-charset.sql --dry-run
--   node supabase/apply-migration.js --ref=hhywrvedlwljawgxzpkq \
--        --file=supabase/migration-masjid-sync-id-charset.sql --apply
--
-- UJI (setelah apply):
--   node supabase/apply-migration.js --ref=hhywrvedlwljawgxzpkq \
--        --file=supabase/_test-masjid-sync-id-charset.sql --dry-run
--
-- ROLLBACK (kembali ke versi tanpa cek charset):
--   Terapkan ulang definisi masjid_sync_push dari
--   migration-masjid-sync-cloud.sql (blok 4).
-- =============================================================================

create or replace function public.masjid_sync_push(p_slug text, p_ops jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_gid   text := public.current_global_identity_id();
  v_site  public.masjid_sites%rowtype;
  v_role  text;
  v_op    jsonb;
  v_coll  text;
  v_id    text;
  v_mt    bigint;
  v_hapus boolean;
  v_n     integer := 0;
  v_skip  integer := 0;
  v_hit   integer;
  v_colls text[] := public.masjid_sync_colls();
begin
  if v_gid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  if p_slug is null or length(btrim(p_slug)) = 0 then
    return jsonb_build_object('ok', false, 'code', 'invalid_slug');
  end if;
  if p_ops is null or jsonb_typeof(p_ops) <> 'array' then
    return jsonb_build_object('ok', false, 'code', 'invalid_ops');
  end if;
  if jsonb_array_length(p_ops) > 400 then
    return jsonb_build_object('ok', false, 'code', 'too_many_ops',
                              'jumlah', jsonb_array_length(p_ops));
  end if;

  select * into v_site
    from public.masjid_sites s
   where s.slug = btrim(p_slug)
   limit 1;
  if v_site.id is null then
    return jsonb_build_object('ok', false, 'code', 'site_not_found');
  end if;

  v_role := public.masjid_site_role(v_site.id);
  if v_role is null or v_role not in ('owner', 'manajer', 'kasir') then
    return jsonb_build_object('ok', false, 'code', 'forbidden', 'role', v_role);
  end if;

  for v_op in select value from jsonb_array_elements(p_ops) loop
    begin
      v_coll := v_op->>'coll';
      v_id   := v_op->>'id';

      -- AUDIT T1 (2026-11-29): id disisipkan klien ke atribut onclick tanpa
      -- escaping. Charset di luar pola ini (kutip, <>, spasi, dll.) = id
      -- rekayasa → DILEWATI. uid() aplikasi hanya menghasilkan huruf/angka
      -- + prefix, jadi klien sah tidak terdampak.
      if v_coll is null or v_id is null
         or v_id !~ '^[A-Za-z0-9_.:-]{1,200}$'
         or not (v_coll = any (v_colls)) then
        v_skip := v_skip + 1;
        continue;
      end if;

      v_hapus := coalesce((v_op->>'deleted')::boolean, false);
      v_mt    := coalesce((v_op->>'mt')::bigint, 0);
      if v_mt < 0 then v_mt := 0; end if;

      insert into public.masjid_records as t
        (site_slug, coll, rec_id, data, deleted, client_mt, server_at)
      values
        (v_site.slug, v_coll, v_id,
         case when v_hapus then null else coalesce(v_op->'data', '{}'::jsonb) end,
         v_hapus, v_mt, now())
      on conflict (site_slug, coll, rec_id) do update
         set data      = excluded.data,
             deleted   = excluded.deleted,
             client_mt = excluded.client_mt,
             server_at = now(),
             seq       = nextval('public.masjid_records_seq')
       where excluded.client_mt > t.client_mt
       returning 1 into v_hit;

      if v_hit is null then
        v_skip := v_skip + 1;   -- kalah baru: server sudah punya versi lebih baru
      else
        v_n := v_n + 1;
      end if;
      v_hit := null;
    exception when others then
      -- AUDIT (2026-11-29): satu op cacat tipe (mis. "mt" bukan angka) tidak
      -- boleh menggagalkan seluruh batch — lewati op itu saja.
      v_skip := v_skip + 1;
      v_hit  := null;
    end;
  end loop;

  return jsonb_build_object('ok', true, 'diterima', v_n, 'dilewati', v_skip);
end;
$function$;

revoke all on function public.masjid_sync_push(text, jsonb) from public, anon;
grant execute on function public.masjid_sync_push(text, jsonb) to authenticated, service_role;

-- Verifikasi inline — gagal = transaksi dibatalkan.
do $$
begin
  if has_function_privilege('anon', 'public.masjid_sync_push(text, jsonb)', 'EXECUTE') then
    raise exception 'GAGAL — masjid_sync_push masih bisa dipanggil anon';
  end if;
end $$;
