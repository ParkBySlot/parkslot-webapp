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
