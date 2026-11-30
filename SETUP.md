# ParkBySlot — setup guide

Do these once, in order. Steps marked 🔒 involve passwords or keys: keep them
out of chat, code and commits.

## 1. Create the two Supabase projects

On [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**, twice:

| Project name       | Region            | Used by            |
|--------------------|-------------------|--------------------|
| `parkbyslot-dev`   | South Asia (Mumbai) | `develop` branch |
| `parkbyslot-prod`  | South Asia (Mumbai) | `main` branch    |

🔒 Save each **database password** in a password manager.
Note each **project ref** (Project Settings → General; the 20-letter id in the URL).

These are new projects. Don't reuse or link hpweb's project.

## 2. Push the branches to GitHub

```powershell
git push -u origin main
git push -u origin develop
```

Then on GitHub → **Settings → General → Default branch**, switch to `main`.
**Settings → Branches → Add rule** for `main` and `develop`: require a pull request before merging.

## 3. Add GitHub secrets 🔒

**Settings → Secrets and variables → Actions → New repository secret**

- `SUPABASE_ACCESS_TOKEN`: create at supabase.com/dashboard/account/tokens

**Settings → Environments** → create `development` and `production`. In each, add:

- `SUPABASE_PROJECT_REF`: that environment's project ref
- `SUPABASE_DB_PASSWORD`: that project's database password

On `production`, tick **Required reviewers** and add yourself.

## 4. Apply the database (dev first)

First merge **`chore/supabase-ci` → `develop`** (and into `main`) so the workflow exists there.
Then open a pull request **`feature/booking-schema` → `develop`**.
The *Supabase migrations* check runs a dry run and lists the 7 migration files.
Merge it. The workflow then applies them to `parkbyslot-dev`.

Optional manual equivalent, run from this folder only:

```powershell
npx supabase@3.4.0 login
npx supabase@3.4.0 db push --remote=<dev-project-ref> --dry-run
npx supabase@3.4.0 db push --remote=<dev-project-ref>
```

> Don't paste `stage1_full_schema.sql` into the SQL Editor. Manually run SQL
> isn't recorded in the migration history, so later pushes would fail.

## 5. Load demo data (dev only)

1. `parkbyslot-dev` → Authentication → Users → **Add user**:
   `operator@parkbyslot.test` and `driver@parkbyslot.test`.
2. SQL Editor → paste `supabase/seed.sql` → Run.

Never seed production.

## 6. Configure auth (both projects)

Authentication → URL Configuration:

- **Site URL**: `http://localhost:3000` (dev) / your live domain (prod)
- **Redirect URLs**: add `http://localhost:3000/auth/callback` and later your Vercel URLs `https://*.vercel.app/auth/callback`

## 7. Run the web app locally

```powershell
cd web
copy .env.example .env.local
```

🔒 Fill `.env.local` with the **dev** project's URL and anon key (Project Settings → API), then:

```powershell
npm install
npm run dev
```

Open http://localhost:3000 and sign in with your own email.

## 8. Make yourself admin (dev)

After your first sign-in, in the dev SQL Editor:

```sql
update public.users set role = 'admin' where email = 'you@example.com';
```

## Everyday workflow

```
feature/xyz ──PR──▶ develop ──(test on dev)──PR──▶ main ──▶ live
```

- New work: `git switch develop`, `git pull`, `git switch -c feature/<name>`
- Database change: add a new file in `supabase/migrations/` named `YYYYMMDDHHMMSS_description.sql`. Never edit a migration that has already been applied.
