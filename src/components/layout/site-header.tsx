import Link from "next/link";

import { getSessionUser } from "@/lib/session";
import { getSiteIdentity } from "@/lib/site";
import { listActiveCategories } from "@/features/categories/service";
import { SiteNav } from "./site-nav";
import { BrandLogo } from "./brand-logo";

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
          <BrandLogo decorative />
        </Link>
        <SiteNav categories={categories} isStaff={!!user} />
      </div>
    </header>
  );
}
