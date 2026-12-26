"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquare,
  Plus,
  Receipt,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarginBadge, MilestoneStatusBadge } from "@/components/status-badge";
import {
  buildReminderMessage,
  computeProjectFinancials,
  computeTaxBreakdown,
  effectiveMilestoneStatus,
  formatCurrency,
  toCentimes,
} from "@/lib/finance";
import { DEMO_TODAY } from "@/lib/demo-data";
import {
  addChangeOrder,
  addProjectCost,
  billChangeOrder,
  deleteChangeOrder,
  deleteProjectCost,
  setMilestoneStatus,
  setProjectStatus,
} from "@/lib/workspace-store";
import type { Locale } from "@/lib/i18n";
import type { CostCategory, Project, WorkspaceState } from "@/lib/types";
import { cn } from "@/lib/utils";

const categoryLabels: Record<CostCategory, Record<Locale, string>> = {
  subcontractor: { en: "Subcontractor", fr: "Sous-traitant" },
  supplier: { en: "Supplier", fr: "Fournisseur" },
  ads: { en: "Ads / Media", fr: "Pub / Média" },
  software: { en: "Software", fr: "Logiciel" },
  extra_scope: { en: "Extra scope", fr: "Hors périmètre" },
  other: { en: "Other", fr: "Autre" },
};

