import Link from "next/link";

import { getSessionUser } from "@/lib/session";
import { getSiteIdentity } from "@/lib/site";
import { listActiveCategories } from "@/features/categories/service";
import { SiteNav } from "./site-nav";

export async function SiteHeader(): Promise<React.JSX.Element> {
  const [site, categories, user] = await Promise.all([
    Promise.resolve(getSiteIdentity()),
    listActiveCategories().catch(() => []),
    getSessionUser().catch(() => null),
  ]);
  return (
    <header className="sticky top-0 z-40 border-b bg-night text-night-foreground">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={`${site.name} — accueil`}>
          <span
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-brand to-primary font-display text-lg font-bold text-white"
          >
            N
          </span>
          <span className="min-w-0 max-w-64 leading-tight">
            <span className="font-display block truncate text-lg font-bold tracking-tight" title={site.name}>
              {site.name}
            </span>
            <span className="block truncate text-xs text-night-foreground/70" title={site.tagline}>{site.tagline}</span>
          </span>
        </Link>
        <SiteNav categories={categories} isStaff={!!user} />
      </div>
    </header>
  );
}
