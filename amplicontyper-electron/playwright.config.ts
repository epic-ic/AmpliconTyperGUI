import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 600_000,
  use: {
    screenshot: "only-on-failure"
  },
  retries: process.env.CI ? 2 : 1
});
