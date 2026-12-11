import { randomUUID } from "node:crypto"
import type { CDPSession, ElementHandle } from "playwright-core"
import { ToolError } from "../util/errors.ts"

function fullSelector(selector: string, ancestors: string[] = []) {
  let resolved = selector
  for (const parent of ancestors) {
    const group = /^[.#]?[\w-]+$/.test(parent) ? parent : `:is(${parent})`
    const tokens = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\\[\s\S]|&/gs
    resolved = resolved.replace(tokens, (token) => (token === "&" ? group : token))
    if (resolved.length > 4096) return { selector, nestingSelectors: ancestors }
  }
  return { selector: resolved }
}

export async function inspectProperty(cdp: CDPSession, element: ElementHandle, property: string) {
  const sheets = new Map<string, { sourceURL: string; startLine: number; ownerNode?: number }>()
  cdp.on("CSS.styleSheetAdded", ({ header }) => sheets.set(header.styleSheetId, header))
  await cdp.send("DOM.enable")
  await cdp.send("CSS.enable")
  await cdp.send("DOM.getDocument")
  const key = "sodium-style-" + randomUUID()
  property = property.startsWith("--") ? property : property.toLowerCase()
  const computed = await element.evaluate(
    (el: Element, { key, property }) => {
      if (!CSS.supports(property, "initial")) throw Error("Unknown CSS property: " + property)
      Reflect.set(window, key, el)
      return getComputedStyle(el).getPropertyValue(property)
    },
    { key, property },
  )
  try {
    const { result } = await cdp.send("Runtime.evaluate", { expression: `window[${JSON.stringify(key)}]` })
    if (!result.objectId) throw new ToolError("Style target is no longer available.")
    const { nodeId } = await cdp.send("DOM.requestNode", { objectId: result.objectId })
    const { matchedCSSRules = [], inlineStyle } = await cdp.send("CSS.getMatchedStylesForNode", { nodeId })
    type Match = (typeof matchedCSSRules)[number]["rule"]
    type Source = {
      declaration: string
      selector: string
      layer: string | null
      origin: string
      value: string
      important: boolean
      url?: string
      line?: number
    }
    let winner: Source | null = null
    let sourceSheet: string | undefined
    const matches: { style: Match["style"]; rule?: Match }[] = matchedCSSRules
      .filter(({ rule }) => !rule.startingStyles?.length)
      .map(({ rule }) => ({ rule, style: rule.style }))
    if (inlineStyle) matches.push({ style: inlineStyle })
    for (const { rule, style } of matches) {
      const layer =
        rule?.layers
          ?.map((layer) => layer.text)
          .reverse()
          .join(".") || null
      const origin = rule?.origin ?? "regular"
      const sheet = rule?.styleSheetId ? sheets.get(rule.styleSheetId) : null
      const props = style.cssProperties
      const declarations = props.some((p) => p.range) ? props.filter((p) => p.range) : props
      for (const p of declarations) {
        if (p.disabled || p.parsedOk === false) continue
        if (
          p.name !== property &&
          !p.longhandProperties?.some((long) => long.name === property) &&
          !(p.name === "all" && !property.startsWith("--") && !["direction", "unicode-bidi"].includes(property))
        )
          continue
        const important = !!p.important
        if (winner?.important && (!important || origin !== winner.origin || (rule && layer !== winner.layer))) continue
        sourceSheet = rule?.styleSheetId
        winner = {
          declaration: p.name,
          ...(rule ? fullSelector(rule.selectorList.text, rule.nestingSelectors) : { selector: "element.style" }),
          layer,
          origin,
          value: p.value,
          important,
          ...(sheet?.sourceURL ? { url: sheet.sourceURL } : {}),
          ...(p.range && sheet ? { line: sheet.startLine + p.range.startLine + 1 } : {}),
        }
      }
    }
    const ownerNode = sourceSheet && sheets.get(sourceSheet)?.ownerNode
    if (winner && !winner.url && ownerNode) {
      const { node } = await cdp.send("DOM.describeNode", { backendNodeId: ownerNode })
      const attributes = node.attributes ?? []
      for (let i = 0; i < attributes.length; i += 2) {
        if (attributes[i] === "data-vite-dev-id") winner.url = attributes[i + 1]
      }
    }
    return {
      property,
      computed,
      winner,
      ...(!winner ? { note: "No matching declaration directly on this element." } : {}),
    }
  } finally {
    await element.evaluate((_el, key) => Reflect.deleteProperty(window, key), key)
  }
}
