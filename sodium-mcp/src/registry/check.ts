/**
 * Compare the live ui-sdk bridge on the open page with what Sodium's registry says each component
 * exposes. A restyled or rewired copy that dropped an action shows up as a finding.
 */
import type { Page } from "playwright-core"
import { readState, type BridgeEntry } from "../page/scripts.ts"
import { ToolError } from "../util/errors.ts"
import type { Framework, RegistryClient } from "./client.ts"

export async function checkBridge(page: Page, registry: RegistryClient, framework: Framework) {
  const { url, components } = await readState(page)
  if (components === null) {
    throw new ToolError(
      "This page has no window.sodiumAgent bridge. Expose your ui-sdk agent as window.sodiumAgent in development to check it.",
    )
  }
  const byKind = new Map<string, BridgeEntry[]>()
  for (const entry of components) {
    const kind = String(entry.component ?? "unknown")
    byKind.set(kind, [...(byKind.get(kind) ?? []), entry])
  }
  const known = new Set((await registry.index(framework)).map((item) => item.name))
  const checked: Record<string, { count: number; actions: string[] }> = {}
  const notInRegistry: string[] = []
  const findings: Record<string, unknown>[] = []
  for (const [kind, entries] of byKind) {
    if (!known.has(kind)) {
      notInRegistry.push(kind)
      continue
    }
    const item = await registry.item(framework, kind)
    const expected = item?.meta?.agent?.actions ?? []
    checked[kind] = { count: entries.length, actions: expected }
    for (const entry of entries) {
      // A disabled control offers no actions until it is enabled again.
      if (entry.disabled === true) continue
      const live = Array.isArray(entry.actions) ? (entry.actions as string[]) : []
      const missing = expected.filter((action) => !live.includes(action))
      if (missing.length) {
        findings.push({
          issue: "bridge-actions-missing",
          component: kind,
          ref: entry.ref,
          label: entry.label ?? null,
          missing,
        })
      }
    }
  }
  return {
    url,
    framework,
    componentCount: components.length,
    checked,
    ...(notInRegistry.length ? { notInRegistry } : {}),
    findings,
  }
}
