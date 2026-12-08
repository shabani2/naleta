import { OperationsFrame, OperationsHeading } from "@/components/admin/operations-frame";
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
    <OperationsFrame>
      <OperationsHeading section="Ressources éditoriales" title="Catégories" description="Organisez les rubriques utilisées pour publier et parcourir les contenus de Naleta." />
      <CategoryManager categories={result.data} />
    </OperationsFrame>
  );
}
