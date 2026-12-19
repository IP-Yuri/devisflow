"use client";

import { useSyncExternalStore } from "react";
import { createInitialWorkspaceState } from "@/lib/demo-data";
import { computeTaxBreakdown, splitMilestones } from "@/lib/finance";
import type {
  ChangeOrder,
  Client,
  Milestone,
  Project,
  ProjectCost,
  Proposal,
  StudioSettings,
  WorkspaceState,
} from "@/lib/types";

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
    const parsed = JSON.parse(raw) as WorkspaceState;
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
  writeState({
    ...s,
    proposals: s.proposals.map((p) =>
      p.id === target.id ? { ...p, status: nextStatus, views: [...p.views, view] } : p
    ),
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
  writeState({
    ...s,
    proposals: s.proposals.map((p) =>
      p.id === target.id ? { ...p, revisionNote: note.trim() } : p
    ),
    activity: [
      {
        id: uid("act"),
        entityType: "proposal",
        entityId: target.id,
        textEn: `Revision requested on ${target.reference}: "${note.trim().slice(0, 80)}"`,
        textFr: `Demande d'ajustement sur ${target.reference} : « ${note.trim().slice(0, 80)} »`,
        createdAt: new Date().toISOString(),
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
