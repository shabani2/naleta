import Link from "next/link";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { EmptyState } from "@/components/editorial/article-card";
import { PortraitCard } from "@/components/editorial/portrait-card";
import { listActiveCategories } from "@/features/categories/service";
import { listPublicPortraits } from "@/features/portraits/service";
import { PROVINCES } from "@/features/portraits/schemas";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string; province?: string }>;
}): Promise<Metadata> {
  const { categorie, province } = await searchParams;
  const parts = ["Portraits"];
  if (categorie) parts.push(categorie);
  if (province) parts.push(province);
  return {
    title: parts.join(" — "),
    description: "Portraits de développeurs, entrepreneurs, créateurs et artisans du changement en RDC.",
  };
}

function pageHref(page: number, categorie?: string, province?: string): string {
  const params = new URLSearchParams();
  if (categorie) params.set("categorie", categorie);
  if (province) params.set("province", province);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/portraits?${query}` : "/portraits";
}

export default async function PortraitsPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string; province?: string; page?: string }>;
}): Promise<React.JSX.Element> {
  const params = await searchParams;
  const categories = await listActiveCategories().catch(() => []);
  const active = categories.find((c) => c.slug === params.categorie);
  const province = params.province && PROVINCES.includes(params.province as (typeof PROVINCES)[number])
    ? params.province
    : undefined;
  const rawPage = Number(params.page ?? "1");
  const page = Math.max(1, Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1);
  let result = await listPublicPortraits({
    page,
    pageSize: 12,
    categorySlug: active?.slug,
    province,
  });
  const safePage = Math.min(page, result.totalPages);
  if (safePage !== page) {
    result = await listPublicPortraits({ page: safePage, pageSize: 12, categorySlug: active?.slug, province });
  }
  const { items, total, totalPages } = result;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Portraits</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
        Développeurs, entrepreneurs, créateurs et artisans du changement : des visages
        et des parcours qui font avancer la RDC.
      </p>

      {((params.categorie && !active) || (params.province && !province)) && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          Filtre inconnu. Choisissez une rubrique ou une province de la liste.
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrer par rubrique">
        <Link href={pageHref(1, undefined, province)} aria-current={!active ? "page" : undefined}>
          <Badge variant={!active ? "default" : "outline"}>Toutes rubriques</Badge>
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={pageHref(1, category.slug, province)}
            aria-current={active?.slug === category.slug ? "page" : undefined}
          >
            <Badge variant={active?.slug === category.slug ? "default" : "outline"}>
              {category.name}
            </Badge>
          </Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrer par province">
        <Link href={pageHref(1, active?.slug)} aria-current={!province ? "page" : undefined}>
          <Badge variant={!province ? "default" : "outline"}>Toutes provinces</Badge>
        </Link>
        {PROVINCES.map((p) => (
          <Link
            key={p}
            href={pageHref(1, active?.slug, p)}
            aria-current={province === p ? "page" : undefined}
          >
            <Badge variant={province === p ? "default" : "outline"}>{p}</Badge>
          </Link>
        ))}
      </div>

      {items.length > 0 ? (
        <>
          <p className="mt-6 text-sm text-muted-foreground" role="status" aria-live="polite">
            {total} portrait{total > 1 ? "s" : ""} — page {safePage} sur {totalPages}
          </p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((portrait) => (
              <PortraitCard key={portrait.id} portrait={portrait} />
            ))}
          </div>
          {totalPages > 1 && (
            <Pagination className="mt-10">
              <PaginationContent>
                {safePage > 1 && (
                  <PaginationItem>
                    <PaginationPrevious href={pageHref(safePage - 1, active?.slug, province)} />
                  </PaginationItem>
                )}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                  .map((p, index, arr) => (
                    <PaginationItem key={p}>
                      {index > 0 && arr[index - 1] !== p - 1 ? (
                        <span className="px-2 text-muted-foreground" aria-hidden>…</span>
                      ) : null}
                      <PaginationLink href={pageHref(p, active?.slug, province)} isActive={p === safePage}>
                        {p}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                {safePage < totalPages && (
                  <PaginationItem>
                    <PaginationNext href={pageHref(safePage + 1, active?.slug, province)} />
                  </PaginationItem>
                )}
              </PaginationContent>
            </Pagination>
          )}
        </>
      ) : (
        <div className="mt-8">
          <EmptyState
            title="Aucun portrait ici"
            hint="Aucun portrait ne correspond. Changez les filtres pour élargir la liste."
          />
          <div className="mt-6 flex justify-center">
            <Button asChild>
              <Link href="/portraits">Voir tous les portraits</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
