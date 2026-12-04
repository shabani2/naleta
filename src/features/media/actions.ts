"use server";

import { revalidatePath } from "next/cache";

import type { ActionState } from "@/features/articles/actions";
import { deleteMedia } from "@/features/media/service";
import { getSessionUser } from "@/lib/session";

function toState(result: { ok: true } | { ok: false; error: { message: string } }): ActionState {
  if (result.ok) return {};
  return { error: result.error.message };
}

/** Supprime un média non référencé (admin uniquement). */
export async function deleteMediaAction(id: string): Promise<ActionState & { fileRemoved?: boolean }> {
  const user = await getSessionUser();
  if (!user) return { error: "Connexion requise." };
  const result = await deleteMedia(user, id);
  if (!result.ok) return toState(result);
  revalidatePath("/admin/medias");
  revalidatePath("/");
  if (!result.data.fileRemoved) {
    return {
      error: "Média supprimé, fichier conservé. Faites vérifier le stockage par l’équipe technique.",
    };
  }
  return {};
}
