/** Errors a tool reports to the agent, as `{"error": ...}` with optional context. */
export class ToolError extends Error {
  readonly details: Record<string, unknown>

  constructor(message: string, details: Record<string, unknown> = {}) {
    super(message)
    this.name = "ToolError"
    this.details = details
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Keep Playwright's summary and the distinct reasons from its retry log. */
export function conciseError(error: unknown): string {
  const text = errorMessage(error)
  const at = text.indexOf("Call log:")
  const head = (at < 0 ? text : text.slice(0, at)).trim()
  const log = at < 0 ? "" : text.slice(at + "Call log:".length)
  const reasons: string[] = []
  for (const raw of log.split("\n")) {
    const line = raw.trim().replace(/^-+/, "").trim()
    if (
      /element (is|was) |intercepts pointer events|not attached|outside of the viewport/.test(line) &&
      !reasons.includes(line)
    ) {
      reasons.push(line)
    }
  }
  return reasons.length ? `${head} (${reasons.join("; ")})` : head
}

/** True when a navigation or closed page destroyed the JavaScript context an evaluation ran in. */
export function isContextLoss(error: unknown): boolean {
  const text = errorMessage(error)
  return /context was destroyed|navigation|Target (page, context or browser )?(has been )?closed/i.test(text)
}
