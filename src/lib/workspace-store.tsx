"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { createEmptyWorkspaceState, createSampleWorkspaceState } from "@/lib/demo-data";
import { computeTaxBreakdown, splitMilestones } from "@/lib/finance";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import type {
  AlertItem,
  AlertPreferences,
  ChangeOrder,
  Client,
  Milestone,
  Project,
  ProjectCost,
  Proposal,
  Retainer,
  RetainerInvoice,
  ServiceTemplate,
  StudioSettings,
  TeamMember,
  TeamRole,
  WorkspaceState,
} from "@/lib/types";

const STORAGE_KEY = "devisflow_workspace_v2";
const listeners = new Set<() => void>();
const FALLBACK_STATE: WorkspaceState = createEmptyWorkspaceState();
let cachedRaw: string | null = null;
let cachedParsed: WorkspaceState = FALLBACK_STATE;

// Real authenticated Supabase workspace state (never touches localStorage).
let supabaseOwnerId: string | null = null;
let supabaseState: WorkspaceState | null = null;

function notify() {
  listeners.forEach((fn) => fn());
}

function getDb() {
  return supabaseOwnerId ? createBrowserSupabase() : null;
}

function runDb(task: () => Promise<void>, fallbackMessage = "Could not save change to your account.") {
  if (!supabaseOwnerId) return;
  void task().catch((err) => {
    console.error("[devisflow-db]", err);
    toast.error(fallbackMessage);
  });
}

function assertOk(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function activateSupabaseWorkspace(ownerId: string, initialState: WorkspaceState) {
  supabaseOwnerId = ownerId;
  supabaseState = initialState;
  notify();
}

export function deactivateSupabaseWorkspace() {
  supabaseOwnerId = null;
  supabaseState = null;
  notify();
}

export function isSupabaseWorkspaceActive(): boolean {
  return Boolean(supabaseOwnerId && supabaseState);
}

function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function makeToken(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().replaceAll("-", "")}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && !supabaseOwnerId) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): WorkspaceState {
  if (supabaseOwnerId && supabaseState) {
    return supabaseState;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return FALLBACK_STATE;
    if (raw === cachedRaw) return cachedParsed;
    const rawParsed = JSON.parse(raw) as Partial<WorkspaceState>;
    const parsed: WorkspaceState = {
      ...FALLBACK_STATE,
      ...rawParsed,
      templates: rawParsed.templates ?? [],
      retainers: rawParsed.retainers ?? [],
      alerts: rawParsed.alerts ?? [],
      alertPreferences: rawParsed.alertPreferences ?? FALLBACK_STATE.alertPreferences,
      team: rawParsed.team ?? FALLBACK_STATE.team,
      activeRole: rawParsed.activeRole ?? "owner",
    };
    cachedRaw = raw;
    cachedParsed = parsed;
    return parsed;
  } catch {
    return FALLBACK_STATE;
  }
}

function getServerSnapshot(): WorkspaceState {
  if (supabaseOwnerId && supabaseState) {
    return supabaseState;
  }
  return FALLBACK_STATE;
}

function writeState(next: WorkspaceState) {
  if (supabaseOwnerId) {
    supabaseState = next;
    notify();
    return;
  }
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedParsed = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // ignore storage errors
  }
  notify();
}

function nextRef(prefix: string, count: number): string {
  const year = new Date().getUTCFullYear();
  return `${prefix}-${year}-${String(count).padStart(3, "0")}`;
}

export function useWorkspace() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function resetDemoWorkspace() {
  if (supabaseOwnerId) return;
  writeState(createEmptyWorkspaceState());
}

export function loadSampleWorkspace() {
  if (supabaseOwnerId) return;
  writeState(createSampleWorkspaceState());
}

export function updateStudioSettings(patch: Partial<StudioSettings>) {
  const s = getSnapshot();
  const nextSettings = { ...s.settings, ...patch };
  writeState({ ...s, settings: nextSettings });

  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("studio_settings").upsert(
        {
          owner_id: ownerId,
          studio_name: nextSettings.studioName,
          email: nextSettings.email,
          phone: nextSettings.phone,
          address: nextSettings.address,
          ice: nextSettings.ice,
          if_number: nextSettings.ifNumber,
          rc: nextSettings.rc,
          patente: nextSettings.patente,
          currency: nextSettings.currency,
          default_locale: nextSettings.defaultLocale,
          tva_rate_percent: nextSettings.tvaRatePercent,
          green_margin_threshold: nextSettings.greenMarginThreshold,
          amber_margin_threshold: nextSettings.amberMarginThreshold,
          default_split: nextSettings.defaultSplit,
          invoice_prefix: nextSettings.invoicePrefix,
          bank_instructions: nextSettings.bankInstructions,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "owner_id" }
      );
      assertOk(error);
    }, "Could not save studio settings.");
  }
}

