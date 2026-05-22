-- Household budgeting schema: tenancy, plans, goals, categories.
-- RLS: users only see rows for households they belong to.

create extension if not exists "uuid-ossp";

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz default now() not null
);

alter table public.profiles enable row level security;

create policy "Users read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Households
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My household',
  preservation_mode boolean default false not null,
  runway_liquid_savings_cents bigint,
  runway_as_of date,
  preservation_started_at timestamptz,
  created_at timestamptz default now() not null
);

alter table public.households enable row level security;

create table if not exists public.household_memberships (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'partner', 'viewer')),
  primary key (household_id, user_id)
);

create index if not exists idx_memberships_user on public.household_memberships (user_id);

alter table public.household_memberships enable row level security;

create or replace function public.is_household_member(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.household_memberships m
    where m.household_id = hid and m.user_id = auth.uid()
  );
$$;

create policy "Members read household"
  on public.households for select
  using (public.is_household_member(id));

create policy "Auth create household"
  on public.households for insert
  with check (auth.uid() is not null);

create policy "Owners update household"
  on public.households for update
  using (
    exists (
      select 1 from public.household_memberships m
      where m.household_id = households.id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'partner')
    )
  );

create policy "Members read memberships"
  on public.household_memberships for select
  using (public.is_household_member(household_id));

create policy "Bootstrap first owner membership"
  on public.household_memberships for insert
  with check (
    user_id = auth.uid()
    and role = 'owner'
    and not exists (
      select 1 from public.household_memberships m2
      where m2.household_id = household_memberships.household_id
    )
  );

create policy "Owners add members after bootstrap"
  on public.household_memberships for insert
  with check (
    exists (
      select 1 from public.household_memberships m
      where m.household_id = household_memberships.household_id
        and m.user_id = auth.uid()
        and m.role = 'owner'
    )
    and exists (
      select 1 from public.household_memberships m2
      where m2.household_id = household_memberships.household_id
    )
  );

create policy "Owners delete memberships"
  on public.household_memberships for delete
  using (
    exists (
      select 1 from public.household_memberships m
      where m.household_id = household_memberships.household_id
        and m.user_id = auth.uid()
        and m.role = 'owner'
    )
  );

-- Invites
create table if not exists public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  email text not null,
  token text not null unique,
  role text not null check (role in ('owner', 'partner', 'viewer')),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  invited_by uuid references auth.users (id),
  created_at timestamptz default now() not null
);

alter table public.household_invites enable row level security;

create policy "Members read invites"
  on public.household_invites for select
  using (public.is_household_member(household_id));

create policy "Owners insert invites"
  on public.household_invites for insert
  with check (
    exists (
      select 1 from public.household_memberships m
      where m.household_id = household_invites.household_id
        and m.user_id = auth.uid()
        and m.role in ('owner', 'partner')
    )
  );

-- Accept invite: validates token + email match (caller must be logged in)
create or replace function public.accept_household_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.household_invites%rowtype;
  em text;
begin
  select email into em from auth.users where id = auth.uid();
  select * into inv from public.household_invites
  where token = p_token and accepted_at is null and expires_at > now();
  if not found then
    raise exception 'invalid_or_expired_invite';
  end if;
  if lower(inv.email) <> lower(em) then
    raise exception 'email_mismatch';
  end if;
  insert into public.household_memberships (household_id, user_id, role)
  values (inv.household_id, auth.uid(), inv.role)
  on conflict (household_id, user_id) do nothing;
  update public.household_invites set accepted_at = now() where id = inv.id;
  return inv.household_id;
end;
$$;

grant execute on function public.accept_household_invite(text) to authenticated;

-- Income snapshots (versioned per review)
create table if not exists public.income_snapshots (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  label text,
  tax_year int not null default 2026,
  filing_status text not null default 'single' check (filing_status in ('single', 'married_joint', 'married_separate', 'head_of_household')),
  state_code text not null default 'CA',
  annual_pretax_wages_cents bigint not null default 0,
  monthly_payroll_deductions_cents bigint not null default 0,
  override_monthly_takehome_cents bigint,
  extra jsonb default '{}'::jsonb,
  created_at timestamptz default now() not null
);

alter table public.income_snapshots enable row level security;

create policy "Members manage income snapshots"
  on public.income_snapshots for all
  using (public.is_household_member(household_id));

-- Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null,
  layer_tag text not null,
  sort_order int default 0,
  unique (household_id, name)
);

alter table public.categories enable row level security;

create policy "Members manage categories"
  on public.categories for all
  using (public.is_household_member(household_id));

-- Layer template targets (% of after-tax, basis points)
create table if not exists public.layer_template_rows (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  layer_tag text not null,
  target_percent_bp int not null default 0,
  unique (household_id, layer_tag)
);

alter table public.layer_template_rows enable row level security;

create policy "Members manage layer rows"
  on public.layer_template_rows for all
  using (public.is_household_member(household_id));

-- Goals
create type public.goal_status as enum ('active', 'paused', 'completed', 'cancelled', 'archived');

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  title text not null,
  goal_type text not null default 'savings',
  status public.goal_status not null default 'active',
  params jsonb default '{}'::jsonb,
  monthly_required_cents bigint not null default 0,
  target_amount_cents bigint,
  saved_balance_cents bigint default 0,
  funding_start_date date,
  opening_balance_cents bigint default 0,
  opening_balance_as_of date,
  paused_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  freed_monthly_cents bigint,
  resume_snapshot jsonb,
  created_at timestamptz default now() not null
);

alter table public.goals enable row level security;

create policy "Members manage goals"
  on public.goals for all
  using (public.is_household_member(household_id));

-- Budget plan versions
create table if not exists public.budget_plan_versions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  title text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  income_snapshot_id uuid references public.income_snapshots (id),
  wizard_state jsonb default '{}'::jsonb,
  created_at timestamptz default now() not null
);

alter table public.budget_plan_versions enable row level security;

create policy "Members manage plans"
  on public.budget_plan_versions for all
  using (public.is_household_member(household_id));

-- Plan lines (category allocations)
create table if not exists public.plan_category_lines (
  id uuid primary key default gen_random_uuid(),
  plan_version_id uuid not null references public.budget_plan_versions (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  allocation_mode text not null check (allocation_mode in ('fixed', 'percent_post_tax', 'percent_pre_tax')),
  raw_value numeric not null default 0,
  derived_monthly_cents bigint not null default 0
);

alter table public.plan_category_lines enable row level security;

create policy "Members manage plan lines via plan"
  on public.plan_category_lines for all
  using (
    exists (
      select 1 from public.budget_plan_versions p
      where p.id = plan_category_lines.plan_version_id
        and public.is_household_member(p.household_id)
    )
  );

-- Actuals (self-reported)
create table if not exists public.actuals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  amount_cents bigint not null,
  period_month date not null,
  note text,
  created_at timestamptz default now() not null
);

alter table public.actuals enable row level security;

create policy "Members manage actuals"
  on public.actuals for all
  using (public.is_household_member(household_id));

-- Goal notices queue (optional)
create table if not exists public.goal_notices (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  goal_id uuid references public.goals (id) on delete cascade,
  notice_type text not null,
  body text,
  dismissed_at timestamptz,
  created_at timestamptz default now() not null
);

alter table public.goal_notices enable row level security;

create policy "Members manage notices"
  on public.goal_notices for all
  using (public.is_household_member(household_id));

-- Trigger: create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
