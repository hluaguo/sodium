/**
 * The browser session every tool shares: one headless browser, one current page and its context,
 * network rules, console log and retained captures. Tool calls run one at a time (see tools/define.ts).
 */
import type { Browser, Page } from "playwright-core"
import { CaptureStore } from "../capture/store.ts"
import { ToolError } from "../util/errors.ts"
import { ConsoleLog } from "./console.ts"
import { launchBrowser } from "./launch.ts"

export type PageOptions = {
  width: number
  height: number
  reducedMotion: boolean
  theme?: "light" | "dark"
}

export class NetworkRules {
  offline = false
  blocked: string[] = []
  blockedRequests: string[] = []
  blockedCount = 0

  record(url: string) {
    this.blockedCount++
    this.blockedRequests = [...this.blockedRequests.slice(-19), url]
  }

  report() {
    return {
      offline: this.offline,
      blocked: this.blocked,
      blockedCount: this.blockedCount,
      blockedRequests: this.blockedRequests,
    }
  }
}

export class Session {
  #browser: Browser | null = null
  #page: Page | null = null
  console = new ConsoleLog()
  network = new NetworkRules()
  readonly captures = new CaptureStore()

  async #connect(): Promise<Browser> {
    if (this.#browser?.isConnected()) return this.#browser
    await this.close()
    this.#browser = await launchBrowser()
    return this.#browser
  }

  /** Open `url` in a new context, then replace the current page with it. */
  async openFresh(url: string, options: PageOptions, prepare: (page: Page) => Promise<void>): Promise<Page> {
    const browser = await this.#connect()
    // Clipboard access lets sodium_evaluate confirm what a copy action wrote.
    const context = await browser.newContext({
      viewport: { width: options.width, height: options.height },
      ...(options.theme ? { colorScheme: options.theme } : {}),
      reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
      permissions: ["clipboard-read", "clipboard-write"],
    })
    const consoleLog = new ConsoleLog()
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(4000)
      consoleLog.attach(page)
      await page.goto(url, { waitUntil: "load", timeout: 20000 })
      await prepare(page)
      await this.#page?.context().close()
      this.#page = page
      this.console = consoleLog
      this.network = new NetworkRules()
      this.captures.latest = null
      return page
    } catch (error) {
      await context.close()
      throw error
    }
  }

  current(): Page {
    if (!this.#page || this.#page.isClosed()) throw new ToolError("Open the development page with sodium_open first.")
    return this.#page
  }

  async close() {
    const browser = this.#browser
    this.#browser = this.#page = null
    this.captures.clear()
    this.network = new NetworkRules()
    await browser?.close().catch(() => {})
  }
}
