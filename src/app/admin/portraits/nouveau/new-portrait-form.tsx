"use client";

import { SourceLanguageField } from "@/features/i18n/language-control";
import type { Language } from "@/features/i18n/language";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PROVINCES } from "@/features/portraits/schemas";
import { createPortraitAction } from "@/features/portraits/actions";

const initialState = {};

export function NewPortraitForm({ categories, language }: { categories: { id: string; name: string }[]; language: Language }): React.JSX.Element {
  const [state, formAction, pending] = useActionState<Awaited<ReturnType<typeof createPortraitAction>>, FormData>(createPortraitAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.createdId) router.push(`/admin/portraits/${state.createdId}`);
  }, [state.createdId, router]);

  return (
    <form action={formAction} className="max-w-2xl space-y-5" aria-label="Créer un brouillon de portrait">
      <SourceLanguageField language={language} />
      {state.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="fullName">Nom *</Label>
        <Input id="fullName" name="fullName" required maxLength={120} placeholder="Nom de la personne" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="profession">Profession *</Label>
        <Input id="profession" name="profession" required maxLength={120} placeholder="Développeuse, entrepreneur, artiste…" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="locationLabel">Localisation</Label>
          <Input id="locationLabel" name="locationLabel" maxLength={120} placeholder="Ville et pays, par exemple Nairobi, Kenya" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="province">Province</Label>
          <p id="portrait-province-help" className="text-xs text-muted-foreground">Pour un portrait hors RDC, renseignez la ville et le pays dans Localisation ; laissez la province vide.</p>
          <select
            id="province"
            name="province"
                aria-describedby="portrait-province-help"
            className="flex min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            defaultValue=""
          >
            <option value="">Non renseignée</option>
            {PROVINCES.map((province) => (
              <option key={province} value={province}>{province}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="categoryId">Rubrique</Label>
        <select
          id="categoryId"
          name="categoryId"
          className="flex min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          defaultValue=""
        >
          <option value="">Aucune</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="bioExcerpt">Résumé *</Label>
        <Textarea id="bioExcerpt" name="bioExcerpt" required maxLength={300} placeholder="Présentation en une ou deux phrases." />
      </div>
      <div className="space-y-2">
        <Label htmlFor="skills">Compétences (une par ligne, 8 maximum)</Label>
        <Textarea id="skills" name="skills" rows={3} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="achievements">Réalisations (une par ligne, 10 maximum)</Label>
        <Textarea id="achievements" name="achievements" rows={4} placeholder="Coopérative solaire à Goma&#10;Prix national de l'innovation 2025" />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Création…" : "Créer le brouillon"}
      </Button>
    </form>
  );
}
