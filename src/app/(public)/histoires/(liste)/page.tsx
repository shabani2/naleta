import { MAX_PUBLIC_PAGE, parsePublicPage, publicPageLinks } from "@/lib/public-pagination";
import { redirect } from "next/navigation";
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
import { ArticleCard, EmptyState } from "@/components/editorial/article-card";
import { listActiveCategories } from "@/features/categories/service";
import { listPublic } from "@/features/articles/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>;
}): Promise<Metadata> {
  const { categorie } = await searchParams;
  const categories = await listActiveCategories().catch(() => []);
  const current = categories.find((c) => c.slug === categorie);
  return {
    title: current ? `Histoires — ${current.name}` : "Histoires",
    description: current?.description ?? "Tous les récits publiés par Naleta Story.",
  };
}

function pageHref(page: number, categorie?: string): string {
  const params = new URLSearchParams();
  if (categorie) params.set("categorie", categorie);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/histoires?${query}` : "/histoires";
}

export default async function HistoiresPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string; page?: string }>;
}): Promise<React.JSX.Element> {
  const params = await searchParams;
  const categories = await listActiveCategories().catch(() => []);
  const active = categories.find((c) => c.slug === params.categorie);
  const page = parsePublicPage(params.page);
  const requestedCategory = params.categorie && !active ? params.categorie : active?.slug;
  if (params.page !== undefined && params.page !== String(page)) redirect(pageHref(page, requestedCategory));
  const { items, total, totalPages: actualPages } = await listPublic({
    page,
    pageSize: 12,
    categorySlug: active?.slug,
  });
  const totalPages = Math.min(actualPages, MAX_PUBLIC_PAGE);
  const safePage = Math.min(page, totalPages);
  if (safePage !== page) redirect(pageHref(safePage, requestedCategory));

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Histoires</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
        {active
          ? (active.description ?? `Récits de la rubrique ${active.name}.`)
          : "Tous les récits publiés, des innovations aux portraits du quotidien."}
      </p>

      <Button variant="link" asChild className="mt-3 px-0"><Link href={active ? `/recherche?categorie=${encodeURIComponent(active.slug)}` : "/recherche"}>Explorer tous les types de récits</Link></Button>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrer par rubrique">
        <Link href="/histoires" aria-current={!active ? "page" : undefined}>
          <Badge variant={!active ? "default" : "outline"}>Toutes</Badge>
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/histoires?categorie=${category.slug}`}
            aria-current={active?.slug === category.slug ? "page" : undefined}
          >
            <Badge variant={active?.slug === category.slug ? "default" : "outline"}>
              {category.name}
            </Badge>
          </Link>
        ))}
      </div>

      {params.categorie && !active ? (
        <p className="mt-6 rounded-lg border bg-card px-4 py-3 text-sm" role="status">
          Rubrique inconnue : voici toutes les histoires.
        </p>
      ) : null}

      {items.length > 0 ? (
        <>
          <p className="mt-6 text-sm text-muted-foreground" role="status" aria-live="polite">
            {total} histoire{total > 1 ? "s" : ""} — page {safePage} sur {totalPages}
          </p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
          {totalPages > 1 && (
            <Pagination className="mt-10">
              <PaginationContent>
                {safePage > 1 && (
                  <PaginationItem>
                    <PaginationPrevious href={pageHref(safePage - 1, requestedCategory)} />
                  </PaginationItem>
                )}
                {publicPageLinks(safePage, totalPages)
                  .map((p, index, arr) => (
                    <PaginationItem key={p}>
                      {index > 0 && arr[index - 1] !== p - 1 ? (
                        <span className="px-2 text-muted-foreground" aria-hidden>…</span>
                      ) : null}
                      <PaginationLink href={pageHref(p, requestedCategory)} isActive={p === safePage}>
                        {p}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                {safePage < totalPages && (
                  <PaginationItem>
                    <PaginationNext href={pageHref(safePage + 1, requestedCategory)} />
                  </PaginationItem>
                )}
              </PaginationContent>
            </Pagination>
          )}
        </>
      ) : (
        <div className="mt-8">
          <EmptyState
            title="Aucune histoire dans cette rubrique"
            hint="Essayez une autre rubrique ou revenez bientôt : de nouveaux récits sont en préparation."
          />
          <div className="mt-6 flex justify-center">
            <Button asChild>
              <Link href="/histoires">Voir toutes les histoires</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
