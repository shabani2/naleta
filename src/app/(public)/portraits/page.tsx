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
    description: "Portraits de personnes qui créent, transmettent et font avancer leurs communautés en RDC, en Afrique et dans le monde.",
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
  if (params.province === "") redirect(pageHref(1, active?.slug));
  const page = parsePublicPage(params.page);
  if (params.page !== undefined && params.page !== String(page)) redirect(pageHref(page, active?.slug, province));
  const { items, total, totalPages: actualPages } = await listPublicPortraits({
    page,
    pageSize: 12,
    categorySlug: active?.slug,
    province,
  });
  const totalPages = Math.min(actualPages, MAX_PUBLIC_PAGE);
  const safePage = Math.min(page, totalPages);
  if (safePage !== page) redirect(pageHref(safePage, active?.slug, province));

  return (
    <div className={styles.surface}>
      <div className={styles.inner}>
        <div className={styles.lead}>
          <p className={styles.kicker}>D’Afrique et du monde</p>
          <h1>Portraits</h1>
          <p className={styles.intro}>De Goma à la diaspora, découvrez celles et ceux qui créent, transmettent et font avancer leur communauté, en Afrique et ailleurs.</p>
        </div>

        {((params.categorie && !active) || (params.province && !province)) && (
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            Filtre inconnu. Choisissez une rubrique ou une province de la liste.
          </p>
        )}
        <div className={styles.filters} role="group" aria-label="Filtrer par rubrique">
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
        <form action="/portraits" method="get" aria-label="Province des portraits" className="mt-4 flex flex-wrap items-end gap-2">
          {active && <input type="hidden" name="categorie" value={active.slug} />}
          <div className="min-w-0 flex-[1_1_12rem] sm:max-w-72">
            <label htmlFor="portrait-province" className="mb-1 block text-sm font-semibold">Filtrer par province</label>
            <select
              id="portrait-province"
              name="province"
              aria-describedby="portrait-province-help"
              defaultValue={province ?? ""}
              className="min-h-11 w-full rounded-md border border-[#aa9682] bg-[#fff9ef] py-2 pl-3 pr-2 text-sm text-[#101f33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#784108]"
            >
              <option value="">Toutes les localisations</option>
              {PROVINCES.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>
          <Button type="submit" variant="outline" className="min-h-11">Appliquer</Button>
          <p id="portrait-province-help" className="basis-full text-sm text-muted-foreground">Ce filtre concerne uniquement les provinces de la RDC. Sans filtre de province, les portraits d’autres pays restent accessibles.</p>
        </form>

        {items.length > 0 ? (
          <>
            <p className="mt-6 text-sm text-muted-foreground" role="status" aria-live="polite">
              {total} portrait{total > 1 ? "s" : ""} — page {safePage} sur {totalPages}
            </p>
            <div className={styles.tiles}>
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
                  {publicPageLinks(safePage, totalPages)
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
    </div>
  );
}
