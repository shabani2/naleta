"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionState } from "@/features/articles/actions";
import { getSessionUser } from "@/lib/session";
import { getEnv } from "@/lib/env";
import { contributionClientIp } from "./request";
import { submitContributionSchema } from "./schemas";
import { postContributionReply } from "./replies";
import {
  acceptContribution,
  addContributionNote,
  archiveContribution,
  assignContribution,
  convertContribution,
  rejectContribution,
  requestContributionInfo,
  resumeContributionReview,
  startContributionReview,
  submitContribution,
} from "@/features/contributions/service";

function toState(result: { ok: true } | { ok: false; error: { message: string } }): ActionState {
  if (result.ok) return {};
  return { error: result.error.message };
}

function revalidateContributionPaths(): void {
  revalidatePath("/admin");
  revalidatePath("/admin/contributions");
}

function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function requestIp(): Promise<string> {
  const store = await headers();
  return contributionClientIp(store, getEnv().CONTRIBUTION_TRUST_PROXY);
}

/** Soumission publique d'une histoire (aucun compte requis). */
export async function submitContributionAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState & { reference?: string; fieldErrors?: Record<string, string> }> {
  const bytes = [...formData.values()].reduce((size, value) => size + (typeof value === "string" ? Buffer.byteLength(value) : value.size), 0);
  if (bytes > 64 * 1024) return { error: "Proposition trop volumineuse. Réduisez le récit et les champs." };
  const input = {
    kind: formString(formData, "kind"),
    submitterName: formString(formData, "submitterName"),
    submitterEmail: formString(formData, "submitterEmail"),
    subjectName: formString(formData, "subjectName") || undefined,
    title: formString(formData, "title"),
    storyText: formString(formData, "storyText"),
    profession: formString(formData, "profession") || undefined,
    locationLabel: formString(formData, "locationLabel") || undefined,
    rightsConfirmed: formData.get("rightsConfirmed") === "on",
    consentConfirmed: formData.get("consentConfirmed") === "on",
    consentVersion: formString(formData, "consentVersion"),
    idempotencyKey: formString(formData, "idempotencyKey"),
    website: formString(formData, "website"),
  };
  const parsed = submitContributionSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Certains champs sont incomplets. Corrigez les champs indiqués.", fieldErrors };
  }
  let result;
  try {
    result = await submitContribution(parsed.data, await requestIp());
  } catch {
    return { error: "Envoi indisponible. Réessayez dans quelques instants." };
  }
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  return { reference: result.data.reference };
}

export async function assignContributionAction(
  id: string,
  assigneeId: string | null,
  expectedVersion: number,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const result = await assignContribution(user, id, { assigneeId, expectedVersion });
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  return {};
}

export async function addContributionNoteAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const result = await addContributionNote(user, formString(formData, "id"), {
    note: formString(formData, "note"),
  });
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  return {};
}

export async function startContributionReviewAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const result = await startContributionReview(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  return {};
}

export async function resumeContributionReviewAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const result = await resumeContributionReview(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  return {};
}

export async function requestContributionInfoAction(
  id: string,
  reason: string,
  expectedVersion: number,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const result = await requestContributionInfo(user, id, reason, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  return {};
}

export async function acceptContributionAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const result = await acceptContribution(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  return {};
}

export async function rejectContributionAction(
  id: string,
  reason: string,
  expectedVersion: number,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const result = await rejectContribution(user, id, reason, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  return {};
}

export async function archiveContributionAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const result = await archiveContribution(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  redirect("/admin/contributions");
}

export async function convertContributionAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState & { targetId?: string; targetKind?: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const id = formString(formData, "id");
  const expectedVersion = Number(formString(formData, "expectedVersion"));
  const result = await convertContribution(user, id, {
    target: formString(formData, "target") as "article" | "portrait",
    categoryId: formString(formData, "categoryId"),
    title: formString(formData, "title") || undefined,
    excerpt: formString(formData, "excerpt") || undefined,
    fullName: formString(formData, "fullName") || undefined,
    profession: formString(formData, "profession") || undefined,
    bioExcerpt: formString(formData, "bioExcerpt") || undefined,
    expectedVersion: Number.isInteger(expectedVersion) ? expectedVersion : 0,
  });
  if (!result.ok) return toState(result);
  revalidateContributionPaths();
  revalidatePath("/admin/articles");
  revalidatePath("/admin/portraits");
  return { targetId: result.data.id, targetKind: result.data.target };
}

export async function rectifyContributionAction(_state: ActionState, formData: FormData): Promise<ActionState & { success?: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const { rectifyContributionContact } = await import("./privacy");
  const result = await rectifyContributionContact(user, formString(formData, "id"), {
    submitterName: formString(formData, "submitterName"), submitterEmail: formString(formData, "submitterEmail"), expectedVersion: formString(formData, "expectedVersion"),
  });
  if (!result.ok) return toState(result);
  revalidatePath(`/admin/contributions/${formString(formData, "id")}`);
  revalidateContributionPaths();
  return { success: "Coordonnées enregistrées" };
}
export async function eraseContributionAction(id: string, expectedVersion: number): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const { eraseContributionPrivateData } = await import("./privacy");
  const result = await eraseContributionPrivateData(user, id, expectedVersion);
  if (!result.ok) return toState(result);
  revalidatePath(`/admin/contributions/${id}`);
  revalidateContributionPaths();
  return {};
}

export async function postContributionReplyAction(_state: ActionState, formData: FormData): Promise<ActionState & { replyId?: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion expirée. Reconnectez-vous." };
  const id = formString(formData, "id");
  const result = await postContributionReply(user, id, {
    body: formString(formData, "body"),
    confirmed: formData.get("confirmed") === "on",
    expectedRecipient: formString(formData, "expectedRecipient"),
    expectedReplyTo: formString(formData, "expectedReplyTo"),
    expectedVersion: formString(formData, "expectedVersion"),
  });
  if (!result.ok) return toState(result);
  revalidatePath(`/admin/contributions/${id}`);
  return { replyId: result.data.id };
}
