import { createHmac, randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { fail, type ServiceResult } from "@/lib/errors";
import { can, type SessionUser } from "@/lib/permissions";
import { newId, slugify, uniqueSlug } from "@/lib/slug";

import { scheduleContributionMail } from "@/features/notifications/schedule";
import { cancelPendingEditorialReplies, enqueueContributionMail, type MailTicket } from "@/features/notifications/outbox";
import { getEnv } from "@/lib/env";

import { isUniqueError, VersionConflictError } from "@/features/articles/service";
import { BodyValidationError, parseAndValidateBody } from "@/features/articles/tiptap";
import { syncInlineMedia } from "@/features/media/service";
import { hashKey } from "@/features/media/validation";

import {
  assignContributionSchema,
  CONSENT_VERSION,
  contributionFiltersSchema,
  convertContributionSchema,
  noteContributionSchema,
  submitContributionSchema,
  type ConvertContributionInput,
} from "./schemas";
import { deriveExcerpt, textToTipTapDoc } from "./text";

const MAX_PER_HOUR = 5;
const WINDOW_MS = 60 * 60 * 1000;

/** Référence publique opaque : non devinable, sans PII. */
function makeReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomUUID().replace(/-/g, "");
  let suffix = "";
  for (let i = 0; i < 8 && i * 2 + 1 < bytes.length; i += 1) {
    const pair = bytes.slice(i * 2, i * 2 + 2);
    suffix += alphabet[parseInt(pair, 16) % alphabet.length];
  }
  return `NL-${suffix}`;
}

function denied(user: SessionUser, action: Parameters<typeof can>[1]): ServiceResult<never> | null {
  if (!can(user, action)) {
    return { ok: false, error: fail("forbidden", "Accès refusé. Contactez un administrateur.") };
  }
  return null;
}

export interface SubmitResult {
  reference: string;
  duplicate: boolean;
}

/**
 * Soumission publique (aucun compte requis).
 * Honeypot rempli → succès factice neutre (aucune création, anti-spam).
 * Clé d'idempotence → renvoie la référence existante (anti double-clic/réémission).
 * Rate-limit persistant sérialisé par origine hachée.
 */
