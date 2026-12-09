/**
 * Discover canonical public demo interactions, then record them in both motion modes over Sodium MCP.
 *
 * The findings are diagnostic, not automatic design verdicts. A static demo can legitimately have no
 * animation; measured accordion heights are allowed in normal motion. Review the saved filmstrips and
 * reports before editing.
 */
import { mkdir, writeFile } from "node:fs/promises"
import type { AddressInfo } from "node:net"
import { chromium } from "playwright-core"
import { preview } from "vite"
import { components } from "../../sodium/registry/registry.ts"
import { connect, jpegBytes } from "../../sodium-mcp/tests/harness.ts"

const out = "tests/results/mcp-catalog"
const STAGE = { by: "css", value: ".stage-demo" } as const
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
  await record(manifest)
} finally {
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}

type Action = Record<string, unknown>

/** The representative interaction for a demo, and the region to film (the viewport when undefined). */
function plan(item: Entry): [Action, Target | undefined] {
  if (item.name === "hold-to-confirm") return [{ kind: "click", target: item.first, hold_ms: 1200 }, STAGE]
  if (item.name === "tooltip" || item.name === "hover-card") {
    return [
      {
        kind: "sequence",
        steps: [
          { action: { kind: "hover", target: item.first } },
          { delay_ms: 950, action: { kind: "move", x: 0, y: 0 } },
        ],
      },
      undefined,
    ]
  }
  const { steps } = item
  if (steps.length) {
    if (steps.length === 1 && steps[0].action === "setOpen" && JSON.stringify(steps[0].args) === "[true]") {
      return [
        {
          kind: "sequence",
          steps: [{ action: { kind: "act", steps } }, { delay_ms: 400, action: { kind: "key", key: "Escape" } }],
        },
        undefined,
      ]
    }
    return [{ kind: "act", steps }, ["Overlay", "Choice", "Navigation"].includes(item.category) ? undefined : STAGE]
  }
  if (item.first) return [{ kind: "hover", target: item.first }, STAGE]
  return [{ kind: "move", x: 0, y: 0 }, STAGE]
}

type Summary = { name: string; mode: string; ok: boolean; error?: string; findings?: unknown[]; [key: string]: unknown }

async function record(entries: Entry[]) {
  const queue = [false, true].flatMap((reduced) => entries.map((item) => ({ item, reduced })))
  const summary: Summary[] = []
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      const mcp = await connect()
      try {
        for (let job; (job = queue.shift());) {
          const { item, reduced } = job
          const mode = reduced ? "reduced" : "normal"
          const entry: Summary = { name: item.name, mode, ok: false }
          try {
            await mkdir(`${out}/${mode}`, { recursive: true })
            await mcp.call("sodium_open", { url: base + item.path, height: 900, width: 1280, reduced_motion: reduced })
            const [action, region] = plan(item)
            const [data, images] = await mcp.call("sodium_capture", {
              action,
              duration_ms: 450,
              frames: 7,
              wait_for_end: true,
              ...(region ? { region } : {}),
            })
            await writeFile(`${out}/${mode}/${item.name}.json`, JSON.stringify(data))
            await writeFile(`${out}/${mode}/${item.name}.jpg`, jpegBytes(images))
            Object.assign(entry, {
              ok: data.actionResult?.ok ?? true,
              action: action.kind,
              frames: data.recordedFrames,
              animations: data.animations?.length ?? 0,
              findings: data.findings,
            })
          } catch (error) {
            entry.error = error instanceof Error ? error.message : String(error)
          }
          summary.push(entry)
          console.log(`${mode}: ${item.name}: ${entry.ok ? "ok" : "ERROR"} (${entry.findings?.length ?? 0} findings)`)
        }
      } finally {
        await mcp.close()
      }
    }),
  )
  summary.sort((a, b) => a.mode.localeCompare(b.mode) || a.name.localeCompare(b.name))
  await writeFile(`${out}/summary.json`, JSON.stringify(summary, null, 2))
  const failed = summary.filter((entry) => !entry.ok)
  console.log(`${summary.length} captures, ${failed.length} errors; reports at ${out}`)
  if (failed.length) process.exitCode = 1
}
