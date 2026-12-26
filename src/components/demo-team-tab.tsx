"use client";

import { useState } from "react";
import { Check, Minus, Shield, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addTeamMember,
  removeTeamMember,
  setActiveRole,
  updateTeamMemberRole,
} from "@/lib/workspace-store";
import type { Locale } from "@/lib/i18n";
import type { TeamRole, WorkspaceState } from "@/lib/types";
import { cn } from "@/lib/utils";

const roleLabels: Record<TeamRole, Record<Locale, string>> = {
  owner: { en: "Owner", fr: "Propriétaire" },
  project_manager: { en: "Project Manager", fr: "Chef de projet" },
  accountant: { en: "Accountant", fr: "Comptable" },
};

export function DemoTeamTab({
  state,
  locale,
  canManageTeam,
}: {
  state: WorkspaceState;
  locale: Locale;
  canManageTeam: boolean;
}) {
  const isFr = locale === "fr";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("project_manager");

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error(isFr ? "Nom et email requis." : "Name and email are required.");
      return;
    }
    addTeamMember({ name, email, role });
    toast.success(isFr ? "Invitation ajoutée (aperçu démo)." : "Team invite added (demo preview).");
    setName("");
    setEmail("");
  };

  const matrix: { label: string; owner: boolean; pm: boolean; acct: boolean }[] = [
    { label: isFr ? "Créer & modifier les devis" : "Create & edit proposals", owner: true, pm: true, acct: false },
    { label: isFr ? "Voir les bénéfices & marges HT" : "View net profit & margins (HT)", owner: true, pm: false, acct: true },
    { label: isFr ? "Marquer factures payées & abonnements" : "Mark invoices paid & manage retainers", owner: true, pm: false, acct: true },
    { label: isFr ? "Gérer l'équipe & les réglages fiscaux" : "Manage team & tax settings", owner: true, pm: false, acct: false },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {isFr ? "Équipe & Droits d'accès" : "Team Access & Roles"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isFr
              ? "Testez l'aperçu par rôle : les chefs de projet ne voient pas les marges, les comptables n'éditent pas les devis."
              : "Preview how each role sees DevisFlow: hide margins from PMs and keep proposals read-only for accountants."}
          </p>
        </div>

        {/* Live Role Preview Switcher */}
        <div className="flex shrink-0 flex-wrap items-center gap-1 rounded-sm border border-border bg-muted/50 p-1 sm:flex-nowrap">
          <span className="whitespace-nowrap px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {isFr ? "Aperçu :" : "Preview as:"}
          </span>
          {(["owner", "project_manager", "accountant"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setActiveRole(r);
                toast.info(
                  isFr
                    ? `Vue active : ${roleLabels[r].fr}`
                    : `Viewing workspace as: ${roleLabels[r].en}`
                );
              }}
              className={cn(
                "whitespace-nowrap rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
                state.activeRole === r
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {roleLabels[r][locale]}
            </button>
          ))}
        </div>
      </div>

      {/* Permissions matrix */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="size-4" />
            {isFr ? "Matrice des permissions" : "Role permission matrix"}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto pt-2">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="pb-2">{isFr ? "Action" : "Permission"}</th>
                <th className="pb-2 text-center">{roleLabels.owner[locale]}</th>
                <th className="pb-2 text-center">{roleLabels.project_manager[locale]}</th>
                <th className="pb-2 text-center">{roleLabels.accountant[locale]}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {matrix.map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 text-xs font-medium sm:text-sm">{row.label}</td>
                  {[row.owner, row.pm, row.acct].map((allowed, i) => (
                    <td key={i} className="py-2.5 text-center">
                      {allowed ? (
                        <Check className="mx-auto size-4 text-emerald-700" />
                      ) : (
                        <Minus className="mx-auto size-4 text-muted-foreground/40" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">{isFr ? "Membres du studio" : "Studio members"}</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border pt-0">
            {state.team.map((m) => (
              <div key={m.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{m.name}</span>
                    <span
                      className={cn(
                        "rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                        m.status === "active"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-border bg-muted text-muted-foreground"
                      )}
                    >
                      {m.status === "active" ? (isFr ? "Actif" : "Active") : isFr ? "Invité" : "Invited"}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    disabled={!canManageTeam || m.role === "owner"}
                    value={m.role}
                    aria-label={`Role for ${m.name}`}
                    onChange={(e) => {
                      updateTeamMemberRole(m.id, e.target.value as TeamRole);
                      toast.success(isFr ? "Rôle mis à jour." : "Role updated.");
                    }}
                    className="h-8 rounded-sm border border-border bg-background px-2 text-xs"
                  >
                    <option value="owner">{roleLabels.owner[locale]}</option>
                    <option value="project_manager">{roleLabels.project_manager[locale]}</option>
                    <option value="accountant">{roleLabels.accountant[locale]}</option>
                  </select>
                  {canManageTeam && m.role !== "owner" ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      aria-label={`Remove ${m.name}`}
                      onClick={() => {
                        removeTeamMember(m.id);
                        toast.success(isFr ? "Membre retiré." : "Member removed.");
                      }}
                    >
                      <Trash2 className="size-3.5 text-muted-foreground" />
                    </Button>
                  ) : canManageTeam ? (
                    <span className="inline-block h-8 w-8 shrink-0" aria-hidden="true" />
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="size-4" />
              {isFr ? "Inviter un membre" : "Invite team member"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {canManageTeam ? (
              <form onSubmit={handleInvite} className="space-y-3">
                <div className="space-y-1">
                  <Label>{isFr ? "Nom complet" : "Full name"}</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Salma Alaoui" required />
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="salma@studio.com" required />
                </div>
                <div className="space-y-1">
                  <Label>{isFr ? "Rôle" : "Role"}</Label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as TeamRole)}
                    className="h-9 w-full rounded-sm border border-input bg-background px-3 text-sm"
                  >
                    <option value="project_manager">{roleLabels.project_manager[locale]}</option>
                    <option value="accountant">{roleLabels.accountant[locale]}</option>
                  </select>
                </div>
                <Button type="submit" className="w-full">
                  {isFr ? "Ajouter l'invitation" : "Add invite"}
                </Button>
                <p className="text-[11px] text-muted-foreground">
                  {isFr
                    ? "Mode démo : aucun email réel n'est envoyé tant que les comptes en ligne ne sont pas connectés."
                    : "Demo mode: no real email is sent until live accounts are connected."}
                </p>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">
                {isFr
                  ? "Seul le propriétaire peut inviter ou modifier les membres de l'équipe."
                  : "Only the studio Owner can invite or change team members."}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
