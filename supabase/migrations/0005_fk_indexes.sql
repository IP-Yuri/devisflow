-- Covering indexes for foreign keys flagged by Supabase performance advisor
-- Speeds up RLS ownership checks and cascading deletes/joins across DevisFlow tables

create index if not exists activity_logs_owner_idx on public.activity_logs (owner_id);
create index if not exists change_orders_owner_idx on public.change_orders (owner_id);
create index if not exists milestones_owner_idx on public.milestones (owner_id);
create index if not exists project_costs_owner_idx on public.project_costs (owner_id);
create index if not exists projects_client_idx on public.projects (client_id);
create index if not exists projects_proposal_idx on public.projects (proposal_id);
create index if not exists proposal_tiers_owner_idx on public.proposal_tiers (owner_id);
create index if not exists proposal_tiers_proposal_idx on public.proposal_tiers (proposal_id);
create index if not exists proposal_views_owner_idx on public.proposal_views (owner_id);
create index if not exists proposal_views_proposal_idx on public.proposal_views (proposal_id);
create index if not exists proposals_client_idx on public.proposals (client_id);
create index if not exists retainer_invoices_owner_idx on public.retainer_invoices (owner_id);
create index if not exists retainers_client_idx on public.retainers (client_id);
