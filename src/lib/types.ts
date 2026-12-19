import type { Locale } from "@/lib/i18n";

export type CurrencyCode = "MAD" | "EUR" | "USD";

export type MarginHealth = "healthy" | "watch" | "risk";

export type ProposalMode = "tiered" | "fixed";

export type ProposalStatus = "draft" | "sent" | "viewed" | "approved" | "declined";

export type MilestoneStatus = "upcoming" | "sent" | "paid" | "overdue";

export type CostCategory =
  | "subcontractor"
  | "supplier"
  | "ads"
  | "software"
  | "extra_scope"
  | "other";

export type ChangeOrderStatus = "proposed" | "approved" | "billed";

export type StudioSettings = {
  studioName: string;
  email: string;
  phone: string;
  address: string;
  ice: string;
  ifNumber: string;
  rc: string;
  patente: string;
  currency: CurrencyCode;
  defaultLocale: Locale;
  tvaRatePercent: number;
  greenMarginThreshold: number;
  amberMarginThreshold: number;
  defaultSplit: [number, number, number];
  invoicePrefix: string;
  bankInstructions: string;
};

export type Client = {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  preferredLocale: Locale;
  address: string;
  ice: string;
  ifNumber: string;
  rc: string;
  notes: string;
  createdAt: string;
};

export type ProposalTier = {
  id: string;
  name: string;
  description: string;
  priceHtCentimes: number;
  timeline: string;
  deliverables: string[];
  recommended: boolean;
};

export type ProposalViewEvent = {
  id: string;
  openedAt: string;
  durationSeconds: number;
  device: "mobile" | "desktop";
};

export type Proposal = {
  id: string;
  token: string;
  reference: string;
  clientId: string;
  title: string;
  summary: string;
  locale: Locale;
  currency: CurrencyCode;
  tvaRatePercent: number;
  mode: ProposalMode;
  validUntil: string;
  status: ProposalStatus;
  tiers: ProposalTier[];
  selectedTierId: string | null;
  approvedByName: string | null;
  approvedAt: string | null;
  revisionNote: string | null;
  views: ProposalViewEvent[];
  createdAt: string;
};

export type Milestone = {
  id: string;
  token: string;
  projectId: string;
  invoiceNumber: string;
  label: string;
  percentage: number;
  amountHtCentimes: number;
  tvaCentimes: number;
  amountTtcCentimes: number;
  dueDate: string;
  status: Exclude<MilestoneStatus, "overdue">;
  paidAt: string | null;
};

export type ProjectCost = {
  id: string;
  projectId: string;
  category: CostCategory;
  description: string;
  amountHtCentimes: number;
  date: string;
  note: string;
};

export type ChangeOrder = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  priceHtCentimes: number;
  tvaCentimes: number;
  priceTtcCentimes: number;
  linkedCostHtCentimes: number;
  status: ChangeOrderStatus;
  date: string;
};

export type ActivityItem = {
  id: string;
  entityType: "proposal" | "project";
  entityId: string;
  textEn: string;
  textFr: string;
  createdAt: string;
};

export type Project = {
  id: string;
  proposalId: string | null;
  clientId: string;
  title: string;
  currency: CurrencyCode;
  tvaRatePercent: number;
  baseRevenueHtCentimes: number;
  status: "active" | "completed" | "paused";
  startDate: string;
  milestones: Milestone[];
  costs: ProjectCost[];
  changeOrders: ChangeOrder[];
};

export type WorkspaceState = {
  settings: StudioSettings;
  clients: Client[];
  proposals: Proposal[];
  projects: Project[];
  activity: ActivityItem[];
};
