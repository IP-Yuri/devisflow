import { Suspense } from "react";
import PublicInvoiceClient from "./invoice-view-client";

export const instant = false;

export default function PublicInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-6">
          <p className="text-sm text-muted-foreground">Loading invoice...</p>
        </main>
      }
    >
      <PublicInvoiceClient params={params} />
    </Suspense>
  );
}
