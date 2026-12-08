"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/features/categories/actions";
import type { ActionState } from "@/features/articles/actions";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  articleCount?: number;
}

const initialState: ActionState = {};

export function CategoryManager({ categories }: { categories: CategoryRow[] }): React.JSX.Element {
  const router = useRouter();
  const [createState, createAction, createPending] = useActionState<Awaited<ReturnType<typeof createCategoryAction>>, FormData>(createCategoryAction, initialState);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [editState, editAction, editPending] = useActionState<Awaited<ReturnType<typeof updateCategoryAction>>, FormData>(updateCategoryAction, initialState);

  async function remove(id: string): Promise<void> {

    const result = await deleteCategoryAction(id);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Catégorie supprimée");
    router.refresh();
  }

  return (
    <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,3fr)]">
      <form action={createAction} className="max-w-2xl space-y-4 rounded-xl border bg-card p-5" aria-label="Créer une catégorie">
        <h2 className="font-display text-xl font-semibold">Nouvelle catégorie</h2>
        {createState.error && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{createState.error}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="new-name">Nom *</Label>
            <Input id="new-name" name="name" required maxLength={120} placeholder="Innovations" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-slug">Adresse (facultatif)</Label>
            <Input id="new-slug" name="slug" maxLength={160} placeholder="innovations" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-description">Description</Label>
          <Textarea id="new-description" name="description" maxLength={500} />
        </div>
        <Button type="submit" disabled={createPending}>
          {createPending ? "Création…" : "Créer la catégorie"}
        </Button>
      </form>

      <ul className="min-w-0 space-y-3" aria-label="Rubriques existantes">
        {categories.map((category) => (
          <li key={category.id} className="min-w-0 break-words rounded-xl border bg-card p-5">
            {editing?.id === category.id ? (
              <form action={editAction} className="space-y-4" aria-label={`Modifier ${category.name}`}>
                <input type="hidden" name="id" value={category.id} />
                {editState.error && (
                  <Alert variant="destructive" role="alert">
                    <AlertDescription>{editState.error}</AlertDescription>
                  </Alert>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`name-${category.id}`}>Nom *</Label>
                    <Input id={`name-${category.id}`} name="name" defaultValue={category.name} required maxLength={120} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`slug-${category.id}`}>Adresse permanente</Label>
                    <Input id={`slug-${category.id}`} name="slug" readOnly defaultValue={category.slug} maxLength={160} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`desc-${category.id}`}>Description</Label>
                  <Textarea id={`desc-${category.id}`} name="description" defaultValue={category.description ?? ""} maxLength={500} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="hidden" name="isActive" value="off" />
                  <input type="checkbox" name="isActive" value="on" defaultChecked={category.isActive} className="h-5 w-5" />
                  Catégorie active (visible pour les nouvelles publications)
                </label>
                <div className="flex gap-2">
                  <Button type="submit" disabled={editPending}>
                    {editPending ? "Enregistrement…" : "Enregistrer"}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                    Annuler
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {category.name}{" "}
                    <Badge variant={category.isActive ? "success" : "outline"}>
                      {category.isActive ? "Active" : "Désactivée"}
                    </Badge>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    /{category.slug}
                    {typeof category.articleCount === "number" &&
                      ` · ${category.articleCount} contenu${category.articleCount > 1 ? "s" : ""}`}
                    {category.description && ` — ${category.description}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(category)}>
                    Modifier
                  </Button>
                  <AlertDialog><AlertDialogTrigger asChild><Button variant="destructive" size="sm">Supprimer</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Supprimer cette catégorie ?</AlertDialogTitle><AlertDialogDescription>Les catégories utilisées doivent être désactivées pour conserver les références.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction onClick={() => void remove(category.id)}>Supprimer la catégorie</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