export async function submitContribution(
  raw: unknown,
  ip: string,
): Promise<ServiceResult<SubmitResult>> {
  const parsed = submitContributionSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: fail("validation", first ? first.message : "Proposition invalide"),
    };
  }
  const input = parsed.data;
  if (input.website && input.website.length > 0) {
    // Spam probable : réponse neutre, sans création ni journal.
    return { ok: true, data: { reference: makeReference(), duplicate: false } };
  }
  const env = getEnv();
  // Le formulaire n'authentifie pas le destinataire. Au plus un accusé par
  // adresse et par heure, même si plusieurs origines soumettent un récit.
  const mailKey = env.MAIL_ENABLED
    ? `contrib-mail:${createHmac("sha256", env.AUTH_SECRET).update(input.submitterEmail.toLowerCase()).digest("hex")}`
    : null;
  const anonymousOrigin = !ip || ip === "unknown";
  const key = anonymousOrigin
    ? `contrib-contact:${createHmac("sha256", env.AUTH_SECRET).update(input.submitterEmail.toLowerCase()).digest("hex")}`
    : hashKey(`contrib|${ip}`);
  const fallbackKey = "contrib:unknown-origin";
  const windowStart = new Date(Date.now() - WINDOW_MS);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const outcome = await db.$transaction(async (tx) => {
        // Verrou transactionnel : quota et idempotence sérialisés par origine.
        if (anonymousOrigin) await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${fallbackKey}, 0))::text AS locked`;
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))::text AS locked`;
        const existing = await tx.contribution.findUnique({
          where: { idempotencyKey: input.idempotencyKey },
          select: { publicReference: true },
        });
        if (existing) return { reference: existing.publicReference, duplicate: true } as const;
        const recent = await tx.loginAttempt.count({ where: { key, createdAt: { gte: windowStart } } });
        if (recent >= MAX_PER_HOUR) return null;
        if (anonymousOrigin && await tx.loginAttempt.count({ where: { key: fallbackKey, createdAt: { gte: windowStart } } }) >= 60) return null;
        const row = await tx.contribution.create({
          data: {
            id: newId(),
            publicReference: makeReference(),
            idempotencyKey: input.idempotencyKey,
            kind: input.kind,
            submitterName: input.submitterName,
            submitterEmail: input.submitterEmail,
            subjectName: input.subjectName,
            title: input.title,
            storyText: input.storyText,
            profession: input.profession,
            locationLabel: input.locationLabel,
            consentAt: new Date(),
            consentVersion: CONSENT_VERSION,
            rightsConfirmed: true,
          },
          select: { id: true, publicReference: true },
        });
        await tx.loginAttempt.createMany({ data: [
          { id: newId(), key },
          ...(anonymousOrigin ? [{ id: newId(), key: fallbackKey }] : []),
        ] });
        await audit(tx, {
          action: "contribution.received",
          entityType: "Contribution",
          entityId: row.id,
          metadata: { kind: input.kind },
        });
        let sendReceipt = false;
        if (mailKey) {
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${mailKey}, 0))::text AS locked`;
          const recentReceipt = await tx.loginAttempt.count({ where: { key: mailKey, createdAt: { gte: windowStart } } });
          if (recentReceipt === 0) {
            await tx.loginAttempt.create({ data: { id: newId(), key: mailKey } });
            sendReceipt = true;
          }
        }
        const tickets: MailTicket[] = [];
        if (sendReceipt) tickets.push(await enqueueContributionMail(tx, row.id, "received"));
        if (env.MAIL_ENABLED && env.MAIL_ADMIN_TO) tickets.push(await enqueueContributionMail(tx, row.id, "new-for-admin"));
        return { reference: row.publicReference, duplicate: false, tickets } as const;
      });
      if (!outcome) return { ok: false, error: fail("rate_limited", "Trop de propositions. Réessayez dans une heure.") };
      if (!outcome.duplicate) for (const ticket of outcome.tickets) scheduleContributionMail(ticket);
      return { ok: true, data: { reference: outcome.reference, duplicate: outcome.duplicate } };
    } catch (error) {
      if (isUniqueError(error)) {
        const raced = await db.contribution.findUnique({
          where: { idempotencyKey: input.idempotencyKey },
          select: { publicReference: true },
        });
        if (raced) return { ok: true, data: { reference: raced.publicReference, duplicate: true } };
      } else {
        throw error;
      }
    }
  }
  return { ok: false, error: fail("conflict", "Proposition déjà reçue : vérifiez votre référence") };
}

export interface ContributionListItem {
  id: string;
  publicReference: string;
  kind: "SELF" | "OTHER";
  title: string;
  status: string;
  assignedTo: { displayName: string } | null;
  notesCount: number;
  converted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContributionList {
  items: ContributionListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  pendingCount: number;
}

/** File de réception pour l'équipe (rédacteur ou admin). */
export async function listContributions(
  user: SessionUser,
  raw: unknown,
): Promise<ServiceResult<ContributionList>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  const parsed = contributionFiltersSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Filtres invalides. Corrigez les dates ou la pagination.") };
  }
  const { page, pageSize: rawSize, status, assignedTo, unassigned, from, until } = parsed.data;
  const safePage = Math.max(1, page);
  const pageSize = Math.min(50, Math.max(1, rawSize));
  const where = {
    ...((from || until) ? { createdAt: {
      ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
      ...(until ? { lt: new Date(new Date(`${until}T00:00:00.000Z`).getTime() + 86_400_000) } : {}),
    } } : {}),
    ...(status ? { status } : {}),
    ...(assignedTo ? { assignedToId: assignedTo } : {}),
    ...(unassigned ? { assignedToId: null } : {}),
  };
  const [total, items, pendingCount] = await db.$transaction([
    db.contribution.count({ where }),
    db.contribution.findMany({
      where,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip: (safePage - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, publicReference: true, kind: true, title: true, status: true, createdAt: true, updatedAt: true,
        assignedTo: { select: { displayName: true } },
        _count: { select: { notes: true } },
        conversion: { select: { id: true } },
      },
    }),
    db.contribution.count({ where: { status: { in: ["RECEIVED", "IN_REVIEW"] } } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const resolvedPage = Math.min(safePage, totalPages);
  const resolvedItems = resolvedPage === safePage || total === 0 ? items : await db.contribution.findMany({
    where,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    skip: (resolvedPage - 1) * pageSize,
    take: pageSize,
    select: {
      id: true, publicReference: true, kind: true, title: true, status: true, createdAt: true, updatedAt: true,
      assignedTo: { select: { displayName: true } },
      _count: { select: { notes: true } },
      conversion: { select: { id: true } },
    },
  });
  return {
    ok: true,
    data: {
      items: resolvedItems.map((c) => ({
        id: c.id,
        publicReference: c.publicReference,
        kind: c.kind,
        title: c.title,
        status: c.status,
        assignedTo: c.assignedTo,
        notesCount: c._count.notes,
        converted: c.conversion !== null,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
      total,
      page: resolvedPage,
      pageSize,
      totalPages,
      pendingCount,
    },
  };
}

/** Détail interne : contact privé, consentement, notes, conversion. */
export async function getContributionById(user: SessionUser, id: string): Promise<ServiceResult<{
  id: string;
  publicReference: string;
  kind: "SELF" | "OTHER";
  submitterName: string;
  submitterEmail: string;
  subjectName: string | null;
  title: string;
  storyText: string;
  profession: string | null;
  locationLabel: string | null;
  consentAt: Date;
  consentVersion: string;
  rightsConfirmed: boolean;
  status: string;
  assignedTo: { id: string; displayName: string } | null;
  resolutionReason: string | null;
  version: number;
  createdAt: Date;
  editorialReplies: { id: string; body: string | null; createdAt: Date; finishedAt: Date | null; outcome: string | null }[];
  notes: { id: string; note: string; createdAt: Date; author: { displayName: string } }[];
  conversion: {
    target: "article" | "portrait";
    id: string;
    slug: string;
    title: string;
    status: string;
  } | null;
}>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  const contribution = await db.contribution.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, displayName: true } },
      notes: {
        orderBy: [{ createdAt: "asc" }],
        include: { author: { select: { displayName: true } } },
      },
      mailOutbox: {
        where: { kind: "editorial-reply" },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 20,
        select: { id: true, editorialBody: true, createdAt: true, finishedAt: true, outcome: true },
      },
      conversion: {
        include: {
          article: { select: { id: true, slug: true, title: true, status: true } },
          portrait: { select: { id: true, slug: true, fullName: true, status: true } },
        },
      },
    },
  });
  if (!contribution) return { ok: false, error: fail("not_found", "Proposition introuvable. Revenez à la liste.") };
  return {
    ok: true,
    data: {
      id: contribution.id,
      publicReference: contribution.publicReference,
      kind: contribution.kind,
      submitterName: contribution.submitterName,
      submitterEmail: contribution.submitterEmail,
      subjectName: contribution.subjectName,
      title: contribution.title,
      storyText: contribution.storyText,
      profession: contribution.profession,
      locationLabel: contribution.locationLabel,
      consentAt: contribution.consentAt,
      consentVersion: contribution.consentVersion,
      rightsConfirmed: contribution.rightsConfirmed,
      status: contribution.status,
      assignedTo: contribution.assignedTo,
      resolutionReason: contribution.resolutionReason,
      version: contribution.version,
      createdAt: contribution.createdAt,
      notes: contribution.notes,
      editorialReplies: contribution.mailOutbox.map(({ editorialBody, ...reply }) => ({ ...reply, body: editorialBody })),
      conversion: contribution.conversion
        ? contribution.conversion.article
          ? {
              target: "article" as const,
              id: contribution.conversion.article.id,
              slug: contribution.conversion.article.slug,
              title: contribution.conversion.article.title,
              status: contribution.conversion.article.status,
            }
          : contribution.conversion.portrait
            ? {
                target: "portrait" as const,
                id: contribution.conversion.portrait.id,
                slug: contribution.conversion.portrait.slug,
                title: contribution.conversion.portrait.fullName,
                status: contribution.conversion.portrait.status,
              }
            : null
        : null,
    },
  };
}

/** Assigne la proposition à un rédacteur/admin actif (ou désassigne). */
export async function assignContribution(
  user: SessionUser,
  id: string,
  raw: unknown,
): Promise<ServiceResult<{ id: string }>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  const parsed = assignContributionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Assignation invalide. Choisissez un membre actif.") };
  }
  const current = await db.contribution.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Proposition introuvable. Revenez à la liste.") };
  let notifyAssigneeId: string | null = null;
  if (parsed.data.assigneeId) {
    const assignee = await db.user.findFirst({
      where: { id: parsed.data.assigneeId, isActive: true, role: { in: ["ADMIN", "EDITOR"] } },
    });
    if (!assignee) {
      return { ok: false, error: fail("validation", "Membre indisponible. Choisissez un membre actif.") };
    }
    if (current.assignedToId !== assignee.id) notifyAssigneeId = assignee.id;
  }
  try {
    const ticket = await db.$transaction(async (tx) => {
      const bumped = await tx.contribution.updateMany({
        where: { id, version: parsed.data.expectedVersion, status: { in: ["RECEIVED", "IN_REVIEW", "NEEDS_INFO", "ACCEPTED"] } },
        data: {
          assignedToId: parsed.data.assigneeId,
          version: { increment: 1 },
        },
      });
      if (bumped.count === 0) throw new VersionConflictError();
      await audit(tx, {
        action: "contribution.assigned",
        entityType: "Contribution",
        entityId: id,
        actorId: user.id,
        metadata: { assigned: parsed.data.assigneeId !== null },
      });
      return getEnv().MAIL_ENABLED && notifyAssigneeId ? enqueueContributionMail(tx, id, "assigned", notifyAssigneeId) : null;
    });
    if (ticket) scheduleContributionMail(ticket);
    return { ok: true, data: { id } };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return { ok: false, error: fail("conflict", "Proposition modifiée. Rechargez la page.") };
    }
    throw error;
  }
}

/** Ajoute une note interne (jamais copiée dans une publication). */
export async function addContributionNote(
  user: SessionUser,
  id: string,
  raw: unknown,
): Promise<ServiceResult<{ id: string }>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  const parsed = noteContributionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Note invalide. Saisissez un texte de 5 000 caractères maximum.") };
  }
  return db.$transaction<ServiceResult<{ id: string }>>(async (tx) => {
    // Même ligne verrouillée que l’archivage et l’effacement : aucune note tardive.
    await tx.$queryRaw`SELECT "id" FROM "Contribution" WHERE "id" = ${id} FOR UPDATE`;
    const current = await tx.contribution.findUnique({ where: { id }, select: { status: true } });
    if (!current) return { ok: false, error: fail("not_found", "Proposition introuvable. Revenez à la liste.") };
    if (current.status === "ARCHIVED") return { ok: false, error: fail("conflict", "Proposition archivée. Ajoutez les notes avant l’archivage.") };
    const created = await tx.contributionNote.create({
      data: { id: newId(), contributionId: id, authorId: user.id, note: parsed.data.note },
    });
    await audit(tx, { action: "contribution.note_added", entityType: "Contribution", entityId: id, actorId: user.id });
    return { ok: true, data: { id: created.id } };
  });
}

async function transitionContribution(
  user: SessionUser,
  id: string,
  expectedVersion: number,
  from: ("RECEIVED" | "IN_REVIEW" | "NEEDS_INFO" | "ACCEPTED" | "REJECTED" | "CONVERTED" | "ARCHIVED")[],
  to: "IN_REVIEW" | "NEEDS_INFO" | "ACCEPTED" | "REJECTED" | "ARCHIVED",
  action: "contribution.review_started" | "contribution.info_requested" | "contribution.accepted" | "contribution.rejected" | "contribution.archived",
  resolutionReason: string | null,
  requireReason: boolean,
): Promise<ServiceResult<{ id: string }>> {
  const current = await db.contribution.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Proposition introuvable. Revenez à la liste.") };
  if (!from.includes(current.status)) {
    return { ok: false, error: fail("conflict", "Statut incompatible. Rechargez la proposition.") };
  }
  if (requireReason && !resolutionReason) {
    return { ok: false, error: fail("validation", "Motif absent. Renseignez un motif interne.") };
  }
  try {
    const ticket = await db.$transaction(async (tx) => {
      const bumped = await tx.contribution.updateMany({
        where: { id, version: expectedVersion, status: { in: from } },
        data: { status: to, resolutionReason, version: { increment: 1 } },
      });
      if (bumped.count === 0) throw new VersionConflictError();
      await audit(tx, {
        action,
        entityType: "Contribution",
        entityId: id,
        actorId: user.id,
        metadata: { from: current.status, to },
      });
      if (to === "ARCHIVED") await cancelPendingEditorialReplies(tx, id);
      const kind = to === "NEEDS_INFO" ? "needs-info" : to === "ACCEPTED" ? "accepted" : to === "REJECTED" ? "rejected" : null;
      return getEnv().MAIL_ENABLED && kind && current.submitterEmail ? enqueueContributionMail(tx, id, kind) : null;
    });
    if (ticket) scheduleContributionMail(ticket);
    return { ok: true, data: { id } };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return { ok: false, error: fail("conflict", "Proposition modifiée. Rechargez la page.") };
    }
    throw error;
  }
}

/** Passe une proposition reçue en examen. */
export async function startContributionReview(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string }>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  return transitionContribution(user, id, expectedVersion, ["RECEIVED"], "IN_REVIEW", "contribution.review_started", null, false);
}

/** Demande des précisions (retour manuel hors plateforme, motif interne requis). */
export async function requestContributionInfo(
  user: SessionUser,
  id: string,
  reason: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string }>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  const motive = reason.trim();
  if (!motive) return { ok: false, error: fail("validation", "Motif absent. Renseignez un motif interne.") };
  if (motive.length > 2000) return { ok: false, error: fail("validation", "Motif trop long. Limitez-le à 2 000 caractères.") };
  return transitionContribution(user, id, expectedVersion, ["IN_REVIEW"], "NEEDS_INFO", "contribution.info_requested", motive, true);
}

/** Replace une demande d'infos en examen après traitement manuel. */
export async function resumeContributionReview(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string }>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  return transitionContribution(user, id, expectedVersion, ["NEEDS_INFO"], "IN_REVIEW", "contribution.review_started", null, false);
}

/** Accepte la proposition (ouvre la conversion en brouillon). */
export async function acceptContribution(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string }>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  return transitionContribution(user, id, expectedVersion, ["IN_REVIEW", "NEEDS_INFO"], "ACCEPTED", "contribution.accepted", null, false);
}

/** Rejette la proposition (motif interne requis, jamais publié). */
export async function rejectContribution(
  user: SessionUser,
  id: string,
  reason: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string }>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  const motive = reason.trim();
  if (!motive) return { ok: false, error: fail("validation", "Motif absent. Renseignez un motif interne.") };
  if (motive.length > 2000) return { ok: false, error: fail("validation", "Motif trop long. Limitez-le à 2 000 caractères.") };
  return transitionContribution(user, id, expectedVersion, ["IN_REVIEW", "NEEDS_INFO"], "REJECTED", "contribution.rejected", motive, true);
}

/** Archive la proposition traitée (admin uniquement). */
export async function archiveContribution(
  user: SessionUser,
  id: string,
  expectedVersion: number,
): Promise<ServiceResult<{ id: string }>> {
  const no = denied(user, "contribution.manage");
  if (no) return no;
  return transitionContribution(
    user,
    id,
    expectedVersion,
    ["NEEDS_INFO", "REJECTED", "CONVERTED"],
    "ARCHIVED",
    "contribution.archived",
    null,
    false,
  );
}

export interface ConversionResult {
  target: "article" | "portrait";
  id: string;
  slug: string;
  duplicate: boolean;
}

/**
 * Convertit une proposition acceptée en brouillon Article OU Portrait.
 * Atomique : brouillon + liaison + passage CONVERTED dans la même transaction.
 * Idempotent : une conversion existante est renvoyée sans nouvel écrit.
 * Seuls titre/récit (texte sûr) et champs choisis par le rédacteur sont repris ;
 * email, notes et identité privée ne sont jamais copiés dans le brouillon.
 */
export async function convertContribution(
  user: SessionUser,
  id: string,
  raw: ConvertContributionInput,
): Promise<ServiceResult<ConversionResult>> {
  const no = denied(user, "contribution.review");
  if (no) return no;
  const parsed = convertContributionSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: fail("validation", first ? first.message : "Conversion invalide"),
    };
  }
  const input = parsed.data;
  const contribution = await db.contribution.findUnique({
    where: { id },
    include: {
      conversion: {
        include: {
          article: { select: { id: true, slug: true } },
          portrait: { select: { id: true, slug: true } },
        },
      },
    },
  });
  if (!contribution) return { ok: false, error: fail("not_found", "Proposition introuvable. Revenez à la liste.") };
  if (contribution.conversion?.article) {
    return {
      ok: true,
      data: { target: "article", id: contribution.conversion.article.id, slug: contribution.conversion.article.slug, duplicate: true },
    };
  }
  if (contribution.conversion?.portrait) {
    return {
      ok: true,
      data: { target: "portrait", id: contribution.conversion.portrait.id, slug: contribution.conversion.portrait.slug, duplicate: true },
    };
  }
  if (contribution.status !== "ACCEPTED") {
    return { ok: false, error: fail("conflict", "Proposition non acceptée. Acceptez-la avant la conversion.") };
  }
  const category = await db.category.findFirst({
    where: { id: input.categoryId, isActive: true },
  });
  if (!category) {
    return { ok: false, error: fail("validation", "Rubrique indisponible. Choisissez une rubrique active.") };
  }
  let doc: ReturnType<typeof parseAndValidateBody>["doc"];
  try {
    doc = parseAndValidateBody(textToTipTapDoc(contribution.storyText)).doc;
  } catch (error) {
    if (error instanceof BodyValidationError) {
      return { ok: false, error: fail("validation", error.message) };
    }
    throw error;
  }

  try {
    const result = await db.$transaction(async (tx) => {
      if (input.target === "article") {
        const title = input.title?.trim() || contribution.title;
        const excerpt = input.excerpt?.trim() || deriveExcerpt(contribution.storyText);
        const slug = await uniqueSlug(slugify(title) || "histoire", async (s) => {
          const existing = await tx.article.findUnique({ where: { slug: s }, select: { id: true } });
          return Boolean(existing);
        });
        const targetId = newId();
        await tx.article.create({
          data: {
            id: targetId,
            title,
            slug,
            excerpt,
            bodyJson: doc as unknown as Prisma.InputJsonValue,
            bodyText: contribution.storyText,
            categoryId: input.categoryId,
            authorId: user.id,
          },
        });
        await syncInlineMedia(tx, "article", targetId, doc);
        await tx.contributionConversion.create({
          data: {
            id: newId(),
            contributionId: id,
            articleId: targetId,
            createdById: user.id,
          },
        });
        const bumped = await tx.contribution.updateMany({
          where: { id, version: input.expectedVersion, status: "ACCEPTED" },
          data: { status: "CONVERTED", version: { increment: 1 } },
        });
        if (bumped.count === 0) throw new VersionConflictError();
        await audit(tx, {
          action: "contribution.converted",
          entityType: "Contribution",
          entityId: id,
          actorId: user.id,
          metadata: { target: "article", draftId: targetId },
        });
        return { target: "article" as const, id: targetId, slug, duplicate: false };
      }
      const fullName = input.fullName!;
      const profession = input.profession;
      if (!profession) {
        throw new BodyValidationError("Profession requise pour créer le portrait");
      }
      const bioExcerpt = input.bioExcerpt?.trim() || deriveExcerpt(contribution.storyText);
      const slug = await uniqueSlug(slugify(fullName) || "portrait", async (s) => {
        const existing = await tx.portrait.findUnique({ where: { slug: s }, select: { id: true } });
        return Boolean(existing);
      });
      const targetId = newId();
      await tx.portrait.create({
        data: {
          id: targetId,
          fullName,
          slug,
          profession,
          locationLabel: contribution.locationLabel,
          bioExcerpt,
          bodyJson: doc as unknown as Prisma.InputJsonValue,
          bodyText: contribution.storyText,
          achievements: [] as unknown as Prisma.InputJsonValue,
          categoryId: input.categoryId,
          authorId: user.id,
        },
      });
      await syncInlineMedia(tx, "portrait", targetId, doc);
      await tx.contributionConversion.create({
        data: {
          id: newId(),
          contributionId: id,
          portraitId: targetId,
          createdById: user.id,
        },
      });
      const bumped = await tx.contribution.updateMany({
        where: { id, version: input.expectedVersion, status: "ACCEPTED" },
        data: { status: "CONVERTED", version: { increment: 1 } },
      });
      if (bumped.count === 0) throw new VersionConflictError();
      await audit(tx, {
        action: "contribution.converted",
        entityType: "Contribution",
        entityId: id,
        actorId: user.id,
        metadata: { target: "portrait", draftId: targetId },
      });
      return { target: "portrait" as const, id: targetId, slug, duplicate: false };
    });
    return { ok: true, data: result };
  } catch (error) {
    if (error instanceof VersionConflictError) {
      return { ok: false, error: fail("conflict", "Proposition modifiée. Rechargez la page.") };
    }
    if (error instanceof BodyValidationError) {
      return { ok: false, error: fail("validation", error.message) };
    }
    if (isUniqueError(error)) {
      // Double conversion concurrente : renvoyer la conversion gagnante.
      const raced = await db.contributionConversion.findUnique({
        where: { contributionId: id },
        include: {
          article: { select: { id: true, slug: true } },
          portrait: { select: { id: true, slug: true } },
        },
      });
      if (raced?.article) {
        return { ok: true, data: { target: "article", id: raced.article.id, slug: raced.article.slug, duplicate: true } };
      }
      if (raced?.portrait) {
        return { ok: true, data: { target: "portrait", id: raced.portrait.id, slug: raced.portrait.slug, duplicate: true } };
      }
      return { ok: false, error: fail("conflict", "Conversion déjà effectuée : rechargez") };
    }
    throw error;
  }
}
