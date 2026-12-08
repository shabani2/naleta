import { expect, test } from "@playwright/test";

test("connexion et documents légaux ont des repères clairs et restent lisibles sur mobile", async ({ page }) => {
  await page.goto("/connexion");
  await expect(page.getByRole("heading", { name: "Connexion", level: 1, exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Se connecter", exact: true })).toBeVisible();
  const main = page.getByRole("main");
  await page.goto("/mentions-legales");
  await expect(main.getByRole("heading", { name: "Mentions légales", level: 1 })).toBeVisible();
  const trust = main.getByRole("navigation", { name: "Informations légales et contact" });
  await expect(trust.getByRole("link", { name: "Mentions légales" })).toHaveAttribute("aria-current", "page");
  await trust.getByRole("link", { name: "Confidentialité" }).click();
  await expect(main.getByRole("heading", { name: "Politique de confidentialité", level: 1 })).toBeVisible();
  await expect(trust.getByRole("link", { name: "Confidentialité" })).toHaveAttribute("aria-current", "page");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("une adresse inconnue permet de reprendre la lecture", async ({ page }) => {
  await page.goto("/adresse-inexistante-naleta");
  await expect(page.getByRole("heading", { name: "Page introuvable", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Retour à l’accueil", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});
