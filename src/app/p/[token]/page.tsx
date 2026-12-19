import { Suspense } from "react";
import PublicProposalClient from "./proposal-view-client";

export const instant = false;

export default function PublicProposalPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen max-w-4xl items-center justify-center px-6">
          <p className="text-sm text-muted-foreground">Loading proposal...</p>
        </main>
      }
    >
      <PublicProposalClient params={params} />
    </Suspense>
  );
}
