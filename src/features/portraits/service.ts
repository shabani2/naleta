import type { Language } from "@/features/i18n/language";
import type { ArticleStatus, Prisma } from "@prisma/client";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { fail, type ServiceResult } from "@/lib/errors";
import { can, type SessionUser } from "@/lib/permissions";
import { newId, slugify, uniqueSlug } from "@/lib/slug";

import { isUniqueError, VersionConflictError } from "@/features/articles/service";
import { BodyValidationError, isEmptyBodyText, parseAndValidateBody } from "@/features/articles/tiptap";

import {
  createPortraitSchema,
  updatePortraitSchema,
  type CreatePortraitInput,
  type UpdatePortraitInput,
} from "./schemas";
import type { TipTapDoc } from "@/features/articles/tiptap";
import { slugSchema } from "@/features/articles/schemas";
import { syncInlineMedia } from "@/features/media/service";

import {
  portraitContactSnapshot, portraitContactUpdateSchema, publicPortraitContact,
  type PortraitContactFields,
} from "./contact";

export const PORTRAIT_PUBLIC_PAGE_SIZE = 12;
export const PORTRAIT_MAX_PAGE_SIZE = 50;

const portraitInclude = {
  category: true,
  author: { select: { displayName: true } },
  coverMedia: { select: { altText: true, credit: true } },
} as const;

export type PublicPortraitItem = Prisma.PortraitGetPayload<{
  include: typeof portraitInclude;
  omit: { publicContact: true };
}>;

export interface PublicPortraitList {
  items: PublicPortraitItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function publishedFilter(now: Date): Prisma.PortraitWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: now } };
}

function toServiceError(error: unknown): { code: "conflict" | "validation"; message: string } {
  if (error instanceof BodyValidationError) {
    return { code: "validation", message: error.message };
  }
  return { code: "validation", message: "Contenu invalide" };
}

async function assertSlugFree(slug: string, excludeId?: string): Promise<boolean> {
  const existing = await db.portrait.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

function denied(user: SessionUser, action: Parameters<typeof can>[1]): ServiceResult<never> | null {
  if (!can(user, action)) {
    return { ok: false, error: fail("forbidden", "Action non autorisée pour votre rôle") };
  }
  return null;
}

function parseAchievements(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string").slice(0, 10);
}

/** Crée un brouillon de portrait (rédacteur ou admin). */
export async function createPortrait(
  user: SessionUser,
  raw: CreatePortraitInput,
  sourceLanguage: Language = "fr",
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.create");
  if (no) return no;
  const parsed = createPortraitSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Portrait invalide") };
  }
  if (parsed.data.categoryId) {
    const category = await db.category.findFirst({
      where: { id: parsed.data.categoryId, isActive: true },
    });
    if (!category) {
      return { ok: false, error: fail("validation", "Catégorie inconnue ou désactivée") };
    }
  }
  let bodyJson: Prisma.InputJsonValue = { type: "doc", content: [] };
  let bodyText = "";
  let bodyDoc: TipTapDoc = { type: "doc", content: [] };
  if (parsed.data.bodyJson !== undefined) {
    try {
      const validated = parseAndValidateBody(parsed.data.bodyJson);
      bodyJson = validated.doc as unknown as Prisma.InputJsonValue;
      bodyText = validated.text;
      bodyDoc = validated.doc;
    } catch (error) {
      const mapped = toServiceError(error);
      return { ok: false, error: fail(mapped.code, mapped.message) };
    }
  }
  const slug = slugify(parsed.data.slug || parsed.data.fullName) || "portrait";
  const slugCheck = slugSchema.safeParse(slug);
  if (!slugCheck.success) {
    return { ok: false, error: fail("validation", "Slug invalide : vérifiez le nom") };
  }
  const finalSlug = await uniqueSlug(slug, async (s) => !(await assertSlugFree(s)));
  try {
    const portrait = await db.$transaction(async (tx) => {
      const created = await tx.portrait.create({
        data: {
          sourceLanguage,
          id: newId(),
          fullName: parsed.data.fullName,
          slug: finalSlug,
          profession: parsed.data.profession,
          locationLabel: parsed.data.locationLabel,
          province: parsed.data.province,
          bioExcerpt: parsed.data.bioExcerpt,
          bodyJson,
          bodyText,
          achievements: (parsed.data.achievements ?? []) as unknown as Prisma.InputJsonValue,
          skills: parsed.data.skills ?? [],
          categoryId: parsed.data.categoryId,
          authorId: user.id,
        },
      });
      await syncInlineMedia(tx, "portrait", created.id, bodyDoc);
      await audit(tx, {
        action: "article.created",
        entityType: "Portrait",
        entityId: created.id,
        actorId: user.id,
        metadata: { slug: created.slug, status: created.status },
      });
      return created;
    });
    return { ok: true, data: { id: portrait.id, slug: portrait.slug } };
  } catch (error) {
    if (isUniqueError(error)) {
      return { ok: false, error: fail("conflict", "Slug déjà utilisé pour un autre portrait") };
    }
    throw error;
  }
}

