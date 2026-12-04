import type { Metadata } from "next";
import localFont from "next/font/local";

import { Toaster } from "@/components/ui/sonner";
import { getSiteIdentity } from "@/lib/site";
import { getEnv } from "@/lib/env";
import { BRAND_BANNER } from "@/lib/brand";
import "@/styles/globals.css";

const display = localFont({
  src: "../assets/fonts/manrope-latin.woff2",
  weight: "200 800",
  variable: "--font-display",
  display: "swap",
});

export const dynamic = "force-dynamic";

const body = localFont({
  src: "../assets/fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return {
    ...(getEnv().APP_ENV === "staging" ? { robots: { index: false, follow: false } } : {}),
    metadataBase: new URL(site.url),
    title: {
      default: `${site.name} — ${site.tagline}`,
      template: `%s — ${site.name}`,
    },
    description: site.description,
    openGraph: {
      title: site.name,
      description: site.description,
      siteName: site.name,
      locale: "fr_CD",
      type: "website",
      images: [BRAND_BANNER],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <html lang="fr">
      <body className={`${display.variable} ${body.variable}`}>
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Aller au contenu
        </a>
        {children}
        <Toaster richColors closeButton />
      </body>
    </html>
  );
}
