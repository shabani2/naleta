import { expect, test } from "@playwright/test";

test("Les opérations de rédaction restent utilisables sur mobile et ordinateur", async ({ page }) => {
  const adminEmail = process.env.E2E_ADMIN_EMAIL;
  const adminPassword = process.env.E2E_ADMIN_PASSWORD;
  test.skip(!adminEmail || !adminPassword, "Compte de recette admin requis");

  await page.goto("/connexion");
  await page.getByLabel(/email/i).fill(adminEmail!);
  await page.getByLabel("Mot de passe", { exact: true }).fill(adminPassword!);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page).toHaveURL(/\/admin(?:\/)?$/);

  const routes = [
    ["/admin/contributions", "Contributions"],
    ["/admin/commentaires", "Commentaires"],
    ["/admin/medias", "Bibliothèque de médias"],
    ["/admin/categories", "Catégories"],
    ["/admin/utilisateurs", "Comptes internes"],
    ["/admin/utilisateurs/nouveau", "Créer un compte interne"],
    ["/admin/audit", "Journal d’audit"],
    ["/admin/parametres", "Paramètres du site"],
  ] as const;
  for (const [route, title] of routes) {
    await page.goto(route);
    await expect(page.getByRole("main").getByRole("heading", { name: title, level: 1, exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }

  const socialNav = page.getByRole("navigation", { name: "Sections des paramètres" });
  await socialNav.getByRole("link", { name: "Réseaux sociaux", exact: true }).click();
  await expect(page).toHaveURL(/#settings-social-facebook$/);
  const identity = page.getByRole("form", { name: "Identité publique" });
  await expect(identity.getByLabel("Adresse Facebook", { exact: true })).toBeInViewport();
  await expect(identity.getByRole("button", { name: "Enregistrer les paramètres" })).toBeEnabled();
});
