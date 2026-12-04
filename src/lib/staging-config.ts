/** Garde du déploiement : seules les ressources de staging explicitement nommées sont admises. */
export function assertStagingConfig(env: Readonly<Record<string, string | undefined>>, requireMigration = true, storageSecretsVerified = false) {
  if (env["APP_ENV"] !== "staging" || env["STORAGE_DRIVER"] !== "s3") throw new Error("Environnement de staging requis.");
  const site = new URL(env["APP_URL"] ?? "");
  if (site.protocol !== "https:" || site.origin !== env["STAGING_URL"] || env["AUTH_URL"] !== site.origin || site.username || site.password) throw new Error("URL de staging incohérente.");
  const app = new URL(env["DATABASE_URL"] ?? "");
  if (!app.hostname.endsWith(".neon.tech") || !app.hostname.includes("-pooler.") || app.pathname !== "/naleta_staging" || decodeURIComponent(app.username) !== "naleta_staging" || app.searchParams.get("sslmode") !== "require") throw new Error("Connexion applicative Neon staging attendue.");
  if (requireMigration) {
    const owner = new URL(env["DATABASE_URL_UNPOOLED"] ?? "");
    if (owner.hostname !== app.hostname.replace("-pooler.", ".") || owner.pathname !== app.pathname || owner.username === app.username || owner.searchParams.get("sslmode") !== "require") throw new Error("Connexion directe de migration distincte requise.");
  }
  const endpoint = new URL(env["S3_ENDPOINT"] ?? "");
  if (endpoint.protocol !== "https:" || !endpoint.hostname.endsWith(".r2.cloudflarestorage.com") || env["S3_BUCKET"] !== "naleta-staging" || env["S3_PREFIX"] !== "staging/") throw new Error("Bucket R2 naleta-staging privé requis.");
  const secrets = storageSecretsVerified ? ["AUTH_SECRET"] : ["AUTH_SECRET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"];
  for (const name of secrets) if (!env[name] || env[name]!.includes("CHANGE_ME") || env[name] === "[SENSITIVE]") throw new Error("Secret de staging absent ou illustratif.");
}
