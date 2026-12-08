import { EditorialCreation, EditorialSwitch, EditorBack, WorkspaceHeading } from "../../_editorial/editorial-workspace";
import { readingLanguage } from "@/features/i18n/preference";
import type { Metadata } from "next";

import { listActiveCategories } from "@/features/categories/service";
import { NewArticleForm } from "./new-article-form";

export const metadata: Metadata = {
  title: "Nouvel article",
  robots: { index: false, follow: false },
};

export default async function NewArticlePage(): Promise<React.JSX.Element> {
  const categories = await listActiveCategories().catch(() => []);
  const language = await readingLanguage();
  return (
    <div className="space-y-6">
      <EditorBack kind="articles" />
      <WorkspaceHeading title="Nouvel article" kicker="Nouveau contenu" description="Préparez les informations essentielles, puis enregistrez le brouillon." />
      <EditorialSwitch current="articles" isNew />
      <EditorialCreation kind="articles">
        {categories.length > 0 ? (
          <NewArticleForm categories={categories} language={language} />
        ) : (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground" role="alert">
            Aucune rubrique active : un administrateur doit d’abord créer une catégorie.
          </p>
        )}
      </EditorialCreation>
    </div>
  );
}
