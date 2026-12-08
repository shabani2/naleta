import { expect, test } from "@playwright/test";

const adminEmail = process.env["E2E_ADMIN_EMAIL"] ?? "";
const adminPassword = process.env["E2E_ADMIN_PASSWORD"] ?? "";

test("l’espace rédaction relie le tableau de bord aux trois catalogues et leurs formulaires", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Compte d’administration de recette non configuré");
  await page.goto("/connexion");
  await page.getByLabel(/email/i).fill(adminEmail);
  await page.getByLabel("Mot de passe", { exact: true }).fill(adminPassword);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  const content = page.getByRole("main");
  await expect(content.getByRole("heading", { name: "Contenus à relire" })).toBeVisible();
  await expect(content.getByRole("heading", { name: "Statuts des contenus" })).toBeVisible();
  for (const [create, title, catalog] of [
    ["Créer un article", "Nouvel article", "Articles"],
    ["Créer un portrait", "Nouveau portrait", "Portraits"],
    ["Créer une vidéo", "Nouvelle vidéo", "Vidéos"],
  ]) {
    await content.getByRole("link", { name: create, exact: true }).click();
    await expect(content.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(content.getByRole("navigation", { name: "Type de contenu à créer" }).locator("[aria-current=page]")).toHaveCount(1);
    await content.getByRole("link", { name: "Retour à la liste" }).click();
    await expect(content.getByRole("heading", { name: catalog, level: 1 })).toBeVisible();
    const catalogNav = content.getByRole("navigation", { name: "Catalogues de la rédaction" });
    await expect(catalogNav.getByRole("link", { name: catalog })).toHaveAttribute("aria-current", "page");
    await content.getByRole("group", { name: "Filtrer par statut" }).getByRole("link", { name: "En relecture" }).click();
    await expect(page).toHaveURL(/statut=IN_REVIEW/);
    await expect(content.getByRole("group", { name: "Filtrer par statut" }).getByRole("link", { name: "En relecture" })).toHaveAttribute("aria-current", "true");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.goto("/admin");
  }
});
