import { Suspense } from "react";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { PublicProposalPayload } from "@/lib/supabase-workspace";
import PublicProposalClient from "./proposal-view-client";

export const instant = false;

async function PublicProposalLoader({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let serverData: PublicProposalPayload | null = null;
  let isSignedIn = false;

  if (hasSupabase && token && token.length >= 16) {
    try {
      const supabase = await createClient();
      const [{ data }, { data: auth }] = await Promise.all([
        supabase.rpc("get_public_proposal", { p_token: token }),
        supabase.auth.getClaims(),
      ]);
      if (data) {
        serverData = data as PublicProposalPayload;
      }
      isSignedIn = Boolean(auth?.claims);
    } catch {
      serverData = null;
    }
  }

  return (
    <PublicProposalClient
      token={token}
      serverData={serverData}
      backHref={serverData ? (isSignedIn ? "/app" : undefined) : "/demo"}
    />
  );
}

export default function PublicProposalPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen max-w-4xl items-center justify-center px-6">
          <p className="text-sm text-muted-foreground">Loading proposal...</p>
        </main>
      }
    >
      <PublicProposalLoader params={params} />
    </Suspense>
  );
}
