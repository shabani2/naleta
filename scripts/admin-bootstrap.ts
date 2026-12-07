/**
 * Bootstrap administrateur initial — idempotent.
 * Lit BOOTSTRAP_ADMIN_EMAIL et BOOTSTRAP_ADMIN_PASSWORD dans l'environnement.
 * Ne modifie jamais un compte existant ; refuse les mots de passe faibles.
 * Usage : pnpm admin:bootstrap
 */
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { hashPassword } from "../src/lib/password.js";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "../src/lib/password-policy.js";
import { normalizeEmail } from "../src/lib/slug.js";
import { audit } from "../src/lib/audit.js";

const prisma = new PrismaClient({
  adapter: new PrismaPg(new Pool({ connectionString: process.env["DATABASE_URL"] })),
});

async function main(): Promise<void> {
  if (process.argv.includes("--staging")) {
    const target = new URL(process.env["DATABASE_URL"] ?? "");
    if (target.pathname !== "/naleta_staging" || decodeURIComponent(target.username) !== "naleta_staging" || !target.hostname.endsWith(".neon.tech") || target.searchParams.get("sslmode") !== "require") {
      throw new Error("Base staging attendue. Vérifiez le fichier .env.staging.local.");
    }
  }
  const email = normalizeEmail(
    process.env["BOOTSTRAP_ADMIN_EMAIL"] ?? "",
  );
  const password = process.env["BOOTSTRAP_ADMIN_PASSWORD"] ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Email invalide : renseignez BOOTSTRAP_ADMIN_EMAIL.");
  }
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    throw new Error("Mot de passe refusé : 8 à 128 caractères, sans valeur par défaut.");
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Compte existant conservé : mot de passe inchangé.");
    return;
  }
  const displayName = email.split("@")[0] ?? "Admin";
  await prisma.$transaction(async (tx) => {
  const user = await tx.user.create({
    data: {
      id: randomUUID(),
      email,
      displayName,
      passwordHash: await hashPassword(password),
      role: "ADMIN",
      isActive: true,
      mustChangePassword: true,
    },
  });
  await audit(tx, { action: "user.created", entityType: "User", entityId: user.id, metadata: { role: "ADMIN" } });
  });
  console.log("Administrateur créé. Changement du mot de passe requis à la connexion.");
}

main()
  .catch(() => {
    console.error("Bootstrap impossible. Vérifiez la configuration et les limites du secret.");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
