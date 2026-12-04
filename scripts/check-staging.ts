import { existsSync } from "node:fs";
import { assertStagingConfig } from "../src/lib/staging-config";
if (existsSync(".vercel/.env.preview.local")) process.loadEnvFile(".vercel/.env.preview.local");
try { assertStagingConfig(process.env); console.log("Configuration isolée de staging vérifiée."); }
catch { console.error("Configuration de staging refusée. Vérifiez les URL et les secrets de l’environnement staging."); process.exitCode = 1; }
