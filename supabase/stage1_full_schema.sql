-- ParkBySlot — Stage 1 full schema (combined from migrations, run order preserved)
-- Paste this whole file into the Supabase SQL Editor and Run.


-- ============================================================
-- FILE: 20260613000001_extensions_enums_helpers.sql
-- ============================================================
-- Migration 0001: extensions, enums, and shared helper functions.
-- Everything here is foundational and must run before any table is created.

-- ── Extensions ────────────────────────────────────────────────────────────
-- pgcrypto gives us gen_random_uuid() for primary keys.
create extension if not exists "pgcrypto";
-- btree_gist lets a GiST exclusion constraint mix an equality column (slot_id)
-- with a range overlap (&&). Required for the no-double-booking constraint.
create extension if not exists "btree_gist";

-- ── Enums ─────────────────────────────────────────────────────────────────
-- Roles drive every authorization decision, so they live in the type system.
create type public.user_role as enum ('driver', 'operator', 'admin');

-- Physical state of a slot right now (independent of future reservations).
create type public.slot_status as enum ('available', 'occupied', 'maintenance');

-- Category of a slot; affects pricing and driver filtering.
create type public.slot_type as enum ('standard', 'compact', 'large', 'ev', 'accessible');

-- Lifecycle of a booking.
create type public.booking_status as enum (
  'pending',    -- created, awaiting payment/confirmation
  'confirmed',  -- paid/confirmed, upcoming
  'active',     -- vehicle currently parked
  'completed',  -- finished normally
  'cancelled',  -- cancelled by driver/operator
  'expired'     -- never confirmed in time
);

-- Lifecycle of a payment attempt.
create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded');

-- Which gateway processed the payment.
create type public.payment_provider as enum ('stripe', 'razorpay', 'manual');

-- ── Shared helper: keep updated_at fresh ──────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ============================================================
-- FILE: 20260613000002_users.sql
-- ============================================================
-- Migration 0002: users profile table.
--
-- Supabase stores credentials/sessions in the internal `auth.users` table.
-- This `public.users` table is the application-facing profile, keyed 1:1 to
-- auth.users(id). It is what the rest of the schema and RLS policies reference.

create table public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  full_name   text,
  phone       text,
  role        public.user_role not null default 'driver',
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.users is
  'Application profile, 1:1 with auth.users. Holds role and contact info.';

create index users_role_idx on public.users (role);

create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- ── Auto-provision a profile when an auth user is created ──────────────────
-- Runs as the auth system inserts into auth.users, so profile and auth row
-- never drift. Role/full_name can be passed via signup metadata; role defaults
-- to 'driver' (the only role that should self-register through the public app).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, full_name, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'driver')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ============================================================
-- FILE: 20260613000003_venues_slots.sql
-- ============================================================
-- Migration 0003: venues and slots.

