"use client";

import type { Locale } from "@/lib/i18n";
import type { MarginHealth, MilestoneStatus, ProposalStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ProposalStatusBadge({ status, locale }: { status: ProposalStatus; locale: Locale }) {
  const labels: Record<ProposalStatus, Record<Locale, string>> = {
    draft: { en: "Draft", fr: "Brouillon" },
    sent: { en: "Sent", fr: "Envoyé" },
    viewed: { en: "Viewed", fr: "Lu" },
    approved: { en: "Approved", fr: "Approuvé" },
    declined: { en: "Declined", fr: "Refusé" },
  };
  const styles: Record<ProposalStatus, string> = {
    draft: "border-border bg-muted text-muted-foreground",
    sent: "border-border bg-secondary text-foreground",
    viewed: "border-amber-200 bg-amber-50 text-amber-800",
    approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
    declined: "border-rose-200 bg-rose-50 text-rose-800",
  };
  return (
    <span className={cn("inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide", styles[status])}>
      {labels[status][locale]}
    </span>
  );
}

export function MilestoneStatusBadge({ status, locale }: { status: MilestoneStatus; locale: Locale }) {
  const labels: Record<MilestoneStatus, Record<Locale, string>> = {
    upcoming: { en: "Upcoming", fr: "À venir" },
    sent: { en: "Sent", fr: "Envoyée" },
    paid: { en: "Paid", fr: "Payée" },
    overdue: { en: "Overdue", fr: "En retard" },
  };
  const styles: Record<MilestoneStatus, string> = {
    upcoming: "border-border bg-muted text-muted-foreground",
    sent: "border-border bg-secondary text-foreground",
    paid: "border-emerald-200 bg-emerald-50 text-emerald-800",
    overdue: "border-rose-200 bg-rose-50 text-rose-800",
  };
  return (
    <span className={cn("inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide", styles[status])}>
      {labels[status][locale]}
    </span>
  );
}

export function MarginBadge({
  health,
  marginPercent,
  locale,
}: {
  health: MarginHealth;
  marginPercent: number;
  locale: Locale;
}) {
  const labels: Record<MarginHealth, Record<Locale, string>> = {
    healthy: { en: "Healthy", fr: "Sain" },
    watch: { en: "Watch", fr: "À surveiller" },
    risk: { en: "At risk", fr: "Risque" },
  };
  const styles: Record<MarginHealth, string> = {
    healthy: "border-emerald-200 bg-emerald-50 text-emerald-800",
    watch: "border-amber-200 bg-amber-50 text-amber-800",
    risk: "border-rose-200 bg-rose-50 text-rose-800",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11px] font-semibold tabular-nums", styles[health])}>
      <span
        className={cn(
          "size-1.5 rounded-full",
          health === "healthy" ? "bg-emerald-600" : health === "watch" ? "bg-amber-600" : "bg-rose-600"
        )}
      />
      {marginPercent}% · {labels[health][locale]}
    </span>
  );
}
