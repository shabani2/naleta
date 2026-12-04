import { defineConfig, devices } from "@playwright/test";

const APP_URL = process.env["APP_URL"] ?? "http://localhost:3101";

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results/e2e",
  fullyParallel: false,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  retries: process.env["CI"] ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: APP_URL,
    channel: process.env["PLAYWRIGHT_CHANNEL"] === "msedge" ? "msedge" : undefined,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env["PLAYWRIGHT_NO_SERVER"]
    ? undefined
    : {
        command: "pnpm dev --port 3101",
        url: APP_URL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
