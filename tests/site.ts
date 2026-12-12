import type { AddressInfo } from "node:net"
import { chromium } from "playwright-core"
import { preview } from "vite"
import { findChrome } from "../sodium-mcp/src/browser/launch.ts"

export const siteUrl = "http://127.0.0.1:4173"

export async function serveSite() {
  const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
  return {
    base: `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`,
    close: () => new Promise<void>((resolve) => server.httpServer.close(() => resolve())),
  }
}

export const launchChrome = () => chromium.launch({ executablePath: findChrome(), headless: true })
