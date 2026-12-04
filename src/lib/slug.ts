import { randomUUID } from "node:crypto";

/** Génère un identifiant UUID v4 pour les entités applicatives. */
export function newId(): string {
  return randomUUID();
}

const SLUG_MAX = 160;

/** Normalise un texte en slug ASCII : minuscules, traits d'union, sans collision. */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, SLUG_MAX);
}

/** Construit un slug unique en ajoutant un suffixe si nécessaire. */
export async function uniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  const root = slugify(base).slice(0, 120) || "contenu";
  if (!(await exists(root))) return root;
  for (let n = 2; n < 1000; n += 1) {
    const candidate = `${root}-${n}`.slice(0, SLUG_MAX);
    if (!(await exists(candidate))) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

/** Normalise un email pour le stockage et la comparaison (insensible à la casse). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
