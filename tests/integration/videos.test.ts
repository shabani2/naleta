/**
 * Intégration : workflow vidéos + garde-fou bibliothèque sur PostgreSQL de test isolé.
 * Base distincte obligatoire : TEST_DATABASE_URL (jamais la base locale réelle).
 * Exécution : `pnpm test:integration` avec TEST_DATABASE_URL renseignée.
 */
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { hashPassword } from "@/lib/password";
import { deleteMedia } from "@/features/media/service";
import {
  archiveVideo,
  createVideo,
  deleteVideo,
  getPublicVideoBySlug,
  listPublishedArticlesForVideo,
  listPublishedPortraitsForVideo,
  listPublishedVideosForArticle,
  listPublicVideos,
  publishVideo,
  reopenVideoToDraft,
  setVideoArticles,
  setVideoPortraits,
  submitVideoForReview,
  updateVideo,
} from "@/features/videos/service";
import { createPortrait } from "@/features/portraits/service";
import {
  createDraft as createArticle,
  publish as publishArticle,
  submitForReview as submitArticle,
  updateDraft as updateArticle,
} from "@/features/articles/service";
import type { SessionUser } from "@/lib/permissions";

const TEST_URL = process.env["TEST_DATABASE_URL"];
const describeDb = TEST_URL ? describe : describe.skip;

