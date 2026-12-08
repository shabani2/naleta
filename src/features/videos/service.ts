import type { Language } from "@/features/i18n/language";
import type { ArticleStatus, Prisma } from "@prisma/client";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { fail, type ServiceResult } from "@/lib/errors";
import { can, type SessionUser } from "@/lib/permissions";
import { newId, slugify, uniqueSlug } from "@/lib/slug";

import { isUniqueError, VersionConflictError } from "@/features/articles/service";
import {
  BodyValidationError,
  extractInlineMediaIds,
  isEmptyBodyText,
  parseAndValidateBody,
} from "@/features/articles/tiptap";
import { normalizeVideoUrl } from "./provider";

import { slugSchema } from "@/features/articles/schemas";
import {
  createVideoSchema,
  updateVideoSchema,
  type CreateVideoInput,
  type UpdateVideoInput,
} from "./schemas";

export const VIDEO_PUBLIC_PAGE_SIZE = 12;
export const VIDEO_MAX_PAGE_SIZE = 50;

const videoInclude = {
  category: true,
  author: { select: { displayName: true } },
  thumbnailMedia: { select: { altText: true, credit: true } },
} as const;

export type PublicVideoItem = Prisma.VideoGetPayload<{
  include: typeof videoInclude;
}>;

export interface PublicVideoList {
  items: PublicVideoItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function publishedFilter(now: Date): Prisma.VideoWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: now } };
}

function toServiceError(error: unknown): { code: "conflict" | "validation"; message: string } {
  if (error instanceof BodyValidationError) {
    return { code: "validation", message: error.message };
  }
  return { code: "validation", message: "Description invalide" };
}

async function assertSlugFree(slug: string, excludeId?: string): Promise<boolean> {
  const existing = await db.video.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

function denied(user: SessionUser, action: Parameters<typeof can>[1]): ServiceResult<never> | null {
  if (!can(user, action)) {
    return { ok: false, error: fail("forbidden", "Action non autorisée pour votre rôle") };
  }
  return null;
}

/** Crée un brouillon de vidéo (rédacteur ou admin). */
export async function createVideo(
  user: SessionUser,
  raw: CreateVideoInput,
  sourceLanguage: Language = "fr",
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.create");
  if (no) return no;
  const parsed = createVideoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Vidéo invalide") };
  }
  const category = await db.category.findFirst({
    where: { id: parsed.data.categoryId, isActive: true },
  });
  if (!category) {
    return { ok: false, error: fail("validation", "Catégorie inconnue ou désactivée") };
  }
  const normalized = normalizeVideoUrl(parsed.data.sourceUrl);
  if (!normalized) {
    return { ok: false, error: fail("validation", "URL refusée : lien YouTube ou Vimeo uniquement") };
  }
  let descriptionJson: Prisma.InputJsonValue = { type: "doc", content: [] };
  let descriptionText = "";
  if (parsed.data.descriptionJson !== undefined) {
    try {
      const validated = parseAndValidateBody(parsed.data.descriptionJson);
      if (extractInlineMediaIds(validated.doc).length > 0) {
        return {
          ok: false,
          error: fail("validation", "Images dans la description non prises en charge : utilisez la miniature"),
        };
      }
      descriptionJson = validated.doc as unknown as Prisma.InputJsonValue;
      descriptionText = validated.text;
    } catch (error) {
      const mapped = toServiceError(error);
      return { ok: false, error: fail(mapped.code, mapped.message) };
    }
  }
  const slug = slugify(parsed.data.slug || parsed.data.title) || "video";
  const slugCheck = slugSchema.safeParse(slug);
  if (!slugCheck.success) {
    return { ok: false, error: fail("validation", "Slug invalide : vérifiez le titre") };
  }
  const finalSlug = await uniqueSlug(slug, async (s) => !(await assertSlugFree(s)));
  try {
    const video = await db.$transaction(async (tx) => {
      const created = await tx.video.create({
        data: {
          sourceLanguage,
          id: newId(),
          title: parsed.data.title,
          slug: finalSlug,
          excerpt: parsed.data.excerpt,
          descriptionJson,
          descriptionText,
          provider: normalized.provider,
          providerVideoId: normalized.providerVideoId,
          sourceUrl: normalized.sourceUrl,
          durationSeconds: parsed.data.durationSeconds,
          transcript: parsed.data.transcript,
          categoryId: parsed.data.categoryId,
          authorId: user.id,
        },
      });
      await audit(tx, {
        action: "article.created",
        entityType: "Video",
        entityId: created.id,
        actorId: user.id,
        metadata: { slug: created.slug, status: created.status },
      });
      return created;
    });
    return { ok: true, data: { id: video.id, slug: video.slug } };
  } catch (error) {
    if (isUniqueError(error)) {
      return { ok: false, error: fail("conflict", "Slug déjà utilisé pour une autre vidéo") };
    }
    throw error;
  }
}