export function saveClient(input: Omit<Client, "id" | "createdAt">, existingId?: string): Client {
  const s = getSnapshot();
  const ownerId = supabaseOwnerId;
  const db = getDb();

  if (existingId) {
    let updated: Client | null = null;
    const clients = s.clients.map((c) => {
      if (c.id !== existingId) return c;
      updated = { ...c, ...input };
      return updated;
    });
    writeState({ ...s, clients });
    if (ownerId && db) {
      runDb(async () => {
        const { error } = await db
          .from("clients")
          .update({
            company_name: input.companyName,
            contact_name: input.contactName,
            email: input.email,
            phone: input.phone,
            preferred_locale: input.preferredLocale,
            address: input.address,
            ice: input.ice,
            if_number: input.ifNumber,
            rc: input.rc,
            notes: input.notes,
          })
          .eq("id", existingId)
          .eq("owner_id", ownerId);
        assertOk(error);
      }, "Could not update client.");
    }
    return updated ?? { ...input, id: existingId, createdAt: new Date().toISOString() };
  }

  const client: Client = { ...input, id: uid(), createdAt: new Date().toISOString() };
  writeState({ ...s, clients: [client, ...s.clients] });
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("clients").insert({
        id: client.id,
        owner_id: ownerId,
        company_name: client.companyName,
        contact_name: client.contactName,
        email: client.email,
        phone: client.phone,
        preferred_locale: client.preferredLocale,
        address: client.address,
        ice: client.ice,
        if_number: client.ifNumber,
        rc: client.rc,
        notes: client.notes,
        created_at: client.createdAt,
      });
      assertOk(error);
    }, "Could not save client.");
  }
  return client;
}

export function deleteClient(clientId: string): { ok: boolean; reason?: "in_use" } {
  const s = getSnapshot();
  const hasProposal = s.proposals.some((p) => p.clientId === clientId);
  const hasProject = s.projects.some((p) => p.clientId === clientId);
  const hasRetainer = s.retainers.some((r) => r.clientId === clientId);
  if (hasProposal || hasProject || hasRetainer) {
    return { ok: false, reason: "in_use" };
  }
  writeState({ ...s, clients: s.clients.filter((c) => c.id !== clientId) });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("clients")
        .delete()
        .eq("id", clientId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not delete client (may be linked to a record).");
  }
  return { ok: true };
}

export function createProposal(
  input: Omit<
    Proposal,
    | "id"
    | "token"
    | "reference"
    | "status"
    | "selectedTierId"
    | "approvedByName"
    | "approvedAt"
    | "revisionNote"
    | "views"
    | "createdAt"
  >
): Proposal {
  const s = getSnapshot();
  const now = new Date().toISOString();
  const normalizedTiers = input.tiers.map((t) => ({ ...t, id: uid() }));
  const proposal: Proposal = {
    ...input,
    tiers: normalizedTiers,
    id: uid(),
    token: makeToken("p"),
    reference: nextRef("DEV", s.proposals.length + (supabaseOwnerId ? 1 : 14)),
    status: "sent",
    selectedTierId: null,
    approvedByName: null,
    approvedAt: null,
    revisionNote: null,
    views: [],
    createdAt: now,
  };
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "proposal",
    entityId: proposal.id,
    textEn: `Created proposal ${proposal.reference}: ${proposal.title}`,
    textFr: `Proposition créée ${proposal.reference} : ${proposal.title}`,
    createdAt: now,
  };
  writeState({
    ...s,
    proposals: [proposal, ...s.proposals],
    activity: [act, ...s.activity],
  });

  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error: propErr } = await db.from("proposals").insert({
        id: proposal.id,
        owner_id: ownerId,
        client_id: proposal.clientId,
        token: proposal.token,
        reference: proposal.reference,
        title: proposal.title,
        summary: proposal.summary,
        locale: proposal.locale,
        currency: proposal.currency,
        tva_rate_percent: proposal.tvaRatePercent,
        mode: proposal.mode,
        valid_until: proposal.validUntil,
        status: proposal.status,
        created_at: proposal.createdAt,
      });
      assertOk(propErr);

      if (proposal.tiers.length > 0) {
        const { error: tiersErr } = await db.from("proposal_tiers").insert(
          proposal.tiers.map((t, idx) => ({
            id: t.id,
            owner_id: ownerId,
            proposal_id: proposal.id,
            name: t.name,
            description: t.description,
            price_ht_centimes: t.priceHtCentimes,
            timeline: t.timeline,
            deliverables: t.deliverables,
            recommended: t.recommended,
            position: idx,
          }))
        );
        assertOk(tiersErr);
      }

      const { error: actErr } = await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
      assertOk(actErr);
    }, "Could not save proposal.");
  }
  return proposal;
}

