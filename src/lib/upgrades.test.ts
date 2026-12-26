import { describe, expect, it } from "vitest";
import { computeRetainerSummary, getRolePermissions } from "./upgrades";
import type { Retainer } from "./types";

const sampleRetainers: Retainer[] = [
  {
    id: "r1",
    clientId: "c1",
    title: "Social & Paid Media",
    currency: "MAD",
    tvaRatePercent: 20,
    monthlyFeeHtCentimes: 1_200_000, // 12,000 MAD HT
    monthlyCostHtCentimes: 400_000,  // 4,000 MAD cost
    billingDay: 1,
    status: "active",
    invoices: [],
    createdAt: "2026-10-01",
  },
  {
    id: "r2",
    clientId: "c2",
    title: "Paused SEO",
    currency: "MAD",
    tvaRatePercent: 20,
    monthlyFeeHtCentimes: 800_000,
    monthlyCostHtCentimes: 100_000,
    billingDay: 5,
    status: "paused",
    invoices: [],
    createdAt: "2026-09-01",
  },
];

describe("DevisFlow paid-plan upgrade logic", () => {
  it("computes MRR, costs, and HT profit strictly across active retainers", () => {
    const summary = computeRetainerSummary(sampleRetainers, { green: 40, amber: 20 });
    expect(summary.activeCount).toBe(1);
    expect(summary.mrrHtCentimes).toBe(1_200_000);
    expect(summary.mrrTtcCentimes).toBe(1_440_000);
    expect(summary.monthlyCostsHtCentimes).toBe(400_000);
    expect(summary.monthlyProfitHtCentimes).toBe(800_000);
    expect(summary.marginPercent).toBe(66.7);
    expect(summary.health).toBe("healthy");
  });

  it("enforces role permissions for owner, project_manager, and accountant", () => {
    const owner = getRolePermissions("owner");
    const pm = getRolePermissions("project_manager");
    const acct = getRolePermissions("accountant");

    expect(owner.canViewProfit && owner.canManageTeam && owner.canManageSettings).toBe(true);
    expect(pm.canEditProposals).toBe(true);
    expect(pm.canViewProfit).toBe(false);
    expect(pm.canManageSettings).toBe(false);
    expect(acct.canManageInvoices && acct.canViewProfit).toBe(true);
    expect(acct.canEditProposals || acct.canManageTeam).toBe(false);
  });
});