/** Récupère un portrait interne pour le back-office. */
export async function getInternalPortraitById(
  user: SessionUser,
  id: string,
): Promise<ServiceResult<Prisma.PortraitGetPayload<{ include: { category: true } }>>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const portrait = await db.portrait.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!portrait) return { ok: false, error: fail("not_found", "Portrait introuvable") };
  return { ok: true, data: portrait };
}

/** Modifie un brouillon ou un portrait en relecture (admin uniquement pour la revue). */
export async function updatePortrait(
  user: SessionUser,
  id: string,
  raw: UpdatePortraitInput,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const parsed = updatePortraitSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Modifications invalides") };
  }
  const current = await db.portrait.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Portrait introuvable") };
  if (current.status !== "DRAFT" && current.status !== "IN_REVIEW") {
    return {
      ok: false,
      error: fail("conflict", "Portrait non modifiable : retirez-le d'abord de la publication"),
    };
  }
  if (current.status === "IN_REVIEW" && user.role !== "ADMIN") {
    return {
      ok: false,
      error: fail("forbidden", "Relecture en cours : seul un administrateur peut modifier"),
    };
  }
  const { expectedVersion, coverAltText, coverCredit, ...fields } = parsed.data;

  if (fields.slug && current.firstPublishedAt) {
    return { ok: false, error: fail("conflict", "Slug figé après la première publication") };
  }
  if (fields.slug && !(await assertSlugFree(slugify(fields.slug), id))) {
    return { ok: false, error: fail("conflict", "Slug déjà utilisé") };
  }
  if (fields.categoryId) {
    const category = await db.category.findFirst({
      where: { id: fields.categoryId, isActive: true },
    });
    if (!category) {
      return { ok: false, error: fail("validation", "Catégorie inconnue ou désactivée") };
    }
  }
  let bodyJson: Prisma.InputJsonValue | undefined;
  let bodyText: string | undefined;
  let bodyDoc: TipTapDoc | undefined;
  if (fields.bodyJson !== undefined) {
    try {
      const validated = parseAndValidateBody(fields.bodyJson);
      bodyJson = validated.doc as unknown as Prisma.InputJsonValue;
      bodyText = validated.text;
      bodyDoc = validated.doc;
    } catch (error) {
      const mapped = toServiceError(error);
      return { ok: false, error: fail(mapped.code, mapped.message) };
    }
  }
  // Champs réservés à l'administrateur (mise en avant, autorisation vérifiée).
  if ((fields.featured !== undefined || fields.authorizationConfirmed !== undefined) && user.role !== "ADMIN") {
    return { ok: false, error: fail("forbidden", "Mise en avant et autorisation réservées à l'administrateur") };
  }

  const data: Prisma.PortraitUncheckedUpdateManyInput = {
    ...(fields.fullName ? { fullName: fields.fullName } : {}),
    ...(fields.slug ? { slug: slugify(fields.slug) } : {}),
    ...(fields.profession ? { profession: fields.profession } : {}),
    ...(fields.locationLabel !== undefined
      ? { locationLabel: fields.locationLabel || null }
      : {}),
    ...(fields.province !== undefined ? { province: fields.province } : {}),
    ...(fields.bioExcerpt ? { bioExcerpt: fields.bioExcerpt } : {}),
    ...(fields.categoryId !== undefined
      ? fields.categoryId
        ? { categoryId: fields.categoryId }
        : { categoryId: null }
      : {}),
    ...(bodyJson !== undefined ? { bodyJson, bodyText: bodyText ?? "" } : {}),
    ...(fields.achievements !== undefined
      ? { achievements: fields.achievements as unknown as Prisma.InputJsonValue }
      : {}),
    ...(fields.skills !== undefined ? { skills: fields.skills } : {}),
    ...(fields.coverMediaId !== undefined
      ? fields.coverMediaId
        ? { coverMediaId: fields.coverMediaId }
        : { coverMediaId: null }
      : {}),
    ...(fields.seoTitle !== undefined ? { seoTitle: fields.seoTitle } : {}),
    ...(fields.seoDescription !== undefined ? { seoDescription: fields.seoDescription } : {}),
    ...(fields.featured !== undefined ? { featured: fields.featured } : {}),
    ...(fields.authorizationConfirmed !== undefined
      ? { authorizationConfirmed: fields.authorizationConfirmed }
      : {}),
  };

  try {
    const updated = await db.$transaction(async (tx) => {
      if (coverAltText !== undefined || coverCredit !== undefined) {
        const targetId =
          fields.coverMediaId !== undefined ? fields.coverMediaId : current.coverMediaId;
        if (!targetId) {
          throw new BodyValidationError("Aucune photo à légender");
        }
        await tx.mediaAsset.update({
          where: { id: targetId },
          data: {
            ...(coverAltText !== undefined ? { altText: coverAltText || null } : {}),
            ...(coverCredit !== undefined ? { credit: coverCredit || null } : {}),
          },
        });
      }
      const result = await tx.portrait.updateMany({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      });
      if (result.count === 0) throw new VersionConflictError();
      const fresh = await tx.portrait.findUniqueOrThrow({ where: { id } });
      if (bodyDoc !== undefined) {
        await syncInlineMedia(tx, "portrait", id, bodyDoc);
      }
      await audit(tx, {
        action: "article.updated",
        entityType: "Portrait",
        entityId: id,
        actorId: user.id,
        metadata: { status: fresh.status, version: fresh.version },
      });
      return fresh;
    });
    return { ok: true, data: { id: updated.id, slug: updated.slug } };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return {
        ok: false,
        error: fail("conflict", "Portrait modifié entre-temps : rechargez avant d'enregistrer"),
      };
    }
    if (error instanceof BodyValidationError) {
      return { ok: false, error: fail("validation", error.message) };
    }
    if (isUniqueError(error)) {
      return { ok: false, error: fail("conflict", "Slug déjà utilisé") };
    }
    throw error;
  }
}

