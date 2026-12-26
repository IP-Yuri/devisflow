"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, CheckCircle2, ExternalLink, Pause, Play, Plus, Receipt, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarginBadge, MilestoneStatusBadge } from "@/components/status-badge";
import { effectiveMilestoneStatus, formatCurrency, toCentimes } from "@/lib/finance";
import { computeRetainerSummary } from "@/lib/upgrades";
import { DEMO_TODAY } from "@/lib/demo-data";
import {
  createRetainer,
  deleteRetainer,
  generateRetainerInvoice,
  setRetainerInvoiceStatus,
  toggleRetainerStatus,
} from "@/lib/workspace-store";
import type { Locale } from "@/lib/i18n";
import type { WorkspaceState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DemoRetainersTab({
  state,
  locale,
  canViewProfit,
  canManage,
}: {
  state: WorkspaceState;
  locale: Locale;
  canViewProfit: boolean;
  canManage: boolean;
}) {
  const isFr = locale === "fr";
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState(state.clients[0]?.id ?? "");
  const [monthlyFee, setMonthlyFee] = useState("9000");
  const [monthlyCost, setMonthlyCost] = useState("2500");
  const [billingDay, setBillingDay] = useState("1");

  const summary = computeRetainerSummary(state.retainers, {
    green: state.settings.greenMarginThreshold,
    amber: state.settings.amberMarginThreshold,
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Number(monthlyFee);
    const cost = Number(monthlyCost || "0");
    if (!title.trim() || !Number.isFinite(fee) || fee <= 0) {
      toast.error(isFr ? "Indiquez un titre et un forfait mensuel > 0." : "Enter a title and monthly fee > 0.");
      return;
    }
    createRetainer({
      clientId: clientId || state.clients[0]?.id || "cli-noura",
      title: title.trim(),
      currency: state.settings.currency,
      tvaRatePercent: state.settings.tvaRatePercent,
      monthlyFeeHtCentimes: toCentimes(fee),
      monthlyCostHtCentimes: Number.isFinite(cost) && cost >= 0 ? toCentimes(cost) : 0,
      billingDay: Math.min(28, Math.max(1, Number(billingDay) || 1)),
      status: "active",
    });
    toast.success(isFr ? "Abonnement mensuel créé !" : "Monthly retainer added!");
    setTitle("");
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {isFr ? "Abonnements mensuels (Retainers)" : "Monthly Retainers"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isFr
              ? "Revenus récurrents (marketing, SEO, maintenance) avec facturation mensuelle et marge réelle."
              : "Recurring monthly agreements (marketing, SEO, maintenance) with 1-click invoicing & real margin."}
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setFormOpen((v) => !v)} size="lg" className="shrink-0">
            {formOpen ? <X className="size-4" /> : <Plus className="size-4" />}
            {formOpen ? (isFr ? "Fermer" : "Close") : isFr ? "Nouvel abonnement" : "New retainer"}
          </Button>
        )}
      </div>

      {/* MRR KPI Strip */}
      <div className={cn("grid gap-4 sm:grid-cols-2", canViewProfit ? "lg:grid-cols-4" : "lg:grid-cols-2")}>
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {isFr ? "Abonnements actifs" : "Active retainers"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{summary.activeCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {isFr ? "MRR mensuel (HT)" : "Monthly MRR (HT)"}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums">
              {formatCurrency(summary.mrrHtCentimes, state.settings.currency, locale)}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
              {formatCurrency(summary.mrrTtcCentimes, state.settings.currency, locale)} TTC
            </p>
          </CardContent>
        </Card>
        {canViewProfit && (
          <>
            <Card>
              <CardContent className="pt-5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {isFr ? "Coûts mensuels HT" : "Monthly Costs HT"}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums">
                  {formatCurrency(summary.monthlyCostsHtCentimes, state.settings.currency, locale)}
                </p>
              </CardContent>
            </Card>
            <Card className="border-primary bg-primary text-primary-foreground">
              <CardContent className="pt-5">
                <p className="text-[11px] font-medium uppercase tracking-wide opacity-75">
                  {isFr ? "Marge mensuelle (HT)" : "Monthly Profit (HT)"}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums">
                  {formatCurrency(summary.monthlyProfitHtCentimes, state.settings.currency, locale)}
                </p>
                <p className="mt-0.5 text-[11px] opacity-80 tabular-nums">{summary.marginPercent}% margin</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {formOpen && canManage && (
        <Card className="border-foreground/20">
          <CardHeader>
            <CardTitle className="text-base">{isFr ? "Ajouter un contrat récurrent" : "Add recurring retainer"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1 sm:col-span-2">
                <Label>{isFr ? "Intitulé" : "Title"}</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isFr ? "ex. Gestion Réseaux Sociaux" : "e.g. Monthly SEO & Content"}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Client" : "Client"}</Label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="h-9 w-full rounded-sm border border-input bg-background px-3 text-sm"
                >
                  {state.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>{isFr ? `Forfait HT (${state.settings.currency})` : `Fee HT (${state.settings.currency})`}</Label>
                <Input type="number" inputMode="decimal" min={0.01} step="0.01" value={monthlyFee} onChange={(e) => setMonthlyFee(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Coût mensuel HT" : "Cost HT / mo"}</Label>
                <Input type="number" inputMode="decimal" min={0} step="0.01" value={monthlyCost} onChange={(e) => setMonthlyCost(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Jour de facturation" : "Billing day (1–28)"}</Label>
                <Input type="number" min={1} max={28} value={billingDay} onChange={(e) => setBillingDay(e.target.value)} />
              </div>
              <div className="flex items-end justify-end sm:col-span-2 lg:col-span-4">
                <Button type="submit">{isFr ? "Créer l'abonnement" : "Save retainer"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {state.retainers.length === 0 ? (
        <div className="flex flex-col items-center rounded-sm border border-dashed border-border px-6 py-14 text-center">
          <CalendarClock className="size-8 text-muted-foreground" />
          <p className="mt-3 font-medium">{isFr ? "Aucun abonnement mensuel" : "No monthly retainers yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isFr
              ? "Ajoutez un contrat récurrent (marketing, SEO, maintenance) pour suivre votre MRR."
              : "Add a recurring monthly agreement to track MRR, invoices, and real profit."}
          </p>
        </div>
      ) : (
      <div className="space-y-4">
        {state.retainers.map((ret) => {
          const client = state.clients.find((c) => c.id === ret.clientId);
          const profit = ret.monthlyFeeHtCentimes - ret.monthlyCostHtCentimes;
          const marginPct =
            ret.monthlyFeeHtCentimes > 0 ? Math.round((profit / ret.monthlyFeeHtCentimes) * 1000) / 10 : 0;
          const health =
            marginPct >= state.settings.greenMarginThreshold
              ? "healthy"
              : marginPct >= state.settings.amberMarginThreshold
                ? "watch"
                : "risk";
          const nextMonth = "2027-01";
          const alreadyHasNext = ret.invoices.some((inv) => inv.monthLabel === nextMonth);

          return (
            <Card key={ret.id} className={cn(ret.status === "paused" && "opacity-70")}>
              <CardContent className="space-y-4 pt-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{ret.title}</span>
                      <span
                        className={cn(
                          "rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                          ret.status === "active"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-border bg-muted text-muted-foreground"
                        )}
                      >
                        {ret.status === "active" ? (isFr ? "Actif" : "Active") : isFr ? "En pause" : "Paused"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <CalendarClock className="mr-1 inline size-3.5" />
                      {client?.companyName ?? "—"} · {formatCurrency(ret.monthlyFeeHtCentimes, ret.currency, locale)} HT / mo ·{" "}
                      {isFr ? `facturé le ${ret.billingDay}` : `billed day ${ret.billingDay}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canViewProfit && <MarginBadge health={health} marginPercent={marginPct} locale={locale} />}
                    {canManage && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={alreadyHasNext || ret.status !== "active"}
                          onClick={() => {
                            const inv = generateRetainerInvoice(ret.id, nextMonth);
                            if (inv) {
                              toast.success(
                                isFr
                                  ? `Facture ${inv.invoiceNumber} générée pour ${nextMonth} !`
                                  : `Invoice ${inv.invoiceNumber} generated for ${nextMonth}!`
                              );
                            }
                          }}
                        >
                          <Receipt className="size-3.5" />
                          {alreadyHasNext
                            ? `${nextMonth} ✓`
                            : isFr
                              ? `Facturer ${nextMonth}`
                              : `Bill ${nextMonth}`}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0"
                          aria-label={ret.status === "active" ? "Pause retainer" : "Resume retainer"}
                          onClick={() => toggleRetainerStatus(ret.id)}
                        >
                          {ret.status === "active" ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          aria-label={`Delete ${ret.title}`}
                          onClick={() => {
                            deleteRetainer(ret.id);
                            toast.success(isFr ? "Abonnement supprimé." : "Retainer removed.");
                          }}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {ret.invoices.length > 0 && (
                  <div className="divide-y divide-border rounded-sm border border-border bg-muted/20">
                    {ret.invoices.map((inv) => {
                      const eff = effectiveMilestoneStatus(inv, DEMO_TODAY);
                      return (
                        <div key={inv.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-muted-foreground">{inv.invoiceNumber}</span>
                            <span className="font-medium">{inv.monthLabel}</span>
                            <MilestoneStatusBadge status={eff} locale={locale} />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold tabular-nums">
                              {formatCurrency(inv.amountTtcCentimes, ret.currency, locale)} TTC
                            </span>
                            <Link
                              href={`/i/${inv.token}`}
                              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-6 gap-1 px-2 text-[11px]")}
                            >
                              <ExternalLink className="size-3" />
                              PDF
                            </Link>
                            {canManage && eff !== "paid" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 gap-1 px-2 text-[11px]"
                                onClick={() => {
                                  setRetainerInvoiceStatus(ret.id, inv.id, "paid");
                                  toast.success(isFr ? "Facture marquée payée !" : "Invoice marked paid!");
                                }}
                              >
                                <CheckCircle2 className="size-3" />
                                {isFr ? "Payée" : "Paid"}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      )}
    </div>
  );
}