export function recordProposalView(token: string, device: "mobile" | "desktop", durationSeconds = 45) {
  const s = getSnapshot();
  const target = s.proposals.find((p) => p.token === token);
  if (!target) return;
  const client = s.clients.find((c) => c.id === target.clientId);
  const now = new Date().toISOString();
  const view = { id: uid(), openedAt: now, durationSeconds, device };
  const nextStatus = target.status === "sent" || target.status === "draft" ? "viewed" : target.status;
  const newAlert: AlertItem[] = s.alertPreferences.notifyOnView
    ? [
        {
          id: uid(),
          kind: "view",
          entityType: "proposal",
          entityId: target.id,
          token: target.token,
          titleEn: `Proposal opened on ${device}`,
          titleFr: `Proposition ouverte sur ${device}`,
          detailEn: `${client?.companyName ?? "Client"} viewed ${target.reference}.`,
          detailFr: `${client?.companyName ?? "Client"} a ouvert ${target.reference}.`,
          read: false,
          createdAt: now,
        },
      ]
    : [];
  writeState({
    ...s,
    proposals: s.proposals.map((p) =>
      p.id === target.id ? { ...p, status: nextStatus, views: [...p.views, view] } : p
    ),
    alerts: [...newAlert, ...s.alerts].slice(0, 40),
    activity: [
      {
        id: uid(),
        entityType: "proposal",
        entityId: target.id,
        textEn: `${client?.companyName ?? "Client"} opened ${target.reference} on ${device}`,
        textFr: `${client?.companyName ?? "Client"} a ouvert ${target.reference} sur ${device}`,
        createdAt: now,
      },
      ...s.activity,
    ],
  });
}

export function submitProposalRevision(token: string, note: string) {
  const s = getSnapshot();
  const target = s.proposals.find((p) => p.token === token);
  if (!target || !note.trim()) return;
  const now = new Date().toISOString();
  const newAlert: AlertItem[] = s.alertPreferences.notifyOnRevision
    ? [
        {
          id: uid(),
          kind: "revision",
          entityType: "proposal",
          entityId: target.id,
          token: target.token,
          titleEn: `Client requested a tweak on ${target.reference}`,
          titleFr: `Demande d'ajustement sur ${target.reference}`,
          detailEn: note.trim().slice(0, 120),
          detailFr: note.trim().slice(0, 120),
          read: false,
          createdAt: now,
        },
      ]
    : [];
  writeState({
    ...s,
    proposals: s.proposals.map((p) =>
      p.id === target.id ? { ...p, revisionNote: note.trim() } : p
    ),
    alerts: [...newAlert, ...s.alerts].slice(0, 40),
    activity: [
      {
        id: uid(),
        entityType: "proposal",
        entityId: target.id,
        textEn: `Revision requested on ${target.reference}: "${note.trim().slice(0, 80)}"`,
        textFr: `Demande d'ajustement sur ${target.reference} : « ${note.trim().slice(0, 80)} »`,
        createdAt: now,
      },
      ...s.activity,
    ],
  });
}

