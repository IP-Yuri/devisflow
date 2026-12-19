"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { LangSwitch, useLang } from "@/components/lang-provider";
import { copy } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { site } from "@/config/site";

export function SiteHeader() {
  const { locale } = useLang();
  const t = copy[locale].nav;

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
            DF
          </span>
          <span>{site.name}</span>
        </Link>
        <nav className="flex items-center gap-1.5 sm:gap-2">
          <Link href="/#how" className="hidden px-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground md:inline">
            {t.how}
          </Link>
          <Link href="/#pricing" className="hidden px-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline">
            {t.pricing}
          </Link>
          <Link href="/demo" className="hidden px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground md:inline">
            {locale === "fr" ? "Démo" : "Live Demo"}
          </Link>
          <LangSwitch />
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}>
            {t.login}
          </Link>
          <Link href="/signup" className={buttonVariants({ size: "sm" })}>
            {t.cta}
          </Link>
        </nav>
      </div>
    </header>
  );
}
