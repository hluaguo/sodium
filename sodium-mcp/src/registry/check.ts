import type { Page } from "playwright-core"
import { readState, type BridgeEntry } from "../page/scripts.ts"
import { ToolError } from "../util/errors.ts"
import type { BridgeContract, Framework, RegistryClient } from "./client.ts"

export function missingTargets(entries: BridgeEntry[], targets: Record<string, string[]>) {
  return Object.entries(targets).flatMap(([component, actions]) => {
    const matches = entries.filter((entry) => entry.component === component)
    const missing = actions.filter(
      (action) => !matches.some((entry) => Array.isArray(entry.actions) && entry.actions.includes(action)),
    )
    if (matches.length && !missing.length) return []
    return [{ issue: matches.length ? "bridge-actions-missing" : "bridge-target-missing", component, missing }]
  })
}

export function instanceActions(entry: BridgeEntry, contract: BridgeContract) {
  if (contract.group && !(contract.group.field in entry) && "value" in entry) return contract.group.actions
  return contract.instance ?? []
}

export async function checkBridge(
  page: Page,
  registry: RegistryClient,
  framework: Framework,
  composition?: string,
  scope?: string,
) {
  if (composition && scope) {
    const item = await registry.item(framework, composition)
    const contract = item?.meta?.contract
    if (!contract) throw new ToolError(`No bridge contract for ${composition}.`)
    const targets = { ...contract.composition, ...(contract.instance ? { [composition]: contract.instance } : {}) }
    if (!Object.keys(targets).length) throw new ToolError(`${composition} has no required bridge targets.`)
    const scoped = await page.evaluate((selector) => {
      const roots = document.querySelectorAll(selector)
      if (roots.length !== 1 || !window.sodiumAgent || !window.sodiumElementOf) return null
      return window.sodiumAgent.snapshot().filter((entry) => {
        const element = typeof entry.ref === "string" ? window.sodiumElementOf!(entry.ref) : null
        return element && roots[0].contains(element)
      }) as BridgeEntry[]
    }, scope)
    if (!scoped) throw new ToolError("Select exactly one root and expose sodiumAgent and sodiumElementOf.")
    return {
      url: page.url(),
      framework,
      composition,
      scope,
      componentCount: scoped.length,
      targets,
      findings: missingTargets(scoped, targets),
    }
  }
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
    const contract = item?.meta?.contract
    const expected = (entry: BridgeEntry) =>
      contract ? instanceActions(entry, contract) : (item?.meta?.agent?.actions ?? [])
    checked[kind] = { count: entries.length, actions: [...new Set(entries.flatMap(expected))] }
    for (const entry of entries) {
      if (entry.disabled === true) continue
      const live = Array.isArray(entry.actions) ? (entry.actions as string[]) : []
      const missing = expected(entry).filter((action) => !live.includes(action))
      if (missing.length) {
        findings.push({
          issue: "bridge-actions-missing",
          component: kind,
          ref: entry.ref,
          label: entry.label,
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
