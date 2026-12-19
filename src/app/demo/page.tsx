"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  Eye,
  FileText,
  FolderKanban,
  LayoutDashboard,
  RotateCcw,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LangSwitch, useLang } from "@/components/lang-provider";
import { DemoProposalsTab } from "@/components/demo-proposals-tab";
import { DemoProjectsTab } from "@/components/demo-projects-tab";
import { DemoClientsTab, DemoSettingsTab } from "@/components/demo-clients-settings";
import { MarginBadge, MilestoneStatusBadge, ProposalStatusBadge } from "@/components/status-badge";
import {
  computeProjectFinancials,
  effectiveMilestoneStatus,
  formatCurrency,
} from "@/lib/finance";
import { DEMO_TODAY } from "@/lib/demo-data";
import { resetDemoWorkspace, useWorkspace } from "@/lib/workspace-store";
import { cn } from "@/lib/utils";

type TabKey = "overview" | "proposals" | "projects" | "clients" | "settings";

export default function DemoWorkspacePage() {
  const router = useRouter();
  const { locale } = useLang();
  const isFr = locale === "fr";
  const state = useWorkspace();
  const [tab, setTab] = useState<TabKey>("overview");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const thresholds = {
    green: state.settings.greenMarginThreshold,
    amber: state.settings.amberMarginThreshold,
  };

  const totals = state.projects.reduce(
    (acc, project) => {
      const f = computeProjectFinancials(project, thresholds, DEMO_TODAY);
      return {
        collectedTtc: acc.collectedTtc + f.collectedTtcCentimes,
        waitingTtc: acc.waitingTtc + f.waitingTtcCentimes,
        overdueTtc: acc.overdueTtc + f.overdueTtcCentimes,
        profitHt: acc.profitHt + f.netProfitHtCentimes,
      };
    },
    { collectedTtc: 0, waitingTtc: 0, overdueTtc: 0, profitHt: 0 }
  );

  const openProposals = state.proposals.filter((p) => p.status !== "approved" && p.status !== "declined");
  const overdueItems = state.projects.flatMap((project) =>
    project.milestones
      .filter((m) => effectiveMilestoneStatus(m, DEMO_TODAY) === "overdue")
      .map((m) => ({
        project,
        milestone: m,
        client: state.clients.find((c) => c.id === project.clientId),
      }))
  );

  const navItems: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
    { key: "overview", label: isFr ? "Vue d'ensemble" : "Overview", icon: LayoutDashboard },
    { key: "proposals", label: isFr ? "Propositions" : "Proposals", icon: FileText },
    { key: "projects", label: isFr ? "Projets" : "Projects", icon: FolderKanban },
    { key: "clients", label: isFr ? "Clients" : "Clients", icon: Building2 },
    { key: "settings", label: isFr ? "Réglages" : "Settings", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 font-display text-lg font-semibold tracking-tight">
              <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-xs font-bold text-primary-foreground">
                DF
              </span>
              <span className="hidden sm:inline">DevisFlow</span>
            </Link>
            <span className="hidden truncate border-l border-border pl-3 text-xs text-muted-foreground sm:inline">
              {state.settings.studioName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <LangSwitch />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                resetDemoWorkspace();
                setSelectedProjectId(null);
                toast.success(isFr ? "Données de démo réinitialisées." : "Demo data reset.");
              }}
              className="gap-1.5"
              title="Reset demo data"
            >
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">{isFr ? "Réinit." : "Reset"}</span>
            </Button>
          </div>
        </div>

        {/* Navigation strip */}
        <div className="border-t border-border/70">
          <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6">
            {navItems.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTab(key);
                    if (key !== "projects") setSelectedProjectId(null);
                  }}
                  className={cn(
                    "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
                    active
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Honest sandbox notice */}
      <div className="border-b border-border bg-muted/40">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-muted-foreground sm:px-6">
          <span>
            {isFr
              ? "Aperçu interactif local (données fictives enregistrées dans ce navigateur — aucune donnée réelle)."
              : "Interactive local preview (made-up demo data stored in this browser — no real customer data)."}
          </span>
          <Link href="/signup" className="font-medium text-foreground underline underline-offset-4">
            {isFr ? "Créer un vrai compte" : "Connect real account"}
          </Link>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">
                  {isFr ? "Tableau de bord" : "Studio Overview"}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {state.settings.studioName} · {state.settings.currency} · TVA {state.settings.tvaRatePercent}%
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setTab("proposals")}>
                  {isFr ? "Nouvelle proposition" : "New proposal"}
                </Button>
                <Button
                  onClick={() => {
                    const demoOpen = state.proposals.find((p) => p.token === "demo-vero-2026");
                    if (demoOpen) {
                      router.push(`/p/${demoOpen.token}`);
                    } else {
                      setTab("proposals");
                    }
                  }}
                >
                  {isFr ? "Tester vue client" : "Preview client link"}
                  <ArrowUpRight className="size-4" />
                </Button>
              </div>
            </div>

            {/* 4 Executive KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="pt-5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {isFr ? "Encaissé (TTC)" : "Money Collected (TTC)"}
                  </p>
                  <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
                    {formatCurrency(totals.collectedTtc, state.settings.currency, locale)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {isFr ? "En attente (TTC)" : "Waiting to Be Paid (TTC)"}
                  </p>
                  <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
                    {formatCurrency(totals.waitingTtc, state.settings.currency, locale)}
                  </p>
                </CardContent>
              </Card>
              <Card className={cn(totals.overdueTtc > 0 && "border-rose-300 bg-rose-50/40")}>
                <CardContent className="pt-5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {isFr ? "En retard (TTC)" : "Overdue (TTC)"}
                  </p>
                  <p className={cn("mt-2 font-display text-2xl font-semibold tabular-nums", totals.overdueTtc > 0 && "text-rose-700")}>
                    {formatCurrency(totals.overdueTtc, state.settings.currency, locale)}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-primary bg-primary text-primary-foreground">
                <CardContent className="pt-5">
                  <p className="text-[11px] font-medium uppercase tracking-wide opacity-75">
                    {isFr ? "Bénéfice net (HT)" : "Net Profit (HT)"}
                  </p>
                  <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
                    {formatCurrency(totals.profitHt, state.settings.currency, locale)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Two-column urgent actions */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Open proposals needing follow-up */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base">
                    {isFr ? "Propositions en attente" : "Open proposals to follow up"}
                  </CardTitle>
                  <button
                    type="button"
                    onClick={() => setTab("proposals")}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    {isFr ? "Voir tout" : "View all"}
                  </button>
                </CardHeader>
                <CardContent className="divide-y divide-border pt-0">
                  {openProposals.length === 0 ? (
                    <p className="py-6 text-sm text-muted-foreground">
                      {isFr ? "Toutes vos propositions sont traitées !" : "All proposals are handled!"}
                    </p>
                  ) : (
                    openProposals.map((p) => {
                      const client = state.clients.find((c) => c.id === p.clientId);
                      return (
                        <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{p.title}</p>
                            <p className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{client?.companyName}</span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Eye className="size-3" />
                                {p.views.length}×
                              </span>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <ProposalStatusBadge status={p.status} locale={locale} />
                            <Link
                              href={`/p/${p.token}`}
                              className={buttonVariants({ variant: "outline", size: "sm" })}
                            >
                              {isFr ? "Ouvrir" : "Open"}
                            </Link>
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>

              {/* Overdue invoices */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base">
                    {isFr ? "Échéances à relancer" : "Overdue milestones"}
                  </CardTitle>
                  <button
                    type="button"
                    onClick={() => setTab("projects")}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    {isFr ? "Voir projets" : "View projects"}
                  </button>
                </CardHeader>
                <CardContent className="divide-y divide-border pt-0">
                  {overdueItems.length === 0 ? (
                    <p className="py-6 text-sm text-muted-foreground">
                      {isFr ? "Aucune facture en retard." : "No overdue invoices right now."}
                    </p>
                  ) : (
                    overdueItems.map(({ project, milestone, client }) => (
                      <div key={milestone.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {milestone.invoiceNumber} — {client?.companyName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {milestone.label} · {isFr ? "échéance" : "due"} {milestone.dueDate}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <MilestoneStatusBadge status="overdue" locale={locale} />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedProjectId(project.id);
                              setTab("projects");
                            }}
                          >
                            {isFr ? "Gérer" : "Manage"}
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Active projects health with visual revenue vs costs bar */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="text-base">
                    {isFr ? "Santé des marges par projet (HT)" : "Project margin health (HT)"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border pt-0">
                  {state.projects.map((p) => {
                    const f = computeProjectFinancials(p, thresholds, DEMO_TODAY);
                    const costPct =
                      f.revenueHtCentimes > 0
                        ? Math.min(100, Math.round((f.totalCostsHtCentimes / f.revenueHtCentimes) * 100))
                        : 0;
                    const profitPct = Math.max(0, 100 - costPct);
                    return (
                      <div key={p.id} className="space-y-3 py-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{p.title}</p>
                            <p className="text-xs tabular-nums text-muted-foreground">
                              {isFr ? "Revenu HT" : "Revenue HT"} {formatCurrency(f.revenueHtCentimes, p.currency, locale)} ·{" "}
                              {isFr ? "Coûts" : "Costs"} {formatCurrency(f.totalCostsHtCentimes, p.currency, locale)} ·{" "}
                              {isFr ? "Profit" : "Profit"} {formatCurrency(f.netProfitHtCentimes, p.currency, locale)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <MarginBadge health={f.health} marginPercent={f.marginPercent} locale={locale} />
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedProjectId(p.id);
                                setTab("projects");
                              }}
                            >
                              {isFr ? "Ouvrir" : "Open"}
                            </Button>
                          </div>
                        </div>
                        {/* Pure Minimal B&W Revenue split bar */}
                        <div className="space-y-1">
                          <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${profitPct}%` }}
                              title={`Profit ${profitPct}%`}
                            />
                            <div
                              className="h-full bg-muted-foreground/35 transition-all"
                              style={{ width: `${costPct}%` }}
                              title={`Costs ${costPct}%`}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
                            <span>{isFr ? `Bénéfice ${profitPct}%` : `Profit ${profitPct}%`}</span>
                            <span>{isFr ? `Coûts ${costPct}%` : `Costs ${costPct}%`}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Recent Activity Feed */}
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle className="text-base">
                    {isFr ? "Activité récente" : "Recent activity"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border pt-0">
                  {state.activity.slice(0, 6).map((item) => (
                    <div key={item.id} className="py-3 text-xs leading-relaxed">
                      <p className="text-foreground">{isFr ? item.textFr : item.textEn}</p>
                      <p className="mt-0.5 tabular-nums text-[10px] text-muted-foreground">
                        {item.createdAt.slice(0, 10)}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {tab === "proposals" && <DemoProposalsTab state={state} locale={locale} />}
        {tab === "projects" && (
          <DemoProjectsTab
            state={state}
            locale={locale}
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
          />
        )}
        {tab === "clients" && <DemoClientsTab state={state} locale={locale} />}
        {tab === "settings" && <DemoSettingsTab state={state} locale={locale} />}
      </main>
    </div>
  );
}
