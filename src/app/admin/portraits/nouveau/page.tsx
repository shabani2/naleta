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
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Nouveau portrait</h1>
      </div>
      <NewPortraitForm categories={categories} language={language} />
    </div>
  );
}
