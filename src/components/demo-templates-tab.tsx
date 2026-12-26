"use client";

import { useState } from "react";
import { ArrowRight, Layers, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { computeTaxBreakdown, formatCurrency, toCentimes } from "@/lib/finance";
import { deleteTemplate, saveTemplate } from "@/lib/workspace-store";
import type { Locale } from "@/lib/i18n";
import type { ProposalMode, ServiceTemplate, WorkspaceState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DemoTemplatesTab({
  state,
  locale,
  onUseTemplate,
  canEdit,
}: {
  state: WorkspaceState;
  locale: Locale;
  onUseTemplate: (template: ServiceTemplate) => void;
  canEdit: boolean;
}) {
  const isFr = locale === "fr";
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Branding");
  const [mode, setMode] = useState<ProposalMode>("tiered");
  const [summary, setSummary] = useState("");
  const [priceEss, setPriceEss] = useState("15000");
  const [priceStd, setPriceStd] = useState("28000");
  const [pricePro, setPricePro] = useState("42000");
  const [deliverables, setDeliverables] = useState(
    isFr ? "Brief & direction\nLivrables complets\n2 séries de retouches" : "Discovery & direction\nCore deliverables\n2 revision rounds"
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(isFr ? "Nom du modèle requis." : "Template name is required.");
      return;
    }
    const delivList = deliverables.split("\n").map((d) => d.trim()).filter(Boolean);
    const stdHt = toCentimes(Math.max(0, Number(priceStd) || 0));
    const tiers =
      mode === "fixed"
        ? [
            {
              id: `t-${Date.now().toString(36)}-fix`,
              name: isFr ? "Forfait Unique" : "Fixed Scope",
              description: summary.trim(),
              priceHtCentimes: stdHt,
              timeline: isFr ? "3 semaines" : "3 weeks",
              deliverables: delivList,
              recommended: true,
            },
          ]
        : [
            {
              id: `t-${Date.now().toString(36)}-1`,
              name: isFr ? "Essentiel" : "Essential",
              description: isFr ? "Formule de démarrage." : "Core launch option.",
              priceHtCentimes: toCentimes(Math.max(0, Number(priceEss) || 0)),
              timeline: isFr ? "2 semaines" : "2 weeks",
              deliverables: delivList.slice(0, 2),
              recommended: false,
            },
            {
              id: `t-${Date.now().toString(36)}-2`,
              name: "Standard",
              description: isFr ? "Formule recommandée." : "Recommended package.",
              priceHtCentimes: stdHt,
              timeline: isFr ? "4 semaines" : "4 weeks",
              deliverables: delivList,
              recommended: true,
            },
            {
              id: `t-${Date.now().toString(36)}-3`,
              name: "Premium",
              description: isFr ? "Accompagnement complet." : "Full-service delivery.",
              priceHtCentimes: toCentimes(Math.max(0, Number(pricePro) || 0)),
              timeline: isFr ? "6 semaines" : "6 weeks",
              deliverables: [...delivList, isFr ? "Support prioritaire 30 j" : "30-day priority support"],
              recommended: false,
            },
          ];

    saveTemplate({
      name: name.trim(),
      category: category.trim() || "General",
      mode,
      summary: summary.trim(),
      tiers,
    });
    toast.success(isFr ? "Modèle enregistré !" : "Template saved!");
    setName("");
    setSummary("");
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {isFr ? "Modèles de services & tarifs" : "Saved Service & Pricing Templates"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isFr
              ? "Enregistrez vos meilleures offres une fois et générez un devis complet en moins de 60 secondes."
              : "Save your best packages once and spin up a complete client proposal in under 60 seconds."}
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => setFormOpen((v) => !v)} size="lg" className="shrink-0">
            {formOpen ? <X className="size-4" /> : <Plus className="size-4" />}
            {formOpen ? (isFr ? "Fermer" : "Close") : isFr ? "Nouveau modèle" : "New template"}
          </Button>
        )}
      </div>

      {formOpen && canEdit && (
        <Card className="border-foreground/20">
          <CardHeader>
            <CardTitle className="text-base">{isFr ? "Créer un modèle réutilisable" : "Create reusable template"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-1">
                  <Label>{isFr ? "Nom du modèle" : "Template name"}</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. SEO Launch Sprint" required />
                </div>
                <div className="space-y-1">
                  <Label>{isFr ? "Catégorie" : "Category"}</Label>
                  <Input value={category} onChange={(e) => setCategory(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>{isFr ? "Format" : "Quote mode"}</Label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["tiered", "fixed"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={cn(
                          "h-9 rounded-sm border text-xs font-medium",
                          mode === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"
                        )}
                      >
                        {m === "tiered" ? (isFr ? "3 Options" : "3 Tiers") : isFr ? "Fixe" : "Fixed"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {mode === "tiered" && (
                  <div className="space-y-1">
                    <Label>{isFr ? `Essentiel HT (${state.settings.currency})` : `Essential HT (${state.settings.currency})`}</Label>
                    <Input type="number" inputMode="decimal" min={0} step="0.01" value={priceEss} onChange={(e) => setPriceEss(e.target.value)} />
                  </div>
                )}
                <div className="space-y-1">
                  <Label>{isFr ? `Standard / Fixe HT (${state.settings.currency})` : `Standard / Fixed HT (${state.settings.currency})`}</Label>
                  <Input type="number" inputMode="decimal" min={0} step="0.01" value={priceStd} onChange={(e) => setPriceStd(e.target.value)} />
                </div>
                {mode === "tiered" && (
                  <div className="space-y-1">
                    <Label>{isFr ? `Premium HT (${state.settings.currency})` : `Premium HT (${state.settings.currency})`}</Label>
                    <Input type="number" inputMode="decimal" min={0} step="0.01" value={pricePro} onChange={(e) => setPricePro(e.target.value)} />
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>{isFr ? "Résumé court" : "Short summary"}</Label>
                  <Textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>{isFr ? "Livrables (1 par ligne)" : "Deliverables (1 per line)"}</Label>
                  <Textarea rows={2} value={deliverables} onChange={(e) => setDeliverables(e.target.value)} />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit">{isFr ? "Enregistrer le modèle" : "Save template"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {state.templates.length === 0 ? (
        <div className="flex flex-col items-center rounded-sm border border-dashed border-border px-6 py-14 text-center">
          <Layers className="size-8 text-muted-foreground" />
          <p className="mt-3 font-medium">{isFr ? "Aucun modèle enregistré" : "No templates saved yet"}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {state.templates.map((tpl) => {
            const featured = tpl.tiers.find((t) => t.recommended) ?? tpl.tiers[0];
            const tax = computeTaxBreakdown(featured?.priceHtCentimes ?? 0, state.settings.tvaRatePercent);
            return (
              <Card key={tpl.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {tpl.category}
                    </span>
                    <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                      {tpl.mode === "tiered" ? (isFr ? "3 options" : "3 tiers") : isFr ? "Fixe" : "Fixed"}
                    </span>
                  </div>
                  <CardTitle className="pt-1 text-base">{tpl.name}</CardTitle>
                  {tpl.summary && <p className="text-xs leading-relaxed text-muted-foreground">{tpl.summary}</p>}
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-1.5 border-t border-border pt-3 text-xs tabular-nums">
                    {tpl.tiers.map((t) => (
                      <div key={t.id} className="flex justify-between">
                        <span className={cn(t.recommended && "font-semibold")}>{t.name}</span>
                        <span className="text-muted-foreground">
                          {formatCurrency(t.priceHtCentimes, state.settings.currency, locale)} HT
                        </span>
                      </div>
                    ))}
                    <p className="pt-1 text-[11px] text-muted-foreground">
                      {isFr ? "Offre recommandée TTC :" : "Recommended TTC:"}{" "}
                      <strong className="text-foreground">
                        {formatCurrency(tax.ttcCentimes, state.settings.currency, locale)}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {canEdit ? (
                      <>
                        <Button className="flex-1 gap-1.5" size="sm" onClick={() => onUseTemplate(tpl)}>
                          {isFr ? "Utiliser ce modèle" : "Use template"}
                          <ArrowRight className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          aria-label={`Delete ${tpl.name}`}
                          onClick={() => {
                            deleteTemplate(tpl.id);
                            toast.success(isFr ? "Modèle supprimé." : "Template deleted.");
                          }}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      </>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        {isFr ? "Lecture seule pour ce rôle." : "Read-only for this role."}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
