import { z } from "zod";

import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { fail, type ServiceResult } from "@/lib/errors";
import { isAdmin, type SessionUser } from "@/lib/permissions";
import { newId, slugify } from "@/lib/slug";
import { slugSchema } from "@/features/articles/schemas";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Nom requis").max(120, "Nom trop long : 120 caractères maximum"),
  slug: slugSchema.optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description trop longue : 500 caractères maximum")
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
});

export type CategoryInput = z.infer<typeof categorySchema>;

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  articleCount?: number;
}

/** Catégories actives pour le public (filtres, navigation). */
export async function listActiveCategories(): Promise<CategoryDto[]> {
  return db.category.findMany({
    where: { isActive: true },
    orderBy: [{ name: "asc" }],
  });
}

/** Toutes catégories + compteurs, pour l'administration. */
export async function listCategoriesAdmin(user: SessionUser): Promise<ServiceResult<CategoryDto[]>> {
  if (!isAdmin(user)) {
    return { ok: false, error: fail("forbidden", "Gestion des catégories réservée à l'administrateur") };
  }
  const categories = await db.category.findMany({
    orderBy: [{ name: "asc" }],
    include: { _count: { select: { articles: true, portraits: true, videos: true } } },
  });
  return {
    ok: true,
    data: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      isActive: c.isActive,
      articleCount: c._count.articles + c._count.portraits + c._count.videos,
    })),
  };
}

/** Crée une catégorie (admin uniquement). */
export async function createCategory(
  user: SessionUser,
  raw: CategoryInput,
): Promise<ServiceResult<CategoryDto>> {
  if (!isAdmin(user)) {
    return { ok: false, error: fail("forbidden", "Gestion des catégories réservée à l'administrateur") };
  }
  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Catégorie invalide") };
  }
  const slug = slugify(parsed.data.slug || parsed.data.name);
  if (!slug) return { ok: false, error: fail("validation", "Slug invalide") };
  try {
    const created = await db.$transaction(async (tx) => {
      const category = await tx.category.create({
        data: {
          id: newId(),
          name: parsed.data.name,
          slug,
          description: parsed.data.description,
        },
      });
      await audit(tx, {
        action: "category.created",
        entityType: "Category",
        entityId: category.id,
        actorId: user.id,
        metadata: { slug: category.slug },
      });
      return category;
    });
    return { ok: true, data: created };
  } catch (error) {
    if (isUniqueCategory(error)) {
      return { ok: false, error: fail("conflict", "Slug déjà utilisé : choisissez un autre nom") };
    }
    throw error;
  }
}

const updateCategorySchema = categorySchema.partial().extend({
  description: z.string().trim().max(500).nullable().optional().transform((value) => value === "" ? null : value),
  isActive: z.boolean().optional(),
});

/** Renomme ou désactive une catégorie (admin uniquement). */
export async function updateCategory(
  user: SessionUser,
  id: string,
  raw: Partial<Omit<CategoryInput, "description">> & { description?: string | null; isActive?: boolean },
): Promise<ServiceResult<CategoryDto>> {
  if (!isAdmin(user)) {
    return { ok: false, error: fail("forbidden", "Gestion des catégories réservée à l'administrateur") };
  }
  const parsed = updateCategorySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: fail("validation", "Catégorie invalide") };
  }
  const current = await db.category.findUnique({ where: { id } });
  if (!current) return { ok: false, error: fail("not_found", "Catégorie introuvable") };
  const slug = parsed.data.slug ? slugify(parsed.data.slug) : undefined;
  if (slug && slug !== current.slug) return { ok: false, error: fail("conflict", "Adresse permanente. Conservez le slug de cette catégorie.") };
  try {
    const updated = await db.$transaction(async (tx) => {
      const category = await tx.category.update({
        where: { id },
        data: {
          ...(parsed.data.name ? { name: parsed.data.name } : {}),
          ...(slug ? { slug } : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description }
            : {}),
          ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        },
      });
      await audit(tx, {
        action: parsed.data.isActive === false ? "category.deactivated" : "category.updated",
        entityType: "Category",
        entityId: id,
        actorId: user.id,
        metadata: { slug: category.slug },
      });
      return category;
    });
    return { ok: true, data: updated };
  } catch (error) {
    if (isUniqueCategory(error)) {
      return { ok: false, error: fail("conflict", "Slug déjà utilisé : choisissez un autre nom") };
    }
    throw error;
  }
}

/**
 * Supprime une catégorie vide (admin uniquement).
 * Référencée par des articles : désactivation proposée, jamais de suppression.
 */
export async function deleteCategory(
  user: SessionUser,
  id: string,
): Promise<ServiceResult<{ id: string }>> {
  if (!isAdmin(user)) {
    return { ok: false, error: fail("forbidden", "Gestion des catégories réservée à l'administrateur") };
  }
  const references = await db.article.count({ where: { categoryId: id } }) + await db.portrait.count({ where: { categoryId: id } }) + await db.video.count({ where: { categoryId: id } });
  if (references > 0) {
    return {
      ok: false,
      error: fail(
        "conflict",
        "Catégorie utilisée. Désactivez-la pour conserver les références.",
      ),
    };
  }
  try {
    await db.$transaction(async (tx) => {
      await tx.category.delete({ where: { id } });
      await audit(tx, { action: "category.deleted", entityType: "Category", entityId: id, actorId: user.id });
    });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && ["P2003", "P2025"].includes(String(error.code))) return { ok: false, error: fail("conflict", "Catégorie absente ou utilisée. Rechargez la liste ou désactivez-la.") };
    throw error;
  }
  return { ok: true, data: { id } };
}

function isUniqueCategory(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}
