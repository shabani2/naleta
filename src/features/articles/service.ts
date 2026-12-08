import type { Language } from "@/features/i18n/language";
import type { Article, ArticleStatus, Prisma } from "@prisma/client";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { fail, type ServiceResult } from "@/lib/errors";
import { can, type SessionUser } from "@/lib/permissions";
import { newId, slugify, uniqueSlug } from "@/lib/slug";

import {
  createArticleSchema,
  slugSchema,
  updateArticleSchema,
  type CreateArticleInput,
  type UpdateArticleInput,
} from "./schemas";
import { isEmptyBodyText, parseAndValidateBody, BodyValidationError, type TipTapDoc } from "./tiptap";
import { syncInlineMedia } from "@/features/media/service";

export const PUBLIC_PAGE_SIZE = 12;
export const ADMIN_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

const publicInclude = {
  category: true,
  author: { select: { displayName: true } },
  coverMedia: { select: { altText: true, credit: true } },
} as const;

export type PublicArticleListItem = Prisma.ArticleGetPayload<{
  include: typeof publicInclude;
}>;

export interface PublicListResult {
  items: PublicArticleListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function orderByStable(): Prisma.ArticleOrderByWithRelationInput[] {
  return [{ publishedAt: "desc" }, { id: "desc" }];
}

function publishedFilter(now: Date): Prisma.ArticleWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: now } };
}

function toServiceError(error: unknown): { code: "conflict" | "validation"; message: string } {
  if (error instanceof BodyValidationError) {
    return { code: "validation", message: error.message };
  }
  return { code: "validation", message: "Contenu invalide" };
}

