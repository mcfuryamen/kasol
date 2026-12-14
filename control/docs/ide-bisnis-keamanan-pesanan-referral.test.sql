-- Harness uji logika migrasi ide-bisnis-keamanan-pesanan-referral.
-- Jalankan SESUDAH migrasi, di staging / SQL editor Supabase Control.
-- Semua di dalam satu transaksi dan ROLLBACK di akhir: tidak ada data
-- uji yang tertinggal. Gagal = exception dengan nama uji.
-- Pasangan uji Edge: node --test
--   supabase/functions/ide-bisnis-orders/security.test.mjs

begin;

-- Fixture: pemilik kode + pembeli-pembeli uji.
insert into public.global_identities (id, phone_e164, display_name, status)
values
  ('test-sec-owner', 'unverified:test-sec-owner', 'Pemilik Uji', 'active'),
  ('test-sec-buyer', 'unverified:test-sec-buyer', 'Pembeli Beda', 'active'),
  ('test-sec-alt',   'unverified:test-sec-alt',   'Pemilik Uji', 'active'),
  ('test-sec-spam',  'unverified:test-sec-spam',  'Penyepam Uji', 'active'),
  ('test-sec-promo', 'unverified:test-sec-promo', 'Promo Uji', 'active'),
  ('test-sec-spam2', 'unverified:test-sec-spam2', 'Penyepam Dua', 'active')
on conflict (id) do nothing;

insert into public.referral_partners
  (code, nama, no_whatsapp, status, global_identity_id)
values ('MKS-TESTSEC', 'Pemilik Uji', '081200000001', 'aktif',
        'test-sec-owner')
on conflict (code) do nothing;

insert into public.ide_bisnis_promos
  (code, discount_type, discount_value, quota, per_account_limit, active)
values ('TESTSEC10', 'percent', 10, 1, 1, true)
on conflict (code) do update set used_count = 0, active = true;

do $$
declare
  v1 public.ide_bisnis_orders%rowtype;
  v2 public.ide_bisnis_orders%rowtype;
  v_res jsonb;
  i int;
begin
  -- 1) Idempotensi: kunci+isi sama = pesanan sama; isi beda konflik.
  v1 := public.ide_bisnis_create_order_v3(
    'test-sec-buyer', 'Pembeli Beda', '089900000002', 'IB-SNACK-BOX',
    'snack-box', 'blueprint', null, 100000, 'qris', 'MKS-TESTSEC',
    'catatan protes biasa', null, 'test-idem-0001', 'fp-1',
    'iphash-buyer', 'devhash-buyer');
  v2 := public.ide_bisnis_create_order_v3(
    'test-sec-buyer', 'Pembeli Beda', '089900000002', 'IB-SNACK-BOX',
    'snack-box', 'blueprint', null, 100000, 'qris', 'MKS-TESTSEC',
    'catatan protes biasa', null, 'test-idem-0001', 'fp-1',
    'iphash-buyer', 'devhash-buyer');
  if v1.id <> v2.id then raise exception 'GAGAL idempotensi replay'; end if;
  begin
    v2 := public.ide_bisnis_create_order_v3(
      'test-sec-buyer', 'Pembeli Beda', '089900000002', 'IB-SNACK-BOX',
      'snack-box', 'blueprint', null, 200000, 'qris', 'MKS-TESTSEC',
      null, null, 'test-idem-0001', 'fp-beda', null, null);
    raise exception 'GAGAL idempotensi konflik tidak ditolak';
  exception when others then
    if sqlerrm <> 'idempotency_conflict' then raise; end if;
  end;

  -- 2) Kata 'protes' di catatan TIDAK membuat pesanan jadi TES.
  if v1.is_test then raise exception 'GAGAL protes dianggap TES'; end if;
  if v1.fee_hold then raise exception 'GAGAL pembeli bersih kena hold'; end if;
  if v1.expires_at is null then raise exception 'GAGAL tanpa kedaluwarsa'; end if;

  -- 3) is_test tidak bisa diubah langsung; hanya RPC admin.
  begin
    update public.ide_bisnis_orders set is_test = true where id = v1.id;
    raise exception 'GAGAL is_test diubah langsung';
  exception when others then
    if sqlerrm <> 'is_test_admin_only' then raise; end if;
  end;
  v_res := public.ide_bisnis_order_set_test(v1.id, true, 'admin-uji');
  if not (v_res ->> 'ok')::boolean then
    raise exception 'GAGAL set_test admin';
  end if;
  v_res := public.ide_bisnis_order_set_test(v1.id, false, 'admin-uji');
  if not (v_res ->> 'ok')::boolean then
    raise exception 'GAGAL lepas set_test admin';
  end if;

  raise notice 'LOLOS idempotensi + TES';
