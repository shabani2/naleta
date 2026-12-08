import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { db } from "../../src/lib/db";
import type { Prisma } from "@prisma/client";
const adminEmail = process.env["E2E_ADMIN_EMAIL"] ?? "";
const adminPassword = process.env["E2E_ADMIN_PASSWORD"] ?? "";
async function login(page: Page, email: string, password: string) {
  await page.goto("/connexion"); await page.getByLabel(/email/i).fill(email); await page.getByLabel("Mot de passe", { exact: true }).fill(password); await page.getByRole("button", { name: "Se connecter" }).click();
}
test.beforeAll(() => { if (!new URL(process.env["DATABASE_URL"] ?? "").pathname.startsWith("/naleta_test")) throw new Error("Base de test requise."); });
test.afterAll(async () => { await db.$disconnect(); });
test("contenus absents : HTTP 404 avant streaming", async ({ request }) => {
  for (const type of ["histoires", "portraits", "videos"]) {
    const response = await request.get(`/${type}/demo-absent-${randomUUID()}`);
    expect(response.status()).toBe(404);
    expect(await response.text()).toContain("Page introuvable");
  }
});
test("compte temporaire, changement personnel, révocation et désactivation", async ({ page, browser }) => {
  const email = `m6-${randomUUID()}@test.naleta.cd`; const password = `Demo-${randomUUID()}`; const nextPassword = `${password}-nouveau`;
  const context = await browser.newContext(); const editor = await context.newPage();
  let id = "";
  try {
    await login(page, adminEmail, adminPassword); await expect(page).toHaveURL(/\/admin/);
    await page.goto("/admin/utilisateurs/nouveau"); await page.getByLabel("Adresse email", { exact: true }).fill(email); await page.getByLabel("Nom affiché").fill("Démo M6 rédacteur"); await page.getByLabel("Mot de passe temporaire", { exact: true }).fill(password); await page.getByRole("button", { name: "Créer le compte", exact: true }).click(); await expect(page).toHaveURL(/\/admin\/utilisateurs\/(?!nouveau)[^/?]+$/); id = new URL(page.url()).pathname.split("/").at(-1) ?? "";
    await login(editor, email, password); await expect(editor).toHaveURL(/\/compte\/mot-de-passe/);
    await editor.goto("/admin/articles"); await expect(editor).toHaveURL(/\/compte\/mot-de-passe/);
    const denied = await editor.request.get("/api/media?id=00000000-0000-4000-8000-000000000000"); expect([401,403,404]).toContain(denied.status());
    await editor.getByLabel("Mot de passe actuel", { exact: true }).fill("incorrect"); await editor.getByLabel("Nouveau mot de passe", { exact: true }).fill(nextPassword); await editor.getByLabel("Confirmer le nouveau mot de passe").fill(nextPassword); await editor.getByRole("button", { name: "Changer le mot de passe", exact: true }).click(); await expect(editor.getByRole("form", { name: "Votre mot de passe" }).getByRole("alert")).toContainText("Ancien mot de passe incorrect");
    await editor.getByLabel("Mot de passe actuel", { exact: true }).fill(password); await editor.getByLabel("Nouveau mot de passe", { exact: true }).fill(nextPassword); await editor.getByLabel("Confirmer le nouveau mot de passe").fill(nextPassword); await editor.getByRole("button", { name: "Changer le mot de passe", exact: true }).click(); await expect(editor).toHaveURL(/\/connexion/);
    await login(editor, email, nextPassword); await expect(editor).toHaveURL(/\/admin/);
    const revoke = page.getByRole("form", { name: "Sessions ouvertes" }); await revoke.getByRole("button", { name: "Confirmer l’opération" }).click(); await page.getByRole("alertdialog").getByRole("button", { name: "Confirmer l’opération" }).click(); await revoke.getByRole("button", { name: "Révoquer les sessions", exact: true }).click(); await expect(revoke.getByRole("status")).toContainText("enregistrée");
    await editor.goto("/admin"); await expect(editor).toHaveURL(/\/connexion/);
    await page.reload(); const identity = page.getByRole("form", { name: "Identité et permissions" }); await identity.getByLabel("Autoriser la connexion à ce compte").uncheck(); await identity.getByRole("button", { name: "Enregistrer le compte" }).click(); await expect(identity.getByRole("status")).toContainText("enregistrée");
    expect((await db.user.findUniqueOrThrow({ where: { id } })).isActive).toBe(false);
  } finally { await context.close(); if (id) { await db.auditEvent.deleteMany({ where: { OR: [{ actorId: id }, { entityId: id }] } }); await db.user.delete({ where: { id } }); } }
});
test("paramètres publics, audit filtré et captures accessibles", async ({ page }, info) => {
  const snapshot = await db.siteSettings.findUnique({ where: { id: "site" } });
  try {
    await login(page, adminEmail, adminPassword); await expect(page).toHaveURL(/\/admin/);
    const profileUrl = "https://www.facebook.com/naleta-recette";
    await page.goto("/admin/parametres");
    await page.getByLabel("Nom du site", { exact: true }).fill("Naleta Démo M6");
    await page.getByLabel("Adresse Facebook", { exact: true }).fill(profileUrl);
    await page.getByRole("button", { name: "Enregistrer les paramètres" }).click();
    await expect(page.getByRole("status")).toContainText("enregistrée");
    await page.goto("/contact"); await expect(page.getByRole("link", { name: "Naleta Démo M6 — accueil" })).toBeVisible(); await expect(page).toHaveTitle(/Naleta Démo M6/);
    const social = page.getByRole("contentinfo").getByRole("list", { name: "Réseaux sociaux" });
    await expect(social.getByRole("link", { name: "Facebook" })).toHaveAttribute("href", profileUrl);
    await page.goto("/admin/parametres");
    await page.getByLabel("Adresse Facebook", { exact: true }).clear();
    await page.getByRole("button", { name: "Enregistrer les paramètres" }).click();
    await expect(page.getByRole("status")).toContainText("enregistrée");
    await page.goto("/contact");
    await expect(social.getByRole("link", { name: "Facebook" })).toHaveCount(0);
    await expect(social.getByText("Facebook : lien pas encore disponible", { exact: true })).toBeAttached();
    for (const path of ["/admin", "/admin/utilisateurs", "/admin/audit", "/admin/parametres"]) {
      await page.goto(path); await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      for (const width of [360,768,1440]) { await page.setViewportSize({ width, height: 1000 }); await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.screenshot({ path: info.outputPath(`${path.split("/").at(-1) || "dashboard"}-${width}.png`), fullPage: true }); }
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze(); expect(axe.violations).toEqual([]);
    }
    await page.goto("/admin/audit?action=settings.updated&type=SiteSettings"); await expect(page.getByText("settings.updated · SiteSettings").first()).toBeVisible(); expect(await page.locator("main").innerText()).not.toContain(adminPassword);
    const typeFilter = page.getByRole("combobox", { name: "Type de contenu", exact: true });
    await typeFilter.click();
    await page.getByRole("option", { name: "Commentaires", exact: true }).click();
    await page.getByRole("button", { name: "Filtrer le journal", exact: true }).click();
    await expect(page).toHaveURL(/type=VisitorComment/);
    await expect(page.locator("main").getByRole("status")).toBeVisible();
    await expect(page.locator("main").getByText("settings.updated · SiteSettings")).toHaveCount(0);
    await page.goto("/admin/audit?from=invalid"); await expect(page.locator("main").getByRole("alert")).toContainText("Champs invalides");
  } finally { if (snapshot) { const restore = { ...snapshot, socialLinks: snapshot.socialLinks as Prisma.InputJsonValue }; await db.siteSettings.upsert({ where: { id: "site" }, create: restore, update: restore }); } else await db.siteSettings.deleteMany({ where: { id: "site" } }); }
});
test("administration refusée aux anonymes et aux rédacteurs", async ({ page }) => {
  await page.goto("/admin/utilisateurs"); await expect(page).toHaveURL(/\/connexion/);
  await login(page, process.env["E2E_EDITOR_EMAIL"] ?? "", process.env["E2E_EDITOR_PASSWORD"] ?? ""); await expect(page).toHaveURL(/\/admin/);
  for (const path of ["/admin/utilisateurs", "/admin/parametres", "/admin/audit"]) { await page.goto(path); await expect(page).toHaveURL(/\/admin\?erreur=acces/); }
});
