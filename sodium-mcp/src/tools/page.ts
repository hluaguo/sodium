/** Page lifecycle and environment: open, network rules and evaluation. */
import { z } from "zod"
import type { Route } from "playwright-core"
import { pageSnapshot } from "../page/bridge.ts"
import { applyTheme, currentUrl, scrollPage, waitForRender } from "../page/scripts.ts"
import { conciseError, ToolError } from "../util/errors.ts"
import { defineTool } from "./define.ts"

export const open = defineTool({
  name: "sodium_open",
  title: "Open page",
  description:
    "Open an HTTP(S) page in a fresh browser context. Set theme and scroll_y before inspection. Reports browser capabilities and optional ui-sdk methods, refs and actions.\n" +
    "fresh=false keeps the current context's storage, cookies and sodium_network rules, and reloads when the URL is unchanged.",
  input: z.object({
    url: z.string(),
    width: z.number().int().min(320).max(1920).default(1280),
    height: z.number().int().min(240).max(1200).default(800),
    reduced_motion: z.boolean().default(false),
    theme: z.enum(["light", "dark"]).optional(),
    scroll_y: z.number().int().min(0).default(0),
    snapshot: z.enum(["auto", "summary", "full", "none"]).default("auto"),
    fresh: z.boolean().default(true),
  }),
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async run(args, { session }) {
    let protocol: string
    try {
      protocol = new URL(args.url).protocol
    } catch {
      protocol = ""
    }
    if (protocol !== "http:" && protocol !== "https:") throw new ToolError("Provide an http or https development URL.")
    if (!args.fresh) {
      const page = session.current()
      await page.mouse.move(-1, -1)
      await page.setViewportSize({ width: args.width, height: args.height })
      await page.emulateMedia({
        reducedMotion: args.reduced_motion ? "reduce" : "no-preference",
        ...(args.theme ? { colorScheme: args.theme } : {}),
      })
      if (args.url === (await currentUrl(page))) await page.reload({ waitUntil: "load", timeout: 20000 })
      else await page.goto(args.url, { waitUntil: "load", timeout: 20000 })
      await waitForRender(page)
      await applyTheme(page, args.theme)
      if (args.scroll_y) await scrollPage(page, args.scroll_y)
      session.captures.latest = null
      return { value: await pageSnapshot(page, args.snapshot, true) }
    }
    const page = await session.openFresh(
      args.url,
      { width: args.width, height: args.height, reducedMotion: args.reduced_motion, theme: args.theme },
      async (page) => {
        await page.mouse.move(-1, -1)
        await waitForRender(page)
        await applyTheme(page, args.theme)
        if (args.scroll_y) await scrollPage(page, args.scroll_y)
      },
    )
    return { value: await pageSnapshot(page, args.snapshot, true) }
  },
})

export const network = defineTool({
  name: "sodium_network",
  title: "Simulate network failures",
  description:
    'Simulate failures for error and offline states. offline cuts the page\'s network; block fails requests whose URL matches a glob such as "**/*.json" or "**/api/**". ' +
    "Rules last until clear or the next fresh sodium_open.\nCall with no arguments to read the rules and the latest blocked URLs.",
  input: z.object({
    offline: z.boolean().optional(),
    block: z.array(z.string().min(1)).optional(),
    clear: z.boolean().default(false),
  }),
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  async run(args, { session }) {
    const context = session.current().context()
    if (args.clear) {
      await context.unrouteAll({ behavior: "ignoreErrors" })
      await context.setOffline(false)
      session.network.offline = false
      session.network.blocked = []
      session.network.blockedRequests = []
      session.network.blockedCount = 0
    }
    if (args.offline !== undefined) {
      await context.setOffline(args.offline)
      session.network.offline = args.offline
    }
    const rules = session.network
    const fail = async (route: Route) => {
      rules.record(route.request().url())
      await route.abort("failed")
    }
    for (const pattern of args.block ?? []) {
      if (rules.blocked.includes(pattern)) continue
      await context.route(pattern, fail)
      rules.blocked.push(pattern)
    }
    return { value: rules.report() }
  },
})

const MAX_VALUE_LENGTH = 20000

export const evaluate = defineTool({
  name: "sodium_evaluate",
  title: "Read page state",
  description:
    "Read page state the screenshot can't show: run a JavaScript expression or function in the open page and return its JSON value, " +
    'e.g. "location.search", "localStorage.getItem(\'theme\')" or "() => navigator.clipboard.readText()".\n' +
    "Promises are awaited. Drive input with sodium_capture or sodium_act so the trace records it.",
  input: z.object({ expression: z.string().min(1).max(4000) }),
  annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
  async run(args, { session }) {
    const page = session.current()
    let value: unknown
    try {
      // Like Playwright's own string evaluation: an expression, or a function source that is then called.
      value = await page.evaluate((source) => {
        // oxlint-disable-next-line no-eval -- the agent's expression, evaluated in the page's global scope
        const result: unknown = globalThis.eval(source)
        return typeof result === "function" ? (result as () => unknown)() : result
      }, args.expression)
    } catch (error) {
      return { value: { error: conciseError(error) }, failed: true }
    }
    const text = JSON.stringify(value === undefined ? null : value, (_, item) =>
      typeof item === "bigint" ? item.toString() : item,
    )
    if (text.length > MAX_VALUE_LENGTH) {
      return { value: { value: text.slice(0, MAX_VALUE_LENGTH), truncated: true, length: text.length } }
    }
    return { value: { value: JSON.parse(text) } }
  },
})
