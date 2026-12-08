-- Migration 0007: Stage 1.5 — events, Indian defaults, safe booking flow,
-- and RLS hardening.
--
-- Key idea: drivers no longer INSERT/UPDATE bookings directly. They call
-- create_booking() / cancel_booking(), which compute the price on the server
-- and enforce the rules. Otherwise a driver could insert a 'confirmed' booking
-- with total_amount = 0, or flip their own booking to 'confirmed' unpaid.

-- ── Venues: type, SEO slug, image ───────────────────────────────────────────
alter table public.venues
  add column venue_type public.venue_type not null default 'other',
  add column slug       text,
  add column image_url  text;

-- Slug powers public, Google-searchable URLs like /parking/phoenix-mall-pune.
create unique index venues_slug_uidx on public.venues (slug) where slug is not null;
create index venues_type_city_idx on public.venues (venue_type, city);

alter table public.venues alter column timezone set default 'Asia/Kolkata';
alter table public.venues alter column country  set default 'India';

-- ── Payments: India defaults ────────────────────────────────────────────────
alter table public.payments alter column currency set default 'INR';
alter table public.payments alter column provider set default 'razorpay';

-- ── Events ──────────────────────────────────────────────────────────────────
-- A concert/match/show at a venue. Drivers book parking "for the event";
-- the parking window is usually wider than the event itself.
create table public.events (
  id                 uuid primary key default gen_random_uuid(),
  venue_id           uuid not null references public.venues (id) on delete cascade,
  name               text not null,
  description        text,
  image_url          text,
  starts_at          timestamptz not null,
  ends_at            timestamptz not null,
  parking_opens_at   timestamptz not null,
  parking_closes_at  timestamptz not null,
  -- Flat fee per booking for this event. NULL = normal hourly slot pricing.
  flat_price         numeric(10, 2) check (flat_price >= 0),
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint events_time_order   check (ends_at > starts_at),
  constraint events_parking_order check (parking_closes_at > parking_opens_at)
);

comment on table public.events is 'A time-bound event at a venue with its own parking window/price.';

create index events_venue_id_idx on public.events (venue_id);
create index events_starts_at_idx on public.events (starts_at);

create trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- ── Bookings: vehicle, gate code, payment hold, check-in ────────────────────
alter table public.bookings
  add column event_id         uuid references public.events (id) on delete restrict,
  add column vehicle_number   text,
  -- Short code shown on the driver's pass / QR and typed or scanned at the gate.
  add column booking_code     text not null
    default upper(encode(gen_random_bytes(4), 'hex')),
  -- Unpaid ('pending') bookings hold the slot only until this time.
  add column hold_expires_at  timestamptz,
  add column checked_in_at    timestamptz,
  add column checked_out_at   timestamptz;

create unique index bookings_booking_code_uidx on public.bookings (booking_code);
create index bookings_event_id_idx on public.bookings (event_id);
create index bookings_pending_hold_idx on public.bookings (hold_expires_at)
  where status = 'pending';

-- How long an unpaid booking holds a slot.
create or replace function public.booking_hold_interval()
returns interval language sql immutable as $$ select interval '15 minutes' $$;

-- ── Expire unpaid holds ─────────────────────────────────────────────────────
-- Frees slots whose payment window lapsed. Run every minute by pg_cron (below)
-- and also inline by create_booking() for the slot being booked.
create or replace function public.expire_stale_bookings()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  update public.bookings
     set status = 'expired'
   where status = 'pending'
     and hold_expires_at is not null
     and hold_expires_at < now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ── Availability ────────────────────────────────────────────────────────────
-- Drivers cannot read other people's bookings (RLS), so availability is
-- answered by this definer function, which only exposes slot rows.
create or replace function public.get_available_slots(
  p_venue_id uuid,
  p_start    timestamptz,
  p_end      timestamptz
)
returns setof public.slots
language sql
stable
security definer
set search_path = public
as $$
  select s.*
    from public.slots s
    join public.venues v on v.id = s.venue_id
   where s.venue_id = p_venue_id
     and v.is_active
     and s.is_active
     and s.status <> 'maintenance'
     and p_end > p_start
     and not exists (
       select 1
         from public.bookings b
        where b.slot_id = s.id
          and b.status in ('pending', 'confirmed', 'active')
          and not (b.status = 'pending' and b.hold_expires_at < now())
          and tstzrange(b.start_time, b.end_time) && tstzrange(p_start, p_end)
     )
   order by s.slot_type, s.label;
