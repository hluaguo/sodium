/** Collects console errors and uncaught exceptions so every tool response can report new ones. */
import type { ConsoleMessage, Page } from "playwright-core"

const KEPT_MESSAGES = 5
const MESSAGE_LENGTH = 300

export type ConsoleReport = { errors: number; warnings: number; messages: string[] }

export class ConsoleLog {
  #errors = 0
  #warnings = 0
  #messages: string[] = []

  attach(page: Page) {
    page.on("console", (message) => this.#onConsole(message))
    page.on("pageerror", (error) => this.#record(`Uncaught ${error.name}: ${error.message}`))
  }

  #onConsole(message: ConsoleMessage) {
    const type = message.type()
    if (type === "warning") this.#warnings++
    if (type !== "error") return
    const { url, lineNumber } = message.location()
    // The browser requests the favicon on its own; a missing one says nothing about the page.
    if (/\/favicon\.ico(\?|$)/.test(url)) return
    const where = url ? ` (${url}${lineNumber ? `:${lineNumber + 1}` : ""})` : ""
    this.#record(message.text() + where)
  }

  #record(text: string) {
    this.#errors++
    const line = text.length > MESSAGE_LENGTH ? text.slice(0, MESSAGE_LENGTH - 1) + "…" : text
    this.#messages = [...this.#messages.slice(1 - KEPT_MESSAGES), line]
  }

  /** Errors and warnings since the previous call, or undefined when there were none. */
  take(): ConsoleReport | undefined {
    if (!this.#errors && !this.#warnings) return undefined
    const report = { errors: this.#errors, warnings: this.#warnings, messages: this.#messages }
    this.#errors = this.#warnings = 0
    this.#messages = []
    return report
  }
}
