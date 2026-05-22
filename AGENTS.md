# Agent notes — Household Budget App

## Stack

- **Next.js 14** (App Router), **TypeScript**, **Tailwind**, **shadcn-style** UI in `src/components/ui/`, **next-themes** (default: system).
- **Supabase**: Postgres + Auth + RLS. SQL migrations live in `supabase/migrations/`.
- **Deploy**: Vercel + Supabase project; set env vars from `.env.example`.

## Conventions

- **Imports**: `@/` → `src/`.
- **Server actions**: `src/app/actions/*.ts` with `"use server"`.
- **Pure finance math**: `src/lib/budget-math/` and `src/lib/tax-data/` — no React; unit-test with Vitest.
- **Specs / architecture**: `specs/`, `architecture/`, `decisions/` — update when behavior changes.

## Commands

```bash
npm run dev      # local dev
npm run build    # production build
npm run test     # Vitest (budget-math)
npm run lint
```

## Node version

Target **Node 20 LTS** or newer for tooling alignment (Supabase client declares `>=20`). Vitest is pinned to v1.x for broader Node compatibility.
