import type { Metadata } from "next";

import { listActiveCategories } from "@/features/categories/service";
import { NewVideoForm } from "./new-video-form";

export const metadata: Metadata = {
  title: "Nouvelle vidéo",
  robots: { index: false, follow: false },
};

export default async function NewVideoPage(): Promise<React.JSX.Element> {
  const categories = await listActiveCategories().catch(() => []);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Nouvelle vidéo</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Créez un brouillon : la description, la miniature et les contenus liés se complètent ensuite.
        </p>
      </div>
      {categories.length > 0 ? (
        <NewVideoForm categories={categories} />
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground" role="alert">
          Aucune rubrique active : un administrateur doit d’abord créer une catégorie.
        </p>
      )}
    </div>
  );
}
