import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    projects: [
      { test: { name: "storage", include: ["tests/storage/**/*.test.ts"], environment:"node", testTimeout:60000, hookTimeout:60000, setupFiles:["./tests/integration/setup.ts"] } },
      {
        test: {
        name: "unit",
        setupFiles: ["./tests/unit/setup.ts"],
        include: ["tests/unit/**/*.test.ts"],
        environment: "node",
        },
      },
      {
        test: {
        name: "integration",
        include: ["tests/integration/**/*.test.ts"],
        exclude: ["tests/integration/admin.test.ts"],
        environment: "node",
        testTimeout: 60_000,
        hookTimeout: 60_000,
        setupFiles: ["./tests/integration/setup.ts"],
        },
      },
      {
        test: {
          name: "administration",
          include: ["tests/integration/admin.test.ts"],
          environment: "node",
          testTimeout: 60_000,
          hookTimeout: 60_000,
          setupFiles: ["./tests/integration/setup.ts"],
        },
      },
    ],
  },
});