/** Récupère une vidéo interne pour le back-office. */
export async function getInternalVideoById(
  user: SessionUser,
  id: string,
): Promise<ServiceResult<Prisma.VideoGetPayload<{ include: { category: true } }>>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const video = await db.video.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!video) return { ok: false, error: fail("not_found", "Vidéo introuvable") };
  return { ok: true, data: video };
}

/** Modifie un brouillon ou une vidéo en relecture (admin uniquement pour la revue). */
export async function updateVideo(
  user: SessionUser,
  id: string,
  raw: UpdateVideoInput,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const parsed = updateVideoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Modifications invalides") };
  }
  const current = await db.video.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Vidéo introuvable") };
  if (current.status !== "DRAFT" && current.status !== "IN_REVIEW") {
    return {
      ok: false,
      error: fail("conflict", "Vidéo non modifiable : retirez-la d'abord de la publication"),
    };
  }
  if (current.status === "IN_REVIEW" && user.role !== "ADMIN") {
    return {
      ok: false,
      error: fail("forbidden", "Relecture en cours : seul un administrateur peut modifier"),
    };
  }
  const { expectedVersion, thumbnailAltText, thumbnailCredit, ...fields } = parsed.data;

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
  let normalized: { provider: "YOUTUBE" | "VIMEO"; providerVideoId: string; sourceUrl: string } | undefined;
  if (fields.sourceUrl !== undefined) {
    normalized = normalizeVideoUrl(fields.sourceUrl) ?? undefined;
    if (!normalized) {
      return { ok: false, error: fail("validation", "URL refusée : lien YouTube ou Vimeo uniquement") };
    }
  }
  let descriptionJson: Prisma.InputJsonValue | undefined;
  let descriptionText: string | undefined;
  if (fields.descriptionJson !== undefined) {
    try {
      const validated = parseAndValidateBody(fields.descriptionJson);
      if (extractInlineMediaIds(validated.doc).length > 0) {
        return {
          ok: false,
          error: fail("validation", "Images dans la description non prises en charge : utilisez la miniature"),
        };
      }
      descriptionJson = validated.doc as unknown as Prisma.InputJsonValue;
      descriptionText = validated.text;
    } catch (error) {
      const mapped = toServiceError(error);
      return { ok: false, error: fail(mapped.code, mapped.message) };
    }
  }
  if (fields.featured !== undefined && user.role !== "ADMIN") {
    return { ok: false, error: fail("forbidden", "Mise en avant réservée à l'administrateur") };
  }

  const data: Prisma.VideoUncheckedUpdateManyInput = {
    ...(fields.title ? { title: fields.title } : {}),
    ...(fields.slug ? { slug: slugify(fields.slug) } : {}),
    ...(fields.excerpt ? { excerpt: fields.excerpt } : {}),
    ...(normalized
      ? {
          provider: normalized.provider,
          providerVideoId: normalized.providerVideoId,
          sourceUrl: normalized.sourceUrl,
        }
      : {}),
    ...(fields.categoryId !== undefined
      ? fields.categoryId
        ? { categoryId: fields.categoryId }
        : {}
      : {}),
    ...(descriptionJson !== undefined ? { descriptionJson, descriptionText: descriptionText ?? "" } : {}),
    ...(fields.durationSeconds !== undefined ? { durationSeconds: fields.durationSeconds } : {}),
    ...(fields.transcript !== undefined ? { transcript: fields.transcript } : {}),
    ...(fields.thumbnailMediaId !== undefined
      ? fields.thumbnailMediaId
        ? { thumbnailMediaId: fields.thumbnailMediaId }
        : { thumbnailMediaId: null }
      : {}),
    ...(fields.seoTitle !== undefined ? { seoTitle: fields.seoTitle } : {}),
    ...(fields.seoDescription !== undefined ? { seoDescription: fields.seoDescription } : {}),
    ...(fields.featured !== undefined ? { featured: fields.featured } : {}),
  };

  try {
    const updated = await db.$transaction(async (tx) => {
      if (thumbnailAltText !== undefined || thumbnailCredit !== undefined) {
        const targetId =
          fields.thumbnailMediaId !== undefined ? fields.thumbnailMediaId : current.thumbnailMediaId;
        if (!targetId) {
          throw new BodyValidationError("Aucune miniature à légender");
        }
        await tx.mediaAsset.update({
          where: { id: targetId },
          data: {
            ...(thumbnailAltText !== undefined ? { altText: thumbnailAltText || null } : {}),
            ...(thumbnailCredit !== undefined ? { credit: thumbnailCredit || null } : {}),
          },
        });
      }
      const result = await tx.video.updateMany({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      });
      if (result.count === 0) throw new VersionConflictError();
      const fresh = await tx.video.findUniqueOrThrow({ where: { id } });
      await audit(tx, {
        action: "article.updated",
        entityType: "Video",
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
        error: fail("conflict", "Vidéo modifiée entre-temps : rechargez avant d'enregistrer"),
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
  apply: (tx: Prisma.TransactionClient) => Promise<Prisma.VideoUpdateInput>,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const current = await db.video.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Vidéo introuvable") };
  if (!from.includes(current.status)) {
    return { ok: false, error: fail("conflict", "Transition impossible dans cet état") };
  }
  try {
    const updated = await db.$transaction(async (tx) => {
      const data = await apply(tx);
      const result = await tx.video.updateMany({
        where: { id, version: expectedVersion },
        data: { ...data, status: to, version: { increment: 1 } },
      });
      if (result.count === 0) throw new VersionConflictError();
      const fresh = await tx.video.findUniqueOrThrow({ where: { id } });
      await audit(tx, {
        action,
        entityType: "Video",
        entityId: id,
        actorId: user.id,
        metadata: { from: current.status, to },
      });
      return fresh;
    });
    return { ok: true, data: { id: updated.id, slug: updated.slug } };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return {
        ok: false,
        error: fail("conflict", "Vidéo modifiée entre-temps : rechargez avant de continuer"),
      };
    }
    if (error instanceof BodyValidationError) {
      return { ok: false, error: fail("validation", error.message) };
    }
    throw error;
  }
}

function readyForReview(video: { title: string; excerpt: string; descriptionText: string }): string | null {
  if (!video.title.trim()) return "Titre requis pour la relecture";
  if (!video.excerpt.trim()) return "Chapô requis pour la relecture";
  if (isEmptyBodyText(video.descriptionText)) return "Description vide : décrivez la vidéo avant de soumettre";
  return null;
}

/** Soumet un brouillon en relecture (auteur ou admin). */
export async function submitVideoForReview(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.submit");
  if (no) return no;
  const current = await db.video.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Vidéo introuvable") };
  if (user.role !== "ADMIN" && current.authorId !== user.id) {
    return { ok: false, error: fail("forbidden", "Vous ne pouvez soumettre que vos vidéos") };
  }
  const blocker = readyForReview(current);
  if (blocker) return { ok: false, error: fail("validation", blocker) };
  return transition(user, id, expectedVersion, ["DRAFT"], "IN_REVIEW", "article.submitted", async () => ({
    reviewReason: null,
  }));
}

/** Retourne une vidéo en brouillon avec motif (admin uniquement). */
export async function returnVideoToDraft(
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
  const video = await db.video.findUnique({
    where: { id },
    include: { category: true, thumbnailMedia: true },
  });
  if (!video) return { ok: false, error: "Vidéo introuvable" };
  const blocker = readyForReview(video);
  if (blocker) return { ok: false, error: blocker };
  if (!video.category?.isActive) {
    return { ok: false, error: "Catégorie désactivée" };
  }
  if (video.thumbnailMedia && !video.thumbnailMedia.altText?.trim()) return { ok: false, error: "Description de miniature absente. Ajoutez un texte alternatif avant de publier." };
  return { ok: true };
}

/** Publie une vidéo relue (admin uniquement). Date fixée serveur, jamais future. */
export async function publishVideo(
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
    const current = await tx.video.findUniqueOrThrow({ where: { id } });
    return {
      publishedAt: now,
      firstPublishedAt: current.firstPublishedAt ?? now,
      reviewReason: null,
    };
  });
}

/** Retire une vidéo publiée (admin uniquement). */
export async function archiveVideo(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string; slug: string }>> {
  const no = denied(user, "article.unpublish");
  if (no) return no;
  return transition(user, id, expectedVersion, ["PUBLISHED"], "ARCHIVED", "article.archived", async () => ({}));
}

/** Rouvre une vidéo archivée en brouillon (admin uniquement). */
export async function reopenVideoToDraft(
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

/** Supprime un brouillon jamais publié (admin uniquement). */
export async function deleteVideo(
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
    await tx.$queryRaw`SELECT id FROM "Video" WHERE id = ${id} FOR UPDATE`;
    const current = await tx.video.findUnique({
      where: { id },
      include: { _count: { select: { articles: true, portraits: true } } },
    });
    if (!current) return { ok: false, error: fail("not_found", "Vidéo introuvable") };
    if (current.version !== expectedVersion) {
      return { ok: false, error: fail("conflict", "Contenu modifié ailleurs. Rechargez la fiche.") };
    }
    if (current.status !== "DRAFT" || current.firstPublishedAt) {
      return { ok: false, error: fail("conflict", "Suppression réservée aux brouillons jamais publiés.") };
    }
    if (Object.values(current._count).some((count) => count > 0)) {
      return { ok: false, error: fail("conflict", "Brouillon lié à un contenu. Retirez d’abord ses liaisons.") };
    }
    await tx.video.delete({ where: { id } });
    await audit(tx, {
      action: "article.deleted",
      entityType: "Video",
      entityId: id,
      actorId: user.id,
      metadata: { slug: current.slug },
    });
    return { ok: true, data: { id } };
  });
}

