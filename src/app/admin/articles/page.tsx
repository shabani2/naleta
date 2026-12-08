import { EditorialSwitch, WorkspaceHeading } from "../_editorial/editorial-workspace";
import styles from "../_editorial/editorial-workspace.module.css";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CategorySelect } from "./category-select";
import { listAdmin } from "@/features/articles/service";
import { listActiveCategories, listCategoriesAdmin } from "@/features/categories/service";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Brouillon",
  IN_REVIEW: "En relecture",
  PUBLISHED: "Publié",
  ARCHIVED: "Archivé",
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "success"> = {
  DRAFT: "secondary",
  IN_REVIEW: "default",
  PUBLISHED: "success",
  ARCHIVED: "outline",
};

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; categorie?: string; page?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  const params = await searchParams;
  if ((params.page !== undefined && (!/^\d+$/.test(params.page) || Number(params.page) < 1 || Number(params.page) > 10000)) || (params.statut !== undefined && !["", "DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"].includes(params.statut))) return <div className="space-y-4"><h1 className="text-3xl font-bold">Articles</h1><p role="alert">Filtres invalides. Réinitialisez la liste.</p><Link href="/admin/articles">Réinitialiser les filtres</Link></div>;
  const status = ["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"].includes(params.statut ?? "")
    ? (params.statut as "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED")
    : undefined;
  const categoryId = params.categorie || undefined;
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const result = await listAdmin(user, { page, pageSize: 20, status, categoryId });
  if (!result.ok) throw new Error(result.error.message);
  const { items, total, totalPages } = result.data;
  const isAdmin = user.role === "ADMIN";
  const categories = isAdmin
    ? await listCategoriesAdmin(user).then((r) => (r.ok ? r.data : []))
    : await listActiveCategories().catch(() => []);

  const href = (overrides: { statut?: string; categorie?: string; page?: number }): string => {
    const query = new URLSearchParams();
    const s = overrides.statut ?? status ?? "";
    const c = overrides.categorie ?? categoryId ?? "";
    if (s) query.set("statut", s);
    if (c) query.set("categorie", c);
    if ((overrides.page ?? page) > 1) query.set("page", String(overrides.page ?? page));
    const q = query.toString();
    return q ? `/admin/articles?${q}` : "/admin/articles";
  };

  return (
    <div className="space-y-6">
      <WorkspaceHeading title="Articles" kicker="Catalogue de la rédaction" description="Préparez les récits à publier, de la première version à la relecture.">
        <Button variant="accent" asChild><Link href="/admin/articles/nouveau">Créer un article</Link></Button>
      </WorkspaceHeading>
      <EditorialSwitch current="articles" />
          <p className="mt-1 text-sm text-muted-foreground" role="status">
            {total} article{total > 1 ? "s" : ""} — page {page} sur {totalPages}
          </p>

      <div className={`${styles.filterBar} flex flex-wrap gap-2`} role="group" aria-label="Filtrer par statut">
        <Link href={href({ statut: "", page: 1 })} aria-current={!status ? "true" : undefined}>
          <Badge variant={!status ? "default" : "outline"}>Tous</Badge>
        </Link>
        {Object.entries(STATUS_LABEL).map(([value, label]) => (
          <Link key={value} href={href({ statut: value, page: 1 })} aria-current={status === value ? "true" : undefined}>
            <Badge variant={status === value ? "default" : "outline"}>{label}</Badge>
          </Link>
        ))}
        <CategorySelect categories={categories} value={categoryId ?? ""} base="/admin/articles" />
      </div>

      {items.length > 0 ? (
        <>
          <div className={`${styles.listSurface} hidden rounded-xl border bg-card md:block`}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Titre</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Rubrique</TableHead>
                  <TableHead>Mise à jour</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((article) => (
                  <TableRow key={article.id}>
                    <TableCell className="max-w-md font-medium">{article.title}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[article.status]}>{STATUS_LABEL[article.status]}</Badge>
                    </TableCell>
                    <TableCell>{article.category.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(article.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/articles/${article.id}`}>Ouvrir</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {items.map((article) => (
              <li key={article.id} className="rounded-xl border bg-card p-4">
                <Badge variant={STATUS_VARIANT[article.status]}>{STATUS_LABEL[article.status]}</Badge>
                <p className="mt-2 font-medium">{article.title}</p>
                <p className="text-sm text-muted-foreground">{article.category.name}</p>
                <Button variant="outline" size="sm" asChild className="mt-3">
                  <Link href={`/admin/articles/${article.id}`}>Ouvrir</Link>
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="rounded-xl border bg-card px-6 py-16 text-center">
          <p className="font-display text-2xl font-semibold">Aucun article ici</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Créez votre premier brouillon pour lancer la rédaction.
          </p>
          <Button asChild className="mt-6">
            <Link href="/admin/articles/nouveau">Créer un article</Link>
          </Button>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button variant="outline" asChild disabled={page <= 1}>
            <Link href={href({ page: page - 1 })}>Précédent</Link>
          </Button>
          <p className="text-sm text-muted-foreground">Page {page} sur {totalPages}</p>
          <Button variant="outline" asChild disabled={page >= totalPages}>
            <Link href={href({ page: page + 1 })}>Suivant</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
