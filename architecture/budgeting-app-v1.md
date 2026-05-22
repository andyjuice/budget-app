# Architecture — budgeting app v1

## High-level

```mermaid
flowchart LR
  Browser[Nextjs_App]
  Supabase[Supabase_Auth_Postgres_RLS]
  Browser --> Supabase
```

- **Next.js** handles UI, Server Actions, and Route Handlers (`/auth/callback`).
- **Supabase** stores all domain data; **RLS** enforces household tenancy via `household_memberships` and `is_household_member()`.

## Data flow

1. User signs up → `auth.users` + trigger creates `profiles`.
2. User creates `households` row + first `household_memberships` row (owner bootstrap policies).
3. Income snapshots, goals, plans, actuals scoped by `household_id`.

## Key modules

| Path | Responsibility |
|------|------------------|
| `src/lib/supabase/*` | Browser + server clients; middleware session refresh |
| `src/lib/budget-math/` | Loans, savings, runway, allocation derivations |
| `src/lib/tax-data/estimate-takehome.ts` | Rough take-home; override wins |
| `supabase/migrations/*.sql` | Schema + RLS + `accept_household_invite` |

## State management

- **Server**: Supabase as source of truth; Server Actions mutate and `revalidatePath`.
- **Theme**: `next-themes`, default `system`.

## Dependencies

- `@supabase/ssr`, `@supabase/supabase-js`, `zod` (for future validation expansion), Radix primitives for UI.