/**
 * Remplace les liaisons articles d'une vidéo (DRAFT ou IN_REVIEW admin).
 * Les identifiants sont validés ; paires uniques (skipDuplicates).
 */
export async function setVideoArticles(
  user: SessionUser,
  videoId: string,
  articleIds: string[],
  expectedVersion: number,
): Promise<ServiceResult<{ count: number }>> {
  return setVideoLinks(user, videoId, articleIds, expectedVersion, "article");
}

/**
 * Remplace les liaisons portraits d'une vidéo (DRAFT ou IN_REVIEW admin).
 * Les identifiants sont validés ; paires uniques (skipDuplicates).
 */
export async function setVideoPortraits(
  user: SessionUser,
  videoId: string,
  portraitIds: string[],
  expectedVersion: number,
): Promise<ServiceResult<{ count: number }>> {
  return setVideoLinks(user, videoId, portraitIds, expectedVersion, "portrait");
}

async function setVideoLinks(
  user: SessionUser,
  videoId: string,
  targetIds: string[],
  expectedVersion: number,
  kind: "article" | "portrait",
): Promise<ServiceResult<{ count: number }>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const current = await db.video.findUnique({ where: { id: videoId } });
  if (!current) return { ok: false, error: fail("not_found", "Vidéo introuvable") };
  if (current.status !== "DRAFT" && !(current.status === "IN_REVIEW" && user.role === "ADMIN")) {
    return { ok: false, error: fail("conflict", "Liaisons modifiables uniquement avant publication") };
  }
  const uniqueIds = [...new Set(targetIds)];
  if (uniqueIds.length > 50) {
    return { ok: false, error: fail("validation", "50 contenus liés maximum") };
  }
  const existing =
    kind === "article"
      ? await db.article.findMany({ where: { id: { in: uniqueIds } }, select: { id: true } })
      : await db.portrait.findMany({ where: { id: { in: uniqueIds } }, select: { id: true } });
  if (existing.length !== uniqueIds.length) {
    return { ok: false, error: fail("validation", "Un contenu lié est introuvable") };
  }
  try {
    const result = await db.$transaction(async (tx) => {
      const bumped = await tx.video.updateMany({
        where: { id: videoId, version: expectedVersion },
        data: { version: { increment: 1 } },
      });
      if (bumped.count === 0) throw new VersionConflictError();
      if (kind === "article") {
        await tx.videoArticle.deleteMany({ where: { videoId } });
        if (uniqueIds.length > 0) {
          await tx.videoArticle.createMany({
            data: uniqueIds.map((articleId) => ({ videoId, articleId })),
            skipDuplicates: true,
          });
        }
      } else {
        await tx.videoPortrait.deleteMany({ where: { videoId } });
        if (uniqueIds.length > 0) {
          await tx.videoPortrait.createMany({
            data: uniqueIds.map((portraitId) => ({ videoId, portraitId })),
            skipDuplicates: true,
          });
        }
      }
      await audit(tx, {
        action: "article.updated",
        entityType: "Video",
        entityId: videoId,
        actorId: user.id,
        metadata: kind === "article" ? { linkedArticles: uniqueIds.length } : { linkedPortraits: uniqueIds.length },
      });
      return { count: uniqueIds.length };
    });
    return { ok: true, data: result };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return {
        ok: false,
        error: fail("conflict", "Vidéo modifiée entre-temps : rechargez avant de continuer"),
      };
    }
    throw error;
  }
}

