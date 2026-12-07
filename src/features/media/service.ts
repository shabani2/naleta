import { randomUUID } from "node:crypto";
import sharp, { type Metadata } from "sharp";
import type { Prisma } from "@prisma/client";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { fail, type ServiceResult } from "@/lib/errors";
import { can, type SessionUser } from "@/lib/permissions";
import { newId } from "@/lib/slug";
import { BodyValidationError, extractInlineMediaIds, type TipTapDoc } from "@/features/articles/tiptap";

import { detectMime, mediaUrl, normalizeMediaFilename } from "./validation";
import { putStoredMedia, readStoredMedia, deleteStoredMedia } from "./storage";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
// 24 mégapixels maximum (ex. 6000×4000).
const MAX_PIXELS = 24_000_000;
const MAX_UPLOADS_PER_DAY = 50;
class UploadQuotaError extends Error {}

export interface UploadInput {
  buffer: Buffer;
  filename: string;
  altText?: string;
  credit?: string;
}

export interface MediaDto {
  id: string;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  credit: string | null;
  url: string;
}

function extensionFor(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

async function checkQuota(userId: string): Promise<boolean> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const count = await db.mediaAsset.count({
    where: { uploaderId: userId, createdAt: { gte: startOfDay } },
  });
  return count < MAX_UPLOADS_PER_DAY;
}

/**
 * Téléverse et normalise une image de couverture :
 * signature vérifiée, EXIF retiré, ré-encodage, clé opaque.
 */
export async function uploadCoverImage(
  user: SessionUser,
  input: UploadInput,
): Promise<ServiceResult<MediaDto>> {
  if (!can(user, "media.upload")) {
    return { ok: false, error: fail("forbidden", "Téléversement réservé à l'équipe de rédaction") };
  }
  const env = getEnv();
  if ((input.altText?.length ?? 0) > 250 || (input.credit?.length ?? 0) > 250) {
    return { ok: false, error: fail("validation", "Légende trop longue. Limitez le texte alternatif et le crédit à 250 caractères.") };
  }
  if (input.buffer.length === 0) {
    return { ok: false, error: fail("validation", "Fichier vide") };
  }
  if (input.buffer.length > env.MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: fail("payload_too_large", "Image trop lourde : 5 Mo maximum"),
    };
  }
  const mime = detectMime(input.buffer);
  if (!mime || !ALLOWED_MIME.has(mime)) {
    return {
      ok: false,
      error: fail("validation", "Format refusé : JPEG, PNG ou WebP uniquement"),
    };
  }
  if (!(await checkQuota(user.id))) {
    return { ok: false, error: fail("rate_limited", "Quota atteint : 50 images par jour maximum") };
  }
  let pipeline = sharp(input.buffer, { failOn: "warning" });
  let metadata: Metadata;
  try {
    metadata = await pipeline.metadata();
  } catch {
    return { ok: false, error: fail("validation", "Image illisible ou corrompue") };
  }
  const pixels = (metadata.width ?? 0) * (metadata.height ?? 0);
  if (!metadata.width || !metadata.height || pixels > MAX_PIXELS || pixels === 0) {
    return { ok: false, error: fail("validation", "Dimensions refusées : 24 mégapixels maximum") };
  }
  const now = new Date();
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${extensionFor(mime)}`;
  let normalized: Buffer;
  try {
    pipeline = sharp(input.buffer, { failOn: "warning" }).rotate();
    normalized =
      mime === "image/png"
        ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
        : mime === "image/webp"
          ? await pipeline.webp({ quality: 82 }).toBuffer()
          : await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  } catch {
    return { ok: false, error: fail("validation", "Image illisible ou corrompue") };
  }
  const preview = await sharp(normalized).metadata().catch(() => null);
  if (env.STORAGE_DRIVER === "s3" && normalized.length > 4_000_000) return { ok: false, error: fail("validation", "Image encore trop lourde. Réduisez ses dimensions.") };
  try {
    await putStoredMedia(key, normalized, mime);
  } catch {
    return { ok: false, error: fail("internal", "Stockage indisponible : réessayez") };
  }
  try {
    const created = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`media-upload:${user.id}`}))::text`;
      const startOfDay = new Date();
      startOfDay.setUTCHours(0, 0, 0, 0);
      if (await tx.mediaAsset.count({ where: { uploaderId: user.id, createdAt: { gte: startOfDay } } }) >= MAX_UPLOADS_PER_DAY) throw new UploadQuotaError();
      const asset = await tx.mediaAsset.create({
        data: {
          id: newId(),
          storageKey: key,
          originalFilename: normalizeMediaFilename(input.filename),
          mimeType: mime,
          byteSize: normalized.length,
          width: preview?.width ?? null,
          height: preview?.height ?? null,
          altText: input.altText?.trim() || null,
          credit: input.credit?.trim() || null,
          uploaderId: user.id,
        },
      });
      await audit(tx, {
        action: "media.uploaded",
        entityType: "MediaAsset",
        entityId: asset.id,
        actorId: user.id,
        metadata: { mimeType: mime, byteSize: normalized.length },
      });
      return asset;
    });
    return {
      ok: true,
      data: {
        id: created.id,
        mimeType: created.mimeType,
        byteSize: created.byteSize,
        width: created.width,
        height: created.height,
        altText: created.altText,
        credit: created.credit,
        url: mediaUrl(created.id),
      },
    };
  } catch (error) {
    await deleteStoredMedia(key).catch(() => undefined);
    if (error instanceof UploadQuotaError) return { ok: false, error: fail("rate_limited", "Quota atteint. Réessayez demain ou réutilisez une image de la bibliothèque.") };
    return { ok: false, error: fail("internal", "Enregistrement impossible : réessayez") };
  }
}

