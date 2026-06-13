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
