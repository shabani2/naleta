import { after } from "next/server";

import { getEnv } from "@/lib/env";
import { sendContributionMail, type ContributionMail } from "./email";

/** Après la réponse : une panne SMTP ne remet pas en cause l'écriture réussie. */
export function scheduleContributionMail(...events: ContributionMail[]): void {
  const env = getEnv();
  if (!env.MAIL_ENABLED || !events.length) return;
  try {
    after(async () => {
      await Promise.all(events.map(async (event) => {
        try {
          await sendContributionMail(env, event);
        } catch {
          // Ne jamais écrire adresse, contenu, réponse SMTP ou secret dans les journaux.
          console.error("[naleta-mail] Échec de remise au serveur SMTP", { event: event.kind });
        }
      }));
    });
  } catch {
    console.error("[naleta-mail] Notification non planifiée");
  }
}