/**
 * Un média est public s'il illustre un contenu publié non futur :
 * couverture d'article/portrait, miniature de vidéo, ou image inline
 * dans le corps d'un article ou portrait publié.
 */
export async function isMediaPublic(mediaId: string): Promise<boolean> {
  const now = new Date();
  const published = { status: "PUBLISHED", publishedAt: { lte: now } } as const;
  // Un seul aller-retour SQL évite cinq requêtes concurrentes par image.
  const visible = await db.mediaAsset.findFirst({
    where: { id: mediaId, OR: [
      { articles: { some: published } },
      { portraitCovers: { some: published } },
      { videoThumbnails: { some: published } },
      { inlineArticles: { some: { article: published } } },
      { inlinePortraits: { some: { portrait: published } } },
    ] },
    select: { id: true },
  });
  return visible !== null;
}

/**
 * Remplace les relations inline d'un contenu dans la transaction appelante.
 * Vérifie que chaque asset existe ; lève BodyValidationError sinon.
 */
export async function syncInlineMedia(
  tx: Prisma.TransactionClient,
  kind: "article" | "portrait",
  id: string,
  doc: TipTapDoc,
): Promise<void> {
  const assetIds = extractInlineMediaIds(doc);
  if (kind === "article") {
    await tx.articleMedia.deleteMany({ where: { articleId: id } });
  } else {
    await tx.portraitMedia.deleteMany({ where: { portraitId: id } });
  }
  if (assetIds.length === 0) return;
  const existing = await tx.mediaAsset.findMany({
    where: { id: { in: assetIds } },
    select: { id: true },
  });
  if (existing.length !== assetIds.length) {
    throw new BodyValidationError("Image inline introuvable : téléversez-la d'abord dans la bibliothèque");
  }
  if (kind === "article") {
    await tx.articleMedia.createMany({
      data: assetIds.map((mediaId) => ({ articleId: id, mediaId })),
      skipDuplicates: true,
    });
  } else {
    await tx.portraitMedia.createMany({
      data: assetIds.map((mediaId) => ({ portraitId: id, mediaId })),
      skipDuplicates: true,
    });
  }
}

export interface MediaUsage {
  covers: number;
  inline: number;
  thumbnails: number;
}

export interface MediaListItem {
  id: string;
  originalFilename: string | null;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  credit: string | null;
  createdAt: Date;
  usage: MediaUsage;
}

