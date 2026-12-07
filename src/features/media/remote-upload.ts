import { z } from "zod";
import { db } from "@/lib/db";
import { newId } from "@/lib/slug";
import { getEnv } from "@/lib/env";
import { can, type SessionUser } from "@/lib/permissions";
import { fail, type ServiceResult } from "@/lib/errors";
import { signRawUpload, readStoredMedia, deleteStoredMedia } from "./storage";
import { uploadCoverImage } from "./service";
import { detectMime } from "./validation";
import { IMAGE_INPUT_LABEL, IMAGE_INPUT_TYPES, MAX_UPLOAD_IMAGE_BYTES } from "./formats";

export const remoteUploadSchema = z.object({
  originalFilename: z.string().max(180).optional(),
  byteSize: z.number().int().min(1).max(MAX_UPLOAD_IMAGE_BYTES),
  mimeType: z.enum(IMAGE_INPUT_TYPES),
  altText: z.string().trim().max(250).optional(),
  credit: z.string().trim().max(250).optional(),
}).strict();
export async function beginRemoteUpload(user: SessionUser, raw: unknown): Promise<ServiceResult<{ driver: "local" } | { driver: "s3"; uploadId: string; url: string }>> {
  if (!can(user, "media.upload")) return { ok: false, error: fail("forbidden", "Accès refusé. Reconnectez-vous avec un compte autorisé.") };
  const parsed = remoteUploadSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: fail("validation", `Image invalide. Choisissez un fichier ${IMAGE_INPUT_LABEL} de 5 Mo maximum.`) };
  const env = getEnv();
  if (parsed.data.byteSize > env.MAX_IMAGE_BYTES) return { ok: false, error: fail("payload_too_large", "L’image dépasse la limite de poids configurée.") };
  if (env.STORAGE_DRIVER === "local") return { ok: true, data: { driver: "local" } };
  const ticket = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`media-upload:${user.id}`}))::text`;
    const count = await tx.mediaUpload.count({ where: { uploaderId: user.id, createdAt: { gt: new Date(Date.now() - 15 * 60000) } } });
    if (count >= 20) return null;
    const id = newId();
    return tx.mediaUpload.create({ data: { id, uploaderId: user.id, sessionVersion: user.sessionVersion, storageKey: `quarantine/${id}`, ...parsed.data, expiresAt: new Date(Date.now() + 10 * 60000) } });
  });
  if (!ticket) return { ok: false, error: fail("rate_limited", "Trop de téléversements. Réessayez dans quinze minutes.") };
  return { ok: true, data: { driver: "s3", uploadId: ticket.id, url: await signRawUpload(ticket.storageKey, ticket.byteSize, ticket.mimeType) } };
}
export async function completeRemoteUpload(user: SessionUser, id: string) {
  if (!can(user, "media.upload")) return { ok: false as const, error: fail("forbidden", "Accès refusé. Reconnectez-vous avec un compte autorisé.") };
  if (getEnv().STORAGE_DRIVER !== "s3") return { ok: false as const, error: fail("validation", "Téléversement distant indisponible. Rechargez le formulaire.") };
  const claimed = await db.mediaUpload.updateMany({ where: { id, uploaderId: user.id, sessionVersion: user.sessionVersion, expiresAt: { gt: new Date() }, claimedAt: null }, data: { claimedAt: new Date() } });
  if (claimed.count !== 1) return { ok: false as const, error: fail("conflict", "Téléversement expiré ou déjà traité. Sélectionnez de nouveau le fichier.") };
  const ticket = await db.mediaUpload.findUniqueOrThrow({ where: { id } });
  try {
    const bytes = await readStoredMedia(ticket.storageKey, ticket.byteSize);
    if (bytes.length !== ticket.byteSize || detectMime(bytes) !== ticket.mimeType) return { ok: false as const, error: fail("validation", "Fichier incomplet ou format différent. Sélectionnez de nouveau le fichier.") };
    return await uploadCoverImage(user, { buffer: bytes, filename: ticket.originalFilename ?? "image", altText: ticket.altText ?? undefined, credit: ticket.credit ?? undefined });
  } catch {
    return { ok: false as const, error: fail("internal", "Téléversement interrompu. Sélectionnez de nouveau le fichier.") };
  } finally { await deleteStoredMedia(ticket.storageKey).catch(() => undefined); }
}
