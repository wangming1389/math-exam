import { defineConfig, devices } from "@playwright/test";
import {
  TEST_BASE_URL,
  TEST_PORT,
  TEST_DATABASE_URL,
  TEST_HEADERS,
  TEST_SCHEMA,
  TEST_ADMIN_USERNAME,
  TEST_ADMIN_PASSWORD,
} from "./tests/support/environment";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: process.env.CI === "true" ? [["github"], ["list"]] : "list",
  globalSetup: "./tests/support/global-setup.ts",
  use: {
    baseURL: TEST_BASE_URL,
    extraHTTPHeaders: TEST_HEADERS,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec next dev --hostname 127.0.0.1 --port ${TEST_PORT}`,
    url: `${TEST_BASE_URL}/robots.txt`,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: TEST_DATABASE_URL!,
      ADMIN_USERNAME: TEST_ADMIN_USERNAME,
      ADMIN_PASSWORD: TEST_ADMIN_PASSWORD,
      VERCEL: "1",
      HOC_TOAN_TEST_BUILD: "1",
      HOC_TOAN_TEST_SCHEMA: TEST_SCHEMA,
    },
    timeout: 120000,
  },
});
