import { createHmac } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { isMediaPublic } from "@/features/media/service";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { can, type SessionUser } from "@/lib/permissions";
import { newId } from "@/lib/slug";
import type { CommentTarget } from "./validation";

function targetFilter(target: CommentTarget) {
  return {
    article: { articleId: target.id },
    portrait: { portraitId: target.id },
    video: { videoId: target.id },
    photo: { mediaId: target.id },
  }[target.kind];
}

async function isPublished(target: CommentTarget, client: Prisma.TransactionClient) {
  const where = { id: target.id, status: "PUBLISHED", publishedAt: { lte: new Date() } } as const;
  const select = { id: true };
  switch (target.kind) {
    case "article": return !!await client.article.findFirst({ where, select });
    case "portrait": return !!await client.portrait.findFirst({ where, select });
    case "video": return !!await client.video.findFirst({ where, select });
    case "photo": return isMediaPublic(target.id, client);
  }
}

export async function getPublicComments(target: CommentTarget) {
  return db.$transaction(async (tx) => {
    if (!await isPublished(target, tx)) return null;
    return tx.visitorComment.findMany({
      where: { ...targetFilter(target), status: "APPROVED" },
      select: { id: true, displayName: true, body: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 30,
    });
  }, { isolationLevel: "RepeatableRead" });
}

type VisitorInput = { name: string; body: string };
export async function createVisitorComment(target: CommentTarget, input: VisitorInput, trustedIp: string | null) {
  const originHash = createHmac("sha256", getEnv().AUTH_SECRET)
    .update(`visitor-comment:${trustedIp ?? "shared"}`).digest("hex");
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${originHash}, 0))::text`;
    if (!await isPublished(target, tx)) return "unavailable" as const;
    const now = Date.now();
    const count = await tx.visitorCommentAttempt.count({
      where: { originHash, createdAt: { gte: new Date(now - (trustedIp ? 15 : 1) * 60_000) } },
    });
    if (count >= (trustedIp ? 6 : 20)) return "limited" as const;
    await tx.visitorCommentAttempt.create({ data: { id: newId(), originHash } });
    await tx.visitorComment.create({
      data: { ...targetFilter(target), id: newId(), displayName: input.name, body: input.body },
    });
    return "received" as const;
  });
}

export async function moderateVisitorComment(
  user: SessionUser | null,
  input: { id: string; expected: "PENDING" | "APPROVED" | "REJECTED"; decision: "APPROVED" | "REJECTED" },
) {
  if (!user || !can(user, "comment.moderate")) return "forbidden" as const;
  return db.$transaction(async (tx) => {
    const { count } = await tx.visitorComment.updateMany({
      where: { id: input.id, status: input.expected },
      data: { status: input.decision, moderatedAt: new Date() },
    });
    if (!count) return "conflict" as const;
    await audit(tx, {
      actorId: user.id,
      action: "comment.moderated",
      entityType: "VisitorComment",
      entityId: input.id,
      metadata: { previousStatus: input.expected, status: input.decision },
    });
    return "updated" as const;
  });
}
