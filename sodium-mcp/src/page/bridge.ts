/** The optional ui-sdk agent bridge: window.sodiumAgent's snapshot, act and query. */
import type { Page } from "playwright-core"
import { deepEqual, isRecord } from "../util/json.ts"
import { readState, type BridgeEntry, type PageState } from "./scripts.ts"

export type SnapshotMode = "auto" | "summary" | "full" | "none"
export type Step = { ref: string; action: string; args: unknown[] }

const ARIA_SUMMARY_LENGTH = 2400
const AUTO_SUMMARY_ABOVE = 15

/** The page's bridge components, summarized on large pages, or its accessibility tree without a bridge. */
export async function pageSnapshot(page: Page, mode: SnapshotMode = "full"): Promise<Record<string, unknown>> {
  if (mode === "none") return { url: page.url() }
  const view: Record<string, unknown> = { ...(await readState(page)) }
  const entries = view.components as BridgeEntry[] | null
  if (entries === null) {
    let tree = await page.ariaSnapshot()
    if (mode !== "full" && tree.length > ARIA_SUMMARY_LENGTH) {
      const prefix = tree.slice(0, ARIA_SUMMARY_LENGTH - 1)
      const cut = prefix.lastIndexOf("\n")
      tree = (cut >= 0 ? prefix.slice(0, cut) : prefix) + "…"
      view.ariaTruncated = true
    }
    view.ariaSnapshot = tree
  } else if (mode === "summary" || (mode === "auto" && entries.length > AUTO_SUMMARY_ABOVE)) {
    delete view.components
    const byKind: Record<string, number> = {}
    for (const entry of entries) {
      const kind = String(entry.component ?? "unknown")
      byKind[kind] = (byKind[kind] ?? 0) + 1
    }
    Object.assign(view, {
      componentCount: entries.length,
      byKind,
      sample: entries
        .slice(0, 8)
        .map((entry) =>
          Object.fromEntries(
            (["ref", "component", "label"] as const).filter((key) => key in entry).map((key) => [key, entry[key]]),
          ),
        ),
      hint: "Use sodium_query for matching controls and their actions.",
    })
  }
  return view
}

/** Added entries, removed refs and changed fields between two bridge snapshots. */
export function stateDelta(before: PageState, after: PageState) {
  const previous = new Map((before.components ?? []).map((entry) => [entry.ref, entry]))
  const current = new Map((after.components ?? []).map((entry) => [entry.ref, entry]))
  const added: BridgeEntry[] = []
  const changed: Record<string, unknown>[] = []
  for (const [ref, entry] of current) {
    const old = previous.get(ref)
    if (!old) {
      added.push(entry)
    } else if (!deepEqual(old, entry)) {
      const fields: Record<string, unknown> = Object.fromEntries(
        Object.entries(entry).filter(([key, value]) => !(key in old) || !deepEqual(old[key], value)),
      )
      const removedFields = Object.keys(old).filter((key) => !(key in entry))
      if (removedFields.length) fields.removedFields = removedFields
      changed.push({ ref, ...fields })
    }
  }
  const removed = [...previous.keys()].filter((ref) => !current.has(ref))
  const delta: Record<string, unknown> = {}
  if (added.length) delta.added = added
  if (removed.length) delta.removed = removed
  if (changed.length) delta.changed = changed
  return Object.keys(delta).length ? delta : null
}

export function componentCount(state: PageState) {
  return state.components === null ? null : state.components.length
}

export function hasBridge(page: Page, method: "act" | "query") {
  return page.evaluate((name) => typeof window.sodiumAgent?.[name] === "function", method)
}

export function bridgeAct(page: Page, steps: Step[]): Promise<unknown> {
  return page.evaluate((list) => {
    if (!window.sodiumAgent?.act) throw Error("This page has no window.sodiumAgent bridge")
    return window.sodiumAgent.act({ steps: list }, { signal: AbortSignal.timeout(10000) })
  }, steps)
}

export function bridgeQuery(page: Page, query: Record<string, unknown>): Promise<unknown> {
  return page.evaluate((q) => window.sodiumAgent!.query!(q, { signal: AbortSignal.timeout(10000) }), query)
}

/** A bridge or sequence result failed when it says `ok: false`. */
export function failedOutcome(outcome: unknown) {
  return isRecord(outcome) && outcome.ok === false
}

/** Drop empty bridge lists and keep values only for components the steps named. */
export function tidyAct(outcome: unknown): unknown {
  if (!isRecord(outcome)) return outcome
  const steps = outcome.steps
  if (Array.isArray(steps) && steps.every((step) => isRecord(step) && "kind" in step)) {
    return {
      ...outcome,
      steps: steps.map((step: Record<string, unknown>) => {
        const row = Object.fromEntries(
          Object.entries(step).filter(
            ([key, value]) => !(key === "delayMs" && value === 0) && !(key === "result" && value === null),
          ),
        )
        if ("result" in row) row.result = tidyAct(row.result)
        return row
      }),
    }
  }
  const tidy: Record<string, unknown> = Object.fromEntries(
    Object.entries(outcome).filter(([, value]) => !(Array.isArray(value) && value.length === 0)),
  )
  if (isRecord(tidy.values)) {
    const acted = new Set(
      (Array.isArray(tidy.steps) ? tidy.steps : []).map((step) => (isRecord(step) ? step.ref : undefined)),
    )
    const values = Object.fromEntries(Object.entries(tidy.values).filter(([key]) => acted.has(key.split(" ", 1)[0])))
    if (Object.keys(values).length) tidy.values = values
    else delete tidy.values
  }
  return tidy
}
