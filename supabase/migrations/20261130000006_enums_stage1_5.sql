-- Migration 0006: enum additions for Stage 1.5.
-- Kept in its own file because a value added with ALTER TYPE ... ADD VALUE
-- cannot be used in the same transaction that adds it.

-- What kind of place a venue is; drives search filters and the home screen.
create type public.venue_type as enum ('metro', 'mall', 'theatre', 'event_venue', 'other');

-- Bikes/scooters are a large share of parking in India and get their own slots.
alter type public.slot_type add value if not exists 'two_wheeler';
