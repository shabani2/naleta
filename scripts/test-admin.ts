import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { Client } from "pg";

async function main() {
const base = new URL(process.env["TEST_DATABASE_URL"] ?? "");
if (!/^naleta_test(?:_|$)/.test(base.pathname.slice(1))) throw new Error("Base de test requise.");
const name = `naleta_test_m6_admin_${randomUUID().replaceAll("-", "")}`;
const client = new Client({ connectionString: base.toString() });
await client.connect();
await client.query(`CREATE DATABASE "${name}"`);
const target = new URL(base); target.pathname = `/${name}`;
const env = { ...process.env, DATABASE_URL: target.toString(), TEST_DATABASE_URL: target.toString() };
try {
  // Exécutable pnpm via son chemin JS : aucun secret n'est placé dans une commande shell.
  for (const args of [["exec", "prisma", "migrate", "deploy"], ["exec", "vitest", "run", "--project", "administration"]]) {
    const child = spawnSync("pnpm", args, { env, stdio: "inherit", shell: process.platform === "win32" });
    if (child.status !== 0) { process.exitCode = 1; break; }
  }
} finally {
  // Le nom créé ci-dessus reste dans le préfixe dédié, jamais la base fournie.
  await client.query(`DROP DATABASE "${name}" WITH (FORCE)`);
  await client.end();
}
}
main().catch((error: unknown) => { console.error("Échec de la recette M6 isolée", error instanceof Error ? error.message.replace(/postgres(?:ql)?:\/\/\S+/g, "[connexion masquée]") : "erreur inconnue"); process.exitCode = 1; });