$$;

-- ── Create a booking (the only way drivers create bookings) ─────────────────
create or replace function public.create_booking(
  p_slot_id        uuid,
  p_start          timestamptz,
  p_end            timestamptz,
  p_vehicle_number text,
  p_event_id       uuid default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_slot    public.slots;
  v_venue   public.venues;
  v_event   public.events;
  v_total   numeric(10, 2);
  v_booking public.bookings;
begin
  if v_uid is null then
    raise exception 'You must be signed in to book' using errcode = '28000';
  end if;
  if p_end <= p_start then
    raise exception 'End time must be after start time' using errcode = '22023';
  end if;
  if p_start < now() - interval '5 minutes' then
    raise exception 'Start time is in the past' using errcode = '22023';
  end if;
  if p_end - p_start > interval '24 hours' then
    raise exception 'A booking cannot be longer than 24 hours' using errcode = '22023';
  end if;
  if coalesce(btrim(p_vehicle_number), '') = '' then
    raise exception 'Vehicle number is required' using errcode = '22023';
  end if;

  select * into v_slot from public.slots where id = p_slot_id;
  if not found or not v_slot.is_active or v_slot.status = 'maintenance' then
    raise exception 'This slot is not available' using errcode = '22023';
  end if;

  select * into v_venue from public.venues where id = v_slot.venue_id;
  if not v_venue.is_active then
    raise exception 'This venue is not accepting bookings' using errcode = '22023';
  end if;

  if p_event_id is not null then
    select * into v_event
      from public.events
     where id = p_event_id and venue_id = v_venue.id and is_active;
    if not found then
      raise exception 'Event not found at this venue' using errcode = '22023';
    end if;
    if p_start < v_event.parking_opens_at or p_end > v_event.parking_closes_at then
      raise exception 'Booking must be within the event parking window' using errcode = '22023';
    end if;
  end if;

  v_total := coalesce(
    v_event.flat_price,
    round(v_slot.price_per_hour * extract(epoch from (p_end - p_start)) / 3600, 2)
  );

  -- Release lapsed holds on this slot so they don't block the new booking.
  update public.bookings
     set status = 'expired'
   where slot_id = p_slot_id
     and status = 'pending'
     and hold_expires_at < now();

  insert into public.bookings (
    driver_id, slot_id, venue_id, event_id, start_time, end_time,
    status, price_per_hour, total_amount, vehicle_number, hold_expires_at
  )
  values (
    v_uid, v_slot.id, v_venue.id, p_event_id, p_start, p_end,
    -- Free parking is confirmed immediately; paid parking waits for payment.
    case when v_total = 0 then 'confirmed' else 'pending' end::public.booking_status,
    v_slot.price_per_hour, v_total,
    upper(regexp_replace(p_vehicle_number, '\s+', '', 'g')),
    case when v_total = 0 then null else now() + public.booking_hold_interval() end
  )
  returning * into v_booking;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'This slot is already booked for the selected time' using errcode = '23P01';
end;
$$;

-- ── Cancel a booking (driver) ───────────────────────────────────────────────
-- Refunds for paid bookings are issued by the server (service role) via the
-- payment gateway; this only frees the slot.
create or replace function public.cancel_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings;
begin
  update public.bookings
     set status = 'cancelled'
   where id = p_booking_id
     and driver_id = auth.uid()
     and status in ('pending', 'confirmed')
     and start_time > now()
  returning * into v_booking;

  if not found then
    raise exception 'Booking cannot be cancelled' using errcode = '22023';
  end if;
  return v_booking;
end;
$$;

-- ── Gate check-in / check-out (operator) ────────────────────────────────────
create or replace function public.check_in_booking(p_booking_code text)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings;
begin
  update public.bookings b
     set status = 'active', checked_in_at = now()
   where b.booking_code = upper(btrim(p_booking_code))
     and b.status = 'confirmed'
     and (public.owns_venue(b.venue_id) or public.current_user_role() = 'admin')
     -- Allow arriving up to 30 minutes early.
     and now() between b.start_time - interval '30 minutes' and b.end_time
  returning * into v_booking;

  if not found then
    raise exception 'No confirmed booking with this code is valid right now at your venue'
      using errcode = '22023';
  end if;
  return v_booking;
end;
$$;

create or replace function public.check_out_booking(p_booking_code text)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings;
begin
  update public.bookings b
     set status = 'completed', checked_out_at = now()
   where b.booking_code = upper(btrim(p_booking_code))
     and b.status = 'active'
     and (public.owns_venue(b.venue_id) or public.current_user_role() = 'admin')
  returning * into v_booking;

  if not found then
    raise exception 'No active booking with this code at your venue' using errcode = '22023';
  end if;
  return v_booking;
end;
$$;

-- Internal job function: not callable from the public API.
revoke execute on function public.expire_stale_bookings() from public, anon, authenticated;
-- Booking actions require a signed-in user.
revoke execute on function public.create_booking(uuid, timestamptz, timestamptz, text, uuid) from public, anon;
revoke execute on function public.cancel_booking(uuid)       from public, anon;
revoke execute on function public.check_in_booking(text)     from public, anon;
revoke execute on function public.check_out_booking(text)    from public, anon;
grant  execute on function public.create_booking(uuid, timestamptz, timestamptz, text, uuid) to authenticated;
grant  execute on function public.cancel_booking(uuid)       to authenticated;
grant  execute on function public.check_in_booking(text)     to authenticated;
grant  execute on function public.check_out_booking(text)    to authenticated;
grant  execute on function public.get_available_slots(uuid, timestamptz, timestamptz) to anon, authenticated;

-- ── Schedule hold expiry every minute (pg_cron is available on hosted Supabase)
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('expire-stale-bookings', '* * * * *',
                        'select public.expire_stale_bookings()');
exception when others then
  raise notice 'pg_cron not available (%); unpaid holds are still released by create_booking()', sqlerrm;
end;
$$;

-- ── RLS: events ─────────────────────────────────────────────────────────────
alter table public.events enable row level security;

create policy events_select on public.events
  for select using (
    (is_active and exists (
      select 1 from public.venues v where v.id = events.venue_id and v.is_active))
    or public.owns_venue(venue_id)
    or public.current_user_role() = 'admin'
  );

create policy events_operator_manage on public.events
  for all using (public.owns_venue(venue_id))
  with check (public.owns_venue(venue_id));

create policy events_admin_all on public.events
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ── RLS hardening: bookings & payments ──────────────────────────────────────
-- Drivers create/cancel only through the functions above.
drop policy bookings_driver_insert on public.bookings;
drop policy bookings_update on public.bookings;

-- Operators may still manage bookings at their own venues.
create policy bookings_operator_update on public.bookings
  for update using (public.owns_venue(venue_id))
  with check (public.owns_venue(venue_id));

-- Payments are written only by the server after verifying with Razorpay.
drop policy payments_payer_insert on public.payments;

-- ── RLS hardening: users can't promote themselves ──────────────────────────
-- users_update_self lets a user edit their own row, which previously included
-- `role`. Block role changes unless an admin (or the service role, which has
-- no auth.uid()) makes them.
create or replace function public.prevent_role_self_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and public.current_user_role() is distinct from 'admin' then
    raise exception 'Only an admin can change user roles' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger users_prevent_role_self_change
  before update on public.users
  for each row execute function public.prevent_role_self_change();

-- Sign-up metadata may request 'driver' or 'operator', never 'admin'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    case when new.raw_user_meta_data ->> 'role' = 'operator'
         then 'operator' else 'driver' end::public.user_role
  );
  return new;
end;
$$;
