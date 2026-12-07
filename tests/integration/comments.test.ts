import { createHmac, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createVisitorComment, getPublicComments, moderateVisitorComment } from "@/features/comments/service";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import type { SessionUser } from "@/lib/permissions";
import type { CommentTarget } from "@/features/comments/validation";

const describeDb = process.env["TEST_DATABASE_URL"] ? describe : describe.skip;

describeDb("commentaires modérés : PostgreSQL isolé", () => {
  const [staffId, categoryId, articleId, portraitId, videoId, mediaId, privateMediaId] = Array.from({ length: 7 }, () => randomUUID());
  const actor: SessionUser = { id: staffId, role: "EDITOR", displayName: "Rédaction", email: `redaction-${staffId}@example.invalid`, isActive: true, sessionVersion: 0 };
  const publicTargets: CommentTarget[] = [
    { kind: "article", id: articleId }, { kind: "portrait", id: portraitId }, { kind: "video", id: videoId }, { kind: "photo", id: mediaId },
  ];
  const payload = { name: "Lectrice de Kinshasa", body: "Ce témoignage me rappelle le travail de mon quartier." };
  const origins: string[] = [];
  const nextOrigin = () => { const id = randomUUID(); origins.push(id); return id; };
  const added: string[] = [];
  const doc = { type: "doc", content: [] };
  const published = { status: "PUBLISHED" as const, publishedAt: new Date(Date.now() - 60_000) };

  beforeAll(async () => {
    await db.user.create({ data: { id: staffId, email: actor.email, displayName: actor.displayName, passwordHash: "unused", role: "EDITOR" } });
    await db.category.create({ data: { id: categoryId, name: "Initiatives", slug: categoryId } });
    for (const id of [mediaId, privateMediaId]) await db.mediaAsset.create({ data: { id, storageKey: id, mimeType: "image/webp", byteSize: 100, uploaderId: staffId } });
    await db.article.create({ data: { id: articleId, slug: articleId, authorId: staffId, categoryId, title: "Histoire de quartier", excerpt: "Une initiative collective.", bodyJson: doc, bodyText: "Le témoignage.", coverMediaId: mediaId, ...published } });
    await db.portrait.create({ data: { id: portraitId, slug: portraitId, authorId: staffId, fullName: "Une bibliothécaire", profession: "Bibliothécaire", bioExcerpt: "Un lieu pour lire.", bodyJson: doc, bodyText: "Le portrait.", ...published } });
    await db.video.create({ data: { id: videoId, slug: videoId, authorId: staffId, categoryId, title: "Un outil retrouvé", excerpt: "Le reportage.", descriptionJson: doc, descriptionText: "La vidéo.", provider: "YOUTUBE", providerVideoId: "j-vW5f7JSYg", sourceUrl: "https://www.youtube.com/watch?v=j-vW5f7JSYg", ...published } });
  });

  afterAll(async () => {
    const originHashes = origins.map((origin) => createHmac("sha256", getEnv().AUTH_SECRET).update(`visitor-comment:${origin}`).digest("hex"));
    await db.visitorCommentAttempt.deleteMany({ where: { originHash: { in: originHashes } } });
    await db.auditEvent.deleteMany({ where: { actorId: staffId } });
    await db.article.deleteMany({ where: { id: articleId } });
    await db.portrait.deleteMany({ where: { id: portraitId } });
    await db.video.deleteMany({ where: { id: videoId } });
    await db.mediaAsset.deleteMany({ where: { id: { in: [mediaId, privateMediaId] } } });
    await db.category.deleteMany({ where: { id: categoryId } });
    await db.user.deleteMany({ where: { id: staffId } });
    await db.$disconnect();
  });

  it("ne rend aucun commentaire public avant validation, pour chacune des quatre cibles", async () => {
    for (const target of publicTargets) {
      expect(await createVisitorComment(target, payload, nextOrigin())).toBe("received");
      expect(await getPublicComments(target)).toEqual([]);
    }
    const rows = await db.visitorComment.findMany({ where: { OR: [{ articleId }, { portraitId }, { videoId }, { mediaId }] } });
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(row.status).toBe("PENDING");
      added.push(row.id);
      expect(await moderateVisitorComment(null, { id: row.id, expected: "PENDING", decision: "APPROVED" })).toBe("forbidden");
      expect(await moderateVisitorComment({ ...actor, isActive: false }, { id: row.id, expected: "PENDING", decision: "APPROVED" })).toBe("forbidden");
      expect(await moderateVisitorComment(actor, { id: row.id, expected: "PENDING", decision: "APPROVED" })).toBe("updated");
      expect(await moderateVisitorComment(actor, { id: row.id, expected: "PENDING", decision: "REJECTED" })).toBe("conflict");
    }
    for (const target of publicTargets) {
      expect(await getPublicComments(target)).toEqual([expect.objectContaining({ body: payload.body, displayName: payload.name })]);
    }
    expect(await moderateVisitorComment(actor, { id: rows.find((row) => row.videoId === videoId)!.id, expected: "APPROVED", decision: "REJECTED" })).toBe("updated");
    expect(await getPublicComments({ kind: "video", id: videoId })).toEqual([]);
    const audit = await db.auditEvent.findMany({ where: { entityId: { in: added } } });
    expect(audit).toHaveLength(5);
    expect(JSON.stringify(audit)).not.toContain(payload.body);
    expect(JSON.stringify(audit)).not.toContain(payload.name);
  });

  it("ne montre ni n’accepte d’avis sur une cible non publique ou retirée", async () => {
    const origin = nextOrigin();
    await db.article.update({ where: { id: articleId }, data: { status: "ARCHIVED" } });
    await db.portrait.update({ where: { id: portraitId }, data: { publishedAt: new Date(Date.now() + 24 * 60 * 60_000) } });
    try {
      for (const target of [publicTargets[0], publicTargets[1], publicTargets[3], { kind: "photo", id: privateMediaId } as const]) {
        expect(await getPublicComments(target)).toBeNull();
        expect(await createVisitorComment(target, payload, origin)).toBe("unavailable");
      }
    } finally {
      await db.article.update({ where: { id: articleId }, data: published });
      await db.portrait.update({ where: { id: portraitId }, data: published });
    }
  });

  it("sérialise le quota : six envois par origine et par fenêtre", async () => {
    const origin = nextOrigin();
    const results = await Promise.all(Array.from({ length: 8 }, () => createVisitorComment(publicTargets[2], payload, origin)));
    expect(results.filter((result) => result === "received")).toHaveLength(6);
    expect(results.filter((result) => result === "limited")).toHaveLength(2);
  });
});
