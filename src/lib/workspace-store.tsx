"use client";

import { useSyncExternalStore } from "react";
import { createInitialWorkspaceState } from "@/lib/demo-data";
import { computeTaxBreakdown, splitMilestones } from "@/lib/finance";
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
import {
  createDefaultAlertPreferences,
  createDefaultAlerts,
  createDefaultRetainers,
  createDefaultTeam,
  createDefaultTemplates,
} from "@/lib/upgrades-seed";

const STORAGE_KEY = "devisflow_demo_workspace_v1";
const listeners = new Set<() => void>();
const FALLBACK_STATE: WorkspaceState = createInitialWorkspaceState();
let cachedRaw: string | null = null;
let cachedParsed: WorkspaceState = FALLBACK_STATE;

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeToken(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): WorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return FALLBACK_STATE;
    if (raw === cachedRaw) return cachedParsed;
    const rawParsed = JSON.parse(raw) as Partial<WorkspaceState>;
    const parsed: WorkspaceState = {
      ...(FALLBACK_STATE),
      ...rawParsed,
      templates: rawParsed.templates ?? createDefaultTemplates(),
      retainers: rawParsed.retainers ?? createDefaultRetainers(),
      alerts: rawParsed.alerts ?? createDefaultAlerts(),
      alertPreferences: rawParsed.alertPreferences ?? createDefaultAlertPreferences(),
      team: rawParsed.team ?? createDefaultTeam(),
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
  return FALLBACK_STATE;
}

function writeState(next: WorkspaceState) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedParsed = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn());
}

export function useWorkspace() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function resetDemoWorkspace() {
  writeState(createInitialWorkspaceState());
}

export function updateStudioSettings(patch: Partial<StudioSettings>) {
  const s = getSnapshot();
  writeState({ ...s, settings: { ...s.settings, ...patch } });
}

export function saveClient(input: Omit<Client, "id" | "createdAt">, existingId?: string): Client {
  const s = getSnapshot();
  if (existingId) {
    let updated: Client | null = null;
    const clients = s.clients.map((c) => {
      if (c.id !== existingId) return c;
      updated = { ...c, ...input };
      return updated;
    });
    writeState({ ...s, clients });
    return updated ?? { ...input, id: existingId, createdAt: new Date().toISOString() };
  }
  const client: Client = { ...input, id: uid("cli"), createdAt: new Date().toISOString() };
  writeState({ ...s, clients: [client, ...s.clients] });
  return client;
}

export function createProposal(
  input: Omit<Proposal, "id" | "token" | "reference" | "status" | "selectedTierId" | "approvedByName" | "approvedAt" | "revisionNote" | "views" | "createdAt">
): Proposal {
  const s = getSnapshot();
  const nextNum = s.proposals.length + 14;
  const proposal: Proposal = {
    ...input,
    id: uid("prop"),
    token: makeToken("p"),
    reference: `DEV-2026-0${nextNum}`,
    status: "sent",
    selectedTierId: null,
    approvedByName: null,
    approvedAt: null,
    revisionNote: null,
    views: [],
    createdAt: new Date().toISOString(),
  };
  writeState({
    ...s,
    proposals: [proposal, ...s.proposals],
    activity: [
      {
        id: uid("act"),
        entityType: "proposal",
        entityId: proposal.id,
        textEn: `Created proposal ${proposal.reference}: ${proposal.title}`,
        textFr: `Proposition créée ${proposal.reference} : ${proposal.title}`,
        createdAt: new Date().toISOString(),
      },
      ...s.activity,
    ],
  });
  return proposal;
}