export function approveProposal(token: string, tierId: string, approverName: string): Project | null {
  const s = getSnapshot();
  const target = s.proposals.find((p) => p.token === token);
  if (!target) return null;
  if (target.status === "approved") {
    return s.projects.find((pr) => pr.proposalId === target.id) ?? null;
  }
  const tier = target.tiers.find((t) => t.id === tierId) ?? target.tiers[0];
  if (!tier) return null;

  const today = new Date().toISOString().slice(0, 10);
  const projectId = uid();
  const [p1, p2, p3] = s.settings.defaultSplit;
  const allocations = splitMilestones(tier.priceHtCentimes, target.tvaRatePercent, [
    { label: target.locale === "fr" ? `Acompte (${p1}%)` : `Deposit (${p1}%)`, percentage: p1, dueDate: addDaysIso(today, 3) },
    { label: target.locale === "fr" ? `Intermédiaire (${p2}%)` : `Midpoint (${p2}%)`, percentage: p2, dueDate: addDaysIso(today, 21) },
    { label: target.locale === "fr" ? `Solde (${p3}%)` : `Final (${p3}%)`, percentage: p3, dueDate: addDaysIso(today, 42) },
  ]);

  const baseInvNum = s.projects.reduce((acc, pr) => acc + pr.milestones.length, 0);
  const milestones: Milestone[] = allocations.map((a, idx) => ({
    id: uid(),
    token: makeToken("inv"),
    projectId,
    invoiceNumber: nextRef(s.settings.invoicePrefix, baseInvNum + idx + (supabaseOwnerId ? 1 : 14)),
    label: a.label,
    percentage: a.percentage,
    amountHtCentimes: a.amountHtCentimes,
    tvaCentimes: a.tvaCentimes,
    amountTtcCentimes: a.amountTtcCentimes,
    dueDate: a.dueDate,
    status: idx === 0 ? "sent" : "upcoming",
    paidAt: null,
  }));

  const project: Project = {
    id: projectId,
    proposalId: target.id,
    clientId: target.clientId,
    title: target.title,
    currency: target.currency,
    tvaRatePercent: target.tvaRatePercent,
    baseRevenueHtCentimes: tier.priceHtCentimes,
    status: "active",
    startDate: today,
    milestones,
    costs: [],
    changeOrders: [],
  };

  const now = new Date().toISOString();
  const newAlert: AlertItem[] = s.alertPreferences.notifyOnApproval
    ? [
        {
          id: uid(),
          kind: "approval",
          entityType: "proposal",
          entityId: target.id,
          token: target.token,
          titleEn: `Proposal ${target.reference} approved!`,
          titleFr: `Proposition ${target.reference} approuvée !`,
          detailEn: `${approverName.trim() || "Client"} chose ${tier.name} — project & invoices created.`,
          detailFr: `${approverName.trim() || "Client"} a choisi ${tier.name} — projet & factures créés.`,
          read: false,
          createdAt: now,
        },
      ]
    : [];
  writeState({
    ...s,
    proposals: s.proposals.map((p) =>
      p.id === target.id
        ? {
            ...p,
            status: "approved",
            selectedTierId: tier.id,
            approvedByName: approverName.trim() || "Client",
            approvedAt: now,
          }
        : p
    ),
    projects: [project, ...s.projects],
    alerts: [...newAlert, ...s.alerts].slice(0, 40),
    activity: [
      {
        id: uid(),
        entityType: "proposal",
        entityId: target.id,
        textEn: `${approverName.trim() || "Client"} approved ${tier.name} on ${target.reference} — project & ${milestones.length} invoices created`,
        textFr: `${approverName.trim() || "Client"} a approuvé ${tier.name} sur ${target.reference} — projet & ${milestones.length} factures créés`,
        createdAt: now,
      },
      ...s.activity,
    ],
  });

  return project;
}

export function setMilestoneStatus(
  projectId: string,
  milestoneId: string,
  status: Exclude<Milestone["status"], "overdue">
) {
  const s = getSnapshot();
  let invNum = "";
  const now = new Date().toISOString();
  const projects = s.projects.map((p) => {
    if (p.id !== projectId) return p;
    return {
      ...p,
      milestones: p.milestones.map((m) => {
        if (m.id !== milestoneId) return m;
        invNum = m.invoiceNumber;
        return { ...m, status, paidAt: status === "paid" ? now : null };
      }),
    };
  });
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "project",
    entityId: projectId,
    textEn: `Invoice ${invNum} marked ${status}`,
    textFr: `Facture ${invNum} marquée ${status === "paid" ? "payée" : status === "sent" ? "envoyée" : "à venir"}`,
    createdAt: now,
  };
  writeState({ ...s, projects, activity: [act, ...s.activity] });

  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("milestones")
        .update({ status, paid_at: status === "paid" ? now : null })
        .eq("id", milestoneId)
        .eq("owner_id", ownerId);
      assertOk(error);
      await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
    }, "Could not update invoice status.");
  }
}

export function addProjectCost(projectId: string, cost: Omit<ProjectCost, "id" | "projectId">) {
  const s = getSnapshot();
  const entry: ProjectCost = { ...cost, id: uid(), projectId };
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "project",
    entityId: projectId,
    textEn: `Cost added: ${entry.description}`,
    textFr: `Coût ajouté : ${entry.description}`,
    createdAt: new Date().toISOString(),
  };
  writeState({
    ...s,
    projects: s.projects.map((p) => (p.id === projectId ? { ...p, costs: [entry, ...p.costs] } : p)),
    activity: [act, ...s.activity],
  });

  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("project_costs").insert({
        id: entry.id,
        owner_id: ownerId,
        project_id: entry.projectId,
        category: entry.category,
        description: entry.description,
        amount_ht_centimes: entry.amountHtCentimes,
        cost_date: entry.date,
        note: entry.note,
      });
      assertOk(error);
      await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
    }, "Could not save project cost.");
  }
}

