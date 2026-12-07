import type { Prisma, PrismaClient } from "@prisma/client";

export type AuditAction =
  | "user.created"
  | "user.updated"
  | "user.password_reset"
  | "user.password_changed"
  | "user.sessions_revoked"
  | "settings.updated"
  | "category.deleted"
  | "article.created"
  | "article.updated"
  | "article.submitted"
  | "article.returned"
  | "article.published"
  | "article.archived"
  | "article.reopened"
  | "article.deleted"
  | "category.created"
  | "category.updated"
  | "category.deactivated"
  | "media.uploaded"
  | "media.deleted"
  | "comment.moderated"
  | "contribution.rectified"
  | "contribution.erased"
  | "contribution.received"
  | "contribution.review_started"
  | "contribution.assigned"
  | "contribution.note_added"
  | "contribution.reply_posted"
  | "contribution.info_requested"
  | "contribution.accepted"
  | "contribution.rejected"
  | "contribution.converted"
  | "contribution.archived"
  | "auth.login_failed"
  | "auth.login_succeeded";

export interface AuditInput {
  action: AuditAction;
  entityType: string;
  entityId?: string;
  actorId?: string | null;
  requestId?: string;
  /** Métadonnées filtrées : identifiants, statuts et motifs uniquement, jamais de PII. */
  metadata?: Record<string, string | number | boolean | null>;
}

const FORBIDDEN_METADATA_KEYS = [
  "reason",
  "note",
  "story",
  "email",
  "password",
  "token",
  "secret",
  "name",
  "contact",
  "address",
  "phone",
];

/** Retire toute clé pouvant contenir des données personnelles. */
export function sanitizeMetadata(
  metadata: AuditInput["metadata"],
): Prisma.InputJsonValue | undefined {
  if (!metadata) return undefined;
  const clean: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(metadata)) {
    const lower = key.toLowerCase();
    if (FORBIDDEN_METADATA_KEYS.some((banned) => lower.includes(banned))) continue;
    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      clean[key] = value;
    }
  }
  return clean as Prisma.InputJsonValue;
}

type AuditClient = { auditEvent: PrismaClient["auditEvent"] };

/** Journalise un événement append-only (sans PII brute). */
export async function audit(client: AuditClient, input: AuditInput): Promise<void> {
  const { randomUUID } = await import("node:crypto");
  await client.auditEvent.create({
    data: {
      id: randomUUID(),
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      actorId: input.actorId ?? null,
      requestId: input.requestId,
      metadata: sanitizeMetadata(input.metadata),
    },
  });
}
