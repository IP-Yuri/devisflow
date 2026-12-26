import type {
  AlertItem,
  AlertPreferences,
  Retainer,
  ServiceTemplate,
  TeamMember,
} from "@/lib/types";
import { computeTaxBreakdown } from "@/lib/finance";

export function createDefaultTemplates(): ServiceTemplate[] {
  return [
    {
      id: "tpl-brand",
      name: "Brand Identity Pack",
      category: "Branding",
      mode: "tiered",
      summary: "Complete visual identity, guidelines, and launch collateral designed to stand out.",
      tiers: [
        {
          id: "tpl-brand-1",
          name: "Essential",
          description: "Fast logo & style foundation.",
          priceHtCentimes: 1_500_000,
          timeline: "2 weeks",
          deliverables: ["Primary logo & variations", "Color palette & typography", "Print-ready exports"],
          recommended: false,
        },
        {
          id: "tpl-brand-2",
          name: "Standard",
          description: "Full brand system & brand guide.",
          priceHtCentimes: 2_800_000,
          timeline: "4 weeks",
          deliverables: ["Complete visual identity", "Stationery / menu suite", "PDF brand guidelines", "10 social templates"],
          recommended: true,
        },
        {
          id: "tpl-brand-3",
          name: "Premium",
          description: "Brand identity + launch creative direction.",
          priceHtCentimes: 4_200_000,
          timeline: "6 weeks",
          deliverables: ["Everything in Standard", "Art direction & photo shoot brief", "Launch campaign visuals", "30-day design support"],
          recommended: false,
        },
      ],
    },
    {
      id: "tpl-web",
      name: "Bilingual Showcase Website",
      category: "Web & Digital",
      mode: "tiered",
      summary: "Fast, mobile-first bilingual FR/EN website built to turn visitors into qualified leads.",
      tiers: [
        {
          id: "tpl-web-1",
          name: "Essential",
          description: "Clean 1-page launch site.",
          priceHtCentimes: 1_800_000,
          timeline: "2 weeks",
          deliverables: ["Single-page responsive design", "Lead capture form", "Basic SEO setup"],
          recommended: false,
        },
        {
          id: "tpl-web-2",
          name: "Standard",
          description: "Multi-page FR/EN company site.",
          priceHtCentimes: 3_400_000,
          timeline: "5 weeks",
          deliverables: ["Up to 6 bilingual FR/EN pages", "Mobile optimization & speed tuning", "Google indexing basics", "2 revision rounds"],
          recommended: true,
        },
        {
          id: "tpl-web-3",
          name: "Premium",
          description: "Custom site + copywriting + CMS.",
          priceHtCentimes: 5_000_000,
          timeline: "7 weeks",
          deliverables: ["Everything in Standard", "Editable blog/portfolio CMS", "Conversion copywriting polish", "Analytics setup"],
          recommended: false,
        },
      ],
    },
    {
      id: "tpl-event",
      name: "Corporate Event Visual Suite",
      category: "Events & Print",
      mode: "fixed",
      summary: "Fixed-scope stage graphics, keynote deck, and attendee print suite for corporate summits.",
      tiers: [
        {
          id: "tpl-event-1",
          name: "Forfait Event",
          description: "Complete turnkey event visuals.",
          priceHtCentimes: 2_400_000,
          timeline: "3 weeks",
          deliverables: ["Keynote master deck (30+ slides)", "Stage LED backdrop & roll-ups", "Badges, lanyards & signage print files"],
          recommended: true,
        },
      ],
    },
  ];
}

