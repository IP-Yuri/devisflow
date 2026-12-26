import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ActivityItem,
  AlertItem,
  AlertPreferences,
  ChangeOrder,
  Client,
  Milestone,
  Project,
  ProjectCost,
  Proposal,
  ProposalTier,
  ProposalViewEvent,
  Retainer,
  RetainerInvoice,
  ServiceTemplate,
  StudioSettings,
  TeamMember,
  WorkspaceState,
} from "@/lib/types";
import { createEmptyWorkspaceState } from "@/lib/demo-data";

export type PublicProposalPayload = {
  studio: {
    studioName: string;
    email: string;
    phone: string;
    address: string;
    ice: string;
    ifNumber: string;
    rc: string;
    patente: string;
    bankInstructions: string;
    defaultSplit: number[];
  };
  client: {
    companyName: string;
    contactName: string;
    address: string;
    ice: string;
    ifNumber: string;
    rc: string;
  } | null;
  proposal: {
    id: string;
    token: string;
    reference: string;
    title: string;
    summary: string;
    locale: "fr" | "en";
    currency: "MAD" | "EUR" | "USD";
    tvaRatePercent: number;
    mode: "tiered" | "fixed";
    validUntil: string;
    status: Proposal["status"];
    selectedTierId: string | null;
    approvedByName: string | null;
    approvedAt: string | null;
    revisionNote: string | null;
    tiers: ProposalTier[];
  };
};

export type PublicInvoicePayload = {
  studio: {
    studioName: string;
    email: string;
    phone: string;
    address: string;
    ice: string;
    ifNumber: string;
    rc: string;
    patente: string;
    bankInstructions: string;
    defaultLocale: "fr" | "en";
  };
  client: {
    companyName: string;
    contactName: string;
    address: string;
    ice: string;
    ifNumber: string;
    rc: string;
    preferredLocale: "fr" | "en";
  } | null;
  invoice: {
    invoiceNumber: string;
    title: string;
    lineLabel: string;
    metaRight: string;
    currency: "MAD" | "EUR" | "USD";
    tvaRatePercent: number;
    amountHtCentimes: number;
    tvaCentimes: number;
    amountTtcCentimes: number;
    dueDate: string;
    status: "upcoming" | "sent" | "paid";
  };
};

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function toSplit(v: unknown): [number, number, number] {
  if (Array.isArray(v) && v.length === 3) {
    const a = toNum(v[0], 40);
    const b = toNum(v[1], 30);
    const c = toNum(v[2], 30);
    if (a + b + c === 100) return [a, b, c];
  }
  return [40, 30, 30];
}

/**
 * Loads the authenticated studio's complete workspace directly from Supabase under strict RLS.
 * Lazily seeds default `studio_settings` and `alert_preferences` rows for first-time users.
 */