async function transition(
  user: SessionUser,
  id: string,
  expectedVersion: number,
  from: ArticleStatus[],
  to: ArticleStatus,
  action: "article.submitted" | "article.returned" | "article.published" | "article.archived" | "article.reopened",
  apply: (tx: Prisma.TransactionClient) => Promise<Prisma.PortraitUpdateInput>,
  metadata?: Record<string, string | number | boolean | null>,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const current = await db.portrait.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Portrait introuvable") };
  if (!from.includes(current.status)) {
    return { ok: false, error: fail("conflict", "Transition impossible dans cet état") };
  }
  try {
    const updated = await db.$transaction(async (tx) => {
      const data = await apply(tx);
      const result = await tx.portrait.updateMany({
        where: { id, version: expectedVersion },
        data: { ...data, status: to, version: { increment: 1 } },
      });
      if (result.count === 0) throw new VersionConflictError();
      const fresh = await tx.portrait.findUniqueOrThrow({ where: { id } });
      await audit(tx, {
        action,
        entityType: "Portrait",
        entityId: id,
        actorId: user.id,
        metadata: { from: current.status, to, ...metadata },
      });
      return fresh;
    });
    return { ok: true, data: { id: updated.id, slug: updated.slug } };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return {
        ok: false,
        error: fail("conflict", "Portrait modifié entre-temps : rechargez avant de continuer"),
      };
    }
    if (error instanceof BodyValidationError) {
      return { ok: false, error: fail("validation", error.message) };
    }
    throw error;
  }
}

function readyForReview(portrait: { fullName: string; profession: string; bioExcerpt: string; bodyText: string }): string | null {
  if (!portrait.fullName.trim()) return "Nom requis pour la relecture";
  if (!portrait.profession.trim()) return "Profession requise pour la relecture";
  if (!portrait.bioExcerpt.trim()) return "Résumé requis pour la relecture";
  if (isEmptyBodyText(portrait.bodyText)) return "Récit vide : écrivez le portrait avant de soumettre";
  return null;
}

