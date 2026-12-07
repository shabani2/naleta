"use client";

import { IMAGE_ACCEPT, IMAGE_INPUT_LABEL } from "@/features/media/formats";

import { uploadMedia } from "@/features/media/upload-client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Téléverse une image dans la bibliothèque (équipe de rédaction). */
export function MediaUploadForm(): React.JSX.Element {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      toast.error("Choisissez un fichier image");
      return;
    }
    setUploading(true);
    try {
      const response = await uploadMedia(form);
      const payload = (await response.json()) as { error?: { message: string } };
      if (!response.ok) {
        toast.error(payload.error?.message ?? "Téléversement impossible");
        return;
      }
      toast.success("Image ajoutée à la bibliothèque");
      formElement.reset();
      router.refresh();
    } catch {
      toast.error("Téléversement impossible : réessayez");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="rounded-xl border bg-card p-5" aria-label="Ajouter une image">
      <h2 className="font-display text-xl font-semibold">Ajouter une image</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="media-file">Fichier *</Label>
          <Input id="media-file" name="file" type="file" accept={IMAGE_ACCEPT} aria-describedby="media-formats" required disabled={uploading} />
          <p id="media-formats" className="text-xs text-muted-foreground">{IMAGE_INPUT_LABEL} · 5 Mo max. Une image fixe est extraite des fichiers animés.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="media-alt">Texte alternatif</Label>
          <Input id="media-alt" name="altText" maxLength={250} placeholder="Décrivez l'image…" disabled={uploading} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="media-credit">Crédit</Label>
          <Input id="media-credit" name="credit" maxLength={250} placeholder="© Nom du photographe" disabled={uploading} />
        </div>
      </div>
      <Button type="submit" disabled={uploading} className="mt-4">
        {uploading ? "Envoi…" : "Téléverser"}
      </Button>
    </form>
  );
}
