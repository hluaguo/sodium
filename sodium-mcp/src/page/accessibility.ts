/** Role and accessible-name search over Chromium's computed accessibility tree. */
import type { Page } from "playwright-core"
import { roleRoot, type RoleTarget } from "./targets.ts"

const PAGE_SIZE = 50

type AXValue = { value?: string | number | boolean | null }
export type AXNode = {
  nodeId: string
  ignored?: boolean
  role?: AXValue
  name?: AXValue
  description?: AXValue
  value?: AXValue
  properties?: { name: string; value: AXValue }[]
  backendDOMNodeId?: number
}

export async function fullAccessibilityTree(page: Page): Promise<AXNode[]> {
  const cdp = await page.context().newCDPSession(page)
  try {
    const tree = (await cdp.send("Accessibility.getFullAXTree")) as { nodes: AXNode[] }
    return tree.nodes
  } finally {
    await cdp.detach().catch(() => {})
  }
}

export type QueryRow = { role: string; name: string; count: number; target: RoleTarget | null }

/**
 * Distinct role and name pairs, with a strict capture target when the pair is unique in scope.
 * Chromium includes internal layout nodes, so only pairs the role locator can resolve are returned.
 */
export async function queryAccessibility(
  page: Page,
  {
    role,
    name,
    exact,
    offset,
    scope,
  }: { role?: string; name?: string; exact: boolean; offset: number; scope?: string },
): Promise<{ matches: QueryRow[]; nextOffset: number | null }> {
  const root = await roleRoot(page, scope)
  const nodes = await fullAccessibilityTree(page)
  const pairs = new Set<string>()
  const rows: QueryRow[] = []
  let skipped = 0
  for (const node of nodes) {
    if (node.ignored) continue
    let ariaRole = String(node.role?.value ?? "")
    if (ariaRole === "image") ariaRole = "img"
    if (ariaRole !== ariaRole.toLowerCase() || !/[a-z]/.test(ariaRole)) continue
    if (role !== undefined && role !== ariaRole) continue
    const label = String(node.name?.value ?? "")
    if (name !== undefined) {
      const matches = exact ? label === name : label.toLowerCase().includes(name.toLowerCase())
      if (!matches) continue
    }
    const pair = JSON.stringify([ariaRole, label])
    if (pairs.has(pair)) continue
    pairs.add(pair)
    const count = await root
      .getByRole(ariaRole as Parameters<Page["getByRole"]>[0], { name: label, exact: true })
      .count()
    if (!count) continue
    if (skipped < offset) {
      skipped++
      continue
    }
    if (rows.length === PAGE_SIZE) return { matches: rows, nextOffset: offset + rows.length }
    let target: RoleTarget | null = null
    if (count === 1) {
      target = { by: "role", role: ariaRole, name: label }
      if (scope !== undefined) target.scope = scope
    }
    rows.push({ role: ariaRole, name: label, count, target })
  }
  return { matches: rows, nextOffset: null }
}
