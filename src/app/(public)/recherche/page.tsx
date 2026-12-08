import Link from "next/link";
import type { Metadata } from "next";
import styles from "@/components/editorial/public-catalogue.module.css";
import { redirect } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";
import { listActiveCategories } from "@/features/categories/service";
import { SearchForm } from "@/features/search/search-form";
import { SearchResultCard } from "@/features/search/result-card";
import { parseSearchParams, rawSearchHref, searchHref, searchSchema, TYPE_LABELS, type SearchParams } from "@/features/search/schemas";
import { searchPublished } from "@/features/search/service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rechercher un récit", description: "Recherchez les histoires, portraits et vidéos publiés par Naleta Story.", robots: { index: false, follow: true }, alternates: { canonical: "/recherche" } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<React.JSX.Element> {
  const params = await searchParams;
  const parsed = parseSearchParams(params);
  const filters = parsed.success ? parsed.data : searchSchema.parse({});
  const canonical = searchHref(filters);
  if (parsed.success && rawSearchHref(params) !== canonical) redirect(canonical);
  const categories = await listActiveCategories();
  const category = categories.find((item) => item.slug === filters.categorie);
  const unknownCategory = parsed.success && !!filters.categorie && !category;
  const result = parsed.success ? await searchPublished(filters) : null;
  if (result && result.page > result.totalPages) redirect(searchHref(filters, { page: result.totalPages }));
  const chips = [
    ...(filters.q ? [{ key: "q" as const, label: `Recherche : ${filters.q}` }] : []),
    ...(filters.type ? [{ key: "type" as const, label: TYPE_LABELS[filters.type] }] : []),
    ...(filters.categorie ? [{ key: "categorie" as const, label: category?.name ?? "Rubrique indisponible" }] : []),
    ...(filters.province ? [{ key: "province" as const, label: filters.province }] : []),
  ];
  return (
    <div className={styles.surface}>
      <div className={styles.inner}>
        <div className={styles.lead}>
          <p className={styles.kicker}>La bibliothèque</p>
          <h1>Rechercher un récit</h1>
          <p className={styles.intro}>Retrouvez une histoire, un portrait ou une vidéo par sujet, rubrique ou type de contenu.</p>
        </div>
        <SearchForm key={rawSearchHref(params)} filters={filters} categories={categories} error={!parsed.success} />
        {!parsed.success && <Alert variant="destructive" className="mt-6" role="alert"><AlertDescription>Filtres invalides. Corrigez les champs ou réinitialisez la recherche.</AlertDescription></Alert>}
        {unknownCategory && <Alert className="mt-6" role="status"><AlertDescription>Cette rubrique est indisponible. Choisissez une rubrique proposée.</AlertDescription></Alert>}
        {filters.province && <p className="mt-5 text-sm text-muted-foreground">Province active : seuls les portraits localisés peuvent apparaître.</p>}
        {chips.length > 0 && <div className="mt-6 flex flex-wrap items-center gap-3" aria-label="Filtres actifs">
          {chips.map((chip) => <Link key={chip.key} href={searchHref(filters, { [chip.key]: undefined, page: 1 })} aria-label={`Retirer le filtre ${chip.label}`} className="inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"><Badge variant="secondary" className="max-w-full break-all text-sm">{chip.label}<X className="ml-2 h-4 w-4 shrink-0" aria-hidden="true" /></Badge></Link>)}
          <Button variant="link" asChild><Link href="/recherche">Réinitialiser la recherche</Link></Button>
        </div>}
        {result && <>
          <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3 border-t pt-6"><p role="status" className="font-medium">{result.total} résultat{result.total > 1 ? "s" : ""}</p><p className="text-sm text-muted-foreground">{filters.q && filters.tri === "pertinence" ? "Classés par pertinence" : "Les plus récents"} · Page {result.page} sur {result.totalPages}</p></div>
          {result.items.length ? <ul aria-label="Résultats de recherche" className={styles.results}>{result.items.map((item) => <SearchResultCard key={`${item.type}-${item.id}`} item={item} />)}</ul> : <section className={styles.zero} aria-label="Recherche sans résultat"><h2 className="font-display text-2xl font-semibold">Aucun récit trouvé</h2><p className="mt-3 text-muted-foreground">Essayez un autre terme ou retirez un filtre.</p><Button asChild variant="outline" className="mt-5"><Link href="/recherche">Parcourir les publications</Link></Button></section>}
          {result.totalPages > 1 && <Pagination className="mt-10" aria-label="Pages des résultats"><PaginationContent>
            {result.page > 1 && <PaginationItem><Button asChild variant="outline"><Link href={searchHref(filters, { page: result.page - 1 })} aria-label="Afficher les résultats précédents">Reculer</Link></Button></PaginationItem>}
            <PaginationItem><span className="px-4 text-sm" aria-current="page">{result.page} / {result.totalPages}</span></PaginationItem>
            {result.page < result.totalPages && <PaginationItem><Button asChild variant="outline"><Link href={searchHref(filters, { page: result.page + 1 })} aria-label="Afficher les résultats suivants">Avancer</Link></Button></PaginationItem>}
          </PaginationContent></Pagination>}
        </>}
        {!parsed.success && <Button asChild variant="outline" className="mt-6"><Link href="/recherche">Réinitialiser la recherche</Link></Button>}
      </div>
    </div>
  );
}
