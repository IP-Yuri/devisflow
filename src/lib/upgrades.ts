import type { MarginHealth, Retainer, TeamRole } from "@/lib/types";

export type RetainerSummary = {
  activeCount: number;
  mrrHtCentimes: number;
  mrrTtcCentimes: number;
  monthlyCostsHtCentimes: number;
  monthlyProfitHtCentimes: number;
  marginPercent: number;
  health: MarginHealth;
};

export function computeRetainerSummary(
  retainers: Retainer[],
  thresholds: { green: number; amber: number } = { green: 40, amber: 20 }
): RetainerSummary {
  const active = retainers.filter((r) => r.status === "active");
  let mrrHtCentimes = 0;
  let mrrTtcCentimes = 0;
  let monthlyCostsHtCentimes = 0;

  for (const r of active) {
    mrrHtCentimes += r.monthlyFeeHtCentimes;
    mrrTtcCentimes += r.monthlyFeeHtCentimes + Math.round((r.monthlyFeeHtCentimes * r.tvaRatePercent) / 100);
    monthlyCostsHtCentimes += r.monthlyCostHtCentimes;
  }

  const monthlyProfitHtCentimes = mrrHtCentimes - monthlyCostsHtCentimes;
  const marginPercent =
    mrrHtCentimes > 0
      ? Math.round((monthlyProfitHtCentimes / mrrHtCentimes) * 1000) / 10
      : 0;

  let health: MarginHealth = "risk";
  if (marginPercent >= thresholds.green) health = "healthy";
  else if (marginPercent >= thresholds.amber) health = "watch";

  return {
    activeCount: active.length,
    mrrHtCentimes,
    mrrTtcCentimes,
    monthlyCostsHtCentimes,
    monthlyProfitHtCentimes,
    marginPercent,
    health,
  };
}

export type RolePermissions = {
  canViewProfit: boolean;
  canEditProposals: boolean;
  canManageInvoices: boolean;
  canManageSettings: boolean;
  canManageTeam: boolean;
  canManageRetainers: boolean;
};

export function getRolePermissions(role: TeamRole): RolePermissions {
  if (role === "owner") {
    return {
      canViewProfit: true,
      canEditProposals: true,
      canManageInvoices: true,
      canManageSettings: true,
      canManageTeam: true,
      canManageRetainers: true,
    };
  }
  if (role === "project_manager") {
    return {
      canViewProfit: false,
      canEditProposals: true,
      canManageInvoices: false,
      canManageSettings: false,
      canManageTeam: false,
      canManageRetainers: false,
    };
  }
  // accountant: sees invoices, taxes & profit numbers, read-only on proposals/team
  return {
    canViewProfit: true,
    canEditProposals: false,
    canManageInvoices: true,
    canManageSettings: false,
    canManageTeam: false,
    canManageRetainers: true,
  };
}
