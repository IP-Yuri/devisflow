"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Eye, FileCheck2, MessageSquareWarning, Receipt } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { markAlertRead, markAllAlertsRead, updateAlertPreferences } from "@/lib/workspace-store";
import type { Locale } from "@/lib/i18n";
import type { AlertKind, WorkspaceState } from "@/lib/types";
import { cn } from "@/lib/utils";

const alertIcons: Record<AlertKind, typeof Bell> = {
  view: Eye,
  approval: FileCheck2,
  revision: MessageSquareWarning,
  retainer: Receipt,
};

export function DemoAlertsBell({ state, locale }: { state: WorkspaceState; locale: Locale }) {
  const isFr = locale === "fr";
  const [open, setOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const unreadCount = state.alerts.filter((a) => !a.read).length;

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen((v) => !v)}
        aria-label={isFr ? "Notifications et alertes" : "Notifications and alerts"}
        className="relative z-50 gap-1.5"
      >
        <Bell className="size-3.5" />
        {unreadCount > 0 && (
          <span className="inline-flex min-w-[18px] items-center justify-center rounded-sm bg-primary px-1 text-[10px] font-bold tabular-nums text-primary-foreground">
            {unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 z-50 mt-2 w-[320px] max-w-[calc(100vw-2rem)] rounded-sm border border-border bg-card shadow-xl sm:w-[360px]">
            <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
              <p className="text-sm font-semibold">
                {isFr ? "Alertes en direct" : "Live alerts"}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPrefs((v) => !v)}
                  className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  {showPrefs ? (isFr ? "Liste" : "Feed") : isFr ? "Réglages" : "Prefs"}
                </button>
                {!showPrefs && unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      markAllAlertsRead();
                      toast.success(isFr ? "Tout marqué lu." : "All marked read.");
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:underline"
                  >
                    <CheckCheck className="size-3" />
                    {isFr ? "Tout lire" : "Read all"}
                  </button>
                )}
              </div>
            </div>

            {showPrefs ? (
              <div className="space-y-3 p-3.5 text-xs">
                <p className="text-muted-foreground">
                  {isFr
                    ? "Choisissez les alertes instantanées (prêtes pour l'envoi email à la mise en ligne)."
                    : "Choose which events trigger instant alerts (email dispatch activates once live)."}
                </p>
                {(
                  [
                    ["notifyOnView", isFr ? "Ouverture d'un devis" : "Client opens proposal"],
                    ["notifyOnApproval", isFr ? "Devis approuvé" : "Proposal approved"],
                    ["notifyOnRevision", isFr ? "Demande d'ajustement" : "Revision note sent"],
                    ["notifyOnRetainer", isFr ? "Facture abonnement créée" : "Retainer invoice generated"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-center justify-between gap-2">
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={state.alertPreferences[key]}
                      onChange={(e) => updateAlertPreferences({ [key]: e.target.checked })}
                      className="size-4 accent-primary"
                    />
                  </label>
                ))}
                <div className="space-y-1 border-t border-border pt-2">
                  <span className="text-[11px] text-muted-foreground">
                    {isFr ? "Email de réception (prévu)" : "Alert email (planned)"}
                  </span>
                  <Input
                    type="email"
                    className="h-8 text-xs"
                    value={state.alertPreferences.digestEmail}
                    onChange={(e) => updateAlertPreferences({ digestEmail: e.target.value })}
                  />
                </div>
              </div>
            ) : (
              <div className="max-h-[340px] divide-y divide-border overflow-y-auto">
                {state.alerts.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-muted-foreground">
                    {isFr ? "Aucune alerte pour l'instant." : "No alerts yet."}
                  </p>
                ) : (
                  state.alerts.map((al) => {
                    const Icon = alertIcons[al.kind];
                    return (
                      <div
                        key={al.id}
                        className={cn("flex gap-2.5 px-3.5 py-3 text-xs transition-colors", !al.read && "bg-muted/45")}
                      >
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-sm border border-border bg-card">
                          <Icon className="size-3.5" />
                        </span>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="font-semibold">{isFr ? al.titleFr : al.titleEn}</p>
                          <p className="text-muted-foreground">{isFr ? al.detailFr : al.detailEn}</p>
                          <div className="flex items-center justify-between pt-1 text-[10px] text-muted-foreground">
                            <span className="tabular-nums">{al.createdAt.slice(0, 10)}</span>
                            <div className="flex items-center gap-2">
                              {al.token && (
                                <Link
                                  href={`/p/${al.token}`}
                                  onClick={() => {
                                    markAlertRead(al.id);
                                    setOpen(false);
                                  }}
                                  className="font-medium text-foreground underline"
                                >
                                  {isFr ? "Ouvrir" : "Open"}
                                </Link>
                              )}
                              {!al.read && (
                                <button
                                  type="button"
                                  onClick={() => markAlertRead(al.id)}
                                  className="font-medium hover:text-foreground"
                                >
                                  {isFr ? "Lu" : "Mark read"}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
