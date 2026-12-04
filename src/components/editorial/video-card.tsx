import Link from "next/link";
import { Play } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDuration, type PublicVideoItem } from "@/features/videos/service";

/** Carte vidéo : miniature 16:9, bouton lecture visuel, titre, durée. */
export function VideoCard({ video }: { video: PublicVideoItem }): React.JSX.Element {
  const duration = formatDuration(video.durationSeconds);
  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <Link
        href={`/videos/${video.slug}`}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Regarder : ${video.title}${duration ? ` (${duration})` : ""}`}
      >
        <span className="relative block aspect-video w-full overflow-hidden bg-muted">
          {video.thumbnailMediaId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/media/${video.thumbnailMediaId}`}
              alt={video.thumbnailMedia?.altText ?? ""}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-night" aria-hidden>
              <Play className="h-10 w-10 text-night-foreground/70" />
            </span>
          )}
          <span
            className="absolute inset-0 flex items-center justify-center"
            aria-hidden
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background/90 shadow-md">
              <Play className="h-6 w-6 fill-current text-foreground" />
            </span>
          </span>
          {duration && (
            <span className="absolute bottom-2 right-2 rounded bg-background/90 px-1.5 py-0.5 text-xs font-medium">
              {duration}
            </span>
          )}
        </span>
        <CardContent className="space-y-2 p-5">
          <p className="font-display text-xl font-semibold leading-snug tracking-tight">
            {video.title}
          </p>
          <p className="text-sm text-muted-foreground [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">
            {video.excerpt}
          </p>
          <p className="text-sm text-muted-foreground">
            {[video.category?.name, video.provider === "YOUTUBE" ? "YouTube" : "Vimeo"]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </CardContent>
      </Link>
    </Card>
  );
}

/** Ligne de vidéo liée (réciproque article/portrait ↔ vidéo). */
export function RelatedVideo({ video }: { video: { slug: string; title: string } }): React.JSX.Element {
  return (
    <li className="rounded-xl border bg-card p-5">
      <Link
        href={`/videos/${video.slug}`}
        className="font-display block text-lg font-semibold leading-snug hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {video.title}
      </Link>
      <Badge variant="secondary" className="mt-2">Vidéo</Badge>
    </li>
  );
}
