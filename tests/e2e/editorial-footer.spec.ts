import { expect, test } from "@playwright/test";

test("le pied de page présente Naleta et ses réseaux sans liens provisoires", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByText("Goma, République démocratique du Congo")).toBeVisible();
  await expect(footer.getByText("La rédaction", { exact: true })).toBeVisible();
  await expect(footer.getByRole("link", { name: "Espace de rédaction" })).toHaveCount(1);
  const social = footer.getByRole("list", { name: "Réseaux sociaux" });
  await expect(social.getByRole("listitem")).toHaveCount(6);
  await expect(social.getByRole("link")).toHaveCount(0);
  await expect(social.locator("svg")).toHaveCount(6);
  await footer.getByRole("link", { name: "Signaler une erreur" }).click();
  await expect(page).toHaveURL(/\/contact#signaler-une-erreur$/);
  await expect(page.locator("#signaler-une-erreur").getByRole("heading", { name: "Signaler une correction" })).toBeVisible();
});

test("les boutons du pied de page changent la langue sans quitter la page", async ({ page }) => {
  await page.goto("/a-propos");
  const footer = page.getByRole("contentinfo");
  const english = footer.getByRole("button", { name: "English", exact: true });
  await english.click();
  await expect(english).toHaveAttribute("aria-pressed", "true");
  await expect(footer.getByText("The newsroom", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/a-propos$/);
  const swahili = footer.getByRole("button", { name: "Kiswahili", exact: true });
  await swahili.click();
  await expect(swahili).toHaveAttribute("aria-pressed", "true");
  await expect(footer.getByText("Uhariri", { exact: true })).toBeVisible();
});
