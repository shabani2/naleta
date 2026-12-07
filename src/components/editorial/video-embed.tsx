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
  thumbnail,
}: {
  embedUrl: string;
  sourceUrl: string;
  title: string;
  providerLabel: string;
  thumbnail?: { url: string; alt: string };
}): React.JSX.Element {
  const [playing, setPlaying] = useState(false);

  if (!playing) {
    return (
      <div className="overflow-hidden rounded-lg bg-night">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setPlaying(true)}
          className="relative flex aspect-video h-auto w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-lg px-6 text-night-foreground hover:bg-night hover:text-white"
        >
          {thumbnail && <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbnail.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0 bg-night/65" aria-hidden="true" />
          </>}
          <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-background/90 shadow-md sm:h-16 sm:w-16">
            <Play className="h-7 w-7 fill-current text-foreground" aria-hidden />
          </span>
          <span className="relative text-base font-medium">Lire la vidéo</span>{" "}
          <span className="relative text-sm text-night-foreground">Sur {providerLabel}</span>{" "}
          <span className="sr-only">{title}</span>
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
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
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
