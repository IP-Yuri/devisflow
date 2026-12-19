import type {
  ChangeOrder,
  CurrencyCode,
  MarginHealth,
  Milestone,
  MilestoneStatus,
  Project,
  ProjectCost,
} from "@/lib/types";
import type { Locale } from "@/lib/i18n";

export type TaxBreakdown = {
  htCentimes: number;
  tvaCentimes: number;
  ttcCentimes: number;
  tvaRatePercent: number;
};

export function toCentimes(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Amount must be a non-negative number");
  }
  return Math.round(amount * 100);
}

export function formatCurrency(
  centimes: number,
  currency: CurrencyCode = "MAD",
  locale: Locale = "en"
): string {
  const numLocale = locale === "fr" ? "fr-FR" : "en-US";
  const value = new Intl.NumberFormat(numLocale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(centimes / 100);

  if (currency === "MAD") return `${value} MAD`;
  if (currency === "EUR") return locale === "fr" ? `${value} €` : `€${value}`;
  return `$${value}`;
}

export function computeTaxBreakdown(
  htCentimes: number,
  tvaRatePercent: number
): TaxBreakdown {
  if (!Number.isFinite(htCentimes) || htCentimes < 0) {
    throw new Error("HT amount must be a non-negative number");
  }
  if (!Number.isFinite(tvaRatePercent) || tvaRatePercent < 0 || tvaRatePercent > 50) {
    throw new Error("TVA rate must be between 0% and 50%");
  }
  const cleanHt = Math.round(htCentimes);
  const tvaCentimes = Math.round((cleanHt * tvaRatePercent) / 100);
  return {
    htCentimes: cleanHt,
    tvaCentimes,
    ttcCentimes: cleanHt + tvaCentimes,
    tvaRatePercent,
  };
}

export type SplitInput = {
  label: string;
  percentage: number;
  dueDate: string;
};

export type SplitAllocation = {
  label: string;
  percentage: number;
  dueDate: string;
  amountHtCentimes: number;
  tvaCentimes: number;
  amountTtcCentimes: number;
};

/**
 * Splits HT, TVA, and TTC across milestones using integer centimes so the sum
 * of every column matches the approved quote total with zero rounding error.
 */
export function splitMilestones(
  totalHtCentimes: number,
  tvaRatePercent: number,
  splits: SplitInput[]
): SplitAllocation[] {
  if (splits.length === 0) {
    throw new Error("At least one milestone is required");
  }
  const pctSum = splits.reduce((acc, s) => acc + s.percentage, 0);
  if (Math.round(pctSum * 100) !== 10000) {
    throw new Error("Milestone percentages must add up to 100%");
  }

  const total = computeTaxBreakdown(totalHtCentimes, tvaRatePercent);
  let remainingHt = total.htCentimes;
  let remainingTva = total.tvaCentimes;

  return splits.map((split, index) => {
    const isLast = index === splits.length - 1;
    const ht = isLast
      ? remainingHt
      : Math.round((total.htCentimes * split.percentage) / 100);
    const tva = isLast
      ? remainingTva
      : Math.round((total.tvaCentimes * split.percentage) / 100);
    remainingHt -= ht;
    remainingTva -= tva;

    return {
      label: split.label,
      percentage: split.percentage,
      dueDate: split.dueDate,
      amountHtCentimes: ht,
      tvaCentimes: tva,
      amountTtcCentimes: ht + tva,
    };
  });
}

export function effectiveMilestoneStatus(
  milestone: Pick<Milestone, "status" | "dueDate">,
  todayIso: string = new Date().toISOString().slice(0, 10)
): MilestoneStatus {
  if (milestone.status === "paid") return "paid";
  if (milestone.dueDate < todayIso) return "overdue";
  return milestone.status;
}

export type ProjectFinancials = {
  revenueHtCentimes: number;
  revenueTvaCentimes: number;
  revenueTtcCentimes: number;
  extrasHtCentimes: number;
  collectedTtcCentimes: number;
  waitingTtcCentimes: number;
  overdueTtcCentimes: number;
  totalCostsHtCentimes: number;
  netProfitHtCentimes: number;
  marginPercent: number;
  health: MarginHealth;
};

/**
 * Computes live project financials strictly on HT revenue so collected TVA
 * never artificially inflates studio profit or margin percentage.
 */
export function computeProjectFinancials(
  project: Pick<Project, "baseRevenueHtCentimes" | "tvaRatePercent" | "milestones" | "costs" | "changeOrders">,
  thresholds: { green: number; amber: number } = { green: 40, amber: 20 },
  todayIso: string = new Date().toISOString().slice(0, 10)
): ProjectFinancials {
  const activeExtras: ChangeOrder[] = project.changeOrders.filter(
    (c) => c.status === "approved" || c.status === "billed"
  );
  const extrasHtCentimes = activeExtras.reduce((sum, c) => sum + c.priceHtCentimes, 0);
  const revenueHtCentimes = project.baseRevenueHtCentimes + extrasHtCentimes;
  const tax = computeTaxBreakdown(revenueHtCentimes, project.tvaRatePercent);

  const directCosts = project.costs.reduce((sum: number, c: ProjectCost) => sum + c.amountHtCentimes, 0);
  const extraLinkedCosts = activeExtras.reduce((sum, c) => sum + c.linkedCostHtCentimes, 0);
  const totalCostsHtCentimes = directCosts + extraLinkedCosts;

  const netProfitHtCentimes = revenueHtCentimes - totalCostsHtCentimes;
  const marginPercent =
    revenueHtCentimes > 0
      ? Math.round((netProfitHtCentimes / revenueHtCentimes) * 1000) / 10
      : 0;

  let health: MarginHealth = "risk";
  if (marginPercent >= thresholds.green) {
    health = "healthy";
  } else if (marginPercent >= thresholds.amber) {
    health = "watch";
  }

  let collectedTtcCentimes = 0;
  let waitingTtcCentimes = 0;
  let overdueTtcCentimes = 0;

  for (const m of project.milestones) {
    const status = effectiveMilestoneStatus(m, todayIso);
    if (status === "paid") {
      collectedTtcCentimes += m.amountTtcCentimes;
    } else if (status === "overdue") {
      overdueTtcCentimes += m.amountTtcCentimes;
    } else {
      waitingTtcCentimes += m.amountTtcCentimes;
    }
  }

  return {
    revenueHtCentimes: tax.htCentimes,
    revenueTvaCentimes: tax.tvaCentimes,
    revenueTtcCentimes: tax.ttcCentimes,
    extrasHtCentimes,
    collectedTtcCentimes,
    waitingTtcCentimes,
    overdueTtcCentimes,
    totalCostsHtCentimes,
    netProfitHtCentimes,
    marginPercent,
    health,
  };
}

export function buildReminderMessage(params: {
  locale: Locale;
  channel: "whatsapp" | "email";
  studioName: string;
  clientContact: string;
  invoiceNumber: string;
  milestoneLabel: string;
  amountTtcCentimes: number;
  currency: CurrencyCode;
  dueDate: string;
  invoiceUrl: string;
}): string {
  const formattedAmount = formatCurrency(params.amountTtcCentimes, params.currency, params.locale);
  if (params.locale === "fr") {
    if (params.channel === "whatsapp") {
      return `Bonjour ${params.clientContact}, petit rappel amical concernant la facture ${params.invoiceNumber} (${params.milestoneLabel}) d'un montant de ${formattedAmount} TTC, à échéance du ${params.dueDate}. Vous pouvez la consulter et la télécharger ici : ${params.invoiceUrl} — Merci ! ${params.studioName}`;
    }
    return `Objet : Rappel facture ${params.invoiceNumber} — ${params.studioName}\n\nBonjour ${params.clientContact},\n\nNous espérons que vous allez bien. Voici un rappel concernant la facture ${params.invoiceNumber} (${params.milestoneLabel}) d'un montant de ${formattedAmount} TTC, arrivée à échéance le ${params.dueDate}.\n\nLien de consultation et téléchargement PDF : ${params.invoiceUrl}\n\nN'hésitez pas si vous avez la moindre question.\n\nBien cordialement,\n${params.studioName}`;
  }
  if (params.channel === "whatsapp") {
    return `Hi ${params.clientContact}, quick friendly reminder for invoice ${params.invoiceNumber} (${params.milestoneLabel}) of ${formattedAmount} incl. tax, due ${params.dueDate}. View or download the PDF here: ${params.invoiceUrl} — Thanks! ${params.studioName}`;
  }
  return `Subject: Reminder — Invoice ${params.invoiceNumber} from ${params.studioName}\n\nHi ${params.clientContact},\n\nJust a quick reminder regarding invoice ${params.invoiceNumber} (${params.milestoneLabel}) for ${formattedAmount} incl. tax, due on ${params.dueDate}.\n\nView and download the PDF invoice here: ${params.invoiceUrl}\n\nLet us know if you need anything else.\n\nBest regards,\n${params.studioName}`;
}