export async function loadWorkspaceFromSupabase(
  supabase: SupabaseClient,
  ownerId: string,
  ownerEmail?: string
): Promise<WorkspaceState> {
  const empty = createEmptyWorkspaceState();

  // Ensure default rows exist for this user (no-op if already present).
  await Promise.all([
    supabase
      .from("studio_settings")
      .upsert(
        { owner_id: ownerId, studio_name: "My Studio", email: ownerEmail ?? "" },
        { onConflict: "owner_id", ignoreDuplicates: true }
      ),
    supabase
      .from("alert_preferences")
      .upsert(
        { owner_id: ownerId, digest_email: ownerEmail ?? "" },
        { onConflict: "owner_id", ignoreDuplicates: true }
      ),
  ]);

  const [
    settingsRes,
    clientsRes,
    proposalsRes,
    tiersRes,
    viewsRes,
    projectsRes,
    milestonesRes,
    costsRes,
    changeOrdersRes,
    activityRes,
    templatesRes,
    retainersRes,
    retainerInvoicesRes,
    alertsRes,
    alertPrefsRes,
    teamRes,
  ] = await Promise.all([
    supabase.from("studio_settings").select("*").eq("owner_id", ownerId).maybeSingle(),
    supabase.from("clients").select("*").order("created_at", { ascending: false }),
    supabase.from("proposals").select("*").order("created_at", { ascending: false }),
    supabase.from("proposal_tiers").select("*").order("position", { ascending: true }),
    supabase.from("proposal_views").select("*").order("opened_at", { ascending: true }),
    supabase.from("projects").select("*").order("created_at", { ascending: false }),
    supabase.from("milestones").select("*").order("due_date", { ascending: true }),
    supabase.from("project_costs").select("*").order("cost_date", { ascending: false }),
    supabase.from("change_orders").select("*").order("order_date", { ascending: false }),
    supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("service_templates").select("*").order("created_at", { ascending: false }),
    supabase.from("retainers").select("*").order("created_at", { ascending: false }),
    supabase.from("retainer_invoices").select("*").order("due_date", { ascending: false }),
    supabase.from("alerts").select("*").order("created_at", { ascending: false }).limit(40),
    supabase.from("alert_preferences").select("*").eq("owner_id", ownerId).maybeSingle(),
    supabase.from("team_members").select("*").order("created_at", { ascending: true }),
  ]);

  const settingsRow = settingsRes.data;
  const settings: StudioSettings = settingsRow
    ? {
        studioName: settingsRow.studio_name ?? empty.settings.studioName,
        email: settingsRow.email ?? "",
        phone: settingsRow.phone ?? "",
        address: settingsRow.address ?? "",
        ice: settingsRow.ice ?? "",
        ifNumber: settingsRow.if_number ?? "",
        rc: settingsRow.rc ?? "",
        patente: settingsRow.patente ?? "",
        currency: settingsRow.currency ?? "MAD",
        defaultLocale: settingsRow.default_locale ?? "fr",
        tvaRatePercent: toNum(settingsRow.tva_rate_percent, 20),
        greenMarginThreshold: toNum(settingsRow.green_margin_threshold, 40),
        amberMarginThreshold: toNum(settingsRow.amber_margin_threshold, 20),
        defaultSplit: toSplit(settingsRow.default_split),
        invoicePrefix: settingsRow.invoice_prefix ?? "FAC",
        bankInstructions: settingsRow.bank_instructions ?? "",
      }
    : empty.settings;

  const clients: Client[] = (clientsRes.data ?? []).map((r) => ({
    id: r.id,
    companyName: r.company_name,
    contactName: r.contact_name,
    email: r.email ?? "",
    phone: r.phone ?? "",
    preferredLocale: r.preferred_locale ?? "fr",
    address: r.address ?? "",
    ice: r.ice ?? "",
    ifNumber: r.if_number ?? "",
    rc: r.rc ?? "",
    notes: r.notes ?? "",
    createdAt: r.created_at,
  }));

  const tiersByProp = new Map<string, ProposalTier[]>();
  for (const r of tiersRes.data ?? []) {
    const list = tiersByProp.get(r.proposal_id) ?? [];
    list.push({
      id: r.id,
      name: r.name,
      description: r.description ?? "",
      priceHtCentimes: toNum(r.price_ht_centimes),
      timeline: r.timeline ?? "",
      deliverables: Array.isArray(r.deliverables) ? r.deliverables : [],
      recommended: Boolean(r.recommended),
    });
    tiersByProp.set(r.proposal_id, list);
  }

  const viewsByProp = new Map<string, ProposalViewEvent[]>();
  for (const r of viewsRes.data ?? []) {
    const list = viewsByProp.get(r.proposal_id) ?? [];
    list.push({
      id: r.id,
      openedAt: r.opened_at,
      durationSeconds: toNum(r.duration_seconds),
      device: r.device === "mobile" ? "mobile" : "desktop",
    });
    viewsByProp.set(r.proposal_id, list);
  }

  const proposals: Proposal[] = (proposalsRes.data ?? []).map((r) => ({
    id: r.id,
    token: r.token,
    reference: r.reference,
    clientId: r.client_id,
    title: r.title,
    summary: r.summary ?? "",
    locale: r.locale ?? "fr",
    currency: r.currency ?? "MAD",
    tvaRatePercent: toNum(r.tva_rate_percent, 20),
    mode: r.mode === "fixed" ? "fixed" : "tiered",
    validUntil: String(r.valid_until).slice(0, 10),
    status: r.status,
    tiers: tiersByProp.get(r.id) ?? [],
    selectedTierId: r.selected_tier_id ?? null,
    approvedByName: r.approved_by_name ?? null,
    approvedAt: r.approved_at ?? null,
    revisionNote: r.revision_note ?? null,
    views: viewsByProp.get(r.id) ?? [],
    createdAt: r.created_at,
  }));

  const msByProj = new Map<string, Milestone[]>();
  for (const r of milestonesRes.data ?? []) {
    const list = msByProj.get(r.project_id) ?? [];
    list.push({
      id: r.id,
      token: r.token,
      projectId: r.project_id,
      invoiceNumber: r.invoice_number,
      label: r.label,
      percentage: toNum(r.percentage),
      amountHtCentimes: toNum(r.amount_ht_centimes),
      tvaCentimes: toNum(r.tva_centimes),
      amountTtcCentimes: toNum(r.amount_ttc_centimes),
      dueDate: String(r.due_date).slice(0, 10),
      status: r.status,
      paidAt: r.paid_at ?? null,
    });
    msByProj.set(r.project_id, list);
  }

  const costsByProj = new Map<string, ProjectCost[]>();
  for (const r of costsRes.data ?? []) {
    const list = costsByProj.get(r.project_id) ?? [];
    list.push({
      id: r.id,
      projectId: r.project_id,
      category: r.category,
      description: r.description,
      amountHtCentimes: toNum(r.amount_ht_centimes),
      date: String(r.cost_date).slice(0, 10),
      note: r.note ?? "",
    });
    costsByProj.set(r.project_id, list);
  }

  const cosByProj = new Map<string, ChangeOrder[]>();
  for (const r of changeOrdersRes.data ?? []) {
    const list = cosByProj.get(r.project_id) ?? [];
    list.push({
      id: r.id,
      projectId: r.project_id,
      title: r.title,
      description: r.description ?? "",
      priceHtCentimes: toNum(r.price_ht_centimes),
      tvaCentimes: toNum(r.tva_centimes),
      priceTtcCentimes: toNum(r.price_ttc_centimes),
      linkedCostHtCentimes: toNum(r.linked_cost_ht_centimes),
      status: r.status,
      date: String(r.order_date).slice(0, 10),
    });
    cosByProj.set(r.project_id, list);
  }

  const projects: Project[] = (projectsRes.data ?? []).map((r) => ({
    id: r.id,
    proposalId: r.proposal_id ?? null,
    clientId: r.client_id,
    title: r.title,
    currency: r.currency ?? "MAD",
    tvaRatePercent: toNum(r.tva_rate_percent, 20),
    baseRevenueHtCentimes: toNum(r.base_revenue_ht_centimes),
    status: r.status,
    startDate: String(r.start_date).slice(0, 10),
    milestones: msByProj.get(r.id) ?? [],
    costs: costsByProj.get(r.id) ?? [],
    changeOrders: cosByProj.get(r.id) ?? [],
  }));

  const activity: ActivityItem[] = (activityRes.data ?? []).map((r) => ({
    id: r.id,
    entityType: r.entity_type,
    entityId: r.entity_id,
    textEn: r.text_en,
    textFr: r.text_fr,
    createdAt: r.created_at,
  }));

  const templates: ServiceTemplate[] = (templatesRes.data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category ?? "General",
    mode: r.mode === "fixed" ? "fixed" : "tiered",
    summary: r.summary ?? "",
    tiers: Array.isArray(r.tiers_json) ? (r.tiers_json as ProposalTier[]) : [],
  }));

  const invByRet = new Map<string, RetainerInvoice[]>();
  for (const r of retainerInvoicesRes.data ?? []) {
    const list = invByRet.get(r.retainer_id) ?? [];
    list.push({
      id: r.id,
      token: r.token,
      invoiceNumber: r.invoice_number,
      monthLabel: r.month_label,
      amountHtCentimes: toNum(r.amount_ht_centimes),
      tvaCentimes: toNum(r.tva_centimes),
      amountTtcCentimes: toNum(r.amount_ttc_centimes),
      dueDate: String(r.due_date).slice(0, 10),
      status: r.status,
      paidAt: r.paid_at ?? null,
    });
    invByRet.set(r.retainer_id, list);
  }

  const retainers: Retainer[] = (retainersRes.data ?? []).map((r) => ({
    id: r.id,
    clientId: r.client_id,
    title: r.title,
    currency: r.currency ?? "MAD",
    tvaRatePercent: toNum(r.tva_rate_percent, 20),
    monthlyFeeHtCentimes: toNum(r.monthly_fee_ht_centimes),
    monthlyCostHtCentimes: toNum(r.monthly_cost_ht_centimes),
    billingDay: toNum(r.billing_day, 1),
    status: r.status,
    invoices: invByRet.get(r.id) ?? [],
    createdAt: r.created_at,
  }));

  const tokenByPropId = new Map(proposals.map((p) => [p.id, p.token]));
  const alerts: AlertItem[] = (alertsRes.data ?? []).map((r) => ({
    id: r.id,
    kind: r.kind,
    entityType: r.entity_type,
    entityId: r.entity_id,
    token: r.entity_type === "proposal" ? tokenByPropId.get(r.entity_id) : undefined,
    titleEn: r.title_en,
    titleFr: r.title_fr,
    detailEn: r.detail_en,
    detailFr: r.detail_fr,
    read: Boolean(r.is_read),
    createdAt: r.created_at,
  }));

  const apRow = alertPrefsRes.data;
  const alertPreferences: AlertPreferences = apRow
    ? {
        notifyOnView: Boolean(apRow.notify_on_view),
        notifyOnApproval: Boolean(apRow.notify_on_approval),
        notifyOnRevision: Boolean(apRow.notify_on_revision),
        notifyOnRetainer: Boolean(apRow.notify_on_retainer),
        digestEmail: apRow.digest_email ?? "",
      }
    : { ...empty.alertPreferences, digestEmail: ownerEmail ?? "" };

  const team: TeamMember[] = (teamRes.data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    status: r.status,
    addedAt: String(r.created_at).slice(0, 10),
  }));

  return {
    settings,
    clients,
    proposals,
    projects,
    activity,
    templates,
    retainers,
    alerts,
    alertPreferences,
    team,
    activeRole: "owner",
  };
}
