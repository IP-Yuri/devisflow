"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy, CopyPlus, ExternalLink, Eye, FileText, Plus, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProposalStatusBadge } from "@/components/status-badge";
import { computeTaxBreakdown, formatCurrency, toCentimes } from "@/lib/finance";
import { createProposal, deleteProposal, duplicateProposal, setProposalStatus } from "@/lib/workspace-store";
import type { Locale } from "@/lib/i18n";
import type { ProposalMode, ProposalStatus, ServiceTemplate, WorkspaceState } from "@/lib/types";
import { cn } from "@/lib/utils";

type TierDraft = {
  name: string;
  description: string;
  priceHt: string;
  timeline: string;
  deliverablesText: string;
  recommended: boolean;
};

function defaultTiers(locale: Locale): TierDraft[] {
  return [
    {
      name: locale === "fr" ? "Essentiel" : "Essential",
      description: locale === "fr" ? "L'essentiel pour démarrer vite." : "Core scope to launch fast.",
      priceHt: "18000",
      timeline: locale === "fr" ? "2 semaines" : "2 weeks",
      deliverablesText: locale === "fr" ? "Diagnostic & brief\nLivrables principaux\n1 série de retouches" : "Discovery & brief\nCore deliverables\n1 revision round",
      recommended: false,
    },
    {
      name: "Standard",
      description: locale === "fr" ? "La formule la plus choisie." : "Most popular complete package.",
      priceHt: "30000",
      timeline: locale === "fr" ? "4 semaines" : "4 weeks",
      deliverablesText: locale === "fr" ? "Direction complète\nKit de déploiement\n2 séries de retouches" : "Full direction\nLaunch toolkit\n2 revision rounds",
      recommended: true,
    },
    {
      name: "Premium",
      description: locale === "fr" ? "Accompagnement complet & prioritaire." : "End-to-end priority delivery.",
      priceHt: "45000",
      timeline: locale === "fr" ? "6 semaines" : "6 weeks",
      deliverablesText: locale === "fr" ? "Tout ce qui est dans Standard\nSuivi hebdomadaire\nSupport prioritaire 30 j" : "Everything in Standard\nWeekly check-ins\n30-day priority support",
      recommended: false,
    },
  ];
}

function tiersFromTemplate(tpl: ServiceTemplate, fallbackLocale: Locale): TierDraft[] {
  const mapped: TierDraft[] = tpl.tiers.map((t) => ({
    name: t.name,
    description: t.description,
    priceHt: String(Math.round(t.priceHtCentimes / 100)),
    timeline: t.timeline,
    deliverablesText: t.deliverables.join("\n"),
    recommended: t.recommended,
  }));
  if (tpl.mode === "fixed" && mapped[0]) {
    const base = defaultTiers(fallbackLocale);
    base[1] = { ...mapped[0], recommended: true };
    return base;
  }
  while (mapped.length < 3) {
    mapped.push(defaultTiers(fallbackLocale)[mapped.length]);
  }
  return mapped.slice(0, 3);
}

