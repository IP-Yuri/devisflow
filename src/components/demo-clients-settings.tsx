"use client";

import { useState } from "react";
import { Building2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { computeProjectFinancials, formatCurrency } from "@/lib/finance";
import { DEMO_TODAY } from "@/lib/demo-data";
import { saveClient, updateStudioSettings } from "@/lib/workspace-store";
import type { Locale } from "@/lib/i18n";
import type { CurrencyCode, WorkspaceState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DemoClientsTab({ state, locale }: { state: WorkspaceState; locale: Locale }) {
  const isFr = locale === "fr";
  const [formOpen, setFormOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLocale, setPreferredLocale] = useState<Locale>("fr");
  const [address, setAddress] = useState("");
  const [ice, setIce] = useState("");
  const [ifNumber, setIfNumber] = useState("");
  const [rc, setRc] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim()) {
      toast.error(isFr ? "Nom d'entreprise et contact requis." : "Company and contact name are required.");
      return;
    }
    saveClient({
      companyName: companyName.trim(),
      contactName: contactName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      preferredLocale,
      address: address.trim(),
      ice: ice.trim(),
      ifNumber: ifNumber.trim(),
      rc: rc.trim(),
      notes: "",
    });
    toast.success(isFr ? "Client ajouté !" : "Client added!");
    setCompanyName("");
    setContactName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setIce("");
    setIfNumber("");
    setRc("");
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {isFr ? "Clients B2B" : "B2B Clients"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isFr
              ? "Coordonnées et mentions légales optionnelles (ICE / IF / RC / Adresse) pour des factures prêtes."
              : "Contacts and optional legal fields (ICE / IF / RC / Address) for invoice-ready client records."}
          </p>
        </div>
        <Button onClick={() => setFormOpen((v) => !v)} size="lg">
          {formOpen ? <X className="size-4" /> : <Plus className="size-4" />}
          {formOpen ? (isFr ? "Fermer" : "Close") : isFr ? "Nouveau client" : "Add client"}
        </Button>
      </div>

      {formOpen && (
        <Card className="border-foreground/20">
          <CardHeader>
            <CardTitle className="text-base">{isFr ? "Ajouter un client" : "Add a client"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1">
                <Label>{isFr ? "Entreprise" : "Company name"}</Label>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Contact principal" : "Contact name"}</Label>
                <Input value={contactName} onChange={(e) => setContactName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Langue préférée" : "Preferred language"}</Label>
                <select
                  value={preferredLocale}
                  onChange={(e) => setPreferredLocale(e.target.value as Locale)}
                  className="h-9 w-full rounded-sm border border-input bg-background px-3 text-sm"
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Téléphone / WhatsApp" : "Phone / WhatsApp"}</Label>
                <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Adresse (optionnel)" : "Address (optional)"}</Label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>ICE ({isFr ? "optionnel" : "optional"})</Label>
                <Input value={ice} onChange={(e) => setIce(e.target.value)} placeholder="000000000000000" />
              </div>
              <div className="space-y-1">
                <Label>IF ({isFr ? "optionnel" : "optional"})</Label>
                <Input value={ifNumber} onChange={(e) => setIfNumber(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>RC ({isFr ? "optionnel" : "optional"})</Label>
                <Input value={rc} onChange={(e) => setRc(e.target.value)} />
              </div>
              <div className="flex justify-end sm:col-span-2 lg:col-span-3">
                <Button type="submit">{isFr ? "Enregistrer le client" : "Save client"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {state.clients.map((c) => {
          const projects = state.projects.filter((p) => p.clientId === c.id);
          const totalRevHt = projects.reduce(
            (sum, p) => sum + computeProjectFinancials(p, { green: 40, amber: 20 }, DEMO_TODAY).revenueHtCentimes,
            0
          );
          const unpaidTtc = projects.reduce((sum, p) => {
            const f = computeProjectFinancials(p, { green: 40, amber: 20 }, DEMO_TODAY);
            return sum + f.waitingTtcCentimes + f.overdueTtcCentimes;
          }, 0);

          return (
            <Card key={c.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-start justify-between gap-2 text-base">
                  <span className="flex items-center gap-2">
                    <Building2 className="size-4 text-muted-foreground" />
                    {c.companyName}
                  </span>
                  <span className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                    {c.preferredLocale}
                  </span>
                </CardTitle>
                <p className="text-xs text-muted-foreground">{c.contactName}</p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4 text-xs">
                <div className="space-y-1 text-muted-foreground">
                  {c.email && <p>{c.email}</p>}
                  {c.phone && <p>{c.phone}</p>}
                  {c.ice && <p className="font-mono text-[11px]">ICE: {c.ice}</p>}
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
                  <div>
                    <p className="text-[10px] uppercase text-muted-foreground">{isFr ? "CA HT" : "Revenue HT"}</p>
                    <p className="font-semibold tabular-nums">
                      {formatCurrency(totalRevHt, state.settings.currency, locale)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase text-muted-foreground">{isFr ? "Reste TTC" : "Unpaid TTC"}</p>
                    <p className={cn("font-semibold tabular-nums", unpaidTtc > 0 && "text-amber-700")}>
                      {formatCurrency(unpaidTtc, state.settings.currency, locale)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function DemoSettingsTab({ state, locale }: { state: WorkspaceState; locale: Locale }) {
  const isFr = locale === "fr";
  const [draft, setDraft] = useState(state.settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.amberMarginThreshold >= draft.greenMarginThreshold) {
      toast.error(
        isFr
          ? "Le seuil ambre doit être inférieur au seuil vert."
          : "Amber threshold must be lower than the green threshold."
      );
      return;
    }
    updateStudioSettings(draft);
    toast.success(isFr ? "Réglages du studio enregistrés !" : "Studio settings saved!");
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          {isFr ? "Réglages du studio & Fiscalité" : "Studio Settings & Tax Rules"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {isFr
            ? "Personnalisez votre devise, le taux de TVA, vos seuils de marge et les mentions B2B."
            : "Configure currency, TVA rate, profit thresholds, and optional B2B legal invoice details."}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isFr ? "Identité & Mentions B2B" : "Studio & Legal Details"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>{isFr ? "Nom du studio" : "Studio name"}</Label>
              <Input
                value={draft.studioName}
                onChange={(e) => setDraft({ ...draft, studioName: e.target.value })}
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Téléphone" : "Phone"}</Label>
                <Input
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>{isFr ? "Adresse" : "Address"}</Label>
              <Input
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>ICE</Label>
                <Input value={draft.ice} onChange={(e) => setDraft({ ...draft, ice: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>IF</Label>
                <Input value={draft.ifNumber} onChange={(e) => setDraft({ ...draft, ifNumber: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>RC</Label>
                <Input value={draft.rc} onChange={(e) => setDraft({ ...draft, rc: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Patente</Label>
                <Input value={draft.patente} onChange={(e) => setDraft({ ...draft, patente: e.target.value })} />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isFr
                ? "Vérifiez toujours les mentions obligatoires de facturation auprès de votre comptable selon votre statut juridique."
                : "Always confirm mandatory invoice fields and tax rules for your legal status with an accountant."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isFr ? "Devise, TVA & Alertes Marge" : "Currency, TVA & Margin Alerts"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{isFr ? "Devise par défaut" : "Default currency"}</Label>
                <select
                  value={draft.currency}
                  onChange={(e) => setDraft({ ...draft, currency: e.target.value as CurrencyCode })}
                  className="h-9 w-full rounded-sm border border-input bg-background px-3 text-sm"
                >
                  <option value="MAD">MAD (Moroccan Dirham)</option>
                  <option value="EUR">EUR (Euro €)</option>
                  <option value="USD">USD (US Dollar $)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Taux de TVA (%)" : "Default TVA rate (%)"}</Label>
                <Input
                  type="number"
                  min={0}
                  max={50}
                  step="0.5"
                  value={draft.tvaRatePercent}
                  onChange={(e) => setDraft({ ...draft, tvaRatePercent: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{isFr ? "Seuil sain — Vert (%)" : "Healthy — Green threshold (%)"}</Label>
                <Input
                  type="number"
                  min={1}
                  max={99}
                  value={draft.greenMarginThreshold}
                  onChange={(e) => setDraft({ ...draft, greenMarginThreshold: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label>{isFr ? "Seuil alerte — Ambre (%)" : "Watch — Amber threshold (%)"}</Label>
                <Input
                  type="number"
                  min={0}
                  max={98}
                  value={draft.amberMarginThreshold}
                  onChange={(e) => setDraft({ ...draft, amberMarginThreshold: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>{isFr ? "Préfixe facture" : "Invoice prefix"}</Label>
              <Input
                value={draft.invoicePrefix}
                onChange={(e) => setDraft({ ...draft, invoicePrefix: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>{isFr ? "Instructions de paiement (affichées sur PDF)" : "Payment instructions (shown on PDFs)"}</Label>
              <Textarea
                rows={3}
                value={draft.bankInstructions}
                onChange={(e) => setDraft({ ...draft, bankInstructions: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="lg">
          <Save className="size-4" />
          {isFr ? "Enregistrer les réglages" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