end $$;

do $$
declare
  v public.ide_bisnis_orders%rowtype;
  v_used int;
begin
  -- 4) Kedaluwarsa membebaskan pesanan + mengembalikan kuota promo.
  v := public.ide_bisnis_create_order_v3(
    'test-sec-promo', 'Promo Uji', '089900000003', 'IB-SNACK-BOX',
    'snack-box', 'blueprint', null, 100000, 'qris', null, null,
    'TESTSEC10', 'test-idem-promo', 'fp-promo', null, null);
  select used_count into v_used from public.ide_bisnis_promos
   where code = 'TESTSEC10';
  if v_used <> 1 then raise exception 'GAGAL kuota promo terpakai'; end if;
  update public.ide_bisnis_orders
     set expires_at = now() - interval '1 minute' where id = v.id;
  perform public.ide_bisnis_expire_stale_orders(500);
  select * into v from public.ide_bisnis_orders where id = v.id;
  if v.status <> 'dibatalkan'
     or v.cancel_reason <> 'kedaluwarsa_otomatis' then
    raise exception 'GAGAL kedaluwarsa status';
  end if;
  select used_count into v_used from public.ide_bisnis_promos
   where code = 'TESTSEC10';
  if v_used <> 0 then raise exception 'GAGAL kuota promo tidak kembali'; end if;
  raise notice 'LOLOS kedaluwarsa + kuota promo';
end $$;

do $$
declare
  v public.ide_bisnis_orders%rowtype;
  v_res jsonb;
  v_summary jsonb;
begin
  -- 5) Alt: perangkat sama dengan pemilik + nama sama -> fee ditahan,
  --    pesanan tetap jalan; review setujui -> fee diakui.
  insert into public.ide_bisnis_account_signals
    (global_identity_id, signal_type, signal_hash)
  values ('test-sec-owner', 'device', 'devhash-owner')
  on conflict do nothing;
  v := public.ide_bisnis_create_order_v3(
    'test-sec-alt', 'Pemilik Uji', '089900000004', 'IB-KOPI-GEROBAKAN',
    'kopi-gerobakan', 'blueprint', null, 100000, 'qris', 'MKS-TESTSEC',
    null, null, 'test-idem-alt', 'fp-alt', null, 'devhash-owner');
  if not v.fee_hold or v.fee_review_status <> 'menunggu_review' then
    raise exception 'GAGAL alt tidak ditahan: % %', v.fee_hold_score,
      v.fee_hold_reasons;
  end if;
  update public.ide_bisnis_orders
     set status = 'terverifikasi', verified_at = now() where id = v.id;
  select * into v from public.ide_bisnis_orders where id = v.id;
  if coalesce(v.referral_fee, 0) <> 0 then
    raise exception 'GAGAL fee ditahan tetap diakui';
  end if;
  v_summary := public.referral_monthly_summary('test-sec-owner',
    date_trunc('month', now() at time zone 'Asia/Jakarta')::date);
  if (v_summary ->> 'items_held')::int < 1 then
    raise exception 'GAGAL ringkasan items_held';
  end if;
  v_res := public.ide_bisnis_order_review_fee_hold(
    v.id, 'disetujui', 'admin-uji');
  if not (v_res ->> 'ok')::boolean
     or coalesce((v_res ->> 'referral_fee')::bigint, 0) <= 0 then
    raise exception 'GAGAL review setujui fee';
  end if;
  raise notice 'LOLOS alt hold + review';
end $$;

do $$
declare
  v1 public.ide_bisnis_orders%rowtype;
  v2 public.ide_bisnis_orders%rowtype;
  v_res jsonb;
  h text;
