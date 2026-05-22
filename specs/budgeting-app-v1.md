# Budgeting app v1 — specification

## Problem

Households need a **periodic** budget plan (annual or life events), not a live net-worth product. They want zero-based allocation, advisory percentage layers (including **Giving**), goal buckets with lifecycle, and optional **preservation mode** when income drops.

## Goals

- Multi-user **households** with invites and roles (`owner`, `partner`, `viewer`).
- **Income snapshot** per review: pre-tax wages, payroll deductions (e.g. health premiums), state + filing status, optional take-home override.
- **Goals**: active / paused / cancelled / completed; cancel surfaces **freed monthly cash**; optional **preservation mode** with runway from self-reported liquid savings.
- **Review wizard**: income → goals (categories/allocation expand in later iterations).
- **Alignment**: self-reported actuals (no bank sync in v1).

## Non-goals (v1)

- Bank feeds, investment performance, CPA-grade tax outcomes.
- Automatic invite email delivery is optional (copy link works); Resend integration is a follow-up.

## User-visible behavior

- Unauthenticated users see marketing + auth. Authenticated users see app shell: Dashboard, Review, Goals, Alignment, Household, Settings.
- **Invite**: owner creates invite → copy link → invitee signs in with matching email → accepts on `/invite/[token]` via `accept_household_invite` RPC.

## Edge cases

- **Double-count**: payroll premiums in income snapshot should not be duplicated in Healthcare category (document in UI copy).
- **Tax estimate**: simplified; user should use **override take-home** for paystub match.

## Open questions

- Full allocation step with layer fit-checks and budget meter in UI (math helpers exist).
- Windfall excluded from `%` denominators unless opted in.
