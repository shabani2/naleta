"use client";

import { useState } from "react";
import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Lecteur vidéo externe en click-to-load : aucun chargement tiers avant
 * le clic explicite (pas d'autoplay, pas de préchargement).
 */
export function VideoEmbed({
  embedUrl,
  sourceUrl,
  title,
  providerLabel,
}: {
  embedUrl: string;
  sourceUrl: string;
  title: string;
  providerLabel: string;
}): React.JSX.Element {
  const [playing, setPlaying] = useState(false);

  if (!playing) {
    return (
      <div className="overflow-hidden rounded-lg bg-night">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setPlaying(true)}
          className="flex h-auto w-full flex-col items-center gap-3 rounded-lg px-6 py-14 text-night-foreground hover:bg-night hover:text-white"
          aria-label={`Lire la vidéo : ${title} (${providerLabel})`}
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-background/90 shadow-md">
            <Play className="h-7 w-7 fill-current text-foreground" aria-hidden />
          </span>
          <span className="text-base font-medium">Lire la vidéo</span>
          <span className="text-sm text-night-foreground/70">
            Hébergée par {providerLabel} — aucun chargement avant votre clic.
          </span>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-hidden rounded-lg bg-night">
        <iframe
          src={embedUrl}
          title={title}
          className="aspect-video w-full"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Si la lecture ne démarre pas,{" "}
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary hover:underline"
        >
          regardez-la directement sur {providerLabel}
        </a>
        .
      </p>
    </div>
  );
}