-- ── Venues ────────────────────────────────────────────────────────────────
-- A physical parking facility owned by exactly one operator. operator_id is
-- the anchor for ownership-based RLS. on delete restrict prevents orphaning a
-- venue (and its slots/bookings) by accidentally deleting an operator account.
create table public.venues (
  id           uuid primary key default gen_random_uuid(),
  operator_id  uuid not null references public.users (id) on delete restrict,
  name         text not null,
  description  text,
  address      text not null,
  city         text,
  state        text,
  country      text,
  postal_code  text,
  -- numeric(9,6) holds lat/lng to ~0.1m precision for map/proximity search.
  latitude     numeric(9, 6),
  longitude    numeric(9, 6),
  -- Bookings are time-bound; we must know the venue's local time to reason
  -- about operating hours and windows.
  timezone     text not null default 'UTC',
  opens_at     time,
  closes_at    time,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.venues is 'A parking facility owned by one operator.';

create index venues_operator_id_idx on public.venues (operator_id);
create index venues_is_active_idx on public.venues (is_active);
create index venues_geo_idx on public.venues (latitude, longitude);

create trigger venues_set_updated_at
  before update on public.venues
  for each row execute function public.set_updated_at();

-- ── Slots ─────────────────────────────────────────────────────────────────
-- An individual parking space inside a venue. Cascades on venue delete because
-- a slot is meaningless without its venue. price_per_hour lives here (not on
-- the venue) so EV/covered/large spaces can be priced differently.
create table public.slots (
  id              uuid primary key default gen_random_uuid(),
  venue_id        uuid not null references public.venues (id) on delete cascade,
  label           text not null,
  slot_type       public.slot_type not null default 'standard',
  status          public.slot_status not null default 'available',
  price_per_hour  numeric(10, 2) not null default 0 check (price_per_hour >= 0),
  floor           text,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- A label like "A-12" must be unique within a venue, but may repeat across venues.
  constraint slots_unique_label_per_venue unique (venue_id, label)
);

comment on table public.slots is 'An individual parking space within a venue.';

create index slots_venue_id_idx on public.slots (venue_id);
create index slots_status_idx on public.slots (status);
create index slots_type_idx on public.slots (slot_type);

create trigger slots_set_updated_at
  before update on public.slots
  for each row execute function public.set_updated_at();


-- ============================================================
-- FILE: 20260613000004_bookings_payments.sql
-- ============================================================
-- Migration 0004: bookings and payments.

-- ── Bookings ──────────────────────────────────────────────────────────────
-- A driver reserves a slot for a [start_time, end_time) window.
-- venue_id is denormalized from the slot because operator dashboards constantly
-- filter "all bookings for my venue" — carrying it avoids a join on a hot path.
-- price_per_hour and total_amount are snapshotted so historical bookings keep
-- the price actually charged, even if the slot's price later changes.
create table public.bookings (
  id              uuid primary key default gen_random_uuid(),
  driver_id       uuid not null references public.users (id) on delete restrict,
  slot_id         uuid not null references public.slots (id) on delete restrict,
  venue_id        uuid not null references public.venues (id) on delete restrict,
  start_time      timestamptz not null,
  end_time        timestamptz not null,
  status          public.booking_status not null default 'pending',
  price_per_hour  numeric(10, 2) not null,
  total_amount    numeric(10, 2) not null check (total_amount >= 0),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint bookings_time_order check (end_time > start_time)
);

comment on table public.bookings is
  'A driver''s reservation of a slot for a time window.';

create index bookings_driver_id_idx on public.bookings (driver_id);
create index bookings_slot_id_idx on public.bookings (slot_id);
create index bookings_venue_id_idx on public.bookings (venue_id);
create index bookings_status_idx on public.bookings (status);
create index bookings_time_range_idx on public.bookings (start_time, end_time);

create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- The heart of the system: it is physically impossible for two *live* bookings
-- of the same slot to overlap in time. Enforced by the DB, not app code, so it
-- holds even under concurrent requests. Cancelled/expired/completed bookings are
-- excluded from the constraint, freeing the window for rebooking.
alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (
    slot_id with =,
    tstzrange(start_time, end_time) with &&
  )
  where (status in ('pending', 'confirmed', 'active'));

-- ── Payments ──────────────────────────────────────────────────────────────
-- One booking can have several payment attempts (failed charge, retry, refund),
-- so payments is a separate 1:N table and a clean audit trail.
create table public.payments (
  id                   uuid primary key default gen_random_uuid(),
  booking_id           uuid not null references public.bookings (id) on delete cascade,
  payer_id             uuid not null references public.users (id) on delete restrict,
  amount               numeric(10, 2) not null check (amount >= 0),
  currency             text not null default 'USD',
  status               public.payment_status not null default 'pending',
  provider             public.payment_provider not null default 'stripe',
  -- The gateway's own id (e.g. Stripe PaymentIntent) for reconciliation.
  provider_payment_id  text,
  paid_at              timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

comment on table public.payments is
  'A payment attempt against a booking (1:N with bookings).';

create index payments_booking_id_idx on public.payments (booking_id);
create index payments_payer_id_idx on public.payments (payer_id);
create index payments_status_idx on public.payments (status);
-- Unique per provider id (when present) to make webhook handling idempotent.
create unique index payments_provider_payment_id_uidx
  on public.payments (provider, provider_payment_id)
  where provider_payment_id is not null;

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();


-- ============================================================
-- FILE: 20260613000005_rls_policies.sql
-- ============================================================
-- Migration 0005: Row-Level Security.
--
-- With Supabase, the API is exposed directly to clients, so RLS is the real
-- authorization layer. Every table is locked down, then opened up per role.
-- The backend's service-role client bypasses all of this for trusted work.

-- ── Helper: the caller's role (security definer to read users under RLS) ────
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where id = auth.uid();
$$;

-- Helper: does the caller operate this venue?
create or replace function public.owns_venue(target_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.venues
    where id = target_venue_id and operator_id = auth.uid()
  );
$$;

-- Enable RLS on every table.
alter table public.users    enable row level security;
alter table public.venues   enable row level security;
alter table public.slots    enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;

-- ── users ─────────────────────────────────────────────────────────────────
-- A user sees and edits only their own row; admins see/manage all.
create policy users_select_self on public.users
  for select using (id = auth.uid() or public.current_user_role() = 'admin');

create policy users_update_self on public.users
  for update using (id = auth.uid() or public.current_user_role() = 'admin')
  with check (id = auth.uid() or public.current_user_role() = 'admin');

create policy users_admin_all on public.users
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ── venues ────────────────────────────────────────────────────────────────
-- Anyone signed in can read active venues (drivers browse them). Operators
-- fully manage their own; admins manage all.
create policy venues_select_active on public.venues
  for select using (
    is_active
    or operator_id = auth.uid()
    or public.current_user_role() = 'admin'
  );

create policy venues_operator_manage on public.venues
  for all using (operator_id = auth.uid())
  with check (operator_id = auth.uid());

create policy venues_admin_all on public.venues
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ── slots ─────────────────────────────────────────────────────────────────
-- Readable when the parent venue is readable; operators manage slots in venues
-- they own; admins manage all.
create policy slots_select on public.slots
  for select using (
    public.owns_venue(venue_id)
    or public.current_user_role() = 'admin'
    or exists (
      select 1 from public.venues v
      where v.id = slots.venue_id and v.is_active
    )
  );

create policy slots_operator_manage on public.slots
  for all using (public.owns_venue(venue_id))
  with check (public.owns_venue(venue_id));

create policy slots_admin_all on public.slots
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ── bookings ──────────────────────────────────────────────────────────────
-- Drivers see and create their own bookings; operators see bookings at their
-- venues; admins see all.
create policy bookings_driver_select on public.bookings
  for select using (
    driver_id = auth.uid()
    or public.owns_venue(venue_id)
    or public.current_user_role() = 'admin'
  );

create policy bookings_driver_insert on public.bookings
  for insert with check (driver_id = auth.uid());

-- Drivers can modify their own (e.g. cancel); operators manage bookings at
-- their venues (e.g. mark active/completed).
create policy bookings_update on public.bookings
  for update using (
    driver_id = auth.uid()
    or public.owns_venue(venue_id)
    or public.current_user_role() = 'admin'
  )
  with check (
    driver_id = auth.uid()
    or public.owns_venue(venue_id)
    or public.current_user_role() = 'admin'
  );

create policy bookings_admin_all on public.bookings
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ── payments ──────────────────────────────────────────────────────────────
-- Payers see their own payments; operators see payments for bookings at their
-- venues; admins see all. Writes generally go through the service-role backend,
-- but a payer may insert their own pending payment.
create policy payments_select on public.payments
  for select using (
    payer_id = auth.uid()
    or public.current_user_role() = 'admin'
    or exists (
      select 1 from public.bookings b
      where b.id = payments.booking_id and public.owns_venue(b.venue_id)
    )
  );

create policy payments_payer_insert on public.payments
  for insert with check (payer_id = auth.uid());

create policy payments_admin_all on public.payments
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

