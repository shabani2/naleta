/**
 * Seed volontaire — développement et test uniquement.
 * Ne jamais exécuter en production.
 * - Catégories de démo (préfixe officiel, modifiables dans l'admin).
 * - Articles fictifs [DÉMO] uniquement si SEED_DEMO_ARTICLES=true :
 *   jamais de faux contenus en production, contenus étiquetés en dev.
 */
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient({
  adapter: new PrismaPg(new Pool({ connectionString: process.env["DATABASE_URL"] })),
});

const DEMO_CATEGORIES = [
  { name: "Innovations", slug: "innovations", description: "Créations et solutions venues du Congo" },
  { name: "Portraits", slug: "portraits", description: "Celles et ceux qui font bouger les lignes" },
  { name: "Culture", slug: "culture", description: "Arts, mémoire et création" },
  { name: "Éducation", slug: "education", description: "Savoirs et transmission" },
] as const;

function demoBody(paragraphs: string[]): object {
  return {
    type: "doc",
    content: paragraphs.map((p) => ({
      type: "paragraph",
      content: [{ type: "text", text: p }],
    })),
  };
}

async function demoCover(key: string, hue: number): Promise<{ id: string }> {
  const mediaRoot = process.env["MEDIA_ROOT"] ?? "/app/data/media";
  const buffer = await sharp({
    create: {
      width: 1200,
      height: 675,
      channels: 3,
      background: { r: 8 + hue, g: 40 + hue, b: 90, },
    },
  })
    .jpeg({ quality: 80 })
    .toBuffer();
  const absolute = join(mediaRoot, key);
  await mkdir(dirname(absolute), { recursive: true });
  await writeFile(absolute, buffer);
  const id = randomUUID();
  await prisma.mediaAsset.upsert({
    where: { storageKey: key },
    update: {},
    create: {
      id,
      storageKey: key,
      mimeType: "image/jpeg",
      byteSize: buffer.length,
      width: 1200,
      height: 675,
      altText: "Image de démonstration générée localement",
      credit: "Naleta Story (démo)",
      uploaderId: (await prisma.user.findFirstOrThrow()).id,
    },
  });
  const asset = await prisma.mediaAsset.findUniqueOrThrow({ where: { storageKey: key } });
  return { id: asset.id };
}

async function main(): Promise<void> {
  if (process.env["NODE_ENV"] === "production") {
    throw new Error("Seed interdit en production");
  }
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) {
    throw new Error("Créez d'abord un administrateur : pnpm admin:bootstrap");
  }
  for (const c of DEMO_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description },
      create: { id: randomUUID(), ...c },
    });
  }
  console.log("Catégories de démo prêtes.");

  if (process.env["SEED_DEMO_ARTICLES"] !== "true") {
    console.log("Articles de démo ignorés (SEED_DEMO_ARTICLES=true pour les créer).");
    return;
  }
  const now = new Date();
  const demos = [
    {
      slug: "demo-kivu-innovation-agricole",
      title: "[DÉMO] Quand le Kivu réinvente l'irrigation solaire",
      excerpt: "Contenu fictif de démonstration : une coopérative imagine des pompes solaires low-cost.",
      category: "innovations",
      hue: 30,
    },
    {
      slug: "demo-kinshasa-scene-musicale",
      title: "[DÉMO] La nouvelle scène musicale de Kinshasa",
      excerpt: "Contenu fictif de démonstration : studios de quartier et rumba 2.0.",
      category: "culture",
      hue: 90,
    },
  ];
  for (const d of demos) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: d.category } });
    const { id: coverId } = await demoCover(`demo/${d.slug}.jpg`, d.hue);
    const body = demoBody([
      "Ceci est un contenu fictif généré pour la démonstration locale. Il ne doit jamais apparaître en production.",
      "Deuxième paragraphe de démonstration pour valider la mise en page immersive.",
    ]);
    const text = "Ceci est un contenu fictif généré pour la démonstration locale.";
    await prisma.article.upsert({
      where: { slug: d.slug },
      update: {},
      create: {
        id: randomUUID(),
        title: d.title,
        slug: d.slug,
        excerpt: d.excerpt,
        bodyJson: body,
        bodyText: text,
        categoryId: category.id,
        authorId: admin.id,
        coverMediaId: coverId,
        status: "PUBLISHED",
        publishedAt: now,
        firstPublishedAt: now,
        featured: d.slug.includes("kivu"),
      },
    });
  }
  console.log("Articles [DÉMO] publiés (dev uniquement).");
}

await main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
