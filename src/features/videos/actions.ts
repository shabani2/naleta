"use server";

import { isLanguage } from "@/features/i18n/language";
import { readingLanguage } from "@/features/i18n/preference";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/features/articles/actions";
import { getSessionUser } from "@/lib/session";
import {
  archiveVideo,
  createVideo,
  deleteVideo,
  publishVideo,
  reopenVideoToDraft,
  returnVideoToDraft,
  setVideoArticles,
  setVideoPortraits,
  submitVideoForReview,
  updateVideo,
} from "@/features/videos/service";

function toState(result: { ok: true } | { ok: false; error: { message: string } }): ActionState {
  if (result.ok) return {};
  return { error: result.error.message };
}

function revalidateVideoPaths(slug?: string): void {
  revalidatePath("/admin");
  revalidatePath("/admin/videos");
  revalidatePath("/");
  revalidatePath("/videos");
  revalidatePath("/histoires");
  revalidatePath("/portraits");
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(`/videos/${slug}`);
}

function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createVideoAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const rawDuration = formString(formData, "durationSeconds");
  const preferred = formString(formData, "sourceLanguage");
  const result = await createVideo(user, {
    title: formString(formData, "title"),
    excerpt: formString(formData, "excerpt"),
    sourceUrl: formString(formData, "sourceUrl"),
    categoryId: formString(formData, "categoryId"),
    durationSeconds: rawDuration ? Number(rawDuration) : undefined,
    transcript: formString(formData, "transcript") || undefined,
  }, isLanguage(preferred) ? preferred : await readingLanguage());
  if (!result.ok) return toState(result);
  revalidateVideoPaths();
  return { createdId: result.data.id };
}

export async function updateVideoAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const id = formString(formData, "id");
  const expectedVersion = Number(formString(formData, "expectedVersion"));
  const featuredValues = formData.getAll("featured").map(String);
  const rawDuration = formString(formData, "durationSeconds");
  const result = await updateVideo(user, id, {
    title: formString(formData, "title") || undefined,
    slug: formString(formData, "slug") || undefined,
    excerpt: formString(formData, "excerpt") || undefined,
    sourceUrl: formString(formData, "sourceUrl") || undefined,
    categoryId: formData.has("categoryId") ? formString(formData, "categoryId") || null : undefined,
    durationSeconds: formData.has("durationSeconds") ? (rawDuration ? Number(rawDuration) : null) : undefined,
    transcript: formData.has("transcript") ? formString(formData, "transcript") || null : undefined,
    thumbnailMediaId: formData.has("thumbnailMediaId") ? formString(formData, "thumbnailMediaId") || null : undefined,
    thumbnailAltText: formData.has("thumbnailAltText") ? formString(formData, "thumbnailAltText") : undefined,
    thumbnailCredit: formData.has("thumbnailCredit") ? formString(formData, "thumbnailCredit") : undefined,
    seoTitle: formData.has("seoTitle") ? formString(formData, "seoTitle") : undefined,
    seoDescription: formData.has("seoDescription") ? formString(formData, "seoDescription") : undefined,
    featured: featuredValues.includes("on") ? true : featuredValues.includes("off") ? false : undefined,
    expectedVersion: Number.isInteger(expectedVersion) ? expectedVersion : 0,
  });
  if (!result.ok) return toState(result);
  revalidateVideoPaths(result.data.slug);
  return {};
}

export async function updateVideoBodyAction(input: {
  id: string;
  descriptionJson: unknown;
  expectedVersion: number;
}): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await updateVideo(user, input.id, {
    descriptionJson: input.descriptionJson,
    expectedVersion: input.expectedVersion,
  });
  if (!result.ok) return toState(result);
  revalidateVideoPaths(result.data.slug);
  return {};
}

export async function submitVideoAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await submitVideoForReview(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateVideoPaths(result.data.slug);
  return {};
}

export async function returnVideoAction(
  id: string,
  expectedVersion: number,
  reason: string,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await returnVideoToDraft(user, id, expectedVersion, reason);
  if (!result.ok) return toState(result);
  revalidateVideoPaths(result.data.slug);
  return {};
}

export async function publishVideoAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await publishVideo(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateVideoPaths(result.data.slug);
  return {};
}

export async function archiveVideoAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await archiveVideo(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateVideoPaths(result.data.slug);
  return {};
}

export async function reopenVideoAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await reopenVideoToDraft(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateVideoPaths(result.data.slug);
  return {};
}

export async function deleteVideoAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const { getInternalVideoById } = await import("@/features/videos/service");
  const current = await getInternalVideoById(user, id);
  const slug = current.ok ? current.data.slug : undefined;
  const result = await deleteVideo(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateVideoPaths(slug);
  redirect("/admin/videos");
}

export async function setVideoArticlesAction(
  videoId: string,
  articleIds: string[],
  expectedVersion: number,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await setVideoArticles(user, videoId, articleIds, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateVideoPaths();
  return {};
}

export async function setVideoPortraitsAction(
  videoId: string,
  portraitIds: string[],
  expectedVersion: number,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await setVideoPortraits(user, videoId, portraitIds, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateVideoPaths();
  return {};
}