export function recordProposalView(token: string, device: "mobile" | "desktop", durationSeconds = 45) {
  const s = getSnapshot();
  const target = s.proposals.find((p) => p.token === token);
  if (!target) return;
  const client = s.clients.find((c) => c.id === target.clientId);
  const view = {
    id: uid("view"),
    openedAt: new Date().toISOString(),
    durationSeconds,
    device,
  };
  const nextStatus = target.status === "sent" || target.status === "draft" ? "viewed" : target.status;
  const newAlert: AlertItem[] = s.alertPreferences.notifyOnView
    ? [
        {
          id: uid("al"),
          kind: "view",
          entityType: "proposal",
          entityId: target.id,
          token: target.token,
          titleEn: `Proposal opened on ${device}`,
          titleFr: `Proposition ouverte sur ${device}`,
          detailEn: `${client?.companyName ?? "Client"} viewed ${target.reference}.`,
          detailFr: `${client?.companyName ?? "Client"} a ouvert ${target.reference}.`,
          read: false,
          createdAt: view.openedAt,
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
        id: uid("act"),
        entityType: "proposal",
        entityId: target.id,
        textEn: `${client?.companyName ?? "Client"} opened ${target.reference} on ${device}`,
        textFr: `${client?.companyName ?? "Client"} a ouvert ${target.reference} sur ${device}`,
        createdAt: view.openedAt,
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
          id: uid("al"),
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
        id: uid("act"),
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
  const projectId = uid("proj");
  const [p1, p2, p3] = s.settings.defaultSplit;
  const allocations = splitMilestones(tier.priceHtCentimes, target.tvaRatePercent, [
    { label: target.locale === "fr" ? `Acompte (${p1}%)` : `Deposit (${p1}%)`, percentage: p1, dueDate: addDaysIso(today, 3) },
    { label: target.locale === "fr" ? `Intermédiaire (${p2}%)` : `Midpoint (${p2}%)`, percentage: p2, dueDate: addDaysIso(today, 21) },
    { label: target.locale === "fr" ? `Solde (${p3}%)` : `Final (${p3}%)`, percentage: p3, dueDate: addDaysIso(today, 42) },
  ]);

  const baseInvNum = s.projects.reduce((acc, pr) => acc + pr.milestones.length, 13);
  const milestones: Milestone[] = allocations.map((a, idx) => ({
    id: uid("ms"),
    token: makeToken("inv"),
    projectId,
    invoiceNumber: `${s.settings.invoicePrefix}-2026-0${baseInvNum + idx + 1}`,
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
          id: uid("al"),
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
        id: uid("act"),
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
  writeState({
    ...s,
    projects,
    activity: [
      {
        id: uid("act"),
        entityType: "project",
        entityId: projectId,
        textEn: `Invoice ${invNum} marked ${status}`,
        textFr: `Facture ${invNum} marquée ${status === "paid" ? "payée" : status === "sent" ? "envoyée" : "à venir"}`,
        createdAt: now,
      },
      ...s.activity,
    ],
  });
}

export function addProjectCost(projectId: string, cost: Omit<ProjectCost, "id" | "projectId">) {
  const s = getSnapshot();
  const entry: ProjectCost = { ...cost, id: uid("cost"), projectId };
  writeState({
    ...s,
    projects: s.projects.map((p) => (p.id === projectId ? { ...p, costs: [entry, ...p.costs] } : p)),
    activity: [
      {
        id: uid("act"),
        entityType: "project",
        entityId: projectId,
        textEn: `Cost added: ${entry.description}`,
        textFr: `Coût ajouté : ${entry.description}`,
        createdAt: new Date().toISOString(),
      },
      ...s.activity,
    ],
  });
}

export function deleteClient(clientId: string): { ok: boolean; reason?: "in_use" } {
  const s = getSnapshot();
  const hasProposal = s.proposals.some((p) => p.clientId === clientId);
  const hasProject = s.projects.some((p) => p.clientId === clientId);
  if (hasProposal || hasProject) {
    return { ok: false, reason: "in_use" };
  }
  writeState({ ...s, clients: s.clients.filter((c) => c.id !== clientId) });
  return { ok: true };
}

export function duplicateProposal(proposalId: string): Proposal | null {
  const s = getSnapshot();
  const source = s.proposals.find((p) => p.id === proposalId);
  if (!source) return null;
  const nextNum = s.proposals.length + 14;
  const copy: Proposal = {
    ...source,
    id: uid("prop"),
    token: makeToken("p"),
    reference: `DEV-2026-0${nextNum}`,
    title: `${source.title} (${source.locale === "fr" ? "Copie" : "Copy"})`,
    status: "draft",
    selectedTierId: null,
    approvedByName: null,
    approvedAt: null,
    revisionNote: null,
    views: [],
    tiers: source.tiers.map((t) => ({ ...t, id: uid("tier") })),
    createdAt: new Date().toISOString(),
  };
  writeState({
    ...s,
    proposals: [copy, ...s.proposals],
    activity: [
      {
        id: uid("act"),
        entityType: "proposal",
        entityId: copy.id,
        textEn: `Duplicated ${source.reference} as draft ${copy.reference}`,
        textFr: `${source.reference} dupliqué en brouillon ${copy.reference}`,
        createdAt: copy.createdAt,
      },
      ...s.activity,
    ],
  });
  return copy;
}

export function setProposalStatus(proposalId: string, status: Proposal["status"]) {
  const s = getSnapshot();
  writeState({
    ...s,
    proposals: s.proposals.map((p) => (p.id === proposalId ? { ...p, status } : p)),
  });
}

export function deleteProposal(proposalId: string) {
  const s = getSnapshot();
  writeState({
    ...s,
    proposals: s.proposals.filter((p) => p.id !== proposalId),
  });
}

export function setProjectStatus(projectId: string, status: Project["status"]) {
  const s = getSnapshot();
  const now = new Date().toISOString();
  writeState({
    ...s,
    projects: s.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
    activity: [
      {
        id: uid("act"),
        entityType: "project",
        entityId: projectId,
        textEn: `Project status updated to ${status}`,
        textFr: `Statut du projet mis à jour : ${status === "completed" ? "terminé" : status === "paused" ? "en pause" : "actif"}`,
        createdAt: now,
      },
      ...s.activity,
    ],
  });
}

export function deleteProjectCost(projectId: string, costId: string) {
  const s = getSnapshot();
  writeState({
    ...s,
    projects: s.projects.map((p) =>
      p.id === projectId ? { ...p, costs: p.costs.filter((c) => c.id !== costId) } : p
    ),
  });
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
}

export function billChangeOrder(projectId: string, changeOrderId: string): Milestone | null {
  const s = getSnapshot();
  const project = s.projects.find((p) => p.id === projectId);
  const co = project?.changeOrders.find((x) => x.id === changeOrderId);
  if (!project || !co || co.status === "billed") return null;

  const totalInv = s.projects.reduce((acc, pr) => acc + pr.milestones.length, 13);
  const dueDate = addDaysIso(new Date().toISOString().slice(0, 10), 14);
  const milestone: Milestone = {
    id: uid("ms"),
    token: makeToken("inv"),
    projectId,
    invoiceNumber: `${s.settings.invoicePrefix}-2026-0${totalInv + 1}`,
    label: `Extra — ${co.title}`,
    percentage: 100,
    amountHtCentimes: co.priceHtCentimes,
    tvaCentimes: co.tvaCentimes,
    amountTtcCentimes: co.priceTtcCentimes,
    dueDate,
    status: "sent",
    paidAt: null,
  };
  const now = new Date().toISOString();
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
    activity: [
      {
        id: uid("act"),
        entityType: "project",
        entityId: projectId,
        textEn: `Change order billed as invoice ${milestone.invoiceNumber}`,
        textFr: `Extra facturé sous le numéro ${milestone.invoiceNumber}`,
        createdAt: now,
      },
      ...s.activity,
    ],
  });
  return milestone;
}

export function addChangeOrder(
  projectId: string,
  input: { title: string; description: string; priceHtCentimes: number; linkedCostHtCentimes: number; date: string }
) {
  const s = getSnapshot();
  const project = s.projects.find((p) => p.id === projectId);
  if (!project) return;
  const tax = computeTaxBreakdown(input.priceHtCentimes, project.tvaRatePercent);
  const co: ChangeOrder = {
    id: uid("co"),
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
  writeState({
    ...s,
    projects: s.projects.map((p) => (p.id === projectId ? { ...p, changeOrders: [co, ...p.changeOrders] } : p)),
    activity: [
      {
        id: uid("act"),
        entityType: "project",
        entityId: projectId,
        textEn: `Change order added: ${co.title}`,
        textFr: `Extra ajouté : ${co.title}`,
        createdAt: new Date().toISOString(),
      },
      ...s.activity,
    ],
  });
}

// ============================================================================
// Upgrade A: Saved Service & Pricing Templates
// ============================================================================
export function saveTemplate(input: Omit<ServiceTemplate, "id">, existingId?: string): ServiceTemplate {
  const s = getSnapshot();
  if (existingId) {
    const updated: ServiceTemplate = { ...input, id: existingId };
    writeState({
      ...s,
      templates: s.templates.map((t) => (t.id === existingId ? updated : t)),
    });
    return updated;
  }
  const tpl: ServiceTemplate = { ...input, id: uid("tpl") };
  writeState({ ...s, templates: [tpl, ...s.templates] });
  return tpl;
}

export function deleteTemplate(templateId: string) {
  const s = getSnapshot();
  writeState({ ...s, templates: s.templates.filter((t) => t.id !== templateId) });
}

// ============================================================================
// Upgrade B: Monthly Retainers
// ============================================================================
export function createRetainer(
  input: Omit<Retainer, "id" | "invoices" | "createdAt">
): Retainer {
  const s = getSnapshot();
  const ret: Retainer = {
    ...input,
    id: uid("ret"),
    invoices: [],
    createdAt: new Date().toISOString(),
  };
  writeState({
    ...s,
    retainers: [ret, ...s.retainers],
    activity: [
      {
        id: uid("act"),
        entityType: "project",
        entityId: ret.id,
        textEn: `Retainer created: ${ret.title}`,
        textFr: `Abonnement créé : ${ret.title}`,
        createdAt: ret.createdAt,
      },
      ...s.activity,
    ],
  });
  return ret;
}

export function toggleRetainerStatus(retainerId: string) {
  const s = getSnapshot();
  writeState({
    ...s,
    retainers: s.retainers.map((r) =>
      r.id === retainerId
        ? { ...r, status: r.status === "active" ? "paused" : "active" }
        : r
    ),
  });
}

export function deleteRetainer(retainerId: string) {
  const s = getSnapshot();
  writeState({ ...s, retainers: s.retainers.filter((r) => r.id !== retainerId) });
}

export function generateRetainerInvoice(retainerId: string, monthLabel: string): RetainerInvoice | null {
  const s = getSnapshot();
  const ret = s.retainers.find((r) => r.id === retainerId);
  if (!ret) return null;
  if (ret.invoices.some((inv) => inv.monthLabel === monthLabel)) return null;

  const tax = computeTaxBreakdown(ret.monthlyFeeHtCentimes, ret.tvaRatePercent);
  const seq = s.retainers.reduce((acc, r) => acc + r.invoices.length, 120) + 1;
  const dueDate = `${monthLabel}-${String(Math.min(28, Math.max(1, ret.billingDay))).padStart(2, "0")}`;
  const invoice: RetainerInvoice = {
    id: uid("ri"),
    token: makeToken("abo"),
    invoiceNumber: `ABO-2026-${seq}`,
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
          id: uid("al"),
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

  writeState({
    ...s,
    retainers: s.retainers.map((r) =>
      r.id === retainerId ? { ...r, invoices: [invoice, ...r.invoices] } : r
    ),
    alerts: [...newAlert, ...s.alerts].slice(0, 40),
    activity: [
      {
        id: uid("act"),
        entityType: "project",
        entityId: retainerId,
        textEn: `Retainer invoice ${invoice.invoiceNumber} generated (${monthLabel})`,
        textFr: `Facture abonnement ${invoice.invoiceNumber} générée (${monthLabel})`,
        createdAt: now,
      },
      ...s.activity,
    ],
  });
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
}

export function markAllAlertsRead() {
  const s = getSnapshot();
  writeState({ ...s, alerts: s.alerts.map((a) => ({ ...a, read: true })) });
}

export function updateAlertPreferences(patch: Partial<AlertPreferences>) {
  const s = getSnapshot();
  writeState({ ...s, alertPreferences: { ...s.alertPreferences, ...patch } });
}

// ============================================================================
// Upgrade D: Team Access & Role Preview
// ============================================================================
export function addTeamMember(input: { name: string; email: string; role: TeamRole }) {
  const s = getSnapshot();
  const member: TeamMember = {
    id: uid("tm"),
    name: input.name.trim(),
    email: input.email.trim(),
    role: input.role,
    status: "invited",
    addedAt: new Date().toISOString().slice(0, 10),
  };
  writeState({ ...s, team: [...s.team, member] });
  return member;
}

export function updateTeamMemberRole(memberId: string, role: TeamRole) {
  const s = getSnapshot();
  writeState({
    ...s,
    team: s.team.map((m) => (m.id === memberId ? { ...m, role } : m)),
  });
}

export function removeTeamMember(memberId: string) {
  const s = getSnapshot();
  writeState({ ...s, team: s.team.filter((m) => m.id !== memberId) });
}

export function setActiveRole(role: TeamRole) {
  const s = getSnapshot();
  writeState({ ...s, activeRole: role });
}
