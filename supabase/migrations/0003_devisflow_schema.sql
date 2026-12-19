-- DevisFlow v1 schema with strict owner-only Row Level Security on every table.
-- Safe to apply once Supabase is connected. Public client views use unguessable tokens via server-side functions.

create table public.studio_settings (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  studio_name text not null default 'My Studio' check (char_length(studio_name) <= 120),
  email text not null default '' check (char_length(email) <= 200),
  phone text not null default '' check (char_length(phone) <= 40),
  address text not null default '' check (char_length(address) <= 300),
  ice text not null default '' check (char_length(ice) <= 40),
  if_number text not null default '' check (char_length(if_number) <= 40),
  rc text not null default '' check (char_length(rc) <= 40),
  patente text not null default '' check (char_length(patente) <= 40),
  currency text not null default 'MAD' check (currency in ('MAD', 'EUR', 'USD')),
  default_locale text not null default 'fr' check (default_locale in ('fr', 'en')),
  tva_rate_percent numeric(5,2) not null default 20 check (tva_rate_percent >= 0 and tva_rate_percent <= 50),
  green_margin_threshold numeric(5,2) not null default 40 check (green_margin_threshold > 0 and green_margin_threshold <= 99),
  amber_margin_threshold numeric(5,2) not null default 20 check (amber_margin_threshold >= 0 and amber_margin_threshold < green_margin_threshold),
  default_split integer[] not null default array[40, 30, 30],
  invoice_prefix text not null default 'FAC' check (char_length(invoice_prefix) <= 16),
  bank_instructions text not null default '' check (char_length(bank_instructions) <= 500),
  updated_at timestamptz not null default now()
);
alter table public.studio_settings enable row level security;
create policy "studio_settings: owner all" on public.studio_settings
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  company_name text not null check (char_length(company_name) between 1 and 120),
  contact_name text not null check (char_length(contact_name) between 1 and 120),
  email text not null default '' check (char_length(email) <= 200),
  phone text not null default '' check (char_length(phone) <= 40),
  preferred_locale text not null default 'fr' check (preferred_locale in ('fr', 'en')),
  address text not null default '' check (char_length(address) <= 300),
  ice text not null default '' check (char_length(ice) <= 40),
  if_number text not null default '' check (char_length(if_number) <= 40),
  rc text not null default '' check (char_length(rc) <= 40),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now()
);
alter table public.clients enable row level security;
create policy "clients: owner all" on public.clients
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete restrict,
  token text not null unique check (char_length(token) >= 16),
  reference text not null check (char_length(reference) <= 40),
  title text not null check (char_length(title) between 1 and 160),
  summary text not null default '' check (char_length(summary) <= 2000),
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  currency text not null default 'MAD' check (currency in ('MAD', 'EUR', 'USD')),
  tva_rate_percent numeric(5,2) not null default 20 check (tva_rate_percent >= 0 and tva_rate_percent <= 50),
  mode text not null default 'tiered' check (mode in ('tiered', 'fixed')),
  valid_until date not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'viewed', 'approved', 'declined')),
  selected_tier_id uuid,
  approved_by_name text check (char_length(approved_by_name) <= 120),
  approved_at timestamptz,
  revision_note text check (char_length(revision_note) <= 1000),
  created_at timestamptz not null default now()
);
alter table public.proposals enable row level security;
create policy "proposals: owner all" on public.proposals
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.proposal_tiers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  proposal_id uuid not null references public.proposals (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 300),
  price_ht_centimes bigint not null check (price_ht_centimes >= 0),
  timeline text not null default '' check (char_length(timeline) <= 60),
  deliverables text[] not null default '{}',
  recommended boolean not null default false,
  position integer not null default 0
);
alter table public.proposal_tiers enable row level security;
create policy "proposal_tiers: owner all" on public.proposal_tiers
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.proposal_views (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  proposal_id uuid not null references public.proposals (id) on delete cascade,
  opened_at timestamptz not null default now(),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  device text not null default 'desktop' check (device in ('mobile', 'desktop'))
);
alter table public.proposal_views enable row level security;
create policy "proposal_views: owner read" on public.proposal_views
  for select to authenticated using ((select auth.uid()) = owner_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  proposal_id uuid references public.proposals (id) on delete set null,
  client_id uuid not null references public.clients (id) on delete restrict,
  title text not null check (char_length(title) between 1 and 160),
  currency text not null default 'MAD' check (currency in ('MAD', 'EUR', 'USD')),
  tva_rate_percent numeric(5,2) not null default 20 check (tva_rate_percent >= 0 and tva_rate_percent <= 50),
  base_revenue_ht_centimes bigint not null check (base_revenue_ht_centimes >= 0),
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  start_date date not null default current_date,
  created_at timestamptz not null default now()
);
alter table public.projects enable row level security;
create policy "projects: owner all" on public.projects
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  token text not null unique check (char_length(token) >= 16),
  invoice_number text not null check (char_length(invoice_number) <= 40),
  label text not null check (char_length(label) between 1 and 80),
  percentage numeric(5,2) not null check (percentage > 0 and percentage <= 100),
  amount_ht_centimes bigint not null check (amount_ht_centimes >= 0),
  tva_centimes bigint not null check (tva_centimes >= 0),
  amount_ttc_centimes bigint not null check (amount_ttc_centimes = amount_ht_centimes + tva_centimes),
  due_date date not null,
  status text not null default 'upcoming' check (status in ('upcoming', 'sent', 'paid')),
  paid_at timestamptz
);
alter table public.milestones enable row level security;
create policy "milestones: owner all" on public.milestones
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.project_costs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  category text not null check (category in ('subcontractor', 'supplier', 'ads', 'software', 'extra_scope', 'other')),
  description text not null check (char_length(description) between 1 and 160),
  amount_ht_centimes bigint not null check (amount_ht_centimes > 0),
  cost_date date not null default current_date,
  note text not null default '' check (char_length(note) <= 300)
);
alter table public.project_costs enable row level security;
create policy "project_costs: owner all" on public.project_costs
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.change_orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 400),
  price_ht_centimes bigint not null check (price_ht_centimes > 0),
  tva_centimes bigint not null check (tva_centimes >= 0),
  price_ttc_centimes bigint not null check (price_ttc_centimes = price_ht_centimes + tva_centimes),
  linked_cost_ht_centimes bigint not null default 0 check (linked_cost_ht_centimes >= 0),
  status text not null default 'approved' check (status in ('proposed', 'approved', 'billed')),
  order_date date not null default current_date
);
alter table public.change_orders enable row level security;
create policy "change_orders: owner all" on public.change_orders
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('proposal', 'project')),
  entity_id uuid not null,
  text_en text not null check (char_length(text_en) <= 240),
  text_fr text not null check (char_length(text_fr) <= 240),
  created_at timestamptz not null default now()
);
alter table public.activity_logs enable row level security;
create policy "activity_logs: owner all" on public.activity_logs
  for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create index clients_owner_idx on public.clients (owner_id);
create index proposals_owner_idx on public.proposals (owner_id);
create index projects_owner_idx on public.projects (owner_id);
create index milestones_project_idx on public.milestones (project_id);
create index project_costs_project_idx on public.project_costs (project_id);
create index change_orders_project_idx on public.change_orders (project_id);
