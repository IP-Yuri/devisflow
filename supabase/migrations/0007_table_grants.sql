-- Explicit least-privilege table grants for Supabase Data API roles.
-- RLS stays enabled on all 18 tables; anon gets ZERO direct table access (public links use token-gated RPCs).
-- authenticated gets owner-scoped DML only (proposal_views is read-only; profiles.plan is server-only).

revoke all on all tables in schema public from anon, authenticated;

grant select, update (full_name) on public.profiles to authenticated;
grant select on public.proposal_views to authenticated;

grant select, insert, update, delete on
  public.items,
  public.studio_settings,
  public.clients,
  public.proposals,
  public.proposal_tiers,
  public.projects,
  public.milestones,
  public.project_costs,
  public.change_orders,
  public.activity_logs,
  public.service_templates,
  public.retainers,
  public.retainer_invoices,
  public.alerts,
  public.alert_preferences,
  public.team_members
to authenticated;
