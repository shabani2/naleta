import { OperationsFrame, OperationsHeading } from "@/components/admin/operations-frame";
import styles from "@/components/admin/operations.module.css";
import { FilterSelect } from "@/features/admin/filter-select";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { listInternalUsers } from "@/features/admin/service";
import { adminFiltersSchema } from "@/features/admin/schemas";
import { AdminPagination, FilterField } from "@/features/admin/list-controls";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireAdmin(); const params = await searchParams;
  const parsed = adminFiltersSchema.safeParse(params);
  const result = await listInternalUsers(user, params);
  return <OperationsFrame><OperationsHeading section="Gestion des accès" title="Comptes internes" description="Retrouvez les comptes de la rédaction et vérifiez leur rôle et leur état d’accès." actions={<Button asChild><Link href="/admin/utilisateurs/nouveau">Créer un compte</Link></Button>} /><form className={`flex flex-wrap items-end gap-4 ${styles.toolbar}`} aria-label="Filtrer les comptes"><FilterField name="q" label="Nom ou adresse email" value={params.q} /><FilterSelect name="role" label="Rôle" value={params.role} options={[{value:"ADMIN",label:"Administrateur"},{value:"EDITOR",label:"Rédacteur"}]} /><FilterSelect name="active" label="État du compte" value={params.active} options={[{value:"true",label:"Actif"},{value:"false",label:"Désactivé"}]} /><Button>Filtrer les comptes</Button></form>{!result.ok ? <p role="alert">{result.error.message}</p> : <><p role="status">{result.data.total} compte(s)</p><ul className="space-y-3">{result.data.items.map((item) => <li className={`flex flex-wrap items-center justify-between gap-4 ${styles.listCard}`} key={item.id}><div className="min-w-0"><p className="break-words font-semibold">{item.displayName}</p><p className="break-all text-sm text-muted-foreground">{item.email}</p><div className="mt-2 flex flex-wrap gap-2"><Badge variant="outline">{item.role === "ADMIN" ? "Administrateur" : "Rédacteur"}</Badge><Badge variant={item.isActive ? "success" : "secondary"}>{item.isActive ? "Actif" : "Désactivé"}</Badge>{item.mustChangePassword && <Badge variant="outline">Mot de passe temporaire</Badge>}</div></div><Button asChild variant="outline"><Link href={`/admin/utilisateurs/${item.id}`}>Gérer le compte</Link></Button></li>)}</ul>{!result.data.items.length && <p>Aucun compte trouvé. Modifiez les filtres ou créez un compte.</p>}<AdminPagination base="/admin/utilisateurs" params={params} page={parsed.success ? parsed.data.page : 1} pages={result.data.pages} /></>}</OperationsFrame>;
}
