import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { relatedPublished, searchPublished } from "@/features/search/service";
import { createSearchFixtures, deleteSearchFixtures, type SearchFixtures } from "../fixtures/search";

const describeDb = process.env["TEST_DATABASE_URL"] ? describe : describe.skip;
describeDb("M5 : recherche PostgreSQL et découverte publique", () => {
  let fixtures: SearchFixtures;
  beforeAll(async () => { fixtures = await createSearchFixtures(); });
  afterAll(async () => { if (fixtures) await deleteSearchFixtures(fixtures); await db.$disconnect(); });
  const search = (options: Record<string, unknown> = {}) => searchPublished({ categorie: fixtures.category.slug, ...options });
  it("cherche les trois types, les accents, les flexions, la profession et la transcription", async () => {
    expect((await search({ q: "ecoles" })).items.map((item) => item.id)).toContain(fixtures.article.id);
    expect((await search({ q: "école" })).items.map((item) => item.id)).toContain(fixtures.article.id);
    expect((await search({ q: "ingenieures" })).items.map((item) => item.id)).toContain(fixtures.portrait.id);
    expect((await search({ q: "bibliotheques" })).items.map((item) => item.id)).toContain(fixtures.video.id);
    expect((await search({ q: '"bibliothèques mobiles"' })).items.map((item) => item.id)).toEqual([fixtures.video.id]);
  });
  it("combine type/rubrique/province et exclut les portraits non localisés", async () => {
    const results = await search({ q: "bambou", province: "Équateur" });
    expect(results.items.map((item) => item.id)).toEqual([fixtures.portrait.id]);
    expect((await search({ province: "Équateur", type: "video" })).total).toBe(0);
    expect((await search({ type: "video" })).items.map((item) => item.id)).toEqual([fixtures.video.id]);
    expect((await search({ categorie: "inconnue" })).total).toBe(0);
  });
  it("ne retourne jamais les brouillons, futurs, sans date, contributions ou comptes", async () => {
    const results = await search({ pageSize: 50 });
    const ids = results.items.map((item) => item.id);
    for (const hidden of fixtures.hidden) expect(ids).not.toContain(hidden.id);
    expect((await searchPublished({ q: "xylophoneconfidentiel" })).total).toBe(0);
    const json = JSON.stringify(results);
    expect(json).not.toContain(fixtures.user.email);
    expect(json).not.toContain("submitterEmail");
    expect(json).not.toContain("passwordHash");
    expect(json).not.toContain("bodyJson");
    expect(json).not.toContain("bodyText");
  });
  it("pagination stable, bornée et sans doublons avec dates identiques", async () => {
    const first = await search({ page: 1 }); const second = await search({ page: 2 });
    expect(first.items).toHaveLength(12); expect(second.items).toHaveLength(9);
    expect(new Set([...first.items, ...second.items].map((item) => `${item.type}-${item.id}`)).size).toBe(21);
    expect((await search({ page: 1 })).items.map((item) => item.id)).toEqual(first.items.map((item) => item.id));
    const out = await search({ page: 100 }); expect(out.items).toHaveLength(0); expect(out.total).toBe(21);
    await expect(search({ pageSize: 51 })).rejects.toThrow();
  });
  it("titre pondéré avant extrait et corps", async () => {
    const a = fixtures.pages[0]; const b = fixtures.pages[1]; const c = fixtures.pages[2];
    await db.article.update({ where: { id: a.id }, data: { title: "Démo M5 potager", excerpt: "Démo", bodyText: "Démo" } });
    await db.article.update({ where: { id: b.id }, data: { excerpt: "potager", bodyText: "Démo" } });
    await db.article.update({ where: { id: c.id }, data: { bodyText: "potager" } });
    expect((await search({ q: "potager" })).items.map((item) => item.id)).toEqual([a.id, b.id, c.id]);
  });
  it("publication, modification et retrait immédiatement reflétés par les index", async () => {
    const row = fixtures.hidden[0];
    await db.article.update({ where: { id: row.id }, data: { status: "PUBLISHED", publishedAt: new Date(Date.now() - 1000), bodyText: "astrolabe" } });
    expect((await search({ q: "astrolabe" })).items.map((item) => item.id)).toEqual([row.id]);
    await db.article.update({ where: { id: row.id }, data: { bodyText: "télescope" } });
    expect((await search({ q: "astrolabe" })).total).toBe(0);
    expect((await search({ q: "télescope" })).total).toBe(1);
    await db.article.update({ where: { id: row.id }, data: { status: "ARCHIVED" } });
    expect((await search({ q: "télescope" })).total).toBe(0);
  });
  it("privilégie les liens explicites, borne à quatre et respecte les deux extrémités publiques", async () => {
    const results = await relatedPublished("article", fixtures.article.id);
    expect(results).toHaveLength(4); expect(results[0]?.id).toBe(fixtures.explicit.id);
    expect(results.map((item) => item.id)).not.toContain(fixtures.article.id);
    expect(results.every((item) => item.id === fixtures.explicit.id || item.categoryId === fixtures.category.id)).toBe(true);
    await db.video.update({ where: { id: fixtures.explicit.id }, data: { status: "ARCHIVED" } });
    expect((await relatedPublished("article", fixtures.article.id)).map((item) => item.id)).not.toContain(fixtures.explicit.id);
    expect(await relatedPublished("article", fixtures.hidden[1].id)).toEqual([]);
    await db.article.update({ where: { id: fixtures.article.id }, data: { status: "ARCHIVED" } });
    expect(await relatedPublished("article", fixtures.article.id)).toEqual([]);
  });
  it("filtre inconnu et charges SQL/XSS restent inertes", async () => {
    await expect(search({ type: "user" })).rejects.toThrow();
    expect((await search({ q: `'); DROP TABLE "User"; --` })).total).toBe(0);
    expect((await search({ q: "<script>alert(1)</script>" })).total).toBe(0);
    expect(await db.user.findUnique({ where: { id: fixtures.user.id } })).not.toBeNull();
  });
  it("catégorie désactivée non sélectionnable, sans masquer ses publications historiques", async () => {
    await db.category.update({ where: { id: fixtures.category.id }, data: { isActive: false } });
    expect((await search()).total).toBe(0);
    expect((await searchPublished({ q: "bibliothèques" })).items.map((item) => item.id)).toContain(fixtures.video.id);
    await db.category.update({ where: { id: fixtures.category.id }, data: { isActive: true } });
  });
});
