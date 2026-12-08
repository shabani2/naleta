import { expect, test } from "@playwright/test";

test("le pied de page mène aux bons points d’entrée pour contribuer", async ({ page }) => {
  await page.goto("/a-propos");
  await expect(page.locator("main #mission")).toHaveText("Notre mission");
  await expect(page.locator("main #methode")).toHaveText("Comment naît un récit");
  await page.getByRole("contentinfo").getByRole("link", { name: "Signaler une erreur" }).click();
  await expect(page).toHaveURL(/\/contact#signaler-une-erreur$/);
  await expect(page.getByRole("main").getByRole("heading", { name: "Signaler une correction" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Ouvrir le formulaire" }).click();
  const form = page.getByRole("form", { name: "Proposer une histoire" });
  await expect(form.getByRole("checkbox", { name: /Je détiens les droits/ })).toHaveCount(1);
  await expect(form.getByRole("checkbox", { name: /J’accepte le traitement/ })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Avant d’envoyer" })).toBeVisible();
});
