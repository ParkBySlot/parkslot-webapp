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
