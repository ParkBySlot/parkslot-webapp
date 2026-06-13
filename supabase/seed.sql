-- ParkBySlot — Stage 1 seed data.
--
-- PREREQUISITE (one-time, in the Supabase Dashboard):
--   Authentication > Users > "Add user" — create TWO users:
--     1) operator@parkbyslot.test   (any password)
--     2) driver@parkbyslot.test     (any password)
--   The on_auth_user_created trigger auto-creates their public.users rows.
--
-- Then paste this whole file into the SQL Editor and Run. It is idempotent-ish:
-- it clears prior demo rows for these two accounts before re-inserting.

do $$
declare
  v_operator uuid;
  v_driver   uuid;
  v_venue    uuid;
  v_slot     uuid;
  v_booking  uuid;
begin
  -- Resolve the two seed accounts created via Auth.
  select id into v_operator from public.users where email = 'operator@parkbyslot.test';
  select id into v_driver   from public.users where email = 'driver@parkbyslot.test';

  if v_operator is null then
    raise exception 'Missing auth user operator@parkbyslot.test — create it in Authentication > Users first.';
  end if;
  if v_driver is null then
    raise exception 'Missing auth user driver@parkbyslot.test — create it in Authentication > Users first.';
  end if;

  -- Promote roles / set display names.
  update public.users set role = 'operator', full_name = 'Demo Operator' where id = v_operator;
  update public.users set role = 'driver',   full_name = 'Demo Driver'   where id = v_driver;

  -- Clean any previous demo data owned by these accounts (FK cascades handle
  -- slots/bookings/payments under the venue / via cascade rules).
  delete from public.payments where payer_id = v_driver;
  delete from public.bookings where driver_id = v_driver;
  delete from public.venues   where operator_id = v_operator;

  -- A venue.
  insert into public.venues (operator_id, name, description, address, city, state,
                             country, postal_code, latitude, longitude, timezone,
                             opens_at, closes_at, is_active)
  values (v_operator, 'Downtown Central Garage', 'Multi-level covered parking near the city center.',
          '100 Main St', 'Metropolis', 'CA', 'USA', '90001',
          34.052235, -118.243683, 'America/Los_Angeles',
          '06:00', '23:00', true)
  returning id into v_venue;

  -- A handful of slots of varying type/price.
  insert into public.slots (venue_id, label, slot_type, status, price_per_hour, floor)
  values
    (v_venue, 'A-1', 'standard',   'available', 3.00, 'G'),
    (v_venue, 'A-2', 'standard',   'available', 3.00, 'G'),
    (v_venue, 'A-3', 'compact',    'available', 2.50, 'G'),
    (v_venue, 'B-1', 'large',      'available', 4.50, '1'),
    (v_venue, 'B-2', 'ev',         'available', 5.00, '1'),
    (v_venue, 'C-1', 'accessible', 'available', 3.00, '1');

  -- Grab one slot to book.
  select id into v_slot from public.slots where venue_id = v_venue and label = 'A-1';

  -- A confirmed booking: 2-hour window starting "tomorrow 09:00" venue-local.
  -- price_per_hour and total_amount are snapshotted onto the booking.
  insert into public.bookings (driver_id, slot_id, venue_id, start_time, end_time,
                               status, price_per_hour, total_amount, notes)
  values (v_driver, v_slot, v_venue,
          (now() + interval '1 day')::date + time '09:00',
          (now() + interval '1 day')::date + time '11:00',
          'confirmed', 3.00, 6.00, 'Seed booking')
  returning id into v_booking;

  -- A succeeded payment for that booking.
  insert into public.payments (booking_id, payer_id, amount, currency, status,
                               provider, provider_payment_id, paid_at)
  values (v_booking, v_driver, 6.00, 'USD', 'succeeded',
          'stripe', 'pi_seed_demo_0001', now());

  raise notice 'Seed complete: venue=%, booking=%', v_venue, v_booking;
end $$;
