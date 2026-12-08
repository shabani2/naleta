import { MAX_PUBLIC_PAGE, parsePublicPage, publicPageLinks } from "@/lib/public-pagination";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import styles from "@/components/editorial/public-catalogue.module.css";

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
import { VideoCard } from "@/components/editorial/video-card";
import { listActiveCategories } from "@/features/categories/service";
import { listPublicVideos } from "@/features/videos/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>;
}): Promise<Metadata> {
  const { categorie } = await searchParams;
  return {
    title: categorie ? `Vidéos — ${categorie}` : "Vidéos",
    description: "Interviews, reportages et récits en vidéo : du Congo au reste du monde.",
  };
}

function pageHref(page: number, categorie?: string): string {
  const params = new URLSearchParams();
  if (categorie) params.set("categorie", categorie);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/videos?${query}` : "/videos";
}

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string; page?: string }>;
}): Promise<React.JSX.Element> {
  const params = await searchParams;
  const categories = await listActiveCategories().catch(() => []);
  const active = categories.find((c) => c.slug === params.categorie);
  const page = parsePublicPage(params.page);
  if (params.page !== undefined && params.page !== String(page)) redirect(pageHref(page, active?.slug));
  const { items, total, totalPages: actualPages } = await listPublicVideos({
    page,
    pageSize: 12,
    categorySlug: active?.slug,
  });
  const totalPages = Math.min(actualPages, MAX_PUBLIC_PAGE);
  const safePage = Math.min(page, totalPages);
  if (safePage !== page) redirect(pageHref(safePage, active?.slug));

  return (
    <div className={styles.surface}>
      <div className={styles.inner}>
        <div className={styles.lead}>
          <p className={styles.kicker}>Le monde en images</p>
          <h1>Vidéos</h1>
          <p className={styles.intro}>Des interviews et reportages pour découvrir celles et ceux qui font bouger le Congo, l’Afrique et le monde.</p>
        </div>

        {params.categorie && !active && (
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            Rubrique inconnue. Choisissez une rubrique de la liste.
          </p>
        )}

        <div className={styles.filters} role="group" aria-label="Filtrer par rubrique">
          <Link href={pageHref(1, undefined)} aria-current={!active ? "page" : undefined}>
            <Badge variant={!active ? "default" : "outline"}>Toutes rubriques</Badge>
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={pageHref(1, category.slug)}
              aria-current={active?.slug === category.slug ? "page" : undefined}
            >
              <Badge variant={active?.slug === category.slug ? "default" : "outline"}>
                {category.name}
              </Badge>
            </Link>
          ))}
        </div>

        {items.length > 0 ? (
          <>
            <p className="mt-6 text-sm text-muted-foreground" role="status" aria-live="polite">
              {total} vidéo{total > 1 ? "s" : ""} — page {safePage} sur {totalPages}
            </p>
            <div className={styles.edition}>
              {items.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
            {totalPages > 1 && (
              <Pagination className="mt-10">
                <PaginationContent>
                  {safePage > 1 && (
                    <PaginationItem>
                      <PaginationPrevious href={pageHref(safePage - 1, active?.slug)} />
                    </PaginationItem>
                  )}
                  {publicPageLinks(safePage, totalPages)
                    .map((p, index, arr) => (
                      <PaginationItem key={p}>
                        {index > 0 && arr[index - 1] !== p - 1 ? (
                          <span className="px-2 text-muted-foreground" aria-hidden>…</span>
                        ) : null}
                        <PaginationLink href={pageHref(p, active?.slug)} isActive={p === safePage}>
                          {p}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                  {safePage < totalPages && (
                    <PaginationItem>
                      <PaginationNext href={pageHref(safePage + 1, active?.slug)} />
                    </PaginationItem>
                  )}
                </PaginationContent>
              </Pagination>
            )}
          </>
        ) : (
          <div className="mt-8">
            <EmptyState
              title="Aucune vidéo ici"
              hint="Aucune vidéo ne correspond. Changez de rubrique pour élargir la liste."
            />
            <div className="mt-6 flex justify-center">
              <Button asChild>
                <Link href="/videos">Voir toutes les vidéos</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
