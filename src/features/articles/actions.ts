"use server";

import { isLanguage } from "@/features/i18n/language";
import { readingLanguage } from "@/features/i18n/preference";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/session";
import {
  archive,
  createDraft,
  deleteDraft,
  publish,
  reopenToDraft,
  returnToDraft,
  submitForReview,
  updateDraft,
} from "@/features/articles/service";
import type { ServiceResult } from "@/lib/errors";

export interface ActionState {
  error?: string;
  createdId?: string;
}

function toState(result: ServiceResult<unknown>, createdId?: string): ActionState {
  if (result.ok) return createdId ? { createdId } : {};
  return { error: result.error.message };
}

function revalidateArticlePaths(slug?: string): void {
  revalidatePath("/admin");
  revalidatePath("/admin/articles");
  revalidatePath("/");
  revalidatePath("/histoires");
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(`/histoires/${slug}`);
}

function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createArticleAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const preferred = formString(formData, "sourceLanguage");
  const result = await createDraft(user, {
    title: formString(formData, "title"),
    excerpt: formString(formData, "excerpt"),
    categoryId: formString(formData, "categoryId"),
  }, isLanguage(preferred) ? preferred : await readingLanguage());
  if (!result.ok) return toState(result);
  revalidateArticlePaths();
  return { createdId: result.data.id };
}

export async function updateArticleAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const id = formString(formData, "id");
  const expectedVersion = Number(formString(formData, "expectedVersion"));
  const featuredValues = formData.getAll("featured").map(String);
  const result = await updateDraft(user, id, {
    title: formString(formData, "title") || undefined,
    slug: formString(formData, "slug") || undefined,
    excerpt: formString(formData, "excerpt") || undefined,
    categoryId: formString(formData, "categoryId") || undefined,
    coverMediaId: formData.has("coverMediaId") ? formString(formData, "coverMediaId") || null : undefined,
    coverAltText: formData.has("coverAltText") ? formString(formData, "coverAltText") : undefined,
    coverCredit: formData.has("coverCredit") ? formString(formData, "coverCredit") : undefined,
    seoTitle: formData.has("seoTitle") ? formString(formData, "seoTitle") : undefined,
    seoDescription: formData.has("seoDescription") ? formString(formData, "seoDescription") : undefined,
    featured: featuredValues.includes("on") ? true : featuredValues.includes("off") ? false : undefined,
    expectedVersion: Number.isInteger(expectedVersion) ? expectedVersion : 0,
  });
  if (!result.ok) return toState(result);
  revalidateArticlePaths(result.data.slug);
  return {};
}

export async function updateArticleBodyAction(input: {
  id: string;
  bodyJson: unknown;
  expectedVersion: number;
}): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await updateDraft(user, input.id, {
    bodyJson: input.bodyJson,
    expectedVersion: input.expectedVersion,
  });
  if (!result.ok) return toState(result);
  revalidateArticlePaths(result.data.slug);
  return {};
}

export async function submitArticleAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await submitForReview(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateArticlePaths(result.data.slug);
  return {};
}

export async function returnArticleAction(
  id: string,
  expectedVersion: number,
  reason: string,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await returnToDraft(user, id, expectedVersion, reason);
  if (!result.ok) return toState(result);
  revalidateArticlePaths(result.data.slug);
  return {};
}

export async function publishArticleAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await publish(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateArticlePaths(result.data.slug);
  return {};
}

export async function archiveArticleAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await archive(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateArticlePaths(result.data.slug);
  return {};
}

export async function reopenArticleAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await reopenToDraft(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateArticlePaths(result.data.slug);
  return {};
}

export async function deleteArticleAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const current = await import("@/features/articles/service").then((m) =>
    m.getInternalById(user, id),
  );
  const slug = current.ok ? current.data.slug : undefined;
  const result = await deleteDraft(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateArticlePaths(slug);
  redirect("/admin/articles");
}