export function createDefaultRetainers(): Retainer[] {
  const nouraTax = computeTaxBreakdown(850_000, 20);
  const kinetixTax = computeTaxBreakdown(1_400_000, 20);
  return [
    {
      id: "ret-noura",
      clientId: "cli-noura",
      title: "Social Content & Monthly Menu Updates",
      currency: "MAD",
      tvaRatePercent: 20,
      monthlyFeeHtCentimes: 850_000,
      monthlyCostHtCentimes: 250_000,
      billingDay: 1,
      status: "active",
      invoices: [
        {
          id: "ri-noura-11",
          token: "ret-noura-2026-11",
          invoiceNumber: "ABO-2026-111",
          monthLabel: "2026-11",
          amountHtCentimes: nouraTax.htCentimes,
          tvaCentimes: nouraTax.tvaCentimes,
          amountTtcCentimes: nouraTax.ttcCentimes,
          dueDate: "2026-11-05",
          status: "paid",
          paidAt: "2026-11-04T11:00:00Z",
        },
        {
          id: "ri-noura-12",
          token: "ret-noura-2026-12",
          invoiceNumber: "ABO-2026-121",
          monthLabel: "2026-12",
          amountHtCentimes: nouraTax.htCentimes,
          tvaCentimes: nouraTax.tvaCentimes,
          amountTtcCentimes: nouraTax.ttcCentimes,
          dueDate: "2026-12-05",
          status: "sent",
          paidAt: null,
        },
      ],
      createdAt: "2026-10-15T10:00:00Z",
    },
    {
      id: "ret-kinetix",
      clientId: "cli-kinetix",
      title: "Brand Design & Deck Support Retainer",
      currency: "MAD",
      tvaRatePercent: 20,
      monthlyFeeHtCentimes: 1_400_000,
      monthlyCostHtCentimes: 520_000,
      billingDay: 1,
      status: "active",
      invoices: [
        {
          id: "ri-kinetix-12",
          token: "ret-kinetix-2026-12",
          invoiceNumber: "ABO-2026-122",
          monthLabel: "2026-12",
          amountHtCentimes: kinetixTax.htCentimes,
          tvaCentimes: kinetixTax.tvaCentimes,
          amountTtcCentimes: kinetixTax.ttcCentimes,
          dueDate: "2026-12-28",
          status: "paid",
          paidAt: "2026-12-18T14:20:00Z",
        },
      ],
      createdAt: "2026-11-01T09:00:00Z",
    },
  ];
}

export function createDefaultAlerts(): AlertItem[] {
  return [
    {
      id: "al-1",
      kind: "view",
      entityType: "proposal",
      entityId: "prop-vero",
      token: "demo-vero-2026",
      titleEn: "Proposal opened on mobile",
      titleFr: "Proposition ouverte sur mobile",
      detailEn: "Vero Interiors read DEV-2026-015 for 2 min 25 s.",
      detailFr: "Vero Interiors a lu DEV-2026-015 pendant 2 min 25 s.",
      read: false,
      createdAt: "2026-12-19T10:42:00Z",
    },
    {
      id: "al-2",
      kind: "approval",
      entityType: "proposal",
      entityId: "prop-noura",
      token: "demo-noura-2026",
      titleEn: "Proposal approved — 30,000 MAD HT",
      titleFr: "Proposition approuvée — 30 000 MAD HT",
      detailEn: "Salma Benali approved Standard tier on DEV-2026-014.",
      detailFr: "Salma Benali a approuvé l'offre Standard sur DEV-2026-014.",
      read: false,
      createdAt: "2026-11-26T16:40:00Z",
    },
    {
      id: "al-3",
      kind: "retainer",
      entityType: "retainer",
      entityId: "ret-noura",
      titleEn: "December retainer invoice sent",
      titleFr: "Facture d'abonnement décembre envoyée",
      detailEn: "ABO-2026-121 for Noura Café SARL (10,200 MAD TTC).",
      detailFr: "ABO-2026-121 pour Noura Café SARL (10 200 MAD TTC).",
      read: true,
      createdAt: "2026-12-01T08:00:00Z",
    },
  ];
}

export function createDefaultAlertPreferences(): AlertPreferences {
  return {
    notifyOnView: true,
    notifyOnApproval: true,
    notifyOnRevision: true,
    notifyOnRetainer: true,
    digestEmail: "bonjour@atlascreative.example",
  };
}

export function createDefaultTeam(): TeamMember[] {
  return [
    {
      id: "tm-owner",
      name: "Amine El Amrani",
      email: "amine@atlascreative.example",
      role: "owner",
      status: "active",
      addedAt: "2026-10-01",
    },
    {
      id: "tm-pm",
      name: "Nadia Berrada",
      email: "nadia@atlascreative.example",
      role: "project_manager",
      status: "active",
      addedAt: "2026-11-10",
    },
    {
      id: "tm-acct",
      name: "Omar Chraibi",
      email: "omar.finance@atlascreative.example",
      role: "accountant",
      status: "invited",
      addedAt: "2026-12-12",
    },
  ];
}