/** Soumet un brouillon en relecture (auteur ou admin). */
export async function submitPortraitForReview(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.submit");
  if (no) return no;
  const current = await db.portrait.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Portrait introuvable") };
  if (user.role !== "ADMIN" && current.authorId !== user.id) {
    return { ok: false, error: fail("forbidden", "Vous ne pouvez soumettre que vos portraits") };
  }
  const blocker = readyForReview(current);
  if (blocker) return { ok: false, error: fail("validation", blocker) };
  if (current.categoryId) {
    const category = await db.category.findFirst({
      where: { id: current.categoryId, isActive: true },
    });
    if (!category) {
      return { ok: false, error: fail("validation", "Catégorie désactivée : choisissez-en une autre") };
    }
  }
  return transition(user, id, expectedVersion, ["DRAFT"], "IN_REVIEW", "article.submitted", async () => ({
    reviewReason: null,
  }));
}

/** Retourne un portrait en brouillon avec motif (admin uniquement). */
export async function returnPortraitToDraft(
  user: SessionUser,
  id: string,
  expectedVersion: number,
  reason: string,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.publish");
  if (no) return no;
  const motive = reason.trim();
  if (!motive) return { ok: false, error: fail("validation", "Motif du retour requis") };
  if (motive.length > 2000) return { ok: false, error: fail("validation", "Motif trop long") };
  return transition(user, id, expectedVersion, ["IN_REVIEW"], "DRAFT", "article.returned", async () => ({
    reviewReason: motive,
  }));
}

async function checkPublishable(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const portrait = await db.portrait.findUnique({
    where: { id },
    include: { coverMedia: true, category: true },
  });
  if (!portrait) return { ok: false, error: "Portrait introuvable" };
  const blocker = readyForReview(portrait);
  if (blocker) return { ok: false, error: blocker };
  if (portrait.categoryId && !portrait.category?.isActive) {
    return { ok: false, error: "Catégorie désactivée" };
  }
  if (!portrait.authorizationConfirmed) {
    return { ok: false, error: "Autorisation de la personne photographiée à confirmer avant publication" };
  }
  if (!portrait.coverMedia) return { ok: false, error: "Photo du portrait requise pour publier" };
  if (!portrait.coverMedia.altText?.trim()) {
    return { ok: false, error: "Texte alternatif de la photo requis pour publier" };
  }
  return { ok: true };
}

/** Publie un portrait relu (admin uniquement). Date fixée serveur, jamais future. */
export async function publishPortrait(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.publish");
  if (no) return no;
  const check = await checkPublishable(id);
  if (!check.ok) return { ok: false, error: fail("validation", check.error) };
  const now = new Date();
  return transition(user, id, expectedVersion, ["IN_REVIEW"], "PUBLISHED", "article.published", async (tx) => {
    const current = await tx.portrait.findUniqueOrThrow({ where: { id } });
    return {
      publishedAt: now,
      firstPublishedAt: current.firstPublishedAt ?? now,
      reviewReason: null,
    };
  }, { authorization: true });
}

/** Retire un portrait publié (admin uniquement). */
export async function archivePortrait(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.unpublish");
  if (no) return no;
  return transition(user, id, expectedVersion, ["PUBLISHED"], "ARCHIVED", "article.archived", async () => ({}));
}

/** Rouvre un portrait archivé en brouillon (admin uniquement). */
export async function reopenPortraitToDraft(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.unpublish");
  if (no) return no;
  return transition(user, id, expectedVersion, ["ARCHIVED"], "DRAFT", "article.reopened", async () => ({
    publishedAt: null,
  }));
}

/** Supprime un brouillon inédit sans référence éditoriale (admin uniquement). */
export async function deletePortrait(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string }>> {
  const permissionError = denied(user, "article.delete");
  if (permissionError) return permissionError;
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1) {
    return { ok: false, error: fail("validation", "Version invalide. Rechargez la fiche.") };
  }
  return db.$transaction(async (tx): Promise<ServiceResult<{ id: string }>> => {
    // Verrouiller avant la lecture : les transitions et références concurrentes
    // ne doivent pas invalider l'état vérifié avant la suppression.
    await tx.$queryRaw`SELECT id FROM "Portrait" WHERE id = ${id} FOR UPDATE`;
    const current = await tx.portrait.findUnique({
      where: { id },
      include: { _count: { select: { articles: true, videos: true } }, conversion: { select: { id: true } } },
    });
    if (!current) return { ok: false, error: fail("not_found", "Portrait introuvable") };
    if (current.version !== expectedVersion) {
      return { ok: false, error: fail("conflict", "Contenu modifié ailleurs. Rechargez la fiche.") };
    }
    if (current.status !== "DRAFT" || current.firstPublishedAt) {
      return { ok: false, error: fail("conflict", "Suppression réservée aux brouillons jamais publiés.") };
    }
    if (current.conversion || Object.values(current._count).some((count) => count > 0)) {
      return { ok: false, error: fail("conflict", "Brouillon lié à un contenu. Retirez d’abord ses liaisons.") };
    }
    await tx.portrait.delete({ where: { id } });
    await audit(tx, {
      action: "article.deleted",
      entityType: "Portrait",
      entityId: id,
      actorId: user.id,
      metadata: { slug: current.slug },
    });
    return { ok: true, data: { id } };
  });
}

