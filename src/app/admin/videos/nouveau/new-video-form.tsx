"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createVideoAction } from "@/features/videos/actions";

const initialState = {};

export function NewVideoForm({ categories }: { categories: { id: string; name: string }[] }): React.JSX.Element {
  const [state, formAction, pending] = useActionState<Awaited<ReturnType<typeof createVideoAction>>, FormData>(createVideoAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.createdId) router.push(`/admin/videos/${state.createdId}`);
  }, [state.createdId, router]);

  return (
    <form action={formAction} className="max-w-2xl space-y-5" aria-label="Créer un brouillon de vidéo">
      {state.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="title">Titre *</Label>
        <Input id="title" name="title" required maxLength={150} placeholder="Titre de la vidéo" />
        <p className="text-xs text-muted-foreground">150 caractères maximum.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="sourceUrl">Lien YouTube ou Vimeo *</Label>
        <Input
          id="sourceUrl"
          name="sourceUrl"
          required
          maxLength={2048}
          inputMode="url"
          placeholder="https://www.youtube.com/watch?v=… ou https://vimeo.com/…"
        />
        <p className="text-xs text-muted-foreground">
          Seuls les liens YouTube et Vimeo sont acceptés. La lecture se fait sans autoplay.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="categoryId">Rubrique *</Label>
        <select
          id="categoryId"
          name="categoryId"
          required
          className="flex min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          defaultValue=""
        >
          <option value="" disabled>Choisir une rubrique</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="excerpt">Chapô *</Label>
        <Textarea id="excerpt" name="excerpt" required maxLength={300} placeholder="Présentation de la vidéo en une ou deux phrases." />
        <p className="text-xs text-muted-foreground">300 caractères maximum.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="durationSeconds">Durée (secondes)</Label>
          <Input id="durationSeconds" name="durationSeconds" inputMode="numeric" placeholder="Ex. 754" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="transcript">Transcription (accessibilité)</Label>
        <Textarea id="transcript" name="transcript" rows={5} maxLength={20000} placeholder="Texte parlé dans la vidéo, pour les lecteurs qui ne peuvent pas l'écouter." />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Création…" : "Créer le brouillon"}
      </Button>
    </form>
  );
}
