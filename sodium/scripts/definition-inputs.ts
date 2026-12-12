import { parseSync } from "oxc-parser"

const keyedExports: Record<string, string> = {
  "definitions/controls.ts": "controls",
  "definitions/showcases.ts": "showcases",
  "variants.ts": "VARIANTS",
  "site/playgrounds.tsx": "playgrounds",
}

export const isKeyed = (path: string) => path in keyedExports

export function entryName(key: string) {
  const [path, name] = key.split("#")
  return name && isKeyed(path) ? name : undefined
}

type Node = { type: string; start: number; end: number; [key: string]: unknown }

function entryKey(entry: Node | null): string | undefined {
  if (entry?.type === "Property") {
    const key = entry.key as Node & { name?: string; value?: unknown }
    if (entry.computed) return undefined
    if (key.type === "Identifier") return key.name
    return key.type === "Literal" && typeof key.value === "string" ? key.value : undefined
  }
  const call = entry?.type === "CallExpression" ? (entry as Node & { callee: Node & { name?: string } }) : undefined
  const object =
    call?.callee.type === "Identifier" && call.callee.name === "freeBlock" ? (call.arguments as Node[])[0] : entry
  if (object?.type !== "ObjectExpression") return undefined
  const first = (
    object.properties as (Node & { key: Node & { name?: string }; value: Node & { value?: unknown } })[]
  )[0]
  if (first?.type !== "Property" || first.key.type !== "Identifier" || first.key.name !== "name") return undefined
  return first.value.type === "Literal" && typeof first.value.value === "string" ? first.value.value : undefined
}

export function definitionInputs(path: string, source: string): Record<string, string> {
  const whole = { [path]: source }
  const exported = keyedExports[path]
  if (!exported) return whole
  const parsed = parseSync(path, source)
  if (parsed.errors.length) return whole
  const declarator = parsed.program.body
    .flatMap((item) =>
      item.type === "ExportNamedDeclaration" && item.declaration?.type === "VariableDeclaration"
        ? item.declaration.declarations
        : [],
    )
    .find(({ id }) => id.type === "Identifier" && id.name === exported)
  const init = declarator?.init as (Node & { elements?: (Node | null)[]; properties?: Node[] }) | null | undefined
  const items =
    init?.type === "ArrayExpression" ? init.elements : init?.type === "ObjectExpression" ? init.properties : null
  if (!items) return whole
  const entries: Record<string, string> = {}
  let structure = ""
  let offset = 0
  for (const entry of items) {
    const name = entryKey(entry)
    if (!entry || !name) return whole
    const key = path + "#" + name
    if (key in entries) return whole
    entries[key] = source.slice(entry.start, entry.end)
    structure += source.slice(offset, entry.start) + key
    offset = entry.end
  }
  return { [path]: structure + source.slice(offset), ...entries }
}