export function DemoProjectsTab({
  state,
  locale,
  selectedProjectId,
  onSelectProject,
  canViewProfit = true,
}: {
  state: WorkspaceState;
  locale: Locale;
  selectedProjectId: string | null;
  onSelectProject: (id: string | null) => void;
  canViewProfit?: boolean;
}) {
  const isFr = locale === "fr";
  const [statusFilter, setStatusFilter] = useState<"all" | Project["status"]>("all");
  const selected = state.projects.find((p) => p.id === selectedProjectId) ?? null;

  if (selected) {
    return (
      <ProjectDetailView
        project={selected}
        state={state}
        locale={locale}
        onBack={() => onSelectProject(null)}
        canViewProfit={canViewProfit}
      />
    );
  }

  const visibleProjects = state.projects.filter(
    (p) => statusFilter === "all" || p.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {isFr ? "Projets, Facturation & Marges" : "Projects, Invoices & Margins"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isFr
              ? "Ouvrez un projet pour gérer les échéances, envoyer une relance, ajouter un coût ou facturer un Extra."
              : "Open any project to manage milestones, copy reminders, log costs, or bill a Change Order."}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", isFr ? "Tous" : "All"],
              ["active", isFr ? "Actifs" : "Active"],
              ["completed", isFr ? "Terminés" : "Completed"],
              ["paused", isFr ? "En pause" : "Paused"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={cn(
                "rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors",
                statusFilter === key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleProjects.length === 0 ? (
        <div className="rounded-sm border border-dashed border-border px-6 py-14 text-center text-sm text-muted-foreground">
          {state.projects.length === 0
            ? isFr
              ? "Aucun projet pour l'instant — créez et approuvez un devis pour lancer votre premier projet."
              : "No projects yet — create and approve a proposal to launch your first live project."
            : isFr
              ? "Aucun projet dans ce filtre pour l'instant."
              : "No projects match this filter yet."}
        </div>
      ) : (
      <div className="grid gap-4 md:grid-cols-2">
        {visibleProjects.map((project) => {
          const client = state.clients.find((c) => c.id === project.clientId);
          const fin = computeProjectFinancials(
            project,
            {
              green: state.settings.greenMarginThreshold,
              amber: state.settings.amberMarginThreshold,
            },
            DEMO_TODAY
          );
          const collectedPct =
            fin.revenueTtcCentimes > 0
              ? Math.min(100, Math.round((fin.collectedTtcCentimes / fin.revenueTtcCentimes) * 100))
              : 0;

          return (
            <button
              key={project.id}
              type="button"
              onClick={() => onSelectProject(project.id)}
              className="flex flex-col rounded-sm border border-border bg-card p-5 text-left transition-colors hover:border-foreground/50"
            >
              <div className="flex w-full items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{project.title}</p>
                  <p className="text-xs text-muted-foreground">{client?.companyName ?? "—"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                    {project.status === "active"
                      ? isFr
                        ? "Actif"
                        : "Active"
                      : project.status === "completed"
                        ? isFr
                          ? "Terminé"
                          : "Completed"
                        : isFr
                          ? "En pause"
                          : "Paused"}
                  </span>
                  {canViewProfit && (
                    <MarginBadge health={fin.health} marginPercent={fin.marginPercent} locale={locale} />
                  )}
                </div>
              </div>

              <div className={cn("mt-5 grid w-full gap-2 border-y border-border/70 py-3 text-xs", canViewProfit ? "grid-cols-3" : "grid-cols-1")}>
                <div>
                  <p className="text-[10px] uppercase text-muted-foreground">{isFr ? "Revenu HT" : "Revenue HT"}</p>
                  <p className="mt-0.5 font-semibold tabular-nums">
                    {formatCurrency(fin.revenueHtCentimes, project.currency, locale)}
                  </p>
                </div>
                {canViewProfit && (
                  <>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">{isFr ? "Coûts" : "Costs"}</p>
                      <p className="mt-0.5 font-semibold tabular-nums">
                        {formatCurrency(fin.totalCostsHtCentimes, project.currency, locale)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase text-muted-foreground">{isFr ? "Bénéfice HT" : "Profit HT"}</p>
                      <p className="mt-0.5 font-semibold tabular-nums">
                        {formatCurrency(fin.netProfitHtCentimes, project.currency, locale)}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-4 w-full space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{isFr ? "Encaissé TTC" : "Collected TTC"}</span>
                  <span className="tabular-nums font-medium text-foreground">
                    {collectedPct}% ({formatCurrency(fin.collectedTtcCentimes, project.currency, locale)})
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-primary transition-all" style={{ width: `${collectedPct}%` }} />
                </div>
                {fin.overdueTtcCentimes > 0 && (
                  <p className="text-[11px] font-medium text-rose-700">
                    {isFr
                      ? `${formatCurrency(fin.overdueTtcCentimes, project.currency, locale)} TTC en retard`
                      : `${formatCurrency(fin.overdueTtcCentimes, project.currency, locale)} TTC overdue`}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
      )}
    </div>
  );
}

function ProjectDetailView({
  project,
  state,
  locale,
  onBack,
  canViewProfit = true,
}: {
  project: Project;
  state: WorkspaceState;
  locale: Locale;
  onBack: () => void;
  canViewProfit?: boolean;
}) {
  const isFr = locale === "fr";
  const client = state.clients.find((c) => c.id === project.clientId);
  const [subTab, setSubTab] = useState<"milestones" | "profit" | "activity">("milestones");

  // Cost form state
  const [costCat, setCostCat] = useState<CostCategory>("subcontractor");
  const [costDesc, setCostDesc] = useState("");
  const [costAmt, setCostAmt] = useState("");

  // Change Order form state
  const [coTitle, setCoTitle] = useState("");
  const [coDesc, setCoDesc] = useState("");
  const [coPrice, setCoPrice] = useState("");
  const [coCost, setCoCost] = useState("0");

  const fin = computeProjectFinancials(
    project,
    {
      green: state.settings.greenMarginThreshold,
      amber: state.settings.amberMarginThreshold,
    },
    DEMO_TODAY
  );

  const projectActivity = state.activity.filter(
    (a) => a.entityId === project.id || a.entityId === project.proposalId
  );

  const handleCopyReminder = async (
    channel: "whatsapp" | "email",
    invoiceNumber: string,
    label: string,
    amountTtcCentimes: number,
    dueDate: string,
    token: string
  ) => {
    const invoiceUrl = `${window.location.origin}/i/${token}`;
    const msg = buildReminderMessage({
      locale: client?.preferredLocale ?? locale,
      channel,
      studioName: state.settings.studioName,
      clientContact: client?.contactName ?? client?.companyName ?? "Client",
      invoiceNumber,
      milestoneLabel: label,
      amountTtcCentimes,
      currency: project.currency,
      dueDate,
      invoiceUrl,
    });
    try {
      await navigator.clipboard.writeText(msg);
      toast.success(
        channel === "whatsapp"
          ? isFr
            ? "Message WhatsApp copié !"
            : "WhatsApp reminder copied!"
          : isFr
            ? "Email de relance copié !"
            : "Email reminder copied!"
      );
    } catch {
      toast.info(msg);
    }
  };

  const handleAddCost = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(costAmt);
    if (!costDesc.trim() || !Number.isFinite(num) || num <= 0) {
      toast.error(isFr ? "Indiquez une description et un montant > 0." : "Enter a description and positive amount.");
      return;
    }
    addProjectCost(project.id, {
      category: costCat,
      description: costDesc.trim(),
      amountHtCentimes: toCentimes(num),
      date: DEMO_TODAY,
      note: "",
    });
    setCostDesc("");
    setCostAmt("");
    toast.success(isFr ? "Coût ajouté — bénéfice mis à jour." : "Cost logged — live profit updated.");
  };

  const handleAddChangeOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(coPrice);
    const costNum = Number(coCost || "0");
    if (!coTitle.trim() || !Number.isFinite(priceNum) || priceNum <= 0) {
      toast.error(isFr ? "Indiquez un titre et un prix HT > 0." : "Enter a title and positive HT price.");
      return;
    }
    addChangeOrder(project.id, {
      title: coTitle.trim(),
      description: coDesc.trim(),
      priceHtCentimes: toCentimes(priceNum),
      linkedCostHtCentimes: Number.isFinite(costNum) && costNum >= 0 ? toCentimes(costNum) : 0,
      date: DEMO_TODAY,
    });
    setCoTitle("");
    setCoDesc("");
    setCoPrice("");
    setCoCost("0");
    toast.success(
      isFr
        ? "Extra ajouté au projet — revenu HT et marge recalculés !"
        : "Change Order added — HT revenue & margin recalculated!"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {isFr ? "Tous les projets" : "All projects"}
          </button>
          <h2 className="font-display text-2xl font-semibold tracking-tight">{project.title}</h2>
          <p className="text-sm text-muted-foreground">
            {client?.companyName} · {project.currency} · TVA {project.tvaRatePercent}%
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={project.status}
            aria-label="Project status"
            onChange={(e) => {
              setProjectStatus(project.id, e.target.value as Project["status"]);
              toast.success(isFr ? "Statut mis à jour." : "Project status updated.");
            }}
            className="h-8 rounded-sm border border-border bg-card px-2.5 text-xs font-medium"
          >
            <option value="active">{isFr ? "Actif" : "Active"}</option>
            <option value="completed">{isFr ? "Terminé" : "Completed"}</option>
            <option value="paused">{isFr ? "En pause" : "Paused"}</option>
          </select>
          {canViewProfit && (
            <MarginBadge health={fin.health} marginPercent={fin.marginPercent} locale={locale} />
          )}
        </div>
      </div>

      {/* Live HT Profit strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {isFr ? "Revenu total HT" : "Total Revenue HT"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums">
              {formatCurrency(fin.revenueHtCentimes, project.currency, locale)}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
              {formatCurrency(fin.revenueTtcCentimes, project.currency, locale)} TTC
              {fin.extrasHtCentimes > 0 && (
                <span> (+{formatCurrency(fin.extrasHtCentimes, project.currency, locale)} extras)</span>
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {isFr ? "Encaissé TTC" : "Collected TTC"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums">
              {formatCurrency(fin.collectedTtcCentimes, project.currency, locale)}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
              {isFr ? "Reste :" : "Remaining:"}{" "}
              {formatCurrency(fin.waitingTtcCentimes + fin.overdueTtcCentimes, project.currency, locale)}
            </p>
          </CardContent>
        </Card>
        {canViewProfit && (
          <>
            <Card>
              <CardContent className="pt-5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {isFr ? "Coûts engagés HT" : "Total Costs HT"}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums">
                  {formatCurrency(fin.totalCostsHtCentimes, project.currency, locale)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {project.costs.length} {isFr ? "dépenses" : "items"}
                </p>
              </CardContent>
            </Card>
            <Card className="border-primary bg-primary text-primary-foreground">
              <CardContent className="pt-5">
                <p className="text-[11px] font-medium uppercase tracking-wide opacity-75">
                  {isFr ? "Bénéfice net HT" : "Net Profit HT"}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums">
                  {formatCurrency(fin.netProfitHtCentimes, project.currency, locale)}
                </p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  {isFr ? "Marge calculée sur HT (hors TVA)" : "Calculated on HT (excl. TVA)"}
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1 border-b border-border">
        {(
          [
            ["milestones", isFr ? "Échéances & Factures" : "Milestones & Invoices"],
            ["profit", isFr ? "Coûts & Extras (Marge)" : "Costs & Change Orders"],
            ["activity", isFr ? "Historique" : "Activity"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              subTab === key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === "milestones" && (
        <div className="divide-y divide-border rounded-sm border border-border bg-card">
          {project.milestones.map((m) => {
            const effStatus = effectiveMilestoneStatus(m, DEMO_TODAY);
            return (
              <div key={m.id} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{m.invoiceNumber}</span>
                    <MilestoneStatusBadge status={effStatus} locale={locale} />
                  </div>
                  <p className="font-semibold">{m.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {isFr ? "Échéance :" : "Due:"} {m.dueDate} · HT{" "}
                    {formatCurrency(m.amountHtCentimes, project.currency, locale)} + TVA{" "}
                    {formatCurrency(m.tvaCentimes, project.currency, locale)}
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <p className="text-base font-semibold tabular-nums">
                    {formatCurrency(m.amountTtcCentimes, project.currency, locale)}{" "}
                    <span className="text-xs font-normal text-muted-foreground">TTC</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {effStatus !== "paid" ? (
                      <Button
                        size="sm"
                        onClick={() => {
                          setMilestoneStatus(project.id, m.id, "paid");
                          toast.success(isFr ? "Facture marquée payée !" : "Invoice marked Paid!");
                        }}
                      >
                        <CheckCircle2 className="size-3.5" />
                        {isFr ? "Marquer payée" : "Mark paid"}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setMilestoneStatus(project.id, m.id, "sent")}
                      >
                        {isFr ? "Annuler paiement" : "Undo paid"}
                      </Button>
                    )}
                    {effStatus !== "paid" && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleCopyReminder("whatsapp", m.invoiceNumber, m.label, m.amountTtcCentimes, m.dueDate, m.token)
                          }
                          title="Copy WhatsApp reminder"
                        >
                          <MessageSquare className="size-3.5" />
                          WA
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleCopyReminder("email", m.invoiceNumber, m.label, m.amountTtcCentimes, m.dueDate, m.token)
                          }
                          title="Copy Email reminder"
                        >
                          <Mail className="size-3.5" />
                          Email
                        </Button>
                      </>
                    )}
                    <Link
                      href={`/i/${m.token}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
                    >
                      <ExternalLink className="size-3.5" />
                      PDF
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === "profit" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Log a cost */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {isFr ? "Ajouter un coût projet (HT)" : "Log a project cost (HT)"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddCost} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>{isFr ? "Catégorie" : "Category"}</Label>
                    <select
                      value={costCat}
                      onChange={(e) => setCostCat(e.target.value as CostCategory)}
                      className="h-9 w-full rounded-sm border border-input bg-background px-3 text-sm"
                    >
                      {(Object.keys(categoryLabels) as CostCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {categoryLabels[cat][locale]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>{isFr ? `Montant HT (${project.currency})` : `Amount HT (${project.currency})`}</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0.01}
                      step="0.01"
                      value={costAmt}
                      onChange={(e) => setCostAmt(e.target.value)}
                      placeholder="3500"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>{isFr ? "Description" : "Description"}</Label>
                  <Input
                    value={costDesc}
                    onChange={(e) => setCostDesc(e.target.value)}
                    placeholder={isFr ? "ex. Motion designer freelance" : "e.g. Freelance motion designer"}
                    required
                  />
                </div>
                <Button type="submit" className="w-full sm:w-auto">
                  <Plus className="size-4" />
                  {isFr ? "Ajouter le coût" : "Add cost"}
                </Button>
              </form>

              <div className="divide-y divide-border border-t border-border pt-2">
                {project.costs.length === 0 ? (
                  <p className="py-4 text-xs text-muted-foreground">
                    {isFr ? "Aucun coût enregistré pour l'instant." : "No costs logged yet."}
                  </p>
                ) : (
                  project.costs.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{c.description}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {categoryLabels[c.category][locale]} · {c.date}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold tabular-nums">
                          −{formatCurrency(c.amountHtCentimes, project.currency, locale)}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          aria-label={`Delete cost ${c.description}`}
                          onClick={() => {
                            deleteProjectCost(project.id, c.id);
                            toast.success(isFr ? "Coût supprimé." : "Cost removed.");
                          }}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Extra / Change Order */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="size-4" />
                {isFr ? "Extra / Avenant rapide (10 s)" : "Quick Extra / Change Order (10s)"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddChangeOrder} className="space-y-3">
                <div className="space-y-1">
                  <Label>{isFr ? "Demande supplémentaire" : "Scope addition title"}</Label>
                  <Input
                    value={coTitle}
                    onChange={(e) => setCoTitle(e.target.value)}
                    placeholder={isFr ? "ex. Pack 5 reels additionnels" : "e.g. 5 extra Instagram reels"}
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>{isFr ? `Prix facturé HT (${project.currency})` : `Extra price HT (${project.currency})`}</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0.01}
                      step="0.01"
                      value={coPrice}
                      onChange={(e) => setCoPrice(e.target.value)}
                      placeholder="4000"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{isFr ? "Coût lié HT (optionnel)" : "Linked cost HT (optional)"}</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      value={coCost}
                      onChange={(e) => setCoCost(e.target.value)}
                    />
                  </div>
                </div>
                {Number(coPrice) > 0 && (
                  <p className="rounded-sm bg-muted/60 px-3 py-2 text-xs tabular-nums text-muted-foreground">
                    HT {formatCurrency(computeTaxBreakdown(toCentimes(Number(coPrice)), project.tvaRatePercent).htCentimes, project.currency, locale)} · TVA{" "}
                    {formatCurrency(computeTaxBreakdown(toCentimes(Number(coPrice)), project.tvaRatePercent).tvaCentimes, project.currency, locale)} ·{" "}
                    <strong className="text-foreground">
                      TTC {formatCurrency(computeTaxBreakdown(toCentimes(Number(coPrice)), project.tvaRatePercent).ttcCentimes, project.currency, locale)}
                    </strong>
                  </p>
                )}
                <Button type="submit" className="w-full sm:w-auto">
                  <Plus className="size-4" />
                  {isFr ? "Ajouter l'Extra" : "Add Change Order"}
                </Button>
              </form>

              <div className="divide-y divide-border border-t border-border pt-2">
                {project.changeOrders.length === 0 ? (
                  <p className="py-4 text-xs text-muted-foreground">
                    {isFr ? "Aucun Extra ajouté sur ce projet." : "No extras added on this project yet."}
                  </p>
                ) : (
                  project.changeOrders.map((co) => (
                    <div key={co.id} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{co.title}</p>
                        <p className="text-[11px] tabular-nums text-muted-foreground">
                          {co.date} · {formatCurrency(co.priceTtcCentimes, project.currency, locale)} TTC
                          {co.linkedCostHtCentimes > 0 && (
                            <span> · {isFr ? "coût" : "cost"} −{formatCurrency(co.linkedCostHtCentimes, project.currency, locale)}</span>
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <span className="font-semibold tabular-nums text-emerald-700">
                          +{formatCurrency(co.priceHtCentimes, project.currency, locale)} HT
                        </span>
                        {co.status === "billed" ? (
                          <span className="rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-800">
                            {isFr ? "Facturé" : "Billed"}
                          </span>
                        ) : (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1 px-2 text-xs"
                              onClick={() => {
                                const inv = billChangeOrder(project.id, co.id);
                                if (inv) {
                                  toast.success(
                                    isFr
                                      ? `Facture ${inv.invoiceNumber} créée dans Échéances !`
                                      : `Invoice ${inv.invoiceNumber} created in Milestones!`
                                  );
                                }
                              }}
                            >
                              <Receipt className="size-3" />
                              {isFr ? "Facturer" : "Bill"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              aria-label={`Delete extra ${co.title}`}
                              onClick={() => {
                                deleteChangeOrder(project.id, co.id);
                                toast.success(isFr ? "Extra supprimé." : "Change Order removed.");
                              }}
                            >
                              <Trash2 className="size-3.5 text-muted-foreground" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {subTab === "activity" && (
        <Card>
          <CardContent className="divide-y divide-border pt-2">
            {projectActivity.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {isFr ? "Aucune activité enregistrée." : "No activity recorded yet."}
              </p>
            ) : (
              projectActivity.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <span>{isFr ? a.textFr : a.textEn}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {a.createdAt.slice(0, 10)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
