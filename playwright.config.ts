import { defineConfig } from "@playwright/test"
import { findChrome } from "./sodium-mcp/src/browser/launch.ts"
import { siteUrl } from "./tests/site.ts"

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  outputDir: "tests/results/playwright",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["blob", { outputDir: "tests/results/blob" }]] : [["list"]],
  use: { baseURL: siteUrl, launchOptions: { executablePath: findChrome() } },
  webServer: {
    command: `pnpm exec vite preview --host 127.0.0.1 --port ${new URL(siteUrl).port} --strictPort`,
    url: siteUrl,
    reuseExistingServer: !process.env.CI,
  },
  projects: [{ name: "mcp", testMatch: "mcp/**/*.spec.ts", timeout: 120_000 }],
})
