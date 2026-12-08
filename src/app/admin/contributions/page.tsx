import { OperationsFrame, OperationsHeading } from "@/components/admin/operations-frame";
import styles from "@/components/admin/operations.module.css";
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
import { listContributions } from "@/features/contributions/service";
import { STATUS_LABEL, CONTRIBUTION_STATUSES, contributionFiltersSchema } from "@/features/contributions/schemas";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requireStaff } from "@/lib/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "success"> = {
  RECEIVED: "default",
  IN_REVIEW: "secondary",
  NEEDS_INFO: "outline",
  ACCEPTED: "success",
  REJECTED: "outline",
  CONVERTED: "secondary",
  ARCHIVED: "outline",
};

export default async function AdminContributionsPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; assigne?: string; sansAssignation?: string; page?: string; du?: string; au?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  const params = await searchParams;
  const statutParam = params.statut ?? "";
  const status = CONTRIBUTION_STATUSES.find((value) => value === statutParam);
  const assignedTo = params.assigne || undefined;
  const unassigned = params.sansAssignation === "1" ? true : undefined;
  const requestedPage = Number(params.page ?? "1");
  const validPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1_000_000;
  const filters = {
    page: validPage ? requestedPage : 1,
    pageSize: 20,
    status,
    assignedTo,
    unassigned,
    from: params.du || undefined,
    until: params.au || undefined,
  };
  const validFilters = contributionFiltersSchema.safeParse(filters);
  const invalidFilters = !validFilters.success || !validPage || Boolean(statutParam && !status);
  const result = await listContributions(user, validFilters.success ? validFilters.data : {});
  if (!result.ok) throw new Error(result.error.message);
  const { items, total, page, totalPages, pendingCount } = result.data;
  const staff = await db.user
    .findMany({
      where: { isActive: true, role: { in: ["ADMIN", "EDITOR"] } },
      orderBy: { displayName: "asc" },
      select: { id: true, displayName: true },
    })
    .catch(() => []);

  const href = (overrides: { statut?: string; assigne?: string; sansAssignation?: string; page?: number }): string => {
    const query = new URLSearchParams();
    if (validFilters.success && params.du) query.set("du", params.du);
    if (validFilters.success && params.au) query.set("au", params.au);
    const s = overrides.statut ?? status ?? "";
    const a = overrides.assigne ?? assignedTo ?? "";
    const u = overrides.sansAssignation ?? (unassigned ? "1" : "");
    if (s) query.set("statut", s);
    if (a) query.set("assigne", a);
    if (u) query.set("sansAssignation", u);
    if ((overrides.page ?? page) > 1) query.set("page", String(overrides.page ?? page));
    const q = query.toString();
    return q ? `/admin/contributions?${q}` : "/admin/contributions";
  };

  return (
    <OperationsFrame>
      <OperationsHeading section="Réception et suivi" title="Contributions" description="Parcourez les récits reçus, repérez les dossiers à examiner et suivez leur traitement.">
        <p className="mt-1 text-sm text-muted-foreground" role="status">
          {pendingCount} proposition{pendingCount > 1 ? "s" : ""} à traiter — {total} au total,
          page {page} sur {totalPages}
        </p>
      </OperationsHeading>

      {invalidFilters && <Alert variant="destructive" role="alert"><AlertDescription>Filtres invalides. Corrigez le statut, les dates ou la pagination.</AlertDescription></Alert>}
      <div className={`flex flex-wrap gap-3 ${styles.statusFilters}`} role="group" aria-label="Filtrer par statut">
        <Link href={href({ statut: "", page: 1 })} aria-current={!status ? "page" : undefined}>
          <Badge variant={!status ? "default" : "outline"}>Toutes</Badge>
        </Link>
        {Object.entries(STATUS_LABEL).map(([value, label]) => (
          <Link key={value} href={href({ statut: value, page: 1 })} aria-current={status === value ? "page" : undefined}>
            <Badge variant={status === value ? "default" : "outline"}>{label}</Badge>
          </Link>
        ))}
      </div>

      <form action="/admin/contributions" method="get" className={`flex flex-wrap items-end gap-3 ${styles.toolbar}`} aria-label="Filtrer par assignation">
        <div className="space-y-1"><label htmlFor="du" className="text-sm font-medium">Reçues depuis (UTC)</label><Input id="du" name="du" type="date" defaultValue={params.du} /></div>
        <div className="space-y-1"><label htmlFor="au" className="text-sm font-medium">Reçues jusqu’au (UTC)</label><Input id="au" name="au" type="date" defaultValue={params.au} /></div>
        {status && <input type="hidden" name="statut" value={status} />}
        <div className="space-y-1">
          <label htmlFor="assigne" className="text-sm font-medium">Assignée à</label>
          <select
            id="assigne"
            name="assigne"
            defaultValue={assignedTo ?? ""}
            className="flex min-h-11 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">Tous</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>{member.displayName}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="sansAssignation" value="1" defaultChecked={!!unassigned} className="h-5 w-5" />
          Sans assignation
        </label>
        <Button type="submit" variant="outline">Filtrer</Button>
      </form>

      {items.length > 0 ? (
        <>
          <div className={`hidden md:block ${styles.panel}`}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Référence</TableHead>
                  <TableHead>Titre</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Assignée à</TableHead>
                  <TableHead>Reçue le</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs">{item.publicReference}</TableCell>
                    <TableCell className="max-w-md font-medium">{item.title}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[item.status] ?? "outline"}>
                        {STATUS_LABEL[item.status] ?? item.status}
                      </Badge>
                      {item.notesCount > 0 && (
                        <span className="ml-1 text-xs text-muted-foreground">· {item.notesCount} note{item.notesCount > 1 ? "s" : ""}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.assignedTo?.displayName ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(item.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/contributions/${item.id}`}>Examiner</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {items.map((item) => (
              <li key={item.id} className={styles.listCard}>
                <p className="font-mono text-xs text-muted-foreground">{item.publicReference}</p>
                <p className="mt-1 font-medium">{item.title}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Badge variant={STATUS_VARIANT[item.status] ?? "outline"}>
                    {STATUS_LABEL[item.status] ?? item.status}
                  </Badge>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/admin/contributions/${item.id}`}>Examiner</Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground" role="status">
          Aucune proposition pour ces filtres.
        </p>
      )}
      {totalPages > 1 && <Pagination aria-label="Pages des propositions"><PaginationContent>
        {page > 1 && <PaginationItem><Button variant="outline" asChild><Link href={href({ page: page - 1 })} aria-label="Afficher la page précédente">Reculer</Link></Button></PaginationItem>}
        <PaginationItem><span className="px-3 text-sm" aria-current="page">{page} / {totalPages}</span></PaginationItem>
        {page < totalPages && <PaginationItem><Button variant="outline" asChild><Link href={href({ page: page + 1 })} aria-label="Afficher la page suivante">Avancer</Link></Button></PaginationItem>}
      </PaginationContent></Pagination>}
    </OperationsFrame>
  );
}
