# AI Habit Coach

A habit-coaching SaaS built on Next.js 15, Supabase, and OpenAI.

This repo is a **working MVP slice**, not a mockup: every feature listed below is
real, functional code you can run today against a Supabase project. It is **not**
the full 34-item enterprise spec (RBAC, admin panel, full audit UI, file manager,
etc.) — that is a multi-month build. See [Roadmap](#roadmap) for what's here vs.
what's next, and how the codebase is structured so those pieces slot in cleanly.

## What's actually implemented

- **Auth** — email/password + Google OAuth via Supabase Auth, protected routes via middleware, forgot-password flow
- **Habits** — full CRUD, categories, daily/weekly/custom frequency, reminder time, color tagging
- **Streaks** — real streak computation from check-in history (current + longest)
- **Check-ins** — optimistic UI toggle with rollback on failure (TanStack Query)
- **Soft delete / Trash** — habits move to trash instead of being deleted; restore or permanently delete; toast-based undo (10s window)
- **Audit trail** — field-level history (title, frequency, reminder_time, status) via a Postgres trigger into `audit_logs`
- **Activity log** — every create/update/trash/restore/check-in call is logged via `log_activity()` RPC
- **AI Coach** — real OpenAI streaming chat, grounded in the user's actual habits and recent mood scores, with conversation history persisted to Supabase
- **Dashboard** — live stats and a 7-day completion bar chart, computed from real `habit_logs`
- **Analytics** — mood trend line chart and category distribution pie chart from real data
- **Command palette** — ⌘K / Ctrl+K, keyboard-navigable, page navigation + "create habit" action
- **Dark/light mode** — `next-themes`, system-aware, no flash of unstyled content
- **Row Level Security** — every table locked to `user_id = auth.uid()` (or admin), enabled from migration 0001
- **Docker + CI** — production Dockerfile (standalone Next.js output), docker-compose, GitHub Actions (lint, typecheck, build, docker build)

## Tech stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, RLS) · TanStack Query · Zustand · React Hook Form + Zod · Recharts · OpenAI API · Sonner

## Getting started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a Supabase project** at [supabase.com](https://supabase.com), then copy `.env.example` to `.env.local` and fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   OPENAI_API_KEY=
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. **Run the migrations** against your Supabase project (SQL editor, or the CLI):
   ```bash
   supabase link --project-ref your-project-ref
   supabase db push
   # or paste the contents of supabase/migrations/*.sql into the SQL editor, in order
   ```

4. **Enable Google OAuth** (optional) in Supabase Dashboard → Authentication → Providers → Google, and set the redirect URL to `{NEXT_PUBLIC_SITE_URL}/auth/callback`.

5. **Seed sample data** (optional) — create a user through the app first, grab their UUID from `auth.users`, then:
   ```bash
   psql "$DATABASE_URL" -v user_id="'<uuid-here>'" -f supabase/seed/seed.sql
   ```

6. **Run the dev server**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

7. **Regenerate types from your live schema** once it's set up (recommended, keeps `database.types.ts` perfectly in sync):
   ```bash
   npm run db:types
   ```

## Deployment

- **Vercel** (simplest): import the repo, add the same env vars, deploy. `output: "standalone"` in `next.config.ts` is safe to leave on.
- **Docker**: `docker compose up --build`, or `docker build -t ai-habit-coach . && docker run -p 3000:3000 --env-file .env.local ai-habit-coach`.
- **CI**: `.github/workflows/ci.yml` lints, typechecks, builds, and builds the Docker image on every push to `main`. Add the same secrets to your GitHub repo settings.

## Project structure

```
app/
  (marketing)/           # landing page (currently just app/page.tsx)
  (auth)/                # login, signup, forgot-password — public
  auth/callback/         # OAuth + email-link callback route
  (app)/                 # authenticated shell: dashboard, habits, ai-coach, analytics, trash, settings
  api/ai-coach/          # streaming chat route
components/
  ui/                    # shadcn-style primitives (button, input, dialog, dropdown, card...)
  auth/                  # auth forms
  habits/                # habit list, card, create dialog, trash list
  dashboard/             # charts, stat cards, AI chat UI
  layout/                # sidebar, header, theme, command palette, providers
lib/
  supabase/              # browser/server/admin clients, middleware, hand-authored types
  actions/               # server actions (auth, habits, profile) — all RLS-respecting
  validations/           # Zod schemas
  hooks/                 # TanStack Query hooks with optimistic updates
  utils/                 # streak calculation, cn()
store/                   # Zustand UI store (command palette, dialogs)
supabase/
  migrations/            # 0001_init.sql (schema + RLS), 0002_audit_trail.sql
  seed/                  # sample data script
```

## Roadmap — what the full spec still needs

The original brief asked for a much larger enterprise system. Here's what's left,
grouped by how much the existing schema/architecture already supports it:

**Extends the current schema directly** (add a migration + a page, pattern already established):
- Journal & mood tracker UI (tables already exist: `journal_entries`, `mood_entries`)
- File manager (Supabase Storage bucket + `files` table with the same soft-delete columns)
- Notifications center (Postgres table + Supabase Realtime subscription — `activity_logs` already gives you the event feed to build it on)
- Global search (Postgres full-text search across habits/journal/files, surfaced through the existing command palette)
- Export/Import (CSV/JSON via the existing Supabase queries; add `exports` table for history)

**Needs new infrastructure:**
- Full RBAC beyond `profiles.role` — a `role_permissions` table + a permission-check helper (the `is_admin()` SQL function is the pattern to extend)
- Admin panel (user management, system health, feature flags) — new route group `app/(admin)` with `is_admin()`-gated layout
- Achievements/challenges/gamification — new tables + trigger-based unlock logic
- Calendar view (FullCalendar) over `habit_logs`
- Infinite scroll / virtualization once habit lists grow beyond a page
- Unit/E2E test suites (Vitest + Playwright configs aren't wired up yet)

If you want, I can build out any of these next — journal + mood tracker or the
notifications center are the most natural next slice given what's already wired up.

## Security notes

- RLS is enabled on every table; policies restrict rows to `auth.uid()` except where `is_admin()` grants broader access.
- `SUPABASE_SERVICE_ROLE_KEY` is only ever used in `lib/supabase/server.ts`'s `createAdminClient()`, which is never imported into client code.
- All mutations go through Zod-validated server actions — no raw client-side writes to Supabase for anything beyond reads.
