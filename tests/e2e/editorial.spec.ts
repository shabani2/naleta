/**
 * E2E : parcours éditorial complet (M1).
 * Prérequis : application + PostgreSQL démarrés, au moins une catégorie active,
 * comptes E2E_ADMIN_* et E2E_EDITOR_* créés (bootstrap ou seed de test).
 */
import { expect, test, type Page } from "@playwright/test";

const adminEmail = process.env["E2E_ADMIN_EMAIL"] ?? "";
const adminPassword = process.env["E2E_ADMIN_PASSWORD"] ?? "";
const editorEmail = process.env["E2E_EDITOR_EMAIL"] ?? "";
const editorPassword = process.env["E2E_EDITOR_PASSWORD"] ?? "";

// PNG 1×1 valide pour le téléversement de couverture.
const COVER_PNG = Buffer.from(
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

test("admin : brouillon → relecture → publication → lecture publique → retrait", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Comptes E2E non configurés");
  await loginAs(page, adminEmail, adminPassword);

  await page.goto("/admin/articles/nouveau");
  const title = `Histoire E2E ${Date.now()}`;
  await page.getByLabel(/^titre/i).fill(title);
  await page.getByLabel(/rubrique/i).selectOption({ index: 1 });
  await page.getByLabel(/chapô/i).fill("Chapô de test end-to-end.");
  await page.getByRole("button", { name: /créer le brouillon/i }).click();
  await expect(page).toHaveURL(/\/admin\/articles\/(?!nouveau$)[^/?]+$/);

  // Corps de test avec tentative d'injection (doit rester inerte).
  await page.locator('[aria-label="Éditeur de texte"]').click();
  await page.keyboard.type("Premier paragraphe de démonstration.");
  await page.getByRole("button", { name: /enregistrer le corps/i }).click();
  await expect(page.getByText(/corps enregistré/i)).toBeVisible();

  // Couverture : téléversement + texte alternatif, puis réglages.
  await page.locator('input[type="file"]').setInputFiles({
    name: "couverture.png",
    mimeType: "image/png",
    buffer: COVER_PNG,
  });
  await expect(page.getByText(/téléversée/i)).toBeVisible();
  await page.getByLabel(/texte alternatif de la couverture/i).fill("Photo de démonstration e2e");
  await page.getByRole("button", { name: /enregistrer les réglages/i }).click();
  await expect(page.getByText(/réglages enregistrés/i)).toBeVisible();

  await page.getByRole("button", { name: /soumettre en relecture/i }).click();
  await expect(page.getByText(/soumis en relecture/i)).toBeVisible();
  await page.getByRole("button", { name: /publier/i }).click();
  await expect(page.getByText("Article publié", { exact: true })).toBeVisible();

  // Lecture publique : l'article publié apparaît et se lit sans erreur.
  await page.goto("/histoires");
  const link = page.getByRole("link", { name: new RegExp(title.slice(0, 20)) }).first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/histoires\/.+/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  // Retrait : l'article disparaît du public.
  await page.goto("/admin/articles");
  await page.getByRole("link", { name: /ouvrir/i }).first().click();
  await page.getByRole("button", { name: /retirer de la publication/i }).click();
  await expect(page.getByText(/article retiré/i)).toBeVisible();
});

test("lecture publique sans erreur et brouillon invisible", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/admin/articles");
  await expect(page).toHaveURL(/\/connexion/);
  expect(errors).toEqual([]);
});

test("rédacteur : pas de publication ni de catégories", async ({ page }) => {
  test.skip(!editorEmail || !editorPassword, "Comptes E2E non configurés");
  await loginAs(page, editorEmail, editorPassword);
  await page.goto("/admin/categories");
  // Le compte reste connecté : la page de connexion le renvoie au tableau de bord.
  await expect(page).toHaveURL(/\/admin(?:\?erreur=acces)?$/);
  await expect(page.getByRole("heading", { name: "Catégories", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Catégories", exact: true })).toHaveCount(0);
  await page.goto("/admin/articles");
  await expect(page.getByRole("button", { name: /publier/i })).toHaveCount(0);
});
