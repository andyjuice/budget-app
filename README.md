# Household Budget App

Periodic household budgeting (Next.js + Supabase): zero-based style planning, goals, income snapshots, and optional **preservation mode** when income drops — **not** a live bank or net-worth tracker.

## Prerequisites

- **Node.js 20+** recommended (Supabase client targets Node 20+).
- A **Supabase** project (free tier is fine).

## Setup

1. Clone and install:

   ```bash
   npm install
   ```

2. Copy environment variables:

   ```bash
   cp .env.example .env.local
   ```

   Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Supabase **Settings → API**.

3. Apply database migrations in the Supabase SQL editor (or CLI):

   - Run the SQL in `supabase/migrations/20260418120000_init.sql` against your project.

4. **Auth URL**: In Supabase **Authentication → URL configuration**, add:

   - Site URL: `http://localhost:3000` (and your production URL later)
   - Redirect URLs: `http://localhost:3000/auth/callback`

5. Dev server:

   ```bash
   npm run dev
   ```

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run test` | Vitest (`src/lib/budget-math`) |
| `npm run lint` | ESLint |

## Deploy (Vercel + Supabase)

1. Push the repo to GitHub/GitLab and import the project in **Vercel**.
2. Add the same env vars as `.env.example` in Vercel project settings (`NEXT_PUBLIC_*`).
3. Set `NEXT_PUBLIC_SITE_URL` to your production URL (used for invite links).
4. Run/confirm migrations on the production Supabase instance.
5. Optional: add **Resend** (or similar) + `RESEND_API_KEY` when you implement emailed invites; **copy invite link** works without it.

## Backup / export

- **Supabase**: use project backups / `pg_dump` via Supabase dashboard or CLI.
- Future: CSV export of plan versions can be added as a Server Action.

## Docs

- [AGENTS.md](./AGENTS.md) — conventions for contributors and AI agents.
- [specs/budgeting-app-v1.md](./specs/budgeting-app-v1.md) — product spec.
- [architecture/budgeting-app-v1.md](./architecture/budgeting-app-v1.md) — system overview.
