import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getEnv, resetEnvCache } from "@/lib/env";

beforeEach(() => {
  vi.stubEnv("APP_ENV", "test");
  vi.stubEnv("DATABASE_URL", "postgresql://localhost/naleta_test");
  vi.stubEnv("AUTH_SECRET", "unit-only-secret-for-naleta");
  vi.stubEnv("STORAGE_DRIVER", "local");
  vi.stubEnv("MAIL_ENABLED", "true");
  vi.stubEnv("MAIL_SMTP_USER", "info@example.test");
  vi.stubEnv("MAIL_SMTP_PASSWORD", "not-a-real-password");
  vi.stubEnv("MAIL_REPLY_TO", "equipe@example.test");
  vi.stubEnv("MAIL_ADMIN_TO", "equipe@example.test");
  vi.stubEnv("MAIL_TEST_RECIPIENT", undefined);
  vi.stubEnv("MAIL_RECIPIENT_OVERRIDE", undefined);
  resetEnvCache();
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetEnvCache();
});

describe("redirection des e-mails", () => {
  it("accepte l’ancien nom en préproduction", () => {
    vi.stubEnv("MAIL_TEST_RECIPIENT", "ancienne@example.test");
    expect(getEnv().MAIL_RECIPIENT_OVERRIDE).toBe("ancienne@example.test");
  });

  it("donne priorité au nouveau nom", () => {
    vi.stubEnv("MAIL_TEST_RECIPIENT", "ancienne@example.test");
    vi.stubEnv("MAIL_RECIPIENT_OVERRIDE", "nouvelle@example.test");
    expect(getEnv().MAIL_RECIPIENT_OVERRIDE).toBe("nouvelle@example.test");
  });

  it("refuse les envois hors production si aucune redirection n’est configurée", () => {
    expect(() => getEnv()).toThrow("MAIL_RECIPIENT_OVERRIDE requis hors production");
  });

  it("ignore les deux noms en production", () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("MAIL_RECIPIENT_OVERRIDE", "nouvelle@example.test");
    vi.stubEnv("MAIL_TEST_RECIPIENT", "ancienne@example.test");
    expect(getEnv().MAIL_RECIPIENT_OVERRIDE).toBeUndefined();
  });
});