describeDb("workflow vidéos + bibliothèque (PostgreSQL de test)", () => {
  let prisma: PrismaClient;
  let admin: SessionUser;
  let editor: SessionUser;
  let categoryId: string;

  const body = (text: string): unknown => ({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  });

  async function currentVersion(id: string): Promise<number> {
    const row = await prisma.video.findUniqueOrThrow({ where: { id }, select: { version: true } });
    return row.version;
  }

  beforeAll(async () => {
    prisma = new PrismaClient({
      adapter: new PrismaPg(new Pool({ connectionString: TEST_URL })),
    });
    if (!TEST_URL || /localhost:5433|127\.0\.0\.1:5433/.test(TEST_URL)) {
      throw new Error("TEST_DATABASE_URL doit désigner une base de test isolée");
    }
    const suffix = randomUUID().slice(0, 8);
    const adminRow = await prisma.user.create({
      data: {
        id: randomUUID(),
        email: `admin-v-${suffix}@test.naleta.cd`,
        displayName: "Admin Vidéos",
        passwordHash: await hashPassword("Mot-de-passe-test-123"),
        role: "ADMIN",
      },
    });
    const editorRow = await prisma.user.create({
      data: {
        id: randomUUID(),
        email: `redac-v-${suffix}@test.naleta.cd`,
        displayName: "Rédacteur Vidéos",
        passwordHash: await hashPassword("Mot-de-passe-test-123"),
        role: "EDITOR",
      },
    });
    admin = { ...adminRow, role: "ADMIN" };
    editor = { ...editorRow, role: "EDITOR" };
    const category = await prisma.category.create({
      data: { id: randomUUID(), name: `Vidéos ${suffix}`, slug: `videos-test-${suffix}` },
    });
    categoryId = category.id;
  });

  it("rejette les URL non YouTube/Vimeo dès la création", async () => {
    const bad = await createVideo(editor, {
      title: "Vidéo interdite",
      excerpt: "Chapô",
      sourceUrl: "https://example.com/film.mp4",
      categoryId,
    });
    expect(bad.ok).toBe(false);

    const xss = await createVideo(editor, {
      title: "Vidéo XSS",
      excerpt: "Chapô",
      sourceUrl: "javascript:alert(1)",
      categoryId,
    });
    expect(xss.ok).toBe(false);
  });

  it("rédacteur crée, admin publie, liaisons visibles des deux côtés, retrait", async () => {
    const created = await createVideo(editor, {
      title: "Reportage test",
      excerpt: "Chapô de test",
      sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      categoryId,
      descriptionJson: body("Description de démonstration."),
      durationSeconds: 754,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const id = created.data.id;

    await expect(getPublicVideoBySlug(created.data.slug)).resolves.toBeNull();

    // Rédacteur ne peut pas publier ; description avec image inline refusée.
    const forbidden = await publishVideo(editor, id, await currentVersion(id));
    expect(forbidden.ok).toBe(false);
    const withImage = await updateVideo(editor, id, {
      descriptionJson: {
        type: "doc",
        content: [{ type: "image", attrs: { assetId: "quelconque", alt: "Test" } }],
      },
      expectedVersion: await currentVersion(id),
    });
    expect(withImage.ok).toBe(false);

    const submitted = await submitVideoForReview(editor, id, await currentVersion(id));
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;

    // Liaisons : publier un article et le lier, visibles des deux côtés.
    const articleMedia = await prisma.mediaAsset.create({
      data: {
        id: randomUUID(),
        storageKey: `test/liaison-v-${randomUUID()}.jpg`,
        mimeType: "image/jpeg",
        byteSize: 10,
        altText: "Photo de liaison vidéo",
        uploaderId: admin.id,
      },
    });
    const article = await createArticle(editor, {
      title: "Histoire liée à la vidéo",
      excerpt: "Chapô de liaison",
      categoryId,
      bodyJson: body("Corps de liaison"),
    });
    expect(article.ok).toBe(true);
    if (!article.ok) return;
    expect((await updateVideo(admin, id, { thumbnailMediaId: articleMedia.id, expectedVersion: await currentVersion(id) })).ok).toBe(true);
    const withCover = await updateArticle(admin, article.data.id, {
      coverMediaId: articleMedia.id,
      expectedVersion: article.data.version,
    });
    expect(withCover.ok).toBe(true);
    if (!withCover.ok) return;
    const articleSubmitted = await submitArticle(admin, article.data.id, withCover.data.version);
    expect(articleSubmitted.ok).toBe(true);
    if (!articleSubmitted.ok) return;
    const articlePublished = await publishArticle(admin, article.data.id, articleSubmitted.data.version);
    expect(articlePublished.ok).toBe(true);
    if (!articlePublished.ok) return;

    const portrait = await createPortrait(editor, {
      fullName: "Témoin Vidéo",
      profession: "Artisan",
      bioExcerpt: "Témoigne dans la vidéo.",
      bodyJson: body("Récit du témoin."),
    });
    expect(portrait.ok).toBe(true);
    if (!portrait.ok) return;

    const linkArticles = await setVideoArticles(admin, id, [article.data.id], await currentVersion(id));
    expect(linkArticles.ok).toBe(true);
    const linkPortraits = await setVideoPortraits(admin, id, [portrait.data.id], await currentVersion(id));
    expect(linkPortraits.ok).toBe(true);

    const published = await publishVideo(admin, id, await currentVersion(id));
    expect(published.ok).toBe(true);
    if (!published.ok) return;

    await expect(getPublicVideoBySlug(published.data.slug)).resolves.not.toBeNull();
    const listed = await listPublicVideos({ page: 1, pageSize: 10 });
    expect(listed.items.some((v) => v.id === id)).toBe(true);

    const visibleArticles = await listPublishedArticlesForVideo(id);
    expect(visibleArticles.map((a) => a.id)).toContain(article.data.id);
    const reciprocal = await listPublishedVideosForArticle(article.data.id);
    expect(reciprocal.map((v) => v.id)).toContain(id);
    // Portrait brouillon : relation invisible des deux côtés.
    expect(await listPublishedPortraitsForVideo(id)).toEqual([]);

    // Retrait : vidéo et relations invisibles ; suppression refusée.
    const archived = await archiveVideo(admin, id, await currentVersion(id));
    expect(archived.ok).toBe(true);
    await expect(getPublicVideoBySlug(published.data.slug)).resolves.toBeNull();
    expect(await listPublishedArticlesForVideo(id)).toEqual([]);
    if (!archived.ok) return;
    const deleted = await deleteVideo(admin, id, await currentVersion(id));
    expect(deleted.ok).toBe(false);
  });

  it("conserve la miniature facultative et exige son texte alternatif lorsqu’elle existe", async () => {
    const created = await createVideo(admin, { title: "Un sujet sans miniature", excerpt: "Une vidéo externe.", sourceUrl: "https://vimeo.com/123456789", categoryId, descriptionJson: body("Description du sujet.") });
    expect(created.ok).toBe(true); if (!created.ok) throw Error("Vidéo absente");
    const id = created.data.id;
    expect((await submitVideoForReview(admin, id, await currentVersion(id))).ok).toBe(true);
    expect((await publishVideo(admin, id, await currentVersion(id))).ok).toBe(true);
    expect((await archiveVideo(admin, id, await currentVersion(id))).ok).toBe(true);
    expect((await reopenVideoToDraft(admin, id, await currentVersion(id))).ok).toBe(true);
    const image = await prisma.mediaAsset.create({ data: { id: randomUUID(), storageKey: `test/${randomUUID()}.png`, mimeType: "image/png", byteSize: 1, uploaderId: admin.id } });
    expect((await updateVideo(admin, id, { thumbnailMediaId: image.id, expectedVersion: await currentVersion(id) })).ok).toBe(true);
    expect((await submitVideoForReview(admin, id, await currentVersion(id))).ok).toBe(true);
    expect((await publishVideo(admin, id, await currentVersion(id))).ok).toBe(false);
    expect((await prisma.video.findUniqueOrThrow({ where: { id } })).status).toBe("IN_REVIEW");
    expect((await updateVideo(admin, id, { thumbnailAltText: "Vue du sujet", expectedVersion: await currentVersion(id) })).ok).toBe(true);
    expect((await publishVideo(admin, id, await currentVersion(id))).ok).toBe(true);
  });

  it("bibliothèque : suppression gardée (couverture, inline) et reprise fichier", async () => {
    const cover = await prisma.mediaAsset.create({
      data: {
        id: randomUUID(),
        storageKey: `test/garde-${randomUUID()}.jpg`,
        mimeType: "image/jpeg",
        byteSize: 10,
        altText: "Photo gardée",
        uploaderId: admin.id,
      },
    });
    const inline = await prisma.mediaAsset.create({
      data: {
        id: randomUUID(),
        storageKey: `test/inline-${randomUUID()}.jpg`,
        mimeType: "image/jpeg",
        byteSize: 10,
        altText: "Photo inline",
        uploaderId: admin.id,
      },
    });
    const free = await prisma.mediaAsset.create({
      data: {
        id: randomUUID(),
        storageKey: `test/libre-${randomUUID()}.jpg`,
        mimeType: "image/jpeg",
        byteSize: 10,
        altText: "Photo libre",
        uploaderId: admin.id,
      },
    });

    // Article brouillon avec couverture + image inline.
    const draft = await createArticle(editor, {
      title: "Brouillon garde-fou",
      excerpt: "Chapô",
      categoryId,
      bodyJson: {
        type: "doc",
        content: [{ type: "image", attrs: { assetId: inline.id, alt: "Photo inline" } }],
      },
    });
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;
    const withCover = await updateArticle(editor, draft.data.id, {
      coverMediaId: cover.id,
      expectedVersion: draft.data.version,
    });
    expect(withCover.ok).toBe(true);

    // Couverture et inline : suppression refusée même sur brouillon.
    expect((await deleteMedia(admin, cover.id)).ok).toBe(false);
    expect((await deleteMedia(admin, inline.id)).ok).toBe(false);
    // Rédacteur ne peut pas supprimer.
    expect((await deleteMedia(editor, free.id)).ok).toBe(false);

    // Média libre : suppression ok, fichier absent en test (reprise documentée).
    const removed = await deleteMedia(admin, free.id);
    expect(removed.ok).toBe(true);
    if (removed.ok) expect(removed.data.fileRemoved).toBe(false);
  });
});
