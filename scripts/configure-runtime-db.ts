import { Client } from "pg";
import { existsSync } from "node:fs";
if (process.env["NALETA_LOAD_VERCEL_ENV"] === "true" && existsSync(".vercel/.env.preview.local")) process.loadEnvFile(".vercel/.env.preview.local");
async function main() {
  const runtime = process.env["DATABASE_URL"] ? new URL(process.env["DATABASE_URL"]) : null;
  const name = process.env["APP_DATABASE_USER"] || (runtime ? decodeURIComponent(runtime.username) : "");
  const password = process.env["APP_DATABASE_PASSWORD"] || (runtime ? decodeURIComponent(runtime.password) : "");
  if (!/^[a-z][a-z0-9_]{2,40}$/.test(name) || password.length < 24 || /CHANGE_ME/.test(password)) throw new Error("Rôle applicatif non configuré.");
  const client = new Client({ connectionString: process.env["DATABASE_URL_UNPOOLED"] || process.env["DATABASE_URL"] });
  await client.connect();
  try {
    await client.query("BEGIN");
    const owner = await client.query<{ current_user: string }>("SELECT current_user");
    if (owner.rows[0].current_user === name) throw new Error("Le rôle applicatif doit être distinct du propriétaire.");
    const privileged = await client.query("SELECT 1 FROM pg_roles r WHERE r.rolname=$1 AND (EXISTS (SELECT 1 FROM pg_auth_members m WHERE m.member=r.oid) OR EXISTS (SELECT 1 FROM pg_class c WHERE c.relowner=r.oid))", [name]);
    if (privileged.rowCount) throw new Error("Le rôle applicatif ne doit ni posséder de tables ni hériter de privilèges.");
    const existing = await client.query("SELECT 1 FROM pg_roles WHERE rolname=$1", [name]);
    const flags = await client.query("SELECT 1 FROM pg_roles WHERE rolname=$1 AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)", [name]);
    if (flags.rowCount) throw new Error("Rôle applicatif privilégié refusé.");
    const { rows } = await client.query<{ sql: string }>(`SELECT format('${existing.rowCount ? "ALTER" : "CREATE"} ROLE %I LOGIN PASSWORD %L', $1::text, $2::text) AS sql`, [name, password]);
    await client.query(rows[0].sql);
    // Nom allowlisté, secret exclusivement fourni comme paramètre ci-dessus.
    await client.query(`GRANT USAGE ON SCHEMA public TO "${name}"`);
    await client.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO "${name}"`);
    await client.query(`REVOKE UPDATE, DELETE, TRUNCATE ON "AuditEvent" FROM "${name}"`);
    await client.query(`REVOKE ALL ON "_prisma_migrations" FROM "${name}"`);
    await client.query("COMMIT");
    console.log("Rôle applicatif configuré. Audit limité à la lecture et à l’ajout.");
  } catch { await client.query("ROLLBACK"); throw new Error("Configuration du rôle applicatif impossible."); }
  finally { await client.end(); }
}
main().catch(() => { console.error("Configuration du rôle applicatif échouée. Vérifiez les secrets et les droits du job de migration."); process.exitCode = 1; });
