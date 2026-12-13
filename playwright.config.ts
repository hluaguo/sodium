import { defineConfig } from "@playwright/test"
import { existsSync } from "node:fs"
import { findChrome } from "./sodium-mcp/src/browser/launch.ts"
import { parityUrl } from "./sodium/tests/parity/serve.ts"
import { siteUrl } from "./tests/site.ts"

const reuseExistingServer = !process.env.CI && !process.env.SODIUM_BROWSER_PLAN

export default defineConfig({
  testMatch: "**/*.spec.ts",
  outputDir: "tests/results/playwright",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  failOnFlakyTests: !!process.env.CI,
  workers: process.env.CI ? 3 : undefined,
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["blob", { outputDir: "tests/results/blob" }]] : [["list"]],
  use: { baseURL: siteUrl, trace: "on-first-retry", launchOptions: { executablePath: findChrome() } },
  webServer: [
    ...(existsSync(new URL("dist/index.html", import.meta.url))
      ? [
          {
            command: `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${new URL(siteUrl).port} --strictPort`,
            url: siteUrl,
            reuseExistingServer,
          },
        ]
      : []),
    { command: "node sodium/tests/parity/serve.ts", port: Number(new URL(parityUrl).port), reuseExistingServer },
  ],
  projects: [
    { name: "mcp", testDir: "tests/mcp", timeout: 120_000 },
    { name: "motion", testDir: "tests/motion" },
    { name: "playgrounds", testDir: "tests/playgrounds" },
    { name: "parity", testDir: "sodium/tests/parity", use: { baseURL: parityUrl } },
  ],
})
