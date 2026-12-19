export type Locale = "en" | "fr";

export const copy = {
  en: {
    nav: {
      how: "How it works",
      pricing: "Pricing",
      login: "Log in",
      cta: "Start free",
      demoBadge: "Bilingual FR / EN · MAD, EUR, USD",
    },
    hero: {
      eyebrow: "Built for agencies & B2B studios (2–15 people)",
      title: "From proposal to paid profit — without chasing PDFs",
      subtitle:
        "Send trackable 3-tier quotes with HT, TVA 20% & TTC, convert approved deals into milestone invoices, and protect your real margin on every project.",
      primaryCta: "Start free",
      secondaryCta: "See how it works",
      trustLine: "No install · Works on phone & desktop · Print-ready PDFs",
    },
    mockup: {
      liveLabel: "Proposal opened 2× · 4 min ago",
      project: "Noura Café — Rebrand & Launch",
      client: "Casablanca · MAD · HT + TVA 20%",
      tiers: [
        { name: "Essential", price: "18,000 MAD", note: "Logo & kit", active: false },
        { name: "Standard", price: "30,000 MAD", note: "Approved · HT", active: true },
        { name: "Premium", price: "45,000 MAD", note: "Full + event", active: false },
      ],
      htLabel: "Subtotal HT",
      htValue: "30,000 MAD",
      tvaLabel: "TVA (20%)",
      tvaValue: "6,000 MAD",
      ttcLabel: "Total TTC",
      ttcValue: "36,000 MAD",
      milestonesLabel: "Auto-created milestones",
      milestones: [
        { label: "Deposit 40%", amount: "14,400 MAD", status: "Paid" },
        { label: "Midpoint 30%", amount: "10,800 MAD", status: "Sent" },
        { label: "Final 30%", amount: "10,800 MAD", status: "Upcoming" },
      ],
      profitLabel: "Live profit (HT)",
      profitValue: "22,500 MAD",
      marginBadge: "75% · Healthy",
    },
    problem: {
      eyebrow: "The real problem",
      title: "Agencies don't lose money on talent — they lose it in the gap",
      items: [
        { stat: "3 hrs", text: "spent rebuilding custom PDF quotes with no clue if the client read them." },
        { stat: "14+ days", text: "late on milestone deposits because follow-ups sit buried in WhatsApp." },
        { stat: "−18%", text: "silent margin leak from untracked freelancers, suppliers, and rush tweaks." },
      ],
    },
    steps: {
      eyebrow: "How it works",
      title: "One calm flow from first quote to final margin",
      items: [
        {
          title: "Send a trackable proposal",
          text: "Build 3 tiers or 1 fixed quote in FR or EN. Share a private link, know when it's opened, and let clients approve with a print-ready « Bon pour accord » PDF.",
        },
        {
          title: "Auto-convert to milestones & invoices",
          text: "Approved deals split cleanly into deposit, midpoint, and final invoices showing HT, TVA 20%, TTC, and optional ICE / IF / RC details.",
        },
        {
          title: "Track costs, extras & real profit",
          text: "Log subcontractor costs and 10-second Change Orders. Profit is computed on HT revenue with Healthy / Watch / At-risk alerts.",
        },
      ],
    },
    benefits: {
      eyebrow: "Why studios switch",
      title: "Everything B2B agencies need — nothing they don't",
      items: [
        { icon: "Eye", title: "Real view tracking", text: "See open counts and last-seen times before sending a polite nudge." },
        { icon: "Languages", title: "True bilingual FR / EN", text: "Switch your workspace and every client proposal or invoice in one click." },
        { icon: "FileCheck2", title: "Print-ready PDF & legal fields", text: "Built-in HT/TVA/TTC math, optional ICE/IF/RC/Address, and Bon pour accord block." },
        { icon: "TrendingUp", title: "Margin shield & Change Orders", text: "Log scope additions fast so extra revisions never eat your profit silently." },
        { icon: "ShieldCheck", title: "Private by design", text: "Every studio's clients, quotes, and margins stay strictly isolated." },
        { icon: "Smartphone", title: "MAD, EUR & USD ready", text: "Default MAD with configurable TVA rate and profit alert thresholds in Settings." },
      ],
    },
    pricing: {
      eyebrow: "Simple pricing",
      title: "Built to pay for itself on your very first invoice",
      note: "Planned pilot pricing — no credit card required to explore the preview.",
      popular: "Popular",
      plans: [
        {
          name: "Starter",
          price: "0 MAD",
          period: "demo preview",
          features: [
            "Up to 3 active proposals",
            "3-tier or fixed-price quotes",
            "HT / TVA 20% / TTC & print-ready PDF",
            "Bilingual FR / EN interface",
          ],
          cta: "Start free",
          highlighted: false,
        },
        {
          name: "Studio",
          price: "249 MAD",
          period: "per month (planned)",
          features: [
            "Unlimited proposals, clients & projects",
            "View tracking & automatic milestones",
            "1-click FR/EN WhatsApp & email reminders",
            "Costs, Change Orders & profit alerts",
            "ICE / IF / RC / Address invoice fields",
          ],
          cta: "Join early pilot",
          highlighted: true,
        },
      ],
    },
    faq: {
      eyebrow: "Questions",
      title: "Good to know before starting",
      items: [
        {
          q: "Do I need to install anything?",
          a: "No. DevisFlow runs smoothly in your browser on phone, tablet, and desktop.",
        },
        {
          q: "How do HT, TVA 20%, and TTC work?",
          a: "20% TVA is enabled by default and shown cleanly alongside HT and TTC on every quote and invoice. You can edit the rate (e.g., 0% if exempt) in Settings. Profit is always calculated on HT revenue so tax never inflates your margin.",
        },
        {
          q: "Can I quote international clients in EUR or USD?",
          a: "Yes. MAD is the default currency, and you can switch between MAD, EUR, and USD in Settings.",
        },
        {
          q: "Is our studio data private?",
          a: "Yes. Each studio account is locked down so only your studio can access its clients, proposals, invoices, and margins.",
        },
        {
          q: "Do invoices cover Moroccan B2B legal fields?",
          a: "Optional ICE, IF, RC, patente, and address fields are included for both your studio and your clients. Always confirm mandatory invoice rules for your status with an accountant.",
        },
      ],
    },
    ctaBanner: {
      title: "Stop guessing which projects actually made money",
      subtitle: "Create your studio workspace in under a minute.",
      button: "Start free",
    },
    footer: {
      tagline: "Trackable proposals, milestone invoices, and real project profit.",
      terms: "Terms",
      privacy: "Privacy",
      contact: "Contact",
    },
  },
  fr: {
    nav: {
      how: "Comment ça marche",
      pricing: "Tarifs",
      login: "Connexion",
      cta: "Commencer",
      demoBadge: "Bilingue FR / EN · MAD, EUR, USD",
    },
    hero: {
      eyebrow: "Conçu pour les agences & studios B2B (2 à 15 personnes)",
      title: "Du devis au bénéfice encaissé — sans courir après les PDF",
      subtitle:
        "Envoyez des propositions en 3 options (HT, TVA 20 % et TTC), transformez-les en factures d'acompte et suivez votre vraie marge sur chaque projet.",
      primaryCta: "Commencer gratuitement",
      secondaryCta: "Voir comment ça marche",
      trustLine: "Sans installation · Mobile & ordinateur · PDF prêts à imprimer",
    },
    mockup: {
      liveLabel: "Devis ouvert 2× · il y a 4 min",
      project: "Noura Café — Refonte & Lancement",
      client: "Casablanca · MAD · HT + TVA 20 %",
      tiers: [
        { name: "Essentiel", price: "18 000 MAD", note: "Logo & kit", active: false },
        { name: "Standard", price: "30 000 MAD", note: "Approuvé · HT", active: true },
        { name: "Premium", price: "45 000 MAD", note: "Complet + event", active: false },
      ],
      htLabel: "Total HT",
      htValue: "30 000 MAD",
      tvaLabel: "TVA (20 %)",
      tvaValue: "6 000 MAD",
      ttcLabel: "Total TTC",
      ttcValue: "36 000 MAD",
      milestonesLabel: "Échéances créées automatiquement",
      milestones: [
        { label: "Acompte 40 %", amount: "14 400 MAD", status: "Payé" },
        { label: "Intermédiaire 30 %", amount: "10 800 MAD", status: "Envoyé" },
        { label: "Solde 30 %", amount: "10 800 MAD", status: "À venir" },
      ],
      profitLabel: "Bénéfice net (HT)",
      profitValue: "22 500 MAD",
      marginBadge: "75 % · Sain",
    },
    problem: {
      eyebrow: "Le vrai problème",
      title: "Les agences ne perdent pas sur leur talent — mais entre deux fichiers",
      items: [
        { stat: "3 h", text: "perdues à refaire des devis PDF sans savoir si le client les a ouverts." },
        { stat: "14+ j", text: "de retard sur les acomptes oubliés dans les discussions WhatsApp." },
        { stat: "−18 %", text: "de marge grignotée en silence par les freelances, fournisseurs et retouches." },
      ],
    },
    steps: {
      eyebrow: "Comment ça marche",
      title: "Un flux clair, du premier devis à la marge finale",
      items: [
        {
          title: "Envoyez une proposition suivie",
          text: "Créez 3 options ou 1 devis fixe en FR ou EN. Partagez un lien privé, voyez quand il est lu, et obtenez un PDF « Bon pour accord ».",
        },
        {
          title: "Conversion auto en échéances & factures",
          text: "Dès l'accord client, le projet se découpe en acompte, intermédiaire et solde avec HT, TVA 20 %, TTC et champs ICE / IF / RC.",
        },
        {
          title: "Suivez coûts, extras et bénéfice réel",
          text: "Ajoutez les coûts prestataires et les Extras (avenants) en 10 secondes. La marge est calculée sur le HT avec alertes Sain / À surveiller / Risque.",
        },
      ],
    },
    benefits: {
      eyebrow: "Pourquoi les studios adoptent DevisFlow",
      title: "Tout ce qu'il faut aux agences B2B — sans le superflu",
      items: [
        { icon: "Eye", title: "Suivi des lectures réel", text: "Nombre d'ouvertures et dernière lecture avant de relancer au bon moment." },
        { icon: "Languages", title: "Vrai bilingue FR / EN", text: "Basculez l'interface et chaque lien client entre le français et l'anglais." },
        { icon: "FileCheck2", title: "PDF imprimable & mentions légales", text: "Calcul HT/TVA/TTC, champs ICE/IF/RC/Adresse optionnels et bloc Bon pour accord." },
        { icon: "TrendingUp", title: "Bouclier marge & Extras", text: "Chiffrez les demandes hors périmètre pour éviter les pertes invisibles." },
        { icon: "ShieldCheck", title: "Confidentiel par défaut", text: "Chaque studio ne voit strictement que ses clients, devis et marges." },
        { icon: "Smartphone", title: "MAD, EUR & USD prêts", text: "MAD par défaut, taux de TVA et seuils de marge modifiables dans les réglages." },
      ],
    },
    pricing: {
      eyebrow: "Tarifs simples",
      title: "Rentabilisé dès votre première facture encaissée",
      note: "Tarifs pilotes prévus — aucune carte bancaire requise pour tester l'aperçu.",
      popular: "Populaire",
      plans: [
        {
          name: "Starter",
          price: "0 MAD",
          period: "aperçu démo",
          features: [
            "Jusqu'à 3 propositions actives",
            "Devis 3 options ou prix fixe",
            "HT / TVA 20 % / TTC & PDF imprimable",
            "Interface bilingue FR / EN",
          ],
          cta: "Commencer gratuitement",
          highlighted: false,
        },
        {
          name: "Studio",
          price: "249 MAD",
          period: "par mois (prévu)",
          features: [
            "Propositions, clients & projets illimités",
            "Suivi des lectures & échéances auto",
            "Relances WhatsApp & email en 1 clic (FR/EN)",
            "Coûts, Extras & alertes de marge",
            "Champs facturation ICE / IF / RC / Adresse",
          ],
          cta: "Rejoindre le pilote",
          highlighted: true,
        },
      ],
    },
    faq: {
      eyebrow: "Questions fréquentes",
      title: "Bon à savoir avant de démarrer",
      items: [
        {
          q: "Dois-je installer un logiciel ?",
          a: "Non. DevisFlow fonctionne dans le navigateur sur téléphone, tablette et ordinateur.",
        },
        {
          q: "Comment fonctionnent le HT, la TVA 20 % et le TTC ?",
          a: "La TVA à 20 % est activée par défaut et affichée clairement avec le HT et le TTC sur chaque devis et facture. Vous pouvez la modifier (ex. 0 % si exonéré) dans les réglages. Le bénéfice est toujours calculé sur le HT.",
        },
        {
          q: "Puis-je facturer des clients en EUR ou USD ?",
          a: "Oui. Le MAD est la devise par défaut, avec EUR et USD disponibles dans les réglages.",
        },
        {
          q: "Mes données sont-elles confidentielles ?",
          a: "Oui. Chaque compte studio est isolé afin que personne d'autre ne puisse voir vos clients, devis ou marges.",
        },
        {
          q: "Les factures incluent-elles les mentions B2B marocaines ?",
          a: "Les champs optionnels ICE, IF, RC, patente et adresse sont intégrés pour votre studio et vos clients. Vérifiez toujours les mentions obligatoires selon votre statut auprès d'un comptable.",
        },
      ],
    },
    ctaBanner: {
      title: "Ne devinez plus quels projets sont vraiment rentables",
      subtitle: "Créez l'espace de votre studio en moins d'une minute.",
      button: "Commencer gratuitement",
    },
    footer: {
      tagline: "Propositions suivies, facturation par échéance et vraie marge projet.",
      terms: "Conditions",
      privacy: "Confidentialité",
      contact: "Contact",
    },
  },
} as const;
