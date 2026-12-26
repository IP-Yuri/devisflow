"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CheckCircle2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { computeTaxBreakdown, formatCurrency } from "@/lib/finance";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import type { PublicProposalPayload } from "@/lib/supabase-workspace";
import {
  approveProposal,
  recordProposalView,
  submitProposalRevision,
  useWorkspace,
} from "@/lib/workspace-store";
import { cn } from "@/lib/utils";

type Props = {
  token: string;
  serverData: PublicProposalPayload | null;
  backHref?: string;
};

export default function PublicProposalClient({ token, serverData, backHref }: Props) {
  const isCloud = Boolean(serverData);
  const state = useWorkspace();
  const demoProposal = isCloud ? undefined : state.proposals.find((p) => p.token === token);
  const demoClient =
    !isCloud && demoProposal ? state.clients.find((c) => c.id === demoProposal.clientId) : undefined;

  const [cloudProposal, setCloudProposal] = useState(serverData?.proposal ?? null);
  const [submitting, setSubmitting] = useState(false);

  const proposal = isCloud ? cloudProposal : demoProposal;
  const studio = isCloud ? serverData!.studio : state.settings;
  const client = isCloud ? serverData!.client : demoClient ?? null;

  const viewLogged = useRef(false);

  const defaultTierId =
    proposal?.selectedTierId ??
    proposal?.tiers.find((t) => t.recommended)?.id ??
    proposal?.tiers[0]?.id ??
    "";

  const [pickedTierId, setPickedTierId] = useState<string>("");
  const [approverName, setApproverName] = useState("");
  const [revisionText, setRevisionText] = useState("");
  const [showRevision, setShowRevision] = useState(false);

  const activeTierId = pickedTierId || defaultTierId;

  useEffect(() => {
    if (!proposal || viewLogged.current || proposal.status === "approved" || proposal.status === "declined") {
      return;
    }
    viewLogged.current = true;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const device = isMobile ? "mobile" : "desktop";

    if (isCloud) {
      const supabase = createBrowserSupabase();
      void supabase.rpc("record_public_proposal_view", {
        p_token: token,
        p_device: device,
        p_duration_seconds: 60,
      });
    } else {
      recordProposalView(token, device, 60);
    }
  }, [isCloud, proposal, token]);

  if (!proposal) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-2xl font-semibold">Proposal not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This private link may be invalid or no longer available.
        </p>
        <Link href={backHref ?? "/"} className={cn(buttonVariants({ size: "lg" }), "mt-6")}>
          Back to DevisFlow
        </Link>
      </main>
    );
  }

  const isFr = proposal.locale === "fr";
  const activeTier =
    proposal.tiers.find((t) => t.id === activeTierId) ?? proposal.tiers[0];
  const tax = computeTaxBreakdown(activeTier?.priceHtCentimes ?? 0, proposal.tvaRatePercent);
  const approved = proposal.status === "approved";

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTier) return;
    if (!approverName.trim()) {
      toast.error(isFr ? "Entrez votre nom pour valider." : "Enter your name to confirm approval.");
      return;
    }

    if (isCloud) {
      setSubmitting(true);
      try {
        const supabase = createBrowserSupabase();
        const { data, error } = await supabase.rpc("approve_public_proposal", {
          p_token: token,
          p_tier_id: activeTier.id,
          p_approver_name: approverName.trim(),
        });
        const res = data as {
          ok?: boolean;
          approvedByName?: string;
          approvedAt?: string;
          selectedTierId?: string;
        } | null;
        if (error || !res?.ok) {
          toast.error(
            isFr
              ? "Impossible de valider cette proposition. Réessayez."
              : "Could not approve this proposal. Please try again."
          );
          return;
        }
        setCloudProposal((prev) =>
          prev
            ? {
                ...prev,
                status: "approved",
                selectedTierId: res.selectedTierId ?? activeTier.id,
                approvedByName: res.approvedByName ?? approverName.trim(),
                approvedAt: res.approvedAt ?? new Date().toISOString(),
              }
            : prev
        );
        toast.success(
          isFr
            ? "Proposition approuvée ! Projet et échéances créés automatiquement."
            : "Proposal approved! Project & milestone invoices created automatically."
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const createdProject = approveProposal(token, activeTier.id, approverName);
    if (createdProject) {
      toast.success(
        isFr
          ? "Proposition approuvée ! Projet et échéances créés automatiquement."
          : "Proposal approved! Project & milestone invoices created automatically."
      );
    }
  };

  const handleRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    const note = revisionText.trim();
    if (!note) return;

    if (isCloud) {
      setSubmitting(true);
      try {
        const supabase = createBrowserSupabase();
        const { data, error } = await supabase.rpc("submit_public_proposal_revision", {
          p_token: token,
          p_note: note,
        });
        const res = data as { ok?: boolean } | null;
        if (error || !res?.ok) {
          toast.error(isFr ? "Envoi impossible. Réessayez." : "Could not send note. Please try again.");
          return;
        }
        setCloudProposal((prev) => (prev ? { ...prev, revisionNote: note } : prev));
        toast.success(isFr ? "Note envoyée au studio." : "Revision note sent to the studio.");
        setRevisionText("");
        setShowRevision(false);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    submitProposalRevision(token, note);
    toast.success(isFr ? "Note envoyée au studio." : "Revision note sent to the studio.");
    setRevisionText("");
    setShowRevision(false);
  };

  return (
    <div className="min-h-screen bg-muted/30 py-6 sm:py-10">
      <div className="no-print mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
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
            {studio.studioName} · {proposal.reference}
          </span>
        )}
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="size-3.5" />
            {isFr ? "Imprimer / PDF" : "Print / Save PDF"}
          </Button>
        </div>
      </div>

      <article className="print-sheet mx-auto max-w-4xl border border-border bg-card p-6 shadow-sm sm:p-10">
        <header className="flex flex-col justify-between gap-6 border-b border-border pb-8 sm:flex-row">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-sm bg-primary text-[11px] font-bold text-primary-foreground">
                DF
              </span>
              <p className="font-display text-xl font-semibold tracking-tight">
                {studio.studioName}
              </p>
            </div>
            {studio.address && (
              <p className="text-xs text-muted-foreground">{studio.address}</p>
            )}
            <p className="text-xs text-muted-foreground">
              {studio.email}
              {studio.phone ? ` · ${studio.phone}` : ""}
            </p>
            {(studio.ice || studio.rc || studio.ifNumber) && (
              <p className="pt-1 font-mono text-[11px] text-muted-foreground">
                {[
                  studio.ice && `ICE ${studio.ice}`,
                  studio.ifNumber && `IF ${studio.ifNumber}`,
                  studio.rc && `RC ${studio.rc}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>

          <div className="space-y-1 text-left sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              {isFr ? "Proposition commerciale / Devis" : "Commercial Proposal / Quote"}
            </p>
            <p className="font-mono text-lg font-semibold">{proposal.reference}</p>
            <p className="text-xs text-muted-foreground">
              {isFr ? "Valable jusqu'au :" : "Valid until:"} {proposal.validUntil}
            </p>
            {approved && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-sm border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="size-3.5" />
                {isFr ? "Approuvé" : "Approved"}
              </span>
            )}
          </div>
        </header>

        <section className="grid gap-6 border-b border-border py-8 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isFr ? "Préparé pour" : "Prepared for"}
            </p>
            <p className="mt-1 font-semibold">{client?.companyName ?? "—"}</p>
            {client?.contactName && <p className="text-sm text-muted-foreground">{client.contactName}</p>}
            {client?.address && <p className="text-xs text-muted-foreground">{client.address}</p>}
            {client?.ice && <p className="mt-1 font-mono text-[11px] text-muted-foreground">ICE {client.ice}</p>}
          </div>
          <div className="sm:col-span-7">
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {proposal.title}
            </h1>
            {proposal.summary && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{proposal.summary}</p>
            )}
          </div>
        </section>

        <section className="py-8">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {proposal.mode === "tiered"
              ? isFr
                ? "Choisissez votre formule"
                : "Select your option"
              : isFr
                ? "Offre forfaitaire"
                : "Fixed-price scope"}
          </p>

          <div className={cn("grid gap-4", proposal.mode === "tiered" ? "md:grid-cols-3" : "max-w-lg")}>
            {proposal.tiers.map((tier) => {
              const selected = activeTier?.id === tier.id;
              const tierTax = computeTaxBreakdown(tier.priceHtCentimes, proposal.tvaRatePercent);
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={approved}
                  onClick={() => setPickedTierId(tier.id)}
                  className={cn(
                    "flex flex-col rounded-sm border p-5 text-left transition-all",
                    selected
                      ? "border-primary bg-muted/25 ring-1 ring-primary"
                      : "border-border bg-card hover:border-foreground/40",
                    approved && !selected && "opacity-55"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-semibold">{tier.name}</span>
                    {tier.recommended && (
                      <span className="rounded-sm bg-primary px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary-foreground">
                        {isFr ? "Recommandé" : "Recommended"}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 font-display text-2xl font-semibold tabular-nums">
                    {formatCurrency(tierTax.htCentimes, proposal.currency, proposal.locale)}{" "}
                    <span className="text-xs font-normal text-muted-foreground">HT</span>
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {formatCurrency(tierTax.ttcCentimes, proposal.currency, proposal.locale)} TTC
                  </p>
                  {tier.timeline && (
                    <p className="mt-2 text-xs font-medium text-foreground/80">{tier.timeline}</p>
                  )}
                  <ul className="mt-4 flex-1 space-y-2 border-t border-border pt-4 text-xs">
                    {tier.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </section>

        {activeTier && (
          <section className="flex flex-col items-end border-t border-border pt-6">
            <div className="w-full max-w-xs space-y-2 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {isFr ? `Total HT (${activeTier.name})` : `Subtotal HT (${activeTier.name})`}
                </span>
                <span className="font-medium">
                  {formatCurrency(tax.htCentimes, proposal.currency, proposal.locale)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">TVA ({proposal.tvaRatePercent}%)</span>
                <span className="font-medium">
                  {formatCurrency(tax.tvaCentimes, proposal.currency, proposal.locale)}
                </span>
              </div>
              <div className="flex justify-between border-t border-foreground pt-2 text-base font-semibold">
                <span>Total TTC</span>
                <span>{formatCurrency(tax.ttcCentimes, proposal.currency, proposal.locale)}</span>
              </div>
              <p className="text-right text-[11px] text-muted-foreground">
                {isFr
                  ? `Échéancier par défaut : ${studio.defaultSplit.join(" / ")} %`
                  : `Default milestone split: ${studio.defaultSplit.join(" / ")}%`}
              </p>
            </div>
          </section>
        )}

        <section className="no-print mt-8 rounded-sm border border-border bg-muted/30 p-6">
          {approved ? (
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-semibold">
                    {isFr
                      ? `Approuvé par ${proposal.approvedByName ?? "Client"}`
                      : `Approved by ${proposal.approvedByName ?? "Client"}`}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {isFr
                      ? "Le projet et les factures d'échéance ont été créés automatiquement."
                      : "The live project and milestone invoices were created automatically."}
                  </p>
                </div>
              </div>
              {backHref && (
                <Link href={backHref} className={buttonVariants({ size: "lg" })}>
                  {isFr ? "Voir le projet créé" : "Open created project"}
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleApprove} className="grid gap-3 sm:grid-cols-12 sm:items-end">
                <div className="space-y-1.5 sm:col-span-6">
                  <Label htmlFor="approver-name">
                    {isFr
                      ? `Votre nom complet (pour valider ${activeTier?.name ?? ""})`
                      : `Your full name (to approve ${activeTier?.name ?? ""})`}
                  </Label>
                  <Input
                    id="approver-name"
                    value={approverName}
                    onChange={(e) => setApproverName(e.target.value)}
                    placeholder={client?.contactName ?? "Full name"}
                    required
                  />
                </div>
                <div className="sm:col-span-6">
                  <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    {isFr
                      ? `Approuver — ${formatCurrency(tax.ttcCentimes, proposal.currency, proposal.locale)} TTC`
                      : `Approve — ${formatCurrency(tax.ttcCentimes, proposal.currency, proposal.locale)} TTC`}
                  </Button>
                </div>
              </form>

              <p className="text-[11px] text-muted-foreground">
                {isFr
                  ? "Validation de projet en ligne (nom + horodatage). Ne remplace pas une signature électronique certifiée si votre contrat l'exige."
                  : "Light project approval (name + timestamp). Not a certified legal e-signature where formal notarization is required."}
              </p>

              <div className="border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => setShowRevision((v) => !v)}
                  className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  {isFr ? "Demander un ajustement avant de valider" : "Request a small tweak before approving"}
                </button>
                {showRevision && (
                  <form onSubmit={handleRevision} className="mt-3 space-y-2">
                    <Textarea
                      rows={2}
                      value={revisionText}
                      onChange={(e) => setRevisionText(e.target.value)}
                      placeholder={
                        isFr
                          ? "Ex. Pouvons-nous ajouter une version arabe du menu ?"
                          : "e.g. Can we adjust the delivery date by one week?"
                      }
                    />
                    <Button type="submit" variant="outline" size="sm" disabled={submitting}>
                      {isFr ? "Envoyer la note" : "Send note"}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="mt-10 grid gap-6 border-t border-border pt-8 sm:grid-cols-2">
          <div className="text-xs text-muted-foreground">
            <p className="font-semibold uppercase tracking-wider text-foreground">
              {isFr ? "Modalités de paiement" : "Payment terms"}
            </p>
            <p className="mt-1">{studio.bankInstructions}</p>
          </div>
          <div className="rounded-sm border border-border p-4">
            <p className="text-xs font-semibold uppercase tracking-wider">
              {isFr ? "Bon pour accord" : "Bon pour accord / Approval"}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {isFr ? "Nom & qualité :" : "Name & title:"}{" "}
              <span className="font-medium text-foreground">
                {proposal.approvedByName ?? "______________________"}
              </span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isFr ? "Date :" : "Date:"}{" "}
              <span className="font-medium text-foreground">
                {proposal.approvedAt ? proposal.approvedAt.slice(0, 10) : "____ / ____ / ______"}
              </span>
            </p>
            <p className="mt-6 border-t border-dashed border-border pt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
              {isFr ? "Signature et cachet du client" : "Client signature & stamp"}
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