export function duplicateProposal(proposalId: string): Proposal | null {
  const s = getSnapshot();
  const source = s.proposals.find((p) => p.id === proposalId);
  if (!source) return null;
  const now = new Date().toISOString();
  const copy: Proposal = {
    ...source,
    id: uid(),
    token: makeToken("p"),
    reference: nextRef("DEV", s.proposals.length + (supabaseOwnerId ? 1 : 14)),
    title: `${source.title} (${source.locale === "fr" ? "Copie" : "Copy"})`,
    status: "draft",
    selectedTierId: null,
    approvedByName: null,
    approvedAt: null,
    revisionNote: null,
    views: [],
    tiers: source.tiers.map((t) => ({ ...t, id: uid() })),
    createdAt: now,
  };
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "proposal",
    entityId: copy.id,
    textEn: `Duplicated ${source.reference} as draft ${copy.reference}`,
    textFr: `${source.reference} dupliqué en brouillon ${copy.reference}`,
    createdAt: now,
  };
  writeState({
    ...s,
    proposals: [copy, ...s.proposals],
    activity: [act, ...s.activity],
  });

  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error: propErr } = await db.from("proposals").insert({
        id: copy.id,
        owner_id: ownerId,
        client_id: copy.clientId,
        token: copy.token,
        reference: copy.reference,
        title: copy.title,
        summary: copy.summary,
        locale: copy.locale,
        currency: copy.currency,
        tva_rate_percent: copy.tvaRatePercent,
        mode: copy.mode,
        valid_until: copy.validUntil,
        status: copy.status,
        created_at: copy.createdAt,
      });
      assertOk(propErr);
      if (copy.tiers.length > 0) {
        const { error: tiersErr } = await db.from("proposal_tiers").insert(
          copy.tiers.map((t, idx) => ({
            id: t.id,
            owner_id: ownerId,
            proposal_id: copy.id,
            name: t.name,
            description: t.description,
            price_ht_centimes: t.priceHtCentimes,
            timeline: t.timeline,
            deliverables: t.deliverables,
            recommended: t.recommended,
            position: idx,
          }))
        );
        assertOk(tiersErr);
      }
      await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
    }, "Could not duplicate proposal.");
  }
  return copy;
}

