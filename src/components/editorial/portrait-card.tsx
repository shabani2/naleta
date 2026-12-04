import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { PublicPortraitItem } from "@/features/portraits/service";

/** Carte portrait : photo verticale 4:5, nom, métier, localisation. */
export function PortraitCard({ portrait }: { portrait: PublicPortraitItem }): React.JSX.Element {
  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <Link
        href={`/portraits/${portrait.slug}`}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Lire le portrait : ${portrait.fullName}`}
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
        <CardContent className="space-y-2 p-5">
          <p className="font-display text-xl font-semibold leading-snug tracking-tight">
            {portrait.fullName}
          </p>
          <p className="text-sm font-medium text-primary">{portrait.profession}</p>
          <p className="text-sm text-muted-foreground">
            {[portrait.locationLabel ?? portrait.province, portrait.category?.name]
              .filter(Boolean)
              .join(" · ")}
          </p>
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
