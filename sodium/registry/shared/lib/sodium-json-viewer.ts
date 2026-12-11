export type JsonKind = "object" | "array" | "string" | "number" | "boolean" | "null"

export type JsonNode = {
  value: string
  label: string
  kind: JsonKind
  text: string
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

export function jsonNodes(data: unknown): JsonNode[] {
  const root = node(data, "", "$")
  return root.children ?? [root]
}

export function jsonExpandedToDepth(nodes: JsonNode[], depth: number): string[] {
  if (depth <= 0) return []
  return nodes.flatMap((item) => (item.children ? [item.value, ...jsonExpandedToDepth(item.children, depth - 1)] : []))
}

export function jsonSummary(item: Pick<JsonNode, "kind" | "count">) {
  const noun = item.kind === "array" ? "item" : "key"
  return `${item.count} ${noun}${item.count === 1 ? "" : "s"}`
}

const colorValue = /^"(#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([^"]*\))"$/i

export function jsonColor(item: Pick<JsonNode, "kind" | "text">) {
  return item.kind === "string" ? colorValue.exec(item.text)?.[1] : undefined
}

export function jsonText(data: unknown) {
  return JSON.stringify(data, null, 2) ?? "null"
}
