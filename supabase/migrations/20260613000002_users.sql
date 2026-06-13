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
