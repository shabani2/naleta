import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { can, type SessionUser } from "@/lib/permissions";
import { fail, type ServiceResult } from "@/lib/errors";
import { cancelPendingEditorialReplies } from "@/features/notifications/outbox";
import { VersionConflictError } from "@/features/articles/service";

const contactSchema = z.object({
  submitterName: z.string().trim().min(2).max(120),
  submitterEmail: z.string().trim().toLowerCase().email().max(254),
  expectedVersion: z.coerce.number().int().positive(),
});
export async function rectifyContributionContact(user: SessionUser, id: string, raw: unknown): Promise<ServiceResult<{ id: string }>> {
  if (!can(user, "contribution.manage")) return { ok: false, error: fail("forbidden", "Accès refusé. Contactez un administrateur.") };
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: fail("validation", "Coordonnées invalides. Vérifiez le nom et l’email.") };
  try {
    await db.$transaction(async (tx) => {
      const previous = await tx.contribution.findUnique({ where: { id }, select: { submitterEmail: true } });
      const result = await tx.contribution.updateMany({ where: { id, version: parsed.data.expectedVersion, submitterEmail: { not: "" } }, data: { submitterName: parsed.data.submitterName, submitterEmail: parsed.data.submitterEmail, version: { increment: 1 } } });
      if (!result.count) throw new VersionConflictError();
      if (previous?.submitterEmail !== parsed.data.submitterEmail) await cancelPendingEditorialReplies(tx, id);
      await audit(tx, { action: "contribution.rectified", entityType: "Contribution", entityId: id, actorId: user.id });
    });
    return { ok: true, data: { id } };
  } catch (error) {
    if (error instanceof VersionConflictError) return { ok: false, error: fail("conflict", "Proposition modifiée. Rechargez la page.") };
    throw error;
  }
}

/** Efface le dossier privé archivé, conserve uniquement la trace et le lien éditorial. */
export async function eraseContributionPrivateData(user: SessionUser, id: string, expectedVersion: number): Promise<ServiceResult<{ id: string }>> {
  if (!can(user, "contribution.manage")) return { ok: false, error: fail("forbidden", "Accès refusé. Contactez un administrateur.") };
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1) return { ok: false, error: fail("validation", "Version invalide. Rechargez la page.") };
  try {
    await db.$transaction(async (tx) => {
      const result = await tx.contribution.updateMany({ where: { id, version: expectedVersion, status: "ARCHIVED" }, data: {
        submitterName: "Données effacées", submitterEmail: "", subjectName: null, title: "Proposition effacée",
        storyText: "Données effacées", profession: null, locationLabel: null, resolutionReason: null,
        assignedToId: null, idempotencyKey: null, version: { increment: 1 },
      } });
      if (!result.count) throw new VersionConflictError();
      await tx.contributionNote.deleteMany({ where: { contributionId: id } });
      await tx.contributionMailOutbox.deleteMany({ where: { contributionId: id, kind: "editorial-reply" } });
      await audit(tx, { action: "contribution.erased", entityType: "Contribution", entityId: id, actorId: user.id });
    });
    return { ok: true, data: { id } };
  } catch (error) {
    if (error instanceof VersionConflictError) return { ok: false, error: fail("conflict", "Effacement impossible. Archivez la proposition puis rechargez la page.") };
    throw error;
  }
}
