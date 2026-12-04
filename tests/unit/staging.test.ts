import { describe, it, expect } from "vitest";
import { assertStagingConfig } from "@/lib/staging-config";
import { assertStorageKey } from "@/features/media/storage";
import { remoteUploadSchema } from "@/features/media/remote-upload";
const env = {
  APP_ENV: "staging", STORAGE_DRIVER:"s3", STAGING_URL:"https://naleta-staging.vercel.app", APP_URL:"https://naleta-staging.vercel.app", AUTH_URL:"https://naleta-staging.vercel.app",
  DATABASE_URL:"postgresql://naleta_staging:secret@ep-test-pooler.eu-central-1.aws.neon.tech/naleta_staging?sslmode=require",
  DATABASE_URL_UNPOOLED:"postgresql://owner:secret@ep-test.eu-central-1.aws.neon.tech/naleta_staging?sslmode=require",
  S3_ENDPOINT:"https://account.r2.cloudflarestorage.com", S3_BUCKET:"naleta-staging", S3_PREFIX:"staging/", S3_ACCESS_KEY_ID:"test",S3_SECRET_ACCESS_KEY:"test",AUTH_SECRET:"test-only-long-auth-secret",
};
describe("isolation du staging", () => {
  it("accepte uniquement les connexions et ressources de staging", () => {
    expect(() => assertStagingConfig(env)).not.toThrow();
    for (const invalid of [{ APP_ENV:"production" }, { S3_BUCKET:"naleta-production" }, { S3_PREFIX:"production/" }, { DATABASE_URL:env.DATABASE_URL.replace("naleta_staging?", "naleta_prod?") }, { DATABASE_URL_UNPOOLED:env.DATABASE_URL }, { STAGING_URL:"https://autre.example" }]) expect(() => assertStagingConfig({ ...env, ...invalid })).toThrow();
  });
  it("refuse traversal, clés absolues et segments cachés", () => {
    for (const key of ["../secret", "/absolute", "year/../secret", "year//secret", "year\\file", "year/./file"]) expect(() => assertStorageKey(key)).toThrow();
    expect(assertStorageKey("2026/12/uuid.png")).toBe("2026/12/uuid.png");
  });
  it("autorise les secrets R2 non exportables uniquement après vérification des métadonnées", () => {
    const redacted = { ...env, S3_ACCESS_KEY_ID: undefined, S3_SECRET_ACCESS_KEY: undefined };
    expect(() => assertStagingConfig(redacted)).toThrow();
    expect(() => assertStagingConfig(redacted, true, true)).not.toThrow();
    expect(() => assertStagingConfig({ ...redacted, AUTH_SECRET: "[SENSITIVE]" }, true, true)).toThrow();
  });
  it("borne les métadonnées du téléversement direct", () => {
    expect(remoteUploadSchema.safeParse({ byteSize:5242880, mimeType:"image/png" }).success).toBe(true);
    for (const input of [{ byteSize:5242881,mimeType:"image/png" }, { byteSize:10,mimeType:"image/svg+xml" }, { byteSize:10,mimeType:"image/png",storageKey:"attacker" }]) expect(remoteUploadSchema.safeParse(input).success).toBe(false);
  });
});
