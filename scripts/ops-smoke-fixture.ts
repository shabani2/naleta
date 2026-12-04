import { Client } from "pg";
import { randomUUID, createHash } from "node:crypto";
import { mkdir, readFile, writeFile, chown } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { hashPassword } from "../src/lib/password";

async function main() {
  const url = new URL(process.env["DATABASE_URL"] ?? "");
  if (!/^naleta_test_(m6_prod|restore_m6)$/.test(url.pathname.slice(1))) throw new Error("Fixture réservée aux deux bases de recette M6.");
  const client = new Client({ connectionString: url.toString() }); await client.connect();
  const userId = "96000000-0000-4000-8000-000000000001";
  const mediaId = "96000000-0000-4000-8000-000000000002";
  const articleId = "96000000-0000-4000-8000-000000000003";
  const categoryId = "96000000-0000-4000-8000-000000000004";
  const root = process.env["MEDIA_ROOT"] ?? "/app/data/media";
  try {
    if (process.argv[2] === "prepare") {
      const passwordHash = await hashPassword(randomUUID());
      await client.query('INSERT INTO "User" (id,email,"displayName","passwordHash",role,"updatedAt") VALUES ($1,$2,$3,$4,\'ADMIN\',CURRENT_TIMESTAMP)', [userId,"demo-ops-m6@example.test","Démo sauvegarde M6",passwordHash]);
      await client.query('INSERT INTO "Category" (id,name,slug,"updatedAt") VALUES ($1,\'Démo sauvegarde M6\',\'demo-ops-m6\',CURRENT_TIMESTAMP)', [categoryId]);
      await mkdir(root, { recursive: true });
      const image = await sharp({ create: { width: 32, height: 24, channels: 3, background: "#0759c7" } }).png().toBuffer();
      await writeFile(path.join(root,"demo-ops-m6.png"), image, { flag: "wx" });
      if (process.platform !== "win32") { await chown(root,1001,1001); await chown(path.join(root,"demo-ops-m6.png"),1001,1001); }
      await client.query('INSERT INTO "MediaAsset" (id,"storageKey","mimeType","byteSize",width,height,"altText","uploaderId") VALUES ($1,\'demo-ops-m6.png\',\'image/png\',$2,32,24,\'Image de démonstration M6\',$3)', [mediaId,image.length,userId]);
      await client.query('INSERT INTO "Article" (id,title,slug,excerpt,"bodyJson","bodyText","categoryId","authorId","coverMediaId",status,"publishedAt","firstPublishedAt","updatedAt") VALUES ($1,\'Démo sauvegarde M6\',\'demo-sauvegarde-m6\',\'Contenu de recette isolée\',$2,\'Restauration écoles congolaises\',$3,$4,$5,\'PUBLISHED\',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)', [articleId,{ type:"doc",content:[{type:"paragraph",content:[{type:"text",text:"Restauration écoles congolaises"}]}]},categoryId,userId,mediaId]);
      await client.query('INSERT INTO "Article" (id,title,slug,excerpt,"bodyJson","bodyText","categoryId","authorId",status,"updatedAt") VALUES ($1,\'Brouillon privé de recette M6\',\'demo-brouillon-m6\',\'Contenu privé\',$2,\'Contenu privé de recette M6\',$3,$4,\'DRAFT\',CURRENT_TIMESTAMP)', ["96000000-0000-4000-8000-000000000005",{},categoryId,userId]);
    }
    const record = await client.query('SELECT count(*)::int AS total FROM "Article" WHERE id=$1 AND "searchVector" @@ websearch_to_tsquery(\'public.naleta_french\',\'écoles\')', [articleId]);
    if (record.rows[0].total !== 1) throw new Error("Témoin ou vecteur absent.");
    const image = await readFile(path.join(root,"demo-ops-m6.png"));
    console.log(JSON.stringify({ fixture: "Démo sauvegarde M6", vector: true, bytes: image.length, sha256: createHash("sha256").update(image).digest("hex") }));
    const runtimeUrl = new URL(url); runtimeUrl.username = process.env["APP_DATABASE_USER"] ?? ""; runtimeUrl.password = process.env["APP_DATABASE_PASSWORD"] ?? "";
    const runtime = new Client({ connectionString: runtimeUrl.toString() }); await runtime.connect();
    try {
      let denied = false;
      try { await runtime.query('UPDATE "AuditEvent" SET action=\'test\' WHERE false'); } catch (error) { denied = typeof error === "object" && error !== null && "code" in error && error.code === "42501"; }
      if (!denied) throw new Error("Audit modifiable par le rôle applicatif.");
      await runtime.query('INSERT INTO "AuditEvent" (id,action,"entityType") VALUES ($1,\'ops.receipt\',\'System\')', [randomUUID()]);
      console.log("Rôle applicatif : lecture/ajout autorisés, modification de l’audit refusée.");
    } finally { await runtime.end(); }
  } finally { await client.end(); }
}
main().catch(() => { console.error("Recette de sauvegarde M6 échouée. Vérifiez la cible isolée et les témoins."); process.exitCode=1; });
