"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getEnv } from "@/lib/env";
import { trustedClientIp } from "@/lib/request-origin";
import { getSessionUser } from "@/lib/session";
import { createVisitorComment, moderateVisitorComment } from "./service";
import { commentTargetSchema, moderationSchema, visitorCommentSchema, type CommentTarget } from "./validation";

type CommentFormResult = { status: "idle" | "error" | "success"; message: string };

export async function submitVisitorComment(target: CommentTarget, _previous: CommentFormResult, form: FormData): Promise<CommentFormResult> {
  const parsedTarget = commentTargetSchema.safeParse(target);
  if (!parsedTarget.success) return { status: "error", message: "Commentaires indisponibles pour ce contenu." };
  const rawTrap = form.get("siteWeb");
  const received: CommentFormResult = { status: "success", message: "Commentaire reçu. Il sera visible après validation de l’équipe." };
  if (typeof rawTrap !== "string" || rawTrap) return received;
  const input = visitorCommentSchema.safeParse({ name: form.get("pseudonyme"), body: form.get("commentaire") });
  if (!input.success) return { status: "error", message: "Saisissez un pseudonyme de 2 à 60 caractères et un commentaire de 5 à 1 500 caractères." };

  try {
    const origin = trustedClientIp(await headers(), getEnv().CONTRIBUTION_TRUST_PROXY);
    const result = await createVisitorComment(parsedTarget.data, input.data, origin);
    if (result === "limited") return { status: "error", message: "Trop d’envois récents. Réessayez un peu plus tard." };
    if (result === "unavailable") return { status: "error", message: "Commentaires indisponibles pour ce contenu." };
    revalidatePath("/admin/commentaires");
    return received;
  } catch {
    return { status: "error", message: "Impossible d’envoyer le commentaire pour le moment. Réessayez plus tard." };
  }
}

export async function moderateCommentAction(id: string, expected: string, _previous: CommentFormResult, form: FormData): Promise<CommentFormResult> {
  const input = moderationSchema.safeParse({ id, expected, decision: form.get("decision") });
  if (!input.success) return { status: "error", message: "Décision invalide." };
  try {
    const result = await moderateVisitorComment(await getSessionUser(), input.data);
    if (result === "forbidden") return { status: "error", message: "Accès refusé." };
    if (result === "conflict") return { status: "error", message: "Ce commentaire a déjà changé d’état. Actualisez la liste." };
    revalidatePath("/admin/commentaires");
    return { status: "success", message: "Décision enregistrée." };
  } catch {
    return { status: "error", message: "Impossible d’enregistrer la décision pour le moment." };
  }
}
