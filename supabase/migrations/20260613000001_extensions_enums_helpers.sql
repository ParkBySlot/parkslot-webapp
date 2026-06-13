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
