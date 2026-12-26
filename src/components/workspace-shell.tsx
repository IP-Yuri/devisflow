"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Circle,
  CloudCheck,
  Database,
  Eye,
  FileText,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  RotateCcw,
  Settings,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LangSwitch, useLang } from "@/components/lang-provider";
import { DemoAlertsBell } from "@/components/demo-alerts-bell";
import { DemoProposalsTab } from "@/components/demo-proposals-tab";
import { DemoTemplatesTab } from "@/components/demo-templates-tab";
import { DemoProjectsTab } from "@/components/demo-projects-tab";
import { DemoRetainersTab } from "@/components/demo-retainers-tab";
import { DemoClientsTab, DemoSettingsTab } from "@/components/demo-clients-settings";
import { DemoTeamTab } from "@/components/demo-team-tab";
import { MarginBadge, MilestoneStatusBadge, ProposalStatusBadge } from "@/components/status-badge";
import {
  computeProjectFinancials,
  effectiveMilestoneStatus,
  formatCurrency,
} from "@/lib/finance";
import { computeRetainerSummary, getRolePermissions } from "@/lib/upgrades";
import { DEMO_TODAY } from "@/lib/demo-data";
import {
  activateSupabaseWorkspace,
  deactivateSupabaseWorkspace,
  isSupabaseWorkspaceActive,
  loadSampleWorkspace,
  resetDemoWorkspace,
  setActiveRole,
  useWorkspace,
} from "@/lib/workspace-store";
import { logOut } from "@/app/login/actions";
import type { ServiceTemplate, WorkspaceState } from "@/lib/types";
import { cn } from "@/lib/utils";

type TabKey =
  | "overview"
  | "proposals"
  | "templates"
  | "projects"
  | "retainers"
  | "clients"
  | "team"
  | "settings";

type WorkspaceShellProps = {
  mode: "demo" | "supabase";
  ownerId?: string;
  userEmail?: string;
  initialState?: WorkspaceState;
};

