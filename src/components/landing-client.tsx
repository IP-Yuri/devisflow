"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Eye,
  FileCheck2,
  Languages,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { useLang } from "@/components/lang-provider";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { copy } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  Eye,
  Languages,
  FileCheck2,
  TrendingUp,
  ShieldCheck,
  Smartphone,
  Sparkles,
};

export function LandingClient() {
  const { locale } = useLang();
  const t = copy[locale];

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 h-[540px] bg-[radial-gradient(ellipse_at_top,var(--accent),transparent_65%)] opacity-25" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 md:grid-cols-12 md:pt-20">
            <div className="min-w-0 animate-in fade-in slide-in-from-bottom-4 duration-500 md:col-span-6">
              <Badge variant="secondary" className="mb-5 h-auto max-w-full whitespace-normal px-3 py-1 text-left text-xs font-medium">
                {t.hero.eyebrow}
              </Badge>
              <h1 className="font-display text-balance text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
                {t.hero.title}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {t.hero.subtitle}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/signup" className={cn(buttonVariants({ size: "lg" }), "h-12 gap-2 px-6 text-base")}>
                  {t.hero.primaryCta}
                  <ArrowRight className="size-4" />
                </Link>
                <Link href="/demo" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 px-6 text-base")}>
                  {locale === "fr" ? "Tester la démo" : "Try live demo"}
                </Link>
              </div>
              <p className="mt-5 text-xs text-muted-foreground">{t.hero.trustLine}</p>
            </div>

            {/* Realistic DevisFlow Product Preview */}
            <div className="min-w-0 animate-in fade-in zoom-in-95 duration-700 md:col-span-6">
              <div className="rounded-2xl border border-border bg-card p-4 shadow-2xl shadow-primary/10 sm:p-5">
                {/* Top live view badge */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
                  <div>
                    <p className="text-sm font-semibold">{t.mockup.project}</p>
                    <p className="text-xs text-muted-foreground">{t.mockup.client}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    {t.mockup.liveLabel}
                  </span>
                </div>

                {/* 3-tier options */}
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {t.mockup.tiers.map((tier) => (
                    <div
                      key={tier.name}
                      className={cn(
                        "rounded-xl border p-2.5 transition-colors sm:p-3",
                        tier.active
                          ? "border-primary bg-primary/5 ring-1 ring-primary/25"
                          : "border-border bg-muted/30"
                      )}
                    >
                      <p className="text-[11px] font-medium text-muted-foreground">{tier.name}</p>
                      <p className="mt-1 text-xs font-semibold tabular-nums sm:text-sm">{tier.price}</p>
                      <p className={cn("mt-0.5 truncate text-[10px]", tier.active ? "font-medium text-primary" : "text-muted-foreground")}>
                        {tier.note}
                      </p>
                    </div>
                  ))}
                </div>

                {/* HT / TVA / TTC strip */}
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-muted/50 px-3 py-2.5 text-xs">
                  <div>
                    <p className="text-[10px] text-muted-foreground">{t.mockup.htLabel}</p>
                    <p className="font-semibold tabular-nums">{t.mockup.htValue}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">{t.mockup.tvaLabel}</p>
                    <p className="font-semibold tabular-nums">{t.mockup.tvaValue}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-muted-foreground">{t.mockup.ttcLabel}</p>
                    <p className="font-bold tabular-nums text-primary">{t.mockup.ttcValue}</p>
                  </div>
                </div>

                {/* Milestones */}
                <div className="mt-4">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t.mockup.milestonesLabel}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {t.mockup.milestones.map((m, i) => (
                      <li key={m.label} className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-2 text-xs">
                        <span className="truncate font-medium">{m.label}</span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="tabular-nums text-muted-foreground">{m.amount}</span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              i === 0
                                ? "bg-emerald-100 text-emerald-800"
                                : i === 1
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-muted text-muted-foreground"
                            )}
                          >
                            {m.status}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Live profit footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary px-4 py-3 text-primary-foreground">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide opacity-80">{t.mockup.profitLabel}</p>
                    <p className="font-display text-lg font-semibold tabular-nums">{t.mockup.profitValue}</p>
                  </div>
                  <span className="rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs font-semibold text-primary-foreground ring-1 ring-primary-foreground/25">
                    {t.mockup.marginBadge}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problem stats */}
        <section className="border-y border-border/70 bg-muted/35">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <p className="text-center text-xs font-semibold uppercase tracking-wider text-primary">{t.problem.eyebrow}</p>
            <h2 className="font-display mx-auto mt-2 max-w-2xl text-center text-2xl font-semibold sm:text-3xl">
              {t.problem.title}
            </h2>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {t.problem.items.map((item) => (
                <div key={item.stat} className="rounded-2xl border border-border bg-card p-6">
                  <p className="font-display text-3xl font-semibold tabular-nums text-primary">{item.stat}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-primary">{t.steps.eyebrow}</p>
          <h2 className="font-display mx-auto mt-2 max-w-2xl text-balance text-center text-3xl font-semibold sm:text-4xl">
            {t.steps.title}
          </h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {t.steps.items.map((step, i) => (
              <li key={step.title} className="rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-md">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Benefits */}
        <section className="border-y border-border/70 bg-muted/35">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <p className="text-center text-xs font-semibold uppercase tracking-wider text-primary">{t.benefits.eyebrow}</p>
            <h2 className="font-display mx-auto mt-2 max-w-2xl text-center text-3xl font-semibold sm:text-4xl">
              {t.benefits.title}
            </h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {t.benefits.items.map((b) => {
                const Icon = icons[b.icon] ?? Sparkles;
                return (
                  <div key={b.title} className="flex gap-4 rounded-2xl border border-border/70 bg-card p-5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <h3 className="font-semibold">{b.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{b.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-primary">{t.pricing.eyebrow}</p>
          <h2 className="font-display mt-2 text-center text-3xl font-semibold sm:text-4xl">{t.pricing.title}</h2>
          <p className="mt-3 text-center text-sm text-muted-foreground">{t.pricing.note}</p>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {t.pricing.plans.map((plan) => (
              <Card key={plan.name} className={cn("flex flex-col p-2", plan.highlighted && "border-primary ring-2 ring-primary/20")}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-lg">
                    {plan.name}
                    {plan.highlighted && <Badge>{t.pricing.popular}</Badge>}
                  </CardTitle>
                  <p className="mt-1">
                    <span className="font-display text-4xl font-semibold tabular-nums">{plan.price}</span>{" "}
                    <span className="text-sm text-muted-foreground">{plan.period}</span>
                  </p>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col">
                  <ul className="flex-1 space-y-2.5 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/signup"
                    className={cn(buttonVariants({ variant: plan.highlighted ? "default" : "outline", size: "lg" }), "mt-8 h-11 w-full")}
                  >
                    {plan.cta}
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-border/70 bg-muted/35">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
            <p className="text-center text-xs font-semibold uppercase tracking-wider text-primary">{t.faq.eyebrow}</p>
            <h2 className="font-display mt-2 text-center text-3xl font-semibold">{t.faq.title}</h2>
            <div className="mt-10 divide-y divide-border rounded-2xl border border-border bg-card px-6">
              {t.faq.items.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    <span>{item.q}</span>
                    <span className="shrink-0 text-lg text-muted-foreground transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>

            <div className="mt-16 rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-10">
              <h2 className="font-display mx-auto max-w-xl text-balance text-2xl font-semibold sm:text-3xl">{t.ctaBanner.title}</h2>
              <p className="mt-2 text-sm opacity-85 sm:text-base">{t.ctaBanner.subtitle}</p>
              <Link
                href="/signup"
                className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "mt-6 h-12 gap-2 px-8 text-base")}
              >
                {t.ctaBanner.button}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
