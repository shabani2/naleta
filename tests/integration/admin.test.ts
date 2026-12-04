import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import type { SessionUser } from "@/lib/permissions";
import { changeOwnPassword, createInternalUser, getDashboard, listAudit, listInternalUsers, resetInternalPassword, revokeInternalSessions, saveSettings, updateInternalUser } from "@/features/admin/service";
import { listMedias } from "@/features/media/service";
import { deleteCategory, updateCategory } from "@/features/categories/service";

// Le test du dernier ADMIN exige un schéma vierge : lanceur dédié et DB éphémère.
describe("gouvernance M6, base dédiée", () => {
  const ids: string[] = []; let admin: SessionUser; let second: SessionUser; let editor: SessionUser;
  const password = `Test-${randomUUID()}-M6`;
  const fresh = async (id: string) => (await db.user.findUniqueOrThrow({ where: { id } }));
  beforeAll(async () => {
    if (!new URL(process.env["DATABASE_URL"] ?? "").pathname.startsWith("/naleta_test_m6_admin_")) throw new Error("Base M6 dédiée requise.");
    expect(await db.user.count()).toBe(0);
    for (const role of ["ADMIN", "ADMIN", "EDITOR"] as const) {
      const row = await db.user.create({ data: { id: randomUUID(), email: `${randomUUID()}@test.naleta.cd`, displayName: "Démo M6", role, passwordHash: await hashPassword(password) } }); ids.push(row.id);
    }
    admin = await fresh(ids[0]); second = await fresh(ids[1]); editor = await fresh(ids[2]);
  });
  afterAll(async () => { await db.$disconnect(); });
  it("refuse l’éditeur et les sessions obsolètes même si les claims disent ADMIN", async () => {
    expect((await listInternalUsers(editor, {})).ok).toBe(false);
    expect((await listAudit(editor, {})).ok).toBe(false);
    expect((await listInternalUsers({ ...admin, sessionVersion: 99 }, {})).ok).toBe(false);
    expect((await listInternalUsers({ ...editor, role: "ADMIN" }, {})).ok).toBe(false);
  });
  it("protège le dernier administrateur sous deux désactivations concurrentes", async () => {
    const results = await Promise.all([admin, second].map((a) => updateInternalUser(a, a.id, { displayName: a.displayName, role: "ADMIN", isActive: false, sessionVersion: a.sessionVersion })));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await db.user.count({ where: { role: "ADMIN", isActive: true } })).toBe(1);
    admin = await db.user.findFirstOrThrow({ where: { role: "ADMIN", isActive: true } });
    const active = await fresh(admin.id);
    expect((await updateInternalUser(admin, active.id, { displayName: active.displayName, role: "EDITOR", isActive: true, sessionVersion: active.sessionVersion })).ok).toBe(false);
  });
  it("crée sans secret dans le DTO et impose le changement avant toute administration", async () => {
    const result = await createInternalUser(admin, { email: `${randomUUID()}@test.naleta.cd`, displayName: "Démo temporaire", role: "EDITOR", password });
    expect(result.ok).toBe(true); if (!result.ok) return;
    ids.push(result.data.id); expect(result.data.mustChangePassword).toBe(true); expect(JSON.stringify(result)).not.toContain(password); expect(result.data).not.toHaveProperty("passwordHash");
    const row = await fresh(result.data.id); expect((await getDashboard(row)).ok).toBe(false);
    expect((await changeOwnPassword(row, { currentPassword: password, password: `${password}-nouveau`, confirmation: `${password}-nouveau` })).ok).toBe(true);
    const changed = await fresh(row.id); expect(changed.mustChangePassword).toBe(false); expect(changed.sessionVersion).toBe(row.sessionVersion + 1);
    expect((await getDashboard(row)).ok).toBe(false); expect((await getDashboard(changed)).ok).toBe(true);
  });
  it("révoque, change le rôle et réinitialise sans exposer de mot de passe", async () => {
    expect((await revokeInternalSessions(admin, editor.id)).ok).toBe(true);
    expect((await getDashboard(editor)).ok).toBe(false);
    editor = await fresh(editor.id);
    expect((await updateInternalUser(admin, editor.id, { displayName: "Démo promue", role: "ADMIN", isActive: true, sessionVersion: editor.sessionVersion })).ok).toBe(true);
    expect((await getDashboard(editor)).ok).toBe(false);
    const result = await resetInternalPassword(admin, editor.id, `${password}-temporaire`);
    expect(result.ok).toBe(true);
    const reset = await fresh(editor.id); expect(reset.mustChangePassword).toBe(true); expect(await verifyPassword(`${password}-temporaire`, reset.passwordHash)).toBe(true);
    expect((await listInternalUsers(reset, {})).ok).toBe(false);
  });
  it("vérifie l’ancien secret, conserve le quota après erreur et refuse sa réutilisation", async () => {
    const input = { currentPassword: "incorrect", password: `${password}-nouveau`, confirmation: `${password}-nouveau` };
    for (let i = 0; i < 5; i++) expect((await changeOwnPassword(admin, input)).ok).toBe(false);
    const limited = await changeOwnPassword(admin, { ...input, currentPassword: password });
    expect(limited.ok).toBe(false); if (!limited.ok) expect(limited.error.code).toBe("rate_limited");
    expect(await db.loginAttempt.count({ where: { key: `password-change:${admin.id}` } })).toBe(5);
  });
  it("paramètres versionnés, singleton et audit sans PII", async () => {
    const settings = { name: "Démo M6", tagline: "Récits congolais", description: "Description de démonstration M6", contactEmail: "prive@example.test", socialLinks: [{ label: "Site", url: "https://example.test/" }], legalNotice: "", privacyPolicy: "", legalApproved: false, version: 0 };
    expect((await saveSettings(editor, settings)).ok).toBe(false);
    expect((await saveSettings(admin, settings)).ok).toBe(true);
    expect((await saveSettings(admin, settings)).ok).toBe(false);
    expect(await db.siteSettings.count()).toBe(1);
    const audit = await listAudit(admin, { action: "settings.updated", type: "SiteSettings" });
    expect(audit.ok).toBe(true); if (audit.ok) { expect(audit.data.total).toBe(1); expect(JSON.stringify(audit.data)).not.toContain("prive@example.test"); }
    const all = await listAudit(admin, {}); expect(JSON.stringify(all)).not.toContain(password);
  });
  it("compteurs exacts et DTO sans données de contributions privées", async () => {
    const result = await getDashboard(admin); expect(result.ok).toBe(true);
    if (result.ok) { expect(result.data.media).toBe(0); expect(result.data.articles).toEqual([]); expect(result.data.weeks).toEqual([]); }
    const categoryId = randomUUID(); await db.category.create({ data: { id: categoryId, name: "Démo M6", slug: `demo-${categoryId}` } });
    await db.article.create({ data: { id: randomUUID(), slug: randomUUID(), title: "Démo publiée", excerpt: "Démo", bodyJson: {}, bodyText: "Démo", authorId: admin.id, categoryId, status: "PUBLISHED", publishedAt: new Date(), firstPublishedAt: new Date() } });
    await db.portrait.create({ data: { id: randomUUID(), slug: randomUUID(), fullName: "Démo portrait", profession: "Démo", bioExcerpt: "Démo", bodyJson: {}, bodyText: "Démo", authorId: admin.id, categoryId, status: "IN_REVIEW" } });
    const populated = await getDashboard(admin);
    expect(populated.ok).toBe(true); if (populated.ok) { expect(populated.data.articles).toEqual([{ status: "PUBLISHED", _count: 1 }]); expect(populated.data.queue).toHaveLength(1); expect(populated.data.weeks[0].total).toBe(1); }
  });
  it("filtre les médias au-delà de 500 et conserve les catégories référencées", async () => {
    await db.mediaAsset.createMany({ data: Array.from({ length: 501 }, (_, i) => ({ id: randomUUID(), storageKey: `demo-m6-${randomUUID()}`, mimeType: "image/png", byteSize: 1, uploaderId: admin.id, altText: `Démo ${i}` })) });
    const media = await db.mediaAsset.findFirstOrThrow();
    const category = await db.category.create({ data: { id: randomUUID(), name: "Démo portrait seul", slug: randomUUID() } });
    await db.portrait.create({ data: { id: randomUUID(), slug: randomUUID(), fullName: "Démo portrait seul", profession: "Démo", bioExcerpt: "Démo", bodyJson: {}, bodyText: "Démo", authorId: admin.id, categoryId: category.id, coverMediaId: media.id } });
    const used = await listMedias(admin, { usage: "used" }); const unused = await listMedias(admin, { usage: "unused", page: 25 });
    expect(used.ok && used.data.total).toBe(1); expect(unused.ok && unused.data.total).toBe(500); expect(unused.ok && unused.data.items.length).toBe(20);
    expect((await deleteCategory(admin, category.id)).ok).toBe(false);
    expect((await updateCategory(admin, category.id, { slug: "adresse-modifiee" })).ok).toBe(false);
    expect((await updateCategory(admin, category.id, { isActive: false })).ok).toBe(true);
    expect(await db.portrait.count({ where: { categoryId: category.id } })).toBe(1);
  });
});