/** Articles publiés liés à une vidéo publiée (visible des deux côtés uniquement). */
export async function listPublishedArticlesForVideo(videoId: string): Promise<{ id: string; title: string; slug: string; excerpt: string }[]> {
  const now = new Date();
  const links = await db.videoArticle.findMany({
    where: {
      videoId,
      video: { status: "PUBLISHED", publishedAt: { lte: now } },
      article: { status: "PUBLISHED", publishedAt: { lte: now } },
    },
    include: { article: { select: { id: true, title: true, slug: true, excerpt: true } } },
    orderBy: { article: { publishedAt: "desc" } },
  });
  return links.map((l) => l.article);
}

/** Portraits publiés liés à une vidéo publiée (visible des deux côtés uniquement). */
export async function listPublishedPortraitsForVideo(videoId: string): Promise<{ id: string; fullName: string; slug: string; profession: string }[]> {
  const now = new Date();
  const links = await db.videoPortrait.findMany({
    where: {
      videoId,
      video: { status: "PUBLISHED", publishedAt: { lte: now } },
      portrait: { status: "PUBLISHED", publishedAt: { lte: now } },
    },
    include: { portrait: { select: { id: true, fullName: true, slug: true, profession: true } } },
    orderBy: { portrait: { publishedAt: "desc" } },
  });
  return links.map((l) => l.portrait);
}