/** Vérifie que le slug est libre (hors article exclu). */
async function assertSlugFree(slug: string, excludeId?: string): Promise<boolean> {
  const existing = await db.article.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

async function getActiveCategory(categoryId: string) {
  return db.category.findFirst({ where: { id: categoryId, isActive: true } });
}

function requirePermission(
  user: SessionUser,
  action: Parameters<typeof can>[1],
): ServiceResult<never> | null {
  if (!can(user, action)) {
    return {
      ok: false,
      error: fail("forbidden", "Action non autorisée pour votre rôle"),
    };
  }
  return null;
}

/** Crée un brouillon (rédacteur ou admin). Corps vide autorisé au stade brouillon. */
export async function createDraft(
  user: SessionUser,
  raw: CreateArticleInput,
  sourceLanguage: Language = "fr",
): Promise<ServiceResult<Article>> {
  const denied = requirePermission(user, "article.create");
  if (denied) return denied;
  const parsed = createArticleSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Article invalide") };
  }
  const category = await getActiveCategory(parsed.data.categoryId);
  if (!category) {
    return { ok: false, error: fail("validation", "Catégorie inconnue ou désactivée") };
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
  const slug = parsed.data.slug
    ? slugify(parsed.data.slug) || slugify(parsed.data.title)
    : slugify(parsed.data.title);
  const slugCheck = slugSchema.safeParse(slug);
  if (!slugCheck.success) {
    return { ok: false, error: fail("validation", "Slug invalide : vérifiez le titre") };
  }
  const finalSlug = await uniqueSlug(slug, async (s) => !(await assertSlugFree(s)));
  try {
    const article = await db.$transaction(async (tx) => {
      const created = await tx.article.create({
        data: {
          sourceLanguage,
          id: newId(),
          title: parsed.data.title,
          slug: finalSlug,
          excerpt: parsed.data.excerpt,
          bodyJson,
          bodyText,
          categoryId: parsed.data.categoryId,
          authorId: user.id,
        },
      });
      await syncInlineMedia(tx, "article", created.id, bodyDoc);
      await audit(tx, {
        action: "article.created",
        entityType: "Article",
        entityId: created.id,
        actorId: user.id,
        metadata: { slug: created.slug, status: created.status },
      });
      return created;
    });
    return { ok: true, data: article };
  } catch (error) {
    if (isUniqueError(error)) {
      return { ok: false, error: fail("conflict", "Slug déjà utilisé : modifiez le titre ou le slug") };
    }
    throw error;
  }
}

export function isUniqueError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

interface EditableArticle extends Article {
  category: { isActive: boolean };
}

/** Récupère un article interne (brouillon inclus) pour le back-office. */
export async function getInternalById(
  user: SessionUser,
  id: string,
): Promise<ServiceResult<EditableArticle>> {
  const denied = requirePermission(user, "article.update");
  if (denied) return denied;
  const article = await db.article.findUnique({
    where: { id },
    include: { category: { select: { isActive: true } } },
  });
  if (!article) return { ok: false, error: fail("not_found", "Article introuvable") };
  return { ok: true, data: article };
}

/**
 * Modifie un brouillon ou un article en revue (admin uniquement pour la revue).
 * Conflit si la version ne correspond plus (édition concurrente).
 */
export async function updateDraft(
  user: SessionUser,
  id: string,
  raw: UpdateArticleInput,
): Promise<ServiceResult<Article>> {
  const denied = requirePermission(user, "article.update");
  if (denied) return denied;
  const parsed = updateArticleSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Modifications invalides") };
  }
  const current = await db.article.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Article introuvable") };
  if (current.status !== "DRAFT" && current.status !== "IN_REVIEW") {
    return {
      ok: false,
      error: fail("conflict", "Article non modifiable : retirez-le d'abord de la publication"),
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
    const category = await getActiveCategory(fields.categoryId);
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

  const data: Prisma.ArticleUncheckedUpdateManyInput = {
    ...(fields.title ? { title: fields.title } : {}),
    ...(fields.slug ? { slug: slugify(fields.slug) } : {}),
    ...(fields.excerpt ? { excerpt: fields.excerpt } : {}),
    ...(fields.categoryId ? { categoryId: fields.categoryId } : {}),
    ...(bodyJson !== undefined ? { bodyJson, bodyText: bodyText ?? "" } : {}),
    ...(fields.coverMediaId !== undefined
      ? fields.coverMediaId
        ? { coverMediaId: fields.coverMediaId }
        : { coverMediaId: null }
      : {}),
    ...(fields.seoTitle !== undefined ? { seoTitle: fields.seoTitle } : {}),
    ...(fields.seoDescription !== undefined ? { seoDescription: fields.seoDescription } : {}),
  };
  // Mise en avant : administrateur uniquement (jamais visible sans publication).
  if (fields.featured !== undefined) {
    if (user.role !== "ADMIN") {
      return { ok: false, error: fail("forbidden", "Mise en avant réservée à l'administrateur") };
    }
    data.featured = fields.featured;
  }

  try {
    const updated = await db.$transaction(async (tx) => {
      if (coverAltText !== undefined || coverCredit !== undefined) {
        const targetId =
          fields.coverMediaId !== undefined ? fields.coverMediaId : current.coverMediaId;
        if (!targetId) {
          throw new BodyValidationError("Aucune couverture à légender");
        }
        await tx.mediaAsset.update({
          where: { id: targetId },
          data: {
            ...(coverAltText !== undefined ? { altText: coverAltText || null } : {}),
            ...(coverCredit !== undefined ? { credit: coverCredit || null } : {}),
          },
        });
      }
      const result = await tx.article.updateMany({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      });
      if (result.count === 0) {
        throw new VersionConflictError();
      }
      const fresh = await tx.article.findUniqueOrThrow({ where: { id } });
      if (bodyDoc !== undefined) {
        await syncInlineMedia(tx, "article", id, bodyDoc);
      }
      await audit(tx, {
        action: "article.updated",
        entityType: "Article",
        entityId: id,
        actorId: user.id,
        metadata: { status: fresh.status, version: fresh.version },
      });
      return fresh;
    });
    return { ok: true, data: updated };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return {
        ok: false,
        error: fail("conflict", "Article modifié entre-temps : rechargez avant d'enregistrer"),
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

export class VersionConflictError extends Error {
  constructor() {
    super("Version conflict");
    this.name = "VersionConflictError";
  }
}

async function transition(
  user: SessionUser,
  id: string,
  expectedVersion: number,
  from: ArticleStatus[],
  to: ArticleStatus,
  action: Parameters<typeof audit>[1]["action"],
  apply: (tx: Prisma.TransactionClient) => Promise<Prisma.ArticleUpdateInput>,
  metadata?: Record<string, string | number | boolean | null>,
): Promise<ServiceResult<Article>> {
  const current = await db.article.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Article introuvable") };
  if (!from.includes(current.status)) {
    return { ok: false, error: fail("conflict", "Transition impossible dans cet état") };
  }
  try {
    const updated = await db.$transaction(async (tx) => {
      const data = await apply(tx);
      const result = await tx.article.updateMany({
        where: { id, version: expectedVersion },
        data: { ...data, status: to, version: { increment: 1 } },
      });
      if (result.count === 0) throw new VersionConflictError();
      const fresh = await tx.article.findUniqueOrThrow({ where: { id } });
      await audit(tx, {
        action,
        entityType: "Article",
        entityId: id,
        actorId: user.id,
        metadata: { from: current.status, to, ...metadata },
      });
      return fresh;
    });
    return { ok: true, data: updated };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return {
        ok: false,
        error: fail("conflict", "Article modifié entre-temps : rechargez avant de continuer"),
      };
    }
    if (error instanceof BodyValidationError) {
      return { ok: false, error: fail("validation", error.message) };
    }
    throw error;
  }
}

function readyForReview(article: Article): string | null {
  if (!article.title.trim()) return "Titre requis pour la relecture";
  if (!article.excerpt.trim()) return "Chapô requis pour la relecture";
  if (isEmptyBodyText(article.bodyText)) return "Corps vide : écrivez l'article avant de soumettre";
  return null;
}

/** Soumet un brouillon en relecture (auteur ou admin). */
export async function submitForReview(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<Article>> {
  const denied = requirePermission(user, "article.submit");
  if (denied) return denied;
  const current = await db.article.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Article introuvable") };
  if (user.role !== "ADMIN" && current.authorId !== user.id) {
    return { ok: false, error: fail("forbidden", "Vous ne pouvez soumettre que vos articles") };
  }
  const blocker = readyForReview(current);
  if (blocker) return { ok: false, error: fail("validation", blocker) };
  const category = await getActiveCategory(current.categoryId);
  if (!category) {
    return { ok: false, error: fail("validation", "Catégorie désactivée : choisissez-en une autre") };
  }
  return transition(user, id, expectedVersion, ["DRAFT"], "IN_REVIEW", "article.submitted", async () => ({
    reviewReason: null,
  }));
}

/** Retourne un article en brouillon avec motif (admin uniquement). */
export async function returnToDraft(
  user: SessionUser,
  id: string,
  expectedVersion: number,
  reason: string,
): Promise<ServiceResult<Article>> {
  const denied = requirePermission(user, "article.publish");
  if (denied) return denied;
  const motive = reason.trim();
  if (!motive) return { ok: false, error: fail("validation", "Motif du retour requis") };
  if (motive.length > 2000) return { ok: false, error: fail("validation", "Motif trop long") };
  return transition(
    user,
    id,
    expectedVersion,
    ["IN_REVIEW"],
    "DRAFT",
    "article.returned",
    async () => ({ reviewReason: motive }),
  );
}

async function checkPublishable(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const article = await db.article.findUnique({
    where: { id },
    include: { coverMedia: true, category: true },
  });
  if (!article) return { ok: false, error: "Article introuvable" };
  const blocker = readyForReview(article);
  if (blocker) return { ok: false, error: blocker };
  if (!article.category.isActive) return { ok: false, error: "Catégorie désactivée" };
  if (!article.coverMedia) return { ok: false, error: "Image de couverture requise pour publier" };
  if (!article.coverMedia.altText?.trim()) {
    return { ok: false, error: "Texte alternatif de la couverture requis pour publier" };
  }
  return { ok: true };
}

/** Publie un article relu (admin uniquement). Date fixée serveur, jamais future. */
export async function publish(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<Article>> {
  const denied = requirePermission(user, "article.publish");
  if (denied) return denied;
  const check = await checkPublishable(id);
  if (!check.ok) return { ok: false, error: fail("validation", check.error) };
  const now = new Date();
  return transition(user, id, expectedVersion, ["IN_REVIEW"], "PUBLISHED", "article.published", async (tx) => {
    const current = await tx.article.findUniqueOrThrow({ where: { id } });
    return {
      publishedAt: now,
      firstPublishedAt: current.firstPublishedAt ?? now,
      reviewReason: null,
    };
  });
}

/** Retire un article publié (admin uniquement). La couverture redevient privée. */
export async function archive(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<Article>> {
  const denied = requirePermission(user, "article.unpublish");
  if (denied) return denied;
  return transition(user, id, expectedVersion, ["PUBLISHED"], "ARCHIVED", "article.archived", async () => ({}));
}

/** Rouvre un article archivé en brouillon pour correction (admin uniquement). */
export async function reopenToDraft(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<Article>> {
  const denied = requirePermission(user, "article.unpublish");
  if (denied) return denied;
  return transition(user, id, expectedVersion, ["ARCHIVED"], "DRAFT", "article.reopened", async () => ({
    publishedAt: null,
  }));
}

/** Supprime un brouillon jamais publié et non référencé (admin uniquement). */
export async function deleteDraft(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string }>> {
  const permissionError = requirePermission(user, "article.delete");
  if (permissionError) return permissionError;
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1) {
    return { ok: false, error: fail("validation", "Version invalide. Rechargez la fiche.") };
  }
  return db.$transaction(async (tx): Promise<ServiceResult<{ id: string }>> => {
    // Verrouiller avant la lecture : les transitions et références concurrentes
    // ne doivent pas invalider l'état vérifié avant la suppression.
    await tx.$queryRaw`SELECT id FROM "Article" WHERE id = ${id} FOR UPDATE`;
    const current = await tx.article.findUnique({
      where: { id },
      include: { _count: { select: { portraits: true, videos: true } }, conversion: { select: { id: true } } },
    });
    if (!current) return { ok: false, error: fail("not_found", "Article introuvable") };
    if (current.version !== expectedVersion) {
      return { ok: false, error: fail("conflict", "Contenu modifié ailleurs. Rechargez la fiche.") };
    }
    if (current.status !== "DRAFT" || current.firstPublishedAt) {
      return { ok: false, error: fail("conflict", "Suppression réservée aux brouillons jamais publiés.") };
    }
    if (current.conversion || Object.values(current._count).some((count) => count > 0)) {
      return { ok: false, error: fail("conflict", "Brouillon lié à un contenu. Retirez d’abord ses liaisons.") };
    }
    await tx.article.delete({ where: { id } });
    await audit(tx, {
      action: "article.deleted",
      entityType: "Article",
      entityId: id,
      actorId: user.id,
      metadata: { slug: current.slug },
    });
    return { ok: true, data: { id } };
  });
}

/** Lecture publique : article publié uniquement. */
export async function getPublicBySlug(slug: string): Promise<PublicArticleListItem | null> {
  return db.article.findFirst({
    where: { slug, ...publishedFilter(new Date()) },
    include: publicInclude,
  });
}

/** Liste publique paginée et stable (publishedAt DESC, id DESC). */
export async function listPublic(options: {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  featuredOnly?: boolean;
}): Promise<PublicListResult> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? PUBLIC_PAGE_SIZE));
  const where: Prisma.ArticleWhereInput = {
    ...publishedFilter(new Date()),
    ...(options.categorySlug ? { category: { slug: options.categorySlug } } : {}),
    ...(options.featuredOnly ? { featured: true } : {}),
  };
  const [total, items] = await db.$transaction([
    db.article.count({ where }),
    db.article.findMany({
      where,
      include: publicInclude,
      orderBy: orderByStable(),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Liste interne pour le back-office (personnel uniquement). */
export async function listAdmin(
  user: SessionUser,
  options: { page?: number; pageSize?: number; status?: ArticleStatus; categoryId?: string },
): Promise<ServiceResult<PublicListResult>> {
  const denied = requirePermission(user, "article.update");
  if (denied) return denied;
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? ADMIN_PAGE_SIZE));
  const where: Prisma.ArticleWhereInput = {
    ...(options.status ? { status: options.status } : {}),
    ...(options.categoryId ? { categoryId: options.categoryId } : {}),
  };
  const [total, items] = await db.$transaction([
    db.article.count({ where }),
    db.article.findMany({
      where,
      include: publicInclude,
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

const homeArticleSelect = {
  id: true, slug: true, title: true, excerpt: true, publishedAt: true, createdAt: true, coverMediaId: true, author: { select: { displayName: true } },
  category: { select: { name: true } },
  coverMedia: { select: { altText: true } },
} as const;
export type ArticleCardItem = Prisma.ArticleGetPayload<{ select: typeof homeArticleSelect }>;

export async function listHomeArticles(featuredOnly = false): Promise<ArticleCardItem[]> {
  return db.article.findMany({
    where: { ...publishedFilter(new Date()), ...(featuredOnly ? { featured: true } : {}) },
    select: homeArticleSelect,
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: featuredOnly ? 1 : 7,
  });
}
