import { randomUUID } from "node:crypto";
import { db } from "../src/lib/db";
import { hashKey } from "../src/features/media/validation";
import { hashPassword } from "../src/lib/password";

async function main() {
  const url = new URL(process.env["DATABASE_URL"] ?? "");
  if (!/^naleta_test(?:_|$)/.test(url.pathname.slice(1))) throw new Error("Fixtures réservées à une base naleta_test.");
  await db.loginAttempt.deleteMany({ where: { key: hashKey("contrib|unknown") } });
  for (const role of ["ADMIN", "EDITOR"] as const) {
    const email = process.env[`E2E_${role}_EMAIL`]; const password = process.env[`E2E_${role}_PASSWORD`];
    if (!email || !password) throw new Error("Comptes de test non configurés.");
    const data = { displayName: `Démo ${role}`, role, isActive: true, passwordHash: await hashPassword(password) };
    await db.user.upsert({ where: { email }, create: { id: randomUUID(), email, ...data }, update: data });
  }
  await db.category.upsert({ where: { slug: "demo-recette" }, create: { id: randomUUID(), slug: "demo-recette", name: "Démo recette", isActive: true }, update: { isActive: true } });
  console.log("Fixtures de recette prêtes sur la base isolée.");
}
main().finally(() => db.$disconnect());
