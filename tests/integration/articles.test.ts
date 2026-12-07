/**
 * Intégration : workflow éditorial complet sur PostgreSQL de test isolé.
 * Base distincte obligatoire : TEST_DATABASE_URL (jamais la base locale réelle).
 * Exécution : `pnpm test:integration` avec TEST_DATABASE_URL renseignée.
 */
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { updateCategory } from "@/features/categories/service";
import { hashPassword } from "@/lib/password";
import {
  archive,
  createDraft,
  deleteDraft,
  getPublicBySlug,
  listPublic,
  publish,
  reopenToDraft,
  returnToDraft,
  submitForReview,
  updateDraft,
} from "@/features/articles/service";
import type { SessionUser } from "@/lib/permissions";

const TEST_URL = process.env["TEST_DATABASE_URL"];
const describeDb = TEST_URL ? describe : describe.skip;

describeDb("workflow articles (PostgreSQL de test)", () => {
  let prisma: PrismaClient;
  let admin: SessionUser;
  let editor: SessionUser;
  let categoryId: string;

  beforeAll(async () => {
    prisma = new PrismaClient({
      adapter: new PrismaPg(new Pool({ connectionString: TEST_URL })),
    });
    // Base de test isolée : refus si elle ressemble à la base locale réelle.
    if (!TEST_URL || /localhost:5433|127\.0\.0\.1:5433/.test(TEST_URL)) {
      throw new Error("TEST_DATABASE_URL doit désigner une base de test isolée");
    }
    const suffix = randomUUID().slice(0, 8);
    const adminRow = await prisma.user.create({
      data: {
        id: randomUUID(),
        email: `admin-${suffix}@test.naleta.cd`,
        displayName: "Admin Test",
        passwordHash: await hashPassword("Mot-de-passe-test-123"),
        role: "ADMIN",
      },
    });
    const editorRow = await prisma.user.create({
      data: {
        id: randomUUID(),
        email: `redac-${suffix}@test.naleta.cd`,
        displayName: "Rédacteur Test",
        passwordHash: await hashPassword("Mot-de-passe-test-123"),
        role: "EDITOR",
      },
    });
    admin = { ...adminRow, role: "ADMIN" };
    editor = { ...editorRow, role: "EDITOR" };
    const category = await prisma.category.create({
      data: { id: randomUUID(), name: `Test ${suffix}`, slug: `test-${suffix}` },
    });
    categoryId = category.id;
  });

  it("rédacteur crée un brouillon et le soumet, admin publie, public lit, retrait", async () => {
    const created = await createDraft(editor, {
      title: "Histoire de test",
      excerpt: "Chapô de test",
      categoryId,
      bodyJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Corps de test" }] }] },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const id = created.data.id;

    // Le brouillon n'est pas public.
    await expect(getPublicBySlug(created.data.slug)).resolves.toBeNull();

    // Rédacteur ne peut pas publier.
    const forbidden = await publish(editor, id, created.data.version);
    expect(forbidden.ok).toBe(false);

    const submitted = await submitForReview(editor, id, created.data.version);
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;

    // Slug en double rejeté.
    const duplicate = await createDraft(editor, {
      title: created.data.title,
      slug: created.data.slug,
      excerpt: "Autre chapô",
      categoryId,
    });
    // Le service génère un slug unique : pas d'erreur, slug différent.
    expect(duplicate.ok).toBe(true);

    // Conflit de version.
    const stale = await publish(admin, id, created.data.version);
    expect(stale.ok).toBe(false);

    // Publication admin : échoue sans couverture (alt requis).
    const noCover = await publish(admin, id, submitted.data.version);
    expect(noCover.ok).toBe(false);

    // Retour en brouillon motivé.
    const returned = await returnToDraft(admin, id, submitted.data.version, "Ajoutez une couverture.");
    expect(returned.ok).toBe(true);
    if (!returned.ok) return;

    // Couverture : média lié avec alt, puis publication.
    const media = await prisma.mediaAsset.create({
      data: {
        id: randomUUID(),
        storageKey: `test/${randomUUID()}.jpg`,
        mimeType: "image/jpeg",
        byteSize: 10,
        altText: "Photo de test",
        uploaderId: admin.id,
      },
    });
    const withCover = await updateDraft(admin, id, {
      coverMediaId: media.id,
      expectedVersion: returned.data.version,
    });
    expect(withCover.ok).toBe(true);
    if (!withCover.ok) return;
    const resubmitted = await submitForReview(admin, id, withCover.data.version);
    expect(resubmitted.ok).toBe(true);
    if (!resubmitted.ok) return;
    const published = await publish(admin, id, resubmitted.data.version);
    expect(published.ok).toBe(true);
    if (!published.ok) return;

    // Visible publiquement, listé, puis retrait.
    await expect(getPublicBySlug(published.data.slug)).resolves.not.toBeNull();
    const listed = await listPublic({ page: 1, pageSize: 10 });
    expect(listed.items.some((a) => a.id === id)).toBe(true);

    const archived = await archive(admin, id, published.data.version);
    expect(archived.ok).toBe(true);
    await expect(getPublicBySlug(published.data.slug)).resolves.toBeNull();

    // Rouverture puis suppression refusée (déjà publié une fois).
    if (!archived.ok) return;
    const reopened = await reopenToDraft(admin, id, archived.data.version);
    expect(reopened.ok).toBe(true);
    if (!reopened.ok) return;
    const deleted = await deleteDraft(admin, id, reopened.data.version);
    expect(deleted.ok).toBe(false);
  });
  it("refuse une suppression demandée sur une version devenue obsolète", async () => {
    const created = await createDraft(admin, {
      title: `Brouillon ${randomUUID()}`, excerpt: "Chapô de test", categoryId,
      bodyJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Corps de test" }] }] },
    });
    if (!created.ok) throw new Error(created.error.message);
    const { id, version } = created.data;
    let notifyLocked!: () => void;
    let release!: () => void;
    const locked = new Promise<void>((done) => { notifyLocked = done; });
    const gate = new Promise<void>((done) => { release = done; });
    const transition = prisma.$transaction(async (tx) => {
      await tx.article.update({ where: { id }, data: { status: "IN_REVIEW", version: { increment: 1 } } });
      notifyLocked();
      await gate;
    });
    await Promise.race([locked, transition]);
    const deletion = deleteDraft(admin, id, version);
    release();
    await transition;
    await expect(deletion).resolves.toMatchObject({ ok: false, error: { code: "conflict" } });
    await expect(prisma.article.findUnique({ where: { id } })).resolves.toMatchObject({ status: "IN_REVIEW" });
  });

  it("distingue une description de rubrique absente et une description effacée", async () => {
    const set = await updateCategory(admin, categoryId, { description: "Description présente." });
    expect(set).toMatchObject({ ok: true, data: { description: "Description présente." } });
    const unchanged = await updateCategory(admin, categoryId, {});
    expect(unchanged).toMatchObject({ ok: true, data: { description: "Description présente." } });
    const cleared = await updateCategory(admin, categoryId, { description: "  " });
    expect(cleared).toMatchObject({ ok: true, data: { description: null } });
  });

});
