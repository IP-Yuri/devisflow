import { describe, expect, it } from "vitest";
import {
  buildReminderMessage,
  computeProjectFinancials,
  computeTaxBreakdown,
  effectiveMilestoneStatus,
  formatCurrency,
  splitMilestones,
} from "./finance";

describe("DevisFlow finance engine", () => {
  it("computes HT, 20% TVA, and TTC accurately in integer centimes", () => {
    const tax = computeTaxBreakdown(3_000_000, 20); // 30,000 MAD HT
    expect(tax.htCentimes).toBe(3_000_000);
    expect(tax.tvaCentimes).toBe(600_000);
    expect(tax.ttcCentimes).toBe(3_600_000);
  });

  it("supports 0% TVA for exempt studios", () => {
    const tax = computeTaxBreakdown(1_500_000, 0);
    expect(tax.tvaCentimes).toBe(0);
    expect(tax.ttcCentimes).toBe(1_500_000);
  });

  it("rejects invalid negative amounts or extreme tax rates", () => {
    expect(() => computeTaxBreakdown(-100, 20)).toThrow();
    expect(() => computeTaxBreakdown(1000, 80)).toThrow();
  });

  it("splits milestones with zero rounding error even on odd centimes", () => {
    const allocations = splitMilestones(10_001, 20, [
      { label: "Deposit", percentage: 40, dueDate: "2026-12-20" },
      { label: "Midpoint", percentage: 30, dueDate: "2027-01-10" },
      { label: "Final", percentage: 30, dueDate: "2027-01-30" },
    ]);
    const total = computeTaxBreakdown(10_001, 20);
    expect(allocations.reduce((s, m) => s + m.amountHtCentimes, 0)).toBe(total.htCentimes);
    expect(allocations.reduce((s, m) => s + m.tvaCentimes, 0)).toBe(total.tvaCentimes);
    expect(allocations.reduce((s, m) => s + m.amountTtcCentimes, 0)).toBe(total.ttcCentimes);
  });

  it("rejects milestone splits that do not total 100%", () => {
    expect(() =>
      splitMilestones(100_000, 20, [
        { label: "Deposit", percentage: 50, dueDate: "2026-12-20" },
        { label: "Final", percentage: 40, dueDate: "2027-01-20" },
      ])
    ).toThrow();
  });

  it("marks unpaid past-due milestones as overdue automatically", () => {
    expect(effectiveMilestoneStatus({ status: "sent", dueDate: "2026-12-01" }, "2026-12-19")).toBe("overdue");
    expect(effectiveMilestoneStatus({ status: "paid", dueDate: "2026-12-01" }, "2026-12-19")).toBe("paid");
    expect(effectiveMilestoneStatus({ status: "upcoming", dueDate: "2027-01-01" }, "2026-12-19")).toBe("upcoming");
  });

  it("computes profit strictly on HT revenue and assigns margin health badges", () => {
    const project = {
      baseRevenueHtCentimes: 3_000_000, // 30,000 MAD HT
      tvaRatePercent: 20,
      milestones: [
        {
          id: "m1",
          token: "t1",
          projectId: "p1",
          invoiceNumber: "INV-001",
          label: "Deposit",
          percentage: 40,
          amountHtCentimes: 1_200_000,
          tvaCentimes: 240_000,
          amountTtcCentimes: 1_440_000,
          dueDate: "2026-12-01",
          status: "paid" as const,
          paidAt: "2026-12-02",
        },
        {
          id: "m2",
          token: "t2",
          projectId: "p1",
          invoiceNumber: "INV-002",
          label: "Final",
          percentage: 60,
          amountHtCentimes: 1_800_000,
          tvaCentimes: 360_000,
          amountTtcCentimes: 2_160_000,
          dueDate: "2026-12-10",
          status: "sent" as const,
          paidAt: null,
        },
      ],
      costs: [
        { id: "c1", projectId: "p1", category: "supplier" as const, description: "Print", amountHtCentimes: 1_000_000, date: "2026-12-05", note: "" },
      ],
      changeOrders: [
        {
          id: "co1",
          projectId: "p1",
          title: "Rush social kit",
          description: "Extra 6 templates",
          priceHtCentimes: 500_000,
          tvaCentimes: 100_000,
          priceTtcCentimes: 600_000,
          linkedCostHtCentimes: 150_000,
          status: "approved" as const,
          date: "2026-12-08",
        },
      ],
    };

    const result = computeProjectFinancials(project, { green: 40, amber: 20 }, "2026-12-19");
    // Revenue HT = 30,000 + 5,000 = 35,000 MAD; Costs = 10,000 + 1,500 = 11,500 MAD; Profit = 23,500 MAD (67.1%)
    expect(result.revenueHtCentimes).toBe(3_500_000);
    expect(result.revenueTvaCentimes).toBe(700_000);
    expect(result.totalCostsHtCentimes).toBe(1_150_000);
    expect(result.netProfitHtCentimes).toBe(2_350_000);
    expect(result.marginPercent).toBe(67.1);
    expect(result.health).toBe("healthy");
    expect(result.collectedTtcCentimes).toBe(1_440_000);
    expect(result.overdueTtcCentimes).toBe(2_160_000);

    // Watch & risk boundaries
    expect(
      computeProjectFinancials({ ...project, changeOrders: [], costs: [{ ...project.costs[0], amountHtCentimes: 2_000_000 }] }, { green: 40, amber: 20 }).health
    ).toBe("watch");
    expect(
      computeProjectFinancials({ ...project, changeOrders: [], costs: [{ ...project.costs[0], amountHtCentimes: 2_600_000 }] }, { green: 40, amber: 20 }).health
    ).toBe("risk");
  });

  it("formats MAD, EUR, and USD and creates bilingual reminder messages", () => {
    expect(formatCurrency(3_000_000, "MAD", "en")).toBe("30,000 MAD");
    expect(formatCurrency(3_000_000, "EUR", "fr")).toContain("€");
    expect(formatCurrency(3_000_000, "USD", "en")).toBe("$30,000");

    const frMsg = buildReminderMessage({
      locale: "fr",
      channel: "whatsapp",
      studioName: "Atlas Studio",
      clientContact: "Salma",
      invoiceNumber: "FAC-2026-002",
      milestoneLabel: "Intermédiaire 30 %",
      amountTtcCentimes: 1_080_000,
      currency: "MAD",
      dueDate: "2026-12-10",
      invoiceUrl: "https://example.com/i/abc",
    });
    expect(frMsg).toContain("FAC-2026-002");
    expect(frMsg).toContain("Salma");
  });
});
