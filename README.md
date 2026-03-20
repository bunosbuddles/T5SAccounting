# Poker club weekly accounting

Internal web app for **weekly** per-club accounting rows: sign in with Supabase Auth, edit a shared table, filter/sort, and see totals. Each row is one club’s numbers for **one reporting period** (not a permanent club record).

## Stack

- React 18 + TypeScript + Vite
- Supabase (Postgres + Auth + RLS)
- Client reads calculated columns from a SQL **view** so formulas live in one place in the database

## Formulas (must match app + SQL)

Defined in Postgres view `weekly_accounting_entries_with_calcs` and mirrored in `src/lib/calcs.ts` for live preview while editing:

| Field         | Formula                          |
|---------------|----------------------------------|
| We’re owed    | `pnl + (rake * deal_received)`   |
| Agent owed    | `pnl + (rake * deal_given)`      |
| Agent profit  | `rake * deal_given`              |

If you change formulas, update **both** the migration/view and `src/lib/calcs.ts`.

## Supabase setup

1. Create a project (free tier is fine).
2. **SQL editor** (or Supabase CLI): run migrations in order:
   - `supabase/migrations/20260320000000_initial.sql` — table, trigger, view, RLS, grants
   - `supabase/migrations/20260320000001_seed.sql` — optional sample rows (skip in production if you prefer)
   - `supabase/migrations/20260320000002_club_profiles.sql` — club template table + RLS + starter profiles
3. **Authentication → Providers**: enable Email. For only two internal users, use **Invite** or disable public sign-up and create users in the dashboard.
4. **Project Settings → API**: copy **Project URL** and **anon public** key.

## Local development

```bash
cp .env.example .env
# Edit .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

npm install
npm run dev
```

Open the printed local URL (e.g. `http://localhost:5173`). Unauthenticated users are sent to `/login`.

```bash
npm run build   # typecheck + production bundle
npm run preview # serve build locally
```

## Environment variables

| Variable                 | Description        |
|--------------------------|--------------------|
| `VITE_SUPABASE_URL`      | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key (safe for browser with RLS) |

## Database model

**Table** `weekly_accounting_entries` (mutations: insert/update/delete):

- Identifiers: `id` (uuid), `created_at`, `updated_at`
- Inputs: `app`, `club_name`, `club_id`, `currency`, `agent_id`, `info`, `deal_received`, `deal_given`, `pnl`, `rake`, `period_start`, `period_end`

**View** `weekly_accounting_entries_with_calcs` (read/list): same columns plus `were_owed`, `agent_owed`, `agent_profit`.

**Table** `club_profiles` (mutations: insert/update/delete): weekly template records with `is_active` to control which clubs are used by week generation.

**Checks**: `deal_received` / `deal_given` in `[0,1]`, `rake >= 0`, `period_end >= period_start`.

## Row Level Security

- RLS **enabled** on `weekly_accounting_entries`.
- Policies: role **`authenticated`** may `SELECT`, `INSERT`, `UPDATE`, `DELETE` on all rows (shared internal dataset).
- **`anon`** has no table grants; unauthenticated API use cannot read or write data.
- The view uses `security_invoker = true` so reads respect the same RLS as the base table.

## App behavior (V1)

- **Auth**: email/password; after login, both users share the same data.
- **Table**: inline add/edit with validation; calculated columns read-only and highlighted; delete with confirm.
- **Club templates**: manage active club profiles once in-app (app/club/ID/currency/agent/info).
- **Generate week**: one click creates weekly rows for all active profiles and skips duplicates already present for that period.
- **Filters**: global search, period, app, currency, club name/id, agent; per-column filter row; sorting on all columns.
- **Totals**: summary cards and grouped sections (by club, agent, period) use the **currently filtered** rows.
- **Duplicate week**: copies structural fields into a new period; sets `pnl` and `rake` to `0`.
- **CSV**: exports the filtered, sorted rows.

## Project layout

```
src/
  App.tsx                 # Routes + auth provider
  components/             # AppShell, ProtectedRoute, FiltersBar, SummaryCards, AccountingTable, …
  contexts/AuthContext.tsx
  lib/                    # supabase client, calcs, validation, constants
  pages/                  # Login, Dashboard
  types/entry.ts
supabase/migrations/      # SQL for schema, RLS, seed
```

## Trigger note (Postgres)

The migration uses `EXECUTE FUNCTION` for the `updated_at` trigger (Postgres 14+). If your host reports a syntax error, replace that clause with `EXECUTE PROCEDURE public.set_weekly_accounting_entries_updated_at();` in the migration and re-run.
