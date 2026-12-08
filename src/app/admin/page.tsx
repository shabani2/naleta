import Link from "next/link";
import { ArrowDownRight, ArrowRight, Inbox, Images } from "lucide-react";
import { requireStaff } from "@/lib/session";
import { getDashboard } from "@/features/admin/service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { editorialKinds, WorkspaceHeading } from "./_editorial/editorial-workspace";
import styles from "./_editorial/editorial-workspace.module.css";

const labels = { DRAFT: "Brouillons", IN_REVIEW: "En relecture", PUBLISHED: "Publiés", ARCHIVED: "Archivés", RECEIVED: "Reçues", NEEDS_INFO: "Précisions attendues", ACCEPTED: "À convertir" } as const;
const editorialStatus = ["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"] as const;
const contributionStatus = ["RECEIVED", "IN_REVIEW", "NEEDS_INFO", "ACCEPTED"] as const;

export default async function Dashboard() {
  const actor = await requireStaff();
  const result = await getDashboard(actor);
  if (!result.ok) return <p role="alert">{result.error.message}</p>;
  const d = result.data;
  const groups = [
    { ...editorialKinds.articles, path: "articles", rows: d.articles },
    { ...editorialKinds.portraits, path: "portraits", rows: d.portraits },
    { ...editorialKinds.videos, path: "videos", rows: d.videos },
  ];
  const reviews = groups.reduce((total, group) => total + (group.rows.find(({status}) => status === "IN_REVIEW")?._count ?? 0), 0);

  return <div className="space-y-6 lg:space-y-8">
    <WorkspaceHeading title="Tableau de bord" description="Préparez vos contenus, retrouvez ceux à relire et suivez les propositions reçues par la rédaction.">
      <a href="#a-relire" className={styles.back}><ArrowDownRight className="size-4" aria-hidden="true" /> Aller à la file de relecture</a>
    </WorkspaceHeading>

    <section aria-labelledby="creation-dashboard">
      <h2 className={`${styles.panelTitle} mb-3`} id="creation-dashboard">Créer un contenu</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {groups.map(({ path, icon: Icon, action }) => <Link className={styles.action} key={path} href={`/admin/${path}/nouveau`}>
          <Icon className="size-5 shrink-0" aria-hidden="true" /> {action}<ArrowRight className="ml-auto size-4 shrink-0" aria-hidden="true" />
        </Link>)}
      </div>
    </section>

    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card className={styles.panel}>
        <CardHeader className="gap-1"><h2 className={styles.panelTitle} id="a-relire">Contenus à relire</h2>
          <p className="text-sm text-muted-foreground">{reviews} contenu{reviews === 1 ? "" : "s"} en relecture. La file montre jusqu’aux dix contenus mis à jour le moins récemment.</p>
        </CardHeader>
        <CardContent>
          {d.queue.length ? <ul className="divide-y">{d.queue.map((item) => {
            const kind = editorialKinds[item.type as keyof typeof editorialKinds];
            return <li key={`${item.type}-${item.id}`} className="py-2">
              <Link className={`${styles.queueRow} flex min-h-11 items-center gap-3 rounded px-1 hover:underline focus-visible:outline-2 focus-visible:outline-ring`} href={`/admin/${item.type}/${item.id}`}>
                <div className="min-w-0"><p className="font-semibold">{item.title}</p><p className="text-sm text-muted-foreground">{kind?.singular ?? "Contenu"} · En relecture</p></div>
                <ArrowRight className="ml-auto size-4 shrink-0" aria-hidden="true" /><span className="sr-only">Relire le contenu</span>
              </Link>
            </li>;
          })}</ul> : <p className="text-sm text-muted-foreground">Aucun contenu en attente de relecture.</p>}
        </CardContent>
      </Card>
      <Card className={styles.panel}>
        <CardHeader><h2 className={styles.panelTitle}>Statuts des contenus</h2></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {groups.map(({ plural, path, rows }) => <div className="min-w-0" key={path}><h3 className="mb-2 text-sm font-bold">{plural}</h3>
            <ul className="space-y-1">
              {editorialStatus.map((status) => <li key={status}><Link className="flex min-h-9 items-center justify-between gap-1 rounded text-sm hover:underline focus-visible:outline-2 focus-visible:outline-ring" href={`/admin/${path}?statut=${status}`}><span>{labels[status]}</span><strong className={styles.count}>{rows.find((r) => r.status === status)?._count ?? 0}</strong></Link></li>)}
            </ul>
          </div>)}
        </CardContent>
      </Card>
    </div>

    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card className={styles.panel}>
        <CardHeader><h2 className={styles.panelTitle}>Propositions à traiter</h2></CardHeader>
        <CardContent>
          {d.pending.length ? <ul className="divide-y">{d.pending.map((item) => <li key={item.id} className="py-2"><Link className={`${styles.queueRow} flex min-h-11 items-center gap-3 rounded px-1 hover:underline focus-visible:outline-2 focus-visible:outline-ring`} href={`/admin/contributions/${item.id}`}><span className="min-w-0 font-semibold">{item.title}</span><ArrowRight className="ml-auto size-4 shrink-0" aria-hidden="true" /><span className="sr-only">Examiner la proposition</span></Link></li>)}</ul> : <p className="text-sm text-muted-foreground">Aucune proposition à traiter.</p>}
        </CardContent>
      </Card>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card className={styles.panel}>
          <CardHeader><h2 className={`${styles.panelTitle} flex items-center gap-2`}><Inbox className="size-5 shrink-0" aria-hidden="true" /> Contributions</h2></CardHeader>
          <CardContent><ul className="space-y-1">
            {contributionStatus.map((status) => <li key={status}><Link className="flex min-h-9 items-center justify-between gap-2 rounded text-sm hover:underline focus-visible:outline-2 focus-visible:outline-ring" href={`/admin/contributions?statut=${status}`}><span>{labels[status]}</span><strong className={styles.count}>{d.contributions.find((r) => r.status === status)?._count ?? 0}</strong></Link></li>)}
          </ul></CardContent>
        </Card>
        <Card className={styles.panel}>
          <CardHeader><h2 className={`${styles.panelTitle} flex items-center gap-2`}><Images className="size-5 shrink-0" aria-hidden="true" /> Médias</h2></CardHeader>
          <CardContent><p className="font-display text-3xl font-bold">{d.media}</p><Button asChild variant="link" className="h-auto min-h-9 whitespace-normal px-0 text-left"><Link href="/admin/medias">Ouvrir la bibliothèque</Link></Button></CardContent>
        </Card>
      </div>
    </div>
    {d.weeks.length > 0 && <Card className={styles.panel}>
      <CardHeader className="gap-2"><h2 className={styles.panelTitle}>Premières publications par semaine</h2><p className="text-sm text-muted-foreground">Huit dernières semaines, dates UTC. Les retraits restent comptés.</p></CardHeader>
      <CardContent><ul className="divide-y">{d.weeks.map((w) => <li className="flex justify-between gap-4 px-1 py-2 text-sm" key={w.week.toISOString()}><span>Semaine du {w.week.toISOString().slice(0, 10)}</span><strong className={styles.count}>{w.total}</strong></li>)}</ul></CardContent>
    </Card>}
  </div>;
}
