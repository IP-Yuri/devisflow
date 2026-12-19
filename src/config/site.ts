// Everything a non-coder may want to change lives here. Afentikos edits this file first.
export type ThemeName = "premium" | "calm" | "souk" | "playful" | "corporate" | "minimal";

export const site = {
  name: "DevisFlow",
  tagline: "Trackable proposals, milestone invoices, and real project profit — in one workspace.",
  description: "DevisFlow helps small agencies and B2B studios send tiered proposals, automate milestone invoicing (HT/TVA/TTC), and track net profit per project.",
  theme: "corporate" as ThemeName,
  locale: "en",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  contactEmail: "hello@devisflow.example",
  hero: {
    title: "From quote to paid profit — without chasing PDFs",
    subtitle: "Send trackable 3-tier proposals (HT / TVA / TTC), turn approved deals into milestone invoices, and protect your margin on every project.",
    primaryCta: "Start free",
    secondaryCta: "See how it works",
  },
  problem: "Agencies lose hours and hidden margin every week between manual PDF quotes, forgotten deposits, and untracked extra costs.",
  steps: [
    { title: "Send a smart proposal", text: "Build a 3-tier quote or fixed price in FR or EN, share a private link, and see when your client opens it." },
    { title: "Auto-convert to milestones", text: "One click to approve splits the deal into deposit, midpoint, and final invoices with HT, TVA 20%, and TTC." },
    { title: "Protect real profit", text: "Log supplier costs and extra change orders to track collected cash and live margin per project." },
  ],
  benefits: [
    { icon: "Clock", title: "Know when clients read", text: "Track proposal views and time spent before following up." },
    { icon: "Smartphone", title: "Bilingual FR & EN", text: "Switch workspace and client links instantly between French and English." },
    { icon: "ShieldCheck", title: "Your studio stays private", text: "Strict row-level protection keeps every agency's clients and margins locked." },
    { icon: "Sparkles", title: "Ready for real B2B", text: "MAD, EUR, and USD support, HT/TVA/TTC math, legal ICE/IF/RC fields, and print-ready PDFs." },
  ],
  pricing: [
    { name: "Starter", price: "0 MAD", period: "demo preview", features: ["Up to 3 active proposals", "HT / TVA / TTC & print-ready PDF", "Bilingual FR / EN"], cta: "Start free", highlighted: false },
    { name: "Studio", price: "249 MAD", period: "per month (planned)", features: ["Unlimited proposals & projects", "Milestones, reminders & profit tracker", "Change orders & view tracking"], cta: "Join pilot", highlighted: true },
  ],
  faq: [
    { q: "Do I need to install anything?", a: "No. DevisFlow runs in your browser on phone and desktop." },
    { q: "Does it support HT, TVA 20%, and TTC?", a: "Yes. 20% TVA is the default and stays editable in Settings for exempt statuses. Profit is calculated on HT revenue." },
    { q: "Which currencies are supported?", a: "MAD by default, with EUR and USD selectable in Settings." },
    { q: "Is my studio data private?", a: "Yes. Each studio can only see its own clients, proposals, invoices, and margins." },
  ],
} as const;
