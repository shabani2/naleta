import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { newId } from "@/lib/slug";
import { sendContributionMail, smtpErrorKind, type ContributionMail } from "./email";

type Kind = ContributionMail["kind"];
export type MailTicket = { id: string; kind: Kind };
const MAX_ATTEMPTS = 5;
const LEASE_MS = 120_000;

export async function enqueueContributionMail(
  tx: Prisma.TransactionClient, contributionId: string, kind: Kind, recipientUserId?: string,
): Promise<MailTicket> {
  const id = newId();
  await tx.contributionMailOutbox.create({ data: { id, contributionId, kind, recipientUserId } });
  return { id, kind };
}

async function resolveMessage(contributionId: string, kind: string, recipientUserId: string | null): Promise<ContributionMail | null> {
  const env = getEnv();
  const row = await db.contribution.findUnique({
    where: { id: contributionId },
    select: { id: true, publicReference: true, submitterEmail: true, status: true, assignedTo: { select: { id: true, isActive: true, email: true } } },
  });
  if (!row?.submitterEmail) return null; // dossier effacé après mise en file
  const reference = row.publicReference;
  if (kind === "new-for-admin" && env.MAIL_ADMIN_TO) return { kind, reference, id: row.id, email: env.MAIL_ADMIN_TO };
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
    where: { id, finishedAt: null, attempts: { lt: MAX_ATTEMPTS }, availableAt: { lte: now } },
    data: { attempts: { increment: 1 }, availableAt: leaseUntil },
  });
  if (!claim.count) return;
  const row = await db.contributionMailOutbox.findUniqueOrThrow({ where: { id } });
  const where = { id, finishedAt: null, attempts: row.attempts };
  try {
    const message = await resolveMessage(row.contributionId, row.kind, row.recipientUserId);
    if (message) await sendContributionMail(env, message);
    await db.contributionMailOutbox.updateMany({ where, data: { finishedAt: new Date(), outcome: message ? "sent" : "skipped" } });
  } catch (error) {
    const terminal = row.attempts >= MAX_ATTEMPTS;
    await db.contributionMailOutbox.updateMany({
      where,
      data: terminal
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
    where: { finishedAt: null, attempts: { gte: MAX_ATTEMPTS }, availableAt: { lte: now } },
    data: { finishedAt: now, outcome: "unconfirmed" },
  });
  const due = await db.contributionMailOutbox.findMany({
    where: { finishedAt: null, attempts: { lt: MAX_ATTEMPTS }, availableAt: { lte: now } },
    select: { id: true },
    orderBy: [{ availableAt: "asc" }, { id: "asc" }],
    take: 20,
  });
  for (const row of due) await deliverContributionMail(row.id);
  return due.length;
}
