"use server";

import { verifyMailTransport } from "@/features/notifications/email";
import { getEnv } from "@/lib/env";
import { isAdmin } from "@/lib/permissions";
import { getSessionUser } from "@/lib/session";

export async function checkSmtpAction(): Promise<{ status: "success" | "error"; message: string }> {
  if (!isAdmin(await getSessionUser())) {
    return { status: "error", message: "Ce diagnostic est réservé à l’administration." };
  }
  try {
    const status = await verifyMailTransport(getEnv());
    if (status === "authenticated") {
      return { status: "success", message: "Le serveur SMTP a accepté la connexion et l’authentification. Aucun e-mail n’a été envoyé." };
    }
    if (status === "disabled" || status === "unconfigured") {
      return { status: "error", message: status === "disabled" ? "L’envoi d’e-mails est désactivé." : "La configuration SMTP est incomplète." };
    }
    // Only the fixed codes returned by verifyMailTransport; no credentials, addresses or raw SMTP responses.
    return { status: "error", message: `La vérification SMTP a échoué (${status}). Aucun e-mail n’a été envoyé.` };
  } catch {
    return { status: "error", message: "Diagnostic SMTP indisponible. Vérifiez la configuration du déploiement." };
  }
}