export function WorkspaceShell({
  mode,
  ownerId,
  userEmail,
  initialState,
}: WorkspaceShellProps) {
  const isCloud = mode === "supabase" && Boolean(ownerId && initialState);

  useEffect(() => {
    if (!isCloud || !ownerId || !initialState) return;
    activateSupabaseWorkspace(ownerId, initialState);
    return () => {
      deactivateSupabaseWorkspace();
    };
  }, [isCloud, ownerId, initialState]);

  const router = useRouter();
  const { locale } = useLang();
  const isFr = locale === "fr";
  const storeState = useWorkspace();
  // Render initialState on SSR and first frame until the effect activates the cloud store.
  const state = isCloud && !isSupabaseWorkspaceActive() && initialState ? initialState : storeState;
  const todayIso = isCloud ? new Date().toISOString().slice(0, 10) : DEMO_TODAY;

  const [tab, setTab] = useState<TabKey>("overview");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [pendingTemplate, setPendingTemplate] = useState<ServiceTemplate | null>(null);
  const [templateKey, setTemplateKey] = useState(0);

  const perms = getRolePermissions(state.activeRole);

  const thresholds = {
    green: state.settings.greenMarginThreshold,
    amber: state.settings.amberMarginThreshold,
  };

  const totals = state.projects.reduce(
    (acc, project) => {
      const f = computeProjectFinancials(project, thresholds, todayIso);
      return {
        collectedTtc: acc.collectedTtc + f.collectedTtcCentimes,
        waitingTtc: acc.waitingTtc + f.waitingTtcCentimes,
        overdueTtc: acc.overdueTtc + f.overdueTtcCentimes,
        profitHt: acc.profitHt + f.netProfitHtCentimes,
      };
    },
    { collectedTtc: 0, waitingTtc: 0, overdueTtc: 0, profitHt: 0 }
  );

  const retainerSummary = computeRetainerSummary(state.retainers, thresholds);
  const openProposals = state.proposals.filter(
    (p) => p.status !== "approved" && p.status !== "declined"
  );
  const overdueItems = state.projects.flatMap((project) =>
    project.milestones
      .filter((m) => effectiveMilestoneStatus(m, todayIso) === "overdue")
      .map((m) => ({
        project,
        milestone: m,
        client: state.clients.find((c) => c.id === project.clientId),
      }))
  );

  const navItems: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
    { key: "overview", label: isFr ? "Vue d'ensemble" : "Overview", icon: LayoutDashboard },
    { key: "proposals", label: isFr ? "Propositions" : "Proposals", icon: FileText },
    { key: "templates", label: isFr ? "Modèles" : "Templates", icon: Layers },
    { key: "projects", label: isFr ? "Projets" : "Projects", icon: FolderKanban },
    { key: "retainers", label: isFr ? "Abonnements" : "Retainers", icon: CalendarClock },
    { key: "clients", label: isFr ? "Clients" : "Clients", icon: Building2 },
    { key: "team", label: isFr ? "Équipe" : "Team", icon: Users },
    { key: "settings", label: isFr ? "Réglages" : "Settings", icon: Settings },
  ];

  const handleUseTemplate = (tpl: ServiceTemplate) => {
    setPendingTemplate(tpl);
    setTemplateKey((k) => k + 1);
    setTab("proposals");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 font-display text-lg font-semibold tracking-tight"
            >
              <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-xs font-bold text-primary-foreground">
                DF
              </span>
              <span className="hidden sm:inline">DevisFlow</span>
            </Link>
            <span className="hidden truncate border-l border-border pl-3 text-xs text-muted-foreground md:inline">
              {state.settings.studioName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <DemoAlertsBell state={state} locale={locale} />
            <LangSwitch />
            {isCloud ? (
              <form
                action={async () => {
                  deactivateSupabaseWorkspace();
                  await logOut();
                }}
              >
                <Button variant="outline" size="sm" type="submit" className="gap-1.5">
                  <LogOut className="size-3.5" />
                  <span className="hidden sm:inline">{isFr ? "Déconnexion" : "Log out"}</span>
                </Button>
              </form>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  resetDemoWorkspace();
                  setSelectedProjectId(null);
                  setPendingTemplate(null);
                  toast.success(
                    isFr ? "Espace réinitialisé (vide)." : "Workspace cleared to blank state."
                  );
                }}
                className="gap-1.5"
                title={isFr ? "Tout vider" : "Clear all data"}
              >
                <RotateCcw className="size-3.5" />
                <span className="hidden sm:inline">{isFr ? "Vider" : "Clear"}</span>
              </Button>
            )}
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
                    if (key !== "proposals") setPendingTemplate(null);
                  }}
                  className={cn(
                    "-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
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

      {/* Active role preview banner */}
      {state.activeRole !== "owner" && (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-amber-900 sm:px-6">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Lock className="size-3.5" />
              {state.activeRole === "project_manager"
                ? isFr
                  ? "Aperçu Chef de projet — les bénéfices, factures et réglages sont masqués."
                  : "Viewing as Project Manager — studio profit, invoicing & settings are hidden."
                : isFr
                  ? "Aperçu Comptable — les devis et la gestion d'équipe sont en lecture seule."
                  : "Viewing as Accountant — proposals & team management are read-only."}
            </span>
            <button
              type="button"
              onClick={() => setActiveRole("owner")}
              className="font-semibold underline underline-offset-4"
            >
              {isFr ? "Revenir Propriétaire" : "Back to Owner"}
            </button>
          </div>
        </div>
      )}

      {/* Mode status banner */}
      <div className="border-b border-border bg-muted/40">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-muted-foreground sm:px-6">
          {isCloud ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <CloudCheck className="size-3.5 text-emerald-700" />
                {isFr
                  ? `Compte connecté (${userEmail ?? "studio"}) — vos données sont enregistrées en privé sur votre espace.`
                  : `Signed in as ${userEmail ?? "studio"} — saved privately to your studio account.`}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {isFr ? "Sécurité RLS active" : "Private RLS enabled"}
              </span>
            </>
          ) : (
            <>
              <span>
                {state.clients.length === 0 &&
                state.proposals.length === 0 &&
                state.projects.length === 0
                  ? isFr
                    ? "Espace vierge — prêt pour un premier utilisateur (stocké localement dans ce navigateur)."
                    : "Blank first-time workspace — stored locally in this browser."
                  : isFr
                    ? "Données locales enregistrées dans ce navigateur (cliquez « Vider » pour revenir à zéro)."
                    : "Local browser workspace (click Clear anytime to return to a blank state)."}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {state.clients.length === 0 &&
                  state.proposals.length === 0 &&
                  state.projects.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        loadSampleWorkspace();
                        toast.success(
                          isFr
                            ? "Données d'exemple chargées pour la démo !"
                            : "Sample data loaded for your walkthrough!"
                        );
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-foreground underline underline-offset-4"
                    >
                      <Database className="size-3" />
                      {isFr ? "Charger un exemple" : "Load sample data"}
                    </button>
                  )}
                <Link
                  href="/signup"
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  {isFr ? "Créer un vrai compte" : "Connect real account"}
                </Link>
              </div>
            </>
          )}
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
                  {state.settings.studioName} · {state.settings.currency} · TVA{" "}
                  {state.settings.tvaRatePercent}%
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setTab("clients")}>
                  {isFr ? "Ajouter un client" : "Add first client"}
                </Button>
                <Button
                  onClick={() => {
                    const firstOpen = openProposals[0] ?? state.proposals[0];
                    if (firstOpen) router.push(`/p/${firstOpen.token}`);
                    else setTab("proposals");
                  }}
                >
                  {openProposals.length > 0 || state.proposals.length > 0
                    ? isFr
                      ? "Tester vue client"
                      : "Preview client link"
                    : isFr
                      ? "Créer un devis"
                      : "New proposal"}
                  <ArrowUpRight className="size-4" />
                </Button>
              </div>
            </div>

            {/* First-time user onboarding checklist */}
            {state.projects.length === 0 && (
              <Card className="border-foreground/20 bg-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    {isFr
                      ? "Bienvenue sur DevisFlow — démarrez en 3 étapes"
                      : "Welcome to DevisFlow — get started in 3 quick steps"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3 pt-0 md:grid-cols-3">
                  {[
                    {
                      done:
                        state.settings.studioName !== "My Studio" || Boolean(state.settings.ice),
                      title: isFr ? "1. Configurez votre studio" : "1. Set up your studio",
                      desc: isFr
                        ? "Nom, devise (MAD/EUR/USD), TVA 20 % et mentions légales."
                        : "Studio name, currency (MAD/EUR/USD), TVA 20% & legal details.",
                      action: isFr ? "Ouvrir Réglages" : "Open Settings",
                      target: "settings" as TabKey,
                    },
                    {
                      done: state.clients.length > 0,
                      title: isFr ? "2. Ajoutez votre premier client" : "2. Add your first client",
                      desc: isFr
                        ? "Nom d'entreprise, contact, langue préférée et ICE optionnel."
                        : "Company name, contact, preferred language & optional ICE.",
                      action: isFr ? "Ajouter un client" : "Add client",
                      target: "clients" as TabKey,
                    },
                    {
                      done: state.proposals.length > 0,
                      title: isFr ? "3. Créez votre premier devis" : "3. Send your first proposal",
                      desc: isFr
                        ? "3 options ou devis fixe avec lien privé et PDF Bon pour accord."
                        : "3 tiers or fixed quote with private link & Bon pour accord PDF.",
                      action: isFr ? "Créer un devis" : "Create proposal",
                      target: "proposals" as TabKey,
                    },
                  ].map((step) => (
                    <div
                      key={step.title}
                      className={cn(
                        "flex flex-col justify-between gap-3 rounded-sm border p-4",
                        step.done
                          ? "border-emerald-200 bg-emerald-50/40"
                          : "border-border bg-muted/20"
                      )}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          {step.done ? (
                            <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
                          ) : (
                            <Circle className="size-4 shrink-0 text-muted-foreground" />
                          )}
                          <span>{step.title}</span>
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">{step.desc}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={step.done ? "outline" : "default"}
                        onClick={() => setTab(step.target)}
                        className="w-fit"
                      >
                        {step.action}
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Executive KPI Cards */}
            <div
              className={cn(
                "grid gap-4 sm:grid-cols-2",
                perms.canViewProfit ? "lg:grid-cols-4" : "lg:grid-cols-3"
              )}
            >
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
                    {isFr ? "MRR Abonnements (HT)" : "Retainer MRR (HT)"}
                  </p>
                  <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
                    {formatCurrency(retainerSummary.mrrHtCentimes, state.settings.currency, locale)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {retainerSummary.activeCount} {isFr ? "actifs" : "active"}
                  </p>
                </CardContent>
              </Card>
              <Card className={cn(totals.overdueTtc > 0 && "border-rose-300 bg-rose-50/40")}>
                <CardContent className="pt-5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {isFr ? "En retard (TTC)" : "Overdue (TTC)"}
                  </p>
                  <p
                    className={cn(
                      "mt-2 font-display text-2xl font-semibold tabular-nums",
                      totals.overdueTtc > 0 && "text-rose-700"
                    )}
                  >
                    {formatCurrency(totals.overdueTtc, state.settings.currency, locale)}
                  </p>
                </CardContent>
              </Card>
              {perms.canViewProfit && (
                <Card className="border-primary bg-primary text-primary-foreground">
                  <CardContent className="pt-5">
                    <p className="text-[11px] font-medium uppercase tracking-wide opacity-75">
                      {isFr ? "Bénéfice projets (HT)" : "Project Profit (HT)"}
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
                      {formatCurrency(totals.profitHt, state.settings.currency, locale)}
                    </p>
                    <p className="mt-0.5 text-[11px] opacity-80 tabular-nums">
                      +
                      {formatCurrency(
                        retainerSummary.monthlyProfitHtCentimes,
                        state.settings.currency,
                        locale
                      )}{" "}
                      / mo
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Two-column urgent actions */}
            <div className="grid gap-6 lg:grid-cols-2">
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
                      {state.proposals.length === 0
                        ? isFr
                          ? "Aucun devis pour l'instant — créez votre première proposition."
                          : "No proposals yet — create your first quote to track views here."
                        : isFr
                          ? "Toutes vos propositions sont traitées !"
                          : "All proposals are handled!"}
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
                      <div
                        key={milestone.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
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

            {/* Margin health + Activity timeline */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="text-base">
                    {perms.canViewProfit
                      ? isFr
                        ? "Santé des marges par projet (HT)"
                        : "Project margin health (HT)"
                      : isFr
                        ? "Projets actifs"
                        : "Active projects"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border pt-0">
                  {state.projects.length === 0 ? (
                    <p className="py-6 text-sm text-muted-foreground">
                      {isFr
                        ? "Aucun projet actif — approuvez une proposition pour créer votre premier projet."
                        : "No active projects yet — approve a proposal to create your first live project."}
                    </p>
                  ) : (
                    state.projects.map((p) => {
                      const f = computeProjectFinancials(p, thresholds, todayIso);
                      const costPct =
                        f.revenueHtCentimes > 0
                          ? Math.min(
                              100,
                              Math.round((f.totalCostsHtCentimes / f.revenueHtCentimes) * 100)
                            )
                          : 0;
                      const profitPct = Math.max(0, 100 - costPct);
                      return (
                        <div key={p.id} className="space-y-3 py-4">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{p.title}</p>
                              <p className="text-xs tabular-nums text-muted-foreground">
                                {isFr ? "Revenu HT" : "Revenue HT"}{" "}
                                {formatCurrency(f.revenueHtCentimes, p.currency, locale)}
                                {perms.canViewProfit && (
                                  <>
                                    {" · "}
                                    {isFr ? "Coûts" : "Costs"}{" "}
                                    {formatCurrency(f.totalCostsHtCentimes, p.currency, locale)}
                                    {" · "}
                                    {isFr ? "Profit" : "Profit"}{" "}
                                    {formatCurrency(f.netProfitHtCentimes, p.currency, locale)}
                                  </>
                                )}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2.5">
                              {perms.canViewProfit && (
                                <MarginBadge
                                  health={f.health}
                                  marginPercent={f.marginPercent}
                                  locale={locale}
                                />
                              )}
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
                          {perms.canViewProfit && (
                            <div className="space-y-1">
                              <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full bg-primary transition-all"
                                  style={{ width: `${profitPct}%` }}
                                />
                                <div
                                  className="h-full bg-muted-foreground/35 transition-all"
                                  style={{ width: `${costPct}%` }}
                                />
                              </div>
                              <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
                                <span>
                                  {isFr ? `Bénéfice ${profitPct}%` : `Profit ${profitPct}%`}
                                </span>
                                <span>{isFr ? `Coûts ${costPct}%` : `Costs ${costPct}%`}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle className="text-base">
                    {isFr ? "Activité récente" : "Recent activity"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border pt-0">
                  {state.activity.length === 0 ? (
                    <p className="py-6 text-sm text-muted-foreground">
                      {isFr
                        ? "Aucune activité pour l'instant."
                        : "No activity yet — updates will appear here as you use DevisFlow."}
                    </p>
                  ) : (
                    state.activity.slice(0, 6).map((item) => (
                      <div key={item.id} className="py-3 text-xs leading-relaxed">
                        <p className="text-foreground">{isFr ? item.textFr : item.textEn}</p>
                        <p className="mt-0.5 tabular-nums text-[10px] text-muted-foreground">
                          {item.createdAt.slice(0, 10)}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {tab === "proposals" && (
          <DemoProposalsTab
            key={templateKey}
            state={state}
            locale={locale}
            initialTemplate={pendingTemplate}
            onClearTemplate={() => setPendingTemplate(null)}
            canEdit={perms.canEditProposals}
          />
        )}
        {tab === "templates" && (
          <DemoTemplatesTab
            state={state}
            locale={locale}
            onUseTemplate={handleUseTemplate}
            canEdit={perms.canEditProposals}
          />
        )}
        {tab === "projects" && (
          <DemoProjectsTab
            state={state}
            locale={locale}
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
            canViewProfit={perms.canViewProfit}
          />
        )}
        {tab === "retainers" && (
          <DemoRetainersTab
            state={state}
            locale={locale}
            canViewProfit={perms.canViewProfit}
            canManage={perms.canManageRetainers}
          />
        )}
        {tab === "clients" && <DemoClientsTab state={state} locale={locale} />}
        {tab === "team" && (
          <DemoTeamTab state={state} locale={locale} canManageTeam={perms.canManageTeam} />
        )}
        {tab === "settings" &&
          (perms.canManageSettings ? (
            <DemoSettingsTab state={state} locale={locale} />
          ) : (
            <Card className="mx-auto max-w-lg py-10 text-center">
              <CardContent className="space-y-3">
                <Lock className="mx-auto size-8 text-muted-foreground" />
                <p className="font-semibold">
                  {isFr ? "Réglages réservés au propriétaire" : "Settings restricted to Owner"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {isFr
                    ? "Vous prévisualisez actuellement l'espace avec un rôle limité."
                    : "You are currently previewing the workspace with a restricted role."}
                </p>
                <Button variant="outline" onClick={() => setActiveRole("owner")}>
                  {isFr ? "Revenir Propriétaire" : "Switch back to Owner"}
                </Button>
              </CardContent>
            </Card>
          ))}
      </main>
    </div>
  );
}
