import { expect, test } from "@playwright/test";

test("une lectrice change de langue sans quitter sa page", async ({ page }) => {
  await page.goto("/a-propos");
  const header = page.getByRole("banner");
  await header.locator("summary").filter({ hasText: "FR" }).click();
  await header.getByRole("button", { name: "English", exact: true }).click();
  await expect(header.locator("summary").filter({ hasText: "EN" })).toBeVisible();
  await expect(page).toHaveURL(/\/a-propos$/);
  await page.reload();
  await expect(header.locator("summary").filter({ hasText: "EN" })).toBeVisible();
  await header.locator("summary").filter({ hasText: "EN" }).click();
  await header.getByRole("button", { name: "Kiswahili", exact: true }).click();
  await expect(header.locator("summary").filter({ hasText: "SW" })).toBeVisible();
});


test("le sélecteur précède les onglets et Contact donne accès aux trois pages", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  const language = header.locator("summary").filter({ hasText: "FR" });
  await expect(language).toBeVisible();
  const mainNav = header.getByRole("navigation", { name: "Navigation principale" });
  if (await mainNav.isVisible()) {
    const stories = mainNav.getByRole("link", { name: "Histoires", exact: true });
    const languageBox = (await language.boundingBox())!;
    const storiesBox = (await stories.boundingBox())!;
    expect(languageBox.x + languageBox.width).toBeLessThanOrEqual(storiesBox.x);
    await mainNav.getByRole("button", { name: "Contact", exact: true }).click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem", { name: "Contact", exact: true })).toHaveAttribute("href", "/contact");
    await expect(menu.getByRole("menuitem", { name: "À propos", exact: true })).toHaveAttribute("href", "/a-propos");
    await expect(menu.getByRole("menuitem", { name: "Notre équipe", exact: true })).toHaveAttribute("href", "/equipe");
  } else {
    await header.getByRole("button", { name: "Ouvrir le menu" }).click();
    const menu = page.getByRole("navigation", { name: "Navigation mobile" });
    await expect(menu.getByRole("link", { name: "Contact", exact: true })).toHaveAttribute("href", "/contact");
    await expect(menu.getByRole("link", { name: "À propos", exact: true })).toHaveAttribute("href", "/a-propos");
    await expect(menu.getByRole("link", { name: "Notre équipe", exact: true })).toHaveAttribute("href", "/equipe");
  }
});

test("l’accueil réserve un accès à l’équipe sans afficher de profils non approuvés en test", async ({ page }) => {
  await page.goto("/");
  const team = page.getByRole("region", { name: "Notre équipe", exact: true });
  await expect(team.getByRole("heading", { name: "Notre équipe" })).toBeVisible();
  await expect(team.getByText("Les présentations de l’équipe sont en préparation.")).toBeVisible();
  await expect(team.getByRole("heading", { level: 3 })).toHaveCount(0);
  await team.getByRole("link", { name: "Voir toute l’équipe" }).click();
  await expect(page).toHaveURL(/\/equipe$/);
});


test("le globe reste repérable sans bordure ni contour au clavier", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const globe = page.getByRole("banner").locator("summary").filter({ hasText: "FR" });
  await globe.focus();
  await expect(globe).toBeFocused();
  await expect(globe).toHaveCSS("border-top-width", "0px");
  await expect(globe).toHaveCSS("outline-style", "none");
  await expect(globe).toHaveCSS("text-decoration-line", "underline");
});