/**
 * Remplace les liaisons articles d'un portrait (DRAFT ou IN_REVIEW admin).
 * Les identifiants sont validés ; paires uniques (skipDuplicates).
 */
export async function setPortraitArticles(
  user: SessionUser,
  portraitId: string,
  articleIds: string[],
  expectedVersion: number,
): Promise<ServiceResult<{ count: number }>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const current = await db.portrait.findUnique({ where: { id: portraitId } });
  if (!current) return { ok: false, error: fail("not_found", "Portrait introuvable") };
  if (current.status !== "DRAFT" && !(current.status === "IN_REVIEW" && user.role === "ADMIN")) {
    return { ok: false, error: fail("conflict", "Liaisons modifiables uniquement avant publication") };
  }
  const uniqueIds = [...new Set(articleIds)];
  if (uniqueIds.length > 50) {
    return { ok: false, error: fail("validation", "50 articles liés maximum") };
  }
  const existing = await db.article.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true },
  });
  if (existing.length !== uniqueIds.length) {
    return { ok: false, error: fail("validation", "Un article lié est introuvable") };
  }
  try {
    const result = await db.$transaction(async (tx) => {
      const bumped = await tx.portrait.updateMany({
        where: { id: portraitId, version: expectedVersion },
        data: { version: { increment: 1 } },
      });
      if (bumped.count === 0) throw new VersionConflictError();
      await tx.articlePortrait.deleteMany({ where: { portraitId } });
      if (uniqueIds.length > 0) {
        await tx.articlePortrait.createMany({
          data: uniqueIds.map((articleId) => ({ articleId, portraitId })),
          skipDuplicates: true,
        });
      }
      await audit(tx, {
        action: "article.updated",
        entityType: "Portrait",
        entityId: portraitId,
        actorId: user.id,
        metadata: { linkedArticles: uniqueIds.length },
      });
      return { count: uniqueIds.length };
    });
    return { ok: true, data: result };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return {
        ok: false,
        error: fail("conflict", "Portrait modifié entre-temps : rechargez avant de continuer"),
      };
    }
    throw error;
  }
}

/** Articles liés à un portrait (usage interne : tous statuts). */
export async function listLinkedArticles(
  user: SessionUser,
  portraitId: string,
): Promise<ServiceResult<{ id: string; title: string; slug: string; status: ArticleStatus }[]>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const links = await db.articlePortrait.findMany({
    where: { portraitId },
    include: { article: { select: { id: true, title: true, slug: true, status: true } } },
    orderBy: { article: { updatedAt: "desc" } },
  });
  return { ok: true, data: links.map((l) => l.article) };
}

/** Gestion séparée : un administrateur peut retirer des coordonnées sans dépublier le portrait. */
export async function updatePortraitContact(
  user: SessionUser,
  id: string,
  raw: unknown,
): Promise<ServiceResult<{ slug: string }>> {
  const no = denied(user, "article.publish");
  if (no) return no;
  const parsed = portraitContactUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", parsed.error.issues[0]?.message ?? "Coordonnées invalides") };
  }
  const { fields, confirmedPublic, expectedVersion } = parsed.data;
  const now = new Date();
  const publicContact = portraitContactSnapshot(fields, confirmedPublic, now);
  try {
    return await db.$transaction(async (tx) => {
      const changed = await tx.portrait.updateMany({
        where: { id, version: expectedVersion },
        data: { publicContact, version: { increment: 1 } },
      });
      if (changed.count !== 1) throw new VersionConflictError();
      const portrait = await tx.portrait.findUniqueOrThrow({ where: { id }, select: { slug: true } });
      await audit(tx, {
        action: "article.updated",
        entityType: "Portrait",
        entityId: id,
        actorId: user.id,
        metadata: { purpose: "portrait-public-channels", authorizedPublic: "consent" in publicContact, fieldCount: Object.values(fields).filter(Boolean).length },
      });
      return { ok: true, data: portrait };
    });
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return { ok: false, error: fail("conflict", "Portrait modifié entre-temps : rechargez avant d’enregistrer les coordonnées") };
    }
    throw error;
  }
}

