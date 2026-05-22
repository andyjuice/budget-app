# Decision: Transactional email for invites

## Decision

**Household invite links** are generated in-app; **copy to clipboard** is the MVP path. **Resend** (or Postmark/SES) can be added in a Server Action after `household_invites` insert.

## Context

Vercel does not send email. Supabase Auth only sends its own auth messages.

## Environment

- `RESEND_API_KEY` — optional, when implemented.
- `NEXT_PUBLIC_SITE_URL` — base URL for invite links in email.
