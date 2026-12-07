/**
 * Intégration : workflow portraits + liaisons articles sur PostgreSQL de test isolé.
 * Base distincte obligatoire : TEST_DATABASE_URL (jamais la base locale réelle).
 * Exécution : `pnpm test:integration` avec TEST_DATABASE_URL renseignée.
 */
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { hashPassword } from "@/lib/password";
import {
  createDraft as createArticle,
  publish as publishArticle,
  submitForReview as submitArticle,
  updateDraft as updateArticle,
} from "@/features/articles/service";
import {
  archivePortrait,
  createPortrait,
  deletePortrait,
  getPublicPortraitBySlug,
  listPublishedArticlesForPortrait,
  listPublishedPortraitsForArticle,
  listPublicPortraits,
  publishPortrait,
  setPortraitArticles,
  submitPortraitForReview,
  updatePortrait,
  updatePortraitContact,
} from "@/features/portraits/service";
import type { SessionUser } from "@/lib/permissions";

const TEST_URL = process.env["TEST_DATABASE_URL"];
const describeDb = TEST_URL ? describe : describe.skip;

describeDb("workflow portraits (PostgreSQL de test)", () => {
  let prisma: PrismaClient;
  let admin: SessionUser;
  let editor: SessionUser;
  let categoryId: string;

  const body = (text: string): unknown => ({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  });

  // createPortrait ne renvoie que { id, slug } : relire la version courante.
  async function currentVersion(id: string): Promise<number> {
    const row = await prisma.portrait.findUniqueOrThrow({ where: { id }, select: { version: true } });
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
        email: `admin-p-${suffix}@test.naleta.cd`,
        displayName: "Admin Portraits",
        passwordHash: await hashPassword("Mot-de-passe-test-123"),
        role: "ADMIN",
      },
    });
    const editorRow = await prisma.user.create({
      data: {
        id: randomUUID(),
        email: `redac-p-${suffix}@test.naleta.cd`,
        displayName: "Rédacteur Portraits",
        passwordHash: await hashPassword("Mot-de-passe-test-123"),
        role: "EDITOR",
      },
    });
    admin = { ...adminRow, role: "ADMIN" };
    editor = { ...editorRow, role: "EDITOR" };
    const category = await prisma.category.create({
      data: { id: randomUUID(), name: `Portraits ${suffix}`, slug: `portraits-test-${suffix}` },
    });
    categoryId = category.id;
  });

  it("rédacteur crée, admin publie après autorisation + photo, relation visible des deux côtés", async () => {
    const created = await createPortrait(editor, {
      fullName: "Aline Mbuyi",
      profession: "Entrepreneuse",
      province: "Nord-Kivu",
      bioExcerpt: "Fonde une coopérative solaire.",
      categoryId,
      achievements: ["Coopérative solaire à Goma"],
      bodyJson: body("Récit de démonstration pour le portrait."),
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const id = created.data.id;

    // Brouillon invisible publiquement.
    await expect(getPublicPortraitBySlug(created.data.slug)).resolves.toBeNull();

    // Rédacteur ne peut pas publier.
    const forbidden = await publishPortrait(editor, id, await currentVersion(id));
    expect(forbidden.ok).toBe(false);

    const submitted = await submitPortraitForReview(editor, id, await currentVersion(id));
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;

    // Publication refusée sans autorisation vérifiée ni photo.
    const blocked = await publishPortrait(admin, id, await currentVersion(id));
    expect(blocked.ok).toBe(false);

    // Photo avec alt + autorisation admin, puis publication.
    const media = await prisma.mediaAsset.create({
      data: {
        id: randomUUID(),
        storageKey: `test/portrait-${randomUUID()}.jpg`,
        mimeType: "image/jpeg",
        byteSize: 10,
        altText: "Portrait de test",
        uploaderId: admin.id,
      },
    });
    const withCover = await updatePortrait(admin, id, {
      coverMediaId: media.id,
      authorizationConfirmed: true,
      expectedVersion: await currentVersion(id),
    });
    expect(withCover.ok).toBe(true);
    if (!withCover.ok) return;
    expect((await prisma.portrait.findUniqueOrThrow({ where: { id } })).achievements).toEqual(["Coopérative solaire à Goma"]);

    // Liaison article : invisible tant que l'article est brouillon, visible des deux côtés après.
    const article = await createArticle(editor, {
      title: "Histoire liée au portrait",
      excerpt: "Chapô de liaison",
      categoryId,
      bodyJson: body("Corps de liaison"),
    });
    expect(article.ok).toBe(true);
    if (!article.ok) return;
    const linked = await setPortraitArticles(admin, id, [article.data.id], await currentVersion(id));
    expect(linked.ok).toBe(true);

    const published = await publishPortrait(admin, id, await currentVersion(id));
    expect(published.ok).toBe(true);
    if (!published.ok) return;

    // Visible publiquement et listé (filtre province exacte).
    await expect(getPublicPortraitBySlug(published.data.slug)).resolves.not.toBeNull();
    const filtered = await listPublicPortraits({ page: 1, pageSize: 10, province: "Nord-Kivu" });
    expect(filtered.items.some((p) => p.id === id)).toBe(true);
    const otherProvince = await listPublicPortraits({ page: 1, pageSize: 10, province: "Kinshasa" });
    expect(otherProvince.items.some((p) => p.id === id)).toBe(false);

    const beforePublish = await listPublishedArticlesForPortrait(id);
    expect(beforePublish).toEqual([]);
    const reciprocalBefore = await listPublishedPortraitsForArticle(article.data.id);
    expect(reciprocalBefore).toEqual([]);

    // Publication de l'article : la relation devient visible des deux côtés.
    const articleMedia = await prisma.mediaAsset.create({
      data: {
        id: randomUUID(),
        storageKey: `test/liaison-${randomUUID()}.jpg`,
        mimeType: "image/jpeg",
        byteSize: 10,
        altText: "Photo de liaison",
        uploaderId: admin.id,
      },
    });
    const articleWithCover = await updateArticle(admin, article.data.id, {
      coverMediaId: articleMedia.id,
      expectedVersion: article.data.version,
    });
    expect(articleWithCover.ok).toBe(true);
    if (!articleWithCover.ok) return;
    const articleSubmitted = await submitArticle(admin, article.data.id, articleWithCover.data.version);
    expect(articleSubmitted.ok).toBe(true);
    if (!articleSubmitted.ok) return;
    const articlePublished = await publishArticle(admin, article.data.id, articleSubmitted.data.version);
    expect(articlePublished.ok).toBe(true);
    if (!articlePublished.ok) return;

    const visible = await listPublishedArticlesForPortrait(id);
    expect(visible.map((a) => a.id)).toContain(article.data.id);
    const reciprocal = await listPublishedPortraitsForArticle(article.data.id);
    expect(reciprocal.map((p) => p.id)).toContain(id);

    // Les coordonnées sont indépendantes du statut et réservées à l’administrateur.
    const version = await currentVersion(id);
    const contact = { email: "atelier@example.com", linkedin: "https://www.linkedin.com/in/atelier" };
    const requested = { fields: contact, confirmedPublic: true, expectedVersion: version };
    const deniedContact = await updatePortraitContact(editor, id, requested);
    expect(deniedContact.ok ? null : deniedContact.error.code).toBe("forbidden");
    expect((await updatePortraitContact(admin, id, { ...requested, confirmedPublic: false })).ok).toBe(true);
    expect((await getPublicPortraitBySlug(published.data.slug))?.contact).toBeNull();
    const stale = await updatePortraitContact(admin, id, requested);
    expect(stale.ok ? null : stale.error.code).toBe("conflict");
    expect((await updatePortraitContact(admin, id, { ...requested, expectedVersion: await currentVersion(id) })).ok).toBe(true);
    expect((await getPublicPortraitBySlug(published.data.slug))?.contact).toEqual(contact);
    expect((await listPublicPortraits({ province: "Nord-Kivu" })).items.find((p) => p.id === id))
      .not.toHaveProperty("publicContact");
    expect((await updatePortraitContact(admin, id, { ...requested, confirmedPublic: false, expectedVersion: await currentVersion(id) })).ok).toBe(true);
    expect((await getPublicPortraitBySlug(published.data.slug))?.contact).toBeNull();

    // Retrait : le portrait disparaît du public et la relation aussi.
    const archived = await archivePortrait(admin, id, await currentVersion(id));
    expect(archived.ok).toBe(true);
    await expect(getPublicPortraitBySlug(published.data.slug)).resolves.toBeNull();

    // Suppression refusée (déjà publié une fois).
    if (!archived.ok) return;
    const deleted = await deletePortrait(admin, id, await currentVersion(id));
    expect(deleted.ok).toBe(false);
  });

  it("conserve le brouillon lié et autorise sa suppression après déliaison", async () => {
    const created = await createPortrait(editor, {
      fullName: "Portrait Éphémère",
      profession: "Artiste",
      bioExcerpt: "Brouillon de test.",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const article = await createArticle(editor, { title: "Une histoire à relier", excerpt: "Un récit à préparer.", categoryId });
    expect(article.ok).toBe(true);
    if (!article.ok) throw new Error("Article de référence absent");
    expect((await setPortraitArticles(admin, created.data.id, [article.data.id], await currentVersion(created.data.id))).ok).toBe(true);
    const refused = await deletePortrait(admin, created.data.id, await currentVersion(created.data.id));
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.error.code).toBe("conflict");
    expect(await prisma.portrait.findUnique({ where: { id: created.data.id } })).not.toBeNull();
    expect(await prisma.articlePortrait.count({ where: { portraitId: created.data.id } })).toBe(1);
    expect((await setPortraitArticles(admin, created.data.id, [], await currentVersion(created.data.id))).ok).toBe(true);
    const deleted = await deletePortrait(admin, created.data.id, await currentVersion(created.data.id));
    expect(deleted.ok).toBe(true);
  });
});
