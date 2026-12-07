import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import { db } from "@/lib/db";
import { uploadCoverImage, deleteMedia, listMedias, isMediaPublic } from "@/features/media/service";
import type { SessionUser } from "@/lib/permissions";

describe.skipIf(!process.env["TEST_DATABASE_URL"])("médias : noms, quota et concurrence", () => {
  let admin: SessionUser;
  let image: Buffer;
  const created: string[] = [];
  beforeAll(async () => {
    admin = await db.user.create({ data: { id: randomUUID(), email: `${randomUUID()}@example.test`, displayName: "Rédaction médias", role: "ADMIN", passwordHash: "not-a-login-hash" } });
    image = await sharp({ create: { width: 32, height: 18, channels: 3, background: "#0759c7" } }).png().toBuffer();
  });
  afterAll(async () => { for (const id of created) await deleteMedia(admin, id); await db.$disconnect(); });
  it("recherche le nom sans rechercher ou exposer le chemin de stockage", async () => {
    const uploaded = await uploadCoverImage(admin, { buffer: image, filename: "C:\\images\\cacao-origine.png", altText: "Fèves sur une table" });
    expect(uploaded.ok).toBe(true); if (!uploaded.ok) throw Error("Image absente"); created.push(uploaded.data.id);
    const row = await db.mediaAsset.findUniqueOrThrow({ where: { id: uploaded.data.id } });
    expect(row.originalFilename).toBe("cacao-origine.png");
    const result = await listMedias(admin, { q: "cacao-origine" });
    expect(result.ok && result.data.items.map(x => x.id)).toContain(row.id);
    expect(JSON.stringify(result)).not.toContain(row.storageKey);
    const internal = await listMedias(admin, { q: row.storageKey });
    expect(internal.ok && internal.data.total).toBe(0);
  });
  it("refuse deux suppressions concurrentes du même média sans exception", async () => {
    const uploaded = await uploadCoverImage(admin, { buffer: image, filename: "atelier.png" });
    expect(uploaded.ok).toBe(true); if (!uploaded.ok) throw Error("Image absente");
    const results = await Promise.all([deleteMedia(admin, uploaded.data.id), deleteMedia(admin, uploaded.data.id)]);
    expect(results.filter(r => r.ok)).toHaveLength(1);
    expect(await db.mediaAsset.findUnique({ where: { id: uploaded.data.id } })).toBeNull();
  });
  it("conserve le média référencé pendant deux suppressions concurrentes", async () => {
    const uploaded = await uploadCoverImage(admin, { buffer: image, filename: "couverture.png" });
    expect(uploaded.ok).toBe(true); if (!uploaded.ok) throw Error("Image absente"); created.push(uploaded.data.id);
    const category = await db.category.create({ data: { id: randomUUID(), name: "Couvertures", slug: randomUUID() } });
    const article = await db.article.create({ data: { id: randomUUID(), title: "Une couverture à conserver", slug: randomUUID(), excerpt: "Récit", bodyJson: { type: "doc", content: [] }, bodyText: "", categoryId: category.id, authorId: admin.id, coverMediaId: uploaded.data.id } });
    try {
      const results = await Promise.all([deleteMedia(admin, uploaded.data.id), deleteMedia(admin, uploaded.data.id)]);
      expect(results.every(r => !r.ok && r.error.code === "conflict")).toBe(true);
      expect((await db.article.findUniqueOrThrow({ where: { id: article.id } })).coverMediaId).toBe(uploaded.data.id);
    } finally { await db.article.delete({ where: { id: article.id } }); }
  });
  it("n’accepte qu’une dernière image lorsque deux envois atteignent le quota", async () => {
    const actor = await db.user.create({ data: { id: randomUUID(), email: `${randomUUID()}@example.test`, displayName: "Quota médias", role: "EDITOR", passwordHash: "not-a-login-hash" } });
    await db.mediaAsset.createMany({ data: Array.from({ length: 49 }, () => ({ id: randomUUID(), storageKey: `quota/${randomUUID()}.png`, mimeType: "image/png", byteSize: 1, uploaderId: actor.id })) });
    const results = await Promise.all([1, 2].map(n => uploadCoverImage(actor, { buffer: image, filename: `quota-${n}.png` })));
    expect(results.filter(r => r.ok)).toHaveLength(1);
    expect(results.filter(r => !r.ok && r.error.code === "rate_limited")).toHaveLength(1);
    expect(await db.mediaAsset.count({ where: { uploaderId: actor.id } })).toBe(50);
    for (const result of results) if (result.ok) created.push(result.data.id);
  });
  it("contrôle les cinq types de référence et révoque la dernière référence publique", async () => {
    const category = await db.category.create({ data: { id: randomUUID(), name: "Visibilité des médias", slug: randomUUID() } });
    const media = await Promise.all(Array.from({ length: 5 }, () => db.mediaAsset.create({ data: { id: randomUUID(), storageKey: `visibility/${randomUUID()}.png`, mimeType: "image/png", byteSize: 1, uploaderId: admin.id } })));
    const common = { authorId: admin.id, categoryId: category.id, status: "PUBLISHED" as const, publishedAt: new Date() };
    const article = await db.article.create({ data: { ...common, id: randomUUID(), title: "Images du récit", slug: randomUUID(), excerpt: "Récit", bodyJson: { type: "doc", content: [] }, bodyText: "Récit", coverMediaId: media[0]!.id } });
    const portrait = await db.portrait.create({ data: { ...common, id: randomUUID(), fullName: "Rédaction visuelle", slug: randomUUID(), profession: "Iconographie", bioExcerpt: "Préparation", bodyJson: { type: "doc", content: [] }, bodyText: "Récit", coverMediaId: media[1]!.id } });
    const video = await db.video.create({ data: { ...common, id: randomUUID(), title: "Images du film", slug: randomUUID(), excerpt: "Film", descriptionJson: { type: "doc", content: [] }, descriptionText: "Film", sourceUrl: "https://vimeo.com/123456789", provider: "VIMEO", providerVideoId: "123456789", thumbnailMediaId: media[2]!.id } });
    await db.articleMedia.create({ data: { articleId: article.id, mediaId: media[3]!.id } });
    await db.portraitMedia.create({ data: { portraitId: portrait.id, mediaId: media[4]!.id } });
    expect(await Promise.all(media.map(asset => isMediaPublic(asset.id)))).toEqual([true, true, true, true, true]);
    await db.article.update({ where: { id: article.id }, data: { status: "ARCHIVED" } });
    await db.portrait.update({ where: { id: portrait.id }, data: { publishedAt: new Date(Date.now() + 86_400_000) } });
    await db.video.update({ where: { id: video.id }, data: { status: "DRAFT" } });
    expect(await Promise.all(media.map(asset => isMediaPublic(asset.id)))).toEqual([false, false, false, false, false]);
    await db.video.update({ where: { id: video.id }, data: { status: "PUBLISHED", thumbnailMediaId: media[3]!.id } });
    expect(await isMediaPublic(media[3]!.id)).toBe(true);
    await db.video.update({ where: { id: video.id }, data: { status: "ARCHIVED" } });
    expect(await isMediaPublic(media[3]!.id)).toBe(false);
  });
});
