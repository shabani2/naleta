import type { Metadata } from "next";

import { listCategoriesAdmin } from "@/features/categories/service";
import { requireAdmin } from "@/lib/session";
import { CategoryManager } from "./category-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catégories",
  robots: { index: false, follow: false },
};

export default async function CategoriesPage(): Promise<React.JSX.Element> {
  const user = await requireAdmin();
  const result = await listCategoriesAdmin(user);
  if (!result.ok) throw new Error(result.error.message);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Catégories</h1>
      </div>
      <CategoryManager categories={result.data} />
    </div>
  );
}
