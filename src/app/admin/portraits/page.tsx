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
import { listAdminPortraits } from "@/features/portraits/service";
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

export default async function AdminPortraitsPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; page?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  const params = await searchParams;
  if ((params.page !== undefined && (!/^\d+$/.test(params.page) || Number(params.page) < 1 || Number(params.page) > 10000)) || (params.statut !== undefined && !["", "DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"].includes(params.statut))) return <div className="space-y-4"><h1 className="text-3xl font-bold">Portraits</h1><p role="alert">Filtres invalides. Réinitialisez la liste.</p><Link href="/admin/portraits">Réinitialiser les filtres</Link></div>;
  const status = ["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"].includes(params.statut ?? "")
    ? (params.statut as "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED")
    : undefined;
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const result = await listAdminPortraits(user, { page, pageSize: 20, status });
  if (!result.ok) throw new Error(result.error.message);
  const { items, total, totalPages } = result.data;

  const href = (overrides: { statut?: string; page?: number }): string => {
    const query = new URLSearchParams();
    const s = overrides.statut ?? status ?? "";
    if (s) query.set("statut", s);
    if ((overrides.page ?? page) > 1) query.set("page", String(overrides.page ?? page));
    const q = query.toString();
    return q ? `/admin/portraits?${q}` : "/admin/portraits";
  };

  return (
    <div className="space-y-6">
      <WorkspaceHeading title="Portraits" kicker="Catalogue de la rédaction" description="Suivez les parcours préparés par la rédaction et leur statut de publication.">
        <Button variant="accent" asChild><Link href="/admin/portraits/nouveau">Créer un portrait</Link></Button>
      </WorkspaceHeading>
      <EditorialSwitch current="portraits" />
          <p className="mt-1 text-sm text-muted-foreground" role="status">
            {total} portrait{total > 1 ? "s" : ""} — page {page} sur {totalPages}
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
      </div>

      {items.length > 0 ? (
        <>
          <div className={`${styles.listSurface} hidden rounded-xl border bg-card md:block`}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Profession</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Mise à jour</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((portrait) => (
                  <TableRow key={portrait.id}>
                    <TableCell className="max-w-md font-medium">{portrait.fullName}</TableCell>
                    <TableCell className="text-muted-foreground">{portrait.profession}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[portrait.status]}>{STATUS_LABEL[portrait.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(portrait.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/portraits/${portrait.id}`}>Ouvrir</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {items.map((portrait) => (
              <li key={portrait.id} className="rounded-xl border bg-card p-4">
                <p className="font-medium">{portrait.fullName}</p>
                <p className="text-sm text-muted-foreground">{portrait.profession}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Badge variant={STATUS_VARIANT[portrait.status]}>{STATUS_LABEL[portrait.status]}</Badge>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/admin/portraits/${portrait.id}`}>Ouvrir</Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground" role="status">
          Aucun portrait ici : créez un brouillon pour commencer.
        </p>
      )}
    </div>
  );
}
