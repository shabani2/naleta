import { z } from "zod";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { fail, type ServiceResult } from "@/lib/errors";
import { can, type SessionUser } from "@/lib/permissions";
import { enqueueEditorialReplyMail, type MailTicket } from "@/features/notifications/outbox";
import { resolveContributionMailRoute } from "@/features/notifications/routing";
import { scheduleContributionMail } from "@/features/notifications/schedule";

const replySchema = z.object({
  body: z.string().trim().min(2).max(2000),
  expectedVersion: z.coerce.number().int().positive(),
  expectedRecipient: z.email(),
  expectedReplyTo: z.email(),
  confirmed: z.literal(true),
});

export async function postContributionReply(
  user: SessionUser,
  contributionId: string,
  input: unknown,
): Promise<ServiceResult<{ id: string }>> {
  if (!can(user, "contribution.review")) {
    return { ok: false, error: fail("forbidden", "Vous n’êtes pas autorisé à répondre.") };
  }
  const env = getEnv();
  if (!env.MAIL_ENABLED) {
    return { ok: false, error: fail("validation", "L’envoi d’e-mails est désactivé dans cet environnement.") };
  }
  const parsed = replySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Vérifiez le message (2 à 2 000 caractères) et confirmez son envoi.") };
  }
  const outcome = await db.$transaction(async (tx): Promise<ServiceResult<MailTicket>> => {
    const row = await tx.contribution.findUnique({
      where: { id: contributionId },
      select: { submitterEmail: true },
    });
    const route = row ? resolveContributionMailRoute(env, "editorial-reply", row.submitterEmail) : null;
    if (!row || !route || route.to !== parsed.data.expectedRecipient || route.replyTo !== parsed.data.expectedReplyTo) {
      return { ok: false, error: fail("conflict", "La destination a changé. Rechargez le dossier et vérifiez l’aperçu.") };
    }
    // Serialize queueing with archive and contact changes, and reject a stale preview.
    const changed = await tx.contribution.updateMany({
      where: {
        id: contributionId,
        version: parsed.data.expectedVersion,
        submitterEmail: row.submitterEmail,
        status: { not: "ARCHIVED" },
      },
      data: { version: { increment: 1 } },
    });
    if (!changed.count) return {
      ok: false,
      error: fail("conflict", "Le dossier a changé ou ne permet plus d’envoi. Rechargez la page avant de confirmer."),
    };
    const ticket = await enqueueEditorialReplyMail(tx, contributionId, row.submitterEmail, parsed.data.body);
    await audit(tx, {
      action: "contribution.reply_posted",
      entityType: "Contribution",
      entityId: contributionId,
      actorId: user.id,
    });
    return { ok: true, data: ticket };
  });
  if (!outcome.ok) return outcome;
  scheduleContributionMail(outcome.data);
  return { ok: true, data: { id: outcome.data.id } };
}
