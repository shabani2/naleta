import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { newId } from "@/lib/slug";
import { sendContributionMail, smtpErrorKind, type ContributionMail } from "./email";
import { editorialReplyFingerprint, resolveContributionMailRoute } from "./routing";

type Kind = ContributionMail["kind"];
const EDITORIAL_REPLY = "editorial-reply";
const MAX_ATTEMPTS = 5;
const claimableAttempts: Prisma.ContributionMailOutboxWhereInput = {
  OR: [
    { kind: EDITORIAL_REPLY, attempts: 0 },
    { kind: { not: EDITORIAL_REPLY }, attempts: { lt: MAX_ATTEMPTS } },
  ],
};
export type MailTicket = { id: string; kind: Kind };
const LEASE_MS = 120_000;

export async function enqueueContributionMail(
  tx: Prisma.TransactionClient, contributionId: string, kind: Exclude<Kind, typeof EDITORIAL_REPLY>, recipientUserId?: string,
): Promise<MailTicket> {
  const id = newId();
  await tx.contributionMailOutbox.create({ data: { id, contributionId, kind, recipientUserId } });
  return { id, kind };
}

export async function enqueueEditorialReplyMail(
  tx: Prisma.TransactionClient, contributionId: string, email: string, body: string,
): Promise<MailTicket> {
  const id = newId();
  const recipientEmailFingerprint = editorialReplyFingerprint(getEnv(), email);
  if (!recipientEmailFingerprint) throw new Error("Routage de l’e-mail indisponible");
  await tx.contributionMailOutbox.create({
    data: {
      id, contributionId, kind: EDITORIAL_REPLY, editorialBody: body, recipientEmailFingerprint,
    },
  });
  return { id, kind: EDITORIAL_REPLY };
}

/** Must run in a transaction already holding the dossier lock. */
export async function cancelPendingEditorialReplies(tx: Prisma.TransactionClient, contributionId: string): Promise<void> {
  await tx.contributionMailOutbox.updateMany({
    where: { contributionId, kind: EDITORIAL_REPLY, finishedAt: null },
    data: { finishedAt: new Date(), outcome: "skipped" },
  });
}

/** Serialize the single SMTP attempt with contact correction, archival and erasure. */
async function deliverEditorialReply(id: string, contributionId: string, attempt: number): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Contribution" WHERE "id" = ${contributionId} FOR UPDATE`;
    const pending = { id, finishedAt: null, attempts: attempt };
    const mail = await tx.contributionMailOutbox.findFirst({
      where: pending,
      select: {
        editorialBody: true,
        recipientEmailFingerprint: true,
        contribution: { select: { publicReference: true, status: true, submitterEmail: true } },
      },
    });
    if (!mail) return; // Supprimé après réservation.
    const { contribution, editorialBody } = mail;
    const fingerprint = editorialReplyFingerprint(getEnv(), contribution.submitterEmail);
    const valid = editorialBody && fingerprint && contribution.status !== "ARCHIVED"
      && mail.recipientEmailFingerprint === fingerprint;
    if (valid) {
      await sendContributionMail(getEnv(), {
        kind: EDITORIAL_REPLY, reference: contribution.publicReference,
        email: contribution.submitterEmail, body: editorialBody,
      });
    }
    await tx.contributionMailOutbox.updateMany({
      where: pending,
      data: { finishedAt: new Date(), outcome: valid ? "sent" : "skipped" },
    });
  }, { timeout: 30_000 });
}

async function resolveMessage(contributionId: string, kind: string, recipientUserId: string | null): Promise<ContributionMail | null> {
  const env = getEnv();
  const row = await db.contribution.findUnique({
    where: { id: contributionId },
    select: { id: true, publicReference: true, submitterEmail: true, status: true, assignedTo: { select: { id: true, isActive: true, email: true } } },
  });
  if (!row?.submitterEmail) return null; // dossier effacé après mise en file
  const reference = row.publicReference;
  if (kind === "new-for-admin" && env.MAIL_ADMIN_TO) {
    return { kind, reference, id: row.id, email: env.MAIL_ADMIN_TO, submitterEmail: row.submitterEmail };
  }
  if (kind === "assigned" && row.status !== "ARCHIVED" && row.assignedTo && row.assignedTo.id === recipientUserId && row.assignedTo.isActive) {
    return { kind, reference, id: row.id, email: row.assignedTo.email };
  }
  if (kind === "received" ||
      (kind === "needs-info" && row.status === "NEEDS_INFO") ||
      (kind === "accepted" && (row.status === "ACCEPTED" || row.status === "CONVERTED")) ||
      (kind === "rejected" && row.status === "REJECTED")) {
    return { kind, reference, email: row.submitterEmail };
  }
  return null;
}

export async function deliverContributionMail(id: string): Promise<void> {
  const env = getEnv();
  if (!env.MAIL_ENABLED) return;
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + LEASE_MS);
  const claim = await db.contributionMailOutbox.updateMany({
    where: { id, finishedAt: null, ...claimableAttempts, availableAt: { lte: now } },
    data: { attempts: { increment: 1 }, availableAt: leaseUntil },
  });
  if (!claim.count) return;
  const row = await db.contributionMailOutbox.findUnique({ where: { id } });
  if (!row) return;
  const where = { id, finishedAt: null, attempts: row.attempts };
  try {
    if (row.kind === EDITORIAL_REPLY) {
      await deliverEditorialReply(id, row.contributionId, row.attempts);
      return;
    }
    const message = await resolveMessage(row.contributionId, row.kind, row.recipientUserId);
    const routable = message && resolveContributionMailRoute(env, message.kind, message.email);
    if (message && routable) await sendContributionMail(env, message);
    await db.contributionMailOutbox.updateMany({ where, data: { finishedAt: new Date(), outcome: routable ? "sent" : "skipped" } });
  } catch (error) {
    const terminal = row.attempts >= MAX_ATTEMPTS;
    await db.contributionMailOutbox.updateMany({
      where,
      data: row.kind === EDITORIAL_REPLY
        ? { finishedAt: new Date(), outcome: "unconfirmed" }
        : terminal
          ? { finishedAt: new Date(), outcome: "failed" }
          : { availableAt: new Date(Date.now() + 60_000 * 2 ** (row.attempts - 1)) },
    });
    console.error("[naleta-mail] Remise non confirmée", { kind: row.kind, code: smtpErrorKind(error) });
  }
}

export async function drainContributionMail(): Promise<number> {
  if (!getEnv().MAIL_ENABLED) return 0;
  const now = new Date();
  // Un processus interrompu pendant la dernière tentative laisse un état incertain.
  await db.contributionMailOutbox.updateMany({
    where: {
      finishedAt: null,
      availableAt: { lte: now },
      OR: [
        { kind: EDITORIAL_REPLY, attempts: { gte: 1 } },
        { kind: { not: EDITORIAL_REPLY }, attempts: { gte: MAX_ATTEMPTS } },
      ],
    },
    data: { finishedAt: now, outcome: "unconfirmed" },
  });
  const due = await db.contributionMailOutbox.findMany({
    where: { finishedAt: null, ...claimableAttempts, availableAt: { lte: now } },
    select: { id: true },
    orderBy: [{ availableAt: "asc" }, { id: "asc" }],
    take: 20,
  });
  for (const row of due) await deliverContributionMail(row.id);
  return due.length;
}
