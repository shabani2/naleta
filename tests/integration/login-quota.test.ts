import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { releaseLoginAttempt, reserveLoginAttempt } from "@/lib/login-quota";

const describeDb = process.env["TEST_DATABASE_URL"] ? describe : describe.skip;

describeDb("quotas de connexion", () => {
  it("réserve au plus dix tentatives concurrentes et ne libère que la réservation réussie", async () => {
    const email = `${randomUUID()}@example.test`;
    const slots = (await Promise.all(Array.from({ length: 14 }, () => reserveLoginAttempt(email, null))))
      .filter((attempt) => attempt !== null);
    try {
      expect(slots).toHaveLength(10);
      const first = slots[0];
      if (!first) throw new Error("Aucune réservation");
      await releaseLoginAttempt(first);
      const last = await reserveLoginAttempt(email, null);
      expect(last).not.toBeNull();
      if (last) slots.push(last);
      await expect(reserveLoginAttempt(email, null)).resolves.toBeNull();
    } finally {
      await db.loginAttempt.deleteMany({ where: { id: { in: slots.flat() } } });
    }
  });
});