/** Vidéos publiées liées à un article publié (réciproque). */
export async function listPublishedVideosForArticle(articleId: string): Promise<{ id: string; title: string; slug: string }[]> {
  const now = new Date();
  const links = await db.videoArticle.findMany({
    where: {
      articleId,
      article: { status: "PUBLISHED", publishedAt: { lte: now } },
      video: { status: "PUBLISHED", publishedAt: { lte: now } },
    },
    include: { video: { select: { id: true, title: true, slug: true } } },
    orderBy: { video: { publishedAt: "desc" } },
  });
  return links.map((l) => l.video);
}

/** Vidéos publiées liées à un portrait publié (réciproque). */
export async function listPublishedVideosForPortrait(portraitId: string): Promise<{ id: string; title: string; slug: string }[]> {
  const now = new Date();
  const links = await db.videoPortrait.findMany({
    where: {
      portraitId,
      portrait: { status: "PUBLISHED", publishedAt: { lte: now } },
      video: { status: "PUBLISHED", publishedAt: { lte: now } },
    },
    include: { video: { select: { id: true, title: true, slug: true } } },
    orderBy: { video: { publishedAt: "desc" } },
  });
  return links.map((l) => l.video);
}

/** Articles liés à une vidéo (usage interne : tous statuts). */
export async function listLinkedArticles(
  user: SessionUser,
  videoId: string,
): Promise<ServiceResult<{ id: string; title: string; slug: string; status: ArticleStatus }[]>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const links = await db.videoArticle.findMany({
    where: { videoId },
    include: { article: { select: { id: true, title: true, slug: true, status: true } } },
    orderBy: { article: { updatedAt: "desc" } },
  });
  return { ok: true, data: links.map((l) => l.article) };
}

