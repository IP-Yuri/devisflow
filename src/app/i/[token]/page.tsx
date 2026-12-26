import { Suspense } from "react";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { PublicInvoicePayload } from "@/lib/supabase-workspace";
import PublicInvoiceClient from "./invoice-view-client";

export const instant = false;

async function PublicInvoiceLoader({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let serverData: PublicInvoicePayload | null = null;
  let isSignedIn = false;

  if (hasSupabase && token && token.length >= 16) {
    try {
      const supabase = await createClient();
      const [{ data }, { data: auth }] = await Promise.all([
        supabase.rpc("get_public_invoice", { p_token: token }),
        supabase.auth.getClaims(),
      ]);
      if (data) {
        serverData = data as PublicInvoicePayload;
      }
      isSignedIn = Boolean(auth?.claims);
    } catch {
      serverData = null;
    }
  }

  return (
    <PublicInvoiceClient
      token={token}
      serverData={serverData}
      backHref={serverData ? (isSignedIn ? "/app" : undefined) : "/demo"}
    />
  );
}

export default function PublicInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-6">
          <p className="text-sm text-muted-foreground">Loading invoice...</p>
        </main>
      }
    >
      <PublicInvoiceLoader params={params} />
    </Suspense>
  );
}
