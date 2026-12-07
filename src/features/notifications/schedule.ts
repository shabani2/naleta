import { after } from "next/server";
import { deliverContributionMail, type MailTicket } from "./outbox";

/** L'événement reste en base si la tentative immédiate n'est pas planifiée. */
export function scheduleContributionMail(...tickets: MailTicket[]): void {
  if (!tickets.length) return;
  try {
    after(async () => {
      const results = await Promise.allSettled(tickets.map(({ id }) => deliverContributionMail(id)));
      if (results.some((result) => result.status === "rejected")) {
        console.error("[naleta-mail] File de notifications non traitée intégralement");
      }
    });
  } catch {
    console.error("[naleta-mail] Traitement immédiat non planifié");
  }
}