/** Lecture publique : portrait publié uniquement. */
export async function getPublicPortraitBySlug(
  slug: string,
): Promise<(PublicPortraitItem & { contact: PortraitContactFields | null }) | null> {
  const portrait = await db.portrait.findFirst({
    where: { slug, ...publishedFilter(new Date()) },
    include: portraitInclude,
  });
  if (!portrait) return null;
  const { publicContact, ...visible } = portrait;
  return { ...visible, contact: publicPortraitContact(publicContact) };
}

/** Liste publique paginée (filtres catégorie et province sur valeurs renseignées). */
export async function listPublicPortraits(options: {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  province?: string;
  featuredOnly?: boolean;
}): Promise<PublicPortraitList> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(PORTRAIT_MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? PORTRAIT_PUBLIC_PAGE_SIZE));
  const where: Prisma.PortraitWhereInput = {
    ...publishedFilter(new Date()),
    ...(options.categorySlug ? { category: { slug: options.categorySlug } } : {}),
    ...(options.province ? { province: options.province } : {}),
    ...(options.featuredOnly ? { featured: true } : {}),
  };
  const [total, items] = await db.$transaction([
    db.portrait.count({ where }),
    db.portrait.findMany({
      where,
      include: portraitInclude,
      omit: { publicContact: true },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Histoires publiées liées à un portrait publié (visible des deux côtés uniquement). */
export async function listPublishedArticlesForPortrait(portraitId: string): Promise<{ id: string; title: string; slug: string; excerpt: string }[]> {
  const now = new Date();
  const links = await db.articlePortrait.findMany({
    where: {
      portraitId,
      portrait: { status: "PUBLISHED", publishedAt: { lte: now } },
      article: { status: "PUBLISHED", publishedAt: { lte: now } },
    },
    include: { article: { select: { id: true, title: true, slug: true, excerpt: true } } },
    orderBy: { article: { publishedAt: "desc" } },
  });
  return links.map((l) => l.article);
}

/** Portraits publiés liés à un article publié (réciproque). */
export async function listPublishedPortraitsForArticle(articleId: string): Promise<{ id: string; fullName: string; slug: string; profession: string }[]> {
  const now = new Date();
  const links = await db.articlePortrait.findMany({
    where: {
      articleId,
      article: { status: "PUBLISHED", publishedAt: { lte: now } },
      portrait: { status: "PUBLISHED", publishedAt: { lte: now } },
    },
    include: { portrait: { select: { id: true, fullName: true, slug: true, profession: true } } },
    orderBy: { portrait: { publishedAt: "desc" } },
  });
  return links.map((l) => l.portrait);
}

/** Liste interne pour le back-office. */
export async function listAdminPortraits(
  user: SessionUser,
  options: { page?: number; pageSize?: number; status?: ArticleStatus },
): Promise<ServiceResult<PublicPortraitList>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(PORTRAIT_MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? 20));
  const where: Prisma.PortraitWhereInput = {
    ...(options.status ? { status: options.status } : {}),
  };
  const [total, items] = await db.$transaction([
    db.portrait.count({ where }),
    db.portrait.findMany({
      where,
      include: portraitInclude,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    ok: true,
    data: { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  };
}

export { parseAchievements };

const homePortraitSelect = {
  id: true, slug: true, fullName: true, profession: true, locationLabel: true, province: true, coverMediaId: true,
  category: { select: { name: true } },
  coverMedia: { select: { altText: true } },
  bioExcerpt: true, skills: true,
} as const;
export type PortraitCardItem = Prisma.PortraitGetPayload<{ select: typeof homePortraitSelect }>;

export async function listHomePortraits(featuredOnly = false): Promise<PortraitCardItem[]> {
  return db.portrait.findMany({
    where: { ...publishedFilter(new Date()), ...(featuredOnly ? { featured: true } : {}) },
    select: homePortraitSelect,
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: 3,
  });
}
