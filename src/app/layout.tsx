import type { Metadata } from "next";
import { Inter, Fraunces, Nunito } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { LangProvider } from "@/components/lang-provider";
import { site } from "@/config/site";
import "./globals.css";

const sans = Inter({ variable: "--font-sans", subsets: ["latin"] });
const serif = Fraunces({ variable: "--font-serif", subsets: ["latin"] });
const rounded = Nunito({ variable: "--font-rounded", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { title: site.name, description: site.description, type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={site.locale} data-theme={site.theme} className={`${sans.variable} ${serif.variable} ${rounded.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <LangProvider>
          {children}
          <Toaster richColors position="top-center" />
        </LangProvider>
      </body>
    </html>
  );
}
