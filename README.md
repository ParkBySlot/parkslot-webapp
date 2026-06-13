# ParkBySlot — Smart Parking Platform

A smart parking platform composed of four applications sharing one REST API.

## Monorepo structure

```
parkslot-webapp/
├── backend/             # Shared REST API (Node.js + Express + Supabase/PostgreSQL)
├── driver-app/          # Driver-facing web app (React)
├── operator-dashboard/  # Operator dashboard (React)
├── admin-panel/         # Admin panel (React)
└── supabase/            # Supabase project config + SQL migrations
    ├── config.toml
    └── migrations/
```

## Apps & roles

| App                  | Primary user | Purpose                                            |
|----------------------|--------------|----------------------------------------------------|
| `driver-app`         | `driver`     | Find venues, book slots, pay                        |
| `operator-dashboard` | `operator`   | Manage owned venues, slots, view bookings/revenue  |
| `admin-panel`        | `admin`      | Platform-wide oversight of all entities            |
| `backend`            | all          | Shared Express REST API over Supabase Postgres     |

## Stage 1 (current)

- [x] Project folder structure
- [x] Supabase config (auth + Postgres)
- [x] DB schema: users, venues, slots, bookings, payments
- [x] SQL migration files

## Getting started (Stage 1 — database)

1. Install the [Supabase CLI](https://supabase.com/docs/guides/cli).
2. Copy env template: `cp backend/.env.example backend/.env` and fill in values.
3. Start a local stack: `supabase start` (run from repo root).
4. Apply migrations: `supabase db reset` (recreates DB and runs every migration).

The migrations live in `supabase/migrations/` and run in filename order.
