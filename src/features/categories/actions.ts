"use server";

import { revalidatePath } from "next/cache";

import { getSessionUser } from "@/lib/session";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/features/categories/service";
import type { ActionState } from "@/features/articles/actions";

function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createCategoryAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await createCategory(user, {
    name: formString(formData, "name"),
    slug: formString(formData, "slug") || undefined,
    description: formString(formData, "description") || undefined,
  });
  if (!result.ok) return { error: result.error.message };
  revalidatePath("/admin/categories");
  return {};
}

export async function updateCategoryAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const id = formString(formData, "id");
  const activeValues = formData.getAll("isActive").map(String);
  const result = await updateCategory(user, id, {
    name: formString(formData, "name") || undefined,
    slug: formString(formData, "slug") || undefined,
    description: formData.has("description") ? formString(formData, "description").trim() || null : undefined,
    isActive: activeValues.includes("on") ? true : activeValues.includes("off") ? false : undefined,
  });
  if (!result.ok) return { error: result.error.message };
  revalidatePath("/admin/categories");
  revalidatePath("/histoires");
  return {};
}

export async function deleteCategoryAction(id: string): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await deleteCategory(user, id);
  if (!result.ok) return { error: result.error.message };
  revalidatePath("/admin/categories");
  return {};
}