export function setProposalStatus(proposalId: string, status: Proposal["status"]) {
  const s = getSnapshot();
  writeState({
    ...s,
    proposals: s.proposals.map((p) => (p.id === proposalId ? { ...p, status } : p)),
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("proposals")
        .update({ status })
        .eq("id", proposalId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not update proposal status.");
  }
}

export function deleteProposal(proposalId: string) {
  const s = getSnapshot();
  writeState({
    ...s,
    proposals: s.proposals.filter((p) => p.id !== proposalId),
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("proposals")
        .delete()
        .eq("id", proposalId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not delete proposal.");
  }
}

export function setProjectStatus(projectId: string, status: Project["status"]) {
  const s = getSnapshot();
  const now = new Date().toISOString();
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "project",
    entityId: projectId,
    textEn: `Project status updated to ${status}`,
    textFr: `Statut du projet mis à jour : ${status === "completed" ? "terminé" : status === "paused" ? "en pause" : "actif"}`,
    createdAt: now,
  };
  writeState({
    ...s,
    projects: s.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
    activity: [act, ...s.activity],
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("projects")
        .update({ status })
        .eq("id", projectId)
        .eq("owner_id", ownerId);
      assertOk(error);
      await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
    }, "Could not update project status.");
  }
}

export function deleteProjectCost(projectId: string, costId: string) {
  const s = getSnapshot();
  writeState({
    ...s,
    projects: s.projects.map((p) =>
      p.id === projectId ? { ...p, costs: p.costs.filter((c) => c.id !== costId) } : p
    ),
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("project_costs")
        .delete()
        .eq("id", costId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not delete cost.");
  }
}

export function deleteChangeOrder(projectId: string, changeOrderId: string) {
  const s = getSnapshot();
  writeState({
    ...s,
    projects: s.projects.map((p) =>
      p.id === projectId
        ? { ...p, changeOrders: p.changeOrders.filter((co) => co.id !== changeOrderId) }
        : p
    ),
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("change_orders")
        .delete()
        .eq("id", changeOrderId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not delete change order.");
  }
}

export function billChangeOrder(projectId: string, changeOrderId: string): Milestone | null {
  const s = getSnapshot();
  const project = s.projects.find((p) => p.id === projectId);
  const co = project?.changeOrders.find((x) => x.id === changeOrderId);
  if (!project || !co || co.status === "billed") return null;

  const totalInv = s.projects.reduce((acc, pr) => acc + pr.milestones.length, 0);
  const dueDate = addDaysIso(new Date().toISOString().slice(0, 10), 14);
  const milestone: Milestone = {
    id: uid(),
    token: makeToken("inv"),
    projectId,
    invoiceNumber: nextRef(s.settings.invoicePrefix, totalInv + (supabaseOwnerId ? 1 : 14)),
    label: `Extra — ${co.title}`.slice(0, 80),
    percentage: 100,
    amountHtCentimes: co.priceHtCentimes,
    tvaCentimes: co.tvaCentimes,
    amountTtcCentimes: co.priceTtcCentimes,
    dueDate,
    status: "sent",
    paidAt: null,
  };
  const now = new Date().toISOString();
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "project",
    entityId: projectId,
    textEn: `Change order billed as invoice ${milestone.invoiceNumber}`,
    textFr: `Extra facturé sous le numéro ${milestone.invoiceNumber}`,
    createdAt: now,
  };
  writeState({
    ...s,
    projects: s.projects.map((p) => {
      if (p.id !== projectId) return p;
      return {
        ...p,
        milestones: [...p.milestones, milestone],
        changeOrders: p.changeOrders.map((x) =>
          x.id === changeOrderId ? { ...x, status: "billed" } : x
        ),
      };
    }),
    activity: [act, ...s.activity],
  });

  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error: msErr } = await db.from("milestones").insert({
        id: milestone.id,
        owner_id: ownerId,
        project_id: milestone.projectId,
        token: milestone.token,
        invoice_number: milestone.invoiceNumber,
        label: milestone.label,
        percentage: milestone.percentage,
        amount_ht_centimes: milestone.amountHtCentimes,
        tva_centimes: milestone.tvaCentimes,
        amount_ttc_centimes: milestone.amountTtcCentimes,
        due_date: milestone.dueDate,
        status: milestone.status,
      });
      assertOk(msErr);
      const { error: coErr } = await db
        .from("change_orders")
        .update({ status: "billed" })
        .eq("id", changeOrderId)
        .eq("owner_id", ownerId);
      assertOk(coErr);
      await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
    }, "Could not bill change order.");
  }
  return milestone;
}

export function addChangeOrder(
  projectId: string,
  input: {
    title: string;
    description: string;
    priceHtCentimes: number;
    linkedCostHtCentimes: number;
    date: string;
  }
) {
  const s = getSnapshot();
  const project = s.projects.find((p) => p.id === projectId);
  if (!project) return;
  const tax = computeTaxBreakdown(input.priceHtCentimes, project.tvaRatePercent);
  const co: ChangeOrder = {
    id: uid(),
    projectId,
    title: input.title,
    description: input.description,
    priceHtCentimes: tax.htCentimes,
    tvaCentimes: tax.tvaCentimes,
    priceTtcCentimes: tax.ttcCentimes,
    linkedCostHtCentimes: input.linkedCostHtCentimes,
    status: "approved",
    date: input.date,
  };
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "project",
    entityId: projectId,
    textEn: `Change order added: ${co.title}`,
    textFr: `Extra ajouté : ${co.title}`,
    createdAt: new Date().toISOString(),
  };
  writeState({
    ...s,
    projects: s.projects.map((p) =>
      p.id === projectId ? { ...p, changeOrders: [co, ...p.changeOrders] } : p
    ),
    activity: [act, ...s.activity],
  });

  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("change_orders").insert({
        id: co.id,
        owner_id: ownerId,
        project_id: co.projectId,
        title: co.title,
        description: co.description,
        price_ht_centimes: co.priceHtCentimes,
        tva_centimes: co.tvaCentimes,
        price_ttc_centimes: co.priceTtcCentimes,
        linked_cost_ht_centimes: co.linkedCostHtCentimes,
        status: co.status,
        order_date: co.date,
      });
      assertOk(error);
      await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
    }, "Could not save change order.");
  }
}

// ============================================================================
// Upgrade A: Saved Service & Pricing Templates
// ============================================================================
export function saveTemplate(input: Omit<ServiceTemplate, "id">, existingId?: string): ServiceTemplate {
  const s = getSnapshot();
  const tpl: ServiceTemplate = existingId ? { ...input, id: existingId } : { ...input, id: uid() };
  if (existingId) {
    writeState({
      ...s,
      templates: s.templates.map((t) => (t.id === existingId ? tpl : t)),
    });
  } else {
    writeState({ ...s, templates: [tpl, ...s.templates] });
  }
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("service_templates").upsert({
        id: tpl.id,
        owner_id: ownerId,
        name: tpl.name,
        category: tpl.category,
        mode: tpl.mode,
        summary: tpl.summary,
        tiers_json: tpl.tiers,
      });
      assertOk(error);
    }, "Could not save template.");
  }
  return tpl;
}

export function deleteTemplate(templateId: string) {
  const s = getSnapshot();
  writeState({ ...s, templates: s.templates.filter((t) => t.id !== templateId) });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("service_templates")
        .delete()
        .eq("id", templateId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not delete template.");
  }
}

