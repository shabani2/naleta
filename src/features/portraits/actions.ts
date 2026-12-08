"use server";

import { isLanguage } from "@/features/i18n/language";
import { readingLanguage } from "@/features/i18n/preference";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/features/articles/actions";
import { CONTACT_FIELD_KEYS } from "./contact";
import { getSessionUser } from "@/lib/session";
import {
  archivePortrait,
  createPortrait,
  deletePortrait,
  publishPortrait,
  reopenPortraitToDraft,
  returnPortraitToDraft,
  setPortraitArticles,
  submitPortraitForReview,
  updatePortrait,
  updatePortraitContact,
} from "@/features/portraits/service";

function toState(result: { ok: true } | { ok: false; error: { message: string } }): ActionState {
  if (result.ok) return {};
  return { error: result.error.message };
}

function revalidatePortraitPaths(slug?: string): void {
  revalidatePath("/admin");
  revalidatePath("/admin/portraits");
  revalidatePath("/");
  revalidatePath("/portraits");
  revalidatePath("/histoires");
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(`/portraits/${slug}`);
}

function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function formSkills(formData: FormData): string[] | undefined {
  if (!formData.has("skills")) return undefined;
  return formString(formData, "skills").split("\n").map((item) => item.trim()).filter(Boolean);
}

function formStrings(formData: FormData, key: string): string[] {
  return formData.getAll(key).map(String).filter((v) => v.length > 0);
}

export async function createPortraitAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const achievements = formStrings(formData, "achievements").flatMap((line) =>
    line.split("\n").map((s) => s.trim()).filter((s) => s.length > 0),
  );
  const preferred = formString(formData, "sourceLanguage");
  const result = await createPortrait(user, {
    fullName: formString(formData, "fullName"),
    profession: formString(formData, "profession"),
    locationLabel: formString(formData, "locationLabel") || undefined,
    province: formString(formData, "province") || undefined,
    bioExcerpt: formString(formData, "bioExcerpt"),
    categoryId: formString(formData, "categoryId") || undefined,
    achievements,
    skills: formSkills(formData),
  }, isLanguage(preferred) ? preferred : await readingLanguage());
  if (!result.ok) return toState(result);
  revalidatePortraitPaths();
  return { createdId: result.data.id };
}

export async function updatePortraitAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const id = formString(formData, "id");
  const expectedVersion = Number(formString(formData, "expectedVersion"));
  const featuredValues = formData.getAll("featured").map(String);
  const authValues = formData.getAll("authorizationConfirmed").map(String);
  const achievements = formData.has("achievements")
    ? formStrings(formData, "achievements").flatMap((line) =>
        line.split("\n").map((s) => s.trim()).filter((s) => s.length > 0),
      )
    : undefined;
  const result = await updatePortrait(user, id, {
    fullName: formString(formData, "fullName") || undefined,
    slug: formString(formData, "slug") || undefined,
    profession: formString(formData, "profession") || undefined,
    locationLabel: formData.has("locationLabel") ? formString(formData, "locationLabel") || null : undefined,
    province: formData.has("province") ? formString(formData, "province") || null : undefined,
    bioExcerpt: formString(formData, "bioExcerpt") || undefined,
    categoryId: formData.has("categoryId") ? formString(formData, "categoryId") || null : undefined,
    achievements,
    skills: formSkills(formData),
    coverMediaId: formData.has("coverMediaId") ? formString(formData, "coverMediaId") || null : undefined,
    coverAltText: formData.has("coverAltText") ? formString(formData, "coverAltText") : undefined,
    coverCredit: formData.has("coverCredit") ? formString(formData, "coverCredit") : undefined,
    seoTitle: formData.has("seoTitle") ? formString(formData, "seoTitle") : undefined,
    seoDescription: formData.has("seoDescription") ? formString(formData, "seoDescription") : undefined,
    featured: featuredValues.includes("on") ? true : featuredValues.includes("off") ? false : undefined,
    authorizationConfirmed: authValues.includes("on") ? true : authValues.includes("off") ? false : undefined,
    expectedVersion: Number.isInteger(expectedVersion) ? expectedVersion : 0,
  });
  if (!result.ok) return toState(result);
  revalidatePortraitPaths(result.data.slug);
  return {};
}

export async function updatePortraitBodyAction(input: {
  id: string;
  bodyJson: unknown;
  expectedVersion: number;
}): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await updatePortrait(user, input.id, {
    bodyJson: input.bodyJson,
    expectedVersion: input.expectedVersion,
  });
  if (!result.ok) return toState(result);
  revalidatePortraitPaths(result.data.slug);
  return {};
}

export async function submitPortraitAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await submitPortraitForReview(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidatePortraitPaths(result.data.slug);
  return {};
}

export async function returnPortraitAction(
  id: string,
  expectedVersion: number,
  reason: string,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await returnPortraitToDraft(user, id, expectedVersion, reason);
  if (!result.ok) return toState(result);
  revalidatePortraitPaths(result.data.slug);
  return {};
}

export async function publishPortraitAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await publishPortrait(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidatePortraitPaths(result.data.slug);
  return {};
}

export async function archivePortraitAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await archivePortrait(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidatePortraitPaths(result.data.slug);
  return {};
}

export async function reopenPortraitAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await reopenPortraitToDraft(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidatePortraitPaths(result.data.slug);
  return {};
}

export async function deletePortraitAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const { getInternalPortraitById } = await import("@/features/portraits/service");
  const current = await getInternalPortraitById(user, id);
  const slug = current.ok ? current.data.slug : undefined;
  const result = await deletePortrait(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidatePortraitPaths(slug);
  redirect("/admin/portraits");
}

export async function setPortraitArticlesAction(
  portraitId: string,
  articleIds: string[],
  expectedVersion: number,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await setPortraitArticles(user, portraitId, articleIds, expectedVersion);
  if (!result.ok) return toState(result);
  revalidatePortraitPaths();
  return {};
}

export async function updatePortraitContactAction(
  _state: { error?: string; saved?: boolean } | null, formData: FormData,
): Promise<{ error?: string; saved?: boolean }> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const fields = Object.fromEntries(CONTACT_FIELD_KEYS.flatMap((key) => {
    const value = formString(formData, key).trim();
    return value ? [[key, value]] : [];
  }));
  const result = await updatePortraitContact(user, formString(formData, "id"), {
    fields,
    confirmedPublic: formData.get("confirmedPublic") === "on",
    expectedVersion: Number(formString(formData, "expectedVersion")),
  });
  if (!result.ok) return toState(result);
  revalidatePath(`/admin/portraits/${formString(formData, "id")}`);
  revalidatePath(`/portraits/${result.data.slug}`);
  return { saved: true };
}
