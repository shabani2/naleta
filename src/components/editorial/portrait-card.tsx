import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { PortraitCardItem } from "@/features/portraits/service";

/** Carte du catalogue et de l’accueil : aperçu avant la lecture de la fiche. */
export function PortraitCard({ portrait, heading: Heading = "h2" }: { portrait: PortraitCardItem; heading?: "h2" | "h3" }): React.JSX.Element {
  const context = [portrait.locationLabel || portrait.province, portrait.category?.name].filter(Boolean).join(" · ");
  return (
    <Card className="h-full gap-0 overflow-hidden py-0 motion-safe:transition-shadow hover:shadow-md">
      <Link
        href={`/portraits/${portrait.slug}`}
        className="group flex h-full flex-col rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        aria-label={`Voir plus sur ${portrait.fullName}`}
      >
        {portrait.coverMediaId ? (
          <span className="relative block aspect-[4/5] w-full overflow-hidden bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${portrait.coverMediaId}`}
              alt={portrait.coverMedia?.altText ?? ""}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </span>
        ) : (
          <span className="flex aspect-[4/5] w-full items-center justify-center bg-muted" aria-hidden>
            <span className="font-display text-5xl font-bold text-muted-foreground">
              {portrait.fullName.slice(0, 1).toUpperCase()}
            </span>
          </span>
        )}
        <CardContent className="flex flex-1 flex-col gap-3 p-5">
          <div className="min-w-0 space-y-1">
            <Heading className="font-display break-words text-xl font-semibold leading-snug tracking-tight">{portrait.fullName}</Heading>
            <p className="break-words text-sm font-medium text-primary">{portrait.profession}</p>
            {context && <p className="text-sm text-muted-foreground">{context}</p>}
          </div>
          {portrait.skills.length > 0 && (
            <ul aria-label="Compétences" className="flex flex-wrap gap-1.5">
              {portrait.skills.slice(0, 3).map((skill) => (
                <li key={skill}><Badge variant="secondary" className="whitespace-normal break-words">{skill}</Badge></li>
              ))}
            </ul>
          )}
          <p className="break-words text-sm leading-relaxed text-muted-foreground">{portrait.bioExcerpt}</p>
          <span className="mt-auto inline-flex items-center gap-2 border-t pt-3 text-sm font-semibold text-primary group-hover:underline">
            Voir plus <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </span>
        </CardContent>
      </Link>
    </Card>
  );
}

/** Ligne de portrait lié (réciproque article ↔ portrait). */
export function RelatedPortrait({ portrait }: { portrait: { slug: string; fullName: string; profession: string } }): React.JSX.Element {
  return (
    <li className="rounded-xl border bg-card p-5">
      <Link
        href={`/portraits/${portrait.slug}`}
        className="font-display block text-lg font-semibold leading-snug hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {portrait.fullName}
      </Link>
      <p className="mt-1 text-sm text-muted-foreground">{portrait.profession}</p>
      <Badge variant="secondary" className="mt-2">Portrait</Badge>
    </li>
  );
}