export interface MediaList {
  items: MediaListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const MEDIA_ADMIN_PAGE_SIZE = 20;
export const MEDIA_MAX_PAGE_SIZE = 50;

/** Bibliothèque : recherche sur nom, texte alternatif et crédit, sans chemin interne. */
export async function listMedias(
  user: SessionUser,
  options: { page?: number; pageSize?: number; q?: string; usage?: "all" | "used" | "unused" },
): Promise<ServiceResult<MediaList>> {
  if (!can(user, "media.upload")) {
    return { ok: false, error: fail("forbidden", "Bibliothèque réservée à l'équipe de rédaction") };
  }
  if (!Number.isInteger(options.page ?? 1) || (options.page ?? 1) < 1 || (options.page ?? 1) > 10000 || (options.q?.length ?? 0) > 100) return { ok: false, error: fail("validation", "Filtres invalides. Réinitialisez la recherche de médias.") };
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(MEDIA_MAX_PAGE_SIZE, Math.max(1, options.pageSize ?? MEDIA_ADMIN_PAGE_SIZE));
  const q = options.q?.trim() ?? "";
  const where: Prisma.MediaAssetWhereInput = q
    ? {
        OR: [
          { altText: { contains: q, mode: "insensitive" } },
          { credit: { contains: q, mode: "insensitive" } },
          { originalFilename: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};
  const usageFilter = options.usage ?? "all";
  const references: Prisma.MediaAssetWhereInput = { OR: [
    { articles: { some: {} } }, { portraitCovers: { some: {} } },
    { videoThumbnails: { some: {} } }, { inlineArticles: { some: {} } }, { inlinePortraits: { some: {} } },
  ] };
  if (usageFilter === "used") where.AND = [references];
  if (usageFilter === "unused") where.NOT = references;
  const [total, assets] = await db.$transaction([
    db.mediaAsset.count({ where }),
    db.mediaAsset.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        _count: {
          select: {
            articles: true,
            portraitCovers: true,
            videoThumbnails: true,
            inlineArticles: true,
            inlinePortraits: true,
          },
        },
      },
    }),
  ]);
  const allItems: MediaListItem[] = assets.map((asset) => ({
    id: asset.id,
    originalFilename: asset.originalFilename,
    mimeType: asset.mimeType,
    byteSize: asset.byteSize,
    width: asset.width,
    height: asset.height,
    altText: asset.altText,
    credit: asset.credit,
    createdAt: asset.createdAt,
    usage: {
      covers: asset._count.articles + asset._count.portraitCovers,
      inline: asset._count.inlineArticles + asset._count.inlinePortraits,
      thumbnails: asset._count.videoThumbnails,
    },
  }));
  return {
    ok: true,
    data: {
      items: allItems,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

/** Derniers téléversements pour le sélecteur des éditeurs. */
export async function listRecentUploads(
  user: SessionUser,
  limit = 30,
): Promise<ServiceResult<{ id: string; altText: string | null; mimeType: string }[]>> {
  if (!can(user, "media.upload")) {
    return { ok: false, error: fail("forbidden", "Bibliothèque réservée à l'équipe de rédaction") };
  }
  const assets = await db.mediaAsset.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: Math.min(100, Math.max(1, limit)),
    select: { id: true, altText: true, mimeType: true },
  });
  return { ok: true, data: assets };
}

/**
 * Supprime un média non référencé (admin uniquement).
 * Contrôle transactionnel de toutes les références (couvertures, inline,
 * miniatures) ; suppression physique du fichier avec reprise documentée :
 * si le fichier ne peut pas être effacé, la ligne est déjà supprimée et
 * `fileRemoved` vaut false — nettoyer la clé orpheline après vérification
 * qu'aucune ligne ne la référence.
 */
export async function deleteMedia(
  user: SessionUser,
  id: string,
): Promise<ServiceResult<{ id: string; fileRemoved: boolean }>> {
  if (!can(user, "media.delete")) {
    return { ok: false, error: fail("forbidden", "Suppression réservée à l'administrateur") };
  }
  let removed: ServiceResult<{ storageKey: string }>;
  try {
    removed = await db.$transaction(async (tx): Promise<ServiceResult<{ storageKey: string }>> => {
      await tx.$queryRaw`SELECT id FROM "MediaAsset" WHERE id = ${id} FOR UPDATE`;
      const asset = await tx.mediaAsset.findUnique({ where: { id }, include: { _count: { select: {
        articles: true, portraitCovers: true, videoThumbnails: true, inlineArticles: true, inlinePortraits: true,
      } } } });
      if (!asset) return { ok: false, error: fail("not_found", "Média introuvable. Rechargez la bibliothèque.") };
      if (Object.values(asset._count).some((count) => count > 0)) {
        return { ok: false, error: fail("conflict", "Média encore utilisé. Retirez ses références avant de le supprimer.") };
      }
      await tx.mediaAsset.delete({ where: { id } });
      await audit(tx, { action: "media.deleted", entityType: "MediaAsset", entityId: id, actorId: user.id,
        metadata: { storageKey: asset.storageKey, byteSize: asset.byteSize } });
      return { ok: true, data: { storageKey: asset.storageKey } };
    });
  } catch {
    return { ok: false, error: fail("conflict", "Suppression interrompue. Rechargez la bibliothèque avant de réessayer.") };
  }
  if (!removed.ok) return removed;
  let fileRemoved = true;
  try {
    await deleteStoredMedia(removed.data.storageKey);
  } catch {
    fileRemoved = false;
  }
  return { ok: true, data: { id, fileRemoved } };
}

/** Lecture privée du stockage ; le contrôleur vérifie préalablement la visibilité. */
export async function readMediaFile(mediaId: string): Promise<{ mimeType: string; bytes: Buffer } | null> {
  const asset = await db.mediaAsset.findUnique({ where: { id: mediaId } });
  if (!asset) return null;
  return { mimeType: asset.mimeType, bytes: await readStoredMedia(asset.storageKey, Math.max(getEnv().MAX_IMAGE_BYTES, asset.byteSize)) };
}

export { detectMime, hashKey, mediaUrl } from "./validation";
