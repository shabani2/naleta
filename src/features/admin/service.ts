import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { audit, sanitizeMetadata } from "@/lib/audit";
import { fail, type ServiceResult, type ErrorCode } from "@/lib/errors";
import type { SessionUser } from "@/lib/permissions";
import { hashPassword, verifyPassword } from "@/lib/password";
import { newId } from "@/lib/slug";
import { adminFiltersSchema, auditFiltersSchema, changePasswordSchema, createUserSchema, passwordSchema, settingsSchema, updateUserSchema } from "./schemas";

const userSelect = { id: true, email: true, displayName: true, role: true, isActive: true, sessionVersion: true, mustChangePassword: true, createdAt: true } as const;
export type UserDto = Prisma.UserGetPayload<{ select: typeof userSelect }>;
class AdminError extends Error {
  constructor(public code: ErrorCode, message: string) { super(message); }
}
async function checkedActor(tx: Prisma.TransactionClient, actor: SessionUser, admin = true, allowTemporary = false) {
  const fresh = await tx.user.findUnique({ where: { id: actor.id } });
  if (!fresh?.isActive || fresh.sessionVersion !== actor.sessionVersion || (!allowTemporary && fresh.mustChangePassword) || (admin && fresh.role !== "ADMIN")) {
    throw new AdminError("forbidden", "Accès refusé. Reconnectez-vous avec un compte autorisé.");
  }
  return fresh;
}
async function run<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<ServiceResult<T>> {
  try { return { ok: true, data: await db.$transaction(fn, { timeout: 15000 }) }; }
  catch (error) {
    if (error instanceof AdminError) return { ok: false, error: fail(error.code, error.message) };
    if (typeof error === "object" && error && "code" in error && error.code === "P2002") return { ok: false, error: fail("conflict", "Ce compte existe déjà. Utilisez une autre adresse.") };
    throw error;
  }
}
async function accountLock(tx: Prisma.TransactionClient) {
  // Même verrou pour toutes les mutations de comptes, libéré au commit/rollback.
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(62461006)::text`;
}
function invalid<T>(): ServiceResult<T> { return { ok: false, error: fail("validation", "Champs invalides. Vérifiez les valeurs et les limites indiquées.") }; }

export async function createInternalUser(actor: SessionUser, raw: unknown): Promise<ServiceResult<UserDto>> {
  const parsed = createUserSchema.safeParse(raw);
  if (!parsed.success) return invalid();
  return run(async (tx) => {
    await accountLock(tx); await checkedActor(tx, actor);
    const passwordHash = await hashPassword(parsed.data.password);
    const created = await tx.user.create({ data: { id: newId(), email: parsed.data.email, displayName: parsed.data.displayName, role: parsed.data.role, passwordHash, mustChangePassword: true }, select: userSelect });
    await audit(tx, { action: "user.created", entityType: "User", entityId: created.id, actorId: actor.id, metadata: { role: created.role } });
    return created;
  });
}
export async function updateInternalUser(actor: SessionUser, id: string, raw: unknown): Promise<ServiceResult<UserDto>> {
  const parsed = updateUserSchema.safeParse(raw);
  if (!parsed.success) return invalid();
  return run(async (tx) => {
    await accountLock(tx); await checkedActor(tx, actor);
    const target = await tx.user.findUnique({ where: { id } });
    if (!target) throw new AdminError("not_found", "Compte introuvable. Rechargez la liste.");
    if (target.sessionVersion !== parsed.data.sessionVersion) throw new AdminError("conflict", "Compte modifié ailleurs. Rechargez la fiche.");
    if (target.isActive && target.role === "ADMIN" && (!parsed.data.isActive || parsed.data.role !== "ADMIN")) {
      const count = await tx.user.count({ where: { isActive: true, role: "ADMIN", id: { not: id } } });
      if (!count) throw new AdminError("conflict", "Dernier administrateur actif. Activez un autre administrateur avant cette action.");
    }
    const updated = await tx.user.update({ where: { id }, data: { displayName: parsed.data.displayName, role: parsed.data.role, isActive: parsed.data.isActive, sessionVersion: { increment: 1 } }, select: userSelect });
    await audit(tx, { action: "user.updated", entityType: "User", entityId: id, actorId: actor.id, metadata: { role: updated.role, isActive: updated.isActive } });
    return updated;
  });
}
export async function resetInternalPassword(actor: SessionUser, id: string, password: unknown): Promise<ServiceResult<{ id: string }>> {
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return invalid();
  return run(async (tx) => {
    await accountLock(tx); await checkedActor(tx, actor);
    const target = await tx.user.findUnique({ where: { id } });
    if (!target) throw new AdminError("not_found", "Compte introuvable. Rechargez la liste.");
    if (id === actor.id) throw new AdminError("validation", "Utilisez votre page personnelle. Votre ancien mot de passe y sera vérifié.");
    await tx.user.update({ where: { id }, data: { passwordHash: await hashPassword(parsed.data), mustChangePassword: true, sessionVersion: { increment: 1 } } });
    await audit(tx, { action: "user.password_reset", entityType: "User", entityId: id, actorId: actor.id });
    return { id };
  });
}
export async function revokeInternalSessions(actor: SessionUser, id: string): Promise<ServiceResult<{ id: string }>> {
  return run(async (tx) => {
    await accountLock(tx); await checkedActor(tx, actor);
    if (!await tx.user.findUnique({ where: { id }, select: { id: true } })) throw new AdminError("not_found", "Compte introuvable. Rechargez la liste.");
    await tx.user.update({ where: { id }, data: { sessionVersion: { increment: 1 } } });
    await audit(tx, { action: "user.sessions_revoked", entityType: "User", entityId: id, actorId: actor.id });
    return { id };
  });
}
export async function changeOwnPassword(actor: SessionUser, raw: unknown): Promise<ServiceResult<{ id: string }>> {
  const parsed = changePasswordSchema.safeParse(raw);
  if (!parsed.success) return invalid();
  return run<{ id: string } | { blocked: true } | { wrong: true }>(async (tx) => {
    await accountLock(tx);
    const fresh = await checkedActor(tx, actor, false, true);
    // Quota persistant par compte ; ne stocke aucun secret ni email.
    const key = `password-change:${actor.id}`;
    const since = new Date(Date.now() - 15 * 60 * 1000);
    if (await tx.loginAttempt.count({ where: { key, createdAt: { gte: since } } }) >= 5) return { blocked: true };
    if (!await verifyPassword(parsed.data.currentPassword, fresh.passwordHash)) {
      await tx.loginAttempt.create({ data: { id: newId(), key } });
      return { wrong: true };
    }
    if (await verifyPassword(parsed.data.password, fresh.passwordHash)) throw new AdminError("validation", "Mot de passe déjà utilisé. Choisissez un nouveau secret.");
    await tx.user.update({ where: { id: actor.id }, data: { passwordHash: await hashPassword(parsed.data.password), mustChangePassword: false, sessionVersion: { increment: 1 } } });
    await tx.loginAttempt.deleteMany({ where: { key } });
    await audit(tx, { action: "user.password_changed", entityType: "User", entityId: actor.id, actorId: actor.id });
    return { id: actor.id };
  }).then((result) => {
    if (result.ok && "blocked" in result.data) return { ok: false, error: fail("rate_limited", "Trop de tentatives. Réessayez dans quinze minutes.") };
    if (result.ok && "wrong" in result.data) return { ok: false, error: fail("validation", "Ancien mot de passe incorrect. Vérifiez votre saisie.") };
    if (!result.ok) return result;
    if ("id" in result.data) return { ok: true, data: { id: result.data.id } };
    return invalid();
  });
}
export async function listInternalUsers(actor: SessionUser, raw: unknown) {
  const parsed = adminFiltersSchema.safeParse(raw);
  if (!parsed.success) return invalid<never>();
  return run(async (tx) => {
    await checkedActor(tx, actor);
    const f = parsed.data;
    const where: Prisma.UserWhereInput = { ...(f.role ? { role: f.role } : {}), ...(f.active ? { isActive: f.active === "true" } : {}), ...(f.q ? { OR: [{ displayName: { contains: f.q, mode: "insensitive" } }, { email: { contains: f.q, mode: "insensitive" } }] } : {}) };
    const total = await tx.user.count({ where });
    const items = await tx.user.findMany({ where, select: userSelect, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (f.page - 1) * 20, take: 20 });
    return { items, total, pages: Math.max(1, Math.ceil(total / 20)) };
  });
}
export async function getInternalUser(actor: SessionUser, id: string) {
  return run(async (tx) => { await checkedActor(tx, actor); return tx.user.findUnique({ where: { id }, select: userSelect }); });
}
export async function listAudit(actor: SessionUser, raw: unknown) {
  const parsed = auditFiltersSchema.safeParse(raw);
  if (!parsed.success) return invalid<never>();
  return run(async (tx) => {
    await checkedActor(tx, actor);
    const f = parsed.data;
    const where: Prisma.AuditEventWhereInput = { ...(f.action ? { action: f.action } : {}), ...(f.type ? { entityType: f.type } : {}), ...((f.from || f.to) ? { createdAt: { ...(f.from ? { gte: new Date(`${f.from}T00:00:00Z`) } : {}), ...(f.to ? { lt: new Date(new Date(`${f.to}T00:00:00Z`).getTime() + 86400000) } : {}) } } : {}) };
    const total = await tx.auditEvent.count({ where });
    const rows = await tx.auditEvent.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (f.page - 1) * 20, take: 20, select: { id: true, actorId: true, action: true, entityType: true, entityId: true, createdAt: true, metadata: true } });
    // L'identité du compte n'est pas jointe. Les anciens événements sont filtrés aussi.
    const allowed = new Set(["status", "from", "to", "role", "version", "isActive", "legalApproved", "assigned", "kind", "target", "draftId", "linkedArticles", "linkedPortraits"]);
    const items = rows.map((r) => ({ ...r, metadata: sanitizeMetadata(Object.fromEntries(Object.entries((r.metadata ?? {}) as Record<string, string | number | boolean | null>).filter(([key]) => allowed.has(key)))) ?? {} }));
    return { items, total, pages: Math.max(1, Math.ceil(total / 20)) };
  });
}
export async function saveSettings(actor: SessionUser, raw: unknown) {
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return invalid<never>();
  return run(async (tx) => {
    await accountLock(tx); await checkedActor(tx, actor);
    const current = await tx.siteSettings.findUnique({ where: { id: "site" } });
    if ((current?.version ?? 0) !== parsed.data.version) throw new AdminError("conflict", "Paramètres modifiés ailleurs. Rechargez la page.");
    const { version, ...values } = parsed.data;
    const data = { ...values, contactEmail: values.contactEmail || null, version: version + 1 };
    const result = current ? await tx.siteSettings.update({ where: { id: "site" }, data }) : await tx.siteSettings.create({ data: { id: "site", ...data } });
    await audit(tx, { action: "settings.updated", entityType: "SiteSettings", entityId: "site", actorId: actor.id, metadata: { version: result.version, legalApproved: result.legalApproved } });
    return { version: result.version };
  });
}

export async function getDashboard(actor: SessionUser) {
  return run(async (tx) => {
    await checkedActor(tx, actor, false);
    const articles = await tx.article.groupBy({ by: ["status"], _count: true });
    const portraits = await tx.portrait.groupBy({ by: ["status"], _count: true });
    const videos = await tx.video.groupBy({ by: ["status"], _count: true });
    const contributions = await tx.contribution.groupBy({ by: ["status"], _count: true });
    const media = await tx.mediaAsset.count();
    const queue = await tx.$queryRaw<{ id: string; title: string; type: string }[]>`
      SELECT id, title, type FROM (
        SELECT id, title, 'articles' AS type, "updatedAt" FROM "Article" WHERE status = 'IN_REVIEW'
        UNION ALL SELECT id, "fullName", 'portraits', "updatedAt" FROM "Portrait" WHERE status = 'IN_REVIEW'
        UNION ALL SELECT id, title, 'videos', "updatedAt" FROM "Video" WHERE status = 'IN_REVIEW'
      ) q ORDER BY "updatedAt", id LIMIT 10`;
    const pending = await tx.contribution.findMany({ where: { status: { in: ["RECEIVED", "IN_REVIEW", "NEEDS_INFO", "ACCEPTED"] } }, select: { id: true, title: true }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: 5 });
    const weeks = await tx.$queryRaw<{ week: Date; total: number }[]>`
      SELECT date_trunc('week', d) AS week, count(*)::int AS total FROM (
        SELECT "firstPublishedAt" AS d FROM "Article"
        UNION ALL SELECT "firstPublishedAt" FROM "Portrait"
        UNION ALL SELECT "firstPublishedAt" FROM "Video"
      ) dates WHERE d >= date_trunc('week', CURRENT_TIMESTAMP) - interval '7 weeks' AND d <= CURRENT_TIMESTAMP
      GROUP BY 1 ORDER BY 1 DESC`;
    return { articles, portraits, videos, contributions, media, queue, pending, weeks };
  });
}