// ============================================================================
// Upgrade B: Monthly Retainers
// ============================================================================
export function createRetainer(input: Omit<Retainer, "id" | "invoices" | "createdAt">): Retainer {
  const s = getSnapshot();
  const now = new Date().toISOString();
  const ret: Retainer = { ...input, id: uid(), invoices: [], createdAt: now };
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "project",
    entityId: ret.id,
    textEn: `Retainer created: ${ret.title}`,
    textFr: `Abonnement créé : ${ret.title}`,
    createdAt: now,
  };
  writeState({
    ...s,
    retainers: [ret, ...s.retainers],
    activity: [act, ...s.activity],
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("retainers").insert({
        id: ret.id,
        owner_id: ownerId,
        client_id: ret.clientId,
        title: ret.title,
        currency: ret.currency,
        tva_rate_percent: ret.tvaRatePercent,
        monthly_fee_ht_centimes: ret.monthlyFeeHtCentimes,
        monthly_cost_ht_centimes: ret.monthlyCostHtCentimes,
        billing_day: ret.billingDay,
        status: ret.status,
        created_at: ret.createdAt,
      });
      assertOk(error);
      await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
    }, "Could not save retainer.");
  }
  return ret;
}

export function toggleRetainerStatus(retainerId: string) {
  const s = getSnapshot();
  const target = s.retainers.find((r) => r.id === retainerId);
  if (!target) return;
  const nextStatus = target.status === "active" ? "paused" : "active";
  writeState({
    ...s,
    retainers: s.retainers.map((r) => (r.id === retainerId ? { ...r, status: nextStatus } : r)),
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("retainers")
        .update({ status: nextStatus })
        .eq("id", retainerId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not update retainer status.");
  }
}

export function deleteRetainer(retainerId: string) {
  const s = getSnapshot();
  writeState({ ...s, retainers: s.retainers.filter((r) => r.id !== retainerId) });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("retainers")
        .delete()
        .eq("id", retainerId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not delete retainer.");
  }
}

export function generateRetainerInvoice(retainerId: string, monthLabel: string): RetainerInvoice | null {
  const s = getSnapshot();
  const ret = s.retainers.find((r) => r.id === retainerId);
  if (!ret) return null;
  if (ret.invoices.some((inv) => inv.monthLabel === monthLabel)) return null;

  const tax = computeTaxBreakdown(ret.monthlyFeeHtCentimes, ret.tvaRatePercent);
  const seq = s.retainers.reduce((acc, r) => acc + r.invoices.length, supabaseOwnerId ? 0 : 120) + 1;
  const dueDate = `${monthLabel}-${String(Math.min(28, Math.max(1, ret.billingDay))).padStart(2, "0")}`;
  const invoice: RetainerInvoice = {
    id: uid(),
    token: makeToken("abo"),
    invoiceNumber: nextRef("ABO", seq),
    monthLabel,
    amountHtCentimes: tax.htCentimes,
    tvaCentimes: tax.tvaCentimes,
    amountTtcCentimes: tax.ttcCentimes,
    dueDate,
    status: "sent",
    paidAt: null,
  };
  const now = new Date().toISOString();
  const client = s.clients.find((c) => c.id === ret.clientId);
  const newAlert: AlertItem[] = s.alertPreferences.notifyOnRetainer
    ? [
        {
          id: uid(),
          kind: "retainer",
          entityType: "retainer",
          entityId: ret.id,
          titleEn: `Retainer invoice ${invoice.invoiceNumber} generated`,
          titleFr: `Facture d'abonnement ${invoice.invoiceNumber} générée`,
          detailEn: `${client?.companyName ?? "Client"} — ${monthLabel}.`,
          detailFr: `${client?.companyName ?? "Client"} — ${monthLabel}.`,
          read: false,
          createdAt: now,
        },
      ]
    : [];
  const act: WorkspaceState["activity"][number] = {
    id: uid(),
    entityType: "project",
    entityId: retainerId,
    textEn: `Retainer invoice ${invoice.invoiceNumber} generated (${monthLabel})`,
    textFr: `Facture abonnement ${invoice.invoiceNumber} générée (${monthLabel})`,
    createdAt: now,
  };

  writeState({
    ...s,
    retainers: s.retainers.map((r) =>
      r.id === retainerId ? { ...r, invoices: [invoice, ...r.invoices] } : r
    ),
    alerts: [...newAlert, ...s.alerts].slice(0, 40),
    activity: [act, ...s.activity],
  });

  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("retainer_invoices").insert({
        id: invoice.id,
        owner_id: ownerId,
        retainer_id: retainerId,
        token: invoice.token,
        invoice_number: invoice.invoiceNumber,
        month_label: invoice.monthLabel,
        amount_ht_centimes: invoice.amountHtCentimes,
        tva_centimes: invoice.tvaCentimes,
        amount_ttc_centimes: invoice.amountTtcCentimes,
        due_date: invoice.dueDate,
        status: invoice.status,
      });
      assertOk(error);
      if (newAlert[0]) {
        await db.from("alerts").insert({
          id: newAlert[0].id,
          owner_id: ownerId,
          kind: newAlert[0].kind,
          entity_type: newAlert[0].entityType,
          entity_id: newAlert[0].entityId,
          title_en: newAlert[0].titleEn,
          title_fr: newAlert[0].titleFr,
          detail_en: newAlert[0].detailEn,
          detail_fr: newAlert[0].detailFr,
          is_read: false,
          created_at: newAlert[0].createdAt,
        });
      }
      await db.from("activity_logs").insert({
        id: act.id,
        owner_id: ownerId,
        entity_type: act.entityType,
        entity_id: act.entityId,
        text_en: act.textEn,
        text_fr: act.textFr,
        created_at: act.createdAt,
      });
    }, "Could not save retainer invoice.");
  }
  return invoice;
}

