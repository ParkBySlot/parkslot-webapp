-- ParkBySlot — demo seed data (India).
--
-- PREREQUISITE (one-time, in the Supabase Dashboard):
--   Authentication > Users > "Add user" — create TWO users:
--     1) operator@parkbyslot.test   (any password)
--     2) driver@parkbyslot.test     (any password)
--   The on_auth_user_created trigger auto-creates their public.users rows.
--
-- Then paste this whole file into the SQL Editor and Run. It is re-runnable:
-- it clears prior demo rows for these two accounts before re-inserting.

do $$
declare
  v_operator uuid;
  v_driver   uuid;
  v_metro    uuid;
  v_mall     uuid;
  v_theatre  uuid;
  v_stadium  uuid;
  v_event    uuid;
  v_slot     uuid;
  v_booking  uuid;
begin
  select id into v_operator from public.users where email = 'operator@parkbyslot.test';
  select id into v_driver   from public.users where email = 'driver@parkbyslot.test';

  if v_operator is null then
    raise exception 'Missing auth user operator@parkbyslot.test — create it in Authentication > Users first.';
  end if;
  if v_driver is null then
    raise exception 'Missing auth user driver@parkbyslot.test — create it in Authentication > Users first.';
  end if;

  update public.users set role = 'operator', full_name = 'Demo Operator' where id = v_operator;
  update public.users set role = 'driver',   full_name = 'Demo Driver', phone = '+919800000000' where id = v_driver;

  delete from public.payments where payer_id = v_driver;
  delete from public.bookings where driver_id = v_driver;
  delete from public.bookings where venue_id in (select id from public.venues where operator_id = v_operator);
  delete from public.venues   where operator_id = v_operator;

  -- ── Venues (one of each type) ──────────────────────────────────────────
  insert into public.venues (operator_id, name, slug, venue_type, description, address, city, state,
                             postal_code, latitude, longitude, opens_at, closes_at)
  values (v_operator, 'MG Road Metro Station', 'mg-road-metro-bengaluru', 'metro',
          'Park and ride — covered parking next to the metro entrance.',
          'MG Road, Shivaji Nagar', 'Bengaluru', 'Karnataka', '560001',
          12.975526, 77.606934, '05:00', '23:30')
  returning id into v_metro;

  insert into public.venues (operator_id, name, slug, venue_type, description, address, city, state,
                             postal_code, latitude, longitude, opens_at, closes_at)
  values (v_operator, 'Orion Mall', 'orion-mall-bengaluru', 'mall',
          'Basement parking with EV charging, direct lift to the mall.',
          'Dr Rajkumar Rd, Rajajinagar', 'Bengaluru', 'Karnataka', '560055',
          13.011000, 77.555000, '09:00', '23:59')
  returning id into v_mall;

  insert into public.venues (operator_id, name, slug, venue_type, description, address, city, state,
                             postal_code, latitude, longitude, opens_at, closes_at)
  values (v_operator, 'Galaxy Cinemas', 'galaxy-cinemas-bengaluru', 'theatre',
          'Reserved parking for movie-goers. Arrive 30 minutes early.',
          'Brigade Rd', 'Bengaluru', 'Karnataka', '560025',
          12.970000, 77.607000, '08:00', '02:00')
  returning id into v_theatre;

  insert into public.venues (operator_id, name, slug, venue_type, description, address, city, state,
                             postal_code, latitude, longitude)
  values (v_operator, 'City Stadium Grounds', 'city-stadium-bengaluru', 'event_venue',
          'Event parking for concerts and matches.',
          'Queens Rd', 'Bengaluru', 'Karnataka', '560001',
          12.978800, 77.599600)
  returning id into v_stadium;

  -- ── Slots (₹ per hour; two-wheelers cheaper, some free) ────────────────
  insert into public.slots (venue_id, label, slot_type, price_per_hour, floor) values
    (v_metro, 'C-1', 'standard',    30, 'G'),
    (v_metro, 'C-2', 'standard',    30, 'G'),
    (v_metro, 'B-1', 'two_wheeler', 10, 'G'),
    (v_metro, 'B-2', 'two_wheeler', 10, 'G'),
    (v_mall,  'P1-01', 'standard',  40, 'P1'),
    (v_mall,  'P1-02', 'compact',   40, 'P1'),
    (v_mall,  'P1-EV', 'ev',        60, 'P1'),
    (v_mall,  'P1-AC', 'accessible', 0, 'P1'),
    (v_mall,  'B-01',  'two_wheeler', 20, 'P1'),
    (v_theatre, 'T-1', 'standard',  50, 'G'),
    (v_theatre, 'T-2', 'standard',  50, 'G'),
    (v_theatre, 'TB-1', 'two_wheeler', 20, 'G'),
    (v_stadium, 'E-01', 'standard', 50, null),
    (v_stadium, 'E-02', 'standard', 50, null),
    (v_stadium, 'E-03', 'large',    80, null),
    (v_stadium, 'EB-01', 'two_wheeler', 20, null);

  -- ── An upcoming event with a flat parking fee ──────────────────────────
  insert into public.events (venue_id, name, description, starts_at, ends_at,
                             parking_opens_at, parking_closes_at, flat_price)
  values (v_stadium, 'Saturday Night Live Concert', 'Open-air concert.',
          ((current_date + 6) + time '18:30') at time zone 'Asia/Kolkata', ((current_date + 6) + time '22:30') at time zone 'Asia/Kolkata',
          ((current_date + 6) + time '16:30') at time zone 'Asia/Kolkata', ((current_date + 7) + time '00:30') at time zone 'Asia/Kolkata',
          150)
  returning id into v_event;

  -- ── A confirmed, paid booking for the demo driver ──────────────────────
  select id into v_slot from public.slots where venue_id = v_mall and label = 'P1-01';

  insert into public.bookings (driver_id, slot_id, venue_id, start_time, end_time,
                               status, price_per_hour, total_amount, vehicle_number, notes)
  values (v_driver, v_slot, v_mall,
          ((current_date + 1) + time '11:00') at time zone 'Asia/Kolkata',
          ((current_date + 1) + time '13:00') at time zone 'Asia/Kolkata',
          'confirmed', 40, 80, 'KA01AB1234', 'Seed booking')
  returning id into v_booking;

  insert into public.payments (booking_id, payer_id, amount, currency, status,
                               provider, provider_payment_id, paid_at)
  values (v_booking, v_driver, 80, 'INR', 'succeeded',
          'razorpay', 'pay_seed_demo_0001', now());

  raise notice 'Seed complete: 4 venues, 1 event, booking=%', v_booking;
end $$;
