-- Harness uji reservasi kode unik. Jalankan SESUDAH migrasi
-- ide-bisnis-reservasi-kode-unik di staging/SQL editor.
-- Satu transaksi, ROLLBACK di akhir, gagal = exception nama uji.

begin;

insert into public.global_identities (id, phone_e164, display_name, status)
values
  ('test-res-buyer', 'unverified:test-res-buyer', 'Pembeli Reservasi', 'active'),
  ('test-res-other', 'unverified:test-res-other', 'Pembeli Lain', 'active')
on conflict (id) do nothing;

do $$
declare
  v_r1 jsonb;
  v_r2 jsonb;
  v_order public.ide_bisnis_orders%rowtype;
  v_retry public.ide_bisnis_orders%rowtype;
begin
  -- 1) Reservasi: total = nominal final + kode 1..999.
  v_r1 := public.ide_bisnis_reserve_unique_code(
    'test-res-buyer', 'IB-TEST-RES', 'blueprint', 15000, 'fp-res-1');
  if (v_r1 ->> 'payable_amount')::bigint
       <> 15000 + (v_r1 ->> 'unique_code')::int
     or (v_r1 ->> 'unique_code')::int not between 1 and 999 then
    raise exception 'GAGAL reservasi total';
  end if;

  -- 2) Checkout sama meminta lagi: reservasi sama, kode sama.
  v_r2 := public.ide_bisnis_reserve_unique_code(
    'test-res-buyer', 'IB-TEST-RES', 'blueprint', 15000, 'fp-res-1');
  if v_r2 ->> 'reservation_id' <> v_r1 ->> 'reservation_id'
     or v_r2 ->> 'unique_code' <> v_r1 ->> 'unique_code' then
    raise exception 'GAGAL reservasi pakai ulang';
  end if;

  -- 3) Pembeli lain nominal sama: payable tidak boleh kembar.
  v_r2 := public.ide_bisnis_reserve_unique_code(
    'test-res-other', 'IB-TEST-RES', 'blueprint', 15000, 'fp-res-2');
  if v_r2 ->> 'payable_amount' = v_r1 ->> 'payable_amount' then
    raise exception 'GAGAL reservasi payable kembar';
  end if;

  -- 4) Create v4 mengklaim kode reservasi persis.
  v_order := public.ide_bisnis_create_order_v4(
    'test-res-buyer', 'Pembeli Reservasi', '089900000101',
    'IB-TEST-RES', 'test-res', 'blueprint', null, 15000, 'qris',
    null, null, null, 'test-res-idem-1', 'fp-create-1', null, null,
    (v_r1 ->> 'reservation_id')::uuid);
  if v_order.unique_code <> (v_r1 ->> 'unique_code')::int
     or v_order.payable_amount <> (v_r1 ->> 'payable_amount')::bigint then
    raise exception 'GAGAL create klaim reservasi';
  end if;
  if not exists (
    select 1 from public.ide_bisnis_unique_code_reservations
     where id = (v_r1 ->> 'reservation_id')::uuid
       and consumed_order_id = v_order.id) then
    raise exception 'GAGAL reservasi terpakai tercatat';
  end if;

  -- 5) Retry create yang sama: pesanan sama, bukan error reservasi.
  v_retry := public.ide_bisnis_create_order_v4(
    'test-res-buyer', 'Pembeli Reservasi', '089900000101',
    'IB-TEST-RES', 'test-res', 'blueprint', null, 15000, 'qris',
    null, null, null, 'test-res-idem-1', 'fp-create-1', null, null,
    (v_r1 ->> 'reservation_id')::uuid);
  if v_retry.id <> v_order.id then
    raise exception 'GAGAL retry reservasi terpakai';
  end if;

  -- 6) Reservasi kedaluwarsa ditolak create.
  v_r2 := public.ide_bisnis_reserve_unique_code(
    'test-res-other', 'IB-TEST-RES', 'blueprint', 20000, 'fp-res-3');
  update public.ide_bisnis_unique_code_reservations
     set expires_at = now() - interval '1 minute'
   where id = (v_r2 ->> 'reservation_id')::uuid;
  begin
    perform public.ide_bisnis_create_order_v4(
      'test-res-other', 'Pembeli Lain', '089900000102',
      'IB-TEST-RES', 'test-res', 'blueprint', null, 20000, 'qris',
      null, null, null, 'test-res-idem-2', 'fp-create-2', null, null,
      (v_r2 ->> 'reservation_id')::uuid);
    raise exception 'GAGAL reservasi kedaluwarsa lolos';
  exception when others then
    if sqlerrm <> 'unique_reservation_expired' then raise; end if;
  end;

  -- 7) Reservasi akun lain ditolak.
  v_r2 := public.ide_bisnis_reserve_unique_code(
    'test-res-other', 'IB-TEST-RES', 'blueprint', 20000, 'fp-res-4');
  begin
    perform public.ide_bisnis_create_order_v4(
      'test-res-buyer', 'Pembeli Reservasi', '089900000101',
      'IB-TEST-RES', 'test-res', 'blueprint', null, 20000, 'qris',
      null, null, null, 'test-res-idem-3', 'fp-create-3', null, null,
      (v_r2 ->> 'reservation_id')::uuid);
    raise exception 'GAGAL reservasi akun lain lolos';
  exception when others then
    if sqlerrm <> 'unique_reservation_expired' then raise; end if;
  end;

  -- 8) Create tanpa metode bayar (dipilih sesudah pesanan):
  --    payment_method null, dedup tetap mengembalikan pesanan sama.
  v_order := public.ide_bisnis_create_order_v4(
    'test-res-buyer', 'Pembeli Reservasi', '089900000101',
    'IB-TEST-RES', 'test-res', 'blueprint', null, 30000, null,
    null, null, null, 'test-res-idem-4', 'fp-create-4', null, null,
    null);
  if v_order.payment_method is not null then
    raise exception 'GAGAL payment_method harus null';
  end if;
  v_retry := public.ide_bisnis_create_order_v4(
    'test-res-buyer', 'Pembeli Reservasi', '089900000101',
    'IB-TEST-RES', 'test-res', 'blueprint', null, 30000, null,
    null, null, null, 'test-res-idem-5', 'fp-create-5', null, null,
    null);
  if v_retry.id <> v_order.id then
    raise exception 'GAGAL dedup payment null';
  end if;

  -- 9) Reservasi anon sebelum masuk: total persis, token sama
  --    meminta lagi = kode sama.
  v_r1 := public.ide_bisnis_reserve_unique_code_anon(
    'IB-TEST-RES', 'blueprint', 15000, 'fp-anon-1',
    'hash-token-anon-1', 'hash-owner-anon-1');
  if (v_r1 ->> 'payable_amount')::bigint
       <> 15000 + (v_r1 ->> 'unique_code')::int then
    raise exception 'GAGAL reservasi anon total';
  end if;
  v_r2 := public.ide_bisnis_reserve_unique_code_anon(
    'IB-TEST-RES', 'blueprint', 15000, 'fp-anon-1',
    'hash-token-anon-1', 'hash-owner-anon-1');
  if v_r2 ->> 'reservation_id' <> v_r1 ->> 'reservation_id'
     or v_r2 ->> 'unique_code' <> v_r1 ->> 'unique_code' then
    raise exception 'GAGAL reservasi anon pakai ulang';
  end if;

  -- 10) Token klaim salah: create ditolak, kode tidak bocor.
  begin
    perform public.ide_bisnis_create_order_v4(
      'test-res-other', 'Pembeli Lain', '089900000102',
      'IB-TEST-RES', 'test-res', 'blueprint', null, 15000, null,
      null, null, null, 'test-res-idem-6', 'fp-create-6', null, null,
      (v_r1 ->> 'reservation_id')::uuid, 'hash-token-salah');
    raise exception 'GAGAL token klaim salah lolos';
  exception when others then
    if sqlerrm <> 'unique_reservation_expired' then raise; end if;
  end;

  -- 11) Bind sesudah masuk: kode sama, nempel ke akun.
  v_r2 := public.ide_bisnis_bind_unique_reservation(
    'test-res-buyer', (v_r1 ->> 'reservation_id')::uuid,
    'hash-token-anon-1', 'IB-TEST-RES', 'blueprint', 15000,
    'fp-akun-1');
  if v_r2 ->> 'unique_code' <> v_r1 ->> 'unique_code'
     or not exists (
       select 1 from public.ide_bisnis_unique_code_reservations
        where id = (v_r1 ->> 'reservation_id')::uuid
          and global_identity_id = 'test-res-buyer') then
    raise exception 'GAGAL bind reservasi anon';
  end if;

  -- 12) Reservasi anon langsung diklaim create (tanpa bind dulu):
  --     kode sama, baris nempel akun + terpakai pesanan itu.
  v_r1 := public.ide_bisnis_reserve_unique_code_anon(
    'IB-TEST-RES', 'blueprint', 40000, 'fp-anon-2',
    'hash-token-anon-2', 'hash-owner-anon-1');
  v_order := public.ide_bisnis_create_order_v4(
    'test-res-other', 'Pembeli Lain', '089900000102',
    'IB-TEST-RES', 'test-res', 'blueprint', null, 40000, null,
    null, null, null, 'test-res-idem-7', 'fp-create-7', null, null,
    (v_r1 ->> 'reservation_id')::uuid, 'hash-token-anon-2');
  if v_order.unique_code <> (v_r1 ->> 'unique_code')::int
     or v_order.payable_amount <> (v_r1 ->> 'payable_amount')::bigint
     or not exists (
       select 1 from public.ide_bisnis_unique_code_reservations
        where id = (v_r1 ->> 'reservation_id')::uuid
          and global_identity_id = 'test-res-other'
          and consumed_order_id = v_order.id) then
    raise exception 'GAGAL create klaim reservasi anon';
  end if;

  raise notice 'LOLOS reservasi kode unik 12/12';
end $$;

rollback;
