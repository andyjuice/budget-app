# Decision: Next.js + Supabase + Vercel

## Decision

Use **Next.js (App Router)** on **Vercel**, **Supabase** for Auth/Postgres/RLS, **Resend** optional for invite email later.

## Context

Solo-maintainable stack, low monthly cost, RLS for multi-tenant household data without custom API auth layers.

## Alternatives

- Turso + custom auth: more DIY for RLS patterns.
- PocketBase: smaller ecosystem for complex domain.

## Tradeoffs

- Supabase Auth email templates vs app-sent invites: household invites use **Server Action** + copy link; transactional provider optional.
