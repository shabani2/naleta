import { OperationsFrame, OperationsHeading } from "@/components/admin/operations-frame";
import styles from "@/components/admin/operations.module.css";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { listMedias } from "@/features/media/service";
import { requireStaff } from "@/lib/session";
import { DeleteMediaButton } from "./delete-button";
import { MediaUploadForm } from "./upload-form";

export const dynamic = "force-dynamic";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export default async function AdminMediasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; usage?: string; page?: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  const params = await searchParams;
  if ((params.page !== undefined && (!/^\d+$/.test(params.page) || Number(params.page) < 1 || Number(params.page) > 10000)) || (params.q?.length ?? 0) > 100 || (params.usage !== undefined && !["all","used","unused"].includes(params.usage))) return <div><h1>Médias</h1><p role="alert">Filtres invalides. Réinitialisez la bibliothèque.</p><Link href="/admin/medias">Réinitialiser les filtres</Link></div>;
  const q = params.q ?? "";
  const usage = params.usage === "used" || params.usage === "unused" ? params.usage : "all";
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  let result = await listMedias(user, { page, pageSize: 20, q: q || undefined, usage });
  if (!result.ok) throw new Error(result.error.message);
  const safePage = Math.min(page, result.data.totalPages);
  if (safePage !== page) {
    result = await listMedias(user, { page: safePage, pageSize: 20, q: q || undefined, usage });
    if (!result.ok) throw new Error(result.error.message);
  }
  const { items, total, totalPages } = result.data;
  const isAdmin = user.role === "ADMIN";

  const href = (overrides: { q?: string; usage?: string; page?: number }): string => {
    const query = new URLSearchParams();
    const nextQ = overrides.q ?? q;
    const nextUsage = overrides.usage ?? usage;
    if (nextQ) query.set("q", nextQ);
    if (nextUsage !== "all") query.set("usage", nextUsage);
    if ((overrides.page ?? safePage) > 1) query.set("page", String(overrides.page ?? safePage));
    const queryString = query.toString();
    return queryString ? `/admin/medias?${queryString}` : "/admin/medias";
  };

  return (
    <OperationsFrame>
      <OperationsHeading section="Ressources éditoriales" title="Bibliothèque de médias" description="Retrouvez les images et vérifiez leurs textes alternatifs, crédits et usages.">
        <p className="mt-1 text-sm text-muted-foreground" role="status">
          {total} média{total > 1 ? "s" : ""} — page {safePage} sur {totalPages}
        </p>
      </OperationsHeading>

      <MediaUploadForm />

      <div className={`flex flex-wrap items-end gap-4 ${styles.toolbar}`}>
        <form action="/admin/medias" method="get" className="flex flex-wrap items-end gap-2" aria-label="Rechercher">
          <div className="space-y-1">
            <Label htmlFor="media-search">Rechercher un nom, une description ou un crédit</Label>
            <Input id="media-search" name="q" defaultValue={q} placeholder="mot-clé…" className="w-full max-w-80" />
          </div>
          {usage !== "all" && <input type="hidden" name="usage" value={usage} />}
          <Button type="submit" variant="outline">Rechercher</Button>
        </form>
        <div className={`flex flex-wrap gap-3 ${styles.statusFilters}`} role="group" aria-label="Filtrer par usage">
          <Link href={href({ usage: "all", page: 1 })} aria-current={usage === "all" ? "page" : undefined}>
            <Badge variant={usage === "all" ? "default" : "outline"}>Tous</Badge>
          </Link>
          <Link href={href({ usage: "used", page: 1 })} aria-current={usage === "used" ? "page" : undefined}>
            <Badge variant={usage === "used" ? "default" : "outline"}>Utilisés</Badge>
          </Link>
          <Link href={href({ usage: "unused", page: 1 })} aria-current={usage === "unused" ? "page" : undefined}>
            <Badge variant={usage === "unused" ? "default" : "outline"}>Inutilisés</Badge>
          </Link>
        </div>
      </div>

      {items.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((media) => {
            const used = media.usage.covers + media.usage.inline + media.usage.thumbnails;
            return (
              <li key={media.id} className={styles.panel}>
                <span className="block aspect-video w-full overflow-hidden bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${media.id}`}
                    alt={media.altText ?? ""}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </span>
                <div className="space-y-2 p-4">
                  {media.originalFilename && <p className="break-words text-sm font-medium">{media.originalFilename}</p>}
                  <p className="text-sm font-medium">
                    {media.mimeType} · {formatBytes(media.byteSize)}
                    {media.width && media.height ? ` · ${media.width}×${media.height}` : ""}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {media.altText ? `Alt : ${media.altText}` : "Sans texte alternatif"}
                    {media.credit ? ` · ${media.credit}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-1" aria-label="Usages du média">
                    <Badge variant={used > 0 ? "default" : "secondary"}>
                      {used > 0 ? `${used} usage${used > 1 ? "s" : ""}` : "Inutilisé"}
                    </Badge>
                    {media.usage.covers > 0 && <Badge variant="outline">Couverture ×{media.usage.covers}</Badge>}
                    {media.usage.inline > 0 && <Badge variant="outline">Dans un récit ×{media.usage.inline}</Badge>}
                    {media.usage.thumbnails > 0 && <Badge variant="outline">Miniature ×{media.usage.thumbnails}</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(media.createdAt)}
                  </p>
                  {isAdmin && (used === 0 ? <DeleteMediaButton id={media.id} /> : (
                    <p className="text-sm text-muted-foreground">
                      Média utilisé. Retirez ses références avant de le supprimer.
                    </p>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground" role="status">
          {q || usage !== "all" ? "Aucun média ne correspond. Changez les filtres pour élargir la liste." : "Aucun média ici. Téléversez une image pour commencer."}
        </p>
      )}
      {totalPages > 1 && (
        <Pagination aria-label="Pagination des médias">
          <PaginationContent>
            {safePage > 1 && <PaginationItem><PaginationPrevious href={href({ page: safePage - 1 })} /></PaginationItem>}
            {safePage < totalPages && <PaginationItem><PaginationNext href={href({ page: safePage + 1 })} /></PaginationItem>}
          </PaginationContent>
        </Pagination>
      )}
    </OperationsFrame>
  );
}
