"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface LibraryOption {
  id: string;
  altText: string | null;
}

/**
 * Sélecteur d'image inline depuis la bibliothèque.
 * Insère un nœud image référençant l'asset (assetId + alt), jamais d'URL arbitraire.
 */
export function MediaPicker({
  media,
  onInsert,
  disabled,
}: {
  media: LibraryOption[];
  onInsert: (assetId: string, alt: string) => void;
  disabled?: boolean;
}): React.JSX.Element {
  const [selected, setSelected] = useState("");
  const [alt, setAlt] = useState("");
  const current = media.find((item) => item.id === selected);

  function insert(): void {
    if (!selected) return;
    const text = (alt || current?.altText || "").trim();
    if (!text) {
      const typed = window.prompt("Texte alternatif de l'image (requis) :", "");
      if (typed === null || !typed.trim()) return;
      onInsert(selected, typed.trim().slice(0, 250));
      return;
    }
    onInsert(selected, text.slice(0, 250));
  }

  if (media.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Bibliothèque vide : téléversez d’abord une image via la page Médias pour l’insérer ici.
      </p>
    );
  }

  return (
    <div className="space-y-2 rounded-md border bg-muted/50 p-3" aria-label="Insérer une image">
      <div className="space-y-1">
        <Label htmlFor="inline-media-select">Image de la bibliothèque</Label>
        <select
          id="inline-media-select"
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
          disabled={disabled}
          className="flex min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
        >
          <option value="">Choisir une image…</option>
          {media.map((item) => (
            <option key={item.id} value={item.id}>
              {item.altText || `Image ${item.id.slice(0, 8)}`}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="inline-media-alt">Texte alternatif (sinon celui de la bibliothèque)</Label>
        <Input
          id="inline-media-alt"
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          maxLength={250}
          placeholder="Décrivez l'image…"
          disabled={disabled}
        />
      </div>
      <Button type="button" variant="outline" size="sm" onClick={insert} disabled={disabled || !selected}>
        Insérer l’image dans le corps
      </Button>
    </div>
  );
}
