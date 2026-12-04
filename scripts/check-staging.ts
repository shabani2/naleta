import { existsSync } from "node:fs";
import { assertStagingConfig } from "../src/lib/staging-config";
if (existsSync(".vercel/.env.preview.local")) process.loadEnvFile(".vercel/.env.preview.local");
async function main() {
  const project = process.env["VERCEL_PROJECT_ID"];
  const team = process.env["VERCEL_ORG_ID"];
  const token = process.env["VERCEL_TOKEN"];
  if (project !== "prj_eeaF5heabaf2mBxdEezha7vWhQKc" || team !== "team_ZChTZWQKJqAQHEFMzh4mzO9B" || !token) throw new Error("Projet ou jeton absent.");
  const response = await fetch(`https://api.vercel.com/v10/projects/${project}/env?teamId=${team}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Métadonnées inaccessibles.");
  const data = await response.json() as { envs: { key: string; type: string; target: string[]; gitBranch?: string }[] };
  for (const key of ["S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]) {
    const entries = data.envs.filter((entry) => entry.key === key);
    if (entries.length !== 1 || entries[0].type !== "sensitive" || entries[0].gitBranch !== "staging" || entries[0].target.length !== 1 || entries[0].target[0] !== "preview") throw new Error("Secret R2 mal ciblé.");
  }
  assertStagingConfig(process.env, true, true);
  console.log("Configuration isolée vérifiée. Secrets R2 non exportables limités au staging.");
}
main().catch(() => { console.error("Configuration de staging refusée. Vérifiez les URL et les secrets de l’environnement staging."); process.exitCode = 1; });
