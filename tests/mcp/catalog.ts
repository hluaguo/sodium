/** Discover canonical public demo interactions, then record them over Sodium MCP. */
import { spawn } from "node:child_process"
import { mkdir, writeFile } from "node:fs/promises"
import type { AddressInfo } from "node:net"
import { chromium } from "playwright-core"
import { preview } from "vite"
import { components } from "../../sodium/registry/registry.ts"

const out = "tests/results/mcp-catalog"
await mkdir(out, { recursive: true })
const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
const selected = new Set(process.argv.slice(2))
const items = components.filter((item) => !selected.size || selected.has(item.name))

type Step = { ref: string; action: string; args?: unknown[] }
type Target = { by: "css"; value: string }
type Entry = {
  name: string
  category: string
  path: string
  steps: Step[]
  controls: string
  first: Target | null
}
const manifest: Entry[] = []
try {
  if (!items.length) throw new Error("No matching components")
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
    headless: true,
  })
  try {
    const queue = [...items]
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
        try {
          for (let item; (item = queue.shift());) {
            const path = `/${item.block ? "blocks" : "components"}/${item.name}`
            await page.goto(base + path, { waitUntil: "domcontentloaded" })
            const stage = page.locator(".stage-demo")
            await stage.locator("[data-slot]").first().waitFor({ state: "attached" })
            const steps = JSON.parse(await page.locator("#agent-steps").inputValue()) as Step[]
            const controls = await stage.ariaSnapshot()
            const first = await stage.evaluate((el): Target | null => {
              const selectors = [
                'button:not([disabled]):not([aria-disabled="true"])',
                '[role="button"]:not([aria-disabled="true"])',
                '[role="slider"]',
                'input:not([disabled]):not([type="hidden"])',
                "a[href]",
                '[tabindex="0"]',
              ]
              for (const selector of selectors) {
                const match = [...el.querySelectorAll(selector)].find((node) => {
                  const r = node.getBoundingClientRect()
                  return r.width && r.height && getComputedStyle(node).visibility !== "hidden"
                })
                if (!match) continue
                // A stage-scoped exact selector also works for duplicate or unnamed targets.
                let node = match
                const parts: string[] = []
                while (node !== el) {
                  const parent = node.parentElement!
                  parts.unshift(`${node.localName}:nth-child(${[...parent.children].indexOf(node) + 1})`)
                  node = parent
                }
                return { by: "css", value: ".stage-demo > " + parts.join(" > ") }
              }
              return null
            })
            manifest.push({ name: item.name, category: item.category, path, steps, controls, first })
          }
        } finally {
          await page.close()
        }
      }),
    )
  } finally {
    await browser.close()
  }
  const file = `${out}/manifest.json`
  await writeFile(file, JSON.stringify(manifest, null, 2))
  console.log(`Discovered ${manifest.length} canonical demos. Recording normal and reduced motion.`)
  await new Promise<void>((resolve, reject) => {
    const process = spawn("uv", ["run", "--script", "tests/mcp/catalog.py", base, file, out], { stdio: "inherit" })
    process.on("error", reject)
    process.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`Catalog audit exited with ${code}`))))
  })
} finally {
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}