begin
  -- 6) Bukti: dedup hash lintas pesanan, batas ganti, kunci admin.
  v1 := public.ide_bisnis_create_order_v3(
    'test-sec-buyer', 'Pembeli Beda', '089900000002', 'IB-DIMSUM-FROZEN',
    'dimsum', 'blueprint', null, 50000, 'qris', null, null, null,
    'test-idem-proof1', 'fp-p1', null, null);
  v2 := public.ide_bisnis_create_order_v3(
    'test-sec-spam', 'Penyepam Uji', '089900000005', 'IB-DIMSUM-FROZEN',
    'dimsum', 'blueprint', null, 50000, 'qris', null, null, null,
    'test-idem-proof2', 'fp-p2', null, null);

  v_res := public.ide_bisnis_attach_proof(
    v1.id, 'test-sec-buyer', 'ide-bisnis/test/a.jpg', repeat('a', 64));
  if not (v_res ->> 'ok')::boolean then
    raise exception 'GAGAL attach pertama: %', v_res;
  end if;
  v_res := public.ide_bisnis_attach_proof(
    v2.id, 'test-sec-spam', 'ide-bisnis/test/b.jpg', repeat('a', 64));
  if v_res ->> 'code' <> 'proof_duplicate' then
    raise exception 'GAGAL dedup hash: %', v_res;
  end if;

  foreach h in array array['b', 'c', 'd'] loop
    v_res := public.ide_bisnis_attach_proof(
      v1.id, 'test-sec-buyer', 'ide-bisnis/test/' || h || '.jpg',
      repeat(h, 64));
    if not (v_res ->> 'ok')::boolean then
      raise exception 'GAGAL ganti bukti %: %', h, v_res;
    end if;
    if v_res ->> 'previous_proof_path' is null then
      raise exception 'GAGAL previous_proof_path kosong';
    end if;
  end loop;
  v_res := public.ide_bisnis_attach_proof(
    v1.id, 'test-sec-buyer', 'ide-bisnis/test/e.jpg', repeat('e', 64));
  if v_res ->> 'code' <> 'proof_replace_limit' then
    raise exception 'GAGAL batas ganti bukti: %', v_res;
  end if;

  v_res := public.ide_bisnis_attach_proof(
    v2.id, 'test-sec-spam', 'ide-bisnis/test/f.jpg', repeat('f', 64));
  if not (v_res ->> 'ok')::boolean then
    raise exception 'GAGAL attach pesanan kedua: %', v_res;
  end if;
  v_res := public.ide_bisnis_order_lock_proof(v2.id, 'admin-uji');
  if not (v_res ->> 'ok')::boolean then
    raise exception 'GAGAL kunci bukti: %', v_res;
  end if;
  v_res := public.ide_bisnis_attach_proof(
    v2.id, 'test-sec-spam', 'ide-bisnis/test/g.jpg', repeat('1', 64));
  if v_res ->> 'code' <> 'proof_locked' then
    raise exception 'GAGAL bukti terkunci bisa diganti: %', v_res;
  end if;
  raise notice 'LOLOS bukti dedup/batas/kunci';
end $$;

do $$
declare
  v public.ide_bisnis_orders%rowtype;
  i int;
begin
  -- 7) Batas pesanan aktif per akun (default 5).
  for i in 1..5 loop
    v := public.ide_bisnis_create_order_v3(
      'test-sec-spam2', 'Penyepam Dua', '089900000006',
      'IB-UJI-' || i, 'uji-' || i, 'blueprint', null, 10000 + i,
      'qris', null, null, null, 'test-idem-spam-' || i,
      'fp-spam-' || i, null, null);
  end loop;
  begin
    v := public.ide_bisnis_create_order_v3(
      'test-sec-spam2', 'Penyepam Dua', '089900000006', 'IB-UJI-6',
      'uji-6', 'blueprint', null, 10006, 'qris', null, null, null,
      'test-idem-spam-6', 'fp-spam-6', null, null);
    raise exception 'GAGAL batas aktif tidak ditegakkan';
  exception when others then
    if sqlerrm <> 'too_many_active_orders' then raise; end if;
  end;
  raise notice 'LOLOS batas pesanan aktif';
end $$;

do $$
declare
  v_res jsonb;
  i int;
begin
  -- 8) Validator: tanpa nama pemilik + rate limit enumerasi.
  v_res := public.referral_validate_code(
    'MKS-TESTSEC', 100000, 'idebisnis', 'test-sec-buyer');
  if v_res ? 'owner_name' or v_res ? 'owner_gid' then
    raise exception 'GAGAL validator membocorkan pemilik: %', v_res;
  end if;
  for i in 1..40 loop
    v_res := public.referral_validate_code(
      'MKS-TESTSEC', 100000, 'idebisnis', 'test-sec-spam');
    exit when v_res ->> 'code' = 'rate_limited';
  end loop;
  if v_res ->> 'code' <> 'rate_limited' then
    raise exception 'GAGAL rate limit validator';
  end if;

  -- 9) Payout aktif dobel ditolak indeks unik.
  insert into public.ide_bisnis_referral_payouts
    (global_identity_id, referral_code, amount, bank_info, order_ids)
  values ('test-sec-owner', 'MKS-TESTSEC', 100000, 'BCA 123', '{}');
  begin
    insert into public.ide_bisnis_referral_payouts
      (global_identity_id, referral_code, amount, bank_info, order_ids)
    values ('test-sec-owner', 'MKS-TESTSEC', 100000, 'BCA 123', '{}');
    raise exception 'GAGAL payout dobel diterima';
  exception when unique_violation then
    null; -- diharapkan
  end;
  raise notice 'LOLOS validator + payout anti dobel';
end $$;

rollback;
