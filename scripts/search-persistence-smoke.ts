import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { db } from "../src/lib/db";
import { searchPublished } from "../src/features/search/service";
import { createSearchFixtures, deleteSearchFixtures, type SearchFixtures } from "../tests/fixtures/search";

const marker = ".tools/verification/m5-persistence.json";
async function main() {
  const url = new URL(process.env["DATABASE_URL"] ?? "");
  if (!/^naleta_test(?:_|$)/.test(url.pathname.slice(1))) throw new Error("Smoke réservé à naleta_test.");
  if (process.argv[2] === "prepare") {
    await mkdir(".tools/verification", { recursive: true });
    const fixtures = await createSearchFixtures();
    try {
      await writeFile(marker, JSON.stringify(fixtures), { flag: "wx" });
    } catch (error) {
      await deleteSearchFixtures(fixtures);
      throw error;
    }
    console.log("Fixtures M5 persistées dans la base de test.");
    return;
  }
  if (process.argv[2] !== "verify") throw new Error("Utiliser prepare ou verify.");
  const fixtures = JSON.parse(await readFile(marker, "utf8")) as SearchFixtures;
  try {
    const result = await searchPublished({ q: "ecoles", categorie: fixtures.category.slug });
    if (!result.items.some((item) => item.id === fixtures.article.id)) throw new Error("Résultat perdu après redémarrage.");
    const indexes = await db.$queryRaw<{ indexname: string }[]>`SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname IN ('Article_search_vector_gin', 'Portrait_search_vector_gin', 'Video_search_vector_gin')`;
    if (indexes.length !== 3) throw new Error("Index de recherche manquant.");
    console.log("Contenu, vecteur, dictionnaire et trois index GIN conservés après redémarrage.");
  } finally {
    await deleteSearchFixtures(fixtures);
    await unlink(marker);
  }
}
main().finally(() => db.$disconnect());
