import { createHmac, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { type SessionUser } from "@/lib/permissions";
import { CONSENT_VERSION } from "@/features/contributions/schemas";
import { addContributionNote, acceptContribution, archiveContribution, assignContribution, convertContribution, getContributionById, listContributions, rejectContribution, requestContributionInfo, resumeContributionReview, startContributionReview, submitContribution } from "@/features/contributions/service";
import { postContributionReply } from "@/features/contributions/replies";
import { eraseContributionPrivateData, rectifyContributionContact } from "@/features/contributions/privacy";
import { getPublicBySlug } from "@/features/articles/service";
import { slugify } from "@/lib/slug";

import { deliverContributionMail } from "@/features/notifications/outbox";
import { getEnv, resetEnvCache } from "@/lib/env";

const { scheduleContributionMail, sendContributionMail } = vi.hoisted(() => ({ scheduleContributionMail: vi.fn(), sendContributionMail: vi.fn() }));
vi.mock("@/features/notifications/schedule", () => ({ scheduleContributionMail }));
vi.mock("@/features/notifications/email", async (original) => ({
  ...await original<typeof import("@/features/notifications/email")>(), sendContributionMail,
}));

const describeDb = process.env["TEST_DATABASE_URL"] ? describe : describe.skip;
describeDb("contributions : PostgreSQL isolé", () => {
  const suffix = randomUUID();
  let admin: SessionUser;
  let editor: SessionUser;
  let categoryId: string;
  const ids: string[] = [];
  const drafts: string[] = [];
  const portraits: string[] = [];
  const input = (extra: Record<string, unknown> = {}) => ({
    kind: "SELF", submitterName: "Identité privée", submitterEmail: "private@example.org",
    title: `Démo contribution ${randomUUID()}`, storyText: "Une histoire de démonstration sans coordonnées. ".repeat(5),
    consentConfirmed: true, rightsConfirmed: true, consentVersion: CONSENT_VERSION,
    idempotencyKey: randomUUID(), website: "", ...extra,
  });
  async function received(extra: Record<string, unknown> = {}) {
    const result = await submitContribution(input(extra));
    if (!result.ok) throw new Error(result.error.code);
    const row = await db.contribution.findUniqueOrThrow({ where: { publicReference: result.data.reference } });
    ids.push(row.id); return row;
  }
  beforeAll(async () => {
    admin = await db.user.create({ data: { id: randomUUID(), email: `admin-${suffix}@example.org`, displayName: "Admin de test", passwordHash: "unused", role: "ADMIN" } });
    editor = await db.user.create({ data: { id: randomUUID(), email: `editor-${suffix}@example.org`, displayName: "Rédaction de test", passwordHash: "unused", role: "EDITOR" } });
    categoryId = (await db.category.create({ data: { id: randomUUID(), name: "Démo contributions", slug: `contrib-${suffix}` } })).id;
  });
  afterAll(async () => {
    await db.contributionConversion.deleteMany({ where: { contributionId: { in: ids } } });
    await db.contribution.deleteMany({ where: { id: { in: ids } } });
    await db.article.deleteMany({ where: { id: { in: drafts } } });
    await db.portrait.deleteMany({ where: { id: { in: portraits } } });
    await db.auditEvent.deleteMany({ where: { OR: [{ entityId: { in: [...ids, ...drafts, ...portraits] } }, { actorId: { in: [admin.id, editor.id] } }] } });
    await db.category.delete({ where: { id: categoryId } });
    await db.user.deleteMany({ where: { id: { in: [admin.id, editor.id] } } });
    await db.$disconnect();
  });
  it("refuse les accords absents et ignore le spam sans écrire", async () => {
    expect((await submitContribution(input({ consentConfirmed: false }))).ok).toBe(false);
    const spam = await submitContribution(input({ website: "https://spam.example" }));
    expect(spam.ok).toBe(true);
    if (spam.ok) expect(await db.contribution.findUnique({ where: { publicReference: spam.data.reference } })).toBeNull();
  });
  it("enregistre huit propositions simultanées depuis le même contact", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => submitContribution(input())));
    const refs = results.flatMap((result) => result.ok ? [result.data.reference] : []);
    const rows = await db.contribution.findMany({ where: { publicReference: { in: refs } }, select: { id: true } });
    ids.push(...rows.map(({ id }) => id));
    expect(new Set(refs).size).toBe(8);
    expect(rows).toHaveLength(8);
  });
  it("renvoie la même référence en cas de réémission concurrente", async () => {
    const payload = input();
    const results = await Promise.all(Array.from({ length: 8 }, () => submitContribution(payload)));
    expect(results.every((result) => result.ok)).toBe(true);
    const refs = results.flatMap((result) => result.ok ? [result.data.reference] : []);
    expect(new Set(refs).size).toBe(1);
    ids.push((await db.contribution.findUniqueOrThrow({ where: { idempotencyKey: payload.idempotencyKey } })).id);
  });
  it("revue, informations, conversion concurrente unique et brouillon privé", async () => {
    const row = await received();
    expect((await acceptContribution(editor, row.id, 1)).ok).toBe(false);
    expect((await startContributionReview(editor, row.id, 1)).ok).toBe(true);
    expect((await requestContributionInfo(editor, row.id, "", 2)).ok).toBe(false);
    expect((await requestContributionInfo(editor, row.id, "Vérifier les faits", 2)).ok).toBe(true);
    expect((await resumeContributionReview(editor, row.id, 3)).ok).toBe(true);
    expect((await acceptContribution(admin, row.id, 4)).ok).toBe(true);
    const conversions = await Promise.all(Array.from({ length: 2 }, () => convertContribution(editor, row.id, { target: "article", categoryId, expectedVersion: 5 })));
    expect(conversions.every((result) => result.ok)).toBe(true);
    const created = conversions[0]; if (!created?.ok) throw new Error("conversion échouée");
    drafts.push(created.data.id);
    expect(await db.contributionConversion.count({ where: { contributionId: row.id } })).toBe(1);
    const article = await db.article.findUniqueOrThrow({ where: { id: created.data.id } });
    expect(article.status).toBe("DRAFT");
    expect(article.slug).toBe(slugify(article.title));
    expect(JSON.stringify(article)).not.toContain(row.submitterEmail);
    expect(JSON.stringify(article)).not.toContain(row.submitterName);
    expect(await getPublicBySlug(article.slug)).toBeNull();
    expect((await archiveContribution(editor, row.id, 6)).ok).toBe(false);
    expect((await archiveContribution(admin, row.id, 6)).ok).toBe(true);
    expect((await assignContribution(admin, row.id, { assigneeId: editor.id, expectedVersion: 7 })).ok).toBe(false);
    const events = await db.auditEvent.findMany({ where: { entityId: row.id } });
    expect(JSON.stringify(events)).not.toContain(row.submitterEmail);
    expect(JSON.stringify(events)).not.toContain(row.storyText);
  });
  it("demande des champs publics explicites pour un portrait", async () => {
    const row = await received({ kind: "OTHER", subjectName: "Sujet distinct" });
    await startContributionReview(editor, row.id, 1); await acceptContribution(admin, row.id, 2);
    const result = await convertContribution(editor, row.id, { target: "portrait", categoryId, expectedVersion: 3, fullName: "Nom public choisi", profession: "Artisane" });
    expect(result.ok).toBe(true); if (!result.ok) throw new Error(result.error.code);
    portraits.push(result.data.id);
    expect((await db.portrait.findUniqueOrThrow({ where: { id: result.data.id } })).fullName).toBe("Nom public choisi");
  });
  it("réserve la rectification et l’effacement du dossier archivé à l’admin", async () => {
    const row = await received();
    expect((await rectifyContributionContact(editor, row.id, { submitterName: "Nom corrigé", submitterEmail: "correct@example.org", expectedVersion: 1 })).ok).toBe(false);
    expect((await rectifyContributionContact(admin, row.id, { submitterName: "Nom corrigé", submitterEmail: "correct@example.org", expectedVersion: 1 })).ok).toBe(true);
    expect((await eraseContributionPrivateData(admin, row.id, 2)).ok).toBe(false);
    await startContributionReview(editor, row.id, 2);
    await rejectContribution(editor, row.id, "Vérifications insuffisantes", 3);
    await archiveContribution(admin, row.id, 4);
    expect((await eraseContributionPrivateData(editor, row.id, 5)).ok).toBe(false);
    expect((await addContributionNote(editor, row.id, { note: "Note tardive" })).ok).toBe(false);
    expect((await eraseContributionPrivateData(admin, row.id, 5)).ok).toBe(true);
    const erased = await db.contribution.findUniqueOrThrow({ where: { id: row.id } });
    expect(erased.submitterEmail).toBe(""); expect(erased.storyText).toBe("Données effacées");
    expect(erased.idempotencyKey).toBeNull();
    expect(await db.contributionNote.count({ where: { contributionId: row.id } })).toBe(0);
  });
  it("met l’e-mail confirmé en file sans donnée du dossier, refuse les doublons et purge le corps", async () => {
    const row = await received();
    const old = await received();
    const body = "Merci pour votre proposition. Pouvez-vous préciser la période concernée ?";
    const draft = { body, expectedVersion: 1, confirmed: true, expectedRecipient: "qa@example.org", expectedReplyTo: "qa@example.org" };
    vi.stubEnv("MAIL_ENABLED", "false");
    resetEnvCache();
    expect((await postContributionReply(editor, row.id, draft)).ok).toBe(false);

    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("MAIL_ENABLED", "true");
    vi.stubEnv("MAIL_SMTP_USER", "notifications@example.org");
    vi.stubEnv("MAIL_SMTP_PASSWORD", "test-only-not-a-secret");
    vi.stubEnv("MAIL_REPLY_TO", "editorial@example.org");
    vi.stubEnv("MAIL_ADMIN_TO", "editorial@example.org");
    vi.stubEnv("MAIL_RECIPIENT_OVERRIDE", "qa@example.org");
    resetEnvCache();
    scheduleContributionMail.mockClear();
    sendContributionMail.mockClear();
    try {
      expect((await postContributionReply({ ...editor, isActive: false }, row.id, draft)).ok).toBe(false);
      expect((await postContributionReply(editor, row.id, { ...draft, body: "" })).ok).toBe(false);
      expect((await postContributionReply(editor, row.id, { ...draft, confirmed: false })).ok).toBe(false);
      expect((await postContributionReply(editor, row.id, { ...draft, expectedRecipient: row.submitterEmail })).ok).toBe(false);
      expect((await postContributionReply(editor, row.id, { ...draft, expectedReplyTo: row.submitterEmail })).ok).toBe(false);
      expect((await addContributionNote(editor, row.id, { note: "Note interne confidentielle" })).ok).toBe(true);
      const results = await Promise.all([postContributionReply(editor, row.id, draft), postContributionReply(editor, row.id, draft)]);
      expect(results.filter((result) => result.ok)).toHaveLength(1);
      const queued = await db.contributionMailOutbox.findFirstOrThrow({ where: { contributionId: row.id, kind: "editorial-reply" } });
      expect(queued.editorialBody).toBe(body);
      expect(queued.recipientEmailFingerprint).toMatch(/^[a-f0-9]{64}$/);
      expect(JSON.stringify(queued)).not.toContain(row.submitterEmail);
      expect(scheduleContributionMail).toHaveBeenCalledExactlyOnceWith({ id: queued.id, kind: "editorial-reply" });

      await deliverContributionMail(queued.id);
      await deliverContributionMail(queued.id);
      expect(sendContributionMail).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
        kind: "editorial-reply", body, email: row.submitterEmail, reference: row.publicReference,
      });
      const recorded = await db.contributionMailOutbox.findUniqueOrThrow({ where: { id: queued.id } });
      expect(recorded.outcome).toBe("sent");
      const adminView = await getContributionById(admin, row.id);
      expect(adminView.ok && adminView.data.editorialReplies).toEqual([
        expect.objectContaining({ id: queued.id, body, outcome: "sent" }),
      ]);
      expect(JSON.stringify(adminView)).not.toContain(queued.recipientEmailFingerprint);
      const events = await db.auditEvent.findMany({ where: { entityId: row.id, action: "contribution.reply_posted" } });
      expect(events).toHaveLength(1);
      expect(JSON.stringify(events)).not.toContain(body);

      const stale = await postContributionReply(editor, old.id, draft);
      if (!stale.ok) throw new Error(stale.error.message);
      expect((await rectifyContributionContact(admin, old.id, { submitterName: old.submitterName, submitterEmail: "rectified@example.org", expectedVersion: 2 })).ok).toBe(true);
      sendContributionMail.mockClear();
      await deliverContributionMail(stale.data.id);
      expect(sendContributionMail).not.toHaveBeenCalled();
      expect((await db.contributionMailOutbox.findUniqueOrThrow({ where: { id: stale.data.id } })).outcome).toBe("skipped");

      // Même si le serveur a pu accepter une remise interrompue, jamais de deuxième tentative automatique.
      const uncertain = await postContributionReply(editor, old.id, { ...draft, expectedVersion: 3 });
      if (!uncertain.ok) throw new Error(uncertain.error.message);
      sendContributionMail.mockRejectedValueOnce(new Error("Transport interrompu"));
      await deliverContributionMail(uncertain.data.id);
      await deliverContributionMail(uncertain.data.id);
      expect(sendContributionMail).toHaveBeenCalledTimes(1);
      expect((await db.contributionMailOutbox.findUniqueOrThrow({ where: { id: uncertain.data.id } })).outcome).toBe("unconfirmed");

      expect((await startContributionReview(editor, row.id, 2)).ok).toBe(true);
      expect((await rejectContribution(editor, row.id, "Vérifications insuffisantes", 3)).ok).toBe(true);
      expect((await archiveContribution(admin, row.id, 4)).ok).toBe(true);
      expect((await postContributionReply(editor, row.id, { ...draft, expectedVersion: 5 })).ok).toBe(false);
      expect((await eraseContributionPrivateData(admin, row.id, 5)).ok).toBe(true);
      expect(await db.contributionMailOutbox.count({ where: { contributionId: row.id, kind: "editorial-reply" } })).toBe(0);
    } finally {
      vi.unstubAllEnvs();
      resetEnvCache();
    }
  });

  it("retrouve les dossiers de la dernière page quand la pagination dépasse la file", async () => {
    const first = await received();
    const second = await received();
    for (const row of [first, second]) {
      expect((await assignContribution(admin, row.id, { assigneeId: admin.id, expectedVersion: 1 })).ok).toBe(true);
    }
    const result = await listContributions(editor, { assignedTo: admin.id, page: 999999, pageSize: 1 });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.data.page).toBe(2);
    expect(result.data.totalPages).toBe(2);
    expect(result.data.total).toBe(2);
    expect(result.data.items).toHaveLength(1);
    const expected = [first, second].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id));
    expect(result.data.items[0]?.id).toBe(expected[1]?.id);
    const empty = await listContributions(editor, { until: "2000-01-01", page: 999999 });
    expect(empty.ok && empty.data.page).toBe(1);
  });

  it("programme les e-mails après succès sans doublon, spam ni diffusion de notes", async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("MAIL_ENABLED", "true");
    vi.stubEnv("MAIL_SMTP_USER", "notifications@example.org");
    vi.stubEnv("MAIL_SMTP_PASSWORD", "test-only-not-a-secret");
    vi.stubEnv("MAIL_REPLY_TO", "editorial@example.org");
    vi.stubEnv("MAIL_ADMIN_TO", "editorial@example.org");
    vi.stubEnv("MAIL_RECIPIENT_OVERRIDE", "qa@example.org");
    resetEnvCache();
    scheduleContributionMail.mockClear();
    const email = `contrib-${suffix}@example.org`;
    const receiptKey = `contrib-mail:${createHmac("sha256", getEnv().AUTH_SECRET).update(email).digest("hex")}`;
    try {
      const payload = input({ submitterEmail: email });
      const first = await submitContribution(payload);
      if (!first.ok) throw new Error(first.error.message);
      const row = await db.contribution.findUniqueOrThrow({ where: { publicReference: first.data.reference } });
      ids.push(row.id);
      expect(await submitContribution(payload)).toEqual({ ok: true, data: { reference: row.publicReference, duplicate: true } });
      await submitContribution(input({ submitterEmail: email, website: "https://spam.example" }));
      expect(scheduleContributionMail.mock.calls.map(([event]) => event.kind)).toEqual(["received", "new-for-admin"]);

      // Nouvelle contribution à la même adresse : l'équipe est notifiée, pas le visiteur.
      await received({ submitterEmail: email });
      expect(scheduleContributionMail.mock.calls.map(([event]) => event.kind)).toEqual(["received", "new-for-admin", "new-for-admin"]);

      expect((await assignContribution(admin, row.id, { assigneeId: editor.id, expectedVersion: 1 })).ok).toBe(true);
      expect((await assignContribution(admin, row.id, { assigneeId: editor.id, expectedVersion: 2 })).ok).toBe(true);
      expect((await startContributionReview(editor, row.id, 3)).ok).toBe(true);
      expect((await requestContributionInfo(editor, row.id, "Motif privé", 4)).ok).toBe(true);
      expect((await rejectContribution(editor, row.id, "Ancienne version", 4)).ok).toBe(false);
      expect((await rejectContribution(editor, row.id, "Motif privé", 5)).ok).toBe(true);
      expect(scheduleContributionMail.mock.calls.map(([event]) => event.kind))
        .toEqual(["received", "new-for-admin", "new-for-admin", "assigned", "needs-info", "rejected"]);
      expect(JSON.stringify(scheduleContributionMail.mock.calls)).not.toContain("Motif privé");
      const tickets = await db.contributionMailOutbox.findMany({ where: { contributionId: row.id } });
      expect(tickets.map(({ kind }) => kind).sort()).toEqual(["assigned", "needs-info", "new-for-admin", "received", "rejected"]);
      const adminAlert = tickets.find(({ kind }) => kind === "new-for-admin");
      if (!adminAlert) throw new Error("Alerte équipe absente de la file");
      sendContributionMail.mockReset();
      await deliverContributionMail(adminAlert.id);
      expect(sendContributionMail).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
        kind: "new-for-admin", id: row.id, reference: row.publicReference,
        email: "editorial@example.org", submitterEmail: email,
      });
      const receipt = tickets.find(({ kind }) => kind === "received");
      if (!receipt) throw new Error("Accusé absent de la file");
      sendContributionMail.mockReset();
      sendContributionMail.mockRejectedValueOnce({ code: "ETIMEDOUT" });
      await deliverContributionMail(receipt.id);
      expect(await db.contributionMailOutbox.findUnique({ where: { id: receipt.id } })).toMatchObject({ attempts: 1, finishedAt: null });
      const corrected = "corrected@example.org";
      expect((await rectifyContributionContact(admin, row.id, { submitterName: "Nom rectifié", submitterEmail: corrected, expectedVersion: 6 })).ok).toBe(true);
      await db.contributionMailOutbox.update({ where: { id: receipt.id }, data: { availableAt: new Date(0) } });
      await Promise.all([deliverContributionMail(receipt.id), deliverContributionMail(receipt.id)]);
      expect(sendContributionMail).toHaveBeenCalledTimes(2);
      expect(sendContributionMail.mock.calls[1]?.[1]).toMatchObject({ email: corrected });
      expect(await db.contributionMailOutbox.findUnique({ where: { id: receipt.id } })).toMatchObject({ attempts: 2, outcome: "sent" });
    } finally {
      await db.loginAttempt.deleteMany({ where: { key: receiptKey } });
      vi.unstubAllEnvs();
      resetEnvCache();
    }
  });

  it("contrôle les droits, les versions et les périodes", async () => {
    const row = await received();
    const inactive = { ...editor, isActive: false };
    expect((await getContributionById(inactive, row.id)).ok).toBe(false);
    expect((await startContributionReview(editor, row.id, 99)).ok).toBe(false);
    await startContributionReview(editor, row.id, 1);
    expect((await rejectContribution(editor, row.id, "Vérifications insuffisantes", 2)).ok).toBe(true);
    const assigned = await received();
    expect((await assignContribution(editor, assigned.id, { assigneeId: editor.id, expectedVersion: 1 })).ok).toBe(true);
    const list = await listContributions(editor, { assignedTo: editor.id, from: "2000-01-01", until: "2099-12-31" });
    expect(list.ok && list.data.items.some((item) => item.id === assigned.id)).toBe(true);
    const empty = await listContributions(editor, { until: "2000-01-01" });
    expect(empty.ok && empty.data.total).toBe(0);
  });
});
