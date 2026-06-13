# ParkBySlot Backend API

Shared REST API for all four apps. Node.js + Express, backed by Supabase
(Postgres + Auth).

## Layout

```
backend/
├── package.json
├── .env.example        # copy to .env and fill in
└── src/
    ├── config/
    │   ├── env.js      # validated environment variables
    │   └── supabase.js # admin + per-user Supabase clients
    └── index.js        # Express entrypoint (added in Stage 2)
```

## Two Supabase clients

- **`adminClient`** — uses the service-role key, **bypasses RLS**. Server-side trusted
  operations only. Never expose the service-role key to a frontend.
- **`userClient(jwt)`** — acts as the signed-in user; **RLS policies apply**. Build one
  per request from the caller's `Authorization: Bearer <jwt>` header.

## Setup

```bash
cd backend
cp .env.example .env   # then fill in values
npm install
```

Database schema lives in `../supabase/migrations/`. See the repo root README for
applying migrations.
