import { OperationsFrame, OperationsHeading } from "@/components/admin/operations-frame";
import styles from "@/components/admin/operations.module.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { parsePublicPage } from "@/lib/public-pagination";
import { requireStaff } from "@/lib/session";
import { ModerationForm } from "./moderation-form";

const PER_PAGE = 20;
const STATUSES = [
  { value: "PENDING", label: "En attente" },
  { value: "APPROVED", label: "Approuvés" },
  { value: "REJECTED", label: "Refusés ou masqués" },
] as const;

const formatDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" });

export default async function AdminCommentsPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; page?: string }>;
}) {
  if (!can(await requireStaff(), "comment.moderate")) notFound();
  const query = await searchParams;
  const status = STATUSES.find((item) => item.value === query.statut)?.value ?? "PENDING";
  const where = { status };
  const { count, comments, page } = await db.$transaction(async (tx) => {
    const count = await tx.visitorComment.count({ where });
    const page = Math.min(parsePublicPage(query.page), Math.max(1, Math.ceil(count / PER_PAGE)));
    const comments = await tx.visitorComment.findMany({
      where,
      select: {
        id: true, displayName: true, body: true, status: true, createdAt: true,
        article: { select: { title: true, slug: true } },
        portrait: { select: { fullName: true, slug: true } },
        video: { select: { title: true, slug: true } },
        media: { select: { id: true, altText: true } },
      },
      orderBy: [{ createdAt: status === "PENDING" ? "asc" : "desc" }, { id: "asc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    });
    return { count, comments, page };
  }, { isolationLevel: "RepeatableRead" });
  const lastPage = Math.max(1, Math.ceil(count / PER_PAGE));

  return (
    <OperationsFrame>
      <OperationsHeading section="Modération" title="Commentaires" description="Vérifiez les messages avant publication. Masquez ceux qui contiennent des coordonnées privées ou ne respectent pas les règles éditoriales." />
      <nav aria-label="Filtrer les commentaires par statut" className={`flex flex-wrap gap-3 ${styles.statusFilters}`}>
        {STATUSES.map(({ value, label }) => (
          <Link key={value} href={`/admin/commentaires?statut=${value}`} aria-current={value === status ? "page" : undefined}
            className={`rounded-full border px-3 py-1.5 text-sm ${value === status ? "bg-primary text-primary-foreground" : "bg-background"}`}>
            {label}
          </Link>
        ))}
      </nav>
      <p role="status" className="text-sm text-muted-foreground">{count} commentaire{count === 1 ? "" : "s"} · Page {page} sur {lastPage}</p>
      {comments.length === 0 && <p className="rounded-lg border p-5 text-sm">Aucun commentaire dans cette liste.</p>}
      <ul className="grid gap-3">
        {comments.map((comment) => {
          const resource = comment.article
            ? { href: `/histoires/${comment.article.slug}#commentaires`, name: `Récit · ${comment.article.title}` }
            : comment.portrait
              ? { href: `/portraits/${comment.portrait.slug}#commentaires`, name: `Portrait · ${comment.portrait.fullName}` }
              : comment.video
                ? { href: `/videos/${comment.video.slug}#commentaires`, name: `Vidéo · ${comment.video.title}` }
                : comment.media
                  ? { href: `/photos/${comment.media.id}#commentaires`, name: `Image · ${comment.media.altText || "Voir l’image"}` }
                  : null;
          return (
            <li key={comment.id} className={styles.listCard}>
              {resource && <Link href={resource.href} className="block break-words text-sm font-medium text-primary underline">{resource.name}</Link>}
              <p className="mt-2 break-words text-sm font-semibold">{comment.displayName} · <time dateTime={comment.createdAt.toISOString()}>{formatDate.format(comment.createdAt)} UTC</time></p>
              <p className="mt-3 max-w-[78ch] whitespace-pre-wrap break-words rounded-md border-l-2 border-amber-500 bg-muted/45 px-4 py-3 leading-relaxed">{comment.body}</p>
              <ModerationForm id={comment.id} status={comment.status} />
            </li>
          );
        })}
      </ul>
      {lastPage > 1 && (
        <nav aria-label="Pages de commentaires" className="flex gap-5 text-sm font-medium text-primary">
          {page > 1 && <Link href={`/admin/commentaires?statut=${status}&page=${page - 1}`}>Page précédente</Link>}
          {page < lastPage && <Link href={`/admin/commentaires?statut=${status}&page=${page + 1}`}>Page suivante</Link>}
        </nav>
      )}
    </OperationsFrame>
  );
}
