import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

async function login(page: Page, role: "ADMIN" | "EDITOR") {
  const email = process.env[`E2E_${role}_EMAIL`]; const password = process.env[`E2E_${role}_PASSWORD`];
  if (!email || !password) throw new Error("Comptes de recette requis.");
  // Chaque acteur s’authentifie avec sa propre session de navigateur.
  await page.context().clearCookies();
  await page.goto("/connexion");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Afficher le mot de passe", exact: true }).click();
  await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Masquer le mot de passe", exact: true }).click();
  await page.getByLabel(/email/i).fill(email); await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: /se connecter/i }).click({ noWaitAfter: true });
  await expect(page).toHaveURL(/\/admin/, { timeout: 60_000 });
}

test("contribution anonyme → rédaction → conversion → publication → retrait", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const title = `Démo contribution ${Date.now()}`;
  const privateEmail = "prive-contribution@example.test";
  const errors: string[] = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/apporter-mon-histoire");
  await page.getByLabel("Titre de l’histoire", { exact: false }).fill(title);
  await page.getByLabel("Votre récit", { exact: false }).fill("Un récit de démonstration sur une initiative locale à Kinshasa. ".repeat(5));
  await page.getByLabel("Votre nom", { exact: false }).fill("Identité privée de démonstration");
  await page.getByLabel("Votre email", { exact: false }).fill(privateEmail);
  await page.getByRole("checkbox", { name: /droits du récit/ }).check();
  await page.getByRole("checkbox", { name: /traitement de mes données/ }).check();
  await page.getByRole("button", { name: "Envoyer ma proposition" }).click();
  await expect(page.getByRole("heading", { name: "Proposition reçue" })).toBeVisible();
  await expect(page.getByRole("status")).not.toContainText(privateEmail);
  await login(page, "EDITOR");
  await page.goto("/admin/contributions?statut=RECEIVED");
  for (let index = 0; index < 100; index += 1) {
    const entry = page.locator("tr:visible, li:visible").filter({ hasText: title }).getByRole("link", { name: "Examiner", exact: true });
    const next = page.getByRole("link", { name: "Afficher la page suivante" });
    // Le chargement App Router peut précéder l'arrivée de la file dans le DOM.
    await expect.poll(async () => (await entry.count()) > 0 || (await next.count()) > 0).toBe(true);
    if (await entry.count()) { await entry.click(); break; }
    const href = await next.getAttribute("href");
    expect(href).toBeTruthy();
    await page.goto(href!);
  }
  await expect(page).toHaveURL(/\/admin\/contributions\/[^/?]+$/);
  const contributionUrl = page.url();
  await page.getByRole("button", { name: /examiner|commencer/i }).click();
  await expect(page.getByText("En examen", { exact: true })).toBeVisible();
  const replySection = page.getByRole("region", { name: "Répondre au contributeur" });
  await expect(replySection).toBeVisible();
  if (process.env["MAIL_ENABLED"] !== "true") {
    await expect(replySection).toContainText("L’envoi d’e-mails est désactivé");
    await expect(replySection.getByRole("button", { name: "Prévisualiser l’e-mail" })).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Accepter", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Convertir en brouillon" })).toBeVisible();
  await page.getByLabel("Rubrique", { exact: false }).selectOption({ label: "Démo recette" });
  await page.getByRole("button", { name: "Créer le brouillon", exact: true }).click();
  await expect(page.getByRole("link", { name: /Ouvrir le brouillon/ })).toBeVisible();
  await page.getByRole("link", { name: /Ouvrir le brouillon/ }).click();
  await expect(page).toHaveURL(/\/admin\/articles\/[^/?]+$/);
  const draftUrl = page.url();
  await expect(page.getByRole("link", { name: "Examiner la proposition d’origine" })).toBeVisible();
  const anonymous = await browser.newContext(); const visitor = await anonymous.newPage();
  await visitor.goto(new URL("/histoires", draftUrl).toString());
  await expect(visitor.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
  await login(page, "ADMIN"); await page.goto(draftUrl);
  await expect(page.locator('[aria-label="Éditeur de texte"] [contenteditable="true"]')).toBeEditable();
  const image = await sharp({ create: { width: 32, height: 24, channels: 3, background: "#0759c7" } }).png().toBuffer();
  await page.locator('input[type="file"]').setInputFiles({ name: "demo.png", mimeType: "image/png", buffer: image });
  await expect(page.getByText(/téléversée/i)).toBeVisible();
  await page.getByLabel(/texte alternatif de la couverture/i).fill("Image de démonstration pour la recette");
  await page.getByRole("button", { name: /enregistrer les réglages/i }).click();
  await expect(page.getByText(/réglages enregistrés/i)).toBeVisible();
  await page.getByRole("button", { name: /soumettre en relecture/i }).click();
  await expect(page.getByText(/soumis en relecture/i)).toBeVisible();
  await page.getByRole("button", { name: "Publier", exact: true }).click();
  await expect(page.getByText("Article publié", { exact: true })).toBeVisible();
  await visitor.reload(); await visitor.getByRole("link", { name: new RegExp(title) }).first().click();
  await expect(visitor).toHaveURL(/\/histoires\/[^/?]+$/);
  const publicUrl = visitor.url();
  await expect(visitor.getByRole("heading", { level: 1, name: title })).toBeVisible();
  expect(await visitor.content()).not.toContain(privateEmail);
  expect(await visitor.content()).not.toContain("Identité privée de démonstration");
  const searchUrl = new URL(`/recherche?q=${encodeURIComponent(title)}`, publicUrl).toString();
  await visitor.goto(searchUrl);
  await expect(visitor.getByRole("heading", { name: title, exact: true })).toBeVisible();
  expect(await visitor.content()).not.toContain(privateEmail);
  await page.goto(draftUrl); await page.getByRole("button", { name: /retirer de la publication/i }).click();
  await expect(page.getByText(/article retiré/i)).toBeVisible();
  await visitor.goto(publicUrl);
  await expect(visitor.getByRole("heading", { name: "Page introuvable", exact: true })).toBeVisible();
  await expect(visitor.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
  const sitemap = await visitor.request.get(new URL("/sitemap.xml", publicUrl).toString());
  expect(await sitemap.text()).not.toContain(publicUrl);
  await visitor.goto(searchUrl);
  await expect(visitor.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
  await page.goto(contributionUrl);
  await page.getByText("Rectifier les coordonnées", { exact: true }).click();
  await page.getByLabel("Email privé", { exact: true }).fill("contact-corrige@example.test");
  await page.getByRole("button", { name: "Enregistrer les coordonnées", exact: true }).click();
  await expect(page.getByText("Coordonnées enregistrées", { exact: true })).toBeVisible();
  await expect(page.getByText("contact-corrige@example.test", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Archiver", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/contributions$/);
  await anonymous.close(); expect(errors).toEqual([]);
});

test("formulaire : erreurs accessibles, saisie préservée et rendu responsive", async ({ page }, testInfo) => {
  await page.goto("/apporter-mon-histoire");
  await page.getByLabel("Votre nom", { exact: false }).fill("Nom conservé");
  // Retirer uniquement la validation navigateur pour éprouver celle du serveur.
  await page.locator("form[aria-label='Proposer une histoire']").evaluate((form: HTMLFormElement) => { form.noValidate = true; });
  await page.getByRole("button", { name: "Envoyer ma proposition" }).click();
  await expect(page.locator("form[aria-label='Proposer une histoire'] [role='alert']")).toContainText("Certains champs sont incomplets");
  await expect(page.getByLabel("Votre nom", { exact: false })).toHaveValue("Nom conservé");
  await expect(page.locator('[aria-invalid="true"]').first()).toBeFocused();
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`contribution-${width}.png`), fullPage: true });
  }
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(axe.violations).toEqual([]);
});

test("anonyme : aucune lecture interne par identifiant direct", async ({ page }) => {
  await page.goto("/admin/contributions/inconnu"); await expect(page).toHaveURL(/\/connexion/);
});

test("file : pagination corrigée et filtre inconnu signalé", async ({ page }) => {
  await login(page, "ADMIN");
  await page.goto("/admin/contributions?page=999999&du=2099-01-01");
  await expect(page.getByRole("main")).toContainText("page 1 sur 1");
  await expect(page.getByRole("main")).toContainText("Aucune proposition pour ces filtres.");
  await page.goto("/admin/contributions?statut=INCONNU");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Filtres invalides");
});


test("file et dossier : captures responsive et contrôle des droits", async ({ page }, testInfo) => {
  await login(page, "ADMIN");
  await page.goto("/admin/contributions");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`file-${width}.png`), fullPage: true });
  }
  await page.getByRole("link", { name: "Examiner", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Traitement", exact: true })).toBeVisible();
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`dossier-${width}.png`), fullPage: true });
  }
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(axe.violations).toEqual([]);
});
