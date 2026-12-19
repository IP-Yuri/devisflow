"use client";

import Link from "next/link";
import { useLang } from "@/components/lang-provider";
import { copy } from "@/lib/i18n";
import { site } from "@/config/site";

export function SiteFooter() {
  const { locale } = useLang();
  const t = copy[locale].footer;

  return (
    <footer className="mt-auto border-t border-border/70 bg-muted/20">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-semibold text-foreground">{site.name}</p>
          <p className="mt-0.5 text-xs">{t.tagline}</p>
        </div>
        <nav className="flex flex-wrap gap-5">
          <Link href="/terms" className="transition-colors hover:text-foreground">{t.terms}</Link>
          <Link href="/privacy" className="transition-colors hover:text-foreground">{t.privacy}</Link>
          <Link href="/contact" className="transition-colors hover:text-foreground">{t.contact}</Link>
        </nav>
      </div>
    </footer>
  );
}
