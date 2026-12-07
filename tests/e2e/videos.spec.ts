/**
 * E2E : parcours vidéo complet (M3) + garde-fou bibliothèque.
 * Prérequis : application + PostgreSQL démarrés, au moins une catégorie active,
 * comptes E2E_ADMIN_* créés (bootstrap ou seed de test).
 */
import { expect, test, type Page } from "@playwright/test";

const adminEmail = process.env["E2E_ADMIN_EMAIL"] ?? "";
const adminPassword = process.env["E2E_ADMIN_PASSWORD"] ?? "";

// PNG 1×1 valide pour la miniature.
const THUMB_PNG = Buffer.from(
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

test("admin : brouillon vidéo → relecture → publication → lecture publique → retrait", async ({
  page,
}) => {
  test.skip(!adminEmail || !adminPassword, "Comptes E2E non configurés");
  await loginAs(page, adminEmail, adminPassword);

  await page.goto("/admin/videos/nouveau");
  const title = `Vidéo E2E ${Date.now()}`;
  await page.getByLabel(/^titre/i).fill(title);
  await page.getByLabel(/lien youtube ou vimeo/i).fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await page.getByLabel(/rubrique/i).selectOption({ index: 1 });
  await page.getByLabel(/chapô/i).fill("Chapô de test end-to-end.");
  await page.getByRole("button", { name: /créer le brouillon/i }).click();
  await expect(page).toHaveURL(/\/admin\/videos\/(?!nouveau$)[^/?]+$/);

  // URL frauduleuse refusée côté serveur.
  await page.getByLabel(/lien youtube ou vimeo/i).fill("https://example.com/film.mp4");
  await page.getByRole("button", { name: /enregistrer les réglages/i }).click();
  await expect(page.locator('[role="alert"]').filter({ hasText: /Modifications invalides/i })).toBeVisible();
  await page.getByLabel(/lien youtube ou vimeo/i).fill("https://vimeo.com/123456789");
  await page.getByRole("button", { name: /enregistrer les réglages/i }).click();
  await expect(page.locator('[role="alert"]').filter({ hasText: /Modifications invalides/i })).toHaveCount(0);

  // Description + miniature + réglages.
  await page.locator('[aria-label="Éditeur de texte"]').click();
  await page.keyboard.type("Description de démonstration.");
  await page.getByRole("button", { name: /enregistrer la description/i }).click();
  await expect(page.getByText(/description enregistrée/i)).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "miniature.png",
    mimeType: "image/png",
    buffer: THUMB_PNG,
  });
  await expect(page.getByText(/téléversée/i)).toBeVisible();
  await page.getByLabel(/texte alternatif de la miniature/i).fill("Miniature de démonstration e2e");
  await page.getByRole("button", { name: /enregistrer les réglages/i }).click();
  await expect(page.getByText(/réglages enregistrés/i)).toBeVisible();

  // Attendre les réglages persistés et relire la version avant la transition.
  await page.reload();
  await page.getByRole("button", { name: /envoyer en relecture/i }).click();
  await expect(page.getByText(/envoyée en relecture/i)).toBeVisible();
  await page.getByRole("button", { name: /publier/i }).click();
  await expect(page.getByText("Vidéo publiée", { exact: true })).toBeVisible();

  // Lecture publique : la vidéo apparaît, aucun iframe avant le clic.
  await page.goto("/videos");
  const link = page.getByRole("link", { name: new RegExp(title.slice(0, 20)) }).first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/videos\/.+/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: /lire la vidéo/i }).click();
  await expect(page.locator("iframe")).toHaveCount(1);

  // Retrait : la vidéo disparaît du public (404).
  await page.goto("/admin/videos");
  await page.getByRole("link", { name: /ouvrir/i }).first().click();
  await page.getByRole("button", { name: /retirer de la publication/i }).click();
  await expect(page.getByText(/vidéo retirée/i)).toBeVisible();
});

test("bibliothèque : téléversement visible et anonyme redirigé", async ({ page }) => {
  // Contexte isolé : démarre anonyme.
  await page.goto("/admin/medias");
  await expect(page).toHaveURL(/\/connexion/);

  test.skip(!adminEmail || !adminPassword, "Comptes E2E non configurés");
  await loginAs(page, adminEmail, adminPassword);

  // Téléverse une image dans la bibliothèque : elle apparaît avec le badge d'usage.
  await page.goto("/admin/medias");
  const fileName = `gardee-${Date.now()}.png`;
  await page.locator('input[type="file"]').setInputFiles({
    name: fileName,
    mimeType: "image/png",
    buffer: THUMB_PNG,
  });
  await page.getByRole("button", { name: "Téléverser", exact: true }).click();
  await expect(page.getByText(/ajoutée à la bibliothèque/i)).toBeVisible();
  await expect(page.getByText(/inutilisé/i).first()).toBeVisible();
});
