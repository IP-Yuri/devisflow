import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { WorkspaceShell } from "@/components/workspace-shell";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { loadWorkspaceFromSupabase } from "@/lib/supabase-workspace";

export const metadata: Metadata = { title: "Studio Workspace", robots: { index: false } };

export default async function AppPage() {
  await connection(); // always per request, never prerendered
  if (!hasSupabase) redirect("/login");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims as { sub?: string; email?: string } | undefined;
  const userId = claims?.sub;
  if (!userId) redirect("/login?next=/app");

  const initialState = await loadWorkspaceFromSupabase(supabase, userId, claims?.email);

  return (
    <WorkspaceShell
      mode="supabase"
      ownerId={userId}
      userEmail={claims?.email}
      initialState={initialState}
    />
  );
}

// Reads the request (cookies / session): render on demand.
export const instant = false;
