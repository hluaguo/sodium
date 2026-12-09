/** Framework-neutral helpers for JsonViewer: turn any JSON value into tree items. */

export type JsonKind = "object" | "array" | "string" | "number" | "boolean" | "null"

export type JsonNode = {
  /** Unique path, like `$.items[0].name`. Used as the tree item value. */
  value: string
  /** Property name or array index shown before the value. */
  label: string
  kind: JsonKind
  /** Display text for a leaf; empty for objects and arrays. */
  text: string
  /** Number of keys or items for objects and arrays. */
  count: number
  children?: JsonNode[]
}

const identifier = /^[A-Za-z_$][\w$]*$/

function childPath(parent: string, key: string | number) {
  if (typeof key === "number") return `${parent}[${key}]`
  return identifier.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`
}

function kindOf(value: unknown): JsonKind {
  if (value === null || value === undefined) return "null"
  if (Array.isArray(value)) return "array"
  if (typeof value === "object") return "object"
  if (typeof value === "string") return "string"
  if (typeof value === "number" || typeof value === "bigint") return "number"
  if (typeof value === "boolean") return "boolean"
  return "string"
}

function node(raw: unknown, label: string, path: string): JsonNode {
  const kind = kindOf(raw)
  if (kind === "array" || kind === "object") {
    const entries: [string | number, unknown][] =
      kind === "array" ? (raw as unknown[]).map((item, index) => [index, item]) : Object.entries(raw as object)
    return {
      value: path,
      label,
      kind,
      text: "",
      count: entries.length,
      children: entries.map(([key, item]) => node(item, String(key), childPath(path, key))),
    }
  }
  const text = kind === "string" ? JSON.stringify(raw) : kind === "null" ? "null" : String(raw)
  return { value: path, label, kind, text, count: 0 }
}

/** The rows of a JSON value. An object or array shows its entries at the top level. */
export function jsonNodes(data: unknown): JsonNode[] {
  const root = node(data, "", "$")
  return root.children ?? [root]
}

/** Branch values to open so everything above `depth` shows. Depth 1 opens the top-level entries. */
export function jsonExpandedToDepth(nodes: JsonNode[], depth: number): string[] {
  if (depth <= 0) return []
  return nodes.flatMap((item) => (item.children ? [item.value, ...jsonExpandedToDepth(item.children, depth - 1)] : []))
}

/** "3 keys", "1 item". */
export function jsonSummary(item: Pick<JsonNode, "kind" | "count">) {
  const noun = item.kind === "array" ? "item" : "key"
  return `${item.count} ${noun}${item.count === 1 ? "" : "s"}`
}

const colorValue = /^"(#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([^"]*\))"$/i

/** The CSS color a string leaf holds, for a swatch, or undefined. */
export function jsonColor(item: Pick<JsonNode, "kind" | "text">) {
  return item.kind === "string" ? colorValue.exec(item.text)?.[1] : undefined
}

/** Pretty-printed JSON for copying. */
export function jsonText(data: unknown) {
  return JSON.stringify(data, null, 2) ?? "null"
}
