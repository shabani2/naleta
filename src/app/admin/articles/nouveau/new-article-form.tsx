"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createArticleAction } from "@/features/articles/actions";

const initialState = {};

export function NewArticleForm({ categories }: { categories: { id: string; name: string }[] }): React.JSX.Element {
  const [state, formAction, pending] = useActionState<Awaited<ReturnType<typeof createArticleAction>>, FormData>(createArticleAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.createdId) router.push(`/admin/articles/${state.createdId}`);
  }, [state.createdId, router]);

  return (
    <form action={formAction} className="max-w-2xl space-y-5" aria-label="Créer un brouillon">
      {state.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="title">Titre *</Label>
        <Input id="title" name="title" required maxLength={150} placeholder="Titre de l'histoire" />
        <p className="text-xs text-muted-foreground">150 caractères maximum.</p>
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
        <Textarea id="excerpt" name="excerpt" required maxLength={300} placeholder="Résumé de l'histoire en une ou deux phrases." />
        <p className="text-xs text-muted-foreground">300 caractères maximum.</p>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Création…" : "Créer le brouillon"}
      </Button>
    </form>
  );
}