export function DemoProposalsTab({
  state,
  locale,
  initialTemplate = null,
  onClearTemplate,
  canEdit = true,
}: {
  state: WorkspaceState;
  locale: Locale;
  initialTemplate?: ServiceTemplate | null;
  onClearTemplate?: () => void;
  canEdit?: boolean;
}) {
  const isFr = locale === "fr";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProposalStatus>("all");
  const [builderOpen, setBuilderOpen] = useState(Boolean(initialTemplate));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [clientId, setClientId] = useState(state.clients[0]?.id ?? "");
  const [title, setTitle] = useState(initialTemplate?.name ?? "");
  const [summary, setSummary] = useState(initialTemplate?.summary ?? "");
  const [propLocale, setPropLocale] = useState<Locale>(state.settings.defaultLocale);
  const [mode, setMode] = useState<ProposalMode>(initialTemplate?.mode ?? "tiered");
  const [validUntil, setValidUntil] = useState("2027-01-30");
  const [tiers, setTiers] = useState<TierDraft[]>(() =>
    initialTemplate ? tiersFromTemplate(initialTemplate, locale) : defaultTiers(locale)
  );

  const applyTemplate = (tplId: string) => {
    const tpl = state.templates.find((t) => t.id === tplId);
    if (!tpl) return;
    setTitle(tpl.name);
    setSummary(tpl.summary);
    setMode(tpl.mode);
    setTiers(tiersFromTemplate(tpl, propLocale));
    toast.success(isFr ? `Modèle « ${tpl.name} » appliqué !` : `Applied template "${tpl.name}"!`);
  };

  const filtered = state.proposals.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    const client = state.clients.find((c) => c.id === p.clientId);
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.reference.toLowerCase().includes(q) ||
      (client?.companyName.toLowerCase().includes(q) ?? false)
    );
  });

  const handleCopyLink = async (token: string) => {
    const url = `${window.location.origin}/p/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(isFr ? "Lien privé copié !" : "Private proposal link copied!");
    } catch {
      toast.info(url);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error(isFr ? "Ajoutez un titre de proposition." : "Please add a proposal title.");
      return;
    }
    const targetClientId = clientId || state.clients[0]?.id;
    if (!targetClientId) {
      toast.error(isFr ? "Créez d'abord un client." : "Please add a client first.");
      return;
    }
    const activeDrafts = mode === "fixed" ? [tiers[1] ?? tiers[0]] : tiers;
    const parsedTiers = activeDrafts.map((t, idx) => {
      const priceNum = Number(t.priceHt);
      return {
        id: `t-${Date.now().toString(36)}-${idx}`,
        name: mode === "fixed" ? (propLocale === "fr" ? "Forfait Unique" : "Fixed Scope") : t.name.trim() || `Option ${idx + 1}`,
        description: t.description.trim(),
        priceHtCentimes: toCentimes(Number.isFinite(priceNum) && priceNum >= 0 ? priceNum : 0),
        timeline: t.timeline.trim(),
        deliverables: t.deliverablesText
          .split("\n")
          .map((d) => d.trim())
          .filter(Boolean),
        recommended: mode === "fixed" ? true : t.recommended,
      };
    });

    const created = createProposal({
      clientId: targetClientId,
      title: title.trim(),
      summary: summary.trim(),
      locale: propLocale,
      currency: state.settings.currency,
      tvaRatePercent: state.settings.tvaRatePercent,
      mode,
      validUntil,
      tiers: parsedTiers,
    });

    toast.success(
      isFr
        ? `Proposition ${created.reference} créée — prête à partager !`
        : `Proposal ${created.reference} created — ready to share!`
    );
    setTitle("");
    setSummary("");
    setBuilderOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {isFr ? "Propositions & Devis" : "Proposals & Quotes"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isFr
              ? "3 options par défaut ou devis fixe, suivi des lectures et PDF « Bon pour accord »."
              : "3 tiers by default or fixed quote, real view tracking, and print-ready approval PDFs."}
          </p>
        </div>
        {canEdit && (
          <Button
            onClick={() => {
              setBuilderOpen((v) => !v);
              onClearTemplate?.();
            }}
            size="lg"
            className="shrink-0"
          >
            {builderOpen ? <X className="size-4" /> : <Plus className="size-4" />}
            {builderOpen
              ? isFr
                ? "Fermer"
                : "Close builder"
              : isFr
                ? "Nouvelle proposition"
                : "New proposal"}
          </Button>
        )}
      </div>

      {builderOpen && canEdit && (
        <Card className="border-foreground/20">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg">
              {isFr ? "Créer une proposition" : "Build a proposal"}
            </CardTitle>
            {state.templates.length > 0 && (
              <select
                aria-label={isFr ? "Charger un modèle" : "Load saved template"}
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) applyTemplate(e.target.value);
                }}
                className="h-8 rounded-sm border border-border bg-background px-2.5 text-xs font-medium"
              >
                <option value="">
                  {isFr ? "⚡ Charger un modèle enregistré..." : "⚡ Load saved template..."}
                </option>
                {state.templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({tpl.mode === "tiered" ? "3 options" : "fixe"})
                  </option>
                ))}
              </select>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="prop-title">{isFr ? "Titre du projet" : "Proposal title"}</Label>
                  <Input
                    id="prop-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={isFr ? "ex. Refonte identité visuelle" : "e.g. Brand identity & launch site"}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-client">{isFr ? "Client" : "Client"}</Label>
                  <select
                    id="prop-client"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="h-9 w-full rounded-sm border border-input bg-background px-3 text-sm"
                  >
                    {state.clients.length === 0 && (
                      <option value="">
                        {isFr ? "Ajoutez d'abord un client..." : "Add a client first..."}
                      </option>
                    )}
                    {state.clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-valid">{isFr ? "Valable jusqu'au" : "Valid until"}</Label>
                  <Input
                    id="prop-valid"
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{isFr ? "Format de devis" : "Quote mode"}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["tiered", "fixed"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={cn(
                          "rounded-sm border px-3 py-2 text-sm font-medium transition-colors",
                          mode === m
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-muted"
                        )}
                      >
                        {m === "tiered"
                          ? isFr
                            ? "3 Options"
                            : "3 Tiers"
                          : isFr
                            ? "Devis fixe"
                            : "1 Fixed quote"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>{isFr ? "Langue du lien client" : "Client link language"}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["fr", "en"] as const).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setPropLocale(l)}
                        className={cn(
                          "rounded-sm border px-3 py-2 text-sm font-medium uppercase transition-colors",
                          propLocale === l
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-muted"
                        )}
                      >
                        {l === "fr" ? "Français" : "English"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-summary">{isFr ? "Résumé du brief" : "Project summary"}</Label>
                <Textarea
                  id="prop-summary"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={2}
                  placeholder={
                    isFr
                      ? "Objectifs, contexte et résultat attendu..."
                      : "Short context and outcome the client gets..."
                  }
                />
              </div>

              {/* Tier cards */}
              <div className={cn("grid gap-4", mode === "tiered" ? "md:grid-cols-3" : "max-w-lg")}>
                {(mode === "fixed" ? [tiers[1] ?? tiers[0]] : tiers).map((tier, idx) => {
                  const targetIdx = mode === "fixed" ? 1 : idx;
                  const htNum = Number(tier.priceHt);
                  const tax = computeTaxBreakdown(
                    Number.isFinite(htNum) && htNum >= 0 ? toCentimes(htNum) : 0,
                    state.settings.tvaRatePercent
                  );
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "space-y-3 rounded-sm border p-4",
                        tier.recommended ? "border-foreground bg-muted/20" : "border-border"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Input
                          value={tier.name}
                          onChange={(e) => {
                            const next = [...tiers];
                            next[targetIdx] = { ...next[targetIdx], name: e.target.value };
                            setTiers(next);
                          }}
                          className="h-8 font-semibold"
                          aria-label="Tier name"
                        />
                        {mode === "tiered" && (
                          <button
                            type="button"
                            onClick={() =>
                              setTiers(tiers.map((x, i) => ({ ...x, recommended: i === targetIdx })))
                            }
                            className={cn(
                              "shrink-0 rounded-sm border px-2 py-1 text-[10px] font-semibold uppercase",
                              tier.recommended
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {isFr ? "Choix" : "Pick"}
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-[11px]">
                            {isFr ? `Prix HT (${state.settings.currency})` : `Price HT (${state.settings.currency})`}
                          </Label>
                          <Input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            value={tier.priceHt}
                            onChange={(e) => {
                              const next = [...tiers];
                              next[targetIdx] = { ...next[targetIdx], priceHt: e.target.value };
                              setTiers(next);
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">{isFr ? "Délai" : "Timeline"}</Label>
                          <Input
                            value={tier.timeline}
                            onChange={(e) => {
                              const next = [...tiers];
                              next[targetIdx] = { ...next[targetIdx], timeline: e.target.value };
                              setTiers(next);
                            }}
                          />
                        </div>
                      </div>
                      <div className="rounded-sm bg-muted/60 px-2.5 py-2 text-[11px] tabular-nums text-muted-foreground">
                        <div className="flex justify-between">
                          <span>HT</span>
                          <span>{formatCurrency(tax.htCentimes, state.settings.currency, propLocale)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>TVA ({state.settings.tvaRatePercent}%)</span>
                          <span>{formatCurrency(tax.tvaCentimes, state.settings.currency, propLocale)}</span>
                        </div>
                        <div className="mt-1 flex justify-between border-t border-border pt-1 font-semibold text-foreground">
                          <span>TTC</span>
                          <span>{formatCurrency(tax.ttcCentimes, state.settings.currency, propLocale)}</span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          {isFr ? "Livrables (1 par ligne)" : "Deliverables (1 per line)"}
                        </Label>
                        <Textarea
                          rows={3}
                          value={tier.deliverablesText}
                          onChange={(e) => {
                            const next = [...tiers];
                            next[targetIdx] = { ...next[targetIdx], deliverablesText: e.target.value };
                            setTiers(next);
                          }}
                          className="text-xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
                <Button type="button" variant="outline" onClick={() => setBuilderOpen(false)}>
                  {isFr ? "Annuler" : "Cancel"}
                </Button>
                <Button type="submit" size="lg">
                  {isFr ? "Créer & générer le lien privé" : "Create & generate private link"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isFr ? "Rechercher par titre, client ou réf..." : "Search title, client, or reference..."}
          className="max-w-sm"
        />
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", isFr ? "Tous" : "All"],
              ["draft", isFr ? "Brouillons" : "Draft"],
              ["sent", isFr ? "Envoyés" : "Sent"],
              ["viewed", isFr ? "Lus" : "Viewed"],
              ["approved", isFr ? "Approuvés" : "Approved"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={cn(
                "rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors",
                statusFilter === key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-sm border border-dashed border-border px-6 py-14 text-center">
          <FileText className="size-8 text-muted-foreground" />
          <p className="mt-3 font-medium">{isFr ? "Aucune proposition trouvée" : "No proposals found"}</p>
          <p className="text-sm text-muted-foreground">
            {isFr ? "Créez votre premier devis en 3 options ou prix fixe." : "Create your first 3-tier or fixed-price proposal."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border rounded-sm border border-border bg-card">
          {filtered.map((p) => {
            const client = state.clients.find((c) => c.id === p.clientId);
            const selectedTier =
              p.tiers.find((t) => t.id === p.selectedTierId) ??
              p.tiers.find((t) => t.recommended) ??
              p.tiers[0];
            const tax = computeTaxBreakdown(selectedTier?.priceHtCentimes ?? 0, p.tvaRatePercent);
            const totalSeconds = p.views.reduce((s, v) => s + v.durationSeconds, 0);
            const totalMin = Math.floor(totalSeconds / 60);
            const remSec = totalSeconds % 60;

            return (
              <div key={p.id} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{p.reference}</span>
                    <ProposalStatusBadge status={p.status} locale={locale} />
                    <span className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
                      {p.mode === "tiered" ? (isFr ? "3 options" : "3 tiers") : isFr ? "Fixe" : "Fixed"}
                    </span>
                    <span className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
                      {p.locale}
                    </span>
                  </div>
                  <p className="font-semibold">{p.title}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{client?.companyName ?? "—"}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Eye className="size-3.5" />
                      {p.views.length === 0
                        ? isFr
                          ? "Pas encore ouvert"
                          : "Not opened yet"
                        : isFr
                          ? `Ouvert ${p.views.length}× (${totalMin > 0 ? `${totalMin}m ` : ""}${remSec}s)`
                          : `Viewed ${p.views.length}× (${totalMin > 0 ? `${totalMin}m ` : ""}${remSec}s)`}
                    </span>
                  </div>
                  {p.revisionNote && (
                    <p className="rounded-sm border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                      <strong>{isFr ? "Note client :" : "Client note:"}</strong> {p.revisionNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-semibold tabular-nums">
                      {formatCurrency(tax.htCentimes, p.currency, locale)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">HT</span>
                    </p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {formatCurrency(tax.ttcCentimes, p.currency, locale)} TTC
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {p.status === "draft" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setProposalStatus(p.id, "sent");
                          toast.success(isFr ? "Marquée envoyée !" : "Marked as sent!");
                        }}
                      >
                        <Send className="size-3.5" />
                        {isFr ? "Envoyer" : "Mark sent"}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const dup = duplicateProposal(p.id);
                        if (dup) {
                          toast.success(
                            isFr ? `Dupliquée en ${dup.reference} !` : `Duplicated as draft ${dup.reference}!`
                          );
                        }
                      }}
                      title={isFr ? "Dupliquer en brouillon" : "Duplicate as draft"}
                    >
                      <CopyPlus className="size-3.5" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleCopyLink(p.token)}>
                      <Copy className="size-3.5" />
                      {isFr ? "Lien" : "Copy"}
                    </Button>
                    <Link
                      href={`/p/${p.token}`}
                      className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
                    >
                      <ExternalLink className="size-3.5" />
                      {isFr ? "Ouvrir" : "Open"}
                    </Link>
                    {p.status !== "approved" && (
                      confirmDeleteId === p.id ? (
                        <div className="flex items-center gap-1 rounded-sm border border-rose-300 bg-rose-50 px-1.5 py-0.5">
                          <span className="text-[11px] font-medium text-rose-800">
                            {isFr ? "Supprimer ?" : "Delete?"}
                          </span>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-6 px-2 text-[11px]"
                            onClick={() => {
                              deleteProposal(p.id);
                              setConfirmDeleteId(null);
                              toast.success(isFr ? `${p.reference} supprimée.` : `Deleted ${p.reference}.`);
                            }}
                          >
                            {isFr ? "Oui" : "Yes"}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px]"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            {isFr ? "Non" : "No"}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(p.id)}
                          aria-label={`Delete ${p.reference}`}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
