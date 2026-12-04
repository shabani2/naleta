import { existsSync } from "node:fs";
import { Client } from "pg";

if (existsSync(".vercel/.env.preview.local")) process.loadEnvFile(".vercel/.env.preview.local");

async function main() {
  const client = new Client({ connectionString: process.env["DATABASE_URL"], connectionTimeoutMillis: 15_000 });
  try {
    await client.connect();
    const result = await client.query<{ safe: boolean }>(`
      SELECT current_user = 'naleta_staging'
        AND current_database() = 'naleta_staging'
        AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
        AND has_table_privilege(current_user, '"MediaUpload"', 'INSERT')
        AND has_table_privilege(current_user, '"AuditEvent"', 'INSERT')
        AND NOT has_table_privilege(current_user, '"AuditEvent"', 'UPDATE')
        AND NOT has_table_privilege(current_user, '"AuditEvent"', 'DELETE')
        AND NOT has_table_privilege(current_user, '"_prisma_migrations"', 'SELECT') AS safe
      FROM pg_roles WHERE rolname = current_user
    `);
    if (result.rows[0]?.safe !== true) throw new Error("Droits inattendus.");
    console.log("Connexion poolée staging et droits applicatifs vérifiés.");
  } finally { await client.end(); }
}
main().catch(() => { console.error("Connexion staging refusée. Vérifiez le rôle applicatif et ses droits."); process.exitCode = 1; });
