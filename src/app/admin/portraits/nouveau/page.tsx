import { EditorialCreation, EditorialSwitch, EditorBack, WorkspaceHeading } from "../../_editorial/editorial-workspace";
import { readingLanguage } from "@/features/i18n/preference";
import type { Metadata } from "next";

import { listActiveCategories } from "@/features/categories/service";
import { NewPortraitForm } from "./new-portrait-form";

export const metadata: Metadata = {
  title: "Nouveau portrait",
  robots: { index: false, follow: false },
};

export default async function NewPortraitPage(): Promise<React.JSX.Element> {
  const categories = await listActiveCategories().catch(() => []);
  const language = await readingLanguage();
  return (
    <div className="space-y-6">
      <EditorBack kind="portraits" />
      <WorkspaceHeading title="Nouveau portrait" kicker="Nouveau contenu" description="Renseignez la personne, son métier et le contexte de son parcours." />
      <EditorialSwitch current="portraits" isNew />
      <EditorialCreation kind="portraits">
        <NewPortraitForm categories={categories} language={language} />
      </EditorialCreation>
    </div>
  );
}