export function setRetainerInvoiceStatus(
  retainerId: string,
  invoiceId: string,
  status: Exclude<RetainerInvoice["status"], "overdue">
) {
  const s = getSnapshot();
  const now = new Date().toISOString();
  writeState({
    ...s,
    retainers: s.retainers.map((r) =>
      r.id === retainerId
        ? {
            ...r,
            invoices: r.invoices.map((inv) =>
              inv.id === invoiceId
                ? { ...inv, status, paidAt: status === "paid" ? now : null }
                : inv
            ),
          }
        : r
    ),
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("retainer_invoices")
        .update({ status, paid_at: status === "paid" ? now : null })
        .eq("id", invoiceId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not update retainer invoice status.");
  }
}

// ============================================================================
// Upgrade C: Instant Open & Approval Alerts
// ============================================================================
export function markAlertRead(alertId: string) {
  const s = getSnapshot();
  writeState({
    ...s,
    alerts: s.alerts.map((a) => (a.id === alertId ? { ...a, read: true } : a)),
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("alerts")
        .update({ is_read: true })
        .eq("id", alertId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not mark alert read.");
  }
}

export function markAllAlertsRead() {
  const s = getSnapshot();
  writeState({ ...s, alerts: s.alerts.map((a) => ({ ...a, read: true })) });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("alerts")
        .update({ is_read: true })
        .eq("owner_id", ownerId)
        .eq("is_read", false);
      assertOk(error);
    }, "Could not mark alerts read.");
  }
}

export function updateAlertPreferences(patch: Partial<AlertPreferences>) {
  const s = getSnapshot();
  const next = { ...s.alertPreferences, ...patch };
  writeState({ ...s, alertPreferences: next });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("alert_preferences").upsert(
        {
          owner_id: ownerId,
          notify_on_view: next.notifyOnView,
          notify_on_approval: next.notifyOnApproval,
          notify_on_revision: next.notifyOnRevision,
          notify_on_retainer: next.notifyOnRetainer,
          digest_email: next.digestEmail,
        },
        { onConflict: "owner_id" }
      );
      assertOk(error);
    }, "Could not save alert preferences.");
  }
}

// ============================================================================
// Upgrade D: Team Access & Role Preview
// ============================================================================
export function addTeamMember(input: { name: string; email: string; role: TeamRole }) {
  const s = getSnapshot();
  const nowIso = new Date().toISOString();
  const member: TeamMember = {
    id: uid(),
    name: input.name.trim(),
    email: input.email.trim(),
    role: input.role,
    status: "invited",
    addedAt: nowIso.slice(0, 10),
  };
  writeState({ ...s, team: [...s.team, member] });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db.from("team_members").insert({
        id: member.id,
        owner_id: ownerId,
        name: member.name,
        email: member.email,
        role: member.role,
        status: member.status,
        created_at: nowIso,
      });
      if (error) {
        // Revert optimistic row on unique-email conflict or error.
        const cur = getSnapshot();
        writeState({ ...cur, team: cur.team.filter((m) => m.id !== member.id) });
        throw new Error(error.message);
      }
    }, "Could not add team member (email may already exist).");
  }
  return member;
}

export function updateTeamMemberRole(memberId: string, role: TeamRole) {
  const s = getSnapshot();
  writeState({
    ...s,
    team: s.team.map((m) => (m.id === memberId ? { ...m, role } : m)),
  });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("team_members")
        .update({ role })
        .eq("id", memberId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not update member role.");
  }
}

export function removeTeamMember(memberId: string) {
  const s = getSnapshot();
  writeState({ ...s, team: s.team.filter((m) => m.id !== memberId) });
  const ownerId = supabaseOwnerId;
  const db = getDb();
  if (ownerId && db) {
    runDb(async () => {
      const { error } = await db
        .from("team_members")
        .delete()
        .eq("id", memberId)
        .eq("owner_id", ownerId);
      assertOk(error);
    }, "Could not remove team member.");
  }
}

export function setActiveRole(role: TeamRole) {
  const s = getSnapshot();
  writeState({ ...s, activeRole: role });
}
