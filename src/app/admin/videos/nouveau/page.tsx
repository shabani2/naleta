import { EditorialCreation, EditorialSwitch, EditorBack, WorkspaceHeading } from "../../_editorial/editorial-workspace";
import { readingLanguage } from "@/features/i18n/preference";
import type { Metadata } from "next";

import { listActiveCategories } from "@/features/categories/service";
import { NewVideoForm } from "./new-video-form";

export const metadata: Metadata = {
  title: "Nouvelle vidéo",
  robots: { index: false, follow: false },
};

export default async function NewVideoPage(): Promise<React.JSX.Element> {
  const categories = await listActiveCategories().catch(() => []);
  const language = await readingLanguage();
  return (
    <div className="space-y-6">
      <EditorBack kind="videos" />
      <WorkspaceHeading title="Nouvelle vidéo" kicker="Nouveau contenu" description="Ajoutez une source et les informations éditoriales pour créer le brouillon." />
      <EditorialSwitch current="videos" isNew />
      <EditorialCreation kind="videos">
        {categories.length > 0 ? (
          <NewVideoForm categories={categories} language={language} />
        ) : (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground" role="alert">
            Aucune rubrique active : un administrateur doit d’abord créer une catégorie.
          </p>
        )}
      </EditorialCreation>
    </div>
  );
}
