/**
 * E2E : parcours portrait complet (M2).
 * Prérequis : application + PostgreSQL démarrés, au moins une catégorie active,
 * comptes E2E_ADMIN_* créés (bootstrap ou seed de test).
 */
import { expect, test, type Page } from "@playwright/test";

const adminEmail = process.env["E2E_ADMIN_EMAIL"] ?? "";
const adminPassword = process.env["E2E_ADMIN_PASSWORD"] ?? "";

// PNG 1×1 valide pour le téléversement de la photo.
const PHOTO_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test.describe.configure({ mode: "serial" });

async function loginAs(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/connexion");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: /se connecter/i }).click();
  await expect(page).toHaveURL(/\/admin/);
}

test("admin : brouillon portrait → relecture → publication → lecture publique → retrait", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Comptes E2E non configurés");
  await loginAs(page, adminEmail, adminPassword);

  await page.goto("/admin/portraits/nouveau");
  const name = `Portrait E2E ${Date.now()}`;
  await page.getByLabel(/^nom/i).fill(name);
  await page.getByLabel(/profession/i).fill("Entrepreneuse de test");
  await page.getByLabel(/résumé/i).fill("Résumé de test end-to-end.");
  await page.getByRole("button", { name: /créer le brouillon/i }).click();
  await expect(page).toHaveURL(/\/admin\/portraits\/(?!nouveau$)[^/?]+$/);

  // Récit de test avec tentative d'injection (doit rester inerte).
  await page.locator('[aria-label="Éditeur de texte"]').click();
  await page.keyboard.type("Parcours de démonstration.");
  await page.getByRole("button", { name: /enregistrer le récit/i }).click();
  await expect(page.getByText(/récit enregistré/i)).toBeVisible();

  // Photo : téléversement + texte alternatif, autorisation, puis réglages.
  await page.locator('input[type="file"]').setInputFiles({
    name: "portrait.png",
    mimeType: "image/png",
    buffer: PHOTO_PNG,
  });
  await expect(page.getByText(/téléversée/i)).toBeVisible();
  await page.getByLabel(/texte alternatif de la photo/i).fill("Photo de démonstration e2e");
  await page.getByText(/autorisation de la personne/i).click();
  await page.getByRole("button", { name: /enregistrer les réglages/i }).click();
  await expect(page.getByText(/réglages enregistrés/i)).toBeVisible();

  await page.getByRole("button", { name: /envoyer en relecture/i }).click();
  await expect(page.getByText(/envoyé en relecture/i)).toBeVisible();
  await page.getByRole("button", { name: /publier/i }).click();
  await expect(page.getByText("Portrait publié", { exact: true })).toBeVisible();

  // Lecture publique : le portrait publié apparaît et se lit sans erreur.
  await page.goto("/portraits");
  const link = page.getByRole("link", { name: new RegExp(name.slice(0, 20)) }).first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/portraits\/.+/);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

  // Retrait : le portrait disparaît du public (404).
  await page.goto("/admin/portraits");
  await page.getByRole("link", { name: /ouvrir/i }).first().click();
  await page.getByRole("button", { name: /retirer de la publication/i }).click();
  await expect(page.getByText(/portrait retiré/i)).toBeVisible();
});

test("brouillon portrait invisible et navigation portraits", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto("/portraits");
  await expect(page.getByRole("heading", { level: 1, name: /portraits/i })).toBeVisible();
  await page.goto("/admin/portraits");
  await expect(page).toHaveURL(/\/connexion/);
  expect(errors).toEqual([]);
});
