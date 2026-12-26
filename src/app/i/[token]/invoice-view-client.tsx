"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { MilestoneStatusBadge } from "@/components/status-badge";
import { effectiveMilestoneStatus, formatCurrency } from "@/lib/finance";
import { DEMO_TODAY } from "@/lib/demo-data";
import type { PublicInvoicePayload } from "@/lib/supabase-workspace";
import { useWorkspace } from "@/lib/workspace-store";
import { cn } from "@/lib/utils";

type Props = {
  token: string;
  serverData: PublicInvoicePayload | null;
  backHref?: string;
};

export default function PublicInvoiceClient({ token, serverData, backHref }: Props) {
  const isCloud = Boolean(serverData);
  const state = useWorkspace();

  let studio = state.settings;
  let client: {
    companyName: string;
    contactName: string;
    address: string;
    ice: string;
    ifNumber: string;
    rc: string;
    preferredLocale: "fr" | "en";
  } | null = null;
  let title = "";
  let currency: "MAD" | "EUR" | "USD" = state.settings.currency;
  let tvaRatePercent = state.settings.tvaRatePercent;
  let lineLabel = "";
  let metaRight = "";
  let invoiceNumber = "";
  let dueDate = "";
  let amountHtCentimes = 0;
  let tvaCentimes = 0;
  let amountTtcCentimes = 0;
  let status: "upcoming" | "sent" | "paid" = "sent";
  let found = false;

  if (isCloud && serverData) {
    found = true;
    studio = { ...state.settings, ...serverData.studio };
    client = serverData.client;
    title = serverData.invoice.title;
    currency = serverData.invoice.currency;
    tvaRatePercent = serverData.invoice.tvaRatePercent;
    lineLabel = serverData.invoice.lineLabel;
    metaRight = serverData.invoice.metaRight;
    invoiceNumber = serverData.invoice.invoiceNumber;
    dueDate = serverData.invoice.dueDate;
    amountHtCentimes = serverData.invoice.amountHtCentimes;
    tvaCentimes = serverData.invoice.tvaCentimes;
    amountTtcCentimes = serverData.invoice.amountTtcCentimes;
    status = serverData.invoice.status;
  } else {
    let clientId: string | null = null;
    for (const project of state.projects) {
      const m = project.milestones.find((x) => x.token === token);
      if (m) {
        found = true;
        clientId = project.clientId;
        title = project.title;
        currency = project.currency;
        tvaRatePercent = project.tvaRatePercent;
        lineLabel = m.label;
        metaRight = `${m.percentage}%`;
        invoiceNumber = m.invoiceNumber;
        dueDate = m.dueDate;
        amountHtCentimes = m.amountHtCentimes;
        tvaCentimes = m.tvaCentimes;
        amountTtcCentimes = m.amountTtcCentimes;
        status = m.status;
        break;
      }
    }

    if (!found) {
      for (const ret of state.retainers) {
        const inv = ret.invoices.find((x) => x.token === token);
        if (inv) {
          found = true;
          clientId = ret.clientId;
          title = ret.title;
          currency = ret.currency;
          tvaRatePercent = ret.tvaRatePercent;
          lineLabel = inv.monthLabel;
          metaRight = inv.monthLabel;
          invoiceNumber = inv.invoiceNumber;
          dueDate = inv.dueDate;
          amountHtCentimes = inv.amountHtCentimes;
          tvaCentimes = inv.tvaCentimes;
          amountTtcCentimes = inv.amountTtcCentimes;
          status = inv.status;
          break;
        }
      }
    }

    const demoClient = clientId ? state.clients.find((c) => c.id === clientId) : undefined;
    client = demoClient ?? null;
  }

  if (!found) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-2xl font-semibold">Invoice not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This invoice link may be invalid or no longer available.
        </p>
        <Link href={backHref ?? "/"} className={cn(buttonVariants({ size: "lg" }), "mt-6")}>
          Back to DevisFlow
        </Link>
      </main>
    );
  }

  const locale = client?.preferredLocale ?? studio.defaultLocale;
  const isFr = locale === "fr";
  const todayIso = isCloud ? new Date().toISOString().slice(0, 10) : DEMO_TODAY;
  const effStatus = effectiveMilestoneStatus({ status, dueDate }, todayIso);

  return (
    <div className="min-h-screen bg-muted/30 py-6 sm:py-10">
      <div className="no-print mx-auto mb-4 flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
        {backHref ? (
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {isFr ? "Retour au tableau de bord" : "Back to workspace"}
          </Link>
        ) : (
          <span className="text-xs font-medium text-muted-foreground">
            {studio.studioName} · {invoiceNumber}
          </span>
        )}
        <Button size="sm" onClick={() => window.print()}>
          <Printer className="size-3.5" />
          {isFr ? "Imprimer / PDF" : "Print / Save PDF"}
        </Button>
      </div>

      <article className="print-sheet mx-auto max-w-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
        <header className="flex flex-col justify-between gap-6 border-b border-border pb-8 sm:flex-row">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-sm bg-primary text-[11px] font-bold text-primary-foreground">
                DF
              </span>
              <p className="font-display text-xl font-semibold">{studio.studioName}</p>
            </div>
            {studio.address && (
              <p className="text-xs text-muted-foreground">{studio.address}</p>
            )}
            <p className="text-xs text-muted-foreground">
              {studio.email}
              {studio.phone ? ` · ${studio.phone}` : ""}
            </p>
            <p className="pt-1 font-mono text-[11px] text-muted-foreground">
              {[
                studio.ice && `ICE ${studio.ice}`,
                studio.ifNumber && `IF ${studio.ifNumber}`,
                studio.rc && `RC ${studio.rc}`,
                studio.patente && `TP ${studio.patente}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <div className="space-y-1.5 text-left sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              {isFr ? "Facture" : "Invoice"}
            </p>
            <p className="font-mono text-xl font-semibold">{invoiceNumber}</p>
            <div>
              <MilestoneStatusBadge status={effStatus} locale={locale} />
            </div>
            <p className="text-xs text-muted-foreground">
              {isFr ? "Échéance :" : "Due date:"} {dueDate}
            </p>
          </div>
        </header>

        <section className="grid gap-6 border-b border-border py-8 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isFr ? "Facturé à" : "Bill to"}
            </p>
            <p className="mt-1 font-semibold">{client?.companyName ?? "—"}</p>
            {client?.contactName && <p className="text-sm text-muted-foreground">{client.contactName}</p>}
            {client?.address && <p className="text-xs text-muted-foreground">{client.address}</p>}
            {(client?.ice || client?.ifNumber || client?.rc) && (
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {[
                  client.ice && `ICE ${client.ice}`,
                  client.ifNumber && `IF ${client.ifNumber}`,
                  client.rc && `RC ${client.rc}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isFr ? "Projet" : "Project"}
            </p>
            <p className="mt-1 font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">
              {isFr ? "Période / Part" : "Period / Share"}: {metaRight}
            </p>
          </div>
        </section>

        <section className="py-8">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-foreground text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="pb-2">{isFr ? "Désignation" : "Description"}</th>
                <th className="pb-2 text-right">{isFr ? "Montant HT" : "Amount HT"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="py-4">
                  <p className="font-medium">{lineLabel}</p>
                  <p className="text-xs text-muted-foreground">{title}</p>
                </td>
                <td className="py-4 text-right font-medium tabular-nums">
                  {formatCurrency(amountHtCentimes, currency, locale)}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-6 flex justify-end">
            <div className="w-full max-w-xs space-y-2 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{isFr ? "Total HT" : "Subtotal HT"}</span>
                <span>{formatCurrency(amountHtCentimes, currency, locale)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">TVA ({tvaRatePercent}%)</span>
                <span>{formatCurrency(tvaCentimes, currency, locale)}</span>
              </div>
              <div className="flex justify-between border-t border-foreground pt-2 text-base font-semibold">
                <span>Total TTC</span>
                <span>{formatCurrency(amountTtcCentimes, currency, locale)}</span>
              </div>
            </div>
          </div>
        </section>

        <footer className="border-t border-border pt-6 text-xs text-muted-foreground">
          <p className="font-semibold uppercase tracking-wider text-foreground">
            {isFr ? "Instructions de paiement" : "Payment instructions"}
          </p>
          <p className="mt-1">{studio.bankInstructions}</p>
          <p className="mt-4 text-[11px] italic">
            {isCloud
              ? isFr
                ? "Facture générée avec DevisFlow — vérifiez toujours les mentions fiscales obligatoires auprès de votre comptable."
                : "Invoice generated with DevisFlow — always verify mandatory legal/tax invoice details with your accountant."
              : isFr
                ? "Document de démonstration généré par DevisFlow — vérifiez les mentions fiscales obligatoires auprès de votre comptable."
                : "Demo invoice generated with DevisFlow — always verify mandatory legal/tax invoice details with your accountant."}
          </p>
        </footer>
      </article>
    </div>
  );
}
