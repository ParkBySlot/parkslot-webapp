# ParkBySlot — Smart Parking Platform

Pre-book parking at metro stations, malls, theatres and events. One role-based
Next.js web app (driver / operator / admin) backed by Supabase.

## Repo structure

```
parkslot-webapp/
├── web/        # Next.js app — all screens and route handlers
├── supabase/   # Supabase config, SQL migrations, seed data
├── .github/    # CI: applies migrations to Supabase
├── PLAN.md     # Launch plan and locked decisions
└── SETUP.md    # How to set up Supabase and run the app
```

## Getting started

See [SETUP.md](SETUP.md). In short:

```bash
cd web
cp .env.example .env.local   # then fill in values
npm install
npm run dev
```

Migrations live in `supabase/migrations/` and are applied by GitHub Actions.