/** Portraits liés à une vidéo (usage interne : tous statuts). */
export async function listLinkedPortraits(
  user: SessionUser,
  videoId: string,
): Promise<ServiceResult<{ id: string; fullName: string; slug: string; status: ArticleStatus }[]>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const links = await db.videoPortrait.findMany({
    where: { videoId },
    include: { portrait: { select: { id: true, fullName: true, slug: true, status: true } } },
    orderBy: { portrait: { updatedAt: "desc" } },
  });
  return { ok: true, data: links.map((l) => l.portrait) };
}

/** Lecture publique : vidéo publiée uniquement. */
export async function getPublicVideoBySlug(slug: string): Promise<PublicVideoItem | null> {
  return db.video.findFirst({
    where: { slug, ...publishedFilter(new Date()) },
    include: videoInclude,
  });
}

function formatDuration(totalSeconds: number | null | undefined): string | null {
  if (!totalSeconds || totalSeconds <= 0) return null;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export { formatDuration };

/** Liste publique paginée (filtre catégorie). */
export async function listPublicVideos(options: {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  featuredOnly?: boolean;
}): Promise<PublicVideoList> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(VIDEO_MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? VIDEO_PUBLIC_PAGE_SIZE));
  const where: Prisma.VideoWhereInput = {
    ...publishedFilter(new Date()),
    ...(options.categorySlug ? { category: { slug: options.categorySlug } } : {}),
    ...(options.featuredOnly ? { featured: true } : {}),
  };
  const [total, items] = await db.$transaction([
    db.video.count({ where }),
    db.video.findMany({
      where,
      include: videoInclude,
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Liste interne pour le back-office. */
export async function listAdminVideos(
  user: SessionUser,
  options: { page?: number; pageSize?: number; status?: ArticleStatus },
): Promise<ServiceResult<PublicVideoList>> {
  const no = denied(user, "article.update");
  if (no) return no;
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(VIDEO_MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? 20));
  const where: Prisma.VideoWhereInput = {
    ...(options.status ? { status: options.status } : {}),
  };
  const [total, items] = await db.$transaction([
    db.video.count({ where }),
    db.video.findMany({
      where,
      include: videoInclude,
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

const homeVideoSelect = {
  id: true, slug: true, title: true, excerpt: true, provider: true, durationSeconds: true, thumbnailMediaId: true,
  category: { select: { name: true } },
  thumbnailMedia: { select: { altText: true } },
} as const;
export type VideoCardItem = Prisma.VideoGetPayload<{ select: typeof homeVideoSelect }>;

export async function listHomeVideos(featuredOnly = false): Promise<VideoCardItem[]> {
  return db.video.findMany({
    where: { ...publishedFilter(new Date()), ...(featuredOnly ? { featured: true } : {}) },
    select: homeVideoSelect,
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: 3,
  });
}
