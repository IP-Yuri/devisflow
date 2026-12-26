-- DevisFlow v1.1 Paid-Plan Upgrades Schema (strict owner-only RLS on every table)
-- Covers: Saved Service Templates, Monthly Retainers, Instant Alerts, Alert Preferences, Team Access

create table public.service_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null default 'General' check (char_length(category) <= 60),
  mode text not null default 'tiered' check (mode in ('tiered', 'fixed')),
  summary text not null default '' check (char_length(summary) <= 1000),
  tiers_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.service_templates enable row level security;
create policy "service_templates: owner all" on public.service_templates
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.retainers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete restrict,
  title text not null check (char_length(title) between 1 and 160),
  currency text not null default 'MAD' check (currency in ('MAD', 'EUR', 'USD')),
  tva_rate_percent numeric(5,2) not null default 20 check (tva_rate_percent >= 0 and tva_rate_percent <= 50),
  monthly_fee_ht_centimes bigint not null check (monthly_fee_ht_centimes > 0),
  monthly_cost_ht_centimes bigint not null default 0 check (monthly_cost_ht_centimes >= 0),
  billing_day smallint not null default 1 check (billing_day between 1 and 28),
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now()
);
alter table public.retainers enable row level security;
create policy "retainers: owner all" on public.retainers
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.retainer_invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  retainer_id uuid not null references public.retainers (id) on delete cascade,
  token text not null unique check (char_length(token) >= 16),
  invoice_number text not null check (char_length(invoice_number) <= 40),
  month_label text not null check (month_label ~ '^\d{4}-\d{2}$'),
  amount_ht_centimes bigint not null check (amount_ht_centimes >= 0),
  tva_centimes bigint not null check (tva_centimes >= 0),
  amount_ttc_centimes bigint not null check (amount_ttc_centimes = amount_ht_centimes + tva_centimes),
  due_date date not null,
  status text not null default 'sent' check (status in ('upcoming', 'sent', 'paid')),
  paid_at timestamptz
);
alter table public.retainer_invoices enable row level security;
create policy "retainer_invoices: owner all" on public.retainer_invoices
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('view', 'approval', 'revision', 'retainer')),
  entity_type text not null check (entity_type in ('proposal', 'project', 'retainer')),
  entity_id uuid not null,
  title_en text not null check (char_length(title_en) <= 140),
  title_fr text not null check (char_length(title_fr) <= 140),
  detail_en text not null check (char_length(detail_en) <= 300),
  detail_fr text not null check (char_length(detail_fr) <= 300),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.alerts enable row level security;
create policy "alerts: owner all" on public.alerts
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.alert_preferences (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  notify_on_view boolean not null default true,
  notify_on_approval boolean not null default true,
  notify_on_revision boolean not null default true,
  notify_on_retainer boolean not null default true,
  digest_email text not null default '' check (char_length(digest_email) <= 200)
);
alter table public.alert_preferences enable row level security;
create policy "alert_preferences: owner all" on public.alert_preferences
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  role text not null check (role in ('owner', 'project_manager', 'accountant')),
  status text not null default 'invited' check (status in ('active', 'invited')),
  created_at timestamptz not null default now(),
  unique (owner_id, email)
);
alter table public.team_members enable row level security;
create policy "team_members: owner all" on public.team_members
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create index service_templates_owner_idx on public.service_templates (owner_id);
create index retainers_owner_status_idx on public.retainers (owner_id, status);
create index retainer_invoices_retainer_idx on public.retainer_invoices (retainer_id, due_date);
create index alerts_owner_unread_idx on public.alerts (owner_id, is_read, created_at desc);
create index team_members_owner_idx on public.team_members (owner_id);
